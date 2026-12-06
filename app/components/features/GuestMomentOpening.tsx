"use client";

import { useState, useEffect, type CSSProperties } from "react";
import FeatureVideoBackdrop from "@/components/welcomeTemplate/FeatureVideoBackdrop";
import { DEFAULT_OPENING_LAYOUT, isDarkOpeningSpec, type OpeningSpec } from "@/lib/openingTemplate/spec";

/** Foto sampul layar pembuka; tanpa foto (atau gagal dimuat) tampil bidang polos, bukan foto pasangan lain. */
export function MomentCoverImage({ src, alt, className, style }: { src?: string | null; alt: string; className: string; style?: CSSProperties }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) {
    return <div className={`${className} bg-stone-300`} aria-hidden="true" />;
  }
  return <img src={src} alt={alt} className={className} style={style} onError={() => setFailedSrc(src)} />;
}

const GENERIC_FONTS = new Set(["serif", "sans-serif"]);

/** Font judul template; kosong = kelas font bawaan struktur. Font lokal dimuat dari public/fonts/fonts.css. */
function headingFontStyle(spec: OpeningSpec): CSSProperties | undefined {
  if (!spec.headingFont) return undefined;
  return { fontFamily: GENERIC_FONTS.has(spec.headingFont) ? spec.headingFont : `"${spec.headingFont}", serif` };
}

/**
 * Latar halaman: warna template, ditambah gambar latar (cover) yang diredam ke arah warna latar sesuai transparansinya.
 */
