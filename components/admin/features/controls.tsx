"use client";

import { useEffect, useState } from "react";

/** Kontrol bersama builder template di tab "Fitur & Tampilan" (Kartu Meja QR dan Layar Pembuka). */

export function Slider({ label, value, min, max, step, onChange, disabled }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className="block">
      <span className="flex justify-between text-[11px] text-stone-600"><span>{label}</span><span className="font-mono">{+value.toFixed(3)}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-amber-700 disabled:opacity-40" />
    </label>
  );
}

export function ColorField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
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

export function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex items-center gap-1.5 text-[11px] text-stone-700 cursor-pointer">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="accent-amber-700" />
      {label}
    </label>
  );
}

interface Library {
  uploads: Array<{ url: string }>;
  builtin: Array<{ id: string; label: string; items: string[] }>;
}

/** Pustaka gambar bersama Theme Builder (pilih atau unggah), lewat rute dengan modul izin `features`. */
export function AssetPicker({ title, onPick, onClose, onError }: { title: string; onPick: (url: string) => void; onClose: () => void; onError: (msg: string) => void }) {
  const [library, setLibrary] = useState<Library | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/card-templates/assets")
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Gagal memuat pustaka gambar.");
        if (alive) setLibrary({ uploads: data.uploads, builtin: data.builtin });
      })
      .catch((err: Error) => {
        if (!alive) return;
        onError(err.message);
        onClose();
      });
    return () => {
      alive = false;
    };
  }, [onClose, onError]);

  async function upload(file: File) {
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/card-templates/assets", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    setUploading(false);
    if (!res.ok) { onError(data.error || "Gagal mengunggah gambar."); return; }
    onPick(data.url);
  }

  return (
    <div className="fixed inset-0 z-[60] bg-stone-950/60 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-label="Pustaka gambar" className="bg-white rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-y-auto p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-stone-900">{title}</h4>
          <div className="flex items-center gap-2">
            <label className={`px-3 py-1.5 text-xs font-bold rounded-lg border border-stone-300 ${uploading ? "opacity-50 cursor-wait" : "cursor-pointer hover:bg-stone-50"}`}>
              {uploading ? "Mengunggah..." : "Unggah gambar"}
              <input type="file" accept="image/png,image/webp,image/jpeg" disabled={uploading} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
            </label>
            <button type="button" onClick={onClose} aria-label="Tutup" className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 cursor-pointer">×</button>
          </div>
        </div>
        {!library ? <p className="text-xs text-stone-500">Memuat pustaka...</p> : (
          <>
            {[{ id: "uploads", label: "Unggahan", items: library.uploads.map((u) => u.url) }, ...library.builtin].map((group) => group.items.length > 0 && (
              <div key={group.id} className="space-y-1.5">
                <p className="text-[11px] font-bold text-stone-600">{group.label}</p>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {group.items.map((url) => (
                    <button key={url} type="button" onClick={() => onPick(url)} className="aspect-square rounded-lg border border-stone-200 bg-stone-50 hover:border-amber-600 p-1 cursor-pointer" title={url}>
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
  );
}
