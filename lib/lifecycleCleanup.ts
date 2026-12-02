import fs from "fs";
import path from "path";
import { prisma, pool } from "./prisma";
import { logger } from "./logger";
import { getAdminSetting } from "./settings";
import { buildAndSavePublishedHtml, deletePublishedHtml } from "./staticPublisher";
import { STORAGE_PROVIDER, deleteFile, deleteInvitationBucketObjects, isInvitationOwnedUpload } from "./storage";
import { purgeInvitationEdgeCache } from "./cloudflare";
import { isNasArchiveEnabled, purgeNasArchive, syncInvitationToNasArchive } from "./nasArchive";
import { DAY_MS, computeLifecycleDates, formatDateInEventTimezone, getPrimaryEventTimezone, type LifecycleSettings } from "./lifecycleDates";
import { getLifecycleSettings } from "./lifecycleSettings";
import { applyUpgradePlan } from "./upgradeHelper";
import { participantNames } from "./participantUtils";
import { releaseInvitationSubdomain } from "./subdomainRelease";
import { deleteInvitationDraft } from "./invitationDraft";
import { invalidateInvitationLookup } from "./cache";
import { unshareFiles } from "./sharedFiles";
import { SIM_MEDIA_MAX_AGE_DAYS } from "./themeBuilder/simSlots";

const CONTEXT = "LifecycleCleanup";
const RETENTION_WARNING_LEAD_MS = 3 * DAY_MS;

export interface LifecycleCleanupOptions {
  now?: Date;
  /** Hanya menghitung yang akan diproses, tanpa mengubah data, berkas, maupun mengirim email. */
  dryRun?: boolean;
  /**
   * Membatasi siklus hidup ke undangan tertentu. Cron tidak memakainya; uji integrasi memakainya agar
   * tidak mengarsipkan undangan lain di DB uji yang sama (pernah menghapus data simulasi klien, 9 Okt 2026).
   */
  invitationIds?: string[];
}

type InvitationScope = { id?: { in: string[] } };

export interface ArchiveFailure {
  invitationId: string;
  slug: string;
  reason: string;
}

export interface LifecycleCleanupResult {
  transitionedInvitations: number;
  recycledSubdomains: number;
  archivedInvitations: number;
  archiveFailures: ArchiveFailure[];
  purgedArchives: number;
  retentionWarningsSent: number;
}

/** PUBLISHED -> EVENT_FINISHED saat hari acara utama (zona waktu acara) telah berlalu. */
async function transitionFinishedInvitations(now: Date, settings: LifecycleSettings, dryRun: boolean, scope: InvitationScope): Promise<number> {
  const published = await prisma.invitation.findMany({
    where: { ...scope, status: "PUBLISHED" },
    select: { id: true, eventData: true, invitationSlug: true, subdomain: true, customDomain: true },
  });

  let transitioned = 0;
  for (const inv of published) {
    const dates = computeLifecycleDates({ eventData: inv.eventData }, settings);
    if (!dates || now < dates.eventFinishedAt) continue;

    if (!dryRun) {
      try {
        await buildAndSavePublishedHtml(inv.id);
        await prisma.invitation.update({ where: { id: inv.id }, data: { status: "EVENT_FINISHED" } });
        invalidateInvitationLookup(inv.invitationSlug, inv.subdomain, inv.id);
        await purgeInvitationEdgeCache(inv);
      } catch (err) {
        logger.error(CONTEXT, "Transisi EVENT_FINISHED gagal; undangan lain tetap diproses", err, { invitationId: inv.id });
        continue;
      }
    }
    transitioned++;
  }
  return transitioned;
}

/** Subdomain kembali ke pool setelah `subdomain_grace_days`; URL yang tersisa adalah slug. */
async function releaseExpiredSubdomains(now: Date, settings: LifecycleSettings, dryRun: boolean, scope: InvitationScope): Promise<number> {
  if (!settings.autoRecycleSubdomain) return 0;

  const holders = await prisma.invitation.findMany({
    where: { ...scope, subdomain: { not: null }, status: { in: ["EVENT_FINISHED", "ARCHIVED", "TAKEN_DOWN"] } },
    select: { id: true, status: true, eventData: true, invitationSlug: true, subdomain: true, customDomain: true },
  });

  let released = 0;
  for (const inv of holders) {
    const dates = computeLifecycleDates({ eventData: inv.eventData }, settings);
    if (!dates || now <= dates.subdomainReleaseAt) continue;

    if (!dryRun) {
      try {
        await releaseInvitationSubdomain(inv);
      } catch (err) {
        logger.error(CONTEXT, "Pelepasan subdomain gagal; undangan lain tetap diproses", err, { invitationId: inv.id });
        continue;
      }
    }
    released++;
  }
  return released;
}

