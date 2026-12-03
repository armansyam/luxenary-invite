/**
 * Regresi audit UI klien 15 Okt 2026: layar pembuka kamera tamu tanpa foto sampul tidak memakai foto pasangan demo,
 * modal add-on menampilkan harga paket dari pengaturan (sumber yang sama dengan tagihan checkout-bundle), dan sampul
 * yang disimpan lewat PATCH undangan umum disaring seperti di rute Momen.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, vi, afterAll } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

let sessionUser: Record<string, unknown> | null = null;
vi.mock("@/auth", () => ({ auth: vi.fn(async () => (sessionUser ? { user: sessionUser } : null)) }));

// PATCH undangan terbit membangun ulang HTML tanpa ditunggu. Tanpa mock, rebake itu masih berjalan setelah afterAll
// menutup pool dan log galatnya tiba saat worker Vitest ditutup (EnvironmentTeardownError di CI, 2 Des 2026).
const rebake = vi.hoisted(() => ({
  build: vi.fn(async (_id: string): Promise<string | null> => null),
  purge: vi.fn(async (_inv: unknown) => undefined),
}));
vi.mock("@/lib/staticPublisher", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/staticPublisher")>()),
  buildAndSavePublishedHtml: rebake.build,
}));
vi.mock("@/lib/cloudflare", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/cloudflare")>()),
  purgeInvitationEdgeCache: rebake.purge,
}));

import GuestMomentOpening from "@/app/components/features/GuestMomentOpening";
import { OPENING_STRUCTURES, type OpeningSpec, type OpeningStructure } from "@/lib/openingTemplate/spec";
import UnifiedAddonModal from "@/components/client/UnifiedAddonModal";
import { wrapCanvasText } from "@/lib/tableCard/render";
import { AUDIT_ACTION_OPTIONS } from "@/components/admin/AdminMonitoringTab";
import { toDateTimeLocalValue } from "@/components/admin/AdminMarketingTab";
import fs from "fs";
import path from "path";
import { getPublicPlatformSettings } from "@/lib/settings";
import { formatRetentionLabel } from "@/lib/lifecycleDates";
import { mergeFeatureSettingsInput } from "@/lib/featureSettings";
import { prisma, pool } from "@/lib/prisma";
import { PATCH as patchInvitation, PUT as putInvitation } from "@/app/api/client/invitations/[id]/route";
import { waPresets } from "@/lib/waPresets";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const RUN = `vitest_clientui_${Date.now()}`;
const created = { userId: "", orderId: "", invitationId: "" };

const openingSpec = (structure: OpeningStructure): OpeningSpec => ({
  version: 1,
  structure,
  colors: { background: "#fbf9f5", heading: "#1c1917", subtitle: "#57534d", accent: "#44403b", surface: "#ffffff", button: "#1c1917", buttonText: "#ffffff" },
  headingFont: "",
  texts: { eyebrow: "", subtitle: "Guest Moments Showcase", button: "Mulai Abadikan Momen", helper: "", footer: "GUEST · Moments" },
  photo: { aspect: "4/5", radius: 24, tilt: 0, sepia: 0, brightness: 1 },
  backgroundImage: null,
  gallery: { bg: "#f9f6f0", surface: "#ffffff", surfaceMuted: "#f1ece2", border: "#e7e0d3", text: "#1c1917", textMuted: "#57534e", textSubtle: "#6f6862", accent: "#92400e" },
});

describe("layar pembuka kamera tamu", () => {
  it("tanpa foto sampul tidak menampilkan foto pasangan demo di ketiga struktur", () => {
    for (const structure of OPENING_STRUCTURES) {
      const html = renderToStaticMarkup(
        createElement(GuestMomentOpening, { coupleName: "Raka & Sinta", spec: openingSpec(structure), backUrl: "/raka", galleryUrl: "/raka/memories", onStartCamera: () => {} }),
      );
      expect(html).not.toContain("/demo/");
      expect(html).not.toContain("<img");
    }
  });

  it("foto sampul klien tetap ditampilkan", () => {
    const html = renderToStaticMarkup(
      createElement(GuestMomentOpening, { coupleName: "Raka & Sinta", coverUrl: "/uploads/raka/cover.webp", spec: openingSpec("photo_card"), backUrl: "/raka", galleryUrl: "/raka/memories", onStartCamera: () => {} }),
    );
    expect(html).toContain('src="/uploads/raka/cover.webp"');
  });

  it("teks template tampil dan teks kosong tidak dirender", () => {
    const spec = openingSpec("polaroid");
    spec.texts = { ...spec.texts, eyebrow: "KAMERA TAMU", button: "Ayo Foto", helper: "", footer: "" };
    const html = renderToStaticMarkup(
      createElement(GuestMomentOpening, { coupleName: "Raka & Sinta", spec, backUrl: "/raka", galleryUrl: "/raka/memories", onStartCamera: () => {}, isTestMode: true }),
    );
    expect(html).toContain("KAMERA TAMU");
    expect(html).toContain("Ayo Foto");
    expect(html).not.toContain("<footer class=\"w-full max-w-sm text-center py-2\"><span");
  });
});

describe("modal upgrade & add-on", () => {
  it("harga dan nama paket diambil dari pengaturan, bukan angka bawaan", () => {
    const packages = [
      { id: "TIER_1", name: "Dasar", price: 120000, desc: "Paket dasar", features: [], capabilities: [], themes: [], color: "amber" },
      { id: "TIER_2", name: "Menengah", price: 195000, desc: "Kamera tamu 300 foto", features: [], capabilities: [], themes: [], color: "slate" },
      { id: "TIER_3", name: "Lengkap", price: 310000, desc: "Domain pribadi", features: [], capabilities: [], themes: [], color: "purple" },
    ] as const;
    const html = renderToStaticMarkup(
      createElement(UnifiedAddonModal, {
        isOpen: true,
        onClose: () => {},
        invitationId: "inv",
        currentPlan: "TIER_1",
        currentQuota: 0,
        pricingSettings: {
          packages: packages as any,
          galleryExtensionPricePerMonth: 50000,
          addonMemoriesTopupPrice: 35000,
          addonMemoriesTopupPhotos: 100,
          addonMemoriesTopupEnabled: true,
        },
      }),
    );
    expect(html).toContain("Naik ke Menengah");
    expect(html).toContain("+Rp 75.000");
    expect(html).toContain("Naik ke Lengkap");
    expect(html).toContain("+Rp 190.000");
    expect(html).toContain("Kamera tamu 300 foto");
    expect(html).not.toContain("Kuota 200 Foto");
    expect(html).not.toContain("Serenade");
  });
});

describe.skipIf(!IS_TEST_DB)("subjudul harga beranda", () => {
  it("masa simpan dirender dari pengaturan, bukan angka mati", async () => {
    const s = await getPublicPlatformSettings();
    expect(s.pricingSubtitle).not.toContain("{{");
    expect(s.pricingSubtitle).toContain(formatRetentionLabel(s.galleryRetentionDays));
    expect(s.pricingSubtitle).toContain(formatRetentionLabel(s.archiveRetentionDays));
  });
});

describe("filter audit staf", () => {
  it("setiap pilihan filter adalah aksi yang benar-benar ditulis kode ke admin_audit_logs", () => {
    const sources: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.tsx?$/.test(entry.name) && !full.endsWith("AdminMonitoringTab.tsx")) sources.push(fs.readFileSync(full, "utf-8"));
      }
    };
    walk(path.join(process.cwd(), "app"));
    walk(path.join(process.cwd(), "lib"));
    sources.push(fs.readFileSync(path.join(process.cwd(), "auth.ts"), "utf-8"));
    const corpus = sources.join("\n");
    const missing = AUDIT_ACTION_OPTIONS.map(([value]) => value).filter((value) => !corpus.includes(`"${value}"`));
    expect(missing).toEqual([]);
  });
});

describe.skipIf(!IS_TEST_DB)("deskripsi tema di wizard setup", () => {
  it("API tema mengirim `desc` dan wizard membacanya dari field itu", async () => {
    const { GET } = await import("@/app/api/public/themes/route");
    const themes = await (await GET(new Request("http://localhost/api/public/themes") as any)).json();
    expect(Array.isArray(themes) && themes.length > 0).toBe(true);
    expect(themes.every((t: Record<string, unknown>) => "desc" in t && !("description" in t))).toBe(true);
    // Studio memakai musik bawaan tema untuk label "Lagu Terpasang" saat klien belum memilih lagu.
    const dbDefaults = await prisma.theme.findMany({ select: { id: true, defaultMusicUrl: true } });
    for (const t of themes as { id: string; defaultMusicUrl: string | null }[]) {
      expect(t.defaultMusicUrl).toBe(dbDefaults.find((d) => d.id === t.id)?.defaultMusicUrl || null);
    }
    const src = fs.readFileSync(path.join(process.cwd(), "app/(client)/dashboard/setup/page.tsx"), "utf-8");
    expect(src).not.toContain("theme.description");
    expect(src).toContain("{theme.desc}");
  });
});

describe("pengaturan admin konsisten dengan server", () => {
  it("subjudul harga tidak lagi memakai teks masa simpan yang tertanam, dan kartu ambang notifikasi memakai grupnya sendiri", () => {
    const src = [
      "components/admin/AdminSettingsTab.tsx",
      "components/admin/settings/types.ts",
      "components/admin/settings/AdminFinanceSettings.tsx",
      "components/admin/settings/AdminPricingSettings.tsx",
      "components/admin/settings/AdminIntegrationsSettings.tsx",
      "components/admin/settings/AdminOperationalSettings.tsx",
    ].map((rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf-8")).join("\n");
    expect(src).not.toContain("masa aktif undangan 1 tahun (archive), penyimpanan galeri foto tamu 30 hari");
    expect(src).toContain('saveSettings(["memories_notify_milestones"], setSavingMemoriesMilestones, "memories_milestones")');
    expect(src).not.toContain("Terkonfigurasi di .env");
  });
});

describe("masa berlaku kupon promo", () => {
  it("membuka lalu menyimpan ulang kupon tidak menggeser jam berlaku", () => {
    const previousTz = process.env.TZ;
    process.env.TZ = "Asia/Jakarta";
    try {
      const stored = new Date("2026-10-20T10:00").toISOString();
      expect(stored).toBe("2026-10-20T03:00:00.000Z");
      const formValue = toDateTimeLocalValue(stored);
      expect(formValue).toBe("2026-10-20T10:00");
      expect(new Date(formValue).toISOString()).toBe(stored);
    } finally {
      process.env.TZ = previousTz;
    }
  });

  it("form kupon tidak lagi memakai nama paket bawaan yang tertanam", () => {
    const src = [
      "components/admin/AdminMarketingTab.tsx",
      "components/admin/marketing/MarketingTables.tsx",
      "components/admin/marketing/MarketingModals.tsx",
    ].map((rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf-8")).join("\n");
    for (const name of ["Serenade", "Symphony", "Eternity"]) expect(src).not.toContain(name);
  });
});

describe("kartu QR siap cetak", () => {
  it("kalimat petunjuk bawaan dipecah per kata agar tidak melewati area cetak", () => {
    // Lebar terukur dengan sharp untuk teks bawaan pada huruf 69 px (A4): ~2475 px, area cetak 0,88 x 2480 = 2182 px.
    const text = "Pindai kode QR untuk mengabadikan momen istimewa dari sudut pandang Anda.";
    const pxPerChar = 2475 / text.length;
    const ctx = { measureText: (s: string) => ({ width: s.length * pxPerChar }) as TextMetrics };
    const lines = wrapCanvasText(ctx, text, 2182);
    expect(lines.length).toBe(2);
    expect(lines.join(" ")).toBe(text);
    for (const line of lines) expect(ctx.measureText(line).width).toBeLessThanOrEqual(2182);
  });
});

describe("sampul layar pembuka lewat PATCH undangan umum", () => {
  it("mergeFeatureSettingsInput membuang URL sampul yang dapat keluar dari atribut", async () => {
    const merged = await mergeFeatureSettingsInput({}, { memoriesCoverPhoto: "/uploads/a.jpg');}</style><script>alert(1)</script>", openingCoverPhoto: "/uploads/ok/cover.webp" }, "TIER_3", true);
    expect(merged.ok).toBe(true);
    if (merged.ok) {
      expect(merged.value.memoriesCoverPhoto).toBe("");
      expect(merged.value.openingCoverPhoto).toBe("/uploads/ok/cover.webp");
    }
  });

  it.skipIf(!IS_TEST_DB)("rute PATCH menyimpan sampul yang sudah disaring dan tidak menimpa pengaturan lain", async () => {
    const user = await prisma.user.create({ data: { email: `${RUN}@test.local`, name: RUN } });
    created.userId = user.id;
    sessionUser = { id: user.id, email: user.email, role: "CLIENT", isAdmin: false, permissions: [] };
    const order = await prisma.order.create({
      data: { userId: user.id, invoiceNumber: RUN, planType: "TIER_3", amount: 200000, status: "PAID", orderType: "NEW", paidAt: new Date() },
    });
    created.orderId = order.id;
    const inv = await prisma.invitation.create({
      data: { userId: user.id, orderId: order.id, themeId: "kalandra", status: "DRAFT", invitationSlug: RUN, featureSettings: { memoriesFilter: "cinema_noir" } },
    });
    created.invitationId = inv.id;

    const res = await patchInvitation(
      new Request(`http://localhost/api/client/invitations/${inv.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ featureSettings: { memoriesOpeningLayout: "polaroid_nostalgia", memoriesCoverPhoto: "javascript:alert(1)" } }),
      }),
      { params: Promise.resolve({ id: inv.id }) },
    );
    expect(res.status).toBe(200);
    const stored = (await prisma.invitation.findUniqueOrThrow({ where: { id: inv.id }, select: { featureSettings: true } })).featureSettings as Record<string, unknown>;
    expect(stored.memoriesCoverPhoto).toBe("");
    expect(stored.memoriesOpeningLayout).toBe("polaroid_nostalgia");
    expect(stored.memoriesFilter).toBe("cinema_noir");
  });
});

describe("template WhatsApp buku tamu", () => {
  it("preset pernikahan tidak berubah, preset acara lain tidak menyebut pernikahan", () => {
    expect(waPresets("WEDDING")[0].text).toBe(
      "Kepada Yth.\nBapak/Ibu/Saudara/i {nama_tamu}\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:\n\n{link_undangan}\n\nMerupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nTerima kasih.\n\nSalam hangat,\n{nama_mempelai}",
    );
    for (const [eventType, subEvent] of [
      ["PERSONAL", "Ulang Tahun"],
      ["PERSONAL", "Khitanan"],
      ["PERSONAL", "Aqiqah"],
      ["PERSONAL", "Wisuda"],
      ["PERSONAL", "Tamatan Ngaji"],
      ["EVENT", "Corporate"],
      ["EVENT", undefined],
    ] as const) {
      for (const preset of waPresets(eventType, subEvent)) {
        expect(preset.text).not.toMatch(/pernikahan|perjalanan baru/);
        expect(preset.text).not.toContain("acara acara");
      }
    }
    expect(waPresets("PERSONAL", "Khitanan")[0].text).toContain("menghadiri acara khitanan kami:");
  });

  it.skipIf(!IS_TEST_DB)("template tetap bisa disimpan setelah undangan terbit tanpa menimpa pengaturan lain", async () => {
    const user = await prisma.user.create({ data: { email: `${RUN}_wa@test.local`, name: RUN } });
    sessionUser = { id: user.id, email: user.email, role: "CLIENT", isAdmin: false, permissions: [] };
    const order = await prisma.order.create({
      data: { userId: user.id, invoiceNumber: `${RUN}_wa`, planType: "TIER_1", amount: 100000, status: "PAID", orderType: "NEW", paidAt: new Date() },
    });
    const inv = await prisma.invitation.create({
      data: { userId: user.id, orderId: order.id, themeId: "kalandra", status: "PUBLISHED", publishedAt: new Date(), invitationSlug: `${RUN}_wa`, featureSettings: { displayOrder: "BRIDE_FIRST" } },
    });
    try {
      const body = JSON.stringify({ featureSettings: { waTemplate: "Halo {nama_tamu}" } });
      const put = await putInvitation(
        new Request(`http://localhost/api/client/invitations/${inv.id}`, { method: "PUT", headers: { "content-type": "application/json" }, body }),
        { params: Promise.resolve({ id: inv.id }) },
      );
      expect(put.status).toBe(403);

      const patch = await patchInvitation(
        new Request(`http://localhost/api/client/invitations/${inv.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body }),
        { params: Promise.resolve({ id: inv.id }) },
      );
      expect(patch.status).toBe(200);
      await vi.waitFor(() => expect(rebake.purge).toHaveBeenCalled());
      expect(rebake.build).toHaveBeenCalledWith(inv.id);
      const stored = (await prisma.invitation.findUniqueOrThrow({ where: { id: inv.id }, select: { featureSettings: true } })).featureSettings as Record<string, unknown>;
      expect(stored.waTemplate).toBe("Halo {nama_tamu}");
      expect(stored.displayOrder).toBe("BRIDE_FIRST");
    } finally {
      await prisma.invitation.deleteMany({ where: { id: inv.id } });
      await prisma.order.deleteMany({ where: { id: order.id } });
      await prisma.user.deleteMany({ where: { id: user.id } });
    }
  });

  it.skipIf(!IS_TEST_DB)("tanpa template admin, pengaturan publik tidak mengirim teks pernikahan bawaan", async () => {
    const row = await prisma.adminSetting.findUnique({ where: { key: "wa_template_message" } });
    const s = await getPublicPlatformSettings();
    expect(s.waTemplateMessage).toBe(row?.value?.trim() || "");
  });

  it("halaman buku tamu menyimpan template lewat PATCH", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "app/(client)/dashboard/guests/page.tsx"), "utf-8");
    const save = src.slice(src.indexOf("const handleSaveTemplate"), src.indexOf("const defaultSessionInfo"));
    expect(save).toContain('method: "PATCH"');
    expect(save).not.toContain('method: "PUT"');
  });
});

afterAll(async () => {
  if (created.invitationId) await prisma.invitation.deleteMany({ where: { id: created.invitationId } });
  if (created.orderId) await prisma.order.deleteMany({ where: { id: created.orderId } });
  if (created.userId) await prisma.user.deleteMany({ where: { id: created.userId } });
  await prisma.$disconnect();
  await pool.end();
});
