import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { hasAdminPermission } from "@/lib/adminPermissions";
import { routeError } from "@/lib/routeError";
import { parseFeatureSettings } from "@/lib/featureSettings";
import { cardTemplatesForClient } from "@/lib/cardTemplates";

export const dynamic = "force-dynamic";

/** Template Kartu Meja QR yang bisa dipilih untuk undangan ini (studio cetak kartu di dasbor Momen). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Sesi berakhir. Silakan masuk lagi." }, { status: 401 });
    const { id } = await params;
    const invitation = await prisma.invitation.findUnique({ where: { id }, select: { userId: true, featureSettings: true } });
    if (!invitation || (invitation.userId !== session.user.id && !hasAdminPermission(session.user, "invitations"))) {
      return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
    }
    const { templates, selectedKey } = await cardTemplatesForClient(parseFeatureSettings(invitation.featureSettings).memoriesCardLayout);
    return NextResponse.json({
      success: true,
      selectedKey,
      templates: templates.map(({ key, name, badge, description, spec }) => ({ key, name, badge, description, spec })),
    });
  } catch (error) {
    return routeError("ClientCardTemplates", error, "Gagal memuat template kartu.");
  }
}
