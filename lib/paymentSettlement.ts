import { Prisma, type OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { processOrderPaidMarketing } from "@/lib/marketing";
import { triggerPartnerClientActivationOnPaid } from "@/lib/clientActivation";
import { isGatewayClaim } from "@/lib/paymentSession";
import { logger } from "@/lib/logger";

type AmountLike = Prisma.Decimal | number | string;

/**
 * Validasi nominal yang dibayar di gateway terhadap nominal yang benar-benar ditagihkan.
 * - `chargedAmount` (nominal yang dikirim ke gateway saat init, termasuk biaya layanan BUYER) wajib sama persis.
 * - Order tanpa `chargedAmount` (dibuat sebelum kolom ini ada) hanya boleh dibayar >= `amount`.
 */
export function isGatewayAmountValid(
  order: { amount: AmountLike; chargedAmount: AmountLike | null },
  paidAmount: number
): boolean {
  if (!Number.isFinite(paidAmount) || paidAmount <= 0) return false;
  if (order.chargedAmount !== null && order.chargedAmount !== undefined) {
    return paidAmount === Number(order.chargedAmount);
  }
  return paidAmount >= Number(order.amount);
}

/**
 * Webhook kedaluwarsa/batal dari transaksi gateway lama (sesi QR yang sudah diganti, atau yang dibatalkan aplikasi
 * sendiri saat rincian berubah) tidak boleh mematikan order yang sudah punya sesi baru.
 * `gatewayTxId === order.id` menandakan alur redirect yang tidak menyimpan ID transaksi gateway, sehingga tidak bisa
 * dibandingkan dan dianggap sesi aktif.
 */
export function isStaleGatewaySession(order: { id: string; gatewayTxId: string | null }, eventTxId: unknown): boolean {
  if (typeof eventTxId !== "string" || eventTxId === "") return false;
  if (order.gatewayTxId === order.id) return false;
  return order.gatewayTxId !== eventTxId;
}

/**
 * Apakah notifikasi pelunasan berasal dari transaksi gateway selain yang tercatat pada order. Satu order bisa punya
 * beberapa transaksi (order_id berakhiran `-r...`); order yang sudah lunas lewat transfer manual selalu dianggap berbeda.
 * `gatewayTxId` dapat berupa ID transaksi (QRIS) atau order_id gateway (Snap); sesi yang tidak tercatat tidak bisa
 * dibandingkan sehingga dianggap sama.
 */
export function isDifferentGatewayPayment(
  order: { status: string; paymentMethod: string; gatewayTxId: string | null },
  eventTxId: unknown,
  eventOrderId: string
): boolean {
  if (order.status === "PAID" && order.paymentMethod !== "GATEWAY") return true;
  if (typeof eventTxId !== "string" || eventTxId === "") return false;
  if (!order.gatewayTxId || isGatewayClaim(order.gatewayTxId)) return false;
  return order.gatewayTxId !== eventTxId && order.gatewayTxId !== eventOrderId;
}

/**
 * Menentukan status asal yang boleh dilunasi untuk notifikasi pembayaran gateway yang valid.
 * Uang sudah diterima, jadi order yang ditutup aplikasi (EXPIRED, mis. QR lama yang tetap dibayar setelah
 * paket diganti atau pembatalan ke gateway gagal) tetap dilunasi, kecuali pengguna sudah punya order paket baru
 * berstatus PAID: dua pelunasan paket dasar melanggar invarian satu paket per pengguna dan harus ditinjau manual.
 *
 * @returns daftar status asal, atau null bila pelunasan otomatis tidak aman.
 */
export async function settlementSourceStatuses(order: {
  id: string;
  userId: string;
  orderType: string;
  status: string;
}): Promise<OrderStatus[] | null> {
  if (order.status === "PENDING") return ["PENDING"];
  if (order.status !== "EXPIRED") return null;
  if (order.orderType === "NEW") {
    const otherPaid = await prisma.order.count({
      where: {
        userId: order.userId,
        orderType: "NEW",
        status: "PAID",
        id: { not: order.id },
        invitation: { is: null },
      },
    });
    if (otherPaid > 0) return null;
  }
  return ["PENDING", "EXPIRED"];
}

/** Setelah settleOrderAsPaid mengembalikan false: true bila order memang sudah PAID, false bila pelunasannya ditolak. */
export async function isOrderPaid(orderId: string): Promise<boolean> {
  const current = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
  return current?.status === "PAID";
}

/**
 * Transisi PENDING -> PAID beserta efek samping marketing (hold promo, kupon, komisi mitra)
 * dalam SATU transaksi. Jika marketing gagal, seluruh transisi dibatalkan: order tetap PENDING
 * sehingga gateway mengirim ulang webhook dan tidak ada data setengah jadi.
 *
 * Order paket dasar (NEW) dilunasi di bawah kunci per pengguna dan ditolak bila pengguna sudah punya order NEW lunas lain:
 * dua QR hidup yang dibayar bersamaan tidak saling melihat tanpa kunci ini dan keduanya menjadi PAID.
 *
 * @param options.from status asal yang boleh dilunasi (bawaan hanya PENDING)
 * @returns false jika order tidak berada di status asal yang diizinkan (sudah diproses proses lain) atau ditolak karena
 * pengguna sudah punya paket lunas; bedakan keduanya dengan isOrderPaid.
 */
export async function settleOrderAsPaid(
  orderId: string,
  data: Prisma.OrderUpdateManyMutationInput = {},
  options: { from?: OrderStatus[] } = {}
): Promise<boolean> {
  const settled = await prisma.$transaction(async (tx) => {
    const target = await tx.order.findUnique({ where: { id: orderId }, select: { userId: true, orderType: true } });
    if (!target) return false;
    if (target.orderType === "NEW") {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`order_settle:${target.userId}`}))`;
      // Hanya cegah pelunasan ganda terhadap order NEW lunas lain yang belum tertaut ke undangan:
      // akun tetap dapat membeli undangan tambahan setelah undangan sebelumnya terbentuk.
      const otherPaid = await tx.order.count({
        where: {
          userId: target.userId,
          orderType: "NEW",
          status: "PAID",
          id: { not: orderId },
          invitation: { is: null },
        },
      });
      if (otherPaid > 0) return false;
    }

    const updated = await tx.order.updateMany({
      where: { id: orderId, status: { in: options.from ?? ["PENDING"] } },
      data: { ...data, status: "PAID", paidAt: new Date() },
    });
    if (updated.count === 0) return false;

    await processOrderPaidMarketing(orderId, tx);
    return true;
  });

  // Setelah transaksi DB commit: jika order ini milik klien yang didaftarkan Mitra WO dan belum aktif,
  // kirim otomatis Magic Link Aktivasi 48 jam via SMTP di latar belakang (non-blocking).
  if (settled) {
    triggerPartnerClientActivationOnPaid(orderId).catch((err) => {
      logger.warn("PaymentSettlement", "Pengiriman otomatis Magic Link klien mitra pasca-PAID gagal", {
        orderId,
        error: err instanceof Error ? err.message : String(err),
      });
    });
  }

  return settled;
}
