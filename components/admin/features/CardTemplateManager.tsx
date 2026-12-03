"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import TableCardCanvas from "@/components/tableCard/TableCardCanvas";
import { useFeedback } from "@/components/ui/Feedback";
import { loadCardImage, type TableCardContent } from "@/lib/tableCard/render";
import {
  CARD_FONTS, CARD_SIZES, CARD_TEXT_KEYS, MAX_ORNAMENTS,
  type CardImageLayer, type CardSize, type CardText, type CardTextKey, type TableCardSpec,
} from "@/lib/tableCard/spec";

interface AdminCardTemplate {
  id: string;
  key: string;
  name: string;
  badge: string;
  description: string;
  spec: TableCardSpec;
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
  spec: TableCardSpec;
}

interface Library {
  uploads: Array<{ url: string }>;
  builtin: Array<{ id: string; label: string; items: string[] }>;
}

const TEXT_LABELS: Record<CardTextKey, string> = { eyebrow: "Teks atas", title: "Judul (nama)", date: "Tanggal", instruction: "Petunjuk", footer: "Teks bawah" };
const SAMPLE_QR = `/api/public/qr?size=400&mark=RD&data=${encodeURIComponent("https://luxvite.id")}`;

const toDraft = (t: AdminCardTemplate): Draft => ({
  id: t.id, key: t.key, name: t.name, badge: t.badge, description: t.description, isActive: t.isActive, isBuiltin: t.isBuiltin, spec: t.spec,
});

function Slider({ label, value, min, max, step, onChange, disabled }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className="block">
      <span className="flex justify-between text-[11px] text-stone-600"><span>{label}</span><span className="font-mono">{+value.toFixed(3)}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-amber-700 disabled:opacity-40" />
    </label>
  );
}

function ColorField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <label className="flex items-center justify-between gap-2 text-[11px] text-stone-600">
      <span>{label}</span>
      <span className="flex items-center gap-1.5">
        <span className="font-mono">{value}</span>
        <input type="color" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="w-8 h-7 rounded border border-stone-200 disabled:opacity-40" />
      </span>
    </label>
  );
}

function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex items-center gap-1.5 text-[11px] text-stone-700 cursor-pointer">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="accent-amber-700" />
      {label}
    </label>
  );
}

