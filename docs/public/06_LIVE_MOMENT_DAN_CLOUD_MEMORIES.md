# DOKUMENTASI RESMI: LIVE MOMENT & CLOUD MEMORIES GALERI
**Luxenary Invite Platform — Portal Unggah Foto Tamu & Cloud Memories**

Dokumen ini membedah arsitektur teknis modul **Live Moments & Cloud Memories** (`/[slug]/memories` & `/[slug]/sharemoment`), fitur interaktif yang memungkinkan para tamu mengabadikan dan mengunggah foto candid selama acara pernikahan secara langsung ke Cloudflare R2, lalu menikmatinya bersama di galeri kenangan digital yang hidup secara *real-time*.

---

## 1. Arsitektur Unggah Momen & Galeri Real-Time

```mermaid
flowchart TD
    subgraph SmartphoneTamu [Tamu di Venue Acara]
        A[Scan QR Momen / Buka /[slug]/sharemoment] --> B[Ambil Foto dari Kamera Smartphone]
        B --> C[Kompresi Gambar Sisi Klien: Canvas HTML5]
        C --> D[POST /api/public/memories/upload]
    end
    
    subgraph StorageCloud [Cloudflare R2 Object Storage]
        D --> E[Simpan File Gambar: pub-r2.luxvite.id/memories/...]
        D --> F[Simpan Record ke Database: GuestMemory]
    end
    
    subgraph GaleriWeb [Galeri Kenangan Web]
        F --> G[Portal Galeri: /[slug]/memories]
        G --> H[Story Highlights: 10 Lingkaran Momen Pilihan]
        G --> I[Grid Galeri Momen Seluruh Tamu]
        F --> K[SSE Broadcast: Notifikasi Momen Baru ke Galeri]
    end
```

---

## 2. Portal Kamera Momen Tamu (`/[slug]/sharemoment`)

### A. Layar Pembuka Ramah Tamu (*Guest Moment Opening Screen*)
Tamu yang mengakses tautan atau memindai QR Code tidak langsung disodori permintaan izin kamera (`getUserMedia`) yang mengejutkan, melainkan disambut oleh layar pembuka sesuai template pilihan pengantin.
Sejak 4 Des 2026 tampilan ini adalah template di `card_templates` jenis `OPENING` (`lib/openingTemplate/spec.ts`), dibuat admin di tab Fitur & Tampilan ([panduan admin](../admin/FITUR_DAN_TAMPILAN.md)) dan di-resolve server dari `featureSettings.memoriesOpeningLayout` (`resolveCardTemplate`; key kosong atau terhapus memakai `editorial_showcase`). Template mengatur struktur (foto + judul, foto penuh layar, atau bingkai polaroid), warna, font nama, teks, bentuk foto, gambar latar, dan palet kamera/galeri. Template bawaan:
1. **`editorial_showcase` (Editorial, bawaan):** foto potret membulat 4:5, judul serif, latar ivory terang.
2. **`cinematic_hero` (Cinematic):** foto layar penuh dengan lapisan gelap dan teks putih.
3. **`polaroid_nostalgia` (Polaroid):** foto dalam bingkai polaroid miring dengan cap tanggal.

> **Teks Instruksi Kustom (`memoriesCardInstruction`):**
> Bila pengantin menyimpannya dari dasbor (contoh: *"Abadikan momen candid terbaik Anda di pernikahan kami!"*), kalimat ini tampil di bawah tombol kamera dan menggantikan teks petunjuk template.

---

