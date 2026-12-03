"use client";

import { useMemo, useState } from "react";
import type { MomentsPhotoItem } from "@/components/client/moments/MomentsStudioPanels";

const GROUPS_PER_PAGE = 20;
const STRIP_THUMBS = 5;
const MOBILE_THUMBS = 3;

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

  return (
    <div className="space-y-1.5">
      <p className="text-[11px] text-stone-500">{groups.length} tamu · {photos.length} foto</p>
      <ul className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
        {groups.slice(0, visibleGroups).map((group) => {
          const isOpen = openKey === group.key;
          const extra = group.photos.length - STRIP_THUMBS;
          return (
            <li key={group.key} className="bg-white">
              <button
                type="button"
                onClick={() => setOpenKey(isOpen ? null : group.key)}
                aria-expanded={isOpen}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-stone-50 transition cursor-pointer"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="text-xs font-bold text-stone-900 truncate">{group.name}</span>
                    <span className="text-[10px] font-mono text-stone-500 shrink-0">{group.photos.length} foto</span>
                    <span className="text-[10px] text-stone-400 shrink-0 hidden sm:inline">{timeLabel(group.latestAt)}</span>
                  </span>
                  <span className={`block text-[11px] leading-snug truncate ${group.message ? "text-stone-600 italic" : "text-stone-400"}`}>
                    {group.message ? `“${group.message}”` : "Tanpa pesan"}
                  </span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  {group.photos.slice(0, STRIP_THUMBS).map((photo, idx) => (
                    <img
                      key={photo.id}
                      src={photo.thumbnailUrl || photo.mediaUrl}
                      alt=""
                      loading="lazy"
                      className={`w-9 h-9 sm:w-11 sm:h-11 rounded-lg object-cover border border-stone-200 bg-stone-100 ${idx >= MOBILE_THUMBS ? "hidden sm:block" : ""}`}
                    />
                  ))}
                  {/* HP menampilkan 3 thumbnail, layar lebar 5; sisa dihitung dari yang terlihat. */}
                  {group.photos.length > MOBILE_THUMBS && (
                    <span className="sm:hidden text-[10px] font-mono font-bold text-stone-500 w-7 text-center">+{group.photos.length - MOBILE_THUMBS}</span>
                  )}
                  {extra > 0 && <span className="hidden sm:inline text-[10px] font-mono font-bold text-stone-500 w-7 text-center">+{extra}</span>}
                </span>
                <svg className={`w-4 h-4 text-stone-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isOpen && (
                <div className="px-3 pb-3 grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-1.5">
                  {group.photos.map((photo) => (
                    <div key={photo.id} className="group relative rounded-lg overflow-hidden border border-stone-200 bg-stone-100 aspect-square">
                      <a href={photo.mediaUrl} target="_blank" rel="noopener noreferrer" title="Buka foto ukuran penuh">
                        <img src={photo.thumbnailUrl || photo.mediaUrl} alt={`Foto ${group.name}`} loading="lazy" className="w-full h-full object-cover" />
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
              )}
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
    </div>
  );
}
