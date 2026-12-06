import { logger } from "@/lib/logger";
import { normalizeFeatureUrls, safeMediaUrl } from "@/lib/safeUrl";
import { parseBgPhotoTone, parseBgScrim } from "@/lib/bgPhotoTone";
import { EDITABLE_TEXT_KEYS, MAX_DECORATIVE_LABEL_LENGTH } from "@/lib/themeBuilder/spec";
import { sanitizeGiftRegistryItems } from "@/lib/giftRegistry";
import { normalizeInvitationLocale } from "@/lib/themeEngine/locale";
import { FILTER_KEY_PATTERN } from "@/lib/filmLookSchema";

type FeatureSettings = Record<string, any>;

const isPlainObject = (value: unknown): value is FeatureSettings =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Kolom Invitation.featureSettings (jsonb) dapat NULL, dan body permintaan dapat mengirim string JSON.
 * `typeof null === "object"`, sehingga pola `typeof x === "object" ? x : JSON.parse(x)` mengembalikan null
 * dan membuat pembacaan properti berikutnya melempar TypeError. Selalu mengembalikan objek.
 */
export function parseFeatureSettings(raw: unknown): FeatureSettings {
  if (isPlainObject(raw)) return raw;
  if (typeof raw !== "string" || raw.trim() === "") return {};
  try {
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? parsed : {};
  } catch (err) {
    logger.warn("FeatureSettings", "JSON featureSettings korup, memakai objek kosong", { error: (err as Error).message });
    return {};
  }
}

/**
 * Cek bentuk key saja (sinkron). Keberadaan dan status aktif dicek lewat `isSelectableCameraFilter`;
 * key yang sudah tidak ada memakai preset bawaan di kamera (`resolveCameraFilter`).
 */
export const isValidMemoriesFilter = (value: unknown): boolean =>
  typeof value === "string" && FILTER_KEY_PATTERN.test(value);

/** Jatah foto per tamu: bilangan bulat 1-30. */
export const isValidShotsQuota = (value: unknown): boolean =>
  (typeof value === "number" || typeof value === "string") && Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 30;

/** Batas kontributor dari klien: bilangan bulat ≥ 1; batas paket tetap berlaku lewat effectiveMaxContributors. */
export const isValidMaxContributors = (value: unknown): boolean =>
  (typeof value === "number" || typeof value === "string") && Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 10_000;

/** Jatah per tamu yang berlaku: setelan klien yang sah, selain itu bawaan paket. */
export function effectiveShotsQuota(fs: FeatureSettings, plan: { shotsQuota: number }): number {
  return isValidShotsQuota(fs.memoriesShotsQuota) ? Number(fs.memoriesShotsQuota) : plan.shotsQuota;
}

/** Batas kontributor yang berlaku: setelan klien yang sah, tidak pernah melebihi batas paket. */
export function effectiveMaxContributors(fs: FeatureSettings, plan: { maxContributors: number }): number {
  return isValidMaxContributors(fs.memoriesMaxContributors)
    ? Math.min(Number(fs.memoriesMaxContributors), plan.maxContributors)
    : plan.maxContributors;
}

/**
 * Nilai kamera dari klien yang tidak sah diganti nilai tersimpan sebelumnya (atau dibuang bila tidak ada),
 * sehingga PUT/PATCH featureSettings tidak dapat menembus validasi rute Momen.
 */
export function keepValidMemoriesSettings(merged: FeatureSettings, existing: FeatureSettings): FeatureSettings {
  const result: FeatureSettings = { ...merged };
  if (result.memoriesFilter !== undefined && !isValidMemoriesFilter(result.memoriesFilter)) {
    if (isValidMemoriesFilter(existing.memoriesFilter)) result.memoriesFilter = existing.memoriesFilter;
    else delete result.memoriesFilter;
  }
  if (result.memoriesShotsQuota !== undefined) {
    if (isValidShotsQuota(result.memoriesShotsQuota)) result.memoriesShotsQuota = Number(result.memoriesShotsQuota);
    else if (isValidShotsQuota(existing.memoriesShotsQuota)) result.memoriesShotsQuota = Number(existing.memoriesShotsQuota);
    else delete result.memoriesShotsQuota;
  }
  if (result.memoriesMaxContributors !== undefined) {
    if (isValidMaxContributors(result.memoriesMaxContributors)) result.memoriesMaxContributors = Number(result.memoriesMaxContributors);
    else if (isValidMaxContributors(existing.memoriesMaxContributors)) result.memoriesMaxContributors = Number(existing.memoriesMaxContributors);
    else delete result.memoriesMaxContributors;
  }
  return result;
}

