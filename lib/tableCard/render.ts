/**
 * Satu-satunya penggambar Kartu Meja QR: dipakai pratinjau (skala kecil) dan PNG cetak 300 DPI (skala 1), di dasbor klien
 * maupun builder admin, sehingga yang dicetak sama dengan yang dilihat. Hanya berjalan di peramban.
 */
import { CARD_SIZES, cardImageUrls, type CardSize, type CardText, type TableCardSpec } from "./spec";

/** Batas kiri-kanan dan bawah area isi, × W; sama dengan gambar kartu sebelum builder. */
const CONTENT_MARGIN = 0.06;
const QR_SHADOW = { color: "rgba(0, 0, 0, 0.06)", blur: 0.02, offsetY: 0.01 };

export interface TableCardContent {
  eyebrow: string;
  title: string;
  date: string;
  instruction: string;
  /** Gambar QR yang sudah dimuat (same-origin), atau null untuk kotak kosong. */
  qr: HTMLImageElement | null;
}

/** Kanvas tidak membungkus teks sendiri: baris dipecah per kata agar tidak melewati lebar area cetak. */
export function wrapCanvasText(ctx: Pick<CanvasRenderingContext2D, "measureText">, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const fontFamily = (font: string) => (font === "serif" || font === "sans-serif" ? font : `"${font}"`);
const fontString = (t: CardText, width: number) => `${t.weight} ${width * t.size}px ${fontFamily(t.font)}`;

const imageCache = new Map<string, Promise<HTMLImageElement>>();
export function loadCardImage(url: string): Promise<HTMLImageElement> {
  let pending = imageCache.get(url);
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Gambar ${url} tidak dapat dimuat.`));
      img.src = url;
    });
    pending.catch(() => imageCache.delete(url));
    imageCache.set(url, pending);
  }
  return pending;
}

/** Font lokal harus selesai dimuat sebelum digambar; kanvas tidak menggambar ulang saat font datang belakangan. */
async function ensureFonts(spec: TableCardSpec): Promise<void> {
  const custom = Object.values(spec.texts).filter((t) => t.show && t.font !== "serif" && t.font !== "sans-serif");
  if (custom.length === 0) return;
  if (!document.querySelector('link[href^="/fonts/fonts.css"]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/fonts/fonts.css";
    const loaded = new Promise<void>((resolve, reject) => {
      link.onload = () => resolve();
      link.onerror = () => reject(new Error("Font kartu tidak dapat dimuat."));
    });
    document.head.appendChild(link);
    await loaded;
  }
  await Promise.all(custom.map((t) => document.fonts.load(fontString(t, 100))));
}

/** Gambar dan font template dimuat; hasilnya diteruskan ke `drawTableCard`. */
export async function prepareTableCard(spec: TableCardSpec): Promise<Map<string, HTMLImageElement>> {
  const [images] = await Promise.all([
    Promise.all(cardImageUrls(spec).map(async (url) => [url, await loadCardImage(url)] as const)),
    ensureFonts(spec),
  ]);
  return new Map(images);
}

/**
 * Menggambar kartu ke seluruh kanvas `ctx`. `scale` adalah ukuran kanvas dibanding ukuran cetak; hanya jarak huruf
 * (piksel cetak) yang perlu diskalakan, ukuran lain sudah relatif terhadap kanvas.
 */
export function drawTableCard(
  ctx: CanvasRenderingContext2D,
  spec: TableCardSpec,
  content: TableCardContent,
  images: Map<string, HTMLImageElement>,
  scale = 1,
): void {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;

  ctx.fillStyle = spec.background.color;
  ctx.fillRect(0, 0, W, H);
  const bgImage = spec.background.image && images.get(spec.background.image.url);
  if (spec.background.image && bgImage) {
    // Menutupi seluruh kartu (cover) tanpa mengubah rasio gambar.
    const ratio = Math.max(W / bgImage.naturalWidth, H / bgImage.naturalHeight);
    const w = bgImage.naturalWidth * ratio;
    const h = bgImage.naturalHeight * ratio;
    ctx.save();
    ctx.globalAlpha = spec.background.image.opacity;
    ctx.drawImage(bgImage, (W - w) / 2, (H - h) / 2, w, h);
    ctx.restore();
  }

  if (spec.frame.show) {
    ctx.strokeStyle = spec.frame.color;
    ctx.lineWidth = W * spec.frame.width;
    ctx.strokeRect(W * spec.frame.insetX, H * spec.frame.insetY, W - W * spec.frame.insetX * 2, H - H * spec.frame.insetY * 2);
  }

  for (const layer of spec.ornaments) {
    const img = images.get(layer.url);
    if (!img) continue;
    const w = W * layer.width;
    const h = (w * img.naturalHeight) / img.naturalWidth;
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.drawImage(img, W * layer.x - w / 2, H * layer.y - h / 2, w, h);
    ctx.restore();
  }

  const margin = W * CONTENT_MARGIN;
  const innerW = W - margin * 2;
  const boxSize = innerW * spec.qr.size;
  const boxX = (W - boxSize) / 2;
  const boxY = margin + H * spec.qr.top;
  ctx.save();
  ctx.fillStyle = spec.qr.boxColor;
  if (spec.qr.shadow) {
    ctx.shadowColor = QR_SHADOW.color;
    ctx.shadowBlur = W * QR_SHADOW.blur;
    ctx.shadowOffsetY = H * QR_SHADOW.offsetY;
  }
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxSize, boxSize, W * spec.qr.radius);
  ctx.fill();
  ctx.restore();
  if (content.qr) {
    const pad = boxSize * spec.qr.padding;
    ctx.drawImage(content.qr, boxX + pad, boxY + pad, boxSize - pad * 2, boxSize - pad * 2);
  }

  ctx.textAlign = "center";
  let anchor = boxY + boxSize;
  const block = (t: CardText, value: string, y: number) => {
    if (!t.show || !value) return y;
    ctx.fillStyle = t.color;
    ctx.font = fontString(t, W);
    ctx.letterSpacing = `${t.letterSpacing * scale}px`;
    const lines = wrapCanvasText(ctx, t.uppercase ? value.toUpperCase() : value, innerW);
    lines.forEach((line, i) => ctx.fillText(line, W / 2, y + i * H * t.lineHeight));
    return y + (lines.length - 1) * H * t.lineHeight;
  };
  const { eyebrow, title, date, instruction, footer } = spec.texts;
  anchor = block(eyebrow, content.eyebrow, anchor + H * eyebrow.offset);
  anchor = block(title, content.title, anchor + H * title.offset);
  anchor = block(date, content.date, anchor + H * date.offset);
  block(instruction, content.instruction, anchor + H * instruction.offset);
  if (footer.show && footer.text) {
    ctx.fillStyle = footer.color;
    ctx.font = fontString(footer, W);
    ctx.letterSpacing = `${footer.letterSpacing * scale}px`;
    ctx.fillText(footer.uppercase ? footer.text.toUpperCase() : footer.text, W / 2, H - margin - H * footer.offset);
  }
}

/** PNG siap cetak (300 DPI) pada ukuran kertas yang dipilih. */
export async function renderTableCardPng(spec: TableCardSpec, content: TableCardContent, size: CardSize): Promise<string> {
  const { width, height } = CARD_SIZES[size];
  const images = await prepareTableCard(spec);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Peramban tidak mendukung kanvas.");
  drawTableCard(ctx, spec, content, images, 1);
  return canvas.toDataURL("image/png");
}
