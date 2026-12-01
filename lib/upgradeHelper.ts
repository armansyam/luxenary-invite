import { prisma } from "@/lib/prisma";
import { sendInvoiceEmail } from "@/lib/mailer";
import { getPlanMemoriesQuota, hasPlanCapability } from "./settings";
import { extendGalleryExpiry } from "@/lib/lifecycleDates";
import { getLifecycleSettings } from "@/lib/lifecycleSettings";
import { activateFreeDraftForOrder } from "@/lib/freeDraftActivation";
import { isPartnerWholesaleInvoice, PARTNER_WHOLESALE_INVOICE_PREFIX } from "@/lib/clientActivation";
import { parseFeatureSettings } from "@/lib/featureSettings";
import { invalidateInvitationLookup } from "@/lib/cache";
import { purgeInvitationEdgeCache } from "@/lib/cloudflare";
import { buildAndSavePublishedHtml } from "@/lib/staticPublisher";
import type { PlanType, Prisma } from "@prisma/client";
import { logger } from "@/lib/logger";

const PLAN_RANK: Record<PlanType, number> = { TIER_1: 1, TIER_2: 2, TIER_3: 3 };

/** Pembayaran upgrade yang masuk setelah pembeli sudah memegang paket yang sama atau lebih tinggi tidak boleh menurunkannya. */
function isHigherPlan(target: PlanType, current: PlanType | null | undefined): boolean {
  return PLAN_RANK[target] > (current ? PLAN_RANK[current] : 0);
}

/** Bentuk butir `orders.itemsJson` yang ditulis checkout-bundle. */
type BundleItem = {
  type: string;
  targetPlan?: PlanType;
  photos?: number;
  days?: number;
  months?: number;
};

/**
 * applyBundleFulfillment
 * Memproses pemenuhan pesanan multi-layanan (itemsJson) secara atomik dalam 1 transaksi database.
 * Urutan eksekusi presisi:
 * 1. UPGRADE TIER DAHULU (akun dinaikkan ke tier baru)
 * 2. TOP-UP KUOTA FOTO (menambah kolom extraMemoriesQuota)
 * 3. PERPANJANGAN GALERI (menambah kolom extraGalleryDays & menghitung galleryExpiresAt pasca acara)
 */
