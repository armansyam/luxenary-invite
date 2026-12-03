import { describe, it, expect } from "vitest";
import { applyLut, decodeLutData, encodeLutData, parseCubeLut, sampleLut, MAX_STORED_LUT_SIZE } from "@/lib/cubeLut";
import { applyFilmLook } from "@/lib/filmLook";
import { parseFilmLook } from "@/lib/filmLookSchema";

/** Berkas .cube dari fungsi warna; urutan merah tercepat sesuai spesifikasi. */
function cube(size: number, fn: (r: number, g: number, b: number) => [number, number, number], header = ""): string {
  const lines = [`TITLE "uji"`, header, `LUT_3D_SIZE ${size}`];
  for (let b = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++) {
    const [R, G, B] = fn(r / (size - 1), g / (size - 1), b / (size - 1));
    lines.push(`${R.toFixed(6)} ${G.toFixed(6)} ${B.toFixed(6)}`);
  }
  return lines.join("\n");
}

const identity = (r: number, g: number, b: number): [number, number, number] => [r, g, b];
const rgba = (...px: number[]) => new Uint8ClampedArray(px);

describe("parseCubeLut", () => {
  it("LUT identitas tidak mengubah warna (selisih ≤ 1 karena pembulatan 8-bit)", () => {
    const parsed = parseCubeLut(cube(17, identity));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const data = rgba(0, 0, 0, 255, 12, 130, 250, 255, 255, 255, 255, 255, 77, 33, 190, 255);
    const before = Array.from(data);
    applyLut(data, parsed.lut);
    data.forEach((v, i) => expect(Math.abs(v - before[i])).toBeLessThanOrEqual(1));
  });

  it("urutan data merah tercepat: LUT tukar kanal menukar merah dan biru", () => {
    const parsed = parseCubeLut(cube(9, (r, g, b) => [b, g, r]));
    if (!parsed.ok) throw new Error(parsed.error);
    const data = rgba(255, 0, 0, 255);
    applyLut(data, parsed.lut);
    expect(Array.from(data)).toEqual([0, 0, 255, 255]);
  });

  it("interpolasi trilinear di antara titik LUT", () => {
    const parsed = parseCubeLut(cube(2, (r) => [r * 0.5, 0, 0]));
    if (!parsed.ok) throw new Error(parsed.error);
    const out: [number, number, number] = [0, 0, 0];
    sampleLut(parsed.lut, 255, 0, 0, out);
    expect(out[0]).toBeCloseTo(128, 0);
    sampleLut(parsed.lut, 127.5, 0, 0, out);
    expect(out[0]).toBeCloseTo(64, 0);
  });

  it("DOMAIN_MIN/MAX diskalakan ke 0–1", () => {
    const parsed = parseCubeLut(cube(3, (r, g, b) => [r * 2, g * 2, b * 2], "DOMAIN_MIN 0 0 0\nDOMAIN_MAX 2 2 2"));
    if (!parsed.ok) throw new Error(parsed.error);
    const data = rgba(200, 100, 50, 255);
    applyLut(data, parsed.lut);
    expect(Math.abs(data[0] - 200)).toBeLessThanOrEqual(1);
    expect(Math.abs(data[2] - 50)).toBeLessThanOrEqual(1);
  });

  it("LUT lebih besar dari 33 diperkecil, ukuran asal dilaporkan", () => {
    const parsed = parseCubeLut(cube(48, (r, g, b) => [1 - r, g, b]));
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.inputSize).toBe(48);
    expect(parsed.lut.size).toBe(MAX_STORED_LUT_SIZE);
    const data = rgba(40, 90, 200, 255);
    applyLut(data, parsed.lut);
    expect(Math.abs(data[0] - 215)).toBeLessThanOrEqual(1);
  });

  it("berkas rusak ditolak dengan pesan yang jelas", () => {
    expect(parseCubeLut("0 0 0\n1 1 1")).toEqual({ ok: false, error: "Berkas tidak memuat LUT_3D_SIZE." });
    expect(parseCubeLut("LUT_1D_SIZE 4\n0 0 0").ok).toBe(false);
    expect(parseCubeLut("LUT_3D_SIZE 99").ok).toBe(false);
    const short = parseCubeLut("LUT_3D_SIZE 2\n0 0 0\n1 1 1");
    expect(!short.ok && short.error).toMatch(/seharusnya 8/);
    const text = parseCubeLut("LUT_3D_SIZE 2\n0 0 abc");
    expect(!text.ok && text.error).toMatch(/bukan tiga angka/);
  });
});

describe("LUT di look preset", () => {
  const parsed = parseCubeLut(cube(5, (r, g, b) => [b, g, r]));
  if (!parsed.ok) throw new Error(parsed.error);
  const lut = { size: parsed.lut.size, data: encodeLutData(parsed.lut.data), name: "tukar.cube" };

  it("base64 bolak-balik utuh", () => {
    expect(Array.from(decodeLutData(lut.data))).toEqual(Array.from(parsed.lut.data));
  });

  it("parseFilmLook menerima LUT sah dan menolak data yang panjangnya tidak cocok", () => {
    const ok = parseFilmLook({ color: "", vignette: 0, lut });
    expect(ok.ok && ok.value.lut?.size).toBe(5);
    const bad = parseFilmLook({ color: "", vignette: 0, lut: { size: 6, data: lut.data } });
    expect(!bad.ok && bad.error).toMatch(/Data LUT rusak/);
    expect(parseFilmLook({ color: "", vignette: 0, lut: { size: 40, data: lut.data } }).ok).toBe(false);
  });

  it("applyFilmLook menerapkan LUT (tanpa pengaman adaptif)", () => {
    const data = rgba(255, 0, 0, 255, 0, 0, 255, 255);
    applyFilmLook(data, 2, 1, { color: "", vignette: 0, lut }, { adaptive: false });
    expect(Array.from(data)).toEqual([0, 0, 255, 255, 255, 0, 0, 255]);
  });
});
