"use client";

import CameraFilterManager from "./CameraFilterManager";

/** Tab admin "Fitur & Tampilan": pengaturan fitur yang dikelola dinamis per modul. */
export default function AdminFeaturesTab({ showAdminToast }: { showAdminToast: (msg: string, ok?: boolean) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-stone-900">Fitur &amp; Tampilan</h2>
        <p className="text-sm text-stone-500">Atur preset filter kamera tamu. Perubahan berlaku untuk foto tamu berikutnya, paling lambat 30 detik.</p>
      </div>
      <section className="space-y-2">
        <h3 className="text-sm font-bold text-stone-800">Filter Kamera</h3>
        <CameraFilterManager showAdminToast={showAdminToast} />
      </section>
    </div>
  );
}
