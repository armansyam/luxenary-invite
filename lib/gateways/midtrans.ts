/**
 * Midtrans Payment Gateway
 * Docs: https://docs.midtrans.com
 *
 * Flow: Snap UI (hosted payment page)
 * Webhook: POST /api/webhook/midtrans
 * Signature: SHA512(orderId + statusCode + grossAmount + Signature Secret Key); Server Key hanya untuk panggilan API
 */
import crypto from "crypto";
import { PaymentGateway } from "@/lib/gateways/types";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

export class MidtransGateway implements PaymentGateway {
  private async getConfig() {
    let serverKey = "";
    let clientKey = "";
    let environment = "sandbox";

    try {
      const settings = await prisma.adminSetting.findMany({
        where: {
          key: {
            in: [
              "midtrans_environment",
              "midtrans_sandbox_client_key",
              "midtrans_sandbox_server_key",
              "midtrans_production_client_key",
              "midtrans_production_server_key",
            ],
          },
        },
      });
      const map: Record<string, string> = {};
      settings.forEach((s) => (map[s.key] = s.value?.trim() || ""));

      // Panel Admin (midtrans_environment) selalu didahulukan; MIDTRANS_IS_PRODUCTION di .env hanya cadangan bila DB kosong.
      const dbEnv = (map["midtrans_environment"] || "").toLowerCase();
      environment =
        dbEnv === "production" || dbEnv === "sandbox"
          ? dbEnv
          : process.env.MIDTRANS_IS_PRODUCTION === "true"
          ? "production"
          : "sandbox";

      const isProd = environment === "production";
      const mode = isProd ? "production" : "sandbox";
      serverKey = map[`midtrans_${mode}_server_key`] || process.env.MIDTRANS_SERVER_KEY || "";
      clientKey = map[`midtrans_${mode}_client_key`] || process.env.MIDTRANS_CLIENT_KEY || "";
    } catch (error) {
      logger.error("MidtransConfig", "Gagal membaca pengaturan Midtrans dari database; memakai MIDTRANS_* dari .env", error);
      serverKey = process.env.MIDTRANS_SERVER_KEY || "";
      clientKey = process.env.MIDTRANS_CLIENT_KEY || "";
      environment = process.env.MIDTRANS_IS_PRODUCTION === "true" ? "production" : "sandbox";
    }

    // Auto-swap guard: jika Server Key dan Client Key tertukar di Admin Setting
    if (
      (serverKey.startsWith("Mid-client-") || serverKey.startsWith("SB-Mid-client-")) &&
      (clientKey.startsWith("Mid-server-") || clientKey.startsWith("SB-Mid-server-"))
    ) {
      const temp = serverKey;
      serverKey = clientKey;
      clientKey = temp;
    }

    // Penentuan endpoint deterministik mengikuti hasil resolusi environment di atas (DB prioritas utama, .env cadangan).
    const isProduction = environment.toLowerCase() === "production";

    const snapUrl = isProduction
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";

    const apiUrl = isProduction
      ? "https://api.midtrans.com/v2"
      : "https://api.sandbox.midtrans.com/v2";

    return { serverKey, clientKey, snapUrl, apiUrl };
  }

