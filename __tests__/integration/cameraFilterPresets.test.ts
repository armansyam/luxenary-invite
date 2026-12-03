/**
 * Preset filter kamera tamu di database (tab admin "Fitur & Tampilan"): seed 14 preset, CRUD admin dengan modul
 * `features`, larangan hapus preset yang dipakai, dan validasi pilihan klien (hanya di `luxenary_test`).
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const session = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (session.user ? { user: session.user } : null)) }));

import { prisma, pool } from "@/lib/prisma";
import { invalidateCameraFilters, resolveCameraFilter } from "@/lib/cameraFilters";
import { mergeFeatureSettingsInput } from "@/lib/featureSettings";
import { GET as listFilters, POST as createFilter } from "@/app/api/admin/camera-filters/route";
import { PATCH as updateFilter, DELETE as deleteFilter } from "@/app/api/admin/camera-filters/[id]/route";
import { PATCH as patchMemories } from "@/app/api/client/invitations/[id]/memories/route";
import { POST as uploadLut, DELETE as deleteLut } from "@/app/api/admin/camera-filters/[id]/lut/route";
import { GET as clientLut } from "@/app/api/client/camera-filters/[key]/lut/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_camfilter_${Date.now()}`;
const KEY = `uji_${Date.now().toString(36)}`;
const ids = { admin: "", support: "", user: "", order: "", invitation: "", preset: "" };

const json = (url: string, method: string, body?: unknown) =>
  new NextRequest(`http://localhost${url}`, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
const asAdmin = (role = "ADMIN", permissions: string[] = []) => {
  session.user = { id: role === "SUPPORT" ? ids.support : ids.admin, email: `${TAG}@t.local`, role, isAdmin: true, permissions };
};
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const look = { color: "contrast(1.1) saturate(0.9)", vignette: 0.2, hsl: { green: { hue: -12 } } };

describe.skipIf(!IS_TEST_DB)("preset filter kamera di database", () => {
  beforeAll(async () => {
    ids.admin = (await prisma.admin.create({ data: { username: TAG, email: `${TAG}@t.local`, name: "Admin Uji", role: "ADMIN", permissions: [] } })).id;
    ids.support = (await prisma.admin.create({ data: { username: `${TAG}_s`, email: `${TAG}_s@t.local`, name: "Support Uji", role: "SUPPORT", permissions: [] } })).id;
    ids.user = (await prisma.user.create({ data: { email: `${TAG}@t.local`, name: "Klien Uji" } })).id;
    ids.order = (await prisma.order.create({ data: { userId: ids.user, invoiceNumber: TAG, planType: "TIER_2", amount: 0, status: "PAID", paidAt: new Date() } })).id;
    ids.invitation = (await prisma.invitation.create({
      data: { userId: ids.user, orderId: ids.order, themeId: "kalandra", status: "PUBLISHED", invitationSlug: TAG, featureSettings: { showGuestMemories: true } },
    })).id;
  });

  beforeEach(() => {
    session.user = null;
    invalidateCameraFilters();
  });

  afterAll(async () => {
    session.user = null;
    await prisma.cameraFilterPreset.deleteMany({ where: { key: { startsWith: "uji_" } } });
    await prisma.invitation.deleteMany({ where: { id: ids.invitation } });
    await prisma.order.deleteMany({ where: { id: ids.order } });
    await prisma.user.deleteMany({ where: { id: ids.user } });
    await prisma.adminAuditLog.deleteMany({ where: { adminId: { in: [ids.admin, ids.support] } } });
    await prisma.admin.deleteMany({ where: { id: { in: [ids.admin, ids.support] } } });
    invalidateCameraFilters();
    await prisma.$disconnect();
    await pool.end();
  });

  it("migrasi mengisi 14 preset dengan key lama; preset bawaan Aura '90s", async () => {
    const keys = (await prisma.cameraFilterPreset.findMany({ where: { id: { startsWith: "seed_" } }, select: { key: true } })).map((r) => r.key);
    expect(keys).toHaveLength(14);
    expect(keys).toEqual(expect.arrayContaining(["aura_90s", "cinema_noir", "negatif_klasik", "malam_lampu"]));
    expect((await resolveCameraFilter(null)).id).toBe("aura_90s");
    expect((await resolveCameraFilter("key_yang_dihapus")).id).toBe("aura_90s");
  });

  it("tanpa sesi 401, SUPPORT tanpa modul features 403, ADMIN bawaan boleh", async () => {
    expect((await listFilters()).status).toBe(401);
    asAdmin("SUPPORT");
    expect((await listFilters()).status).toBe(403);
    asAdmin("ADMIN");
    const res = await listFilters();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.filters.length).toBeGreaterThanOrEqual(14);
    expect(body.usage).toBeTypeOf("object");
  });

  it("membuat preset: key/nilai tidak sah ditolak 400, key ganda 409, sah tersimpan dan tercatat audit", async () => {
    asAdmin();
    expect((await createFilter(json("/api/admin/camera-filters", "POST", { key: "Bukan Key", name: "X", look }))).status).toBe(400);
    const bad = await createFilter(json("/api/admin/camera-filters", "POST", { key: KEY, name: "Uji", look: { ...look, vignette: 2 } }));
    expect(bad.status).toBe(400);
    expect((await bad.json()).error).toMatch(/Vignette/);
    const ok = await createFilter(json("/api/admin/camera-filters", "POST", { key: KEY, name: "Uji Senja", look, planTypes: ["TIER_3"] }));
    expect(ok.status).toBe(201);
    ids.preset = (await ok.json()).id;
    expect((await createFilter(json("/api/admin/camera-filters", "POST", { key: KEY, name: "Dobel", look }))).status).toBe(409);
    expect(await prisma.adminAuditLog.count({ where: { adminId: ids.admin, action: "CAMERA_FILTER_CREATE" } })).toBe(1);
  });

  it("LUT .cube: unggah, daftar tanpa data, PATCH look mempertahankan LUT, kamera menerima LUT, hapus", async () => {
    const lines = ["LUT_3D_SIZE 2"];
    for (let b = 0; b < 2; b++) for (let g = 0; g < 2; g++) for (let r = 0; r < 2; r++) lines.push(`${b} ${g} ${r}`);
    const upload = (name: string, text: string) => {
      const form = new FormData();
      form.append("file", new File([text], name));
      return uploadLut(new NextRequest("http://localhost/x", { method: "POST", body: form }), params(ids.preset));
    };

    asAdmin("SUPPORT");
    expect((await upload("tukar.cube", lines.join("\n"))).status).toBe(403);
    asAdmin();
    expect((await upload("tukar.txt", lines.join("\n"))).status).toBe(400);
    const broken = await upload("rusak.cube", "LUT_3D_SIZE 2\n0 0 0");
    expect(broken.status).toBe(400);
    expect((await broken.json()).error).toMatch(/seharusnya 8/);
    const ok = await upload("tukar.cube", lines.join("\n"));
    expect(ok.status).toBe(200);
    expect((await ok.json()).lutInfo).toEqual({ size: 2, name: "tukar.cube" });

    const listed = (await (await listFilters()).json()).filters.find((f: { id: string }) => f.id === KEY);
    expect(listed.lut).toBeUndefined();
    expect(listed.lutInfo).toEqual({ size: 2, name: "tukar.cube" });

    expect((await updateFilter(json("", "PATCH", { look: { ...look, vignette: 0.3 } }), params(ids.preset))).status).toBe(200);
    invalidateCameraFilters();
    const camera = await resolveCameraFilter(KEY);
    expect(camera.vignette).toBe(0.3);
    expect(camera.lut?.size).toBe(2);

    session.user = null;
    expect((await clientLut(json("", "GET"), { params: Promise.resolve({ key: KEY }) })).status).toBe(401);
    session.user = { id: ids.user, email: `${TAG}@t.local`, role: "CLIENT", isAdmin: false };
    const clientRes = await clientLut(json("", "GET"), { params: Promise.resolve({ key: KEY }) });
    expect((await clientRes.json()).lut.data).toBe(camera.lut?.data);

    asAdmin();
    expect((await deleteLut(json("", "DELETE"), params(ids.preset))).status).toBe(200);
    invalidateCameraFilters();
    expect((await resolveCameraFilter(KEY)).lut).toBeUndefined();
    expect(await prisma.adminAuditLog.count({ where: { adminId: ids.admin, action: { in: ["CAMERA_FILTER_LUT_UPLOAD", "CAMERA_FILTER_LUT_DELETE"] } } })).toBe(2);
  });

  it("klien TIER_2 tidak bisa memilih preset khusus TIER_3; setelah dibuka untuk semua paket bisa", async () => {
    session.user = { id: ids.user, email: `${TAG}@t.local`, role: "CLIENT", isAdmin: false };
    const pick = () => patchMemories(json(`/api/client/invitations/${ids.invitation}/memories`, "PATCH", { memoriesFilter: KEY }), params(ids.invitation));
    expect((await pick()).status).toBe(400);
    asAdmin();
    expect((await updateFilter(json("", "PATCH", { planTypes: [] }), params(ids.preset))).status).toBe(200);
    expect((await updateFilter(json("", "PATCH", { key: "ganti" }), params(ids.preset))).status).toBe(400);
    session.user = { id: ids.user, email: `${TAG}@t.local`, role: "CLIENT", isAdmin: false };
    invalidateCameraFilters();
    expect((await pick()).status).toBe(200);
  });

  it("PUT undangan (Studio) tidak bisa menyimpan key asing atau preset di luar paket; nilai lama dipertahankan", async () => {
    asAdmin();
    expect((await updateFilter(json("", "PATCH", { planTypes: ["TIER_3"] }), params(ids.preset))).status).toBe(200);
    invalidateCameraFilters();
    const stored = { memoriesFilter: "cinema_noir" };
    const outOfPlan = await mergeFeatureSettingsInput(stored, { memoriesFilter: KEY }, "TIER_2", false);
    expect(outOfPlan.ok && outOfPlan.value.memoriesFilter).toBe("cinema_noir");
    const unknown = await mergeFeatureSettingsInput(stored, { memoriesFilter: "filter_palsu" }, "TIER_2", false);
    expect(unknown.ok && unknown.value.memoriesFilter).toBe("cinema_noir");
    const allowed = await mergeFeatureSettingsInput(stored, { memoriesFilter: KEY }, "TIER_3", false);
    expect(allowed.ok && allowed.value.memoriesFilter).toBe(KEY);
    expect((await updateFilter(json("", "PATCH", { planTypes: [] }), params(ids.preset))).status).toBe(200);
  });

  it("preset dinonaktifkan: tidak bisa dipilih lagi, tetapi kamera undangan yang memakainya tetap memakainya", async () => {
    asAdmin();
    expect((await updateFilter(json("", "PATCH", { isActive: false }), params(ids.preset))).status).toBe(200);
    invalidateCameraFilters();
    expect((await resolveCameraFilter(KEY)).id).toBe(KEY);
    session.user = { id: ids.user, email: `${TAG}@t.local`, role: "CLIENT", isAdmin: false };
    const again = await patchMemories(json(`/api/client/invitations/${ids.invitation}/memories`, "PATCH", { memoriesFilter: "cinema_noir" }), params(ids.invitation));
    expect(again.status).toBe(200);
    const back = await patchMemories(json(`/api/client/invitations/${ids.invitation}/memories`, "PATCH", { memoriesFilter: KEY }), params(ids.invitation));
    expect(back.status).toBe(400);
  });

  it("hapus: preset yang dipakai ditolak 409, preset bawaan ditolak, preset tak terpakai terhapus", async () => {
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { featureSettings: { showGuestMemories: true, memoriesFilter: KEY } } });
    asAdmin();
    const used = await deleteFilter(json("", "DELETE"), params(ids.preset));
    expect(used.status).toBe(409);
    expect((await used.json()).error).toMatch(/dipakai 1 undangan/);
    const aura = await prisma.cameraFilterPreset.findUniqueOrThrow({ where: { key: "aura_90s" } });
    expect((await deleteFilter(json("", "DELETE"), params(aura.id))).status).toBe(409);
    expect((await updateFilter(json("", "PATCH", { isActive: false }), params(aura.id))).status).toBe(409);
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { featureSettings: { showGuestMemories: true } } });
    expect((await deleteFilter(json("", "DELETE"), params(ids.preset))).status).toBe(200);
    expect(await prisma.cameraFilterPreset.count({ where: { key: KEY } })).toBe(0);
  });
});