### B. Pengalaman Kamera Analog Sekali Pakai (*Retro Disposable Camera Viewfinder*)
Setelah menekan tombol **"Buka Kamera"**, antarmuka bertransformasi menjadi kamera saku analog (*disposable camera*) yang interaktif (`DisposableCameraViewfinder.tsx`):
- **Bodi Kamera Fisik Klasik:** Bingkai saku bertekstur grip analog dengan kombinasi aksen emas/perak, tombol rana melingkar bertekstur, dan roda pemutar film virtual.
- **Simulasi Lampu Kilat (*Realistic Flash Burst*):** Efek layar kilat putih instan disertai suara petikan shutter mekanik via Web Audio API dan haptic vibration pada smartphone.
- **Preset Filter Film Analog** (sejak 3 Des 2026 di tabel `camera_filter_presets`, 14 preset awal, dikelola admin di tab Fitur & Tampilan termasuk LUT `.cube`; `lib/cameraFilters.ts`; foto diolah per piksel oleh `bakeFilmLook` di `lib/filmLook.ts`, bukan `ctx.filter` yang diabaikan Safari/iPhone, jadi hasilnya sama di iPhone, Android, dan laptop). Setiap preset terdiri dari rantai warna, penyesuaian per rentang warna (HSL 6 rentang), kurva nada (utama dan per kanal), tint bayangan dan sorotan, fade, vignette, dan grain. Nama preset tanpa merek film; karakternya terinspirasi stok film analog:
  - *Aura '90s, Heritage Romance, Botanical Mist, Cinema Noir, Pure Daylight* (preset awal).
  - Bernuansa film Jepang: *Negatif Klasik* (bayangan toska, sorotan hangat, kontras tegas), *Hijau Sejuk* (hijau toska, bayangan kehijauan), *Pastel Lembut* (lapang, hijau mint), *Chrome Tenang* (warna diredam, hijau toska kalem).
  - Bernuansa film Amerika: *Potret Hangat* (kulit hangat, hijau zaitun), *Kenangan Emas* (keemasan), *Lanskap Pekat* (film slide pekat).
  - *Malam Lampu* (bayangan biru, lampu hangat, untuk resepsi indoor), *Hitam Putih Lembut* (monokrom lembut dengan grain).
  - **Pengaman adaptif** (bawaan aktif): frame kamera tamu adalah frame video browser (810×1080 di iPhone) yang lebih datar, pudar, dan berderau daripada foto kamera digital. Sebelum preset, warna lampu dikurangi 35% (penguatan kanal 0,9–1,1) dan rentang nada yang sempit diregangkan 60%; fade dikurangi pada foto datar dan grain dikurangi pada foto gelap atau berderau. Preset disetel pada 9 frame asli kamera tamu dari iPhone.
  - Layar bidik memakai pendekatan CSS (`FilmLookPreviewLayers`); foto tersimpan diolah utuh.
- **Live Digital Zoom (1x / 2x):**
  Layar bidik dilengkapi toggle zoom digital instan yang menginterpolasi skala video langsung dan menyelaraskan pemotongan frame canvas secara presisi, dengan container viewfinder elastis adaptif viewport mobile (`100dvh`).
- **Resilient Native Camera Fallback (Tier-2):**
  Jika izin WebRTC ditolak atau dibuka di in-app browser media sosial (Instagram/TikTok), sistem menyediakan tombol cadangan kamera native HP dengan jaminan 1-shot auto-close, validasi kuota sisa roll sebelum unggah, pemotongan roll lokal instan, dan pengalihan ke galeri saat roll habis.
- **Penghitung Sisa Roll Film (*Analog Frame Counter*):**
  Layar bidik menampilkan indikator sisa jepretan tamu (misal: `10 / 10`) yang berkurang otomatis setiap kali tombol shutter ditekan. Sejak 3 Des 2026 jatah ini berlaku per sesi: tamu mendapat roll baru di setiap sesi, dan bila roll sesi habis kamera menulis kapan roll baru tersedia ("Anda dapat 15 foto baru saat Resepsi dibuka pukul 11.00 WITA"). Angka sisa juga dipotong sisa foto sesi itu.
