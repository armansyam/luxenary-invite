/**
 * Olah foto kamera tamu per piksel: warna (rantai filter CSS), pewarnaan bayangan dan sorotan, fade, vignette, dan grain.
 * Tidak memakai `ctx.filter` atau mode campuran kanvas agar hasil sama di iPhone, Android, dan laptop.
 */
import { applyCssColorFilter } from "./cssColorFilter";
import type { FilmLook, Tint } from "./memoriesFilters";

/** PRNG deterministik (mulberry32): grain sama untuk seed sama, sehingga hasilnya bisa diuji. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

export interface FilmLookOptions {
  /** Tambahan untuk lampu kilat, mis. "brightness(1.14) contrast(1.08)". */
  extraColor?: string;
  seed?: number;
}

export function applyFilmLook(data: Uint8ClampedArray, width: number, height: number, look: FilmLook, options: FilmLookOptions = {}): void {
  const color = [look.color, options.extraColor].filter(Boolean).join(" ").trim();
  if (color) applyCssColorFilter(data, color);

  const shadow: Tint | undefined = look.shadowTint;
  const highlight: Tint | undefined = look.highlightTint;
  const fade = look.fade ?? 0;
  const grain = look.grain ?? 0;
  const vignette = look.vignette;
  if (!shadow && !highlight && fade <= 0 && grain <= 0 && vignette <= 0) return;

  // Vignette sama dengan gradien radial lama: gelap naik linear dari 0,35R ke R, R = 0,75 × sisi terpanjang.
  const radius = Math.max(width, height) * 0.75;
  const inner = radius * 0.35;
  const cx = width / 2;
  const cy = height / 2;
  const random = mulberry32(options.seed ?? 1);

  for (let y = 0; y < height; y++) {
    const dy = y - cy;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      if (shadow || highlight) {
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        if (shadow) {
          const w = (1 - lum) * (1 - lum) * shadow[3];
          r += (shadow[0] - r) * w;
          g += (shadow[1] - g) * w;
          b += (shadow[2] - b) * w;
        }
        if (highlight) {
          const w = lum * lum * highlight[3];
          r += (highlight[0] - r) * w;
          g += (highlight[1] - g) * w;
          b += (highlight[2] - b) * w;
        }
      }

      if (fade > 0) {
        const lift = fade * 255;
        r = lift + r * (1 - fade);
        g = lift + g * (1 - fade);
        b = lift + b * (1 - fade);
      }

      if (vignette > 0) {
        const dx = x - cx;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > inner) {
          const k = 1 - vignette * Math.min(1, (d - inner) / (radius - inner));
          r *= k;
          g *= k;
          b *= k;
        }
      }

      if (grain > 0) {
        const n = (random() - 0.5) * 2 * grain * 255;
        r += n;
        g += n;
        b += n;
      }

      data[i] = clamp(r);
      data[i + 1] = clamp(g);
      data[i + 2] = clamp(b);
    }
  }
}

export function bakeFilmLook(ctx: CanvasRenderingContext2D, width: number, height: number, look: FilmLook, options: FilmLookOptions = {}): void {
  const image = ctx.getImageData(0, 0, width, height);
  applyFilmLook(image.data, width, height, look, options);
  ctx.putImageData(image, 0, 0);
}
