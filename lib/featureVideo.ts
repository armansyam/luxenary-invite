/**
 * Spesifikasi & validator video latar pendek (maks 15 detik, tanpa suara, loop mulus + poster)
 * yang dipakai bersama oleh template Layar Sapa TV (`WELCOME`) dan Layar Pembuka (`OPENING`).
 * Modul murni tanpa dependensi Node (`fs`) agar aman diimpor komponen klien maupun server.
 */

export interface FeatureVideoSpec {
  /** Video utama resolusi hingga 1080p (`+faststart`, H.264 yuv420p, transisi loop mulus). */
  url: string;
  /** Video ringan 720p khusus layar ponsel (`<= 768px`). */
  mobileUrl: string;
  /** Gambar frame awal (`.webp`) sebagai penahan instan & cadangan hemat data / gerak dikurangi. */
  posterUrl: string;
  /** Kekuatan tampilan video latar (`0`–`1`). */
  opacity: number;
}

const LOCAL_VIDEO_RE = /^\/uploads\/theme-assets\/vid_[a-f0-9]{24}\.mp4(?:\?[A-Za-z0-9._~=&%-]*)?$/i;
const LOCAL_MOBILE_VIDEO_RE = /^\/uploads\/theme-assets\/vid_[a-f0-9]{24}-720p\.mp4(?:\?[A-Za-z0-9._~=&%-]*)?$/i;
const LOCAL_POSTER_RE = /^\/uploads\/theme-assets\/vid_[a-f0-9]{24}-poster\.webp(?:\?[A-Za-z0-9._~=&%-]*)?$/i;

const CDN_PATH_VIDEO_RE = /^\/theme-assets\/vid_[a-f0-9]{24}\.mp4$/i;
const CDN_PATH_MOBILE_VIDEO_RE = /^\/theme-assets\/vid_[a-f0-9]{24}-720p\.mp4$/i;
const CDN_PATH_POSTER_RE = /^\/theme-assets\/vid_[a-f0-9]{24}-poster\.webp$/i;

function configuredCdnOrigins(): Set<string> {
  const origins = new Set<string>();
  const candidates = [
    typeof process !== "undefined" ? process.env?.S3_CUSTOM_DOMAIN : undefined,
    typeof process !== "undefined" ? process.env?.S3_PUBLIC_URL : undefined,
    typeof process !== "undefined" ? process.env?.NEXT_PUBLIC_CDN_URL : undefined,
  ];
  for (const raw of candidates) {
    if (!raw || typeof raw !== "string") continue;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol === "https:") origins.add(parsed.origin.toLowerCase());
    } catch {
      // Abaikan nilai env yang bukan URL penuh
    }
  }
  return origins;
}

function matchesTemplateAssetUrl(value: unknown, localRe: RegExp, cdnPathRe: RegExp): value is string {
  if (typeof value !== "string" || !value.trim() || value.includes("..")) return false;
  const trimmed = value.trim();
  if (localRe.test(trimmed)) return true;
  const origins = configuredCdnOrigins();
  if (origins.size === 0) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && origins.has(parsed.origin.toLowerCase()) && cdnPathRe.test(parsed.pathname);
  } catch {
    return false;
  }
}

/** Validasi objek `backgroundVideo` pada spesifikasi template admin (`WELCOME` / `OPENING`). */
export function parseFeatureVideoSpec(input: unknown, defaultOpacity = 0.35): FeatureVideoSpec | null {
  if (input === null || input === undefined) return null;
  if (typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Video latar tidak valid.");
  }
  const obj = input as Record<string, unknown>;
  if (!matchesTemplateAssetUrl(obj.url, LOCAL_VIDEO_RE, CDN_PATH_VIDEO_RE)) {
    throw new Error("URL video latar harus berasal dari unggahan pustaka video fitur.");
  }
  if (!matchesTemplateAssetUrl(obj.mobileUrl, LOCAL_MOBILE_VIDEO_RE, CDN_PATH_MOBILE_VIDEO_RE)) {
    throw new Error("URL video latar 720p tidak valid.");
  }
  if (!matchesTemplateAssetUrl(obj.posterUrl, LOCAL_POSTER_RE, CDN_PATH_POSTER_RE)) {
    throw new Error("URL poster video latar tidak valid.");
  }
  const rawOpacity = obj.opacity === undefined ? defaultOpacity : obj.opacity;
  if (typeof rawOpacity !== "number" || !Number.isFinite(rawOpacity) || rawOpacity < 0 || rawOpacity > 1) {
    throw new Error("Kekuatan video latar harus angka 0–1.");
  }
  return {
    url: obj.url.trim(),
    mobileUrl: obj.mobileUrl.trim(),
    posterUrl: obj.posterUrl.trim(),
    opacity: rawOpacity,
  };
}

/** Membentuk `FeatureVideoSpec` dari unggahan klien (`featureSettings`) bila URL video utama tersedia. */
export function resolveClientFeatureVideo(
  videoUrl?: string | null,
  mobileUrl?: string | null,
  posterUrl?: string | null,
  opacity = 0.35,
): FeatureVideoSpec | null {
  const cleanUrl = typeof videoUrl === "string" ? videoUrl.trim() : "";
  if (!cleanUrl) return null;
  const cleanMobile = typeof mobileUrl === "string" && mobileUrl.trim() ? mobileUrl.trim() : cleanUrl;
  const cleanPoster = typeof posterUrl === "string" ? posterUrl.trim() : "";
  const clampedOpacity = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 0.35;
  return {
    url: cleanUrl,
    mobileUrl: cleanMobile,
    posterUrl: cleanPoster,
    opacity: clampedOpacity,
  };
}
