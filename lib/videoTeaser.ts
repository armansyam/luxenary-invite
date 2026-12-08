/**
 * Aturan tautan Video Teaser galeri (`featureSettings.videoGalleryUrl`), dipakai Studio, rute simpan undangan, dan mesin
 * tema. Modul ini tanpa impor server supaya Studio dapat menolak tautan yang sama sebelum disimpan.
 */

/**
 * Batas unggah Video Teaser (`max_teaser_video_mb`, `max_teaser_video_seconds` di admin_settings). Klien mengompres
 * videonya sendiri; server hanya memeriksa dan me-remux, jadi ukuran berkas = data yang diunduh setiap tamu. Ukuran
 * maksimal di bawah batas body 100 MB proxy Cloudflare (dikurangi overhead multipart).
 */
export const TEASER_VIDEO_MB = { default: 30, min: 5, max: 90 } as const;
export const TEASER_VIDEO_SECONDS = { default: 180, min: 15, max: 600 } as const;

const YOUTUBE_ID = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/;
const VIMEO_ID = /(?:vimeo\.com\/)(\d+)/;
const GOOGLE_DRIVE_HOST = /^(?:drive|docs)\.google\.com$/i;
const DIRECT_VIDEO_PATH = /\.(mp4|webm)$/i;

/** URL iframe YouTube/Vimeo, atau null bila tautan bukan video YouTube/Vimeo. */
export function videoEmbedUrl(url: string): string | null {
  const trimmed = (url || "").trim();
  if (!trimmed) return null;
  const yt = trimmed.match(YOUTUBE_ID);
  if (yt?.[1]) return `https://www.youtube.com/embed/${yt[1]}?enablejsapi=1&rel=0`;
  const vimeo = trimmed.match(VIMEO_ID);
  if (vimeo?.[1]) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

function parsedPath(url: string): { host: string; path: string } | null {
  try {
    const parsed = new URL(url, "http://localhost");
    return { host: parsed.hostname, path: parsed.pathname };
  } catch {
    return null;
  }
}

/** Berkas video yang bisa langsung diputar `<video>` (MP4/WebM), mis. hasil unggah Video Teaser. */
export function isDirectVideoFile(url: string): boolean {
  const p = parsedPath((url || "").trim());
  return Boolean(p && DIRECT_VIDEO_PATH.test(p.path));
}

/**
 * Pesan penolakan untuk tautan yang ditempel klien di tab Link, atau null bila tautan boleh disimpan. Berkas unggahan
 * tidak lewat sini: rute simpan memeriksanya sebagai unggahan milik undangan.
 */
export function videoLinkError(url: string): string | null {
  const trimmed = (url || "").trim();
  if (!trimmed || videoEmbedUrl(trimmed)) return null;
  const p = parsedPath(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`);
  if (p && GOOGLE_DRIVE_HOST.test(p.host)) {
    return "Video dari Google Drive tidak bisa diputar di undangan. Pakai link YouTube/Vimeo atau unggah file videonya.";
  }
  return "Link ini tidak dikenali. Gunakan link video YouTube atau Vimeo.";
}
