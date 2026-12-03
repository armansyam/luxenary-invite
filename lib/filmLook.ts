/**
 * Olah foto kamera tamu per piksel: warna (rantai filter CSS), penyesuaian per rentang warna (HSL), kurva nada,
 * pewarnaan bayangan dan sorotan, fade, vignette, dan grain.
 * Tidak memakai `ctx.filter` atau mode campuran kanvas agar hasil sama di iPhone, Android, dan laptop.
 */
import { applyCssColorFilter } from "./cssColorFilter";
import { applyLut, decodeLutData, type DecodedLut } from "./cubeLut";
import type { CurvePoints, FilmLook, HslAdjust, HslBand, StoredLut, Tint } from "./memoriesFilters";

/** LUT base64 diurai sekali per objek preset; kamera memotret berkali-kali dengan preset yang sama. */
const decodedLuts = new WeakMap<StoredLut, DecodedLut>();
function decodedLut(lut: StoredLut): DecodedLut {
  let decoded = decodedLuts.get(lut);
  if (!decoded) {
    decoded = { size: lut.size, data: decodeLutData(lut.data) };
    decodedLuts.set(lut, decoded);
  }
  return decoded;
}

/**
 * Tabel 256 nilai dari titik kurva dengan interpolasi kubik monoton (Fritsch–Carlson): kurva tidak pernah
 * berbalik arah di antara titik, jadi nada tidak terbalik atau berpita.
 */
export function buildCurveLut(points: CurvePoints): Uint8Array {
  const pts = [...points].sort((a, b) => a[0] - b[0]);
  if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
  if (pts[pts.length - 1][0] < 255) pts.push([255, pts[pts.length - 1][1]]);
  const n = pts.length;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const d = xs.slice(0, -1).map((x, i) => (ys[i + 1] - ys[i]) / (xs[i + 1] - x));
  const m = xs.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  const lut = new Uint8Array(256);
  let seg = 0;
  for (let x = 0; x < 256; x++) {
    while (seg < n - 2 && x > xs[seg + 1]) seg++;
    const h = xs[seg + 1] - xs[seg];
    const t = (x - xs[seg]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const y = (2 * t3 - 3 * t2 + 1) * ys[seg] + (t3 - 2 * t2 + t) * h * m[seg] + (-2 * t3 + 3 * t2) * ys[seg + 1] + (t3 - t2) * h * m[seg + 1];
    lut[x] = y < 0 ? 0 : y > 255 ? 255 : Math.round(y);
  }
  return lut;
}

const HSL_BANDS: ReadonlyArray<readonly [HslBand, number]> = [["red", 0], ["yellow", 60], ["green", 120], ["cyan", 180], ["blue", 240], ["magenta", 300]];

/** Bobot segitiga 60° per rentang: hue di antara dua pusat terbagi ke keduanya, jadi tidak ada lompatan warna. */
function hslShiftFor(hue: number, hsl: Partial<Record<HslBand, HslAdjust>>): [number, number, number] {
  let dh = 0, ds = 0, dl = 0;
  for (const [band, center] of HSL_BANDS) {
    const adj = hsl[band];
    if (!adj) continue;
    let dist = Math.abs(hue - center);
    if (dist > 180) dist = 360 - dist;
    const w = 1 - dist / 60;
    if (w <= 0) continue;
    dh += (adj.hue ?? 0) * w;
    ds += (adj.sat ?? 0) * w;
    dl += (adj.light ?? 0) * w;
  }
  return [dh, ds, dl];
}

function hueToRgb(p: number, q: number, t: number): number {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

/** Terapkan penyesuaian HSL ke satu piksel (0–255), mengembalikan [r, g, b]. */
export function applyHslToPixel(r: number, g: number, b: number, hsl: Partial<Record<HslBand, HslAdjust>>): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const delta = max - min;
  if (delta < 0.02) return [r, g, b];
  const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let h = max === rn ? (gn - bn) / delta + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / delta + 2 : (rn - gn) / delta + 4;
  h *= 60;
  const [dh, ds, dl] = hslShiftFor(h, hsl);
  if (dh === 0 && ds === 0 && dl === 0) return [r, g, b];
  const nh = (((h + dh) % 360) + 360) % 360 / 360;
  const ns = Math.min(1, Math.max(0, s * (1 + ds)));
  // Kecerahan per warna diskalakan saturasi: warna pudar dan abu-abu hampir tidak berubah.
  const nl = Math.min(1, Math.max(0, l + dl * s * 0.5));
  const q = nl < 0.5 ? nl * (1 + ns) : nl + ns - nl * ns;
  const p = 2 * nl - q;
  return [hueToRgb(p, q, nh + 1 / 3) * 255, hueToRgb(p, q, nh) * 255, hueToRgb(p, q, nh - 1 / 3) * 255];
}

const lutCache = new WeakMap<CurvePoints, Uint8Array>();
function curveLut(points: CurvePoints | undefined): Uint8Array | null {
  if (!points || points.length === 0) return null;
  let lut = lutCache.get(points);
  if (!lut) { lut = buildCurveLut(points); lutCache.set(points, lut); }
  return lut;
}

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
  /**
   * Bawaan true. Frame kamera tamu (video browser, 810×1080 di iPhone) jauh lebih datar, pudar, dan berderau daripada
   * foto kamera digital yang sudah diedit: diukur 3 Des 2026 pada 5 frame iPhone, kontras 0,14–0,21 vs 0,23–0,32,
   * saturasi 0,16–0,24 vs 0,24–0,50, derau ±2× lipat. Warna lampu dikurangi sebagian, rentang nada diregangkan sebagian
   * sebelum preset, fade dikurangi pada foto datar, dan grain dikurangi pada foto gelap atau berderau agar preset tidak
   * pucat, kotor, atau terlalu kuning di bawah lampu gedung.
   */
  adaptive?: boolean;
}

