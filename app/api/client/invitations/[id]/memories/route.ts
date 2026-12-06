import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { hasAdminPermission } from "@/lib/adminPermissions";
import { invalidateInvitationLookup } from "@/lib/cache";
import { purgeInvitationEdgeCache } from "@/lib/cloudflare";
import { buildAndSavePublishedHtml } from "@/lib/staticPublisher";
import { parseFeatureSettings, isValidMemoriesFilter, isValidShotsQuota, isValidMaxContributors, effectiveMaxContributors, effectiveShotsQuota } from "@/lib/featureSettings";
import { logger } from "@/lib/logger";
import { routeError } from "@/lib/routeError";
import { releaseOrderPromoHold } from "@/lib/marketing";
import { safeMediaUrl } from "@/lib/safeUrl";
import { lastMemoriesSessionIndex } from "@/lib/domainUtils";
import { isSelectableCameraFilter, resolveCameraFilter, selectableCameraFilters, toClientPreset, withoutLutData } from "@/lib/cameraFilters";
import { isSelectableCardTemplate } from "@/lib/cardTemplates";

async function filtersForDashboard(currentKey: unknown) {
  const selectable = await selectableCameraFilters();
  const current = await resolveCameraFilter(typeof currentKey === "string" ? currentKey : null);
  const list = selectable.some((f) => f.id === current.id) ? selectable : [current, ...selectable];
  return list.map((f) => withoutLutData(toClientPreset(f)));
}

export const dynamic = "force-dynamic";

