"use client";

import { useState } from "react";
import { resolveEffectiveInvitationUrl } from "@/lib/domainUtils";
import { RSVP_NAME_MAX } from "@/lib/rsvpStatus";
import { useFeedback } from "@/components/ui/Feedback";

interface ManualGuestLinkCardProps {
  invitation: {
    status?: string | null;
    customDomain?: string | null;
    subdomain?: string | null;
    invitationSlug?: string | null;
  } | null;
  /** Paket memuat QR check-in: halaman undangan membuat QR dari nama di `?to=`. */
  hasQrCheckin: boolean;
  /** Teks WhatsApp dari template aktif, tanpa baris jumlah pax. */
  buildWaText: (guestName: string) => string;
}

/**
 * Tautan personal tanpa mencatat tamu: nama di parameter `?to=` dibaca undangan untuk sampul dan isian RSVP.
 * Nama yang diketik tidak disimpan ke database.
 */
export function ManualGuestLinkCard({ invitation, hasQrCheckin, buildWaText }: ManualGuestLinkCardProps) {
  const feedback = useFeedback();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  const isPublished = invitation?.status === "PUBLISHED" || invitation?.status === "EVENT_FINISHED";
  const trimmed = name.trim();
  const baseUrl = isPublished
    ? resolveEffectiveInvitationUrl({
        customDomain: invitation?.customDomain,
        subdomain: invitation?.subdomain,
        invitationSlug: invitation?.invitationSlug,
      }).url
    : "";
  const guestUrl =
    isPublished && trimmed
      ? resolveEffectiveInvitationUrl({
          customDomain: invitation?.customDomain,
          subdomain: invitation?.subdomain,
          invitationSlug: invitation?.invitationSlug,
          guestSlug: trimmed,
        }).url
      : "";
  const exampleUrl = baseUrl ? `${baseUrl.replace(/\/+$/, "")}/?to=Bapak%20Andi` : "https://alamat-undangan-anda/?to=Bapak%20Andi";

  const copyLink = () => {
    if (!guestUrl) return;
    navigator.clipboard.writeText(guestUrl).then(
      () => feedback.notify(`Tautan untuk ${trimmed} disalin.`, "success"),
      () => feedback.notify("Tautan gagal disalin. Salin manual dari kotak di atas.", "error"),
    );
  };

  const waHref = guestUrl ? `https://api.whatsapp.com/send?text=${encodeURIComponent(buildWaText(trimmed))}` : "";

  return (
    <div className="bg-white border border-stone-200 rounded-2xl shadow-2xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full p-4 flex items-start sm:items-center justify-between gap-3 text-left cursor-pointer"
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-stone-900">Tautan tanpa daftar tamu</h3>
            <p className="text-[11px] text-stone-600 mt-0.5 leading-relaxed">
              Tidak wajib menambah tamu. Nama di belakang <code className="font-mono text-stone-800">?to=</code> langsung tampil di sampul undangan.
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1 text-[11px] font-bold text-amber-800 shrink-0">
          <span className="hidden sm:inline">{open ? "Tutup" : "Buat tautan"}</span>
          <svg className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-stone-100 space-y-3">
          <div className="text-[11px] text-stone-600 leading-relaxed space-y-1 pt-3">
            <p>Contoh: ganti teks setelah <code className="font-mono text-stone-800">?to=</code> dengan nama tamu, lalu kirim tautannya.</p>
            <p className="font-mono text-[11px] text-stone-800 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 break-all">{exampleUrl}</p>
            {!isPublished && <p className="text-amber-900/80">Tautan aktif setelah undangan diterbitkan di Pengaturan.</p>}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="manual-guest-name" className="sr-only">Nama tamu</label>
            <input
              id="manual-guest-name"
              type="text"
              value={name}
              maxLength={RSVP_NAME_MAX}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ketik nama tamu, mis. Bapak Andi & Keluarga"
              className="flex-1 min-w-0 px-3.5 py-2.5 border border-stone-200 rounded-lg text-base sm:text-xs bg-stone-50 text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition"
            />
            <div className="grid grid-cols-2 sm:flex gap-2">
              <button
                type="button"
                onClick={copyLink}
                disabled={!guestUrl}
                className="px-3.5 py-2.5 sm:py-2 bg-white hover:bg-stone-50 text-stone-900 border border-stone-300 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5 text-stone-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span>Salin tautan</span>
              </button>
              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2.5 sm:py-2 bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold rounded-lg transition flex items-center justify-center shadow-2xs whitespace-nowrap"
                >
                  Kirim ke WhatsApp
                </a>
              ) : (
                <span
                  aria-disabled="true"
                  className="px-3.5 py-2.5 sm:py-2 bg-amber-800 text-white text-xs font-bold rounded-lg opacity-45 cursor-not-allowed flex items-center justify-center whitespace-nowrap"
                >
                  Kirim ke WhatsApp
                </span>
              )}
            </div>
          </div>

          {guestUrl && (
            <p className="font-mono text-[11px] text-stone-800 bg-amber-50/60 border border-amber-200/70 rounded-lg px-3 py-2 break-all">{guestUrl}</p>
          )}

          <p className="text-[11px] text-stone-500 leading-relaxed">
            {hasQrCheckin
              ? "Tamu dari tautan ini tetap mendapat QR check-in di undangannya. Saat dipindai resepsionis, namanya otomatis tercatat sebagai tamu kategori Umum. Nama yang Anda ketik di sini tidak disimpan; tamu baru masuk daftar setelah check-in. Pakai nama yang berbeda untuk setiap tamu. "
              : "Nama yang Anda ketik di sini hanya dipakai untuk tautan dan pesan WhatsApp, dan tidak disimpan. "}
            Untuk mengatur kategori atau melihat status kirim sebelum acara, gunakan <span className="font-bold text-stone-700">Tambah Tamu</span>.
          </p>
        </div>
      )}
    </div>
  );
}
