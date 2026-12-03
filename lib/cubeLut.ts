/**
 * LUT 3D format `.cube` (Adobe/Resolve) untuk preset filter kamera tamu. Diurai di server saat admin mengunggah,
 * disimpan ringkas sebagai RGB 8-bit (base64) di `look.lut`, dan diterapkan per piksel dengan interpolasi trilinear.
 * Urutan data mengikuti spesifikasi: merah berubah paling cepat, lalu hijau, lalu biru.
 */

/** LUT lebih besar dari ini diturunkan resolusinya: 33³ sudah standar industri dan menjaga data kamera tetap ringan. */
export const MAX_STORED_LUT_SIZE = 33;
const MAX_INPUT_LUT_SIZE = 65;

export interface DecodedLut {
  size: number;
  /** size³ × 3 byte, urutan r tercepat. */
  data: Uint8Array;
}

/** `inputSize` adalah ukuran di berkas; `lut.size` lebih kecil bila berkas melebihi MAX_STORED_LUT_SIZE. */
type ParseResult = { ok: true; lut: DecodedLut; inputSize: number } | { ok: false; error: string };

export function parseCubeLut(text: string): ParseResult {
  let size = 0;
  let domainMin = [0, 0, 0];
  let domainMax = [1, 1, 1];
  const values: number[] = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("#")) continue;
    const [head, ...rest] = line.split(/\s+/);
    if (head === "TITLE") continue;
    if (head === "LUT_1D_SIZE") return { ok: false, error: "LUT 1D tidak didukung; unggah LUT 3D (LUT_3D_SIZE)." };
    if (head === "LUT_3D_SIZE") {
      size = Number(rest[0]);
      if (!Number.isInteger(size) || size < 2 || size > MAX_INPUT_LUT_SIZE) return { ok: false, error: `LUT_3D_SIZE harus 2–${MAX_INPUT_LUT_SIZE}.` };
      continue;
    }
    if (head === "DOMAIN_MIN" || head === "DOMAIN_MAX") {
      const v = rest.slice(0, 3).map(Number);
      if (v.length !== 3 || v.some((n) => !Number.isFinite(n))) return { ok: false, error: `${head} tidak valid di baris ${i + 1}.` };
      if (head === "DOMAIN_MIN") domainMin = v; else domainMax = v;
      continue;
    }
    if (/^[A-Z_]+$/.test(head)) continue; // kata kunci lain (mis. LUT_IN_VIDEO_RANGE) tidak memengaruhi data
    const triple = [head, ...rest].slice(0, 3).map(Number);
    if (triple.length !== 3 || triple.some((n) => !Number.isFinite(n))) return { ok: false, error: `Baris data ${i + 1} bukan tiga angka.` };
    values.push(triple[0], triple[1], triple[2]);
  }
  if (size === 0) return { ok: false, error: "Berkas tidak memuat LUT_3D_SIZE." };
  const expected = size * size * size * 3;
  if (values.length !== expected) return { ok: false, error: `Jumlah data ${values.length / 3} baris, seharusnya ${size ** 3}.` };
  if (domainMax.some((m, c) => m <= domainMin[c])) return { ok: false, error: "DOMAIN_MAX harus lebih besar dari DOMAIN_MIN." };

  const full = new Uint8Array(expected);
  for (let i = 0; i < expected; i++) {
    const c = i % 3;
    const v = (values[i] - domainMin[c]) / (domainMax[c] - domainMin[c]);
    full[i] = Math.round(Math.min(1, Math.max(0, v)) * 255);
  }
  const lut = { size, data: full };
  return { ok: true, lut: size > MAX_STORED_LUT_SIZE ? resampleLut(lut, MAX_STORED_LUT_SIZE) : lut, inputSize: size };
}

/** Sampel ulang LUT ke ukuran lebih kecil dengan interpolasi trilinear. */
export function resampleLut(lut: DecodedLut, size: number): DecodedLut {
  const out = new Uint8Array(size * size * size * 3);
  const rgb: [number, number, number] = [0, 0, 0];
  for (let b = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++) {
    sampleLut(lut, (r / (size - 1)) * 255, (g / (size - 1)) * 255, (b / (size - 1)) * 255, rgb);
    const o = (r + g * size + b * size * size) * 3;
    out[o] = Math.round(rgb[0]);
    out[o + 1] = Math.round(rgb[1]);
    out[o + 2] = Math.round(rgb[2]);
  }
  return { size, data: out };
}

/** Nilai LUT untuk satu warna 0–255 (trilinear), ditulis ke `out`. */
export function sampleLut(lut: DecodedLut, r: number, g: number, b: number, out: [number, number, number]): void {
  const n = lut.size;
  const scale = (n - 1) / 255;
  const fr = Math.min(n - 1, Math.max(0, r * scale));
  const fg = Math.min(n - 1, Math.max(0, g * scale));
  const fb = Math.min(n - 1, Math.max(0, b * scale));
  const r0 = Math.floor(fr), g0 = Math.floor(fg), b0 = Math.floor(fb);
  const r1 = Math.min(n - 1, r0 + 1), g1 = Math.min(n - 1, g0 + 1), b1 = Math.min(n - 1, b0 + 1);
  const dr = fr - r0, dg = fg - g0, db = fb - b0;
  const d = lut.data;
  const idx = (ri: number, gi: number, bi: number) => (ri + gi * n + bi * n * n) * 3;
  for (let c = 0; c < 3; c++) {
    const c000 = d[idx(r0, g0, b0) + c], c100 = d[idx(r1, g0, b0) + c];
    const c010 = d[idx(r0, g1, b0) + c], c110 = d[idx(r1, g1, b0) + c];
    const c001 = d[idx(r0, g0, b1) + c], c101 = d[idx(r1, g0, b1) + c];
    const c011 = d[idx(r0, g1, b1) + c], c111 = d[idx(r1, g1, b1) + c];
    const c00 = c000 + (c100 - c000) * dr, c10 = c010 + (c110 - c010) * dr;
    const c01 = c001 + (c101 - c001) * dr, c11 = c011 + (c111 - c011) * dr;
    const c0 = c00 + (c10 - c00) * dg, c1 = c01 + (c11 - c01) * dg;
    out[c] = c0 + (c1 - c0) * db;
  }
}

/** Terapkan LUT ke data RGBA di tempat. */
export function applyLut(data: Uint8ClampedArray, lut: DecodedLut): void {
  const rgb: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    sampleLut(lut, data[i], data[i + 1], data[i + 2], rgb);
    data[i] = rgb[0];
    data[i + 1] = rgb[1];
    data[i + 2] = rgb[2];
  }
}

export function encodeLutData(data: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < data.length; i += 0x8000) binary += String.fromCharCode(...data.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function decodeLutData(base64: string): Uint8Array {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}
