"use client";

import { useEffect, useRef, useState } from "react";
import { TEASER_VIDEO_MB, TEASER_VIDEO_SECONDS, isDirectVideoFile, videoLinkError } from "@/lib/videoTeaser";

type Limits = { mb: number; seconds: number };

let cachedLimits: Limits | null = null;

function loadLimits(): Promise<Limits> {
  if (cachedLimits) return Promise.resolve(cachedLimits);
  return fetch("/api/public/settings")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      cachedLimits = {
        mb: Number(d?.max_teaser_video_mb) || TEASER_VIDEO_MB.default,
        seconds: Number(d?.max_teaser_video_seconds) || TEASER_VIDEO_SECONDS.default,
      };
      return cachedLimits;
    })
    .catch(() => ({ mb: TEASER_VIDEO_MB.default, seconds: TEASER_VIDEO_SECONDS.default }));
}

function formatDuration(totalSeconds: number): string {
  const s = Math.round(totalSeconds);
  const minutes = Math.floor(s / 60);
  const seconds = s % 60;
  if (!minutes) return `${seconds} detik`;
  return seconds ? `${minutes} menit ${seconds} detik` : `${minutes} menit`;
}

/** Bitrate gambar (kbps) agar video sepanjang batas durasi pas di batas ukuran, dengan audio 96 kbps dan cadangan 5%. */
function suggestedBitrateKbps({ mb, seconds }: Limits): number {
  return Math.max(500, Math.floor(((mb * 8192 * 0.95) / seconds - 96) / 100) * 100);
}

/** Durasi menurut peramban; null bila peramban tidak bisa membaca berkasnya (mis. HEVC di Chrome), server tetap memeriksa. */
async function readDuration(file: File): Promise<number | null> {
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.src = url;
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("metadata"));
    });
    return Number.isFinite(video.duration) ? video.duration : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

type UploadResult = { success?: boolean; url?: string; posterUrl?: string; error?: string };

function uploadWithProgress(form: FormData, onProgress: (pct: number) => void): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/client/upload");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        resolve(JSON.parse(xhr.responseText) as UploadResult);
      } catch {
        resolve({ error: `Server menjawab tidak terduga (HTTP ${xhr.status}). Coba unggah lagi.` });
      }
    };
    xhr.onerror = () => reject(new Error("Koneksi terputus saat mengunggah. Periksa internet Anda lalu coba lagi."));
    xhr.send(form);
  });
}