/** Builder template Kartu Meja QR di tab "Fitur & Tampilan"; pratinjau memakai penggambar yang sama dengan PNG cetak klien. */
export default function CardTemplateManager({ showAdminToast }: { showAdminToast: (msg: string, ok?: boolean) => void }) {
  const feedback = useFeedback();
  const [templates, setTemplates] = useState<AdminCardTemplate[]>([]);
  const [usage, setUsage] = useState<Record<string, number>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [size, setSize] = useState<CardSize>("A4");
  const [textKey, setTextKey] = useState<CardTextKey>("title");
  const [qr, setQr] = useState<HTMLImageElement | null>(null);
  const [library, setLibrary] = useState<Library | null>(null);
  const [picker, setPicker] = useState<null | "background" | "ornament">(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async (selectId?: string | null) => {
    const res = await fetch("/api/admin/card-templates");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setLoadError(data.error || "Gagal memuat template kartu."); return; }
    setLoadError(null);
    setTemplates(data.templates);
    setUsage(data.usage);
    const keep = (data.templates as AdminCardTemplate[]).find((t) => t.id === selectId) ?? data.templates[0];
    if (keep) setDraft(toDraft(keep));
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    loadCardImage(SAMPLE_QR).then(setQr, () => setQr(null));
  }, []);

  const content = useMemo<TableCardContent>(() => ({
    eyebrow: "Kamera Kenangan Tamu",
    title: "Raka & Dewi",
    date: "SABTU, 20 DESEMBER 2026",
    instruction: "Pindai kode QR untuk mengabadikan momen istimewa dari sudut pandang Anda.",
    qr,
  }), [qr]);

  const locked = !!draft?.isBuiltin;
  const spec = draft?.spec;
  const setSpec = (fn: (s: TableCardSpec) => TableCardSpec) => setDraft((d) => (d ? { ...d, spec: fn(d.spec) } : d));
  const setText = (patch: Partial<CardText> & { text?: string }) =>
    setSpec((s) => ({ ...s, texts: { ...s.texts, [textKey]: { ...s.texts[textKey], ...patch } } }));
  const setOrnament = (i: number, patch: Partial<CardImageLayer>) =>
    setSpec((s) => ({ ...s, ornaments: s.ornaments.map((o, j) => (j === i ? { ...o, ...patch } : o)) }));

  async function openPicker(target: "background" | "ornament") {
    setPicker(target);
    if (library) return;
    const res = await fetch("/api/admin/card-templates/assets");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { showAdminToast(data.error || "Gagal memuat pustaka gambar.", false); setPicker(null); return; }
    setLibrary({ uploads: data.uploads, builtin: data.builtin });
  }

  function pickImage(url: string) {
    if (picker === "background") setSpec((s) => ({ ...s, background: { ...s.background, image: { url, opacity: s.background.image?.opacity ?? 1 } } }));
    else setSpec((s) => ({ ...s, ornaments: [...s.ornaments, { url, x: 0.5, y: 0.12, width: 0.4, opacity: 1 }] }));
    setPicker(null);
  }

  async function uploadImage(file: File) {
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/card-templates/assets", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    setUploading(false);
    if (!res.ok) { showAdminToast(data.error || "Gagal mengunggah gambar.", false); return; }
    setLibrary((lib) => (lib ? { ...lib, uploads: [{ url: data.url }, ...lib.uploads.filter((u) => u.url !== data.url)] } : lib));
    pickImage(data.url);
  }

  function duplicate() {
    if (!draft) return;
    setDraft({ ...draft, id: null, isBuiltin: false, isActive: false, key: `${draft.key}_salinan`.slice(0, 40), name: `${draft.name} (salinan)`.slice(0, 60) });
  }

  async function save() {
    if (!draft) return;
    const used = draft.id ? usage[draft.key] ?? 0 : 0;
    if (used > 0) {
      const ok = await feedback.confirm({ title: "Simpan perubahan template", message: `Template ini dipakai ${used} undangan. Kartu yang mereka unduh berikutnya memakai desain baru.`, confirmLabel: "Simpan" });
      if (!ok) return;
    }
    setSaving(true);
    const body = draft.isBuiltin
      ? { isActive: draft.isActive }
      : { name: draft.name, badge: draft.badge, description: draft.description, isActive: draft.isActive, spec: draft.spec, ...(draft.id ? {} : { key: draft.key }) };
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
    const patch = (t: AdminCardTemplate, sortOrder: number) =>
      fetch(`/api/admin/card-templates/${t.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder }) });
    const results = await Promise.all([patch(a, b.sortOrder), patch(b, a.sortOrder)]);
    if (results.some((r) => !r.ok)) showAdminToast("Gagal mengubah urutan.", false);
    await load(draft?.id);
  }

  if (loadError) return <p className="text-sm text-rose-700">{loadError}</p>;
  const text = spec?.texts[textKey];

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
        <p className="text-[10px] text-stone-500 leading-snug">Template bawaan dikunci. Pilih lalu tekan Duplikat untuk membuat desain baru darinya.</p>
      </div>

      {draft && spec && text && (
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
            {locked && <span className="text-[11px] text-stone-500">Template bawaan: desain dikunci, hanya status aktif yang bisa diubah.</span>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
            <div className="space-y-2">
              <TableCardCanvas spec={spec} content={content} size={size} label={draft.name || "baru"} />
              <select value={size} onChange={(e) => setSize(e.target.value as CardSize)} aria-label="Ukuran pratinjau" className="w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5">
                {(Object.keys(CARD_SIZES) as CardSize[]).map((k) => <option key={k} value={k}>{CARD_SIZES[k].name}</option>)}
              </select>
              <p className="text-[10px] text-stone-500 leading-snug">Pratinjau memakai penggambar yang sama dengan PNG yang diunduh klien, dengan nama dan QR contoh.</p>
            </div>

            <fieldset disabled={locked} className="space-y-4 min-w-0 disabled:opacity-60">
              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Latar</h4>
                <ColorField label="Warna latar" value={spec.background.color} onChange={(v) => setSpec((s) => ({ ...s, background: { ...s.background, color: v } }))} />
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => openPicker("background")} className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-stone-300 cursor-pointer">{spec.background.image ? "Ganti gambar latar" : "Pilih gambar latar"}</button>
                  {spec.background.image && <button type="button" onClick={() => setSpec((s) => ({ ...s, background: { ...s.background, image: null } }))} className="text-[11px] text-rose-700 hover:underline cursor-pointer">Lepas</button>}
                </div>
                {spec.background.image && (
                  <Slider label="Transparansi gambar latar" value={spec.background.image.opacity} min={0} max={1} step={0.05} onChange={(v) => setSpec((s) => ({ ...s, background: { ...s.background, image: s.background.image ? { ...s.background.image, opacity: v } : null } }))} />
                )}
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Garis tepi</h4>
                <Toggle label="Tampilkan garis tepi" checked={spec.frame.show} onChange={(v) => setSpec((s) => ({ ...s, frame: { ...s.frame, show: v } }))} />
                {spec.frame.show && (
                  <>
                    <ColorField label="Warna" value={spec.frame.color} onChange={(v) => setSpec((s) => ({ ...s, frame: { ...s.frame, color: v } }))} />
                    <Slider label="Tebal" value={spec.frame.width} min={0.001} max={0.03} step={0.001} onChange={(v) => setSpec((s) => ({ ...s, frame: { ...s.frame, width: v } }))} />
                    <Slider label="Jarak kiri-kanan" value={spec.frame.insetX} min={0} max={0.2} step={0.005} onChange={(v) => setSpec((s) => ({ ...s, frame: { ...s.frame, insetX: v } }))} />
                    <Slider label="Jarak atas-bawah" value={spec.frame.insetY} min={0} max={0.2} step={0.005} onChange={(v) => setSpec((s) => ({ ...s, frame: { ...s.frame, insetY: v } }))} />
                  </>
                )}
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Kotak QR</h4>
                <ColorField label="Warna kotak" value={spec.qr.boxColor} onChange={(v) => setSpec((s) => ({ ...s, qr: { ...s.qr, boxColor: v } }))} />
                <Slider label="Posisi dari atas" value={spec.qr.top} min={0} max={0.5} step={0.005} onChange={(v) => setSpec((s) => ({ ...s, qr: { ...s.qr, top: v } }))} />
                <Slider label="Ukuran" value={spec.qr.size} min={0.3} max={1} step={0.01} onChange={(v) => setSpec((s) => ({ ...s, qr: { ...s.qr, size: v } }))} />
                <Slider label="Sudut membulat" value={spec.qr.radius} min={0} max={0.3} step={0.005} onChange={(v) => setSpec((s) => ({ ...s, qr: { ...s.qr, radius: v } }))} />
                <Slider label="Jarak QR ke tepi kotak" value={spec.qr.padding} min={0.04} max={0.2} step={0.005} onChange={(v) => setSpec((s) => ({ ...s, qr: { ...s.qr, padding: v } }))} />
                <Toggle label="Bayangan kotak" checked={spec.qr.shadow} onChange={(v) => setSpec((s) => ({ ...s, qr: { ...s.qr, shadow: v } }))} />
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Teks</h4>
                <div className="flex flex-wrap gap-1">
                  {CARD_TEXT_KEYS.map((k) => (
                    <button key={k} type="button" onClick={() => setTextKey(k)} className={`px-2 py-0.5 text-[11px] rounded-full border cursor-pointer ${textKey === k ? "bg-stone-900 text-white border-stone-900" : "border-stone-300"}`}>{TEXT_LABELS[k]}</button>
                  ))}
                </div>
                <Toggle label="Tampilkan" checked={text.show} onChange={(v) => setText({ show: v })} />
                {textKey === "footer" && (
                  <label className="block text-[11px] text-stone-600">Isi teks bawah
                    <input value={spec.texts.footer.text} maxLength={60} onChange={(e) => setText({ text: e.target.value })} className="mt-0.5 w-full px-2.5 py-1.5 text-sm border border-stone-200 rounded-lg" />
                  </label>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[11px] text-stone-600">Font
                    <select value={text.font} onChange={(e) => setText({ font: e.target.value as CardText["font"] })} className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5">
                      {CARD_FONTS.map((f) => <option key={f} value={f}>{f === "serif" ? "Serif perangkat" : f === "sans-serif" ? "Sans-serif perangkat" : f}</option>)}
                    </select>
                  </label>
                  <label className="block text-[11px] text-stone-600">Ketebalan
                    <select value={text.weight} onChange={(e) => setText({ weight: Number(e.target.value) })} className="mt-0.5 w-full text-xs border border-stone-200 rounded-lg px-2 py-1.5">
                      {[300, 400, 500, 600, 700].map((w) => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </label>
                </div>
                <ColorField label="Warna" value={text.color} onChange={(v) => setText({ color: v })} />
                <Slider label="Ukuran" value={text.size} min={0.01} max={0.12} step={0.001} onChange={(v) => setText({ size: v })} />
                <Slider label="Jarak huruf (px cetak)" value={text.letterSpacing} min={0} max={40} step={1} onChange={(v) => setText({ letterSpacing: v })} />
                <Slider label={textKey === "footer" ? "Jarak dari bawah" : "Jarak dari blok sebelumnya"} value={text.offset} min={0} max={0.3} step={0.005} onChange={(v) => setText({ offset: v })} />
                {textKey !== "footer" && <Slider label="Tinggi baris" value={text.lineHeight} min={0.01} max={0.12} step={0.002} onChange={(v) => setText({ lineHeight: v })} />}
                <Toggle label="Huruf besar semua" checked={text.uppercase} onChange={(v) => setText({ uppercase: v })} />
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Ornamen ({spec.ornaments.length}/{MAX_ORNAMENTS})</h4>
                {spec.ornaments.map((o, i) => (
                  <div key={`${o.url}-${i}`} className="border border-stone-200 rounded-xl p-2 space-y-1">
                    <div className="flex items-center gap-2">
                      <img src={o.url} alt="" className="w-10 h-10 object-contain bg-stone-50 rounded" />
                      <span className="flex-1 min-w-0 text-[10px] font-mono text-stone-500 truncate">{o.url.split("/").pop()}</span>
                      <button type="button" onClick={() => setSpec((s) => ({ ...s, ornaments: s.ornaments.filter((_, j) => j !== i) }))} className="text-[11px] text-rose-700 hover:underline cursor-pointer">Hapus</button>
                    </div>
                    <Slider label="Posisi X" value={o.x} min={-0.5} max={1.5} step={0.005} onChange={(v) => setOrnament(i, { x: v })} />
                    <Slider label="Posisi Y" value={o.y} min={-0.5} max={1.5} step={0.005} onChange={(v) => setOrnament(i, { y: v })} />
                    <Slider label="Lebar" value={o.width} min={0.02} max={2} step={0.01} onChange={(v) => setOrnament(i, { width: v })} />
                    <Slider label="Transparansi" value={o.opacity} min={0} max={1} step={0.05} onChange={(v) => setOrnament(i, { opacity: v })} />
                  </div>
                ))}
                {spec.ornaments.length < MAX_ORNAMENTS && (
                  <button type="button" onClick={() => openPicker("ornament")} className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-stone-300 cursor-pointer">+ Tambah ornamen</button>
                )}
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

      {picker && (
        <div className="fixed inset-0 z-[60] bg-stone-950/60 flex items-center justify-center p-4" onClick={() => setPicker(null)}>
          <div role="dialog" aria-label="Pustaka gambar" className="bg-white rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-y-auto p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-stone-900">{picker === "background" ? "Pilih gambar latar" : "Pilih ornamen"}</h4>
              <div className="flex items-center gap-2">
                <label className={`px-3 py-1.5 text-xs font-bold rounded-lg border border-stone-300 ${uploading ? "opacity-50 cursor-wait" : "cursor-pointer hover:bg-stone-50"}`}>
                  {uploading ? "Mengunggah..." : "Unggah gambar"}
                  <input type="file" accept="image/png,image/webp,image/jpeg" disabled={uploading} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void uploadImage(f); }} />
                </label>
                <button type="button" onClick={() => setPicker(null)} aria-label="Tutup" className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 cursor-pointer">×</button>
              </div>
            </div>
            {!library ? <p className="text-xs text-stone-500">Memuat pustaka...</p> : (
              <>
                {[{ id: "uploads", label: "Unggahan", items: library.uploads.map((u) => u.url) }, ...library.builtin].map((group) => group.items.length > 0 && (
                  <div key={group.id} className="space-y-1.5">
                    <p className="text-[11px] font-bold text-stone-600">{group.label}</p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {group.items.map((url) => (
                        <button key={url} type="button" onClick={() => pickImage(url)} className="aspect-square rounded-lg border border-stone-200 bg-stone-50 hover:border-amber-600 p-1 cursor-pointer" title={url}>
                          <img src={url} alt="" loading="lazy" className="w-full h-full object-contain" />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
            <p className="text-[10px] text-stone-500">Gambar disimpan di pustaka yang sama dengan Theme Builder (PNG, WebP, JPEG; maks. 6 MB). Pakai gambar yang boleh dipakai komersial.</p>
          </div>
        </div>
      )}
    </div>
  );
}
