# DOKUMENTASI RESMI: TAHAP GUEST MOMENTS & CLOUD MEMORIES
**Luxenary Invite Platform — Pusat Kendali Kamera Virtual, Multi-Sesi & Kuota Pintar**

Dokumen ini membedah arsitektur, alur kerja operasional, komponen antarmuka, serta kontrak API pada modul **Manajemen Momen Tamu & Galeri Kenangan** (`/dashboard/moments`), ruang kerja khusus tempat calon pengantin mengonfigurasi kamera virtual, mengatur batas kuota multi-sesi, mencetak kartu panduan meja tamu, mengunduh arsip foto beresolusi penuh, dan memperpanjang masa aktif galeri kenangan.

---

## 1. Arsitektur Komando Momen & Alur Data

Halaman `/dashboard/moments` bertindak sebagai *Pusat Kendali Operasional* mandiri yang terpisah dari Studio Editor web undangan, memberikan pengantin instrumen komprehensif untuk mengelola interaksi visual para tamu di hari bahagia.

```mermaid
flowchart TD
    subgraph DashboardKlien [Pusat Komando: /dashboard/moments]
        A[Inisialisasi Data Undangan & Kuota] --> B[Pemantauan Metrik: Kuota & Masa Aktif]
        B --> C[Studio Layar Pembuka: Layout & Teks Instruksi]
        B --> D[Jadwal Multi-Sesi & Smart Quota Boundary Guard]
        B --> E[Preset Filter Kamera & Stempel Tanggal LED]
        B --> F[Studio Cetak Kartu Meja 300 DPI]
        B --> G[Pusat Unduh Master ZIP]
        B --> H[Unified Addon Modal: Top-Up Kuota & Perpanjang Galeri]
    end

    subgraph BackendGateway [API Server]
        C & D & E --> I[PATCH /api/client/invitations/:id/memories]
        G --> J[GET /api/client/memories/download-urls + ZIP di peramban]
        H --> K[POST /api/client/orders/checkout-bundle]
    end

    subgraph DatabaseStorage [PostgreSQL & Cloudflare R2]
        I --> L[(Table: invitations - featureSettings)]
        J --> M[(Cloudflare R2 Object Storage)]
    end
```

---

## 2. Pemantauan Metrik Utama (Header Dashboard)

Panel atas halaman menyajikan 4 metrik operasional terpenting:
1. **Total Kuota Foto Acara:**
   Total kuota foto yang dapat diunggah para tamu, dihitung secara dinamis dari kombinasi kuota paket dasar (`memories_total_quota_{plan}`) ditambah kuota add-on top-up yang telah dibayar lunas (`extraMemoriesQuota`). Admin wajib mengisi kuota total, batas kontributor, dan jatah per tamu untuk setiap paket yang memuat Galeri Kenangan; bila salah satunya 0 (data lama), kamera tamu ditutup dan unggahan ditolak 403, tidak dibuka tanpa batas. Batas kontributor dari klien (`memoriesMaxContributors`) harus bilangan bulat ≥ 1 dan tidak pernah melebihi batas paket.
2. **Foto Terunggah & Sisa Kuota:**
   Jumlah foto yang telah berhasil masuk ke galeri R2 beserta persentase sisa kuota yang masih dapat dimanfaatkan tamu.
3. **Status Kamera Virtual:**
   - `AKTIF`: Kamera terbuka dan siap menerima jepretan tamu sesuai jadwal sesi.
   - `TERKUNCI`: Pengunggahan telah ditutup oleh pengantin atau acara telah berstatus `EVENT_FINISHED`.
4. **Masa Simpan Galeri Digital:**
   Penghitung mundur hari aktif galeri kenangan sebelum pengarsipan otomatis.

---

## 3. Kustomisasi Layar Pembuka Tamu (*Guest Moment Opening*)

