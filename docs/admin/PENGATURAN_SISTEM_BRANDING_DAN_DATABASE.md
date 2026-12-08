# DOKUMENTASI RESMI: PENGATURAN SISTEM, BRANDING & DATABASE ADMIN
**Luxenary Invite Platform — White-label Branding, Cloudflare R2 Storage, CORS, & Manajemen Database**

Dokumen ini membedah arsitektur pengaturan global, integrasi media storage berbasis Cloudflare R2, sinkronisasi CORS, tata kelola akun administrator, serta pemeliharaan database PostgreSQL pada panel admin (`/admin` tab Settings, Database, & Team).

---

## 1. Arsitektur Pengaturan Global & Integrasi Layanan

```mermaid
flowchart TD
    subgraph AdminSettings [Admin: /admin Tab Settings & Database]
        A[Pengaturan Branding: Logo, Favicon, Nama Platform, WA CS] --> B[Simpan ke Tabel: AdminSetting]
        
        C[Konfigurasi Cloudflare R2: Key, Secret, Bucket, Public URL] --> D[Simpan ke AdminSetting & Inisialisasi S3Client]
        D --> E[Tombol: Sinkronisasi CORS R2 Otomatis]
        E --> F[POST /api/admin/r2-cors -> SetBucketCorsCommand]
        
        G[Tab Team: Manajemen Akun Administrator] --> H[Bcrypt Password Hash & RBAC]
        
        I[Tab Database: Health Monitor & Maintenance] --> J[Inspeksi Row Count, Disk Size, & Backup]
    end
```

---

## 2. Branding & White-Label Global (`Tab: settings`)

Platform dirancang modular sehingga dapat di-rebrand secara instan tanpa perlu mengubah file kode:

### Atribut Identitas Platform:
- **Nama Platform (`platformName`):** Mengganti nama brand di seluruh header, footer, email notifikasi, dan title tag browser.
- **Tagline & Deskripsi SEO:** Menentukan metadata Open Graph default (`og:title`, `og:description`) untuk sharing link portal.
- **Logo Brand & Favicon:** Upload gambar vektor SVG atau WebP transparan untuk logo website dan ikon tab browser.
- **Nomor Kontak WhatsApp Customer Service:** Nomor pusat bantuan yang muncul di floating button dashboard klien dan kasir checkout.
- **Halaman Legal:** Editor teks untuk Kebijakan Privasi (*Privacy Policy*), Syarat & Ketentuan (*Terms of Service*), dan Kebijakan Pengembalian Dana (*Refund Policy*).

---

## 3. Integrasi Cloudflare R2 Media Storage & Auto CORS

Seluruh media berat (foto prewedding, video teaser, berkas audio MP3, struk transfer, avatar) dialihkan ke **Cloudflare R2 Object Storage** yang kompatibel dengan protokol AWS S3:

### Kredensial R2 yang Dikonfigurasi:
- `S3_ENDPOINT` — Endpoint S3 API R2 (`https://<account-id>.r2.cloudflarestorage.com`).
- `S3_ACCESS_KEY` — Kunci akses S3 API R2.
- `S3_SECRET_KEY` — Kunci rahasia S3 API R2.
- `S3_BUCKET_NAME` — Nama bucket penyimpanan (contoh: `luxvite-media`).
- `S3_PUBLIC_URL` — URL publik bucket (`r2.dev`) untuk akses CDN.
- `S3_CUSTOM_DOMAIN` — Cloudflare Custom Domain untuk akses cepat CDN (contoh: `cdn.luxvite.id`).

