"use client";

import { useEffect, useMemo, useState } from "react";
import type { MomentsPhotoItem } from "@/components/client/moments/MomentsStudioPanels";

const GROUPS_PER_PAGE = 20;

interface GuestGroup {
  key: string;
  name: string;
  message: string;
  latestAt: string;
  photos: MomentsPhotoItem[];
}

interface GuestPhotoFeedProps {
  photos: MomentsPhotoItem[];
  messageByToken: Record<string, string>;
  onDeletePhoto: (id: string) => void;
}

/**
 * Satu grup per perangkat tamu (`senderEmail`), urutan grup mengikuti foto terbaru. `photos` harus urut terbaru dulu
 * (seperti respons API). Pesan dari `guest_memory_messages` diutamakan; unggahan lama memakai `guest_memories.message`.
 */
export function groupPhotosByGuest(photos: MomentsPhotoItem[], messageByToken: Record<string, string>): GuestGroup[] {
  const byKey = new Map<string, GuestGroup>();
  for (const photo of photos) {
    const key = photo.senderEmail || photo.id;
    const group = byKey.get(key);
    if (group) {
      group.photos.push(photo);
      if (!group.message && photo.message) group.message = photo.message;
    } else {
      byKey.set(key, {
        key,
        name: photo.senderName || "Tamu Undangan",
        message: messageByToken[key] || photo.message || "",
        latestAt: photo.createdAt,
        photos: [photo],
      });
    }
  }
  return [...byKey.values()];
}

const timeLabel = (iso: string) =>
  iso ? new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

/**
 * Foto tamu dikelompokkan per perangkat (token `gst_...` di `senderEmail`), sama seperti kartu roll di galeri tamu,
 * agar dasbor tetap terbaca saat foto mencapai ratusan.
 */
export default function GuestPhotoFeed({ photos, messageByToken, onDeletePhoto }: GuestPhotoFeedProps) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [visibleGroups, setVisibleGroups] = useState(GROUPS_PER_PAGE);

  const groups = useMemo(() => groupPhotosByGuest(photos, messageByToken), [photos, messageByToken]);
  // Dibaca dari `groups` agar jumlah di popup ikut berkurang saat foto dihapus; popup tertutup bila fotonya habis.
  const openGroup = openKey ? groups.find((g) => g.key === openKey) ?? null : null;

  useEffect(() => {
    if (!openGroup) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenKey(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openGroup]);

  return (
    <div className="space-y-1.5">
      <p className="text-[11px] text-stone-500">{groups.length} tamu · {photos.length} foto</p>
      <ul className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
        {groups.slice(0, visibleGroups).map((group) => {
          const cover = group.photos[0];
          return (
            <li key={group.key} className="bg-white">
              <button
                type="button"
                onClick={() => setOpenKey(group.key)}
                aria-haspopup="dialog"
                className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-stone-50 transition cursor-pointer"
              >
                <span className="relative shrink-0">
                  <img src={cover.thumbnailUrl || cover.mediaUrl} alt="" loading="lazy" className="w-11 h-11 rounded-lg object-cover border border-stone-200 bg-stone-100" />
                  <span className="absolute -bottom-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-stone-900 text-white text-[10px] font-mono font-bold flex items-center justify-center border-2 border-white">
                    {group.photos.length}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="text-xs font-bold text-stone-900 truncate">{group.name}</span>
                    <span className="text-[10px] text-stone-400 shrink-0">{timeLabel(group.latestAt)}</span>
                  </span>
                  <span className={`block text-[11px] leading-snug truncate ${group.message ? "text-stone-600 italic" : "text-stone-400"}`}>
                    {group.message ? `“${group.message}”` : "Tanpa pesan"}
                  </span>
                </span>
                <svg className="w-4 h-4 text-stone-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>
      {groups.length > visibleGroups && (
        <button
          type="button"
          onClick={() => setVisibleGroups((v) => v + GROUPS_PER_PAGE)}
          className="w-full py-2 text-xs font-bold text-stone-700 border border-stone-200 rounded-xl hover:bg-stone-50 transition cursor-pointer"
        >
          Tampilkan {Math.min(GROUPS_PER_PAGE, groups.length - visibleGroups)} tamu lagi
        </button>
      )}

      {openGroup && (
        // z-[60]: di atas navigasi bawah dasbor (z-50), di bawah dialog konfirmasi hapus (components/ui/Feedback.tsx, z-[100]).
        <div
          className="fixed inset-0 z-[60] bg-stone-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setOpenKey(null); }}
        >
          <div role="dialog" aria-modal="true" aria-label={`Foto dari ${openGroup.name}`} className="w-full sm:max-w-2xl max-h-[85vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col">
            <div className="flex items-start gap-3 px-4 pt-4 pb-3 border-b border-stone-100">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-stone-900 truncate">{openGroup.name}</p>
                <p className="text-[11px] text-stone-500">{openGroup.photos.length} foto · terakhir {timeLabel(openGroup.latestAt)}</p>
                {openGroup.message && <p className="text-xs text-stone-700 italic mt-1.5 leading-relaxed">“{openGroup.message}”</p>}
              </div>
              <button
                type="button"
                onClick={() => setOpenKey(null)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                aria-label="Tutup"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="overflow-y-auto p-3 grid grid-cols-4 sm:grid-cols-6 gap-1.5">
              {openGroup.photos.map((photo) => (
                <div key={photo.id} className="group relative rounded-lg overflow-hidden border border-stone-200 bg-stone-100 aspect-square">
                  <a href={photo.mediaUrl} target="_blank" rel="noopener noreferrer" title="Buka foto ukuran penuh">
                    <img src={photo.thumbnailUrl || photo.mediaUrl} alt={`Foto ${openGroup.name}`} loading="lazy" className="w-full h-full object-cover" />
                  </a>
                  <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent text-white text-[9px] font-mono px-1 py-0.5 pointer-events-none">
                    {new Date(photo.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeletePhoto(photo.id)}
                    className="absolute top-1 right-1 p-1 bg-stone-950/55 sm:bg-red-600/90 text-white rounded-md sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                    title="Hapus foto ini"
                    aria-label="Hapus foto ini"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