/** Kunci label yang dapat disunting Studio (`customLabels.<kunci>`, sama dengan pola di lib/liveEditFields.ts). */
export const CUSTOM_LABEL_KEY_RE = /^[A-Za-z0-9_]{1,60}$/;
export const MAX_CUSTOM_LABEL_LENGTH = 1000;
export const MAX_CUSTOM_LABELS = 100;

/**
 * Label khusus dari klien: kunci sesuai pola Studio, nilai string maksimal 1000 karakter (teks hias 120), paling banyak
 * 100 kunci. Pelanggaran dijawab dengan galat yang ditampilkan Studio, bukan dibuang diam-diam, supaya klien tahu
 * teksnya tidak tersimpan. Nilai yang sama dengan yang sudah tersimpan selalu lolos supaya undangan lama dengan label
 * panjang tetap dapat disimpan.
 */
export function validateCustomLabels(merged: FeatureSettings, existing: FeatureSettings): { ok: true } | { ok: false; error: string } {
  if (merged.customLabels === undefined) return { ok: true };
  if (!isPlainObject(merged.customLabels)) return { ok: false, error: "Label undangan harus berupa objek." };
  const stored = isPlainObject(existing.customLabels) ? existing.customLabels : {};
  const entries = Object.entries(merged.customLabels);
  if (entries.length > MAX_CUSTOM_LABELS && entries.length > Object.keys(stored).length) {
    return { ok: false, error: `Label undangan paling banyak ${MAX_CUSTOM_LABELS}.` };
  }
  for (const [key, value] of entries) {
    if (value === stored[key]) continue;
    if (!CUSTOM_LABEL_KEY_RE.test(key)) return { ok: false, error: `Kunci label "${key.slice(0, 40)}" tidak dikenali.` };
    if (typeof value !== "string") return { ok: false, error: `Isi label ${key} harus berupa teks.` };
    const decorative = (EDITABLE_TEXT_KEYS as readonly string[]).includes(key);
    const max = decorative ? MAX_DECORATIVE_LABEL_LENGTH : MAX_CUSTOM_LABEL_LENGTH;
    if (value.length > max) {
      return { ok: false, error: decorative ? `Teks hias maksimal ${max} karakter (sekarang ${value.length}).` : `Label ${key} maksimal ${max} karakter (sekarang ${value.length}).` };
    }
  }
  return { ok: true };
}

/**
 * Menggabungkan featureSettings dari body PUT/PATCH (objek atau string JSON) ke yang tersimpan: URL disanitasi, fitur
 * berbayar di luar paket dimatikan untuk non-admin, dan pengaturan kamera yang tidak sah diganti nilai tersimpan.
 */
