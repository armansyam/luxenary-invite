import { NextRequest, NextResponse } from "next/server";
import type { AdminSetting } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { routeError } from "@/lib/routeError";
import { readJsonBody } from "@/lib/requestBody";
import { adminActorId, requireAdminModule } from "@/lib/adminAuth";
import { getClientIp } from "@/lib/rateLimit";
import { logger } from "@/lib/logger";
import { findMemoriesQuotaSettingsError, invalidateSettingsCache, GUEST_MEMORY_UPLOAD_MB_MIN, GUEST_MEMORY_UPLOAD_MB_MAX } from "@/lib/settings";
import { TEASER_VIDEO_MB, TEASER_VIDEO_SECONDS } from "@/lib/videoTeaser";
import { EVENT_TYPES } from "@/lib/invitationUtils";
import { defaultAdminSettings } from "@/prisma/defaultSettings";
import { sanitizeGa4MeasurementId, sanitizeMetaPixelId, sanitizeTikTokPixelId } from "@/lib/pixelValidation";
import { validateMcpCouponLimitSetting } from "@/lib/mcpCouponLimits";

export const dynamic = "force-dynamic";

const SECRET_MASK = "••••••••••••";
const SECRET_SETTING_KEYS = new Set([
  "smtp_password",
  "midtrans_sandbox_server_key",
  "midtrans_sandbox_signature_key",
  "midtrans_production_server_key",
  "midtrans_production_signature_key",
]);
const AUDIT_VALUE_LENGTH = 120;

// Nilai bawaan diambil dari data seed yang sama dengan `prisma db seed`; salinan terpisah di sini sempat berbeda
// (mis. nas_archive_enabled dan custom_domain_enabled terbalik).
async function seedDefaultSettings() {
  for (const s of defaultAdminSettings) {
    await prisma.adminSetting.upsert({
      where: { key: s.key },
      create: { key: s.key, value: s.value, label: s.label, group: s.group || "general" },
      update: {},
    });
  }
}

