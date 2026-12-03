"use client";

import CameraFilterManager from "./CameraFilterManager";
import CardTemplateManager from "./CardTemplateManager";
import OpeningTemplateManager from "./OpeningTemplateManager";

/** Tab admin "Fitur & Tampilan": pengaturan fitur yang dikelola dinamis per modul. */
export default function AdminFeaturesTab({ showAdminToast }: { showAdminToast: (msg: string, ok?: boolean) => void }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-stone-900">Fitur &amp; Tampilan</h2>
        <p className="text-sm text-stone-500">Atur filter kamera tamu, Layar Pembuka kamera, dan desain Kartu Meja QR. Perubahan berlaku paling lambat 30 detik.</p>
      </div>
      <section className="space-y-2">
        <h3 className="text-sm font-bold text-stone-800">Filter Kamera</h3>
        <CameraFilterManager showAdminToast={showAdminToast} />
      </section>
      <section className="space-y-2">
        <h3 className="text-sm font-bold text-stone-800">Layar Pembuka Kamera</h3>
        <p className="text-xs text-stone-500">Tampilan pertama yang dilihat tamu saat memindai QR kamera, sekaligus warna layar kamera dan galeri tamu. Template aktif tampil di pilihan klien; template nonaktif adalah draf.</p>
        <OpeningTemplateManager showAdminToast={showAdminToast} />
      </section>
      <section className="space-y-2">
        <h3 className="text-sm font-bold text-stone-800">Kartu Meja QR</h3>
        <p className="text-xs text-stone-500">Desain kartu cetak yang dipilih klien di studio cetak dasbor Momen. Template aktif tampil di pilihan klien; template nonaktif adalah draf.</p>
        <CardTemplateManager showAdminToast={showAdminToast} />
      </section>
    </div>
  );
}
