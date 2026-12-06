"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import WelcomePreview, { type WelcomePreviewState } from "@/components/welcomeTemplate/WelcomePreview";
import { useFeedback } from "@/components/ui/Feedback";
import { CARD_FONTS } from "@/lib/tableCard/spec";
import {
  DEFAULT_WELCOME_LAYOUT, WELCOME_STRUCTURES, WELCOME_STRUCTURE_LABELS,
  WELCOME_TEXT_ALIGNS, WELCOME_VERTICAL_ALIGNS,
  type WelcomeLayoutSpec, type WelcomeSpec, type WelcomeStructure, type WelcomeTextAlign, type WelcomeVerticalAlign,
} from "@/lib/welcomeTemplate/spec";
import { AssetPicker, ColorField, Slider, Toggle } from "./controls";

interface AdminWelcomeTemplate {
  id: string;
  key: string;
  name: string;
  badge: string;
  description: string;
  spec: WelcomeSpec;
  isBuiltin: boolean;
  isActive: boolean;
  sortOrder: number;
}

interface Draft {
  id: string | null;
  key: string;
  name: string;
  badge: string;
  description: string;
  isActive: boolean;
  isBuiltin: boolean;
  spec: WelcomeSpec;
}

const SAMPLE_COVER = "/assets/homepage/exp_memory_03.webp";
const COLOR_FIELDS: ReadonlyArray<readonly [keyof WelcomeSpec["colors"], string]> = [
  ["background", "Latar"], ["panel", "Panel dan tombol"], ["border", "Garis panel"], ["accent", "Aksen (label, meja, jam)"],
  ["heading", "Nama tamu dan acara"], ["glow", "Cahaya atas dan bingkai sorotan"], ["glowDeep", "Cahaya bawah"],
];
const TEXT_FIELDS: ReadonlyArray<readonly [keyof WelcomeSpec["texts"], string, number]> = [
  ["headerLabel", "Label atas", 40], ["spotlightLabel", "Label sapaan saat nama tamu tampil", 40], ["seatLabel", "Label tempat duduk", 40],
  ["idleGreeting", "Sapaan saat menunggu", 60], ["idleInstruction", "Petunjuk saat menunggu", 200], ["recentLabel", "Label kehadiran terbaru", 40],
];

const toDraft = (t: AdminWelcomeTemplate): Draft => ({
  id: t.id, key: t.key, name: t.name, badge: t.badge, description: t.description, isActive: t.isActive, isBuiltin: t.isBuiltin, spec: t.spec,
});

