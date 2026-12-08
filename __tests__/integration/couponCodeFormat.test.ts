/**
 * Kode kupon boleh memuat titik (mis. SOREHARI.STORY) dan karakter lain ditolak dengan pesan, bukan dibuang diam-diam.
 * Sebelumnya `SOREHARI.STORY` tersimpan sebagai `SOREHARISTORY`, sementara pembeli yang mengetik kode berpromosi
 * mendapat "Kode promo tidak ditemukan" (hanya di `luxenary_test`).
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const session = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (session.user ? { user: session.user } : null)) }));

import { prisma, pool } from "@/lib/prisma";
import { invalidateSettingsCache } from "@/lib/settings";
import { POST as marketingAction } from "@/app/api/admin/marketing/route";
import { POST as validatePromo } from "@/app/api/public/promo/validate/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_coupondot_${Date.now()}`;
const CODE = `T${Date.now().toString(36).toUpperCase()}.STORY`;

const json = (url: string, body: unknown) =>
  new NextRequest(`http://localhost${url}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

describe.skipIf(!IS_TEST_DB)("format kode kupon", () => {
  const ids = { admin: "", user: "", order: "" };
  let promoEnabledBefore: string | null = null;

  const createCoupon = (code: string) =>
    marketingAction(json("/api/admin/marketing", { action: "CREATE_COUPON", code, discountType: "PERCENT", discountValue: 35, quotaLimit: 5, isActive: true }));

  beforeAll(async () => {
    promoEnabledBefore = (await prisma.adminSetting.findUnique({ where: { key: "promo_enabled" } }))?.value ?? null;
    await prisma.adminSetting.upsert({ where: { key: "promo_enabled" }, create: { key: "promo_enabled", value: "true", group: "payment" }, update: { value: "true" } });
    invalidateSettingsCache();
    const admin = await prisma.admin.create({ data: { username: TAG, email: `${TAG}@t.local`, name: "Admin Uji", role: "SUPER_ADMIN", permissions: [] } });
    ids.admin = admin.id;
    const user = await prisma.user.create({ data: { email: `${TAG}@t.local`, name: "Klien Uji" } });
    ids.user = user.id;
    const order = await prisma.order.create({
      data: { userId: user.id, invoiceNumber: `INV-LUX-${TAG}`, planType: "TIER_2", amount: 149000, status: "PENDING", expiredAt: new Date(Date.now() + 3600_000) },
    });
    ids.order = order.id;
  });

  beforeEach(() => {
    session.user = { id: ids.admin, role: "SUPER_ADMIN", isAdmin: true, permissions: [] };
  });

  afterAll(async () => {
    session.user = null;
    await prisma.promoHold.deleteMany({ where: { orderId: ids.order } });
    await prisma.order.deleteMany({ where: { id: ids.order } });
    await prisma.promoCoupon.deleteMany({ where: { code: { in: [CODE, CODE.replace(".", "")] } } });
    await prisma.user.deleteMany({ where: { id: ids.user } });
    await prisma.adminAuditLog.deleteMany({ where: { adminId: ids.admin } });
    await prisma.admin.deleteMany({ where: { id: ids.admin } });
    if (promoEnabledBefore === null) await prisma.adminSetting.deleteMany({ where: { key: "promo_enabled" } });
    else await prisma.adminSetting.update({ where: { key: "promo_enabled" }, data: { value: promoEnabledBefore } });
    await pool.query("DELETE FROM rate_limit_counters WHERE key LIKE 'promo_validate:%'");
    invalidateSettingsCache();
    await prisma.$disconnect();
    await pool.end();
  });

  it("kode bertitik tersimpan apa adanya (huruf besar), bukan tanpa titik", async () => {
    const res = await createCoupon(` ${CODE.toLowerCase()} `);
    expect(res.status).toBe(200);
    expect(await prisma.promoCoupon.findUnique({ where: { code: CODE } })).not.toBeNull();
    expect(await prisma.promoCoupon.findUnique({ where: { code: CODE.replace(".", "") } })).toBeNull();
  });

  it("pembeli yang mengetik kode bertitik mendapat diskon", async () => {
    session.user = { id: ids.user, email: `${TAG}@t.local`, role: "CLIENT", isAdmin: false };
    const res = await validatePromo(json("/api/public/promo/validate", { code: CODE.toLowerCase(), orderId: ids.order }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.code).toBe(CODE);
    expect(body.discountAmount).toBeGreaterThan(0);
  });

  it.each([
    ["garis bawah", "SOREHARI_STORY"],
    ["spasi di tengah", "SOREHARI STORY"],
    ["diawali titik", ".SOREHARI"],
    ["diakhiri titik", "SOREHARI."],
    ["terlalu pendek", "AB"],
    ["lebih dari 20 karakter", "A".repeat(21)],
  ])("menolak %s dengan pesan, tanpa menyimpan", async (_label, code) => {
    const before = await prisma.promoCoupon.count();
    const res = await createCoupon(code);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/huruf, angka, titik, atau tanda minus/);
    expect(await prisma.promoCoupon.count()).toBe(before);
  });
});
