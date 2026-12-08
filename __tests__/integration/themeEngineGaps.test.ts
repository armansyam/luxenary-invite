/**
 * Celah mesin tema yang ditutup 8 Des 2026: {{else}}, tanggal cerita mode wedding, showStory yang ikut isi cerita,
 * galeri tanpa !important/style inline, warna galeri wedding dari token palet, dan teks bawaan galeri per bahasa.
 */
import { describe, it, expect } from "vitest";
import { composeInvitationData } from "@/lib/themeEngine";
import { buildDemoInvitation } from "@/lib/demoInvitation";
import { renderTemplateFile, splitElse, THEME_MAP } from "@/lib/renderTemplate";
import { themeTokensOf, unknownThemeTokens } from "@/lib/themeTokenLint";
import { getCatalogMediaSlots } from "@/lib/themeMediaSlotsCatalog";
import { masterPathOf } from "@/lib/themePaths";
import fs from "fs";

async function demoData(themeId: string, eventType: string, patch: Record<string, any>) {
  const base: any = buildDemoInvitation(themeId, undefined, eventType);
  const { featureSettings, ...rest } = patch;
  return composeInvitationData({ ...base, id: `demo-${themeId}`, ...rest, featureSettings: { ...(base.featureSettings || {}), ...(featureSettings || {}) } });
}

const weddingData = (patch: Record<string, any> = {}) => demoData("bone", "WEDDING", patch);
const personalData = (patch: Record<string, any> = {}) => demoData("fajar", "PERSONAL", patch);

const render = (source: string, data: Record<string, any>) =>
  renderTemplateFile("uji-celah-engine", data, { templateSource: `<html><head></head><body>${source}</body></html>` });

describe("{{else}}", () => {
  it("splitElse membelah pada {{else}} milik blok sendiri dan melewati {{else}} di {{#unless}} bersarang", () => {
    expect(splitElse("A{{else}}B")).toEqual(["A", "B"]);
    expect(splitElse("A{{ else }}B")).toEqual(["A", "B"]);
    expect(splitElse("A")).toEqual(["A", null]);
    expect(splitElse("{{#unless x}}1{{else}}2{{/unless}}A{{else}}B")).toEqual(["{{#unless x}}1{{else}}2{{/unless}}A", "B"]);
  });

  it("#if dan #unless memilih cabang yang benar, termasuk bersarang", async () => {
    const data = { ya: "1", tidak: "" };
    const html = await render(
      "[{{#if ya}}if-benar{{else}}if-salah{{/if}}]" +
        "[{{#if tidak}}if-benar{{else}}if-salah{{/if}}]" +
        "[{{#unless tidak}}unless-kosong{{else}}unless-isi{{/unless}}]" +
        "[{{#unless ya}}unless-kosong{{else}}unless-isi{{/unless}}]" +
        "[{{#if ya}}{{#unless ya}}u1{{else}}u2{{/unless}}{{else}}luar{{/if}}]" +
        "[{{#if tidak}}tanpa-else{{/if}}]",
      data,
    );
    expect(html).toContain("[if-benar][if-salah][unless-kosong][unless-isi][u2][]");
  });

  it("isi blok yang memuat $& atau $1 tidak ditafsirkan sebagai pola pengganti", async () => {
    const html = await render("{{#if ya}}Rp$&-$1{{/if}}", { ya: "1" });
    expect(html).toContain("Rp$&-$1");
  });
});

describe("cerita mode wedding", () => {
  it("tanggal cerita tampil di label babak", async () => {
    const data = await weddingData({ loveStory: [{ title: "Pertemuan", content: "Di kampus.", date: "2019" }] });
    expect(data.storyItemsHtml).toContain('<span class="sc-date"> · 2019</span>');
  });

  it("showStory false bila cerita kosong walau saklar klien menyala, sehingga {{#if showStory}} tidak menyisakan judul", async () => {
    const data = await weddingData({ loveStory: [] });
    expect(data.showStory).toBe(false);
    const html = await render("{{#if showStory}}<section id=\"story\">judul</section>{{/if}}", data);
    expect(html).not.toContain('id="story"');
    expect((await weddingData()).showStory).toBe(true);
  });
});

