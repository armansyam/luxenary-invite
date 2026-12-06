import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { routeError } from "@/lib/routeError";
import { parseFeatureSettings } from "@/lib/featureSettings";
import { getPrimaryEventEnd } from "@/lib/lifecycleDates";
import { hasPlanCapability } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ invitationId: string }> | { invitationId: string } }
) {
  try {
    const resolvedParams = await Promise.resolve(params);
    const invitationId = resolvedParams.invitationId;

    if (!invitationId) {
      return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    }

    // Galeri hanya untuk undangan yang aktif disajikan: draf, arsip, draf gratis, dan undangan yang diturunkan ditolak.
    const invitation = await prisma.invitation.findUnique({
      where: { id: invitationId },
      select: {
        status: true,
        isFreeDraft: true,
        featureSettings: true,
        eventData: true,
        order: { select: { planType: true } },
      },
    });
    if (
      !invitation ||
      invitation.isFreeDraft ||
      invitation.status === "DRAFT" ||
      invitation.status === "TAKEN_DOWN" ||
      invitation.status === "ARCHIVED"
    ) {
      return NextResponse.json({ error: "Not Found" }, { status: 404 });
    }

    const fs = parseFeatureSettings(invitation.featureSettings);
    if (fs.showGuestMemories === false || (invitation.order && !(await hasPlanCapability(invitation.order.planType, "guest_memories")))) {
      return NextResponse.json({ error: "Not Found" }, { status: 404 });
    }

    // Kamar gelap (rilis tertunda): foto baru dibuka setelah acara utama selesai, sama dengan halaman galeri.
    const eventEnd = getPrimaryEventEnd(invitation.eventData);
    if (fs.memoriesDelayedReveal && eventEnd !== null && new Date() < eventEnd) {
      return NextResponse.json([], { headers: { "Cache-Control": "no-store" } });
    }

    const [memories, guestMessages] = await Promise.all([
      prisma.guestMemory.findMany({
        where: { invitationId },
        orderBy: { createdAt: "desc" },
        take: 40,
        select: {
          id: true,
          senderName: true,
          senderEmail: true,
          message: true,
          mediaUrl: true,
          thumbnailUrl: true,
        },
      }),
      prisma.guestMemoryMessage.findMany({
        where: { invitationId },
        select: { senderEmail: true, message: true },
      }),
    ]);

    const messageByToken = new Map(guestMessages.map((m) => [m.senderEmail, m.message]));

    // Jangan pernah menyertakan senderEmail pada respons publik.
    const mappedMemories = memories.map((m) => ({
      id: m.id,
      senderName: m.senderName,
      message: messageByToken.get(m.senderEmail) || m.message || "",
      mediaUrl: m.mediaUrl,
      thumbnailUrl: m.thumbnailUrl,
      source: "GUEST",
    }));

    // Cache di Cloudflare 30 detik — absorb spike tanpa data terlalu stale
    // Upload baru tamu tetap tampil dalam ≤30 detik
    return NextResponse.json(mappedMemories, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    return routeError("PublicMemories", err, "Gagal memuat kenangan tamu");
  }
}