export function TeaserVideoField({
  invitationId,
  url,
  poster,
  isWedding,
  isFreeDraft,
  onChange,
  onUploadStart,
  onUploadEnd,
}: {
  invitationId: string;
  url: string;
  poster: string;
  isWedding: boolean;
  isFreeDraft: boolean;
  onChange: (url: string, poster: string) => void;
  onUploadStart: () => void;
  onUploadEnd: () => void;
}) {
  const hasUpload = Boolean(url) && isDirectVideoFile(url);
  const [tab, setTab] = useState<"link" | "upload">(hasUpload ? "upload" : "link");
  const [linkDraft, setLinkDraft] = useState(hasUpload ? "" : url);
  const [linkTouched, setLinkTouched] = useState(false);
  const [limits, setLimits] = useState<Limits>(cachedLimits ?? { mb: TEASER_VIDEO_MB.default, seconds: TEASER_VIDEO_SECONDS.default });
  const [phase, setPhase] = useState<"idle" | "uploading" | "checking">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    void loadLimits().then((l) => {
      if (!cancelled) setLimits(l);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const linkError = linkDraft.trim() ? videoLinkError(linkDraft) : null;

  const handleLinkChange = (value: string) => {
    setLinkDraft(value);
    const trimmed = value.trim();
    if (!trimmed) onChange("", "");
    else if (!videoLinkError(trimmed)) onChange(trimmed, "");
  };

  const handleFile = async (file: File) => {
    setError(null);
    const sizeMb = file.size / (1024 * 1024);
    if (sizeMb > limits.mb) {
      setError(`Ukuran video ${sizeMb.toFixed(1)} MB, batasnya ${limits.mb} MB. Kecilkan dulu dengan panduan "Cara mengecilkan ukuran video" di bawah.`);
      return;
    }
    const duration = await readDuration(file);
    if (duration !== null && duration > limits.seconds + 0.5) {
      setError(`Durasi video ${formatDuration(duration)}, batasnya ${formatDuration(limits.seconds)}. Potong dulu videonya.`);
      return;
    }

    const form = new FormData();
    form.append("file", file);
    form.append("invitationId", invitationId);
    form.append("slot", "VIDEO_TEASER");

    setPhase("uploading");
    setProgress(0);
    onUploadStart();
    try {
      const res = await uploadWithProgress(form, (pct) => {
        setProgress(pct);
        if (pct >= 100) setPhase("checking");
      });
      if (res.success && res.url) {
        setLinkDraft("");
        onChange(res.url, res.posterUrl || "");
      } else {
        setError(res.error || "Video gagal diunggah. Coba lagi beberapa saat lagi.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Video gagal diunggah.");
    } finally {
      setPhase("idle");
      onUploadEnd();
    }
  };

  const busy = phase !== "idle";
  const tabClass = (active: boolean) =>
    `flex-1 px-3 py-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
      active ? "bg-white text-amber-900 shadow-xs border border-amber-200" : "text-stone-500 hover:text-stone-800"
    }`;

  return (
    <div className="p-4 bg-amber-50/60 border border-amber-200/80 rounded-2xl space-y-3">
      <div>
        <h4 className="text-xs font-bold text-amber-900">Video Teaser{isWedding ? " Pre-Wedding" : ""}</h4>
        <p className="text-[11px] text-stone-600 mt-0.5">Tampil di atas galeri foto. Pilih salah satu: tempel link YouTube/Vimeo, atau unggah file video.</p>
      </div>

      <div className="flex gap-1 p-1 bg-amber-100/60 rounded-xl" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "link"} className={tabClass(tab === "link")} onClick={() => setTab("link")}>
          Link YouTube / Vimeo
        </button>
        <button type="button" role="tab" aria-selected={tab === "upload"} className={tabClass(tab === "upload")} onClick={() => setTab("upload")}>
          Unggah Video
        </button>
      </div>

      {tab === "link" && (
        <div className="space-y-2">
          <p className="text-[11px] text-stone-600">
            Tempel link video YouTube atau Vimeo. Supaya video tidak muncul di pencarian YouTube, unggah sebagai <strong>Tidak Publik (Unlisted)</strong>.
          </p>
          {hasUpload && (
            <p className="text-[11px] text-amber-800">Video unggahan sedang dipakai. Menempel link di sini akan menggantikannya.</p>
          )}
          <input
            type="text"
            value={linkDraft}
            onChange={(e) => handleLinkChange(e.target.value)}
            onBlur={() => setLinkTouched(true)}
            placeholder="https://youtu.be/abcdef12345 atau https://vimeo.com/123456789"
            aria-invalid={Boolean(linkTouched && linkError)}
            className={`w-full p-2.5 bg-white border rounded-xl text-xs text-stone-900 focus:outline-none focus:ring-2 font-mono ${
              linkTouched && linkError ? "border-rose-300 focus:ring-rose-300/40" : "border-amber-300 focus:ring-amber-700/30"
            }`}
          />
          {linkTouched && linkError && <p className="text-[11px] text-rose-700">{linkError}</p>}
        </div>
      )}

      {tab === "upload" && (
        <div className="space-y-3">
          <p className="text-[11px] text-stone-600">
            File MP4, maksimal <strong>{limits.mb} MB</strong> dan <strong>{formatDuration(limits.seconds)}</strong>. Kecilkan dulu ukuran videonya sebelum diunggah supaya undangan tetap ringan dibuka tamu.
          </p>

          {isFreeDraft ? (
            <p className="text-[11px] text-stone-600 p-3 bg-white border border-stone-200 rounded-xl">
              Unggah video tersedia setelah paket diaktifkan. Selama draf gratis, gunakan tab <strong>Link YouTube / Vimeo</strong>.
            </p>
          ) : (
            <>
              {hasUpload && !busy && (
                <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                  <video key={url} src={url} poster={poster || undefined} controls playsInline preload="metadata" className="w-full max-h-64 bg-stone-900" />
                  <div className="flex items-center justify-between gap-2 p-2.5">
                    <span className="text-[11px] font-semibold text-emerald-700">Video siap</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInput.current?.click()}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-amber-800 text-white hover:bg-amber-900 transition cursor-pointer"
                      >
                        Ganti Video
                      </button>
                      <button
                        type="button"
                        onClick={() => onChange("", "")}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-bold border border-stone-300 text-stone-700 hover:bg-stone-50 transition cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {!hasUpload && !busy && (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="w-full p-4 border-2 border-dashed border-amber-300 rounded-xl bg-white text-xs font-bold text-amber-900 hover:bg-amber-50 transition cursor-pointer"
                >
                  Pilih File Video
                </button>
              )}

              {busy && (
                <div className="p-3 bg-white border border-amber-200 rounded-xl space-y-2" role="status">
                  <div className="flex justify-between text-[11px] font-semibold text-amber-900">
                    <span>{phase === "uploading" ? "Mengunggah…" : "Memeriksa video…"}</span>
                    {phase === "uploading" && <span>{progress}%</span>}
                  </div>
                  <div className="h-1.5 bg-amber-100 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-700 transition-all" style={{ width: `${phase === "uploading" ? progress : 100}%` }} />
                  </div>
                </div>
              )}

              <input
                ref={fileInput}
                type="file"
                accept="video/mp4,video/quicktime,.mp4,.mov"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void handleFile(file);
                }}
              />
            </>
          )}

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-800 leading-relaxed" role="alert">
              {error}
            </div>
          )}

          <details className="bg-white border border-stone-200 rounded-xl">
            <summary className="px-3 py-2.5 text-[11px] font-bold text-stone-800 cursor-pointer select-none">Cara mengecilkan ukuran video</summary>
            <ul className="px-3 pb-3 space-y-2 text-[11px] text-stone-600 leading-relaxed list-disc pl-7">
              <li>
                <strong>Laptop:</strong> pasang HandBrake (gratis), pilih preset <em>Fast 720p30</em>, di tab <em>Video</em> pilih <em>Avg Bitrate</em> lalu isi{" "}
                <code className="font-mono">{suggestedBitrateKbps(limits)}</code>, kemudian klik <em>Start</em>.
              </li>
              <li>
                <strong>HP:</strong> buka video di CapCut atau aplikasi edit sejenis, pilih resolusi 720p saat ekspor, dan pilih bitrate yang paling rendah.
              </li>
              <li>
                <strong>iPhone:</strong> supaya rekaman berikutnya langsung bisa dipakai, buka Pengaturan → Kamera → Format → <strong>Paling Kompatibel</strong>.
              </li>
            </ul>
            <p className="px-3 pb-3 text-[11px] text-stone-600">
              Tidak mau repot? Pakai tab <strong>Link YouTube / Vimeo</strong> saja.
            </p>
          </details>
        </div>
      )}
    </div>
  );
}
