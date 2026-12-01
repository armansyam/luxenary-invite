"use client";

import { signOut } from "next-auth/react";
import Link from "next/link";
import { useState, useEffect, Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { resolveEffectiveInvitationUrl } from "@/lib/domainUtils";
import { computeLifecycleDates, formatPrimaryEventDate, lifecycleSettingsFromPublic } from "@/lib/lifecycleDates";
import UnifiedAddonModal from "@/components/client/UnifiedAddonModal";
import { getPlanDisplayName, getPlanDisplayDescription, normalizePlanType } from "@/lib/planUtils";
import { eventNoun, resolveInvitationDisplayName } from "@/lib/invitationUtils";
import { useFeedback } from "@/components/ui/Feedback";
import { useClientInvitation } from "@/components/client/ClientInvitationContext";

function DashboardHomeContent() {
  const feedback = useFeedback();
  const router = useRouter();
  const searchParams = useSearchParams();
  const msgParam = searchParams?.get("msg");
  const {
    invitations,
    activeInvitation,
    activeInvitationId,
    loading: ctxLoading,
    refreshInvitations,
  } = useClientInvitation();
  const [invitation, setInvitation] = useState<any>(null);
  const [platformSettings, setPlatformSettings] = useState<any>(null);
  const [pendingSetupOrderId, setPendingSetupOrderId] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    guestCount: number;
    waSentCount: number;
    attendingCount: number;
    checkedInCount: number;
    souvenirCount: number;
    wishesCount: number;
    openCount: number;
    openedGuestCount: number;
    unopenedVipGuests: Array<{ id: string; name: string }>;
  }>({
    guestCount: 0,
    waSentCount: 0,
    attendingCount: 0,
    checkedInCount: 0,
    souvenirCount: 0,
    wishesCount: 0,
    openCount: 0,
    openedGuestCount: 0,
    unopenedVipGuests: [],
  });
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [memoriesQuota, setMemoriesQuota] = useState<any>(null);
  // Tombol upgrade di halaman lain (mis. Pengaturan) mengarah ke /dashboard?upgrade=true.
  // Jangan buka modal upgrade pada Draf Gratis (belum punya paket berbayar); arahkan ke /packages.
  const [isAddonModalOpen, setIsAddonModalOpen] = useState(false);

  const fetchGuestMemories = useCallback(async (invId?: string) => {
    const targetId = invId || invitation?.id;
    if (!targetId) return;
    try {
      const res = await fetch(`/api/client/invitations/${targetId}/memories`);
      const data = await res.json();
      if (data.success && data.quota) {
        setMemoriesQuota(data.quota);
      }
    } catch (e) {
      console.error("Failed to fetch guest memories:", e);
    }
  }, [invitation?.id]);

  useEffect(() => {
    fetch("/api/public/settings")
      .then((r) => r.json())
      .then((data) => setPlatformSettings(data))
      .catch(() => null);
  }, []);

  useEffect(() => {
    if (ctxLoading) return;
    let cancelled = false;

    const loadActive = async () => {
      if (invitations.length > 0 && activeInvitation) {
        setLoading(true);
        setInvitation(activeInvitation);
        fetchGuestMemories(activeInvitation.id);

        try {
          const [guestRes, rsvpRes, onboardRes] = await Promise.all([
            fetch(`/api/client/guests/${activeInvitation.id}?summary=1`).catch(() => null),
            fetch(`/api/client/rsvps?invitationId=${activeInvitation.id}`).catch(() => null),
            fetch("/api/client/onboarding-state", { cache: "no-store" }).catch(() => null),
          ]);

          if (cancelled) return;
          const guestSummary = guestRes?.ok ? await guestRes.json().catch(() => null) : null;
          const rsvpData = rsvpRes?.ok ? await rsvpRes.json().catch(() => null) : null;
          const onboardData = onboardRes?.ok ? await onboardRes.json().catch(() => null) : null;

          if (onboardData?.step === "PAID_NEED_SETUP" && onboardData?.orderId) {
            setPendingSetupOrderId(String(onboardData.orderId));
          } else {
            setPendingSetupOrderId(null);
          }

          setStats({
            guestCount: guestSummary?.guestCount ?? 0,
            waSentCount: guestSummary?.waSentCount ?? 0,
            attendingCount: rsvpData?.stats?.attending || 0,
            checkedInCount: guestSummary?.checkedInCount ?? 0,
            souvenirCount: guestSummary?.souvenirCount ?? 0,
            wishesCount: rsvpData?.stats?.totalWishes || 0,
            openCount: guestSummary?.openCount ?? 0,
            openedGuestCount: guestSummary?.openedGuestCount ?? 0,
            unopenedVipGuests: Array.isArray(guestSummary?.unopenedVipGuests)
              ? guestSummary.unopenedVipGuests
              : [],
          });
        } catch (e) {
          console.error("Stats fetch error:", e);
        } finally {
          if (!cancelled) setLoading(false);
        }
        return;
      }

      try {
        const stateRes = await fetch("/api/client/onboarding-state", { cache: "no-store" });
        const stateData = await stateRes.json();
        if (stateData.redirectUrl) {
          router.replace(stateData.redirectUrl);
          return;
        }
      } catch {
        // Tanpa status onboarding, pengguna diarahkan ke awal setup di bawah.
      }
      router.replace("/dashboard/setup");
    };

    void loadActive();
    return () => {
      cancelled = true;
    };
  }, [ctxLoading, invitations.length, activeInvitationId, activeInvitation, router, fetchGuestMemories]);

  const resolvedDomain = resolveEffectiveInvitationUrl({
    customDomain: invitation?.customDomain,
    subdomain: invitation?.subdomain,
    invitationSlug: invitation?.invitationSlug,
  });
  const invUrl = resolvedDomain.url;
  const cleanInvUrl = invUrl.replace(/\/+$/, "");

  const isFreeDraft = Boolean(invitation?.isFreeDraft || !invitation?.order?.planType);
  const rawPlanType = isFreeDraft ? null : invitation?.order?.planType || null;
  const planType = rawPlanType ? normalizePlanType(rawPlanType) : null;
  const packageConfig = planType
    ? platformSettings?.packages?.find((p: any) => p.id === planType || p.id === rawPlanType)
    : null;
  const allowedCaps: string[] = isFreeDraft
    ? ["music", "gallery"]
    : packageConfig?.capabilities || (planType === "TIER_3" ? ["music", "gallery", "qr_checkin", "guest_memories", "custom_domain"] : planType === "TIER_2" ? ["music", "gallery", "qr_checkin", "guest_memories"] : ["music", "gallery"]);
  const hasCap = (cap: string) => allowedCaps.includes(cap);

  useEffect(() => {
    if (!invitation || searchParams?.get("upgrade") !== "true") return;
    if (isFreeDraft) {
      router.replace("/packages");
      return;
    }
    setIsAddonModalOpen(true);
  }, [invitation, isFreeDraft, searchParams, router]);



  const coupleDisplayName = invitation
    ? resolveInvitationDisplayName(invitation)
    : null;

  const handleCopyLink = () => {
    if (invitation) {
      navigator.clipboard.writeText(invUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const [togglingGallery, setTogglingGallery] = useState(false);
  const handleToggleGalleryMode = async () => {
    if (!invitation?.id || togglingGallery) return;
    const targetMode = invitation.status === "PUBLISHED" ? "EVENT_FINISHED" : "PUBLISHED";
    setTogglingGallery(true);
    try {
      const res = await fetch(`/api/client/invitations/${invitation.id}/gallery-mode`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetMode }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setInvitation((prev: any) => ({ ...prev, status: data.status }));
        void refreshInvitations();
      }
    } catch (e) {
      console.error("Failed to toggle gallery mode:", e);
    } finally {
      setTogglingGallery(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-amber-800 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-stone-500 font-medium">Memuat Studio Undangan Anda...</p>
        </div>
      </div>
    );
  }

  const lifecycleSettings = lifecycleSettingsFromPublic(platformSettings);
  const baseRetentionDays = lifecycleSettings.galleryRetentionDays;

  const pendingSetupBanner = pendingSetupOrderId ? (
    <div className="p-4 rounded-2xl bg-amber-950 text-amber-50 border border-amber-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
      <div className="flex items-start sm:items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-amber-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <div>
          <h4 className="font-bold text-xs sm:text-sm text-amber-200">Paket Undangan Baru Sudah Lunas</h4>
          <p className="text-[11px] sm:text-xs text-amber-100/85 mt-0.5 leading-relaxed">
            Anda memiliki 1 paket aktif yang belum disiapkan menjadi undangan. Lanjutkan proses persiapan sekarang.
          </p>
        </div>
      </div>
      <Link
        href={`/dashboard/setup?order=${encodeURIComponent(pendingSetupOrderId)}`}
        className="shrink-0 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-xl text-xs transition text-center shadow-xs"
      >
        Mulai Setup Undangan Baru
      </Link>
    </div>
  ) : null;

  // === 1-PAGE EVENT CLOSING STATEMENT & FINAL SUMMARY (ARCHIVED STATUS) ===
  if (invitation?.status === "ARCHIVED") {
    const formattedEventDate =
      formatPrimaryEventDate(invitation.eventData) ??
      new Date(invitation.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

    return (
      <div className="max-w-4xl mx-auto space-y-6 font-sans animate-in fade-in duration-300 pb-12">
        {pendingSetupBanner}
        {/* Luxury Memorial Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xs border border-stone-200/80 relative overflow-hidden bg-gradient-to-br from-white via-[#fcfbf9] to-amber-50/20">
          <div className="absolute -top-16 -right-16 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 text-center space-y-4 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-stone-100 border border-stone-200 text-stone-600 rounded-full text-[11px] font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-700" />
              <span>Acara Selesai &amp; Berkas Diarsipkan</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-stone-900 tracking-tight">
              Momen Bahagia Telah Terukir Sempurna
            </h1>

            <p className="text-base sm:text-lg font-serif italic text-amber-900 font-medium">
              {coupleDisplayName || "Undangan Acara"}
            </p>

            <div className="h-px w-24 bg-gradient-to-r from-transparent via-amber-300 to-transparent mx-auto my-2" />

            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              Terima kasih telah mempercayakan perayaan momen berharga Anda kepada platform kami. Rangkaian acara Anda telah terlaksana dengan indah dan penuh kebahagiaan.
            </p>
            <p className="text-xs text-stone-500 leading-relaxed">
              Sesuai standar retensi privasi sistem terpadu ({baseRetentionDays} hari pasca acara), tautan subdomain publik serta galeri foto candid tamu telah ditutup secara aman. Seluruh catatan doa restu serta rekapitulasi kehadiran tamu tetap tersimpan aman di akun Anda dan dapat diunduh kapan saja.
            </p>
          </div>
        </div>

        {/* Luxury Cold Vault Archive Card */}
        {invitation.invitationSlug && (
          <div className="bg-stone-900 rounded-3xl p-6 sm:p-7 border border-stone-800 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 relative overflow-hidden">
            <div className="absolute -right-10 -top-10 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="space-y-2 z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/15 border border-amber-500/30 text-amber-300 rounded-full text-[11px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span>Arsip Mandiri &bull; Tautan Kanonikal</span>
              </div>
              <h2 className="text-lg sm:text-xl font-serif font-bold text-white tracking-tight">
                Undangan Telah Diarsipkan
              </h2>
              <p className="text-xs sm:text-sm text-stone-300 max-w-xl leading-relaxed">
                Tautan publik subdomain dan galeri foto candid tamu telah ditutup sesuai kebijakan retensi privasi. Undangan Anda tetap diarsipkan secara mandiri dan dapat diakses melalui tautan kanonikal serta Custom Domain pribadi Anda.
              </p>
              <div className="pt-1 flex items-center gap-2 text-xs font-mono text-amber-200/90 truncate">
                <svg className="w-3.5 h-3.5 text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                <span className="truncate">/{invitation.invitationSlug}</span>
              </div>
            </div>
            <div className="flex sm:flex-col gap-2.5 w-full sm:w-auto shrink-0 z-10 pt-1 sm:pt-0">
              <a
                href={`/${invitation.invitationSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial py-2.5 px-5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold rounded-xl text-xs transition text-center shadow-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Lihat Arsip</span>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/${invitation.invitationSlug}`;
                  navigator.clipboard.writeText(url);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="py-2.5 px-4 bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 font-medium rounded-xl text-xs transition text-center flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{copied ? "Tersalin!" : "Salin Tautan"}</span>
              </button>
            </div>
          </div>
        )}

        {/* 4 Summary Metric Cards */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3 px-1">
            Ringkasan Eksekutif &amp; Statistik Acara
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Wishes */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-stone-500">
                <span className="text-[11px] font-bold uppercase tracking-wider">Doa &amp; Ucapan</span>
                <svg className="w-4 h-4 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-stone-900">{stats.wishesCount}</p>
              <span className="text-[10px] text-stone-400 block">Pesan doa restu</span>
            </div>

            {/* Attendance */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-stone-500">
                <span className="text-[11px] font-bold uppercase tracking-wider">Konfirmasi Hadir</span>
                <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-emerald-700">{stats.attendingCount}</p>
              <span className="text-[10px] text-stone-400 block">Pax rencana hadir</span>
              <span className="text-[10px] text-stone-500 block">{stats.checkedInCount} tamu sudah check-in</span>
            </div>

            {/* Total Guests */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-stone-500">
                <span className="text-[11px] font-bold uppercase tracking-wider">Buku Tamu</span>
                <svg className="w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-stone-900">{stats.guestCount}</p>
              <span className="text-[10px] text-stone-400 block">Total tamu terdata</span>
              <span className="text-[10px] text-stone-500 block">Undangan dibuka {stats.openCount} kali</span>
            </div>

            {/* Event Date */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-stone-500">
                <span className="text-[11px] font-bold uppercase tracking-wider">Tanggal Acara</span>
                <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-sm sm:text-base font-bold text-stone-900 truncate mt-1.5">{formattedEventDate}</p>
              <span className="text-[10px] text-stone-400 block">Pelaksanaan acara</span>
            </div>
          </div>
        </div>

        {/* Download Center */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <svg className="w-4 h-4 text-amber-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Pusat Unduhan Arsip Digital</span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Simpan rekapitulasi data pernikahan Anda dalam format spreadsheet (.CSV) yang kompatibel dengan Microsoft Excel dan Google Sheets.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Download Wishes */}
            <div className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/30 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-stone-900">Rekapan Doa &amp; Ucapan Tamu</h3>
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  Seluruh pesan doa restu, ucapan selamat, dan harapan hangat dari para tamu beserta waktu kirim.
                </p>
              </div>
              <a
                href={`/api/client/invitations/${invitation.id}/export?type=wishes`}
                download
                className="w-full py-2.5 px-4 bg-amber-800 hover:bg-amber-900 text-white font-bold rounded-xl text-xs transition text-center shadow-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Unduh Doa Tamu (.CSV)</span>
              </a>
            </div>

            {/* Download Guests & RSVP */}
            <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-stone-900">Rekapitulasi Kehadiran &amp; RSVP</h3>
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  Daftar nama tamu undangan, kategori, nomor kontak WhatsApp, kuota pax, dan status check-in acara.
                </p>
              </div>
              <a
                href={`/api/client/invitations/${invitation.id}/export?type=guests`}
                download
                className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition text-center shadow-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Unduh Data Tamu &amp; Kehadiran (.CSV)</span>
              </a>
            </div>
          </div>
        </div>

        {/* Security & Retention Notice */}
        <div className="p-4 rounded-2xl bg-stone-100/70 border border-stone-200 text-xs text-stone-500 flex items-start gap-3">
          <svg className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="space-y-1">
            <p className="font-semibold text-stone-700">Privasi &amp; Keamanan Data Klien Terjamin</p>
            <p className="leading-relaxed">
              Akun klien Anda disimpan permanen di sistem. Anda dapat masuk kembali kapan saja untuk mengakses riwayat dan mengunduh rekapan doa restu ini. Sesuai kebijakan retensi terpadu {baseRetentionDays} hari pasca acara, file foto dan alamat domain telah dilepaskan secara aman.
            </p>
          </div>
        </div>

        {/* Action Options */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
            <Link
              href="/packages?new=1"
              className="w-full sm:w-auto px-4 py-2.5 bg-amber-800 hover:bg-amber-900 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span>Buat Undangan Baru</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  navigator.clipboard.writeText(window.location.origin);
                  feedback.notify("Tautan website disalin. Terima kasih telah merekomendasikan layanan kami.", "success");
                }
              }}
              className="w-full sm:w-auto px-4 py-2.5 bg-stone-100 hover:bg-stone-200/80 text-stone-700 font-semibold rounded-xl text-xs transition border border-stone-200 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <svg className="w-4 h-4 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              <span>Rekomendasikan ke Teman / Keluarga</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full sm:w-auto px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>Keluar dari Dasbor</span>
          </button>
        </div>
      </div>
    );
  }

  const editorUrl = invitation ? `/dashboard/invitation/${invitation.id}` : "/dashboard/invitation";

  const effectiveExpiry =
    computeLifecycleDates({ eventData: invitation?.eventData, galleryExpiresAt: invitation?.galleryExpiresAt }, lifecycleSettings)
      ?.galleryExpiresAt ?? null;

  const daysRemaining = effectiveExpiry
    ? Math.ceil((effectiveExpiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const hasMemories = hasCap("guest_memories");
  const extraGalleryDays: number = invitation?.extraGalleryDays ?? 0;
  const hasExtended = extraGalleryDays >= 30;
  const isRenewalWindow = daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0;
  const canExtend = !hasExtended && isRenewalWindow;

  return (
    <div className="space-y-3 sm:space-y-4 font-sans">
      {pendingSetupBanner}
      
      {/* Success Notification Banner for Gallery Extension */}
      {msgParam === "gallery_extended" && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-100 flex items-center justify-between gap-3 shadow-lg animate-in fade-in duration-300">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h4 className="font-bold text-sm text-emerald-300">Pembayaran Berhasil!</h4>
              <p className="text-xs text-emerald-200/90 mt-0.5">
                Masa aktif website undangan & galeri momen tamu Anda telah diperpanjang <strong>+30 Hari</strong>. Seluruh momen candid tamu tetap tersimpan aman di server.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => router.replace("/dashboard")}
            className="text-xs font-bold text-emerald-300 hover:text-white px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 transition cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 1. Hero Card (White Dominant Luxury & Responsive) */}
      <div className="bg-white text-stone-900 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 shadow-xs border border-stone-200/80 relative overflow-hidden bg-gradient-to-br from-white via-[#fcfbf9] to-stone-50/60">
        <div className="absolute top-0 right-0 w-72 h-72 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline px-2.5 py-0.5 bg-stone-100 border border-stone-200/80 text-stone-600 text-[11px] font-semibold rounded-full uppercase tracking-wider">
                Undangan {eventNoun(invitation?.eventType)}
              </span>
              {invitation?.status === 'PUBLISHED' ? (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] sm:text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                    AKTIF (UNDANGAN)
                  </span>
                  {hasMemories && (
                    <button
                      type="button"
                      onClick={handleToggleGalleryMode}
                      disabled={togglingGallery}
                      className="px-2.5 py-0.5 bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200/80 rounded-full text-[10px] font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Beralih ke Mode Galeri Kenangan Pasca-Acara"
                    >
                      <span>{togglingGallery ? "..." : "Beralih ke Galeri"}</span>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </button>
                  )}
                </div>
              ) : invitation?.status === 'EVENT_FINISHED' ? (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 bg-purple-50 border border-purple-200 text-purple-800 text-[10px] sm:text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600"></span>
                    SELESAI (MODE GALERI)
                  </span>
                  {hasMemories && (
                    <button
                      type="button"
                      onClick={handleToggleGalleryMode}
                      disabled={togglingGallery}
                      className="px-2.5 py-0.5 bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 rounded-full text-[10px] font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Kembalikan ke Mode Web Undangan"
                    >
                      <span>{togglingGallery ? "..." : "Mode Undangan"}</span>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                    </button>
                  )}
                </div>
              ) : (
                <span className="px-2.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] sm:text-[11px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                  {isFreeDraft ? "DRAF GRATIS" : "DRAFT"}
                </span>
              )}


            </div>
            
            <span className="text-[11px] text-stone-500 font-medium">
              Tema: {invitation?.themeId ? (
                <strong className="text-amber-800 font-semibold capitalize">{invitation.themeId}</strong>
              ) : (
                <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 rounded text-[10px] font-semibold">
                  Belum Memilih Tema
                </span>
              )}
            </span>
          </div>

          {/* Unified Retention & Service Active Card (Ditempatkan di Bagian Atas agar Sangat Jelas) */}
          {isFreeDraft ? (
            <div className="sm:p-4 sm:rounded-2xl sm:bg-amber-50/50 sm:border sm:border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-amber-700 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Masa Uji Coba Draf Gratis</span>
                  </span>
                  <span className="px-2 sm:px-2.5 py-0.5 bg-amber-100/80 border border-amber-300/70 text-amber-950 rounded-lg text-[10px] sm:text-[11px] font-bold">
                    Retensi Draf {platformSettings?.freeDraftRetentionDays || 14} Hari
                  </span>
                </div>
                <p className="hidden sm:block text-[11px] text-stone-600 leading-relaxed">
                  Undangan ini masih dalam mode uji coba tanpa paket aktif. Masa aktif undangan ({baseRetentionDays} hari pasca acara), klaim subdomain, dan publikasi akan aktif setelah Anda memilih paket.
                </p>
              </div>
              <Link
                href="/packages"
                className="shrink-0 px-3.5 py-2 bg-amber-900 hover:bg-amber-950 text-white rounded-xl text-xs font-bold transition text-center shadow-2xs"
              >
                Pilih &amp; Aktifkan Paket
              </Link>
            </div>
          ) : (
          <div className="sm:p-4 sm:rounded-2xl sm:bg-stone-50/90 sm:border sm:border-stone-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 sm:shadow-xs">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-amber-700 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="hidden sm:inline">Masa Aktif Layanan:</span>
                  <span className="sm:hidden">Masa aktif</span>
                </span>

                {effectiveExpiry ? (
                  <span className="px-2 sm:px-2.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg font-mono text-[10px] sm:text-[11px] font-bold inline-flex items-center gap-1 flex-wrap">
                    <span>s.d. {effectiveExpiry.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
                    <span className="text-emerald-600 font-medium">({daysRemaining !== null && daysRemaining > 0 ? `${daysRemaining} hari lagi` : "Menunggu jadwal"})</span>
                  </span>
                ) : (
                  <span className="px-2 sm:px-2.5 py-0.5 bg-stone-200/70 text-stone-700 rounded-lg text-[10px] sm:text-[11px] font-semibold">
                    {baseRetentionDays} Hari Pasca Acara
                  </span>
                )}

                {extraGalleryDays > 0 && (
                  <span className="px-2 py-0.5 bg-purple-50 border border-purple-200 text-purple-800 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                    +{extraGalleryDays} Hari Perpanjangan Masa Aktif
                  </span>
                )}
              </div>

              <p className="hidden sm:block text-[11px] text-stone-500 leading-relaxed">
                Satu masa aktif terpadu mencakup <strong>situs web undangan</strong>, <strong>subdomain</strong>, <strong>kamera disposable tamu</strong>, dan <strong>cloud galeri foto</strong> ({baseRetentionDays} hari default{extraGalleryDays > 0 ? ` + perpanjangan ${extraGalleryDays} hari` : ""}{invitation?.status === 'DRAFT' ? ', dihitung pasca acara resepsi' : ''}).
                {!hasExtended && daysRemaining !== null && daysRemaining > 7 && (
                  <span className="block text-stone-400 mt-0.5">
                    Opsi perpanjangan +30 hari (maksimal 1x) akan terbuka otomatis pada H-7 sebelum masa aktif berakhir.
                  </span>
                )}
                {hasExtended && (
                  <span className="block text-amber-800 font-medium mt-0.5">
                    Masa aktif telah diperpanjang maksimal (+30 hari). Pastikan Anda telah mengunduh seluruh foto kenangan sebelum batas waktu berakhir.
                  </span>
                )}
              </p>
            </div>

            {/* Quick Action Button: Perpanjangan Bertahap (H-7 & Maksimal 1x) */}
            <div className={`shrink-0 items-center gap-2 ${hasExtended || canExtend ? "flex" : "hidden sm:flex"}`}>
              {hasExtended ? (
                <span className="px-3 py-1.5 bg-stone-100 border border-stone-200 text-stone-600 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5" title="Batas maksimal perpanjangan (+30 hari) telah digunakan.">
                  <span className="w-1.5 h-1.5 rounded-full bg-stone-400"></span>
                  Perpanjangan Maksimal Telah Digunakan
                </span>
              ) : canExtend ? (
                <button
                  type="button"
                  onClick={() => setIsAddonModalOpen(true)}
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer w-full sm:w-auto animate-pulse"
                  title="Masa aktif tersisa 7 hari atau kurang. Buka jendela perpanjangan."
                >
                  <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  <span>Perpanjang Masa Aktif (+30 Hari)</span>
                </button>
              ) : (
                <span className="hidden sm:inline-flex px-2.5 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-[11px] font-semibold items-center gap-1.5" title="Opsi perpanjangan akan terbuka saat sisa masa aktif 7 hari">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Masa Aktif Aman
                </span>
              )}
            </div>
          </div>
          )}

          <div className="space-y-1">
            <h1 className="text-base sm:text-lg md:text-xl lg:text-2xl font-serif font-bold text-stone-900 leading-snug tracking-tight">
              {coupleDisplayName || "Undangan Acara"}
            </h1>
            <p className="hidden sm:block text-sm text-stone-500">
              Kelola seluruh konten, galeri, susunan acara, dan tamu undangan Anda dari satu panel kontrol.
            </p>
          </div>

          {/* Catatan Belum Memilih Tema */}
          {!invitation?.themeId && (
            <div className="p-3.5 bg-amber-50 border border-amber-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0"></span>
                <span>Anda belum memilih desain tema undangan. Silakan buka Studio Editor untuk memilih tema perdana Anda.</span>
              </div>
              <Link href={editorUrl} className="px-3.5 py-1.5 bg-amber-800 hover:bg-amber-900 text-white font-bold rounded-xl text-[11px] shrink-0 transition text-center shadow-xs">
                Pilih Tema Sekarang
              </Link>
            </div>
          )}

          {/* Action Buttons & Status Notice */}
          {(invitation?.status === 'PUBLISHED' || invitation?.status === 'EVENT_FINISHED') ? (
            <div className="pt-1 flex flex-col sm:flex-row gap-2.5 sm:items-center flex-wrap">
              {hasCap("guest_memories") && (
                <a
                  href={`${cleanInvUrl}/memories`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto px-4 py-2.5 bg-amber-800 hover:bg-amber-900 text-white font-semibold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span>Galeri Momen Tamu</span>
                </a>
              )}

              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200/80 text-stone-700 font-semibold rounded-xl text-xs transition border border-stone-200 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <svg className="w-4 h-4 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                  </svg>
                  <span>{copied ? "Tersalin!" : "Salin Link"}</span>
                </button>

                <a
                  href={invUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold rounded-xl text-xs transition border border-amber-200/80 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Buka Web</span>
                  <svg className="w-3.5 h-3.5 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              </div>
            </div>
          ) : (
            <div className="w-full p-2.5 sm:p-3 bg-amber-50 border border-amber-200/80 rounded-xl text-xs text-amber-900 flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <p><strong>Belum Terbit.</strong> Tautan undangan aktif setelah Anda menerbitkannya di <Link href="/dashboard/settings" className="font-bold underline underline-offset-2">Pengaturan</Link>.</p>
            </div>
          )}

          {invitation?.status === 'EVENT_FINISHED' && hasCap("guest_memories") && (
            <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-xl text-xs text-purple-900 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                <span>Acara telah selesai. URL website Anda sekarang otomatis menampilkan <strong>Galeri Momen Tamu</strong>.</span>
              </div>
              <Link href="/dashboard/moments" className="text-amber-800 hover:underline font-semibold">
                Kelola Galeri &amp; Unduh ZIP
              </Link>
            </div>
          )}

          {invitation?.status === 'EVENT_FINISHED' && !hasCap("guest_memories") && (
            <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-600"></span>
              <span>Rangkaian acara telah selesai dilaksanakan. Undangan utama Anda kini telah ditutup secara resmi.</span>
            </div>
          )}

          {/* URL Bars (Undangan + Galeri Kenangan jika aktif) */}
          <div className={`pt-3 border-t border-stone-200/60 hidden sm:grid grid-cols-1 ${hasCap("guest_memories") ? "sm:grid-cols-2" : "sm:grid-cols-1"} gap-2 text-xs text-stone-600 font-mono`}>
            <div className="bg-stone-50 border border-stone-200/70 p-2.5 rounded-xl flex items-center justify-between gap-2">
              {invitation?.status === 'PUBLISHED' || invitation?.status === 'EVENT_FINISHED' ? (
                <span className="truncate text-stone-800 font-medium">{invUrl}</span>
              ) : (
                <span className="truncate text-stone-400 italic">URL tersedia setelah Publish</span>
              )}
              <span className="text-[10px] font-sans text-stone-400 shrink-0">Web Undangan</span>
            </div>
            {hasCap("guest_memories") && (
              <div className="bg-stone-50 border border-stone-200/70 p-2.5 rounded-xl flex items-center justify-between gap-2">
                {invitation?.status === 'PUBLISHED' || invitation?.status === 'EVENT_FINISHED' ? (
                  <span className="truncate text-amber-800 font-medium">{`${cleanInvUrl}/memories`}</span>
                ) : (
                  <span className="truncate text-stone-400 italic">Tersedia setelah Publish</span>
                )}
                <span className="text-[10px] font-sans text-stone-400 shrink-0">Galeri Momen</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Live Metrics Grid (2x2 on Mobile, 4 Cols on Desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Tamu</span>
            <svg className="hidden sm:block w-4 h-4 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-stone-900">{stats.guestCount}</p>
          <span className="text-[10px] text-stone-400 hidden sm:block">Tamu terdaftar</span>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">WA Terkirim</span>
            <svg className="hidden sm:block w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-emerald-700">{stats.waSentCount}</p>
          <span className="text-[10px] text-stone-400 hidden sm:block">Pesan terkirim</span>
          <span className="text-[10px] text-stone-500 block">{stats.openedGuestCount} tamu sudah membuka</span>
          <span className="text-[10px] text-stone-400 block">Dibuka {stats.openCount} kali</span>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Konfirmasi Hadir</span>
            <svg className="hidden sm:block w-4 h-4 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-amber-800">{stats.attendingCount}</p>
          <span className="text-[10px] text-stone-400 block">Pax terkonfirmasi</span>
          <span className="text-[10px] text-stone-500 block">{stats.checkedInCount} tamu sudah check-in</span>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {isFreeDraft ? "Status Layanan" : "Paket"}
            </span>
            <svg className="hidden sm:block w-4 h-4 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <p className="text-sm font-bold text-stone-900 truncate">
              {isFreeDraft
                ? "Draf Gratis"
                : `Paket ${getPlanDisplayName(invitation.order.planType, platformSettings?.packages)}`}
            </p>
            {invitation?.id && (
              isFreeDraft ? (
                <Link
                  href="/packages"
                  className="w-fit text-[10px] font-bold text-amber-950 hover:text-amber-900 border border-amber-300 hover:border-amber-400 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-full transition flex items-center gap-1"
                  title="Pilih paket untuk mengaktifkan undangan Anda"
                >
                  <span>Aktifkan Paket</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddonModalOpen(true)}
                  className="w-fit text-[10px] font-bold text-amber-900 hover:text-stone-900 border border-amber-300 hover:border-amber-400 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-full transition flex items-center gap-1 cursor-pointer"
                  title="Buka Pusat Checkout Terpadu Layanan & Upgrade"
                >
                  <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18"/></svg>
                  <span>{planType !== "TIER_3" ? "Upgrade & Add-On" : "Kelola Add-On"}</span>
                </button>
              )
            )}
          </div>
          <span className="text-[10px] text-stone-400 hidden sm:block">
            {isFreeDraft
              ? `Mode uji coba ${platformSettings?.freeDraftRetentionDays || 14} hari — pilih paket untuk publikasi & subdomain`
              : (packageConfig?.desc || getPlanDisplayDescription(invitation?.order?.planType, platformSettings?.packages) || "Belum ada paket aktif")}
          </span>
        </div>
      </div>

      {/* 2.5. Client Guest Distribution & Attendance Funnel */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-stone-900">Funnel Distribusi &amp; Kehadiran Tamu</h3>
            <p className="text-xs text-stone-500">
              Progres tamu dari pengiriman undangan hingga check-in &amp; pengambilan souvenir.
            </p>
          </div>
          <Link
            href="/dashboard/guests"
            className="text-xs font-semibold text-amber-800 hover:text-amber-900 hover:underline self-start sm:self-auto"
          >
            Kelola Daftar Tamu
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: "Total Tamu", value: stats.guestCount, barClass: "bg-stone-700" },
            { label: "WA Terkirim", value: stats.waSentCount, barClass: "bg-emerald-600" },
            { label: "Tamu Membuka", value: stats.openedGuestCount, barClass: "bg-sky-600" },
            { label: "Konfirmasi Hadir", value: stats.attendingCount, barClass: "bg-amber-700" },
            { label: "Check-in Acara", value: stats.checkedInCount, barClass: "bg-indigo-600" },
            { label: "Souvenir Diambil", value: stats.souvenirCount, barClass: "bg-violet-600" },
          ].map((stage) => {
            const denom = Math.max(1, stats.guestCount);
            const pct = stats.guestCount > 0 ? Math.min(100, Math.round((stage.value / denom) * 100)) : 0;
            return (
              <div
                key={stage.label}
                className="p-3 rounded-xl bg-stone-50/80 border border-stone-200/70 space-y-1.5"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block truncate">
                  {stage.label}
                </span>
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-lg font-bold text-stone-900">{stage.value}</span>
                  <span className="text-[10px] font-mono text-stone-500">{pct}%</span>
                </div>
                <div className="w-full h-1.5 bg-stone-200/80 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${stage.barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {stats.unopenedVipGuests.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-700 shrink-0" />
                <span className="text-xs font-bold text-amber-950">
                  {stats.unopenedVipGuests.length} Tamu VIP Belum Membuka Undangan
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {stats.unopenedVipGuests.map((vip) => (
                  <span
                    key={vip.id}
                    className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-amber-200 text-[11px] font-medium text-amber-900"
                  >
                    {vip.name}
                  </span>
                ))}
              </div>
            </div>
            <Link
              href="/dashboard/guests"
              className="px-3 py-1.5 rounded-lg bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold shrink-0 text-center transition"
            >
              Kirim Pengingat
            </Link>
          </div>
        )}
      </div>

      {/* 3. Core Quick Action Cards */}
      <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-5">

        {/* Card 1: Studio Editor */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-700/40 transition">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-800">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </div>
            <h3 className="text-sm font-bold text-stone-900">Studio Editor Undangan</h3>
            <p className="text-xs text-stone-500 leading-relaxed">
              Atur susunan multi-acara, foto galeri momen, video YouTube, dan rekening bank.
            </p>
          </div>
          <Link
            href={editorUrl}
            className="w-full py-2.5 bg-amber-800 hover:bg-amber-900 text-white font-bold rounded-xl text-xs transition text-center block shadow-xs"
          >
            Buka Studio Editor
          </Link>
        </div>

        {/* Card 2: Guest Management */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-600/40 transition">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-800">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <h3 className="text-sm font-bold text-stone-900">Buku Tamu &amp; WhatsApp</h3>
            <p className="text-xs text-stone-500 leading-relaxed">
              Daftar nama tamu, atur kuota Pax, dan buat link personal WhatsApp 1-klik.
            </p>
          </div>
          <Link
            href="/dashboard/guests"
            className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition text-center block shadow-xs"
          >
            Kelola Buku Tamu
          </Link>
        </div>

        {/* Card 3: RSVP & Wishes */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-600/40 transition">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200/80 flex items-center justify-center text-blue-800">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <h3 className="text-sm font-bold text-stone-900">RSVP &amp; Doa Restu</h3>
            <p className="text-xs text-stone-500 leading-relaxed">
              Pantau konfirmasi kehadiran dari para tamu, baca doa, dan ekspor spreadsheet.
            </p>
          </div>
          <Link
            href="/dashboard/rsvp"
            className="w-full py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-xl text-xs transition text-center block border border-stone-300"
          >
            Lihat Rekap RSVP
          </Link>
        </div>
      </div>


      {/* Pusat Layanan Tambahan & Upgrade Terpadu — hanya untuk undangan berbayar */}
      {invitation && !isFreeDraft && invitation.order?.planType && (
        <UnifiedAddonModal
          isOpen={isAddonModalOpen}
          onClose={() => setIsAddonModalOpen(false)}
          invitationId={invitation.id}
          currentPlan={invitation.order.planType}
          currentQuota={memoriesQuota?.maxTotalPhotos || 250}
          pricingSettings={platformSettings}
          hasExtended={hasExtended}
          daysRemaining={daysRemaining}
        />
      )}


    </div>
  );
}

export default function DashboardHome() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-stone-400 text-xs">Memuat Dashboard...</div>}>
      <DashboardHomeContent />
    </Suspense>
  );
}