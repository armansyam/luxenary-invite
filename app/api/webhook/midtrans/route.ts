import { MidtransGateway } from "@/lib/gateways/midtrans";
import { prisma } from "@/lib/prisma";
import { applyUpgradePlan } from "@/lib/upgradeHelper";
import { paymentEmitter } from "@/lib/paymentEvents";
import { releaseOrderPromoHold } from "@/lib/marketing";
import { isDifferentGatewayPayment, isGatewayAmountValid, isOrderPaid, isStaleGatewaySession, settleOrderAsPaid, settlementSourceStatuses } from "@/lib/paymentSettlement";
import { isGatewayClaim } from "@/lib/paymentSession";
import { logger } from "@/lib/logger";
import { routeError } from "@/lib/routeError";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    let body: any;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const rawOrderId = typeof body.order_id === "string" ? body.order_id.trim() : "";
    const statusCode = body.status_code;
    const grossAmount = body.gross_amount;
    const signatureKey = body.signature_key;
    const trxStatus = body.transaction_status;
    const fraudStatus = body.fraud_status;

    if (!rawOrderId) {
      return NextResponse.json({ error: "Missing order_id" }, { status: 400 });
    }

    // Validasi format order_id: UUID v4 murni atau UUID dengan akhiran percobaan ulang (-r<alnum>)
    const ORDER_ID_MATCH = rawOrderId.match(
      /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:-r[a-z0-9]{1,14})?$/i,
    );
    if (!ORDER_ID_MATCH) {
      return NextResponse.json({ status: "ignored", reason: "invalid_order_id_format" }, { status: 200 });
    }
    const orderId = ORDER_ID_MATCH[1];

    // Kunci penanda tangan notifikasi per lingkungan. Midtrans memisahkan Signature Secret Key dari Server Key (fitur
    // multi Server Key): notifikasi ditandatangani Signature Secret Key, Server Key hanya untuk panggilan API. Bila
    // Signature Secret Key belum diisi, Server Key lingkungan itu dipakai karena nilai keduanya sama sampai merchant
    // membuat Server Key baru.
    const signingKeys: string[] = [];
    const envSigningKey = (process.env.MIDTRANS_SIGNATURE_KEY || process.env.MIDTRANS_SERVER_KEY || "").trim();
    if (envSigningKey) signingKeys.push(envSigningKey);
    try {
      const settings = await prisma.adminSetting.findMany({
        where: {
          key: {
            in: [
              "midtrans_sandbox_signature_key", "midtrans_sandbox_server_key", "midtrans_sandbox_client_key",
              "midtrans_production_signature_key", "midtrans_production_server_key", "midtrans_production_client_key",
            ],
          },
        },
      });
      const map: Record<string, string> = {};
      settings.forEach((s) => (map[s.key] = s.value?.trim() || ""));

      for (const mode of ["sandbox", "production"]) {
        const signatureSecretKey = map[`midtrans_${mode}_signature_key`] || "";
        if (signatureSecretKey) {
          signingKeys.push(signatureSecretKey);
          continue;
        }
        // Tanpa Signature Secret Key: Server Key, dengan kolom client key ikut dicoba bila admin menukar isian keduanya.
        for (const field of ["server", "client"]) {
          const value = map[`midtrans_${mode}_${field}_key`] || "";
          if (value.startsWith("Mid-server-") || value.startsWith("SB-Mid-server-") || (field === "server" && value)) signingKeys.push(value);
        }
      }
    } catch (err) {
      logger.error("MidtransWebhook", "Kunci Midtrans dari pengaturan admin gagal dibaca; hanya kunci env yang dipakai", err);
    }

    const validSigningKeys = Array.from(new Set(signingKeys.filter((k) => k && !k.includes("your_"))));

    // Hard-block di production DAN staging jika tidak ada key terkonfigurasi.
    // Bypass hanya diizinkan di mesin lokal (NODE_ENV=development) untuk sandbox testing.
    if (validSigningKeys.length === 0) {
      const isLocalDev = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_APP_ENV !== "staging";
      if (!isLocalDev) {
        logger.error("MidtransWebhook", "Signature Secret Key / Server Key Midtrans tidak terkonfigurasi; webhook ditolak");
        return NextResponse.json({ error: "Gateway not configured" }, { status: 503 });
      }
      logger.warn("MidtransWebhook", "Kunci Midtrans tidak terkonfigurasi; verifikasi signature dilewati (hanya pengembangan lokal)");
    }

    // Verifikasi Signature — WAJIB jika kunci terkonfigurasi
    if (validSigningKeys.length > 0) {
      // Jika kunci ada tapi signatureKey tidak dikirim — tolak (kemungkinan payload palsu)
      if (!signatureKey) {
        logger.warn("MidtransWebhook", "Payload tanpa signature_key ditolak", { orderId });
        return NextResponse.json({ status: "rejected", reason: "missing_signature" }, { status: 400 });
      }

      const isValid = validSigningKeys.some((signatureSecretKey) =>
        MidtransGateway.verifyWebhookSignature({
          order_id: rawOrderId,
          status_code: statusCode,
          gross_amount: grossAmount,
          signature_key: signatureKey,
          signatureSecretKey,
        })
      );

      if (!isValid) {
        logger.warn("MidtransWebhook", "Signature tidak valid; payload diabaikan", { orderId, rawOrderId });
        return NextResponse.json({ status: "ignored", reason: "invalid_signature" }, { status: 200 });
      }
    }


    // Log webhook yang masuk ke database
    let webhookLogId = "";
    try {
      const log = await prisma.webhookLog.create({
        data: {
          source: "midtrans",
          event: `status_${trxStatus || statusCode || "unknown"}`,
          payload: body,
          status: "received",
        },
      });
      webhookLogId = log.id;
    } catch (err) {
      logger.error("MidtransWebhook", "Gagal merekam webhook log; pemrosesan tetap dilanjutkan", err, { orderId });
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Evaluasi status transaksi Midtrans
    const isPaid =
      trxStatus === "settlement" ||
      (trxStatus === "capture" && fraudStatus === "accept");

    // Cek Idempotency: Jika sudah PAID, return ok
    if (order.status === "PAID") {
      // Pemenuhan layanan yang gagal pada pengiriman sebelumnya dicoba lagi di sini (idempoten lewat fulfilledAt).
      if (!order.fulfilledAt) await applyUpgradePlan(orderId);

      // Transaksi lain milik order yang sama juga dibayar (QR lama yang pembatalannya gagal): uangnya harus dikembalikan.
      if (isPaid && isDifferentGatewayPayment(order, body.transaction_id, rawOrderId)) {
        let duplicateStatus: "PAID" | "FAILED" | "PENDING";
        try {
          duplicateStatus = (await new MidtransGateway().verify(rawOrderId)).status;
        } catch (err) {
          logger.error("MidtransWebhook", `Pembayaran kedua order ${orderId} gagal dikonfirmasi ke API Midtrans.`, err, { orderId, rawOrderId });
          return NextResponse.json({ status: "retry", reason: "gateway_status_unavailable" }, { status: 503 });
        }
        if (duplicateStatus === "PAID") {
          logger.error("MidtransWebhook", `Pembayaran ganda untuk order ${orderId}: order sudah lunas lewat transaksi lain; perlu pengembalian dana manual.`, undefined, {
            orderId, rawOrderId, grossAmount, paidTxId: order.gatewayTxId, duplicateTxId: body.transaction_id,
          });
          if (webhookLogId) {
            await prisma.webhookLog.update({
              where: { id: webhookLogId },
              data: { status: "paid_on_closed_order", processedAt: new Date() },
            });
          }
          return NextResponse.json({ status: "ignored", reason: "duplicate_payment" }, { status: 200 });
        }
      }

      if (webhookLogId) {
        await prisma.webhookLog.update({
          where: { id: webhookLogId },
          data: { status: "processed", processedAt: new Date() },
        }).catch((err) => logger.warn("MidtransWebhook", "Gagal memperbarui status webhookLog", { orderId, error: String(err) }));
      }
      return NextResponse.json({ status: "ok", note: "already_paid" });
    }

    if (isPaid) {
      // Nominal yang dibayar harus sama dengan nominal yang ditagihkan saat init gateway
      if (!isGatewayAmountValid(order, Number(grossAmount))) {
        logger.error("MidtransWebhook", `Nominal tidak cocok, order ${orderId} tidak dilunasi.`, undefined, {
          orderId,
          grossAmount,
          chargedAmount: order.chargedAmount?.toString() ?? null,
          amount: order.amount.toString(),
        });
        if (webhookLogId) {
          await prisma.webhookLog.update({
            where: { id: webhookLogId },
            data: { status: "amount_mismatch", processedAt: new Date() },
          });
        }
        return NextResponse.json({ status: "ignored", reason: "amount_mismatch" }, { status: 200 });
      }

      const sources = await settlementSourceStatuses(order);
      if (!sources) {
        logger.error("MidtransWebhook", `Pembayaran diterima untuk order ${orderId} berstatus ${order.status}; perlu rekonsiliasi manual.`, undefined, {
          orderId,
          status: order.status,
          grossAmount,
        });
        if (webhookLogId) {
          await prisma.webhookLog.update({
            where: { id: webhookLogId },
            data: { status: "paid_on_closed_order", processedAt: new Date() },
          });
        }
        return NextResponse.json({ status: "ignored", reason: "order_closed" }, { status: 200 });
      }
      // Signature saja tidak cukup: kunci server sandbox yang tersimpan juga lolos validasi. Status transaksi
      // dikonfirmasi ke API Midtrans pada lingkungan aktif; non-2xx membuat Midtrans mengirim ulang notifikasi.
      let confirmedStatus: "PAID" | "FAILED" | "PENDING";
      try {
        confirmedStatus = (await new MidtransGateway().verify(rawOrderId)).status;
      } catch (err) {
        logger.error("MidtransWebhook", `Status order ${orderId} gagal dikonfirmasi ke API Midtrans; order tidak dilunasi.`, err, { orderId, rawOrderId });
        return NextResponse.json({ status: "retry", reason: "gateway_status_unavailable" }, { status: 503 });
      }
      if (confirmedStatus !== "PAID") {
        logger.warn("MidtransWebhook", `API Midtrans tidak mengonfirmasi pelunasan order ${orderId} (${confirmedStatus}); order tidak dilunasi.`, { orderId, rawOrderId, confirmedStatus });
        return NextResponse.json({ status: "retry", reason: "status_unconfirmed" }, { status: 503 });
      }

      if (order.status !== "PENDING") {
        logger.warn("MidtransWebhook", `Order ${orderId} berstatus ${order.status} dilunasi karena pembayaran gateway valid diterima.`, { orderId });
      }

      // Transisi ke PAID + marketing dalam satu transaksi (atomic check-and-set,
      // aman terhadap webhook duplikat bersamaan)
      const paidTxId = typeof body.transaction_id === "string" && body.transaction_id ? body.transaction_id : null;
      const settled = await settleOrderAsPaid(
        orderId,
        { paymentMethod: "GATEWAY", ...(paidTxId ? { gatewayTxId: paidTxId } : {}) },
        { from: sources },
      );

      if (!settled) {
        // Order sudah diproses proses lain (mis. polling /status bersamaan) — pastikan fulfillment & webhookLog tuntas
        if (await isOrderPaid(orderId)) {
          const refreshed = await prisma.order.findUnique({ where: { id: orderId }, select: { fulfilledAt: true } });
          if (refreshed && !refreshed.fulfilledAt) await applyUpgradePlan(orderId);
          if (webhookLogId) {
            await prisma.webhookLog.update({
              where: { id: webhookLogId },
              data: { status: "processed", processedAt: new Date() },
            }).catch((err) => logger.warn("MidtransWebhook", "Gagal memperbarui status webhookLog", { orderId, error: String(err) }));
          }
          return NextResponse.json({ status: "ok", note: "already_processed" });
        }
        // Uang diterima tetapi pengguna sudah punya paket lunas lain (pembayaran ganda): perlu pengembalian dana manual.
        logger.error("MidtransWebhook", `Pembayaran ganda untuk order ${orderId}: pengguna sudah punya paket lunas; perlu pengembalian dana manual.`, undefined, { orderId, grossAmount });
        if (webhookLogId) {
          await prisma.webhookLog.update({
            where: { id: webhookLogId },
            data: { status: "paid_on_closed_order", processedAt: new Date() },
          });
        }
        return NextResponse.json({ status: "ignored", reason: "duplicate_payment" }, { status: 200 });
      }

      // Update webhook log
      if (webhookLogId) {
        await prisma.webhookLog.update({
          where: { id: webhookLogId },
          data: { status: "processed", processedAt: new Date() },
        }).catch((err) => logger.warn("MidtransWebhook", "Gagal memperbarui status webhookLog", { orderId, error: String(err) }));
      }

      // If this is an UPGRADE order, update planType on the linked original order
      await applyUpgradePlan(orderId);

      // QR lain yang masih tersimpan pada order (yang dibayar QR lama) dimatikan agar tidak terbayar dua kali.
      if (order.gatewayTxId && !isGatewayClaim(order.gatewayTxId) && isDifferentGatewayPayment(order, paidTxId, rawOrderId)) {
        const leftover = await new MidtransGateway().cancel(order.gatewayTxId);
        if (!leftover.success) {
          logger.error("MidtransWebhook", "QR yang tersisa setelah pelunasan gagal dibatalkan", undefined, { orderId, gatewayTxId: order.gatewayTxId, error: leftover.error });
        }
      }

      const activatedInv =
        order.orderType === "NEW"
          ? await prisma.invitation.findUnique({ where: { orderId }, select: { id: true } })
          : null;

      // Push notifikasi real-time ke browser klien via SSE
      paymentEmitter.emit(orderId, {
        status: "PAID",
        planType: order.planType,
        orderType: order.orderType,
        activatedInvitationId: activatedInv?.id ?? null,
      });

      logger.info("MidtransWebhook", `Order ${orderId} settlement processed.`, {
        orderId,
        planType: order.planType,
        trxStatus,
      });

    } else if (trxStatus === "expire" || trxStatus === "cancel" || trxStatus === "deny") {
      if (isStaleGatewaySession(order, body.transaction_id) && isStaleGatewaySession(order, rawOrderId)) {
        if (webhookLogId) {
          await prisma.webhookLog.update({
            where: { id: webhookLogId },
            data: { status: "stale_session", processedAt: new Date() },
          });
        }
        return NextResponse.json({ status: "ignored", reason: "stale_session" }, { status: 200 });
      }

      // QR yang habis bukan tagihan yang habis: selama batas hidup order belum lewat, QR baru masih boleh diterbitkan.
      if (trxStatus === "expire" && order.expiredAt && order.expiredAt.getTime() > Date.now()) {
        await prisma.order.updateMany({
          where: { id: orderId, status: "PENDING", gatewayTxId: order.gatewayTxId, gatewaySessionExpiresAt: { gt: new Date() } },
          data: { gatewaySessionExpiresAt: new Date() },
        });
      } else {
        await prisma.order.updateMany({
          where: { id: orderId, status: "PENDING" },
          data: { status: "EXPIRED" },
        });

        // Lepaskan hold promo jika order kedaluwarsa
        await releaseOrderPromoHold(orderId);

        // Push notifikasi real-time ke browser klien via SSE
        paymentEmitter.emit(orderId, { status: "EXPIRED", planType: order.planType });

        logger.warn("MidtransWebhook", `Order ${orderId} marked as EXPIRED/CANCELLED (${trxStatus}).`, {
          orderId,
          trxStatus,
        });
      }
    }

    // Pelunasan sudah menandai log-nya sendiri. Notifikasi lain (pending, cancel, expire, deny) juga selesai ditangani di
    // sini, sehingga "received" hanya tersisa bila penanganan berhenti di tengah (order tidak ada, atau 503 minta kirim ulang).
    if (!isPaid && webhookLogId) {
      await prisma.webhookLog.update({
        where: { id: webhookLogId },
        data: { status: "processed", processedAt: new Date() },
      }).catch((err) => logger.warn("MidtransWebhook", "Gagal memperbarui status webhookLog", { orderId, error: String(err) }));
    }

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    return routeError("MidtransWebhook", error, "Internal server error");
  }
}

