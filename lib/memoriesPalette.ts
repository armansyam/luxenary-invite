import type { CSSProperties } from "react";

/**
 * Palet halaman kamera (`/sharemoment`) dan galeri (`/memories`) tamu. Keduanya mengikuti tata letak Layar Pembuka yang
 * dipilih klien (`featureSettings.memoriesOpeningLayout`), sehingga tamu tidak berpindah dari kamera terang ke galeri gelap.
 * Komponen memakai token `var(--mg-*)`; nilainya hanya ditulis di sini.
 */
export const MEMORIES_OPENING_LAYOUTS = ["editorial_showcase", "cinematic_hero", "polaroid_nostalgia"] as const;
export type MemoriesOpeningLayout = (typeof MEMORIES_OPENING_LAYOUTS)[number];

type PaletteToken = "bg" | "surface" | "surface-muted" | "border" | "text" | "text-muted" | "text-subtle" | "accent";

const PALETTES: Record<MemoriesOpeningLayout, Record<PaletteToken, string>> = {
  editorial_showcase: {
    bg: "#f9f6f0",
    surface: "#ffffff",
    "surface-muted": "#f1ece2",
    border: "#e7e0d3",
    text: "#1c1917",
    "text-muted": "#57534e",
    "text-subtle": "#6f6862",
    accent: "#92400e",
  },
  polaroid_nostalgia: {
    bg: "#ede8df",
    surface: "#f8f5ef",
    "surface-muted": "#e2dbcf",
    border: "#d6cfc2",
    text: "#1c1917",
    "text-muted": "#57534e",
    "text-subtle": "#665f59",
    accent: "#92400e",
  },
  cinematic_hero: {
    bg: "#0c0a09",
    surface: "#1c1917",
    "surface-muted": "#292524",
    border: "#2e2a27",
    text: "#fafaf9",
    "text-muted": "#a8a29e",
    "text-subtle": "#8f8882",
    accent: "#fbbf24",
  },
};

export function resolveMemoriesLayout(value: unknown): MemoriesOpeningLayout {
  return (MEMORIES_OPENING_LAYOUTS as readonly string[]).includes(value as string) ? (value as MemoriesOpeningLayout) : "editorial_showcase";
}

/** Gaya inline yang memasang token `--mg-*` untuk tata letak tersebut. */
export function memoriesPaletteStyle(layout: unknown): CSSProperties {
  const palette = PALETTES[resolveMemoriesLayout(layout)];
  return Object.fromEntries(Object.entries(palette).map(([token, value]) => [`--mg-${token}`, value])) as CSSProperties;
}