export async function GET() {
  try {
    const guard = await requireAdminModule("settings");
    if (!guard.ok) return guard.response;

    const settingCount = await prisma.adminSetting.count();
    if (settingCount === 0) {
      await seedDefaultSettings();
    }
    const settings = await prisma.adminSetting.findMany({
      orderBy: [{ group: "asc" }, { key: "asc" }],
    });
    const maskedSettings = settings.map((s) =>
      SECRET_SETTING_KEYS.has(s.key) && s.value
        ? { ...s, value: SECRET_MASK }
        : s,
    );
    const grouped: Record<string, Record<string, string>> = {};
    for (const s of maskedSettings) {
      if (!grouped[s.group]) grouped[s.group] = {};
      grouped[s.group][s.key] = s.value;
    }
    return NextResponse.json(
      { success: true, settings: maskedSettings, grouped },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (error) {
    return routeError("AdminSettings", error, "Gagal memuat pengaturan");
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminModule("settings");
    if (!guard.ok) return guard.response;

    const body = await readJsonBody(req);
    const updates = Array.isArray(body) ? body : [body];
    const results: AdminSetting[] = [];

    // Nilai tanpa jenis acara yang dikenal akan dibaca sebagai "semua jenis acara"; tolak alih-alih membuka semuanya diam-diam.
    for (const u of updates) {
      if (u?.key === "meta_pixel_id") {
        const raw = String(u.value ?? "").trim();
        if (raw && !sanitizeMetaPixelId(raw)) {
          return NextResponse.json({ error: "Meta Pixel ID harus berupa 8–20 digit angka." }, { status: 400 });
        }
        u.value = raw;
      } else if (u?.key === "tiktok_pixel_id") {
        const raw = String(u.value ?? "").trim();
        if (raw && !sanitizeTikTokPixelId(raw)) {
          return NextResponse.json({ error: "TikTok Pixel ID harus berupa 10–30 karakter huruf/angka." }, { status: 400 });
        }
        u.value = raw;
      } else if (u?.key === "ga4_measurement_id") {
        const raw = String(u.value ?? "").trim().toUpperCase();
        if (raw && !sanitizeGa4MeasurementId(raw)) {
          return NextResponse.json({ error: "Google Analytics 4 Measurement ID harus berformat G-XXXXXXXX." }, { status: 400 });
        }
        u.value = raw;
      } else if (u?.key === "retention_free_draft_days") {
        const parsed = Number.parseInt(String(u.value ?? "").trim(), 10);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 365) {
          return NextResponse.json({ error: "Masa aktif draf gratis harus bilangan bulat 1 sampai 365 hari." }, { status: 400 });
        }
        u.value = String(parsed);
      } else if (u?.key === "free_draft_max_photos") {
        const parsed = Number.parseInt(String(u.value ?? "").trim(), 10);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
          return NextResponse.json({ error: "Batas foto draf gratis harus bilangan bulat 1 sampai 50." }, { status: 400 });
        }
        u.value = String(parsed);
      } else if (u?.key === "max_guest_memory_upload_mb") {
        const parsed = Number.parseInt(String(u.value ?? "").trim(), 10);
        if (!Number.isInteger(parsed) || parsed < GUEST_MEMORY_UPLOAD_MB_MIN || parsed > GUEST_MEMORY_UPLOAD_MB_MAX) {
          return NextResponse.json({ error: `Batas foto Kamera Momen harus bilangan bulat ${GUEST_MEMORY_UPLOAD_MB_MIN} sampai ${GUEST_MEMORY_UPLOAD_MB_MAX} MB.` }, { status: 400 });
        }
        u.value = String(parsed);
      } else if (u?.key === "max_teaser_video_mb" || u?.key === "max_teaser_video_seconds") {
        const bounds = u.key === "max_teaser_video_mb" ? TEASER_VIDEO_MB : TEASER_VIDEO_SECONDS;
        const unit = u.key === "max_teaser_video_mb" ? "MB" : "detik";
        const parsed = Number.parseInt(String(u.value ?? "").trim(), 10);
        if (!Number.isInteger(parsed) || parsed < bounds.min || parsed > bounds.max) {
          return NextResponse.json({ error: `Batas Video Teaser harus bilangan bulat ${bounds.min} sampai ${bounds.max} ${unit}.` }, { status: 400 });
        }
        u.value = String(parsed);
      } else if (u?.key === "retention_leads_days") {
        const parsed = Number.parseInt(String(u.value ?? "").trim(), 10);
        if (!Number.isInteger(parsed) || parsed < 30 || parsed > 3650) {
          return NextResponse.json({ error: "Retensi akun leads kosong harus bilangan bulat 30 sampai 3650 hari." }, { status: 400 });
        }
        u.value = String(parsed);
      } else if (u?.key === "mcp_enabled") {
        const raw = String(u.value ?? "").trim().toLowerCase();
        if (raw !== "true" && raw !== "false") {
          return NextResponse.json({ error: "Nilai mcp_enabled harus 'true' atau 'false'." }, { status: 400 });
        }
        u.value = raw;
      } else if (u?.key === "mcp_rate_limit_per_min") {
        const parsed = Number.parseInt(String(u.value ?? "").trim(), 10);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 600) {
          return NextResponse.json({ error: "Batas rate limit MCP harus bilangan bulat 1 sampai 600 request/menit." }, { status: 400 });
        }
        u.value = String(parsed);
      } else if (typeof u?.key === "string" && u.key.startsWith("mcp_coupon_")) {
        const checked = validateMcpCouponLimitSetting(u.key, u.value);
        if (!checked) {
          return NextResponse.json({ error: `Pengaturan kupon tim AI tidak dikenal: ${u.key}` }, { status: 400 });
        }
        if (!checked.ok) {
          return NextResponse.json({ error: checked.error }, { status: 400 });
        }
        u.value = checked.value;
      }
      if (u?.key !== "enabled_event_types") continue;
      const picked = String(u.value ?? "").split(",").map((s) => s.trim().toUpperCase()).filter((s) => (EVENT_TYPES as readonly string[]).includes(s));
      if (!picked.length) {
        return NextResponse.json({ error: "Pilih minimal satu jenis acara yang menerima undangan baru." }, { status: 400 });
      }
      u.value = EVENT_TYPES.filter((t) => picked.includes(t)).join(",");
    }

    const quotaError = await findMemoriesQuotaSettingsError(updates);
    if (quotaError) {
      return NextResponse.json({ error: quotaError }, { status: 400 });
    }

    // Map of setting keys to environment variables
    const envKeyMap: Record<string, string> = {
      platform_url: "APP_URL",
      nas_archive_enabled: "NAS_ARCHIVE_ENABLED",
      nas_archive_path: "NAS_ARCHIVE_PATH",
      nas_archive_retention_days: "NAS_ARCHIVE_RETENTION_DAYS",
    };

    const actorId = adminActorId(guard.session);
    const actor = await prisma.admin.findUnique({ where: { id: actorId }, select: { id: true, email: true } });

    // Nilai dan jejak auditnya satu transaksi: perubahan pengaturan (mis. midtrans_environment) tanpa pelaku yang tercatat
    // tidak boleh tersimpan.
    await prisma.$transaction(async (tx) => {
      const changes: string[] = [];
      for (const { key, value, group } of updates) {
        if (!key) continue;
        const strVal = String(value ?? "");
        const isSecret = SECRET_SETTING_KEYS.has(key);
        const existing = await tx.adminSetting.findUnique({ where: { key } });
        if (isSecret && strVal === SECRET_MASK) {
          if (existing) results.push({ ...existing, value: existing.value ? SECRET_MASK : "" });
          continue;
        }
        const updated = await tx.adminSetting.upsert({
          where: { key },
          create: { key, value: strVal, group: group || "general" },
          update: { value: strVal, ...(group ? { group } : {}) },
        });
        results.push(isSecret && updated.value ? { ...updated, value: SECRET_MASK } : updated);

        if (existing?.value !== strVal) {
          changes.push(
            isSecret
              ? `${key}: ${strVal ? "diganti" : "dikosongkan"}`
              : `${key}: "${(existing?.value ?? "").slice(0, AUDIT_VALUE_LENGTH)}" -> "${strVal.slice(0, AUDIT_VALUE_LENGTH)}"`
          );
        }
      }
      if (changes.length > 0) {
        await tx.adminAuditLog.create({
          data: {
            adminId: actor?.id ?? null,
            adminLabel: actor?.email ?? actorId,
            action: "UPDATE_SETTINGS",
            details: changes.join("; "),
            ipAddress: getClientIp(req),
          },
        });
      }
    });

    for (const { key, value } of updates) {
      if (key && envKeyMap[key]) process.env[envKeyMap[key]] = String(value ?? "");
    }

    // On-demand revalidation: perbarui cache landing page jika setting harga/platform berubah
    try {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/");
    } catch (e) {
      logger.warn("AdminSettings", "Revalidasi halaman utama gagal", { error: e instanceof Error ? e.message : String(e) });
    }

    // Invalidate in-memory settings cache agar pembaruan langsung terbaca
    invalidateSettingsCache();

    return NextResponse.json({ success: true, updated: results });
  } catch (error) {
    return routeError("AdminSettings", error, "Gagal menyimpan pengaturan");
  }
}
