/**
 * Template Layar Sapa TV (`/welcome`, `card_templates` kind WELCOME): bentuk data, validasi, dan template bawaan untuk
 * undangan yang belum memilih. Template bawaan `stage_dark` diisi migrasi `add_welcome_templates` dengan nilai tampilan
 * sebelum builder.
 */
import { CARD_FONTS, type CardFont } from "@/lib/tableCard/spec";
import { parseFeatureVideoSpec, resolveClientFeatureVideo, type FeatureVideoSpec } from "@/lib/featureVideo";

export type { FeatureVideoSpec };

export const DEFAULT_WELCOME_TEMPLATE_KEY = "stage_dark";

export const WELCOME_BG_ANIMATIONS = ["none", "mist", "gold_dust"] as const;
export type WelcomeBgAnimation = (typeof WELCOME_BG_ANIMATIONS)[number];

export const WELCOME_STRUCTURES = ["classic_stage", "split_editorial", "minimal_cinema"] as const;
export type WelcomeStructure = (typeof WELCOME_STRUCTURES)[number];
export const WELCOME_STRUCTURE_LABELS: Record<WelcomeStructure, string> = {
  classic_stage: "Panggung klasik (tengah)",
  split_editorial: "Belah dua editorial (kiri acara · kanan tamu)",
  minimal_cinema: "Sinema bersih (transparan penuh)",
};

export const WELCOME_VERTICAL_ALIGNS = ["top", "center", "bottom"] as const;
export type WelcomeVerticalAlign = (typeof WELCOME_VERTICAL_ALIGNS)[number];

export const WELCOME_TEXT_ALIGNS = ["left", "center", "right"] as const;
export type WelcomeTextAlign = (typeof WELCOME_TEXT_ALIGNS)[number];

export interface WelcomeLayoutSpec {
  verticalAlign: WelcomeVerticalAlign;
  textAlign: WelcomeTextAlign;
  /** Skala ukuran nama tamu & nama acara (0,8–1,35). */
  headingScale: number;
  /** Kepekatan kartu panel sorotan & kotak angka (0,2–1). */
  panelOpacity: number;
  /** Geser vertikal halus panggung utama dalam batas aman (-40 s.d. 40 px). */
  offsetY: number;
}

export const DEFAULT_WELCOME_LAYOUT: WelcomeLayoutSpec = {
  verticalAlign: "center",
  textAlign: "center",
  headingScale: 1,
  panelOpacity: 0.9,
  offsetY: 0,
};

export interface WelcomeSpec {
  version: 1;
  /** Struktur tata letak panggung Layar Sapa TV (`"classic_stage"` bawaan). */
  structure?: WelcomeStructure;
  colors: {
    /** Latar layar. */
    background: string;
    /** Kartu, tombol, dan kotak angka. */
    panel: string;
    /** Garis tepi panel. */
    border: string;
    /** Label, nomor meja, jam, inisial. */
    accent: string;
    /** Nama tamu dan nama acara. */
    heading: string;
    /** Cahaya latar atas dan bingkai sorotan. */
    glow: string;
    /** Cahaya latar bawah. */
    glowDeep: string;
  };
  /** Kosong = font serif bawaan. */
  headingFont: CardFont | "";
  texts: {
    headerLabel: string;
    spotlightLabel: string;
    seatLabel: string;
    idleGreeting: string;
    idleInstruction: string;
    recentLabel: string;
  };
  behavior: {
    /** Lama nama tamu tampil besar setelah check-in. */
    spotlightSeconds: number;
    showCounter: boolean;
    showClock: boolean;
    showRecent: boolean;
    recentCount: number;
    /** Nada sapa aktif saat layar dibuka (peramban bisa menahan suara sampai layar disentuh sekali). */
    chimeOnStart: boolean;
    /** Animasi latar belakang layar TV: bawaan mati ("none"). */
    bgAnimation?: WelcomeBgAnimation;
    /** Kilau cahaya singkat saat nama tamu muncul di sorotan: bawaan mati (false). */
    arrivalShimmer?: boolean;
  };
  backgroundImage: { url: string; opacity: number } | null;
  /** Video latar pendek (maks 15 dtk, tanpa suara, loop mulus + 720p ponsel + poster). */
  backgroundVideo?: FeatureVideoSpec | null;
  /** Pengaturan posisi & proporsi panggung utama dalam batas aman. */
  layout?: WelcomeLayoutSpec;
  /** Pakai foto sampul undangan sebagai latar (di atas gambar latar template). */
  useCoverPhoto: boolean;
}

