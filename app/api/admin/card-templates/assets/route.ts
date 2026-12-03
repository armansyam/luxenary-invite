import { NextRequest, NextResponse } from "next/server";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { readFormBody } from "@/lib/requestBody";
import { getClientIp } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";
import { builtinOrnamentGroups, saveLibraryImage, uploadedAssets } from "@/lib/themeBuilder/server";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

/**
 * Pustaka gambar bersama dengan Theme Builder, untuk latar dan ornamen template Kartu Meja QR. Rute terpisah dengan modul
 * izin `features`, jadi admin kartu tidak memerlukan izin tema. Menghapus gambar tetap hanya dari Theme Builder, yang
 * memeriksa pemakaian di tema dan template kartu.
 */
export async function GET() {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    return NextResponse.json({ success: true, uploads: await uploadedAssets(), builtin: builtinOrnamentGroups() });
  } catch (error) {
    return routeError("AdminCardTemplateAssets", error, "Gagal memuat pustaka gambar.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const form = await readFormBody(req);
    const file = form.get("file");
    if (!file || typeof file === "string") return NextResponse.json({ error: "Pilih berkas gambar." }, { status: 400 });
    if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Ukuran gambar maksimal 6 MB." }, { status: 413 });
    const saved = await saveLibraryImage(Buffer.from(await file.arrayBuffer()));
    if (!saved.ok) return NextResponse.json({ error: saved.error }, { status: saved.status });
    const actor = guard.session.user;
    await prisma.adminAuditLog.create({
      data: { adminId: actor.id ?? null, adminLabel: actor.email ?? null, action: "CARD_ASSET_UPLOAD", details: `Mengunggah gambar kartu ${saved.name} (${saved.size} byte)`, ipAddress: getClientIp(req) },
    });
    return NextResponse.json({ success: true, url: saved.url, size: saved.size, opaque: saved.opaque });
  } catch (error) {
    return routeError("AdminCardTemplateAssets", error, "Gagal mengunggah gambar.");
  }
}
