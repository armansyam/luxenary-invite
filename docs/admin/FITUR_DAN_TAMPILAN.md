# Panduan Admin: Tab Fitur & Tampilan

Tab **Fitur & Tampilan** di Control Panel (`/admin?tab=features`, `components/admin/features/AdminFeaturesTab.tsx`) mengatur tampilan fitur kamera tamu dan resepsionis. Isinya dicocokkan dengan kode pada 4 Desember 2026.

## Hak akses

- Modul izin `features` (`lib/adminPermissions.ts`). Bawaan untuk `SUPER_ADMIN` dan `ADMIN`; bisa dicentang per akun di **Tim & Akses**. Semua rute di bawah memakai `requireAdminModule("features")`; tanpa sesi 401, tanpa modul 403.
- Setiap perubahan tercatat di audit (`admin_audit_logs`): `CAMERA_FILTER_*`, `CAMERA_FILTER_LUT_*`, `CARD_TEMPLATE_*`, `CARD_ASSET_UPLOAD`.
- Perubahan berlaku paling lambat 30 detik (cache per worker); worker yang menyimpan berlaku seketika.

## 1. Filter Kamera

- Data: tabel `camera_filter_presets` (14 preset awal); kode `lib/cameraFilters.ts`, `lib/filmLookSchema.ts`, mesin olah foto `lib/filmLook.ts`.
- Yang bisa diatur per preset: nama, subjudul, label, deskripsi, aktif/nonaktif, urutan, warna dasar (kontras, saturasi, kecerahan, sepia, rotasi warna, hitam-putih), HSL per 6 rentang warna, kurva nada (utama dan per kanal), tint bayangan dan sorotan, fade, grain, vignette, dan LUT `.cube` (2–65 titik, di atas 33³ diperkecil, maks. 12 MB).
- Pratinjau sebelum/sesudah memakai mesin yang sama dengan kamera tamu. Tombol **Pakai foto sendiri** membuka foto dari perangkat admin di peramban saja (tidak diunggah).
- Preset tidak dibatasi per paket: semua preset aktif tersedia untuk undangan yang paketnya punya fitur kamera tamu (`guest_memories`).
- Aturan: key tidak bisa diubah; preset yang dipakai undangan tidak bisa dihapus (nonaktifkan saja); preset bawaan `aura_90s` tidak bisa dinonaktifkan atau dihapus; preset yang sudah dipilih undangan tetap dipakai walau dinonaktifkan.
- Rute: `GET/POST /api/admin/camera-filters`, `PATCH/DELETE /api/admin/camera-filters/{id}`, `GET/POST/DELETE /api/admin/camera-filters/{id}/lut`.

## 2. Template (Layar Pembuka, Kartu Meja QR, Layar Sapa TV)

Ketiganya disimpan di tabel `card_templates` dengan kolom `kind` dan memakai pola yang sama:

| Bagian di tab | `kind` | Spesifikasi | Dipilih klien di | Kolom pilihan undangan | Bawaan |
|---|---|---|---|---|---|
| Layar Pembuka Kamera | `OPENING` | `lib/openingTemplate/spec.ts` | Dasbor Momen dan modal "Atur Teks & Foto" | `memoriesOpeningLayout` | `editorial_showcase` (+ `cinematic_hero`, `polaroid_nostalgia`) |
| Kartu Meja QR | `TABLE_QR` | `lib/tableCard/spec.ts` | Studio cetak kartu di dasbor Momen | `memoriesCardLayout` | `warm_editorial` (+ `modern_minimalist`, `royal_heritage`, `retro_polaroid`) |
| Layar Sapa TV Resepsionis | `WELCOME` | `lib/welcomeTemplate/spec.ts` | `/dashboard/settings` (bila paket punya `qr_checkin`) | `welcomeScreenLayout` | `stage_dark` |

Aturan yang sama untuk ketiganya:
- **Template bawaan dikunci.** Desainnya tidak bisa diubah atau dihapus; pilih lalu tekan **Duplikat** untuk membuat versi baru. Template bawaan utama (kolom "Bawaan" di tabel) tidak bisa dinonaktifkan.
- **Template baru mulai sebagai draf** (nonaktif). Centang **Aktif** agar tampil di pilihan klien.
- **Key tidak bisa diubah** setelah dibuat (tersimpan di undangan). Template yang dipakai undangan tidak bisa dihapus; nonaktifkan saja. Template yang sudah dipilih undangan tetap dipakai walau dinonaktifkan; klien baru tidak bisa memilihnya.
- **Gambar** (latar, ornamen) hanya dari pustaka aset bersama Theme Builder (`/uploads/theme-assets/` atau `/assets/ornaments/`), diunggah atau dipilih lewat tombol di builder (`GET/POST /api/admin/card-templates/assets`). Theme Builder tidak bisa menghapus gambar yang dipakai template (`assetUsage` memeriksa `card_templates`). Pakai gambar yang boleh dipakai komersial.
- **Pratinjau** memakai komponen yang sama dengan halaman tamu: kanvas PNG kartu (`lib/tableCard/render.ts`), layar pembuka (`components/openingTemplate/OpeningPreview.tsx`), dan layar sapa (`components/welcomeTemplate/WelcomePreview.tsx`).
- Rute: `GET/POST /api/admin/card-templates` (`?kind=` / body `kind`), `PATCH/DELETE /api/admin/card-templates/{id}`; rute klien `GET /api/client/invitations/{id}/card-templates?kind=`.

### Yang diatur per jenis

- **Layar Pembuka:** struktur (foto + judul, foto penuh layar, bingkai polaroid; struktur juga menentukan gaya layar kamera), 7 warna, font nama, teks atas, subjudul, tombol, petunjuk, teks bawah, bentuk foto (rasio, sudut, kemiringan, sepia, kecerahan), gambar latar, dan palet kamera/galeri (8 warna). Kalimat petunjuk yang disimpan klien menggantikan teks petunjuk template.
- **Kartu Meja QR:** warna latar dan gambar latar, garis tepi, hingga 6 ornamen, kotak QR (posisi, ukuran, sudut, warna, bayangan), dan 5 blok teks (font lokal, ketebalan, ukuran, warna, jarak huruf, posisi). PNG 300 DPI ukuran A3, A4, A5, 4R.
- **Layar Sapa TV:** 7 warna, font nama, 6 teks, lama nama tamu tampil (3–30 detik), tampil/sembunyi jumlah hadir, jam, dan kehadiran terbaru (1–10 nama), nada sapa saat layar dibuka, gambar latar dari pustaka atau foto sampul undangan.

## Riwayat

Butir 119–126 di [SYSTEM_ARCHITECTURE.md](../SYSTEM_ARCHITECTURE.md) mencatat setiap tahap (preset filter di database, LUT, hapus batasan paket, foto uji sendiri, builder kartu, layar pembuka, layar sapa) beserta bukti pengujiannya.
