"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { resolveEffectiveInvitationUrl } from "@/lib/domainUtils";
import { STAFF_PIN_PATTERN } from "@/lib/invitationUtils";
import { useFeedback } from "@/components/ui/Feedback";
import WelcomeScreenPicker from "@/components/client/settings/WelcomeScreenPicker";

/**
 * Panel sub-tab Fitur -> Resepsionis: tautan portal resepsionis & layar sapa,
 * pengaturan PIN keamanan panitia (dipindah dari TechnicalSettingsSection), dan pemilih Layar Sapa TV.
 */
export default function ReceptionistFeaturePanel({
  invitation,
  onInvitationUpdated,
}: {
  invitation: any;
  onInvitationUpdated: (updatedInv: any) => void;
}) {
  const feedback = useFeedback();
  const [staffPin, setStaffPin] = useState<string>(invitation?.staffPin || "");
  const [isEditingPin, setIsEditingPin] = useState(false);
  const [savingPin, setSavingPin] = useState(false);
  const [pinSaved, setPinSaved] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    setStaffPin(invitation?.staffPin || "");
    setIsEditingPin(false);
    setPinError(null);
  }, [invitation?.id, invitation?.staffPin]);

  const status = String(invitation?.status || "DRAFT").toUpperCase();
  const isArchivedOrTakenDown = status === "ARCHIVED" || status === "TAKEN_DOWN";
  const isReceptionistActive = status === "PUBLISHED" || status === "EVENT_FINISHED";
  const isStaffPinValid = STAFF_PIN_PATTERN.test(staffPin.trim());

  const resolvedBase = isReceptionistActive
    ? resolveEffectiveInvitationUrl({
        customDomain: invitation?.customDomain,
        subdomain: invitation?.subdomain,
        invitationSlug: invitation?.invitationSlug,
      }).url.replace(/\/+$/, "")
    : "";
  const scannerUrl = resolvedBase ? `${resolvedBase}/receptionist` : "";
  const welcomeUrl = resolvedBase ? `${resolvedBase}/welcome` : "";

  const handleCopyText = async (text: string, message: string) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      feedback.notify(message, "success");
    } catch {
      feedback.notify("Gagal menyalin ke clipboard.", "error");
    }
  };

  const handleSavePin = async () => {
    if (!invitation?.id || savingPin || !isStaffPinValid) return;
    setSavingPin(true);
    setPinError(null);
    try {
      const res = await fetch(`/api/client/invitations/${invitation.id}/staff-pin`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffPin: staffPin.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPinError(data.error || "Gagal menyimpan PIN panitia.");
        return;
      }
      const nextPin = data.staffPin ?? staffPin.trim();
      setStaffPin(nextPin);
      setIsEditingPin(false);
      setPinSaved(true);
      onInvitationUpdated({ ...invitation, staffPin: nextPin });
      feedback.notify("PIN Keamanan Panitia tersimpan.", "success");
      setTimeout(() => setPinSaved(false), 3000);
    } catch {
      setPinError("Terjadi kesalahan jaringan saat menyimpan PIN.");
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Tautan Portal Resepsionis & Layar Sapa TV */}
      <section className="bg-white p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-stone-900">Portal Resepsionis &amp; Layar Sapa</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Buka di tablet/laptop petugas penerima tamu dan TV/proyektor pintu masuk menggunakan PIN Panitia.
            </p>
          </div>
          {!isReceptionistActive && (
            <Link
              href="/dashboard/settings"
              className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition self-start sm:self-auto shrink-0"
            >
              Terbitkan Undangan
            </Link>
          )}
        </div>

        {!isReceptionistActive || !scannerUrl ? (
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs text-stone-600 leading-relaxed">
            Tautan Portal Resepsionis (<code className="font-mono text-stone-800">/receptionist</code>) dan Layar Sapa TV (<code className="font-mono text-stone-800">/welcome</code>) aktif setelah undangan diterbitkan di menu{" "}
            <Link href="/dashboard/settings" className="font-bold text-amber-900 underline underline-offset-2">
              Terbit
            </Link>
            . Anda tetap dapat mengatur PIN Panitia dan tampilan Layar Sapa dari sekarang.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex flex-col justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  <h3 className="text-xs font-bold text-emerald-950">Scanner Check-In Petugas</h3>
                </div>
                <p className="text-[11px] font-mono text-emerald-900/80 break-all">{scannerUrl}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      `Tautan Portal Resepsionis: ${scannerUrl}\nPIN Akses: ${invitation?.staffPin || ""}`,
                      "Tautan Scanner & PIN disalin untuk Panitia / WO.",
                    )
                  }
                  className="px-3 py-1.5 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold rounded-lg transition cursor-pointer"
                >
                  Salin Info WO
                </button>
                <a
                  href={scannerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg transition"
                >
                  Buka Scanner
                </a>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/90 flex flex-col justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-700" />
                  <h3 className="text-xs font-bold text-stone-900">Layar Sapa TV (/welcome)</h3>
                </div>
                <p className="text-[11px] font-mono text-stone-600 break-all">{welcomeUrl}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      `Tautan Layar Sapa TV: ${welcomeUrl}\nPIN Akses: ${invitation?.staffPin || ""}`,
                      "Tautan Layar Sapa TV & PIN berhasil disalin.",
                    )
                  }
                  className="px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs font-bold rounded-lg transition cursor-pointer"
                >
                  Salin Tautan &amp; PIN
                </button>
                <a
                  href={welcomeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-lg transition"
                >
                  Buka Layar Sapa
                </a>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* PIN Keamanan Panitia (dipindah dari TechnicalSettingsSection) */}
      <section className="bg-white p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-stone-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-stone-900">PIN Keamanan Panitia</h3>
            <p className="text-xs text-stone-500">Sandi rahasia (4–10 huruf/angka) untuk mengakses Resepsionis, Booth, dan Proyektor</p>
          </div>
          {!isArchivedOrTakenDown ? (
            <button
              type="button"
              onClick={() => {
                setIsEditingPin((v) => !v);
                setPinError(null);
              }}
              className="px-3 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold rounded-lg text-xs transition cursor-pointer shrink-0"
            >
              {isEditingPin ? "Tutup" : "Edit"}
            </button>
          ) : (
            <span className="px-2.5 py-1 bg-stone-100 text-stone-500 border border-stone-200 font-semibold rounded-lg text-[10px]">
              Terkunci
            </span>
          )}
        </div>

        {pinError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
            {pinError}
          </div>
        )}

        {!isEditingPin || isArchivedOrTakenDown ? (
          <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">PIN Saat Ini:</span>
              <span className="inline-block mt-1 text-lg font-mono font-black tracking-widest text-amber-900">
                {staffPin || "—"}
              </span>
            </div>
            {!isArchivedOrTakenDown && (
              <button
                type="button"
                onClick={() => {
                  setIsEditingPin(true);
                  setPinError(null);
                }}
                className="text-xs font-bold text-stone-600 hover:text-stone-900 underline cursor-pointer self-start sm:self-auto"
              >
                Ubah PIN
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4 pt-1">
            <div>
              <label htmlFor="client-staff-pin-input" className="block text-[11px] font-bold text-stone-700 mb-1">
                Masukkan PIN Baru
              </label>
              <input
                id="client-staff-pin-input"
                type="text"
                maxLength={10}
                value={staffPin}
                onChange={(e) => setStaffPin(e.target.value)}
                placeholder="Contoh: 123456"
                className="w-full py-3 px-4 rounded-xl border border-stone-200 bg-stone-50 text-base sm:text-sm font-mono font-bold focus:outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-700/20 transition"
              />
              <p className={`text-[11px] mt-1.5 ${isStaffPinValid ? "text-stone-500" : "text-rose-600"}`}>
                4–10 karakter, huruf atau angka saja. Akan diminta saat membuka link fitur operasional.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
              {pinSaved && (
                <span className="text-xs text-emerald-700 font-semibold">Tersimpan</span>
              )}
              <button
                type="button"
                onClick={handleSavePin}
                disabled={savingPin || !isStaffPinValid}
                className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
              >
                {savingPin ? "Menyimpan..." : "Simpan PIN"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Pemilih Template Layar Sapa TV (dipindah dari /dashboard/settings) */}
      {invitation && <WelcomeScreenPicker invitation={invitation} onSaved={onInvitationUpdated} />}
    </div>
  );
}
