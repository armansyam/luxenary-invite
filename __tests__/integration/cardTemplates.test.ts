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
import { cardTemplateUsage, invalidateCardTemplates, listCardTemplates, resolveCardTemplate } from "@/lib/cardTemplates";
import { applyOpeningOverrides, isDarkOpeningSpec } from "@/lib/openingTemplate/spec";
import { applyWelcomeOverrides } from "@/lib/welcomeTemplate/spec";
import { PATCH as patchMemories } from "@/app/api/client/invitations/[id]/memories/route";
import { PATCH as patchInvitation } from "@/app/api/client/invitations/[id]/route";
import { loadReceptionistInvitation } from "@/lib/receptionistPageData";
import { mergeFeatureSettingsInput } from "@/lib/featureSettings";
import { assetUsage } from "@/lib/themeBuilder/server";
import { GET as listTemplates, POST as createTemplate } from "@/app/api/admin/card-templates/route";
import { PATCH as updateTemplate, DELETE as deleteTemplate } from "@/app/api/admin/card-templates/[id]/route";
import { POST as uploadAdminCardVideo } from "@/app/api/admin/card-templates/video/route";
import { POST as uploadClientMedia } from "@/app/api/client/upload/route";
import { GET as clientTemplates } from "@/app/api/client/invitations/[id]/card-templates/route";

