/**
 * Satu-satunya daftar filter kamera tamu: dipakai dasbor Momen (pilihan klien), kamera (`DisposableCameraViewfinder`),
 * dan validasi server (`lib/featureSettings.ts`). Nama preset sengaja tanpa merek film; karakternya terinspirasi stok
 * film analog (lihat `desc`). Olah foto ada di `lib/filmLook.ts`.
 */

/** Warna RGB 0–255 dan kekuatan 0–1. */
export type Tint = readonly [r: number, g: number, b: number, strength: number];

/** Titik kurva nada [masuk, keluar], 0–255, urut menurut nilai masuk. */
export type CurvePoints = ReadonlyArray<readonly [input: number, output: number]>;

export type HslBand = "red" | "yellow" | "green" | "cyan" | "blue" | "magenta";

/** Penyesuaian satu rentang warna, seperti panel HSL Lightroom. */
export interface HslAdjust {
  /** Geser hue dalam derajat, mis. -15 menggeser hijau ke arah toska. */
  hue?: number;
  /** -1–1: tambah/kurangi saturasi relatif. */
  sat?: number;
  /** -1–1: terang/gelapkan warna ini (tidak menyentuh abu-abu). */
  light?: number;
}

export interface FilmLook {
  /** Rantai fungsi filter CSS (lib/cssColorFilter.ts); juga dipakai pratinjau layar bidik. */
  color: string;
  /** Penyesuaian per rentang warna; inti karakter stok film (mis. hijau toska ala film Jepang). */
  hsl?: Partial<Record<HslBand, HslAdjust>>;
  /** Kurva nada utama dan per kanal; kanal sendiri menghasilkan bayangan/sorotan berwarna. */
  curves?: { all?: CurvePoints; r?: CurvePoints; g?: CurvePoints; b?: CurvePoints };
  /** Warna yang diberikan ke bagian gelap foto. */
  shadowTint?: Tint;
  /** Warna yang diberikan ke bagian terang foto. */
  highlightTint?: Tint;
  /** 0–0.15: hitam diangkat seperti cetakan film. */
  fade?: number;
  /** 0–0.08: kekuatan grain monokrom. */
  grain?: number;
  /** 0–0.6: kegelapan tepi foto. */
  vignette: number;
}

export interface MemoriesFilterPreset extends FilmLook {
  id: string;
  name: string;
  subName: string;
  desc: string;
  badge: string;
}

