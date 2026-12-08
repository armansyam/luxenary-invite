/**
 * Foto Kamera Momen ditulis ulang di server: kiriman langsung ke API (melewati kompresi browser) tetap tersimpan sebagai
 * JPEG kecil tanpa EXIF/GPS, dan batas berkas mentah dibaca dari `max_guest_memory_upload_mb` (integrasi hanya di
 * `luxenary_test`).
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { NextRequest } from "next/server";

const session = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (session.user ? { user: session.user } : null)) }));

import { prisma, pool } from "@/lib/prisma";
import { invalidateSettingsCache, parseGuestMemoryUploadMb } from "@/lib/settings";
import { normalizeGuestMemoryPhoto, GuestMemoryImageError } from "@/lib/guestMemoryImage";
import { POST as saveSettings } from "@/app/api/admin/settings/route";
import { POST as uploadMemory } from "@/app/api/public/memories/upload/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_memreencode_${Date.now()}`;
const KEYS = ["capabilities_tier2", "memories_total_quota_tier2", "memories_shots_quota_tier2", "max_guest_memory_upload_mb"];

// Noise acak membuat JPEG besar yang tidak bisa diperkecil dengan kompresi biasa.
async function noisyJpeg(width: number, height: number, withGps = false): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = Math.imul(i, 2654435761) >>> 24;
  // Kualitas 80 menjaga 3000x2250 di bawah batas bawaan 5 MB (±3,4 MB) dan 1800x1400 di atas 1 MB.
  let img = sharp(raw, { raw: { width, height, channels: 3 } }).jpeg({ quality: 80 });
  if (withGps) {
    img = img.withExifMerge({ IFD3: { GPSLatitudeRef: "S", GPSLatitude: "5/1 8/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "119/1 25/1 0/1" } });
  }
  return img.toBuffer();
}

describe("normalizeGuestMemoryPhoto", () => {
  it("memperkecil foto besar ke sisi 1440 px, JPEG, tanpa EXIF/GPS", async () => {
    const input = await noisyJpeg(4000, 3000, true);
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const out = await normalizeGuestMemoryPhoto(input);
    const meta = await sharp(out).metadata();
    expect(meta.format).toBe("jpeg");
    expect(Math.max(meta.width!, meta.height!)).toBe(1440);
    expect(meta.exif).toBeUndefined();
    expect(out.byteLength).toBeLessThan(input.byteLength);
  });

  it("foto kamera 810x1080 tidak diperbesar atau diperkecil", async () => {
    const meta = await sharp(await normalizeGuestMemoryPhoto(await noisyJpeg(810, 1080))).metadata();
    expect([meta.width, meta.height]).toEqual([810, 1080]);
  });

  it("PNG transparan menjadi JPEG", async () => {
    const png = await sharp({ create: { width: 20, height: 20, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
    expect((await sharp(await normalizeGuestMemoryPhoto(png)).metadata()).format).toBe("jpeg");
  });

  it("berkas berkepala JPEG tetapi rusak ditolak dengan GuestMemoryImageError", async () => {
    const fake = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2000, 7)]);
    await expect(normalizeGuestMemoryPhoto(fake)).rejects.toBeInstanceOf(GuestMemoryImageError);
  });
});

describe("parseGuestMemoryUploadMb", () => {
  it("memakai 5 MB bila kosong atau di luar 1–10", () => {
    expect(parseGuestMemoryUploadMb(undefined)).toBe(5);
    expect(parseGuestMemoryUploadMb("")).toBe(5);
    expect(parseGuestMemoryUploadMb("0")).toBe(5);
    expect(parseGuestMemoryUploadMb("11")).toBe(5);
    expect(parseGuestMemoryUploadMb("abc")).toBe(5);
    expect(parseGuestMemoryUploadMb("2")).toBe(2);
    expect(parseGuestMemoryUploadMb("10")).toBe(10);
  });
});

describe.skipIf(!IS_TEST_DB)("unggahan Kamera Momen ditulis ulang di server", () => {
  const saved = new Map<string, string | null>();
  const ids = { admin: "", user: "", order: "", invitation: "" };

  const json = (body: unknown) =>
    new NextRequest("http://localhost/api/admin/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

  async function setSetting(key: string, value: string) {
    await prisma.adminSetting.upsert({ where: { key }, create: { key, value, group: "pricing" }, update: { value } });
    invalidateSettingsCache();
  }

  function upload(file: Buffer, sender: string, name = "x.jpg", type = "image/jpeg") {
    const form = new FormData();
    form.set("invitationId", ids.invitation);
    form.set("senderName", "Tamu Uji");
    form.set("senderEmail", sender);
    form.set("file", new File([new Uint8Array(file)], name, { type }));
    return uploadMemory(new NextRequest("http://localhost/api/public/memories/upload", { method: "POST", body: form }));
  }

  beforeAll(async () => {
    for (const key of KEYS) saved.set(key, (await prisma.adminSetting.findUnique({ where: { key } }))?.value ?? null);
    await pool.query("DELETE FROM rate_limit_counters WHERE key LIKE 'memories_upload:%'");
    const admin = await prisma.admin.create({ data: { username: TAG, email: `${TAG}@t.local`, name: "Admin Uji", role: "SUPER_ADMIN", permissions: [] } });
    ids.admin = admin.id;
    const user = await prisma.user.create({ data: { email: `${TAG}@t.local`, name: "Klien Uji" } });
    ids.user = user.id;
    const order = await prisma.order.create({ data: { userId: user.id, invoiceNumber: TAG, planType: "TIER_2", amount: 0, status: "PAID", paidAt: new Date() } });
    ids.order = order.id;
    const inv = await prisma.invitation.create({
      data: { userId: user.id, orderId: order.id, themeId: "kalandra", status: "PUBLISHED", invitationSlug: TAG, featureSettings: { showGuestMemories: true } },
    });
    ids.invitation = inv.id;
  });

  beforeEach(async () => {
    session.user = null;
    await setSetting("capabilities_tier2", JSON.stringify(["guest_memories"]));
    await setSetting("memories_total_quota_tier2", "50");
    await setSetting("memories_shots_quota_tier2", "10");
    await prisma.adminSetting.deleteMany({ where: { key: "max_guest_memory_upload_mb" } });
    invalidateSettingsCache();
  });

  afterAll(async () => {
    session.user = null;
    for (const [key, value] of saved) {
      if (value === null) await prisma.adminSetting.deleteMany({ where: { key } });
      else await prisma.adminSetting.upsert({ where: { key }, create: { key, value, group: "pricing" }, update: { value } });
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

  it("kiriman langsung 3000x2250 ber-GPS tersimpan sebagai JPEG 1440 px tanpa EXIF", async () => {
    const res = await upload(await noisyJpeg(3000, 2250, true), "gst_besar");
    expect(res.status).toBe(200);
    const memory = await prisma.guestMemory.findFirstOrThrow({ where: { invitationId: ids.invitation, senderEmail: "gst_besar" } });
    expect(memory.mediaUrl).toMatch(/\.jpg$/);
    const stored = await fs.promises.readFile(path.join(process.cwd(), "public", memory.mediaUrl.replace(/^\//, "")));
    const meta = await sharp(stored).metadata();
    expect(meta.format).toBe("jpeg");
    expect(Math.max(meta.width!, meta.height!)).toBe(1440);
    expect(meta.exif).toBeUndefined();
  });

  it("PNG dari tamu tersimpan sebagai .jpg", async () => {
    const png = await sharp({ create: { width: 30, height: 40, channels: 3, background: { r: 200, g: 120, b: 80 } } }).png().toBuffer();
    expect((await upload(png, "gst_png", "x.png", "image/png")).status).toBe(200);
    const memory = await prisma.guestMemory.findFirstOrThrow({ where: { invitationId: ids.invitation, senderEmail: "gst_png" } });
    expect(memory.mediaUrl).toMatch(/\.jpg$/);
  });

  it("gambar rusak berkepala JPEG ditolak 400 dan tidak tersimpan", async () => {
    const fake = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2000, 7)]);
    const res = await upload(fake, "gst_rusak");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/tidak dapat dibaca/);
    expect(await prisma.guestMemory.count({ where: { invitationId: ids.invitation, senderEmail: "gst_rusak" } })).toBe(0);
  });

  it("batas berkas mentah mengikuti max_guest_memory_upload_mb", async () => {
    const big = await noisyJpeg(1800, 1400);
    expect(big.byteLength).toBeGreaterThan(1024 * 1024);
    await setSetting("max_guest_memory_upload_mb", "1");
    const rejected = await upload(big, "gst_batas");
    expect(rejected.status).toBe(400);
    expect((await rejected.json()).error).toMatch(/maksimal 1 MB/);

    await setSetting("max_guest_memory_upload_mb", "5");
    expect((await upload(big, "gst_batas")).status).toBe(200);
  });

  it("admin hanya bisa menyimpan 1–10 MB", async () => {
    session.user = { id: ids.admin, role: "SUPER_ADMIN", isAdmin: true, permissions: [] };
    const bad = await saveSettings(json([{ key: "max_guest_memory_upload_mb", value: "50", group: "platform" }]));
    expect(bad.status).toBe(400);
    expect((await bad.json()).error).toMatch(/1 sampai 10 MB/);
    const ok = await saveSettings(json([{ key: "max_guest_memory_upload_mb", value: " 3 ", group: "platform" }]));
    expect(ok.status).toBe(200);
    expect((await prisma.adminSetting.findUnique({ where: { key: "max_guest_memory_upload_mb" } }))?.value).toBe("3");
  });
});
