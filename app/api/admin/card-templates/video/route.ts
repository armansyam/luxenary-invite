import crypto from "crypto";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { fileTypeFromBuffer } from "file-type";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { readFormBody } from "@/lib/requestBody";
import { getClientIp } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";
import { resolveLocalUploadPath, uploadFile } from "@/lib/storage";
import { shareFile } from "@/lib/sharedFiles";
import { optimizeFeatureLoopVideo } from "@/lib/videoOptimizer";

export const dynamic = "force-dynamic";

const MAX_VIDEO_UPLOAD_BYTES = 30 * 1024 * 1024;

/**
 * Unggahan video latar pendek (maks 15 detik, tanpa suara, loop mulus crossfade + 720p ponsel + poster WebP)
 * untuk builder template di tab admin "Fitur & Tampilan" (`WELCOME` & `OPENING`).
 * Disimpan lewat `uploadFile()` ke `theme-assets/vid_<hash>*` agar di produksi terlayani dari R2 CDN (`HTTP 206` + cache HIT).
 */
export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;

    const form = await readFormBody(req);
    const file = form.get("file");
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "Pilih berkas video (MP4, WebM, atau MOV)." }, { status: 400 });
    }
    if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Ukuran video maksimal 30 MB (durasi maks 15 detik)." }, { status: 413 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = await fileTypeFromBuffer(buffer);
    if (!detected || !detected.mime.startsWith("video/")) {
      return NextResponse.json(
        { error: "Format berkas video tidak valid. Unggah MP4, WebM, atau MOV." },
        { status: 415 },
      );
    }

    const { desktopMp4, mobileMp4, posterWebp } = await optimizeFeatureLoopVideo(buffer, "card-tpl");
    const hash = crypto.createHash("sha256").update(desktopMp4).digest("hex").slice(0, 24);
    const desktopRel = `theme-assets/vid_${hash}.mp4`;
    const mobileRel = `theme-assets/vid_${hash}-720p.mp4`;
    const posterRel = `theme-assets/vid_${hash}-poster.webp`;

    const [url, mobileUrl, posterUrl] = await Promise.all([
      uploadFile(desktopMp4, desktopRel, "video/mp4"),
      uploadFile(mobileMp4, mobileRel, "video/mp4"),
      uploadFile(posterWebp, posterRel, "image/webp"),
    ]);

    for (const u of [url, mobileUrl, posterUrl]) {
      const localPath = resolveLocalUploadPath(u);
      if (localPath) await shareFile(path.normalize(localPath));
    }

    const actor = guard.session.user;
    await prisma.adminAuditLog.create({
      data: {
        adminId: actor.id ?? null,
        adminLabel: actor.email ?? null,
        action: "CARD_VIDEO_UPLOAD",
        details: `Mengunggah video latar fitur vid_${hash}.mp4 (1080p: ${desktopMp4.length} B, 720p: ${mobileMp4.length} B)`,
        ipAddress: getClientIp(req),
      },
    });

    return NextResponse.json({
      success: true,
      url,
      mobileUrl,
      posterUrl,
      sizeBytes: desktopMp4.length,
      mobileSizeBytes: mobileMp4.length,
    });
  } catch (error) {
    return routeError("AdminCardTemplateVideo", error, "Gagal mengunggah video latar.");
  }
}
