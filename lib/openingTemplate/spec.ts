/**
 * Template Layar Pembuka kamera tamu (`card_templates` dengan kind OPENING): bentuk data, validasi, dan aturan yang dipakai
 * halaman kamera, galeri, studio klien, dan builder admin. Struktur menentukan tata letak dan gaya kamera; warna, teks,
 * font judul, foto, gambar latar, dan palet kamera/galeri diatur per template. 3 template bawaan diisi migrasi
 * `add_opening_templates` dengan nilai tampilan sebelum builder; key-nya sama dengan `featureSettings.memoriesOpeningLayout`.
 */
import { CARD_FONTS, type CardFont } from "@/lib/tableCard/spec";
import { parseFeatureVideoSpec, resolveClientFeatureVideo, type FeatureVideoSpec } from "@/lib/featureVideo";

export type { FeatureVideoSpec };

export const OPENING_STRUCTURES = ["photo_card", "full_bleed", "polaroid", "arch_window", "typographic_poster"] as const;
export type OpeningStructure = (typeof OPENING_STRUCTURES)[number];
export const OPENING_STRUCTURE_LABELS: Record<OpeningStructure, string> = {
  photo_card: "Foto + judul (terang)",
  full_bleed: "Foto penuh layar (gelap)",
  polaroid: "Bingkai polaroid",
  arch_window: "Jendela lengkung (arch)",
  typographic_poster: "Poster tipografi (tanpa bingkai foto)",
};

export const OPENING_VERTICAL_ALIGNS = ["top", "center", "bottom"] as const;
export type OpeningVerticalAlign = (typeof OPENING_VERTICAL_ALIGNS)[number];

export const OPENING_TEXT_ALIGNS = ["left", "center", "right"] as const;
export type OpeningTextAlign = (typeof OPENING_TEXT_ALIGNS)[number];

export interface OpeningLayoutSpec {
  verticalAlign: OpeningVerticalAlign;
  textAlign: OpeningTextAlign;
  /** Lebar bingkai foto terhadap kolom utama (60–100%). */
  photoWidthPct: number;
  /** Skala ukuran judul nama (0,8–1,35). */
  headingScale: number;
  /** Geser vertikal halus blok utama dalam batas aman (-32 s.d. 32 px). */
  offsetY: number;
}

export const DEFAULT_OPENING_LAYOUT: OpeningLayoutSpec = {
  verticalAlign: "center",
  textAlign: "center",
  photoWidthPct: 100,
  headingScale: 1,
  offsetY: 0,
};

export const OPENING_PHOTO_ASPECTS = ["4/5", "1/1", "3/4"] as const;
export type OpeningPhotoAspect = (typeof OPENING_PHOTO_ASPECTS)[number];

export const DEFAULT_OPENING_TEMPLATE_KEY = "editorial_showcase";

/** Palet kamera (`/sharemoment`) dan galeri (`/memories`), dipasang sebagai token `--mg-*` oleh `memoriesPaletteStyle`. */
export interface OpeningGalleryPalette {
  bg: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  accent: string;
}

export interface OpeningSpec {
  version: 1;
  structure: OpeningStructure;
  colors: {
    /** Latar halaman (struktur foto penuh memakai foto sebagai latar). */
    background: string;
    /** Nama mempelai/acara. */
    heading: string;
    /** Teks di bawah nama. */
    subtitle: string;
    /** Teks kecil di atas nama dan cap tanggal. */
    accent: string;
    /** Bingkai polaroid. */
    surface: string;
    button: string;
    buttonText: string;
  };
  /** Kosong = font judul bawaan struktur. */
  headingFont: CardFont | "";
  texts: { eyebrow: string; subtitle: string; button: string; helper: string; footer: string };
  photo: { aspect: OpeningPhotoAspect; radius: number; tilt: number; sepia: number; brightness: number };
  backgroundImage: { url: string; opacity: number } | null;
  /** Video latar pendek (maks 15 dtk, tanpa suara, loop mulus + 720p ponsel + poster). */
  backgroundVideo?: FeatureVideoSpec | null;
  /** Tata letak & posisi aman blok utama (bawaan terpusat penuh). */
  layout?: OpeningLayoutSpec;
  gallery: OpeningGalleryPalette;
}