async function verifyClientAccess(invitationId: string) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const invitation = await prisma.invitation.findUnique({
    where: { id: invitationId },
    include: {
      order: { select: { planType: true } },
    },
  });

  if (!invitation) return null;

  const isOwner = invitation.userId === session.user.id;
  const isAdmin = hasAdminPermission(session.user, "invitations");

  if (!isOwner && !isAdmin) return null;

  return { invitation, userId: session.user.id, isAdmin };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const id = resolvedParams?.id;
    if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

    const access = await verifyClientAccess(id);
    if (!access) {
      return NextResponse.json({ error: "Unauthorized / Not Found" }, { status: 403 });
    }

    const { invitation, userId } = access;

    // 1. Ambil daftar foto
    const memories = await prisma.guestMemory.findMany({
      where: { invitationId: id },
      orderBy: { createdAt: "desc" },
    });
    // Pesan doa satu per perangkat tamu; dasbor mengelompokkan foto per perangkat dan menampilkan pesannya.
    const messages = await prisma.guestMemoryMessage.findMany({
      where: { invitationId: id },
      select: { senderEmail: true, message: true },
    });

    // 2. Cek apakah ada pesanan perpanjangan galeri PENDING untuk undangan ini
    const now = new Date();
    const pendingOrder = await prisma.order.findFirst({
      where: {
        userId,
        linkedInvitationId: id,
        orderType: { in: ["GALLERY_EXTENSION", "UPGRADE", "MEMORIES_TOPUP"] },
        status: "PENDING",
      },
      select: {
        id: true,
        invoiceNumber: true,
        amount: true,
        status: true,
        proofImageUrl: true,
        expiredAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    let activePendingOrder: any = null;
    if (pendingOrder) {
      // Auto-expire jika batas waktu sudah lewat dan belum ada bukti transfer
      if (pendingOrder.expiredAt && now > pendingOrder.expiredAt && !pendingOrder.proofImageUrl) {
        const expired = await prisma.order.updateMany({
          where: { id: pendingOrder.id, status: "PENDING" },
          data: { status: "EXPIRED", rejectReason: "Batas waktu pembayaran habis" },
        });
        if (expired.count > 0) await releaseOrderPromoHold(pendingOrder.id);
      } else {
        activePendingOrder = {
          id: pendingOrder.id,
          invoiceNumber: pendingOrder.invoiceNumber,
          amount: Number(pendingOrder.amount),
          status: pendingOrder.status,
          hasProof: Boolean(pendingOrder.proofImageUrl),
          expiredAt: pendingOrder.expiredAt ? pendingOrder.expiredAt.toISOString() : null,
        };
      }
    }

    // 3. Kalkulasi kuota dinamis sesuai paket & featureSettings (Zero Hardcode)
    const { getPlanMemoriesQuota } = await import("@/lib/settings");
    const planQuota = await getPlanMemoriesQuota(invitation.order?.planType);

    const fs = parseFeatureSettings(invitation.featureSettings);

    const maxContributors = effectiveMaxContributors(fs, planQuota);
    const shotsQuota = effectiveShotsQuota(fs, planQuota);
    const extraPhotos = invitation.extraMemoriesQuota;
    const baseTotalPhotos = planQuota.totalQuota;
    const maxTotalPhotos = baseTotalPhotos + extraPhotos;

    const distinctContributors = await prisma.guestMemory.findMany({
      where: { invitationId: id },
      select: { senderEmail: true },
      distinct: ["senderEmail"],
    });

    const usedPhotos = memories.length;
    const usedContributors = distinctContributors.length;
    const remainingPhotos = Math.max(0, maxTotalPhotos - usedPhotos);

    return NextResponse.json({
      success: true,
      total: memories.length,
      memories,
      messages,
      // Pilihan filter untuk paket undangan ini, plus preset yang sedang dipakai walau sudah dinonaktifkan admin.
      filters: await filtersForDashboard(fs.memoriesFilter),
      pendingOrder: activePendingOrder,
      quota: {
        planType: invitation.order?.planType || "TIER_1",
        maxContributors,
        shotsQuota,
        baseTotalPhotos,
        extraMemoriesQuota: extraPhotos,
        maxTotalPhotos,
        usedPhotos,
        remainingPhotos,
        usedContributors,
        hasAccess: planQuota.hasAccess,
        isConfigured: planQuota.isConfigured,
      },
    });
  } catch (err) {
    return routeError("ClientMemories", err, "Gagal memuat kenangan tamu.");
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const id = resolvedParams?.id;
    if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

    const access = await verifyClientAccess(id);
    if (!access) {
      return NextResponse.json({ error: "Unauthorized / Not Found" }, { status: 403 });
    }
    const { invitation, isAdmin } = access;
    if (!isAdmin && (invitation.status === "ARCHIVED" || invitation.status === "TAKEN_DOWN")) {
      return NextResponse.json(
        { error: "Undangan ini telah diarsipkan atau dinonaktifkan sehingga galeri tidak dapat diubah." },
        { status: 403 },
      );
    }

    // Dashboard Momen mengirim { memoryId } di body JSON; query string tetap diterima untuk pemanggil lain.
    const { searchParams } = new URL(req.url);
    const body = await req.json().catch(() => null);
    const bodyMemoryId = body && typeof body.memoryId === "string" ? body.memoryId : null;
    const memoryId = searchParams.get("memoryId") || bodyMemoryId;

    if (!memoryId) {
      return NextResponse.json({ error: "Memory ID wajib disertakan." }, { status: 400 });
    }

    const memory = await prisma.guestMemory.findUnique({
      where: { id: memoryId },
    });

    if (!memory || memory.invitationId !== id) {
      return NextResponse.json({ error: "Data memori tidak ditemukan." }, { status: 404 });
    }

    // Attempt to delete physical file / R2 file
    if (memory.mediaUrl) {
      try {
        const { deleteFile } = await import("@/lib/storage");
        await deleteFile(memory.mediaUrl);
      } catch (fileErr) {
        logger.error("ClientMemories", "Berkas kenangan gagal dihapus; baris DB tetap dihapus", fileErr, { memoryId });
      }
    }

    await prisma.guestMemory.delete({
      where: { id: memoryId },
    });

    invalidateInvitationLookup(invitation.invitationSlug, invitation.subdomain, invitation.id, invitation.customDomain);

    // HTML terbit memuat thumbnail momen tamu; foto yang dihapus pemilik tidak boleh tetap tampil di sana.
    if (invitation.status === "PUBLISHED" || invitation.status === "EVENT_FINISHED") {
      try {
        await buildAndSavePublishedHtml(invitation.id);
        await purgeInvitationEdgeCache(invitation);
      } catch (err) {
        // Memori sudah terhapus; yang gagal hanya HTML terbit, yang akan terbit ulang saat undangan dibangun berikutnya.
        logger.error("InvitationMemories", "Gagal membangun ulang HTML terbit setelah menghapus memori", err, { invitationId: invitation.id });
      }
    }

    return NextResponse.json({
      success: true,
      message: "Foto/video kenangan berhasil dihapus.",
    });
  } catch (err) {
    return routeError("ClientMemories", err, "Gagal menghapus memori.");
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const id = resolvedParams?.id;
    if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

    const access = await verifyClientAccess(id);
    if (!access) {
      return NextResponse.json({ error: "Unauthorized / Not Found" }, { status: 403 });
    }
    const { invitation, isAdmin } = access;
    if (!isAdmin && (invitation.status === "ARCHIVED" || invitation.status === "TAKEN_DOWN")) {
      return NextResponse.json(
        { error: "Undangan ini telah diarsipkan atau dinonaktifkan sehingga galeri tidak dapat diubah." },
        { status: 403 },
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawQuota = body.shotsQuota ?? body.memoriesShotsQuota;
    const filterId = body.filterId ?? body.memoriesFilter;

    let validatedFilter: string | undefined = undefined;
    if (filterId !== undefined) {
      if (!isValidMemoriesFilter(filterId) || !(await isSelectableCameraFilter(filterId))) {
        return NextResponse.json({ error: "Filter kamera tidak dikenal atau sudah tidak tersedia." }, { status: 400 });
      }
      validatedFilter = filterId;
    }

    let shotsQuota: number | undefined = undefined;
    if (rawQuota !== undefined) {
      if (!isValidShotsQuota(rawQuota)) {
        return NextResponse.json({ error: "Jatah foto per tamu harus 1 sampai 30." }, { status: 400 });
      }
      shotsQuota = Number(rawQuota);
    }

    const currentFs = parseFeatureSettings(invitation.featureSettings);

    // Ambil semua field konfigurasi moments yang diizinkan
    const incomingSettings = body.settings && typeof body.settings === "object" ? body.settings : body;
    // memoriesFilter dan memoriesShotsQuota tidak disalin mentah: keduanya hanya masuk lewat nilai tervalidasi di atas.
    const allowedFields = [
      "showGuestMemories",
      "memoriesDateStamp",
      "memoriesDateFormat",
      "memoriesCoverPhoto",
      "memoriesMaxContributors",
      "memoriesDelayedReveal",
      "memoriesSessions",
      "memoriesSmartRollover",
      "memoriesOpeningLayout",
      "memoriesCardInstruction",
      "openingLayout",
      "openingTheme",
      "openingTitle",
      "openingSubtitle",
      "openingCoverPhoto",
      "openingBgVideo",
      "openingBgVideoMobile",
      "openingBgPoster",
    ];

    const fieldsToUpdate: Record<string, any> = {};
    for (const key of allowedFields) {
      if (incomingSettings[key] !== undefined) {
        fieldsToUpdate[key] = incomingSettings[key];
      }
    }
    if (fieldsToUpdate.memoriesMaxContributors !== undefined) {
      if (!isValidMaxContributors(fieldsToUpdate.memoriesMaxContributors)) {
        return NextResponse.json({ error: "Batas kontributor kamera harus bilangan bulat minimal 1." }, { status: 400 });
      }
      fieldsToUpdate.memoriesMaxContributors = Number(fieldsToUpdate.memoriesMaxContributors);
    }

    // Foto/video sampul kamera tamu dipakai sebagai src/latar di halaman publik: aturannya sama dengan URL media undangan.
    for (const key of ["memoriesCoverPhoto", "openingCoverPhoto", "openingBgVideo", "openingBgVideoMobile", "openingBgPoster"]) {
      const value = fieldsToUpdate[key];
      if (value === undefined || value === "" || value === null) continue;
      const safe = safeMediaUrl(value);
      if (!safe) return NextResponse.json({ error: "URL media layar pembuka tidak valid." }, { status: 400 });
      fieldsToUpdate[key] = safe;
    }

    // Pastikan sinkronisasi dua arah antara memoriesOpeningLayout dan openingLayout
    if (incomingSettings.memoriesOpeningLayout !== undefined) {
      fieldsToUpdate.openingLayout = incomingSettings.memoriesOpeningLayout;
    } else if (incomingSettings.openingLayout !== undefined) {
      fieldsToUpdate.memoriesOpeningLayout = incomingSettings.openingLayout;
    }
    // Hanya template Layar Pembuka aktif (tab admin Fitur & Tampilan); pilihan tersimpan yang sudah dinonaktifkan tetap boleh dikirim ulang.
    if (
      fieldsToUpdate.memoriesOpeningLayout !== undefined &&
      fieldsToUpdate.memoriesOpeningLayout !== currentFs.memoriesOpeningLayout &&
      !(await isSelectableCardTemplate(fieldsToUpdate.memoriesOpeningLayout, "OPENING"))
    ) {
      return NextResponse.json({ error: "Layar pembuka tidak dikenal atau sudah tidak tersedia." }, { status: 400 });
    }

    // Validasi Pembatas Otomatis: Pastikan total kuota sesi tidak melebihi kuota total acara
    if (Array.isArray(incomingSettings.memoriesSessions)) {
      const { getPlanMemoriesQuota } = await import("@/lib/settings");
      const planQuota = await getPlanMemoriesQuota(invitation.order?.planType);
      const maxTotalPhotos = planQuota.totalQuota + invitation.extraMemoriesQuota;

      // Sesi yang mulai paling akhir memakai seluruh sisa foto acara, jadi jatahnya tidak disimpan.
      const lastSessionIndex = lastMemoriesSessionIndex(incomingSettings.memoriesSessions, invitation.eventData);
      let remainingQuota = maxTotalPhotos;
      const validatedSessions = incomingSettings.memoriesSessions.map((sess: any, idx: number) => {
        const rawAllocated = idx === lastSessionIndex ? 0 : Math.max(0, parseInt(sess.allocatedQuota) || 0);
        const allocatedQuota = Math.min(rawAllocated, remainingQuota);
        remainingQuota = Math.max(0, remainingQuota - allocatedQuota);
        return {
          ...sess,
          allocatedQuota,
        };
      });
      fieldsToUpdate.memoriesSessions = validatedSessions;
    }

    const updatedFs = {
      ...currentFs,
      ...fieldsToUpdate,
      ...(shotsQuota !== undefined ? { memoriesShotsQuota: shotsQuota } : {}),
      ...(validatedFilter !== undefined ? { memoriesFilter: validatedFilter } : {}),
    };

    await prisma.invitation.update({
      where: { id },
      data: {
        featureSettings: updatedFs,
      },
    });

    invalidateInvitationLookup(invitation.invitationSlug, invitation.subdomain, invitation.id, invitation.customDomain);

    if (invitation.status === "PUBLISHED" || invitation.status === "EVENT_FINISHED") {
      try {
        await buildAndSavePublishedHtml(invitation.id);
        await purgeInvitationEdgeCache(invitation);
      } catch (err) {
        logger.error("InvitationMemories", "Gagal membangun ulang HTML terbit setelah mengubah pengaturan memori", err, { invitationId: invitation.id });
      }
    }

    return NextResponse.json({
      success: true,
      featureSettings: updatedFs,
      shotsQuota: updatedFs.memoriesShotsQuota,
      filterId: updatedFs.memoriesFilter,
      message: "Pengaturan kamera kenangan tamu berhasil diperbarui.",
    });
  } catch (err) {
    return routeError("ClientMemories", err, "Gagal memperbarui pengaturan kenangan tamu.");
  }
}
