"use client";

import { useEffect, useRef, useState } from "react";
import type { FeatureVideoSpec } from "@/lib/featureVideo";

interface NavigatorConnectionLike {
  saveData?: boolean;
}

/**
 * Latar video pendek tanpa suara dengan loop otomatis bertransisi halus, varian 720p otomatis di ponsel (`<= 768px`),
 * serta lapisan poster frame-0 permanen di bawah `<video>` agar pemuatan awal maupun putaran ulang bebas kedipan hitam.
 * Jatuh bersih ke gambar poster/cadangan saat `prefers-reduced-motion: reduce`, mode Penghemat Data, mode Hemat Daya,
 * atau berkas gagal dimuat.
 */
export default function FeatureVideoBackdrop({
  video,
  fallbackImageUrl,
  fallbackOpacity = 0.3,
  className = "absolute inset-0",
}: {
  video?: FeatureVideoSpec | null;
  fallbackImageUrl?: string | null;
  fallbackOpacity?: number;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [mounted, setMounted] = useState<boolean>(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(false);
  const [suppressVideo, setSuppressVideo] = useState<boolean>(false);
  const [videoFailed, setVideoFailed] = useState<boolean>(false);
  const [videoReady, setVideoReady] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const phoneMq = window.matchMedia("(max-width: 768px)");
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const conn = (navigator as Navigator & { connection?: NavigatorConnectionLike }).connection;
    const saveData = Boolean(conn?.saveData);

    const sync = () => {
      setIsMobileViewport(phoneMq.matches);
      setSuppressVideo(motionMq.matches || saveData);
      setMounted(true);
    };
    sync();

    phoneMq.addEventListener("change", sync);
    motionMq.addEventListener("change", sync);
    return () => {
      phoneMq.removeEventListener("change", sync);
      motionMq.removeEventListener("change", sync);
    };
  }, []);

  const activeSrc =
    mounted && video
      ? isMobileViewport && video.mobileUrl
        ? video.mobileUrl
        : video.url
      : "";

  useEffect(() => {
    setVideoFailed(false);
    setVideoReady(false);
  }, [activeSrc]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !activeSrc || suppressVideo || videoFailed) return;
    let cancelled = false;
    el.muted = true;
    el.defaultMuted = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch((err: unknown) => {
        if (cancelled) return;
        // Pergantian ukuran layar / sumber video membatalkan play() lama dengan AbortError; itu bukan kegagalan video.
        if (err && typeof err === "object" && "name" in err && (err as { name?: string }).name === "AbortError") {
          return;
        }
        setVideoFailed(true);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [activeSrc, suppressVideo, videoFailed]);

  if (!video) {
    if (!fallbackImageUrl) return null;
    return (
      <div
        aria-hidden="true"
        data-backdrop-mode="image"
        className={`${className} bg-cover bg-center`}
        style={{ backgroundImage: `url("${fallbackImageUrl}")`, opacity: fallbackOpacity }}
      />
    );
  }

  const staticPoster = video.posterUrl || fallbackImageUrl || "";
  const canPlayVideo = Boolean(activeSrc) && !suppressVideo && !videoFailed;

  return (
    <div
      aria-hidden="true"
      data-backdrop-mode={canPlayVideo ? "video" : "poster-fallback"}
      data-video-tier={isMobileViewport ? "mobile-720p" : "desktop-1080p"}
      className={`${className} overflow-hidden`}
      style={{ opacity: video.opacity }}
    >
      {staticPoster && (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${staticPoster}")` }}
        />
      )}
      {canPlayVideo && (
        <video
          ref={videoRef}
          key={activeSrc}
          src={activeSrc}
          poster={video.posterUrl || undefined}
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload="auto"
          tabIndex={-1}
          onPlaying={() => setVideoReady(true)}
          onLoadedData={() => setVideoReady(true)}
          onError={(e) => {
            if (e.currentTarget === videoRef.current) setVideoFailed(true);
          }}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ease-out ${
            videoReady ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}
