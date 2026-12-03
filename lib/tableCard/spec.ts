/**
 * Template Kartu Meja QR (kartu cetak kamera tamu): bentuk data yang disimpan di `card_templates.spec`, validasinya, dan
 * 4 template bawaan. Semua ukuran relatif terhadap kanvas (lebar W, tinggi H) sehingga satu template berlaku untuk
 * A3, A4, A5, dan 4R; hanya jarak huruf yang disimpan dalam piksel cetak, sama seperti gambar kartu sebelum builder.
 */

export const CARD_SIZES = {
  A3: { name: "A3 (Standing Banner / Easel)", dimensions: "29.7 × 42.0 cm", width: 3508, height: 4961 },
  A4: { name: "A4 (Table Standee)", dimensions: "21.0 × 29.7 cm", width: 2480, height: 3508 },
  A5: { name: "A5 (Tent Card Meja Tamu)", dimensions: "14.8 × 21.0 cm", width: 1748, height: 2480 },
  "4R": { name: "4R (Mini Akrilik)", dimensions: "10.2 × 15.2 cm", width: 1200, height: 1800 },
} as const;
export type CardSize = keyof typeof CARD_SIZES;

/** "sans-serif" dan "serif" adalah huruf bawaan perangkat; sisanya font lokal di public/fonts/fonts.css. */
export const CARD_FONTS = [
  "sans-serif", "serif", "Plus Jakarta Sans", "Jost", "Cormorant Garamond", "Playfair Display", "Lora", "Cinzel",
  "Cinzel Decorative", "DM Serif Display", "Great Vibes",
] as const;
export type CardFont = (typeof CARD_FONTS)[number];

export interface CardText {
  show: boolean;
  font: CardFont;
  weight: number;
  /** × W */
  size: number;
  color: string;
  /** Piksel pada ukuran cetak. */
  letterSpacing: number;
  uppercase: boolean;
  /**
   * × H. Jarak garis dasar dari blok sebelumnya (blok yang disembunyikan tetap memakai jaraknya, jadi tata letak tidak
   * bergeser). Untuk teks bawah: jarak dari batas bawah area isi.
   */
  offset: number;
  /** Tinggi baris untuk teks yang dibungkus, × H. */
  lineHeight: number;
}

export interface CardImageLayer {
  /** URL gambar di domain sendiri (pustaka /uploads/theme-assets/ atau /assets/ornaments/), agar kanvas bisa diekspor. */
  url: string;
  /** Pusat gambar, × W dan × H. */
  x: number;
  y: number;
  /** Lebar, × W; tinggi mengikuti rasio gambar. */
  width: number;
  opacity: number;
}

export interface TableCardSpec {
  version: 1;
  background: { color: string; image: { url: string; opacity: number } | null };
  frame: { show: boolean; color: string; width: number; insetX: number; insetY: number };
  ornaments: CardImageLayer[];
  qr: { top: number; size: number; radius: number; boxColor: string; shadow: boolean; padding: number };
  texts: {
    eyebrow: CardText;
    title: CardText;
    date: CardText;
    instruction: CardText;
    footer: CardText & { text: string };
  };
}

export type CardTextKey = keyof TableCardSpec["texts"];
export const CARD_TEXT_KEYS: readonly CardTextKey[] = ["eyebrow", "title", "date", "instruction", "footer"];
export const MAX_ORNAMENTS = 6;

/**
 * Template untuk undangan yang belum memilih kartu. 4 template bawaan (warm_editorial, modern_minimalist, royal_heritage,
 * retro_polaroid) diisi migrasi `add_card_templates` dengan nilai gambar PNG sebelum builder; key-nya sama dengan nilai
 * `featureSettings.memoriesCardLayout` lama.
 */
export const DEFAULT_CARD_TEMPLATE_KEY = "warm_editorial";

type Result = { ok: true; value: TableCardSpec } | { ok: false; error: string };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const HEX = /^#[0-9a-f]{6}$/i;
/** Gambar hanya dari domain sendiri: kanvas dari gambar domain lain tidak bisa diunduh sebagai PNG. */
const IMAGE_URL = /^\/(uploads\/theme-assets|assets\/ornaments)\/[A-Za-z0-9_./-]+\.(webp|png|jpe?g)$/i;

function num(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) throw new Error(`${field} harus angka ${min}–${max}.`);
  return value;
}
function color(value: unknown, field: string): string {
  if (typeof value !== "string" || !HEX.test(value)) throw new Error(`${field} harus warna #rrggbb.`);
  return value.toLowerCase();
}
function bool(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") throw new Error(`${field} harus ya/tidak.`);
  return value;
}
function imageUrl(value: unknown, field: string): string {
  if (typeof value !== "string" || !IMAGE_URL.test(value) || value.includes("..")) {
    throw new Error(`${field} harus gambar dari pustaka aset (/uploads/theme-assets/ atau /assets/ornaments/).`);
  }
  return value;
}

