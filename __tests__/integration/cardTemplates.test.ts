/**
 * Template Kartu Meja QR di database (tab admin "Fitur & Tampilan"): seed 4 template bawaan, CRUD admin dengan modul
 * `features`, perlindungan template bawaan, pilihan klien hanya template aktif, dan pemeriksaan pemakaian aset pustaka
 * (hanya di `luxenary_test`).
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const session = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (session.user ? { user: session.user } : null)) }));

import { prisma, pool } from "@/lib/prisma";
import { invalidateCardTemplates, listCardTemplates } from "@/lib/cardTemplates";
import { mergeFeatureSettingsInput } from "@/lib/featureSettings";
import { assetUsage } from "@/lib/themeBuilder/server";
import { GET as listTemplates, POST as createTemplate } from "@/app/api/admin/card-templates/route";
import { PATCH as updateTemplate, DELETE as deleteTemplate } from "@/app/api/admin/card-templates/[id]/route";
import { GET as clientTemplates } from "@/app/api/client/invitations/[id]/card-templates/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_cardtpl_${Date.now()}`;
const KEY = `uji_kartu_${Date.now().toString(36)}`;
const ASSET = "/assets/ornaments/akademia/cover-crest.webp";
const ids = { admin: "", support: "", user: "", other: "", order: "", invitation: "", template: "" };

const json = (method: string, body?: unknown) =>
  new NextRequest("http://localhost/x", { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const asAdmin = (role = "ADMIN") => {
  session.user = { id: role === "SUPPORT" ? ids.support : ids.admin, email: `${TAG}@t.local`, role, isAdmin: true, permissions: [] };
};
const asClient = (id = ids.user) => {
  session.user = { id, email: `${TAG}@t.local`, role: "CLIENT", isAdmin: false };
};

describe.skipIf(!IS_TEST_DB)("template Kartu Meja QR di database", () => {
  let baseSpec: Record<string, unknown>;

  beforeAll(async () => {
    ids.admin = (await prisma.admin.create({ data: { username: TAG, email: `${TAG}@t.local`, name: "Admin Uji", role: "ADMIN", permissions: [] } })).id;
    ids.support = (await prisma.admin.create({ data: { username: `${TAG}_s`, email: `${TAG}_s@t.local`, name: "Support Uji", role: "SUPPORT", permissions: [] } })).id;
    ids.user = (await prisma.user.create({ data: { email: `${TAG}@t.local`, name: "Klien Uji" } })).id;
    ids.other = (await prisma.user.create({ data: { email: `${TAG}_o@t.local`, name: "Klien Lain" } })).id;
    ids.order = (await prisma.order.create({ data: { userId: ids.user, invoiceNumber: TAG, planType: "TIER_2", amount: 0, status: "PAID", paidAt: new Date() } })).id;
    ids.invitation = (await prisma.invitation.create({
      data: { userId: ids.user, orderId: ids.order, themeId: "kalandra", status: "PUBLISHED", invitationSlug: TAG, featureSettings: { showGuestMemories: true } },
    })).id;
    baseSpec = (await prisma.cardTemplate.findUniqueOrThrow({ where: { key: "royal_heritage" } })).spec as Record<string, unknown>;
  });

  beforeEach(() => {
    session.user = null;
    invalidateCardTemplates();
  });

  afterAll(async () => {
    session.user = null;
    await prisma.cardTemplate.deleteMany({ where: { key: { startsWith: "uji_kartu_" } } });
    await prisma.cardTemplate.updateMany({ where: { isBuiltin: true }, data: { isActive: true } });
    await prisma.invitation.deleteMany({ where: { id: ids.invitation } });
    await prisma.order.deleteMany({ where: { id: ids.order } });
    await prisma.user.deleteMany({ where: { id: { in: [ids.user, ids.other] } } });
    await prisma.adminAuditLog.deleteMany({ where: { adminId: { in: [ids.admin, ids.support] } } });
    await prisma.admin.deleteMany({ where: { id: { in: [ids.admin, ids.support] } } });
    invalidateCardTemplates();
    await prisma.$disconnect();
    await pool.end();
  });

  it("migrasi mengisi 4 template bawaan dengan key lama dan spesifikasi yang sah", async () => {
    const builtins = (await listCardTemplates()).filter((t) => t.isBuiltin).map((t) => t.key);
    expect(builtins).toEqual(["warm_editorial", "modern_minimalist", "royal_heritage", "retro_polaroid"]);
  });

  it("tanpa sesi 401, SUPPORT tanpa modul features 403, ADMIN bawaan boleh", async () => {
    expect((await listTemplates()).status).toBe(401);
    asAdmin("SUPPORT");
    expect((await listTemplates()).status).toBe(403);
    asAdmin();
    const res = await listTemplates();
    expect(res.status).toBe(200);
    expect((await res.json()).templates.length).toBeGreaterThanOrEqual(4);
  });

  it("membuat template: gambar luar domain dan warna tidak sah ditolak, key ganda 409, template baru mulai sebagai draf", async () => {
    asAdmin();
    const external = await createTemplate(json("POST", { key: KEY, name: "Uji", spec: { ...baseSpec, ornaments: [{ url: "https://contoh.com/a.png", x: 0.5, y: 0.5, width: 0.3, opacity: 1 }] } }));
    expect(external.status).toBe(400);
    expect((await external.json()).error).toMatch(/pustaka aset/);
    const badColor = await createTemplate(json("POST", { key: KEY, name: "Uji", spec: { ...baseSpec, background: { color: "merah", image: null } } }));
    expect(badColor.status).toBe(400);
    const ok = await createTemplate(json("POST", { key: KEY, name: "Uji Emas", spec: { ...baseSpec, ornaments: [{ url: ASSET, x: 0.5, y: 0.1, width: 0.4, opacity: 1 }] } }));
    expect(ok.status).toBe(201);
    ids.template = (await ok.json()).id;
    expect((await prisma.cardTemplate.findUniqueOrThrow({ where: { id: ids.template } })).isActive).toBe(false);
    expect((await createTemplate(json("POST", { key: KEY, name: "Dobel", spec: baseSpec }))).status).toBe(409);
    expect(await prisma.adminAuditLog.count({ where: { adminId: ids.admin, action: "CARD_TEMPLATE_CREATE" } })).toBe(1);
  });

  it("template bawaan: desain tidak bisa diubah atau dihapus; template utama tidak bisa dinonaktifkan; yang lain boleh", async () => {
    asAdmin();
    const warm = await prisma.cardTemplate.findUniqueOrThrow({ where: { key: "warm_editorial" } });
    const retro = await prisma.cardTemplate.findUniqueOrThrow({ where: { key: "retro_polaroid" } });
    expect((await updateTemplate(json("PATCH", { name: "Ganti" }), params(warm.id))).status).toBe(409);
    expect((await updateTemplate(json("PATCH", { spec: baseSpec }), params(retro.id))).status).toBe(409);
    expect((await deleteTemplate(json("DELETE"), params(retro.id))).status).toBe(409);
    expect((await updateTemplate(json("PATCH", { isActive: false }), params(warm.id))).status).toBe(409);
    expect((await updateTemplate(json("PATCH", { isActive: false }), params(retro.id))).status).toBe(200);
    expect((await updateTemplate(json("PATCH", { isActive: true }), params(retro.id))).status).toBe(200);
    expect((await updateTemplate(json("PATCH", { key: "ganti" }), params(ids.template))).status).toBe(400);
  });

  it("klien: draf tidak bisa dipilih, template aktif bisa; daftar hanya untuk pemilik undangan", async () => {
    const stored = { memoriesCardLayout: "royal_heritage" };
    const draft = await mergeFeatureSettingsInput(stored, { memoriesCardLayout: KEY }, "TIER_2", false);
    expect(draft.ok && draft.value.memoriesCardLayout).toBe("royal_heritage");
    const unknown = await mergeFeatureSettingsInput(stored, { memoriesCardLayout: "tidak_ada" }, "TIER_2", false);
    expect(unknown.ok && unknown.value.memoriesCardLayout).toBe("royal_heritage");

    expect((await clientTemplates(json("GET"), params(ids.invitation))).status).toBe(401);
    asClient(ids.other);
    expect((await clientTemplates(json("GET"), params(ids.invitation))).status).toBe(404);
    asClient();
    const before = await (await clientTemplates(json("GET"), params(ids.invitation))).json();
    expect(before.selectedKey).toBe("warm_editorial");
    expect(before.templates.map((t: { key: string }) => t.key)).not.toContain(KEY);

    asAdmin();
    expect((await updateTemplate(json("PATCH", { isActive: true }), params(ids.template))).status).toBe(200);
    invalidateCardTemplates();
    const allowed = await mergeFeatureSettingsInput(stored, { memoriesCardLayout: KEY }, "TIER_2", false);
    expect(allowed.ok && allowed.value.memoriesCardLayout).toBe(KEY);
    asClient();
    const after = await (await clientTemplates(json("GET"), params(ids.invitation))).json();
    expect(after.templates.map((t: { key: string }) => t.key)).toContain(KEY);
  });

  it("template yang dinonaktifkan tetap tampil untuk undangan yang sudah memilihnya", async () => {
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { featureSettings: { showGuestMemories: true, memoriesCardLayout: KEY } } });
    asAdmin();
    expect((await updateTemplate(json("PATCH", { isActive: false }), params(ids.template))).status).toBe(200);
    invalidateCardTemplates();
    asClient();
    const res = await (await clientTemplates(json("GET"), params(ids.invitation))).json();
    expect(res.selectedKey).toBe(KEY);
    expect(res.templates[0].key).toBe(KEY);
  });

  it("aset pustaka yang dipakai template kartu tercatat di assetUsage (Theme Builder tidak menghapusnya)", async () => {
    expect(await assetUsage(ASSET)).toContain(`kartu meja ${KEY}`);
  });

  it("hapus: template yang dipakai ditolak 409, yang tidak terpakai terhapus", async () => {
    asAdmin();
    const used = await deleteTemplate(json("DELETE"), params(ids.template));
    expect(used.status).toBe(409);
    expect((await used.json()).error).toMatch(/dipakai 1 undangan/);
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { featureSettings: { showGuestMemories: true } } });
    expect((await deleteTemplate(json("DELETE"), params(ids.template))).status).toBe(200);
    expect(await prisma.cardTemplate.count({ where: { key: KEY } })).toBe(0);
  });
});