interface WarningTarget {
  id: string;
  invitationSlug: string;
  eventData: unknown;
  retentionWarningSentAt: Date | null;
  eventType: string;
  participantsJson: unknown;
  user: { email: string; name: string } | null;
}

/** Email peringatan retensi galeri H-3; ditandai `retentionWarningSentAt` agar terkirim sekali. */
async function sendRetentionWarningIfDue(inv: WarningTarget, expiresAt: Date, now: Date, dryRun: boolean): Promise<boolean> {
  const remainingMs = expiresAt.getTime() - now.getTime();
  if (remainingMs <= 0 || remainingMs > RETENTION_WARNING_LEAD_MS || !inv.user?.email) return false;

  if (inv.retentionWarningSentAt) return false;
  if (dryRun) return true;

  const totalPhotos = await prisma.guestMemory.count({ where: { invitationId: inv.id } });
  const coupleNames = participantNames(inv.eventType, inv.participantsJson).full || inv.user.name || inv.invitationSlug;

  try {
    const { sendRetentionExpiryAlertEmail } = await import("./mailer");
    const result = await sendRetentionExpiryAlertEmail({
      invitationId: inv.id,
      invitationSlug: inv.invitationSlug,
      coupleNames,
      daysRemaining: Math.max(1, Math.ceil(remainingMs / DAY_MS)),
      expiryDateFormatted: formatDateInEventTimezone(expiresAt, getPrimaryEventTimezone(inv.eventData)),
      totalPhotos,
      recipientEmail: inv.user.email,
      recipientName: inv.user.name || coupleNames,
    });
    if (!result.success) return false;

    await prisma.invitation.update({
      where: { id: inv.id },
      data: { retentionWarningSentAt: now },
    });
    return true;
  } catch (err) {
    logger.warn(CONTEXT, "Gagal mengirim email peringatan retensi", { invitationId: inv.id, error: String(err) });
    return false;
  }
}

/** Foto candid tamu (R2 dan lokal) beserta barisnya; jam galeri `retention_cleanup_days` / `galleryExpiresAt`. */
async function purgeGuestMemories(invitationId: string): Promise<void> {
  const memories = await prisma.guestMemory.findMany({ where: { invitationId }, select: { mediaUrl: true } });
  await Promise.all(memories.map((memory) => deleteFile(memory.mediaUrl)));
  await prisma.guestMemory.deleteMany({ where: { invitationId } });
  await prisma.guestMemoryMessage.deleteMany({ where: { invitationId } });

  const publicUploads = path.join(process.cwd(), "public", "uploads");
  await Promise.all(
    [path.join(publicUploads, "guest-memories", invitationId), path.join(publicUploads, "invitations", invitationId, "memories")].map(
      (dir) => fs.promises.rm(dir, { recursive: true, force: true })
    )
  );
}

interface ExpiredInvitation extends WarningTarget {
  subdomain: string | null;
  customDomain: string | null;
}

/**
 * Menutup masa galeri: undangan diarsipkan dan DIVERIFIKASI terlebih dahulu ke NAS (bila aktif) sebelum artefak hot
 * storage apa pun dihapus, termasuk foto candid tamu. Bila arsip gagal, tidak ada data yang terlanjur hilang dan
 * undangan dicoba lagi pada eksekusi berikutnya. Catatan teks RSVP/doa & tamu dipertahankan agar rekap CSV pada
 * layar arsip klien tetap dapat diunduh kapan saja.
 */
