import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { getClientIp } from "@/lib/rateLimit";
import { DEFAULT_CAMERA_FILTER_KEY, invalidateCameraFilters } from "@/lib/cameraFilters";
import { cameraFilterUsage, parseCameraFilterInput } from "@/lib/cameraFilterAdmin";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const { id } = await params;
    const parsed = parseCameraFilterInput(await req.json().catch(() => null), false);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const current = await prisma.cameraFilterPreset.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Preset tidak ditemukan." }, { status: 404 });
    // Preset bawaan dipakai undangan yang belum memilih filter; menonaktifkannya membuat pilihan bawaan hilang dari dasbor.
    if (current.key === DEFAULT_CAMERA_FILTER_KEY && parsed.data.isActive === false) {
      return NextResponse.json({ error: "Preset bawaan tidak bisa dinonaktifkan." }, { status: 409 });
    }

    // Editor tidak memegang data LUT (daftar mengirim `lutInfo` saja); LUT diganti atau dihapus lewat rute /lut.
    if (parsed.data.look !== undefined) {
      const { lut: _ignored, ...rest } = parsed.data.look as Record<string, Prisma.InputJsonValue>;
      const storedLut = (current.look as { lut?: Prisma.InputJsonValue } | null)?.lut;
      parsed.data.look = storedLut ? { ...rest, lut: storedLut } : rest;
    }

    const actor = guard.session.user;
    await prisma.$transaction(async (tx) => {
      await tx.cameraFilterPreset.update({ where: { id }, data: parsed.data });
      await tx.adminAuditLog.create({
        data: {
          adminId: actor.id ?? null,
          adminLabel: actor.email ?? null,
          action: "CAMERA_FILTER_UPDATE",
          details: `Preset ${current.key}: ${Object.keys(parsed.data).join(", ")}`,
          ipAddress: getClientIp(req),
        },
      });
    });
    invalidateCameraFilters();
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("AdminCameraFilters", error, "Gagal menyimpan preset filter kamera.");
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const { id } = await params;
    const current = await prisma.cameraFilterPreset.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Preset tidak ditemukan." }, { status: 404 });
    if (current.key === DEFAULT_CAMERA_FILTER_KEY) {
      return NextResponse.json({ error: "Preset bawaan tidak bisa dihapus." }, { status: 409 });
    }
    const usage = (await cameraFilterUsage())[current.key];
    if (usage && usage.total > 0) {
      return NextResponse.json(
        { error: `Preset dipakai ${usage.total} undangan. Nonaktifkan saja agar tidak bisa dipilih lagi.` },
        { status: 409 },
      );
    }

    const actor = guard.session.user;
    await prisma.$transaction(async (tx) => {
      await tx.cameraFilterPreset.delete({ where: { id } });
      await tx.adminAuditLog.create({
        data: { adminId: actor.id ?? null, adminLabel: actor.email ?? null, action: "CAMERA_FILTER_DELETE", details: `Preset ${current.key} (${current.name})`, ipAddress: getClientIp(req) },
      });
    });
    invalidateCameraFilters();
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("AdminCameraFilters", error, "Gagal menghapus preset filter kamera.");
  }
}
