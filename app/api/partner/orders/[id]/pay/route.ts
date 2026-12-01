import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { routeError } from "@/lib/routeError";
import { PARTNER_COOKIE_NAME, getPartnerSessionFromRequest } from "@/lib/partnerAuth";
import { rateLimitDb } from "@/lib/rateLimit";
import { getActiveGateway, getActiveGatewayId } from "@/lib/gatewayRegistry";
import { isGatewayClaim, openGatewaySession } from "@/lib/paymentSession";
import { getTrustedAppUrl } from "@/lib/serverDomainUtils";
import { getPublicPlatformSettings } from "@/lib/settings";
import { isPartnerWholesaleInvoice } from "@/lib/clientActivation";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getPartnerSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const partner = await prisma.partnerAffiliate.findUnique({
      where: { id: session.partnerId },
      select: { id: true, name: true, email: true, isActive: true, sessionVersion: true },
    });

    if (!partner || !partner.isActive) {
      return NextResponse.json({ error: "Akun mitra tidak aktif." }, { status: 403 });
    }

    if (session.sv !== partner.sessionVersion) {
      const expired = NextResponse.json(
        { error: "Sesi mitra telah berakhir. Silakan masuk kembali." },
        { status: 401 },
      );
      expired.cookies.set(PARTNER_COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
      return expired;
    }

    if (!(await rateLimitDb(`partner_pay:${partner.id}`, 20, 60_000))) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan pembayaran. Tunggu sebentar lalu coba lagi." },
        { status: 429 },
      );
    }

    const { id: orderId } = await params;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: { id: true, name: true, email: true, provisionedByPartnerId: true },
        },
      },
    });

    if (!order || order.user?.provisionedByPartnerId !== partner.id || !isPartnerWholesaleInvoice(order.invoiceNumber)) {
      return NextResponse.json({ error: "Tagihan tidak ditemukan pada akun mitra Anda." }, { status: 404 });
    }

    if (order.status === "PAID") {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        status: "PAID",
        orderId: order.id,
      });
    }

    if (order.status !== "PENDING") {
      return NextResponse.json(
        { error: `Tagihan tidak dapat dibayar (Status: ${order.status}). Buat tagihan baru dari formulir.` },
        { status: 400 },
      );
    }

    if (order.expiredAt && order.expiredAt.getTime() <= Date.now() && !order.proofImageUrl) {
      await prisma.order.updateMany({
        where: { id: order.id, status: "PENDING", proofImageUrl: null },
        data: { status: "EXPIRED" },
      });
      return NextResponse.json(
        { error: "Tagihan ini sudah kedaluwarsa. Silakan buat tagihan baru untuk klien ini.", isExpired: true },
        { status: 400 },
      );
    }

    const settings = await getPublicPlatformSettings();
    const isManualMode = settings.paymentMode === "MANUAL" || order.paymentMethod === "MANUAL_TRANSFER" || Boolean(order.proofImageUrl);

    if (isManualMode) {
      return NextResponse.json({
        success: true,
        paymentMethod: "MANUAL_TRANSFER",
        orderId: order.id,
        invoiceNumber: order.invoiceNumber,
        amount: Number(order.amount),
        bank: {
          bankName: settings.bankName,
          bankAccountNumber: settings.bankAccountNumber,
          bankAccountHolder: settings.bankAccountHolder,
          bankInstructions: settings.bankInstructions,
        },
        hasProof: Boolean(order.proofImageUrl),
        expiredAt: order.expiredAt?.toISOString() ?? null,
        serverTime: Date.now(),
      });
    }

    // Mode GATEWAY (Midtrans QRIS / Snap)
    const appUrl = await getTrustedAppUrl();
    const gw = await getActiveGateway();
    const activeGatewayId = await getActiveGatewayId();
    const now = Date.now();

    // Idempotency: gunakan kembali sesi QRIS/Snap aktif jika belum kedaluwarsa
    if (
      order.gatewayId === activeGatewayId &&
      !isGatewayClaim(order.gatewayTxId) &&
      order.gatewaySessionExpiresAt &&
      order.gatewaySessionExpiresAt.getTime() > now &&
      (order.gatewayQrString || order.gatewayCheckoutUrl)
    ) {
      return NextResponse.json({
        success: true,
        paymentMethod: "GATEWAY",
        orderId: order.id,
        invoiceNumber: order.invoiceNumber,
        amount: Number(order.amount),
        chargedAmount: order.chargedAmount !== null ? Number(order.chargedAmount) : Number(order.amount),
        qrString: order.gatewayQrString ?? undefined,
        checkoutUrl: order.gatewayCheckoutUrl ?? undefined,
        sessionId: order.gatewayTxId,
        expiryTimestamp: order.gatewaySessionExpiresAt.getTime(),
        expiredAt: order.expiredAt?.toISOString() ?? null,
        gateway: activeGatewayId,
        serverTime: now,
      });
    }

    const opened = await openGatewaySession(order, gw, activeGatewayId, appUrl);
    if (opened.status === "paid") {
      return NextResponse.json(
        { error: "Transaksi ini sudah terbayar. Muat ulang status pesanan." },
        { status: 409 },
      );
    }

    if (opened.status !== "opened" && opened.status !== "shared") {
      return NextResponse.json(
        { error: "Pesanan sudah diproses. Muat ulang halaman untuk melihat status terbaru." },
        { status: 409 },
      );
    }

    return NextResponse.json({
      success: true,
      paymentMethod: "GATEWAY",
      orderId: order.id,
      invoiceNumber: order.invoiceNumber,
      amount: Number(order.amount),
      chargedAmount: opened.chargedAmount,
      ...opened.session,
      expiredAt: order.expiredAt?.toISOString() ?? null,
      gateway: activeGatewayId,
      serverTime: Date.now(),
    });
  } catch (error) {
    return routeError("PartnerOrderPay", error, "Gagal memulai pembayaran tagihan mitra.");
  }
}
