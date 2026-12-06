/**
 * Pengujian integrasi 3 gaya seksi Galeri Kenangan di undangan (`memoriesWebLayout`: stories, grid, minimal),
 * sinkronisasi endpoint publik `/api/public/memories/[invitationId]` (pesan tamu tanpa bocor email),
 * serta PATCH pasca-terbit (`POST_PUBLISH_PATCH_KEYS`).
 */
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";

const session = vi.hoisted(() => ({
  user: null as null | { id: string; email?: string; role: string; isAdmin: boolean },
}));
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (session.user ? { user: session.user } : null)) }));

import { prisma } from "@/lib/prisma";
import { composeTemplateData } from "@/lib/themeEngine";
import { normalizeMemoriesWebLayout, mergeFeatureSettingsInput } from "@/lib/featureSettings";
import { GET as getPublicMemories } from "@/app/api/public/memories/[invitationId]/route";
import { PATCH as patchInvitation } from "@/app/api/client/invitations/[id]/route";
import { buildAndSavePublishedHtml, deletePublishedHtml } from "@/lib/staticPublisher";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_memlayout_${Date.now()}`;
const ids = { user: "", order: "", invitation: "", personalInv: "", personalOrder: "" };

describe("normalisasi memoriesWebLayout", () => {
  it("menerima stories, grid, minimal; nilai asing kembali ke stories", async () => {
    expect(normalizeMemoriesWebLayout("stories")).toBe("stories");
    expect(normalizeMemoriesWebLayout("grid")).toBe("grid");
    expect(normalizeMemoriesWebLayout("minimal")).toBe("minimal");
    expect(normalizeMemoriesWebLayout("carousel_aneh")).toBe("stories");
    expect(normalizeMemoriesWebLayout(undefined)).toBe("stories");

    const merged = await mergeFeatureSettingsInput({}, { memoriesWebLayout: "grid" }, "TIER_2", false);
    expect(merged.ok && merged.value.memoriesWebLayout).toBe("grid");
    const fallback = await mergeFeatureSettingsInput({}, { memoriesWebLayout: "invalid_mode" }, "TIER_2", false);
    expect(fallback.ok && fallback.value.memoriesWebLayout).toBe("stories");
  });
});

describe.skipIf(!IS_TEST_DB)("render 3 gaya memoriesWebLayout & API publik memori", () => {
  beforeAll(async () => {
    const user = await prisma.user.create({
      data: { email: `${TAG}@t.local`, name: "Klien Layout Memori" },
    });
    ids.user = user.id;

    const order = await prisma.order.create({
      data: { userId: user.id, invoiceNumber: `INV-${TAG}`, planType: "TIER_2", amount: 149_000, status: "PAID", paidAt: new Date() },
    });
    ids.order = order.id;

    const futureDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
    const inv = await prisma.invitation.create({
      data: {
        userId: user.id,
        orderId: order.id,
        eventType: "WEDDING",
        themeId: "burgundy-royale",
        status: "PUBLISHED",
        invitationSlug: TAG,
        participantsJson: {
          groom: { nickname: "Raka", fullName: "Raka Pratama" },
          bride: { nickname: "Nadia", fullName: "Nadia Putri" },
        },
        eventData: [{ name: "Resepsi", date: futureDate, startTime: "10:00", endTime: "22:00" }],
        featureSettings: { showGuestMemories: true, memoriesWebLayout: "stories" },
      },
    });
    ids.invitation = inv.id;

    for (let i = 1; i <= 7; i++) {
      await prisma.guestMemory.create({
        data: {
          invitationId: inv.id,
          senderName: `Tamu${i} Pratama`,
          senderEmail: `gst_tok_${i}@secret.local`,
          mediaUrl: `/assets/demo/sample-${i}.jpg`,
          thumbnailUrl: `/assets/demo/sample-${i}.jpg`,
        },
      });
    }
    await prisma.guestMemoryMessage.create({
      data: {
        invitationId: inv.id,
        senderName: "Tamu7 Pratama",
        senderEmail: "gst_tok_7@secret.local",
        message: "Selamat berbahagia selalu!",
      },
    });

    const pOrder = await prisma.order.create({
      data: { userId: user.id, invoiceNumber: `INV-P-${TAG}`, planType: "TIER_2", amount: 149_000, status: "PAID", paidAt: new Date() },
    });
    ids.personalOrder = pOrder.id;
    const pInv = await prisma.invitation.create({
      data: {
        userId: user.id,
        orderId: pOrder.id,
        eventType: "PERSONAL",
        subEvent: "ulang_tahun",
        themeId: "festivo",
        status: "DRAFT",
        invitationSlug: `${TAG}-personal`,
        participantsJson: { person: { fullName: "Alya Putri", nickname: "Alya" } },
        eventData: [{ name: "Syukuran", date: futureDate, startTime: "19:00", endTime: "21:00" }],
        featureSettings: { showGuestMemories: true, memoriesWebLayout: "grid" },
      },
    });
    ids.personalInv = pInv.id;
    await prisma.guestMemory.create({
      data: {
        invitationId: pInv.id,
        senderName: "Sahabat Alya",
        senderEmail: "gst_alya",
        mediaUrl: "/assets/demo/sample-1.jpg",
      },
    });
  });

  afterAll(async () => {
    session.user = null;
    await deletePublishedHtml(ids.invitation).catch(() => {});
    fs.rmSync(path.join(process.cwd(), "data", "archives", TAG), { recursive: true, force: true });
    await prisma.guestMemoryMessage.deleteMany({ where: { invitationId: ids.invitation } });
    await prisma.guestMemory.deleteMany({ where: { invitationId: { in: [ids.invitation, ids.personalInv] } } });
    await prisma.invitation.deleteMany({ where: { id: { in: [ids.invitation, ids.personalInv] } } });
    await prisma.order.deleteMany({ where: { id: { in: [ids.order, ids.personalOrder] } } });
    await prisma.user.deleteMany({ where: { id: ids.user } });
  });

  it("stories: merender lux-story-circle-item + is-marquee saat > 5 foto dan menyertakan data-inv-id untuk sinkronisasi live", async () => {
    const data = await composeTemplateData(ids.invitation);
    expect(data?.memoriesSectionHtml).toContain('data-memories-layout="stories"');
    expect(data?.memoriesSectionHtml).toContain('data-layout="stories"');
    expect(data?.memoriesSectionHtml).toContain(`data-inv-id="${ids.invitation}"`);
    expect(data?.memoriesSectionHtml).toContain("lux-story-circle-item");
    expect(data?.memoriesSectionHtml).toContain("is-marquee");
    expect(data?.memoriesSectionHtml).not.toContain('class="lux-masonry-tile');
  });

  it("grid: merender kisi mosaik maks. 6 foto terbaru berselang-seling tall & square (WEDDING & PERSONAL)", async () => {
    await prisma.invitation.update({
      where: { id: ids.invitation },
      data: { featureSettings: { showGuestMemories: true, memoriesWebLayout: "grid" } },
    });
    const data = await composeTemplateData(ids.invitation);
    const html = String(data?.memoriesSectionHtml || "");
    expect(html).toContain('data-memories-layout="grid"');
    expect(html).toContain('data-layout="grid"');
    const tileMatches = html.match(/class="lux-masonry-tile /g) || [];
    expect(tileMatches.length).toBe(6);
    expect(html).toContain("lux-masonry-tall");
    expect(html).toContain("lux-masonry-square");
    expect(html).not.toContain('class="lux-story-circle-item"');

    const personalData = await composeTemplateData(ids.personalInv);
    expect(String(personalData?.memoriesSectionHtml || "")).toContain('data-memories-layout="grid"');
    expect(String(personalData?.memoriesSectionHtml || "")).toContain("lux-masonry-tile");
  });

  it("minimal: hanya merender tombol aksi tanpa cuplikan foto maupun skrip pemuat", async () => {
    await prisma.invitation.update({
      where: { id: ids.invitation },
      data: { featureSettings: { showGuestMemories: true, memoriesWebLayout: "minimal" } },
    });
    const data = await composeTemplateData(ids.invitation);
    const html = String(data?.memoriesSectionHtml || "");
    expect(html).toContain('data-memories-layout="minimal"');
    expect(html).toContain(`/${TAG}/sharemoment`);
    expect(html).toContain(`/${TAG}/memories`);
    expect(html).not.toContain("luxMemoriesHighlights");
    expect(html).not.toContain("lux-story-circle-item");
    expect(html).not.toContain("lux-masonry-tile");
  });

  it("GET /api/public/memories/[invitationId] menyertakan pesan tamu tanpa membocorkan senderEmail", async () => {
    const res = await getPublicMemories(new NextRequest(`http://localhost/api/public/memories/${ids.invitation}`), {
      params: Promise.resolve({ invitationId: ids.invitation }),
    });
    expect(res.status).toBe(200);
    const raw = await res.text();
    expect(raw).not.toContain("secret.local");
    expect(raw).not.toContain("senderEmail");
    const list = JSON.parse(raw) as Array<{ senderName: string; message: string }>;
    expect(list.length).toBe(7);
    const seventh = list.find((m) => m.senderName === "Tamu7 Pratama");
    expect(seventh?.message).toBe("Selamat berbahagia selalu!");
  });

  it("PATCH pasca-terbit mengizinkan perubahan memoriesWebLayout dan memanggang ulang HTML statis", async () => {
    await buildAndSavePublishedHtml(ids.invitation);
    session.user = { id: ids.user, email: `${TAG}@t.local`, role: "CLIENT", isAdmin: false };

    const patchRes = await patchInvitation(
      new NextRequest(`http://localhost/api/client/invitations/${ids.invitation}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ featureSettings: { memoriesWebLayout: "grid" } }),
      }),
      { params: Promise.resolve({ id: ids.invitation }) },
    );
    expect(patchRes.status).toBe(200);

    const htmlPath = path.join(process.cwd(), "public", "published", "ids", `${ids.invitation}.html`);
    // Tunggu rebake selesai bila asinkron
    let baked = "";
    for (let i = 0; i < 20; i++) {
      baked = fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, "utf8") : "";
      if (baked.includes('data-memories-layout="grid"')) break;
      await new Promise((r) => setTimeout(r, 150));
    }
    expect(baked).toContain('data-memories-layout="grid"');
    expect(baked).toContain("lux-masonry-tile");
  });
});
