/**
 * Filter kamera tamu dihitung per piksel karena Safari/iPhone mengabaikan ctx.filter. Nilai acuan dihitung dari
 * matriks spesifikasi Filter Effects W3C.
 */
import { describe, it, expect } from "vitest";
import { applyCssColorFilter, parseCssColorFilter } from "@/lib/cssColorFilter";

const pixel = (r: number, g: number, b: number, a = 255) => new Uint8ClampedArray([r, g, b, a]);
const run = (px: Uint8ClampedArray, filter: string) => {
  applyCssColorFilter(px, filter);
  return Array.from(px);
};

describe("filter warna per piksel", () => {
  it("grayscale(1) membuat merah menjadi abu-abu (kasus yang gagal di iPhone)", () => {
    const [r, g, b, a] = run(pixel(255, 0, 0), "grayscale(1)");
    expect(r).toBe(g);
    expect(g).toBe(b);
    expect(r).toBe(54); // 0.2126 × 255
    expect(a).toBe(255);
  });

  it("Cinema Noir menghasilkan abu-abu untuk warna apa pun", () => {
    const [r, g, b] = run(pixel(30, 160, 220), "grayscale(1) contrast(1.3) brightness(0.92)");
    expect(new Set([r, g, b]).size).toBe(1);
  });

  it("brightness dan contrast mengikuti rumus spesifikasi, dengan batas 0–255", () => {
    expect(run(pixel(100, 200, 250), "brightness(1.2)").slice(0, 3)).toEqual([120, 240, 255]);
    // contrast(c): v·c + (0.5 − 0.5c)·255
    expect(run(pixel(200, 100, 128), "contrast(1.5)").slice(0, 3)).toEqual([236, 86, 128]);
  });

  it("sepia(1) memberi nada hangat dan nilai 0 tidak mengubah warna", () => {
    const [r, g, b] = run(pixel(100, 100, 100), "sepia(1)");
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
    expect(run(pixel(10, 20, 30), "sepia(0) saturate(1) hue-rotate(0deg)").slice(0, 3)).toEqual([10, 20, 30]);
  });

  it("persen dibaca sebagai pecahan, fungsi yang tidak didukung ditolak", () => {
    expect(run(pixel(255, 0, 0), "grayscale(100%)").slice(0, 3)).toEqual([54, 54, 54]);
    expect(() => parseCssColorFilter("blur(2px)")).toThrow(/tidak didukung/);
    expect(parseCssColorFilter("")).toEqual([]);
  });
});
