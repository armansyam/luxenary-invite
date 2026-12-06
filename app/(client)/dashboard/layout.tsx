"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState, useRef } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { AccountPasswordCard } from "@/components/client/AccountPasswordCard";
import { ClientInvitationProvider, useClientInvitation } from "@/components/client/ClientInvitationContext";
import { FreeDraftBanner } from "@/components/client/FreeDraftBanner";
import { resolveInvitationDisplayName } from "@/lib/invitationUtils";
const navItems = [
  {
    href: "/dashboard",
    label: "Beranda",
    shortLabel: "Beranda",
    icon: (
      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    href: "/dashboard/invitation",
    label: "Studio Editor",
    shortLabel: "Studio",
    icon: (
      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
  },
  {
    href: "/dashboard/moments",
    label: "Fitur",
    shortLabel: "Fitur",
    icon: (
      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    href: "/dashboard/guests",
    label: "Buku Tamu",
    shortLabel: "Tamu",
    icon: (
      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  {
    href: "/dashboard/rsvp",
    label: "Konfirmasi & Doa",
    shortLabel: "Konfirmasi",
    // Dock HP membagi lebar layar untuk enam menu; di layar 320 px tiap tombol hanya ±48 px.
    mobileLabel: "RSVP",
    icon: (
      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    href: "/dashboard/settings",
    label: "Terbit",
    shortLabel: "Terbit",
    icon: (
      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
      </svg>
    ),
  },
];

export default function ClientDashboardLayout({
  children,
}: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const router = useRouter();
  const [waContact, setWaContact] = useState("");
  const [platformName, setPlatformName] = useState("");
  const [isRestoring, setIsRestoring] = useState(false);
  const [remoteInfo, setRemoteInfo] = useState<{ isRemote: boolean; clientName: string } | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isDockVisible, setIsDockVisible] = useState(true);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Puncak halaman (<= 40px): Selalu tampilkan dock
      if (currentScrollY <= 40) {
        setIsDockVisible(true);
        lastScrollYRef.current = Math.max(0, currentScrollY);
        return;
      }

      const delta = currentScrollY - lastScrollYRef.current;
      // Batas toleransi 10px untuk cegah jitter pada micro-scroll
      if (Math.abs(delta) > 10) {
        if (delta > 0) {
          setIsDockVisible(false); // Scroll ke bawah -> sembunyikan
        } else {
          setIsDockVisible(true);  // Scroll ke atas -> munculkan
        }
        lastScrollYRef.current = Math.max(0, currentScrollY);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Cek apakah Admin sedang dalam mode Remote
  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/admin/remote-session")
        .then((res) => res.json())
        .then((data) => setRemoteInfo(data))
        .catch(() => setRemoteInfo({ isRemote: false, clientName: "" }));
    }
  }, [status]);

  const handleRestoreAdmin = async () => {
    try {
      setIsRestoring(true);
      // Hapus cookie remote via API DELETE lalu pulangkan Admin
      await fetch("/api/admin/remote-session", { method: "DELETE" });
      // Navigasi penuh: SessionProvider (root layout) masih menyimpan identitas klien, sehingga router.push membawa banner
      // remote ke /admin; memperbarui sesi di sini lebih dulu justru membuat proxy menendang admin dari /dashboard ke /login.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- muat ulang penuh disengaja (lihat di atas)
      window.location.assign("/admin");
    } catch (error) {
      console.error("Gagal restore ke admin", error);
      setIsRestoring(false);
    }
  };

  useEffect(() => {
    fetch("/api/public/settings")
      .then(res => res.json())
      .then(data => {
        if (data?.supportWhatsapp) setWaContact(data.supportWhatsapp);
        if (data?.platformName) {
          setPlatformName(data.platformName);
          document.title = `${data.platformName} — Dasbor Klien`;
        }
      })
      .catch(() => {});
  }, []);

  // --- Strict Protection: ONLY PAID USERS ALLOWED (ZERO VISUAL LEAK) ---
  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }

    if (status === "authenticated" && session?.user) {
      // Mode Remote atau Admin: Jangan pernah tendang ke onboarding agar admin dapat menginspeksi dasbor
      if ((session.user as any).isAdmin || (session.user as any).isRemote || remoteInfo?.isRemote) {
        setIsAuthorized(true);
        return;
      }

      // Periksa secara asinkron status pembayaran pengguna SEBELUM mengizinkan render dasbor
      fetch("/api/client/onboarding-state", { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (!data || (!data.hasPaidOrder && !data.hasFreeDraft)) {
            // User belum bayar / belum aktif dan tidak punya draf gratis: Lempar seketika tanpa membuka izin render
            router.replace(data?.redirectUrl || "/onboarding");
          } else {
            setIsAuthorized(true);
          }
        })
        .catch(() => {
          router.replace("/onboarding");
        });
    }
  }, [status, session, router, remoteInfo]);

  // ZERO VISUAL LEAK: Blokir total render Header & Navigasi jika belum terverifikasi
  if (
    status === "loading" ||
    status === "unauthenticated" ||
    !session?.user ||
    !isAuthorized
  ) {
    return (
      <div className="min-h-screen bg-[#faf8f5] flex items-center justify-center font-sans">
        <div className="flex flex-col items-center space-y-4">
          <BrandLogo size="md" />
          <div className="w-8 h-8 border-2 border-amber-800 border-t-transparent rounded-full animate-spin mt-2"></div>
          <p className="text-xs text-stone-500 font-medium tracking-wide">
            Memverifikasi status akses...
          </p>
        </div>
      </div>
    );
  }

  // Penanda remote dipakai juga di wizard setup: tanpa itu admin bisa mengisi data atas nama klien tanpa sadar.
  const remoteBanner = remoteInfo?.isRemote ? (
    <div className="bg-red-600 text-white px-4 py-2 text-center text-sm font-semibold shadow-inner border-b border-red-700 flex flex-col sm:flex-row items-center justify-center gap-3 z-30 relative">
      <div className="flex items-center gap-2">
        <svg className="w-4 h-4 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        <span>MODE REMOTE AKTIF: Anda sedang mengendalikan dashboard milik <span className="underline decoration-red-300 underline-offset-2">{remoteInfo.clientName}</span></span>
      </div>
      <button
        onClick={handleRestoreAdmin}
        disabled={isRestoring}
        className="px-3 py-1 bg-white text-red-700 hover:bg-red-50 text-xs rounded shadow-sm border border-red-200 transition disabled:opacity-50 flex items-center gap-1"
      >
        {isRestoring ? "Memulihkan..." : (
          <>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
            Kembali ke Admin
          </>
        )}
      </button>
    </div>
  ) : null;

  // Khusus rute /dashboard/setup (wizard inisiasi): render anak tanpa menimpa header dasbor klien
  if (pathname === "/dashboard/setup") {
    return (
      <ClientInvitationProvider enabled={isAuthorized}>
        <div className="dash-shell min-h-screen bg-[#faf8f5] text-stone-900 font-sans flex flex-col selection:bg-amber-100 selection:text-amber-900">
          {remoteBanner}
          {children}
        </div>
      </ClientInvitationProvider>
    );
  }

  return (
    <ClientInvitationProvider enabled={isAuthorized}>
      <DashboardShellInner
        pathname={pathname}
        navItems={navItems}
        session={session}
        waContact={waContact}
        platformName={platformName}
        remoteBanner={remoteBanner}
        isDockVisible={isDockVisible}
      >
        {children}
      </DashboardShellInner>
    </ClientInvitationProvider>
  );
}

