# Panduan Admin: Tab Fitur & Tampilan

Tab **Fitur & Tampilan** di Control Panel (`/admin?tab=features`, `components/admin/features/AdminFeaturesTab.tsx`) mengatur tampilan fitur kamera tamu dan resepsionis. Isinya dicocokkan dengan kode pada 4 Desember 2026.

Tab ini dibagi menjadi 4 sub-tab: **Filter Kamera**, **Layar Pembuka**, **Kartu Meja QR**, dan **Layar Sapa TV**. Hanya editor sub-tab yang dipilih yang dimuat. Pilihan diingat di URL (`?tab=features&sub=filters|opening|card|welcome`, bisa dibagikan sebagai tautan) dan di localStorage peramban admin.

## Hak akses

- Modul izin `features` (`lib/adminPermissions.ts`). Bawaan untuk `SUPER_ADMIN` dan `ADMIN`; bisa dicentang per akun di **Tim & Akses**. Semua rute di bawah memakai `requireAdminModule("features")`; tanpa sesi 401, tanpa modul 403.
- Setiap perubahan tercatat di audit (`admin_audit_logs`): `CAMERA_FILTER_*`, `CAMERA_FILTER_LUT_*`, `CARD_TEMPLATE_*`, `CARD_ASSET_UPLOAD`, `CARD_VIDEO_UPLOAD`.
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
| Layar Pembuka Kamera | `OPENING` | `lib/openingTemplate/spec.ts` | Menu Fitur → Layar Pembuka (`/dashboard/moments?sub=opening`) dan modal "Atur Teks & Foto" | `memoriesOpeningLayout` | `editorial_showcase` (+ `cinematic_hero`, `polaroid_nostalgia`) |
| Kartu Meja QR | `TABLE_QR` | `lib/tableCard/spec.ts` | Menu Fitur → Kartu Meja QR (`/dashboard/moments?sub=card`) | `memoriesCardLayout` | `warm_editorial` (+ `modern_minimalist`, `royal_heritage`, `retro_polaroid`) |
| Layar Sapa TV Resepsionis | `WELCOME` | `lib/welcomeTemplate/spec.ts` | Menu Fitur → Resepsionis (`/dashboard/moments?sub=receptionist`, bila paket punya `qr_checkin`) | `welcomeScreenLayout` | `stage_dark` |

Aturan yang sama untuk ketiganya:
- **Template bawaan dikunci.** Desainnya tidak bisa diubah atau dihapus; pilih lalu tekan **Duplikat** untuk membuat versi baru. Template bawaan utama (kolom "Bawaan" di tabel) tidak bisa dinonaktifkan.
- **Template baru mulai sebagai draf** (nonaktif). Centang **Aktif** agar tampil di pilihan klien.
- **Key tidak bisa diubah** setelah dibuat (tersimpan di undangan). Template yang dipakai undangan tidak bisa dihapus; nonaktifkan saja. Template yang sudah dipilih undangan tetap dipakai walau dinonaktifkan; klien baru tidak bisa memilihnya.
- **Gambar** (latar, ornamen) hanya dari pustaka aset bersama Theme Builder (`/uploads/theme-assets/` atau `/assets/ornaments/`), diunggah atau dipilih lewat tombol di builder (`GET/POST /api/admin/card-templates/assets`). Theme Builder tidak bisa menghapus gambar yang dipakai template (`assetUsage` memeriksa `card_templates`). Pakai gambar yang boleh dipakai komersial.
- **Pratinjau** memakai komponen yang sama dengan halaman tamu: kanvas PNG kartu (`lib/tableCard/render.ts`), layar pembuka (`components/openingTemplate/OpeningPreview.tsx`), dan layar sapa (`components/welcomeTemplate/WelcomePreview.tsx`).
- Rute: `GET/POST /api/admin/card-templates` (`?kind=` / body `kind`), `PATCH/DELETE /api/admin/card-templates/{id}`; rute klien `GET /api/client/invitations/{id}/card-templates?kind=`.

### Template siap pakai (luxury)

Selain template bawaan, tersedia 9 template siap pakai bergaya luxury tanpa ornamen (migrasi `20261205090000_add_luxury_templates`). Statusnya aktif dan **bukan** template bawaan, jadi bisa langsung diubah, dinonaktifkan, atau dihapus selama belum dipakai undangan.

