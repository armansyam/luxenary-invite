import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import GuestMomentClient from "@/app/components/features/GuestMomentClient";
import { getPlanMemoriesQuota, hasPlanCapability } from "@/lib/settings";
import { calculateSessionCumulativeQuota, currentMemoriesSessionRange, getMemoriesActiveSchedule, isSubdomainExpired, memoriesFollowingSession } from "@/lib/domainUtils";
import { delayedGalleryOpenLabel, getEventTimezoneOffset, resolveEventTimezone } from "@/lib/lifecycleDates";
import { getLifecycleSettings } from "@/lib/lifecycleSettings";
import { resolveInvitationDisplayName } from "@/lib/invitationUtils";
import { effectiveMaxContributors, effectiveShotsQuota, parseFeatureSettings } from "@/lib/featureSettings";
import { canPreviewInvitation } from "@/lib/previewAccess";
import { invitationHomePath } from "@/lib/serverDomainUtils";
import { resolveCameraFilter, toClientPreset } from "@/lib/cameraFilters";
import { resolveCardTemplate } from "@/lib/cardTemplates";
import { applyOpeningOverrides } from "@/lib/openingTemplate/spec";
import { safeMediaUrl } from "@/lib/safeUrl";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ subdomain: string }>;
  searchParams?: Promise<{ test?: string; to?: string; preview?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { subdomain: rawSubdomain } = await params;
  const subdomain = rawSubdomain.trim().toLowerCase();
  const invitation = await prisma.invitation.findUnique({ where: { subdomain } });

  if (
    !invitation ||
    invitation.status === "TAKEN_DOWN" ||
    invitation.status === "ARCHIVED" ||
    invitation.status === "DRAFT"
  ) {
    return {};
  }

  const displayName = resolveInvitationDisplayName(invitation);
  const isWedding = !invitation.eventType || invitation.eventType === "WEDDING";
  // Nama platform ditambahkan templat judul di app/layout.tsx.
  return {
    title: `Kamera Momen — ${displayName}`,
    description: isWedding
      ? `Bagikan foto candid Anda secara real-time di pernikahan ${displayName}.`
      : `Bagikan foto candid Anda secara real-time di acara ${displayName}.`,
  };
}

