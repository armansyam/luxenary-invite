import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { computeGatewayCharge } from "@/lib/paymentFees";
import type { PaymentGateway } from "@/lib/gateways/types";
import type { Prisma } from "@prisma/client";

export const GATEWAY_CLAIM_PREFIX = "claim:";
/** Klaim yang lebih tua dari ini dianggap ditinggalkan proses yang mati dan boleh diambil alih. */
const GATEWAY_CLAIM_TTL_MS = 30_000;

/** Nilai sementara `Order.gatewayTxId` selama satu proses mengganti sesi gateway; bukan ID transaksi di gateway. */
export function isGatewayClaim(gatewayTxId: string | null | undefined): boolean {
  return Boolean(gatewayTxId?.startsWith(GATEWAY_CLAIM_PREFIX));
}

interface GatewaySessionOrder {
  id: string;
  gatewayId: string | null;
  gatewayTxId: string | null;
}

/**
 * Mengambil hak tunggal mengganti sesi gateway order. ID transaksi lama dilepas dari order SEBELUM gateway dihubungi:
 * notifikasi cancel-nya bisa tiba lebih cepat daripada sesi baru tersimpan, dan tanpa ini webhook mematikan order.
 * Null bila order tidak lagi PENDING, sesinya sudah diganti, atau proses lain sedang memegang klaim.
 */
async function claimGatewaySession(order: GatewaySessionOrder): Promise<string | null> {
  if (isGatewayClaim(order.gatewayTxId) && Number(order.gatewayTxId!.split(":")[1]) > Date.now() - GATEWAY_CLAIM_TTL_MS) {
    return null;
  }
  const claim = `${GATEWAY_CLAIM_PREFIX}${Date.now()}:${randomUUID()}`;
  const claimed = await prisma.order.updateMany({
    where: { id: order.id, status: "PENDING", gatewayTxId: order.gatewayTxId },
    data: { gatewayTxId: claim },
  });
  return claimed.count > 0 ? claim : null;
}

async function releaseGatewayClaim(orderId: string, claim: string, gatewayTxId: string | null): Promise<void> {
  await prisma.order.updateMany({ where: { id: orderId, gatewayTxId: claim }, data: { gatewayTxId } });
}

async function cancelAtGateway(order: GatewaySessionOrder, gatewayTxId: string): Promise<{ success: boolean; error?: string }> {
  const { getGatewayById, getActiveGateway } = await import("@/lib/gatewayRegistry");
  const gateway = order.gatewayId ? await getGatewayById(order.gatewayId) : await getActiveGateway();
  return gateway.cancel(gatewayTxId);
}

export type CloseGatewaySessionResult = "closed" | "paid" | "failed" | "busy";

/**
 * Membatalkan sesi gateway aktif karena rincian order akan berubah. Setelah "closed" order memegang klaim; pemanggil
 * wajib menulis `gatewayTxId: null` bersama rincian barunya. Hasil lain membiarkan sesi lama seperti semula.
 */
export async function closeGatewaySession(order: GatewaySessionOrder): Promise<CloseGatewaySessionResult> {
  const claim = await claimGatewaySession(order);
  if (!claim) return "busy";
  if (!order.gatewayTxId || isGatewayClaim(order.gatewayTxId)) return "closed";

  let result: { success: boolean; error?: string };
  try {
    result = await cancelAtGateway(order, order.gatewayTxId);
  } catch (err) {
    logger.error("GatewaySession", "Pembatalan sesi gateway gagal", err, { orderId: order.id });
    result = { success: false };
  }
  if (result.success) return "closed";
  await releaseGatewayClaim(order.id, claim, order.gatewayTxId);
  return result.error?.includes("terbayar") ? "paid" : "failed";
}

export type OpenGatewaySessionResult =
  | { status: "opened"; session: ConcurrentGatewaySession; chargedAmount: number }
  | { status: "shared"; session: ConcurrentGatewaySession; chargedAmount: number }
  | { status: "paid" | "closed" | "busy" };

/**
 * Mengganti sesi gateway order: sesi lama dibatalkan, sesi baru diterbitkan dan disimpan. Hanya pemegang klaim yang
 * menghubungi gateway, sehingga satu order tidak pernah punya dua QR hidup; permintaan bersamaan memakai sesi pemenang.
 * Batas hidup order (expiredAt) tidak disentuh dan sesi tidak pernah melewatinya.
 */
