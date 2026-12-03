/**
 * Validasi masukan admin untuk preset filter kamera dan hitungan pemakaian per preset. Dipakai rute
 * /api/admin/camera-filters dan tes integrasinya.
 */
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { FILTER_KEY_PATTERN, parseFilmLook } from "@/lib/filmLookSchema";
import { DEFAULT_CAMERA_FILTER_KEY } from "@/lib/cameraFilters";

export const PLAN_TYPES = ["TIER_1", "TIER_2", "TIER_3"] as const;

export interface CameraFilterInput {
  key?: string;
  name?: string;
  subName?: string;
  description?: string;
  badge?: string;
  look?: Prisma.InputJsonValue;
  planTypes?: string[];
  isActive?: boolean;
  sortOrder?: number;
}

type Parsed = { ok: true; data: CameraFilterInput } | { ok: false; error: string };

const text = (value: unknown, field: string, max: number, required = false): string | undefined => {
  if (value === undefined) {
    if (required) throw new Error(`${field} wajib diisi.`);
    return undefined;
  }
  if (typeof value !== "string") throw new Error(`${field} harus teks.`);
  const trimmed = value.trim();
  if (required && trimmed.length === 0) throw new Error(`${field} wajib diisi.`);
  if (trimmed.length > max) throw new Error(`${field} maksimal ${max} karakter.`);
  return trimmed;
};

/** `creating` mewajibkan key, nama, dan look; pembaruan hanya memvalidasi kolom yang dikirim. */
export function parseCameraFilterInput(body: unknown, creating: boolean): Parsed {
  try {
    if (typeof body !== "object" || body === null) throw new Error("Data preset tidak valid.");
    const input = body as Record<string, unknown>;
    const data: CameraFilterInput = {};

    if (creating) {
      const key = text(input.key, "Key", 40, true)!;
      if (!FILTER_KEY_PATTERN.test(key)) throw new Error("Key hanya huruf kecil, angka, dan garis bawah (2–40 karakter).");
      data.key = key;
    } else if (input.key !== undefined) {
      throw new Error("Key tidak bisa diubah karena tersimpan di undangan yang memakainya.");
    }

    const name = text(input.name, "Nama", 60, creating);
    if (name !== undefined) data.name = name;
    const subName = text(input.subName, "Subjudul", 40);
    if (subName !== undefined) data.subName = subName;
    const description = text(input.description, "Deskripsi", 200);
    if (description !== undefined) data.description = description;
    const badge = text(input.badge, "Label", 20);
    if (badge !== undefined) data.badge = badge;

    if (input.look !== undefined || creating) {
      const look = parseFilmLook(input.look);
      if (!look.ok) throw new Error(look.error);
      data.look = look.value as unknown as Prisma.InputJsonValue;
    }

    if (input.planTypes !== undefined) {
      if (!Array.isArray(input.planTypes) || input.planTypes.some((p) => !PLAN_TYPES.includes(p as (typeof PLAN_TYPES)[number]))) {
        throw new Error("Paket harus salah satu dari TIER_1, TIER_2, TIER_3.");
      }
      data.planTypes = [...new Set(input.planTypes as string[])];
    }
    if (input.isActive !== undefined) {
      if (typeof input.isActive !== "boolean") throw new Error("Status aktif harus ya/tidak.");
      data.isActive = input.isActive;
    }
    if (input.sortOrder !== undefined) {
      if (!Number.isInteger(input.sortOrder) || (input.sortOrder as number) < 0 || (input.sortOrder as number) > 100_000) {
        throw new Error("Urutan harus bilangan bulat 0–100000.");
      }
      data.sortOrder = input.sortOrder as number;
    }
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export interface FilterUsage {
  total: number;
  /** Undangan PUBLISHED: kamera tamunya bisa sedang dipakai. */
  live: number;
}

/** Jumlah undangan per key preset; undangan tanpa pilihan dihitung ke preset bawaan. */
export async function cameraFilterUsage(): Promise<Record<string, FilterUsage>> {
  const rows = await prisma.$queryRaw<Array<{ key: string; total: bigint; live: bigint }>>`
    SELECT COALESCE("featureSettings"->>'memoriesFilter', ${DEFAULT_CAMERA_FILTER_KEY}) AS key,
           COUNT(*) AS total,
           COUNT(*) FILTER (WHERE status = 'PUBLISHED') AS live
    FROM invitations
    WHERE status NOT IN ('ARCHIVED', 'TAKEN_DOWN')
    GROUP BY 1`;
  return Object.fromEntries(rows.map((r) => [r.key, { total: Number(r.total), live: Number(r.live) }]));
}
