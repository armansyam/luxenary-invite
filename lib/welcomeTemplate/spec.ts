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

export interface WelcomeSpec {
  version: 1;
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
    return {
      ok: true,
      value: {
        version: 1,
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