async function archiveExpiredInvitation(inv: ExpiredInvitation, nasEnabled: boolean): Promise<ArchiveFailure | null> {
  if (nasEnabled) {
    const sync = await syncInvitationToNasArchive(inv.id);
    if (!sync.success) {
      return { invitationId: inv.id, slug: inv.invitationSlug, reason: sync.error ?? "Sinkronisasi arsip gagal" };
    }
  }

  await purgeGuestMemories(inv.id);

  await deletePublishedHtml(inv.id);
  await deleteInvitationDraft(inv.id);
  await fs.promises.rm(path.join(process.cwd(), "data", "drafts", `${inv.id}.html`), { force: true }).catch(() => {});

  const media = await prisma.invitationMedia.findMany({ where: { invitationId: inv.id }, select: { localPath: true } });
  await Promise.all(media.map((item) => (isInvitationOwnedUpload(item.localPath, inv.id) ? deleteFile(item.localPath) : Promise.resolve(false))));
  // QRIS, logo vendor, dan musik unggahan tidak tercatat di tabel media; bersihkan objek R2 & direktori lokal undangan.
  await deleteInvitationBucketObjects(inv.id);
  await fs.promises
    .rm(path.join(process.cwd(), "public", "uploads", "invitations", inv.id), { recursive: true, force: true })
    .catch(() => {});

  await prisma.invitation.update({
    where: { id: inv.id },
    data: { status: "ARCHIVED", memoriesUploadLocked: true },
  });
  invalidateInvitationLookup(inv.invitationSlug, inv.subdomain, inv.id, inv.customDomain);
  await purgeInvitationEdgeCache(inv);
  return null;
}

/** Arsip undangan dibersihkan setelah `nas_archive_retention_days` sejak acara utama. */
async function purgeExpiredArchives(now: Date, settings: LifecycleSettings, dryRun: boolean, scope: InvitationScope): Promise<number> {
  const archived = await prisma.invitation.findMany({
    where: { ...scope, status: "ARCHIVED" },
    select: { invitationSlug: true, eventData: true },
  });

  let purged = 0;
  for (const inv of archived) {
    const dates = computeLifecycleDates({ eventData: inv.eventData }, settings);
    if (!dates || now <= dates.archiveExpiresAt) continue;

    if (dryRun) {
      purged++;
    } else if (await purgeNasArchive(inv.invitationSlug)) {
      purged++;
    }
  }
  return purged;
}

/**
 * Siklus hidup undangan dengan jam terpisah, seluruhnya dari acara utama pada zona waktu acara:
 * EVENT_FINISHED (H+1), subdomain (`subdomain_grace_days`), galeri dan ARCHIVED (`retention_cleanup_days`
 * atau `galleryExpiresAt`), serta arsip (`nas_archive_retention_days`). Custom domain tidak diproses di sini:
 * resolver publiknya menegakkan `retention_custom_domain_days`.
 */