Ketika tamu memindai barcode di meja resepsi atau membuka `/sharemoment`, mereka disambut oleh kartu sambutan digital (*Opening Card*) yang ramah tanpa memaksa izin kamera seketika:

- **Pilihan Layar Pembuka (`memoriesOpeningLayout`, sejak 4 Des 2026 dari database):**
  Pilihan diambil dari template aktif di tabel `card_templates` jenis `OPENING` (`GET /api/client/invitations/{id}/card-templates?kind=OPENING`). Template dibuat dan diubah admin di tab **Fitur & Tampilan** ([panduan admin](../admin/FITUR_DAN_TAMPILAN.md)). Tiga template bawaan memakai key lama, jadi pilihan lama tetap berlaku:
  1. `editorial_showcase` (*Editorial*, bawaan): foto potret membulat 4:5, judul serif, latar ivory terang.
  2. `cinematic_hero` (*Cinematic*): foto layar penuh dengan lapisan gelap dan teks putih.
  3. `polaroid_nostalgia` (*Polaroid*): foto dalam bingkai polaroid miring dengan cap tanggal.
  Template juga menentukan gaya layar kamera dan palet galeri tamu. Key yang tidak ada atau masih draf ditolak (`PATCH .../memories` 400; PUT/PATCH undangan mempertahankan nilai lama). Template yang sudah dipilih tetap dipakai walau kemudian dinonaktifkan admin.
- **Pratinjau asli:** panel dasbor Momen dan modal `GuestOpeningSetupModal.tsx` merender komponen layar pembuka yang sama dengan halaman tamu (`components/openingTemplate/OpeningPreview.tsx`), dalam keadaan *kamera dibuka*, *menunggu sesi*, dan *acara selesai*.
- **Teks Petunjuk Tamu Kustom (`memoriesCardInstruction`):**
  Pengantin dapat menuliskan pesan personal bagi para tamu (contoh: *"Abadikan momen candid penuh tawa Anda bersama kami hari ini!"*). Setelah disimpan, kalimat ini tampil di bawah tombol kamera dan menggantikan teks petunjuk template; selama belum diisi, layar memakai teks petunjuk template.
- **Pemilih Filter Kamera (`FilterPicker.tsx`):** daftar preset aktif dari tabel `camera_filter_presets` (dikelola admin, termasuk LUT `.cube`) dan satu pratinjau besar dengan slider sebelum/sesudah. Pratinjau memakai foto sampul kamera klien (atau foto contoh bila belum ada) dan diolah dengan fungsi yang sama dengan kamera tamu (`applyFilmLook`), jadi hasilnya sama dengan foto tamu; data LUT diambil hanya saat preset itu dipratinjau. Foto lintas domain tanpa CORS memakai pendekatan CSS. Memilih preset langsung tersimpan (`memoriesFilter`) tanpa memuat ulang halaman.

---

## 4. Jadwal Multi-Sesi & Pembatas Kuota Otomatis (*Smart Quota Boundary Guard*)

Untuk mencegah seluruh kuota habis di acara pembuka dan menjamin ketersediaan kuota pada resepsi malam atau after party:

### A. Konfigurasi Multi-Sesi (`memoriesSessions`)
Pengantin dapat membuat sesi tanpa batas (misal: Sesi Akad Nikah, Sesi Resepsi Siang, Sesi After Party Malam) dengan rincian:
- Nama sesi.
- Tanggal & rentang jam aktif (jam mulai s/d jam selesai).
- Alokasi kuota foto maksimal untuk sesi tersebut.

### B. Mekanisme Pembatas Kuota Cerdas (*Smart Boundary Guard*)
1. **Pembatasan Ketikan Real-Time (Client-Side Clamping):**
   Saat pengantin mengetik angka alokasi kuota pada salah satu sesi, sistem langsung mengkalkulasi sisa kuota yang belum terpakai oleh sesi-sesi lainnya:
   $$\text{maxAllowed} = \text{totalEventQuota} - \sum \text{alokasi sesi lainnya}$$
   Nilai input dibatasi otomatis secara halus menggunakan `Math.min(input, maxAllowed)`. Pengantin secara fisik tidak akan pernah bisa menginput angka yang melampaui sisa kuota yang tersedia.
