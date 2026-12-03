import crypto from "crypto";
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import { shareFile } from "@/lib/sharedFiles";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { composeInvitationData } from "@/lib/themeEngine";
import { buildDemoInvitation } from "@/lib/demoInvitation";
import { extractRenderedLabels, renderTemplateFile, resolveThemeEntry, THEME_MAP } from "@/lib/renderTemplate";
import { auditBuilderMaster, type MasterIssue } from "@/lib/themeBuilder/audit";
import { compileBuilderMaster, readBuilderBlueprint } from "@/lib/themeBuilder/compile";
import { parseBuilderSpec, type BuilderEventType, type BuilderSpec } from "@/lib/themeBuilder/spec";
import type { SimMedia } from "@/lib/themeBuilder/simSlots";
import { DEFAULT_THEME_BY_EVENT, resolveSubEventMeta } from "@/lib/invitationUtils";
import { isSafePathSegment } from "@/lib/fsSafe";
import { adminActorId } from "@/lib/adminAuth";
import { logger } from "@/lib/logger";
import type { Session } from "next-auth";
import type { ThemeDefaultMedia } from "@/lib/themeDefaultMedia";
import { builderMediaSlots } from "@/lib/themeBuilder/mediaSlots";
import { masterPathOf } from "@/lib/themePaths";

export const THEME_ASSET_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads", "theme-assets");
export const THEME_ASSET_URL_PREFIX = "/uploads/theme-assets/";
export const BUILTIN_ORNAMENT_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "assets", "ornaments");

const LIBRARY_MAX_EDGE = 1800;
const LIBRARY_MAX_INPUT_PIXELS = 50_000_000;

/**
 * Simpan gambar ke pustaka bersama (Theme Builder dan template Kartu Meja QR). Jenis berkas ditentukan dari isinya (PNG,
 * WebP, atau JPEG, tanpa SVG yang dapat membawa skrip), diperkecil, dan disimpan sebagai WebP bernama hash isi di
 * public/uploads/theme-assets/ (di luar git). Nama hash membuat berkas tidak pernah ditimpa, karena undangan klien yang
 * sudah terbit menautkan URL ini.
 */
export async function saveLibraryImage(input: Buffer): Promise<
  { ok: true; url: string; name: string; size: number; opaque: boolean } | { ok: false; status: number; error: string }
> {
  const detected = await fileTypeFromBuffer(input);
  if (!detected || !["image/png", "image/webp", "image/jpeg"].includes(detected.mime)) {
    return { ok: false, status: 415, error: "Gambar harus PNG, WebP, atau JPEG." };
  }
  // PNG kecil bisa mengembang menjadi ratusan megapiksel saat didekode; di server 2 GB itu cukup untuk mematikan proses.
  let output: Buffer;
  try {
    output = await sharp(input, { limitInputPixels: LIBRARY_MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: LIBRARY_MAX_EDGE, height: LIBRARY_MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 90, alphaQuality: 100 })
      .toBuffer();
  } catch (err) {
    if (err instanceof Error && /pixel limit/i.test(err.message)) {
      return { ok: false, status: 413, error: "Resolusi gambar terlalu besar (maksimal 50 megapiksel, mis. 7000 x 7000)." };
    }
    throw err;
  }
  const name = `${crypto.createHash("sha256").update(output).digest("hex").slice(0, 24)}.webp`;
  await fs.promises.mkdir(THEME_ASSET_DIR, { recursive: true });
  const target = path.join(/*turbopackIgnore: true*/ THEME_ASSET_DIR, name);
  if (!fs.existsSync(target)) {
    await fs.promises.writeFile(target, output);
    await shareFile(target);
  }
  const opaque = !(await sharp(output).metadata()).hasAlpha;
  return { ok: true, url: `${THEME_ASSET_URL_PREFIX}${name}`, name, size: output.length, opaque };
}

export type BuilderCategory = "minimalist" | "modern" | "traditional";
export const BUILDER_CATEGORIES: BuilderCategory[] = ["minimalist", "modern", "traditional"];

