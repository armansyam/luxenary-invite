"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FilmLookCompare from "@/components/client/moments/FilmLookCompare";
import { useFeedback } from "@/components/ui/Feedback";
import type { FilmLook, HslBand } from "@/lib/memoriesFilters";
import {
  COLOR_CONTROLS, EMPTY_LOOK, hexToTint, readColorChain, readCurve, tintToHex, writeColorChain, writeCurve,
  type ColorFn, type CurveSliders,
} from "./lookEditorModel";

interface AdminFilter extends FilmLook {
  id: string;
  dbId: string;
  name: string;
  subName: string;
  desc: string;
  badge: string;
  isActive: boolean;
  sortOrder: number;
  lutInfo?: LutInfo;
}

type LutInfo = { size: number; name?: string };

interface Draft {
  dbId: string | null;
  key: string;
  name: string;
  subName: string;
  description: string;
  badge: string;
  isActive: boolean;
  look: FilmLook;
  lutInfo?: LutInfo;
  /** Duplikat preset ber-LUT: LUT diambil dari preset asal dan ikut dikirim saat preset baru dibuat. */
  lutSourceDbId?: string;
}

const BANDS: ReadonlyArray<readonly [HslBand, string]> = [["red", "Merah"], ["yellow", "Kuning"], ["green", "Hijau"], ["cyan", "Cyan"], ["blue", "Biru"], ["magenta", "Magenta"]];
const CHANNELS = [["all", "Utama"], ["r", "Merah"], ["g", "Hijau"], ["b", "Biru"]] as const;
const SAMPLES = [
  ["/assets/homepage/exp_memory_03.webp", "Potret dan dedaunan"],
  ["/assets/homepage/showcase_romantic.webp", "Pantai terang"],
  ["/assets/homepage/exp_memory_01.webp", "Pasangan di pantai"],
] as const;

function lookOf(f: AdminFilter): FilmLook {
  const { color, hsl, curves, shadowTint, highlightTint, fade, grain, vignette } = f;
  return { color, hsl, curves, shadowTint, highlightTint, fade, grain, vignette };
}

const toDraft = (f: AdminFilter): Draft => ({
  dbId: f.dbId, key: f.id, name: f.name, subName: f.subName, description: f.desc, badge: f.badge,
  isActive: f.isActive, look: lookOf(f), lutInfo: f.lutInfo,
});

async function fetchLutData(dbId: string): Promise<unknown> {
  const res = await fetch(`/api/admin/camera-filters/${dbId}/lut`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Gagal memuat LUT preset asal.");
  return data.lut;
}

const emptyDraft = (): Draft => ({ dbId: null, key: "", name: "", subName: "", description: "", badge: "", isActive: true, look: EMPTY_LOOK });

function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="flex justify-between text-[11px] text-stone-600"><span>{label}</span><span className="font-mono">{+value.toFixed(2)}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-amber-700" />
    </label>
  );
}

