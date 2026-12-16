import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { reconcileGatewayPayments } from "@/lib/paymentReconcile";
import { sendCronFailureAlertEmail } from "@/lib/mailer";
import { routeError } from "@/lib/routeError";

export const dynamic = "force-dynamic";

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const header = req.headers.get("authorization");
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const provided = Buffer.from(header);
  return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
}

/** Dipanggil cron tiap 10 menit (scripts/cron-reconcile.sh). */
export async function POST(req: NextRequest) {
  try {
    if (!isAuthorized(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const result = await reconcileGatewayPayments();
    if (result.needsReview.length > 0) {
      void sendCronFailureAlertEmail({
        jobName: "Rekonsiliasi Pembayaran",
        summary: `${result.needsReview.length} pembayaran diterima Midtrans tetapi order-nya tidak dapat dilunasi otomatis.`,
        details: result.needsReview.map((r) => `${r.invoiceNumber} (${r.orderId}): ${r.reason}`).join("\n"),
      });
    }
    return NextResponse.json({
      success: result.failed === 0,
      ...result,
      message: `${result.checked} order diperiksa, ${result.settled.length} dilunasi, ${result.expired.length} dibatalkan, ${result.needsReview.length} perlu ditinjau, ${result.failed} gagal diperiksa.`,
    });
  } catch (error) {
    return routeError("CronReconcilePayments", error, "Gagal menjalankan rekonsiliasi pembayaran");
  }
}
