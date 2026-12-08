"use client";

import { useState, useEffect, useRef, useCallback, type CSSProperties } from "react";
import { useStaffAuth } from "./StaffLockScreen";
import { BrandLogo } from "@/components/BrandLogo";
import FeatureVideoBackdrop from "@/components/welcomeTemplate/FeatureVideoBackdrop";
import { DEFAULT_WELCOME_LAYOUT, type WelcomeSpec } from "@/lib/welcomeTemplate/spec";

export interface CheckinArrival {
  guestId: string;
  invitationId: string;
  name: string;
  category: string;
  tableNumber: string | null;
  sessionInfo: string | null;
  souvenirClaimed: boolean;
  checkedInAt: string;
  alreadyRedeemed?: boolean;
}

function tableLabel(tableNumber?: string | null): string {
  const value = tableNumber?.trim();
  if (!value) return "Bebas / Tanpa Meja";
  return /^meja\b/i.test(value) ? value : `Meja ${value}`;
}

/** Data contoh untuk pratinjau (builder admin, pemilih klien): tanpa PIN, tanpa koneksi langsung. */
export interface WelcomePreviewData {
  activeGuest: CheckinArrival | null;
  recentArrivals: CheckinArrival[];
  checkedInCount: number;
  totalGuestsCount: number;
}

const FONT_GENERIC = new Set(["serif", "sans-serif"]);

/** Posisi & ritme partikel deterministik untuk efek "Debu emas" (tanpa Math.random agar SSR/hidrasi stabil). */
const GOLD_DUST_PARTICLES = [
  { left: 6, size: 3, dur: 14, delay: 0, drift: 18 },
  { left: 12, size: 2, dur: 18, delay: -4, drift: -14 },
  { left: 19, size: 4, dur: 16, delay: -9, drift: 22 },
  { left: 26, size: 2.5, dur: 20, delay: -2, drift: -18 },
  { left: 32, size: 3, dur: 15, delay: -11, drift: 12 },
  { left: 39, size: 2, dur: 19, delay: -6, drift: -20 },
  { left: 45, size: 3.5, dur: 17, delay: -13, drift: 16 },
  { left: 52, size: 2, dur: 21, delay: -3, drift: -12 },
  { left: 58, size: 4, dur: 15, delay: -8, drift: 20 },
  { left: 64, size: 2.5, dur: 18, delay: -14, drift: -16 },
  { left: 70, size: 3, dur: 16, delay: -5, drift: 14 },
  { left: 76, size: 2, dur: 20, delay: -10, drift: -22 },
  { left: 82, size: 3.5, dur: 14, delay: -1, drift: 18 },
  { left: 88, size: 2.5, dur: 19, delay: -7, drift: -14 },
  { left: 93, size: 3, dur: 17, delay: -12, drift: 12 },
  { left: 23, size: 2, dur: 22, delay: -15, drift: 15 },
  { left: 48, size: 3, dur: 16, delay: -6, drift: -15 },
  { left: 73, size: 2.5, dur: 19, delay: -9, drift: 19 },
] as const;