export async function mergeFeatureSettingsInput(
  stored: unknown,
  incoming: unknown,
  planType: string | null | undefined,
  isAdmin: boolean,
): Promise<{ ok: true; value: FeatureSettings } | { ok: false; error: string }> {
  let incomingObj: unknown = incoming;
  if (typeof incoming === "string") {
    try {
      incomingObj = JSON.parse(incoming || "{}");
    } catch {
      return { ok: false, error: "featureSettings bukan JSON yang valid." };
    }
  }
  if (!isPlainObject(incomingObj)) return { ok: false, error: "featureSettings harus berupa objek." };

  const existing = parseFeatureSettings(stored);
  let merged = normalizeFeatureUrls({ ...existing, ...incomingObj });
  // Studio mengirim seluruh objek label tetapi hanya pernah menulis kunci (tidak pernah menghapusnya). Digabung per kunci
  // supaya tab Studio yang basi tidak menghapus label yang baru diubah dari tab lain; kunci di input menang atas yang tersimpan.
  if (isPlainObject(incomingObj.customLabels) && isPlainObject(existing.customLabels)) {
    merged = { ...merged, customLabels: { ...existing.customLabels, ...incomingObj.customLabels } };
  }
  // Aturan yang sama dengan PATCH rute Momen; modal layar pembuka & layar sapa menyimpan media lewat rute ini.
  for (const key of [
    "memoriesCoverPhoto",
    "openingCoverPhoto",
    "openingBgVideo",
    "openingBgVideoMobile",
    "openingBgPoster",
    "welcomeBgPhoto",
    "welcomeBgVideo",
    "welcomeBgVideoMobile",
    "welcomeBgPoster",
  ]) {
    if (typeof merged[key] === "string") merged[key] = safeMediaUrl(merged[key]);
  }
  if ("welcomeGreetingText" in merged) {
    const clean = typeof merged.welcomeGreetingText === "string" ? merged.welcomeGreetingText.trim().slice(0, 60) : "";
    if (!clean) delete merged.welcomeGreetingText;
    else merged.welcomeGreetingText = clean;
  }
  if ("welcomeBgAnimation" in merged) {
    const v = merged.welcomeBgAnimation;
    if (v === "none" || v === "mist" || v === "gold_dust") merged.welcomeBgAnimation = v;
    else delete merged.welcomeBgAnimation;
  }
  if ("welcomeArrivalShimmer" in merged) {
    merged.welcomeArrivalShimmer = Boolean(merged.welcomeArrivalShimmer);
  }
  if ("bgPhotoTone" in merged) {
    const tone = parseBgPhotoTone(merged.bgPhotoTone);
    if (tone === 0) delete merged.bgPhotoTone;
    else merged.bgPhotoTone = tone;
  }
  if ("bgScrim" in merged) {
    const scrim = parseBgScrim(merged.bgScrim);
    if (scrim === null) delete merged.bgScrim;
    else merged.bgScrim = scrim;
  }
  if ("language" in merged) {
    merged.language = normalizeInvitationLocale(merged.language);
  }
  if ("giftRegistry" in merged) {
    merged.giftRegistry = sanitizeGiftRegistryItems(merged.giftRegistry);
  }
  const labels = validateCustomLabels(merged, existing);
  if (!labels.ok) return labels;
  if (!isAdmin) merged = await gateFeaturesByPlan(merged, planType);
  const kept = keepValidMemoriesSettings(merged, existing);
  // Cek bentuk saja tidak cukup: key harus preset yang ada dan aktif (aturan sama dengan PATCH Momen).
  if (kept.memoriesFilter !== undefined && kept.memoriesFilter !== existing.memoriesFilter) {
    const { isSelectableCameraFilter } = await import("@/lib/cameraFilters");
    if (!(await isSelectableCameraFilter(kept.memoriesFilter))) {
      if (existing.memoriesFilter !== undefined) kept.memoriesFilter = existing.memoriesFilter;
      else delete kept.memoriesFilter;
    }
  }
  // Template Kartu Meja QR dan Layar Pembuka: hanya template aktif (tab admin Fitur & Tampilan); pilihan lama yang
  // dinonaktifkan tetap tersimpan.
  for (const [field, kind] of [["memoriesCardLayout", "TABLE_QR"], ["memoriesOpeningLayout", "OPENING"], ["welcomeScreenLayout", "WELCOME"]] as const) {
    if (kept[field] === undefined || kept[field] === existing[field]) continue;
    const { isSelectableCardTemplate } = await import("@/lib/cardTemplates");
    if (!(await isSelectableCardTemplate(kept[field], kind))) {
      if (existing[field] !== undefined) kept[field] = existing[field];
      else delete kept[field];
    }
  }
  return { ok: true, value: kept };
}

/** Mematikan fitur berbayar yang tidak termasuk kapabilitas paket (tidak bisa dibuka lewat bypass API). */
async function gateFeaturesByPlan(features: FeatureSettings, planType: string | null | undefined): Promise<FeatureSettings> {
  const { hasPlanCapability } = await import("@/lib/settings");
  const gated: FeatureSettings = { ...features };
  if (gated.showQrCheckin && !(await hasPlanCapability(planType || "TIER_1", "qr_checkin"))) gated.showQrCheckin = false;
  if (gated.showGuestMemories && !(await hasPlanCapability(planType || "TIER_1", "guest_memories"))) gated.showGuestMemories = false;
  return gated;
}
