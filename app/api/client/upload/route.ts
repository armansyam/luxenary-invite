import { NextRequest, NextResponse } from "next/server";
import path from "path";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import { listInvitationImageBases, uploadFile } from "@/lib/storage";
import { optimizeFeatureLoopVideo, optimizeWebVideo, optimizeWebAudio, prepareTeaserVideo } from "@/lib/videoOptimizer";
import { auth } from "@/auth";
import { hasAdminPermission } from "@/lib/adminPermissions";
import { logger } from "@/lib/logger";
import { routeError } from "@/lib/routeError";
import { readFormBody } from "@/lib/requestBody";
import { removeIfExists } from "@/lib/fsSafe";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimitDb } from "@/lib/rateLimit";
import { MEDIA_SLOT_FILE_NAMES } from "@/lib/mediaSlots";
import { getAdminSetting, parseTeaserVideoMb, parseTeaserVideoSeconds } from "@/lib/settings";
import { suggestBgScrim } from "@/lib/bgPhotoTone";
import { getInvitationLockStatus } from "@/app/api/client/invitations/[id]/route";

// SLOT_FILE_NAMES = 9 slot resmi DB (dari lib/mediaSlots.ts) + slot upload tambahan non-DB
const SLOT_FILE_NAMES: Record<string, string> = {
  ...MEDIA_SLOT_FILE_NAMES,
  // Slot non-DB: tidak tersimpan di tabel media, tetapi diproses oleh upload handler
  QRIS: "qris",
  MEMORIES_COVER: "memories-cover",
  WELCOME_BG: "welcome-bg",
  WELCOME_BG_VIDEO: "welcome-bg-video",
  OPENING_BG_VIDEO: "opening-bg-video",
  VIDEO_TEASER: "video-teaser",
  MUSIC: "wedding-song",
};

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized. Silakan login terlebih dahulu." }, { status: 401 });
    }

    // Rate limit: maks 10 upload/menit per IP — mencegah bandwidth & disk exhaustion
    const ip = getClientIp(req);
    if (!(await rateLimitDb(`upload:${ip}`, 10, 60_000))) {
      return NextResponse.json(
        { error: "Terlalu banyak upload. Silakan tunggu beberapa saat sebelum mencoba lagi." },
        { status: 429 }
      );
    }

    const formData = await readFormBody(req);
    const file = formData.get("file") as File | null;
    const rawInvitationId = (formData.get("invitationId") as string) || "";
    const rawSlot = (formData.get("slot") as string) || "photo";

    if (!file) {
      return NextResponse.json({ error: "File media tidak ditemukan" }, { status: 400 });
    }

    // Sanitize folder and slot identifiers to prevent path traversal
    const safeInvitationId = rawInvitationId.replace(/[^a-zA-Z0-9_-]/g, "");

    // Folder tujuan selalu milik undangan yang ada dan dipegang pengunggah: id kosong atau tak dikenal dulu menulis ke
    // folder bersama ("general") atau folder bernama bebas yang bisa saling timpa antar pengguna.
    const inv = safeInvitationId
      ? await prisma.invitation.findUnique({
          where: { id: safeInvitationId },
          select: { userId: true, status: true, adminUnlockedUntil: true, isLockedPermanently: true, eventData: true, isFreeDraft: true },
        })
      : null;
    if (!inv) {
      return NextResponse.json({ error: "Undangan tujuan unggahan tidak ditemukan." }, { status: 404 });
    }
    const isAdmin = hasAdminPermission(session.user, "invitations");
    if (inv.userId !== session.user.id && !isAdmin) {
      return NextResponse.json({ error: "Forbidden. Anda tidak memiliki akses ke undangan ini." }, { status: 403 });
    }
    const slotKey = rawSlot.toUpperCase();
    if (!isAdmin && (inv.status === "ARCHIVED" || inv.status === "TAKEN_DOWN")) {
      return NextResponse.json(
        { error: "Undangan ini telah diarsipkan atau dinonaktifkan sehingga media tidak dapat diunggah." },
        { status: 403 },
      );
    }
    // Kunci Studio yang sama dengan PUT undangan: nama berkas per slot tetap, jadi unggahan saat terkunci menimpa media
    // yang sedang tampil walau penyimpanannya ditolak. Sampul Momen & Latar Layar Sapa disimpan lewat PATCH yang boleh setelah terbit.
    const POST_PUBLISH_UPLOAD_SLOTS = new Set(["MEMORIES_COVER", "WELCOME_BG", "WELCOME_BG_VIDEO", "OPENING_BG_VIDEO"]);
    if (!POST_PUBLISH_UPLOAD_SLOTS.has(slotKey) && !isAdmin && getInvitationLockStatus(inv).isLocked) {
      return NextResponse.json(
        { error: "Undangan ini telah diterbitkan dan studio terkunci. Silakan ajukan Buka Kunci Darurat kepada Administrator." },
        { status: 403 }
      );
    }
    const baseSlug = SLOT_FILE_NAMES[slotKey] || rawSlot.toLowerCase().replace(/[^a-z0-9_-]/g, "") || "photo";

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Pathing logic
    const relativePathBase = `invitations/${safeInvitationId}`;
    const isAudio = file.type.startsWith("audio/") || file.name.endsWith(".mp3") || file.name.endsWith(".wav") || file.name.endsWith(".m4a") || slotKey === "MUSIC";
    const isVideo = !isAudio && (file.type.startsWith("video/") || file.name.endsWith(".mp4") || file.name.endsWith(".webm") || file.name.endsWith(".mov"));
    const FEATURE_VIDEO_ONLY_SLOTS = new Set(["WELCOME_BG_VIDEO", "OPENING_BG_VIDEO"]);
    // Sama dengan slot `allowVideo` di StudioThemeAndCoverSections.tsx + slot video latar fitur.
    const VIDEO_CAPABLE_SLOTS = new Set([
      "LANDING_COVER",
      "LANDING_COVER_DESKTOP",
      "HOME_PHOTO",
      "DESKTOP_SIDEBAR",
      "GLOBAL_FIXED_BG",
      "CLOSING_COVER",
      "WELCOME_BG_VIDEO",
      "OPENING_BG_VIDEO",
      "VIDEO_TEASER",
    ]);
    const isTeaser = slotKey === "VIDEO_TEASER";
    if (isTeaser && !isVideo) {
      return NextResponse.json({ error: "Video Teaser hanya menerima file video MP4." }, { status: 400 });
    }
    if (isAudio && slotKey !== "MUSIC") {
      return NextResponse.json({ error: "Berkas audio hanya dapat diunggah pada slot Musik Latar." }, { status: 400 });
    }
    if (FEATURE_VIDEO_ONLY_SLOTS.has(slotKey) && !isVideo) {
      return NextResponse.json({ error: "Slot video latar hanya menerima berkas video (MP4, WebM, atau MOV)." }, { status: 400 });
    }
    if (isVideo && !VIDEO_CAPABLE_SLOTS.has(slotKey)) {
      return NextResponse.json({ error: "Slot ini hanya menerima berkas foto/gambar (JPG, PNG, atau WebP)." }, { status: 400 });
    }

    if (inv.isFreeDraft && !isAdmin && (isAudio || isVideo)) {
      return NextResponse.json(
        {
          error: "Unggah audio dan video hanya tersedia setelah paket diaktifkan. Aktifkan paket untuk membuka seluruh fitur media.",
          code: "FREE_DRAFT_MEDIA_BLOCKED",
        },
        { status: 403 }
      );
    }

    // ── Magic Bytes Validation (F-06) ──
    // Verifikasi konten aktual file, bukan hanya header Content-Type dari browser.
    // Mencegah file berbahaya (HTML, SVG, executable) yang berpura-pura sebagai media.
    const detectedType = await fileTypeFromBuffer(buffer);
    // Audio/video diteruskan ke ffmpeg, yang menebak format dari isi berkas: playlist teks (HLS/concat) yang tidak
    // dikenali file-type dapat membuat ffmpeg membuka berkas lokal atau URL lain. Gambar teks (SVG) juga tidak
    // terdeteksi file-type tetapi dirender sharp lewat librsvg, jadi jenis semua berkas wajib terdeteksi.
    if (!detectedType) {
      return NextResponse.json(
        {
          error: isAudio || isVideo
            ? "Format file audio/video tidak dikenali. Unggah MP3, WAV, M4A, MP4, WebM, atau MOV."
            : "Format file gambar tidak dikenali. Unggah JPEG, PNG, WebP, atau HEIC.",
        },
        { status: 415 }
      );
    }
    const mime = detectedType.mime;
    if (isAudio && !mime.startsWith("audio/") && !mime.startsWith("video/")) {
      return NextResponse.json(
        { error: "Format file audio tidak valid. Hanya MP3, WAV, M4A yang diizinkan." },
        { status: 415 }
      );
    }
    if (isVideo && !mime.startsWith("video/")) {
      return NextResponse.json(
        { error: "Format file video tidak valid. Hanya MP4, WebM, MOV yang diizinkan." },
        { status: 415 }
      );
    }
    if (!isAudio && !isVideo && !mime.startsWith("image/")) {
      return NextResponse.json(
        { error: "Format file gambar tidak valid. Hanya JPEG, PNG, WebP, HEIC yang diizinkan." },
        { status: 415 }
      );
    }

    // File size safety guards — baca batas upload dinamis dari AdminSetting
    let maxImageMb = 15;
    let maxVideoMb = 50;
    try {
      const settings = await prisma.adminSetting.findMany({
        where: { key: { in: ["max_upload_mb", "max_photo_upload_mb", "max_video_upload_mb"] } }
      });
      const settingMap = Object.fromEntries(settings.map(s => [s.key, s.value]));
      if (settingMap["max_photo_upload_mb"]) maxImageMb = Math.min(Number(settingMap["max_photo_upload_mb"]) || 15, 50);
      else if (settingMap["max_upload_mb"]) maxImageMb = Math.min(Number(settingMap["max_upload_mb"]) || 15, 50);

      if (settingMap["max_video_upload_mb"]) maxVideoMb = Math.min(Number(settingMap["max_video_upload_mb"]) || 50, 100);
    } catch (err) {
      logger.warn("ClientUpload", "Gagal membaca batas ukuran unggah; memakai batas bawaan", { error: err instanceof Error ? err.message : String(err) });
    }

    // Video Teaser punya batas sendiri: tidak dikompres ulang, jadi ukuran unggahan = data yang diunduh setiap tamu.
    const teaserMaxMb = isTeaser ? parseTeaserVideoMb(await getAdminSetting("max_teaser_video_mb")) : 0;
    if (isTeaser && file.size > teaserMaxMb * 1024 * 1024) {
      return NextResponse.json(
        { error: `Ukuran video ${(file.size / (1024 * 1024)).toFixed(1)} MB, batasnya ${teaserMaxMb} MB. Kecilkan dulu dengan panduan "Cara mengecilkan ukuran video".` },
        { status: 400 }
      );
    }
    if (isVideo && !isTeaser && file.size > maxVideoMb * 1024 * 1024) {
      return NextResponse.json(
        { error: `Ukuran video melebihi batas maksimal ${maxVideoMb} MB. Silakan potong durasi (maks 20 detik) atau kompres video Anda.` },
        { status: 400 }
      );
    }
    if (!isVideo && !isAudio && file.size > maxImageMb * 1024 * 1024) {
      return NextResponse.json(
        { error: `Ukuran foto melebihi batas maksimal ${maxImageMb} MB.` },
        { status: 400 }
      );
    }
    if (isAudio && file.size > 20 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Ukuran audio musik melebihi batas maksimal 20 MB." },
        { status: 400 }
      );
    }

    if (FEATURE_VIDEO_ONLY_SLOTS.has(slotKey)) {
      const { desktopMp4, mobileMp4, posterWebp } = await optimizeFeatureLoopVideo(buffer, baseSlug);
      const desktopName = `${baseSlug}.mp4`;
      const mobileName = `${baseSlug}-720p.mp4`;
      const posterName = `${baseSlug}-poster.webp`;
      const [desktopUrl, mobileUrl, posterUrl] = await Promise.all([
        uploadFile(desktopMp4, `${relativePathBase}/${desktopName}`, "video/mp4"),
        uploadFile(mobileMp4, `${relativePathBase}/${mobileName}`, "video/mp4"),
        uploadFile(posterWebp, `${relativePathBase}/${posterName}`, "image/webp"),
      ]);
      const ts = Date.now();
      return NextResponse.json({
        success: true,
        url: `${desktopUrl}?t=${ts}`,
        mobileUrl: `${mobileUrl}?t=${ts}`,
        posterUrl: `${posterUrl}?t=${ts}`,
        fileName: desktopName,
        folder: safeInvitationId,
        sizeBytes: desktopMp4.length,
        mobileSizeBytes: mobileMp4.length,
        mediaType: "video",
      });
    }

    if (isTeaser) {
      const maxSeconds = parseTeaserVideoSeconds(await getAdminSetting("max_teaser_video_seconds"));
      const { mp4, posterWebp, durationSec } = await prepareTeaserVideo(buffer, baseSlug, maxSeconds);
      const videoName = `${baseSlug}.mp4`;
      const [videoUrl, posterUrl] = await Promise.all([
        uploadFile(mp4, `${relativePathBase}/${videoName}`, "video/mp4"),
        uploadFile(posterWebp, `${relativePathBase}/${baseSlug}-poster.webp`, "image/webp"),
      ]);
      const ts = Date.now();
      return NextResponse.json({
        success: true,
        url: `${videoUrl}?t=${ts}`,
        posterUrl: `${posterUrl}?t=${ts}`,
        fileName: videoName,
        folder: safeInvitationId,
        sizeBytes: mp4.length,
        durationSec,
        mediaType: "video",
      });
    }

    let finalFileName = "";
    let finalBuffer: Buffer;

    if (isAudio) {
      // Audio: auto-compress to MP3 128kbps via FFmpeg
      // Mendukung input: MP3, WAV, M4A, OGG, FLAC, AAC
      finalFileName = `${baseSlug}.mp3`;
      finalBuffer = await optimizeWebAudio(buffer, baseSlug);
    } else if (isVideo) {
      // Automatic Video Web Optimization:
      // - Standardize to .mp4 (H.264 / AAC)
      // - Apply +faststart moov atom header for instant streaming playback
      // - Max 1080p scale with bitrate compression
      finalFileName = `${baseSlug}.mp4`;
      finalBuffer = await optimizeWebVideo(buffer, baseSlug);
    } else {
      // Intelligent Slot-Specific Dimensions & Lightweight Compression:
      let maxWidth = 1600;
      let maxHeight = 1600;
      let quality = 82;

      if (slotKey === "BRIDE_PHOTO" || slotKey === "GROOM_PHOTO" || slotKey === "PROFILE_PHOTO" || slotKey === "EVENT_PHOTO") {
        maxWidth = 1200;
        maxHeight = 1200;
        quality = 82;
      } else if (slotKey === "QRIS") {
        maxWidth = 800;
        maxHeight = 800;
        quality = 85;
      } else if (slotKey.startsWith("VENDOR")) {
        maxWidth = 600;
        maxHeight = 300;
        quality = 88;
      }

      finalFileName = `${baseSlug}.webp`;
      finalBuffer = await sharp(buffer)
        .rotate()
        .resize({
          width: maxWidth,
          height: maxHeight,
          fit: "inside",
          withoutEnlargement: true,
        })
        .sharpen({
          sigma: 0.8,
          m1: 0.5,
          m2: 1.5,
        })
        .webp({
          quality,
          effort: 4,
        })
        .toBuffer();
    }

    const relativePath = `${relativePathBase}/${finalFileName}`;
    let contentType = isAudio ? "audio/mpeg" : isVideo ? "video/mp4" : "image/webp";

    const performUpload = async () => {
      // Unggahan undangan DRAFT juga langsung ke R2: disk satu server tidak terlihat oleh server aplikasi lain.
      // Berkas format lain milik slot ini hanya dibersihkan pada penyimpanan lokal; di R2 terhapus bersama undangannya.
      if (process.env.STORAGE_PROVIDER !== "r2" && process.env.STORAGE_PROVIDER !== "s3") {
        const uploadsDir = path.join(process.cwd(), "public", "uploads", "invitations", safeInvitationId);
        try {
          const fs = await import("fs");
          const existingFiles = await fs.promises.readdir(uploadsDir).catch((err: NodeJS.ErrnoException) => {
            if (err.code === "ENOENT") return [] as string[]; // folder belum ada pada unggahan pertama
            throw err;
          });
          for (const f of existingFiles) {
            const fileBase = path.parse(f).name;
            const isMatchingSlot = fileBase === baseSlug || (baseSlug === "wedding-song" && f.startsWith("wedding-song"));
            if (isMatchingSlot && f !== finalFileName) await removeIfExists(path.join(uploadsDir, f));
          }
        } catch (err) {
          logger.warn("ClientUpload", "Pembersihan file lama untuk slot ini gagal", { uploadsDir, error: err instanceof Error ? err.message : String(err) });
        }
      }

      return uploadFile(finalBuffer, relativePath, contentType);
    };

    let uploadedUrl: string;
    if (inv.isFreeDraft && !isAdmin) {
      const parsedMaxPhotos = Number.parseInt(await getAdminSetting("free_draft_max_photos", "3"), 10);
      const maxFreeDraftPhotos = Number.isFinite(parsedMaxPhotos) && parsedMaxPhotos >= 1 ? parsedMaxPhotos : 3;

      // Kunci per undangan mencegah unggahan paralel menembus batas foto draf gratis.
      const lockedUpload = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`free_draft_media:${safeInvitationId}`}))`;

        const [existingMedia, storedBases] = await Promise.all([
          tx.invitationMedia.findMany({
            where: { invitationId: safeInvitationId },
            select: { mediaSlot: true, localPath: true },
          }),
          listInvitationImageBases(safeInvitationId),
        ]);

        const occupiedBases = new Set<string>(storedBases);
        for (const m of existingMedia) {
          const cleanUrl = (m.localPath || "").split("?")[0];
          if (cleanUrl && cleanUrl.includes(`/invitations/${safeInvitationId}/`)) {
            const baseName = path.parse(path.basename(cleanUrl)).name;
            if (baseName) {
              occupiedBases.add(baseName);
              continue;
            }
          }
          if (m.mediaSlot === "GALLERY") {
            occupiedBases.add(`gallery-ext:${cleanUrl || m.mediaSlot}`);
          } else {
            occupiedBases.add(MEDIA_SLOT_FILE_NAMES[m.mediaSlot as keyof typeof MEDIA_SLOT_FILE_NAMES] || m.mediaSlot.toLowerCase());
          }
        }

        const isGallerySlot = slotKey === "GALLERY" || slotKey.startsWith("GALLERY");
        const isReplacingSingleSlot =
          !isGallerySlot &&
          (existingMedia.some((m) => m.mediaSlot === slotKey) || occupiedBases.has(baseSlug));

        if (!isReplacingSingleSlot && occupiedBases.size >= maxFreeDraftPhotos) {
          return { blocked: true as const, maxFreeDraftPhotos };
        }

        const url = await performUpload();
        return { blocked: false as const, url };
      }, { timeout: 20_000 });

      if (lockedUpload.blocked) {
        return NextResponse.json(
          {
            error: `Draf gratis dibatasi maksimal ${lockedUpload.maxFreeDraftPhotos} foto. Aktifkan paket untuk mengunggah lebih banyak foto.`,
            code: "FREE_DRAFT_PHOTO_LIMIT",
          },
          { status: 403 }
        );
      }
      uploadedUrl = lockedUpload.url;
    } else {
      uploadedUrl = await performUpload();
    }
    
    // Add cache buster timestamp
    const publicUrl = `${uploadedUrl}?t=${Date.now()}`;

    // Foto latar: kepekatan scrim awal dihitung dari kecerahan foto ini sendiri (lib/bgPhotoTone.ts suggestBgScrim).
    let suggestedBgScrim: number | undefined;
    if (slotKey === "GLOBAL_FIXED_BG" && !isAudio && !isVideo) {
      const { channels } = await sharp(finalBuffer).stats();
      const [r, g, b] = [channels[0], channels[1] ?? channels[0], channels[2] ?? channels[0]].map((c) => c.mean / 255);
      suggestedBgScrim = suggestBgScrim(0.2126 * r + 0.7152 * g + 0.0722 * b);
    }

    return NextResponse.json({
      suggestedBgScrim,
      success: true,
      url: publicUrl,
      fileName: finalFileName,
      folder: safeInvitationId,
      sizeBytes: finalBuffer.length,
      mediaType: isAudio ? "audio" : isVideo ? "video" : "image",
    });
  } catch (error) {
    return routeError("ClientUpload", error, "Gagal mengunggah media");
  }
}