  async init(orderId: string, amount: number, appUrl?: string, isRetry?: boolean): Promise<{
    checkoutUrl?: string;
    qrString?: string;
    sessionId?: string;
    expiryTimestamp?: number;
    gatewayTxId?: string;
  }> {
    let customerFirstName = "Klien";
    let customerLastName = "";
    let customerFullName = "Klien";
    let customerEmail = "no-reply@example.com";
    let customerPhone = "";
    let packageType = "TIER_1";
    let baseAmount = amount;
    let orderType = "NEW";
    let invoiceNumber = orderId;
    let upgradedFromPlan = "";
    let targetPlanType = "";
    let shippingAddress = "";
    let hasPriorGatewayAttempt = isRetry === true;

    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          user: { select: { id: true, name: true, email: true, phoneNumber: true } },
          invitation: {
            select: {
              id: true,
              themeId: true,
              invitationSlug: true,
              subdomain: true,
              customDomain: true,
              shippingAddress: true,
            },
          },
        },
      });

      if (isRetry === undefined && order?.gatewayTxId) hasPriorGatewayAttempt = true;
      if (order?.user?.name) {
        customerFullName = order.user.name.trim();
        const parts = customerFullName.split(/\s+/);
        customerFirstName = parts[0] || "Klien";
        customerLastName = parts.slice(1).join(" ") || "";
      }
      if (order?.user?.email) customerEmail = order.user.email.trim();
      if (order?.user?.phoneNumber) customerPhone = order.user.phoneNumber.trim();
      if (order?.planType) packageType = order.planType;
      if (order?.amount) baseAmount = Number(order.amount);
      if (order?.orderType) orderType = order.orderType;
      if (order?.invoiceNumber) invoiceNumber = order.invoiceNumber;
      if (order?.upgradedFromPlan) upgradedFromPlan = order.upgradedFromPlan;
      if (order?.targetPlanType) targetPlanType = order.targetPlanType;

      let invitation = order?.invitation;
      if (!invitation && order?.userId) {
        invitation = await prisma.invitation.findFirst({
          where: order.linkedInvitationId ? { id: order.linkedInvitationId } : { userId: order.userId },
          select: {
            id: true,
            themeId: true,
            invitationSlug: true,
            subdomain: true,
            customDomain: true,
            shippingAddress: true,
          },
        });
      }

      if (invitation?.shippingAddress) {
        shippingAddress = invitation.shippingAddress.trim();
      }
    } catch (err) {
      logger.warn("MidtransGateway", "Gagal memuat data undangan untuk transaksi", { orderId, error: String(err) });
    }

    const { serverKey, snapUrl, apiUrl } = await this.getConfig();

    if (!serverKey || serverKey.includes("your_")) {
      throw new Error("Midtrans belum dikonfigurasi. Isi Server Key di Admin → Pengaturan → Midtrans.");
    }

    // Baca konfigurasi platform & masa kedaluwarsa QRIS dari admin setting
    let expiryMinutes = 60;
    let platformName = "Sistem Undangan";
    let supportPhone = "";
    try {
      const settings = await prisma.adminSetting.findMany({
        where: {
          key: { in: ["payment_expiry_minutes", "platform_name", "support_whatsapp", "company_name"] },
        },
      });
      settings.forEach((s) => {
        if (s.key === "payment_expiry_minutes" && !isNaN(Number(s.value))) {
          expiryMinutes = Math.max(5, Math.min(1440, Number(s.value)));
        }
        if (s.key === "platform_name" && s.value) platformName = s.value;
        if (s.key === "support_whatsapp" && s.value) supportPhone = s.value;
      });
    } catch (err) {
      logger.warn("MidtransGateway", "Gagal memuat setting transaksi, memakai nilai bawaan", { orderId, error: String(err) });
    }

    // Rincian item berdasarkan 3 kondisi pembayaran
    let itemId = "INV-ITEM";
    let itemName = `Paket Undangan ${packageType}`;
    let itemCategory = "Paket Undangan";

    if (orderType === "GALLERY_EXTENSION") {
      itemId = "EXT_GALLERY";
      itemName = "Perpanjangan Masa Aktif (+30 Hari)";
      itemCategory = "Add-on Masa Aktif";
    } else if (orderType === "MEMORIES_TOPUP") {
      itemId = "TOPUP_MEMORIES";
      itemName = "Top-Up Kuota Momen Foto";
      itemCategory = "Add-on Kuota";
    } else if (orderType === "UPGRADE") {
      itemId = `UPG_${targetPlanType || packageType}`.slice(0, 50);
      itemName = `Upgrade: ${upgradedFromPlan || "Tier"} ke ${targetPlanType || packageType}`.trim().slice(0, 50);
      itemCategory = "Upgrade Paket";
    } else {
      itemId = `PKG_${packageType}`.slice(0, 50);
      itemName = `Paket Undangan Digital - ${packageType}`.trim().slice(0, 50);
      itemCategory = "Paket Undangan";
    }

    // Hitung rincian item: harga paket dasar + biaya admin (jika ada)
    // Syarat Midtrans: Total gross_amount wajib sama persis dengan sum(item.price * item.quantity)
    const adminFee = amount > baseAmount ? amount - baseAmount : 0;
    const itemDetails: Array<{
      id: string;
      price: number;
      quantity: number;
      name: string;
      brand?: string;
      category?: string;
      merchant_name?: string;
    }> = [
      {
        id: itemId,
        price: baseAmount,
        quantity: 1,
        name: itemName,
        brand: platformName.slice(0, 50),
        category: itemCategory.slice(0, 50),
        merchant_name: platformName.slice(0, 50),
      },
    ];
    if (adminFee > 0) {
      itemDetails.push({
        id: "ADMIN_FEE",
        price: adminFee,
        quantity: 1,
        name: "Biaya Layanan Pembayaran",
        brand: platformName.slice(0, 50),
        category: "Biaya Transaksi",
        merchant_name: platformName.slice(0, 50),
      });
    }

    // Nomor telepon yang bersih (hanya angka dan simbol +)
    const cleanPhone = (customerPhone || supportPhone).replace(/[^\d+]/g, "").slice(0, 19);

    const customerDetails: Record<string, any> = {
      first_name: customerFirstName.slice(0, 50),
      email: customerEmail.slice(0, 45),
    };
    if (cleanPhone) {
      customerDetails.phone = cleanPhone;
    }
    if (customerLastName) {
      customerDetails.last_name = customerLastName.slice(0, 50);
    }

    // Tambahkan alamat penagihan & pengiriman lengkap
    const billingAddress = {
      first_name: customerFirstName.slice(0, 50),
      last_name: (customerLastName || customerFirstName).slice(0, 50),
      email: customerEmail.slice(0, 45),
      ...(cleanPhone ? { phone: cleanPhone } : {}),
      address: shippingAddress ? shippingAddress.slice(0, 100) : "Layanan Undangan Digital",
      city: "Indonesia",
      postal_code: "10110",
      country_code: "IDN",
    };
    customerDetails.billing_address = billingAddress;
    customerDetails.shipping_address = billingAddress;

    // Keterangan pendukung metadata
    const customField3 = (
      orderType === "UPGRADE"
        ? `Upgrade: ${upgradedFromPlan || "Tier"} ke ${targetPlanType || packageType}`
        : orderType === "MEMORIES_TOPUP"
        ? "Top-Up Kuota Momen Foto"
        : orderType === "GALLERY_EXTENSION"
        ? "Galeri Tamu (+30 Hari)"
        : `Paket: ${packageType}`
    ).slice(0, 255);

    const basicAuth = Buffer.from(`${serverKey}:`).toString("base64");
    // Midtrans menolak order_id yang transaksinya masih pending (406). Sandbox menerima lagi order_id yang sudah dibatalkan
    // (diuji 2 Des 2026); Production belum diuji. Akhiran unik tetap dipakai agar notifikasi QR lama bisa dibedakan dari QR baru.
    // Percobaan perdana memakai UUID murni; penerbitan ulang memakai akhiran unik <= 50 karakter yang tetap dikenali webhook.
    const makeRetryOrderId = () => `${orderId}-r${Date.now().toString(36)}${crypto.randomBytes(1).toString("hex")}`;
    let midtransOrderId = hasPriorGatewayAttempt ? makeRetryOrderId() : orderId;

    const sendCoreQrisCharge = async (txOrderId: string) => {
      const chargeRes = await fetch(`${apiUrl}/charge`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Basic ${basicAuth}`,
        },
        body: JSON.stringify({
          payment_type: "qris",
          transaction_details: {
            order_id: txOrderId,
            gross_amount: amount,
          },
          item_details: itemDetails,
          customer_details: customerDetails,
          custom_field1: invoiceNumber.slice(0, 255),
          custom_field2: `${orderType} | ${customerFullName}`.slice(0, 255),
          custom_field3: customField3,
          qris: {
            acquirer: "gopay",
          },
          custom_expiry: {
            expiry_duration: expiryMinutes,
            unit: "minute",
          },
          ...(appUrl && !appUrl.includes("localhost")
            ? { override_notification_urls: [`${appUrl.replace(/\/$/, "")}/api/webhook/midtrans`] }
            : {}),
        }),
      });
      const chargeData = await chargeRes.json();
      return { chargeRes, chargeData };
    };

    // ────────────────────────────────────────────────────────────────────────
    // 1. PRIORITAS UTAMA: Midtrans Core API QRIS (In-App Luxury Checkout)
    // ────────────────────────────────────────────────────────────────────────
    try {
      let { chargeRes, chargeData } = await sendCoreQrisCharge(midtransOrderId);
      if (
        !chargeRes.ok &&
        midtransOrderId === orderId &&
        (chargeData?.status_code === "406" || chargeData?.status_message?.includes("already been taken"))
      ) {
        midtransOrderId = makeRetryOrderId();
        ({ chargeRes, chargeData } = await sendCoreQrisCharge(midtransOrderId));
      }

      if (chargeRes.ok && chargeData?.qr_string) {
        const expiryTimestamp = Date.now() + expiryMinutes * 60 * 1000;
        return {
          qrString: chargeData.qr_string,
          sessionId: chargeData.transaction_id,
          expiryTimestamp,
          gatewayTxId: chargeData.transaction_id || midtransOrderId,
        };
      }

      if (chargeData?.status_code === "406" || chargeData?.status_message?.includes("already been taken")) {
        throw new Error(`Midtrans: ${chargeData.status_message}`);
      }

      logger.warn("MidtransGateway", "Charge QRIS Core API gagal; beralih ke Snap", { statusCode: chargeData?.status_code, statusMessage: chargeData?.status_message });
    } catch (chargeErr: any) {
      if (chargeErr.message?.includes("already been taken")) {
        throw chargeErr;
      }
      logger.warn("MidtransGateway", "Charge QRIS Core API gagal; beralih ke Snap", { error: chargeErr.message });
    }

    // ────────────────────────────────────────────────────────────────────────
    // 2. FALLBACK: Snap UI (jika Core API belum diaktifkan di akun Live tertentu)
    // ────────────────────────────────────────────────────────────────────────
    const sendSnapCharge = async (txOrderId: string) => {
      const res = await fetch(snapUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${basicAuth}`,
        },
        body: JSON.stringify({
          transaction_details: {
            order_id: txOrderId,
            gross_amount: amount,
          },
          item_details: itemDetails,
          customer_details: customerDetails,
          custom_field1: invoiceNumber.slice(0, 255),
          custom_field2: `${orderType} | ${customerFullName}`.slice(0, 255),
          custom_field3: customField3,
          custom_expiry: {
            expiry_duration: expiryMinutes,
            unit: "minute",
          },
          callbacks: {
            finish: appUrl ? `${appUrl}/checkout/success?order=${orderId}` : undefined,
          },
          ...(appUrl && !appUrl.includes("localhost")
            ? { override_notification_urls: [`${appUrl.replace(/\/$/, "")}/api/webhook/midtrans`] }
            : {}),
        }),
      });
      const payload = await res.json();
      return { res, payload };
    };

    let { res: response, payload: data } = await sendSnapCharge(midtransOrderId);
    if (
      !response.ok &&
      midtransOrderId === orderId &&
      JSON.stringify(data || {}).includes("already been taken")
    ) {
      midtransOrderId = makeRetryOrderId();
      ({ res: response, payload: data } = await sendSnapCharge(midtransOrderId));
    }

    if (!response.ok || !data?.redirect_url) {
      throw new Error(`Midtrans: ${data?.error_messages?.join(", ") || JSON.stringify(data)}`);
    }

    return { checkoutUrl: data.redirect_url, gatewayTxId: midtransOrderId };
  }

  /**
   * Batalkan transaksi Midtrans yang masih aktif (pending).
   * Midtrans Cancel API: POST /v2/{order_id}/cancel
   * Setelah dibatalkan: QRIS/VA langsung tidak bisa digunakan.
   * Midtrans akan kirim webhook cancel ke /api/webhook/midtrans sebagai konfirmasi.
   */
  async cancel(gatewayTxId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { serverKey, apiUrl } = await this.getConfig();
      const basicAuth = Buffer.from(`${serverKey}:`).toString("base64");

      const response = await fetch(`${apiUrl}/${gatewayTxId}/cancel`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();
      const txStatus = data?.transaction_status;

      // Status "cancel" atau "deny" = berhasil dibatalkan
      // Status "expire" = sudah expired sendiri = juga aman untuk re-init
      if (txStatus === "cancel" || txStatus === "deny" || txStatus === "expire") {
        return { success: true };
      }

      // Jika transaksi sudah settlement (terbayar), tidak boleh di-cancel
      if (txStatus === "settlement" || txStatus === "capture") {
        return { success: false, error: "Transaksi sudah terbayar, tidak bisa dibatalkan." };
      }

      // 404 = transaksi tidak ditemukan di Midtrans (misal belum dibuat atau sudah bersih)
      if (response.status === 404 || data?.status_code === "404") return { success: true };

      // 412 = status final tanpa menyebut yang mana: expire/cancel aman, tetapi settlement berarti uangnya sudah masuk.
      if (response.status === 412 || data?.status_code === "412") {
        const { status } = await this.verify(gatewayTxId);
        return status === "PAID"
          ? { success: false, error: "Transaksi sudah terbayar, tidak bisa dibatalkan." }
          : { success: true };
      }

      // Midtrans dapat menjawab HTTP 200 dengan status_code galat di body.
      if (response.ok && String(data?.status_code ?? "200").startsWith("2")) return { success: true };

      return { success: false, error: data?.error_messages?.join(", ") || JSON.stringify(data) };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  async verify(reference: string): Promise<{ status: "PAID" | "FAILED" | "PENDING"; grossAmount?: number }> {
    const { serverKey, apiUrl } = await this.getConfig();
    const basicAuth = Buffer.from(`${serverKey}:`).toString("base64");

    const response = await fetch(`${apiUrl}/${reference}/status`, {
      headers: { Authorization: `Basic ${basicAuth}` },
      signal: AbortSignal.timeout(8000),
    });

    const data = await response.json();
    const trxStatus = data?.transaction_status;
    const fraudStatus = typeof data?.fraud_status === "string" ? data.fraud_status.toLowerCase() : "";
    const parsedGross = data?.gross_amount !== undefined && data?.gross_amount !== null ? Number(data.gross_amount) : NaN;
    const grossAmount = Number.isFinite(parsedGross) && parsedGross > 0 ? parsedGross : undefined;

    if (trxStatus === "settlement") {
      return { status: "PAID", grossAmount };
    }
    if (trxStatus === "capture") {
      if (fraudStatus === "deny") return { status: "FAILED", grossAmount };
      if (!fraudStatus || fraudStatus === "accept") return { status: "PAID", grossAmount };
      return { status: "PENDING", grossAmount };
    }
    if (trxStatus === "expire" || trxStatus === "cancel" || trxStatus === "deny") {
      return { status: "FAILED", grossAmount };
    }
    return { status: "PENDING", grossAmount };
  }

  /** Verifikasi signature Midtrans webhook */
  static verifyWebhookSignature(payload: {
    order_id: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
    signatureSecretKey: string;
  }): boolean {
    const { order_id, status_code, gross_amount, signature_key, signatureSecretKey } = payload;
    const cleanSecretKey = (signatureSecretKey || "").trim();
    const cleanSignatureKey = (signature_key || "").trim().toLowerCase();
    if (!cleanSecretKey || !cleanSignatureKey) return false;

    // Coba variasi format gross_amount (dengan desimal .00 atau integer polos)
    const amountCandidates = [gross_amount];
    if (gross_amount && gross_amount.includes(".")) {
      amountCandidates.push(gross_amount.split(".")[0]);
    } else if (gross_amount && !gross_amount.includes(".")) {
      amountCandidates.push(`${gross_amount}.00`);
    }

    for (const amt of amountCandidates) {
      const raw = `${order_id}${status_code}${amt}${cleanSecretKey}`;
      const expected = crypto.createHash("sha512").update(raw).digest("hex").toLowerCase();
      if (expected.length === cleanSignatureKey.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(cleanSignatureKey))) return true;
    }
    return false;
  }
}