export default async function GuestMemoriesStandalonePage({ params, searchParams }: PageProps) {
  const { subdomain: rawSubdomain } = await params;
  const subdomain = rawSubdomain.trim().toLowerCase();
  const sParams = searchParams ? await searchParams : {};
  const isTestMode = sParams.test === "true";

  const invitation = await prisma.invitation.findUnique({
    where: { subdomain },
    include: {
      order: { select: { planType: true } },
      media: {
        where: { mediaSlot: { in: ["LANDING_COVER", "HOME_PHOTO", "PROFILE_PHOTO", "EVENT_PHOTO", "GROOM_PHOTO", "BRIDE_PHOTO", "GALLERY"] } },
        take: 5,
      }
    },
  });

  if (!invitation || invitation.status === "TAKEN_DOWN" || invitation.status === "ARCHIVED") {
    notFound();
  }

  const lifecycleSettings = await getLifecycleSettings();
  if (
    invitation.status !== "DRAFT" &&
    lifecycleSettings.autoRecycleSubdomain &&
    isSubdomainExpired(invitation.eventData, lifecycleSettings.subdomainGraceDays)
  ) {
    notFound();
  }

  if (invitation.status === "DRAFT") {
    const canPreview = await canPreviewInvitation(invitation, sParams.preview || "true");
    if (!canPreview) notFound();
  }

  const homePath = await invitationHomePath(invitation);
  const backUrl = homePath === "/" ? "/" : `/s/${invitation.subdomain!}`;
  const galleryUrl = homePath === "/" ? "/memories" : `/s/${invitation.subdomain!}/memories`;

  // Cek kapabilitas guest_memories secara dinamis berdasarkan konfigurasi admin
  const canAccessMemories = await hasPlanCapability(invitation.order?.planType, "guest_memories");
  if (!canAccessMemories) {
    redirect(backUrl);
  }

  const coupleName = resolveInvitationDisplayName(invitation);
  
  // Parse featureSettings terlebih dahulu untuk membaca custom memoriesCoverPhoto
  const fs = parseFeatureSettings(invitation.featureSettings);

  const coverMedia = invitation.media && invitation.media.length > 0 ? invitation.media[0] : null;
  const coverUrl = fs.memoriesCoverPhoto || coverMedia?.localPath || undefined;

  const distinctContributors = await prisma.guestMemory.findMany({
    where: { invitationId: invitation.id },
    select: { senderEmail: true },
    distinct: ["senderEmail"],
  });
  const currentContributorsCount = distinctContributors.length;

  const filter = toClientPreset(await resolveCameraFilter(fs.memoriesFilter));
  const baseOpeningSpec = (await resolveCardTemplate(fs.memoriesOpeningLayout, "OPENING")).spec;
  const openingSpec = applyOpeningOverrides(baseOpeningSpec, {
    bgPhoto: safeMediaUrl(typeof fs.memoriesCoverPhoto === "string" ? fs.memoriesCoverPhoto : "") || null,
    bgVideo: safeMediaUrl(typeof fs.openingBgVideo === "string" ? fs.openingBgVideo : "") || null,
    bgVideoMobile: safeMediaUrl(typeof fs.openingBgVideoMobile === "string" ? fs.openingBgVideoMobile : "") || null,
    bgPoster: safeMediaUrl(typeof fs.openingBgPoster === "string" ? fs.openingBgPoster : "") || null,
  }).spec;
  const dateStampEnabled: boolean = fs.memoriesDateStamp !== false;
  const dateFormat: string = fs.memoriesDateFormat || "DD MM 'YY";
  // Bawaan mengikuti paket, sama seperti rute unggah dan dasbor klien; angka berbeda membuat kamera tamu berhenti lebih awal.
  const planQuota = await getPlanMemoriesQuota(invitation.order?.planType);
  const configuredShotsQuota = effectiveShotsQuota(fs, planQuota);
  const maxContributors = effectiveMaxContributors(fs, planQuota);

  // Kuota yang belum diatur (isConfigured false) berarti 0: kamera ditutup, sama seperti rute unggah.
  const maxTotalPhotos = planQuota.totalQuota + invitation.extraMemoriesQuota;

  const totalUploaded = await prisma.guestMemory.count({
    where: { invitationId: invitation.id },
  });
  const remainingPool = Math.max(0, maxTotalPhotos - totalUploaded);
  const isPoolExhausted = remainingPool <= 0;
  const isContributorLimitReached = currentContributorsCount >= maxContributors || isPoolExhausted;

  const schedule = getMemoriesActiveSchedule(invitation.featureSettings, invitation.eventData);
  // Sisa foto yang masih boleh masuk di sesi ini (jatah sesi dan total acara), dengan hitungan yang sama seperti rute unggah.
  const sessionRange = currentMemoriesSessionRange(schedule);
  const photosBeforeSession = sessionRange
    ? await prisma.guestMemory.count({ where: { invitationId: invitation.id, createdAt: { lt: sessionRange.gte } } })
    : 0;
  const photosLeft = Math.max(0, calculateSessionCumulativeQuota(schedule.sessions, schedule.activeSessionIndex, maxTotalPhotos, photosBeforeSession) - totalUploaded);
  const isAllFinished = schedule.isAllFinished || invitation.status === "EVENT_FINISHED";
  const nextSessionIso = schedule.nextSession
    ? `${schedule.nextSession.date.includes("T") ? schedule.nextSession.date.split("T")[0] : schedule.nextSession.date}T${schedule.nextSession.startTime.slice(0, 5)}:00${getEventTimezoneOffset(resolveEventTimezone(schedule.nextSession))}`
    : null;
  const eventDateLabel = schedule.currentSession?.date || schedule.nextSession?.date || schedule.sessions[0]?.date || null;

  return (
    <GuestMomentClient 
      invitationId={invitation.id}
      coupleName={coupleName}
      coverUrl={coverUrl}
      galleryUrl={galleryUrl}
      backUrl={backUrl}
      isUploadLocked={invitation.memoriesUploadLocked || !planQuota.isConfigured}
      startTime={schedule.startTime ? schedule.startTime.toISOString() : null}
      endTime={schedule.endTime ? schedule.endTime.toISOString() : null}
      filter={filter}
      shotsQuota={configuredShotsQuota}
      photosLeft={photosLeft}
      rollSessionKey={schedule.currentSession?.id ?? null}
      followingSession={memoriesFollowingSession(schedule)}
      isContributorLimitReached={isContributorLimitReached}
      dateStampEnabled={dateStampEnabled}
      dateFormat={dateFormat}
      isTestMode={isTestMode}
      openingSpec={openingSpec}
      openingHelperText={typeof fs.memoriesCardInstruction === "string" ? fs.memoriesCardInstruction : null}
      currentSessionName={schedule.currentSession?.name || null}
      nextSessionName={schedule.nextSession?.name || null}
      nextSessionStartTime={nextSessionIso}
      eventDateLabel={eventDateLabel}
      isSessionActive={schedule.isSessionActive}
      isAllFinished={isAllFinished}
      canSaveToDevice={!fs.memoriesDelayedReveal}
      galleryOpensLabel={delayedGalleryOpenLabel(fs.memoriesDelayedReveal, invitation.eventData)}
    />
  );
}
