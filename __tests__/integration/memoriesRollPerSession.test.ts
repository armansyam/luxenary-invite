/**
 * Rute unggah memberi roll baru di setiap sesi, sesi terakhir tidak dibatasi jatahnya sendiri, tamu lama tidak terkena
 * batas kontributor di sesi berikutnya, dan PATCH Momen tidak menyimpan jatah sesi terakhir (hanya di `luxenary_test`).
 */
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";

const session = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (session.user ? { user: session.user } : null)) }));

import { prisma, pool } from "@/lib/prisma";
import { invalidateSettingsCache } from "@/lib/settings";
import { POST as uploadMemory } from "@/app/api/public/memories/upload/route";
import { PATCH as patchMemories } from "@/app/api/client/invitations/[id]/memories/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_rollsesi_${Date.now()}`;
const KEYS = ["capabilities_tier2", "memories_total_quota_tier2", "memories_max_contributors_tier2", "memories_shots_quota_tier2"];
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

const saved = new Map<string, string | null>();
const ids = { user: "", order: "", invitation: "" };

function witaDate(offsetDays: number) {
  return new Date(Date.now() + 8 * 3600_000 + offsetDays * 86400_000).toISOString().slice(0, 10);
}

// Akad kemarin (sudah lewat), Resepsi hari ini (berjalan, sesi terakhir). Jatah Resepsi 1 sengaja kecil: harus diabaikan.
const SESSIONS = [
  { id: "akad", name: "Akad", date: witaDate(-1), startTime: "00:00", endTime: "23:59", timezone: "WITA", allocatedQuota: 4 },
  { id: "resepsi", name: "Resepsi", date: witaDate(0), startTime: "00:00", endTime: "23:59", timezone: "WITA", allocatedQuota: 1 },
];

function upload(sender: string) {
  const form = new FormData();
  form.set("invitationId", ids.invitation);
  form.set("senderName", "Tamu Uji");
  form.set("senderEmail", sender);
  form.set("file", new File([PNG], "x.png", { type: "image/png" }));
  return uploadMemory(new NextRequest("http://localhost/api/public/memories/upload", { method: "POST", body: form }));
}

function photoInAkad(sender: string) {
  return prisma.guestMemory.create({
    data: {
      invitationId: ids.invitation,
      senderName: "Tamu Uji",
      senderEmail: sender,
      mediaUrl: "/uploads/guest-memories/uji.png",
      createdAt: new Date(`${witaDate(-1)}T12:00:00+08:00`),
    },
  });
}

describe.skipIf(!IS_TEST_DB)("roll kamera tamu per sesi", () => {
  beforeAll(async () => {
    for (const key of KEYS) saved.set(key, (await prisma.adminSetting.findUnique({ where: { key } }))?.value ?? null);
    const values: Record<string, string> = {
      capabilities_tier2: JSON.stringify(["guest_memories"]),
      memories_total_quota_tier2: "10",
      memories_max_contributors_tier2: "2",
      memories_shots_quota_tier2: "2",
    };
    for (const [key, value] of Object.entries(values)) {
      await prisma.adminSetting.upsert({ where: { key }, create: { key, value, group: "pricing" }, update: { value } });
    }
    invalidateSettingsCache();
    await pool.query("DELETE FROM rate_limit_counters WHERE key LIKE 'memories_upload:%'");
    const user = await prisma.user.create({ data: { email: `${TAG}@t.local`, name: "Klien Uji" } });
    ids.user = user.id;
    const order = await prisma.order.create({ data: { userId: user.id, invoiceNumber: TAG, planType: "TIER_2", amount: 0, status: "PAID", paidAt: new Date() } });
    ids.order = order.id;
    const inv = await prisma.invitation.create({
      data: {
        userId: user.id,
        orderId: order.id,
        themeId: "kalandra",
        status: "PUBLISHED",
        invitationSlug: TAG,
        eventData: [{ date: witaDate(0), isPrimary: true, timezone: "WITA" }],
        featureSettings: { showGuestMemories: true, memoriesSessions: SESSIONS },
      },
    });
    ids.invitation = inv.id;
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
    await fs.promises.rm(path.join(process.cwd(), "public", "uploads", "guest-memories", ids.invitation), { recursive: true, force: true });
    await pool.query("DELETE FROM rate_limit_counters WHERE key LIKE 'memories_upload:%'");
    await prisma.$disconnect();
    await pool.end();
  });

  it("roll habis di Akad, Resepsi memberi roll baru melebihi jatah Resepsi yang diisi; lalu habis lagi", async () => {
    await photoInAkad("gst_x1");
    await photoInAkad("gst_x1");
    expect((await upload("gst_x1")).status).toBe(200);
    expect((await upload("gst_x1")).status).toBe(200);
    const third = await upload("gst_x1");
    expect(third.status).toBe(403);
    expect((await third.json()).message).toBe("Jatah foto Anda sudah habis. Terima kasih sudah ikut mengabadikan acara ini.");
    expect(await prisma.guestMemory.count({ where: { invitationId: ids.invitation, senderEmail: "gst_x1" } })).toBe(4);
  });

  it("tamu yang sudah memotret di Akad tetap bisa memotret saat batas kontributor penuh; tamu baru ditolak", async () => {
    await photoInAkad("gst_y1");
    expect((await upload("gst_y1")).status).toBe(200);
    const newcomer = await upload("gst_z1");
    expect(newcomer.status).toBe(403);
    expect((await newcomer.json()).maxContributors).toBe(2);
  });

  it("PATCH Momen tidak menyimpan jatah sesi yang mulai paling akhir, walau barisnya pertama", async () => {
    session.user = { id: ids.user, email: `${TAG}@t.local`, role: "CLIENT", isAdmin: false };
    const body = { memoriesSessions: [{ ...SESSIONS[1], allocatedQuota: 6 }, { ...SESSIONS[0], allocatedQuota: 4 }] };
    const res = await patchMemories(
      new NextRequest(`http://localhost/api/client/invitations/${ids.invitation}/memories`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
      { params: Promise.resolve({ id: ids.invitation }) },
    );
    expect(res.status).toBe(200);
    const inv = await prisma.invitation.findUnique({ where: { id: ids.invitation }, select: { featureSettings: true } });
    const stored = (inv?.featureSettings as { memoriesSessions: Array<{ id: string; allocatedQuota: number }> }).memoriesSessions;
    expect(stored.map((s) => [s.id, s.allocatedQuota])).toEqual([["resepsi", 0], ["akad", 4]]);
  });
});
