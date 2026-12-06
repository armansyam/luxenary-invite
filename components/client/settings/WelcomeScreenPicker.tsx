"use client";

import { useEffect, useRef, useState } from "react";
import { useFeedback } from "@/components/ui/Feedback";
import WelcomePreview, { type ClientWelcomeTemplate, type WelcomePreviewState } from "@/components/welcomeTemplate/WelcomePreview";
import { resolveInvitationDisplayName } from "@/lib/invitationUtils";
import { applyWelcomeOverrides, DEFAULT_WELCOME_TEMPLATE_KEY, type WelcomeBgAnimation } from "@/lib/welcomeTemplate/spec";

const BG_ANIM_OPTIONS: ReadonlyArray<{ id: WelcomeBgAnimation; label: string; desc: string }> = [
  { id: "none", label: "Tanpa animasi", desc: "Latar tenang tanpa gerak (bawaan)." },
  { id: "mist", label: "Kabut cahaya", desc: "Cahaya lembut bergerak perlahan di latar." },
  { id: "gold_dust", label: "Debu emas", desc: "Partikel cahaya halus melayang ke atas." },
];

/**
 * Pilihan tampilan Layar Sapa TV (/welcome) untuk undangan ini, dari template aktif di tab admin "Fitur & Tampilan".
 * Disimpan di `featureSettings.welcomeScreenLayout`; boleh diubah setelah undangan terbit.
 */
