"use client";

import { useEffect, useMemo, useState } from "react";
import { useFeedback } from "@/components/ui/Feedback";
import TableCardCanvas from "@/components/tableCard/TableCardCanvas";
import { resolveInvitationDisplayName } from "@/lib/invitationUtils";
import { qrInitials } from "@/lib/checkinQr";
import { formatPrimaryEventDate } from "@/lib/lifecycleDates";
import { loadCardImage, renderTableCardPng, type TableCardContent } from "@/lib/tableCard/render";
import { CARD_SIZES, type CardSize, type TableCardSpec } from "@/lib/tableCard/spec";

export interface PrintableQRCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  invitation: any;
  shareMomentUrl: string;
  onInvitationUpdated?: (updatedInv: any) => void;
  inline?: boolean;
}

/** Template dari tab admin "Fitur & Tampilan" (GET /api/client/invitations/{id}/card-templates). */
interface ClientCardTemplate {
  key: string;
  name: string;
  badge: string;
  description: string;
  spec: TableCardSpec;
}

export default function PrintableQRCardModal({
  isOpen,
  onClose,
  invitation,
  shareMomentUrl,
  onInvitationUpdated,
  inline = false,
}: PrintableQRCardModalProps) {
  const feedback = useFeedback();

  // Parse Feature Settings
  const initialFs: Record<string, any> = invitation?.featureSettings ?? {};

  const [selectedSize, setSelectedSize] = useState<CardSize>("A4");
  const [templates, setTemplates] = useState<ClientCardTemplate[]>([]);
  const [templatesError, setTemplatesError] = useState<string | null>(null);
  const [selectedCardLayout, setSelectedCardLayout] = useState<string>(initialFs?.memoriesCardLayout || "");

  const [eyebrowText, setEyebrowText] = useState(initialFs?.memoriesCardEyebrow || "KAMERA KENANGAN TAMU");
  const [instructionText, setInstructionText] = useState(
    initialFs?.memoriesCardInstruction || "Pindai kode QR untuk mengabadikan momen istimewa dari sudut pandang Anda."
  );

  const [isGeneratingPng, setIsGeneratingPng] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [qrImage, setQrImage] = useState<HTMLImageElement | null>(null);

  const hasValidDomain = !!(invitation?.subdomain?.trim() || invitation?.customDomain?.trim() || invitation?.invitationSlug?.trim());
  const isPublished = invitation?.status === "PUBLISHED" || invitation?.status === "EVENT_FINISHED";
  const canGenerateQr = hasValidDomain && isPublished && Boolean(shareMomentUrl && shareMomentUrl.trim());

  const coupleTitle = resolveInvitationDisplayName(invitation ?? {});

  // QR dibuat server (satu sumber dengan QR check-in undangan) agar inisial di tengahnya ikut tercetak di PNG.
  // Pernikahan 2 huruf (kedua mempelai), acara tunggal 1 huruf.
  const qrMark = qrInitials(invitation ?? {});
  const qrImageSrc = canGenerateQr
    ? `/api/public/qr?size=400${qrMark ? `&mark=${encodeURIComponent(qrMark)}` : ""}&data=${encodeURIComponent(shareMomentUrl)}`
    : "";

  // Format Tanggal Acara
  const eventDateFormatted = formatPrimaryEventDate(invitation?.eventData, { weekday: true })?.toUpperCase() ?? "HARI BAHAGIA KAMI";

  const invitationId: string | undefined = invitation?.id;
  useEffect(() => {
    if ((!isOpen && !inline) || !invitationId) return;
    let alive = true;
    fetch(`/api/client/invitations/${invitationId}/card-templates`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Gagal memuat desain kartu.");
        if (!alive) return;
        setTemplates(data.templates);
        setSelectedCardLayout((current) => (data.templates.some((t: ClientCardTemplate) => t.key === current) ? current : data.selectedKey));
        setTemplatesError(null);
      })
      .catch((err: Error) => alive && setTemplatesError(err.message));
    return () => {
      alive = false;
    };
  }, [isOpen, inline, invitationId]);

  useEffect(() => {
    if (!qrImageSrc) {
      setQrImage(null);
      return;
    }
    let alive = true;
    loadCardImage(qrImageSrc).then(
      (img) => alive && setQrImage(img),
      () => alive && setQrImage(null),
    );
    return () => {
      alive = false;
    };
  }, [qrImageSrc]);

  const activeTemplate = templates.find((t) => t.key === selectedCardLayout) ?? null;
  const cardContent = useMemo<TableCardContent>(
    () => ({ eyebrow: eyebrowText, title: coupleTitle, date: eventDateFormatted, instruction: instructionText, qr: qrImage }),
    [eyebrowText, coupleTitle, eventDateFormatted, instructionText, qrImage],
  );

  if (!isOpen && !inline) return null;

  // Simpan Perubahan Pengaturan ke Database
  const persistFeatureSettings = async (overrides: Record<string, any>) => {
    if (!invitation?.id) return;
    try {
      // Hanya kunci kartu: server menggabungkannya ke featureSettings tersimpan tanpa menimpa pengaturan lain.
      const nextFs = {
        memoriesCardLayout: selectedCardLayout,
        memoriesCardEyebrow: eyebrowText,
        memoriesCardInstruction: instructionText,
        ...overrides,
      };

      const res = await fetch(`/api/client/invitations/${invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featureSettings: nextFs }),
      });

      if (res.ok) {
        const updated = await res.json();
        if (onInvitationUpdated) onInvitationUpdated(updated);
        setStatusNotice("Pengaturan kartu berhasil disimpan!");
        setTimeout(() => setStatusNotice(null), 3000);
      } else {
        const data = await res.json().catch(() => ({}));
        feedback.notify(data.error || "Gagal menyimpan pengaturan kartu.", "error");
      }
    } catch {
      feedback.notify("Gagal menyimpan pengaturan kartu.", "error");
    }
  };

  // Pilih Model Kartu Cetak
  const handleSelectCardLayout = (layoutId: string) => {
    setSelectedCardLayout(layoutId);
    persistFeatureSettings({ memoriesCardLayout: layoutId });
  };

  // Ekspor Resolusi Tinggi 300 DPI Canvas
  const handleDownloadHighResPng = async () => {
    if (!canGenerateQr || !activeTemplate) return;
    setIsGeneratingPng(true);
    try {
      // QR dimuat ulang di sini: PNG tidak boleh tercetak tanpa QR hanya karena pratinjau belum selesai memuatnya.
      const qr = await loadCardImage(qrImageSrc);
      const dataUrl = await renderTableCardPng(activeTemplate.spec, { ...cardContent, qr }, selectedSize);
      const a = document.createElement("a");
      a.download = `Kartu-Meja-QR-${selectedSize}-${selectedCardLayout}-${invitation?.invitationSlug || "undangan"}.png`;
      a.href = dataUrl;
      a.click();
    } catch (err: any) {
      feedback.notify("Gagal mengunduh kartu cetak: " + err.message, "error");
    } finally {
      setIsGeneratingPng(false);
    }
  };

  const cardShell = (
    <div className={inline ? "bg-white rounded-2xl sm:rounded-3xl shadow-xs w-full overflow-hidden border border-stone-200/90 flex flex-col" : "bg-white rounded-3xl shadow-2xl max-w-4xl w-full overflow-hidden border border-stone-200 flex flex-col max-h-[92vh]"}>
        {/* Header */}
        <header className="px-4 sm:px-6 py-4 border-b border-stone-100 flex items-center justify-between gap-3 bg-stone-50/80">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <h2 className="text-base sm:text-lg font-bold text-stone-900 font-serif">
                Studio Desain Kartu Cetak & Standing Banner QR
              </h2>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Pilihan model kartu cetak barcode (A3, A4, A5, 4R) siap cetak 300 DPI untuk standing easel dan kartu tamu.
            </p>
          </div>

          {!inline && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </header>

        {/* Status Notice */}
        {statusNotice && (
          <div className="bg-emerald-50 border-b border-emerald-100 px-6 py-2.5 text-xs text-emerald-800 font-medium flex items-center justify-between">
            <span>✓ {statusNotice}</span>
          </div>
        )}

        {/* Body: Two Columns */}
        <div className={inline ? "p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" : "flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"}>
          {/* Left Column: Live Card Mockup & Preview (7 cols) */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center bg-stone-100/70 p-4 sm:p-6 rounded-2xl border border-stone-200/80">
            <div className="w-full max-w-[320px] sm:max-w-[340px]">
              {activeTemplate ? (
                <TableCardCanvas spec={activeTemplate.spec} content={cardContent} size={selectedSize} label={activeTemplate.name} />
              ) : (
                <p className="text-xs text-stone-500 text-center py-16">{templatesError ?? "Memuat desain kartu..."}</p>
              )}
            </div>

            <p className="text-[11px] text-stone-400 mt-3 text-center">
              {canGenerateQr
                ? "Pratinjau sama dengan hasil cetak."
                : !hasValidDomain ? "QR muncul setelah subdomain diatur di Terbit." : "QR muncul otomatis setelah undangan dipublikasikan."}{" "}
              Model <span className="font-semibold text-stone-700">{activeTemplate?.name ?? "-"}</span> · Ukuran{" "}
              <span className="font-semibold text-stone-700">{selectedSize}</span>
            </p>
          </div>

          {/* Right Column: Single Focused Print Controls (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* 1. Model Layout Kartu */}
            <div>
              <label className="text-xs font-bold text-stone-800 block mb-1.5">
                1. Pilih Desain / Model Layout Kartu:
              </label>
              {templatesError && <p className="text-[11px] text-rose-700 mb-1.5">{templatesError}</p>}
              <div className="grid grid-cols-2 gap-2">
                {templates.map((layout) => {
                  const isSelected = selectedCardLayout === layout.key;
                  return (
                    <button
                      key={layout.key}
                      type="button"
                      onClick={() => handleSelectCardLayout(layout.key)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? "border-amber-600 bg-amber-50/70 ring-2 ring-amber-500/20 shadow-xs"
                          : "border-stone-200 hover:border-stone-300 bg-white"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-xs font-bold text-stone-900 leading-tight">
                            {layout.name}
                          </span>
                        </div>
                        <p className="text-[10px] text-stone-500 leading-snug line-clamp-2">
                          {layout.description}
                        </p>
                      </div>
                      {isSelected && (
                        <span className="text-[10px] font-bold text-amber-700 mt-1">✓ Terpilih</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Ukuran Kertas */}
            <div>
              <label className="text-xs font-bold text-stone-800 block mb-1.5">
                2. Pilih Ukuran Format Cetak:
              </label>
              <div className="space-y-1.5">
                {(Object.keys(CARD_SIZES) as CardSize[]).map((sizeKey) => {
                  const preset = CARD_SIZES[sizeKey];
                  const isSelected = selectedSize === sizeKey;
                  return (
                    <button
                      key={sizeKey}
                      type="button"
                      onClick={() => setSelectedSize(sizeKey)}
                      className={`w-full p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? "border-amber-600 bg-amber-50/60 ring-2 ring-amber-500/20"
                          : "border-stone-200 hover:border-stone-300 bg-white"
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold text-stone-900">{preset.name}</span>
                        <span className="text-[10px] font-mono text-stone-500 ml-1.5">
                          {preset.dimensions}
                        </span>
                      </div>
                      {isSelected && <span className="text-amber-600 text-xs font-bold">✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Teks Kartu & Standing Banner Kustom */}
            <div className="space-y-2 pt-1 border-t border-stone-100">
              <label className="text-xs font-bold text-stone-800 block">
                3. Kustomisasi Teks Kartu &amp; Standing Banner:
              </label>
              <div>
                <span className="text-[10px] font-bold text-stone-600 block mb-0.5">Teks Header / Eyebrow:</span>
                <input
                  type="text"
                  value={eyebrowText}
                  onChange={(e) => setEyebrowText(e.target.value)}
                  onBlur={() => persistFeatureSettings({ memoriesCardEyebrow: eyebrowText })}
                  placeholder="KAMERA KENANGAN TAMU"
                  className="w-full px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-bold text-stone-900 uppercase focus:outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <span className="text-[10px] font-bold text-stone-600 block mb-0.5">Kalimat Petunjuk Tamu:</span>
                <input
                  type="text"
                  value={instructionText}
                  onChange={(e) => setInstructionText(e.target.value)}
                  onBlur={() => persistFeatureSettings({ memoriesCardInstruction: instructionText })}
                  placeholder="Pindai kode QR untuk mengabadikan momen istimewa dari sudut pandang Anda."
                  className="w-full px-3 py-1.5 border border-stone-300 rounded-lg text-xs text-stone-900 focus:outline-none focus:border-amber-600"
                />
              </div>
            </div>

            {/* 4. Tombol Export */}
            <div className="pt-2 space-y-2.5">
              {!canGenerateQr && (
                <div className="p-3 bg-amber-50/90 border border-amber-200/80 rounded-xl flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" strokeWidth="2" />
                      <path d="M7 11V7a5 5 0 0110 0v4" strokeWidth="2" />
                    </svg>
                  </div>
                  <div className="text-[11px] text-amber-900 leading-snug">
                    {!hasValidDomain ? (
                      <>
                        <strong>Subdomain Belum Ditentukan:</strong> Harap tentukan subdomain undangan Anda terlebih dahulu di menu <em>Pengaturan</em> agar barcode resmi dapat diterbitkan.
                      </>
                    ) : (
                      <>
                        <strong>Undangan Masih DRAFT:</strong> Barcode resmi siap cetak otomatis diterbitkan setelah Anda mempublikasikan undangan di Studio Editor.
                      </>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleDownloadHighResPng}
                disabled={isGeneratingPng || !canGenerateQr || !activeTemplate}
                className={`w-full py-3 font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 ${
                  canGenerateQr && activeTemplate && !isGeneratingPng
                    ? "bg-amber-600 hover:bg-amber-700 active:scale-[0.99] text-white cursor-pointer"
                    : "bg-stone-200 text-stone-400 cursor-not-allowed border border-stone-300/60 shadow-none"
                }`}
              >
                {isGeneratingPng ? (
                  <span>Menyiapkan Berkas 300 DPI...</span>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Unduh Desain Siap Cetak (300 DPI)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => canGenerateQr && window.print()}
                disabled={!canGenerateQr}
                className={`w-full py-2 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 ${
                  canGenerateQr
                    ? "bg-stone-100 hover:bg-stone-200 text-stone-700 cursor-pointer"
                    : "bg-stone-100 text-stone-400 cursor-not-allowed"
                }`}
              >
                <span>Cetak via Print Dialog Browser</span>
              </button>
            </div>
          </div>
        </div>
    </div>
  );

  if (inline) return cardShell;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm overflow-y-auto">
      {cardShell}
    </div>
  );
}
