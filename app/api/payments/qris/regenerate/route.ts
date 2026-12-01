import { getActiveGateway, getActiveGatewayId } from "@/lib/gatewayRegistry";
import { prisma } from "@/lib/prisma";
import { openGatewaySession } from "@/lib/paymentSession";
import { auth } from "@/auth";
import { hasAdminPermission } from "@/lib/adminPermissions";
import { routeError } from "@/lib/routeError";
import { rateLimitDb } from "@/lib/rateLimit";
import { getTrustedAppUrl } from "@/lib/serverDomainUtils";
import { isPartnerWholesaleInvoice } from "@/lib/clientActivation";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * POST /api/payments/qris/regenerate
 * Memperbarui sesi QRIS yang kedaluwarsa TANPA membuat Order baru.
 * Menjaga diskon PromoHold dan ID pesanan tetap utuh selama Order.expiredAt belum lewat.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized. Silakan login terlebih dahulu." }, { status: 401 });
    }

    const sessionUserId = session.user.id;
    const sessionEmail = session.user.email;
    const isAdmin = hasAdminPermission(session.user, "orders");

    if (!(await rateLimitDb(`payments_qris_regenerate:${sessionUserId}`, 15, 60000))) {
      return NextResponse.json({ error: "Terlalu banyak permintaan pembayaran. Silakan coba lagi sebentar." }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ error: "orderId wajib diisi" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { user: { select: { id: true, email: true, name: true, phoneNumber: true } } },
    });

    if (!order) {
      return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });
    }

    const isOwner =
      order.userId === sessionUserId ||
      (sessionEmail && order.user?.email?.toLowerCase() === sessionEmail.toLowerCase());

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "Akses ditolak. Bukan order Anda." }, { status: 403 });
    }

    if (isPartnerWholesaleInvoice(order.invoiceNumber) && !isAdmin) {
      return NextResponse.json(
        { error: "Tagihan ini dikelola langsung oleh Mitra resmi Anda." },
        { status: 403 },
      );
    }

    if (order.status !== "PENDING") {
      return NextResponse.json({
        error: `Order tidak dapat diperbarui. Status saat ini: ${order.status}`,
        status: order.status,
      }, { status: 400 });
    }

    const platformMode = (await prisma.adminSetting.findUnique({ where: { key: "payment_mode" } }))?.value;
    if (platformMode === "MANUAL" || order.paymentMethod === "MANUAL_TRANSFER" || order.proofImageUrl) {
      return NextResponse.json(
        { error: "Order ini memakai transfer manual. Unggah bukti transfer, bukan pembayaran gateway." },
        { status: 409 }
      );
    }

    const serverNow = Date.now();

    // ──────────────────────────────────────────────────────────────────────
    // Cek apakah batas waktu hidup ORDER (24 jam) sudah habis:
    // Jika sudah habis, order benar-benar EXPIRED dan harus checkout ulang.
    // ──────────────────────────────────────────────────────────────────────
    if (order.expiredAt && new Date(order.expiredAt).getTime() <= serverNow) {
      // Bersyarat: pembayaran yang baru saja masuk (webhook) tidak boleh ditimpa menjadi EXPIRED.
      const expired = await prisma.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "EXPIRED" },
      });
      if (expired.count > 0) {
        await prisma.promoHold.updateMany({
          where: { orderId: order.id, status: "HELD" },
          data: { status: "RELEASED" },
        });
      }

      return NextResponse.json({
        error: "Batas waktu pesanan ini telah habis (Expired). Silakan buat pesanan baru dari halaman paket.",
        isOrderExpired: true,
      }, { status: 410 });
    }

    // Halaman balik dan alamat notifikasi dikirim ke gateway: dari konfigurasi, bukan dari header Host yang dapat dipalsukan.
    const appUrl = await getTrustedAppUrl();

    const gw = await getActiveGateway();
    const activeGatewayId = await getActiveGatewayId();

    const opened = await openGatewaySession(order, gw, activeGatewayId, appUrl);
    if (opened.status === "paid") {
      return NextResponse.json({ error: "Transaksi ini sudah terbayar dan tidak bisa diproses ulang." }, { status: 409 });
    }
    if (opened.status !== "opened" && opened.status !== "shared") {
      return NextResponse.json({ error: "Pesanan sudah diproses. Muat ulang halaman untuk melihat status terbarunya." }, { status: 409 });
    }

    return NextResponse.json({
      success: true,
      ...opened.session,
      gateway: activeGatewayId,
      serverTime: Date.now(),
    });
  } catch (error) {
    return routeError("QrisRegenerate", error, "Gagal memperbarui sesi QRIS");
  }
}