type Result = { ok: true; value: OpeningSpec } | { ok: false; error: string };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const HEX = /^#[0-9a-f]{6}$/i;
const IMAGE_URL = /^\/(uploads\/theme-assets|assets\/ornaments)\/[A-Za-z0-9_./-]+\.(webp|png|jpe?g)$/i;

function num(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) throw new Error(`${field} harus angka ${min}–${max}.`);
  return value;
}
function color(value: unknown, field: string): string {
  if (typeof value !== "string" || !HEX.test(value)) throw new Error(`${field} harus warna #rrggbb.`);
  return value.toLowerCase();
}
function text(value: unknown, field: string, max: number): string {
  if (typeof value !== "string") throw new Error(`${field} harus teks.`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new Error(`${field} maksimal ${max} karakter.`);
  return trimmed;
}

const COLOR_LABELS: Record<keyof OpeningSpec["colors"], string> = {
  background: "Warna latar", heading: "Warna judul", subtitle: "Warna subjudul", accent: "Warna aksen",
  surface: "Warna bingkai", button: "Warna tombol", buttonText: "Warna teks tombol",
};
const GALLERY_LABELS: Record<keyof OpeningGalleryPalette, string> = {
  bg: "Galeri latar", surface: "Galeri kartu", surfaceMuted: "Galeri kartu redup", border: "Galeri garis",
  text: "Galeri teks", textMuted: "Galeri teks redup", textSubtle: "Galeri teks samar", accent: "Galeri aksen",
};

export function parseOpeningSpec(input: unknown): Result {
  try {
    if (!isObject(input) || input.version !== 1) throw new Error("Spesifikasi layar pembuka tidak valid.");
    if (!OPENING_STRUCTURES.includes(input.structure as OpeningStructure)) throw new Error("Struktur layar pembuka tidak dikenal.");
    const colors = isObject(input.colors) ? input.colors : {};
    const texts = isObject(input.texts) ? input.texts : {};
    const photo = isObject(input.photo) ? input.photo : {};
    const gallery = isObject(input.gallery) ? input.gallery : {};
    if (input.headingFont !== "" && !CARD_FONTS.includes(input.headingFont as CardFont)) throw new Error("Font judul tidak dikenal.");
    if (!OPENING_PHOTO_ASPECTS.includes(photo.aspect as OpeningPhotoAspect)) throw new Error("Rasio foto harus 4/5, 1/1, atau 3/4.");
    let backgroundImage: OpeningSpec["backgroundImage"] = null;
    if (input.backgroundImage !== null && input.backgroundImage !== undefined) {
      if (!isObject(input.backgroundImage)) throw new Error("Gambar latar tidak valid.");
      const url = input.backgroundImage.url;
      if (typeof url !== "string" || !IMAGE_URL.test(url) || url.includes("..")) {
        throw new Error("Gambar latar harus dari pustaka aset (/uploads/theme-assets/ atau /assets/ornaments/).");
      }
      backgroundImage = { url, opacity: num(input.backgroundImage.opacity, "Transparansi gambar latar", 0, 1) };
    }
    const backgroundVideo = parseFeatureVideoSpec(input.backgroundVideo, input.structure === "full_bleed" ? 1 : 0.35);
    let layout: OpeningLayoutSpec = { ...DEFAULT_OPENING_LAYOUT };
    if (input.layout !== undefined && input.layout !== null) {
      if (!isObject(input.layout)) throw new Error("Pengaturan posisi layar pembuka tidak valid.");
      const va = input.layout.verticalAlign ?? DEFAULT_OPENING_LAYOUT.verticalAlign;
      if (!OPENING_VERTICAL_ALIGNS.includes(va as OpeningVerticalAlign)) {
        throw new Error("Posisi vertikal layar pembuka tidak dikenal.");
      }
      const ta = input.layout.textAlign ?? DEFAULT_OPENING_LAYOUT.textAlign;
      if (!OPENING_TEXT_ALIGNS.includes(ta as OpeningTextAlign)) {
        throw new Error("Perataan teks layar pembuka tidak dikenal.");
      }
      layout = {
        verticalAlign: va as OpeningVerticalAlign,
        textAlign: ta as OpeningTextAlign,
        photoWidthPct:
          input.layout.photoWidthPct === undefined
            ? DEFAULT_OPENING_LAYOUT.photoWidthPct
            : num(input.layout.photoWidthPct, "Lebar bingkai foto", 60, 100),
        headingScale:
          input.layout.headingScale === undefined
            ? DEFAULT_OPENING_LAYOUT.headingScale
            : num(input.layout.headingScale, "Ukuran judul", 0.8, 1.35),
        offsetY:
          input.layout.offsetY === undefined
            ? DEFAULT_OPENING_LAYOUT.offsetY
            : num(input.layout.offsetY, "Geser vertikal", -32, 32),
      };
    }
    return {
      ok: true,
      value: {
        version: 1,
        structure: input.structure as OpeningStructure,
        colors: Object.fromEntries(
          (Object.keys(COLOR_LABELS) as Array<keyof OpeningSpec["colors"]>).map((k) => [k, color(colors[k], COLOR_LABELS[k])]),
        ) as OpeningSpec["colors"],
        headingFont: input.headingFont as CardFont | "",
        texts: {
          eyebrow: text(texts.eyebrow, "Teks atas", 60),
          subtitle: text(texts.subtitle, "Subjudul", 60),
          button: text(texts.button, "Teks tombol", 40) || (() => { throw new Error("Teks tombol wajib diisi."); })(),
          helper: text(texts.helper, "Teks petunjuk", 160),
          footer: text(texts.footer, "Teks bawah", 40),
        },
        photo: {
          aspect: photo.aspect as OpeningPhotoAspect,
          radius: num(photo.radius, "Sudut foto", 0, 48),
          tilt: num(photo.tilt, "Kemiringan foto", -6, 6),
          sepia: num(photo.sepia, "Sepia foto", 0, 1),
          brightness: num(photo.brightness, "Kecerahan foto", 0.3, 1.2),
        },
        backgroundImage,
        backgroundVideo,
        layout,
        gallery: Object.fromEntries(
          (Object.keys(GALLERY_LABELS) as Array<keyof OpeningGalleryPalette>).map((k) => [k, color(gallery[k], GALLERY_LABELS[k])]),
        ) as unknown as OpeningGalleryPalette,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export interface OpeningClientOverrides {
  bgPhoto?: string | null;
  bgVideo?: string | null;
  bgVideoMobile?: string | null;
  bgPoster?: string | null;
}

/**
 * Menerapkan video latar kustom klien di atas `OpeningSpec`.
 * Urutan prioritas: video klien > (pada struktur `full_bleed`, foto sampul kustom klien mematikan video bawaan template) > video template.
 */
export function applyOpeningOverrides(
  spec: OpeningSpec,
  overrides?: OpeningClientOverrides | null,
): { spec: OpeningSpec; resolvedVideo: FeatureVideoSpec | null } {
  const defaultOpacity = spec.backgroundVideo?.opacity ?? (spec.structure === "full_bleed" ? 1 : 0.35);
  const clientVideo = resolveClientFeatureVideo(
    overrides?.bgVideo,
    overrides?.bgVideoMobile,
    overrides?.bgPoster,
    defaultOpacity,
  );
  const hasCustomCoverPhoto = typeof overrides?.bgPhoto === "string" && Boolean(overrides.bgPhoto.trim());
  const resolvedVideo: FeatureVideoSpec | null =
    clientVideo ?? (spec.structure === "full_bleed" && hasCustomCoverPhoto ? null : spec.backgroundVideo ?? null);

  return {
    spec: {
      ...spec,
      backgroundVideo: resolvedVideo,
    },
    resolvedVideo,
  };
}

/** Menentukan apakah palet galeri/kamera bertema gelap untuk kontras teks layar bidik. */
export function isDarkOpeningSpec(spec: OpeningSpec): boolean {
  if (spec.structure === "full_bleed") return true;
  const hex = spec.gallery?.bg || "";
  if (!HEX.test(hex)) return false;
  const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
  const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
  const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35;
}