2. **Aksi Penyeimbang Cepat (Quick-Balance Tools):**
   - **Tombol "Bagi Rata Kuota":** Membagi total kuota acara ke seluruh sesi yang terdaftar secara proporsional dalam 1 klik.
   - **Sesi terakhir otomatis (sejak 3 Des 2026):** sesi yang mulai paling akhir (menurut jam, bukan urutan baris) tidak punya kolom jatah. Dasbor menulis "Otomatis: semua sisa" beserta angkanya saat ini, dan bar di bawah daftar sesi menunjukkan pembagiannya. Bila sesi awal memakai semua foto, muncul peringatan agar jatahnya dikurangi. Tombol "Pakai Sisa (X)" dihapus.
   - **Jatah foto per tamu berlaku di setiap sesi:** kartu "Jatah Foto per Tamu" menulis "N foto setiap sesi" bila ada lebih dari satu sesi.
   - **Deteksi Anomali & Tombol Perbaiki:** Jika terdapat anomali data riwayat, sistem menampilkan badge peringatan merah beserta tombol *"Perbaiki & Bagi Rata"* yang menyeimbangkan kuota secara instan.
3. **Validasi Sisi Server (Backend Enforcement):**
   Handler `PATCH /api/client/invitations/[id]/memories` memeriksa total kuota seluruh sesi terhadap `maxTotalPhotos`. Jika ditemukan kelebihan alokasi, server secara otomatis memotong (*clamp*) nilai sesi terakhir agar tepat bernilai seimbang, menjamin integritas data di level database.

---

## 5. Pengaturan Roll Film & Jatah Jepretan Tamu

Melalui modal **Atur Jatah Roll**, pengantin dapat menentukan berapa banyak foto yang dapat diambil oleh satu perangkat tamu (1–30 jepretan per tamu).
- **Prinsip Anti-Hangus (Non-Pre-Reservation):** Kuota foto dihitung berdasarkan foto riil yang diunggah. Jika seorang tamu hanya menggunakan 3 dari 10 jatah roll-nya, 7 sisa kuota tersebut tetap berada di pool acara untuk tamu lainnya.
- **Boundary Clamping Tamu Terakhir:** Saat sisa kuota pool acara tinggal sedikit (misal tersisa 4 foto sementara jatah roll disetel 10), sistem secara cerdas menyesuaikan `effectiveShots = Math.min(10, 4)` sehingga kuota dapat habis secara tepat tanpa error.
- **Simpan ke HP Tamu (sejak 3 Des 2026):** setelah foto terkirim, pratinjau foto terakhir (tanpa label, tidak bisa diketuk) menggantikan badge sisa di kiri tombol rana. Menyimpan ada di layar penutup: tombol **"Simpan N Foto ke HP"** membuka lembar bagikan HP berisi semua foto kunjungan itu sekaligus; di iPhone tamu memilih "Simpan Gambar" agar foto masuk ke aplikasi Foto. Bila lembar bagikan tidak tersedia, foto diunduh biasa (di iPhone masuk ke Files > Downloads). Bila **Delayed Reveal** aktif, pratinjau dan tombol ini tidak tampil (`canSaveToDevice = false`) agar foto tetap rahasia sampai dirilis serentak.

---

## 6. Studio Cetak Kartu QR Meja & Standing Banner

Komponen `PrintableQRCardModal.tsx` menyediakan generator materi fisik cetak siap pakai untuk diletakkan di venue:
- **4 Ukuran Standar Percetakan:**
  - `A3`: Standing Easel Banner (di pintu masuk ballroom atau samping meja photobooth).
  - `A4`: Table Standee (di meja penerima tamu / meja VIP).
  - `A5`: Tent Card Lipat Segitiga (di setiap meja makan tamu).
  - `4R`: Mini Akrilik (di samping piring tamu atau meja suvenir).
