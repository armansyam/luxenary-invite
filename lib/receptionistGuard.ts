import { prisma } from "@/lib/prisma";
import { verifyReceptionistToken } from "@/lib/receptionistAuth";
import { hasPlanCapability } from "@/lib/settings";

export const RECEPTIONIST_TOKEN_HEADER = "x-receptionist-token";

/** Token dikirim lewat header khusus atau `Authorization: Bearer <token>`. */
export function readReceptionistToken(headers: Headers): string {
  const direct = headers.get(RECEPTIONIST_TOKEN_HEADER);
  if (direct) return direct.trim();
  const bearer = headers.get("authorization");
  if (bearer?.toLowerCase().startsWith("bearer ")) return bearer.slice(7).trim();
  return "";
}

/**
 * Memverifikasi token sesi resepsionis terhadap PIN, status siklus hidup, dan kapabilitas paket undangan.
 * Menolak undangan yang tidak ada, Draf Gratis, TAKEN_DOWN, ARCHIVED, paket tanpa qr_checkin, PIN berubah, atau kedaluwarsa.
 */
export async function isReceptionistAuthorized(
  invitationId: string,
  token: string
): Promise<boolean> {
  if (!invitationId || !token) return false;
  const invitation = await prisma.invitation.findUnique({
    where: { id: invitationId },
    select: {
      staffPin: true,
      status: true,
      isFreeDraft: true,
      order: { select: { planType: true } },
    },
  });
  if (!invitation || invitation.isFreeDraft || invitation.status === "TAKEN_DOWN" || invitation.status === "ARCHIVED") {
    return false;
  }
  if (invitation.order && !(await hasPlanCapability(invitation.order.planType, "qr_checkin"))) {
    return false;
  }
  return verifyReceptionistToken(token, invitationId, invitation.staffPin);
}
