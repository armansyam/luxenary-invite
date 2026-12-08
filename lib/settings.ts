import { prisma } from "./prisma";
import { logger } from "./logger";
import { getDynamicServerRootDomain } from "./serverDomainUtils";
import { normalizePlanType } from "./planUtils";
import { formatRetentionLabel, parseLifecycleSettings } from "./lifecycleDates";
import { parseEnabledEventTypes } from "./invitationUtils";
import { sanitizeGa4MeasurementId, sanitizeMetaPixelId, sanitizeTikTokPixelId } from "./pixelValidation";
import { MEMORIES_QUOTA_RULES, isValidMemoriesQuotaValue } from "./memoriesQuotaRules";
import { TEASER_VIDEO_MB, TEASER_VIDEO_SECONDS } from "./videoTeaser";

export interface PricingPackageItem {
  id: "TIER_1" | "TIER_2" | "TIER_3";
  name: string;
  price: number;
  desc: string;
  features: string[];
  capabilities: string[];
  themes: string[];
  badge?: string;
  color: string;
  isFeatured?: boolean;
}

export type ServiceStatusMode = "OPEN" | "CLOSED_ORDER" | "MAINTENANCE" | "COMING_SOON";

export interface ServiceStatusSettings {
  mode: ServiceStatusMode;
  isOpen: boolean;
  title: string;
  message: string;
  reopenDate?: string;
  contactWa?: string;
}

