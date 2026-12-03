"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import GuestMomentOpening from "./GuestMomentOpening";
import { RSVP_MESSAGE_MAX } from "@/lib/rsvpStatus";
import { type FollowingMemoriesSession, guestRollEmptyMessage, sessionPhotosFullMessage } from "@/lib/memoriesRollCopy";
import { applyCssColorFilterToCanvas } from "@/lib/cssColorFilter";

export interface DisposableCameraViewfinderProps {
  invitationId: string;
  coupleName: string;
  coverUrl?: string;
  galleryUrl: string;
  backUrl: string;
  filterId?: string; // "aura_90s" | "heritage_romance" | "botanical_mist" | "cinema_noir" | "pure_daylight"
  shotsQuota?: number; // jatah per tamu untuk setiap sesi
  // Sisa foto yang masih diterima sesi ini (jatah sesi dan total acara) saat halaman dimuat; null = tidak dibatasi.
  photosLeft?: number | null;
  // Id sesi berjalan: penghitung roll di HP dipisah per sesi, sama seperti hitungan server.
  rollSessionKey?: string | null;
  followingSession?: FollowingMemoriesSession | null;
  totalEventCap?: number;
  isContributorLimitReached?: boolean;
  dateStampEnabled?: boolean;
  dateFormat?: string; // "DD MM 'YY" | "DD · MMM · YYYY"
  isUploadLocked?: boolean;
  startTime?: string | null;
  endTime?: string | null;
  isTestMode?: boolean;
  openingLayout?: "editorial_showcase" | "cinematic_hero" | "polaroid_nostalgia";
  onPhotoUploaded?: (newMemory: any) => void;
  currentSessionName?: string | null;
  nextSessionName?: string | null;
  nextSessionStartTime?: string | null;
  eventDateLabel?: string | null;
  isSessionActive?: boolean;
  isAllFinished?: boolean;
  // false saat Delayed Reveal aktif: foto tidak boleh keluar dari "kamar gelap" sebelum dirilis serentak.
  canSaveToDevice?: boolean;
  // Jadwal buka galeri selama Delayed Reveal menahan foto (lib/lifecycleDates.ts); null bila galeri sudah terbuka.
  galleryOpensLabel?: string | null;
}

// ── DEFINISI PRESET FILTER ANALOG ──
const FILTER_PRESETS: Record<string, {
  name: string;
  cssFilter: string;
  canvasFilter: string;
  overlayColor?: string;
  overlayBlend?: GlobalCompositeOperation;
  vignetteStrength: number;
}> = {
  aura_90s: {
    name: "Aura '90s",
    cssFilter: "contrast(1.15) saturate(1.2) sepia(0.18) brightness(0.97)",
    canvasFilter: "contrast(1.15) saturate(1.2) sepia(0.18) brightness(0.97)",
    vignetteStrength: 0.35,
  },
  heritage_romance: {
    name: "Heritage Romance",
    cssFilter: "sepia(0.38) contrast(1.08) brightness(0.94) saturate(1.1)",
    canvasFilter: "sepia(0.38) contrast(1.08) brightness(0.94) saturate(1.1)",
    overlayColor: "rgba(245, 230, 203, 0.12)",
    overlayBlend: "soft-light",
    vignetteStrength: 0.45,
  },
  botanical_mist: {
    name: "Botanical Mist",
    cssFilter: "contrast(1.08) saturate(0.95) hue-rotate(10deg) brightness(1.02)",
    canvasFilter: "contrast(1.08) saturate(0.95) hue-rotate(10deg) brightness(1.02)",
    vignetteStrength: 0.25,
  },
  cinema_noir: {
    name: "Cinema Noir",
    cssFilter: "grayscale(1) contrast(1.3) brightness(0.92)",
    canvasFilter: "grayscale(1) contrast(1.3) brightness(0.92)",
    vignetteStrength: 0.5,
  },
  pure_daylight: {
    name: "Pure Daylight",
    cssFilter: "contrast(1.05) saturate(1.05) brightness(1.0)",
    canvasFilter: "contrast(1.05) saturate(1.05) brightness(1.0)",
    vignetteStrength: 0.15,
  },
};

// Sintesis suara shutter mekanik via Web Audio API tanpa file audio eksternal
function playShutterSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    // White noise burst singkat (bunyi klik mekanis)
    const bufferSize = ctx.sampleRate * 0.04;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    // Filter bandpass
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.6, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
  } catch {
    // Silent fail jika audio context diblokir browser
  }
}

// Sintesis suara winding roda roll film mekanik via Web Audio API
function playWindingSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;
    for (let click = 0; click < 4; click++) {
      const startTime = now + click * 0.08;
      const bufferSize = Math.floor(ctx.sampleRate * 0.015);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.35;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 2400;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.25, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.015);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(startTime);
    }
  } catch {
    // Silent fail jika audio context diblokir browser
  }
}

function rollStorageKey(invitationId: string, token: string, sessionKey: string | null): string {
  return `lux_shots_taken_${invitationId}_${token}_${sessionKey || "acara"}`;
}