export async function openGatewaySession(
  order: GatewaySessionOrder,
  gateway: PaymentGateway,
  gatewayId: string,
  appUrl: string,
): Promise<OpenGatewaySessionResult> {
  const claim = await claimGatewaySession(order);
  if (!claim) {
    const session = await awaitConcurrentGatewaySession(order.id, gatewayId, order.gatewayTxId, { attempts: 20 });
    if (!session) return { status: "busy" };
    const current = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { chargedAmount: true, amount: true } });
    return { status: "shared", session, chargedAmount: Number(current.chargedAmount ?? current.amount) };
  }

  const previousTxId = isGatewayClaim(order.gatewayTxId) ? null : order.gatewayTxId;
  if (previousTxId) {
    let cancelled: { success: boolean; error?: string };
    try {
      cancelled = await cancelAtGateway(order, previousTxId);
    } catch (err) {
      cancelled = { success: false, error: err instanceof Error ? err.message : String(err) };
    }
    if (!cancelled.success && cancelled.error?.includes("terbayar")) {
      await releaseGatewayClaim(order.id, claim, previousTxId);
      return { status: "paid" };
    }
    if (!cancelled.success) {
      logger.warn("GatewaySession", "Pembatalan sesi gateway lama gagal; sesi baru tetap dibuat", { orderId: order.id, error: cancelled.error });
    }
  }

  let init: Awaited<ReturnType<PaymentGateway["init"]>>;
  let chargedAmount: number;
  let expiryMs: number;
  try {
    // Dibaca ulang di bawah klaim: nominal bisa berubah di antara pembacaan order dan pengambilan klaim.
    const current = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { amount: true, expiredAt: true } });
    const charge = await computeGatewayCharge(Number(current.amount));
    chargedAmount = charge.finalAmount;
    init = await gateway.init(order.id, chargedAmount, appUrl, previousTxId !== null);
    expiryMs = Math.min(init.expiryTimestamp ?? Date.now() + charge.expiryMinutes * 60_000, current.expiredAt?.getTime() ?? Infinity);
  } catch (err) {
    // Bukan dikembalikan ke previousTxId: sesi itu sudah dibatalkan dan notifikasinya akan mematikan order.
    await releaseGatewayClaim(order.id, claim, null);
    throw err;
  }

  const gatewayTxId = init.gatewayTxId || order.id;
  // Bersyarat klaim dan PENDING: order yang lunas, ditutup, atau diambil alih selama init tidak boleh ditimpa.
  const saved = await prisma.order.updateMany({
    where: { id: order.id, status: "PENDING", gatewayTxId: claim },
    data: {
      paymentMethod: "GATEWAY",
      rejectReason: null,
      gatewayId,
      gatewayTxId,
      // Nominal yang benar-benar ditagihkan (termasuk biaya layanan mode BUYER), dipakai webhook untuk validasi.
      chargedAmount,
      gatewayQrString: init.qrString ?? null,
      gatewayCheckoutUrl: init.qrString ? null : (init.checkoutUrl ?? null),
      gatewaySessionExpiresAt: new Date(expiryMs),
    },
  });
  if (saved.count === 0) {
    const orphan = await gateway.cancel(gatewayTxId);
    if (!orphan.success) {
      logger.error("GatewaySession", "Sesi gateway tanpa order aktif gagal dibatalkan", undefined, { orderId: order.id, gatewayTxId, error: orphan.error });
    }
    return { status: "closed" };
  }

  return {
    status: "opened",
    chargedAmount,
    session: { qrString: init.qrString, checkoutUrl: init.checkoutUrl, sessionId: init.sessionId, expiryTimestamp: expiryMs },
  };
}

/**
 * Menutup order PENDING tanpa bukti transfer yang digantikan tagihan baru. Sesi gateway-nya dibatalkan lebih dulu agar
 * QR lama tidak bisa dibayar; order yang ternyata sudah terbayar di gateway dibiarkan PENDING supaya webhook
 * melunasinya. Gagal menghubungi gateway tidak menghalangi penutupan: pelunasan terlambat atas order EXPIRED tetap
 * diproses webhook (settlementSourceStatuses). Mengembalikan jumlah order yang ditutup.
 */
export async function expireSupersededOrders(where: Prisma.OrderWhereInput, rejectReason: string): Promise<number> {
  const stale = await prisma.order.findMany({
    where: { ...where, status: "PENDING", proofImageUrl: null },
    select: { id: true, gatewayId: true, gatewayTxId: true },
  });

  let expired = 0;
  for (const order of stale) {
    if (order.gatewayTxId) {
      try {
        const { getGatewayById, getActiveGateway } = await import("@/lib/gatewayRegistry");
        const gateway = order.gatewayId ? await getGatewayById(order.gatewayId) : await getActiveGateway();
        const result = await gateway.cancel(order.gatewayTxId);
        if (!result.success && result.error?.includes("terbayar")) continue;
      } catch (err) {
        logger.error("ExpireSuperseded", "Pembatalan sesi gateway gagal; order tetap ditutup", err, { orderId: order.id });
      }
    }
    const closed = await prisma.order.updateMany({ where: { id: order.id, status: "PENDING" }, data: { status: "EXPIRED", rejectReason } });
    expired += closed.count;
  }
  return expired;
}

export interface ConcurrentGatewaySession {
  qrString?: string;
  checkoutUrl?: string;
  sessionId?: string;
  expiryTimestamp: number;
}

/**
 * Dua permintaan bersamaan untuk order yang sama (klik ganda, dua perangkat): hanya pemegang klaim yang menghubungi
 * gateway. Fungsi ini menunggu sebentar dan mengembalikan sesi pemenang; null bila tidak ada sesi baru. `previousTxId`
 * adalah sesi yang sudah ada sebelum permintaan ini (dan sudah dibatalkan): sesi itu tidak boleh dikembalikan.
 */
export async function awaitConcurrentGatewaySession(
  orderId: string,
  gatewayId: string,
  previousTxId: string | null,
  { attempts = 6, delayMs = 400 }: { attempts?: number; delayMs?: number } = {}
): Promise<ConcurrentGatewaySession | null> {
  for (let i = 0; i < attempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true, gatewayId: true, gatewayTxId: true, gatewayQrString: true, gatewayCheckoutUrl: true, gatewaySessionExpiresAt: true },
    });
    if (!order || order.status !== "PENDING") return null;
    const live =
      order.gatewayId === gatewayId &&
      order.gatewayTxId !== previousTxId &&
      !isGatewayClaim(order.gatewayTxId) &&
      order.gatewaySessionExpiresAt !== null &&
      order.gatewaySessionExpiresAt.getTime() > Date.now() &&
      (order.gatewayQrString || order.gatewayCheckoutUrl);
    if (live) {
      return {
        qrString: order.gatewayQrString ?? undefined,
        checkoutUrl: order.gatewayCheckoutUrl ?? undefined,
        sessionId: order.gatewayTxId ?? undefined,
        expiryTimestamp: order.gatewaySessionExpiresAt!.getTime(),
      };
    }
  }
  return null;
}