export async function applyBundleFulfillment(paidOrderId: string): Promise<boolean> {
  const order = await prisma.order.findUnique({
    where: { id: paidOrderId },
    select: {
      id: true,
      userId: true,
      linkedInvitationId: true,
      targetPlanType: true,
      itemsJson: true,
    },
  });

  if (!order || !Array.isArray(order.itemsJson) || order.itemsJson.length === 0) return false;
  const items = order.itemsJson as BundleItem[];

  // Cari undangan terkait
  const invitation = await prisma.invitation.findFirst({
    where: order.linkedInvitationId ? { id: order.linkedInvitationId } : { userId: order.userId },
    orderBy: { createdAt: "desc" },
    include: {
      order: { select: { id: true, planType: true } },
    },
  });

  if (!invitation) {
    logger.error("BundleFulfillment", "Undangan untuk order add-on tidak ditemukan; pemenuhan dilewati", undefined, { orderId: paidOrderId });
    return false;
  }

  let didUpgradePlan = false;
  await prisma.$transaction(async (tx) => {
    // 1. Eksekusi UPGRADE jika ada
    let effectivePlan: PlanType | null | undefined = invitation.order?.planType;
    let previousPlan: PlanType | null | undefined = invitation.order?.planType;
    const upgradeItem = items.find(i => i.type === "UPGRADE");
    const targetPlan = upgradeItem?.targetPlan || order.targetPlanType;
    if (targetPlan) {
      if (!invitation.orderId) {
        throw new Error(`Undangan ${invitation.id} tidak memiliki order paket dasar; upgrade dari order ${paidOrderId} tidak dapat diterapkan`);
      }
      const base = await tx.order.findUnique({ where: { id: invitation.orderId }, select: { planType: true } });
      previousPlan = base?.planType ?? previousPlan;
      effectivePlan = base?.planType ?? effectivePlan;
      if (isHigherPlan(targetPlan, base?.planType)) {
        await tx.order.update({
          where: { id: invitation.orderId },
          data: { planType: targetPlan },
        });
        effectivePlan = targetPlan;
        didUpgradePlan = true;
      } else {
        logger.warn("BundleFulfillment", "Upgrade lunas tetapi paket undangan sudah sama atau lebih tinggi; paket tidak diturunkan", {
          orderId: paidOrderId, current: base?.planType, target: targetPlan,
        });
      }
    }

    let updatedFeatureSettings: Record<string, unknown> | undefined = undefined;
    if (didUpgradePlan && effectivePlan) {
      const hadMemories = await hasPlanCapability(previousPlan, "guest_memories");
      const nowHasMemories = await hasPlanCapability(effectivePlan, "guest_memories");
      const parsedFs = parseFeatureSettings(invitation.featureSettings);
      if (!hadMemories && nowHasMemories && parsedFs.showGuestMemories === false) {
        updatedFeatureSettings = { ...parsedFs, showGuestMemories: true };
      }
    }

    // 2. Eksekusi TOP-UP KUOTA FOTO jika ada
    const topupItem = items.find(i => i.type === "MEMORIES_TOPUP");
    const addedPhotos = topupItem && typeof topupItem.photos === "number" && topupItem.photos > 0 ? topupItem.photos : 0;

    // 3. Eksekusi PERPANJANGAN GALERI jika ada
    const extItem = items.find(i => i.type === "GALLERY_EXTENSION");
    const extraDays = extItem ? Number(extItem.days) || (Number(extItem.months) ? Number(extItem.months) * 30 : 30) : 0;
    const newExpiry = extItem ? extendGalleryExpiry(invitation, extraDays, await getLifecycleSettings()) : null;

    // 4. Simpan seluruh pembaruan ke invitation (reset retentionWarningSentAt agar peringatan H-3 terkirim ulang untuk tenggat baru)
    const updated = await tx.invitation.update({
      where: { id: invitation.id },
      data: {
        extraMemoriesQuota: { increment: addedPhotos },
        extraGalleryDays: { increment: extraDays },
        ...(newExpiry ? { galleryExpiresAt: newExpiry, memoriesUploadLocked: false, retentionWarningSentAt: null } : {}),
        ...(updatedFeatureSettings ? { featureSettings: updatedFeatureSettings as Prisma.InputJsonValue } : {}),
      },
      select: { extraMemoriesQuota: true, memoriesNotifiedMilestones: true },
    });
    if (addedPhotos > 0) {
      await rearmQuotaMilestones(tx, invitation.id, effectivePlan, updated.extraMemoriesQuota, updated.memoriesNotifiedMilestones);
    }
  });

  invalidateInvitationLookup(invitation.invitationSlug, invitation.subdomain, invitation.id, invitation.customDomain);
  if (didUpgradePlan && (invitation.status === "PUBLISHED" || invitation.status === "EVENT_FINISHED")) {
    try {
      await buildAndSavePublishedHtml(invitation.id);
      await purgeInvitationEdgeCache(invitation);
    } catch (err) {
      logger.error("BundleFulfillment", "Gagal membangun ulang HTML terbit pasca-upgrade", err, { invitationId: invitation.id });
    }
  }

  return true;
}

/**
 * Setelah kuota foto bertambah, ambang notifikasi di atas persentase pemakaian baru dibuka lagi agar pemilik
 * diberi tahu kembali saat roll yang lebih besar mendekati penuh.
 */
async function rearmQuotaMilestones(
  tx: Prisma.TransactionClient,
  invitationId: string,
  planType: string | null | undefined,
  extraQuota: number,
  milestones: number[],
): Promise<void> {
  const planQuota = await getPlanMemoriesQuota(planType);
  const baseQuota = planQuota.totalQuota > 0 ? planQuota.totalQuota : planQuota.maxContributors * planQuota.shotsQuota;
  const totalQuota = baseQuota + extraQuota;
  const photos = await tx.guestMemory.count({ where: { invitationId } });
  const usagePercent = totalQuota > 0 ? (photos / totalQuota) * 100 : 0;
  const kept = milestones.filter((m) => m <= usagePercent);
  if (kept.length !== milestones.length) {
    await tx.invitation.update({ where: { id: invitationId }, data: { memoriesNotifiedMilestones: kept } });
  }
}


/**
 * purgeObsoleteUserOrders
 * Menutup draf order paket baru (NEW) lain yang masih PENDING pada kanal penagihan yang sama
 * (mandiri INV-LUX-... tidak menyentuh tagihan grosir Mitra INV-WO-..., dan sebaliknya).
 */