export interface FrameStats {
  /** Kecerahan persentil 1 dan 99 (0–255). */
  p1: number;
  p99: number;
  /** Rata-rata dan simpangan baku kecerahan, 0–1. */
  mean: number;
  contrast: number;
  /** Rata-rata selisih kecerahan antartetangga di area rata (perkiraan derau). */
  noise: number;
  /** Rata-rata tiap kanal (0–255); selisihnya menunjukkan warna lampu, mis. lampu gedung kekuningan. */
  channelMean: [number, number, number];
}

/** Ukur frame dengan sampel tiap 3 piksel (cukup akurat, ±9× lebih cepat dari semua piksel). */
export function measureFrame(data: Uint8ClampedArray, width: number, height: number): FrameStats {
  const hist = new Uint32Array(256);
  let n = 0, sum = 0, sum2 = 0, noise = 0, nn = 0, sr = 0, sg = 0, sb = 0;
  for (let y = 0; y < height - 1; y += 3) {
    for (let x = 0; x < width - 1; x += 3) {
      const i = (y * width + x) * 4;
      sr += data[i];
      sg += data[i + 1];
      sb += data[i + 2];
      const l = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      hist[l | 0]++;
      sum += l;
      sum2 += l * l;
      n++;
      const j = i + 4;
      const k = i + width * 4;
      const diff = Math.abs(l - (0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2])) + Math.abs(l - (0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2]));
      if (diff < 12) { noise += diff; nn++; }
    }
  }
  if (n === 0) return { p1: 0, p99: 255, mean: 0.5, contrast: 0.25, noise: 0, channelMean: [128, 128, 128] };
  const percentile = (p: number) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * p) return v; }
    return 255;
  };
  const mean = sum / n;
  return {
    p1: percentile(0.01), p99: percentile(0.99), mean: mean / 255, contrast: Math.sqrt(Math.max(0, sum2 / n - mean * mean)) / 255,
    noise: nn ? noise / nn : 0, channelMean: [sr / n, sg / n, sb / n],
  };
}

/**
 * Kurangi warna lampu 35% (penguatan tiap kanal dibatasi 0,9–1,1) agar preset hangat tidak menumpuk di bawah lampu
 * gedung yang sudah kekuningan; suasana lampu tetap terasa karena tidak dinetralkan penuh.
 */