export interface PublicPlatformSettings {
  platformName: string;
  heroTagline: string;
  heroSubtitle: string;
  pricingSubtitle?: string;
  supportEmail: string;
  supportWhatsapp: string;
  packages: PricingPackageItem[];
  paymentMode: "GATEWAY" | "MANUAL";
  promoEnabled: boolean;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  bankInstructions: string;
  subdomainGraceDays: number;
  galleryRetentionDays: number;
  archiveRetentionDays: number;
  customDomainRetentionDays: number;
  freeDraftRetentionDays: number;
  freeDraftMaxPhotos: number;
  galleryExtensionPricePerMonth: number;
  customDomainEnabled: boolean;
  enabledEventTypes: string[];
  addonMemoriesTopupEnabled: boolean;
  addonMemoriesTopupPhotos: number;
  addonMemoriesTopupPrice: number;
  memoriesNotifyMilestones: number[];
  paymentGatewayFeePercent: number;
  paymentGatewayFeePayer: "BUYER" | "MERCHANT";
  waTemplateMessage: string;
  maxUploadMb: number;
  maxVideoUploadMb: number;
  maxPhotoUploadMb: number;
  maxGuestMemoryUploadMb: number;
  maxTeaserVideoMb: number;
  maxTeaserVideoSeconds: number;
  cnameTarget: string;
  serverPublicIp: string;
  landingFeature1Title: string;
  landingFeature1Desc: string;
  landingFeature2Title: string;
  landingFeature2Desc: string;
  landingFeature3Title: string;
  landingFeature3Desc: string;
  metaPixelId: string;
  tiktokPixelId: string;
  ga4MeasurementId: string;
  serviceStatus: ServiceStatusSettings;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const settingsCache = new Map<string, CacheEntry<string>>();
let allSettingsCache: CacheEntry<Record<string, string>> | null = null;
const SETTINGS_CACHE_TTL_MS = 60 * 1000; // 60-second TTL

export function invalidateSettingsCache(key?: string): void {
  if (key) {
    settingsCache.delete(key);
  } else {
    settingsCache.clear();
  }
  allSettingsCache = null;
}

export async function getAdminSetting(key: string, defaultValue = ""): Promise<string> {
  const now = Date.now();
  const cached = settingsCache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  try {
    const setting = await prisma.adminSetting.findUnique({ where: { key } });
    const val = setting?.value ?? defaultValue;
    settingsCache.set(key, { value: val, expiresAt: now + SETTINGS_CACHE_TTL_MS });
    return val;
  } catch (err) {
    logger.error("Settings", "Pengaturan gagal dibaca; nilai bawaan dipakai", err, { key });
    return defaultValue;
  }
}

export async function getEnabledEventTypes(): Promise<string[]> {
  return parseEnabledEventTypes(await getAdminSetting("enabled_event_types"));
}

export async function getServiceAvailability(): Promise<ServiceStatusSettings> {
  const mode = ((await getAdminSetting("service_status_mode", "OPEN")) as ServiceStatusMode) || "OPEN";
  const isOpen = mode === "OPEN";
  const rawTitle = await getAdminSetting("service_status_title", "");
  const rawMsg = await getAdminSetting("service_status_message", "");
  const reopenDate = await getAdminSetting("service_status_reopen_date", "");
  const contactWa = await getAdminSetting("service_status_contact_wa", "");

  const fallbackTitles: Record<ServiceStatusMode, string> = {
    OPEN: "Layanan Beroperasi Normal",
    CLOSED_ORDER: "Pemesanan Ditutup Sementara",
    MAINTENANCE: "Sistem Dalam Pemeliharaan",
    COMING_SOON: "Segera Hadir",
  };

  const fallbackMessages: Record<ServiceStatusMode, string> = {
    OPEN: "Pendaftaran akun baru dan pembuatan pesanan undangan dibuka normal.",
    CLOSED_ORDER: "Mohon maaf, kuota pemesanan undangan baru saat ini telah penuh demi menjaga standar kualitas dan ketepatan pengerjaan. Klien terdaftar tetap dapat masuk dan mengelola undangan seperti biasa.",
    MAINTENANCE: "Kami sedang melakukan pemeliharaan berkala untuk meningkatkan stabilitas sistem. Pendaftaran akun baru ditangguhkan sementara.",
    COMING_SOON: "Platform undangan digital mewah sedang mempersiapkan perilisan versi terbaru. Pantau terus pembaruan kami.",
  };

  return {
    mode,
    isOpen,
    title: rawTitle.trim() || fallbackTitles[mode] || fallbackTitles.OPEN,
    message: rawMsg.trim() || fallbackMessages[mode] || fallbackMessages.OPEN,
    reopenDate: reopenDate.trim() || undefined,
    contactWa: contactWa.trim() || undefined,
  };
}

/** Batas berkas mentah Kamera Momen sebelum dikompres ulang di server (`max_guest_memory_upload_mb`). */
export const GUEST_MEMORY_UPLOAD_MB_DEFAULT = 5;
export const GUEST_MEMORY_UPLOAD_MB_MIN = 1;
export const GUEST_MEMORY_UPLOAD_MB_MAX = 10;

export function parseGuestMemoryUploadMb(raw: string | undefined): number {
  const parsed = Number.parseInt(String(raw ?? "").trim(), 10);
  if (!Number.isInteger(parsed) || parsed < GUEST_MEMORY_UPLOAD_MB_MIN || parsed > GUEST_MEMORY_UPLOAD_MB_MAX) {
    return GUEST_MEMORY_UPLOAD_MB_DEFAULT;
  }
  return parsed;
}

function parseBoundedInt(raw: string | undefined, bounds: { default: number; min: number; max: number }): number {
  const parsed = Number.parseInt(String(raw ?? "").trim(), 10);
  return Number.isInteger(parsed) && parsed >= bounds.min && parsed <= bounds.max ? parsed : bounds.default;
}

export const parseTeaserVideoMb = (raw: string | undefined) => parseBoundedInt(raw, TEASER_VIDEO_MB);
export const parseTeaserVideoSeconds = (raw: string | undefined) => parseBoundedInt(raw, TEASER_VIDEO_SECONDS);

/**
 * Single Source of Truth for Platform & Pricing Settings
 * Dibaca langsung dari tabel admin_settings (PostgreSQL).
 */
export async function getPublicPlatformSettings(): Promise<PublicPlatformSettings> {
  const now = Date.now();
  let map: Record<string, string> = {};
  let themes: any[] = [];
  try {
    if (allSettingsCache && allSettingsCache.expiresAt > now) {
      map = { ...allSettingsCache.value };
    } else {
      const all = await prisma.adminSetting.findMany();
      all.forEach((s) => {
        map[s.key] = s.value;
      });
      allSettingsCache = { value: map, expiresAt: now + SETTINGS_CACHE_TTL_MS };
    }
    
    themes = await prisma.theme.findMany({
      where: { isActive: true },
      select: { name: true, series: true }
    });
  } catch (e) {
    logger.error("Settings", "Data tema untuk pengaturan publik gagal dibaca", e);
  }



  const lifecycle = parseLifecycleSettings(map);
  const galleryLabel = formatRetentionLabel(lifecycle.galleryRetentionDays);
  const archiveLabel = formatRetentionLabel(lifecycle.archiveRetentionDays);
  const resolveRetentionTokens = (text: string) =>
    text.replace(/\{\{archiveRetention\}\}/g, archiveLabel).replace(/\{\{galleryRetention\}\}/g, galleryLabel);

  const activeDomain = await getDynamicServerRootDomain();

  // Kapasitas yang diiklankan memakai aturan yang sama dengan getPlanMemoriesQuota (yang menegakkannya).
  const planTotalPhotos = (planId: string): number => {
    const total = map[`memories_total_quota_${planId}`]?.trim() ? parseInt(map[`memories_total_quota_${planId}`], 10) : NaN;
    if (Number.isFinite(total)) return Math.max(0, total);
    return DEFAULT_MEMORIES_QUOTAS[normalizePlanType(`TIER_${planId.slice(-1)}`)].totalQuota;
  };

  const parseFeatures =(key: string, defaultFirstLine: string, caps: string[], planId: string) => {
    let rawList: string[];
    if (map[key]) {
      rawList = map[key].split("\n").map(s => s.trim()).filter(s => s.length > 0);
    } else {
      rawList = [
        defaultFirstLine,
        "Pengiriman undangan & buku tamu WhatsApp tanpa batas",
        "Formulir konfirmasi kehadiran (RSVP) & ucapan doa",
        "Galeri foto, cerita cinta & pemutar musik latar",
        `Alamat tautan khusus (namakamu.${activeDomain})`,
      ];
      if (caps.includes("qr_checkin")) {
        rawList.push("Sistem Resepsionis & Check-In Tamu dengan QR Code");
      }
      if (caps.includes("guest_memories")) {
        rawList.push(`Kamera Digital Tamu bergaya analog (Kapasitas Total ${planTotalPhotos(planId)} Foto)`);
      }
      if (caps.includes("custom_domain")) {
        rawList.push("Dukungan integrasi domain website pribadi (.com / .id)");
      }
    }

    const hasGalleryItem = rawList.some(item => /galeri\s+kenangan|guest\s+memories|guest\s*gal|guest\s*camera|disposable\s*camera|kamera/i.test(item));
    if (caps.includes("guest_memories") && !hasGalleryItem) {
      rawList.push(`Guest Camera — Kamera Saku Tamu (Kapasitas Total ${planTotalPhotos(planId)} Foto — Aktif ${galleryLabel} setelah acara)`);
    }

    // Hanya tangani string lama yang masih menggabungkan 1 baris (legacy combined) jika ada
    const separatedList: string[] = [];
    for (const item of rawList) {
      if (/masa\s*aktif\s*undangan.*galeri.*(cold\s*storage|nas)/i.test(item)) {
        separatedList.push(`Masa aktif undangan ${archiveLabel} (archive)`);
        if (caps.includes("guest_memories")) {
          separatedList.push(`Penyimpanan galeri foto tamu ${galleryLabel} (unduh ZIP)`);
        }
      } else {
        separatedList.push(item);
      }
    }

    const isLocalDevDomain = !activeDomain || activeDomain.includes("localhost") || activeDomain.includes("127.0.0.1") || activeDomain.includes("192.168.") || activeDomain.includes(":");
    const targetDomain = isLocalDevDomain ? "domainanda.id" : activeDomain;
    const nameTier1 = map["name_tier1"] || "Serenade";
    const nameTier2 = map["name_tier2"] || "Symphony";

    const quotaLabel = planTotalPhotos(planId).toLocaleString("id-ID");

    return separatedList.map(item => {
      let resolvedItem = resolveRetentionTokens(item).replace(/\{\{memoriesQuota\}\}/g, quotaLabel);
      if (resolvedItem.includes(".luxvite.id")) {
        resolvedItem = resolvedItem.replace(/\.luxvite\.id/g, `.${targetDomain}`);
      }
      if (resolvedItem.includes(".domain.id")) {
        resolvedItem = resolvedItem.replace(/\.domain\.id/g, `.${targetDomain}`);
      }
      // Dynamic cross-tier naming
      if (resolvedItem.includes("Paket Serenade") && nameTier1 !== "Serenade") {
        resolvedItem = resolvedItem.replace(/Paket Serenade/g, `Paket ${nameTier1}`);
      }
      if (resolvedItem.includes("Paket Symphony") && nameTier2 !== "Symphony") {
        resolvedItem = resolvedItem.replace(/Paket Symphony/g, `Paket ${nameTier2}`);
      }
      return resolvedItem;
    });
  };

  // Satu nilai rusak di admin tidak boleh menjatuhkan landing, paket, dan /api/public/settings sekaligus.
  const parseCaps = (key: string, fallback: string[]): string[] => {
    if (!map[key]) return fallback;
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(map[key]);
    } catch (err) {
      logger.error("Settings", "Pengaturan kapabilitas paket bukan JSON; kapabilitas bawaan dipakai", err, { key });
      return fallback;
    }
    if (Array.isArray(parsed)) return parsed;
    logger.error("Settings", "Pengaturan kapabilitas paket bukan array; kapabilitas bawaan dipakai", undefined, { key });
    return fallback;
  };
  const capsTier1 = parseCaps("capabilities_tier1", DEFAULT_PLAN_CAPABILITIES.TIER_1);
  const capsTier2 = parseCaps("capabilities_tier2", DEFAULT_PLAN_CAPABILITIES.TIER_2);
  const capsTier3 = parseCaps("capabilities_tier3", DEFAULT_PLAN_CAPABILITIES.TIER_3);

