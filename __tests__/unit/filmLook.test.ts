/**
 * Mesin olah foto kamera tamu per piksel (deterministik) dan validasi bentuk preset dari admin.
 */
import { describe, it, expect } from "vitest";
import { applyFilmLook, applyHslToPixel, buildCurveLut, measureFrame } from "@/lib/filmLook";
import { parseFilmLook } from "@/lib/filmLookSchema";
import { isValidMemoriesFilter } from "@/lib/featureSettings";

function solid(width: number, height: number, rgb: [number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) data.set([...rgb, 255], i);
  return data;
}

describe("validasi preset dari admin", () => {
  it("bentuk key: huruf kecil, angka, garis bawah, 2–40 karakter", () => {
    expect(isValidMemoriesFilter("malam_lampu")).toBe(true);
    expect(isValidMemoriesFilter("Kodak Portra")).toBe(false);
    expect(isValidMemoriesFilter("x")).toBe(false);
  });

  it("look lengkap yang sah diterima apa adanya", () => {
    const look = {
      color: "saturate(0.95)", vignette: 0.2, fade: 0.02, grain: 0.03,
      hsl: { green: { hue: -14, sat: -0.15 } },
      curves: { all: [[0, 10], [128, 128], [255, 250]], b: [[0, 12], [255, 240]] },
      shadowTint: [20, 110, 90, 0.1],
    };
    const parsed = parseFilmLook(look);
    expect(parsed.ok && parsed.value).toEqual(look);
  });

  it("nilai di luar rentang atau fungsi asing ditolak dengan nama kolomnya", () => {
    expect(parseFilmLook({ color: "", vignette: 0.9 })).toEqual({ ok: false, error: "Vignette harus angka 0–0.6." });
    expect(parseFilmLook({ color: "blur(2px)", vignette: 0 })).toMatchObject({ ok: false, error: expect.stringMatching(/tidak didukung/) });
    expect(parseFilmLook({ color: "", vignette: 0, hsl: { ungu: { hue: 5 } } })).toMatchObject({ ok: false, error: expect.stringMatching(/ungu/) });
    expect(parseFilmLook({ color: "", vignette: 0, curves: { all: [[0, 0], [0, 255]] } })).toMatchObject({ ok: false, error: expect.stringMatching(/naik berurutan/) });
  });
});

describe("kurva nada dan HSL per warna", () => {
  it("kurva lurus tidak mengubah nilai; kurva S tetap naik monoton dan mengangkat hitam", () => {
    const identity = buildCurveLut([[0, 0], [255, 255]]);
    expect(Array.from(identity)).toEqual(Array.from({ length: 256 }, (_, i) => i));
    const s = buildCurveLut([[0, 10], [64, 52], [128, 128], [192, 205], [255, 250]]);
    expect(s[0]).toBe(10);
    expect(s[128]).toBe(128);
    for (let i = 1; i < 256; i++) expect(s[i]).toBeGreaterThanOrEqual(s[i - 1]);
  });

  it("geser hue hijau ke arah toska menambah biru pada hijau, tidak menyentuh abu-abu dan merah", () => {
    const hsl = { green: { hue: -15 } };
    const [, , b] = applyHslToPixel(40, 200, 40, hsl);
    expect(b).toBeGreaterThan(40);
    expect(applyHslToPixel(128, 128, 128, hsl)).toEqual([128, 128, 128]);
    const red = applyHslToPixel(220, 30, 30, hsl).map(Math.round);
    expect(red).toEqual([220, 30, 30]);
  });

  it("kurva kanal biru yang diturunkan menghangatkan sorotan", () => {
    const data = solid(2, 2, [230, 230, 230]);
    applyFilmLook(data, 2, 2, { color: "", vignette: 0, curves: { b: [[0, 0], [255, 225]] } });
    expect(data[0]).toBeGreaterThan(data[2]);
  });
});