const WELCOME_ANIM_STYLES = `
@keyframes lux-welcome-mist-a {
  0% { transform: translate3d(-6%, -4%, 0) scale(1); opacity: 0.75; }
  50% { transform: translate3d(8%, 6%, 0) scale(1.14); opacity: 1; }
  100% { transform: translate3d(-4%, 3%, 0) scale(1.04); opacity: 0.8; }
}
@keyframes lux-welcome-mist-b {
  0% { transform: translate3d(6%, 5%, 0) scale(1.05); opacity: 0.7; }
  50% { transform: translate3d(-8%, -5%, 0) scale(1.16); opacity: 0.95; }
  100% { transform: translate3d(4%, -3%, 0) scale(1); opacity: 0.75; }
}
@keyframes lux-welcome-dust {
  0% { transform: translate3d(0, 108%, 0); opacity: 0; }
  15% { opacity: 0.75; }
  55% { opacity: 0.45; }
  85% { opacity: 0.7; }
  100% { transform: translate3d(var(--dust-drift, 16px), -12%, 0); opacity: 0; }
}
@keyframes lux-welcome-shimmer {
  0% { transform: translateX(-140%) skewX(-18deg); opacity: 0; }
  20% { opacity: 1; }
  60% { transform: translateX(180%) skewX(-18deg); opacity: 0.85; }
  100% { transform: translateX(180%) skewX(-18deg); opacity: 0; }
}
.lux-welcome-mist-a { animation: lux-welcome-mist-a 20s ease-in-out infinite alternate; }
.lux-welcome-mist-b { animation: lux-welcome-mist-b 24s ease-in-out infinite alternate; }
.lux-welcome-dust-dot { animation-name: lux-welcome-dust; animation-timing-function: linear; animation-iteration-count: infinite; }
.lux-welcome-shimmer-bar { animation: lux-welcome-shimmer 2.4s cubic-bezier(0.22, 1, 0.36, 1) 1 forwards; }
@media (prefers-reduced-motion: reduce) {
  .lux-welcome-mist-a, .lux-welcome-mist-b, .lux-welcome-dust-dot, .lux-welcome-shimmer-bar { animation: none !important; }
}
`;