  const allActiveThemeNames = themes.map(t => t.name);

  return {
    platformName: map["platform_name"] || "Sistem Undangan",
    heroTagline: map["hero_tagline"] || "Undangan Digital Elegan, Hangat & Berkelas",
    heroSubtitle:
      map["hero_subtitle"] ||
      "Didesain khusus dengan sentuhan estetika mewah dan eksklusif. Hadirkan pengalaman berkesan dengan layout split desktop, custom subdomain, buku tamu real-time, dan video booth ucapan.",
    pricingSubtitle: resolveRetentionTokens(
      map["pricing_subtitle"] ||
        `Biaya satu kali bayar dengan masa aktif undangan ${archiveLabel} (archive), dan penyimpanan galeri foto tamu ${galleryLabel}.`
    ),
    supportEmail: map["support_email"] || "",
    supportWhatsapp: map["support_whatsapp"] || "",
    paymentMode: ((map["payment_mode"] === "MANUAL" ? "MANUAL" : "GATEWAY") as "GATEWAY" | "MANUAL"),
    promoEnabled: map["promo_enabled"] === "true",
    bankName: map["bank_name"] || "",
    // JANGAN hardcode nomor rekening — jika kosong, UI wajib tampilkan pesan konfigurasi belum lengkap
    bankAccountNumber: map["bank_account_number"] || "",
    bankAccountHolder: map["bank_account_holder"] || "",
    bankInstructions:
      map["bank_instructions"] ||
      "Silakan transfer tepat sesuai total tagihan invoice. Setelah transfer, unggah foto bukti transfer di bawah ini untuk diverifikasi admin.",
    subdomainGraceDays: lifecycle.subdomainGraceDays,
    galleryRetentionDays: lifecycle.galleryRetentionDays,
    archiveRetentionDays: lifecycle.archiveRetentionDays,
    customDomainRetentionDays: lifecycle.customDomainRetentionDays,
    freeDraftRetentionDays: lifecycle.freeDraftRetentionDays,
    freeDraftMaxPhotos: (() => {
      const parsed = Number.parseInt(map["free_draft_max_photos"] || "", 10);
      return Number.isFinite(parsed) && parsed >= 1 ? parsed : 3;
    })(),
    galleryExtensionPricePerMonth: Number(map["gallery_extension_price_per_month"] || 50000),
    customDomainEnabled: map["custom_domain_enabled"] !== "false",
    enabledEventTypes: parseEnabledEventTypes(map["enabled_event_types"]),
    addonMemoriesTopupEnabled: map["addon_memories_topup_enabled"] !== "false",
    addonMemoriesTopupPhotos: Number(map["addon_memories_topup_photos"] || 100),
    addonMemoriesTopupPrice: Number(map["addon_memories_topup_price"] || 35000),
    memoriesNotifyMilestones: (map["memories_notify_milestones"] || "50,80,100")
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n) && n > 0 && n <= 100)
      .sort((a, b) => a - b),
    // Sama dengan computeGatewayCharge (lib/paymentFees.ts): nilai yang ditampilkan harus nilai yang ditagihkan.
    paymentGatewayFeePercent: map["payment_gateway_fee_percent"] && !isNaN(Number(map["payment_gateway_fee_percent"])) ? Number(map["payment_gateway_fee_percent"]) : 0.7,
    paymentGatewayFeePayer: map["payment_fee_payer"] === "BUYER" ? "BUYER" : "MERCHANT",
    // Kosong = admin belum menetapkan template; Buku Tamu klien lalu memakai preset sesuai jenis acara (lib/waPresets.ts).
    waTemplateMessage: map["wa_template_message"]?.trim() || "",
    maxUploadMb: Number(map["max_upload_mb"] || 5),
    maxVideoUploadMb: Number(map["max_video_upload_mb"] || 50),
    maxPhotoUploadMb: Number(map["max_photo_upload_mb"] || 15),
    maxGuestMemoryUploadMb: parseGuestMemoryUploadMb(map["max_guest_memory_upload_mb"]),
    maxTeaserVideoMb: parseTeaserVideoMb(map["max_teaser_video_mb"]),
    maxTeaserVideoSeconds: parseTeaserVideoSeconds(map["max_teaser_video_seconds"]),
    cnameTarget: map["cname_target"] || "",
    serverPublicIp: map["server_public_ip"] || "",
    landingFeature1Title: map["landing_feature_1_title"] || "Desain Kalandra, Aurelia & Prameswari",
    landingFeature1Desc: map["landing_feature_1_desc"] || "Estetika natural dengan split view desktop, transisi foto section overlap, audio player autoplay, dan CSS scroll snap mulus.",
    landingFeature2Title: map["landing_feature_2_title"] || "Manajemen Tamu & WhatsApp",
    landingFeature2Desc: map["landing_feature_2_desc"] || "Generator link pintar per tamu, form RSVP dengan QR Code terintegrasi, dan auto-redirect kirim undangan via WhatsApp.",
    landingFeature3Title: map["landing_feature_3_title"] || "Buku Tamu Digital (QR Code)",
    landingFeature3Desc: map["landing_feature_3_desc"] || "Manajemen check-in tamu VIP secara real-time di resepsionis menggunakan scanner QR Code pintar.",
    metaPixelId: sanitizeMetaPixelId(map["meta_pixel_id"]),
    tiktokPixelId: sanitizeTikTokPixelId(map["tiktok_pixel_id"]),
    ga4MeasurementId: sanitizeGa4MeasurementId(map["ga4_measurement_id"]),
    packages: [
      {
        id: "TIER_1",
        name: map["name_tier1"] || "Serenade",
        price: Number(map["price_tier1"] || 0),
        desc: map["desc_tier1"] || "Paket Intim & Esensial — Undangan Digital Berkelas, Musik & RSVP Online",
        themes: allActiveThemeNames,
        features: parseFeatures("features_tier1", `Bebas pilih seluruh koleksi tema desain (${allActiveThemeNames.length} Tema)`, capsTier1, "tier1"),
        capabilities: capsTier1,
        color: "amber",
        isFeatured: false,
      },
      {
        id: "TIER_2",
        name: map["name_tier2"] || "Symphony",
        price: Number(map["price_tier2"] || 0),
        desc: map["desc_tier2"] || "Paket Harmoni Pesta — Dilengkapi Resepsionis QR Check-In & Kamera Momen Tamu",
        themes: allActiveThemeNames,
        features: parseFeatures("features_tier2", `Bebas pilih seluruh koleksi tema desain (${allActiveThemeNames.length} Tema)`, capsTier2, "tier2"),
        capabilities: capsTier2,
        color: "slate",
        isFeatured: false,
      },
      {
        id: "TIER_3",
        name: map["name_tier3"] || "Eternity",
        price: Number(map["price_tier3"] || 0),
        desc: map["desc_tier3"] || "Paket Mahakarya Abadi — All-Inclusive dengan Custom Domain Pribadi (.com/.id) & Kuota Maksimal",
        themes: allActiveThemeNames,
        features: parseFeatures("features_tier3", `Bebas pilih seluruh koleksi tema desain (${allActiveThemeNames.length} Tema)`, capsTier3, "tier3"),
        capabilities: capsTier3,
        badge: "Terpopuler",
        color: "purple",
        isFeatured: true,
      },
    ],
    serviceStatus: {
      mode: ((map["service_status_mode"] as ServiceStatusMode) || "OPEN"),
      isOpen: !map["service_status_mode"] || map["service_status_mode"] === "OPEN",
      title: (map["service_status_title"] || "").trim() || (
        map["service_status_mode"] === "CLOSED_ORDER" ? "Pemesanan Ditutup Sementara" :
        map["service_status_mode"] === "MAINTENANCE" ? "Sistem Dalam Pemeliharaan" :
        map["service_status_mode"] === "COMING_SOON" ? "Segera Hadir" : "Layanan Beroperasi Normal"
      ),
      message: (map["service_status_message"] || "").trim() || (
        map["service_status_mode"] === "CLOSED_ORDER" ? "Mohon maaf, kuota pemesanan undangan baru saat ini telah penuh demi menjaga standar kualitas dan ketepatan pengerjaan. Klien terdaftar tetap dapat masuk dan mengelola undangan seperti biasa." :
        map["service_status_mode"] === "MAINTENANCE" ? "Kami sedang melakukan pemeliharaan berkala untuk meningkatkan stabilitas sistem. Pendaftaran akun baru ditangguhkan sementara." :
        map["service_status_mode"] === "COMING_SOON" ? "Platform undangan digital mewah sedang mempersiapkan perilisan versi terbaru. Pantau terus pembaruan kami." : "Pendaftaran akun baru dan pembuatan pesanan undangan dibuka normal."
      ),
      reopenDate: (map["service_status_reopen_date"] || "").trim() || undefined,
      contactWa: (map["service_status_contact_wa"] || "").trim() || undefined,
    },
  };
}

