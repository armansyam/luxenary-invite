import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { getClientIp } from "@/lib/rateLimit";
import { cardTemplateUsage, defaultTemplateKey, invalidateCardTemplates, isTemplateKind, parseCardTemplateInput } from "@/lib/cardTemplates";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const { id } = await params;
    const current = await prisma.cardTemplate.findUnique({ where: { id }, select: { key: true, kind: true, isBuiltin: true } });
    if (!current || !isTemplateKind(current.kind)) return NextResponse.json({ error: "Template tidak ditemukan." }, { status: 404 });
    const parsed = parseCardTemplateInput(await req.json().catch(() => null), false, current.kind);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    // Template bawaan adalah desain asli yang dipakai klien lama; perubahannya lewat duplikat, seperti master tema.
    const editsDesign = ["name", "badge", "description", "spec"].some((k) => k in parsed.data);
    if (current.isBuiltin && editsDesign) {
      return NextResponse.json({ error: "Template bawaan tidak bisa diubah. Duplikat dulu, lalu ubah salinannya." }, { status: 409 });
    }
    if (current.key === defaultTemplateKey(current.kind) && parsed.data.isActive === false) {
      return NextResponse.json({ error: "Template bawaan utama tidak bisa dinonaktifkan." }, { status: 409 });
    }

    const actor = guard.session.user;
    await prisma.$transaction(async (tx) => {
      await tx.cardTemplate.update({ where: { id }, data: parsed.data });
      await tx.adminAuditLog.create({
        data: {
          adminId: actor.id ?? null,
          adminLabel: actor.email ?? null,
          action: "CARD_TEMPLATE_UPDATE",
          details: `Template ${current.key}: ${Object.keys(parsed.data).join(", ")}`,
          ipAddress: getClientIp(req),
        },
      });
    });
    invalidateCardTemplates();
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("AdminCardTemplates", error, "Gagal menyimpan template kartu.");
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const { id } = await params;
    const current = await prisma.cardTemplate.findUnique({ where: { id }, select: { key: true, kind: true, name: true, isBuiltin: true } });
    if (!current || !isTemplateKind(current.kind)) return NextResponse.json({ error: "Template tidak ditemukan." }, { status: 404 });
    if (current.isBuiltin) return NextResponse.json({ error: "Template bawaan tidak bisa dihapus." }, { status: 409 });
    const used = (await cardTemplateUsage(current.kind))[current.key] ?? 0;
    if (used > 0) {
      return NextResponse.json({ error: `Template dipakai ${used} undangan. Nonaktifkan saja agar tidak bisa dipilih lagi.` }, { status: 409 });
    }

    const actor = guard.session.user;
    await prisma.$transaction(async (tx) => {
      await tx.cardTemplate.delete({ where: { id } });
      await tx.adminAuditLog.create({
        data: { adminId: actor.id ?? null, adminLabel: actor.email ?? null, action: "CARD_TEMPLATE_DELETE", details: `Template ${current.key} (${current.name})`, ipAddress: getClientIp(req) },
      });
    });
    invalidateCardTemplates();
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("AdminCardTemplates", error, "Gagal menghapus template kartu.");
  }
}
