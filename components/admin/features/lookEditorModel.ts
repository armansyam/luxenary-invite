/**
 * Konversi antara FilmLook dan kontrol editor preset di admin (slider). Rantai warna disusun ulang dalam urutan tetap;
 * kurva disederhanakan menjadi tiga titik (hitam, tengah, putih) hanya ketika admin menggeser slider kurva itu.
 */
import type { CurvePoints, FilmLook, Tint } from "@/lib/memoriesFilters";

export const COLOR_CONTROLS = [
  { fn: "contrast", label: "Kontras", min: 0.6, max: 1.5, step: 0.01, neutral: 1 },
  { fn: "saturate", label: "Saturasi", min: 0, max: 1.8, step: 0.01, neutral: 1 },
  { fn: "brightness", label: "Kecerahan", min: 0.7, max: 1.3, step: 0.01, neutral: 1 },
  { fn: "sepia", label: "Sepia", min: 0, max: 0.6, step: 0.01, neutral: 0 },
  { fn: "hue-rotate", label: "Rotasi warna (°)", min: -40, max: 40, step: 1, neutral: 0 },
  { fn: "grayscale", label: "Hitam-putih", min: 0, max: 1, step: 0.01, neutral: 0 },
] as const;

export type ColorFn = (typeof COLOR_CONTROLS)[number]["fn"];

/** Nilai pertama tiap fungsi di rantai warna; fungsi yang tidak ada bernilai netral. */
export function readColorChain(color: string): Record<ColorFn, number> {
  const values = Object.fromEntries(COLOR_CONTROLS.map((c) => [c.fn, c.neutral])) as Record<ColorFn, number>;
  const seen = new Set<string>();
  for (const [, name, arg] of color.matchAll(/([a-z-]+)\(([^)]*)\)/g)) {
    if (seen.has(name) || !(name in values)) continue;
    seen.add(name);
    const n = parseFloat(arg);
    values[name as ColorFn] = arg.trim().endsWith("%") ? n / 100 : n;
  }
  return values;
}

export function writeColorChain(values: Record<ColorFn, number>): string {
  return COLOR_CONTROLS
    .filter((c) => Math.abs(values[c.fn] - c.neutral) > 1e-6)
    .map((c) => (c.fn === "hue-rotate" ? `hue-rotate(${Math.round(values[c.fn])}deg)` : `${c.fn}(${+values[c.fn].toFixed(2)})`))
    .join(" ");
}

export interface CurveSliders { black: number; mid: number; white: number }

/** Nilai keluar kurva di 0, 128, dan 255 (interpolasi linear antartitik untuk tampilan slider). */
export function readCurve(points: CurvePoints | undefined): CurveSliders {
  if (!points || points.length === 0) return { black: 0, mid: 128, white: 255 };
  const at = (x: number) => {
    const sorted = [...points].sort((a, b) => a[0] - b[0]);
    if (x <= sorted[0][0]) return sorted[0][1];
    for (let i = 1; i < sorted.length; i++) {
      if (x <= sorted[i][0]) {
        const [x0, y0] = sorted[i - 1];
        const [x1, y1] = sorted[i];
        return Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
      }
    }
    return sorted[sorted.length - 1][1];
  };
  return { black: at(0), mid: at(128), white: at(255) };
}

export function writeCurve(s: CurveSliders): CurvePoints | undefined {
  if (s.black === 0 && s.mid === 128 && s.white === 255) return undefined;
  return [[0, s.black], [128, s.mid], [255, s.white]];
}

export const tintToHex = (t: Tint | undefined) =>
  t ? `#${[t[0], t[1], t[2]].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}` : "#808080";

export function hexToTint(hex: string, strength: number): Tint | undefined {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m || strength <= 0) return undefined;
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16), +strength.toFixed(2)];
}

export const EMPTY_LOOK: FilmLook = { color: "", vignette: 0.2 };