export const MEMORIES_FILTERS: readonly MemoriesFilterPreset[] = [
  {
    id: "aura_90s", name: "Aura '90s", subName: "Vintage Warm", desc: "Hangat, kulit merona, golden hour", badge: "Populer",
    color: "contrast(1.15) saturate(1.2) sepia(0.18) brightness(0.97)", vignette: 0.35,
  },
  {
    id: "heritage_romance", name: "Heritage Romance", subName: "Classic Sepia", desc: "Sepia pudar, champagne lembut, romantis klasik", badge: "Klasik",
    color: "sepia(0.38) contrast(1.08) brightness(0.94) saturate(1.1)", highlightTint: [245, 230, 203, 0.12], vignette: 0.45,
  },
  {
    id: "botanical_mist", name: "Botanical Mist", subName: "Earthy Soft", desc: "Pastel green teduh, cocok untuk pesta outdoor/garden", badge: "Garden",
    color: "contrast(1.08) saturate(0.95) hue-rotate(10deg) brightness(1.02)", vignette: 0.25,
  },
  {
    id: "cinema_noir", name: "Cinema Noir", subName: "Moody B&W", desc: "Monokrom kontras tegas, mewah & dramatis", badge: "Monokrom",
    color: "grayscale(1) contrast(1.3) brightness(0.92)", vignette: 0.5,
  },
  {
    id: "pure_daylight", name: "Pure Daylight", subName: "True Natural", desc: "Warna asli alami tanpa distorsi, jernih & presisi", badge: "Natural",
    color: "contrast(1.05) saturate(1.05) brightness(1.0)", vignette: 0.15,
  },
  {
    id: "potret_hangat", name: "Potret Hangat", subName: "Portrait 400", desc: "Kulit hangat natural, hijau zaitun lembut, kontras halus; nuansa film potret Amerika", badge: "Potret",
    color: "saturate(0.95) sepia(0.06) brightness(1.04)",
    hsl: { red: { hue: 4, sat: -0.05 }, yellow: { hue: -4, sat: -0.05, light: 0.05 }, green: { hue: 8, sat: -0.2 }, blue: { sat: -0.15 } },
    curves: { all: [[0, 12], [64, 66], [128, 132], [192, 198], [255, 250]], b: [[0, 0], [128, 122], [255, 245]] },
    highlightTint: [255, 214, 175, 0.12], grain: 0.02, vignette: 0.18,
  },
  {
    id: "kenangan_emas", name: "Kenangan Emas", subName: "Gold 200", desc: "Kuning keemasan dan merah hangat; nuansa film konsumen Amerika era 90-an", badge: "Nostalgia",
    color: "contrast(1.08) saturate(1.15) sepia(0.18) brightness(1.02)",
    hsl: { yellow: { sat: 0.2, light: 0.05 }, red: { sat: 0.1 }, green: { hue: 10, sat: -0.1 }, blue: { sat: -0.2 } },
    curves: { b: [[0, 10], [128, 118], [255, 225]] },
    highlightTint: [255, 195, 100, 0.12], fade: 0.04, grain: 0.04, vignette: 0.3,
  },
  {
    id: "lanskap_pekat", name: "Lanskap Pekat", subName: "Vivid 100", desc: "Warna pekat, langit biru dalam, hijau segar; nuansa film slide", badge: "Pekat",
    color: "contrast(1.1) saturate(1.3)",
    hsl: { blue: { sat: 0.15, light: -0.15 }, green: { hue: -5, sat: 0.15 }, red: { sat: 0.1 } },
    curves: { all: [[0, 0], [64, 56], [192, 202], [255, 255]] },
    grain: 0.015, vignette: 0.25,
  },
  {
    id: "negatif_klasik", name: "Negatif Klasik", subName: "Negative 400", desc: "Bayangan toska, sorotan hangat, kontras tegas, hijau toska redup; nuansa film negatif Jepang", badge: "Jepang",
    color: "saturate(0.95)",
    hsl: { green: { hue: -14, sat: -0.15, light: -0.1 }, yellow: { hue: -6, sat: -0.1 }, red: { hue: 4, sat: 0.05 }, blue: { hue: -6, sat: 0.1, light: -0.1 }, cyan: { sat: 0.1 } },
    curves: {
      all: [[0, 10], [64, 52], [128, 128], [192, 205], [255, 250]],
      r: [[0, 0], [64, 58], [192, 200], [255, 255]],
      b: [[0, 12], [128, 128], [255, 240]],
    },
    fade: 0.02, grain: 0.03, vignette: 0.2,
  },
  {
    id: "hijau_sejuk", name: "Hijau Sejuk", subName: "Green 400", desc: "Hijau toska, bayangan kehijauan, kulit tetap natural; nuansa film konsumen Jepang", badge: "Jepang",
    color: "contrast(1.04) saturate(1.05)",
    hsl: { green: { hue: -16, sat: 0.1 }, yellow: { hue: -8 }, cyan: { sat: 0.1 }, red: { hue: 3 } },
    curves: { g: [[0, 8], [128, 132], [255, 250]], r: [[0, 0], [128, 124], [255, 255]] },
    shadowTint: [20, 110, 90, 0.1], fade: 0.03, grain: 0.035, vignette: 0.25,
  },
  {
    id: "pastel_lembut", name: "Pastel Lembut", subName: "Airy 400", desc: "Terang dan lapang, hijau mint, kontras rendah; nuansa film profesional Jepang", badge: "Jepang",
    color: "contrast(0.92) saturate(0.88) brightness(1.04)",
    hsl: { green: { hue: -18, sat: -0.15, light: 0.1 }, cyan: { sat: 0.05, light: 0.1 }, red: { sat: -0.1 }, yellow: { sat: -0.2, light: 0.05 } },
    curves: { all: [[0, 22], [128, 140], [255, 250]], b: [[0, 10], [255, 252]] },
    highlightTint: [240, 240, 255, 0.05], grain: 0.02, vignette: 0.1,
  },
  {
    id: "chrome_tenang", name: "Chrome Tenang", subName: "Muted Chrome", desc: "Warna diredam, hijau toska kalem, bayangan tegas; nuansa chrome Jepang, kesan editorial", badge: "Jepang",
    color: "saturate(0.82)",
    hsl: { green: { hue: -10, sat: -0.3 }, yellow: { sat: -0.25 }, red: { sat: -0.1 }, blue: { hue: -4, sat: -0.05, light: -0.15 }, cyan: { sat: -0.1 } },
    curves: { all: [[0, 0], [50, 38], [128, 124], [200, 205], [255, 250]], b: [[0, 6], [255, 245]] },
    shadowTint: [30, 50, 70, 0.08], grain: 0.025, vignette: 0.25,
  },
  {
    id: "malam_lampu", name: "Malam Lampu", subName: "Tungsten 800", desc: "Biru malam dengan lampu hangat; cocok untuk resepsi indoor", badge: "Malam",
    color: "contrast(1.12) saturate(1.0) hue-rotate(-10deg) brightness(0.96)",
    shadowTint: [20, 60, 120, 0.3], highlightTint: [255, 165, 120, 0.18], fade: 0.03, grain: 0.05, vignette: 0.4,
  },
  {
    id: "hitam_putih_lembut", name: "Hitam Putih Lembut", subName: "Soft B&W 400", desc: "Monokrom lembut dengan grain halus, kontras rendah", badge: "Monokrom",
    color: "grayscale(1) contrast(0.92) brightness(1.04)", fade: 0.06, grain: 0.05, vignette: 0.25,
  },
];

export const MEMORIES_FILTER_IDS: readonly string[] = MEMORIES_FILTERS.map((f) => f.id);

export const DEFAULT_MEMORIES_FILTER_ID = "aura_90s";

export function getMemoriesFilter(id: string | null | undefined): MemoriesFilterPreset {
  return MEMORIES_FILTERS.find((f) => f.id === id) ?? MEMORIES_FILTERS.find((f) => f.id === DEFAULT_MEMORIES_FILTER_ID)!;
}