const IS_TEST_DB = /\/luxenary_test(\?|$)/.test(process.env.DATABASE_URL || "");
const TAG = `vitest_cardtpl_${Date.now()}`;
const KEY = `uji_kartu_${Date.now().toString(36)}`;
const OPENING_KEY = `uji_kartu_buka_${Date.now().toString(36)}`;
const WELCOME_KEY = `uji_kartu_sapa_${Date.now().toString(36)}`;
const ASSET = "/assets/ornaments/akademia/cover-crest.webp";
const ids = { admin: "", support: "", user: "", other: "", order: "", invitation: "", template: "", opening: "", welcome: "" };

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
    expect((await listTemplates(json("GET"))).status).toBe(401);
    asAdmin("SUPPORT");
    expect((await listTemplates(json("GET"))).status).toBe(403);
    asAdmin();
    const res = await listTemplates(json("GET"));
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

  it("Layar Pembuka: 3 template bawaan, pembuatan per jenis, validasi spesifikasi, dan bawaan dikunci", async () => {
    const opening = await listCardTemplates("OPENING");
    expect(opening.filter((t) => t.isBuiltin).map((t) => t.key)).toEqual(["editorial_showcase", "cinematic_hero", "polaroid_nostalgia"]);
    expect((await resolveCardTemplate("tidak_ada", "OPENING")).key).toBe("editorial_showcase");
    expect((await resolveCardTemplate("cinematic_hero", "OPENING")).spec.structure).toBe("full_bleed");

    asAdmin();
    const listed = await (await listTemplates(new NextRequest("http://localhost/x?kind=OPENING"))).json();
    expect(listed.templates.every((t: { kind: string }) => t.kind === "OPENING")).toBe(true);
    expect((await listTemplates(new NextRequest("http://localhost/x?kind=LAIN"))).status).toBe(400);

    const base = opening.find((t) => t.key === "polaroid_nostalgia")!.spec;
    const bad = await createTemplate(json("POST", { kind: "OPENING", key: OPENING_KEY, name: "Uji", spec: { ...base, colors: { ...base.colors, heading: "hitam" } } }));
    expect(bad.status).toBe(400);
    expect((await bad.json()).error).toMatch(/Warna judul/);
    const cardSpecAsOpening = await createTemplate(json("POST", { kind: "OPENING", key: OPENING_KEY, name: "Uji", spec: baseSpec }));
    expect(cardSpecAsOpening.status).toBe(400);
    const ok = await createTemplate(json("POST", { kind: "OPENING", key: OPENING_KEY, name: "Uji Senja", spec: { ...base, texts: { ...base.texts, button: "Ayo Foto" } } }));
    expect(ok.status).toBe(201);
    ids.opening = (await ok.json()).id;
    expect((await prisma.cardTemplate.findUniqueOrThrow({ where: { id: ids.opening } })).kind).toBe("OPENING");

    const editorial = await prisma.cardTemplate.findUniqueOrThrow({ where: { key: "editorial_showcase" } });
    expect((await updateTemplate(json("PATCH", { spec: base }), params(editorial.id))).status).toBe(409);
    expect((await updateTemplate(json("PATCH", { isActive: false }), params(editorial.id))).status).toBe(409);
  });

  it("Layar Pembuka: klien hanya bisa memilih template aktif lewat rute Momen dan Studio", async () => {
    const patchOpening = (value: string) => {
      asClient();
      return patchMemories(json("PATCH", { memoriesOpeningLayout: value }), params(ids.invitation));
    };
    const draft = await patchOpening(OPENING_KEY);
    expect(draft.status).toBe(400);
    expect((await patchOpening("tidak_ada")).status).toBe(400);
    expect((await patchOpening("polaroid_nostalgia")).status).toBe(200);
    const stored = await mergeFeatureSettingsInput({ memoriesOpeningLayout: "polaroid_nostalgia" }, { memoriesOpeningLayout: OPENING_KEY }, "TIER_2", false);
    expect(stored.ok && stored.value.memoriesOpeningLayout).toBe("polaroid_nostalgia");

    asAdmin();
    expect((await updateTemplate(json("PATCH", { isActive: true }), params(ids.opening))).status).toBe(200);
    invalidateCardTemplates();
    expect((await patchOpening(OPENING_KEY)).status).toBe(200);
    asClient();
    const list = await (await clientTemplates(new NextRequest(`http://localhost/x?kind=OPENING`), params(ids.invitation))).json();
    expect(list.selectedKey).toBe(OPENING_KEY);
    expect(list.templates.map((t: { key: string }) => t.key)).toContain(OPENING_KEY);
    expect((await cardTemplateUsage("OPENING"))[OPENING_KEY]).toBe(1);

    // Video latar Layar Pembuka: validasi URL pustaka admin, slot OPENING_BG_VIDEO pasca-terbit, PATCH, & prioritas full_bleed.
    const opHash24 = "0123456789abcdef01234567";
    asAdmin();
    expect(
      (
        await updateTemplate(
          json("PATCH", {
            spec: {
              ...(await resolveCardTemplate(OPENING_KEY, "OPENING")).spec,
              backgroundVideo: {
                url: `https://evil.example/theme-assets/vid_${opHash24}.mp4`,
                mobileUrl: `https://evil.example/theme-assets/vid_${opHash24}-720p.mp4`,
                posterUrl: `https://evil.example/theme-assets/vid_${opHash24}-poster.webp`,
                opacity: 0.5,
              },
            },
          }),
          params(ids.opening),
        )
      ).status,
    ).toBe(400);

    const validOpVideo = {
      url: `/uploads/theme-assets/vid_${opHash24}.mp4`,
      mobileUrl: `/uploads/theme-assets/vid_${opHash24}-720p.mp4`,
      posterUrl: `/uploads/theme-assets/vid_${opHash24}-poster.webp`,
      opacity: 0.45,
    };
    expect(
      (
        await updateTemplate(
          json("PATCH", {
            spec: { ...(await resolveCardTemplate(OPENING_KEY, "OPENING")).spec, backgroundVideo: validOpVideo },
          }),
          params(ids.opening),
        )
      ).status,
    ).toBe(200);
    invalidateCardTemplates();
    const resolvedOpTpl = (await resolveCardTemplate(OPENING_KEY, "OPENING")).spec;
    expect(resolvedOpTpl.backgroundVideo?.mobileUrl).toBe(validOpVideo.mobileUrl);

    // Struktur full_bleed: foto sampul kustom klien mematikan video bawaan template; video klien mengunggulinya.
    const fullBleedWithVid = { ...resolvedOpTpl, structure: "full_bleed" as const };
    expect(applyOpeningOverrides(fullBleedWithVid, { bgPhoto: "/uploads/invitations/test/memories-cover.webp" }).resolvedVideo).toBeNull();
    expect(
      applyOpeningOverrides(fullBleedWithVid, {
        bgPhoto: "/uploads/invitations/test/memories-cover.webp",
        bgVideo: "/uploads/invitations/test/opening-bg-video.mp4?t=1",
        bgVideoMobile: "/uploads/invitations/test/opening-bg-video-720p.mp4?t=1",
        bgPoster: "/uploads/invitations/test/opening-bg-video-poster.webp?t=1",
      }).resolvedVideo?.mobileUrl,
    ).toBe("/uploads/invitations/test/opening-bg-video-720p.mp4?t=1");

    // Slot OPENING_BG_VIDEO tembus kunci pasca-terbit, tetapi menolak berkas bukan video (400).
    asClient();
    const opNonVidForm = new FormData();
    opNonVidForm.append("file", new File([Buffer.from("png")], "x.png", { type: "image/png" }));
    opNonVidForm.append("invitationId", ids.invitation);
    opNonVidForm.append("slot", "OPENING_BG_VIDEO");
    expect(
      (
        await uploadClientMedia(
          new NextRequest("http://localhost/api/client/upload", {
            method: "POST",
            body: opNonVidForm,
            headers: { "cf-connecting-ip": "10.88.2.9" },
          }),
        )
      ).status,
    ).toBe(400);

    const opVidPatch = await patchInvitation(
      json("PATCH", {
        featureSettings: {
          openingBgVideo: "/uploads/invitations/test/opening-bg-video.mp4?t=2",
          openingBgVideoMobile: "/uploads/invitations/test/opening-bg-video-720p.mp4?t=2",
          openingBgPoster: "/uploads/invitations/test/opening-bg-video-poster.webp?t=2",
        },
      }),
      params(ids.invitation),
    );
    expect(opVidPatch.status).toBe(200);
    expect(((await opVidPatch.json()).featureSettings ?? {}).openingBgVideoMobile).toBe(
      "/uploads/invitations/test/opening-bg-video-720p.mp4?t=2",
    );

    const unsafeOpVid = await patchMemories(
      json("PATCH", { openingBgVideo: "javascript:alert(1)" }),
      params(ids.invitation),
    );
    expect(unsafeOpVid.status).toBe(400);

    // Opsi desain bebas A Layar Pembuka: struktur baru (arch_window, typographic_poster) & batas aman layout.
    asAdmin();
    expect(
      (
        await updateTemplate(
          json("PATCH", {
            spec: {
              ...resolvedOpTpl,
              structure: "arch_window",
              layout: { verticalAlign: "bottom", textAlign: "left", photoWidthPct: 80, headingScale: 1.2, offsetY: -12 },
            },
          }),
          params(ids.opening),
        )
      ).status,
    ).toBe(200);
    invalidateCardTemplates();
    const archSpec = (await resolveCardTemplate(OPENING_KEY, "OPENING")).spec;
    expect(archSpec.structure).toBe("arch_window");
    expect(archSpec.layout).toEqual({
      verticalAlign: "bottom",
      textAlign: "left",
      photoWidthPct: 80,
      headingScale: 1.2,
      offsetY: -12,
    });
    expect(isDarkOpeningSpec({ ...archSpec, structure: "typographic_poster", gallery: { ...archSpec.gallery, bg: "#141210" } })).toBe(true);
    expect(isDarkOpeningSpec({ ...archSpec, structure: "typographic_poster", gallery: { ...archSpec.gallery, bg: "#f9f6f0" } })).toBe(false);
    expect(
      (
        await updateTemplate(
          json("PATCH", {
            spec: { ...archSpec, layout: { ...archSpec.layout!, offsetY: 999 } },
          }),
          params(ids.opening),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await updateTemplate(
          json("PATCH", {
            spec: { ...archSpec, layout: { ...archSpec.layout!, photoWidthPct: 10 } },
          }),
          params(ids.opening),
        )
      ).status,
    ).toBe(400);

    asAdmin();
    expect((await deleteTemplate(json("DELETE"), params(ids.opening))).status).toBe(409);
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { featureSettings: { showGuestMemories: true } } });
    expect((await deleteTemplate(json("DELETE"), params(ids.opening))).status).toBe(200);
  });

  it("Layar Sapa TV: bawaan stage_dark, validasi, pilihan klien lewat PATCH undangan terbit, dan loader /welcome", async () => {
    const welcome = await listCardTemplates("WELCOME");
    expect(welcome.filter((t) => t.isBuiltin).map((t) => t.key)).toEqual(["stage_dark"]);
    const base = welcome[0].spec;
    expect(base.behavior.spotlightSeconds).toBe(8);

    asAdmin();
    const bad = await createTemplate(json("POST", { kind: "WELCOME", key: WELCOME_KEY, name: "Uji", spec: { ...base, behavior: { ...base.behavior, spotlightSeconds: 99 } } }));
    expect(bad.status).toBe(400);
    expect((await bad.json()).error).toMatch(/Lama nama tamu tampil/);
    const ok = await createTemplate(json("POST", { kind: "WELCOME", key: WELCOME_KEY, name: "Uji Terang", spec: { ...base, colors: { ...base.colors, background: "#f5f0e6" } } }));
    expect(ok.status).toBe(201);
    ids.welcome = (await ok.json()).id;

    // Undangan uji berstatus PUBLISHED: kunci welcomeScreenLayout harus tetap boleh dikirim setelah terbit.
    const pick = async (value: string) => {
      asClient();
      const res = await patchInvitation(json("PATCH", { featureSettings: { welcomeScreenLayout: value } }), params(ids.invitation));
      return [res.status, ((await res.json()).featureSettings ?? {}).welcomeScreenLayout] as const;
    };
    expect(await pick(WELCOME_KEY)).toEqual([200, undefined]);
    asAdmin();
    expect((await updateTemplate(json("PATCH", { isActive: true }), params(ids.welcome))).status).toBe(200);
    invalidateCardTemplates();
    expect(await pick(WELCOME_KEY)).toEqual([200, WELCOME_KEY]);
    expect(await pick("tidak_ada")).toEqual([200, WELCOME_KEY]);

    asClient();
    const list = await (await clientTemplates(new NextRequest("http://localhost/x?kind=WELCOME"), params(ids.invitation))).json();
    expect(list.selectedKey).toBe(WELCOME_KEY);
    // Loader /welcome hanya memeriksa PIN terisi (nilainya terenkripsi), jadi isi tiruan cukup untuk uji ini.
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { staffPin: "uji" } });
    const loaded = await loadReceptionistInvitation({ slug: TAG });
    expect(loaded.kind === "ready" ? loaded.welcomeLayout : loaded.kind).toBe(WELCOME_KEY);
    expect((await resolveCardTemplate(WELCOME_KEY, "WELCOME")).spec.colors.background).toBe("#f5f0e6");

    // Pengaturan klien Layar Sapa TV (teks sapaan & foto latar) tetap boleh diubah pasca-terbit dan disanitasi.
    asClient();
    const customPatch = await patchInvitation(
      json("PATCH", {
        featureSettings: {
          welcomeGreetingText: "  Selamat Datang di Resepsi Kami  ",
          welcomeBgPhoto: "/uploads/invitations/test/welcome-bg.webp",
        },
      }),
      params(ids.invitation),
    );
    expect(customPatch.status).toBe(200);
    const loadedCustom = await loadReceptionistInvitation({ slug: TAG });
    expect(loadedCustom.kind).toBe("ready");
    if (loadedCustom.kind === "ready") {
      expect(loadedCustom.welcomeGreetingText).toBe("Selamat Datang di Resepsi Kami");
      expect(loadedCustom.welcomeBgPhoto).toBe("/uploads/invitations/test/welcome-bg.webp");
      const applied = applyWelcomeOverrides(base, {
        greetingText: loadedCustom.welcomeGreetingText,
        bgPhoto: loadedCustom.welcomeBgPhoto,
      });
      expect(applied.spec.texts.idleGreeting).toBe("Selamat Datang di Resepsi Kami");
      expect(applied.customBgUrl).toBe("/uploads/invitations/test/welcome-bg.webp");
    }
    const unsafeBg = await patchInvitation(
      json("PATCH", { featureSettings: { welcomeBgPhoto: "javascript:alert(1)" } }),
      params(ids.invitation),
    );
    expect(unsafeBg.status).toBe(200);
    expect(((await unsafeBg.json()).featureSettings ?? {}).welcomeBgPhoto).toBe("");

    // Animasi latar & kilau kedatangan: default mati, terima "mist"/"gold_dust"/boolean, buang nilai asing.
    const animPatch = await patchInvitation(
      json("PATCH", { featureSettings: { welcomeBgAnimation: "gold_dust", welcomeArrivalShimmer: true } }),
      params(ids.invitation),
    );
    expect(animPatch.status).toBe(200);
    const loadedAnim = await loadReceptionistInvitation({ slug: TAG });
    expect(loadedAnim.kind).toBe("ready");
    if (loadedAnim.kind === "ready") {
      expect(loadedAnim.welcomeBgAnimation).toBe("gold_dust");
      expect(loadedAnim.welcomeArrivalShimmer).toBe(true);
      const applied = applyWelcomeOverrides(base, {
        bgAnimation: loadedAnim.welcomeBgAnimation,
        arrivalShimmer: loadedAnim.welcomeArrivalShimmer,
      });
      expect(applied.spec.behavior.bgAnimation).toBe("gold_dust");
      expect(applied.spec.behavior.arrivalShimmer).toBe(true);
    }
    const badAnim = await patchInvitation(
      json("PATCH", { featureSettings: { welcomeBgAnimation: "fireworks" } }),
      params(ids.invitation),
    );
    expect(badAnim.status).toBe(200);
    expect(((await badAnim.json()).featureSettings ?? {}).welcomeBgAnimation).toBeUndefined();

    // Video latar Layar Sapa TV: validasi URL pustaka admin (lokal & R2 CDN), sanitasi klien, prioritas video > foto > template.
    const hash24 = "a1b2c3d4e5f60123456789ab";
    asAdmin();
    const evilVideoTpl = await updateTemplate(
      json("PATCH", {
        spec: {
          ...base,
          backgroundVideo: {
            url: `https://evil.example/theme-assets/vid_${hash24}.mp4`,
            mobileUrl: `https://evil.example/theme-assets/vid_${hash24}-720p.mp4`,
            posterUrl: `https://evil.example/theme-assets/vid_${hash24}-poster.webp`,
            opacity: 0.4,
          },
        },
      }),
      params(ids.welcome),
    );
    expect(evilVideoTpl.status).toBe(400);

    const validTplVideo = {
      url: `/uploads/theme-assets/vid_${hash24}.mp4`,
      mobileUrl: `/uploads/theme-assets/vid_${hash24}-720p.mp4`,
      posterUrl: `/uploads/theme-assets/vid_${hash24}-poster.webp`,
      opacity: 0.4,
    };
    const okVideoTpl = await updateTemplate(
      json("PATCH", { spec: { ...base, backgroundVideo: validTplVideo } }),
      params(ids.welcome),
    );
    expect(okVideoTpl.status).toBe(200);
    invalidateCardTemplates();
    const tplWithVid = (await resolveCardTemplate(WELCOME_KEY, "WELCOME")).spec;
    expect(tplWithVid.backgroundVideo?.mobileUrl).toBe(validTplVideo.mobileUrl);
    expect(await assetUsage(validTplVideo.url)).toContain(`kartu meja ${WELCOME_KEY}`);

    // Rute unggah video admin menolak berkas bukan video (415) & tanpa izin modul (403).
    asAdmin("SUPPORT");
    const forbiddenVidForm = new FormData();
    forbiddenVidForm.append("file", new File([Buffer.from("not-video")], "x.txt", { type: "text/plain" }));
    expect((await uploadAdminCardVideo(new NextRequest("http://localhost/api/admin/card-templates/video", { method: "POST", body: forbiddenVidForm }))).status).toBe(403);
    asAdmin();
    const invalidVidForm = new FormData();
    invalidVidForm.append("file", new File([Buffer.from("not-video")], "x.mp4", { type: "video/mp4" }));
    expect((await uploadAdminCardVideo(new NextRequest("http://localhost/api/admin/card-templates/video", { method: "POST", body: invalidVidForm }))).status).toBe(415);

    // Slot klien WELCOME_BG_VIDEO: tembus kunci pasca-terbit (bukan 403), tetapi menolak berkas bukan video (400).
    asClient();
    const clientNonVidForm = new FormData();
    clientNonVidForm.append("file", new File([Buffer.from("png")], "x.png", { type: "image/png" }));
    clientNonVidForm.append("invitationId", ids.invitation);
    clientNonVidForm.append("slot", "WELCOME_BG_VIDEO");
    expect(
      (
        await uploadClientMedia(
          new NextRequest("http://localhost/api/client/upload", {
            method: "POST",
            body: clientNonVidForm,
            headers: { "cf-connecting-ip": "10.88.1.9" },
          }),
        )
      ).status,
    ).toBe(400);

    // Prioritas latar: foto klien mematikan video bawaan template; video klien mengungguli foto klien & template.
    const photoBeatsTplVideo = applyWelcomeOverrides(tplWithVid, { bgPhoto: "/uploads/invitations/test/welcome-bg.webp" });
    expect(photoBeatsTplVideo.resolvedVideo).toBeNull();
    expect(photoBeatsTplVideo.spec.backgroundVideo).toBeNull();

    const vidPatch = await patchInvitation(
      json("PATCH", {
        featureSettings: {
          welcomeBgVideo: "/uploads/invitations/test/welcome-bg-video.mp4?t=1",
          welcomeBgVideoMobile: "/uploads/invitations/test/welcome-bg-video-720p.mp4?t=1",
          welcomeBgPoster: "/uploads/invitations/test/welcome-bg-video-poster.webp?t=1",
        },
      }),
      params(ids.invitation),
    );
    expect(vidPatch.status).toBe(200);
    const loadedVid = await loadReceptionistInvitation({ slug: TAG });
    expect(loadedVid.kind).toBe("ready");
    if (loadedVid.kind === "ready") {
      expect(loadedVid.welcomeBgVideo).toBe("/uploads/invitations/test/welcome-bg-video.mp4?t=1");
      expect(loadedVid.welcomeBgVideoMobile).toBe("/uploads/invitations/test/welcome-bg-video-720p.mp4?t=1");
      expect(loadedVid.welcomeBgPoster).toBe("/uploads/invitations/test/welcome-bg-video-poster.webp?t=1");
      const clientVidApplied = applyWelcomeOverrides(tplWithVid, {
        bgPhoto: loadedVid.welcomeBgPhoto,
        bgVideo: loadedVid.welcomeBgVideo,
        bgVideoMobile: loadedVid.welcomeBgVideoMobile,
        bgPoster: loadedVid.welcomeBgPoster,
      });
      expect(clientVidApplied.resolvedVideo?.url).toBe("/uploads/invitations/test/welcome-bg-video.mp4?t=1");
      expect(clientVidApplied.resolvedVideo?.mobileUrl).toBe("/uploads/invitations/test/welcome-bg-video-720p.mp4?t=1");
      expect(clientVidApplied.resolvedVideo?.opacity).toBe(0.4);
    }

    const unsafeVid = await patchInvitation(
      json("PATCH", { featureSettings: { welcomeBgVideo: "javascript:alert(1)" } }),
      params(ids.invitation),
    );
    expect(unsafeVid.status).toBe(200);
    expect(((await unsafeVid.json()).featureSettings ?? {}).welcomeBgVideo).toBe("");

    // Opsi desain bebas A Layar Sapa TV: struktur split_editorial / minimal_cinema & batas aman layout.
    asAdmin();
    expect(
      (
        await updateTemplate(
          json("PATCH", {
            spec: {
              ...tplWithVid,
              structure: "split_editorial",
              layout: { verticalAlign: "center", textAlign: "left", headingScale: 1.15, panelOpacity: 0.7, offsetY: 16 },
            },
          }),
          params(ids.welcome),
        )
      ).status,
    ).toBe(200);
    invalidateCardTemplates();
    const splitWelcome = (await resolveCardTemplate(WELCOME_KEY, "WELCOME")).spec;
    expect(splitWelcome.structure).toBe("split_editorial");
    expect(splitWelcome.layout).toEqual({
      verticalAlign: "center",
      textAlign: "left",
      headingScale: 1.15,
      panelOpacity: 0.7,
      offsetY: 16,
    });
    expect(
      (
        await updateTemplate(
          json("PATCH", {
            spec: { ...splitWelcome, layout: { ...splitWelcome.layout!, panelOpacity: 0.05 } },
          }),
          params(ids.welcome),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await updateTemplate(
          json("PATCH", {
            spec: { ...splitWelcome, layout: { ...splitWelcome.layout!, offsetY: -200 } },
          }),
          params(ids.welcome),
        )
      ).status,
    ).toBe(400);

    asAdmin();
    expect((await deleteTemplate(json("DELETE"), params(ids.welcome))).status).toBe(409);
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { featureSettings: { showGuestMemories: true } } });
    expect((await deleteTemplate(json("DELETE"), params(ids.welcome))).status).toBe(200);
  });

  it("hapus: template yang dipakai ditolak 409, yang tidak terpakai terhapus", async () => {
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { featureSettings: { showGuestMemories: true, memoriesCardLayout: KEY } } });
    asAdmin();
    const used = await deleteTemplate(json("DELETE"), params(ids.template));
    expect(used.status).toBe(409);
    expect((await used.json()).error).toMatch(/dipakai 1 undangan/);
    await prisma.invitation.update({ where: { id: ids.invitation }, data: { featureSettings: { showGuestMemories: true } } });
    expect((await deleteTemplate(json("DELETE"), params(ids.template))).status).toBe(200);
    expect(await prisma.cardTemplate.count({ where: { key: KEY } })).toBe(0);
  });
});