export function builderMasterPath(category: BuilderCategory, themeId: string, eventType: BuilderEventType = "WEDDING"): string {
  return masterPathOf(eventType, category, themeId);
}

/** ID dari nama tema: huruf kecil, angka, dan tanda hubung; sama dengan pola ID tema yang sudah ada. */
export function slugifyThemeId(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** ID baru tidak boleh menimpa tema lain: baris DB, entri THEME_MAP, maupun berkas master di folder mana pun. */
export async function themeIdTaken(themeId: string): Promise<boolean> {
  if (Object.prototype.hasOwnProperty.call(THEME_MAP, themeId)) return true;
  if (resolveThemeEntry(themeId)) return true;
  return Boolean(await prisma.theme.findUnique({ where: { id: themeId }, select: { id: true } }));
}

export function isSafeThemeId(themeId: string): boolean {
  return isSafePathSegment(themeId) && /^[a-z0-9][a-z0-9-]{1,39}$/.test(themeId);
}

/**
 * Jejak audit aksi builder yang mengubah katalog atau pustaka bersama. Kegagalan menulis jejak dicatat sebagai galat
 * tetapi tidak membatalkan aksi yang sudah berhasil (master sudah ditulis ke disk).
 */
export async function recordBuilderAudit(req: Request, session: Session, action: string, details: string): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: { adminId: adminActorId(session), action, details, ipAddress: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || null },
    });
  } catch (err) {
    logger.error("ThemeBuilderAudit", "Jejak audit builder gagal ditulis", err, { action });
  }
}

export const MAX_BUILDER_REVISIONS = 30;

/** JSONB di PostgreSQL tidak menjaga urutan kunci, jadi dua spesifikasi sama harus dibandingkan dengan kunci terurut. */
function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v,
  );
}

/**
 * Mencatat spesifikasi yang baru disimpan sebagai satu versi. Penyimpanan tanpa perubahan spesifikasi (hanya nama atau
 * deskripsi) tidak menambah versi, dan versi di atas MAX_BUILDER_REVISIONS yang tertua dibuang.
 */
export async function recordBuilderRevision(
  session: Session | null,
  theme: { id: string; name: string; category: BuilderCategory; description: string | null },
  spec: BuilderSpec,
  action: "CREATE" | "SAVE",
): Promise<void> {
  try {
    const latest = await prisma.themeBuilderRevision.findFirst({ where: { themeId: theme.id }, orderBy: { createdAt: "desc" }, select: { spec: true } });
    if (latest && canonicalJson(latest.spec) === canonicalJson(spec)) return;
    await prisma.themeBuilderRevision.create({
      data: { themeId: theme.id, spec: spec as unknown as Prisma.InputJsonObject, name: theme.name, category: theme.category, description: theme.description, action, adminName: session?.user.name ?? null },
    });
    const stale = await prisma.themeBuilderRevision.findMany({ where: { themeId: theme.id }, orderBy: { createdAt: "desc" }, skip: MAX_BUILDER_REVISIONS, select: { id: true } });
    if (stale.length) await prisma.themeBuilderRevision.deleteMany({ where: { id: { in: stale.map((r) => r.id) } } });
  } catch (err) {
    logger.error("ThemeBuilderRevision", "Versi rancangan gagal dicatat", err, { themeId: theme.id });
  }
}

/** Lagu bawaan tema harus salah satu lagu aktif di pustaka musik sistem; kosong berarti memakai musik bawaan seri. */
export async function resolveThemeMusic(value: unknown): Promise<{ ok: true; url: string | null } | { ok: false; error: string }> {
  if (value === undefined || value === null || value === "") return { ok: true, url: null };
  if (typeof value !== "string") return { ok: false, error: "Musik bawaan tidak valid." };
  const preset = await prisma.musicPreset.findFirst({ where: { url: value, isActive: true }, select: { url: true } });
  return preset ? { ok: true, url: preset.url } : { ok: false, error: "Musik bawaan harus dipilih dari pustaka musik sistem." };
}

