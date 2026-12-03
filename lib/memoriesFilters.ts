/**
 * Satu-satunya daftar filter kamera tamu: dipakai dasbor Momen (pilihan klien), kamera (`DisposableCameraViewfinder`),
 * dan validasi server (`lib/featureSettings.ts`). Nama preset sengaja tanpa merek film; karakternya terinspirasi stok
 * film analog (lihat `desc`). Olah foto ada di `lib/filmLook.ts`.
 */

/** Warna RGB 0–255 dan kekuatan 0–1. */
export type Tint = readonly [r: number, g: number, b: number, strength: number];

export interface FilmLook {
  /** Rantai fungsi filter CSS (lib/cssColorFilter.ts); juga dipakai pratinjau layar bidik. */
  color: string;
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
    id: "potret_hangat", name: "Potret Hangat", subName: "Portrait 400", desc: "Hangat lembut, warna kulit natural; nuansa film potret", badge: "Potret",
    color: "contrast(1.02) saturate(0.95) sepia(0.12) brightness(1.05)",
    shadowTint: [80, 70, 90, 0.08], highlightTint: [255, 205, 160, 0.18], fade: 0.04, grain: 0.02, vignette: 0.2,
  },
  {
    id: "kenangan_emas", name: "Kenangan Emas", subName: "Gold 200", desc: "Kuning keemasan dan nostalgia; nuansa film konsumen klasik", badge: "Nostalgia",
    color: "contrast(1.1) saturate(1.2) sepia(0.3) brightness(1.02)",
    shadowTint: [110, 70, 30, 0.12], highlightTint: [255, 190, 90, 0.22], fade: 0.05, grain: 0.04, vignette: 0.3,
  },
  {
    id: "lanskap_pekat", name: "Lanskap Pekat", subName: "Vivid 100", desc: "Warna pekat dan tajam untuk dekorasi dan outdoor; nuansa film slide", badge: "Pekat",
    color: "contrast(1.18) saturate(1.45) brightness(1.0)", grain: 0.015, vignette: 0.25,
  },
  {
    id: "hijau_sejuk", name: "Hijau Sejuk", subName: "Green 400", desc: "Hijau dan cyan sejuk, bayangan kehijauan; cocok untuk garden party", badge: "Sejuk",
    color: "contrast(1.06) saturate(0.95) hue-rotate(-12deg) brightness(1.02)",
    shadowTint: [20, 120, 100, 0.22], highlightTint: [225, 245, 230, 0.1], fade: 0.04, grain: 0.03, vignette: 0.25,
  },
  {
    id: "pastel_lembut", name: "Pastel Lembut", subName: "Airy 400", desc: "Terang, lapang, kontras rendah; cocok untuk acara pagi", badge: "Pastel",
    color: "contrast(0.9) saturate(0.85) brightness(1.08)",
    shadowTint: [150, 190, 200, 0.1], highlightTint: [240, 230, 255, 0.06], fade: 0.08, grain: 0.02, vignette: 0.12,
  },
  {
    id: "chrome_tenang", name: "Chrome Tenang", subName: "Muted Chrome", desc: "Warna diredam, bayangan tegas; kesan editorial", badge: "Editorial",
    color: "contrast(1.12) saturate(0.72) brightness(0.98)",
    shadowTint: [30, 50, 70, 0.16], highlightTint: [240, 225, 200, 0.05], fade: 0.02, grain: 0.025, vignette: 0.3,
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
