/**
 * Template Kartu Meja QR di database (`card_templates`): daftar untuk dasbor klien dan builder admin, validasi masukan
 * admin, dan hitungan pemakaian. Cache 30 detik per worker; worker yang menyimpan mengosongkan cachenya seketika.
 */
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { FILTER_KEY_PATTERN } from "@/lib/filmLookSchema";
import { DEFAULT_CARD_TEMPLATE_KEY, parseTableCardSpec, type TableCardSpec } from "@/lib/tableCard/spec";

export interface CardTemplate {
  id: string;
  key: string;
  name: string;
  badge: string;
  description: string;
  spec: TableCardSpec;
  isBuiltin: boolean;
  isActive: boolean;
  sortOrder: number;
}

const CACHE_TTL_MS = 30_000;
let cache: { at: number; templates: CardTemplate[] } | null = null;

export function invalidateCardTemplates(): void {
  cache = null;
}

/** Semua template Kartu Meja QR, termasuk draf, urut sesuai admin. Baris rusak dilempar sebagai galat data. */
export async function listCardTemplates(): Promise<CardTemplate[]> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.templates;
  const rows = await prisma.cardTemplate.findMany({
    where: { kind: "TABLE_QR" },
    select: { id: true, key: true, name: true, badge: true, description: true, spec: true, isBuiltin: true, isActive: true, sortOrder: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const templates = rows.map((row) => {
    const spec = parseTableCardSpec(row.spec);
    if (!spec.ok) throw new Error(`Template kartu "${row.key}" tidak valid: ${spec.error}`);
    return { ...row, spec: spec.value };
  });
  cache = { at: Date.now(), templates };
  return templates;
}

export async function isSelectableCardTemplate(key: unknown): Promise<boolean> {
  return typeof key === "string" && (await listCardTemplates()).some((t) => t.key === key && t.isActive);
}

/**
 * Template untuk dasbor klien: semua template aktif, ditambah template undangan ini bila sudah dinonaktifkan admin
 * (kartu yang sudah dipilih tetap bisa dicetak ulang). Template yang dipakai undangan tanpa pilihan: bawaan.
 */
export async function cardTemplatesForClient(currentKey: unknown): Promise<{ templates: CardTemplate[]; selectedKey: string }> {
  const all = await listCardTemplates();
  const current = (typeof currentKey === "string" && all.find((t) => t.key === currentKey)) || all.find((t) => t.key === DEFAULT_CARD_TEMPLATE_KEY);
  if (!current) throw new Error(`Template kartu bawaan "${DEFAULT_CARD_TEMPLATE_KEY}" tidak ada di database.`);
  const active = all.filter((t) => t.isActive);
  return { templates: active.some((t) => t.key === current.key) ? active : [current, ...active], selectedKey: current.key };
}

export interface CardTemplateInput {
  key?: string;
  name?: string;
  badge?: string;
  description?: string;
  spec?: Prisma.InputJsonValue;
  isActive?: boolean;
  sortOrder?: number;
}

const text = (value: unknown, field: string, max: number, required = false): string | undefined => {
  if (value === undefined) {
    if (required) throw new Error(`${field} wajib diisi.`);
    return undefined;
  }
  if (typeof value !== "string") throw new Error(`${field} harus teks.`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new Error(`${field} wajib diisi.`);
  if (trimmed.length > max) throw new Error(`${field} maksimal ${max} karakter.`);
  return trimmed;
};

/** `creating` mewajibkan key, nama, dan spesifikasi; pembaruan hanya memvalidasi kolom yang dikirim. */
export function parseCardTemplateInput(body: unknown, creating: boolean): { ok: true; data: CardTemplateInput } | { ok: false; error: string } {
  try {
    if (typeof body !== "object" || body === null) throw new Error("Data template tidak valid.");
    const input = body as Record<string, unknown>;
    const data: CardTemplateInput = {};
    if (creating) {
      const key = text(input.key, "Key", 40, true)!;
      if (!FILTER_KEY_PATTERN.test(key)) throw new Error("Key hanya huruf kecil, angka, dan garis bawah (2–40 karakter).");
      data.key = key;
    } else if (input.key !== undefined) {
      throw new Error("Key tidak bisa diubah karena tersimpan di undangan yang memakainya.");
    }
    const name = text(input.name, "Nama", 60, creating);
    if (name !== undefined) data.name = name;
    const badge = text(input.badge, "Label", 20);
    if (badge !== undefined) data.badge = badge;
    const description = text(input.description, "Deskripsi", 200);
    if (description !== undefined) data.description = description;
    if (input.spec !== undefined || creating) {
      const spec = parseTableCardSpec(input.spec);
      if (!spec.ok) throw new Error(spec.error);
      data.spec = spec.value as unknown as Prisma.InputJsonValue;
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

/** Jumlah undangan per key template; undangan tanpa pilihan dihitung ke template bawaan. */
export async function cardTemplateUsage(): Promise<Record<string, number>> {
  const rows = await prisma.$queryRaw<Array<{ key: string; total: bigint }>>`
    SELECT COALESCE("featureSettings"->>'memoriesCardLayout', ${DEFAULT_CARD_TEMPLATE_KEY}) AS key, COUNT(*) AS total
    FROM invitations
    WHERE status NOT IN ('ARCHIVED', 'TAKEN_DOWN')
    GROUP BY 1`;
  return Object.fromEntries(rows.map((r) => [r.key, Number(r.total)]));
}
