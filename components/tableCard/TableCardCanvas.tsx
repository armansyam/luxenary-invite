"use client";

import { useEffect, useRef, useState } from "react";
import { drawTableCard, prepareTableCard, type TableCardContent } from "@/lib/tableCard/render";
import { CARD_SIZES, type CardSize, type TableCardSpec } from "@/lib/tableCard/spec";

/** Lebar kanvas pratinjau; cukup tajam untuk layar retina tanpa memakan memori ukuran cetak penuh. */
const PREVIEW_WIDTH = 720;

/**
 * Pratinjau Kartu Meja QR dengan penggambar yang sama dengan PNG cetak (lib/tableCard/render.ts), diperkecil. Dipakai
 * studio cetak klien dan builder admin.
 */
export default function TableCardCanvas({ spec, content, size, label }: { spec: TableCardSpec; content: TableCardContent; size: CardSize; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const { width, height } = CARD_SIZES[size];
    prepareTableCard(spec).then(
      (images) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!alive || !canvas || !ctx) return;
        canvas.width = PREVIEW_WIDTH;
        canvas.height = Math.round((height * PREVIEW_WIDTH) / width);
        drawTableCard(ctx, spec, content, images, PREVIEW_WIDTH / width);
        setError(null);
      },
      (err: Error) => alive && setError(err.message),
    );
    return () => {
      alive = false;
    };
  }, [spec, content, size]);

  return (
    <div className="relative w-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Pratinjau kartu ${label} ukuran ${size}`}
        className="w-full h-auto rounded-xl shadow-lg border border-stone-200 bg-white"
        style={{ aspectRatio: `${CARD_SIZES[size].width} / ${CARD_SIZES[size].height}` }}
      />
      {error && <p className="absolute inset-x-2 bottom-2 text-center text-[11px] font-semibold px-2 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200">{error}</p>}
    </div>
  );
}