describe("olah foto per piksel", () => {
  it("tint bayangan mewarnai area gelap, tint sorotan mewarnai area terang", () => {
    const look = { color: "", vignette: 0, shadowTint: [0, 0, 255, 0.5] as const, highlightTint: [255, 0, 0, 0.5] as const };
    const dark = solid(2, 2, [20, 20, 20]);
    applyFilmLook(dark, 2, 2, look);
    expect(dark[2]).toBeGreaterThan(dark[0]);
    const bright = solid(2, 2, [230, 230, 230]);
    applyFilmLook(bright, 2, 2, look);
    expect(bright[0]).toBeGreaterThan(bright[2]);
  });

  it("fade mengangkat hitam murni", () => {
    const data = solid(2, 2, [0, 0, 0]);
    applyFilmLook(data, 2, 2, { color: "", vignette: 0, fade: 0.08 }, { adaptive: false });
    expect(Array.from(data.slice(0, 3))).toEqual([20, 20, 20]);
  });

  it("vignette menggelapkan sudut, tidak menyentuh tengah", () => {
    const data = solid(101, 101, [200, 200, 200]);
    applyFilmLook(data, 101, 101, { color: "", vignette: 0.5 });
    const at = (x: number, y: number) => data[(y * 101 + x) * 4];
    expect(at(50, 50)).toBe(200);
    expect(at(0, 0)).toBeLessThan(200);
  });

  it("grain deterministik untuk seed yang sama dan tetap monokrom", () => {
    const a = solid(8, 8, [128, 128, 128]);
    const b = solid(8, 8, [128, 128, 128]);
    applyFilmLook(a, 8, 8, { color: "", vignette: 0, grain: 0.05 }, { seed: 42, adaptive: false });
    applyFilmLook(b, 8, 8, { color: "", vignette: 0, grain: 0.05 }, { seed: 42, adaptive: false });
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(a[0]).toBe(a[1]);
    expect(new Set(Array.from(a).filter((_, i) => i % 4 === 0)).size).toBeGreaterThan(1);
  });

  it("lampu kilat menambah kecerahan lewat extraColor", () => {
    const plain = solid(2, 2, [100, 100, 100]);
    const flash = solid(2, 2, [100, 100, 100]);
    applyFilmLook(plain, 2, 2, { color: "contrast(1)", vignette: 0 });
    applyFilmLook(flash, 2, 2, { color: "contrast(1)", vignette: 0 }, { extraColor: "brightness(1.14)" });
    expect(flash[0]).toBeGreaterThan(plain[0]);
  });
});

describe("pengaman adaptif untuk frame kamera tamu", () => {
  // Gradien datar 70–150 meniru frame video yang kontrasnya rendah.
  function flatGradient(width: number, height: number) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const v = 70 + Math.round((x / (width - 1)) * 80);
      data.set([v, v, v, 255], (y * width + x) * 4);
    }
    return data;
  }

  it("rentang nada frame datar diregangkan sebagian", () => {
    const data = flatGradient(64, 8);
    const before = measureFrame(data, 64, 8);
    applyFilmLook(data, 64, 8, { color: "", vignette: 0 });
    const after = measureFrame(data, 64, 8);
    expect(after.p99 - after.p1).toBeGreaterThan(before.p99 - before.p1);
    expect(after.p1).toBeGreaterThan(6);
  });

  it("fade dan grain dikurangi pada frame datar, utuh bila adaptif dimatikan", () => {
    const look = { color: "", vignette: 0, fade: 0.1, grain: 0.05 };
    const adaptive = flatGradient(64, 8);
    const raw = flatGradient(64, 8);
    applyFilmLook(adaptive, 64, 8, look, { seed: 3 });
    applyFilmLook(raw, 64, 8, look, { seed: 3, adaptive: false });
    expect(adaptive[0]).toBeLessThan(raw[0]);
  });

  it("frame yang rentangnya sudah lebar tidak diregangkan", () => {
    const data = new Uint8ClampedArray(64 * 8 * 4);
    for (let i = 0; i < 64 * 8; i++) { const v = Math.round(((i % 64) / 63) * 255); data.set([v, v, v, 255], i * 4); }
    const copy = new Uint8ClampedArray(data);
    applyFilmLook(data, 64, 8, { color: "", vignette: 0 });
    expect(Array.from(data)).toEqual(Array.from(copy));
  });
});