type Result = { ok: true; value: WelcomeSpec } | { ok: false; error: string };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const HEX = /^#[0-9a-f]{6}$/i;
const IMAGE_URL = /^\/(uploads\/theme-assets|assets\/ornaments)\/[A-Za-z0-9_./-]+\.(webp|png|jpe?g)$/i;

function num(value: unknown, field: string, min: number, max: number, integer = false): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new Error(`${field} harus angka ${min}–${max}${integer ? " (bulat)" : ""}.`);
  }
  return value;
}
function bool(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") throw new Error(`${field} harus ya/tidak.`);
  return value;
}
function text(value: unknown, field: string, max: number, required = false): string {
  if (typeof value !== "string") throw new Error(`${field} harus teks.`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new Error(`${field} wajib diisi.`);
  if (trimmed.length > max) throw new Error(`${field} maksimal ${max} karakter.`);
  return trimmed;
}

const COLOR_LABELS: Record<keyof WelcomeSpec["colors"], string> = {
  background: "Warna latar", panel: "Warna panel", border: "Warna garis", accent: "Warna aksen",
  heading: "Warna nama", glow: "Warna cahaya atas", glowDeep: "Warna cahaya bawah",
};

export function parseWelcomeSpec(input: unknown): Result {
  try {
    if (!isObject(input) || input.version !== 1) throw new Error("Spesifikasi layar sapa tidak valid.");
    const colors = isObject(input.colors) ? input.colors : {};
    const texts = isObject(input.texts) ? input.texts : {};
    const behavior = isObject(input.behavior) ? input.behavior : {};
    if (input.headingFont !== "" && !CARD_FONTS.includes(input.headingFont as CardFont)) throw new Error("Font nama tidak dikenal.");
    let backgroundImage: WelcomeSpec["backgroundImage"] = null;
    if (input.backgroundImage !== null && input.backgroundImage !== undefined) {
      if (!isObject(input.backgroundImage)) throw new Error("Gambar latar tidak valid.");
      const url = input.backgroundImage.url;
      if (typeof url !== "string" || !IMAGE_URL.test(url) || url.includes("..")) {
        throw new Error("Gambar latar harus dari pustaka aset (/uploads/theme-assets/ atau /assets/ornaments/).");
      }
      backgroundImage = { url, opacity: num(input.backgroundImage.opacity, "Kekuatan gambar latar", 0, 1) };
    }
    const backgroundVideo = parseFeatureVideoSpec(input.backgroundVideo, 0.35);
    const rawStructure = input.structure ?? "classic_stage";
    if (typeof rawStructure !== "string" || !WELCOME_STRUCTURES.includes(rawStructure as WelcomeStructure)) {
      throw new Error("Struktur layar sapa tidak dikenal.");
    }
    let layout: WelcomeLayoutSpec = { ...DEFAULT_WELCOME_LAYOUT };
    if (input.layout !== undefined && input.layout !== null) {
      if (!isObject(input.layout)) throw new Error("Pengaturan posisi layar sapa tidak valid.");
      const va = input.layout.verticalAlign ?? DEFAULT_WELCOME_LAYOUT.verticalAlign;
      if (!WELCOME_VERTICAL_ALIGNS.includes(va as WelcomeVerticalAlign)) {
        throw new Error("Posisi vertikal layar sapa tidak dikenal.");
      }
      const ta = input.layout.textAlign ?? DEFAULT_WELCOME_LAYOUT.textAlign;
      if (!WELCOME_TEXT_ALIGNS.includes(ta as WelcomeTextAlign)) {
        throw new Error("Perataan teks layar sapa tidak dikenal.");
      }
      layout = {
        verticalAlign: va as WelcomeVerticalAlign,
        textAlign: ta as WelcomeTextAlign,
        headingScale:
          input.layout.headingScale === undefined
            ? DEFAULT_WELCOME_LAYOUT.headingScale
            : num(input.layout.headingScale, "Ukuran nama", 0.8, 1.35),
        panelOpacity:
          input.layout.panelOpacity === undefined
            ? DEFAULT_WELCOME_LAYOUT.panelOpacity
            : num(input.layout.panelOpacity, "Kepekatan panel", 0.2, 1),
        offsetY:
          input.layout.offsetY === undefined
            ? DEFAULT_WELCOME_LAYOUT.offsetY
            : num(input.layout.offsetY, "Geser vertikal", -40, 40),
      };
    }
    return {
      ok: true,
      value: {
        version: 1,
        structure: rawStructure as WelcomeStructure,
        colors: Object.fromEntries(
          (Object.keys(COLOR_LABELS) as Array<keyof WelcomeSpec["colors"]>).map((k) => {
            const v = colors[k];
            if (typeof v !== "string" || !HEX.test(v)) throw new Error(`${COLOR_LABELS[k]} harus warna #rrggbb.`);
            return [k, v.toLowerCase()];
          }),
        ) as WelcomeSpec["colors"],
        headingFont: input.headingFont as CardFont | "",
        texts: {
          headerLabel: text(texts.headerLabel, "Label atas", 40),
          spotlightLabel: text(texts.spotlightLabel, "Label sapaan", 40, true),
          seatLabel: text(texts.seatLabel, "Label tempat duduk", 40),
          idleGreeting: text(texts.idleGreeting, "Sapaan saat menunggu", 60),
          idleInstruction: text(texts.idleInstruction, "Petunjuk saat menunggu", 200),
          recentLabel: text(texts.recentLabel, "Label kehadiran terbaru", 40),
        },
        behavior: {
          spotlightSeconds: num(behavior.spotlightSeconds, "Lama nama tamu tampil", 3, 30, true),
          showCounter: bool(behavior.showCounter, "Tampilkan jumlah hadir"),
          showClock: bool(behavior.showClock, "Tampilkan jam"),
          showRecent: bool(behavior.showRecent, "Tampilkan kehadiran terbaru"),
          recentCount: num(behavior.recentCount, "Jumlah kehadiran terbaru", 1, 10, true),
          chimeOnStart: bool(behavior.chimeOnStart, "Nada sapa saat dibuka"),
          bgAnimation: (() => {
            if (behavior.bgAnimation === undefined || behavior.bgAnimation === null) return "none" as WelcomeBgAnimation;
            if (typeof behavior.bgAnimation !== "string" || !WELCOME_BG_ANIMATIONS.includes(behavior.bgAnimation as WelcomeBgAnimation)) {
              throw new Error("Animasi latar tidak dikenal.");
            }
            return behavior.bgAnimation as WelcomeBgAnimation;
          })(),
          arrivalShimmer:
            behavior.arrivalShimmer === undefined || behavior.arrivalShimmer === null
              ? false
              : bool(behavior.arrivalShimmer, "Kilau kedatangan tamu"),
        },
        backgroundImage,
        backgroundVideo,
        layout,
        useCoverPhoto: bool(input.useCoverPhoto, "Pakai foto sampul undangan"),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export interface WelcomeClientOverrides {
  greetingText?: string | null;
  bgPhoto?: string | null;
  bgVideo?: string | null;
  bgVideoMobile?: string | null;
  bgPoster?: string | null;
  bgAnimation?: WelcomeBgAnimation | null;
  arrivalShimmer?: boolean | null;
}

/**
 * Menerapkan penyesuaian klien (teks sapaan, foto/video latar, animasi latar, & kilau kedatangan) di atas template Layar Sapa TV.
 * Urutan latar: video klien > foto klien > video template > foto sampul/gambar template.
 */
export function applyWelcomeOverrides(
  spec: WelcomeSpec,
  overrides?: WelcomeClientOverrides | null,
): { spec: WelcomeSpec; customBgUrl: string | null; resolvedVideo: FeatureVideoSpec | null } {
  const cleanGreeting = typeof overrides?.greetingText === "string" ? overrides.greetingText.trim().slice(0, 60) : "";
  const cleanBg = typeof overrides?.bgPhoto === "string" && overrides.bgPhoto.trim() ? overrides.bgPhoto.trim() : null;
  const videoOpacity = spec.backgroundVideo?.opacity ?? spec.backgroundImage?.opacity ?? 0.35;
  const clientVideo = resolveClientFeatureVideo(
    overrides?.bgVideo,
    overrides?.bgVideoMobile,
    overrides?.bgPoster,
    videoOpacity,
  );
  const resolvedVideo: FeatureVideoSpec | null = clientVideo ?? (cleanBg ? null : spec.backgroundVideo ?? null);
  const nextAnim: WelcomeBgAnimation =
    overrides?.bgAnimation && WELCOME_BG_ANIMATIONS.includes(overrides.bgAnimation)
      ? overrides.bgAnimation
      : spec.behavior.bgAnimation ?? "none";
  const nextShimmer: boolean =
    typeof overrides?.arrivalShimmer === "boolean"
      ? overrides.arrivalShimmer
      : spec.behavior.arrivalShimmer ?? false;

  return {
    spec: {
      ...spec,
      texts: cleanGreeting ? { ...spec.texts, idleGreeting: cleanGreeting } : spec.texts,
      behavior: {
        ...spec.behavior,
        bgAnimation: nextAnim,
        arrivalShimmer: nextShimmer,
      },
      backgroundVideo: resolvedVideo,
    },
    customBgUrl: cleanBg,
    resolvedVideo,
  };
}
