"use client";

import FilmLookCompare from "@/components/client/moments/FilmLookCompare";
import type { MemoriesFilterPreset } from "@/lib/memoriesFilters";

// Foto contoh bila klien belum mengunggah foto sampul kamera.
const SAMPLE_PHOTO = "/assets/homepage/exp_memory_03.webp";

interface FilterPickerProps {
  filters: readonly MemoriesFilterPreset[];
  activeId: string;
  photoUrl?: string;
  disabled?: boolean;
  onSelect: (id: string) => void;
}

/** Daftar filter + satu pratinjau sebelum/sesudah (FilmLookCompare) untuk dasbor Momen. */
export default function FilterPicker({ filters, activeId, photoUrl, disabled, onSelect }: FilterPickerProps) {
  const active = filters.find((f) => f.id === activeId) ?? filters[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 sm:gap-4">
      <div className="space-y-1.5">
        <FilmLookCompare
          look={active}
          label={active.name}
          src={photoUrl || SAMPLE_PHOTO}
          lutUrl={active.lutInfo ? `/api/client/camera-filters/${encodeURIComponent(active.id)}/lut` : undefined}
        />
        <p className="text-[10px] text-stone-500 leading-snug">
          {photoUrl ? "Pratinjau memakai foto sampul kamera Anda." : "Pratinjau memakai foto contoh. Unggah foto sampul kamera untuk melihat filter di foto Anda."}
        </p>
      </div>

      <div role="radiogroup" aria-label="Filter kamera" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-1 content-start md:max-h-[560px] md:overflow-y-auto md:pr-1">
        {filters.map((flt) => {
          const isSelected = flt.id === active.id;
          return (
            <button
              key={flt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(flt.id)}
              disabled={disabled}
              className={`w-full min-w-0 text-left px-3 py-1.5 rounded-xl border transition cursor-pointer flex items-center gap-2.5 disabled:cursor-wait ${
                isSelected ? "bg-amber-50/90 border-amber-700 ring-1 ring-amber-700" : "bg-white border-stone-200 hover:border-stone-300"
              }`}
            >
              <span className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 ${isSelected ? "border-amber-700 bg-amber-700 shadow-[inset_0_0_0_2px_white]" : "border-stone-300"}`} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className={`text-xs font-bold ${isSelected ? "text-amber-950" : "text-stone-900"}`}>{flt.name}</span>
                  <span className="text-[10px] text-stone-400 font-mono truncate">{flt.subName}</span>
                </span>
                <span className="block text-[11px] text-stone-500 leading-snug truncate">{flt.desc}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