export default function CameraFilterManager({ showAdminToast }: { showAdminToast: (msg: string, ok?: boolean) => void }) {
  const feedback = useFeedback();
  const [filters, setFilters] = useState<AdminFilter[]>([]);
  const [usage, setUsage] = useState<Record<string, { total: number; live: number }>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [sample, setSample] = useState<string>(SAMPLES[0][0]);
  // Foto uji admin hanya dibuka di peramban (blob URL), tidak diunggah ke server.
  const [ownPhotos, setOwnPhotos] = useState<Array<{ url: string; name: string }>>([]);
  const ownPhotoUrls = useRef(new Set<string>());
  useEffect(() => {
    const urls = ownPhotoUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function addOwnPhotos(files: FileList | null) {
    for (const file of Array.from(files ?? [])) {
      const url = URL.createObjectURL(file);
      const probe = new Image();
      probe.onload = () => {
        ownPhotoUrls.current.add(url);
        setOwnPhotos((list) => [...list, { url, name: file.name }]);
        setSample(url);
      };
      probe.onerror = () => {
        URL.revokeObjectURL(url);
        showAdminToast(`${file.name} tidak bisa dibaca peramban. Pakai JPG, PNG, atau WebP.`, false);
      };
      probe.src = url;
    }
  }

  function removeOwnPhoto(url: string) {
    URL.revokeObjectURL(url);
    ownPhotoUrls.current.delete(url);
    setOwnPhotos((list) => list.filter((p) => p.url !== url));
    if (sample === url) setSample(SAMPLES[0][0]);
  }
  const [band, setBand] = useState<HslBand>("green");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number][0]>("all");
  const [lutBusy, setLutBusy] = useState(false);
  // Dinaikkan setiap LUT diganti agar pratinjau tidak memakai LUT lama dari cache permintaan.
  const [lutVersion, setLutVersion] = useState(0);

  const load = useCallback(async (selectDbId?: string | null) => {
    const res = await fetch("/api/admin/camera-filters");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setLoadError(data.error || "Gagal memuat preset."); return; }
    setLoadError(null);
    setFilters(data.filters);
    setUsage(data.usage);
    const keep = (data.filters as AdminFilter[]).find((f) => f.dbId === (selectDbId ?? draft?.dbId)) ?? data.filters[0];
    if (keep) setDraft(toDraft(keep));
  }, [draft?.dbId]);

  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- muat sekali saat tab dibuka

  const look = draft?.look ?? EMPTY_LOOK;
  const colorValues = useMemo(() => readColorChain(look.color), [look.color]);
  const setLook = (patch: Partial<FilmLook>) => setDraft((d) => (d ? { ...d, look: { ...d.look, ...patch } } : d));
  const setColor = (fn: ColorFn, v: number) => setLook({ color: writeColorChain({ ...colorValues, [fn]: v }) });
  const hslAdj = look.hsl?.[band] ?? {};
  const setHsl = (field: "hue" | "sat" | "light", v: number) => {
    const next = { ...(look.hsl ?? {}), [band]: { ...hslAdj, [field]: v } };
    setLook({ hsl: next });
  };
  const curveValues = readCurve(look.curves?.[channel]);
  const setCurve = (field: keyof CurveSliders, v: number) => {
    const pts = writeCurve({ ...curveValues, [field]: v });
    const next = { ...(look.curves ?? {}) };
    if (pts) next[channel] = pts; else delete next[channel];
    setLook({ curves: next });
  };
  const currentUsage = draft?.key ? usage[draft.key] : undefined;

  async function save() {
    if (!draft) return;
    if (draft.dbId && currentUsage && currentUsage.total > 0) {
      const ok = await feedback.confirm({
        title: "Simpan perubahan preset",
        message: `Preset ini dipakai ${currentUsage.total} undangan (${currentUsage.live} sudah terbit). Foto tamu berikutnya di undangan itu akan memakai warna baru.`,
        confirmLabel: "Simpan",
      });
      if (!ok) return;
    }
    setSaving(true);
    let lookBody: FilmLook = draft.look;
    if (!draft.dbId && draft.lutSourceDbId) {
      try {
        lookBody = { ...draft.look, lut: (await fetchLutData(draft.lutSourceDbId)) as FilmLook["lut"] };
      } catch (err) {
        setSaving(false);
        showAdminToast((err as Error).message, false);
        return;
      }
    }
    const body = { name: draft.name, subName: draft.subName, description: draft.description, badge: draft.badge, isActive: draft.isActive, look: lookBody, ...(draft.dbId ? {} : { key: draft.key }) };
    const res = await fetch(draft.dbId ? `/api/admin/camera-filters/${draft.dbId}` : "/api/admin/camera-filters", {
      method: draft.dbId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { showAdminToast(data.error || "Gagal menyimpan preset.", false); return; }
    showAdminToast("Preset tersimpan.");
    await load(draft.dbId ?? data.id);
  }

  async function remove() {
    if (!draft?.dbId) return;
    const ok = await feedback.confirm({ title: "Hapus preset", message: `Hapus preset "${draft.name}"? Tindakan ini tidak bisa dibatalkan.`, confirmLabel: "Hapus", danger: true });
    if (!ok) return;
    const res = await fetch(`/api/admin/camera-filters/${draft.dbId}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { showAdminToast(data.error || "Gagal menghapus preset.", false); return; }
    showAdminToast("Preset dihapus.");
    await load(null);
  }

  const applyLutInfo = (dbId: string, lutInfo: LutInfo | undefined) => {
    setLutVersion((v) => v + 1);
    setFilters((list) => list.map((f) => (f.dbId === dbId ? { ...f, lutInfo } : f)));
    setDraft((d) => (d && d.dbId === dbId ? { ...d, lutInfo } : d));
  };

  async function uploadLut(file: File) {
    if (!draft?.dbId) return;
    const dbId = draft.dbId;
    setLutBusy(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/api/admin/camera-filters/${dbId}/lut`, { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    setLutBusy(false);
    if (!res.ok) { showAdminToast(data.error || "Gagal mengunggah LUT.", false); return; }
    applyLutInfo(dbId, data.lutInfo);
    showAdminToast(data.originalSize > data.lutInfo.size ? `LUT tersimpan (${data.originalSize}³ diperkecil ke ${data.lutInfo.size}³).` : "LUT tersimpan.");
  }

  async function removeLut() {
    if (!draft?.dbId) return;
    const dbId = draft.dbId;
    const ok = await feedback.confirm({ title: "Hapus LUT", message: `Hapus LUT dari preset "${draft.name}"? Pengaturan lain tetap.`, confirmLabel: "Hapus LUT", danger: true });
    if (!ok) return;
    setLutBusy(true);
    const res = await fetch(`/api/admin/camera-filters/${dbId}/lut`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setLutBusy(false);
    if (!res.ok) { showAdminToast(data.error || "Gagal menghapus LUT.", false); return; }
    applyLutInfo(dbId, undefined);
    showAdminToast("LUT dihapus.");
  }

  const lutPreviewUrl = draft?.dbId && draft.lutInfo
    ? `/api/admin/camera-filters/${draft.dbId}/lut?v=${lutVersion}`
    : draft && !draft.dbId && draft.lutSourceDbId
      ? `/api/admin/camera-filters/${draft.lutSourceDbId}/lut?v=${lutVersion}`
      : undefined;

  async function move(index: number, dir: -1 | 1) {
    const a = filters[index];
    const b = filters[index + dir];
    if (!a || !b) return;
    const patch = (f: AdminFilter, sortOrder: number) =>
      fetch(`/api/admin/camera-filters/${f.dbId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder }) });
    const results = await Promise.all([patch(a, b.sortOrder), patch(b, a.sortOrder)]);
    if (results.some((r) => !r.ok)) showAdminToast("Gagal mengubah urutan.", false);
    await load(draft?.dbId);
  }

  if (loadError) return <p className="text-sm text-rose-700">{loadError}</p>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-4">
      <div className="space-y-2">
        <button type="button" onClick={() => setDraft(emptyDraft())} className="w-full py-2 text-xs font-bold rounded-xl border border-stone-300 bg-white hover:bg-stone-50 cursor-pointer">
          + Preset Baru
        </button>
        <ul className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden bg-white max-h-[640px] overflow-y-auto">
          {filters.map((f, i) => {
            const u = usage[f.id];
            const selected = draft?.dbId === f.dbId;
            return (
              <li key={f.dbId} className={`flex items-center gap-1 pr-1 ${selected ? "bg-amber-50" : ""}`}>
                <button type="button" onClick={() => setDraft(toDraft(f))} className="flex-1 min-w-0 text-left px-3 py-2 cursor-pointer">
                  <span className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${f.isActive ? "bg-emerald-500" : "bg-stone-300"}`} aria-label={f.isActive ? "Aktif" : "Nonaktif"} />
                    <span className="text-xs font-bold text-stone-900 truncate">{f.name}</span>
                  </span>
                  <span className="block text-[10px] text-stone-500 font-mono truncate">
                    {f.id} · {u ? `${u.total} undangan` : "belum dipakai"}
                  </span>
                </button>
                <span className="flex flex-col">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1 text-stone-400 hover:text-stone-700 disabled:opacity-30 cursor-pointer" aria-label={`Naikkan ${f.name}`}>▲</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === filters.length - 1} className="px-1 text-stone-400 hover:text-stone-700 disabled:opacity-30 cursor-pointer" aria-label={`Turunkan ${f.name}`}>▼</button>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {draft && (
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="block text-[11px] text-stone-600">Key (tersimpan di undangan, tidak bisa diubah)
              <input value={draft.key} disabled={!!draft.dbId} onChange={(e) => setDraft({ ...draft, key: e.target.value.toLowerCase() })} placeholder="contoh: senja_hangat" className="mt-0.5 w-full px-2.5 py-1.5 text-sm font-mono border border-stone-200 rounded-lg disabled:bg-stone-50" />
            </label>
            <label className="block text-[11px] text-stone-600">Nama
              <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="mt-0.5 w-full px-2.5 py-1.5 text-sm border border-stone-200 rounded-lg" />
            </label>
            <label className="block text-[11px] text-stone-600">Subjudul
              <input value={draft.subName} onChange={(e) => setDraft({ ...draft, subName: e.target.value })} className="mt-0.5 w-full px-2.5 py-1.5 text-sm border border-stone-200 rounded-lg" />
            </label>
            <label className="block text-[11px] text-stone-600">Label kecil
              <input value={draft.badge} onChange={(e) => setDraft({ ...draft, badge: e.target.value })} className="mt-0.5 w-full px-2.5 py-1.5 text-sm border border-stone-200 rounded-lg" />
            </label>
            <label className="block text-[11px] text-stone-600 sm:col-span-2">Deskripsi untuk klien
              <input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="mt-0.5 w-full px-2.5 py-1.5 text-sm border border-stone-200 rounded-lg" />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={draft.isActive} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} className="accent-amber-700" />
              Aktif (bisa dipilih klien)
            </label>
            <span className="text-[11px] text-stone-400">Preset aktif tersedia untuk semua undangan yang paketnya punya fitur kamera tamu.</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
            <div className="space-y-2">
              <FilmLookCompare look={look} label={draft.name || "baru"} src={sample} lutUrl={lutPreviewUrl} />
              <div className="flex flex-wrap items-center gap-2">
                <select value={sample} onChange={(e) => setSample(e.target.value)} aria-label="Foto pratinjau" className="w-full min-w-0 text-xs border border-stone-200 rounded-lg px-2 py-1.5">
                  {SAMPLES.map(([src, label]) => <option key={src} value={src}>{label}</option>)}
                  {ownPhotos.map((p) => <option key={p.url} value={p.url}>Foto saya: {p.name}</option>)}
                </select>
                <label className="shrink-0 px-3 py-1.5 text-xs font-bold rounded-lg border border-stone-300 cursor-pointer hover:bg-stone-50">
                  Pakai foto sendiri
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      addOwnPhotos(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
                {ownPhotos.some((p) => p.url === sample) && (
                  <button type="button" onClick={() => removeOwnPhoto(sample)} className="shrink-0 px-2 text-xs text-rose-700 hover:underline cursor-pointer">Lepas</button>
                )}
              </div>
              <p className="text-[10px] text-stone-500 leading-snug">
                Pratinjau memakai mesin dan pengaman adaptif yang sama dengan kamera tamu. Foto sendiri hanya dibuka di peramban ini, tidak diunggah, dan hilang saat halaman ditutup.
              </p>

              <section className="space-y-1.5 border border-stone-200 rounded-xl p-3">
                <h4 className="text-xs font-bold text-stone-800">LUT (.cube)</h4>
                <p className="text-[11px] text-stone-600">
                  {draft.lutInfo
                    ? <>Terpasang: <span className="font-mono">{draft.lutInfo.name || "tanpa nama"}</span> ({draft.lutInfo.size}³)</>
                    : draft.lutSourceDbId ? "LUT preset asal ikut disalin saat preset dibuat." : "Belum ada LUT."}
                </p>
                {draft.dbId ? (
                  <div className="flex flex-wrap gap-2">
                    <label className={`px-3 py-1.5 text-xs font-bold rounded-xl border border-stone-300 ${lutBusy ? "opacity-50 cursor-wait" : "cursor-pointer hover:bg-stone-50"}`}>
                      {lutBusy ? "Memproses..." : draft.lutInfo ? "Ganti LUT" : "Unggah LUT"}
                      <input
                        type="file"
                        accept=".cube"
                        disabled={lutBusy}
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) void uploadLut(file);
                        }}
                      />
                    </label>
                    {draft.lutInfo && (
                      <button type="button" onClick={removeLut} disabled={lutBusy} className="px-3 py-1.5 text-xs font-bold rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer">Hapus LUT</button>
                    )}
                  </div>
                ) : (
                  !draft.lutSourceDbId && <p className="text-[10px] text-stone-500">Simpan preset dulu, lalu unggah LUT.</p>
                )}
                <p className="text-[10px] text-stone-500 leading-snug">
                  LUT diterapkan sebelum pengaturan lain. Layar bidik kamera tamu tidak bisa menampilkannya; LUT hanya terlihat di foto hasil. Pakai LUT yang lisensinya mengizinkan penggunaan komersial.
                </p>
              </section>
            </div>

            <div className="space-y-4">
              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Warna dasar</h4>
                {COLOR_CONTROLS.map((c) => (
                  <Slider key={c.fn} label={c.label} value={colorValues[c.fn]} min={c.min} max={c.max} step={c.step} onChange={(v) => setColor(c.fn, v)} />
                ))}
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Per warna (HSL)</h4>
                <div className="flex flex-wrap gap-1">
                  {BANDS.map(([id, label]) => (
                    <button key={id} type="button" onClick={() => setBand(id)} className={`px-2 py-0.5 text-[11px] rounded-full border cursor-pointer ${band === id ? "bg-stone-900 text-white border-stone-900" : "border-stone-300"}`}>{label}</button>
                  ))}
                </div>
                <Slider label="Geser hue (°)" value={hslAdj.hue ?? 0} min={-40} max={40} step={1} onChange={(v) => setHsl("hue", v)} />
                <Slider label="Saturasi" value={hslAdj.sat ?? 0} min={-1} max={1} step={0.05} onChange={(v) => setHsl("sat", v)} />
                <Slider label="Kecerahan" value={hslAdj.light ?? 0} min={-0.5} max={0.5} step={0.05} onChange={(v) => setHsl("light", v)} />
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Kurva nada</h4>
                <div className="flex flex-wrap gap-1">
                  {CHANNELS.map(([id, label]) => (
                    <button key={id} type="button" onClick={() => setChannel(id)} className={`px-2 py-0.5 text-[11px] rounded-full border cursor-pointer ${channel === id ? "bg-stone-900 text-white border-stone-900" : "border-stone-300"}`}>{label}</button>
                  ))}
                </div>
                {(look.curves?.[channel]?.length ?? 0) > 3 && (
                  <p className="text-[10px] text-amber-800">Kurva ini punya {look.curves?.[channel]?.length} titik; menggeser slider menggantinya dengan kurva 3 titik.</p>
                )}
                <Slider label="Hitam (keluaran di 0)" value={curveValues.black} min={0} max={80} step={1} onChange={(v) => setCurve("black", v)} />
                <Slider label="Tengah (keluaran di 128)" value={curveValues.mid} min={80} max={176} step={1} onChange={(v) => setCurve("mid", v)} />
                <Slider label="Putih (keluaran di 255)" value={curveValues.white} min={180} max={255} step={1} onChange={(v) => setCurve("white", v)} />
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-800">Tint dan efek</h4>
                {(["shadowTint", "highlightTint"] as const).map((k) => (
                  <div key={k} className="flex items-center gap-2">
                    <input type="color" value={tintToHex(look[k])} onChange={(e) => setLook({ [k]: hexToTint(e.target.value, look[k]?.[3] || 0.1) })} className="w-8 h-8 rounded border border-stone-200" aria-label={k === "shadowTint" ? "Warna tint bayangan" : "Warna tint sorotan"} />
                    <div className="flex-1">
                      <Slider label={k === "shadowTint" ? "Tint bayangan" : "Tint sorotan"} value={look[k]?.[3] ?? 0} min={0} max={0.4} step={0.01} onChange={(v) => setLook({ [k]: hexToTint(tintToHex(look[k]), v) })} />
                    </div>
                  </div>
                ))}
                <Slider label="Fade (hitam pudar)" value={look.fade ?? 0} min={0} max={0.15} step={0.005} onChange={(v) => setLook({ fade: v || undefined })} />
                <Slider label="Grain" value={look.grain ?? 0} min={0} max={0.08} step={0.005} onChange={(v) => setLook({ grain: v || undefined })} />
                <Slider label="Vignette" value={look.vignette} min={0} max={0.6} step={0.01} onChange={(v) => setLook({ vignette: v })} />
              </section>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100">
            {currentUsage && <span className="text-[11px] text-stone-500">Dipakai {currentUsage.total} undangan ({currentUsage.live} sudah terbit).</span>}
            <span className="flex-1" />
            {draft.dbId && (
              <button type="button" onClick={() => setDraft({ ...draft, dbId: null, key: `${draft.key}_salinan`.slice(0, 40), name: `${draft.name} (salinan)`.slice(0, 60), lutSourceDbId: draft.lutInfo ? draft.dbId! : undefined, lutInfo: undefined })} className="px-3 py-1.5 text-xs font-bold rounded-xl border border-stone-300 cursor-pointer">Duplikat</button>
            )}
            {draft.dbId && (
              <button type="button" onClick={remove} className="px-3 py-1.5 text-xs font-bold rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer">Hapus</button>
            )}
            <button type="button" onClick={save} disabled={saving} className="px-4 py-1.5 text-xs font-bold rounded-xl bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer">
              {saving ? "Menyimpan..." : draft.dbId ? "Simpan" : "Buat Preset"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
