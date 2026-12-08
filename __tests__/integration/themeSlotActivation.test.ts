/**
 * Tema aktif wajib punya deklarasi slot media (8 Des 2026). Tanpa deklarasi Studio menampilkan semua form unggah, termasuk
 * slot yang tidak pernah dirender tema. Unggahan master tanpa entri katalog dibuat nonaktif, aktivasi tanpa deklarasi
 * ditolak, dan deklarasi tema aktif tidak bisa dihapus. Jalur sinkron (scripts/sync-themes.ts, /api/admin/themes/sync,
 * MCP luxvite_sync_themes) memakai aturan yang sama untuk tema baru.
 */
import { describe, it, expect, vi, afterAll } from "vitest";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";

let sessionUser: Record<string, unknown> | null = null;
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (sessionUser ? { user: sessionUser } : null)) }));
vi.mock("@/lib/cloudflare", () => ({ purgeCloudflareCache: vi.fn(async () => ({ success: false, skipped: true })), purgeThemeEdgeCache: vi.fn(async () => ({ success: false, skipped: true })), purgeInvitationEdgeCache: vi.fn(async () => undefined) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { prisma, pool } from "@/lib/prisma";
import { POST as themesPost, PUT as themesPut } from "@/app/api/admin/themes/route";
import { PUT as masterEditorPut } from "@/app/api/admin/master-editor/route";
import { masterPathOf } from "@/lib/themePaths";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const THEME_ID = `vitestslot${Date.now()}`;
const BLUEPRINT = path.join(process.cwd(), "themes", "_blueprints", "wedding", "starter-blueprint.html");
const DECL = { LANDING_COVER: { places: ["Sampul"] } };

const json = (method: string, body: unknown) =>
  new NextRequest("http://localhost/api/admin/themes", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const editorSave = (mediaSlots: unknown) =>
  masterEditorPut(new NextRequest("http://localhost/api/admin/master-editor", {
    method: "PUT", headers: { "content-type": "application/json" },
    body: JSON.stringify({ masterId: THEME_ID, overrides: { colors: {}, fonts: {} }, mediaSlots }),
  }));
const row = () => prisma.theme.findUniqueOrThrow({ where: { id: THEME_ID }, select: { isActive: true, mediaSlots: true } });

describe.skipIf(!IS_TEST_DB)("deklarasi slot sebagai syarat tema aktif", () => {
  const created = { admins: [] as string[] };

  afterAll(async () => {
    sessionUser = null;
    await prisma.theme.deleteMany({ where: { id: THEME_ID } });
    fs.rmSync(masterPathOf("WEDDING", "modern", THEME_ID), { force: true });
    fs.rmSync(path.join(process.cwd(), "public", "demo", THEME_ID), { recursive: true, force: true });
    await prisma.adminAuditLog.deleteMany({ where: { adminId: { in: created.admins } } });
    await prisma.admin.deleteMany({ where: { id: { in: created.admins } } });
    await prisma.$disconnect();
    await pool.end();
  });

  it("unggahan master tanpa entri katalog dibuat nonaktif walau diminta aktif", async () => {
    const admin = await prisma.admin.create({ data: { username: THEME_ID, email: `${THEME_ID}@t.local`, name: "Admin Uji", role: "SUPER_ADMIN", permissions: [] } });
    created.admins.push(admin.id);
    sessionUser = { id: admin.id, role: "SUPER_ADMIN", isAdmin: true, permissions: [] };

    const form = new FormData();
    form.append("id", THEME_ID);
    form.append("name", "Uji Slot");
    form.append("category", "modern");
    form.append("eventType", "WEDDING");
    form.append("isActive", "true");
    form.append("file", new File([fs.readFileSync(BLUEPRINT)], `${THEME_ID}.html`, { type: "text/html" }));
    const res = await themesPost(new NextRequest("http://localhost/api/admin/themes", { method: "POST", body: form }));
    expect(res.status).toBe(200);
    expect(await row()).toEqual({ isActive: false, mediaSlots: null });
  });

  it("aktivasi tanpa deklarasi ditolak; dengan deklarasi di permintaan yang sama diterima", async () => {
    const refused = await themesPut(json("PUT", { id: THEME_ID, isActive: true }));
    expect(refused.status).toBe(422);
    expect((await refused.json()).error).toContain("Editor Master");
    expect((await row()).isActive).toBe(false);

    const ok = await themesPut(json("PUT", { id: THEME_ID, isActive: true, mediaSlots: DECL }));
    expect(ok.status).toBe(200);
    expect(await row()).toEqual({ isActive: true, mediaSlots: DECL });
  });

  it("deklarasi tema aktif tidak bisa dihapus lewat daftar tema maupun Editor Master", async () => {
    expect((await themesPut(json("PUT", { id: THEME_ID, mediaSlots: null }))).status).toBe(422);
    expect((await editorSave(null)).status).toBe(422);
    expect(await row()).toEqual({ isActive: true, mediaSlots: DECL });

    // Suntingan Editor Master yang membawa deklarasi tetap tersimpan.
    expect((await editorSave({ LANDING_COVER: { places: ["Sampul depan"] } })).status).toBe(200);
    expect((await row()).mediaSlots).toEqual({ LANDING_COVER: { places: ["Sampul depan"] } });
  });

  it("tema nonaktif boleh dikosongkan; tema aktif lama tanpa deklarasi tetap bisa disunting kolom lain", async () => {
    expect((await themesPut(json("PUT", { id: THEME_ID, isActive: false }))).status).toBe(200);
    expect((await editorSave(null)).status).toBe(200);
    expect(await row()).toEqual({ isActive: false, mediaSlots: null });

    await prisma.theme.update({ where: { id: THEME_ID }, data: { isActive: true } });
    expect((await themesPut(json("PUT", { id: THEME_ID, name: "Uji Slot Ganti Nama" }))).status).toBe(200);
    expect((await editorSave(null)).status).toBe(200);
  });

  it("tema builder tanpa deklarasi diarahkan ke Theme Builder", async () => {
    await prisma.$executeRaw`UPDATE themes SET "isActive" = false, builder_spec = '{}'::jsonb, media_slots = NULL WHERE id = ${THEME_ID}`;
    const refused = await themesPut(json("PUT", { id: THEME_ID, isActive: true }));
    expect(refused.status).toBe(422);
    expect((await refused.json()).error).toContain("Theme Builder");
  });
});