export async function runLifecycleCleanup(options: LifecycleCleanupOptions = {}): Promise<LifecycleCleanupResult> {
  const now = options.now ?? new Date();
  const dryRun = options.dryRun ?? false;
  const settings = await getLifecycleSettings();
  const scope: InvitationScope = options.invitationIds ? { id: { in: options.invitationIds } } : {};

  const transitionedInvitations = await transitionFinishedInvitations(now, settings, dryRun, scope);
  const recycledSubdomains = await releaseExpiredSubdomains(now, settings, dryRun, scope);

  const finished = await prisma.invitation.findMany({
    where: { ...scope, status: "EVENT_FINISHED" },
    select: {
      id: true,
      eventData: true,
      retentionWarningSentAt: true,
      galleryExpiresAt: true,
      invitationSlug: true,
      subdomain: true,
      customDomain: true,
      eventType: true,
      participantsJson: true,
      user: { select: { email: true, name: true } },
    },
  });

  // Undangan yang diturunkan moderasi (TAKEN_DOWN) tidak boleh dikirim email retensi maupun disalin ke arsip NAS publik
  // (yang menayangkannya kembali sebagai ARCHIVED 200 OK). Media & foto tamunya dibersihkan setelah masa retensi lewat
  // dengan status tetap TAKEN_DOWN. `memoriesUploadLocked` saja bukan penanda sudah bersih: pemilik bisa mengunci kamera
  // sebelum undangannya diturunkan, jadi sisa isi di DB ikut menentukan.
  const takenDown = await prisma.invitation.findMany({
    where: {
      ...scope,
      status: "TAKEN_DOWN",
      OR: [
        { memoriesUploadLocked: false },
        { guestMemories: { some: {} } },
        { draft: { isNot: null } },
        { media: { some: { localPath: { contains: "/invitations/" } } } },
      ],
    },
    select: {
      id: true,
      eventData: true,
      galleryExpiresAt: true,
      invitationSlug: true,
      subdomain: true,
      customDomain: true,
    },
  });
  if (!dryRun) {
    for (const inv of takenDown) {
      const dates = computeLifecycleDates({ eventData: inv.eventData, galleryExpiresAt: inv.galleryExpiresAt }, settings);
      if (!dates || now <= dates.galleryExpiresAt) continue;
      try {
        await purgeGuestMemories(inv.id);
        await deletePublishedHtml(inv.id);
        await deleteInvitationDraft(inv.id);
        await fs.promises.rm(path.join(process.cwd(), "data", "drafts", `${inv.id}.html`), { force: true }).catch(() => {});
        const media = await prisma.invitationMedia.findMany({ where: { invitationId: inv.id }, select: { localPath: true } });
        await Promise.all(media.map((item) => (isInvitationOwnedUpload(item.localPath, inv.id) ? deleteFile(item.localPath) : Promise.resolve(false))));
        await prisma.invitationMedia.deleteMany({ where: { invitationId: inv.id, localPath: { contains: "/invitations/" } } });
        await deleteInvitationBucketObjects(inv.id);
        await fs.promises.rm(path.join(process.cwd(), "public", "uploads", "invitations", inv.id), { recursive: true, force: true }).catch(() => {});
        await prisma.invitation.updateMany({ where: { id: inv.id, status: "TAKEN_DOWN" }, data: { memoriesUploadLocked: true } });
        invalidateInvitationLookup(inv.invitationSlug, inv.subdomain, inv.id, inv.customDomain);
      } catch (err) {
        logger.error(CONTEXT, "Pembersihan media undangan TAKEN_DOWN gagal", err, { invitationId: inv.id });
      }
    }
  }

  const nasEnabled = await isNasArchiveEnabled();
  const archiveFailures: ArchiveFailure[] = [];
  let archivedInvitations = 0;
  let retentionWarningsSent = 0;

  for (const inv of finished) {
    const dates = computeLifecycleDates({ eventData: inv.eventData, galleryExpiresAt: inv.galleryExpiresAt }, settings);
    if (!dates) continue;

    if (now <= dates.galleryExpiresAt) {
      if (await sendRetentionWarningIfDue(inv, dates.galleryExpiresAt, now, dryRun)) retentionWarningsSent++;
      continue;
    }

    if (dryRun) {
      archivedInvitations++;
      continue;
    }

    let failure: ArchiveFailure | null;
    try {
      failure = await archiveExpiredInvitation(inv, nasEnabled);
    } catch (err) {
      failure = { invitationId: inv.id, slug: inv.invitationSlug, reason: err instanceof Error ? err.message : String(err) };
    }
    if (failure) {
      logger.error(CONTEXT, "Arsip gagal; undangan tidak dibersihkan dan akan dicoba lagi", undefined, { ...failure });
      archiveFailures.push(failure);
    } else {
      archivedInvitations++;
    }
  }

  const purgedArchives = await purgeExpiredArchives(now, settings, dryRun, scope);

  return { transitionedInvitations, recycledSubdomains, archivedInvitations, archiveFailures, purgedArchives, retentionWarningsSent };
}

export interface StaleDataCleanupResult {
  deletedOrders: number;
  refulfilledOrders: number;
  purgedRateLimitRows: number;
  purgedWebhookLogs: number;
  purgedSimMedia: number;
  purgedFreeDrafts: number;
  purgedLeadUsers: number;
}

const FULFILLMENT_GRACE_MS = 5 * 60 * 1000;
const WEBHOOK_LOG_RETENTION_DAYS = 365;
/** Nilai bawaan retensi draf gratis bila `retention_free_draft_days` belum dikonfigurasi di AdminSetting. */
export const FREE_DRAFT_RETENTION_DAYS = 14;
/** Nilai bawaan retensi akun leads kosong bila `retention_leads_days` belum dikonfigurasi di AdminSetting. */
export const DEFAULT_LEADS_RETENTION_DAYS = 90;

/**
 * Menghapus draf gratis kedaluwarsa (melewati `retention_free_draft_days`, bawaan 14 hari sejak dibuat tanpa order terhubung).
 * Menjalankan File Cleanup Invariant 3-langkah dan membersihkan cache lookup sebelum/sesudah menghapus baris undangan di DB.
 */
