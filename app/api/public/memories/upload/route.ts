import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPublicPlatformSettings, hasPlanCapability, getPlanMemoriesQuota } from "@/lib/settings";
import crypto from "crypto";
import { uploadFile, deleteFile } from "@/lib/storage";
import { rateLimitDb } from "@/lib/rateLimit";
import { exceedsDeclaredBodySize } from "@/lib/requestLimits";
import { effectiveMaxContributors, effectiveShotsQuota, parseFeatureSettings } from "@/lib/featureSettings";
import { publishNewMemory } from "@/lib/sseEmitter";
import { getMemoriesActiveSchedule, calculateSessionCumulativeQuota, currentMemoriesSessionRange, memoriesFollowingSession } from "@/lib/domainUtils";
import { guestRollEmptyMessage, sessionPhotosFullMessage } from "@/lib/memoriesRollCopy";
import { getEventTimezoneOffset, resolveEventTimezone } from "@/lib/lifecycleDates";
import { logger } from "@/lib/logger";
import { routeError } from "@/lib/routeError";
import { readFormBody, readJsonBody } from "@/lib/requestBody";
import { participantNames } from "@/lib/participantUtils";
import { RSVP_NAME_MAX, RSVP_MESSAGE_MAX } from "@/lib/rsvpStatus";

export const dynamic = "force-dynamic";

const SENDER_ID_MAX = 254;

/**
 * Validasi MIME type berdasarkan magic bytes (4 byte pertama file buffer)
 * Tidak mempercayai mimeType yang dikirim client — ini sumber kebenaran.
 */
function detectMimeFromMagicBytes(buffer: Buffer): { mimeType: string; ext: string } | null {
  if (buffer.length < 4) return null;

  const hex = buffer.toString("hex", 0, 12).toUpperCase();

  // JPEG: FF D8 FF
  if (hex.startsWith("FFD8FF")) return { mimeType: "image/jpeg", ext: ".jpg" };

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (hex.startsWith("89504E47")) return { mimeType: "image/png", ext: ".png" };

  // WebP: RIFF????WEBP (bytes 0-3 = 52494646, bytes 8-11 = 57454250)
  if (hex.startsWith("52494646") && hex.substring(16, 24) === "57454250") {
    return { mimeType: "image/webp", ext: ".webp" };
  }

  // GIF: GIF87a atau GIF89a
  if (hex.startsWith("474946383")) return { mimeType: "image/gif", ext: ".gif" };

  // Tipe lain tidak diizinkan
  return null;
}


