import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { getClientIp } from "@/lib/rateLimit";
import { invalidateCameraFilters, listCameraFilters, withoutLutData } from "@/lib/cameraFilters";
import { cameraFilterUsage, parseCameraFilterInput } from "@/lib/cameraFilterAdmin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    invalidateCameraFilters();
    const [filters, usage] = await Promise.all([listCameraFilters(), cameraFilterUsage()]);
    return NextResponse.json({ success: true, filters: filters.map(withoutLutData), usage });
  } catch (error) {
    return routeError("AdminCameraFilters", error, "Gagal memuat preset filter kamera.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const parsed = parseCameraFilterInput(await req.json().catch(() => null), true);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const data = parsed.data;

    const exists = await prisma.cameraFilterPreset.findUnique({ where: { key: data.key! }, select: { id: true } });
    if (exists) return NextResponse.json({ error: `Key "${data.key}" sudah dipakai preset lain.` }, { status: 409 });

    const last = await prisma.cameraFilterPreset.aggregate({ _max: { sortOrder: true } });
    const actor = guard.session.user;
    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.cameraFilterPreset.create({
        data: {
          key: data.key!,
          name: data.name!,
          subName: data.subName ?? "",
          description: data.description ?? "",
          badge: data.badge ?? "",
          look: data.look!,
          planTypes: data.planTypes ?? [],
          isActive: data.isActive ?? true,
          sortOrder: data.sortOrder ?? (last._max.sortOrder ?? 0) + 10,
        },
      });
      await tx.adminAuditLog.create({
        data: { adminId: actor.id ?? null, adminLabel: actor.email ?? null, action: "CAMERA_FILTER_CREATE", details: `Preset ${row.key} (${row.name})`, ipAddress: getClientIp(req) },
      });
      return row;
    });
    invalidateCameraFilters();
    return NextResponse.json({ success: true, id: created.id }, { status: 201 });
  } catch (error) {
    return routeError("AdminCameraFilters", error, "Gagal membuat preset filter kamera.");
  }
}