describe("lint token master", () => {
  it("menangkap salah ketik dan token milik jenis acara lain, tetapi tidak {{else}} atau token bertitik yang akarnya ada", () => {
    const data = { storySectionTitle: "x", featureSettings: {}, showStory: true };
    const html = "{{storySectionTitle}}{{storyTitel}}{{#if showStory}}a{{else}}b{{/if}}{{featureSettings.language}}{{#unless firstName}}c{{/unless}}";
    expect([...themeTokensOf(html)]).not.toContain("else");
    expect(unknownThemeTokens(html, data)).toEqual(["firstName", "storyTitel"]);
  });

  it("setiap master di repositori hanya memakai token dari composer jenis acaranya dan punya deklarasi slot media", async () => {
    const problems: string[] = [];
    let checked = 0;
    for (const [id, entry] of Object.entries(THEME_MAP)) {
      const file = masterPathOf(entry.eventType, entry.style, id);
      if (!fs.existsSync(file)) continue;
      checked++;
      const eventType = entry.eventType.toUpperCase();
      const data = await composeInvitationData({ ...(buildDemoInvitation(id, undefined, eventType) as any), id: `demo-${id}` });
      for (const tok of unknownThemeTokens(fs.readFileSync(file, "utf8"), data)) problems.push(`${id}: {{${tok}}}`);
      if (!getCatalogMediaSlots(id)) problems.push(`${id}: tanpa deklarasi slot media`);
    }
    expect(checked).toBeGreaterThanOrEqual(81);
    expect(problems).toEqual([]);
  });
});

describe("galeri", () => {
  it("galeri wedding tanpa !important di grid dan tanpa rgba() mati", async () => {
    const html = String((await weddingData()).gallerySectionHtml);
    const gridCss = html.slice(html.indexOf("[data-lux-section=\"gallery\"] .moments-grid-10"), html.indexOf("/* LIGHTBOX MODALS UNIVERSAL */"));
    expect(gridCss).toContain("display: grid");
    expect(gridCss).not.toContain("!important");
    expect(html).not.toMatch(/rgba\(/);
  });

  it("galeri personal tanpa style inline pada grid dan foto", async () => {
    const html = String((await personalData()).gallerySectionHtml);
    expect(html).toContain('class="moment-photo-item"');
    expect(html).not.toMatch(/class="moment-photo-item"[^>]*style=/);
    expect(html).not.toMatch(/id="momentsGridContainer"[^>]*style=/);
  });

  it("teks bawaan galeri mengikuti bahasa undangan", async () => {
    const en = { featureSettings: { language: "en" } };
    expect(String((await personalData(en)).gallerySectionHtml)).toContain('data-lux-block="gallery-eyebrow">Gallery</span>');
    expect(String((await weddingData(en)).gallerySectionHtml)).toContain("VIEW ALL PHOTOS (");
    expect(String((await weddingData()).gallerySectionHtml)).toContain("LIHAT SEMUA FOTO (");
  });
});

describe("faktor skala nama di render", () => {
  it("render menyuntikkan --lux-name-fit sesuai panjang nama mode undangan, satu kali di <head>", async () => {
    const short = await render("<h1>{{firstName}}</h1>", await weddingData({ groomName: "Ali", brideName: "Sri" }));
    expect(short).toContain('<style id="lux-name-fit">:root{--lux-name-fit:1;--lux-name-fit-single:1}</style>\n</head>');
    const long = await render("<h1>{{mainName}}</h1>", await personalData({ personName: "Muhammad Rizky Pratama", personNickname: "Rizky" }));
    expect(long).toContain("--lux-name-fit:0.73;--lux-name-fit-single:1");
    expect(long.split('id="lux-name-fit"').length - 1).toBe(1);
  });
});
