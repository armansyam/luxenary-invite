import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { getGatewayById, getActiveGateway } from "@/lib/gatewayRegistry";
import { applyUpgradePlan } from "@/lib/upgradeHelper";
import { paymentEmitter } from "@/lib/paymentEvents";
import { releaseOrderPromoHold } from "@/lib/marketing";
import { GATEWAY_CLAIM_PREFIX } from "@/lib/paymentSession";
import { isGatewayAmountValid, isOrderPaid, settleOrderAsPaid, settlementSourceStatuses } from "@/lib/paymentSettlement";

const CONTEXT = "PaymentReconcile";
/** Midtrans menetapkan status akhir tidak lama setelah QR habis; sesudah jendela ini tidak ada lagi yang berubah. */
const LOOKBACK_MS = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 100;

export interface PaymentReconcileResult {
  checked: number;
  settled: string[];
  /** Order tanpa pembayaran yang ditutup pada eksekusi ini. */
  expired: string[];
  /** Uang diterima tetapi order tidak dapat dilunasi otomatis; hanya yang baru ditemukan pada eksekusi ini. */
  needsReview: Array<{ orderId: string; invoiceNumber: string; reason: "amount_mismatch" | "paid_on_closed_order" }>;
  failed: number;
}

/**
 * Menanyakan status sesi gateway terakhir ke Midtrans untuk order yang belum lunas. Menutup celah webhook yang tidak
 * pernah sampai sementara pembeli sudah menutup halaman: tanpa ini uang masuk tanpa order lunas.
 * `orderIds` membatasi cakupan untuk uji integrasi.
 */
export async function reconcileGatewayPayments(options: { now?: Date; orderIds?: string[] } = {}): Promise<PaymentReconcileResult> {
  const now = options.now ?? new Date();
  const orders = await prisma.order.findMany({
    where: {
      ...(options.orderIds ? { id: { in: options.orderIds } } : {}),
      status: { in: ["PENDING", "EXPIRED"] },
      gatewayTxId: { not: null },
      NOT: { gatewayTxId: { startsWith: GATEWAY_CLAIM_PREFIX } },
      gatewaySessionExpiresAt: { gt: new Date(now.getTime() - LOOKBACK_MS) },
    },
    orderBy: { gatewaySessionExpiresAt: "desc" },
    take: BATCH_SIZE,
  });

  const result: PaymentReconcileResult = { checked: orders.length, settled: [], expired: [], needsReview: [], failed: 0 };
  for (const order of orders) {
    try {
      const gateway = order.gatewayId ? await getGatewayById(order.gatewayId) : await getActiveGateway();
      const status = await gateway.verify(order.gatewayTxId!);
      // Cadangan bila notifikasi expire/cancel dari Midtrans tidak pernah sampai.
      if (status.status === "FAILED") await expireUnpaidOrder(order, result);
      if (status.status !== "PAID") continue;

      if (status.grossAmount === undefined || !isGatewayAmountValid(order, status.grossAmount)) {
        await flagForReview(order, "amount_mismatch", status.grossAmount, result);
        continue;
      }
      const sources = await settlementSourceStatuses(order);
      const settled = sources !== null && (await settleOrderAsPaid(order.id, { paymentMethod: "GATEWAY" }, { from: sources }));
      if (!settled) {
        if (!(await isOrderPaid(order.id))) await flagForReview(order, "paid_on_closed_order", status.grossAmount, result);
        continue;
      }

      await applyUpgradePlan(order.id);
      paymentEmitter.emit(order.id, { status: "PAID", planType: order.planType, orderType: order.orderType });
      logger.warn(CONTEXT, "Order dilunasi lewat rekonsiliasi karena webhook tidak pernah sampai", { orderId: order.id, invoiceNumber: order.invoiceNumber });
      result.settled.push(order.id);
    } catch (err) {
      result.failed++;
      logger.error(CONTEXT, "Rekonsiliasi order gagal; dicoba lagi pada eksekusi berikutnya", err, { orderId: order.id });
    }
  }

  // Batas hidup 24 jam ditegakkan di sini juga, tanpa menunggu ada yang membuka halaman pembayaran atau dasbor admin.
  // Dijalankan sesudah pengecekan gateway agar uang yang sudah masuk dilunasi lebih dulu.
  const overdue = await prisma.order.findMany({
    where: {
      ...(options.orderIds ? { id: { in: options.orderIds } } : {}),
      status: "PENDING",
      proofImageUrl: null,
      expiredAt: { lt: now },
    },
    take: BATCH_SIZE,
  });
  for (const order of overdue) await expireUnpaidOrder(order, result);
  return result;
}

/** Bersyarat PENDING tanpa bukti: order yang baru lunas atau baru menerima bukti transfer tidak ditimpa. */
async function expireUnpaidOrder(order: { id: string; planType: string }, result: PaymentReconcileResult): Promise<void> {
  const closed = await prisma.order.updateMany({
    where: { id: order.id, status: "PENDING", proofImageUrl: null },
    data: { status: "EXPIRED" },
  });
  if (closed.count === 0) return;
  await releaseOrderPromoHold(order.id);
  paymentEmitter.emit(order.id, { status: "EXPIRED", planType: order.planType });
  result.expired.push(order.id);
}

/** Dicatat sekali per transaksi di webhook_logs agar eksekusi berulang tidak mengirim peringatan yang sama. */
async function flagForReview(
  order: { id: string; invoiceNumber: string; gatewayTxId: string | null },
  reason: "amount_mismatch" | "paid_on_closed_order",
  grossAmount: number | undefined,
  result: PaymentReconcileResult
): Promise<void> {
  const known = await prisma.webhookLog.findFirst({
    where: { status: reason, payload: { path: ["transaction_id"], equals: order.gatewayTxId! } },
    select: { id: true },
  });
  if (known) return;
  await prisma.webhookLog.create({
    data: {
      source: "reconcile",
      event: "status_settlement",
      payload: { order_id: order.id, transaction_id: order.gatewayTxId, gross_amount: grossAmount ?? null },
      status: reason,
      processedAt: new Date(),
    },
  });
  logger.error(CONTEXT, "Pembayaran diterima tetapi order tidak dapat dilunasi otomatis; perlu ditinjau manual", undefined, { orderId: order.id, reason, grossAmount });
  result.needsReview.push({ orderId: order.id, invoiceNumber: order.invoiceNumber, reason });
}
