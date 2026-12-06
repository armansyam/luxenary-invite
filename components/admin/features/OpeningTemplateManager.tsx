"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import OpeningPreview, { type OpeningPreviewState } from "@/components/openingTemplate/OpeningPreview";
import { useFeedback } from "@/components/ui/Feedback";
import { CARD_FONTS } from "@/lib/tableCard/spec";
import {
  DEFAULT_OPENING_LAYOUT, OPENING_PHOTO_ASPECTS, OPENING_STRUCTURES, OPENING_STRUCTURE_LABELS,
  OPENING_TEXT_ALIGNS, OPENING_VERTICAL_ALIGNS,
  type OpeningGalleryPalette, type OpeningLayoutSpec, type OpeningPhotoAspect, type OpeningSpec, type OpeningStructure,
  type OpeningTextAlign, type OpeningVerticalAlign,
} from "@/lib/openingTemplate/spec";
import { AssetPicker, ColorField, Slider, Toggle } from "./controls";

interface AdminOpeningTemplate {
  id: string;
  key: string;
  name: string;
  badge: string;
  description: string;
  spec: OpeningSpec;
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
  spec: OpeningSpec;
}

const SAMPLES = [
  ["/assets/homepage/exp_memory_03.webp", "Potret dan dedaunan"],
  ["/assets/homepage/showcase_romantic.webp", "Pantai terang"],
  ["/assets/homepage/exp_memory_01.webp", "Pasangan di pantai"],
] as const;

const COLOR_FIELDS: ReadonlyArray<readonly [keyof OpeningSpec["colors"], string]> = [
  ["background", "Latar halaman"], ["heading", "Nama (judul)"], ["subtitle", "Subjudul dan tanggal"], ["accent", "Aksen (teks atas, cap tanggal)"],
  ["surface", "Bingkai polaroid"], ["button", "Tombol"], ["buttonText", "Teks tombol"],
];
const GALLERY_FIELDS: ReadonlyArray<readonly [keyof OpeningGalleryPalette, string]> = [
  ["bg", "Latar"], ["surface", "Kartu"], ["surfaceMuted", "Kartu redup"], ["border", "Garis"],
  ["text", "Teks"], ["textMuted", "Teks redup"], ["textSubtle", "Teks samar"], ["accent", "Aksen"],
];
const TEXT_FIELDS: ReadonlyArray<readonly [keyof OpeningSpec["texts"], string, number]> = [
  ["eyebrow", "Teks atas (kosong = tidak tampil)", 60], ["subtitle", "Subjudul", 60], ["button", "Tombol kamera", 40],
  ["helper", "Teks petunjuk (diganti kalimat klien bila klien mengisinya)", 160], ["footer", "Teks bawah (bagian sebelum · ditebalkan)", 40],
];

const toDraft = (t: AdminOpeningTemplate): Draft => ({
  id: t.id, key: t.key, name: t.name, badge: t.badge, description: t.description, isActive: t.isActive, isBuiltin: t.isBuiltin, spec: t.spec,
});