### Batas Upload Media & Web Optimization Dinamis:
Administrator dapat mengatur ambang batas ukuran berkas media secara langsung tanpa menyentuh kode:
- **Batas Unggah Video (`max_video_upload_mb`):** Batas kapasitas video prewedding (bawaan kode `50` MB, plafon 100 MB; tidak ada di seed). Disertai optimasi kompresi otomatis FFmpeg (kodek H.264 & audio AAC) untuk kelancaran streaming di jaringan seluler tamu.
- **Batas Unggah Foto (`max_photo_upload_mb`, cadangan `max_upload_mb`):** Batas kapasitas berkas foto (bawaan kode `15` MB, plafon 50 MB; tidak ada di seed). Audio musik dibatasi tetap 20 MB di server. Dikonversi dan dikompresi otomatis ke format WebP via Sharp Engine.
- **Batas Video Teaser Galeri (`max_teaser_video_mb`, `max_teaser_video_seconds`):** bawaan `30` MB dan `180` detik (rentang 5–90 MB dan 15–600 detik, divalidasi `POST /api/admin/settings`; tidak ada di seed). Video Teaser tidak dikompres ulang server: klien mengompres sendiri, server memeriksa codec/durasi/resolusi lalu me-remux, jadi batas ukuran sama dengan data yang diunduh setiap tamu yang memutarnya.
- **Batas Foto Kamera Momen Tamu (`max_guest_memory_upload_mb`):** Batas berkas mentah dari `/sharemoment` (bawaan `5` MB, rentang 1–10 divalidasi `POST /api/admin/settings`; tidak ada di seed). Berkas di atas batas ditolak, bukan dikompres. Berkas yang lolos ditulis ulang di server menjadi JPEG sisi terpanjang maks. 1440 px tanpa EXIF/GPS (`lib/guestMemoryImage.ts`), sehingga foto yang tersimpan di R2 tetap ±100–400 KB walau kiriman melewati kompresi browser.

### Mekanisme Sinkronisasi CORS Otomatis (`/api/admin/r2-cors`):
Browser memblokir upload langsung (*direct client-to-storage upload*) jika header CORS bucket belum diizinkan. Administrator cukup menekan tombol **"Sinkronisasi CORS R2"**:
- Endpoint server mengeksekusi perintah `SetBucketCorsCommand` melalui `@aws-sdk/client-s3`.
- Mengizinkan HTTP Method: `GET`, `PUT`, `POST`, `HEAD`, `DELETE`.
- Mengizinkan Origin: `*` (atau domain spesifik platform).
- Mengizinkan Header: `*` dengan `MaxAgeSeconds: 3600`.
- Hasil: Klien dapat mengunggah file foto/video berukuran besar langsung ke R2 tanpa membebani memori server Next.js.

---

## 4. Tata Kelola Akun Administrator (`Tab: team`)

Mengatur akses keamanan internal pengelola sistem:
- **Daftar Akun Admin:** Menampilkan username, role akses, dan tanggal pembuatan akun.
- **Tambah Admin Baru:** Form pembuatan akun dengan enkripsi password menggunakan algoritma `bcryptjs` (salt rounds: 10).
- **Reset Password Admin:** Kemampuan memperbarui kata sandi admin yang lupa atau kadaluarsa.
- **Proteksi Akun Root:** Sistem melarang penghapusan terhadap akun Super Admin utama untuk mencegah penguncian sistem (*lockout*).

---

## 5. Pemeliharaan & Manajemen Snapshot Database (`Tab: database`)

Menyediakan antarmuka Disaster Recovery mandiri untuk database PostgreSQL:
- **Arsitektur Koneksi & Sizing Connection Pool:**
  - Prisma 7 berjalan lewat adapter `pg` dengan `Pool` di `lib/prisma.ts`: ukuran pool dari env `DB_POOL_MAX` (bawaan 10 per proses), `idleTimeoutMillis` 30 detik, `connectionTimeoutMillis` 5 detik. Parameter URL `connection_limit` dan `pool_timeout` tidak dipakai. Dengan PM2 cluster, total koneksi = `DB_POOL_MAX` dikali jumlah instance.
  - **Non-Destructive Database Seeder:** Seeder `prisma/seed.ts` menerapkan logika non-destruktif (`upsert` tanpa menimpa nilai `value` eksisting), menjamin kredensial produksi dan kunci payment gateway di database tidak akan pernah tereset menjadi nilai dummy saat proses build/deploy.