export default function WelcomeScreenClient({
  invitationId,
  platformName,
  clientInitials,
  clientNames,
  onLock,
  spec,
  coverUrl,
  customBgUrl,
  preview,
}: {
  invitationId: string;
  platformName?: string;
  clientInitials?: string;
  clientNames?: string;
  onLock?: () => void;
  /** Template Layar Sapa TV (card_templates kind WELCOME), sudah di-resolve server. */
  spec: WelcomeSpec;
  /** Foto sampul undangan, dipakai bila template mengaktifkan `useCoverPhoto`. */
  coverUrl?: string | null;
  /** Foto latar khusus yang diunggah klien (mengungguli foto sampul & gambar template). */
  customBgUrl?: string | null;
  preview?: WelcomePreviewData;
}) {
  const staffAuth = useStaffAuth();
  const { colors, texts, behavior } = spec;
  const [connStatus, setConnStatus] = useState<"CONNECTING" | "LIVE" | "RECONNECTING">(preview ? "LIVE" : "CONNECTING");
  const [activeGuest, setActiveGuest] = useState<CheckinArrival | null>(preview?.activeGuest ?? null);
  const [recentArrivals, setRecentArrivals] = useState<CheckinArrival[]>(preview?.recentArrivals ?? []);
  const [checkedInCount, setCheckedInCount] = useState<number>(preview?.checkedInCount ?? 0);
  const [totalGuestsCount, setTotalGuestsCount] = useState<number>(preview?.totalGuestsCount ?? 0);
  const [currentTime, setCurrentTime] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(behavior.chimeOnStart);
  const spotlightMs = behavior.spotlightSeconds * 1000;
  const recentCount = behavior.recentCount;

  // Pratinjau mengikuti data contoh terbaru (pemilih keadaan di builder).
  useEffect(() => {
    if (!preview) return;
    setActiveGuest(preview.activeGuest);
    setRecentArrivals(preview.recentArrivals);
    setCheckedInCount(preview.checkedInCount);
    setTotalGuestsCount(preview.totalGuestsCount);
  }, [preview]);

  const backdrop = customBgUrl || (spec.useCoverPhoto && coverUrl ? coverUrl : spec.backgroundImage?.url);
  const bgAnimation = behavior.bgAnimation ?? "none";
  const arrivalShimmer = Boolean(behavior.arrivalShimmer);
  const structure = spec.structure ?? "classic_stage";
  const layout = spec.layout ?? DEFAULT_WELCOME_LAYOUT;
  const panelPct = Math.round(layout.panelOpacity * 100);
  const panelDeepPct = Math.max(15, Math.round(layout.panelOpacity * 78));
  const rootStyle = {
    colorScheme: "dark",
    // Pratinjau dirender di bingkai bertinggi tetap, bukan setinggi layar peramban.
    ...(preview ? { minHeight: "100%" } : {}),
    "--w-bg": colors.background,
    "--w-panel": colors.panel,
    "--w-border": colors.border,
    "--w-accent": colors.accent,
    "--w-heading": colors.heading,
    "--w-glow": colors.glow,
    "--w-glow-deep": colors.glowDeep,
    "--w-panel-fill": `color-mix(in oklab, var(--w-panel) ${panelPct}%, transparent)`,
    "--w-panel-fill-deep": `color-mix(in oklab, var(--w-panel) ${panelDeepPct}%, transparent)`,
  } as CSSProperties;
  const headingFont: CSSProperties | undefined = spec.headingFont
    ? { fontFamily: FONT_GENERIC.has(spec.headingFont) ? spec.headingFont : `"${spec.headingFont}", serif` }
    : undefined;
  const headingScaleStyle: CSSProperties | undefined =
    layout.headingScale !== 1 ? { fontSize: `${layout.headingScale}em` } : undefined;
  const stageVerticalClass =
    layout.verticalAlign === "top" ? "items-start" : layout.verticalAlign === "bottom" ? "items-end" : "items-center";
  const stageTextAlignClass =
    layout.textAlign === "left" ? "text-left" : layout.textAlign === "right" ? "text-right" : "text-center";
  const stageJustifyClass =
    layout.textAlign === "left" ? "justify-start" : layout.textAlign === "right" ? "justify-end" : "justify-center";
  const stageOffsetStyle: CSSProperties | undefined =
    layout.offsetY !== 0 ? { transform: `translateY(${layout.offsetY}px)` } : undefined;
  const isMinimalCinema = structure === "minimal_cinema";

  // Font nama lokal harus dimuat; halaman layar sapa tidak memuat public/fonts/fonts.css secara bawaan.
  useEffect(() => {
    if (!spec.headingFont || FONT_GENERIC.has(spec.headingFont)) return;
    if (document.querySelector('link[href^="/fonts/fonts.css"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/fonts/fonts.css";
    document.head.appendChild(link);
  }, [spec.headingFont]);

  const spotlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seenGuestIdsRef = useRef<Set<string>>(new Set());
  const onLockRef = useRef(onLock || staffAuth?.lock);
  useEffect(() => {
    onLockRef.current = onLock || staffAuth?.lock;
  }, [onLock, staffAuth?.lock]);

  const playWelcomeChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = [523.25, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.08, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.36);
      });
    } catch {
      // Abaikan jika browser membatasi audio autoplay sebelum interaksi user
    }
  }, []);

  useEffect(() => {
    const updateClock = () => {
      setCurrentTime(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    };
    updateClock();
    const t = setInterval(updateClock, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const handleFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleFs);
    return () => document.removeEventListener("fullscreenchange", handleFs);
  }, []);

  useEffect(() => {
    if (preview) return;
    let active = true;
    const token = localStorage.getItem(`staff_auth_token_${invitationId}`) || "";
    if (!token) {
      onLockRef.current?.();
      return;
    }

    // NOTIFY tidak disimpan, jadi check-in selama stream terputus tidak pernah sampai ke layar. Setelah tersambung lagi,
    // jumlah hadir diambil ulang tanpa sorotan atau bunyi: tamunya sudah lewat. Hasil digabung dengan ID yang sudah
    // terlihat karena event bisa tiba sebelum respons ini, dan check-in tidak pernah dibatalkan.
    const syncPresence = () =>
      fetch(`/api/receptionist/guests?invitationId=${encodeURIComponent(invitationId)}`, {
        headers: { "x-receptionist-token": token },
        cache: "no-store",
      })
        .then(async (res) => {
          if (!active) return;
          if (res.status === 401) {
            onLockRef.current?.();
            return;
          }
          const data = await res.json();
          if (data.success && Array.isArray(data.guests)) {
            setTotalGuestsCount(data.guests.length);
            const present = data.guests.filter((g: { isTokenRedeemed?: boolean; id: string }) => g.isTokenRedeemed);
            for (const g of present as { id: string }[]) seenGuestIdsRef.current.add(g.id);
            setCheckedInCount(seenGuestIdsRef.current.size);
          }
        })
        .catch(() => {});

    seenGuestIdsRef.current = new Set();
    syncPresence();

    const sseUrl = `/api/sse/checkin?invitationId=${encodeURIComponent(invitationId)}&token=${encodeURIComponent(token)}`;
    const es = new EventSource(sseUrl);
    let streamLost = false;

    es.onopen = () => {
      if (!active) return;
      setConnStatus("LIVE");
      if (streamLost) {
        streamLost = false;
        syncPresence();
      }
    };

    es.onmessage = (event) => {
      if (!active || !event.data) return;
      try {
        const parsed = JSON.parse(event.data) as CheckinArrival;
        if (!parsed?.guestId || parsed.alreadyRedeemed) return;

        if (!seenGuestIdsRef.current.has(parsed.guestId)) {
          seenGuestIdsRef.current.add(parsed.guestId);
          setCheckedInCount((prev) => prev + 1);
        }

        setActiveGuest(parsed);
        setRecentArrivals((prev) => {
          const filtered = prev.filter((item) => item.guestId !== parsed.guestId);
          return [parsed, ...filtered].slice(0, recentCount);
        });

        if (soundEnabled) playWelcomeChime();

        if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
        spotlightTimerRef.current = setTimeout(() => {
          if (active) setActiveGuest(null);
        }, spotlightMs);
      } catch {
        // Payload non-JSON / heartbeat diabaikan
      }
    };

    es.onerror = () => {
      if (!active) return;
      streamLost = true;
      setConnStatus("RECONNECTING");
    };

    return () => {
      active = false;
      es.close();
      if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    };
  }, [invitationId, soundEnabled, playWelcomeChime, preview, spotlightMs, recentCount]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Abaikan jika browser menolak fullscreen
    }
  };

  return (
    <div
      className="min-h-screen bg-[var(--w-bg)] text-stone-100 flex flex-col justify-between relative overflow-hidden select-none"
      style={rootStyle}
    >
      {/* Ambient Radial Highlights & Optional Background Animation */}
      {(bgAnimation !== "none" || arrivalShimmer) && <style>{WELCOME_ANIM_STYLES}</style>}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" data-welcome-anim={bgAnimation}>
        <FeatureVideoBackdrop
          video={spec.backgroundVideo}
          fallbackImageUrl={backdrop}
          fallbackOpacity={spec.backgroundImage?.opacity ?? 0.3}
        />
        <div
          className={`absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full blur-[120px] ${
            bgAnimation === "mist"
              ? "bg-[color-mix(in_oklab,var(--w-glow)_18%,transparent)] lux-welcome-mist-a"
              : "bg-[color-mix(in_oklab,var(--w-glow)_10%,transparent)]"
          }`}
        />
        <div
          className={`absolute -bottom-40 right-1/4 w-[520px] h-[520px] rounded-full blur-[140px] ${
            bgAnimation === "mist"
              ? "bg-[color-mix(in_oklab,var(--w-glow-deep)_20%,transparent)] lux-welcome-mist-b"
              : "bg-[color-mix(in_oklab,var(--w-glow-deep)_10%,transparent)]"
          }`}
        />
        {bgAnimation === "gold_dust" && (
          <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
            {GOLD_DUST_PARTICLES.map((p, idx) => (
              <span
                key={idx}
                className="lux-welcome-dust-dot absolute top-0 rounded-full"
                style={
                  {
                    left: `${p.left}%`,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    background: "radial-gradient(circle, var(--w-accent) 0%, color-mix(in oklab, var(--w-glow) 60%, transparent) 60%, transparent 100%)",
                    boxShadow: "0 0 8px color-mix(in oklab, var(--w-accent) 65%, transparent)",
                    animationDuration: `${p.dur}s`,
                    animationDelay: `${p.delay}s`,
                    "--dust-drift": `${p.drift}px`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* Header */}
      <header
        className={`relative z-10 px-6 sm:px-10 py-5 flex items-center justify-between ${
          isMinimalCinema
            ? "bg-transparent border-b border-transparent"
            : "border-b border-[color-mix(in_oklab,var(--w-border)_80%,transparent)] bg-[color-mix(in_oklab,var(--w-bg)_70%,transparent)] backdrop-blur-md"
        }`}
      >
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" showName brandName={platformName || "Layar Sapa"} />
        </div>

        <div className="hidden md:flex items-center gap-3 text-xs uppercase tracking-[0.25em] text-[color-mix(in_oklab,var(--w-accent)_90%,transparent)] font-semibold">
          {texts.headerLabel && <span>{texts.headerLabel}</span>}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--w-panel)] border border-[var(--w-border)] text-xs font-medium">
            <span
              className={`w-2 h-2 rounded-full ${
                connStatus === "LIVE"
                  ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]"
                  : connStatus === "CONNECTING"
                    ? "bg-amber-400 animate-pulse"
                    : "bg-rose-400 animate-pulse"
              }`}
            />
            <span className="text-stone-300">
              {connStatus === "LIVE" ? "Live Sync" : connStatus === "CONNECTING" ? "Menghubungkan..." : "Menyambung Ulang"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            title={soundEnabled ? "Matikan Nada Sapa" : "Aktifkan Nada Sapa"}
            aria-label={soundEnabled ? "Matikan Nada Sapa" : "Aktifkan Nada Sapa"}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
              soundEnabled
                ? "bg-[color-mix(in_oklab,var(--w-glow)_20%,transparent)] border-[color-mix(in_oklab,var(--w-glow)_40%,transparent)] text-[var(--w-accent)]"
                : "bg-[var(--w-panel)] border-[var(--w-border)] text-stone-400 hover:text-white"
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {soundEnabled ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
              )}
            </svg>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh TV"}
            aria-label={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh TV"}
            className="w-9 h-9 rounded-xl bg-[var(--w-panel)] border border-[var(--w-border)] text-stone-300 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0 0l-5-5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => onLockRef.current?.()}
            title="Kunci Layar Sapa"
            aria-label="Kunci Layar Sapa"
            className="w-9 h-9 rounded-xl bg-[var(--w-panel)] border border-[var(--w-border)] text-[var(--w-accent)] hover:bg-[var(--w-border)] flex items-center justify-center transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </button>
        </div>
      </header>

      {/* Center Stage */}
      <main
        data-welcome-structure={structure}
        className={`relative z-10 flex-1 flex ${stageVerticalClass} justify-center px-6 py-10`}
      >
        {structure === "split_editorial" ? (
          <div
            className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            style={stageOffsetStyle}
          >
            <div className={`lg:col-span-5 ${stageTextAlignClass} space-y-5`}>
              {clientInitials && (
                <div
                  className={`w-20 h-20 rounded-full bg-[var(--w-panel-fill)] border border-[color-mix(in_oklab,var(--w-glow)_30%,transparent)] flex items-center justify-center font-serif text-2xl text-[var(--w-accent)] shadow-lg ${
                    layout.textAlign === "left" ? "mr-auto" : layout.textAlign === "right" ? "ml-auto" : "mx-auto"
                  }`}
                >
                  {clientInitials}
                </div>
              )}
              {texts.idleGreeting && (
                <p className="text-xs uppercase tracking-[0.3em] text-[color-mix(in_oklab,var(--w-accent)_85%,transparent)] font-semibold">
                  {texts.idleGreeting}
                </p>
              )}
              <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[var(--w-heading)] tracking-tight leading-tight" style={headingFont}>
                <span style={headingScaleStyle}>{clientNames || "Tamu Undangan"}</span>
              </h1>
              {texts.idleInstruction && (
                <p className="text-sm text-stone-400 leading-relaxed">
                  {texts.idleInstruction}
                </p>
              )}
              {(behavior.showCounter || behavior.showClock) && (
                <div className={`pt-2 flex flex-wrap items-center ${stageJustifyClass} gap-3`}>
                  {behavior.showCounter && (
                    <div className="px-5 py-3.5 rounded-2xl bg-[var(--w-panel-fill)] border border-[var(--w-border)] min-w-[140px]">
                      <div className="text-2xl font-bold text-[var(--w-heading)]">{checkedInCount}</div>
                      <div className="text-[11px] uppercase tracking-wider text-stone-400 mt-0.5">
                        Tamu Hadir {totalGuestsCount > 0 ? `/ ${totalGuestsCount}` : ""}
                      </div>
                    </div>
                  )}
                  {behavior.showClock && (
                    <div className="px-5 py-3.5 rounded-2xl bg-[var(--w-panel-fill)] border border-[var(--w-border)] min-w-[140px]">
                      <div className="text-2xl font-mono font-bold text-[var(--w-accent)]">{currentTime || "--:--:--"}</div>
                      <div className="text-[11px] uppercase tracking-wider text-stone-400 mt-0.5">Waktu Lokal</div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              {activeGuest ? (
                <div
                  key={activeGuest.guestId}
                  data-arrival-shimmer={arrivalShimmer ? "on" : "off"}
                  className={`relative overflow-hidden w-full rounded-3xl bg-gradient-to-b from-[var(--w-panel-fill)] to-[var(--w-panel-fill-deep)] border border-[color-mix(in_oklab,var(--w-glow)_40%,transparent)] shadow-[0_0_80px_color-mix(in_srgb,var(--w-glow)_12%,transparent)] px-8 py-10 sm:p-12 ${stageTextAlignClass} backdrop-blur-md transition-all duration-300`}
                >
                  {arrivalShimmer && (
                    <div
                      aria-hidden="true"
                      className="lux-welcome-shimmer-bar pointer-events-none absolute inset-y-0 left-0 w-1/3"
                      style={{
                        background: "linear-gradient(90deg, transparent 0%, color-mix(in oklab, var(--w-accent) 22%, transparent) 50%, transparent 100%)",
                      }}
                    />
                  )}
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[color-mix(in_oklab,var(--w-glow)_15%,transparent)] border border-[color-mix(in_oklab,var(--w-glow)_30%,transparent)] text-[var(--w-accent)] text-xs font-bold uppercase tracking-[0.2em] mb-5">
                    <span>{texts.spotlightLabel}</span>
                  </div>
                  <h2 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold text-[var(--w-heading)] tracking-tight leading-tight mb-5" style={headingFont}>
                    <span style={headingScaleStyle}>{activeGuest.name}</span>
                  </h2>
                  <div className={`flex flex-wrap items-center ${stageJustifyClass} gap-3 mb-7`}>
                    <span className="px-4 py-1.5 rounded-full bg-[var(--w-border)] border border-stone-700 text-[var(--w-accent)] text-xs font-bold uppercase tracking-widest">
                      {activeGuest.category || "TAMU"}
                    </span>
                    {activeGuest.sessionInfo && (
                      <span className="px-4 py-1.5 rounded-full bg-[var(--w-border)] border border-stone-700 text-stone-300 text-xs font-medium">
                        {activeGuest.sessionInfo}
                      </span>
                    )}
                  </div>
                  <div className="inline-flex flex-col items-center px-8 py-4 rounded-2xl bg-[color-mix(in_oklab,var(--w-bg)_80%,transparent)] border border-[var(--w-border)]">
                    {texts.seatLabel && (
                      <span className="text-[11px] uppercase tracking-[0.2em] text-stone-400 font-semibold mb-1">
                        {texts.seatLabel}
                      </span>
                    )}
                    <span className="text-2xl sm:text-3xl font-bold text-[var(--w-accent)]">
                      {tableLabel(activeGuest.tableNumber)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className={`w-full rounded-3xl bg-[var(--w-panel-fill)] border border-[var(--w-border)] backdrop-blur-md px-8 py-12 ${stageTextAlignClass} space-y-3`}>
                  <p className="text-xs uppercase tracking-[0.25em] text-[var(--w-accent)] font-semibold">
                    {texts.spotlightLabel}
                  </p>
                  <p className="text-xl sm:text-2xl font-serif text-[var(--w-heading)]" style={headingFont}>
                    Silakan pindai QR tiket undangan di meja resepsionis
                  </p>
                  <p className="text-xs text-stone-400">
                    Nama tamu &amp; nomor meja akan otomatis tampil di layar ini saat check-in.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : activeGuest ? (
          <div
            key={activeGuest.guestId}
            data-arrival-shimmer={arrivalShimmer ? "on" : "off"}
            style={stageOffsetStyle}
            className={`relative overflow-hidden w-full max-w-4xl rounded-3xl ${
              isMinimalCinema
                ? "bg-[var(--w-panel-fill)] backdrop-blur-md border border-[color-mix(in_oklab,var(--w-glow)_28%,transparent)]"
                : "bg-gradient-to-b from-[var(--w-panel-fill)] to-[var(--w-panel-fill-deep)] border border-[color-mix(in_oklab,var(--w-glow)_40%,transparent)] shadow-[0_0_80px_color-mix(in_srgb,var(--w-glow)_12%,transparent)]"
            } px-8 py-12 sm:p-16 ${stageTextAlignClass} transition-all duration-300`}
          >
            {arrivalShimmer && (
              <div
                aria-hidden="true"
                className="lux-welcome-shimmer-bar pointer-events-none absolute inset-y-0 left-0 w-1/3"
                style={{
                  background: "linear-gradient(90deg, transparent 0%, color-mix(in oklab, var(--w-accent) 22%, transparent) 50%, transparent 100%)",
                }}
              />
            )}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[color-mix(in_oklab,var(--w-glow)_15%,transparent)] border border-[color-mix(in_oklab,var(--w-glow)_30%,transparent)] text-[var(--w-accent)] text-xs font-bold uppercase tracking-[0.2em] mb-6">
              <span>{texts.spotlightLabel}</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-bold text-[var(--w-heading)] tracking-tight leading-tight mb-6" style={headingFont}>
              <span style={headingScaleStyle}>{activeGuest.name}</span>
            </h1>

            <div className={`flex flex-wrap items-center ${stageJustifyClass} gap-3 mb-8`}>
              <span className="px-4 py-1.5 rounded-full bg-[var(--w-border)] border border-stone-700 text-[var(--w-accent)] text-xs font-bold uppercase tracking-widest">
                {activeGuest.category || "TAMU"}
              </span>
              {activeGuest.sessionInfo && (
                <span className="px-4 py-1.5 rounded-full bg-[var(--w-border)] border border-stone-700 text-stone-300 text-xs font-medium">
                  {activeGuest.sessionInfo}
                </span>
              )}
            </div>

            <div className="inline-flex flex-col items-center px-8 py-4 rounded-2xl bg-[color-mix(in_oklab,var(--w-bg)_80%,transparent)] border border-[var(--w-border)]">
              {texts.seatLabel && (
                <span className="text-[11px] uppercase tracking-[0.2em] text-stone-400 font-semibold mb-1">
                  {texts.seatLabel}
                </span>
              )}
              <span className="text-2xl sm:text-3xl font-bold text-[var(--w-accent)]">
                {tableLabel(activeGuest.tableNumber)}
              </span>
            </div>
          </div>
        ) : (
          <div className={`w-full max-w-3xl ${stageTextAlignClass} space-y-6`} style={stageOffsetStyle}>
            {clientInitials && (
              <div
                className={`w-24 h-24 rounded-full bg-[var(--w-panel-fill)] border border-[color-mix(in_oklab,var(--w-glow)_30%,transparent)] flex items-center justify-center font-serif text-3xl text-[var(--w-accent)] shadow-lg ${
                  layout.textAlign === "left" ? "mr-auto" : layout.textAlign === "right" ? "ml-auto" : "mx-auto"
                }`}
              >
                {clientInitials}
              </div>
            )}
            {texts.idleGreeting && (
              <p className="text-xs uppercase tracking-[0.3em] text-[color-mix(in_oklab,var(--w-accent)_80%,transparent)] font-semibold">
                {texts.idleGreeting}
              </p>
            )}
            <h1 className="font-serif text-4xl sm:text-6xl font-bold text-[var(--w-heading)] tracking-tight leading-tight" style={headingFont}>
              <span style={headingScaleStyle}>{clientNames || "Tamu Undangan"}</span>
            </h1>
            {texts.idleInstruction && (
              <p
                className={`text-sm sm:text-base text-stone-400 max-w-lg ${
                  layout.textAlign === "left" ? "mr-auto" : layout.textAlign === "right" ? "ml-auto" : "mx-auto"
                }`}
              >
                {texts.idleInstruction}
              </p>
            )}

            {(behavior.showCounter || behavior.showClock) && (
              <div className={`pt-4 flex flex-wrap items-center ${stageJustifyClass} gap-4`}>
                {behavior.showCounter && (
                  <div className="px-6 py-4 rounded-2xl bg-[var(--w-panel-fill)] border border-[var(--w-border)] min-w-[160px]">
                    <div className="text-3xl font-bold text-[var(--w-heading)]">{checkedInCount}</div>
                    <div className="text-[11px] uppercase tracking-wider text-stone-400 mt-1">
                      Tamu Hadir {totalGuestsCount > 0 ? `/ ${totalGuestsCount}` : ""}
                    </div>
                  </div>
                )}
                {behavior.showClock && (
                  <div className="px-6 py-4 rounded-2xl bg-[var(--w-panel-fill)] border border-[var(--w-border)] min-w-[160px]">
                    <div className="text-3xl font-mono font-bold text-[var(--w-accent)]">{currentTime || "--:--:--"}</div>
                    <div className="text-[11px] uppercase tracking-wider text-stone-400 mt-1">Waktu Lokal</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer Recent Arrivals Ticker */}
      <footer
        className={`relative z-10 px-6 sm:px-10 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 ${
          isMinimalCinema
            ? "bg-transparent border-t border-transparent"
            : "border-t border-[color-mix(in_oklab,var(--w-border)_80%,transparent)] bg-[color-mix(in_oklab,var(--w-bg)_80%,transparent)] backdrop-blur-md"
        }`}
      >
        <div className="flex items-center gap-3 overflow-x-auto max-w-full">
          {behavior.showRecent && (
            <>
              {texts.recentLabel && (
                <span className="text-[11px] uppercase tracking-wider text-stone-500 font-semibold shrink-0">
                  {texts.recentLabel}
                </span>
              )}
              {recentArrivals.length === 0 ? (
                <span className="text-xs text-stone-500">Menunggu tamu pertama check-in...</span>
              ) : (
                recentArrivals.slice(0, recentCount).map((guest) => (
                  <span
                    key={guest.guestId}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--w-panel)] border border-[var(--w-border)] text-xs text-stone-200 shrink-0"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span className="font-semibold">{guest.name}</span>
                    {guest.tableNumber && (
                      <span className="text-stone-400 text-[11px]">({tableLabel(guest.tableNumber)})</span>
                    )}
                  </span>
                ))
              )}
            </>
          )}
        </div>

        <div className="text-xs text-stone-500 shrink-0">
          {checkedInCount} hadir &bull; {clientNames || platformName || "Acara Spesial"}
        </div>
      </footer>
    </div>
  );
}
