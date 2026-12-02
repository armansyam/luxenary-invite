/**
 * Pesan doa tamu kamera ditulis setelah memotret: satu pesan per perangkat (`guest_memory_messages`), hanya perangkat yang
 * sudah mengunggah foto, nama diambil dari foto, dan pesan bertahan walau foto dihapus (hanya di `luxenary_test`).
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { NextRequest } from "next/server";
import { prisma, pool } from "@/lib/prisma";
import { POST as postMessage } from "@/app/api/public/memories/message/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_memmsg_${Date.now()}`;
const TOKEN = "gst_abcd1234_xyz9";
const ids = { user: "", order: "", invitation: "" };

const send = (body: unknown) =>
  postMessage(new NextRequest("http://localhost/api/public/memories/message", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

describe.skipIf(!IS_TEST_DB)("pesan tamu kamera setelah memotret", () => {
  beforeAll(async () => {
    await pool.query("DELETE FROM rate_limit_counters WHERE key LIKE 'memories_message:%'");
    const user = await prisma.user.create({ data: { email: `${TAG}@t.local`, name: "Klien" } });
    ids.user = user.id;
    const order = await prisma.order.create({ data: { userId: user.id, invoiceNumber: TAG, planType: "TIER_3", amount: 0, status: "PAID", paidAt: new Date() } });
    ids.order = order.id;
    const inv = await prisma.invitation.create({
      data: { userId: user.id, orderId: order.id, themeId: "kalandra", status: "PUBLISHED", invitationSlug: TAG, featureSettings: { showGuestMemories: true } },
    });
    ids.invitation = inv.id;
    await prisma.guestMemory.createMany({
      data: [1, 2].map((n) => ({ invitationId: inv.id, senderName: "Andi Tamu", senderEmail: TOKEN, mediaUrl: `/x/${n}.jpg` })),
    });
  });

  afterAll(async () => {
    await prisma.invitation.deleteMany({ where: { id: ids.invitation } });
    await prisma.order.deleteMany({ where: { id: ids.order } });
    await prisma.user.deleteMany({ where: { id: ids.user } });
    await pool.query("DELETE FROM rate_limit_counters WHERE key LIKE 'memories_message:%'");
    await prisma.$disconnect();
    await pool.end();
  });

  it("token yang bukan token kamera atau isian bukan teks ditolak 400", async () => {
    expect((await send({ invitationId: ids.invitation, senderEmail: "budi@mail.com", message: "hai" })).status).toBe(400);
    expect((await send({ invitationId: ids.invitation, senderEmail: TOKEN, message: { x: 1 } })).status).toBe(400);
    expect((await send({ invitationId: ids.invitation, senderEmail: TOKEN, message: "a".repeat(1001) })).status).toBe(400);
  });

  it("perangkat tanpa foto di undangan ini tidak boleh menulis pesan (403)", async () => {
    const res = await send({ invitationId: ids.invitation, senderEmail: "gst_tanpafoto_1", message: "Selamat!" });
    expect(res.status).toBe(403);
    expect(await prisma.guestMemoryMessage.count({ where: { invitationId: ids.invitation } })).toBe(0);
  });

  it("pesan tersimpan satu baris per perangkat, nama dari foto, dan kiriman kedua mengganti yang pertama", async () => {
    expect((await send({ invitationId: ids.invitation, senderEmail: TOKEN, message: "  Selamat menempuh hidup baru  " })).status).toBe(200);
    expect((await send({ invitationId: ids.invitation, senderEmail: TOKEN.toUpperCase(), message: "Bahagia selalu" })).status).toBe(200);
    const rows = await prisma.guestMemoryMessage.findMany({ where: { invitationId: ids.invitation } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ senderEmail: TOKEN, senderName: "Andi Tamu", message: "Bahagia selalu" });
  });

  it("pesan bertahan saat klien menghapus salah satu foto tamu", async () => {
    const photo = await prisma.guestMemory.findFirstOrThrow({ where: { invitationId: ids.invitation, senderEmail: TOKEN } });
    await prisma.guestMemory.delete({ where: { id: photo.id } });
    expect(await prisma.guestMemoryMessage.count({ where: { invitationId: ids.invitation, senderEmail: TOKEN } })).toBe(1);
  });

  it("pesan kosong menghapus pesan; basis data menolak pesan kosong lewat CHECK", async () => {
    expect((await send({ invitationId: ids.invitation, senderEmail: TOKEN, message: "   " })).status).toBe(200);
    expect(await prisma.guestMemoryMessage.count({ where: { invitationId: ids.invitation } })).toBe(0);
    await expect(
      prisma.guestMemoryMessage.create({ data: { invitationId: ids.invitation, senderEmail: "gst_check_0000", senderName: "X", message: "" } }),
    ).rejects.toThrow();
  });

  it("undangan yang diturunkan admin tidak menerima pesan (404)", async () => {
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { status: "TAKEN_DOWN" } });
    expect((await send({ invitationId: ids.invitation, senderEmail: TOKEN, message: "Halo" })).status).toBe(404);
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { status: "PUBLISHED" } });
  });
});