function DashboardShellInner({
  pathname,
  navItems: items,
  session,
  waContact,
  platformName,
  remoteBanner,
  isDockVisible,
  children,
}: {
  pathname: string;
  navItems: typeof navItems;
  session: any;
  waContact: string;
  platformName: string;
  remoteBanner: React.ReactNode;
  isDockVisible: boolean;
  children: React.ReactNode;
}) {
  const { invitations, activeInvitation, activeInvitationId, setActiveInvitationId } = useClientInvitation();
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  useEffect(() => {
    if (!isAccountModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsAccountModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAccountModalOpen]);

  const resolveHref = (href: string) =>
    href === "/dashboard/invitation" && activeInvitationId
      ? `/dashboard/invitation/${activeInvitationId}`
      : href;

  return (
    <div className="dash-shell min-h-screen bg-[#faf8f5] text-stone-900 font-sans flex flex-col selection:bg-amber-100 selection:text-amber-900">

      {/* Top Header (Desktop & Mobile) */}
      <header className="bg-white border-b border-stone-200/80 sticky top-0 z-40 backdrop-blur-md bg-white/95">
        <div className="w-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            {/* Brand */}
            <Link href="/dashboard" className="flex items-center gap-2.5 group shrink-0">
              <BrandLogo size="sm" lightBg showName brandName="Dasbor Klien" />
            </Link>

            {invitations.length > 1 && (
              <div className="hidden sm:flex items-center">
                <label htmlFor="client-inv-switcher" className="sr-only">Pilih Undangan Aktif</label>
                <select
                  id="client-inv-switcher"
                  value={activeInvitationId}
                  onChange={(e) => setActiveInvitationId(e.target.value)}
                  className="max-w-[140px] 2xl:max-w-[190px] px-2.5 py-1.5 text-[11px] font-semibold text-stone-800 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-amber-700 cursor-pointer truncate"
                >
                  {invitations.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {resolveInvitationDisplayName(inv)} ({inv.isFreeDraft ? "Draf Gratis" : inv.status})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {invitations.some((inv) => !inv.isFreeDraft) && (
              <Link
                href="/packages?new=1"
                title="Pesan undangan baru tambahan"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 rounded-lg transition shrink-0 whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span>Undangan Baru</span>
              </Link>
            )}
          </div>

          {/* Desktop Center Navigation Bar (dalam flex flow mulai xl: agar tidak pernah menimpa tombol kiri/kanan) */}
          <nav aria-label="Navigasi Utama Desktop" className="hidden xl:flex items-center gap-1 bg-stone-100/90 p-1 rounded-full border border-stone-200/80 shadow-2xs shrink-0">
            {items.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={resolveHref(item.href)}
                  className={`flex items-center gap-1.5 px-3 2xl:px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                    isActive
                      ? "bg-white text-stone-900 shadow-xs border border-stone-200/60"
                      : "text-stone-600 hover:text-stone-900 hover:bg-white/50"
                  }`}
                >
                  <span className={`w-4 h-4 flex items-center justify-center shrink-0 ${isActive ? "text-amber-800" : "text-stone-500"}`}>
                    {item.icon}
                  </span>
                  <span>{item.shortLabel}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Profile, Contact Admin, Account & Logout */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="text-xs font-semibold text-stone-700 hidden 2xl:block max-w-[120px] truncate">
              {session?.user?.name || "Mempelai"}
            </span>
            {waContact && (
            <a
              href={`https://wa.me/${waContact}?text=${encodeURIComponent('Halo Admin ' + (platformName || 'Platform') + ', saya butuh bantuan.')}`}
              target="_blank" 
              rel="noopener noreferrer"
              className="px-2.5 sm:px-3 py-2 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition border border-emerald-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
              <span className="hidden sm:inline">Hubungi CS</span>
              <span className="sm:hidden">CS</span>
            </a>
            )}
            <button
              type="button"
              onClick={() => setIsAccountModalOpen(true)}
              className="px-2.5 sm:px-3 py-2 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-stone-700 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition border border-stone-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <svg className="w-3.5 h-3.5 text-stone-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Akun</span>
            </button>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="px-2.5 sm:px-3 py-2 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-stone-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition border border-stone-200 hover:border-rose-200 cursor-pointer whitespace-nowrap"
            >
              Keluar
            </button>
          </div>
        </div>

        {/* Navigasi baris kedua untuk layar sedang (md..xl / 768–1279 px) agar tidak pernah tumpang tindih */}
        <div className="hidden md:flex xl:hidden justify-center border-t border-stone-100 px-4 py-1.5 bg-stone-50/60 overflow-x-auto">
          <nav aria-label="Navigasi Utama Tablet" className="flex items-center gap-1 bg-stone-100/90 p-1 rounded-full border border-stone-200/80 shadow-2xs w-max">
            {items.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={resolveHref(item.href)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                    isActive
                      ? "bg-white text-stone-900 shadow-xs border border-stone-200/60"
                      : "text-stone-600 hover:text-stone-900 hover:bg-white/50"
                  }`}
                >
                  <span className={`w-4 h-4 flex items-center justify-center shrink-0 ${isActive ? "text-amber-800" : "text-stone-500"}`}>
                    {item.icon}
                  </span>
                  <span>{item.shortLabel}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {(invitations.length > 1 || invitations.some((inv) => !inv.isFreeDraft)) && (
          <div className="sm:hidden border-t border-stone-100 px-4 py-1.5 flex items-center justify-between gap-2 bg-stone-50/70">
            {invitations.length > 1 ? (
              <div className="flex-1 min-w-0">
                <label htmlFor="client-inv-switcher-mobile" className="sr-only">Pilih Undangan Aktif</label>
                <select
                  id="client-inv-switcher-mobile"
                  value={activeInvitationId}
                  onChange={(e) => setActiveInvitationId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-[11px] font-semibold text-stone-800 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-amber-700 cursor-pointer truncate"
                >
                  {invitations.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {resolveInvitationDisplayName(inv)} ({inv.isFreeDraft ? "Draf Gratis" : inv.status})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="text-[11px] font-medium text-stone-500 truncate">
                {activeInvitation ? resolveInvitationDisplayName(activeInvitation) : "Undangan Aktif"}
              </span>
            )}
            {invitations.some((inv) => !inv.isFreeDraft) && (
              <Link
                href="/packages?new=1"
                title="Pesan undangan baru tambahan"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 rounded-lg transition shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span>Undangan Baru</span>
              </Link>
            )}
          </div>
        )}
      </header>

      {remoteBanner}

      {/* Main Content Area */}
      <main className={`flex-1 w-full mx-auto transition-all duration-300 ${
        pathname.startsWith("/dashboard/invitation")
          ? "max-w-[1600px] px-0 sm:px-6 pt-0 sm:pt-4 pb-20 md:pb-12"
          : "max-w-6xl px-4 sm:px-6 pt-3 sm:pt-4 pb-28 md:pb-12"
      }`}>
        {activeInvitation?.isFreeDraft && !pathname.startsWith("/dashboard/invitation") && (
          <div className="mb-4">
            <FreeDraftBanner createdAt={activeInvitation.createdAt} />
          </div>
        )}
        {children}
      </main>

      {/* Apple-Style Transparent Floating Liquid Glass Dock (Mobile Only) — Sembunyikan saat berada di Studio Editor agar tidak menutupi form & keyboard */}
      {!pathname.startsWith("/dashboard/invitation") && (
        <nav 
          aria-label="Navigasi Utama Mobile"
          className={`md:hidden fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[360px] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isDockVisible
              ? "translate-y-0 opacity-100 pointer-events-auto"
              : "translate-y-24 opacity-0 pointer-events-none"
          }`}
        >
          <div className="bg-white/90 backdrop-blur-2xl border border-stone-200/80 shadow-xl shadow-stone-900/10 rounded-2xl p-1 flex items-center gap-0.5">
          {items.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={resolveHref(item.href)}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 h-14 rounded-xl transition-colors duration-200 active:scale-95 ${
                  isActive
                    ? "bg-amber-800/10 text-amber-900"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                {item.icon}
                <span className={`text-[10px] leading-none whitespace-nowrap ${isActive ? "font-bold" : "font-medium"}`}>
                  {item.mobileLabel ?? item.shortLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
      )}
      {isAccountModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAccountModalOpen(false);
          }}
        >
          <div className="bg-white rounded-3xl border border-[#eadecf] shadow-2xl w-full max-w-xl overflow-hidden my-auto">
            <div className="px-5 sm:px-6 py-4 border-b border-stone-100 flex items-center justify-between gap-3 bg-stone-50/80">
              <div>
                <h2 id="account-modal-title" className="text-base font-serif font-bold text-stone-900">
                  Pengaturan Akun
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  {session?.user?.name || "Akun Klien"}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup pengaturan akun"
                onClick={() => setIsAccountModalOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-5 sm:p-6 max-h-[80vh] overflow-y-auto">
              <AccountPasswordCard embedded />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}