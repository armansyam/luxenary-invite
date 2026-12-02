import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPlanCapability } from "@/lib/settings";
import { rateLimitDb } from "@/lib/rateLimit";
import { exceedsDeclaredBodySize } from "@/lib/requestLimits";
import { readJsonBody } from "@/lib/requestBody";
import { parseFeatureSettings } from "@/lib/featureSettings";
import { routeError } from "@/lib/routeError";
import { RSVP_MESSAGE_MAX } from "@/lib/rsvpStatus";

export const dynamic = "force-dynamic";

/** Token perangkat yang dibuat kamera tamu (`gst_<acak>_<waktu>`), disimpan sebagai GuestMemory.senderEmail. */
const GUEST_TOKEN_RE = /^gst_[a-z0-9_]{4,64}$/i;

/**
 * Pesan doa tamu kamera, ditulis setelah tamu selesai memotret. Satu pesan per perangkat: kiriman berikutnya mengganti
 * pesan lama, dan pesan kosong menghapusnya. Hanya perangkat yang sudah mengunggah foto di undangan ini yang boleh menulis,
 * dan nama pengirim diambil dari fotonya, bukan dari isian. Tetap diterima setelah sesi kamera tutup selama galeri aktif.
 */
export async function POST(req: NextRequest) {
  try {
    if (exceedsDeclaredBodySize(req, 16 * 1024)) {
      return NextResponse.json({ error: "Pesan terlalu besar." }, { status: 413 });
    }
    const body = (await readJsonBody<Record<string, unknown>>(req)) ?? {};
    const { invitationId, senderEmail, message } = body;
    if (typeof invitationId !== "string" || typeof senderEmail !== "string" || typeof message !== "string") {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }
    const token = senderEmail.trim().toLowerCase();
    const text = message.trim();
    if (!invitationId || !GUEST_TOKEN_RE.test(token)) {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }
    if (text.length > RSVP_MESSAGE_MAX) {
      return NextResponse.json({ error: `Pesan paling panjang ${RSVP_MESSAGE_MAX} karakter.` }, { status: 400 });
    }

    if (!(await rateLimitDb(`memories_message:inv:${invitationId}`, 300, 60_000))) {
      return NextResponse.json({ error: "Banyak tamu sedang mengirim pesan. Silakan coba lagi sebentar." }, { status: 429 });
    }
    if (!(await rateLimitDb(`memories_message:sender:${invitationId}:${token}`, 5, 60_000))) {
      return NextResponse.json({ error: "Terlalu sering mengirim pesan. Silakan coba lagi sebentar." }, { status: 429 });
    }

    const invitation = await prisma.invitation.findUnique({
      where: { id: invitationId },
      select: { id: true, status: true, featureSettings: true, order: { select: { planType: true } } },
    });
    // Sama dengan halaman galeri: hanya undangan yang sedang disajikan ke tamu.
    if (!invitation || (invitation.status !== "PUBLISHED" && invitation.status !== "EVENT_FINISHED")) {
      return NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 });
    }
    if (
      parseFeatureSettings(invitation.featureSettings).showGuestMemories === false ||
      !(await hasPlanCapability(invitation.order?.planType, "guest_memories"))
    ) {
      return NextResponse.json({ error: "Galeri kenangan tidak aktif untuk undangan ini." }, { status: 403 });
    }

    const latestPhoto = await prisma.guestMemory.findFirst({
      where: { invitationId, senderEmail: token },
      orderBy: { createdAt: "desc" },
      select: { senderName: true },
    });
    if (!latestPhoto) {
      return NextResponse.json({ error: "Kirim minimal satu foto sebelum menulis pesan." }, { status: 403 });
    }

    if (!text) {
      await prisma.guestMemoryMessage.deleteMany({ where: { invitationId, senderEmail: token } });
      return NextResponse.json({ success: true, message: "" });
    }

    const saved = await prisma.guestMemoryMessage.upsert({
      where: { invitationId_senderEmail: { invitationId, senderEmail: token } },
      create: { invitationId, senderEmail: token, senderName: latestPhoto.senderName, message: text },
      update: { senderName: latestPhoto.senderName, message: text },
      select: { message: true },
    });
    return NextResponse.json({ success: true, message: saved.message });
  } catch (error) {
    return routeError("MemoriesMessage", error, "Pesan belum terkirim");
  }
}
