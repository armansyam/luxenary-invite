/**
 * Kuota kamera tamu tidak pernah berarti "tanpa batas": admin wajib mengisi tiga kuota saat Galeri Kenangan dicentang,
 * data lama yang kuotanya 0 menutup kamera, dan batas kontributor dari klien tidak melewati batas paket
 * (hanya di `luxenary_test`).
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";

const session = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (session.user ? { user: session.user } : null)) }));

import { prisma, pool } from "@/lib/prisma";
import { invalidateSettingsCache } from "@/lib/settings";
import { keepValidMemoriesSettings } from "@/lib/featureSettings";
import { POST as saveSettings } from "@/app/api/admin/settings/route";
import { POST as uploadMemory } from "@/app/api/public/memories/upload/route";
import { PATCH as patchMemories } from "@/app/api/client/invitations/[id]/memories/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_memquota_${Date.now()}`;
const TIERS = ["tier1", "tier2", "tier3"];
const KEYS = TIERS.flatMap((t) => [`capabilities_${t}`, `memories_total_quota_${t}`, `memories_max_contributors_${t}`, `memories_shots_quota_${t}`]);
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

const saved = new Map<string, string | null>();
const ids = { admin: "", user: "", order: "", invitation: "" };

const json = (url: string, method: string, body: unknown) =>
  new NextRequest(`http://localhost${url}`, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

function upload(sender: string) {
  const form = new FormData();
  form.set("invitationId", ids.invitation);
  form.set("senderName", "Tamu Uji");
  form.set("senderEmail", sender);
  form.set("file", new File([PNG], "x.png", { type: "image/png" }));
  return uploadMemory(new NextRequest("http://localhost/api/public/memories/upload", { method: "POST", body: form }));
}

async function setSettings(values: Record<string, string>) {
  for (const [key, value] of Object.entries(values)) {
    await prisma.adminSetting.upsert({ where: { key }, create: { key, value, group: "pricing" }, update: { value } });
  }
  invalidateSettingsCache();
}

function witaDate(offsetDays: number) {
  return new Date(Date.now() + 8 * 3600_000 + offsetDays * 86400_000).toISOString().slice(0, 10);
}

function asAdmin() {
  session.user = { id: ids.admin, role: "SUPER_ADMIN", isAdmin: true, permissions: [] };
}

describe("validasi kontributor dari klien", () => {
  it("nilai 0, negatif, atau pecahan dibuang; nilai lama yang sah dipertahankan", () => {
    expect(keepValidMemoriesSettings({ memoriesMaxContributors: 0 }, {})).not.toHaveProperty("memoriesMaxContributors");
    expect(keepValidMemoriesSettings({ memoriesMaxContributors: -3 }, { memoriesMaxContributors: 20 }).memoriesMaxContributors).toBe(20);
    expect(keepValidMemoriesSettings({ memoriesMaxContributors: 2.5 }, {})).not.toHaveProperty("memoriesMaxContributors");
    expect(keepValidMemoriesSettings({ memoriesMaxContributors: "12" }, {}).memoriesMaxContributors).toBe(12);
  });
});

describe.skipIf(!IS_TEST_DB)("kuota kamera tamu wajib diatur", () => {
  beforeAll(async () => {
    for (const key of KEYS) saved.set(key, (await prisma.adminSetting.findUnique({ where: { key } }))?.value ?? null);
    await pool.query("DELETE FROM rate_limit_counters WHERE key LIKE 'memories_upload:%'");
    const admin = await prisma.admin.create({ data: { username: TAG, email: `${TAG}@t.local`, name: "Admin Uji", role: "SUPER_ADMIN", permissions: [] } });
    ids.admin = admin.id;
    const user = await prisma.user.create({ data: { email: `${TAG}@t.local`, name: "Klien Uji" } });
    ids.user = user.id;
    const order = await prisma.order.create({ data: { userId: user.id, invoiceNumber: TAG, planType: "TIER_2", amount: 0, status: "PAID", paidAt: new Date() } });
    ids.order = order.id;
    const sessions = [-1, 0, 1].map((d) => ({ id: `s${d}`, name: `Sesi ${d}`, date: witaDate(d), startTime: "00:00", endTime: "23:59", timezone: "WITA" }));
    const inv = await prisma.invitation.create({
      data: {
        userId: user.id,
        orderId: order.id,
        themeId: "kalandra",
        status: "PUBLISHED",
        invitationSlug: TAG,
        featureSettings: { showGuestMemories: true, memoriesSessions: sessions, memoriesMaxContributors: 99 },
      },
    });
    ids.invitation = inv.id;
  });

  beforeEach(async () => {
    session.user = null;
    await setSettings({
      capabilities_tier1: "",
      memories_total_quota_tier1: "0",
      memories_max_contributors_tier1: "",
      memories_shots_quota_tier1: "",
      capabilities_tier2: JSON.stringify(["guest_memories", "qr_checkin"]),
      memories_total_quota_tier2: "10",
      memories_max_contributors_tier2: "2",
      memories_shots_quota_tier2: "3",
    });
  });

  afterAll(async () => {
    session.user = null;
    for (const [key, value] of saved) {
      if (value === null) await prisma.adminSetting.deleteMany({ where: { key } });
      else await prisma.adminSetting.update({ where: { key }, data: { value } });
    }
    invalidateSettingsCache();
    await prisma.guestMemory.deleteMany({ where: { invitationId: ids.invitation } });
    await prisma.invitation.deleteMany({ where: { id: ids.invitation } });
    await prisma.order.deleteMany({ where: { id: ids.order } });
    await prisma.user.deleteMany({ where: { id: ids.user } });
    await prisma.adminAuditLog.deleteMany({ where: { adminId: ids.admin } });
    await prisma.admin.deleteMany({ where: { id: ids.admin } });
    await fs.promises.rm(path.join(process.cwd(), "public", "uploads", "guest-memories", ids.invitation), { recursive: true, force: true });
    await pool.query("DELETE FROM rate_limit_counters WHERE key LIKE 'memories_upload:%'");
    await prisma.$disconnect();
    await pool.end();
  });

  it("mencentang Galeri Kenangan tanpa mengisi kuota ditolak 400 dan tidak tersimpan", async () => {
    asAdmin();
    const res = await saveSettings(json("/api/admin/settings", "POST", [{ key: "capabilities_tier1", value: JSON.stringify(["guest_memories"]), group: "pricing" }]));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/^Tier 1: Total Foto Acara wajib diisi/);
    expect((await prisma.adminSetting.findUnique({ where: { key: "capabilities_tier1" } }))?.value).toBe("");
  });

  it("form harga mengirim semua kolom: nilai 0 atau kosong pada tier bergaleri ditolak", async () => {
    asAdmin();
    const pricing = (overrides: Record<string, string>) =>
      KEYS.map((key) => ({ key, value: overrides[key] ?? "", group: "pricing" }));
    const base = {
      capabilities_tier2: JSON.stringify(["guest_memories"]),
      memories_total_quota_tier2: "10",
      memories_max_contributors_tier2: "2",
      memories_shots_quota_tier2: "3",
      capabilities_tier3: JSON.stringify(["custom_domain"]),
    };
    const zero = await saveSettings(json("/api/admin/settings", "POST", pricing({ ...base, memories_total_quota_tier2: "0" })));
    expect(zero.status).toBe(400);
    expect((await zero.json()).error).toMatch(/^Tier 2: Total Foto Acara/);
    const tooMany = await saveSettings(json("/api/admin/settings", "POST", pricing({ ...base, memories_shots_quota_tier2: "31" })));
    expect((await tooMany.json()).error).toMatch(/^Tier 2: Jatah Foto per Tamu wajib diisi angka 1–30/);

    // Tier 1 tanpa Galeri Kenangan boleh tetap 0/kosong; Tier 3 di sini juga tanpa Galeri Kenangan.
    const ok = await saveSettings(json("/api/admin/settings", "POST", pricing({ ...base, memories_total_quota_tier1: "0" })));
    expect(ok.status).toBe(200);
  });

  it("mencentang Galeri Kenangan dengan tiga kuota sah tersimpan", async () => {
    asAdmin();
    const res = await saveSettings(json("/api/admin/settings", "POST", [
      { key: "capabilities_tier1", value: JSON.stringify(["guest_memories"]), group: "pricing" },
      { key: "memories_total_quota_tier1", value: "20", group: "pricing" },
      { key: "memories_max_contributors_tier1", value: "5", group: "pricing" },
      { key: "memories_shots_quota_tier1", value: "4", group: "pricing" },
    ]));
    expect(res.status).toBe(200);
    expect((await prisma.adminSetting.findUnique({ where: { key: "memories_total_quota_tier1" } }))?.value).toBe("20");
  });

  it("data lama dengan kuota 0 menutup kamera (403), bukan membukanya tanpa batas", async () => {
    await setSettings({ memories_total_quota_tier2: "0" });
    const res = await upload("gst_lama");
    expect(res.status).toBe(403);
    expect((await res.json()).error).toMatch(/kuota paket ini belum diatur/);
    expect(await prisma.guestMemory.count({ where: { invitationId: ids.invitation } })).toBe(0);
  });

  it("batas kontributor klien 99 tetap dipotong batas paket 2", async () => {
    expect((await upload("gst_a")).status).toBe(200);
    expect((await upload("gst_b")).status).toBe(200);
    const third = await upload("gst_c");
    expect(third.status).toBe(403);
    expect((await third.json()).maxContributors).toBe(2);
  });

  it("PATCH Momen menolak batas kontributor 0 dan menyimpan angka sah", async () => {
    session.user = { id: ids.user, email: `${TAG}@t.local`, role: "CLIENT", isAdmin: false };
    const params = Promise.resolve({ id: ids.invitation });
    const zero = await patchMemories(json(`/api/client/invitations/${ids.invitation}/memories`, "PATCH", { memoriesMaxContributors: 0 }), { params });
    expect(zero.status).toBe(400);
    const ok = await patchMemories(json(`/api/client/invitations/${ids.invitation}/memories`, "PATCH", { memoriesMaxContributors: "7" }), { params });
    expect(ok.status).toBe(200);
    const inv = await prisma.invitation.findUnique({ where: { id: ids.invitation }, select: { featureSettings: true } });
    expect((inv?.featureSettings as Record<string, unknown>).memoriesMaxContributors).toBe(7);
  });
});