/** Builder template Layar Sapa TV; pratinjau adalah komponen yang sama dengan halaman /welcome dengan data contoh. */
export default function WelcomeTemplateManager({ showAdminToast }: { showAdminToast: (msg: string, ok?: boolean) => void }) {
  const feedback = useFeedback();
  const [templates, setTemplates] = useState<AdminWelcomeTemplate[]>([]);
  const [usage, setUsage] = useState<Record<string, number>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewState, setPreviewState] = useState<WelcomePreviewState>("idle");
  const [picking, setPicking] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const closePicker = useCallback(() => setPicking(false), []);
  const pickerError = useCallback((msg: string) => showAdminToast(msg, false), [showAdminToast]);

  const load = useCallback(async (selectId?: string | null) => {
    const res = await fetch("/api/admin/card-templates?kind=WELCOME");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setLoadError(data.error || "Gagal memuat template layar sapa."); return; }
    setLoadError(null);
    setTemplates(data.templates);
    setUsage(data.usage);
    const keep = (data.templates as AdminWelcomeTemplate[]).find((t) => t.id === selectId) ?? data.templates[0];
    if (keep) setDraft(toDraft(keep));
  }, []);

  useEffect(() => { void load(); }, [load]);

  const locked = !!draft?.isBuiltin;
  const spec = draft?.spec;
  const setSpec = (fn: (s: WelcomeSpec) => WelcomeSpec) => setDraft((d) => (d ? { ...d, spec: fn(d.spec) } : d));
  const setBehavior = (patch: Partial<WelcomeSpec["behavior"]>) => setSpec((s) => ({ ...s, behavior: { ...s.behavior, ...patch } }));
  const setLayout = (patch: Partial<WelcomeLayoutSpec>) =>
    setSpec((s) => ({ ...s, layout: { ...(s.layout ?? DEFAULT_WELCOME_LAYOUT), ...patch } }));

  function duplicate() {
    if (!draft) return;
    setDraft({ ...draft, id: null, isBuiltin: false, isActive: false, key: `${draft.key}_salinan`.slice(0, 40), name: `${draft.name} (salinan)`.slice(0, 60) });
  }

  async function save() {
    if (!draft) return;
    const used = draft.id ? usage[draft.key] ?? 0 : 0;
    if (used > 0 && !draft.isBuiltin) {
      const ok = await feedback.confirm({ title: "Simpan perubahan template", message: `Template ini dipakai ${used} undangan. Layar sapa TV mereka memakai tampilan baru setelah halaman dimuat ulang.`, confirmLabel: "Simpan" });
      if (!ok) return;
    }
    setSaving(true);
    const body = draft.isBuiltin
      ? { isActive: draft.isActive }
      : { name: draft.name, badge: draft.badge, description: draft.description, isActive: draft.isActive, spec: draft.spec, ...(draft.id ? {} : { key: draft.key, kind: "WELCOME" }) };
    const res = await fetch(draft.id ? `/api/admin/card-templates/${draft.id}` : "/api/admin/card-templates", {
      method: draft.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { showAdminToast(data.error || "Gagal menyimpan template.", false); return; }
    showAdminToast("Template tersimpan.");
    await load(draft.id ?? data.id);
  }

  async function remove() {
    if (!draft?.id) return;
    const ok = await feedback.confirm({ title: "Hapus template", message: `Hapus template "${draft.name}"? Tindakan ini tidak bisa dibatalkan.`, confirmLabel: "Hapus", danger: true });
    if (!ok) return;
    const res = await fetch(`/api/admin/card-templates/${draft.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { showAdminToast(data.error || "Gagal menghapus template.", false); return; }
    showAdminToast("Template dihapus.");
    await load(null);
  }

  async function move(index: number, dir: -1 | 1) {
    const a = templates[index];
    const b = templates[index + dir];
    if (!a || !b) return;
    const patch = (t: AdminWelcomeTemplate, sortOrder: number) =>
      fetch(`/api/admin/card-templates/${t.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder }) });
    const results = await Promise.all([patch(a, b.sortOrder), patch(b, a.sortOrder)]);
    if (results.some((r) => !r.ok)) showAdminToast("Gagal mengubah urutan.", false);
    await load(draft?.id);
  }

  async function uploadTemplateVideo(file: File) {
    if (uploadingVideo) return;
    setUploadingVideo(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/card-templates/video", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        showAdminToast(data?.error || "Gagal mengunggah video latar.", false);
        return;
      }
      setSpec((s) => ({
        ...s,
        backgroundVideo: {
          url: data.url,
          mobileUrl: data.mobileUrl,
          posterUrl: data.posterUrl,
          opacity: s.backgroundVideo?.opacity ?? 0.35,
        },
      }));
      showAdminToast("Video latar siap dipakai (klik Simpan untuk menerbitkan).");
    } finally {
      setUploadingVideo(false);
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  }

  if (loadError) return <p className="text-sm text-rose-700">{loadError}</p>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-4">
      <div className="space-y-2">
        <ul className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden bg-white max-h-[640px] overflow-y-auto">
          {templates.map((t, i) => (
            <li key={t.id} className={`flex items-center gap-1 pr-1 ${draft?.id === t.id ? "bg-amber-50" : ""}`}>
              <button type="button" onClick={() => setDraft(toDraft(t))} className="flex-1 min-w-0 text-left px-3 py-2 cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${t.isActive ? "bg-emerald-500" : "bg-stone-300"}`} aria-label={t.isActive ? "Aktif" : "Draf"} />
                  <span className="text-xs font-bold text-stone-900 truncate">{t.name}</span>
                </span>
                <span className="block text-[10px] text-stone-500 font-mono truncate">
                  {t.key} · {usage[t.key] ? `${usage[t.key]} undangan` : "belum dipakai"}{t.isBuiltin ? " · bawaan" : ""}
                </span>
              </button>
              <span className="flex flex-col">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1 text-stone-400 hover:text-stone-700 disabled:opacity-30 cursor-pointer" aria-label={`Naikkan ${t.name}`}>▲</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === templates.length - 1} className="px-1 text-stone-400 hover:text-stone-700 disabled:opacity-30 cursor-pointer" aria-label={`Turunkan ${t.name}`}>▼</button>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-[10px] text-stone-500 leading-snug">Template bawaan dikunci. Pilih lalu tekan Duplikat untuk membuat tampilan baru darinya.</p>
      </div>

      {draft && spec && (
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-4 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="block text-[11px] text-stone-600">Key (tersimpan di undangan, tidak bisa diubah)
              <input value={draft.key} disabled={!!draft.id} onChange={(e) => setDraft({ ...draft, key: e.target.value.toLowerCase() })} className="mt-0.5 w-full px-2.5 py-1.5 text-sm font-mono border border-stone-200 rounded-lg disabled:bg-stone-50" />
            </label>
            <label className="block text-[11px] text-stone-600">Nama
              <input value={draft.name} disabled={locked} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="mt-0.5 w-full px-2.5 py-1.5 text-sm border border-stone-200 rounded-lg disabled:bg-stone-50" />
            </label>
            <label className="block text-[11px] text-stone-600">Label kecil
              <input value={draft.badge} disabled={locked} onChange={(e) => setDraft({ ...draft, badge: e.target.value })} className="mt-0.5 w-full px-2.5 py-1.5 text-sm border border-stone-200 rounded-lg disabled:bg-stone-50" />
            </label>
            <label className="block text-[11px] text-stone-600">Deskripsi untuk klien
              <input value={draft.description} disabled={locked} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="mt-0.5 w-full px-2.5 py-1.5 text-sm border border-stone-200 rounded-lg disabled:bg-stone-50" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Toggle label="Aktif (tampil di pilihan klien)" checked={draft.isActive} onChange={(v) => setDraft({ ...draft, isActive: v })} />
            {locked && <span className="text-[11px] text-stone-500">Template bawaan: tampilan dikunci, hanya status aktif yang bisa diubah.</span>}
          </div>

          <div className="space-y-2 overflow-x-auto">
            <WelcomePreview spec={spec} clientNames="Raka & Dewi" clientInitials="R & D" coverUrl={SAMPLE_COVER} state={previewState} width={640} />
            <div className="flex flex-wrap gap-1" role="group" aria-label="Keadaan pratinjau">
              {([["idle", "Menunggu tamu"], ["spotlight", "Nama tamu tampil"]] as const).map(([value, label]) => (
                <button key={value} type="button" onClick={() => setPreviewState(value)} aria-pressed={previewState === value} className={`px-2.5 py-1 text-[11px] rounded-full border cursor-pointer ${previewState === value ? "bg-stone-900 text-white border-stone-900" : "border-stone-300 text-stone-600 hover:bg-stone-50"}`}>{label}</button>
              ))}
            </div>
            <p className="text-[10px] text-stone-500">Pratinjau memakai komponen yang sama dengan halaman /welcome, dengan data tamu contoh.</p>
          </div>

          <fieldset disabled={locked} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 min-w-0 disabled:opacity-60">
            <section className="space-y-1.5 md:col-span-2 pb-2 border-b border-stone-100">
              <h4 className="text-xs font-bold text-stone-800">Struktur &amp; Posisi Panggung</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="block text-[11px] text-stone-600">Struktur panggung
                  <select
                    value={spec.structure ?? "classic_stage"}
                    onChange={(e) => setSpec((s) => ({ ...s, structure: e.target.value as WelcomeStructure }))}
                    aria-label="Struktur layar sapa"
                    className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5"
                  >
                    {WELCOME_STRUCTURES.map((k) => (
                      <option key={k} value={k}>{WELCOME_STRUCTURE_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-[11px] text-stone-600">Posisi vertikal
                  <select
                    value={(spec.layout ?? DEFAULT_WELCOME_LAYOUT).verticalAlign}
                    onChange={(e) => setLayout({ verticalAlign: e.target.value as WelcomeVerticalAlign })}
                    className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5"
                  >
                    {WELCOME_VERTICAL_ALIGNS.map((v) => (
                      <option key={v} value={v}>{v === "top" ? "Atas" : v === "bottom" ? "Bawah" : "Tengah (bawaan)"}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-[11px] text-stone-600">Perataan teks
                  <select
                    value={(spec.layout ?? DEFAULT_WELCOME_LAYOUT).textAlign}
                    onChange={(e) => setLayout({ textAlign: e.target.value as WelcomeTextAlign })}
                    className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5"
                  >
                    {WELCOME_TEXT_ALIGNS.map((v) => (
                      <option key={v} value={v}>{v === "left" ? "Kiri" : v === "right" ? "Kanan" : "Tengah (bawaan)"}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <Slider
                  label="Ukuran nama tamu & acara"
                  value={(spec.layout ?? DEFAULT_WELCOME_LAYOUT).headingScale}
                  min={0.8}
                  max={1.35}
                  step={0.05}
                  onChange={(v) => setLayout({ headingScale: v })}
                />
                <Slider
                  label="Kepekatan kartu panel"
                  value={(spec.layout ?? DEFAULT_WELCOME_LAYOUT).panelOpacity}
                  min={0.2}
                  max={1}
                  step={0.05}
                  onChange={(v) => setLayout({ panelOpacity: v })}
                />
                <Slider
                  label="Geser vertikal halus (px)"
                  value={(spec.layout ?? DEFAULT_WELCOME_LAYOUT).offsetY}
                  min={-40}
                  max={40}
                  step={2}
                  onChange={(v) => setLayout({ offsetY: v })}
                />
              </div>
              <p className="text-[10px] text-stone-500">
                Indikator Live Sync, tombol nada/fullscreen/kunci PIN, nama tamu, nomor meja, dan ticker kehadiran terbaru dijamin selalu utuh.
              </p>
            </section>

            <section className="space-y-1.5">
              <h4 className="text-xs font-bold text-stone-800">Warna</h4>
              {COLOR_FIELDS.map(([k, label]) => (
                <ColorField key={k} label={label} value={spec.colors[k]} onChange={(v) => setSpec((s) => ({ ...s, colors: { ...s.colors, [k]: v } }))} />
              ))}
            </section>

            <section className="space-y-1.5">
              <h4 className="text-xs font-bold text-stone-800">Teks dan font</h4>
              <label className="block text-[11px] text-stone-600">Font nama
                <select value={spec.headingFont} onChange={(e) => setSpec((s) => ({ ...s, headingFont: e.target.value as WelcomeSpec["headingFont"] }))} className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5">
                  <option value="">Bawaan (serif)</option>
                  {CARD_FONTS.map((f) => <option key={f} value={f}>{f === "serif" ? "Serif perangkat" : f === "sans-serif" ? "Sans-serif perangkat" : f}</option>)}
                </select>
              </label>
              {TEXT_FIELDS.map(([k, label, max]) => (
                <label key={k} className="block text-[11px] text-stone-600">{label}
                  <input value={spec.texts[k]} maxLength={max} onChange={(e) => setSpec((s) => ({ ...s, texts: { ...s.texts, [k]: e.target.value } }))} className="mt-0.5 w-full px-2.5 py-1.5 text-sm border border-stone-200 rounded-lg" />
                </label>
              ))}
            </section>

            <section className="space-y-1.5">
              <h4 className="text-xs font-bold text-stone-800">Perilaku</h4>
              <Slider label="Lama nama tamu tampil (detik)" value={spec.behavior.spotlightSeconds} min={3} max={30} step={1} onChange={(v) => setBehavior({ spotlightSeconds: v })} />
              <Toggle label="Tampilkan jumlah tamu hadir" checked={spec.behavior.showCounter} onChange={(v) => setBehavior({ showCounter: v })} />
              <Toggle label="Tampilkan jam" checked={spec.behavior.showClock} onChange={(v) => setBehavior({ showClock: v })} />
              <Toggle label="Tampilkan kehadiran terbaru" checked={spec.behavior.showRecent} onChange={(v) => setBehavior({ showRecent: v })} />
              {spec.behavior.showRecent && <Slider label="Jumlah kehadiran terbaru" value={spec.behavior.recentCount} min={1} max={10} step={1} onChange={(v) => setBehavior({ recentCount: v })} />}
              <Toggle label="Nada sapa aktif saat layar dibuka" checked={spec.behavior.chimeOnStart} onChange={(v) => setBehavior({ chimeOnStart: v })} />
              <p className="text-[10px] text-stone-500">Peramban bisa menahan suara sampai layar TV disentuh atau diklik sekali.</p>
              <label className="block text-[11px] text-stone-600 pt-1">Animasi latar bawaan
                <select
                  value={spec.behavior.bgAnimation ?? "none"}
                  onChange={(e) => setBehavior({ bgAnimation: e.target.value as WelcomeSpec["behavior"]["bgAnimation"] })}
                  className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5"
                >
                  <option value="none">Tanpa animasi (bawaan)</option>
                  <option value="mist">Kabut cahaya</option>
                  <option value="gold_dust">Debu emas</option>
                </select>
              </label>
              <Toggle label="Kilau kedatangan tamu" checked={Boolean(spec.behavior.arrivalShimmer)} onChange={(v) => setBehavior({ arrivalShimmer: v })} />
            </section>

            <section className="space-y-1.5">
              <h4 className="text-xs font-bold text-stone-800">Latar foto &amp; video</h4>
              <Toggle label="Pakai foto sampul undangan sebagai latar" checked={spec.useCoverPhoto} onChange={(v) => setSpec((s) => ({ ...s, useCoverPhoto: v }))} />
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setPicking(true)} className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-stone-300 cursor-pointer">{spec.backgroundImage ? "Ganti gambar latar" : "Pilih gambar latar"}</button>
                {spec.backgroundImage && <button type="button" onClick={() => setSpec((s) => ({ ...s, backgroundImage: null }))} className="text-[11px] text-rose-700 hover:underline cursor-pointer">Lepas</button>}
              </div>
              {(spec.backgroundImage || spec.useCoverPhoto) && (
                <Slider
                  label="Kekuatan foto latar"
                  value={spec.backgroundImage?.opacity ?? 0.3}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(v) => setSpec((s) => ({ ...s, backgroundImage: s.backgroundImage ? { ...s.backgroundImage, opacity: v } : s.backgroundImage }))}
                  disabled={!spec.backgroundImage}
                />
              )}
              <div className="pt-2 border-t border-stone-100 space-y-1.5">
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadTemplateVideo(f);
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingVideo}
                    onClick={() => videoInputRef.current?.click()}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-stone-300 bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                  >
                    {uploadingVideo ? "Memproses video..." : spec.backgroundVideo ? "Ganti video latar" : "Unggah video latar (≤15d)"}
                  </button>
                  {spec.backgroundVideo && (
                    <button
                      type="button"
                      onClick={() => setSpec((s) => ({ ...s, backgroundVideo: null }))}
                      className="text-[11px] text-rose-700 hover:underline cursor-pointer"
                    >
                      Lepas video
                    </button>
                  )}
                </div>
                {spec.backgroundVideo && (
                  <Slider
                    label="Kekuatan video latar"
                    value={spec.backgroundVideo.opacity}
                    min={0}
                    max={1}
                    step={0.05}
                    onChange={(v) => setSpec((s) => ({ ...s, backgroundVideo: s.backgroundVideo ? { ...s.backgroundVideo, opacity: v } : null }))}
                  />
                )}
                <p className="text-[10px] text-stone-500">
                  Video dipangkas maks 15 detik tanpa suara dengan transisi loop otomatis yang mulus (crossfade), versi 720p ponsel, dan poster WebP.
                </p>
              </div>
              <p className="text-[10px] text-stone-500">Foto sampul undangan (bila dipakai) menggantikan gambar latar template. Kekuatan foto mengikuti gambar latar; tanpa gambar latar dipakai 0,3.</p>
            </section>
          </fieldset>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100">
            {draft.id && <span className="text-[11px] text-stone-500">Dipakai {usage[draft.key] ?? 0} undangan.</span>}
            <span className="flex-1" />
            {draft.id && <button type="button" onClick={duplicate} className="px-3 py-1.5 text-xs font-bold rounded-xl border border-stone-300 cursor-pointer">Duplikat</button>}
            {draft.id && !draft.isBuiltin && <button type="button" onClick={remove} className="px-3 py-1.5 text-xs font-bold rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer">Hapus</button>}
            <button type="button" onClick={save} disabled={saving} className="px-4 py-1.5 text-xs font-bold rounded-xl bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer">
              {saving ? "Menyimpan..." : draft.id ? "Simpan" : "Buat Template"}
            </button>
          </div>
        </div>
      )}

      {picking && (
        <AssetPicker
          title="Pilih gambar latar"
          onPick={(url) => { setSpec((s) => ({ ...s, backgroundImage: { url, opacity: s.backgroundImage?.opacity ?? 0.3 } })); setPicking(false); }}
          onClose={closePicker}
          onError={pickerError}
        />
      )}
    </div>
  );
}
