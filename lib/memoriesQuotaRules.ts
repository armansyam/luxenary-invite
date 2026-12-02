/**
 * Kuota kamera tamu yang wajib diisi admin untuk setiap paket yang memuat Galeri Kenangan. Kunci: `memories_<field>_tierN`.
 * Dipakai validasi `/api/admin/settings` dan form harga paket, jadi tanpa impor server.
 */
export const MEMORIES_QUOTA_RULES = [
  { field: "total_quota", label: "Total Foto Acara", min: 1, max: 100_000 },
  { field: "max_contributors", label: "Maks. Kontributor", min: 1, max: 10_000 },
  { field: "shots_quota", label: "Jatah Foto per Tamu", min: 1, max: 30 },
] as const;

export type MemoriesQuotaRule = (typeof MEMORIES_QUOTA_RULES)[number];

export function isValidMemoriesQuotaValue(rule: MemoriesQuotaRule, raw: string): boolean {
  const value = raw.trim();
  return /^\d+$/.test(value) && Number(value) >= rule.min && Number(value) <= rule.max;
}
