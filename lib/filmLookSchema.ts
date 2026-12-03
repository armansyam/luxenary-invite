/**
 * Validasi bentuk FilmLook dari admin sebelum disimpan. Nilai di luar rentang ditolak dengan pesan yang menyebut
 * kolomnya, bukan dipotong diam-diam, agar admin tahu preset tidak tersimpan seperti yang diketik.
 */
import { parseCssColorFilter } from "./cssColorFilter";
import { decodeLutData, MAX_STORED_LUT_SIZE } from "./cubeLut";
import type { CurvePoints, FilmLook, HslAdjust, HslBand, StoredLut, Tint } from "./memoriesFilters";

export const HSL_BAND_NAMES: readonly HslBand[] = ["red", "yellow", "green", "cyan", "blue", "magenta"];
export const FILTER_KEY_PATTERN = /^[a-z0-9_]{2,40}$/;

type Result = { ok: true; value: FilmLook } | { ok: false; error: string };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function num(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${field} harus angka ${min}–${max}.`);
  }
  return value;
}

function tint(value: unknown, field: string): Tint | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value) || value.length !== 4) throw new Error(`${field} harus [r, g, b, kekuatan].`);
  return [num(value[0], `${field} merah`, 0, 255), num(value[1], `${field} hijau`, 0, 255), num(value[2], `${field} biru`, 0, 255), num(value[3], `${field} kekuatan`, 0, 1)];
}

function curve(value: unknown, field: string): CurvePoints | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value) || value.length < 2 || value.length > 8) throw new Error(`${field} harus 2–8 titik.`);
  const points = value.map((p, i) => {
    if (!Array.isArray(p) || p.length !== 2) throw new Error(`${field} titik ${i + 1} harus [masuk, keluar].`);
    return [num(p[0], `${field} titik ${i + 1} masuk`, 0, 255), num(p[1], `${field} titik ${i + 1} keluar`, 0, 255)] as const;
  });
  for (let i = 1; i < points.length; i++) {
    if (points[i][0] <= points[i - 1][0]) throw new Error(`${field}: nilai masuk harus naik berurutan.`);
  }
  return points;
}

/** LUT tersimpan hanya berasal dari unggahan `.cube` yang sudah diurai; di sini cukup dicek ukuran dan panjang datanya. */
function storedLut(value: unknown): StoredLut | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isObject(value) || typeof value.data !== "string") throw new Error("LUT harus objek { size, data }.");
  const size = num(value.size, "Ukuran LUT", 2, MAX_STORED_LUT_SIZE);
  if (!Number.isInteger(size)) throw new Error("Ukuran LUT harus bilangan bulat.");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(value.data) || decodeLutData(value.data).length !== size ** 3 * 3) {
    throw new Error("Data LUT rusak; unggah ulang berkas .cube.");
  }
  const lut: StoredLut = { size, data: value.data };
  if (typeof value.name === "string" && value.name.trim()) lut.name = value.name.trim().slice(0, 120);
  return lut;
}

export function parseFilmLook(input: unknown): Result {
  try {
    if (!isObject(input)) throw new Error("Look preset harus objek.");
    const color = typeof input.color === "string" ? input.color.trim() : "";
    if (color.length > 300) throw new Error("Rantai warna terlalu panjang.");
    parseCssColorFilter(color);

    const look: FilmLook = { color, vignette: num(input.vignette ?? 0, "Vignette", 0, 0.6) };
    const lut = storedLut(input.lut);
    if (lut) look.lut = lut;

    if (input.hsl !== undefined && input.hsl !== null) {
      if (!isObject(input.hsl)) throw new Error("HSL harus objek per warna.");
      const hsl: Partial<Record<HslBand, HslAdjust>> = {};
      for (const [band, adj] of Object.entries(input.hsl)) {
        if (!HSL_BAND_NAMES.includes(band as HslBand)) throw new Error(`Rentang warna HSL tidak dikenal: ${band}.`);
        if (!isObject(adj)) throw new Error(`HSL ${band} harus objek.`);
        const out: HslAdjust = {};
        if (adj.hue !== undefined) out.hue = num(adj.hue, `HSL ${band} hue`, -60, 60);
        if (adj.sat !== undefined) out.sat = num(adj.sat, `HSL ${band} saturasi`, -1, 1);
        if (adj.light !== undefined) out.light = num(adj.light, `HSL ${band} kecerahan`, -1, 1);
        if (Object.keys(out).length > 0) hsl[band as HslBand] = out;
      }
      if (Object.keys(hsl).length > 0) look.hsl = hsl;
    }

    if (input.curves !== undefined && input.curves !== null) {
      if (!isObject(input.curves)) throw new Error("Kurva harus objek.");
      const curves: NonNullable<FilmLook["curves"]> = {};
      for (const ch of ["all", "r", "g", "b"] as const) {
        const c = curve(input.curves[ch], `Kurva ${ch}`);
        if (c) curves[ch] = c;
      }
      if (Object.keys(curves).length > 0) look.curves = curves;
    }

    const shadowTint = tint(input.shadowTint, "Tint bayangan");
    if (shadowTint) look.shadowTint = shadowTint;
    const highlightTint = tint(input.highlightTint, "Tint sorotan");
    if (highlightTint) look.highlightTint = highlightTint;
    if (input.fade !== undefined && input.fade !== null) look.fade = num(input.fade, "Fade", 0, 0.15);
    if (input.grain !== undefined && input.grain !== null) look.grain = num(input.grain, "Grain", 0, 0.08);
    return { ok: true, value: look };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