export interface SmtpSettings {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
  smtpFromEmail: string;
  smtpFromName: string;
}

/**
 * Kredensial SMTP khusus pemakaian server (pengirim email). Sengaja terpisah dari getPublicPlatformSettings, yang
 * dikirim apa adanya ke klien oleh /api/public/settings.
 */
export async function getSmtpSettings(): Promise<SmtpSettings> {
  const [host, port, user, password, fromEmail, fromName, platformName] = await Promise.all(
    ["smtp_host", "smtp_port", "smtp_user", "smtp_password", "smtp_from_email", "smtp_from_name", "platform_name"].map((key) =>
      getAdminSetting(key, "")
    )
  );
  return {
    smtpHost: host,
    smtpPort: Number(port || 587),
    smtpUser: user,
    smtpPassword: password,
    smtpFromEmail: fromEmail,
    smtpFromName: fromName || platformName || "Billing",
  };
}

/**
 * Checks whether a given planType has a specific capability.
 * Reads dynamically from AdminSetting DB with sensible fallbacks.
 */
export async function hasPlanCapability(planType: string | null | undefined, capability: string): Promise<boolean> {
  // Klien tanpa planType (belum berlangganan) tidak punya capability apapun
  if (planType == null) return false;

  const canonical = normalizePlanType(planType);
  const tierKey = canonical.toLowerCase().replace("_", ""); // "tier1", "tier2", "tier3"
  try {
    const setting = await prisma.adminSetting.findFirst({
      where: {
        key: {
          in: [
            `capabilities_${tierKey}`,
            `capabilities_${canonical.toLowerCase()}`,
          ]
        }
      }
    });
    if (setting?.value) {
      const caps = JSON.parse(setting.value);
      if (Array.isArray(caps)) {
        return caps.includes(capability);
      }
    }
  } catch (err) {
    logger.warn("Settings", `Gagal membaca kapabilitas ${capability} dari AdminSetting, memakai default`, { error: String(err) });
  }

  return (DEFAULT_PLAN_CAPABILITIES[canonical] || []).includes(capability);
}