| Jenis | Key | Nama | Ciri |
|---|---|---|---|
| Layar Pembuka | `lux_ivory_noir` | Ivory Noir | Foto + judul, latar ivory, nama serif hitam, aksen perunggu |
| Layar Pembuka | `lux_noir_champagne` | Noir Champagne | Foto penuh layar diredupkan, nama krem champagne |
| Layar Pembuka | `lux_champagne_frame` | Champagne Frame | Bingkai foto lurus di atas latar champagne |
| Kartu Meja QR | `lux_card_ivory_noir` | Ivory Noir | Ivory, garis tepi hitam tipis, nama Cormorant Garamond |
| Kartu Meja QR | `lux_card_noir_champagne` | Noir Champagne | Hitam pekat, garis tepi champagne, nama Playfair Display |
| Kartu Meja QR | `lux_card_champagne` | Champagne Minimal | Latar champagne tanpa garis tepi, nama Cinzel |
| Layar Sapa TV | `lux_tv_noir_champagne` | Noir Champagne | Hitam pekat, aksen champagne, tanpa jam |
| Layar Sapa TV | `lux_tv_midnight_sapphire` | Midnight Sapphire | Biru malam, aksen emas pudar, nama Cinzel |
| Layar Sapa TV | `lux_tv_emerald_noir` | Emerald Noir | Zamrud gelap, aksen emas, nama Cormorant Garamond |

Layar Sapa TV sebaiknya tetap berlatar gelap: teks bingkai layar (tombol, jam, label kehadiran) dirancang untuk latar gelap dan tidak ikut warna template.

### Yang diatur per jenis

- **Layar Pembuka:** 5 struktur (`photo_card` foto + judul, `full_bleed` foto penuh layar, `polaroid` bingkai polaroid, `arch_window` jendela lengkung, `typographic_poster` poster tipografi tanpa kotak foto; struktur & kecerahan `gallery.bg` juga menentukan gaya layar kamera), posisi aman blok utama (vertikal atas/tengah/bawah, perataan teks kiri/tengah/kanan, lebar bingkai foto 60–100%, ukuran judul 0,8–1,35, geser vertikal -32..32 px), 7 warna, font nama, teks atas, subjudul, tombol, petunjuk, teks bawah, bentuk foto (rasio, sudut, kemiringan, sepia, kecerahan), gambar latar, video latar pendek ≤ 15 detik tanpa suara (`POST /api/admin/card-templates/video`, loop crossfade mulus otomatis + varian 720p ponsel + poster WebP), dan palet kamera/galeri (8 warna). Kalimat petunjuk yang disimpan klien menggantikan teks petunjuk template.
- **Kartu Meja QR:** warna latar dan gambar latar, garis tepi, hingga 6 ornamen, kotak QR (posisi, ukuran, sudut, warna, bayangan), dan 5 blok teks (font lokal, ketebalan, ukuran, warna, jarak huruf, posisi). PNG 300 DPI ukuran A3, A4, A5, 4R.
- **Layar Sapa TV:** 3 struktur panggung (`classic_stage` panggung klasik tengah, `split_editorial` belah dua kiri identitas acara + kanan sorotan tamu, `minimal_cinema` sinema bersih transparan penuh), posisi & proporsi aman (vertikal atas/tengah/bawah, perataan teks kiri/tengah/kanan, ukuran nama 0,8–1,35, kepekatan panel 0,2–1, geser vertikal -40..40 px), 7 warna, font nama, 6 teks, lama nama tamu tampil (3–30 detik), tampil/sembunyi jumlah hadir, jam, dan kehadiran terbaru (1–10 nama), nada sapa saat layar dibuka, animasi latar bawaan (`none` / `mist` / `gold_dust`) & kilau kedatangan tamu, gambar latar dari pustaka atau foto sampul undangan, serta video latar pendek ≤ 15 detik tanpa suara (`POST /api/admin/card-templates/video`, loop crossfade mulus otomatis + varian 720p ponsel + poster WebP).

## Riwayat

Butir 119–127 di [SYSTEM_ARCHITECTURE.md](../SYSTEM_ARCHITECTURE.md) mencatat setiap tahap (preset filter di database, LUT, hapus batasan paket, foto uji sendiri, builder kartu, layar pembuka, layar sapa, template siap pakai luxury) beserta bukti pengujiannya.