export default function DisposableCameraViewfinder({
  invitationId,
  coupleName,
  coverUrl,
  galleryUrl,
  backUrl,
  filterId = "aura_90s",
  shotsQuota = 5,
  photosLeft = null,
  rollSessionKey = null,
  followingSession = null,
  isContributorLimitReached = false,
  dateStampEnabled = true,
  dateFormat = "DD MM 'YY",
  isUploadLocked = false,
  startTime = null,
  endTime = null,
  isTestMode = false,
  openingLayout = "editorial_showcase",
  onPhotoUploaded,
  currentSessionName = null,
  nextSessionName = null,
  nextSessionStartTime = null,
  eventDateLabel = null,
  isSessionActive = true,
  isAllFinished = false,
  canSaveToDevice = false,
  galleryOpensLabel = null,
}: DisposableCameraViewfinderProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement>(null);

  // States
  const [hasStartedCamera, setHasStartedCamera] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [flashOn, setFlashOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);

  // Identity & Quota
  const [guestToken, setGuestToken] = useState<string>("");
  const [senderName, setSenderName] = useState<string>("");
  const [guestMessage, setGuestMessage] = useState<string>("");
  const [showIdentityModal, setShowIdentityModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [finishState, setFinishState] = useState<{ messageSent: boolean } | null>(null);
  const [shotsTaken, setShotsTaken] = useState(0);
  const [shotsAtLoad, setShotsAtLoad] = useState(0);
  // Sudah pernah memotret di acara ini (sesi mana pun): tamu lama tidak terkena batas kontributor baru.
  const [hasContributed, setHasContributed] = useState(false);

  // Snapping / Uploading / Film Winding Cooldown
  const [isSnapping, setIsSnapping] = useState(false);
  const [isWinding, setIsWinding] = useState(false);
  const [screenFlash, setScreenFlash] = useState(false);
  const [pendingUploads, setPendingUploads] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [lastShot, setLastShot] = useState<{ dataUrl: string; fileName: string } | null>(null);
  // Foto yang sudah terkirim di kunjungan ini, disiapkan sebagai File agar lembar bagikan bisa langsung dibuka.
  const [sessionPhotos, setSessionPhotos] = useState<File[]>([]);

  // Selected Filter
  const activePreset = FILTER_PRESETS[filterId] || FILTER_PRESETS.aura_90s;

  // Theme styling based on openingLayout
  const isDarkTheme = openingLayout === "cinematic_hero";
  const isPolaroid = openingLayout === "polaroid_nostalgia";

  const themeStyles = {
    // Warna latar dari token --mg-bg (lib/memoriesPalette.ts) yang dipasang GuestMomentClient; galeri tamu memakai token yang sama.
    bg: isDarkTheme ? "bg-[var(--mg-bg)] text-stone-100" : "bg-[var(--mg-bg)] text-stone-900",
    headerBg: isDarkTheme ? "bg-[color-mix(in_srgb,var(--mg-bg)_90%,transparent)] border-white/10" : isPolaroid ? "bg-[color-mix(in_srgb,var(--mg-bg)_95%,transparent)] border-stone-300/80" : "bg-[color-mix(in_srgb,var(--mg-bg)_95%,transparent)] border-stone-200/80",
    headerBtn: isDarkTheme ? "bg-stone-900 border-white/10 text-stone-300 hover:text-white" : isPolaroid ? "bg-stone-300/70 border-stone-400/50 text-stone-800 hover:bg-stone-300" : "bg-stone-200/70 border-stone-300/60 text-stone-800 hover:bg-stone-200",
    viewfinderFrame: isDarkTheme ? "border-2 border-stone-800 shadow-2xl" : isPolaroid ? "border-4 border-stone-300/90 shadow-2xl" : "border-4 border-stone-200 shadow-2xl",
    footerBg: isDarkTheme ? "bg-[var(--mg-bg)] border-t border-white/5" : isPolaroid ? "bg-[var(--mg-bg)] border-t border-stone-300/80" : "bg-[var(--mg-bg)] border-t border-stone-200/80",
    toolBtn: isDarkTheme ? "bg-stone-900 border-white/10 text-stone-400 hover:text-white" : isPolaroid ? "bg-stone-300/70 border-stone-400/50 text-stone-700 hover:text-stone-900" : "bg-stone-200/70 border-stone-300/60 text-stone-700 hover:text-stone-900",
    toolBtnActive: isDarkTheme ? "bg-amber-500 text-stone-950 border-amber-400" : "bg-amber-500 text-stone-950 border-amber-500",
    sideBtn: isDarkTheme ? "bg-stone-900 border-white/10 text-amber-400" : isPolaroid ? "bg-white border-stone-300 text-stone-900 shadow-sm" : "bg-white border-stone-200 text-stone-900 shadow-sm",
    shutterRing: isDarkTheme ? "bg-stone-900 border-2 border-stone-700" : isPolaroid ? "bg-stone-300 border-2 border-stone-400/70" : "bg-stone-200 border-2 border-stone-300/70",
    shutterInnerBorder: "border-[var(--mg-bg)]",
    modalBg: isDarkTheme ? "bg-stone-900 border-white/10 text-stone-100" : isPolaroid ? "bg-[var(--mg-bg)] border-stone-300 text-stone-900" : "bg-[var(--mg-bg)] border-stone-200 text-stone-900",
    modalInput: isDarkTheme ? "bg-stone-950 border-stone-700 text-white placeholder:text-stone-500 focus:border-amber-500" : "bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-stone-800",
    toastBg: isDarkTheme ? "bg-stone-900/95 border-white/15 text-stone-200" : "bg-stone-900/95 border-stone-700 text-white",
  };

  // ── 1. INISIALISASI IDENTITAS GUEST TOKEN & LOCAL SHOT COUNTER ──
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Baca atau buat guest token unik
    const storageKey = `lux_guest_token_${invitationId}`;
    let token = localStorage.getItem(storageKey);
    if (!token) {
      token = `gst_${Math.random().toString(36).substring(2, 10)}_${Date.now().toString(36)}`;
      localStorage.setItem(storageKey, token);
    }
    setGuestToken(token);

    // Baca nama tersimpan
    const savedName = localStorage.getItem(`lux_guest_name_${invitationId}`) || "";
    const savedMsg = localStorage.getItem(`lux_guest_msg_${invitationId}`) || "";
    setSenderName(savedName);
    setGuestMessage(savedMsg);

    // Hitung jatah lokal sesi ini. Kunci tanpa sesi adalah penghitung lama (seluruh acara): cukup sebagai tanda pernah memotret.
    const sessionTaken = parseInt(localStorage.getItem(rollStorageKey(invitationId, token, rollSessionKey)) || "0", 10);
    const taken = isNaN(sessionTaken) ? 0 : sessionTaken;
    setShotsTaken(taken);
    setShotsAtLoad(taken);
    const legacyTaken = parseInt(localStorage.getItem(`lux_shots_taken_${invitationId}_${token}`) || "0", 10);
    setHasContributed(legacyTaken > 0 || localStorage.getItem(`lux_guest_contributed_${invitationId}`) === "1");
  }, [invitationId, rollSessionKey]);

  // Hitungan jepretan lokal hanya cermin tampilan; server tetap menghitung foto per token tamu di sesi berjalan. Mode
  // uji tidak menulis ke localStorage agar uji coba klien tidak memotong roll aslinya di perangkat yang sama.
  const setShotsTakenPersisted = useCallback((update: (prev: number) => number) => {
    setShotsTaken((prev) => {
      const next = Math.max(0, update(prev));
      if (!isTestMode && guestToken) {
        localStorage.setItem(rollStorageKey(invitationId, guestToken, rollSessionKey), String(next));
        if (next > 0) localStorage.setItem(`lux_guest_contributed_${invitationId}`, "1");
      }
      return next;
    });
  }, [invitationId, rollSessionKey, guestToken, isTestMode]);

  // ── 2. INISIALISASI STREAM WEBRTC KAMERA ──
  const startCamera = useCallback(async () => {
    setCameraError(null);
    setCameraReady(false);

    // Hentikan stream aktif lama
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Peramban Anda tidak mendukung kamera langsung.");
      }

      const constraints: MediaStreamConstraints = {
        audio: false,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }

      // Deteksi kemampuan hardware Torch (Flash)
      const track = stream.getVideoTracks()[0];
      if (track) {
        const capabilities = (track.getCapabilities && track.getCapabilities()) as any;
        const torchCapable = Boolean(capabilities && capabilities.torch);
        setHasTorch(torchCapable);
        // Pastikan lampu senter selalu padam saat preview standby membidik
        try {
          await (track as any).applyConstraints({ advanced: [{ torch: false }] });
        } catch {}
      }

      setCameraReady(true);
    } catch (err: any) {
      console.warn("[DisposableCamera] Gagal menyalakan kamera:", err);
      let msg = "Tidak dapat mengakses kamera.";
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        msg = "Izin kamera ditolak. Silakan izinkan kamera di setelan browser atau gunakan tombol Kamera Bawaan HP di bawah.";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        msg = "Kamera tidak ditemukan pada perangkat ini.";
      }
      setCameraError(msg);
    }
  }, [facingMode]);

  useEffect(() => {
    if (hasStartedCamera) {
      startCamera();
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          try {
            (track as any).applyConstraints({ advanced: [{ torch: false }] });
          } catch {}
          track.stop();
        });
        streamRef.current = null;
      }
    };
  }, [hasStartedCamera, startCamera]);

  // Toggle Flash (Arming mode: mengaktifkan blitz untuk jepretan berikutnya)
  const toggleFlash = () => {
    setFlashOn((prev) => !prev);
  };

  // Flip Kamera
  const flipCamera = () => {
    if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      if (track) {
        try {
          (track as any).applyConstraints({ advanced: [{ torch: false }] });
        } catch {}
      }
    }
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  // ── 3. FORMAT RETRO DATE STAMP ──
  const getFormattedDateStamp = () => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const yearShort = String(d.getFullYear()).slice(-2);

    if (dateFormat === "DD · MMM · YYYY") {
      const monthNames = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"];
      return `${day} · ${monthNames[d.getMonth()]} · ${d.getFullYear()}`;
    }
    return `${day} ${month} '${yearShort}`;
  };

  // ── 4. PROSES JEPRET (SNAP & CANVAS BAKE-IN) ──
  const triggerSnap = async () => {
    if (isSnapping || isWinding || !cameraReady || !videoRef.current || !canvasRef.current) return;

    // Cek batas sesi waktu aktif (time-gate overrides roll quota)
    if (!isTestMode && isSessionActive === false) {
      if (nextSessionName) {
        setToastMessage(`Kamera sedang jeda. Sesi ${nextSessionName} akan dibuka segera.`);
      } else {
        setToastMessage("Sesi foto saat ini sedang tidak aktif.");
      }
      return;
    }

    if (!isTestMode && (isAllFinished || isUploadLocked)) {
      setToastMessage("Sesi foto tamu telah selesai.");
      return;
    }

    if (!isUnlimited && remainingShots <= 0) {
      setToastMessage(rollLimitMessage);
      return;
    }

    setIsSnapping(true);

    const track = streamRef.current?.getVideoTracks()[0];
    let torchTriggered = false;

    try {
      // 1. Pemicu Strobe Pulse Flash Hardware (hanya jika flashOn aktif dan hardware mendukung)
      if (flashOn && hasTorch && track) {
        try {
          await (track as any).applyConstraints({ advanced: [{ torch: true }] });
          torchTriggered = true;
          // Jeda mikro 120ms agar sensor kamera HP sempat adaptasi exposure dengan cahaya LED
          await new Promise((resolve) => setTimeout(resolve, 120));
        } catch {}
      }

      playShutterSound();

      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(45);
      }

      // Efek flash visual di layar jika flashOn aktif
      if (flashOn) {
        setScreenFlash(true);
        setTimeout(() => setScreenFlash(false), 120);
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;

      const vWidth = video.videoWidth || 1280;
      const vHeight = video.videoHeight || 720;

      // Output target selalu rasio 3:4 portrait (810 x 1080) agar presisi 1:1 dengan viewfinder aspect-[3/4]
      const targetW = 810;
      const targetH = 1080;

      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setIsSnapping(false);
        return;
      }

      // Hitung crop 3:4 yang sama persis dengan CSS object-cover pada aspect-[3/4]
      const boxAspect = 3 / 4;
      const videoAspect = vWidth / vHeight;

      let baseCropW = vWidth;
      let baseCropH = vHeight;
      let baseCropX = 0;
      let baseCropY = 0;

      if (videoAspect > boxAspect) {
        // Video lebih lebar dari 3:4 (misal 16:9 atau 4:3), potong sisi kiri dan kanan secara simetris
        baseCropW = vHeight * boxAspect;
        baseCropX = (vWidth - baseCropW) / 2;
      } else {
        // Video lebih ramping dari 3:4 (misal 9:16), potong sisi atas dan bawah secara simetris
        baseCropH = vWidth / boxAspect;
        baseCropY = (vHeight - baseCropH) / 2;
      }

      // Terapkan digital zoom jika aktif
      const finalCropW = baseCropW / zoomLevel;
      const finalCropH = baseCropH / zoomLevel;
      const centerX = baseCropX + baseCropW / 2;
      const centerY = baseCropY + baseCropH / 2;
      const finalCropX = centerX - finalCropW / 2;
      const finalCropY = centerY - finalCropH / 2;

      // 1. Gambar frame video dengan crop 3:4 presisi
      ctx.save();
      if (facingMode === "user") {
        // Mirroring untuk kamera depan
        ctx.translate(targetW, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(
        video,
        finalCropX,
        finalCropY,
        finalCropW,
        finalCropH,
        0,
        0,
        targetW,
        targetH
      );
      ctx.restore();

      // 2. Bakar Filter Color Grading (+ Xenon Flash Boost jika flashOn aktif)
      const combinedFilter = flashOn
        ? `${activePreset.canvasFilter || ""} brightness(1.14) contrast(1.08)`.trim()
        : activePreset.canvasFilter;

      // Per piksel, bukan ctx.filter: Safari/iPhone mengabaikan ctx.filter sehingga foto tersimpan tanpa warna filter.
      if (combinedFilter) applyCssColorFilterToCanvas(ctx, targetW, targetH, combinedFilter);

      // 3. Lapisan Overlay Tint Warna Tambahan (jika ada di preset)
      if (activePreset.overlayColor && activePreset.overlayBlend) {
        ctx.save();
        ctx.globalCompositeOperation = activePreset.overlayBlend;
        ctx.fillStyle = activePreset.overlayColor;
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.restore();
      }

      // 4. Lapisan Radial Vignette Lembut (khas lensa kamera disposable)
      if (activePreset.vignetteStrength > 0) {
        ctx.save();
        const radius = Math.max(targetW, targetH) * 0.75;
        const vignette = ctx.createRadialGradient(
          targetW / 2,
          targetH / 2,
          radius * 0.35,
          targetW / 2,
          targetH / 2,
          radius
        );
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, `rgba(0, 0, 0, ${activePreset.vignetteStrength})`);
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.restore();
      }

      // 5. Cetak Stempel Tanggal LED Retro Oranye di Pojok Kanan Bawah
      if (dateStampEnabled) {
        ctx.save();
        const dateText = getFormattedDateStamp();
        const fontSize = Math.max(16, Math.round(targetW * 0.035));
        ctx.font = `bold ${fontSize}px "Space Mono", "VT323", monospace`;
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";

        // Efek pendar neon oranye analog
        ctx.shadowColor = "rgba(232, 135, 90, 0.85)";
        ctx.shadowBlur = 6;
        ctx.fillStyle = "rgb(232, 135, 90)"; // Retro orange #e8875a

        const paddingRight = Math.round(targetW * 0.04);
        const paddingBottom = Math.round(targetH * 0.04);
        ctx.fillText(dateText, targetW - paddingRight, targetH - paddingBottom);
        ctx.restore();
      }

      // 6. Ekspor ke Blob JPEG ~300KB
      const base64File = canvas.toDataURL("image/jpeg", 0.78);

      setShotsTakenPersisted((prev) => prev + 1);

      // 7. Unggah ke Server
      uploadSnappedPhoto(base64File);

      // 8. Cooldown Jeda Antar-Jepretan (Simulasi Film Winding & Flash Capacitor Recharge)
      setIsSnapping(false);
      setIsWinding(true);
      playWindingSound();
      setTimeout(() => {
        setIsWinding(false);
      }, 1500);
    } finally {
      // WAJIB: Pastikan senter fisik selalu dimatikan kembali di blok finally
      if (torchTriggered && track) {
        try {
          await (track as any).applyConstraints({ advanced: [{ torch: false }] });
        } catch {}
      }
    }
  };

  const rememberShot = (dataUrl: string, fileName: string) => {
    setLastShot({ dataUrl, fileName });
    if (!canSaveToDevice) return;
    const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(",") + 1)), (ch) => ch.charCodeAt(0));
    setSessionPhotos((prev) => [...prev, new File([bytes], fileName, { type: "image/jpeg" })]);
  };

  // ── 5. DISPATCH UPLOAD KE BACKEND ──
  const uploadSnappedPhoto = async (base64File: string) => {
    setPendingUploads((p) => p + 1);

    if (isTestMode || invitationId.startsWith("demo")) {
      setTimeout(() => {
        setPendingUploads((p) => Math.max(0, p - 1));
        setToastMessage("Foto tersimpan ke galeri roll!");
        rememberShot(base64File, `momen_${Date.now()}.jpg`);
        if (onPhotoUploaded) {
          onPhotoUploaded({
            id: `demo-${Date.now()}`,
            senderName: senderName || "Tamu Undangan",
            mediaUrl: base64File,
            createdAt: new Date().toISOString(),
          });
        }
        setTimeout(() => setToastMessage(null), 2000);
      }, 500);
      return;
    }

    try {
      const payload = {
        invitationId,
        senderName: senderName || "Tamu Undangan",
        senderEmail: guestToken,
        base64File,
        mimeType: "image/jpeg",
        fileName: `disposable_${Date.now()}.jpg`,
      };

      const res = await fetch("/api/public/memories/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      setPendingUploads((p) => Math.max(0, p - 1));

      if (res.ok) {
        setToastMessage("Foto tersimpan ke galeri roll!");
        rememberShot(base64File, payload.fileName);
        if (onPhotoUploaded) onPhotoUploaded(data.memory);
        if (data.remainingShots === 0) setShowMessageModal(true);
      } else if (res.status === 403 && data.quotaExceeded) {
        setToastMessage(data.message || `Roll film Anda telah penuh (${shotsQuota} foto).`);
      } else if (res.status === 423) {
        setToastMessage(data.message || "Pengiriman momen telah ditutup.");
      } else {
        // Foto tidak tersimpan di server: jatahnya dikembalikan agar tamu dapat memotret ulang.
        setShotsTakenPersisted((prev) => prev - 1);
        setToastMessage(data.message || data.error || "Gagal mengunggah foto. Jatah roll dikembalikan, silakan potret ulang.");
      }
    } catch {
      setPendingUploads((p) => Math.max(0, p - 1));
      setShotsTakenPersisted((prev) => prev - 1);
      setToastMessage("Koneksi bermasalah, foto belum terkirim. Jatah roll dikembalikan, silakan potret ulang.");
    } finally {
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  // Web Share membuka lembar bagikan HP (iOS: "Simpan Gambar"); peramban tanpa share file memakai unduhan biasa.
  // Unduhan biasa: di iPhone masuk ke Files > Downloads, bukan Photos; hanya dipakai bila lembar bagikan tidak tersedia.
  const downloadSessionPhotos = () => {
    for (const file of sessionPhotos) {
      const objectUrl = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = file.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
    }
  };

  // Lembar bagikan HP ("Simpan Gambar" memasukkan foto ke Photos). navigator.share dipanggil tanpa await sebelumnya:
  // Safari menolaknya bila jeda dari ketukan terputus, lalu tamu hanya mendapat unduhan ke Files.
  const saveSessionPhotosToDevice = () => {
    if (sessionPhotos.length === 0) return;
    if (typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: sessionPhotos })) {
      navigator.share({ files: sessionPhotos, title: coupleName }).catch((err) => {
        // Tamu menutup lembar bagikan: bukan galat, tidak perlu unduhan cadangan.
        if (err instanceof DOMException && err.name === "AbortError") return;
        downloadSessionPhotos();
        setToastMessage("Lembar bagikan tidak terbuka, foto diunduh ke folder Unduhan.");
      });
      return;
    }
    downloadSessionPhotos();
  };

  // ── 6. FALLBACK FILE INPUT (NATIVE CAMERA HP) ──
  const handleNativeCameraFallback = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Cek batas kuota film tersisa
    if (!isUnlimited && remainingShots <= 0) {
      setToastMessage(rollLimitMessage);
      e.target.value = "";
      return;
    }

    // Cek batas sesi waktu aktif (time-gate overrides roll quota)
    if (!isTestMode && isSessionActive === false) {
      if (nextSessionName) {
        setToastMessage(`Kamera sedang jeda. Sesi ${nextSessionName} akan dibuka segera.`);
      } else {
        setToastMessage("Sesi foto saat ini sedang tidak aktif.");
      }
      e.target.value = "";
      return;
    }

    if (!isTestMode && (isAllFinished || isUploadLocked)) {
      setToastMessage("Sesi foto tamu telah selesai.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        if (!canvasRef.current) return;
        const canvas = canvasRef.current;
        const targetW = 1080;
        const targetH = Math.round((img.height * 1080) / img.width);
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, targetW, targetH);
        if (activePreset.canvasFilter) applyCssColorFilterToCanvas(ctx, targetW, targetH, activePreset.canvasFilter);
        if (dateStampEnabled) {
          ctx.font = 'bold 28px "Space Mono", monospace';
          ctx.fillStyle = "rgb(232, 135, 90)";
          ctx.fillText(getFormattedDateStamp(), targetW - 40, targetH - 40);
        }
        const base64File = canvas.toDataURL("image/jpeg", 0.78);

        setShotsTakenPersisted((prev) => prev + 1);

        uploadSnappedPhoto(base64File);
      };
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Simpan Identitas Tamu (Nama Wajib Diisi)
  const saveGuestIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = senderName.trim();
    if (!cleanName || cleanName.length < 2) {
      setToastMessage("Silakan masukkan nama lengkap atau panggilan Anda (minimal 2 karakter).");
      return;
    }
    if (typeof window !== "undefined") {
      localStorage.setItem(`lux_guest_name_${invitationId}`, cleanName);
    }
    setSenderName(cleanName);
    setShowIdentityModal(false);
    if (!hasStartedCamera) {
      setHasStartedCamera(true);
    }
  };

  // Komponen Modal Identitas Tamu (Nama Wajib - Tanpa Tombol Lewati pada Pembuka Awal)
  const renderIdentityModal = () => (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`w-full max-w-sm ${themeStyles.modalBg} rounded-3xl p-6 shadow-2xl space-y-4 border`}>
        <div className="text-center">
          <span className="text-[10px] font-mono uppercase tracking-widest font-bold block mb-1 text-amber-600 dark:text-amber-400">
            Identitas Roll Kenangan
          </span>
          <h3 className="text-base font-serif font-bold">
            {hasStartedCamera ? "Perbarui Identitas" : "Siapa Nama Anda?"}
          </h3>
          <p className="text-xs opacity-70 mt-1">
            {hasStartedCamera
              ? "Ubah nama yang tampil pada foto kenangan Anda."
              : "Nama Anda wajib diisi agar tuan rumah dan keluarga dapat mengenali momen yang Anda abadikan. Pesan doa ditulis setelah selesai memotret."}
          </p>
        </div>

        <form onSubmit={saveGuestIdentity} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold opacity-75 uppercase tracking-wider mb-1">
              Nama Lengkap / Panggilan <span className="text-amber-600 dark:text-amber-400">*</span>:
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Misal: Budi Santoso"
              className={`w-full px-3.5 py-2.5 rounded-xl text-base sm:text-xs focus:outline-none transition ${themeStyles.modalInput}`}
            />
          </div>

          <div className="pt-2 flex gap-2">
            {hasStartedCamera && (
              <button
                type="button"
                onClick={() => setShowIdentityModal(false)}
                className="flex-1 py-2.5 bg-stone-200/80 hover:bg-stone-300 text-stone-700 font-bold rounded-xl text-xs transition cursor-pointer"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              className={`bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow ${
                hasStartedCamera ? "flex-1 py-2.5" : "w-full py-3"
              }`}
            >
              {hasStartedCamera ? "Simpan Perubahan" : "Lanjut ke Kamera"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // "Selesai" berarti selesai: kamera dimatikan (lampu indikator padam) dan tamu melihat layar penutup.
  const finishShootingSession = (messageSent: boolean) => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
    setShowMessageModal(false);
    setFinishState({ messageSent });
  };

  const resumeShooting = () => {
    setFinishState(null);
    startCamera();
  };

  // Pesan doa ditulis setelah memotret: tamu baru tahu apa yang ingin disampaikan setelah melihat momennya.
  const submitGuestMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = guestMessage.trim();
    if (typeof window !== "undefined") {
      localStorage.setItem(`lux_guest_msg_${invitationId}`, text);
    }
    if (isTestMode || invitationId.startsWith("demo")) {
      finishShootingSession(Boolean(text));
      return;
    }
    setIsSendingMessage(true);
    try {
      const res = await fetch("/api/public/memories/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId, senderEmail: guestToken, message: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        finishShootingSession(Boolean(text));
      } else {
        setToastMessage(data.error || "Pesan belum terkirim. Silakan coba lagi.");
      }
    } catch {
      setToastMessage("Koneksi bermasalah, pesan belum terkirim. Silakan coba lagi.");
    } finally {
      setIsSendingMessage(false);
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  const renderMessageModal = () => (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`w-full max-w-sm ${themeStyles.modalBg} rounded-3xl p-6 shadow-2xl space-y-4 border`}>
        <div className="text-center">
          <span className="text-[10px] font-mono uppercase tracking-widest font-bold block mb-1 text-amber-600 dark:text-amber-400">
            Selesai Memotret
          </span>
          <h3 className="text-base font-serif font-bold">Tinggalkan Pesan Doa?</h3>
          <p className="text-xs opacity-70 mt-1">
            Pesan tampil bersama roll foto Anda di galeri kenangan. Boleh dilewati, dan bisa diubah lagi nanti.
          </p>
        </div>

        <form onSubmit={submitGuestMessage} className="space-y-3">
          <label htmlFor="guest-moment-message" className="sr-only">Pesan doa</label>
          <textarea
            id="guest-moment-message"
            rows={4}
            maxLength={RSVP_MESSAGE_MAX}
            value={guestMessage}
            onChange={(e) => setGuestMessage(e.target.value)}
            placeholder="Selamat menempuh hidup baru, semoga bahagia selalu..."
            className={`w-full px-3.5 py-2.5 rounded-xl text-base sm:text-xs focus:outline-none resize-none transition ${themeStyles.modalInput}`}
          />
          {pendingUploads > 0 && (
            <p className="text-[11px] opacity-70">Menunggu foto terakhir selesai terkirim...</p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => finishShootingSession(false)}
              className="flex-1 py-2.5 bg-stone-200/80 hover:bg-stone-300 text-stone-700 font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Lewati
            </button>
            <button
              type="submit"
              disabled={isSendingMessage || pendingUploads > 0}
              className="flex-1 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSendingMessage ? "Mengirim..." : "Kirim Pesan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  const renderFinishScreen = (messageSent: boolean) => (
    <div className={`fixed inset-0 z-[60] ${themeStyles.bg} flex items-center justify-center p-6 text-center overflow-y-auto`}>
      <div className={`max-w-md w-full ${themeStyles.modalBg} border rounded-3xl p-8 shadow-2xl space-y-5`}>
        <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center mx-auto">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M5 13l4 4L19 7" /></svg>
        </div>
        <div>
          <span className="inline-block px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[10px] font-mono uppercase tracking-widest rounded-full font-bold mb-3">
            Sesi Memotret Selesai
          </span>
          <h2 className="text-xl font-bold font-serif">Terima kasih, {senderName || "Tamu Undangan"}!</h2>
          <p className="text-xs opacity-70 leading-relaxed mt-2">
            {shotsTaken} foto tersimpan di galeri kenangan.{messageSent ? " Pesan Anda terkirim." : ""}
          </p>
        </div>

        {galleryOpensLabel ? (
          <div className={`rounded-2xl border px-4 py-3 text-left ${isDarkTheme ? "border-white/10 bg-stone-950/40" : "border-stone-200 bg-white/70"}`}>
            <span className="block text-[10px] font-mono uppercase tracking-wider opacity-60">Galeri kenangan dibuka</span>
            <span className="block text-sm font-bold mt-0.5">{galleryOpensLabel}</span>
            <p className="text-[11px] opacity-70 leading-relaxed mt-1">Foto Anda sudah tersimpan dan akan tampil bersama foto tamu lain setelah acara.</p>
          </div>
        ) : (
          <a href={galleryUrl} className="block w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition">
            Lihat Galeri Kenangan
          </a>
        )}

        {canSaveToDevice && sessionPhotos.length > 0 && (
          <div className="space-y-1">
            <button
              type="button"
              onClick={saveSessionPhotosToDevice}
              className={`flex items-center justify-center gap-1.5 w-full py-2.5 border font-bold rounded-xl text-xs transition cursor-pointer ${isDarkTheme ? "border-white/15 hover:bg-white/5" : "border-stone-300 hover:bg-stone-100"}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Simpan {sessionPhotos.length} Foto ke HP
            </button>
            <p className="text-[10px] opacity-60 leading-relaxed">Di iPhone, pilih &ldquo;Simpan Gambar&rdquo; agar foto masuk ke aplikasi Foto.</p>
          </div>
        )}

        <div className="space-y-2">
          {(isUnlimited || remainingShots > 0) && (
            <button
              type="button"
              onClick={resumeShooting}
              className="block w-full py-2.5 bg-stone-200/80 hover:bg-stone-300 text-stone-700 font-bold rounded-xl text-xs transition cursor-pointer"
            >
              {isUnlimited ? "Lanjut Memotret" : `Lanjut Memotret (${remainingShots} foto tersisa)`}
            </button>
          )}
          {!isUnlimited && remainingShots <= 0 && followingSession && (
            <p className="text-[11px] opacity-70 leading-relaxed">{rollLimitMessage}</p>
          )}
          <a href={backUrl} className="block text-[11px] font-semibold opacity-70 hover:opacity-100 underline underline-offset-2 pt-1">
            Kembali ke Undangan
          </a>
        </div>
      </div>
    </div>
  );

  // Sisa jepretan: jatah tamu di sesi ini, dipotong sisa foto sesi/acara yang tercatat saat halaman dimuat.
  const isUnlimited = shotsQuota <= 0;
  const rollShotsLeft = Math.max(0, shotsQuota - shotsTaken);
  const sessionShotsLeft = photosLeft === null ? Infinity : Math.max(0, photosLeft - (shotsTaken - shotsAtLoad));
  const remainingShots = Math.min(rollShotsLeft, sessionShotsLeft);
  const isRollEmpty = rollShotsLeft <= 0;
  const rollLimitMessage = isRollEmpty
    ? guestRollEmptyMessage(currentSessionName, followingSession, shotsQuota)
    : currentSessionName
      ? sessionPhotosFullMessage(currentSessionName, followingSession)
      : "Foto untuk acara ini sudah penuh.";

  // ── RENDER LAYAR PEMBUKA EDITORIAL (JIKA BELUM MENEKAN MULAI MOTRET) ──
  if (!hasStartedCamera) {
    return (
      <>
        <GuestMomentOpening
          coupleName={coupleName}
          coverUrl={coverUrl}
          startTime={startTime}
          endTime={endTime}
          isTestMode={isTestMode}
          isUploadLocked={isUploadLocked}
          layoutId={openingLayout}
          backUrl={backUrl}
          galleryUrl={galleryUrl}
          currentSessionName={currentSessionName}
          nextSessionName={nextSessionName}
          nextSessionStartTime={nextSessionStartTime}
          eventDateLabel={eventDateLabel}
          isSessionActive={isSessionActive}
          isAllFinished={isAllFinished}
          onStartCamera={() => {
            if (!senderName || !senderName.trim()) {
              setShowIdentityModal(true);
            } else {
              setHasStartedCamera(true);
            }
          }}
        />
        {showIdentityModal && renderIdentityModal()}
      </>
    );
  }

  // ── RENDER LAYAR KUOTA PENUH (UNTUK TAMU BARU) ──
  if (isContributorLimitReached && !hasContributed && shotsTaken === 0) {
    return (
      <div className={`min-h-screen ${themeStyles.bg} flex flex-col items-center justify-center p-6 text-center`}>
        <div className={`max-w-md w-full ${themeStyles.modalBg} border rounded-3xl p-8 shadow-2xl space-y-5`}>
          <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center mx-auto shadow-inner">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </div>
          <div>
            <span className="inline-block px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[10px] font-mono uppercase tracking-widest rounded-full font-bold mb-3">
              Kuota Kenangan Penuh
            </span>
            <h2 className="text-xl font-bold font-serif">Seluruh Roll Kenangan Telah Terisi</h2>
            <p className="text-xs opacity-70 leading-relaxed mt-2">
              Terima kasih atas antusiasme luar biasa dari seluruh tamu undangan! Kuota foto kenangan untuk acara ini telah terpenuhi. Anda tetap dapat menikmati seluruh koleksi momen yang telah diabadikan bersama di Galeri Kenangan.
            </p>
          </div>
          <div className="space-y-2 pt-2">
            <a href={galleryUrl} className="block w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition">
              Lihat Galeri Kenangan
            </a>
            <button
              type="button"
              onClick={() => {
                if (streamRef.current) {
                  streamRef.current.getTracks().forEach((track) => track.stop());
                  streamRef.current = null;
                }
                setHasStartedCamera(false);
              }}
              className="block w-full py-2.5 bg-stone-200/80 hover:bg-stone-300 text-stone-700 font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Kembali ke Layar Pembuka
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`fixed inset-0 w-full h-full h-[100dvh] ${themeStyles.bg} flex flex-col justify-between overflow-hidden select-none font-sans z-50`}>
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fallbackInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleNativeCameraFallback}
        className="hidden"
      />

      {/* Screen Flash Overlay saat Shutter Ditekan */}
      {screenFlash && <div className="fixed inset-0 bg-white z-50 pointer-events-none transition-opacity duration-100 opacity-90" />}

      {/* ── 1. HEADER ATAS KAMERA ── */}
      <header className={`relative z-20 flex items-center justify-between px-4 py-3 backdrop-blur-md shrink-0 ${themeStyles.headerBg}`}>
        <button
          type="button"
          onClick={() => {
            if (streamRef.current) {
              streamRef.current.getTracks().forEach((track) => track.stop());
              streamRef.current = null;
            }
            setHasStartedCamera(false);
          }}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${themeStyles.headerBtn}`}
          aria-label="Tutup Kamera"
          title="Kembali ke Layar Pembuka"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>

        <div className="text-center">
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400 font-bold">
            {activePreset.name} {currentSessionName ? `• ${currentSessionName}` : ""}
          </p>
          <h1 className="text-xs font-serif font-bold truncate max-w-[180px]">{coupleName}</h1>
        </div>

        <button
          type="button"
          onClick={() => setShowIdentityModal(true)}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${themeStyles.headerBtn}`}
          title="Atur Nama"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
        </button>
      </header>

      {/* ── 2. VIEWFINDER UTAMA (LAYAR BIDIK FOTO) ── */}
      <main className="relative flex-1 flex items-center justify-center p-2 sm:p-4 min-h-0 overflow-hidden">
        <div className={`relative h-full max-h-full aspect-[3/4] max-w-full rounded-3xl overflow-hidden bg-black ${themeStyles.viewfinderFrame} flex items-center justify-center shadow-2xl`}>
          {cameraError ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-xs text-rose-400 font-medium">{cameraError}</p>
              {!isUnlimited && remainingShots <= 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-amber-400 font-semibold">{isRollEmpty ? "Roll Film Anda Sudah Habis" : "Foto Sesi Ini Penuh"}</p>
                  <a
                    href={galleryUrl}
                    className="inline-block px-4 py-2 bg-amber-500 text-stone-950 text-xs font-bold rounded-xl transition"
                  >
                    Buka Galeri Kenangan
                  </a>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fallbackInputRef.current?.click()}
                  className="px-4 py-2 bg-amber-500 text-stone-950 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Gunakan Kamera Bawaan HP
                </button>
              )}
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className="w-full h-full object-cover transition-transform duration-200 ease-out"
                style={{
                  filter: activePreset.cssFilter,
                  transform: `${facingMode === "user" ? "scaleX(-1)" : ""} scale(${zoomLevel})`,
                  transformOrigin: "center center",
                }}
              />

              {/* Garis Pembingkai & Stempel Tanggal LED */}
              <div className="absolute inset-0 pointer-events-none p-3 flex flex-col justify-between">
                <div className="flex justify-between items-start opacity-40">
                  <div className="w-3 h-3 border-t-2 border-l-2 border-amber-300" />
                  <div className="w-3 h-3 border-t-2 border-r-2 border-amber-300" />
                </div>

                <div className="flex justify-between items-end">
                  <div className="w-3 h-3 border-b-2 border-l-2 border-amber-300 opacity-40" />
                  {dateStampEnabled && (
                    <span
                      className="font-mono text-[11px] font-bold tracking-wider px-2 py-0.5 rounded"
                      style={{
                        color: "rgb(232, 135, 90)",
                        textShadow: "0 0 6px rgba(232, 135, 90, 0.9)",
                      }}
                    >
                      {getFormattedDateStamp()}
                    </span>
                  )}
                </div>
              </div>

              {/* Kontrol Zoom Digital */}
              <div className="absolute bottom-3.5 inset-x-0 flex justify-center pointer-events-auto z-10">
                <div className="bg-black/60 backdrop-blur-md rounded-full p-0.5 flex gap-1 border border-white/15 shadow-md">
                  {[1, 2].map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setZoomLevel(z)}
                      className={`w-7 h-7 rounded-full font-mono text-[10px] font-bold transition-all flex items-center justify-center ${
                        zoomLevel === z ? "bg-amber-500 text-stone-950 shadow-sm" : "text-white/75 hover:text-white"
                      }`}
                    >
                      {z}x
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {/* ── 3. KONTROL BAWAH (SHUTTER, COUNTER & TOOLS) ── */}
      <footer className={`relative z-20 px-6 pb-6 pt-2 shrink-0 ${themeStyles.footerBg} flex flex-col gap-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]`}>
        {/* Kontrol Cepat: Flash & Flip */}
        <div className="flex items-center justify-between max-w-sm mx-auto w-full px-4">
          <button
            type="button"
            onClick={toggleFlash}
            className={`w-10 h-10 rounded-full border flex items-center justify-center transition cursor-pointer shadow-xs ${
              flashOn
                ? "bg-white text-stone-950 border-white shadow-md scale-105"
                : "bg-stone-800/50 border-stone-600/50 text-stone-400 hover:text-stone-200"
            }`}
            aria-label={flashOn ? "Matikan Flash" : "Nyalakan Flash"}
            title={flashOn ? "Flash ON (Blitz Aktif saat Jepret)" : "Flash OFF"}
          >
            <svg className="w-4 h-4" fill={flashOn ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </button>

          <span className={`text-[10px] font-mono uppercase tracking-widest font-medium transition-colors duration-200 ${isWinding ? "text-amber-500 animate-pulse font-bold" : "opacity-60"}`}>
            {isWinding ? "Menggulung Roll..." : (isUnlimited ? "Unlimited Roll" : `Sisa ${remainingShots} Foto`)}
          </span>

          <button
            type="button"
            onClick={flipCamera}
            className={`w-10 h-10 rounded-full border flex items-center justify-center transition ${themeStyles.toolBtn}`}
            aria-label="Balik Kamera"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          </button>
        </div>

        {/* Slot Status Berukuran Tetap (Zero Layout Shift Slot) */}
        <div className="h-6 max-w-sm mx-auto w-full flex items-center justify-center overflow-hidden">
          {pendingUploads > 0 ? (
            <p className="text-center text-[10px] text-amber-500 font-mono animate-pulse">
              Mengunggah {pendingUploads} foto ke galeri...
            </p>
          ) : !isUnlimited && remainingShots <= 0 ? (
            <div className="flex items-center justify-between w-full px-3 py-0.5 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-600 dark:text-amber-300">
              <span className="text-[10px] font-medium">{isRollEmpty ? `Roll Anda Penuh (${shotsQuota}/${shotsQuota})` : "Foto Sesi Ini Penuh"}</span>
              <span className="flex items-center gap-3">
                <button type="button" onClick={() => setShowMessageModal(true)} className="text-[10px] font-bold underline hover:opacity-80 cursor-pointer">
                  Tulis Pesan
                </button>
                <a href={galleryUrl} className="text-[10px] font-bold underline hover:opacity-80">
                  Lihat Galeri
                </a>
              </span>
            </div>
          ) : isWinding ? (
            <span className="text-[9px] font-mono text-amber-500 font-bold uppercase tracking-widest animate-pulse">
              Menggulung Roll Film...
            </span>
          ) : shotsTaken > 0 ? (
            <button
              type="button"
              onClick={() => setShowMessageModal(true)}
              className={`px-3.5 py-0.5 rounded-full border border-amber-500/40 bg-amber-500/10 text-[10px] font-bold cursor-pointer hover:bg-amber-500/20 transition ${isDarkTheme ? "text-amber-300" : "text-amber-800"}`}
            >
              Selesai Memotret
            </button>
          ) : (
            <span className="text-[9px] font-mono opacity-40 uppercase tracking-widest">Kamera Siap Digunakan</span>
          )}
        </div>

        {/* Shutter Bar */}
        <div className="grid grid-cols-3 items-center max-w-sm mx-auto w-full">
          {/* Pratinjau foto terakhir (seperti kamera HP) atau badge sisa foto; menyimpan ke HP ada di layar penutup */}
          {canSaveToDevice && lastShot ? (
            <div className={`relative justify-self-start w-14 h-12 rounded-2xl overflow-hidden border ${themeStyles.sideBtn}`}>
              <img src={lastShot.dataUrl} alt="Foto terakhir" className="absolute inset-0 w-full h-full object-cover" />
            </div>
          ) : (
            <div className={`flex flex-col items-center justify-center justify-self-start w-14 h-12 rounded-2xl ${themeStyles.sideBtn}`}>
              <span className="font-mono text-lg font-bold leading-none">
                {isUnlimited ? "∞" : remainingShots}
              </span>
              <span className="text-[8px] font-mono uppercase opacity-50 mt-0.5">Sisa</span>
            </div>
          )}

          {/* Tombol Shutter Bulat Besar */}
          <div className="justify-self-center">
            <button
              type="button"
              onClick={triggerSnap}
              disabled={isSnapping || isWinding || (!isUnlimited && remainingShots <= 0)}
              className={`w-18 h-18 rounded-full p-1 shadow-xl active:scale-95 transition disabled:opacity-40 cursor-pointer ${themeStyles.shutterRing}`}
              aria-label={isWinding ? "Menggulung Roll..." : "Ambil Foto"}
              title={isWinding ? "Menggulung Roll Film..." : "Ambil Foto"}
            >
              <div className={`w-full h-full rounded-full bg-amber-500 hover:bg-amber-400 border-4 ${themeStyles.shutterInnerBorder} flex items-center justify-center shadow-inner relative overflow-hidden`}>
                {isWinding && (
                  <div className="absolute inset-0 bg-stone-900/40 flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
            </button>
          </div>

          {/* Tombol Buka Galeri */}
          <a
            href={galleryUrl}
            className={`flex flex-col items-center justify-center justify-self-end w-14 h-12 rounded-2xl transition ${themeStyles.sideBtn}`}
            title="Buka Galeri"
          >
            <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            <span className="text-[8px] font-mono uppercase opacity-50 mt-0.5">Galeri</span>
          </a>
        </div>
      </footer>

      {/* ── 4. FLOATING TOAST NOTIFIKASI ── */}
      {toastMessage && (
        <div className="fixed top-14 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
          <div className={`${themeStyles.toastBg} px-4 py-2 rounded-full text-xs font-bold shadow-2xl backdrop-blur-md`}>
            {toastMessage}
          </div>
        </div>
      )}

      {/* ── 5. MODAL INPUT IDENTITAS TAMU (KETIKA SUDAH DI DALAM KAMERA) ── */}
      {showIdentityModal && renderIdentityModal()}
      {showMessageModal && renderMessageModal()}
      {finishState && renderFinishScreen(finishState.messageSent)}
    </div>
  );
}