- **Kompresi Klien Ringan (HTML5 Canvas to WebP):**
  Foto dikompresi di peramban menjadi JPEG 810×1080 kualitas 0,78 (foto dari galeri HP dikecilkan ke lebar 1080 px) sebelum dikirim ke endpoint `/api/public/memories/upload`, sehingga unggahan tetap ringan di jaringan venue padat.
  Server tidak mempercayai kompresi itu, karena endpoint publik ini bisa dipanggil langsung tanpa melewati kamera: berkas di atas `max_guest_memory_upload_mb` (Admin Settings, bawaan 5 MB) ditolak, dan setiap berkas yang lolos ditulis ulang oleh `sharp` (`lib/guestMemoryImage.ts`) menjadi JPEG sisi terpanjang maks. 1440 px tanpa EXIF/GPS sebelum disimpan ke R2. Foto kamera 810×1080 tidak diperkecil lagi. Unggahan dibatasi per undangan dan per tamu, tidak per IP, karena tamu berbagi Wi-Fi gedung (commit `09de0418`).
- **Antrean Offline & Resiliensi Jaringan:**
  Jika koneksi internet tamu terputus saat memotret, foto disimpan sementara di antrean memori lokal dan diunggah ulang secara otomatis begitu sinyal kembali stabil.

---

### C. Jadwal Multi-Sesi & Pembatas Kuota Cerdas (*Smart Quota Boundary Guard*)
Untuk menjaga ketersediaan kuota foto agar tidak terkuras habis di awal acara:
1. **Multi-Sesi Acara (Akad Nikah, Resepsi, After Party):**
   Kamera hanya dapat mengambil foto selama jendela waktu sesi yang telah dikonfigurasi aktif. Di luar jendela waktu sesi, kamera menampilkan kartu hitung mundur menuju jam pembukaan sesi berikutnya.
2. **Pembatasan Kuota Real-Time di Dasbor Pengantin:**
   Input kuota per sesi di dasbor klien dibatasi otomatis (`Math.min(input, maxAllowed)`) terhadap sisa kuota yang belum terpakai oleh sesi lain. Total seluruh alokasi sesi tidak pernah dapat melampaui `maxTotalPhotos` acara.
3. **Penyelarasan Cepat 1-Klik:**
   - Tombol *"Bagi Rata Kuota"* untuk membagi total kuota acara ke seluruh sesi secara proporsional.
   - Sesi yang mulai paling akhir tidak punya kolom jatah: ia otomatis memakai semua sisa foto acara, termasuk sisa yang tidak terpakai di sesi sebelumnya (sejak 3 Des 2026).
4. **Validasi Sisi Server (Backend Guard):**
   Endpoint `/api/client/invitations/[id]/memories` memvalidasi dan memotong alokasi sesi berlebih di level basis data, mencegah anomali kuota ganda.

---

### D. Kartu Cetak QR Meja & Standing Banner Resepsionis
Pengantin dapat mengunduh kartu panduan barcode siap cetak (`PrintableQRCardModal.tsx`):
- **4 Format Standar Percetakan:** A3 (Standing Easel Banner), A4 (Table Standee), A5 (Tent Card Meja Lipat), dan 4R (Mini Akrilik Meja).
- **Format 300 DPI Siap Cetak:** File PNG beresolusi ultra-tinggi yang dapat langsung dikirimkan ke percetakan atau vendor dekorasi pernikahan.

---

## 3. Galeri Kenangan Publik (`/[slug]/memories`)

Seluruh foto yang diunggah dikurasi dalam halaman galeri yang estetis:
- **Palet mengikuti Layar Pembuka:** warna galeri sama dengan halaman kamera dan diambil dari template Layar Pembuka pilihan pengantin (`spec.gallery`, 8 token; sejak 4 Des 2026 disimpan di `card_templates`, dulu di `lib/memoriesPalette.ts`). `memoriesPaletteStyle(spec.gallery)` memasang token `--mg-*`; galeri dan kamera (`GuestMomentClient`) memakai token itu. Area foto di lightbox tetap hitam di semua palet.
- **Tab per sesi kamera:** bila ada lebih dari satu sesi kamera, galeri menampilkan tab "Semua" dan satu tab per nama sesi. Foto masuk ke sesi menurut jam unggahnya (kamera hanya menerima unggahan selama sesi berjalan + 15 menit), jadi tidak ada kolom sesi di database. Satu sesi: tidak ada tab.
- **Top Story Circles (Gaya Instagram Story):**
  Menampilkan 10 foto acak paling menarik dalam lingkaran interaktif di bagian atas halaman.
