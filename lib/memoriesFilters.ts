/**
 * Tipe preset filter kamera tamu. Datanya ada di tabel `camera_filter_presets` (lib/cameraFilters.ts), dikelola di tab
 * admin "Fitur & Tampilan"; olah foto ada di `lib/filmLook.ts`. Nama preset sengaja tanpa merek film.
 */

/** Warna RGB 0–255 dan kekuatan 0–1. */
export type Tint = readonly [r: number, g: number, b: number, strength: number];

/** Titik kurva nada [masuk, keluar], 0–255, urut menurut nilai masuk. */
export type CurvePoints = ReadonlyArray<readonly [input: number, output: number]>;

export type HslBand = "red" | "yellow" | "green" | "cyan" | "blue" | "magenta";

/** Penyesuaian satu rentang warna, seperti panel HSL Lightroom. */
export interface HslAdjust {
  /** Geser hue dalam derajat, mis. -15 menggeser hijau ke arah toska. */
  hue?: number;
  /** -1–1: tambah/kurangi saturasi relatif. */
  sat?: number;
  /** -1–1: terang/gelapkan warna ini (tidak menyentuh abu-abu). */
  light?: number;
}

/** LUT 3D dari berkas `.cube` (lib/cubeLut.ts): `size`³ titik RGB 8-bit, base64, merah tercepat. */
export interface StoredLut {
  size: number;
  data: string;
  /** Nama berkas asal, untuk ditampilkan di editor admin. */
  name?: string;
}

export interface FilmLook {
  /** LUT 3D, diterapkan sebelum langkah lain; layar bidik tidak bisa menampilkannya (hanya hasil foto). */
  lut?: StoredLut;
  /** Rantai fungsi filter CSS (lib/cssColorFilter.ts); juga dipakai pratinjau layar bidik. */
  color: string;
  /** Penyesuaian per rentang warna; inti karakter stok film (mis. hijau toska ala film Jepang). */
  hsl?: Partial<Record<HslBand, HslAdjust>>;
  /** Kurva nada utama dan per kanal; kanal sendiri menghasilkan bayangan/sorotan berwarna. */
  curves?: { all?: CurvePoints; r?: CurvePoints; g?: CurvePoints; b?: CurvePoints };
  /** Warna yang diberikan ke bagian gelap foto. */
  shadowTint?: Tint;
  /** Warna yang diberikan ke bagian terang foto. */
  highlightTint?: Tint;
  /** 0–0.15: hitam diangkat seperti cetakan film. */
  fade?: number;
  /** 0–0.08: kekuatan grain monokrom. */
  grain?: number;
  /** 0–0.6: kegelapan tepi foto. */
  vignette: number;
}

/** Bentuk preset yang dikirim ke klien; `id` adalah key preset (Invitation.featureSettings.memoriesFilter). */
export interface MemoriesFilterPreset extends FilmLook {
  id: string;
  name: string;
  subName: string;
  desc: string;
  badge: string;
  /**
   * Diisi di daftar (dasbor, admin) sebagai pengganti `lut`: data LUT ±140 KB per preset diambil terpisah hanya saat
   * preset itu dipratinjau. Halaman kamera menerima `lut` lengkap.
   */
  lutInfo?: { size: number; name?: string };
}
