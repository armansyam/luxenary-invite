"use client";

import { useEffect, useState } from "react";
import CameraFilterManager from "./CameraFilterManager";
import CardTemplateManager from "./CardTemplateManager";
import OpeningTemplateManager from "./OpeningTemplateManager";
import WelcomeTemplateManager from "./WelcomeTemplateManager";

const SECTIONS = [
  { id: "filters", label: "Filter Kamera", hint: "Preset warna kamera tamu: slider, HSL, kurva, dan LUT .cube. Semua preset aktif tersedia untuk paket yang punya kamera tamu." },
  { id: "opening", label: "Layar Pembuka", hint: "Tampilan pertama yang dilihat tamu saat memindai QR kamera, sekaligus warna layar kamera dan galeri tamu. Template aktif tampil di pilihan klien; template nonaktif adalah draf." },
  { id: "card", label: "Kartu Meja QR", hint: "Desain kartu cetak yang dipilih klien di menu Fitur → Kartu Meja QR. Template aktif tampil di pilihan klien; template nonaktif adalah draf." },
  { id: "welcome", label: "Layar Sapa TV", hint: "Layar di TV atau proyektor ruang penerima tamu (/welcome) yang menyapa nama tamu saat check-in. Klien memilihnya di menu Fitur → Resepsionis; template nonaktif adalah draf." },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];
const STORAGE_KEY = "lux_admin_features_subtab";
const isSectionId = (v: unknown): v is SectionId => SECTIONS.some((s) => s.id === v);

/** Tab admin "Fitur & Tampilan": satu editor per sub-tab, pilihan diingat di URL (?sub=) dan localStorage. */
export default function AdminFeaturesTab({ showAdminToast }: { showAdminToast: (msg: string, ok?: boolean) => void }) {
  const [section, setSection] = useState<SectionId>(() => {
    if (typeof window === "undefined") return "filters";
    const fromUrl = new URLSearchParams(window.location.search).get("sub");
    if (isSectionId(fromUrl)) return fromUrl;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (isSectionId(stored)) return stored;
    } catch {
      // localStorage bisa diblokir (mode privat); sub-tab bawaan tetap dipakai.
    }
    return "filters";
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, section);
    } catch {
      // Lihat catatan di atas: mengingat sub-tab hanya kenyamanan.
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("sub") === section) return;
    params.set("sub", section);
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  }, [section]);

  const active = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0];
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-stone-900">Fitur &amp; Tampilan</h2>
        <p className="text-sm text-stone-500">Atur filter kamera tamu, Layar Pembuka kamera, desain Kartu Meja QR, dan Layar Sapa TV resepsionis. Perubahan berlaku paling lambat 30 detik.</p>
      </div>
      <div className="-mx-1 overflow-x-auto px-1">
        <div role="tablist" aria-label="Bagian Fitur & Tampilan" className="flex w-max items-center gap-1 p-1.5 bg-stone-100/90 rounded-2xl border border-stone-200">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              id={`features-tab-${s.id}`}
              aria-selected={section === s.id}
              aria-controls="features-panel"
              onClick={() => setSection(s.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                section === s.id ? "bg-white text-stone-900 shadow-sm border border-stone-200/80" : "text-stone-600 hover:text-stone-900 border border-transparent"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <section id="features-panel" role="tabpanel" aria-labelledby={`features-tab-${active.id}`} className="space-y-3">
        <p className="text-xs text-stone-500">{active.hint}</p>
        {section === "filters" && <CameraFilterManager showAdminToast={showAdminToast} />}
        {section === "opening" && <OpeningTemplateManager showAdminToast={showAdminToast} />}
        {section === "card" && <CardTemplateManager showAdminToast={showAdminToast} />}
        {section === "welcome" && <WelcomeTemplateManager showAdminToast={showAdminToast} />}
      </section>
    </div>
  );
}
