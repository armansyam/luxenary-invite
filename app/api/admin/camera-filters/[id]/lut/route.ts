import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { getClientIp } from "@/lib/rateLimit";
import { invalidateCameraFilters } from "@/lib/cameraFilters";
import { encodeLutData, MAX_STORED_LUT_SIZE, parseCubeLut } from "@/lib/cubeLut";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };
type LookJson = Record<string, Prisma.InputJsonValue> & { lut?: { size: number; data: string; name?: string } };

/** LUT 65³ dalam teks ±8 MB; batas ini memberi ruang untuk angka berpresisi panjang. */
const MAX_CUBE_BYTES = 12 * 1024 * 1024;

async function findPreset(id: string) {
  const preset = await prisma.cameraFilterPreset.findUnique({ where: { id }, select: { id: true, key: true, look: true } });
  return preset ? { ...preset, look: (preset.look ?? {}) as LookJson } : null;
}

/** Data LUT lengkap untuk pratinjau dan duplikat di editor admin. */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const preset = await findPreset((await params).id);
    if (!preset) return NextResponse.json({ error: "Preset tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ success: true, lut: preset.look.lut ?? null });
  } catch (error) {
    return routeError("AdminCameraFilterLut", error, "Gagal memuat LUT preset.");
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const preset = await findPreset((await params).id);
    if (!preset) return NextResponse.json({ error: "Preset tidak ditemukan." }, { status: 404 });

    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Pilih berkas .cube." }, { status: 400 });
    if (!/\.cube$/i.test(file.name)) return NextResponse.json({ error: "Berkas harus berakhiran .cube." }, { status: 400 });
    if (file.size > MAX_CUBE_BYTES) return NextResponse.json({ error: "Berkas .cube maksimal 12 MB." }, { status: 400 });

    const parsed = parseCubeLut(await file.text());
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const name = file.name.slice(0, 120);
    const lut = { size: parsed.lut.size, data: encodeLutData(parsed.lut.data), name };
    const originalSize = parsed.inputSize;

    const actor = guard.session.user;
    await prisma.$transaction(async (tx) => {
      await tx.cameraFilterPreset.update({ where: { id: preset.id }, data: { look: { ...preset.look, lut } } });
      await tx.adminAuditLog.create({
        data: {
          adminId: actor.id ?? null,
          adminLabel: actor.email ?? null,
          action: "CAMERA_FILTER_LUT_UPLOAD",
          details: `Preset ${preset.key}: ${name} (${originalSize}³${originalSize > MAX_STORED_LUT_SIZE ? ` → ${lut.size}³` : ""})`,
          ipAddress: getClientIp(req),
        },
      });
    });
    invalidateCameraFilters();
    return NextResponse.json({ success: true, lutInfo: { size: lut.size, name }, originalSize });
  } catch (error) {
    return routeError("AdminCameraFilterLut", error, "Gagal menyimpan LUT preset.");
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const preset = await findPreset((await params).id);
    if (!preset) return NextResponse.json({ error: "Preset tidak ditemukan." }, { status: 404 });
    if (!preset.look.lut) return NextResponse.json({ success: true });

    const { lut, ...look } = preset.look;
    const actor = guard.session.user;
    await prisma.$transaction(async (tx) => {
      await tx.cameraFilterPreset.update({ where: { id: preset.id }, data: { look } });
      await tx.adminAuditLog.create({
        data: { adminId: actor.id ?? null, adminLabel: actor.email ?? null, action: "CAMERA_FILTER_LUT_DELETE", details: `Preset ${preset.key}: ${lut.name ?? `${lut.size}³`}`, ipAddress: getClientIp(req) },
      });
    });
    invalidateCameraFilters();
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("AdminCameraFilterLut", error, "Gagal menghapus LUT preset.");
  }
}
