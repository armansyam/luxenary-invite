"use client";

import React, { useState, useRef } from "react";
import { useFeedback } from "@/components/ui/Feedback";
import { resolveInvitationDisplayName } from "@/lib/invitationUtils";
import { getPrimaryEventDateString } from "@/lib/lifecycleDates";
import { MomentCoverImage } from "@/app/components/features/GuestMomentOpening";
import OpeningPreview, { type ClientOpeningTemplate, type OpeningPreviewState } from "@/components/openingTemplate/OpeningPreview";
import { applyOpeningOverrides, DEFAULT_OPENING_TEMPLATE_KEY } from "@/lib/openingTemplate/spec";

export interface GuestOpeningSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  invitation: any;
  shareMomentUrl: string;
  /** Template Layar Pembuka aktif (tab admin Fitur & Tampilan), dimuat dasbor Momen. */
  templates: ClientOpeningTemplate[];
  onInvitationUpdated?: (updatedInv: any) => void;
}

/** Kalimat contoh di kolom petunjuk; layar tamu baru memakai kalimat klien setelah klien menyimpannya. */
const DEFAULT_INSTRUCTION = "Pindai kode QR untuk mengabadikan momen istimewa dari sudut pandang Anda.";

export default function GuestOpeningSetupModal({
  isOpen,
  onClose,
  invitation,
  shareMomentUrl,
  templates,
  onInvitationUpdated,
}: GuestOpeningSetupModalProps) {
  const feedback = useFeedback();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Parse Feature Settings
  const initialFs: Record<string, any> = invitation?.featureSettings ?? {};
  const isFreeDraft = Boolean(invitation?.isFreeDraft);

  const [selectedOpeningLayout, setSelectedOpeningLayout] = useState<string>(
    initialFs?.memoriesOpeningLayout || DEFAULT_OPENING_TEMPLATE_KEY
  );
  const [previewState, setPreviewState] = useState<OpeningPreviewState>("active");
  const [instructionText, setInstructionText] = useState(initialFs?.memoriesCardInstruction || DEFAULT_INSTRUCTION);
  const defaultLandingCover = invitation?.media?.find((m: any) => m.mediaSlot === "LANDING_COVER")?.localPath || "";
  const [coverPhoto, setCoverPhoto] = useState<string>(
    initialFs?.memoriesCoverPhoto || defaultLandingCover
  );
  const [bgVideoUrl, setBgVideoUrl] = useState<string>(
    typeof initialFs?.openingBgVideo === "string" ? initialFs.openingBgVideo : ""
  );
  const [bgVideoMobileUrl, setBgVideoMobileUrl] = useState<string>(
    typeof initialFs?.openingBgVideoMobile === "string" ? initialFs.openingBgVideoMobile : ""
  );
  const [bgPosterUrl, setBgPosterUrl] = useState<string>(
    typeof initialFs?.openingBgPoster === "string" ? initialFs.openingBgPoster : ""
  );

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const coupleTitle = resolveInvitationDisplayName(invitation ?? {});
  const activeTemplate = templates.find((t) => t.key === selectedOpeningLayout)
    ?? templates.find((t) => t.key === DEFAULT_OPENING_TEMPLATE_KEY)
    ?? null;
  const resolvedOpeningSpec = activeTemplate
    ? applyOpeningOverrides(activeTemplate.spec, {
        bgPhoto: coverPhoto && coverPhoto !== defaultLandingCover ? coverPhoto : initialFs?.memoriesCoverPhoto || null,
        bgVideo: bgVideoUrl || null,
        bgVideoMobile: bgVideoMobileUrl || null,
        bgPoster: bgPosterUrl || null,
      }).spec
    : null;

  // Simpan Perubahan Pengaturan ke Database
  const persistFeatureSettings = async (overrides: Record<string, any>) => {
    if (!invitation?.id) return;
    setIsSavingSettings(true);
    try {
      // Hanya kunci layar pembuka: server menggabungkannya ke featureSettings tersimpan, sehingga pengaturan lain
      // yang diubah sejak modal dibuka tidak tertimpa salinan lama.
      const nextFs = {
        memoriesOpeningLayout: selectedOpeningLayout,
        memoriesCardInstruction: instructionText,
        memoriesCoverPhoto: coverPhoto,
        openingBgVideo: bgVideoUrl,
        openingBgVideoMobile: bgVideoMobileUrl,
        openingBgPoster: bgPosterUrl,
        ...overrides,
      };

      const res = await fetch(`/api/client/invitations/${invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featureSettings: nextFs }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        feedback.notify(data.error || "Pengaturan layar pembuka gagal disimpan.", "error");
        return;
      }
      const updated = data.invitation || data;
      if (onInvitationUpdated && updated) {
        onInvitationUpdated(updated);
      }
    } catch {
      feedback.notify("Koneksi terputus. Pengaturan layar pembuka belum tersimpan.", "error");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Upload Foto Khusus Opening
  const handleUploadCoverPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !invitation?.id) return;

    setIsUploadingPhoto(true);
    setStatusNotice(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("invitationId", invitation.id);
      formData.append("slot", "MEMORIES_COVER");

      const uploadRes = await fetch("/api/client/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        const err = await uploadRes.json().catch(() => ({ error: "Gagal mengunggah foto cover." }));
        throw new Error(err.error || "Gagal mengunggah foto cover.");
      }

      const uploadData = await uploadRes.json();
      const newPhotoUrl = uploadData.url || uploadData.localPath;

      if (!newPhotoUrl) {
        throw new Error("Tautan foto tidak ditemukan pada respons server.");
      }

      setCoverPhoto(newPhotoUrl);
      await persistFeatureSettings({ memoriesCoverPhoto: newPhotoUrl });
      setStatusNotice("Foto pembuka berhasil diperbarui!");
    } catch (err: any) {
      feedback.notify(err.message || "Gagal mengunggah foto.", "error");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Upload Video Latar Layar Pembuka (maks 15 detik, loop mulus otomatis + 720p ponsel + poster)
  const handleUploadOpeningVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !invitation?.id || isUploadingVideo) return;

    setIsUploadingVideo(true);
    setStatusNotice(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("invitationId", invitation.id);
      formData.append("slot", "OPENING_BG_VIDEO");

      const uploadRes = await fetch("/api/client/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok || !uploadData.url) {
        throw new Error(uploadData.error || "Gagal mengunggah video latar pembuka.");
      }

      const nextVideo = uploadData.url;
      const nextMobile = typeof uploadData.mobileUrl === "string" ? uploadData.mobileUrl : nextVideo;
      const nextPoster = typeof uploadData.posterUrl === "string" ? uploadData.posterUrl : "";
      setBgVideoUrl(nextVideo);
      setBgVideoMobileUrl(nextMobile);
      setBgPosterUrl(nextPoster);
      await persistFeatureSettings({
        openingBgVideo: nextVideo,
        openingBgVideoMobile: nextMobile,
        openingBgPoster: nextPoster,
      });
      setStatusNotice("Video latar pembuka tersimpan (loop mulus otomatis)!");
    } catch (err: any) {
      feedback.notify(err.message || "Gagal mengunggah video latar.", "error");
    } finally {
      setIsUploadingVideo(false);
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  };

  const handleRemoveOpeningVideo = async () => {
    if (!invitation?.id || isUploadingVideo) return;
    setIsUploadingVideo(true);
    setStatusNotice(null);
    try {
      setBgVideoUrl("");
      setBgVideoMobileUrl("");
      setBgPosterUrl("");
      await persistFeatureSettings({
        openingBgVideo: "",
        openingBgVideoMobile: "",
        openingBgPoster: "",
      });
      setStatusNotice("Video latar dihapus; kembali ke foto sampul pembuka.");
    } finally {
      setIsUploadingVideo(false);
    }
  };

  // Pilih Model Layar Opening
  const handleSelectOpeningLayout = (layoutId: string) => {
    setSelectedOpeningLayout(layoutId);
    persistFeatureSettings({ memoriesOpeningLayout: layoutId });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full overflow-hidden border border-stone-200 flex flex-col max-h-[94vh]">
        {/* Modal Header */}
        <header className="px-6 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-stone-900 font-serif">
                  Pengaturan Layar Pembuka Tamu (/sharemoment)
                </h2>
                {isSavingSettings && (
                  <span className="text-[10px] text-amber-700 font-mono animate-pulse">Menyimpan...</span>
                )}
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                Pratinjau langsung di smartphone dan sesuaikan gaya visual penyambut tamu sebelum kamera dibuka.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center transition cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        {/* Status Notice */}
        {statusNotice && (
          <div className="bg-emerald-50 border-b border-emerald-100 px-6 py-2.5 text-xs text-emerald-800 font-medium flex items-center justify-between">
            <span>✓ {statusNotice}</span>
            <button type="button" onClick={() => setStatusNotice(null)} className="text-emerald-600 hover:text-emerald-900 text-xs cursor-pointer">✕</button>
          </div>
        )}

        {/* Modal Body: Two Columns */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* SISI KIRI: MOCKUP SMARTPHONE HP TAMU (Tanpa Card Wrapper) */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center py-2 select-none">
            {resolvedOpeningSpec ? (
              <OpeningPreview
                spec={resolvedOpeningSpec}
                coupleName={coupleTitle}
                coverUrl={coverPhoto || undefined}
                helperText={initialFs?.memoriesCardInstruction || instructionText !== DEFAULT_INSTRUCTION ? instructionText : null}
                eventDateLabel={getPrimaryEventDateString(invitation?.eventData)}
                state={previewState}
                width={250}
              />
            ) : (
              <div className="w-[262px] h-[553px] rounded-[28px] bg-stone-100 animate-pulse" aria-label="Memuat pratinjau" />
            )}
            <div className="mt-3 flex flex-wrap justify-center gap-1" role="group" aria-label="Keadaan pratinjau">
              {([["active", "Kamera dibuka"], ["pending", "Menunggu sesi"], ["finished", "Acara selesai"]] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPreviewState(value)}
                  aria-pressed={previewState === value}
                  className={`px-2.5 py-1 text-[11px] rounded-full border cursor-pointer ${previewState === value ? "bg-stone-900 text-white border-stone-900" : "border-stone-300 text-stone-600 hover:bg-stone-50"}`}
                >
                  {label}
                </button>
              ))}
            </div>

          </div>

          {/* SISI KANAN: SATU HALAMAN KONTROL LENGKAP (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Pilih Gaya Layar Pembuka */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-800 block">
                1. Pilih Gaya Visual Layar Pembuka:
              </label>
              <div className="space-y-2">
                {templates.length === 0 && <p className="text-xs text-stone-500">Memuat pilihan layar pembuka...</p>}
                {templates.map((op) => {
                  const isSelected = activeTemplate?.key === op.key;
                  return (
                    <button
                      key={op.key}
                      type="button"
                      onClick={() => handleSelectOpeningLayout(op.key)}
                      className={`w-full p-3 rounded-xl border text-left transition flex items-start justify-between cursor-pointer ${
                        isSelected
                          ? "border-amber-600 bg-amber-50/70 ring-2 ring-amber-500/20 shadow-xs"
                          : "border-stone-200 hover:border-stone-300 bg-white"
                      }`}
                    >
                      <div className="pr-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-stone-900">{op.name}</span>
                          {op.badge && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 uppercase">
                              {op.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500 mt-1 leading-snug">
                          {op.description}
                        </p>
                      </div>
                      {isSelected && (
                        <span className="text-amber-700 font-bold text-xs shrink-0 mt-0.5">✓ Terpilih</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Foto Khusus Layar Opening (Langsung di bawah gaya layar) */}
            <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/80 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-stone-800 block">
                    2. Foto Khusus Layar Pembuka:
                  </span>
                  <span className="text-[10px] text-stone-500">
                    Foto potret vertikal yang tampil di layar HP tamu
                  </span>
                </div>
                {isUploadingPhoto && (
                  <span className="text-[10px] text-amber-700 font-mono animate-pulse">Mengunggah...</span>
                )}
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-16 h-20 rounded-xl overflow-hidden border border-stone-300 bg-stone-200 shrink-0 shadow-inner relative">
                  <MomentCoverImage src={coverPhoto} alt="Cover" className="w-full h-full object-cover" />
                </div>

                <div className="space-y-1.5 flex-1 min-w-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadCoverPhoto}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingPhoto}
                    className="px-3 py-2 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
                  >
                    <svg className="w-4 h-4 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>{isUploadingPhoto ? "Mengunggah..." : "Unggah Foto Baru"}</span>
                  </button>
                  <p className="text-[10px] text-stone-400">
                    Format JPG, PNG, WEBP (Maksimal 5MB). Foto langsung tampak di Mockup HP.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200/80 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-stone-800">
                    Video Latar Pendek (Opsional · Loop Mulus ≤15 Detik)
                  </span>
                  {isUploadingVideo && (
                    <span className="text-[10px] text-amber-700 font-mono animate-pulse">Memproses...</span>
                  )}
                </div>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  onChange={handleUploadOpeningVideo}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    disabled={isUploadingVideo || isUploadingPhoto || isFreeDraft}
                    className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingVideo ? "Memproses Video..." : bgVideoUrl ? "Ganti Video Latar" : "Unggah Video (≤15d)"}
                  </button>
                  {bgVideoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveOpeningVideo}
                      disabled={isUploadingVideo || isUploadingPhoto}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      Hapus Video
                    </button>
                  )}
                </div>
                {isFreeDraft ? (
                  <p className="text-[10px] text-amber-800">
                    Unggah video latar tersedia setelah paket undangan diaktifkan.
                  </p>
                ) : bgVideoUrl ? (
                  <p className="text-[10px] text-emerald-700 font-medium">
                    Video latar aktif (tanpa suara, loop mulus otomatis + 720p ponsel &amp; poster WebP).
                  </p>
                ) : (
                  <p className="text-[10px] text-stone-400">
                    MP4/MOV/WebM maks 15 detik, tanpa suara, transisi putar ulang diperhalus otomatis &amp; ringan 720p di HP tamu.
                  </p>
                )}
              </div>
            </div>

            {/* 3. Teks Petunjuk Tamu */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-800 block">
                3. Kalimat Petunjuk untuk Tamu:
              </label>
              <input
                type="text"
                value={instructionText}
                onChange={(e) => setInstructionText(e.target.value)}
                onBlur={() => persistFeatureSettings({ memoriesCardInstruction: instructionText })}
                placeholder="Pindai kode QR untuk mengabadikan momen istimewa dari sudut pandang Anda."
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-amber-600 focus:ring-1 focus:ring-amber-600 bg-white"
              />
              <p className="text-[10px] text-stone-400">
                Teks ini ditampilkan tepat di bawah tombol buka kamera pada layar HP tamu.
              </p>
            </div>

            {/* 4. Tombol Aksi Simulasi */}
            <div className="pt-2 border-t border-stone-100">
              <a
                href={`${shareMomentUrl}?test=true`}
                target="_blank"
                rel="noreferrer"
                className="block w-full py-3 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold text-center rounded-xl transition cursor-pointer shadow-md flex items-center justify-center gap-2"
              >
                <span>Pratinjau Layar Opening Tamu (Mode Simulasi HP)</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