- **Pilihan Desain dari Database (sejak 4 Des 2026):**
  Desain diambil dari template aktif di `card_templates` jenis `TABLE_QR` (`GET /api/client/invitations/{id}/card-templates`), dibuat admin di tab **Fitur & Tampilan**. Empat template bawaan memakai key lama (`warm_editorial`, `modern_minimalist`, `royal_heritage`, `retro_polaroid`). Pilihan disimpan di `featureSettings.memoriesCardLayout`; key yang bukan template aktif tidak disimpan.
- **Kustomisasi Judul & Deskripsi:**
  Pengantin dapat menyesuaikan judul kartu dan instruksi pemindaian barcode.
- **Ekspor Resolusi Tinggi 300 DPI:**
  Tombol *Unduh Kartu Cetak* menghasilkan berkas grafis beresolusi tinggi 300 DPI siap cetak di percetakan tanpa pecah. Pratinjau dan PNG digambar oleh satu penggambar (`lib/tableCard/render.ts`), jadi hasil cetak sama dengan pratinjau.

---

## 7. Pusat Pengunduhan Master ZIP Foto Tamu

- **Pengunduhan 1-Klik:**
  Seluruh foto asli yang diunggah tamu dapat diunduh dalam 1 arsip `.zip`: dasbor mengambil daftar foto dari `/api/client/memories/download-urls`, mengunduh tiap foto langsung dari storage, dan menyusun ZIP di peramban (JSZip), sehingga data foto tidak melewati VPS. Bila ada foto yang gagal diambil, unduhan dibatalkan dan unggahan tamu tidak dikunci.
- **Indikator Progres Bertahap:**
  Proses pengunduhan menampilkan persentase progres nyata (*fetching*, *downloading*, *zipping*, *done*) untuk kenyamanan pengantin.
- **Proteksi Data Berjalan (Early Lock Modal):**
  Jika pengantin mengunduh arsip ZIP saat acara masih berlangsung, sistem menampilkan modal konfirmasi bahwa pengunduhan akan sekaligus menutup izin unggah tamu agar tidak ada foto yang tertinggal pasca-unduh.
- **Feed Foto per Tamu (sejak 3 Des 2026, `GuestPhotoFeed.tsx`):** foto dikelompokkan per perangkat tamu (token di `senderEmail`, sama dengan kartu roll di galeri tamu). Satu baris per tamu: satu thumbnail (foto terbaru) dengan badge jumlah foto, nama, waktu foto terakhir, dan pesan doa (dari `guest_memory_messages`, atau pesan lama di baris foto). Ketuk baris untuk membuka popup berisi pesan lengkap dan semua foto tamu itu beserta tombol hapus per foto; popup ditutup dengan ×, ketuk di luar, atau Esc. Daftar dimuat 20 tamu sekali tampil ("Tampilkan N tamu lagi") agar tetap ringan saat foto mencapai ratusan.

---

## 8. Unified Add-on Modal (Top-Up Kuota & Perpanjangan Galeri)

Pengantin dapat memperluas kapabilitas kamera virtual melalui modal terpadu:
1. **Top-Up Kuota Foto Acara:** Tambahan kuota foto (satu paket top-up: `addon_memories_topup_photos`, bawaan seed 100 foto seharga `addon_memories_topup_price` 35.000; klien dapat membeli beberapa paket sekaligus lewat `topupBatches`) yang langsung aktif dan dapat dialokasikan ke jadwal sesi.
2. **Perpanjangan Masa Simpan Galeri (+30 Hari):** Memperpanjang masa tayang album kenangan digital sebelum pengarsipan permanen.
3. **Pembayaran Instan via QRIS Dinamis:** Transaksi diproses melalui kasir pembayaran terpadu 1-Invoice dengan verifikasi otomatis instan.
