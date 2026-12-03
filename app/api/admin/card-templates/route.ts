import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminModule } from "@/lib/adminAuth";
import { routeError } from "@/lib/routeError";
import { getClientIp } from "@/lib/rateLimit";
import { cardTemplateUsage, invalidateCardTemplates, isTemplateKind, listCardTemplates, parseCardTemplateInput } from "@/lib/cardTemplates";

export const dynamic = "force-dynamic";

/** `?kind=OPENING` untuk template Layar Pembuka; tanpa parameter: Kartu Meja QR. */
export async function GET(req: NextRequest) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const kindParam = req.nextUrl.searchParams.get("kind") ?? "TABLE_QR";
    if (!isTemplateKind(kindParam)) return NextResponse.json({ error: "Jenis template tidak dikenal." }, { status: 400 });
    invalidateCardTemplates();
    const [templates, usage] = await Promise.all([listCardTemplates(kindParam), cardTemplateUsage(kindParam)]);
    return NextResponse.json({ success: true, templates, usage });
  } catch (error) {
    return routeError("AdminCardTemplates", error, "Gagal memuat template kartu.");
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminModule("features");
    if (!guard.ok) return guard.response;
    const body = await req.json().catch(() => null);
    const kind = (body as { kind?: unknown } | null)?.kind ?? "TABLE_QR";
    if (!isTemplateKind(kind)) return NextResponse.json({ error: "Jenis template tidak dikenal." }, { status: 400 });
    const parsed = parseCardTemplateInput(body, true, kind);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const data = parsed.data;

    const exists = await prisma.cardTemplate.findUnique({ where: { key: data.key! }, select: { id: true } });
    if (exists) return NextResponse.json({ error: `Key "${data.key}" sudah dipakai template lain.` }, { status: 409 });

    const last = await prisma.cardTemplate.aggregate({ _max: { sortOrder: true } });
    const actor = guard.session.user;
    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.cardTemplate.create({
        data: {
          kind,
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
        data: { adminId: actor.id ?? null, adminLabel: actor.email ?? null, action: "CARD_TEMPLATE_CREATE", details: `Template ${kind} ${row.key} (${row.name})`, ipAddress: getClientIp(req) },
      });
      return row;
    });
    invalidateCardTemplates();
    return NextResponse.json({ success: true, id: created.id }, { status: 201 });
  } catch (error) {
    return routeError("AdminCardTemplates", error, "Gagal membuat template kartu.");
  }
}
