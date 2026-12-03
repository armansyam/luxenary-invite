import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { getClientIp } from "@/lib/rateLimit";
import { cardTemplateUsage, invalidateCardTemplates, listCardTemplates, parseCardTemplateInput } from "@/lib/cardTemplates";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    invalidateCardTemplates();
    const [templates, usage] = await Promise.all([listCardTemplates(), cardTemplateUsage()]);
    return NextResponse.json({ success: true, templates, usage });
  } catch (error) {
    return routeError("AdminCardTemplates", error, "Gagal memuat template kartu.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const parsed = parseCardTemplateInput(await req.json().catch(() => null), true);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const data = parsed.data;

    const exists = await prisma.cardTemplate.findUnique({ where: { key: data.key! }, select: { id: true } });
    if (exists) return NextResponse.json({ error: `Key "${data.key}" sudah dipakai template lain.` }, { status: 409 });

    const last = await prisma.cardTemplate.aggregate({ _max: { sortOrder: true } });
    const actor = guard.session.user;
    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.cardTemplate.create({
        data: {
          key: data.key!,
          name: data.name!,
          badge: data.badge ?? "",
          description: data.description ?? "",
          spec: data.spec!,
          // Template baru mulai sebagai draf kecuali admin langsung mengaktifkannya.
          isActive: data.isActive ?? false,
          sortOrder: data.sortOrder ?? (last._max.sortOrder ?? 0) + 10,
        },
      });
      await tx.adminAuditLog.create({
        data: { adminId: actor.id ?? null, adminLabel: actor.email ?? null, action: "CARD_TEMPLATE_CREATE", details: `Template ${row.key} (${row.name})`, ipAddress: getClientIp(req) },
      });
      return row;
    });
    invalidateCardTemplates();
    return NextResponse.json({ success: true, id: created.id }, { status: 201 });
  } catch (error) {
    return routeError("AdminCardTemplates", error, "Gagal membuat template kartu.");
  }
}
