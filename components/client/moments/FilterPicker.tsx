"use client";

import { useEffect, useRef, useState } from "react";
import FilmLookPreviewLayers from "@/app/components/features/FilmLookPreviewLayers";
import { applyFilmLook } from "@/lib/filmLook";
import type { MemoriesFilterPreset } from "@/lib/memoriesFilters";

// Foto contoh bila klien belum mengunggah foto sampul kamera.
const SAMPLE_PHOTO = "/assets/homepage/exp_memory_03.webp";
const PREVIEW_WIDTH = 720;

interface FilterPickerProps {
  filters: readonly MemoriesFilterPreset[];
  activeId: string;
  photoUrl?: string;
  disabled?: boolean;
  onSelect: (id: string) => void;
}

/**
 * Daftar filter + satu pratinjau dengan slider sebelum/sesudah. Pratinjau diolah dengan `applyFilmLook`, fungsi yang sama
 * dengan kamera tamu, jadi hasilnya sama dengan foto tamu. Foto lintas domain tanpa CORS tidak bisa dibaca kanvas;
 * untuk itu pratinjau memakai pendekatan CSS seperti layar bidik kamera.
 */
export default function FilterPicker({ filters, activeId, photoUrl, disabled, onSelect }: FilterPickerProps) {
  const active = filters.find((f) => f.id === activeId) ?? filters[0];
  const src = photoUrl || SAMPLE_PHOTO;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [cssFallback, setCssFallback] = useState(false);
  const [split, setSplit] = useState(50);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setImage(img);
    img.onerror = () => setImage(null);
    img.src = src;
    setCssFallback(false);
  }, [src]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!image || !canvas || cssFallback) return;
    const width = Math.min(PREVIEW_WIDTH, image.naturalWidth);
    const height = Math.round((image.naturalHeight * width) / image.naturalWidth);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, width, height);
    try {
      const pixels = ctx.getImageData(0, 0, width, height);
      applyFilmLook(pixels.data, width, height, active, { seed: 7 });
      ctx.putImageData(pixels, 0, 0);
    } catch (err) {
      // Kanvas "tainted" (server foto tidak mengirim CORS): piksel tidak boleh dibaca peramban.
      if (err instanceof DOMException && err.name === "SecurityError") setCssFallback(true);
      else throw err;
    }
  }, [image, active, cssFallback]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 sm:gap-4">
      <div className="space-y-1.5">
        <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 select-none">
          {/* Sebelum: foto asli di kiri garis */}
          <img src={src} alt="Foto sebelum filter" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
          {/* Sesudah: hasil filter di kanan garis */}
          <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
            {cssFallback ? (
              <>
                <img src={src} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ filter: active.color }} draggable={false} />
                <FilmLookPreviewLayers look={active} />
              </>
            ) : (
              <canvas ref={canvasRef} aria-label={`Foto dengan filter ${active.name}`} className="absolute inset-0 w-full h-full object-cover" />
            )}
          </div>
          <div className="absolute inset-y-0 w-0.5 bg-white/90 shadow pointer-events-none" style={{ left: `${split}%` }} />
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white shadow-md border border-stone-200 flex items-center justify-center pointer-events-none"
            style={{ left: `${split}%` }}
          >
            <svg className="w-4 h-4 text-stone-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7l-4 5 4 5M16 7l4 5-4 5" /></svg>
          </div>
          <span className="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-950/60 text-white">Sebelum</span>
          <span className="absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-950/60 text-white">Sesudah</span>
          <input
            type="range"
            min={0}
            max={100}
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
            aria-label="Geser untuk membandingkan sebelum dan sesudah filter"
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
          />
        </div>
        <p className="text-[10px] text-stone-500 leading-snug">
          {photoUrl ? "Pratinjau memakai foto sampul kamera Anda." : "Pratinjau memakai foto contoh. Unggah foto sampul kamera untuk melihat filter di foto Anda."}
        </p>
      </div>

      <div role="radiogroup" aria-label="Filter kamera" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-1 content-start md:max-h-[560px] md:overflow-y-auto md:pr-1">
        {filters.map((flt) => {
          const isSelected = flt.id === active.id;
          return (
            <button
              key={flt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(flt.id)}
              disabled={disabled}
              className={`w-full min-w-0 text-left px-3 py-1.5 rounded-xl border transition cursor-pointer flex items-center gap-2.5 disabled:cursor-wait ${
                isSelected ? "bg-amber-50/90 border-amber-700 ring-1 ring-amber-700" : "bg-white border-stone-200 hover:border-stone-300"
              }`}
            >
              <span className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 ${isSelected ? "border-amber-700 bg-amber-700 shadow-[inset_0_0_0_2px_white]" : "border-stone-300"}`} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className={`text-xs font-bold ${isSelected ? "text-amber-950" : "text-stone-900"}`}>{flt.name}</span>
                  <span className="text-[10px] text-stone-400 font-mono truncate">{flt.subName}</span>
                </span>
                <span className="block text-[11px] text-stone-500 leading-snug truncate">{flt.desc}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