function softenColorCast(data: Uint8ClampedArray, stats: FrameStats): void {
  const [r, g, b] = stats.channelMean;
  const gray = (r + g + b) / 3;
  if (gray < 8) return;
  const gain = (c: number) => Math.min(1.1, Math.max(0.9, Math.pow(gray / Math.max(c, 1), 0.35)));
  const gr = gain(r), gg = gain(g), gb = gain(b);
  if (Math.abs(gr - 1) < 0.01 && Math.abs(gg - 1) < 0.01 && Math.abs(gb - 1) < 0.01) return;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i] * gr;
    data[i + 1] = data[i + 1] * gg;
    data[i + 2] = data[i + 2] * gb;
  }
}

/** Regangkan rentang nada sebagian (60%) ke 6–248; foto yang rentangnya sudah lebar tidak diubah. */
function stretchLevels(data: Uint8ClampedArray, stats: FrameStats): void {
  const range = stats.p99 - stats.p1;
  if (range >= 230 || range < 24) return;
  const k = 0.6;
  const lut = new Uint8Array(256);
  for (let v = 0; v < 256; v++) {
    const stretched = 6 + ((v - stats.p1) / range) * 242;
    const out = v + (stretched - v) * k;
    lut[v] = out < 0 ? 0 : out > 255 ? 255 : Math.round(out);
  }
  for (let i = 0; i < data.length; i += 4) {
    data[i] = lut[data[i]];
    data[i + 1] = lut[data[i + 1]];
    data[i + 2] = lut[data[i + 2]];
  }
}

export function applyFilmLook(data: Uint8ClampedArray, width: number, height: number, look: FilmLook, options: FilmLookOptions = {}): void {
  const adaptive = options.adaptive !== false;
  const stats = adaptive ? measureFrame(data, width, height) : null;
  if (stats) {
    softenColorCast(data, stats);
    stretchLevels(data, stats);
  }
  // LUT dibuat untuk foto yang sudah seimbang, jadi diterapkan setelah penjaga adaptif dan sebelum penyesuaian lain.
  if (look.lut) applyLut(data, decodedLut(look.lut));

  const color = [look.color, options.extraColor].filter(Boolean).join(" ").trim();
  if (color) applyCssColorFilter(data, color);

  const shadow: Tint | undefined = look.shadowTint;
  const highlight: Tint | undefined = look.highlightTint;
  // Foto datar (kontras < 0,25) mendapat fade lebih sedikit; foto gelap atau berderau mendapat grain lebih sedikit.
  const fadeScale = stats ? Math.min(1, Math.max(0.3, (stats.contrast - 0.1) / 0.15)) : 1;
  const grainScale = stats ? Math.min(1, Math.max(0.35, Math.min(stats.mean / 0.4, 2.2 / Math.max(stats.noise, 0.1)))) : 1;
  const fade = (look.fade ?? 0) * fadeScale;
  const grain = (look.grain ?? 0) * grainScale;
  const vignette = look.vignette;
  const hsl = look.hsl && Object.keys(look.hsl).length > 0 ? look.hsl : null;
  const curveAll = curveLut(look.curves?.all);
  const curveR = curveLut(look.curves?.r);
  const curveG = curveLut(look.curves?.g);
  const curveB = curveLut(look.curves?.b);
  if (!hsl && !curveAll && !curveR && !curveG && !curveB && !shadow && !highlight && fade <= 0 && grain <= 0 && vignette <= 0) return;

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

      if (hsl) [r, g, b] = applyHslToPixel(r, g, b, hsl);

      if (curveAll || curveR || curveG || curveB) {
        let ri = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
        let gi = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
        let bi = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
        if (curveAll) { ri = curveAll[ri]; gi = curveAll[gi]; bi = curveAll[bi]; }
        r = curveR ? curveR[ri] : ri;
        g = curveG ? curveG[gi] : gi;
        b = curveB ? curveB[bi] : bi;
      }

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
