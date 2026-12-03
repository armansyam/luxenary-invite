/**
 * Preset filter kamera tamu: satu daftar untuk dasbor, kamera, dan validasi server; olah foto per piksel deterministik.
 */
import { describe, it, expect } from "vitest";
import { applyFilmLook } from "@/lib/filmLook";
import { parseCssColorFilter } from "@/lib/cssColorFilter";
import { MEMORIES_FILTERS, MEMORIES_FILTER_IDS, getMemoriesFilter } from "@/lib/memoriesFilters";
import { isValidMemoriesFilter } from "@/lib/featureSettings";

function solid(width: number, height: number, rgb: [number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) data.set([...rgb, 255], i);
  return data;
}

describe("daftar preset filter", () => {
  it("13 preset dengan id unik; 5 preset lama tetap ada", () => {
    expect(MEMORIES_FILTERS).toHaveLength(13);
    expect(new Set(MEMORIES_FILTER_IDS).size).toBe(13);
    for (const id of ["aura_90s", "heritage_romance", "botanical_mist", "cinema_noir", "pure_daylight"]) {
      expect(MEMORIES_FILTER_IDS).toContain(id);
    }
  });

  it("validasi server menerima preset baru dan menolak id asing; id asing jatuh ke Aura '90s", () => {
    expect(isValidMemoriesFilter("malam_lampu")).toBe(true);
    expect(isValidMemoriesFilter("kodak_portra")).toBe(false);
    expect(getMemoriesFilter("tidak-ada").id).toBe("aura_90s");
  });

  it("rantai warna setiap preset hanya memakai fungsi yang didukung", () => {
    for (const preset of MEMORIES_FILTERS) expect(() => parseCssColorFilter(preset.color)).not.toThrow();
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
    applyFilmLook(data, 2, 2, { color: "", vignette: 0, fade: 0.08 });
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
    applyFilmLook(a, 8, 8, { color: "", vignette: 0, grain: 0.05 }, { seed: 42 });
    applyFilmLook(b, 8, 8, { color: "", vignette: 0, grain: 0.05 }, { seed: 42 });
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