/** Kapabilitas paket bila `capabilities_tierN` kosong atau rusak. */
export const DEFAULT_PLAN_CAPABILITIES: Record<"TIER_1" | "TIER_2" | "TIER_3", string[]> = {
  TIER_1: ["music", "gallery"],
  TIER_2: ["music", "gallery", "qr_checkin", "guest_memories"],
  TIER_3: ["music", "gallery", "qr_checkin", "guest_memories", "custom_domain"],
};

function parseCapabilityList(raw: string, canonical: "TIER_1" | "TIER_2" | "TIER_3"): string[] {
  if (!raw) return DEFAULT_PLAN_CAPABILITIES[canonical];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_PLAN_CAPABILITIES[canonical];
  } catch {
    return DEFAULT_PLAN_CAPABILITIES[canonical];
  }
}

/**
 * Pesan galat bila simpanan admin meninggalkan paket bergaleri kenangan tanpa kuota yang sah; null bila aman.
 * Nilai yang tidak dikirim dibaca dari database, sehingga mencentang fitur tanpa mengisi kuota tetap tertolak.
 */
export async function findMemoriesQuotaSettingsError(updates: Array<{ key?: unknown; value?: unknown } | null>): Promise<string | null> {
  const tiers = ["tier1", "tier2", "tier3"] as const;
  const keys = tiers.flatMap((tier) => [`capabilities_${tier}`, ...MEMORIES_QUOTA_RULES.map((rule) => `memories_${rule.field}_${tier}`)]);
  const incoming = new Map<string, string>();
  for (const u of updates) {
    if (typeof u?.key === "string" && keys.includes(u.key)) incoming.set(u.key, String(u.value ?? "").trim());
  }
  if (incoming.size === 0) return null;

  const stored = new Map(
    (await prisma.adminSetting.findMany({ where: { key: { in: keys } }, select: { key: true, value: true } })).map((s) => [s.key, s.value.trim()]),
  );
  const valueOf = (key: string) => incoming.get(key) ?? stored.get(key) ?? "";

  for (const [index, tier] of tiers.entries()) {
    const canonical = `TIER_${index + 1}` as "TIER_1" | "TIER_2" | "TIER_3";
    if (!parseCapabilityList(valueOf(`capabilities_${tier}`), canonical).includes("guest_memories")) continue;
    for (const rule of MEMORIES_QUOTA_RULES) {
      if (!isValidMemoriesQuotaValue(rule, valueOf(`memories_${rule.field}_${tier}`))) {
        return `Tier ${index + 1}: ${rule.label} wajib diisi angka ${rule.min}–${rule.max.toLocaleString("id-ID")} karena Galeri Kenangan aktif.`;
      }
    }
  }
  return null;
}