export async function purgeExpiredFreeDrafts(
  now: Date = new Date(),
  dryRun: boolean = false,
): Promise<number> {
  const parsedDays = Number.parseInt(await getAdminSetting("retention_free_draft_days", ""), 10);
  const retentionDays = Number.isFinite(parsedDays) && parsedDays >= 1 ? parsedDays : FREE_DRAFT_RETENTION_DAYS;
  const cutoff = new Date(now.getTime() - retentionDays * DAY_MS);
  const expired = await prisma.invitation.findMany({
    where: {
      isFreeDraft: true,
      status: "DRAFT",
      orderId: null,
      createdAt: { lt: cutoff },
    },
    select: { id: true, invitationSlug: true, subdomain: true, customDomain: true },
  });

  if (dryRun || expired.length === 0) return expired.length;

  let purged = 0;
  for (const inv of expired) {
    try {
      // Baris DB dihapus sebelum berkas. Syaratnya sama dengan updateMany di activateFreeDraftForOrder, sehingga draf yang
      // baru saja diaktifkan pembayaran tidak lagi cocok dan berkasnya tidak tersentuh.
      const deleted = await prisma.invitation.deleteMany({
        where: { id: inv.id, isFreeDraft: true, status: "DRAFT", orderId: null },
      });
      if (deleted.count === 0) continue;

      await deletePublishedHtml(inv.id).catch(() => {});
      await deleteInvitationDraft(inv.id).catch(() => {});
      await fs.promises
        .rm(path.join(process.cwd(), "data", "drafts", `${inv.id}.html`), { force: true })
        .catch(() => {});
      await fs.promises
        .rm(path.join(process.cwd(), "public", "uploads", "invitations", inv.id), {
          recursive: true,
          force: true,
        })
        .catch(() => {});
      if (STORAGE_PROVIDER === "r2" || STORAGE_PROVIDER === "s3") {
        await deleteInvitationBucketObjects(inv.id).catch(() => {});
      }
      invalidateInvitationLookup(inv.invitationSlug, inv.subdomain, inv.id, inv.customDomain);
      purged++;
    } catch (err) {
      logger.error("LifecycleCleanup", `Gagal membersihkan draf gratis kedaluwarsa ${inv.id}`, err);
    }
  }
  return purged;
}

/**
 * Menghapus akun klien kosong (leads) yang melewati `retention_leads_days` (bawaan 90 hari, minimal 30 hari)
 * tanpa order apa pun, tanpa undangan apa pun, tanpa promo hold, dan tanpa tautan aktivasi mitra yang masih berlaku.
 */
export async function purgeStaleLeadUsers(
  now: Date = new Date(),
  dryRun: boolean = false,
  userIds?: string[],
): Promise<number> {
  const parsedDays = Number.parseInt(await getAdminSetting("retention_leads_days", ""), 10);
  const retentionDays = Number.isFinite(parsedDays) && parsedDays >= 30 ? parsedDays : DEFAULT_LEADS_RETENTION_DAYS;
  const cutoff = new Date(now.getTime() - retentionDays * DAY_MS);

  const where = {
    role: "CLIENT" as const,
    createdAt: { lt: cutoff },
    orders: { none: {} },
    invitations: { none: {} },
    promoHolds: { none: {} },
    activationTokens: { none: { consumedAt: null, expiresAt: { gt: now } } },
    ...(userIds ? { id: { in: userIds } } : {}),
  };

  if (dryRun) {
    return prisma.user.count({ where });
  }

  const deleted = await prisma.user.deleteMany({ where });
  return deleted.count;
}

/** Order PAID yang pemenuhan layanannya tidak pernah selesai (kegagalan setelah webhook) dijalankan ulang. */
async function refulfillStuckOrders(now: Date, dryRun: boolean): Promise<number> {
  const stuck = await prisma.order.findMany({
    where: { status: "PAID", fulfilledAt: null, paidAt: { lt: new Date(now.getTime() - FULFILLMENT_GRACE_MS) } },
    select: { id: true },
    take: 50,
  });
  if (dryRun) return stuck.length;

  let done = 0;
  for (const order of stuck) {
    try {
      await applyUpgradePlan(order.id);
      done++;
    } catch (err) {
      logger.error("LifecycleCleanup", `Pemenuhan ulang order ${order.id} gagal`, err);
    }
  }
  return done;
}

/**
 * Baris limiter yang sudah kedaluwarsa tidak pernah dipakai ulang bila kuncinya (mis. IP) tidak muncul lagi.
 * SQL mentah, bukan filter DateTime Prisma: kolom `expires_at` bertipe timestamptz dan adapter pg mengirim parameter
 * tanpa zona, sehingga perbandingan bergeser sebesar selisih zona waktu sesi (sama seperti rateLimitDb di lib/rateLimit.ts).
 */
async function purgeExpiredRateLimitRows(dryRun: boolean): Promise<number> {
  if (dryRun) {
    const counted = await pool.query("SELECT count(*)::int AS n FROM rate_limit_counters WHERE expires_at < now()");
    return counted.rows[0].n;
  }
  const deleted = await pool.query("DELETE FROM rate_limit_counters WHERE expires_at < now()");
  return deleted.rowCount ?? 0;
}

