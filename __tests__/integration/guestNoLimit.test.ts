/**
 * Jumlah tamu per undangan tidak dibatasi (keputusan pemilik 2 Des 2026; batas tetap 5000 dari `ac2cff9e` dihapus).
 * Pengaman yang tetap berlaku: impor maksimal 500 baris per kiriman dan Draf Gratis tidak bisa menambah tamu.
 * (hanya di `luxenary_test`)
 */
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { NextRequest } from "next/server";
import { randomUUID } from "crypto";

const session = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (session.user ? { user: session.user } : null)) }));

import { prisma, pool } from "@/lib/prisma";
import { POST as addGuest } from "@/app/api/client/guests/route";
import { POST as bulkGuests } from "@/app/api/client/guests/bulk/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_guestnolimit_${Date.now()}`;
const PRESEEDED = 5000;

let userId = "";
let invitationId = "";

const json = (url: string, body: unknown) =>
  new NextRequest(`http://localhost${url}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

describe.skipIf(!IS_TEST_DB)("jumlah tamu per undangan tanpa batas", () => {
  beforeAll(async () => {
    const theme = await prisma.theme.findFirstOrThrow({ where: { eventType: "WEDDING" }, select: { id: true } });
    const user = await prisma.user.create({ data: { email: `${TAG}@t.local`, name: "Klien Tanpa Batas Tamu" } });
    userId = user.id;
    const inv = await prisma.invitation.create({
      data: { userId, themeId: theme.id, invitationSlug: `${TAG}-inv`, isFreeDraft: false, status: "DRAFT" },
    });
    invitationId = inv.id;
    await prisma.guest.createMany({
      data: Array.from({ length: PRESEEDED }, (_, i) => ({ invitationId, name: `Tamu Awal ${i}`, slug: `tamu-awal-${i}-${randomUUID().slice(0, 8)}` })),
    });
    session.user = { id: userId, email: user.email, name: user.name, role: "CLIENT", isAdmin: false };
  });

  afterAll(async () => {
    session.user = null;
    await prisma.guest.deleteMany({ where: { invitationId } });
    await prisma.invitation.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
    await pool.end();
  });

  it("tambah satu tamu tetap diterima setelah 5000 tamu", async () => {
    const res = await addGuest(json("/api/client/guests", { invitationId, name: "Tamu Ke 5001" }));
    expect(res.status).toBe(200);
    expect(await prisma.guest.count({ where: { invitationId } })).toBe(PRESEEDED + 1);
  });

  it("impor massal tetap diterima setelah 5000 tamu", async () => {
    const res = await bulkGuests(json("/api/client/guests/bulk", { invitationId, guests: [{ name: "Impor A" }, { name: "Impor B" }] }));
    expect(res.status).toBe(200);
    expect(await prisma.guest.count({ where: { invitationId } })).toBe(PRESEEDED + 3);
  });

  it("impor lebih dari 500 baris per kiriman tetap ditolak", async () => {
    const rows = Array.from({ length: 501 }, (_, i) => ({ name: `Impor Besar ${i}` }));
    const res = await bulkGuests(json("/api/client/guests/bulk", { invitationId, guests: rows }));
    expect(res.status).toBe(400);
    expect(await prisma.guest.count({ where: { invitationId } })).toBe(PRESEEDED + 3);
  });
});