- **Kartu Status Mesin Database:**
  - Menampilkan mesin aktif: `PostgreSQL (pg_dump)` dengan indikator status koneksi (*Connected & Running*).
  - Total file snapshot yang tersedia di direktori penyimpanan lokal server.
  - Direktori path penyimpanan backup (default: `./data/backups` untuk folder internal proyek, atau path absolut `/mnt/...` untuk partisi HDD/Mount). Dilengkapi **Live Directory Inspector**, deteksi izin tulis (*write permission*), dan notifikasi merah dengan perintah perbaikan terminal otomatis jika akses ditolak.
- **Pembuatan Snapshot Mandiri 1-Klik:**
  - Tombol *"Buat Snapshot Sekarang"* (`POST /api/admin/database/backup`) yang memicu eksekusi utilitas `pg_dump` secara asynchronous tanpa menghentikan lalu lintas web.
- **Upload & Restore Snapshot Eksternal:**
  - Mengizinkan administrator mengunggah file cadangan berformat `.sql` atau `.backup`.
  - **Proteksi Safety Backup Otomatis:** Sistem selalu membuat snapshot darurat dari data yang sedang berjalan sebelum file baru ditimpa (*restore*).
- **Tabel Tata Kelola Snapshot:**
  - Menampilkan riwayat snapshot lengkap dengan timestamp, ukuran file, tombol Unduh (*Download*) ke komputer lokal, tombol Pulihkan (*Restore*), dan tombol Hapus (*Delete*).

---

## 6. Manajemen Harga Paket & Layanan Tambahan (Add-Ons) (`Tab: Paket & Harga`)

Mengatur struktur biaya dinamis platform yang langsung tersinkronisasi dua arah ke dashboard klien tanpa hardcode:
- **Paket Undangan Utama:** TIER_1 (Serenade), TIER_2 (Symphony), TIER_3 (Eternity).
- **Layanan Tambahan (Add-Ons) Resmi:**
  1. **Top-Up Kuota Foto Momen Tamu (`addon_memories_topup_price` & `addon_memories_topup_photos`):**
     - Penambahan kapasitas kuota foto candid tamu di album kenangan (default: Rp35.000 per +100 foto).
  2. **Perpanjangan Masa Aktif Galeri / Retensi (`gallery_extension_price_per_month`):**
     - Nominal tagihan dinamis untuk memperpanjang masa simpan foto kenangan tamu di server Cloudflare R2 setelah masa retensi default habis (bulanan atau tahunan).
- **Integrasi Custom Domain (Inklusif Paket TIER_3 Eternity):**
  - Fitur custom domain pribadi klien (DNS CNAME / Record A & Auto-SSL Caddy) melekat gratis pada paket TIER_3 Eternity, dikelola langsung di halaman Pengaturan Klien (`/dashboard/settings` -> `POST /api/client/custom-domain`).

---

## 7. Aturan Retensi, Siklus Hidup URL Asli vs Subdomain, & Transisi ke Galeri (`Tab: Setup & Integrasi`)

Sistem mengadopsi arsitektur hierarki URL yang bersih dan hemat sumber daya namespace:

1. **URL Subdomain (`subdomain.platform.id`):**
   - Fasilitas sementara untuk kenyamanan branding pengantin saat menyebarkan undangan menjelang dan pada hari H acara.
   - Masa aktif diatur secara dinamis oleh `subdomain_grace_days` (default: 7 hari pasca acara).
   - Jika `subdomain_auto_recycle = "true"`, cron cleanup akan secara otomatis melepaskan nama subdomain ke *pool* (`subdomain: null`) dan menghapus file fisik HTML subdomain. Nama subdomain kembali bebas untuk digunakan pasangan pengantin baru berikutnya.
   - Admin juga dapat mengeksekusi pelepasan subdomain kedaluwarsa secara manual melalui tombol **"Jalankan Pembersihan Sekarang"** (`/api/admin/subdomains/recycle`).

2. **URL Asli / Kanonikal (`platform.id/[invitationSlug]`):**
   - Merupakan **satu-satunya pintu utama (*single source of truth*)** dan endpoint permanen dari setiap undangan.
   - Terikat ke `invitationSlug` yang berstatus `@unique` dengan identitas tanggal pernikahan (`{pria}-{wanita}-{DDMMYY}`).
   - Subdomain dan Custom Domain sejatinya hanyalah jembatan *rewrite* internal yang bermuara pada URL Asli ini.

