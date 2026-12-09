/**
 * Ukuran dan magnet untuk Tata Letak Elemen di Editor Master. Geser elemen disimpan dalam persen ukuran elemen itu
 * sendiri (`translate: x% y%`), jadi semua hitungan di sini memakai piksel pratinjau lalu dikonversi balik ke persen.
 */
import type { ElementEdit } from "@/lib/masterOverrideCss";

export interface ElementMeasure {
  /** Lebar/tinggi elemen sebelum `scale`, dasar persen geser. */
  w: number;
  h: number;
  /** Titik tengah elemen di posisi aslinya (tanpa geser), koordinat viewport pratinjau. */
  cx0: number;
  cy0: number;
  /** Setengah lebar/tinggi kotak yang terlihat (sudah termasuk scale dan putar). */
  hw: number;
  hh: number;
  /** Kotak acuan: sampul untuk elemen sampul, seksi terdekat untuk elemen lain. */
  container: { left: number; top: number; width: number; height: number };
  xs: number[];
  ys: number[];
}

export interface SnapHit {
  delta: number;
  line: number;
}

const SNAP_NEIGHBOURS = 40;

function boxLines(r: { left: number; top: number; width: number; height: number }, xs: number[], ys: number[]) {
  if (r.width <= 0 || r.height <= 0) return;
  xs.push(r.left, r.left + r.width / 2, r.left + r.width);
  ys.push(r.top, r.top + r.height / 2, r.top + r.height);
}

export function measureElement(doc: Document, el: Element, edit: ElementEdit): ElementMeasure {
  const svgEl = el as unknown as SVGGraphicsElement;
  const ctm = typeof svgEl.getBBox === "function" && el.namespaceURI === "http://www.w3.org/2000/svg" && el.tagName.toLowerCase() !== "svg" ? svgEl.getScreenCTM() : null;
  const rect = el.getBoundingClientRect();
  let w: number;
  let h: number;
  if (ctm) {
    const box = svgEl.getBBox();
    const k = Math.hypot(ctm.a, ctm.b) / edit.scale;
    w = box.width * k;
    h = box.height * k;
  } else {
    w = rect.width / edit.scale;
    h = rect.height / edit.scale;
  }
  w = w || 1;
  h = h || 1;
  const cx0 = rect.left + rect.width / 2 - (edit.x / 100) * w;
  const cy0 = rect.top + rect.height / 2 - (edit.y / 100) * h;

  const view = doc.defaultView;
  const vw = doc.documentElement.clientWidth || view?.innerWidth || 0;
  const vh = doc.documentElement.clientHeight || view?.innerHeight || 0;
  const host = el.closest("#coverScreen, .cover-screen, .cover-overlay") ?? el.closest("section");
  const hr = host?.getBoundingClientRect();
  const container = hr && hr.width > 0 && hr.height > 0 ? { left: hr.left, top: hr.top, width: hr.width, height: hr.height } : { left: 0, top: 0, width: vw, height: vh };

  const xs: number[] = [vw / 2];
  const ys: number[] = [];
  boxLines(container, xs, ys);
  const parent = el.parentElement;
  if (parent && parent !== doc.body) boxLines(parent.getBoundingClientRect(), xs, ys);
  let n = 0;
  for (const sib of Array.from(parent?.children ?? [])) {
    if (sib === el || n >= SNAP_NEIGHBOURS) continue;
    n += 1;
    boxLines(sib.getBoundingClientRect(), xs, ys);
  }
  return { w, h, cx0, cy0, hw: rect.width / 2, hh: rect.height / 2, container, xs, ys };
}

/** Garis acuan terdekat untuk tepi kiri/atas, tengah, atau tepi kanan/bawah elemen dalam jarak `tolerance` piksel. */
export function snapAxis(center: number, half: number, lines: number[], tolerance: number): SnapHit | null {
  let best: SnapHit | null = null;
  for (const line of lines) {
    for (const point of [center - half, center, center + half]) {
      const delta = line - point;
      if (Math.abs(delta) <= tolerance && (!best || Math.abs(delta) < Math.abs(best.delta))) best = { delta, line };
    }
  }
  return best;
}

const GUIDE_ID = "lux-me-guides";

export function showGuides(doc: Document, xLine: number | null, yLine: number | null) {
  let layer = doc.getElementById(GUIDE_ID);
  if (xLine === null && yLine === null) {
    layer?.remove();
    return;
  }
  if (!layer) {
    layer = doc.createElement("div");
    layer.id = GUIDE_ID;
    layer.setAttribute("style", "position:fixed;inset:0;pointer-events:none;z-index:2147483647;");
    doc.body.appendChild(layer);
  }
  const line = (vertical: boolean, at: number) =>
    `<div style="position:absolute;${vertical ? `left:${at}px;top:0;bottom:0;width:0;border-left` : `top:${at}px;left:0;right:0;height:0;border-top`}:1px dashed var(--accent, currentColor);opacity:.9"></div>`;
  layer.innerHTML = (xLine !== null ? line(true, xLine) : "") + (yLine !== null ? line(false, yLine) : "");
}
