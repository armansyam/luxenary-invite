import fs from "fs";
import path from "path";
import { prisma } from "./prisma";
import { getAdminSetting } from "./settings";
import { composeTemplateData } from "./themeEngine";
import { renderTemplateFile } from "./renderTemplate";
import { logger } from "./logger";
import { resolveLocalUploadPath } from "./storage";
import { ensureSharedFile, shareDirectory, sharedRelativePath, unshareFiles } from "./sharedFiles";

/**
 * Memeriksa apakah fitur Cold Storage NAS diaktifkan (via DB Admin Setting atau .env)
 */
export async function isNasArchiveEnabled(): Promise<boolean> {
  try {
    const setting = await getAdminSetting("nas_archive_enabled", "");
    if (setting) {
      return setting.toLowerCase() === "true";
    }
  } catch (err) {
    logger.warn("NasArchive", "Gagal membaca nas_archive_enabled; memakai NAS_ARCHIVE_ENABLED dari lingkungan", { error: err instanceof Error ? err.message : String(err) });
  }
  return process.env.NAS_ARCHIVE_ENABLED === "true";
}

/**
 * Mengambil direktori path root arsip NAS (default: ./data/archives)
 */
export async function getNasArchivePath(): Promise<string> {
  let targetPath = "";
  try {
    targetPath = await getAdminSetting("nas_archive_path", "");
  } catch (err) {
    logger.warn("NasArchive", "Gagal membaca nas_archive_path; memakai NAS_ARCHIVE_PATH atau ./data/archives", { error: err instanceof Error ? err.message : String(err) });
  }

  if (!targetPath) {
    targetPath = process.env.NAS_ARCHIVE_PATH || "./data/archives";
  }

  return path.isAbsolute(targetPath) ? targetPath : path.resolve(/*turbopackIgnore: true*/ process.cwd(), targetPath);
}

/**
 * Helper memeriksa keberadaan berkas
 */
async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.promises.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Sinkronisasi undangan ke Cold Storage NAS
 * Dijalankan secara non-blocking saat publish atau saat revisi disimpan.
 */
