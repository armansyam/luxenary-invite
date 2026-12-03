/**
 * Menerapkan fungsi filter CSS (grayscale, sepia, saturate, hue-rotate, brightness, contrast) langsung ke piksel.
 * Safari (semua browser di iPhone) mengabaikan `CanvasRenderingContext2D.filter`, sehingga foto kamera tamu dari iPhone
 * tersimpan tanpa warna filter walau pratinjaunya berfilter. Rumus matriks mengikuti spesifikasi Filter Effects W3C,
 * diterapkan berurutan per fungsi dengan pemotongan 0–255 di setiap langkah seperti rantai filter CSS.
 */

type Matrix = readonly [number, number, number, number, number, number, number, number, number];
interface FilterStep {
  matrix: Matrix;
  offset: number; // ditambahkan ke tiap kanal (0–255)
}

function grayscale(a: number): Matrix {
  const k = 1 - Math.min(1, Math.max(0, a));
  return [
    0.2126 + 0.7874 * k, 0.7152 - 0.7152 * k, 0.0722 - 0.0722 * k,
    0.2126 - 0.2126 * k, 0.7152 + 0.2848 * k, 0.0722 - 0.0722 * k,
    0.2126 - 0.2126 * k, 0.7152 - 0.7152 * k, 0.0722 + 0.9278 * k,
  ];
}

function sepia(a: number): Matrix {
  const k = 1 - Math.min(1, Math.max(0, a));
  return [
    0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k,
    0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k,
    0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k,
  ];
}

function saturate(s: number): Matrix {
  return [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
  ];
}

function hueRotate(deg: number): Matrix {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
  ];
}

const diagonal = (v: number): Matrix => [v, 0, 0, 0, v, 0, 0, 0, v];

function parseAmount(raw: string): number {
  const value = parseFloat(raw);
  if (Number.isNaN(value)) throw new Error(`Nilai filter tidak dikenal: ${raw}`);
  return raw.trim().endsWith("%") ? value / 100 : value;
}

/** Mengubah string filter CSS menjadi langkah matriks. Fungsi yang tidak didukung menghasilkan galat, bukan diabaikan diam-diam. */
export function parseCssColorFilter(filter: string): FilterStep[] {
  const steps: FilterStep[] = [];
  for (const [, name, arg] of filter.matchAll(/([a-z-]+)\(([^)]*)\)/g)) {
    switch (name) {
      case "grayscale": steps.push({ matrix: grayscale(parseAmount(arg)), offset: 0 }); break;
      case "sepia": steps.push({ matrix: sepia(parseAmount(arg)), offset: 0 }); break;
      case "saturate": steps.push({ matrix: saturate(parseAmount(arg)), offset: 0 }); break;
      case "hue-rotate": steps.push({ matrix: hueRotate(parseFloat(arg)), offset: 0 }); break;
      case "brightness": steps.push({ matrix: diagonal(parseAmount(arg)), offset: 0 }); break;
      case "contrast": {
        const c = parseAmount(arg);
        steps.push({ matrix: diagonal(c), offset: (0.5 - 0.5 * c) * 255 });
        break;
      }
      default: throw new Error(`Fungsi filter tidak didukung: ${name}`);
    }
  }
  return steps;
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Menerapkan filter ke data RGBA di tempat (alpha tidak berubah). */
export function applyCssColorFilter(data: Uint8ClampedArray, filter: string): void {
  const steps = parseCssColorFilter(filter);
  if (steps.length === 0) return;
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];
    for (const { matrix: m, offset } of steps) {
      const nr = clamp(m[0] * r + m[1] * g + m[2] * b + offset);
      const ng = clamp(m[3] * r + m[4] * g + m[5] * b + offset);
      const nb = clamp(m[6] * r + m[7] * g + m[8] * b + offset);
      r = nr;
      g = ng;
      b = nb;
    }
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
}

/** Menerapkan filter ke seluruh isi kanvas. */
export function applyCssColorFilterToCanvas(ctx: CanvasRenderingContext2D, width: number, height: number, filter: string): void {
  if (!filter.trim()) return;
  const image = ctx.getImageData(0, 0, width, height);
  applyCssColorFilter(image.data, filter);
  ctx.putImageData(image, 0, 0);
}
