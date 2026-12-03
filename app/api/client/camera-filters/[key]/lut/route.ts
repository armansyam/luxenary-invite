import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { routeError } from "@/lib/routeError";
import { listCameraFilters } from "@/lib/cameraFilters";

export const dynamic = "force-dynamic";

/**
 * Data LUT satu preset untuk pratinjau pemilih filter di dasbor Momen; daftar filter dasbor hanya membawa `lutInfo`.
 * Hanya untuk akun yang masuk: halaman kamera sudah menerima LUT preset undangannya langsung dari server.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Sesi berakhir. Silakan masuk lagi." }, { status: 401 });
    const { key } = await params;
    const filter = (await listCameraFilters()).find((f) => f.id === key);
    if (!filter) return NextResponse.json({ error: "Preset tidak ditemukan." }, { status: 404 });
    return NextResponse.json(
      { success: true, lut: filter.lut ?? null },
      { headers: { "Cache-Control": "private, max-age=300" } },
    );
  } catch (error) {
    return routeError("ClientCameraFilterLut", error, "Gagal memuat LUT preset.");
  }
}