function pageBackground(spec: OpeningSpec): CSSProperties {
  const style: CSSProperties = { backgroundColor: spec.colors.background };
  if (spec.backgroundImage && !spec.backgroundVideo) {
    const veil = `color-mix(in srgb, ${spec.colors.background} ${Math.round((1 - spec.backgroundImage.opacity) * 100)}%, transparent)`;
    style.backgroundImage = `linear-gradient(${veil}, ${veil}), url("${spec.backgroundImage.url}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
  }
  return style;
}

/** Filter foto dengan urutan yang sama dengan utilitas filter Tailwind (brightness, contrast, sepia). */
function photoFilter(spec: OpeningSpec, contrast?: number): string | undefined {
  const parts = [
    spec.photo.brightness !== 1 ? `brightness(${spec.photo.brightness})` : "",
    contrast ? `contrast(${contrast})` : "",
    spec.photo.sepia > 0 ? `sepia(${spec.photo.sepia})` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" ") : undefined;
}

export interface GuestMomentOpeningProps {
  coupleName: string;
  coverUrl?: string;
  startTime?: string | null;
  endTime?: string | null;
  isTestMode?: boolean;
  isUploadLocked?: boolean;
  /** Template Layar Pembuka (card_templates kind OPENING), sudah di-resolve server. */
  spec: OpeningSpec;
  backUrl: string;
  galleryUrl: string;
  onStartCamera: () => void;
  currentSessionName?: string | null;
  nextSessionName?: string | null;
  nextSessionStartTime?: string | null;
  eventDateLabel?: string | null;
  isSessionActive?: boolean;
  isAllFinished?: boolean;
  /** Kalimat petunjuk dari klien (`featureSettings.memoriesCardInstruction`); menggantikan teks petunjuk template bila diisi. */
  helperText?: string | null;
  /** Tinggi bingkai pratinjau (dasbor/admin); di halaman tamu tingginya setinggi layar. */
  previewHeight?: number;
}

export default function GuestMomentOpening({
  coupleName,
  coverUrl,
  startTime,
  endTime,
  isTestMode = false,
  isUploadLocked = false,
  spec,
  backUrl,
  galleryUrl,
  onStartCamera,
  currentSessionName = null,
  nextSessionName = null,
  nextSessionStartTime = null,
  eventDateLabel = null,
  isSessionActive = true,
  isAllFinished = false,
  helperText = null,
  previewHeight,
}: GuestMomentOpeningProps) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isPast: boolean;
  } | null>(null);
  const [clientNowMs, setClientNowMs] = useState<number | null>(null);
  const { colors, photo } = spec;
  const layout = spec.layout ?? DEFAULT_OPENING_LAYOUT;
  const texts = helperText?.trim() ? { ...spec.texts, helper: helperText.trim() } : spec.texts;
  const frameHeight: CSSProperties | undefined = previewHeight ? { minHeight: previewHeight } : undefined;
  const headingFont = headingFontStyle(spec);
  const headingScaleStyle: CSSProperties | undefined =
    layout.headingScale !== 1 ? { fontSize: `${layout.headingScale}em` } : undefined;
  const mainVerticalClass =
    layout.verticalAlign === "top" ? "mb-auto pt-3" : layout.verticalAlign === "bottom" ? "mt-auto pb-3" : "my-auto";
  const textAlignClass =
    layout.textAlign === "left" ? "text-left" : layout.textAlign === "right" ? "text-right" : "text-center";
  const flexAlignClass =
    layout.textAlign === "left" ? "items-start" : layout.textAlign === "right" ? "items-end" : "items-center";
  const mainOffsetStyle: CSSProperties | undefined =
    layout.offsetY !== 0 ? { transform: `translateY(${layout.offsetY}px)` } : undefined;
  const photoWidthStyle: CSSProperties =
    layout.photoWidthPct < 100 ? { width: `${layout.photoWidthPct}%` } : { width: "100%" };
  const buttonStyle: CSSProperties = { backgroundColor: colors.button, color: colors.buttonText };

  // Font judul lokal harus dimuat; halaman kamera tidak memuat public/fonts/fonts.css secara bawaan.
  useEffect(() => {
    if (!spec.headingFont || GENERIC_FONTS.has(spec.headingFont)) return;
    if (document.querySelector('link[href^="/fonts/fonts.css"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/fonts/fonts.css";
    document.head.appendChild(link);
  }, [spec.headingFont]);

  const parsedStartTime = startTime ? new Date(startTime) : null;
  const parsedEndTime = endTime ? new Date(endTime) : null;
  const targetCountdownIso = nextSessionStartTime || startTime;

  // Real-time clock & countdown timer di client saja agar SSR dan initial hydration identik di semua zona waktu
  useEffect(() => {
    setClientNowMs(Date.now());
    if (!targetCountdownIso) {
      setTimeLeft(null);
      return;
    }
    const targetDate = new Date(targetCountdownIso);
    if (isNaN(targetDate.getTime())) {
      setTimeLeft(null);
      return;
    }

    const calculateTime = () => {
      const nowMs = Date.now();
      setClientNowMs(nowMs);
      const targetMs = targetDate.getTime();
      const diff = targetMs - nowMs;

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true });
      } else {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ days, hours, minutes, seconds, isPast: false });
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [targetCountdownIso]);

  const isFinished = Boolean(
    isUploadLocked ||
      isAllFinished ||
      (!isTestMode && clientNowMs !== null && parsedEndTime && clientNowMs > parsedEndTime.getTime() + 15 * 60 * 1000 && !nextSessionStartTime)
  );
  const isActive = Boolean(!isFinished && (isSessionActive || isTestMode));
  const isPending = Boolean(
    !isFinished &&
      !isActive &&
      (nextSessionStartTime || (clientNowMs !== null && parsedStartTime && clientNowMs < parsedStartTime.getTime()))
  );

  // Format Retro Date Stamp: "02  09  '26" (deterministik lintas zona waktu server/client agar bebas hydration mismatch)
  const getRetroDateStamp = () => {
    if (eventDateLabel) {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(eventDateLabel.trim());
      if (m) return `${m[3]}  ${m[2]}  '${m[1].slice(-2)}`;
    }
    const targetDate =
      parsedStartTime && !isNaN(parsedStartTime.getTime())
        ? parsedStartTime
        : clientNowMs !== null
          ? new Date(clientNowMs)
          : null;
    if (!targetDate) return "--  --  '--";
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    }).formatToParts(targetDate);
    const day = parts.find((p) => p.type === "day")?.value ?? "--";
    const month = parts.find((p) => p.type === "month")?.value ?? "--";
    const yearShort = parts.find((p) => p.type === "year")?.value ?? "--";
    return `${day}  ${month}  '${yearShort}`;
  };

  // Struktur "full_bleed": foto penuh layar dengan lapisan gelap (template bawaan Cinematic).
  if (spec.structure === "full_bleed") {
    return (
      <div className="relative min-h-screen flex flex-col justify-between items-center px-4 sm:px-6 py-6 sm:py-10 select-none overflow-x-hidden text-white" style={frameHeight}>
        {/* Background Fullscreen Image / Loop Video with Overlay */}
        <div className="fixed inset-0 z-0">
          {spec.backgroundVideo ? (
            <div className="absolute inset-0" style={{ filter: photoFilter(spec) }}>
              <FeatureVideoBackdrop
                video={spec.backgroundVideo}
                fallbackImageUrl={coverUrl ?? null}
                fallbackOpacity={1}
              />
            </div>
          ) : (
            <MomentCoverImage
              src={coverUrl}
              alt={coupleName}
              className="w-full h-full object-cover object-center"
              style={{ filter: photoFilter(spec) }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-stone-950/70" />
        </div>

        {/* Top Bar Minimalis */}
        <header className="relative z-10 w-full max-w-sm flex items-center justify-between py-2 text-stone-300 text-xs">
          <a
            href={backUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md text-stone-200 border border-white/10 font-medium transition cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span>Undangan</span>
          </a>

          <a
            href={galleryUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md text-stone-200 border border-white/10 font-medium transition cursor-pointer"
          >
            <span>Galeri Tamu</span>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </a>
        </header>

        {/* Main Center Floating Card */}
        <main
          data-opening-structure="full_bleed"
          className={`relative z-10 w-full max-w-sm ${mainVerticalClass} py-6 flex flex-col ${flexAlignClass} ${textAlignClass} space-y-4`}
          style={mainOffsetStyle}
        >

          <div className="space-y-1 w-full">
            {texts.eyebrow && (
              <span className="text-[10px] font-mono tracking-[0.3em] uppercase font-bold" style={{ color: colors.accent }}>
                {texts.eyebrow}
              </span>
            )}
            <h1 className="text-3xl sm:text-4xl font-serif font-bold drop-shadow-md" style={{ color: colors.heading, ...headingFont }}>
              <span style={headingScaleStyle}>{coupleName}</span>
            </h1>
            {texts.subtitle && (
              <p className="text-sm" style={{ color: colors.subtitle }}>
                {texts.subtitle}
              </p>
            )}
            <p className="text-xs font-mono tracking-[0.25em] pt-1" style={{ color: colors.subtitle }}>
              {getRetroDateStamp()}
            </p>
          </div>

          {/* Action Box */}
          <div className="w-full pt-4">
            {isFinished && (
              <div className="bg-stone-900/80 backdrop-blur-xl border border-white/15 rounded-3xl p-5 text-center space-y-3 shadow-2xl">
                <span className="text-xs font-bold text-stone-300 block uppercase tracking-wider">
                  Sesi Foto Tamu Telah Berakhir
                </span>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  Seluruh momen kebersamaan telah terkumpul di galeri kenangan digital.
                </p>
                <a
                  href={galleryUrl}
                  className="block w-full py-3 hover:opacity-90 font-bold text-xs rounded-full shadow-lg transition"
                  style={buttonStyle}
                >
                  Lihat Semua Foto di Galeri
                </a>
              </div>
            )}

            {isPending && (
              <div className="w-full bg-stone-900/90 backdrop-blur-xl border border-white/20 rounded-full px-4 py-2.5 flex items-center justify-between shadow-2xl">
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300 truncate">
                      {nextSessionName ? `Sesi ${nextSessionName}` : "Kamera Belum Dibuka"}
                    </p>
                    {timeLeft && !timeLeft.isPast && (
                      <p className="text-xs font-mono font-bold text-white tracking-wider">
                        {timeLeft.days > 0 ? `${timeLeft.days}d ` : ""}
                        {String(timeLeft.hours).padStart(2, "0")}:{String(timeLeft.minutes).padStart(2, "0")}:{String(timeLeft.seconds).padStart(2, "0")}
                      </p>
                    )}
                  </div>
                </div>
                {isTestMode ? (
                  <button
                    type="button"
                    onClick={onStartCamera}
                    className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 active:scale-95 text-stone-950 font-bold text-[11px] rounded-full transition shrink-0 cursor-pointer shadow"
                  >
                    Simulasi
                  </button>
                ) : (
                  <a
                    href={backUrl}
                    className="px-3 py-1 bg-white/10 hover:bg-white/20 text-stone-200 font-medium text-[11px] rounded-full transition shrink-0"
                  >
                    Undangan
                  </a>
                )}
              </div>
            )}

            {isActive && (
              <div className="space-y-3">
                {currentSessionName && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 backdrop-blur-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Sesi Aktif: {currentSessionName}
                  </div>
                )}
                <button
                  type="button"
                  onClick={onStartCamera}
                  className="w-full py-4 hover:opacity-90 font-bold text-sm rounded-full shadow-2xl transition-transform active:scale-[0.98] flex items-center justify-center gap-2 group cursor-pointer"
                  style={buttonStyle}
                >
                  <span>{texts.button}</span>
                </button>
                {texts.helper && (
                  <p className="text-[11px] text-stone-300">
                    {texts.helper}
                  </p>
                )}
              </div>
            )}
          </div>
        </main>

        <footer className="relative z-10 w-full max-w-sm text-center py-2">
          {texts.footer && (
            <span className="text-[10px] font-serif tracking-widest text-stone-400 uppercase">
              {texts.footer}
            </span>
          )}
        </footer>
      </div>
    );
  }

  // Struktur "polaroid": foto dalam bingkai polaroid miring (template bawaan Polaroid).
  if (spec.structure === "polaroid") {
    return (
      <div className="relative min-h-screen text-stone-900 flex flex-col justify-between items-center px-4 sm:px-6 py-6 sm:py-10 select-none overflow-x-hidden" style={{ ...pageBackground(spec), ...frameHeight }}>
        {spec.backgroundVideo && (
          <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
            <FeatureVideoBackdrop
              video={spec.backgroundVideo}
              fallbackImageUrl={spec.backgroundImage?.url ?? null}
              fallbackOpacity={spec.backgroundImage?.opacity ?? 0.35}
            />
          </div>
        )}
        {/* Top Bar Minimalis */}
        <header className="relative z-10 w-full max-w-sm flex items-center justify-between py-2 text-stone-600 text-xs">
          <a
            href={backUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-300/60 hover:bg-stone-300 text-stone-800 font-medium transition cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span>Undangan</span>
          </a>

          <a
            href={galleryUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-300/60 hover:bg-stone-300 text-stone-800 font-medium transition cursor-pointer"
          >
            <span>Galeri Tamu</span>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </a>
        </header>

        {/* Polaroid Card */}
        <main
          data-opening-structure="polaroid"
          className={`relative z-10 w-full max-w-sm ${mainVerticalClass} py-4 flex flex-col items-center`}
          style={mainOffsetStyle}
        >
          <div
            className="p-4 pb-6 rounded-2xl shadow-2xl border border-stone-300/80 rotate-[var(--op-tilt)] hover:rotate-0 transition-transform duration-300"
            style={{ backgroundColor: colors.surface, "--op-tilt": `${photo.tilt}deg`, ...photoWidthStyle } as CSSProperties}
          >
            {/* Foto Polaroid */}
            <div
              className="relative w-full overflow-hidden bg-stone-100 shadow-inner"
              style={{ aspectRatio: photo.aspect, borderRadius: `${photo.radius}px` }}
            >
              <MomentCoverImage
                src={coverUrl}
                alt={coupleName}
                className="w-full h-full object-cover object-center"
                style={{ filter: photoFilter(spec, 1.05) }}
              />
              {/* Retro Film Date Stamp di sudut foto */}
              <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/60 rounded font-mono text-[9px] font-bold tracking-wider" style={{ color: colors.accent }}>
                {getRetroDateStamp()}
              </div>
            </div>

            {/* Label Polaroid Tulisan Bawah */}
            <div className={`pt-4 ${textAlignClass} space-y-1`}>
              {texts.eyebrow && (
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold" style={{ color: colors.accent }}>
                  {texts.eyebrow}
                </p>
              )}
              <h2 className="text-xl font-serif font-bold tracking-wide" style={{ color: colors.heading, ...headingFont }}>
                <span style={headingScaleStyle}>{coupleName}</span>
              </h2>
              {texts.subtitle && (
                <p className="text-[10px] font-mono uppercase tracking-[0.2em]" style={{ color: colors.subtitle }}>
                  {texts.subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Action Button */}
          <div className="w-full pt-6">
            {isFinished && (
              <div className="bg-stone-200/80 border border-stone-300 rounded-2xl p-4 text-center space-y-2">
                <span className="text-xs font-bold text-stone-800 block">Sesi Foto Tamu Telah Berakhir</span>
                <p className="text-[11px] text-stone-600">
                  Seluruh momen kebersamaan telah terkumpul di galeri kenangan digital.
                </p>
                <a
                  href={galleryUrl}
                  className="inline-block w-full py-2.5 hover:opacity-90 font-medium text-xs rounded-full shadow transition"
                  style={buttonStyle}
                >
                  Lihat Semua Foto di Galeri
                </a>
              </div>
            )}

            {isPending && (
              <div className="w-full bg-stone-900/90 backdrop-blur-md text-white rounded-full px-4 py-2.5 flex items-center justify-between shadow-xl">
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300 truncate">
                      {nextSessionName ? `Sesi ${nextSessionName}` : "Kamera Belum Dibuka"}
                    </p>
                    {timeLeft && !timeLeft.isPast && (
                      <p className="text-xs font-mono font-bold text-white tracking-wider">
                        {timeLeft.days > 0 ? `${timeLeft.days}d ` : ""}
                        {String(timeLeft.hours).padStart(2, "0")}:{String(timeLeft.minutes).padStart(2, "0")}:{String(timeLeft.seconds).padStart(2, "0")}
                      </p>
                    )}
                  </div>
                </div>
                {isTestMode ? (
                  <button
                    type="button"
                    onClick={onStartCamera}
                    className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 active:scale-95 text-stone-950 font-bold text-[11px] rounded-full transition shrink-0 cursor-pointer shadow"
                  >
                    Simulasi
                  </button>
                ) : (
                  <a
                    href={backUrl}
                    className="px-3 py-1 bg-white/10 hover:bg-white/20 text-stone-200 font-medium text-[11px] rounded-full transition shrink-0"
                  >
                    Undangan
                  </a>
                )}
              </div>
            )}

            {isActive && (
              <div className="space-y-2">
                {currentSessionName && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-stone-300/80 border border-stone-400/50 text-stone-800 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    Sesi Aktif: {currentSessionName}
                  </div>
                )}
                <button
                  type="button"
                  onClick={onStartCamera}
                  className="w-full py-4 hover:opacity-90 active:scale-[0.98] font-bold text-sm rounded-full shadow-xl transition-all flex items-center justify-center gap-2 group cursor-pointer"
                  style={buttonStyle}
                >
                  <span>{texts.button}</span>
                </button>
                {texts.helper && (
                  <p className="text-[11px] text-stone-500 text-center pt-1">
                    {texts.helper}
                  </p>
                )}
              </div>
            )}
          </div>
        </main>

        <footer className="relative z-10 w-full max-w-sm text-center py-2">
          {texts.footer && (
            <span className="text-[10px] font-mono tracking-widest text-stone-500 uppercase">
              {texts.footer}
            </span>
          )}
        </footer>
      </div>
    );
  }

  // Struktur "arch_window" (jendela lengkung mewah) & "typographic_poster" (poster tipografi tanpa kotak foto).
  if (spec.structure === "arch_window" || spec.structure === "typographic_poster") {
    const isDarkCanvas = isDarkOpeningSpec(spec);
    const navPillClass = isDarkCanvas
      ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md text-stone-200 border border-white/10 font-medium transition cursor-pointer"
      : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-200/70 hover:bg-stone-300/80 text-stone-800 border border-stone-300/60 font-medium transition cursor-pointer";
    return (
      <div
        className="relative min-h-screen flex flex-col justify-between items-center px-4 sm:px-6 py-6 sm:py-10 select-none overflow-x-hidden"
        style={{ ...pageBackground(spec), ...frameHeight }}
      >
        {spec.backgroundVideo && (
          <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
            <FeatureVideoBackdrop
              video={spec.backgroundVideo}
              fallbackImageUrl={spec.backgroundImage?.url ?? coverUrl ?? null}
              fallbackOpacity={spec.backgroundImage?.opacity ?? 0.35}
            />
          </div>
        )}

        <header className="relative z-10 w-full max-w-sm flex items-center justify-between py-2 text-xs">
          <a href={backUrl} className={navPillClass}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span>Undangan</span>
          </a>
          <a href={galleryUrl} className={navPillClass}>
            <span>Galeri Tamu</span>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </a>
        </header>

        <main
          data-opening-structure={spec.structure}
          className={`relative z-10 w-full max-w-sm ${mainVerticalClass} py-4 flex flex-col ${flexAlignClass} ${textAlignClass} space-y-5`}
          style={mainOffsetStyle}
        >
          {spec.structure === "arch_window" && (
            <div
              className="mx-auto p-2 shadow-xl border"
              style={{
                ...photoWidthStyle,
                backgroundColor: colors.surface,
                borderColor: `color-mix(in srgb, ${colors.accent} 35%, transparent)`,
                borderRadius: `999px 999px ${Math.max(8, photo.radius)}px ${Math.max(8, photo.radius)}px`,
                rotate: photo.tilt ? `${photo.tilt}deg` : undefined,
              }}
            >
              <div
                className="relative w-full overflow-hidden"
                style={{
                  aspectRatio: photo.aspect,
                  borderRadius: `999px 999px ${Math.max(4, photo.radius - 4)}px ${Math.max(4, photo.radius - 4)}px`,
                }}
              >
                <MomentCoverImage
                  src={coverUrl}
                  alt={coupleName}
                  className="w-full h-full object-cover object-center"
                  style={{ filter: photoFilter(spec) }}
                />
              </div>
            </div>
          )}

          <div className="w-full space-y-2 px-1">
            {texts.eyebrow && (
              <p className="text-[10px] font-mono uppercase tracking-[0.3em] font-bold" style={{ color: colors.accent }}>
                {texts.eyebrow}
              </p>
            )}
            <h1
              className={`${spec.structure === "typographic_poster" ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"} font-serif font-bold tracking-tight leading-tight`}
              style={{ color: colors.heading, ...headingFont }}
            >
              <span style={headingScaleStyle}>{coupleName}</span>
            </h1>
            {spec.structure === "typographic_poster" && (
              <div
                aria-hidden="true"
                className={`h-px w-16 ${layout.textAlign === "left" ? "mr-auto" : layout.textAlign === "right" ? "ml-auto" : "mx-auto"}`}
                style={{ backgroundColor: `color-mix(in srgb, ${colors.accent} 55%, transparent)` }}
              />
            )}
            {texts.subtitle && (
              <p className="text-sm leading-relaxed" style={{ color: colors.subtitle }}>
                {texts.subtitle}
              </p>
            )}
            <div className="pt-1">
              <span
                className="inline-block px-3 py-1 rounded-md font-mono text-xs font-bold tracking-[0.25em]"
                style={{
                  color: colors.accent,
                  backgroundColor: `color-mix(in srgb, ${colors.surface} 65%, transparent)`,
                }}
              >
                {getRetroDateStamp()}
              </span>
            </div>
          </div>

          <div className="w-full pt-2 flex flex-col items-center space-y-3">
            {isFinished && (
              <div
                className="w-full rounded-2xl p-4 text-center space-y-2 border shadow-sm"
                style={{
                  backgroundColor: `color-mix(in srgb, ${colors.surface} 90%, transparent)`,
                  borderColor: `color-mix(in srgb, ${colors.accent} 25%, transparent)`,
                }}
              >
                <span className="text-xs font-bold block" style={{ color: colors.heading }}>
                  Sesi Foto Tamu Telah Berakhir
                </span>
                <p className="text-[11px] leading-relaxed" style={{ color: colors.subtitle }}>
                  Seluruh momen kebersamaan telah terkumpul di galeri kenangan digital.
                </p>
                <a
                  href={galleryUrl}
                  className="inline-block w-full py-3 hover:opacity-90 font-bold text-xs rounded-full shadow transition"
                  style={buttonStyle}
                >
                  Lihat Semua Foto di Galeri
                </a>
              </div>
            )}

            {isPending && (
              <div className="w-full bg-stone-900/90 backdrop-blur-md text-white rounded-full px-4 py-2.5 flex items-center justify-between shadow-lg">
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300 truncate">
                      {nextSessionName ? `Sesi ${nextSessionName}` : "Kamera Belum Dibuka"}
                    </p>
                    {timeLeft && !timeLeft.isPast && (
                      <p className="text-xs font-mono font-bold text-stone-200 tracking-wider">
                        {timeLeft.days > 0 ? `${timeLeft.days}d ` : ""}
                        {String(timeLeft.hours).padStart(2, "0")}:{String(timeLeft.minutes).padStart(2, "0")}:{String(timeLeft.seconds).padStart(2, "0")}
                      </p>
                    )}
                  </div>
                </div>
                {isTestMode ? (
                  <button
                    type="button"
                    onClick={onStartCamera}
                    className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 active:scale-95 text-stone-950 font-bold text-[11px] rounded-full transition shrink-0 cursor-pointer shadow"
                  >
                    Simulasi
                  </button>
                ) : (
                  <a
                    href={backUrl}
                    className="px-3 py-1 bg-white/15 hover:bg-white/25 text-stone-200 font-medium text-[11px] rounded-full transition shrink-0"
                  >
                    Undangan
                  </a>
                )}
              </div>
            )}

            {isActive && (
              <>
                {currentSessionName && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: colors.heading }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Sesi Aktif: {currentSessionName}
                  </div>
                )}
                <button
                  type="button"
                  onClick={onStartCamera}
                  className="w-full py-4 hover:opacity-90 active:scale-[0.98] font-bold text-sm rounded-full shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                  style={buttonStyle}
                >
                  <span>{texts.button}</span>
                </button>
                {texts.helper && (
                  <p className="text-[11px] text-center" style={{ color: colors.subtitle }}>
                    {texts.helper}
                  </p>
                )}
              </>
            )}
          </div>
        </main>

        <footer className="relative z-10 w-full max-w-sm text-center py-2">
          {texts.footer && (
            <span className="text-[10px] font-serif tracking-widest uppercase" style={{ color: colors.subtitle }}>
              {texts.footer}
            </span>
          )}
        </footer>
      </div>
    );
  }

  // Struktur "photo_card": foto besar membulat dan judul di bawahnya (template bawaan Editorial).
  const [footerLead, ...footerRest] = texts.footer.split("·");
  return (
    <div
      className="relative min-h-screen flex flex-col justify-between items-center px-4 sm:px-6 py-6 sm:py-10 select-none overflow-x-hidden"
      style={{
        ...pageBackground(spec),
        ...frameHeight,
        color: "var(--text-primary, #2d2824)",
        fontFamily: "var(--font-sans, system-ui, -apple-system, sans-serif)",
      }}
    >
      {spec.backgroundVideo && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <FeatureVideoBackdrop
            video={spec.backgroundVideo}
            fallbackImageUrl={spec.backgroundImage?.url ?? null}
            fallbackOpacity={spec.backgroundImage?.opacity ?? 0.35}
          />
        </div>
      )}
      {/* Top Bar Minimalis */}
      <header className="relative z-10 w-full max-w-sm flex items-center justify-between py-1 text-stone-400 text-xs">
        <a
          href={backUrl}
          className="inline-flex items-center gap-1 text-stone-500 hover:text-stone-900 transition text-xs font-medium"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span>Undangan</span>
        </a>

        <a
          href={galleryUrl}
          className="inline-flex items-center gap-1 text-stone-500 hover:text-stone-900 transition text-xs font-medium"
        >
          <span>Galeri Tamu</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </a>
      </header>

      {/* Main Content Showcase */}
      <main
        data-opening-structure="photo_card"
        className={`relative z-10 w-full max-w-sm flex flex-col ${flexAlignClass} ${mainVerticalClass} py-2 space-y-5`}
        style={mainOffsetStyle}
      >
        {/* Foto Mempelai Murni (Tanpa Frame Card / Tanpa Border Putih) */}
        <div
          className="relative mx-auto overflow-hidden shadow-md"
          style={{ ...photoWidthStyle, aspectRatio: photo.aspect, borderRadius: `${photo.radius}px`, rotate: photo.tilt ? `${photo.tilt}deg` : undefined }}
        >
          <MomentCoverImage src={coverUrl} alt={coupleName} className="w-full h-full object-cover object-center" style={{ filter: photoFilter(spec) }} />
        </div>

        {/* Typographic Header & Retro Date */}
        <div className={`w-full ${textAlignClass} space-y-1.5 px-2`}>
          {texts.eyebrow && (
            <p className="text-[10px] font-mono uppercase tracking-[0.3em] font-bold" style={{ color: colors.accent }}>
              {texts.eyebrow}
            </p>
          )}
          <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight leading-tight" style={{ color: colors.heading, ...headingFont }}>
            <span style={headingScaleStyle}>{coupleName}</span>
            {texts.subtitle && (
              <span className="block text-base sm:text-lg font-normal font-sans mt-0.5" style={{ color: colors.subtitle }}>
                {texts.subtitle}
              </span>
            )}
          </h1>

          {/* Retro Analog Date Stamp */}
          <div className={`pt-1.5 flex items-center ${layout.textAlign === "left" ? "justify-start" : layout.textAlign === "right" ? "justify-end" : "justify-center"} gap-2`}>
            <span className="inline-block px-3 py-1 bg-stone-200/70 rounded-md font-mono text-xs font-bold tracking-[0.25em]" style={{ color: colors.accent }}>
              {getRetroDateStamp()}
            </span>
          </div>
        </div>

        {/* Interactive Action Area */}
        <div className="w-full pt-2 flex flex-col items-center space-y-3">
          {/* Kondisi 1: Acara Selesai / Dikunci */}
          {isFinished && (
            <div className="w-full bg-stone-100 border border-stone-200 rounded-2xl p-4 text-center space-y-2">
              <span className="text-xs font-bold text-stone-800 block">Sesi Foto Tamu Telah Berakhir</span>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Seluruh momen kebersamaan telah terkumpul di galeri kenangan digital.
              </p>
              <a
                href={galleryUrl}
                className="inline-block w-full py-3 hover:opacity-90 font-medium text-xs rounded-full shadow transition"
                style={buttonStyle}
              >
                Lihat Semua Foto di Galeri
              </a>
            </div>
          )}

          {/* Kondisi 2: Sebelum Acara / Jeda Antar-Sesi */}
          {isPending && (
            <div className="w-full bg-stone-900 text-white rounded-full px-4 py-2.5 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <div className="text-left min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300 truncate">
                    {nextSessionName ? `Sesi ${nextSessionName}` : "Kamera Belum Dibuka"}
                  </p>
                  {timeLeft && !timeLeft.isPast && (
                    <p className="text-xs font-mono font-bold text-stone-200 tracking-wider">
                      {timeLeft.days > 0 ? `${timeLeft.days}d ` : ""}
                      {String(timeLeft.hours).padStart(2, "0")}:{String(timeLeft.minutes).padStart(2, "0")}:{String(timeLeft.seconds).padStart(2, "0")}
                    </p>
                  )}
                </div>
              </div>
              {isTestMode ? (
                <button
                  type="button"
                  onClick={onStartCamera}
                  className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 active:scale-95 text-stone-950 font-bold text-[11px] rounded-full transition shrink-0 cursor-pointer shadow"
                >
                  Simulasi
                </button>
              ) : (
                <a
                  href={backUrl}
                  className="px-3 py-1 bg-white/15 hover:bg-white/25 text-stone-200 font-medium text-[11px] rounded-full transition shrink-0"
                >
                  Undangan
                </a>
              )}
            </div>
          )}

          {/* Kondisi 3: Acara Aktif & Siap Motret (Hari H) */}
          {isActive && (
            <>
              {currentSessionName && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-stone-200 border border-stone-300 text-stone-800 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Sesi Aktif: {currentSessionName}
                </div>
              )}
              <button
                type="button"
                onClick={onStartCamera}
                className="w-full py-4 hover:opacity-90 active:scale-[0.98] font-bold text-sm rounded-full shadow-xl hover:shadow-2xl transition-all duration-200 flex items-center justify-center gap-2 group cursor-pointer"
                style={buttonStyle}
              >
                <span>{texts.button}</span>
              </button>

              {texts.helper && (
                <p className="text-[11px] text-stone-400 text-center">
                  {texts.helper}
                </p>
              )}
            </>
          )}
        </div>
      </main>

      {/* Teks bawah: bagian sebelum "·" tebal, sisanya kecil (mis. "GUEST · Moments"). */}
      <footer className="relative z-10 w-full max-w-sm text-center py-2">
        {texts.footer && (
          <div className="inline-flex items-center gap-1.5 text-stone-400 hover:text-stone-600 transition text-xs font-serif tracking-widest uppercase">
            <span className="font-bold text-stone-600">{footerLead.trim()}</span>
            {footerRest.length > 0 && (
              <span className="text-[9px] tracking-normal font-sans font-medium text-stone-400">· {footerRest.join("·").trim()}</span>
            )}
          </div>
        )}
      </footer>
    </div>
  );
}