export async function purgeObsoleteUserOrders(userId: string, currentOrderId: string): Promise<void> {
  try {
    const current = await prisma.order.findUnique({
      where: { id: currentOrderId },
      select: { invoiceNumber: true },
    });
    const isPartnerChannel = isPartnerWholesaleInvoice(current?.invoiceNumber);
    const channelFilter = isPartnerChannel
      ? { invoiceNumber: { startsWith: PARTNER_WHOLESALE_INVOICE_PREFIX } }
      : { NOT: { invoiceNumber: { startsWith: PARTNER_WHOLESALE_INVOICE_PREFIX } } };
    const others = { userId, id: { not: currentOrderId }, orderType: "NEW" as const, ...channelFilter };
    // Hanya draf yang tidak pernah sampai ke gateway dan tanpa bukti transfer yang dihapus. Order yang pernah punya sesi
    // gateway atau bukti tetap disimpan (ditandai EXPIRED): QR lamanya bisa saja tetap dibayar, dan webhook
    // pelunasan (settlementSourceStatuses) membutuhkan barisnya. Baris lama dibersihkan runStaleDataCleanup.
    const pendingOthers = await prisma.order.findMany({
      where: { ...others, status: "PENDING" },
      select: { id: true },
    });
    const pendingOtherIds = pendingOthers.map((o) => o.id);
    if (pendingOtherIds.length > 0) {
      await prisma.promoHold.updateMany({
        where: { orderId: { in: pendingOtherIds }, status: "HELD" },
        data: { status: "RELEASED" },
      });
    }
    const deleted = await prisma.order.deleteMany({
      where: { ...others, status: "PENDING", gatewayTxId: null, proofImageUrl: null },
    });
    // Order yang dibayar bisa paket atau add-on; yang pasti, akun ini sudah punya paket lunas sehingga order paket lain
    // tidak dapat dilunasi (settleOrderAsPaid). Order berbukti mungkin sudah ditransfer dan perlu dicek untuk refund.
    const expiredWithProof = await prisma.order.updateMany({
      where: { ...others, status: "PENDING", proofImageUrl: { not: null } },
      data: { status: "EXPIRED", rejectReason: "Akun ini sudah punya paket lunas. Bukti transfer order ini perlu dicek untuk pengembalian dana." },
    });
    const expired = await prisma.order.updateMany({
      where: { ...others, status: "PENDING" },
      data: { status: "EXPIRED", rejectReason: "Ditutup karena akun ini sudah punya paket lunas." },
    });
    if (deleted.count + expired.count + expiredWithProof.count > 0) {
      logger.info("PurgeObsoleteOrders", "Order paket usang dibereskan", { userId, deleted: deleted.count, expired: expired.count, expiredWithProof: expiredWithProof.count });
    }
  } catch (err) {
    logger.error("PurgeObsoleteOrders", "Pembersihan order usang pengguna gagal", err);
  }
}

/**
 * applyUpgradePlan
 * Dipanggil setelah order berhasil PAID (upgrade, perpanjangan galeri, top-up kuota, bundle, email lunas).
 *
 * Idempoten: pemenuhan diklaim lewat `fulfilledAt` sehingga pemanggilan ganda (webhook ulang, polling, cron)
 * tidak melipatgandakan kuota atau hari galeri. Bila pemenuhan gagal, klaim dilepas dan error dilempar ulang
 * agar webhook dicoba lagi gateway dan sapuan cron dapat mengulanginya.
 *
 * @param paidOrderId - ID order yang sudah PAID
 */
export async function applyUpgradePlan(paidOrderId: string): Promise<void> {
  const claimed = await prisma.order.updateMany({
    where: { id: paidOrderId, status: "PAID", fulfilledAt: null },
    data: { fulfilledAt: new Date() },
  });
  if (claimed.count === 0) return;

  try {
    await runPaidOrderFulfillment(paidOrderId);
  } catch (err) {
    await prisma.order.updateMany({ where: { id: paidOrderId }, data: { fulfilledAt: null } });
    throw err;
  }
}

