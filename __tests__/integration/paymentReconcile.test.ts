/**
 * Uang yang masuk tidak boleh hilang dari catatan: rekonsiliasi berkala ke gateway saat webhook tidak pernah sampai, QR
 * yang habis langsung membatalkan tagihannya, dan perubahan pengaturan admin selalu punya pelaku.
 * (hanya berjalan di database `luxenary_test`)
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from "vitest";
import crypto from "crypto";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({ user: null as Record<string, unknown> | null, statuses: new Map<string, { status: string; grossAmount?: number }>(), down: false }));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (state.user ? { user: state.user } : null)) }));
vi.mock("@/lib/mailer", () => ({
  sendInvoiceEmail: vi.fn().mockResolvedValue(undefined),
  sendClientActivationEmail: vi.fn().mockResolvedValue({ success: true }),
  sendCronFailureAlertEmail: vi.fn().mockResolvedValue({ success: true }),
}));
vi.mock("@/lib/gatewayRegistry", () => {
  const gateway = {
    verify: async (ref: string) => {
      if (state.down) throw new Error("network down");
      return state.statuses.get(ref) ?? { status: "PENDING" };
    },
    cancel: async () => ({ success: true }),
  };
  return { getActiveGateway: async () => gateway, getGatewayById: async () => gateway, getActiveGatewayId: async () => "midtrans" };
});

import { prisma, pool } from "@/lib/prisma";
import { sendCronFailureAlertEmail } from "@/lib/mailer";
import { reconcileGatewayPayments } from "@/lib/paymentReconcile";
import { POST as cronReconcile } from "@/app/api/cron/reconcile-payments/route";
import { POST as webhook } from "@/app/api/webhook/midtrans/route";
import { POST as saveSettings } from "@/app/api/admin/settings/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const KEY = "SB-Mid-server-reconcile";
const RUN = `vitest_reconcile_${Date.now()}`;
const STARTED_AT = new Date();
const HOUR = 3_600_000;
const users: string[] = [];
let adminId = "";
let savedKey: string | null = null;

async function makeUser() {
  const user = await prisma.user.create({ data: { email: `${RUN}_${users.length}@t.local`, name: "Uji" } });
  users.push(user.id);
  return user;
}

async function makeOrder(extra: Record<string, unknown> = {}, userId?: string) {
  return prisma.order.create({
    data: {
      userId: userId ?? (await makeUser()).id, invoiceNumber: `${RUN}-${crypto.randomUUID()}`, planType: "TIER_1", amount: 99000, chargedAmount: 99000,
      status: "PENDING", gatewayId: "midtrans", gatewayTxId: crypto.randomUUID(), gatewaySessionExpiresAt: new Date(Date.now() - 60_000),
      expiredAt: new Date(Date.now() + 23 * HOUR), ...extra,
    },
  });
}

const paid = (txId: string | null, grossAmount = 99000) => state.statuses.set(txId!, { status: "PAID", grossAmount });
const statusOf = async (id: string) => (await prisma.order.findUniqueOrThrow({ where: { id } })).status;
const reconcile = (...ids: string[]) => reconcileGatewayPayments({ orderIds: ids });

describe.skipIf(!IS_TEST_DB)("rekonsiliasi pembayaran", () => {
  beforeAll(async () => {
    savedKey = (await prisma.adminSetting.findUnique({ where: { key: "midtrans_sandbox_server_key" } }))?.value ?? null;
    await prisma.adminSetting.upsert({ where: { key: "midtrans_sandbox_server_key" }, update: { value: KEY }, create: { key: "midtrans_sandbox_server_key", value: KEY, group: "payment" } });
    const admin = await prisma.admin.create({ data: { email: `${RUN}@admin.local`, username: RUN, name: "Uji", passwordHash: "x", role: "SUPER_ADMIN" } });
    adminId = admin.id;
  });

  beforeEach(() => {
    state.down = false;
    state.statuses.clear();
    vi.mocked(sendCronFailureAlertEmail).mockClear();
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { userId: { in: users } } });
    await prisma.user.deleteMany({ where: { id: { in: users } } });
    await prisma.webhookLog.deleteMany({ where: { createdAt: { gte: STARTED_AT }, source: { in: ["reconcile", "midtrans"] } } });
    await prisma.adminAuditLog.deleteMany({ where: { adminId } });
    await prisma.admin.delete({ where: { id: adminId } });
    await prisma.adminSetting.deleteMany({ where: { key: { startsWith: RUN } } });
    if (savedKey === null) await prisma.adminSetting.deleteMany({ where: { key: "midtrans_sandbox_server_key" } });
    else await prisma.adminSetting.update({ where: { key: "midtrans_sandbox_server_key" }, data: { value: savedKey } });
    await prisma.$disconnect();
    await pool.end();
  });

  it("webhook hilang dan QR sudah habis: order dilunasi dan dipenuhi, eksekusi kedua tidak mengulang", async () => {
    const order = await makeOrder();
    paid(order.gatewayTxId);
    expect((await reconcile(order.id)).settled).toEqual([order.id]);
    const after = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(after.status).toBe("PAID");
    expect(after.fulfilledAt).not.toBeNull();
    expect(await reconcile(order.id)).toMatchObject({ checked: 0, settled: [] });
  });

  it("order yang sudah EXPIRED tetapi uangnya masuk ikut dilunasi", async () => {
    const order = await makeOrder({ status: "EXPIRED" });
    paid(order.gatewayTxId);
    expect((await reconcile(order.id)).settled).toEqual([order.id]);
  });

  it("belum dibayar, sedang diklaim, tanpa sesi, atau di luar jendela 24 jam: tidak disentuh", async () => {
    const pending = await makeOrder();
    const claimed = await makeOrder({ gatewayTxId: `claim:${Date.now()}:x` });
    const none = await makeOrder({ gatewayTxId: null });
    const old = await makeOrder({ gatewaySessionExpiresAt: new Date(Date.now() - 25 * HOUR) });
    for (const o of [claimed, old]) paid(o.gatewayTxId);
    expect(await reconcile(pending.id, claimed.id, none.id, old.id)).toMatchObject({ checked: 1, settled: [], failed: 0 });
    for (const o of [pending, claimed, none, old]) expect(await statusOf(o.id)).toBe("PENDING");
  });

  it("nominal berbeda tidak dilunasi dan diperingatkan sekali saja", async () => {
    const order = await makeOrder();
    paid(order.gatewayTxId, 1000);
    expect((await reconcile(order.id)).needsReview).toMatchObject([{ orderId: order.id, reason: "amount_mismatch" }]);
    expect((await reconcile(order.id)).needsReview).toEqual([]);
    expect(await statusOf(order.id)).toBe("PENDING");
  });

  it("pengguna sudah punya paket lunas lain: dicatat untuk pengembalian dana", async () => {
    const user = await makeUser();
    await makeOrder({ status: "PAID", paidAt: new Date(), gatewayTxId: null }, user.id);
    const second = await makeOrder({}, user.id);
    paid(second.gatewayTxId);
    expect((await reconcile(second.id)).needsReview).toMatchObject([{ orderId: second.id, reason: "paid_on_closed_order" }]);
    expect(await statusOf(second.id)).toBe("PENDING");
  });

  it("gateway tidak terjangkau: tidak ada yang berubah dan dilaporkan gagal", async () => {
    const order = await makeOrder();
    state.down = true;
    expect(await reconcile(order.id)).toMatchObject({ checked: 1, settled: [], failed: 1 });
    expect(await statusOf(order.id)).toBe("PENDING");
  });

  it("endpoint cron menolak tanpa secret yang benar", async () => {
    const secret = process.env.CRON_SECRET;
    process.env.CRON_SECRET = "rahasia-uji";
    const call = (auth?: string) => cronReconcile(new NextRequest("http://localhost/api/cron/reconcile-payments", { method: "POST", headers: auth ? { authorization: auth } : {} }));
    expect((await call()).status).toBe(401);
    expect((await call("Bearer salah")).status).toBe(401);
    delete process.env.CRON_SECRET;
    expect((await call("Bearer undefined")).status).toBe(401);
    if (secret !== undefined) process.env.CRON_SECRET = secret;
  });

  describe("penutupan order yang tidak dibayar", () => {
    const failed = (txId: string | null) => state.statuses.set(txId!, { status: "FAILED" });

    it("notifikasi expire tidak pernah sampai: order ditutup saat rekonsiliasi", async () => {
      const order = await makeOrder();
      failed(order.gatewayTxId);
      const result = await reconcile(order.id);
      expect(result.expired).toEqual([order.id]);
      expect(await statusOf(order.id)).toBe("EXPIRED");
    });

    it("lewat batas 24 jam tanpa sesi gateway: order ditutup", async () => {
      const order = await makeOrder({ gatewayTxId: null, gatewaySessionExpiresAt: null, expiredAt: new Date(Date.now() - 1000) });
      expect((await reconcile(order.id)).expired).toEqual([order.id]);
      expect(await statusOf(order.id)).toBe("EXPIRED");
    });

    it("order berbukti transfer menunggu admin: tidak ditutup", async () => {
      const order = await makeOrder({ proofImageUrl: "/uploads/proofs/uji.webp", expiredAt: new Date(Date.now() - 1000) });
      failed(order.gatewayTxId);
      expect((await reconcile(order.id)).expired).toEqual([]);
      expect(await statusOf(order.id)).toBe("PENDING");
    });
  });

  describe("notifikasi expire dari Midtrans", () => {
    const expire = (orderId: string, tx: string | null) =>
      webhook(
        new NextRequest("http://localhost/api/webhook/midtrans", {
          method: "POST",
          body: JSON.stringify({
            order_id: orderId, status_code: "202", gross_amount: "99000.00", transaction_status: "expire", transaction_id: tx,
            signature_key: crypto.createHash("sha512").update(`${orderId}20299000.00${KEY}`).digest("hex"),
          }),
        })
      );

    it("QRIS habis: order langsung EXPIRED walau batas 24 jam belum lewat", async () => {
      const order = await makeOrder({ gatewaySessionExpiresAt: new Date(Date.now() + 60_000) });
      expect((await expire(order.id, order.gatewayTxId)).status).toBe(200);
      expect(await statusOf(order.id)).toBe("EXPIRED");
    });

    it("batas hidup order sudah lewat: order EXPIRED", async () => {
      const order = await makeOrder({ expiredAt: new Date(Date.now() - 1000) });
      await expire(order.id, order.gatewayTxId);
      expect(await statusOf(order.id)).toBe("EXPIRED");
    });
  });

  describe("jejak audit pengaturan admin", () => {
    const save = (updates: Array<{ key: string; value: string }>) =>
      saveSettings(new NextRequest("http://localhost/api/admin/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(updates) }));
    const lastLog = () => prisma.adminAuditLog.findFirst({ where: { adminId, action: "UPDATE_SETTINGS" }, orderBy: { createdAt: "desc" } });

    beforeEach(() => {
      state.user = { id: adminId, email: `${RUN}@admin.local`, role: "SUPER_ADMIN", isAdmin: true, permissions: [] };
    });

    it("mencatat pelaku, nilai lama, dan nilai baru", async () => {
      expect((await save([{ key: `${RUN}_a`, value: "sandbox" }])).status).toBe(200);
      expect((await save([{ key: `${RUN}_a`, value: "production" }])).status).toBe(200);
      const log = await lastLog();
      expect(log?.details).toBe(`${RUN}_a: "sandbox" -> "production"`);
      expect(log?.adminLabel).toBe(`${RUN}@admin.local`);
    });

    it("nilai rahasia tidak pernah tertulis di log, dan mask tidak menimpa nilai asli", async () => {
      await save([{ key: "midtrans_sandbox_server_key", value: "SB-Mid-server-rahasiabaru" }]);
      const log = await lastLog();
      expect(log?.details).toBe("midtrans_sandbox_server_key: diganti");
      const before = await prisma.adminAuditLog.count({ where: { adminId } });
      await save([{ key: "midtrans_sandbox_server_key", value: "••••••••••••" }]);
      expect((await prisma.adminSetting.findUnique({ where: { key: "midtrans_sandbox_server_key" } }))?.value).toBe("SB-Mid-server-rahasiabaru");
      expect(await prisma.adminAuditLog.count({ where: { adminId } })).toBe(before);
    });

    it("menyimpan ulang nilai yang sama tidak menambah log", async () => {
      await save([{ key: `${RUN}_b`, value: "x" }]);
      const before = await prisma.adminAuditLog.count({ where: { adminId } });
      await save([{ key: `${RUN}_b`, value: "x" }]);
      expect(await prisma.adminAuditLog.count({ where: { adminId } })).toBe(before);
    });
  });
});