- **Fluid Masonry Grid (`max-w-[1920px]`):**
  Foto-foto ditampilkan dalam susunan kisi bertingkat (*masonry*) modern yang mengisi layar secara proporsional.
- **Clean Touch-Swipe & Keyboard Lightbox Navigation:**
  Saat foto diklik, modal lightbox layar penuh terbuka tanpa dialog native browser:
  - Di perangkat layar sentuh (smartphone): Mendukung navigasi geser jari (*touch-swipe left/right*) 60 FPS.
  - Di komputer/laptop: Mendukung tombol panah keyboard (`ArrowLeft`, `ArrowRight`, dan `Escape` untuk menutup).
- **Informasi Pengirim & Cerita:**
  Setiap kartu menampilkan nama tamu dan tanggal pengambilan. Pesan doa tamu hanya tampil di popup roll saat kartu dibuka (sejak 2 Des 2026).
- **Pesan doa setelah memotret (sejak 2 Des 2026):** di awal kamera tamu hanya mengisi nama. Setelah foto pertama terkirim muncul tombol "Selesai Memotret"; tombol itu, atau roll yang habis, membuka popup pesan yang bisa dikirim atau dilewati. Pesan disimpan satu per perangkat di `guest_memory_messages` lewat `POST /api/public/memories/message`, bisa diubah lagi, dan tetap ada walau klien menghapus salah satu foto.
- **Layar penutup (sejak 3 Des 2026):** setelah Kirim atau Lewati, kamera dimatikan dan tamu melihat "Terima kasih, {nama}!" dengan tombol Lihat Galeri Kenangan, Lanjut Memotret (bila jatah tersisa), dan Kembali ke Undangan. Bila Delayed Reveal masih menahan galeri, tombol galeri diganti jadwal buka galeri ("Galeri kenangan dibuka 5 Desember 2026 • 14.00 WITA"). Bila Delayed Reveal mati, layar penutup juga punya tombol "Simpan N Foto ke HP" (lembar bagikan HP berisi semua foto kunjungan itu).
- **Tautan kamera ke galeri memuat halaman penuh (sejak 3 Des 2026):** interaksi galeri (popup roll, tab sesi, notifikasi momen baru) dipasang oleh skrip halaman yang menunggu `DOMContentLoaded`. Karena itu tautan di halaman kamera memakai `<a href>` biasa, bukan `next/link`; perpindahan tanpa muat ulang membuat kartu galeri tidak bisa dibuka sampai di-refresh.

---

## 4. Notifikasi Real-Time via SSE (Server-Sent Events)

Halaman galeri `/[slug]/memories` berlangganan ke endpoint `/api/sse/memories` secara otomatis:
- **Toast Notifikasi:** Ketika ada foto baru yang diunggah tamu, sebuah notifikasi muncul di bagian bawah galeri: *"Ada X Momen Baru! Klik untuk memuat"*.
- **Tanpa Refresh Manual:** Pengunjung galeri langsung mengetahui ada momen baru tanpa perlu me-refresh halaman.
- **Satu SSE Stream per Undangan:** Setiap `invitationId` memiliki channel SSE-nya sendiri agar tidak ada silang data antar undangan.

---

## 5. Siklus Transisi Otomatis (`EVENT_FINISHED`)

- Ketika hari bahagia telah berlalu dan pengantin memperbarui status undangan menjadi `EVENT_FINISHED` (atau masa aktif galeri berlangsung), siapa pun yang membuka URL utama undangan `/[slug]` akan secara otomatis dialihkan (*auto-redirect*) ke halaman `/[slug]/memories`.
- Hal ini mengubah undangan digital menjadi album kenangan abadi yang dapat dinikmati kembali oleh keluarga dan sahabat hingga bertahun-tahun kemudian.