/** Builder template Layar Pembuka kamera tamu; pratinjau adalah komponen yang sama dengan halaman kamera tamu. */
export default function OpeningTemplateManager({ showAdminToast }: { showAdminToast: (msg: string, ok?: boolean) => void }) {
  const feedback = useFeedback();
  const [templates, setTemplates] = useState<AdminOpeningTemplate[]>([]);
  const [usage, setUsage] = useState<Record<string, number>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [sample, setSample] = useState<string>(SAMPLES[0][0]);
  const [previewState, setPreviewState] = useState<OpeningPreviewState>("active");
  const [picking, setPicking] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const closePicker = useCallback(() => setPicking(false), []);
  const pickerError = useCallback((msg: string) => showAdminToast(msg, false), [showAdminToast]);

  const load = useCallback(async (selectId?: string | null) => {
    const res = await fetch("/api/admin/card-templates?kind=OPENING");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setLoadError(data.error || "Gagal memuat template layar pembuka."); return; }
    setLoadError(null);
    setTemplates(data.templates);
    setUsage(data.usage);
    const keep = (data.templates as AdminOpeningTemplate[]).find((t) => t.id === selectId) ?? data.templates[0];
    if (keep) setDraft(toDraft(keep));
  }, []);

  useEffect(() => { void load(); }, [load]);

  const locked = !!draft?.isBuiltin;
  const spec = draft?.spec;
  const setSpec = (fn: (s: OpeningSpec) => OpeningSpec) => setDraft((d) => (d ? { ...d, spec: fn(d.spec) } : d));
  const setLayout = (patch: Partial<OpeningLayoutSpec>) =>
    setSpec((s) => ({ ...s, layout: { ...(s.layout ?? DEFAULT_OPENING_LAYOUT), ...patch } }));

  function duplicate() {
    if (!draft) return;
    setDraft({ ...draft, id: null, isBuiltin: false, isActive: false, key: `${draft.key}_salinan`.slice(0, 40), name: `${draft.name} (salinan)`.slice(0, 60) });
  }

  async function save() {
    if (!draft) return;
    const used = draft.id ? usage[draft.key] ?? 0 : 0;
    if (used > 0 && !draft.isBuiltin) {
      const ok = await feedback.confirm({ title: "Simpan perubahan template", message: `Template ini dipakai ${used} undangan. Layar pembuka, kamera, dan galeri tamu mereka langsung memakai tampilan baru.`, confirmLabel: "Simpan" });
      if (!ok) return;
    }
    setSaving(true);
    const body = draft.isBuiltin
      ? { isActive: draft.isActive }
      : { name: draft.name, badge: draft.badge, description: draft.description, isActive: draft.isActive, spec: draft.spec, ...(draft.id ? {} : { key: draft.key, kind: "OPENING" }) };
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
    const patch = (t: AdminOpeningTemplate, sortOrder: number) =>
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
          opacity: s.backgroundVideo?.opacity ?? (s.structure === "full_bleed" ? 1 : 0.35),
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
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-4">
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

          <div className="grid grid-cols-1 md:grid-cols-[auto_minmax(0,1fr)] gap-5">
            <div className="space-y-2 flex flex-col items-center">
              <OpeningPreview spec={spec} coupleName="Raka & Dewi" coverUrl={sample} eventDateLabel="2026-12-20" state={previewState} width={260} />
              <div className="flex flex-wrap justify-center gap-1" role="group" aria-label="Keadaan pratinjau">
                {([["active", "Kamera dibuka"], ["pending", "Menunggu sesi"], ["finished", "Acara selesai"]] as const).map(([value, label]) => (
                  <button key={value} type="button" onClick={() => setPreviewState(value)} aria-pressed={previewState === value} className={`px-2.5 py-1 text-[11px] rounded-full border cursor-pointer ${previewState === value ? "bg-stone-900 text-white border-stone-900" : "border-stone-300 text-stone-600 hover:bg-stone-50"}`}>{label}</button>
                ))}
              </div>
              <select value={sample} onChange={(e) => setSample(e.target.value)} aria-label="Foto contoh" className="w-[272px] text-xs border border-stone-200 rounded-lg px-2 py-1.5">
                {SAMPLES.map(([src, label]) => <option key={src} value={src}>{label}</option>)}
              </select>
              <p className="w-[272px] text-[10px] text-stone-500 leading-snug">Pratinjau memakai komponen yang sama dengan halaman kamera tamu.</p>
            </div>

            <fieldset disabled={locked} className="space-y-4 min-w-0 disabled:opacity-60">
              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Struktur &amp; Posisi Aman</h4>
                <select value={spec.structure} onChange={(e) => setSpec((s) => ({ ...s, structure: e.target.value as OpeningStructure }))} aria-label="Struktur layar pembuka" className="w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5">
                  {OPENING_STRUCTURES.map((k) => <option key={k} value={k}>{OPENING_STRUCTURE_LABELS[k]}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <label className="block text-[11px] text-stone-600">Posisi vertikal
                    <select
                      value={(spec.layout ?? DEFAULT_OPENING_LAYOUT).verticalAlign}
                      onChange={(e) => setLayout({ verticalAlign: e.target.value as OpeningVerticalAlign })}
                      className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5"
                    >
                      {OPENING_VERTICAL_ALIGNS.map((v) => (
                        <option key={v} value={v}>{v === "top" ? "Atas" : v === "bottom" ? "Bawah" : "Tengah (bawaan)"}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-[11px] text-stone-600">Perataan teks
                    <select
                      value={(spec.layout ?? DEFAULT_OPENING_LAYOUT).textAlign}
                      onChange={(e) => setLayout({ textAlign: e.target.value as OpeningTextAlign })}
                      className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5"
                    >
                      {OPENING_TEXT_ALIGNS.map((v) => (
                        <option key={v} value={v}>{v === "left" ? "Kiri" : v === "right" ? "Kanan" : "Tengah (bawaan)"}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <Slider
                  label="Ukuran judul nama"
                  value={(spec.layout ?? DEFAULT_OPENING_LAYOUT).headingScale}
                  min={0.8}
                  max={1.35}
                  step={0.05}
                  onChange={(v) => setLayout({ headingScale: v })}
                />
                <Slider
                  label="Geser vertikal halus (px)"
                  value={(spec.layout ?? DEFAULT_OPENING_LAYOUT).offsetY}
                  min={-32}
                  max={32}
                  step={2}
                  onChange={(v) => setLayout({ offsetY: v })}
                />
                <p className="text-[10px] text-stone-500">Navigasi atas, tombol kamera, dan hitung mundur sesi dijamin selalu utuh di dalam layar.</p>
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Warna layar pembuka</h4>
                {COLOR_FIELDS.map(([k, label]) => (
                  <ColorField key={k} label={label} value={spec.colors[k]} onChange={(v) => setSpec((s) => ({ ...s, colors: { ...s.colors, [k]: v } }))} />
                ))}
                {spec.structure === "full_bleed" && <p className="text-[10px] text-stone-500">Struktur foto penuh memakai foto sebagai latar; warna latar dan bingkai tidak dipakai.</p>}
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Teks dan font</h4>
                <label className="block text-[11px] text-stone-600">Font nama
                  <select value={spec.headingFont} onChange={(e) => setSpec((s) => ({ ...s, headingFont: e.target.value as OpeningSpec["headingFont"] }))} className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5">
                    <option value="">Bawaan struktur</option>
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
                <h4 className="text-xs font-bold text-stone-800">Foto</h4>
                {spec.structure !== "full_bleed" && spec.structure !== "typographic_poster" && (
                  <>
                    <label className="block text-[11px] text-stone-600">Rasio foto
                      <select value={spec.photo.aspect} onChange={(e) => setSpec((s) => ({ ...s, photo: { ...s.photo, aspect: e.target.value as OpeningPhotoAspect } }))} className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5">
                        {OPENING_PHOTO_ASPECTS.map((a) => <option key={a} value={a}>{a.replace("/", " : ")}</option>)}
                      </select>
                    </label>
                    <Slider
                      label="Lebar bingkai foto (%)"
                      value={(spec.layout ?? DEFAULT_OPENING_LAYOUT).photoWidthPct}
                      min={60}
                      max={100}
                      step={5}
                      onChange={(v) => setLayout({ photoWidthPct: v })}
                    />
                    <Slider label="Sudut membulat (px)" value={spec.photo.radius} min={0} max={48} step={1} onChange={(v) => setSpec((s) => ({ ...s, photo: { ...s.photo, radius: v } }))} />
                    <Slider label="Kemiringan (derajat)" value={spec.photo.tilt} min={-6} max={6} step={0.5} onChange={(v) => setSpec((s) => ({ ...s, photo: { ...s.photo, tilt: v } }))} />
                  </>
                )}
                <Slider label="Sepia" value={spec.photo.sepia} min={0} max={1} step={0.05} onChange={(v) => setSpec((s) => ({ ...s, photo: { ...s.photo, sepia: v } }))} />
                <Slider label="Kecerahan" value={spec.photo.brightness} min={0.3} max={1.2} step={0.05} onChange={(v) => setSpec((s) => ({ ...s, photo: { ...s.photo, brightness: v } }))} />
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Latar gambar &amp; video</h4>
                {spec.structure !== "full_bleed" && (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => setPicking(true)} className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-stone-300 cursor-pointer">{spec.backgroundImage ? "Ganti gambar latar" : "Pilih gambar latar"}</button>
                      {spec.backgroundImage && <button type="button" onClick={() => setSpec((s) => ({ ...s, backgroundImage: null }))} className="text-[11px] text-rose-700 hover:underline cursor-pointer">Lepas</button>}
                    </div>
                    {spec.backgroundImage && (
                      <Slider label="Kekuatan gambar latar" value={spec.backgroundImage.opacity} min={0} max={1} step={0.05} onChange={(v) => setSpec((s) => ({ ...s, backgroundImage: s.backgroundImage ? { ...s.backgroundImage, opacity: v } : null }))} />
                    )}
                  </>
                )}
                <div className={spec.structure !== "full_bleed" ? "pt-2 border-t border-stone-100 space-y-1.5" : "space-y-1.5"}>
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
                    Video dipangkas maks 15 detik tanpa suara dengan transisi loop otomatis mulus (crossfade), varian 720p ponsel, dan poster WebP.
                  </p>
                </div>
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Palet kamera dan galeri tamu</h4>
                <p className="text-[10px] text-stone-500">Dipakai layar kamera (/sharemoment) dan galeri (/memories) agar tamu tidak berpindah dari kamera terang ke galeri gelap.</p>
                {GALLERY_FIELDS.map(([k, label]) => (
                  <ColorField key={k} label={label} value={spec.gallery[k]} onChange={(v) => setSpec((s) => ({ ...s, gallery: { ...s.gallery, [k]: v } }))} />
                ))}
              </section>
            </fieldset>
          </div>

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
          onPick={(url) => { setSpec((s) => ({ ...s, backgroundImage: { url, opacity: s.backgroundImage?.opacity ?? 0.35 } })); setPicking(false); }}
          onClose={closePicker}
          onError={pickerError}
        />
      )}
    </div>
  );
}
