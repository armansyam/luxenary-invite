import type { CSSProperties } from "react";
import type { OpeningGalleryPalette } from "@/lib/openingTemplate/spec";

/**
 * Palet halaman kamera (`/sharemoment`) dan galeri (`/memories`) tamu. Keduanya mengikuti template Layar Pembuka yang
 * dipilih klien (`featureSettings.memoriesOpeningLayout`, palet di `spec.gallery`), sehingga tamu tidak berpindah dari
 * kamera terang ke galeri gelap. Komponen memakai token `var(--mg-*)`.
 */
export function memoriesPaletteStyle(palette: OpeningGalleryPalette): CSSProperties {
  return {
    "--mg-bg": palette.bg,
    "--mg-surface": palette.surface,
    "--mg-surface-muted": palette.surfaceMuted,
    "--mg-border": palette.border,
    "--mg-text": palette.text,
    "--mg-text-muted": palette.textMuted,
    "--mg-text-subtle": palette.textSubtle,
    "--mg-accent": palette.accent,
  } as CSSProperties;
}
