/**
 * Template kartu di database (`card_templates`): Kartu Meja QR (`TABLE_QR`) dan Layar Pembuka kamera (`OPENING`). Daftar
 * untuk dasbor klien, halaman kamera/galeri, dan builder admin; validasi masukan admin; hitungan pemakaian. Cache 30 detik
 * per worker dan per jenis; worker yang menyimpan mengosongkan cachenya seketika.
 */
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { FILTER_KEY_PATTERN } from "@/lib/filmLookSchema";
import { DEFAULT_CARD_TEMPLATE_KEY, parseTableCardSpec, type TableCardSpec } from "@/lib/tableCard/spec";
import { DEFAULT_OPENING_TEMPLATE_KEY, parseOpeningSpec, type OpeningSpec } from "@/lib/openingTemplate/spec";
import { DEFAULT_WELCOME_TEMPLATE_KEY, parseWelcomeSpec, type WelcomeSpec } from "@/lib/welcomeTemplate/spec";

export const TEMPLATE_KINDS = ["TABLE_QR", "OPENING", "WELCOME"] as const;
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];
type SpecOf<K extends TemplateKind> = K extends "OPENING" ? OpeningSpec : K extends "WELCOME" ? WelcomeSpec : TableCardSpec;

const KIND = {
  TABLE_QR: { parse: parseTableCardSpec, defaultKey: DEFAULT_CARD_TEMPLATE_KEY, label: "kartu" },
  OPENING: { parse: parseOpeningSpec, defaultKey: DEFAULT_OPENING_TEMPLATE_KEY, label: "layar pembuka" },
  WELCOME: { parse: parseWelcomeSpec, defaultKey: DEFAULT_WELCOME_TEMPLATE_KEY, label: "layar sapa" },
} as const;

/** Kolom featureSettings tempat undangan menyimpan pilihan template per jenis. */
export const TEMPLATE_FIELD: Record<TemplateKind, "memoriesCardLayout" | "memoriesOpeningLayout" | "welcomeScreenLayout"> = {
  TABLE_QR: "memoriesCardLayout",
  OPENING: "memoriesOpeningLayout",
  WELCOME: "welcomeScreenLayout",
};

export const defaultTemplateKey = (kind: TemplateKind): string => KIND[kind].defaultKey;
export const isTemplateKind = (value: unknown): value is TemplateKind => TEMPLATE_KINDS.includes(value as TemplateKind);

export interface CardTemplate<K extends TemplateKind = "TABLE_QR"> {
  id: string;
  kind: K;
  key: string;
  name: string;
  badge: string;
  description: string;
  spec: SpecOf<K>;
  isBuiltin: boolean;
  isActive: boolean;
  sortOrder: number;
}

const CACHE_TTL_MS = 30_000;
const cache = new Map<TemplateKind, { at: number; templates: CardTemplate<TemplateKind>[] }>();

export function invalidateCardTemplates(): void {
  cache.clear();
}

/** Semua template satu jenis, termasuk draf, urut sesuai admin. Baris rusak dilempar sebagai galat data. */
export async function listCardTemplates<K extends TemplateKind = "TABLE_QR">(kind: K = "TABLE_QR" as K): Promise<CardTemplate<K>[]> {
  const hit = cache.get(kind);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.templates as CardTemplate<K>[];
  const rows = await prisma.cardTemplate.findMany({
    where: { kind },
    select: { id: true, key: true, name: true, badge: true, description: true, spec: true, isBuiltin: true, isActive: true, sortOrder: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const templates = rows.map((row) => {
    const spec = KIND[kind].parse(row.spec);
    if (!spec.ok) throw new Error(`Template ${KIND[kind].label} "${row.key}" tidak valid: ${spec.error}`);
    return { ...row, kind, spec: spec.value as SpecOf<K> };
  });
  cache.set(kind, { at: Date.now(), templates });
  return templates;
}

export async function isSelectableCardTemplate(key: unknown, kind: TemplateKind = "TABLE_QR"): Promise<boolean> {
  return typeof key === "string" && (await listCardTemplates(kind)).some((t) => t.key === key && t.isActive);
}

/**
 * Template yang dipakai undangan: pilihan tersimpan walau sudah dinonaktifkan admin (acara yang berjalan tidak berubah
 * tampilan), selain itu template bawaan. Key yang sudah dihapus juga jatuh ke bawaan.
 */
export async function resolveCardTemplate<K extends TemplateKind>(key: unknown, kind: K): Promise<CardTemplate<K>> {
  const all = await listCardTemplates(kind);
  const found = (typeof key === "string" && all.find((t) => t.key === key)) || all.find((t) => t.key === KIND[kind].defaultKey);
  if (!found) throw new Error(`Template ${KIND[kind].label} bawaan "${KIND[kind].defaultKey}" tidak ada di database.`);
  return found;
}

/**
 * Template untuk dasbor klien: semua template aktif, ditambah template undangan ini bila sudah dinonaktifkan admin
 * (kartu yang sudah dipilih tetap bisa dicetak ulang). Template yang dipakai undangan tanpa pilihan: bawaan.
 */
export async function cardTemplatesForClient<K extends TemplateKind = "TABLE_QR">(
  currentKey: unknown,
  kind: K = "TABLE_QR" as K,
): Promise<{ templates: CardTemplate<K>[]; selectedKey: string }> {
  const current = await resolveCardTemplate(currentKey, kind);
  const active = (await listCardTemplates(kind)).filter((t) => t.isActive);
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
export function parseCardTemplateInput(
  body: unknown,
  creating: boolean,
  kind: TemplateKind = "TABLE_QR",
): { ok: true; data: CardTemplateInput } | { ok: false; error: string } {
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
      const spec = KIND[kind].parse(input.spec);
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
export async function cardTemplateUsage(kind: TemplateKind = "TABLE_QR"): Promise<Record<string, number>> {
  const rows = kind === "OPENING"
    ? await prisma.$queryRaw<Array<{ key: string; total: bigint }>>`
        SELECT COALESCE("featureSettings"->>'memoriesOpeningLayout', ${DEFAULT_OPENING_TEMPLATE_KEY}) AS key, COUNT(*) AS total
        FROM invitations
        WHERE status NOT IN ('ARCHIVED', 'TAKEN_DOWN')
        GROUP BY 1`
    : kind === "WELCOME"
    ? await prisma.$queryRaw<Array<{ key: string; total: bigint }>>`
        SELECT COALESCE("featureSettings"->>'welcomeScreenLayout', ${DEFAULT_WELCOME_TEMPLATE_KEY}) AS key, COUNT(*) AS total
        FROM invitations
        WHERE status NOT IN ('ARCHIVED', 'TAKEN_DOWN')
        GROUP BY 1`
    : await prisma.$queryRaw<Array<{ key: string; total: bigint }>>`
        SELECT COALESCE("featureSettings"->>'memoriesCardLayout', ${DEFAULT_CARD_TEMPLATE_KEY}) AS key, COUNT(*) AS total
        FROM invitations
        WHERE status NOT IN ('ARCHIVED', 'TAKEN_DOWN')
        GROUP BY 1`;
  return Object.fromEntries(rows.map((r) => [r.key, Number(r.total)]));
}
