import sharp from "sharp";

// Kamera menghasilkan 810x1080; foto dari galeri HP dikecilkan browser ke lebar 1080. Sisi 1440 meloloskan keduanya
// tanpa diperkecil lagi, sementara kiriman langsung ke API (melewati kompresi browser) tetap berakhir di ukuran yang sama.
const MAX_EDGE_PX = 1440;
// Menolak bom dekompresi: berkas kecil yang mengaku beresolusi raksasa.
const MAX_INPUT_PIXELS = 40_000_000;

export class GuestMemoryImageError extends Error {}

/**
 * Menulis ulang foto tamu menjadi JPEG berukuran terbatas. Metadata (EXIF, termasuk lokasi GPS) tidak ikut tersalin
 * karena sharp hanya menyimpannya bila diminta. JPEG, bukan WebP, karena foto ini diunduh klien dalam ZIP dan dicetak.
 */
export async function normalizeGuestMemoryPhoto(input: Buffer): Promise<Buffer> {
  try {
    return await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: MAX_EDGE_PX, height: MAX_EDGE_PX, fit: "inside", withoutEnlargement: true })
      .flatten({ background: { r: 255, g: 255, b: 255 } })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch (err) {
    throw new GuestMemoryImageError(err instanceof Error ? err.message : String(err));
  }
}