const TEXT_LABELS: Record<CardTextKey, string> = { eyebrow: "Teks atas", title: "Judul", date: "Tanggal", instruction: "Petunjuk", footer: "Teks bawah" };

function cardText(value: unknown, key: CardTextKey): CardText {
  const label = TEXT_LABELS[key];
  if (!isObject(value)) throw new Error(`${label} tidak valid.`);
  if (!CARD_FONTS.includes(value.font as CardFont)) throw new Error(`${label}: font tidak dikenal.`);
  const weight = num(value.weight, `${label} ketebalan`, 300, 800);
  if (weight % 100 !== 0) throw new Error(`${label}: ketebalan harus kelipatan 100.`);
  return {
    show: bool(value.show, `${label} tampil`),
    font: value.font as CardFont,
    weight,
    size: num(value.size, `${label} ukuran`, 0.01, 0.12),
    color: color(value.color, `${label} warna`),
    letterSpacing: num(value.letterSpacing, `${label} jarak huruf`, 0, 40),
    uppercase: bool(value.uppercase, `${label} huruf besar`),
    offset: num(value.offset, `${label} jarak`, 0, 0.3),
    lineHeight: num(value.lineHeight, `${label} tinggi baris`, 0.01, 0.12),
  };
}

export function parseTableCardSpec(input: unknown): Result {
  try {
    if (!isObject(input) || input.version !== 1) throw new Error("Spesifikasi kartu tidak valid.");
    const bg = isObject(input.background) ? input.background : {};
    const bgImage = bg.image === null || bg.image === undefined ? null : isObject(bg.image)
      ? { url: imageUrl(bg.image.url, "Gambar latar"), opacity: num(bg.image.opacity, "Transparansi gambar latar", 0, 1) }
      : (() => { throw new Error("Gambar latar tidak valid."); })();
    const frame = isObject(input.frame) ? input.frame : {};
    const qr = isObject(input.qr) ? input.qr : {};
    if (!Array.isArray(input.ornaments) || input.ornaments.length > MAX_ORNAMENTS) throw new Error(`Ornamen maksimal ${MAX_ORNAMENTS}.`);
    const texts = isObject(input.texts) ? input.texts : {};
    const footer = isObject(texts.footer) ? texts.footer : {};
    const footerText = typeof footer.text === "string" ? footer.text.trim() : "";
    if (footerText.length > 60) throw new Error("Teks bawah maksimal 60 karakter.");

    return {
      ok: true,
      value: {
        version: 1,
        background: { color: color(bg.color, "Warna latar"), image: bgImage },
        frame: {
          show: bool(frame.show, "Garis tepi tampil"),
          color: color(frame.color, "Warna garis tepi"),
          width: num(frame.width, "Tebal garis tepi", 0.001, 0.03),
          insetX: num(frame.insetX, "Jarak garis tepi kiri-kanan", 0, 0.2),
          insetY: num(frame.insetY, "Jarak garis tepi atas-bawah", 0, 0.2),
        },
        ornaments: input.ornaments.map((o, i) => {
          if (!isObject(o)) throw new Error(`Ornamen ${i + 1} tidak valid.`);
          return {
            url: imageUrl(o.url, `Ornamen ${i + 1}`),
            x: num(o.x, `Ornamen ${i + 1} posisi X`, -0.5, 1.5),
            y: num(o.y, `Ornamen ${i + 1} posisi Y`, -0.5, 1.5),
            width: num(o.width, `Ornamen ${i + 1} lebar`, 0.02, 2),
            opacity: num(o.opacity, `Ornamen ${i + 1} transparansi`, 0, 1),
          };
        }),
        qr: {
          top: num(qr.top, "Posisi QR", 0, 0.5),
          size: num(qr.size, "Ukuran QR", 0.3, 1),
          radius: num(qr.radius, "Sudut kotak QR", 0, 0.3),
          boxColor: color(qr.boxColor, "Warna kotak QR"),
          shadow: bool(qr.shadow, "Bayangan kotak QR"),
          padding: num(qr.padding, "Jarak QR ke tepi kotak", 0.04, 0.2),
        },
        texts: {
          eyebrow: cardText(texts.eyebrow, "eyebrow"),
          title: cardText(texts.title, "title"),
          date: cardText(texts.date, "date"),
          instruction: cardText(texts.instruction, "instruction"),
          footer: { ...cardText(texts.footer, "footer"), text: footerText },
        },
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** URL gambar yang dipakai template, untuk dimuat sebelum menggambar. */
export function cardImageUrls(spec: TableCardSpec): string[] {
  return [...new Set([spec.background.image?.url, ...spec.ornaments.map((o) => o.url)].filter((u): u is string => !!u))];
}