/** Order EXPIRED/PENDING yang melewati `retention_order_days`. Piring undangan ikut terhapus bersama undangannya (FK cascade). */
export async function runStaleDataCleanup(options: LifecycleCleanupOptions = {}): Promise<StaleDataCleanupResult> {
  const now = options.now ?? new Date();
  const dryRun = options.dryRun ?? false;

  const parsedDays = Number.parseInt(await getAdminSetting("retention_order_days", ""), 10);
  const retentionOrderDays = Number.isFinite(parsedDays) && parsedDays >= 1 ? parsedDays : 90;
  const staleCutoff = new Date(now.getTime() - retentionOrderDays * DAY_MS);
  const staleWhere = {
    OR: [
      { status: "EXPIRED" as const },
      { status: "PENDING" as const, proofImageUrl: null },
    ],
    createdAt: { lt: staleCutoff },
  };

  const refulfilledOrders = await refulfillStuckOrders(now, dryRun);
  const purgedRateLimitRows = await purgeExpiredRateLimitRows(dryRun);
  const purgedSimMedia = await purgeSimMedia(now, dryRun);
  const purgedFreeDrafts = await purgeExpiredFreeDrafts(now, dryRun);

  // Muatan webhook lengkap adalah bukti sengketa pembayaran, jadi disimpan jauh lebih lama daripada order usang.
  const staleWebhookWhere = { createdAt: { lt: new Date(now.getTime() - WEBHOOK_LOG_RETENTION_DAYS * DAY_MS) } };

  const staleOrders = await prisma.order.findMany({ where: staleWhere, select: { id: true, proofImageUrl: true } });
  if (dryRun) {
    const purgedWebhookLogs = await prisma.webhookLog.count({ where: staleWebhookWhere });
    const purgedLeadUsers = await purgeStaleLeadUsers(now, true);
    return { deletedOrders: staleOrders.length, refulfilledOrders, purgedRateLimitRows, purgedWebhookLogs, purgedSimMedia, purgedFreeDrafts, purgedLeadUsers };
  }

  let deletedOrdersCount = 0;
  for (const order of staleOrders) {
    const removed = await prisma.order.deleteMany({
      where: {
        id: order.id,
        OR: [
          { status: "EXPIRED" },
          { status: "PENDING", proofImageUrl: null },
        ],
      },
    });
    if (removed.count > 0) {
      deletedOrdersCount += removed.count;
      if (order.proofImageUrl) await deleteFile(order.proofImageUrl);
    }
  }
  const tokenCutoff = new Date(now.getTime() - 7 * DAY_MS);
  await prisma.emailOtpToken.deleteMany({ where: { expiresAt: { lt: tokenCutoff } } }).catch(() => {});
  await prisma.clientActivationToken.deleteMany({ where: { expiresAt: { lt: tokenCutoff } } }).catch(() => {});

  const purgedWebhookLogs = (await prisma.webhookLog.deleteMany({ where: staleWebhookWhere })).count;
  const purgedLeadUsers = await purgeStaleLeadUsers(now, false);
  return { deletedOrders: deletedOrdersCount, refulfilledOrders, purgedRateLimitRows, purgedWebhookLogs, purgedSimMedia, purgedFreeDrafts, purgedLeadUsers };
}

/** Foto simulasi pratinjau builder (public/uploads/builder-sim) yang lebih tua dari SIM_MEDIA_MAX_AGE_DAYS. */
async function purgeSimMedia(now: Date, dryRun: boolean): Promise<number> {
  const dir = path.join(process.cwd(), "public", "uploads", "builder-sim");
  const files = await fs.promises.readdir(dir).catch((err: NodeJS.ErrnoException) => {
    if (err.code === "ENOENT") return [] as string[];
    throw err;
  });
  const cutoff = now.getTime() - SIM_MEDIA_MAX_AGE_DAYS * DAY_MS;
  let purged = 0;
  for (const file of files) {
    if (!/^[a-f0-9]{24}\.webp$/.test(file)) continue;
    const full = path.join(dir, file);
    if ((await fs.promises.stat(full)).mtimeMs >= cutoff) continue;
    if (!dryRun) {
      await fs.promises.rm(full, { force: true });
      await unshareFiles(full);
    }
    purged++;
  }
  return purged;
}