3. **Transisi Otomatis Undangan ke Galeri Kenangan (`EVENT_FINISHED`):**
   - Rute publik beralih secara cerdas ke Galeri Kenangan Tamu (`/memories`) via mode AUTO (H+1 pasca acara) atau tombol toggle MANUAL di Studio Editor Seksi 14.
   - Undangan utama ditutup, dan pengunjung langsung disuguhi dokumentasi momen candid para tamu.

4. **Pembersihan Terpadu, Draf Gratis Dinamis, & Dasbor Memorial 1 Halaman (`ARCHIVED`):**
   - **Draf Gratis Dinamis (`retention_free_draft_days` & `free_draft_max_photos`):** Masa aktif Draf Gratis sebelum dibersihkan cron (bawaan `14` hari, rentang `1–365`) serta batas maksimal unggah foto pada Draf Gratis (bawaan `3` foto, rentang `1–50`) dapat diubah langsung dari sub-tab *Setup & Integrasi* dan seketika tersinkronisasi ke API, UI Klien, dan Cron Cleanup.
   - Subdomain, custom domain, foto kenangan tamu di R2/lokal, dan RSVP dibersihkan secara bersamaan dalam 1 jadwal retensi terpadu (bawaan 30 hari pasca acara lewat `retention_cleanup_days`, atau sesuai perpanjangan `galleryExpiresAt`), dengan verifikasi arsip NAS terlebih dahulu sebelum `purgeGuestMemories` + `$transaction`.
   - Ketika berstatus `ARCHIVED`, dasbor klien bertransformasi menjadi 1 halaman memorial eksklusif berisi surat apresiasi, ringkasan 4 metrik acara, serta Pusat Unduhan Arsip Digital (.CSV Doa Restu & .CSV Tamu/Kehadiran).
   - Akun klien (`User`) di PostgreSQL tidak pernah dihapus (Zero Account Deletion) agar klien dapat login kembali sewaktu-waktu.

---

## 8. Autentikasi Klien & SMTP OTP (`Tab: Integrasi & API`)

- **Autentikasi Mandiri Tanpa Google OAuth:** Sejak 22 November 2026, Google OAuth (`GoogleProvider`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, dan kartu informasi OAuth di panel admin) telah dihapus permanen. Seluruh pendaftaran klien, login, dan reset kata sandi menggunakan **Email + Kata Sandi (`bcrypt`) + OTP 6-digit SMTP** (`/api/auth/otp/request`, `/api/auth/register`, `/api/auth/reset-password`).
- **Ketergantungan Tunggal pada SMTP:** Pastikan konfigurasi SMTP pada sub-tab *Integrasi & API* aktif dan lolos tombol **Uji Kirim SMTP** agar pengiriman OTP pendaftaran, reset kata sandi, aktivasi mitra, dan invoice berjalan lancar.

---

## 9. Diagnostik Langsung: SMTP & Cloud Storage
- **Uji Coba Handshake Live Email SMTP (`POST /api/admin/test-smtp`):** Terintegrasi langsung (*inline*) pada kartu konfigurasi *Server Email (SMTP)* di Tab *Pengaturan* -> *Setup & Integrasi*. Menguji konektivitas server SMTP ke port 587/465 dan mengirim email uji coba HTML instan ke alamat administrator tanpa membuat card terpisah atau card bertumpuk.
- **Uji Latensi, Detak Server & Cloudflare R2 (`GET /api/admin/monitoring/health`):** Terpusat di Tab *Monitoring* -> Sub-tab *Kesehatan & Storage*. Menguji konektivitas bucket cloud (write/delete handshake sementara), mengukur latensi round-trip (ms), memantau pemakaian kuota media R2, serta kapasitas partisi disk VPS Ubuntu dan status detak server secara terpadu.

---

## 10. Manajemen Pembersihan Cache Multi-Layer (`Tab: Setup & Integrasi`)