/** Bawaan kuota kamera tamu per paket bila pengaturan belum diisi; sama dengan nilai seed (prisma/defaultSettings.ts). */
const DEFAULT_MEMORIES_QUOTAS: Record<"TIER_1" | "TIER_2" | "TIER_3", { totalQuota: number; shotsQuota: number }> = {
  TIER_1: { totalQuota: 0, shotsQuota: 0 },
  TIER_2: { totalQuota: 200, shotsQuota: 5 },
  TIER_3: { totalQuota: 500, shotsQuota: 15 },
};

export interface PlanMemoriesQuota {
  totalQuota: number;
  shotsQuota: number;
  hasAccess: boolean;
  /** false bila paket punya Galeri Kenangan tetapi salah satu kuota ≤ 0: kamera ditutup, bukan dibuka tanpa batas. */
  isConfigured: boolean;
}

/**
 * Mengambil total kuota foto kamera tamu per paket secara dinamis dari database admin_settings.
 * Single Source of Truth untuk pembatasan resource server & quota tier.
 */
export async function getPlanMemoriesQuota(planType: string | null | undefined): Promise<PlanMemoriesQuota> {
  const canonical = normalizePlanType(planType);
  const hasAccess = await hasPlanCapability(canonical, "guest_memories");
  if (!hasAccess) {
    return { totalQuota: 0, shotsQuota: 0, hasAccess: false, isConfigured: false };
  }

  const tierKey = canonical.toLowerCase().replace("_", ""); // "tier1", "tier2", "tier3"
  const [totalQuotaSetting, shotsQuotaSetting] = await Promise.all([
    prisma.adminSetting.findUnique({ where: { key: `memories_total_quota_${tierKey}` } }),
    prisma.adminSetting.findUnique({ where: { key: `memories_shots_quota_${tierKey}` } }),
  ]);

  const fallback = DEFAULT_MEMORIES_QUOTAS[canonical];
  const positiveInt = (value: string | undefined) => {
    const parsed = parseInt(value ?? "", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };

  const configuredShots = positiveInt(shotsQuotaSetting?.value);
  const shotsQuota = configuredShots ?? fallback.shotsQuota;

  const configuredTotal = totalQuotaSetting?.value?.trim() ? parseInt(totalQuotaSetting.value, 10) : NaN;
  const totalQuota = Number.isFinite(configuredTotal)
    ? Math.max(0, configuredTotal)
    : fallback.totalQuota;

  const isConfigured = totalQuota > 0 && shotsQuota > 0;
  if (!isConfigured) {
    logger.warn("Settings", "Paket memuat Galeri Kenangan tetapi kuota kamera belum diatur; unggahan ditolak", { planType: canonical, totalQuota, shotsQuota });
  }
  return { totalQuota, shotsQuota, hasAccess: true, isConfigured };
}