async function runPaidOrderFulfillment(paidOrderId: string): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: paidOrderId },
    include: {
      user: {
        select: {
          email: true,
          name: true,
          provisionedByPartnerId: true,
          provisionedByPartner: { select: { email: true, name: true } },
        },
      },
    },
  });

  if (!order) return;

  // Hanya order paket baru (NEW) yang menutup draf paket NEW lain & mengaktifkan Draf Gratis;
  // pembayaran upgrade/add-on pada undangan #1 tidak boleh menghapus draf pembelian undangan #2.
  if (order.userId && order.orderType === "NEW") {
    await purgeObsoleteUserOrders(order.userId, paidOrderId);
    await activateFreeDraftForOrder(paidOrderId, order.userId);
  }

  // Add-on dan upgrade dari checkout terpadu selalu membawa itemsJson; upgrade lama (/api/payments/upgrade) tidak.
  // Custom domain (requestedDomain) tidak dipasang otomatis: admin mengaktifkannya, atau klien lewat verifikasi DNS.
  if (Array.isArray(order.itemsJson) && order.itemsJson.length > 0) {
    await applyBundleFulfillment(paidOrderId);
  } else if (order.orderType === "UPGRADE" && order.linkedInvitationId && order.targetPlanType) {
    const invitation = await prisma.invitation.findUnique({
      where: { id: order.linkedInvitationId },
      select: {
        id: true,
        status: true,
        invitationSlug: true,
        subdomain: true,
        customDomain: true,
        featureSettings: true,
        orderId: true,
        order: { select: { planType: true } },
      },
    });
    if (!invitation?.orderId) {
      logger.error("PaymentFulfillment", "Undangan atau order paket dasar untuk upgrade tidak ditemukan", undefined, { orderId: paidOrderId });
    } else if (isHigherPlan(order.targetPlanType, invitation.order?.planType)) {
      const previousPlan = invitation.order?.planType;
      await prisma.order.update({
        where: { id: invitation.orderId },
        data: { planType: order.targetPlanType },
      });
      const hadMemories = await hasPlanCapability(previousPlan, "guest_memories");
      const nowHasMemories = await hasPlanCapability(order.targetPlanType, "guest_memories");
      const parsedFs = parseFeatureSettings(invitation.featureSettings);
      if (!hadMemories && nowHasMemories && parsedFs.showGuestMemories === false) {
        await prisma.invitation.update({
          where: { id: invitation.id },
          data: { featureSettings: { ...parsedFs, showGuestMemories: true } as Prisma.InputJsonValue },
        });
      }
      invalidateInvitationLookup(invitation.invitationSlug, invitation.subdomain, invitation.id, invitation.customDomain);
      if (invitation.status === "PUBLISHED" || invitation.status === "EVENT_FINISHED") {
        try {
          await buildAndSavePublishedHtml(invitation.id);
          await purgeInvitationEdgeCache(invitation);
        } catch (err) {
          logger.error("PaymentFulfillment", "Gagal membangun ulang HTML terbit pasca-upgrade", err, { invitationId: invitation.id });
        }
      }
    } else {
      logger.warn("PaymentFulfillment", "Upgrade lunas tetapi paket undangan sudah sama atau lebih tinggi; paket tidak diturunkan", {
        orderId: paidOrderId, current: invitation.order?.planType, target: order.targetPlanType,
      });
    }
  }

  // Email lunas dikirim setelah pemenuhan berhasil: bila pemenuhan gagal, klaim dilepas dan dicoba ulang (cron),
  // sehingga email sebelum pemenuhan akan terkirim berulang kali.
  // Privasi harga grosir B2B: hanya tagihan grosir resmi Mitra WO (INV-WO-...) yang kuitansinya dikirim ke
  // email Mitra (pembayar). Pembelian mandiri klien (INV-LUX-..., UPG-..., BDL-...) tetap dikirim langsung ke klien.
  const isPartnerWholesaleOrder = Boolean(
    order.orderType === "NEW" &&
    isPartnerWholesaleInvoice(order.invoiceNumber) &&
    order.user?.provisionedByPartnerId,
  );
  const invoiceRecipientEmail = isPartnerWholesaleOrder
    ? order.user?.provisionedByPartner?.email?.trim() || null
    : order.user?.email?.trim() || null;
  const invoiceRecipientName = isPartnerWholesaleOrder
    ? order.user?.provisionedByPartner?.name || undefined
    : order.user?.name || undefined;

  if (invoiceRecipientEmail) {
    sendInvoiceEmail({
      orderId: order.id,
      orderType: order.orderType,
      plan: order.planType,
      amount: Number(order.amount),
      paymentMethod: order.paymentMethod || "QRIS / Payment Gateway",
      recipientEmail: invoiceRecipientEmail,
      recipientName: invoiceRecipientName,
      type: "PAID",
    }).catch((err) => logger.error("PaymentFulfillment", "Email invoice PAID gagal dikirim", err));
  }
}
