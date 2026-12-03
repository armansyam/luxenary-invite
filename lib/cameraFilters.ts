/**
 * Akses preset filter kamera tamu di database (`camera_filter_presets`). Dipakai halaman kamera, dasbor Momen, dan tab
 * admin "Fitur & Tampilan". Cache 30 detik per worker; worker yang menyimpan mengosongkan cachenya seketika, worker lain
 * mengikuti paling lambat 30 detik kemudian.
 */
import { prisma } from "@/lib/prisma";
import type { MemoriesFilterPreset } from "@/lib/memoriesFilters";
import { parseFilmLook } from "@/lib/filmLookSchema";

/** Preset bawaan untuk undangan yang belum memilih filter, sama dengan perilaku sebelum preset pindah ke database. */
export const DEFAULT_CAMERA_FILTER_KEY = "aura_90s";

export interface CameraFilter extends MemoriesFilterPreset {
  dbId: string;
  planTypes: string[];
  isActive: boolean;
  sortOrder: number;
}

const CACHE_TTL_MS = 30_000;
let cache: { at: number; filters: CameraFilter[] } | null = null;

export function invalidateCameraFilters(): void {
  cache = null;
}

type PresetRow = {
  id: string; key: string; name: string; subName: string; description: string; badge: string;
  look: unknown; planTypes: string[]; isActive: boolean; sortOrder: number;
};

export function toCameraFilter(row: PresetRow): CameraFilter {
  const look = parseFilmLook(row.look);
  // Baris rusak di database adalah galat data, bukan alasan diam-diam memakai preset lain.
  if (!look.ok) throw new Error(`Preset filter "${row.key}" tidak valid: ${look.error}`);
  return {
    ...look.value,
    id: row.key,
    dbId: row.id,
    name: row.name,
    subName: row.subName,
    desc: row.description,
    badge: row.badge,
    planTypes: row.planTypes,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
  };
}

/** Semua preset, termasuk yang nonaktif, urut sesuai admin. */
export async function listCameraFilters(): Promise<CameraFilter[]> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.filters;
  const rows = await prisma.cameraFilterPreset.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  const filters = rows.map(toCameraFilter);
  cache = { at: Date.now(), filters };
  return filters;
}

const allowedFor = (filter: CameraFilter, planType: string | null | undefined) =>
  filter.planTypes.length === 0 || (!!planType && filter.planTypes.includes(planType.toUpperCase()));

/** Preset yang boleh dipilih klien untuk paket undangannya. */
export async function selectableCameraFilters(planType: string | null | undefined): Promise<CameraFilter[]> {
  return (await listCameraFilters()).filter((f) => f.isActive && allowedFor(f, planType));
}

export async function isSelectableCameraFilter(key: unknown, planType: string | null | undefined): Promise<boolean> {
  if (typeof key !== "string") return false;
  return (await selectableCameraFilters(planType)).some((f) => f.id === key);
}

/**
 * Preset untuk kamera tamu. Preset yang sudah dipilih tetap dipakai walau kemudian dinonaktifkan admin, agar acara
 * yang berjalan tidak berubah filter. Key yang sudah dihapus atau belum diisi memakai preset bawaan.
 */
export async function resolveCameraFilter(key: string | null | undefined): Promise<CameraFilter> {
  const filters = await listCameraFilters();
  const found = (key && filters.find((f) => f.id === key)) || filters.find((f) => f.id === DEFAULT_CAMERA_FILTER_KEY);
  if (!found) throw new Error(`Preset filter bawaan "${DEFAULT_CAMERA_FILTER_KEY}" tidak ada di database.`);
  return found;
}

/** Bentuk yang dikirim ke komponen klien: tanpa kolom internal database. */
export function toClientPreset(filter: CameraFilter): MemoriesFilterPreset {
  const { dbId: _dbId, planTypes: _planTypes, isActive: _isActive, sortOrder: _sortOrder, ...preset } = filter;
  return preset;
}

/** Untuk daftar: data LUT diganti `lutInfo`; pratinjau mengambil datanya lewat rute LUT. */
export function withoutLutData<T extends MemoriesFilterPreset>(preset: T): T {
  if (!preset.lut) return preset;
  const { lut, ...rest } = preset;
  return { ...rest, lutInfo: lut.name ? { size: lut.size, name: lut.name } : { size: lut.size } } as T;
}