export default function WelcomeScreenPicker({ invitation, onSaved }: { invitation: any; onSaved: (inv: any) => void }) {
  const feedback = useFeedback();
  const [templates, setTemplates] = useState<ClientWelcomeTemplate[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<WelcomePreviewState>("idle");
  const [greetingInput, setGreetingInput] = useState<string>(() =>
    typeof invitation?.featureSettings?.welcomeGreetingText === "string" ? invitation.featureSettings.welcomeGreetingText : "",
  );
  const [bgPhotoUrl, setBgPhotoUrl] = useState<string>(() =>
    typeof invitation?.featureSettings?.welcomeBgPhoto === "string" ? invitation.featureSettings.welcomeBgPhoto : "",
  );
  const [bgVideoUrl, setBgVideoUrl] = useState<string>(() =>
    typeof invitation?.featureSettings?.welcomeBgVideo === "string" ? invitation.featureSettings.welcomeBgVideo : "",
  );
  const [bgVideoMobileUrl, setBgVideoMobileUrl] = useState<string>(() =>
    typeof invitation?.featureSettings?.welcomeBgVideoMobile === "string" ? invitation.featureSettings.welcomeBgVideoMobile : "",
  );
  const [bgPosterUrl, setBgPosterUrl] = useState<string>(() =>
    typeof invitation?.featureSettings?.welcomeBgPoster === "string" ? invitation.featureSettings.welcomeBgPoster : "",
  );
  const [bgAnimation, setBgAnimation] = useState<WelcomeBgAnimation>(() => {
    const v = invitation?.featureSettings?.welcomeBgAnimation;
    return v === "mist" || v === "gold_dust" || v === "none" ? v : "none";
  });
  const [arrivalShimmer, setArrivalShimmer] = useState<boolean>(() => Boolean(invitation?.featureSettings?.welcomeArrivalShimmer));
  const [savingAnim, setSavingAnim] = useState(false);
  const [savingGreeting, setSavingGreeting] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testModalState, setTestModalState] = useState<WelcomePreviewState>("idle");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const invitationId: string | undefined = invitation?.id;
  const isFreeDraft = Boolean(invitation?.isFreeDraft);

  useEffect(() => {
    setGreetingInput(typeof invitation?.featureSettings?.welcomeGreetingText === "string" ? invitation.featureSettings.welcomeGreetingText : "");
    setBgPhotoUrl(typeof invitation?.featureSettings?.welcomeBgPhoto === "string" ? invitation.featureSettings.welcomeBgPhoto : "");
    setBgVideoUrl(typeof invitation?.featureSettings?.welcomeBgVideo === "string" ? invitation.featureSettings.welcomeBgVideo : "");
    setBgVideoMobileUrl(typeof invitation?.featureSettings?.welcomeBgVideoMobile === "string" ? invitation.featureSettings.welcomeBgVideoMobile : "");
    setBgPosterUrl(typeof invitation?.featureSettings?.welcomeBgPoster === "string" ? invitation.featureSettings.welcomeBgPoster : "");
    const v = invitation?.featureSettings?.welcomeBgAnimation;
    setBgAnimation(v === "mist" || v === "gold_dust" || v === "none" ? v : "none");
    setArrivalShimmer(Boolean(invitation?.featureSettings?.welcomeArrivalShimmer));
  }, [
    invitation?.id,
    invitation?.featureSettings?.welcomeGreetingText,
    invitation?.featureSettings?.welcomeBgPhoto,
    invitation?.featureSettings?.welcomeBgVideo,
    invitation?.featureSettings?.welcomeBgVideoMobile,
    invitation?.featureSettings?.welcomeBgPoster,
    invitation?.featureSettings?.welcomeBgAnimation,
    invitation?.featureSettings?.welcomeArrivalShimmer,
  ]);

  useEffect(() => {
    if (!isTestModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsTestModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isTestModalOpen]);

  useEffect(() => {
    if (!invitationId) return;
    let alive = true;
    fetch(`/api/client/invitations/${invitationId}/card-templates?kind=WELCOME`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Gagal memuat tampilan layar sapa.");
        if (!alive) return;
        setTemplates(data.templates);
        setSelectedKey(data.selectedKey);
        setLoadError(null);
      })
      .catch((err: Error) => alive && setLoadError(err.message));
    return () => {
      alive = false;
    };
  }, [invitationId]);

  const active = templates.find((t) => t.key === selectedKey) ?? templates.find((t) => t.key === DEFAULT_WELCOME_TEMPLATE_KEY) ?? null;
  const resolvedPreview = active
    ? applyWelcomeOverrides(active.spec, {
        greetingText: greetingInput,
        bgPhoto: bgPhotoUrl || null,
        bgVideo: bgVideoUrl || null,
        bgVideoMobile: bgVideoMobileUrl || null,
        bgPoster: bgPosterUrl || null,
        bgAnimation,
        arrivalShimmer,
      })
    : null;
  const names = resolveInvitationDisplayName(invitation ?? {});
  const initials = names.split("&").map((part) => part.trim().charAt(0).toUpperCase()).filter(Boolean).join(" & ");
  const fs = invitation?.featureSettings ?? {};
  const coverUrl: string | null = fs.memoriesCoverPhoto || invitation?.media?.find((m: any) => m.mediaSlot === "LANDING_COVER")?.localPath || null;
  const storedGreeting = typeof fs.welcomeGreetingText === "string" ? fs.welcomeGreetingText : "";

  async function patchWelcomeFields(patch: Record<string, unknown>, successMsg: string) {
    if (!invitationId) return false;
    const res = await fetch(`/api/client/invitations/${invitationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featureSettings: patch }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Gagal menyimpan pengaturan layar sapa.");
    const updated = data.invitation || data;
    onSaved(updated);
    feedback.notify(successMsg, "success");
    return true;
  }

  async function saveGreeting(nextText: string) {
    if (!invitationId || savingGreeting) return;
    setSavingGreeting(true);
    try {
      const trimmed = nextText.trim().slice(0, 60);
      await patchWelcomeFields(
        { welcomeGreetingText: trimmed },
        trimmed ? "Teks sapaan layar TV tersimpan." : "Teks sapaan dikembalikan ke bawaan template.",
      );
      setGreetingInput(trimmed);
    } catch (err) {
      feedback.notify((err as Error).message, "error");
    } finally {
      setSavingGreeting(false);
    }
  }

  async function handleUploadBg(file: File) {
    if (!invitationId || uploadingBg) return;
    setUploadingBg(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("invitationId", invitationId);
      form.append("slot", "WELCOME_BG");
      const res = await fetch("/api/client/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) throw new Error(data?.error || "Gagal mengunggah foto latar.");
      await patchWelcomeFields({ welcomeBgPhoto: data.url }, "Foto latar Layar Sapa TV tersimpan.");
      setBgPhotoUrl(data.url);
    } catch (err) {
      feedback.notify((err as Error).message, "error");
    } finally {
      setUploadingBg(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemoveBg() {
    if (!invitationId || uploadingBg) return;
    setUploadingBg(true);
    try {
      await patchWelcomeFields({ welcomeBgPhoto: "" }, "Foto latar dihapus; kembali ke latar bawaan template.");
      setBgPhotoUrl("");
    } catch (err) {
      feedback.notify((err as Error).message, "error");
    } finally {
      setUploadingBg(false);
    }
  }

  async function handleUploadVideo(file: File) {
    if (!invitationId || uploadingVideo) return;
    setUploadingVideo(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("invitationId", invitationId);
      form.append("slot", "WELCOME_BG_VIDEO");
      const res = await fetch("/api/client/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) throw new Error(data?.error || "Gagal mengunggah video latar.");
      const nextMobile = typeof data.mobileUrl === "string" ? data.mobileUrl : data.url;
      const nextPoster = typeof data.posterUrl === "string" ? data.posterUrl : "";
      await patchWelcomeFields(
        {
          welcomeBgVideo: data.url,
          welcomeBgVideoMobile: nextMobile,
          welcomeBgPoster: nextPoster,
        },
        "Video latar Layar Sapa TV tersimpan (loop mulus otomatis).",
      );
      setBgVideoUrl(data.url);
      setBgVideoMobileUrl(nextMobile);
      setBgPosterUrl(nextPoster);
    } catch (err) {
      feedback.notify((err as Error).message, "error");
    } finally {
      setUploadingVideo(false);
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  }

  async function handleRemoveVideo() {
    if (!invitationId || uploadingVideo) return;
    setUploadingVideo(true);
    try {
      await patchWelcomeFields(
        { welcomeBgVideo: "", welcomeBgVideoMobile: "", welcomeBgPoster: "" },
        "Video latar dihapus.",
      );
      setBgVideoUrl("");
      setBgVideoMobileUrl("");
      setBgPosterUrl("");
    } catch (err) {
      feedback.notify((err as Error).message, "error");
    } finally {
      setUploadingVideo(false);
    }
  }

  async function saveAnimation(next: WelcomeBgAnimation) {
    if (!invitationId || savingAnim || next === bgAnimation) return;
    const prev = bgAnimation;
    setBgAnimation(next);
    setSavingAnim(true);
    try {
      await patchWelcomeFields({ welcomeBgAnimation: next }, "Animasi latar Layar Sapa TV tersimpan.");
    } catch (err) {
      setBgAnimation(prev);
      feedback.notify((err as Error).message, "error");
    } finally {
      setSavingAnim(false);
    }
  }

  async function toggleArrivalShimmer() {
    if (!invitationId || savingAnim) return;
    const prev = arrivalShimmer;
    const next = !prev;
    setArrivalShimmer(next);
    setSavingAnim(true);
    try {
      await patchWelcomeFields(
        { welcomeArrivalShimmer: next },
        next ? "Kilau kedatangan tamu diaktifkan." : "Kilau kedatangan tamu dimatikan.",
      );
    } catch (err) {
      setArrivalShimmer(prev);
      feedback.notify((err as Error).message, "error");
    } finally {
      setSavingAnim(false);
    }
  }

  async function choose(key: string) {
    if (!invitationId || key === selectedKey) return;
    const previous = selectedKey;
    setSelectedKey(key);
    setSaving(true);
    try {
      const res = await fetch(`/api/client/invitations/${invitationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featureSettings: { welcomeScreenLayout: key } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Tampilan layar sapa gagal disimpan.");
      const updated = data.invitation || data;
      if (updated?.featureSettings?.welcomeScreenLayout !== key) throw new Error("Tampilan ini sudah tidak tersedia. Pilih tampilan lain.");
      onSaved(updated);
      feedback.notify("Tampilan layar sapa TV tersimpan.", "success");
    } catch (err) {
      setSelectedKey(previous);
      feedback.notify((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-stone-200 rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-stone-900">Tampilan Layar Sapa TV</h2>
          <p className="text-xs text-stone-500 mt-0.5">Layar di TV atau proyektor ruang penerima tamu (/welcome) yang menyapa nama tamu saat check-in.</p>
        </div>
        {resolvedPreview && (
          <button
            type="button"
            onClick={() => {
              setTestModalState("idle");
              setIsTestModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition cursor-pointer self-start sm:self-auto shrink-0"
          >
            Uji Pratinjau TV
          </button>
        )}
      </div>
      {loadError && <p className="text-xs text-rose-700">{loadError}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)] gap-5 items-start">
        <div className="space-y-2 min-w-0 overflow-x-auto">
          {resolvedPreview ? (
            <WelcomePreview
              spec={resolvedPreview.spec}
              clientNames={names}
              clientInitials={initials}
              coverUrl={coverUrl}
              customBgUrl={resolvedPreview.customBgUrl}
              state={state}
              width={440}
            />
          ) : (
            <div className="w-[452px] max-w-full aspect-video rounded-xl bg-stone-100 animate-pulse" aria-label="Memuat pratinjau" />
          )}
          <div className="flex flex-wrap gap-1" role="group" aria-label="Keadaan pratinjau">
            {([["idle", "Menunggu tamu"], ["spotlight", "Nama tamu tampil"]] as const).map(([value, label]) => (
              <button key={value} type="button" onClick={() => setState(value)} aria-pressed={state === value} className={`px-2.5 py-1 text-[11px] rounded-full border cursor-pointer ${state === value ? "bg-stone-900 text-white border-stone-900" : "border-stone-300 text-stone-600 hover:bg-stone-50"}`}>{label}</button>
            ))}
          </div>
        </div>
        <div role="radiogroup" aria-label="Tampilan layar sapa" className="space-y-2">
          {templates.map((t) => {
            const isSelected = active?.key === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={saving}
                onClick={() => choose(t.key)}
                className={`w-full p-3 rounded-xl border text-left transition cursor-pointer disabled:cursor-wait ${isSelected ? "border-amber-700 bg-amber-50/80 ring-1 ring-amber-700" : "border-stone-200 hover:border-stone-300 bg-white"}`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-xs font-bold text-stone-900">{t.name}</span>
                  {t.badge && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 uppercase">{t.badge}</span>}
                </span>
                {t.description && <span className="block text-[11px] text-stone-500 mt-1 leading-snug">{t.description}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Penyesuaian Klien: Teks Sapaan & Foto Latar */}
      <div className="pt-4 border-t border-stone-100 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-stone-50/80 border border-stone-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="welcome-greeting-input" className="text-xs font-bold text-stone-900">
              Teks Sapaan Layar TV
            </label>
            <span className="text-[10px] font-mono text-stone-400">{greetingInput.length}/60</span>
          </div>
          <input
            id="welcome-greeting-input"
            type="text"
            maxLength={60}
            value={greetingInput}
            onChange={(e) => setGreetingInput(e.target.value)}
            placeholder={active?.spec.texts.idleGreeting || "Selamat Datang Tamu Kehormatan"}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-900 focus:outline-none focus:border-amber-700"
          />
          <p className="text-[11px] text-stone-500">
            Kosongkan untuk memakai teks bawaan template.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={savingGreeting || greetingInput.trim() === storedGreeting}
              onClick={() => saveGreeting(greetingInput)}
              className="px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-45"
            >
              {savingGreeting ? "Menyimpan..." : "Simpan Teks"}
            </button>
            {storedGreeting && (
              <button
                type="button"
                disabled={savingGreeting}
                onClick={() => saveGreeting("")}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 text-xs font-semibold transition cursor-pointer disabled:opacity-45"
              >
                Reset Bawaan
              </button>
            )}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-stone-50/80 border border-stone-200/80 space-y-2.5">
          <div>
            <h3 className="text-xs font-bold text-stone-900">Foto atau Video Latar Layar Sapa</h3>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Opsional. Unggah foto (JPG/PNG/WebP) atau video pendek maks 15 detik (MP4/MOV/WebM, loop mulus otomatis &amp; tanpa suara).
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleUploadBg(file);
            }}
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleUploadVideo(file);
            }}
          />
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={uploadingBg || uploadingVideo}
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {uploadingBg ? "Mengunggah Foto..." : bgPhotoUrl ? "Ganti Foto Latar" : "Unggah Foto"}
            </button>
            {bgPhotoUrl && (
              <button
                type="button"
                disabled={uploadingBg || uploadingVideo}
                onClick={handleRemoveBg}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                Hapus Foto
              </button>
            )}
            <button
              type="button"
              disabled={uploadingVideo || uploadingBg || isFreeDraft}
              onClick={() => videoInputRef.current?.click()}
              className="px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              {uploadingVideo ? "Memproses Video..." : bgVideoUrl ? "Ganti Video Latar" : "Unggah Video (≤15d)"}
            </button>
            {bgVideoUrl && (
              <button
                type="button"
                disabled={uploadingVideo || uploadingBg}
                onClick={handleRemoveVideo}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                Hapus Video
              </button>
            )}
          </div>
          {isFreeDraft && (
            <p className="text-[11px] text-amber-800">
              Unggah video latar tersedia setelah paket undangan diaktifkan.
            </p>
          )}
          {bgVideoUrl ? (
            <p className="text-[11px] text-emerald-700 font-medium">
              Video latar aktif (loop mulus otomatis + cadangan poster &amp; 720p ponsel).
            </p>
          ) : bgPhotoUrl ? (
            <p className="text-[11px] text-emerald-700 font-medium">
              Foto latar kustom aktif pada Layar Sapa TV.
            </p>
          ) : null}
        </div>
      </div>

      {/* Animasi Latar & Kilau Kedatangan (bawaan mati) */}
      <div className="p-4 rounded-2xl bg-stone-50/80 border border-stone-200/80 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-stone-900">Animasi Latar &amp; Kilau Kedatangan</h3>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Efek gerak halus di layar TV (bawaan mati agar ringan di semua perangkat).
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-800 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={arrivalShimmer}
              disabled={savingAnim}
              onChange={toggleArrivalShimmer}
              className="rounded border-stone-300 text-amber-800 focus:ring-amber-700"
            />
            <span>Kilau kedatangan tamu</span>
          </label>
        </div>
        <div role="radiogroup" aria-label="Animasi latar Layar Sapa TV" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {BG_ANIM_OPTIONS.map((opt) => {
            const selected = bgAnimation === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={savingAnim}
                onClick={() => saveAnimation(opt.id)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer disabled:opacity-60 ${
                  selected
                    ? "border-amber-700 bg-amber-50/80 ring-1 ring-amber-700"
                    : "border-stone-200 bg-white hover:border-stone-300"
                }`}
              >
                <span className="block text-xs font-bold text-stone-900">{opt.label}</span>
                <span className="block text-[11px] text-stone-500 mt-0.5 leading-snug">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Modal Uji Pratinjau Layar Sapa TV */}
      {isTestModalOpen && resolvedPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Uji Pratinjau Layar Sapa TV"
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsTestModalOpen(false);
          }}
        >
          <div className="bg-stone-950 border border-stone-800 rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden my-auto">
            <div className="px-4 sm:px-6 py-3.5 border-b border-stone-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">Uji Pratinjau Layar Sapa TV</h3>
                <p className="text-[11px] text-stone-400">Simulasi tampilan 16:9 di layar TV atau proyektor pintu masuk.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTestModalState((s) => (s === "idle" ? "spotlight" : "idle"))}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-bold transition cursor-pointer"
                >
                  {testModalState === "idle" ? "Simulasikan Tamu Datang" : "Kembali ke Layar Tunggu"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsTestModalOpen(false)}
                  aria-label="Tutup pratinjau"
                  className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold transition cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
            <div className="p-4 sm:p-6 flex justify-center overflow-x-auto bg-black">
              <WelcomePreview
                spec={resolvedPreview.spec}
                clientNames={names}
                clientInitials={initials}
                coverUrl={coverUrl}
                customBgUrl={resolvedPreview.customBgUrl}
                state={testModalState}
                width={880}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