export interface CompiledBuilderTheme {
  html: string;
  issues: MasterIssue[];
}

/**
 * Media bawaan tema builder: latar adalah tekstur kanvasnya ("Polos" tidak punya gambar bawaan, kanvas berwarna palet),
 * ditambah gambar bawaan cover, hero kiri, dan penutup yang dipilih admin.
 */
export function builderDefaultMedia(spec: BuilderSpec): ThemeDefaultMedia {
  return { ...(spec.texture ? { GLOBAL_FIXED_BG: spec.texture } : {}), ...spec.defaultMedia };
}

export function compileAndAudit(spec: BuilderSpec): CompiledBuilderTheme {
  const blueprint = readBuilderBlueprint(spec.eventType);
  const html = compileBuilderMaster(spec, blueprint);
  return { html, issues: auditBuilderMaster(html, blueprint) };
}

const LONG_TEXT_GUEST = "Bapak Dr. H. Hendra Wijaya & Ibu Hj. Siti Aminah";

const LONG_TEXT_DEMO_BY_EVENT: Record<BuilderSpec["eventType"], Record<string, string>> = {
  WEDDING: {
    groomName: "Muhammad Rizky",
    brideName: "Putri Rahmawati",
    groomDisplayName: "Muhammad Rizky Pratama, S.Kom.",
    brideDisplayName: "Putri Rahmawati Kusuma, S.E.",
  },
  PERSONAL: {
    personName: "Aisyah Nabila Ramadhani Kusuma",
    personNickname: "Aisyah Nabila Ramadhani",
  },
  EVENT: {
    eventTitle: "Malam Apresiasi & Silaturahmi Akbar Keluarga Besar Nusantara",
  },
};

/**
 * Pratinjau dirender oleh engine undangan klien. Mode "demo" memakai foto dan data contoh; mode "client" meniru klien
 * baru yang belum mengunggah apa pun, sehingga yang tampil hanyalah bawaan tema, monogram, dan palet; mode "sim" seperti
 * "client" ditambah foto simulasi admin per slot (lib/themeBuilder/simSlots.ts), yang menempati slot itu persis seperti
 * unggahan klien (termasuk sampul desktop mendatar yang membuat sampul layar penuh).
 */
