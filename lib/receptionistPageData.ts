import { prisma } from "@/lib/prisma";
import { isSubdomainExpired } from "@/lib/domainUtils";
import { getLifecycleSettings } from "@/lib/lifecycleSettings";
import { getAdminSetting, hasPlanCapability } from "@/lib/settings";
import { participantNames } from "@/lib/participantUtils";
import { parseFeatureSettings } from "@/lib/featureSettings";
import { safeMediaUrl } from "@/lib/safeUrl";

export type ReceptionistPageLoadResult =
  | { kind: "not_found" }
  | { kind: "forbidden" }
  | { kind: "no_pin" }
  | {
      kind: "ready";
      invitationId: string;
      platformName: string;
      clientInitials: string;
      clientNames: string;
      eventType: string;
      /** Pilihan template Layar Sapa TV (`featureSettings.welcomeScreenLayout`). */
      welcomeLayout: string | null;
      /** Penyesuaian teks sapaan klien (`featureSettings.welcomeGreetingText`). */
      welcomeGreetingText: string | null;
      /** Foto latar khusus Layar Sapa TV dari klien (`featureSettings.welcomeBgPhoto`). */
      welcomeBgPhoto: string | null;
      /** Video latar khusus Layar Sapa TV dari klien (`featureSettings.welcomeBgVideo`). */
      welcomeBgVideo: string | null;
      /** Video latar 720p ponsel untuk Layar Sapa TV (`featureSettings.welcomeBgVideoMobile`). */
      welcomeBgVideoMobile: string | null;
      /** Poster frame awal video latar Layar Sapa TV (`featureSettings.welcomeBgPoster`). */
      welcomeBgPoster: string | null;
      /** Animasi latar Layar Sapa TV (`featureSettings.welcomeBgAnimation`). */
      welcomeBgAnimation: "none" | "mist" | "gold_dust" | null;
      /** Kilau kedatangan tamu (`featureSettings.welcomeArrivalShimmer`). */
      welcomeArrivalShimmer: boolean | null;
      /** Foto sampul kamera/undangan, untuk template layar sapa yang memakai foto sampul. */
      coverUrl: string | null;
    };

export async function loadReceptionistInvitation(query: {
  slug?: string;
  subdomain?: string;
}): Promise<ReceptionistPageLoadResult> {
  const cleanSlug = query.slug?.trim();
  const cleanSubdomain = query.subdomain?.trim().toLowerCase();
  if (!cleanSlug && !cleanSubdomain) return { kind: "not_found" };

  const selectFields = {
    id: true,
    staffPin: true,
    status: true,
    isFreeDraft: true,
    eventType: true,
    eventData: true,
    participantsJson: true,
    featureSettings: true,
    order: { select: { planType: true } },
    media: { where: { mediaSlot: "LANDING_COVER" }, select: { localPath: true }, orderBy: { displayOrder: "asc" }, take: 1 },
  } as const;

  const [primary, platformName, lifecycleSettings] = await Promise.all([
    cleanSlug
      ? prisma.invitation.findUnique({ where: { invitationSlug: cleanSlug }, select: selectFields })
      : prisma.invitation.findUnique({ where: { subdomain: cleanSubdomain }, select: selectFields }),
    getAdminSetting("platform_name", "Platform Undangan"),
    getLifecycleSettings(),
  ]);
  const resolvedBySubdomain = !primary && Boolean(cleanSlug);
  const invitation =
    primary ??
    (cleanSlug
      ? await prisma.invitation.findUnique({ where: { subdomain: cleanSlug.toLowerCase() }, select: selectFields })
      : null);

  if (
    !invitation ||
    invitation.isFreeDraft ||
    invitation.status === "TAKEN_DOWN" ||
    invitation.status === "ARCHIVED" ||
    ((!cleanSlug || resolvedBySubdomain) &&
      invitation.status !== "DRAFT" &&
      lifecycleSettings.autoRecycleSubdomain &&
      isSubdomainExpired(invitation.eventData, lifecycleSettings.subdomainGraceDays))
  ) {
    return { kind: "not_found" };
  }

  const hasQrCheckin = await hasPlanCapability(invitation.order?.planType, "qr_checkin");
  if (!hasQrCheckin) {
    return { kind: "forbidden" };
  }

  if (!invitation.staffPin) {
    return { kind: "no_pin" };
  }

  const { first: groomFirst, second: brideFirst } = participantNames(
    invitation.eventType,
    invitation.participantsJson,
  );

  let clientInitials = "";
  if (groomFirst && brideFirst) {
    clientInitials = `${groomFirst.charAt(0).toUpperCase()} & ${brideFirst.charAt(0).toUpperCase()}`;
  } else if (groomFirst) {
    clientInitials = groomFirst.charAt(0).toUpperCase();
  } else if (brideFirst) {
    clientInitials = brideFirst.charAt(0).toUpperCase();
  }

  const clientNames =
    groomFirst && brideFirst ? `${groomFirst} & ${brideFirst}` : groomFirst || brideFirst || "";

  const fs = parseFeatureSettings(invitation.featureSettings);
  const cover = safeMediaUrl(typeof fs.memoriesCoverPhoto === "string" && fs.memoriesCoverPhoto ? fs.memoriesCoverPhoto : invitation.media[0]?.localPath ?? "");
  const welcomeBg = safeMediaUrl(typeof fs.welcomeBgPhoto === "string" ? fs.welcomeBgPhoto : "");
  const welcomeBgVideo = safeMediaUrl(typeof fs.welcomeBgVideo === "string" ? fs.welcomeBgVideo : "");
  const welcomeBgVideoMobile = safeMediaUrl(typeof fs.welcomeBgVideoMobile === "string" ? fs.welcomeBgVideoMobile : "");
  const welcomeBgPoster = safeMediaUrl(typeof fs.welcomeBgPoster === "string" ? fs.welcomeBgPoster : "");
  const welcomeGreeting = typeof fs.welcomeGreetingText === "string" ? fs.welcomeGreetingText.trim().slice(0, 60) : "";
  const welcomeBgAnimation =
    fs.welcomeBgAnimation === "none" || fs.welcomeBgAnimation === "mist" || fs.welcomeBgAnimation === "gold_dust"
      ? fs.welcomeBgAnimation
      : null;
  const welcomeArrivalShimmer = typeof fs.welcomeArrivalShimmer === "boolean" ? fs.welcomeArrivalShimmer : null;
  return {
    kind: "ready",
    invitationId: invitation.id,
    platformName,
    clientInitials,
    clientNames,
    eventType: invitation.eventType,
    welcomeLayout: typeof fs.welcomeScreenLayout === "string" ? fs.welcomeScreenLayout : null,
    welcomeGreetingText: welcomeGreeting || null,
    welcomeBgPhoto: welcomeBg || null,
    welcomeBgVideo: welcomeBgVideo || null,
    welcomeBgVideoMobile: welcomeBgVideoMobile || null,
    welcomeBgPoster: welcomeBgPoster || null,
    welcomeBgAnimation,
    welcomeArrivalShimmer,
    coverUrl: cover || null,
  };
}
