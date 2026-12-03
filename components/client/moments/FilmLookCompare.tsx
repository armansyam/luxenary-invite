"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import FilmLookPreviewLayers from "@/app/components/features/FilmLookPreviewLayers";
import { applyFilmLook } from "@/lib/filmLook";
import type { FilmLook, StoredLut } from "@/lib/memoriesFilters";

const PREVIEW_WIDTH = 720;

/** Satu permintaan per URL selama halaman terbuka; URL admin membawa nomor versi sehingga LUT baru diambil ulang. */
const lutRequests = new Map<string, Promise<StoredLut | null>>();
function loadLut(url: string): Promise<StoredLut | null> {
  let request = lutRequests.get(url);
  if (!request) {
    request = fetch(url).then(async (res) => {
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || `HTTP ${res.status}`);
      return (body?.lut ?? null) as StoredLut | null;
    });
    request.catch(() => lutRequests.delete(url));
    lutRequests.set(url, request);
  }
  return request;
}

/**
 * Foto sebelum/sesudah dengan garis geser. Sisi "sesudah" diolah `applyFilmLook`, fungsi yang sama dengan kamera tamu,
 * jadi hasilnya sama dengan foto tamu. Foto lintas domain tanpa CORS tidak bisa dibaca kanvas; untuk itu dipakai
 * pendekatan CSS seperti layar bidik kamera. Dipakai dasbor Momen (FilterPicker) dan editor preset di admin.
 */
export default function FilmLookCompare({ look: baseLook, label, src, lutUrl }: { look: FilmLook; label: string; src: string; lutUrl?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [cssFallback, setCssFallback] = useState(false);
  const [split, setSplit] = useState(50);
  const [fetchedLut, setFetchedLut] = useState<{ url: string; lut: StoredLut | null; error?: string } | null>(null);

  useEffect(() => {
    if (!lutUrl) return;
    let alive = true;
    loadLut(lutUrl).then(
      (lut) => alive && setFetchedLut({ url: lutUrl, lut }),
      (err: Error) => alive && setFetchedLut({ url: lutUrl, lut: null, error: err.message }),
    );
    return () => {
      alive = false;
    };
  }, [lutUrl]);

  const lutState = !lutUrl ? null : fetchedLut?.url === lutUrl ? fetchedLut : "loading";
  const lutPending = lutState === "loading";
  const lutError = lutState && lutState !== "loading" ? lutState.error : undefined;
  // Objek look harus stabil agar LUT yang sudah diurai (WeakMap di lib/filmLook) dipakai ulang saat slider digeser.
  const look = useMemo<FilmLook>(
    () => (lutState && lutState !== "loading" && lutState.lut ? { ...baseLook, lut: lutState.lut } : baseLook),
    [baseLook, lutState],
  );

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
    if (!image || !canvas || cssFallback || lutPending) return;
    const width = Math.min(PREVIEW_WIDTH, image.naturalWidth);
    const height = Math.round((image.naturalHeight * width) / image.naturalWidth);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, width, height);
    try {
      const pixels = ctx.getImageData(0, 0, width, height);
      applyFilmLook(pixels.data, width, height, look, { seed: 7 });
      ctx.putImageData(pixels, 0, 0);
    } catch (err) {
      // Kanvas "tainted" (server foto tidak mengirim CORS): piksel tidak boleh dibaca peramban.
      if (err instanceof DOMException && err.name === "SecurityError") setCssFallback(true);
      else throw err;
    }
  }, [image, look, cssFallback, lutPending]);

  return (
    <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 select-none">
      <img src={src} alt="Foto sebelum filter" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
        {cssFallback ? (
          <>
            <img src={src} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ filter: look.color }} draggable={false} />
            <FilmLookPreviewLayers look={look} />
          </>
        ) : (
          <canvas ref={canvasRef} aria-label={`Foto dengan filter ${label}`} className="absolute inset-0 w-full h-full object-cover" />
        )}
      </div>
      <div className="absolute inset-y-0 w-0.5 bg-white/90 shadow pointer-events-none" style={{ left: `${split}%` }} />
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white shadow-md border border-stone-200 flex items-center justify-center pointer-events-none"
        style={{ left: `${split}%` }}
      >
        <svg className="w-4 h-4 text-stone-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7l-4 5 4 5M16 7l4 5-4 5" /></svg>
      </div>
      {(lutPending || lutError || (cssFallback && (lutUrl || look.lut))) && (
        <span className="absolute bottom-2 inset-x-2 text-center text-[10px] font-semibold px-2 py-1 rounded-lg bg-stone-950/70 text-white pointer-events-none">
          {lutPending ? "Memuat LUT..." : lutError ? `LUT gagal dimuat: ${lutError}` : "Pratinjau tanpa LUT (foto ini tidak bisa diolah peramban)."}
        </span>
      )}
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
  );
}