export async function renderBuilderPreview(
  spec: BuilderSpec,
  demoThemeId?: string,
  mode: "demo" | "client" | "sim" = "demo",
  sim?: SimMedia,
  longText = false,
  previewEventType?: BuilderEventType,
  previewSubEvent?: string | null,
): Promise<CompiledBuilderTheme & { labels: Record<string, string> }> {
  // Setiap kategori memiliki blueprint mandiri (WEDDING, PERSONAL, EVENT); pratinjau dapat berganti sub-acara di dalam kategori tema.
  const effectivePreviewEvent: BuilderEventType = spec.eventType;
  const effectiveSubEvent = effectivePreviewEvent === "WEDDING" ? null : (previewSubEvent ?? null);
  const resolvedDemoThemeId =
    demoThemeId ||
    (effectivePreviewEvent !== "WEDDING" && effectiveSubEvent
      ? resolveSubEventMeta(effectivePreviewEvent, effectiveSubEvent).demoFallbackThemeId
      : DEFAULT_THEME_BY_EVENT[effectivePreviewEvent]) ||
    "kalandra";
  const compiled = compileAndAudit(spec);
  const customDemo = {
    ...(mode === "demo" ? {} : { galleryPhotos: [] }),
    ...(longText ? LONG_TEXT_DEMO_BY_EVENT[effectivePreviewEvent] : {}),
  };
  const demo = buildDemoInvitation(
    resolvedDemoThemeId,
    Object.keys(customDemo).length ? customDemo : undefined,
    effectivePreviewEvent,
    effectiveSubEvent,
  );
  if (mode === "demo" && !demo.media.some((m) => m.mediaSlot === "HOME_PHOTO")) {
    const fallbackHome = demo.media.find((m) => m.mediaSlot === "DESKTOP_SIDEBAR" || m.mediaSlot === "LANDING_COVER")?.localPath;
    if (fallbackHome) demo.media.push({ mediaSlot: "HOME_PHOTO", localPath: fallbackHome });
  }
  const simMedia = mode === "sim" && sim
    ? [
        ...Object.entries(sim.slots).map(([mediaSlot, localPath]) => ({
          mediaSlot,
          localPath: localPath as string,
        })),
        ...sim.gallery.map((localPath) => ({ mediaSlot: "GALLERY", localPath })),
      ]
    : [];
  const base = mode === "demo" ? demo : { ...demo, media: simMedia, themeDefaultMedia: builderDefaultMedia(spec) };
  // Rancangan belum tersimpan, jadi teks bawaan, spesifikasi, dan deklarasi slot dibawa langsung (undangan nyata membacanya dari baris Theme).
  const data = (await composeInvitationData({ ...base, eventType: effectivePreviewEvent, subEvent: effectiveSubEvent ?? base.subEvent ?? null, themeMediaSlots: builderMediaSlots(spec), builderTexts: spec.texts, builderSpec: spec })) as Record<string, any>;
  if (longText) data.guestName = LONG_TEXT_GUEST;
  let html = await renderTemplateFile("builder-preview", data, { eventType: effectivePreviewEvent, templateSource: compiled.html });
  if (longText) {
    const escapedGuest = LONG_TEXT_GUEST.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    html = html.replace(/(<p\b[^>]*id="coverGuestName"[^>]*>)[\s\S]*?(<\/p>)/, `$1${escapedGuest}$2`);
  }
  return { html, issues: compiled.issues, labels: extractRenderedLabels(html) };
}

/** Spesifikasi builder yang tersimpan di DB; null bila tema ditulis tangan atau spesifikasinya tidak lagi valid. */
export function storedBuilderSpec(value: unknown): BuilderSpec | null {
  if (!value) return null;
  const parsed = parseBuilderSpec(value);
  return parsed.ok ? parsed.spec : null;
}

/**
 * Tema hasil builder hanya boleh tampil di katalog bila master di disk lolos audit terhadap blueprint. Tema tulisan
 * tangan (builderSpec null) tidak diaudit di sini.
 */
export async function builderPublishIssues(themeId: string): Promise<MasterIssue[] | null> {
  const theme = await prisma.theme.findUnique({ where: { id: themeId }, select: { builderSpec: true, category: true } });
  const spec = storedBuilderSpec(theme?.builderSpec);
  if (!theme || !spec) return null;
  const file = builderMasterPath(theme.category as BuilderCategory, themeId, spec.eventType);
  if (!fs.existsSync(file)) return [{ code: "section", message: "Berkas master tema tidak ditemukan. Simpan ulang dari builder." }];
  return auditBuilderMaster(fs.readFileSync(file, "utf-8"), readBuilderBlueprint(spec.eventType));
}

const REFERENCE_DIRS = [
  path.join(/*turbopackIgnore: true*/ process.cwd(), "themes"),
  path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "published"),
  path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "demo"),
];

