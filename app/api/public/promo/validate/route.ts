import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { hasAdminPermission } from "@/lib/adminPermissions";
import { NextRequest, NextResponse } from "next/server";
import { PlanType } from "@prisma/client";
import { normalizePlanType } from "@/lib/planUtils";
import { logger } from "@/lib/logger";
import { rateLimitDb } from "@/lib/rateLimit";
import { HttpError, routeError } from "@/lib/routeError";
import { calculatePartnerWholesaleDiscount, isPartnerWholesaleInvoice } from "@/lib/clientActivation";

export const dynamic = "force-dynamic";

/**
 * POST /api/public/promo/validate
 * Titik 1: Validasi kode promo/referral dan reservasi kuota via PromoHold (Atomic with DB Lock)
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu untuk menggunakan kode promo." },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    // Pesan "kode tidak ditemukan" membedakan kode yang ada dari yang tidak; tanpa batas, akun mana pun dapat menebak kode.
    if (!(await rateLimitDb(`promo_validate:${userId}`, 10, 60_000))) {
      return NextResponse.json({ error: "Terlalu banyak percobaan kode promo. Silakan coba lagi sebentar." }, { status: 429 });
    }
    const body = await req.json().catch(() => ({}));
    const { code: rawCode, orderId } = body;

    if (!rawCode || typeof rawCode !== "string" || !rawCode.trim()) {
      return NextResponse.json({ error: "Kode promo tidak boleh kosong." }, { status: 400 });
    }

    if (!orderId) {
      return NextResponse.json({ error: "orderId wajib disertakan." }, { status: 400 });
    }

    const cleanCode = rawCode.trim().toUpperCase();

    // 1. Cek Master Switch Promo di AdminSetting
    const promoSetting = await prisma.adminSetting.findUnique({
      where: { key: "promo_enabled" },
    });
    if (promoSetting?.value !== "true") {
      return NextResponse.json(
        { error: "Fitur kode promo sedang tidak diaktifkan." },
        { status: 400 }
      );
    }

    // 2. Cek Order milik user ini dan berstatus PENDING
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          include: {
            provisionedByPartner: {
              select: {
                id: true,
                name: true,
                isActive: true,
                commissionType: true,
                commissionValue: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
    }

    if (order.userId !== userId && !hasAdminPermission(session.user, "orders")) {
      return NextResponse.json({ error: "Akses ditolak. Bukan order Anda." }, { status: 403 });
    }

    if (order.status !== "PENDING") {
      return NextResponse.json(
        { error: `Order tidak dapat diproses (Status: ${order.status}).` },
        { status: 400 }
      );
    }

    if (order.orderType !== "NEW") {
      return NextResponse.json(
        { error: "Kode promo hanya berlaku untuk pendaftaran paket baru, bukan untuk upgrade atau add-on." },
        { status: 400 }
      );
    }

    // 2.1 Anti-Stacking Ketat: Hanya blokir kupon publik pada tagihan grosir Mitra WO (INV-WO-...).
    //     Pembelian mandiri klien (INV-LUX-..., misal undangan ke-2) tetap bebas memakai kode promo publik.
    const partner = order.user?.provisionedByPartner;
    if (
      isPartnerWholesaleInvoice(order.invoiceNumber) &&
      partner &&
      partner.isActive &&
      calculatePartnerWholesaleDiscount(Number(order.amount), partner) > 0
    ) {
      return NextResponse.json(
        {
          error: `Akun Anda sudah mendapatkan Harga Khusus Mitra (${partner.name}) secara otomatis dan tidak dapat digabung dengan kode promo publik.`,
          code: "PARTNER_DISCOUNT_NO_STACK",
        },
        { status: 400 }
      );
    }

    const now = new Date();

    // 3. Eksekusi Validasi & Locking Kuota via DB Transaction (Atomic)
    const result = await prisma.$transaction(async (tx) => {
      // 3.1 Lock baris kupon via SELECT ... FOR UPDATE untuk cegah race condition
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM promo_coupons WHERE UPPER(code) = ${cleanCode} LIMIT 1 FOR UPDATE
      `;

      if (!locked || locked.length === 0) {
        throw new HttpError(400, "Kode promo tidak ditemukan.");
      }

      // Data diambil lewat Prisma bertipe: query mentah mengembalikan kolom enum[] (applicablePlans) sebagai teks "{...}".
      const coupon = await tx.promoCoupon.findUniqueOrThrow({ where: { id: locked[0].id } });

      // 3.2 Cek status aktif
      if (!coupon.isActive) {
        throw new HttpError(400, "Kode promo sudah tidak aktif.");
      }

      // 3.3 Cek periode berlaku
      if (coupon.validFrom && new Date(coupon.validFrom) > now) {
        throw new HttpError(400, "Kode promo belum mulai berlaku.");
      }
      if (coupon.validUntil && new Date(coupon.validUntil) < now) {
        throw new HttpError(400, "Masa berlaku kode promo telah berakhir.");
      }

      // 3.4 Cek paket yang berlaku (applicablePlans)
      if (coupon.applicablePlans && coupon.applicablePlans.length > 0) {
        if (!coupon.applicablePlans.includes(order.planType as PlanType)) {
          throw new HttpError(400, `Kode promo ini hanya berlaku untuk paket: ${coupon.applicablePlans.join(", ")}.`);
        }
      }

      // 3.5 Cek Anti Self-Referral jika ini kode mitra
      if (coupon.partnerId) {
        const partner = await tx.partnerAffiliate.findUnique({
          where: { id: coupon.partnerId },
        });

        if (partner) {
          const userEmail = order.user?.email?.toLowerCase();
          const userPhone = order.user?.phoneNumber?.replace(/\D/g, "");
          const partnerEmail = partner.email?.toLowerCase();
          const partnerPhone = partner.phoneNumber?.replace(/\D/g, "");

          if (
            (partnerEmail && userEmail && partnerEmail === userEmail) ||
            (partnerPhone && userPhone && partnerPhone === userPhone)
          ) {
            throw new HttpError(400, "Anda tidak dapat menggunakan kode referral milik sendiri.");
          }
        }
      }

      // 3.6 Cek per-user limit
      if (coupon.perUserLimit && coupon.perUserLimit > 0) {
        const userUsageCount = await tx.order.count({
          where: {
            userId,
            promoCouponId: coupon.id,
            status: "PAID",
          },
        });

        if (userUsageCount >= coupon.perUserLimit) {
          throw new HttpError(400, `Anda telah mencapai batas maksimal pemakaian (${coupon.perUserLimit}x) untuk kode ini.`);
        }
      }

      // 3.7 Cek kuota efektif (Celah 4: perhitungkan hold aktif yang belum kedaluwarsa)
      if (coupon.quotaLimit !== null && coupon.quotaLimit !== undefined) {
        const activeHolds = await tx.promoHold.count({
          where: {
            promoCode: coupon.code,
            status: "HELD",
            expiresAt: { gt: now },
            orderId: { not: order.id }, // Jangan hitung order sendiri
          },
        });

        const effectiveUsed = coupon.usageCount + activeHolds;
        if (effectiveUsed >= coupon.quotaLimit) {
          throw new HttpError(400, "Kuota pemakaian kode promo ini sudah habis.");
        }
      }

      // 3.8 Hitung nominal diskon berdasarkan base package price
      // Ambil harga dasar paket dari setting atau order amount
      const canonical = normalizePlanType(order.planType);
      const priceKeyMap: Record<string, string> = {
        TIER_1: "price_tier1",
        TIER_2: "price_tier2",
        TIER_3: "price_tier3",
      };
      const priceSettingKey = priceKeyMap[canonical];
      const basePriceSetting = await tx.adminSetting.findUnique({ where: { key: priceSettingKey } });
      const basePackagePrice = basePriceSetting && !isNaN(Number(basePriceSetting.value))
        ? Number(basePriceSetting.value)
        : Number(order.amount);

      // Cek minimum belanja (minOrderAmount)
      if (coupon.minOrderAmount && basePackagePrice < Number(coupon.minOrderAmount)) {
        throw new HttpError(400, `Minimal pembelian untuk menggunakan kode ini adalah Rp ${Number(coupon.minOrderAmount).toLocaleString("id-ID")}.`);
      }

      let calculatedDiscount = 0;
      if (coupon.discountType === "NOMINAL") {
        calculatedDiscount = Number(coupon.discountValue);
      } else if (coupon.discountType === "PERCENT") {
        calculatedDiscount = Math.round(basePackagePrice * (Number(coupon.discountValue) / 100));
        if (coupon.maxDiscountAmount && Number(coupon.maxDiscountAmount) > 0) {
          calculatedDiscount = Math.min(calculatedDiscount, Number(coupon.maxDiscountAmount));
        }
      }

      // Pastikan diskon tidak melebihi harga layanan
      calculatedDiscount = Math.max(0, Math.min(calculatedDiscount, basePackagePrice));

      // Tagihan Rp 0 tidak punya jalur pembayaran: gateway menolak nominal nol dan order akan macet di halaman bayar.
      if (basePackagePrice > 0 && calculatedDiscount >= basePackagePrice) {
        throw new HttpError(400, "Kode promo ini membuat tagihan menjadi Rp 0, yang belum didukung pembayaran online. Gunakan kode lain atau hubungi admin.");
      }

      // 3.9 Bersihkan PromoHold lama pada order ini jika ada
      await tx.promoHold.deleteMany({
        where: { orderId: order.id },
      });

      // 3.10 Buat PromoHold baru (Kunci diskon & kuota)
      // expiresAt mengikuti batas waktu Order (order.expiredAt atau now + 24 jam)
      const holdExpiresAt = order.expiredAt || new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const hold = await tx.promoHold.create({
        data: {
          promoCode: coupon.code,
          orderId: order.id,
          userId,
          status: "HELD",
          discountAmount: calculatedDiscount,
          expiresAt: holdExpiresAt,
        },
      });

      return {
        valid: true,
        holdId: hold.id,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        discountAmount: calculatedDiscount,
        basePrice: basePackagePrice,
        validUntil: coupon.validUntil ? new Date(coupon.validUntil).getTime() : null,
      };
    });

    return NextResponse.json(result);
  } catch (err) {
    return routeError("PromoValidate", err, "Gagal memvalidasi kode promo");
  }
}

/**
 * DELETE /api/public/promo/validate?orderId=xxx
 * Melepaskan PromoHold aktif jika pengguna membatalkan/menghapus promo sebelum konfirmasi.
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("orderId");

    if (!orderId) {
      return NextResponse.json({ error: "orderId wajib diisi" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        userId: true,
        status: true,
        planType: true,
        amount: true,
        discountAmount: true,
        promoCodeApplied: true,
        gatewayId: true,
        gatewayTxId: true,
        proofImageUrl: true,
      },
    });
    if (!order) {
      return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
    }
    if (order.userId !== session.user.id && !hasAdminPermission(session.user, "orders")) {
      return NextResponse.json({ error: "Akses ditolak. Bukan order Anda." }, { status: 403 });
    }
    // Bukti transfer sudah dikirim untuk nominal berdiskon; mengembalikan harga normal membuat nominal order tidak cocok
    // dengan transfer yang sedang diverifikasi admin.
    if (order.status === "PENDING" && order.proofImageUrl) {
      return NextResponse.json({ error: "Bukti transfer untuk nominal ini sudah dikirim, sehingga promo tidak dapat dilepas." }, { status: 409 });
    }

    // Diskon yang sudah dikunci saat konfirmasi sudah tertanam di nominal order dan sesi gateway. Melepas hold saja
    // akan membebaskan kuota kupon sementara order tetap berdiskon, jadi order dikembalikan ke harga normal.
    if (order.status === "PENDING" && order.promoCodeApplied) {
      const hasGatewaySession = Boolean(order.gatewayTxId);
      if (hasGatewaySession) {
        const { getGatewayById, getActiveGateway } = await import("@/lib/gatewayRegistry");
        const gateway = order.gatewayId ? await getGatewayById(order.gatewayId) : await getActiveGateway();
        const cancelRes = await gateway.cancel(order.gatewayTxId || orderId);
        if (!cancelRes.success && cancelRes.error?.includes("terbayar")) {
          return NextResponse.json({ error: "Pesanan ini sudah terbayar di payment gateway dan promo tidak dapat dilepas." }, { status: 409 });
        }
        if (!cancelRes.success) {
          return NextResponse.json({ error: "Sesi pembayaran aktif belum dapat dibatalkan saat ini. Silakan coba lagi sebentar." }, { status: 502 });
        }
      }

      const priceKey = { TIER_1: "price_tier1", TIER_2: "price_tier2", TIER_3: "price_tier3" }[normalizePlanType(order.planType) as "TIER_1" | "TIER_2" | "TIER_3"];
      const priceSetting = await prisma.adminSetting.findUnique({ where: { key: priceKey } });
      const listPrice = priceSetting && Number(priceSetting.value) > 0
        ? Number(priceSetting.value)
        : Number(order.amount) + Number(order.discountAmount ?? 0);

      await prisma.order.updateMany({
        where: { id: orderId, status: "PENDING" },
        data: {
          amount: listPrice,
          discountAmount: null,
          promoCodeApplied: null,
          promoCouponId: null,
          checkoutConfirmedAt: null,
          ...(hasGatewaySession ? { gatewayQrString: null, gatewayCheckoutUrl: null, gatewaySessionExpiresAt: null, gatewayTxId: null, chargedAmount: null } : {}),
        },
      });
    }

    const { releaseOrderPromoHold } = await import("@/lib/marketing");
    await releaseOrderPromoHold(orderId);

    return NextResponse.json({ success: true, message: "Promo hold berhasil dilepaskan" });
  } catch (err) {
    logger.error("PromoRelease", "Gagal melepaskan promo hold", err);
    return NextResponse.json({ error: "Gagal melepaskan promo" }, { status: 500 });
  }
}
