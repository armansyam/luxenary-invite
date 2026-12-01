import { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isSubdomainExpired } from "@/lib/domainUtils";
import { getLifecycleSettings } from "@/lib/lifecycleSettings";
import GuestMemoriesGalleryPage, { generateMetadata as generateSlugMetadata } from "@/app/(public)/[slug]/memories/page";

export const dynamic = "force-dynamic";

interface SubdomainMemoriesProps {
  params: Promise<{ subdomain: string }>;
}

// Judul pratinjau tautan (mis. saat dibagikan ke WhatsApp) sama dengan galeri di rute slug.
export async function generateMetadata({ params }: SubdomainMemoriesProps): Promise<Metadata> {
  const { subdomain } = await params;
  const [invitation, lifecycleSettings] = await Promise.all([
    prisma.invitation.findFirst({
      where: { subdomain: subdomain.toLowerCase() },
      select: { invitationSlug: true, eventData: true },
    }),
    getLifecycleSettings(),
  ]);
  if (
    !invitation?.invitationSlug ||
    (lifecycleSettings.autoRecycleSubdomain && isSubdomainExpired(invitation.eventData, lifecycleSettings.subdomainGraceDays))
  ) {
    return {};
  }
  return generateSlugMetadata({ params: Promise.resolve({ slug: invitation.invitationSlug }) });
}

export default async function SubdomainMemoriesPage({ params }: SubdomainMemoriesProps) {
  const { subdomain } = await params;

  const [invitation, lifecycleSettings] = await Promise.all([
    prisma.invitation.findFirst({
      where: {
        subdomain: subdomain.toLowerCase(),
      },
      select: {
        invitationSlug: true,
        eventData: true,
      },
    }),
    getLifecycleSettings(),
  ]);

  if (
    !invitation ||
    !invitation.invitationSlug ||
    (lifecycleSettings.autoRecycleSubdomain && isSubdomainExpired(invitation.eventData, lifecycleSettings.subdomainGraceDays))
  ) {
    notFound();
  }

  // Render memories gallery directly on the subdomain
  return GuestMemoriesGalleryPage({
    params: Promise.resolve({ slug: invitation.invitationSlug }),
  });
}
