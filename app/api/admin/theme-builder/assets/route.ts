import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { readFormBody } from "@/lib/requestBody";
import { unshareFiles } from "@/lib/sharedFiles";
import {
  THEME_ASSET_DIR,
  assetUsage,
  builtinOrnamentGroups,
  recordBuilderAudit,
  saveLibraryImage,
  uploadedAssets,
} from "@/lib/themeBuilder/server";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

export async function GET() {
  try {
    const guard = await requireAdminModule("themes");
    if (!guard.ok) return guard.response;
    return NextResponse.json({ success: true, uploads: await uploadedAssets(), builtin: builtinOrnamentGroups() });
  } catch (error) {
    return routeError("ThemeBuilderAssets", error);
  }
}

/** Unggah gambar ke pustaka bersama (ornamen, bingkai, tekstur latar, media bawaan); aturannya di `saveLibraryImage`. */
export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminModule("themes");
    if (!guard.ok) return guard.response;

    const form = await readFormBody(req);
    const file = form.get("file");
    if (!file || typeof file === "string") return NextResponse.json({ error: "Pilih berkas gambar ornamen." }, { status: 400 });
    if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Ukuran ornamen maksimal 6 MB." }, { status: 413 });

    const saved = await saveLibraryImage(Buffer.from(await file.arrayBuffer()));
    if (!saved.ok) return NextResponse.json({ error: saved.error }, { status: saved.status });
    await recordBuilderAudit(req, guard.session, "THEME_ASSET_UPLOAD", `Mengunggah gambar pustaka builder ${saved.name} (${saved.size} byte)`);
    return NextResponse.json({ success: true, url: saved.url, size: saved.size, opaque: saved.opaque });
  } catch (error) {
    return routeError("ThemeBuilderAssets", error);
  }
}

/** Hapus ornamen unggahan hanya bila tidak ada tema, salinan undangan, HTML terbit, atau demo yang masih menautnya. */
export async function DELETE(req: NextRequest) {
  try {
    const guard = await requireAdminModule("themes");
    if (!guard.ok) return guard.response;

    const url = new URL(req.url).searchParams.get("url") || "";
    const match = url.match(/^\/uploads\/theme-assets\/([a-f0-9]{24}\.(?:webp|png|jpe?g))$/i);
    if (!match) return NextResponse.json({ error: "Hanya ornamen unggahan yang dapat dihapus." }, { status: 400 });

    const usage = await assetUsage(url);
    if (usage.length) {
      return NextResponse.json({ error: "Ornamen masih dipakai dan tidak dapat dihapus.", usage }, { status: 409 });
    }
    const assetPath = path.join(/*turbopackIgnore: true*/ THEME_ASSET_DIR, match[1]);
    await fs.promises.rm(assetPath, { force: true });
    await unshareFiles(assetPath);
    await recordBuilderAudit(req, guard.session, "THEME_ASSET_DELETE", `Menghapus gambar pustaka builder ${match[1]}`);
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("ThemeBuilderAssets", error);
  }
}