export async function syncInvitationToNasArchive(invitationId: string): Promise<{
  success: boolean;
  skipped?: boolean;
  slug?: string;
  error?: string;
  failedAssets?: string[];
}> {
  const isEnabled = await isNasArchiveEnabled();
  if (!isEnabled) {
    return { success: true, skipped: true };
  }

  try {
    const inv = await prisma.invitation.findUnique({
      where: { id: invitationId },
      include: { media: true },
    });

    if (!inv || !inv.invitationSlug || !inv.themeId) {
      return { success: false, error: "Undangan tidak ditemukan atau belum memiliki slug/tema." };
    }

    const slug = inv.invitationSlug;
    const nasRoot = await getNasArchivePath();
    const clientArchiveDir = path.join(nasRoot, slug);
    const clientAssetsDir = path.join(clientArchiveDir, "assets");

    // Pastikan direktori arsip tersedia
    await fs.promises.mkdir(clientAssetsDir, { recursive: true });

    // 1. Render data HTML mandiri terbaru
    const data = await composeTemplateData(inv.id);
    if (!data) {
      return { success: false, error: "Gagal menyusun data template undangan." };
    }

    let standaloneHtml = await renderTemplateFile(inv.themeId, data, {
      editMode: false,
      invitationId: inv.id,
    });

    // 2. Kumpulkan seluruh URL media (foto, musik, QRIS, sampul momen, & logo vendor di featureSettings)
    const fsObj = (inv.featureSettings && typeof inv.featureSettings === "object" ? inv.featureSettings : {}) as Record<string, any>;
    const vendorLogos = Array.isArray(fsObj.vendors)
      ? fsObj.vendors.map((v: any) => (v && typeof v.logoUrl === "string" ? v.logoUrl : null))
      : [];
    const mediaUrlsToProcess = Array.from(
      new Set(
        [
          inv.musicUrl,
          typeof fsObj.qrisImageUrl === "string" ? fsObj.qrisImageUrl : null,
          typeof fsObj.memoriesCoverPhoto === "string" ? fsObj.memoriesCoverPhoto : null,
          typeof fsObj.openingBgVideo === "string" ? fsObj.openingBgVideo : null,
          typeof fsObj.openingBgVideoMobile === "string" ? fsObj.openingBgVideoMobile : null,
          typeof fsObj.openingBgPoster === "string" ? fsObj.openingBgPoster : null,
          typeof fsObj.welcomeBgPhoto === "string" ? fsObj.welcomeBgPhoto : null,
          typeof fsObj.welcomeBgVideo === "string" ? fsObj.welcomeBgVideo : null,
          typeof fsObj.welcomeBgVideoMobile === "string" ? fsObj.welcomeBgVideoMobile : null,
          typeof fsObj.welcomeBgPoster === "string" ? fsObj.welcomeBgPoster : null,
          typeof fsObj.videoGalleryUrl === "string" ? fsObj.videoGalleryUrl : null,
          typeof fsObj.videoGalleryPoster === "string" ? fsObj.videoGalleryPoster : null,
          ...vendorLogos,
          ...inv.media.map((m) => m.localPath),
        ].filter(Boolean) as string[],
      ),
    );

    // 3. Salin aset milik platform (unggahan lokal dan R2) ke NAS lalu ubah URL pada HTML.
    // Aset sistem (mis. /music/...) dan tautan eksternal tetap dirujuk apa adanya.
    const ownedRemotePrefixes = [process.env.S3_CUSTOM_DOMAIN, process.env.S3_PUBLIC_URL]
      .filter((prefix): prefix is string => Boolean(prefix))
      .map((prefix) => prefix.replace(/\/$/, ""));
    const failedAssets: string[] = [];

    for (const rawUrl of mediaUrlsToProcess) {
      try {
        const cleanUrl = rawUrl.split("?")[0];
        const isOwnedAsset =
          cleanUrl.startsWith("/uploads/") || ownedRemotePrefixes.some((prefix) => cleanUrl.startsWith(`${prefix}/`));
        if (!isOwnedAsset) continue;

        let fileName = "";

        if (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")) {
          fileName = path.basename(new URL(cleanUrl).pathname);
        } else {
          fileName = path.basename(cleanUrl);
        }

        if (!fileName) continue;

        // Bersihkan nama file agar aman dari path traversal
        fileName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
        const targetAssetPath = path.join(clientAssetsDir, fileName);

        let buffer: Buffer | null = null;

        // Baca dari disk lokal jika file masih ada di VPS (DRAFT/lokal)
        const localSrc = resolveLocalUploadPath(cleanUrl);
        if (localSrc) {
          if (await fileExists(localSrc)) {
            buffer = await fs.promises.readFile(localSrc);
          }
        }

        // Jika tidak ada di lokal (sudah di R2), ambil via fetch
        if (!buffer && (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://"))) {
          const res = await fetch(cleanUrl);
          if (res.ok) {
            buffer = Buffer.from(await res.arrayBuffer());
          }
        }

        if (!buffer) {
          failedAssets.push(rawUrl);
          continue;
        }
        await fs.promises.writeFile(targetAssetPath, buffer);

        // Ganti referensi URL lama di HTML menjadi URL stream arsip lokal
        const newAssetUrl = `/archives/${slug}/assets/${fileName}`;
        standaloneHtml = standaloneHtml.split(rawUrl).join(newAssetUrl);
        if (cleanUrl !== rawUrl) {
          standaloneHtml = standaloneHtml.split(cleanUrl).join(newAssetUrl);
        }
      } catch (mediaErr) {
        logger.warn("NasArchive", "Media gagal disalin ke arsip", { slug, url: rawUrl, error: mediaErr instanceof Error ? mediaErr.message : String(mediaErr) });
        failedAssets.push(rawUrl);
      }
    }

    // Arsip tidak lengkap tidak boleh menggantikan arsip sebelumnya dan tidak boleh dianggap aman
    if (failedAssets.length > 0) {
      return {
        success: false,
        slug,
        error: `Gagal menyalin ${failedAssets.length} aset undangan ke arsip.`,
        failedAssets,
      };
    }

    // 4. Simpan index.html mandiri di folder NAS
    const targetHtmlPath = path.join(clientArchiveDir, "index.html");
    await fs.promises.writeFile(targetHtmlPath, standaloneHtml, "utf-8");
    // Arsip di bawah data/archives disalin ke penyimpanan bersama; jalur NAS lain dikelola di luar aplikasi.
    if (sharedRelativePath(clientArchiveDir)) await shareDirectory(clientArchiveDir);

    logger.info("NasArchive", "Undangan diarsipkan", { slug, dir: clientArchiveDir });
    return { success: true, slug };
  } catch (err: any) {
    logger.error("NasArchive", "Sinkronisasi arsip NAS gagal", err, { invitationId });
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Membaca HTML arsip dari NAS jika tersedia
 */
export async function readNasArchiveHtml(slug: string): Promise<string | null> {
  const isEnabled = await isNasArchiveEnabled();
  if (!isEnabled) return null;

  try {
    const nasRoot = await getNasArchivePath();
    const safeSlug = path.basename(slug);
    const htmlPath = path.join(nasRoot, safeSlug, "index.html");
    await ensureSharedFile(htmlPath);

    if (await fileExists(htmlPath)) {
      return await fs.promises.readFile(htmlPath, "utf-8");
    }
  } catch (err) {
    logger.warn("NasArchive", "Arsip HTML gagal dibaca", { slug, error: err instanceof Error ? err.message : String(err) });
  }
  return null;
}

/**
 * Mengambil path fisik aset media di NAS untuk streaming
 */
export async function getNasArchiveAssetPath(slug: string, fileName: string): Promise<string | null> {
  const isEnabled = await isNasArchiveEnabled();
  if (!isEnabled) return null;

  try {
    const nasRoot = await getNasArchivePath();
    const safeSlug = path.basename(slug);
    const safeFile = path.basename(fileName);
    const assetPath = path.join(nasRoot, safeSlug, "assets", safeFile);
    await ensureSharedFile(assetPath);

    if (await fileExists(assetPath)) {
      return assetPath;
    }
  } catch (err) {
    logger.warn("NasArchive", "Aset arsip tidak dapat dicari", { slug, fileName, error: err instanceof Error ? err.message : String(err) });
  }
  return null;
}

/**
 * Memverifikasi status arsip NAS (untuk dasbor admin)
 */
export async function verifyNasArchiveStatus(slug: string): Promise<{
  exists: boolean;
  htmlExists: boolean;
  assetCount: number;
  sizeBytes: number;
  path: string;
}> {
  try {
    const nasRoot = await getNasArchivePath();
    const safeSlug = path.basename(slug);
    const archiveDir = path.join(nasRoot, safeSlug);
    const htmlPath = path.join(archiveDir, "index.html");
    const assetsDir = path.join(archiveDir, "assets");

    const htmlOk = await fileExists(htmlPath);
    let assetCount = 0;
    let sizeBytes = 0;

    if (htmlOk) {
      const htmlStat = await fs.promises.stat(htmlPath);
      sizeBytes += htmlStat.size;
    }

    if (await fileExists(assetsDir)) {
      const files = await fs.promises.readdir(assetsDir);
      assetCount = files.length;
      for (const f of files) {
        try {
          const s = await fs.promises.stat(path.join(assetsDir, f));
          sizeBytes += s.size;
        } catch (err) {
          logger.warn("NasArchive", "Aset arsip tidak terbaca saat menghitung ukuran", { slug, file: f, error: err instanceof Error ? err.message : String(err) });
        }
      }
    }

    return {
      exists: htmlOk,
      htmlExists: htmlOk,
      assetCount,
      sizeBytes,
      path: archiveDir,
    };
  } catch {
    return {
      exists: false,
      htmlExists: false,
      assetCount: 0,
      sizeBytes: 0,
      path: "",
    };
  }
}

/**
 * Menghapus arsip di NAS jika undangan dihapus permanen oleh admin
 */
export async function purgeNasArchive(slug: string): Promise<boolean> {
  try {
    const nasRoot = await getNasArchivePath();
    const safeSlug = path.basename(slug);
    const archiveDir = path.join(nasRoot, safeSlug);

    if (await fileExists(archiveDir)) {
      await fs.promises.rm(archiveDir, { recursive: true, force: true });
      if (sharedRelativePath(archiveDir)) await unshareFiles(archiveDir);
      return true;
    }
  } catch (err) {
    logger.error("NasArchive", "Arsip gagal dihapus", err, { slug });
  }
  return false;
}
