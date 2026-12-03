import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { hasAdminPermission } from "@/lib/adminPermissions";
import { routeError } from "@/lib/routeError";
import { parseFeatureSettings } from "@/lib/featureSettings";
import { cardTemplatesForClient, isTemplateKind, TEMPLATE_FIELD } from "@/lib/cardTemplates";

export const dynamic = "force-dynamic";

/**
 * Template yang bisa dipilih untuk undangan ini: Kartu Meja QR (studio cetak, bawaan), Layar Pembuka kamera
 * (`?kind=OPENING`), atau Layar Sapa TV (`?kind=WELCOME`).
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Sesi berakhir. Silakan masuk lagi." }, { status: 401 });
    const kind = req.nextUrl.searchParams.get("kind") ?? "TABLE_QR";
    if (!isTemplateKind(kind)) return NextResponse.json({ error: "Jenis template tidak dikenal." }, { status: 400 });
    const { id } = await params;
    const invitation = await prisma.invitation.findUnique({ where: { id }, select: { userId: true, featureSettings: true } });
    if (!invitation || (invitation.userId !== session.user.id && !hasAdminPermission(session.user, "invitations"))) {
      return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
    }
    const fs = parseFeatureSettings(invitation.featureSettings);
    const { templates, selectedKey } = await cardTemplatesForClient<typeof kind>(fs[TEMPLATE_FIELD[kind]], kind);
    return NextResponse.json({
      success: true,
      selectedKey,
      templates: templates.map(({ key, name, badge, description, spec }) => ({ key, name, badge, description, spec })),
    });
  } catch (error) {
    return routeError("ClientCardTemplates", error, "Gagal memuat template kartu.");
  }
}
