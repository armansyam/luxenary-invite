import type { FilmLook } from "@/lib/memoriesFilters";

// Grain statis dari SVG feTurbulence (tanpa berkas eksternal).
const GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/**
 * Pendekatan CSS untuk karakter film di atas video layar bidik. Memproses tiap frame video per piksel terlalu berat
 * di HP, jadi pratinjau hanya mendekati; foto tersimpan diolah utuh oleh `bakeFilmLook` (lib/filmLook.ts).
 */
export default function FilmLookPreviewLayers({ look }: { look: FilmLook }) {
  const { shadowTint, highlightTint, fade = 0, grain = 0, vignette } = look;
  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
      {shadowTint && (
        <div className="absolute inset-0" style={{ backgroundColor: `rgb(${shadowTint[0]}, ${shadowTint[1]}, ${shadowTint[2]})`, mixBlendMode: "screen", opacity: shadowTint[3] }} />
      )}
      {highlightTint && (
        <div className="absolute inset-0" style={{ backgroundColor: `rgb(${highlightTint[0]}, ${highlightTint[1]}, ${highlightTint[2]})`, mixBlendMode: "soft-light", opacity: Math.min(1, highlightTint[3] * 2) }} />
      )}
      {fade > 0 && (
        <div className="absolute inset-0" style={{ backgroundColor: `rgb(${Math.round(fade * 255)}, ${Math.round(fade * 255)}, ${Math.round(fade * 255)})`, mixBlendMode: "lighten" }} />
      )}
      {vignette > 0 && (
        <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at center, transparent 45%, rgba(0, 0, 0, ${vignette}) 100%)` }} />
      )}
      {grain > 0 && (
        <div className="absolute inset-0" style={{ backgroundImage: GRAIN_SVG, mixBlendMode: "overlay", opacity: Math.min(0.5, grain * 5) }} />
      )}
    </div>
  );
}
