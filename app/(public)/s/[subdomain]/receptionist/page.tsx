import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ReceptionistScannerClient from "@/app/components/features/ReceptionistScannerClient";
import StaffLockScreen from "@/app/components/features/StaffLockScreen";
import { getAdminSetting, hasPlanCapability } from "@/lib/settings";
import { isSubdomainExpired } from "@/lib/domainUtils";
import { getLifecycleSettings } from "@/lib/lifecycleSettings";
import { participantNames } from "@/lib/participantUtils";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ subdomain: string }>;
}

export default async function ReceptionistPage({ params }: PageProps) {
  const { subdomain: rawSubdomain } = await params;
  const subdomain = rawSubdomain?.trim().toLowerCase() || "";
  if (!subdomain) notFound();

  const [invitation, platformName, lifecycleSettings] = await Promise.all([
    prisma.invitation.findUnique({
      where: { subdomain },
      select: {
        id: true,
        staffPin: true,
        status: true,
        isFreeDraft: true,
        eventType: true,
        eventData: true,
        participantsJson: true,
        order: { select: { planType: true } },
      },
    }),
    getAdminSetting("platform_name", "Platform Undangan"),
    getLifecycleSettings(),
  ]);

  // Undangan yang diturunkan, sudah diarsipkan, lewat masa tenggang subdomain, atau Draf Gratis tidak punya meja resepsionis.
  if (
    !invitation ||
    invitation.isFreeDraft ||
    invitation.status === "TAKEN_DOWN" ||
    invitation.status === "ARCHIVED" ||
    (invitation.status !== "DRAFT" &&
      lifecycleSettings.autoRecycleSubdomain &&
      isSubdomainExpired(invitation.eventData, lifecycleSettings.subdomainGraceDays))
  ) {
    notFound();
  }

  // Fitur Meja Resepsionis dinamis sesuai kapabilitas paket di Admin Settings
  const hasQrCheckin = await hasPlanCapability(invitation.order?.planType, "qr_checkin");
  if (!hasQrCheckin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 p-6">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-stone-200 shadow-lg p-8 text-center space-y-4">
          <div className="w-14 h-14 bg-stone-100 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-7 h-7 text-stone-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-base font-bold text-stone-900">Fitur Tidak Tersedia</h1>
          <p className="text-sm text-stone-500 leading-relaxed">
            Fitur Sistem Resepsionis &amp; QR Check-in Tamu tidak termasuk dalam kapabilitas paket undangan ini.
          </p>
        </div>
      </div>
    );
  }

  // Jika PIN Panitia belum diatur oleh klien, tampilkan halaman error — jangan izinkan akses tanpa PIN.
  if (!invitation.staffPin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 p-6">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-rose-200 shadow-lg p-8 text-center space-y-4">
          <div className="w-14 h-14 bg-rose-100 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-7 h-7 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-base font-bold text-stone-900">Akses Dikunci</h1>
          <p className="text-sm text-stone-500 leading-relaxed">
            PIN Keamanan Panitia belum diatur oleh penyelenggara. Silakan hubungi pemilik undangan untuk mengatur PIN terlebih dahulu melalui menu <strong>Pengaturan</strong>.
          </p>
        </div>
      </div>
    );
  }

  const { first: groomFirst, second: brideFirst } = participantNames(invitation.eventType, invitation.participantsJson);
  
  let clientInitials = "";
  if (groomFirst && brideFirst) {
    clientInitials = `${groomFirst.charAt(0).toUpperCase()} & ${brideFirst.charAt(0).toUpperCase()}`;
  } else if (groomFirst) {
    clientInitials = groomFirst.charAt(0).toUpperCase();
  } else if (brideFirst) {
    clientInitials = brideFirst.charAt(0).toUpperCase();
  }

  const clientNames = groomFirst && brideFirst ? `${groomFirst} & ${brideFirst}` : (groomFirst || brideFirst || "");

  return (
    <StaffLockScreen invitationId={invitation.id}>
      <ReceptionistScannerClient 
        invitationId={invitation.id} 
        platformName={platformName} 
        clientInitials={clientInitials}
        clientNames={clientNames}
      />
    </StaffLockScreen>
  );
}