Untuk memastikan setiap pembaruan data di server atau perubahan aset tampilan langsung tersaji ke pengunjung tanpa tertahan cache kadaluarsa, panel Admin menyediakan alat **Purge Cache** dedicated:

- **Akses UI:** Admin Portal > Menu **Pengaturan (Settings)** > Sub-tab **Setup & Integrasi** > Kartu **Pembersihan Cache Server & CDN**.
- **Tombol "Purge Cache" (`POST /api/admin/cache/purge`):**
  1. **Next.js ISR Cache:** Menghapus cache HTML/data server pada rute-rute statis utama:
     - `/` (Homepage / Landing Page)
     - `/sitemap.xml` (Peta situs SEO)
     - `/packages` (Daftar paket harga)
     - `/demo` (Katalog tema)
     - `/api/public/themes` (Data JSON daftar tema)
  2. **Cloudflare Edge CDN:** Jika `CF_ZONE_ID` dan `CF_API_TOKEN` terkonfigurasi di `.env`, sistem secara otomatis mengirimkan instruksi `purge_everything: true` ke API Cloudflare Zone untuk membersihkan ribuan edge server Cloudflare di seluruh dunia secara instan.
- **Kartu Hasil Respon:** Menampilkan status detail eksekusi Next.js revalidation (daftar path yang berhasil dibersihkan) dan status respons Cloudflare API (sukses atau alasan skip/error).

---

## 11. Status Layanan & Pembatasan Registrasi / Order Dinamis (`Tab: Platform & Tampilan`)

Memungkinkan Administrator mengendalikan ketersediaan platform secara real-time tanpa downtime ataupun perubahan kode:

- **Akses UI:** Admin Portal > Menu **Pengaturan (Settings)** > Sub-tab **Platform & Tampilan** > Kartu **Status Layanan & Pembatasan Registrasi / Order**.
- **Pilihan 4 Mode Operasional:**
  1. `OPEN` (Buka Normal): Seluruh calon klien baru bebas mendaftar dan membuat pesanan paket.
  2. `CLOSED_ORDER` (Tutup Order / Kuota Penuh): Pendaftaran akun baru ditutup sementara waktu. Klien lama terdaftar tetap bebas login & mengelola undangannya. Sangat ideal saat kuota pengerjaan desain sedang penuh.
  3. `MAINTENANCE` (Pemeliharaan Sistem): Pendaftaran akun baru dan transaksi ditangguhkan selama peningkatan infrastruktur.
  4. `COMING_SOON` (Segera Hadir): Mode persiapan pra-peluncuran platform.
- **Formulir Notifikasi Dinamis:**
  - **Judul Notifikasi:** Teks judul pengumuman yang muncul di Landing Page, Login, dan Paket.
  - **Pesan Penjelasan:** Penjelasan transparan mengenai alasan penutupan atau estimasi jadwal pembukaan kembali.
  - **Estimasi Dibuka Kembali:** Tanggal target atau teks keterangan waktu (misal: "15 Oktober 2026").
  - **Kontak WhatsApp Alternatif:** Nomor WhatsApp admin bagi calon klien yang ingin konsultasi atau mendaftar antrean khusus (waiting list).
- **Live Preview:** Pratinjau visual langsung di panel admin untuk melihat bagaimana banner peringatan akan ditampilkan di layar klien sebelum perubahan disimpan.
- **Pertahanan Multi-Lapisan (Defense-in-Depth):**
  - **NextAuth Callback (`auth.ts`):** Memvalidasi akun baru vs akun lama. Klien terdaftar tetap diizinkan login. Akun baru ditolak dan dialihkan ke `/login?error=RegistrationClosed&mode={mode}` tanpa membuat data baru.
  - **Backend API Guard (`/api/orders/create`):** Mengembalikan respon HTTP `403 Forbidden` jika mode bukan `OPEN`, mencegah submit order baru via tools/skrip.
  - **Invarian Sistem:** Undangan publik tamu (`/[slug]`), buku tamu, RSVP, dan resepsionis (`/receptionist`) 100% tetap berjalan tanpa terpengaruh.