export async function POST(req: NextRequest) {
  try {
    // Foto dibatasi 5 MB; ruang tambahan untuk overhead multipart/base64 sebelum body dibaca ke memori.
    if (exceedsDeclaredBodySize(req, 8 * 1024 * 1024)) {
      return NextResponse.json({ error: "Ukuran unggahan terlalu besar." }, { status: 413 });
    }

    let invitationId = "";
    let senderName = "Guest";
    let senderEmail = "guest@system";
    let caption = "";
    let buffer: Buffer | null = null;

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await readFormBody(req);
      invitationId = (formData.get("invitationId") as string) || "";
      senderName = (formData.get("senderName") as string) || "Guest";
      senderEmail = (formData.get("senderEmail") as string) || "guest@system";
      caption = ((formData.get("message") || formData.get("caption") || "") as string);

      const file = formData.get("file") as File | null;
      if (file) {
        const arrayBuffer = await file.arrayBuffer();
        buffer = Buffer.from(arrayBuffer);
      }
    } else {
      const data = (await readJsonBody(req)) ?? {};
      invitationId = data.invitationId || "";
      senderName = data.senderName || "Guest";
      senderEmail = data.senderEmail || "guest@system";
      caption = data.caption || data.message || "";
      if (data.base64File) {
        const base64Data = data.base64File.replace(/^data:[^;]+;base64,/, "");
        buffer = Buffer.from(base64Data, "base64");
      }
    }

    // Isian berasal dari tamu anonim; multipart bisa membawa File dan JSON bisa membawa objek, sehingga tipe dan
    // panjangnya diperiksa sebelum menyentuh DB. senderEmail memuat token tamu `gst_...` dari kamera atau email dari form.
    const guestFields: unknown[] = [invitationId, senderName, senderEmail, caption];
    if (guestFields.some((value) => typeof value !== "string")) {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }
    senderName = senderName.trim() || "Guest";
    senderEmail = (senderEmail.trim() || "guest@system").toLowerCase();
    caption = caption.trim();
    if (senderName.length > RSVP_NAME_MAX || senderEmail.length > SENDER_ID_MAX || caption.length > RSVP_MESSAGE_MAX) {
      return NextResponse.json({ error: "Nama, identitas, atau pesan terlalu panjang." }, { status: 400 });
    }

    if (!invitationId || !buffer || buffer.length === 0) {
      return NextResponse.json({ error: "Data tidak lengkap atau foto belum dipilih." }, { status: 400 });
    }

    // Kamera Momen dipakai di lokasi acara, tempat tamu berbagi Wi-Fi atau IP operator seluler: batas per IP menolak tamu
    // sah. Batasnya per undangan dan per tamu (token kamera / email); jatah roll per tamu dan kuota acara tetap berlaku.
    if (!(await rateLimitDb(`memories_upload:inv:${invitationId}`, 180, 60_000))) {
      return NextResponse.json({ error: "Banyak tamu sedang mengunggah. Silakan coba lagi sebentar." }, { status: 429 });
    }
    if (!(await rateLimitDb(`memories_upload:sender:${invitationId}:${senderEmail.toLowerCase()}`, 10, 60_000))) {
      return NextResponse.json({ error: "Terlalu banyak unggahan dari perangkat ini. Silakan coba lagi sebentar." }, { status: 429 });
    }

    const invitation = await prisma.invitation.findUnique({
      where: { id: invitationId },
      select: {
        id: true,
        status: true,
        memoriesUploadLocked: true,
        invitationSlug: true,
        subdomain: true,
        customDomain: true,
        featureSettings: true,
        extraMemoriesQuota: true,
        memoriesNotifiedMilestones: true,
        eventData: true,
        eventType: true,
        participantsJson: true,
        user: { select: { email: true, name: true } },
        order: { select: { planType: true } },
      },
    });

    if (!invitation) {
      return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
    }

    if (invitation.status === "DRAFT") {
      return NextResponse.json(
        { error: "Undangan masih berupa draf dan belum dipublikasikan." },
        { status: 403 }
      );
    }

    const canUploadMemories = await hasPlanCapability(invitation.order?.planType, "guest_memories");
    if (!canUploadMemories) {
      return NextResponse.json(
        { error: "Fitur unggah momen kenangan tamu tidak termasuk dalam kapabilitas paket Anda." },
        { status: 403 }
      );
    }

    // Cek apakah status undangan sudah EVENT_FINISHED, ARCHIVED, atau upload dikunci oleh klien
    if (invitation.memoriesUploadLocked || invitation.status === "EVENT_FINISHED" || invitation.status === "ARCHIVED" || invitation.status === "TAKEN_DOWN") {
      const reqHost = (req.headers.get("x-lux-host") || req.headers.get("host") || "").split(":")[0].toLowerCase();
      const onOwnHost =
        (invitation.customDomain && reqHost === invitation.customDomain.toLowerCase()) ||
        (invitation.subdomain && reqHost.startsWith(`${invitation.subdomain.toLowerCase()}.`));
      const galleryUrl = onOwnHost ? "/memories" : `/${invitation.invitationSlug}/memories`;
      return NextResponse.json(
        { locked: true, galleryUrl, message: "Rangkaian acara telah selesai dan periode pengiriman momen telah ditutup oleh penyelenggara." },
        { status: 423 }
      );
    }

    // ── VALIDASI KONFIGURASI DINAMIS (featureSettings) ──
    const fs = parseFeatureSettings(invitation.featureSettings);

    // Cek apakah fitur memori tamu dinonaktifkan di level undangan
    if (fs.showGuestMemories === false) {
      return NextResponse.json(
        { error: "Pengiriman momen sedang dinonaktifkan oleh penyelenggara." },
        { status: 403 }
      );
    }

    // ── VALIDASI JADWAL WAKTU & MULTI-SESSION AKTIF ──
    const now = new Date();
    const schedule = getMemoriesActiveSchedule(invitation.featureSettings, invitation.eventData);

    if (schedule.isAllFinished) {
      return NextResponse.json(
        {
          expired: true,
          endTime: schedule.endTime ? schedule.endTime.toISOString() : undefined,
          message: "Seluruh rangkaian acara telah selesai. Pengiriman momen telah ditutup.",
        },
        { status: 423 }
      );
    }

    if (!schedule.isSessionActive) {
      if (schedule.nextSession) {
        return NextResponse.json(
          {
            notStarted: true,
            sessionName: schedule.nextSession.name,
            startTime: `${schedule.nextSession.date}T${schedule.nextSession.startTime}:00`,
            message: `Kamera momen sedang ditutup sementara. Sesi ${schedule.nextSession.name} akan dibuka pada ${schedule.nextSession.date} pukul ${schedule.nextSession.startTime} ${resolveEventTimezone(schedule.nextSession)}.`,
          },
          { status: 403 }
        );
      }

      if (schedule.startTime && now < schedule.startTime) {
        return NextResponse.json(
          {
            notStarted: true,
            startTime: schedule.startTime.toISOString(),
            message: "Kamera momen belum dibuka. Silakan kembali saat acara dimulai.",
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        {
          expired: true,
          message: "Waktu pengiriman momen untuk sesi ini telah berakhir.",
        },
        { status: 423 }
      );
    }

    // ── VALIDASI KUOTA TAMU PENGUNGGAH & PLAFON PAKET ADMIN ──
    const planQuota = await getPlanMemoriesQuota(invitation.order?.planType);
    if (!planQuota.hasAccess) {
      return NextResponse.json(
        { error: "Fitur kamera kenangan tamu tidak termasuk dalam kapabilitas paket Anda." },
        { status: 403 }
      );
    }
    if (!planQuota.isConfigured) {
      return NextResponse.json(
        { error: "Kamera kenangan belum dapat dipakai karena kuota paket ini belum diatur admin." },
        { status: 403 }
      );
    }

    // ── 1. VALIDASI TOTAL KUOTA FOTO ACARA (Total Event Capacity) ──
    const totalEventQuota = planQuota.totalQuota + invitation.extraMemoriesQuota;
    const currentTotalPhotos = await prisma.guestMemory.count({
      where: { invitationId },
    });

    if (currentTotalPhotos >= totalEventQuota) {
      return NextResponse.json(
        {
          quotaExceeded: true,
          totalQuota: totalEventQuota,
          currentTotalPhotos,
          message: "Terima kasih atas momennya! Roll kamera kenangan untuk acara ini sudah penuh. Semua foto yang terkirim tersimpan di album kenangan penyelenggara.",
        },
        { status: 403 }
      );
    }

    // ── 1.b VALIDASI ALOKASI KUOTA SESI (dengan Smart Rollover) ──
    const followingSession = memoriesFollowingSession(schedule);
    let sessionStartDate: Date | null = null;
    if (schedule.currentSession && schedule.currentSession.allocatedQuota && schedule.currentSession.allocatedQuota > 0) {
      const sessionOffset = getEventTimezoneOffset(resolveEventTimezone(schedule.currentSession));
      sessionStartDate = new Date(`${schedule.currentSession.date}T${schedule.currentSession.startTime || "00:00"}:00${sessionOffset}`);
      const photosBeforeThisSession = await prisma.guestMemory.count({
        where: {
          invitationId,
          createdAt: { lt: sessionStartDate },
        },
      });

      const allowedCumulativeQuota = calculateSessionCumulativeQuota(
        schedule.sessions,
        schedule.activeSessionIndex,
        totalEventQuota,
        photosBeforeThisSession
      );

      if (currentTotalPhotos >= allowedCumulativeQuota) {
        return NextResponse.json(
          {
            quotaExceeded: true,
            sessionName: schedule.currentSession.name,
            sessionQuota: schedule.currentSession.allocatedQuota,
            message: sessionPhotosFullMessage(schedule.currentSession.name, followingSession),
          },
          { status: 403 }
        );
      }
    }

    // ── 2. VALIDASI JATAH ROLL PER TAMU & BATAS KONTRIBUTOR ACARA ──
    // Jatah roll dihitung per sesi (tamu mendapat roll baru di setiap sesi); status kontributor tetap per acara.
    const shotsQuota = effectiveShotsQuota(fs, planQuota);
    const maxContributors = effectiveMaxContributors(fs, planQuota);
    const rollRange = currentMemoriesSessionRange(schedule);
    const guestRollWhere = { invitationId, senderEmail, ...(rollRange ? { createdAt: rollRange } : {}) };

    let guestUploadedCount = 0;
    if (senderEmail) {
      guestUploadedCount = await prisma.guestMemory.count({ where: guestRollWhere });

      if (guestUploadedCount >= shotsQuota) {
        return NextResponse.json(
          {
            quotaExceeded: true,
            shotsQuota,
            guestUploadedCount,
            message: guestRollEmptyMessage(schedule.currentSession?.name ?? null, followingSession, shotsQuota),
          },
          { status: 403 }
        );
      }

      const guestEventCount = rollRange
        ? await prisma.guestMemory.count({ where: { invitationId, senderEmail } })
        : guestUploadedCount;
      if (guestEventCount === 0) {
        const distinctSenders = await prisma.guestMemory.findMany({
          where: { invitationId },
          select: { senderEmail: true },
          distinct: ["senderEmail"],
        });
        if (distinctSenders.length >= maxContributors) {
          return NextResponse.json(
            {
              quotaExceeded: true,
              maxContributors,
              message: "Batas jumlah tamu kontributor kamera kenangan untuk acara ini telah tercapai.",
            },
            { status: 403 }
          );
        }
      }
    }


    // ── VALIDASI MAGIC BYTES (server-side MIME detection) ──
    // Tidak mempercayai mimeType dari client — periksa konten aktual file
    const detected = detectMimeFromMagicBytes(buffer);
    if (!detected) {
      return NextResponse.json(
        { error: "Format file tidak didukung. Hanya gambar (JPEG, PNG, WebP, GIF) yang diperbolehkan." },
        { status: 400 }
      );
    }

    // ── HARD SECURITY BARRIER (Anti-DoS & Payload Protection) ──
    // Seluruh foto dari Virtual Disposable Camera terkompresi otomatis di sisi browser (~300-500 KB).
    // Batas 5 MB ini adalah batas pengaman server internal mutlak untuk menangkis eksploitasi payload mentah / DoS.
    const MAX_MEMORY_PAYLOAD_BYTES = 5 * 1024 * 1024; // 5 MB Hard Ceiling
    if (buffer.byteLength > MAX_MEMORY_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: "Ukuran berkas melebihi batas pengaman server (maksimal 5 MB)." },
        { status: 400 }
      );
    }

    // Gunakan extension dari magic bytes (bukan dari client)
    const safeBaseName = `momen_${Date.now()}`;
    const finalFileName = `${crypto.randomBytes(4).toString("hex")}_${safeBaseName}${detected.ext}`;
    // Pemisahan folder agar Cloudflare R2 bisa melakukan Auto-Delete 60 hari khusus untuk folder tamu ini
    const relativePath = `guest-memories/${invitationId}/${finalFileName}`;

    const mediaUrl = await uploadFile(buffer, relativePath, detected.mimeType);


    const settings = await getPublicPlatformSettings();
    const configuredMilestones: number[] = (settings.memoriesNotifyMilestones && settings.memoriesNotifyMilestones.length > 0)
      ? settings.memoriesNotifyMilestones
      : [50, 80, 100];

    // Save to Database secara atomik dengan PostgreSQL Advisory Lock untuk menjamin totalEventQuota, kuota sesi,
    // jatah roll tamu, dan klaim notifikasi ambang batas tidak pernah bocor/ganda saat upload paralel.
    let memory;
    let newTotalPhotos = currentTotalPhotos + 1;
    let targetMilestoneToNotify: number | null = null;
    try {
      const lockKey = `memories_quota:${invitationId}`;
      const saveResult = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

        const atomicTotal = await tx.guestMemory.count({ where: { invitationId } });
        if (atomicTotal >= totalEventQuota) {
          throw new Error("ERR_TOTAL_QUOTA_EXCEEDED");
        }

        if (schedule.currentSession && schedule.currentSession.allocatedQuota && schedule.currentSession.allocatedQuota > 0 && sessionStartDate) {
          const atomicBefore = await tx.guestMemory.count({
            where: { invitationId, createdAt: { lt: sessionStartDate } },
          });
          const atomicAllowedSession = calculateSessionCumulativeQuota(
            schedule.sessions,
            schedule.activeSessionIndex,
            totalEventQuota,
            atomicBefore,
          );
          if (atomicTotal >= atomicAllowedSession) {
            throw new Error("ERR_SESSION_QUOTA_EXCEEDED");
          }
        }

        if (senderEmail) {
          const atomicGuestCount = await tx.guestMemory.count({ where: guestRollWhere });
          if (atomicGuestCount >= shotsQuota) {
            throw new Error("ERR_GUEST_ROLL_EXCEEDED");
          }
          const atomicGuestEventCount = rollRange
            ? await tx.guestMemory.count({ where: { invitationId, senderEmail } })
            : atomicGuestCount;
          if (atomicGuestEventCount === 0) {
            const distinctSenders = await tx.guestMemory.findMany({
              where: { invitationId },
              select: { senderEmail: true },
              distinct: ["senderEmail"],
            });
            if (distinctSenders.length >= maxContributors) {
              throw new Error("ERR_CONTRIBUTOR_LIMIT_EXCEEDED");
            }
          }
        }

        const created = await tx.guestMemory.create({
          data: {
            invitationId,
            senderName: senderName || "Guest",
            senderEmail: senderEmail || "guest@system",
            mediaUrl,
            thumbnailUrl: mediaUrl,
            message: caption || "",
          },
        });

        const nextCount = atomicTotal + 1;
        let claimedMilestone: number | null = null;
        if (totalEventQuota >= 5 && invitation.user?.email) {
          const freshInv = await tx.invitation.findUnique({
            where: { id: invitationId },
            select: { memoriesNotifiedMilestones: true },
          });
          const alreadyNotified = freshInv?.memoriesNotifiedMilestones ?? [];
          const newlyReached = configuredMilestones.filter((m) => {
            if (alreadyNotified.includes(m)) return false;
            const threshold = Math.floor(totalEventQuota * (m / 100));
            return nextCount >= threshold && threshold > 0;
          });
          if (newlyReached.length > 0) {
            claimedMilestone = newlyReached[newlyReached.length - 1];
            await tx.invitation.update({
              where: { id: invitationId },
              data: { memoriesNotifiedMilestones: Array.from(new Set([...alreadyNotified, ...newlyReached])) },
            });
          }
        }

        return { created, newCount: nextCount, claimedMilestone };
      });

      memory = saveResult.created;
      newTotalPhotos = saveResult.newCount;
      targetMilestoneToNotify = saveResult.claimedMilestone;
    } catch (saveErr: any) {
      // Baris tidak tersimpan (kuota penuh saat balapan atau galat DB): bersihkan berkas yang sudah terunggah.
      // deleteFile menerima URL publik hasil uploadFile, bukan path relatif; galatnya sudah dicatat di dalamnya.
      void deleteFile(mediaUrl);

      if (saveErr.message === "ERR_TOTAL_QUOTA_EXCEEDED") {
        return NextResponse.json(
          {
            quotaExceeded: true,
            totalQuota: totalEventQuota,
            message: "Terima kasih atas momennya! Roll kamera kenangan untuk acara ini sudah penuh. Semua foto yang terkirim tersimpan di album kenangan penyelenggara.",
          },
          { status: 403 }
        );
      }

      if (saveErr.message === "ERR_SESSION_QUOTA_EXCEEDED" && schedule.currentSession) {
        return NextResponse.json(
          {
            quotaExceeded: true,
            sessionName: schedule.currentSession.name,
            sessionQuota: schedule.currentSession.allocatedQuota,
            message: sessionPhotosFullMessage(schedule.currentSession.name, followingSession),
          },
          { status: 403 }
        );
      }

      if (saveErr.message === "ERR_GUEST_ROLL_EXCEEDED") {
        return NextResponse.json(
          {
            quotaExceeded: true,
            shotsQuota,
            message: guestRollEmptyMessage(schedule.currentSession?.name ?? null, followingSession, shotsQuota),
          },
          { status: 403 }
        );
      }

      if (saveErr.message === "ERR_CONTRIBUTOR_LIMIT_EXCEEDED") {
        return NextResponse.json(
          {
            quotaExceeded: true,
            maxContributors,
            message: "Batas jumlah tamu kontributor kamera kenangan untuk acara ini telah tercapai.",
          },
          { status: 403 }
        );
      }

      throw saveErr;
    }

    // Pancarkan event real-time ke SSE stream galeri tamu
    try {
      await publishNewMemory({ id: memory.id, invitationId: memory.invitationId });
    } catch (sseErr) {
      logger.warn("MemoriesUpload", "Notifikasi SSE momen baru gagal dikirim", { memoryId: memory.id, error: sseErr instanceof Error ? sseErr.message : String(sseErr) });
    }

    // ── TRIGGER NOTIFIKASI AMBANG BATAS ROLL DINAMIS (NON-BLOCKING BACKGROUND, HANYA PEMENANG KLAIM ATOMIK) ──
    if (targetMilestoneToNotify !== null && invitation.user?.email) {
      const coupleNames = participantNames(invitation.eventType, invitation.participantsJson).short || invitation.invitationSlug;
      const remainingPhotos = Math.max(0, totalEventQuota - newTotalPhotos);
      const milestonePercent = targetMilestoneToNotify;

      import("@/lib/mailer")
        .then(({ sendMemoriesQuotaAlertEmail }) => {
          sendMemoriesQuotaAlertEmail({
            invitationId,
            invitationSlug: invitation.invitationSlug,
            coupleNames,
            usedPhotos: newTotalPhotos,
            totalQuota: totalEventQuota,
            remainingPhotos,
            recipientEmail: invitation.user.email,
            recipientName: invitation.user.name || coupleNames,
            milestonePercent,
          }).catch((err) => logger.error("MemoriesUpload", "Gagal mengirim email peringatan kuota roll", err, { invitationId }));
        })
        .catch((err) => logger.error("MemoriesUpload", "Modul mailer gagal dimuat", err));
    }

    const remainingShots = Math.max(0, shotsQuota - (guestUploadedCount + 1));

    return NextResponse.json({ 
      success: true, 
      memory,
      viewUrl: mediaUrl,
      shotsTaken: guestUploadedCount + 1,
      shotsQuota,
      remainingShots,
    });

  } catch (error) {
    return routeError("MemoriesUpload", error, "Terjadi kesalahan server saat upload");
  }
}