function htmlFilesUnder(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFilesUnder(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

/**
 * Tempat aset ornamen masih dipakai. Undangan klien membekukan salinan master (tabel invitation_drafts) dan HTML terbit
 * (public/published) yang menautkan URL ornamen, jadi menghapus berkas yang masih ditaut merusak undangan yang sudah jalan.
 */
export async function assetUsage(url: string): Promise<string[]> {
  const usage: string[] = [];
  // Gambar pengganti Editor Master tersimpan di masterOverrides baris master tulisan tangan.
  const themes = await prisma.theme.findMany({
    where: { OR: [{ builderSpec: { not: Prisma.DbNull } }, { masterOverrides: { not: Prisma.DbNull } }] },
    select: { id: true, builderSpec: true, masterOverrides: true },
  });
  for (const t of themes) {
    if (JSON.stringify([t.builderSpec, t.masterOverrides]).includes(url)) usage.push(`tema ${t.id}`);
  }
  // Template Kartu Meja QR (tab Fitur & Tampilan) memakai pustaka yang sama untuk latar dan ornamen.
  const cards = await prisma.cardTemplate.findMany({ select: { key: true, spec: true } });
  for (const c of cards) {
    if (JSON.stringify(c.spec).includes(url)) usage.push(`kartu meja ${c.key}`);
  }
  const drafts = await prisma.invitationDraft.findMany({ where: { html: { contains: url } }, select: { invitationId: true }, take: 20 });
  for (const d of drafts) usage.push(`piring undangan ${d.invitationId}`);
  for (const dir of REFERENCE_DIRS) {
    for (const file of htmlFilesUnder(dir)) {
      if (fs.readFileSync(file, "utf-8").includes(url)) usage.push(path.relative(process.cwd(), file));
      if (usage.length > 20) return usage;
    }
  }
  return usage;
}

export interface OrnamentLibraryGroup {
  id: string;
  label: string;
  items: string[];
}

/** Ornamen bawaan di public/assets/ornaments/<folder>/ (tanpa latar), dikelompokkan per folder. */
export function builtinOrnamentGroups(): OrnamentLibraryGroup[] {
  if (!fs.existsSync(BUILTIN_ORNAMENT_DIR)) return [];
  return fs
    .readdirSync(BUILTIN_ORNAMENT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== "background" && /^[A-Za-z0-9_-]+$/.test(d.name))
    .map((d) => ({
      id: d.name,
      label: d.name.replace(/_assets.*$/i, "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      items: fs
        .readdirSync(path.join(BUILTIN_ORNAMENT_DIR, d.name))
        .filter((f) => /^[A-Za-z0-9_.-]+\.(webp|png|jpe?g)$/i.test(f))
        .sort()
        .map((f) => `/assets/ornaments/${d.name}/${f}`),
    }))
    .filter((g) => g.items.length > 0)
    // Folder seperti bugis/ dan bugis_assets_.../ menghasilkan label sama; diberi nomor agar admin bisa membedakan.
    .map((g, i, all) => {
      const order = all.slice(0, i + 1).filter((other) => other.label === g.label).length;
      return order > 1 ? { ...g, label: `${g.label} ${order}` } : g;
    });
}

const opaqueByFile = new Map<string, boolean>();

/**
 * Unggahan admin beserta penanda `opaque`. Berkas diberi nama hash isi, jadi hasilnya tidak pernah berubah dan cukup
 * dihitung sekali. Gambar tanpa transparansi masuk daftar tekstur latar dan media bawaan; yang bertransparansi masuk
 * daftar ornamen dan bingkai.
 */
export async function uploadedAssets(): Promise<Array<{ url: string; size: number; uploadedAt: number; opaque: boolean }>> {
  return Promise.all(
    uploadedOrnaments().map(async (u) => {
      const file = u.url.slice(THEME_ASSET_URL_PREFIX.length);
      let opaque = opaqueByFile.get(file);
      if (opaque === undefined) {
        opaque = !(await sharp(path.join(/*turbopackIgnore: true*/ THEME_ASSET_DIR, file)).metadata()).hasAlpha;
        opaqueByFile.set(file, opaque);
      }
      return { ...u, opaque };
    }),
  );
}

export function uploadedOrnaments(): Array<{ url: string; size: number; uploadedAt: number }> {
  if (!fs.existsSync(THEME_ASSET_DIR)) return [];
  return fs
    .readdirSync(THEME_ASSET_DIR)
    .filter((f) => /^[a-f0-9]{24}\.(webp|png|jpe?g)$/i.test(f))
    .map((f) => {
      const stat = fs.statSync(path.join(THEME_ASSET_DIR, f));
      return { url: `${THEME_ASSET_URL_PREFIX}${f}`, size: stat.size, uploadedAt: stat.mtimeMs };
    })
    .sort((a, b) => b.uploadedAt - a.uploadedAt);
}
