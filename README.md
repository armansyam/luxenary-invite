# Luxenary Invite — S-Invite Platform

> **Platform Undangan Digital Multi-Event B2C Self-Service (3 Mode Abadi: Pernikahan, Personal & Keluarga, Acara & Event Umum + Sub-Acara Dinamis)**  
> Next.js 16.4.6 · Prisma 7 (`^7.9.1` di `package.json`, terpasang 7.10.1; PostgreSQL) · NextAuth v5 (Email+Password+OTP SMTP) · Gateway 2-Arah (Midtrans) · Nodemailer SMTP · Cloudflare R2  
> **Versi Aplikasi: 1.1.0 | Versi Dokumen: 7.2.0 | Diperbarui: 2 Desember 2026**  
> Versi yang sedang berjalan di server tampil di Admin > Pengaturan > Tentang Aplikasi (dibaca dari `package.json` dan commit build).

> **Untuk agen AI:** mulai dari [`docs/README.md`](docs/README.md). Di sana ada urutan sumber kebenaran, angka terkini beserta perintah hitung ulangnya, dan peta seluruh dokumen. Bagian README ini yang bertanggal atau berversi menggambarkan keadaan saat itu.

> [!IMPORTANT]
> **PROTOKOL SINKRONISASI DOKUMENTASI OTOMATIS (MANDATORY POST-EDIT & PRE-PUSH PROTOCOL):**  
> Setiap kali selesai melakukan pengeditan kode (fitur baru, bugfix, refactor, perubahan skema database, atau penambahan endpoint) dan **sebelum/saat melakukan push ke Git remote (GitHub)**:
> 1. **Periksa Seluruh Kode Faktual:** Jangan membuat asumsi. Baca kode implementasi riil untuk memverifikasi perubahan.
> 2. **Perbarui Semua File Dokumentasi Master:**
>    - [`README.md`](./README.md) — Selaraskan alur, versi, tabel tema, dan instruksi deployment.
>    - [`docs/SYSTEM_ARCHITECTURE.md`](./docs/SYSTEM_ARCHITECTURE.md) — Perbarui diagram arsitektur, peta routing, skema database Prisma, dan lifecycle.
>    - [`docs/S-Invitation.md`](./docs/S-Invitation.md) — Perbarui spesifikasi fungsional dan kapabilitas modul.
> 3. **Verifikasi Empiris:** Wajib jalankan `npx tsc --noEmit` (Exit Code 0) sebelum menyatakan pekerjaan selesai.
> 4. **Commit Bersamaan, Rilis Lewat PR:** Dokumen yang diperbarui di-commit bersama kodenya. Branch `main` dilindungi, jadi rilis lewat branch → PR → 3 cek CI hijau → merge → `./deploy.sh` di server (skrip menolak commit yang CI-nya belum sukses).

---

## Tentang Platform

Luxenary Invite adalah platform SaaS undangan pernikahan digital berbasis model **B2C (Business-to-Consumer)** di mana calon pengantin mendaftar mandiri, memilih paket, membayar, lalu mengakses studio editor untuk membangun undangan digital mereka. Setelah publish, undangan tampil sebagai **file HTML statis mandiri** yang disajikan langsung dari disk — tanpa SSR, tanpa DB query per request. Seluruh estetika platform dan tema dikunci ketat ke **Light Luxury Palette** (`color-scheme: only light !important`) dengan proteksi W3C `only` untuk mencegah browser ponsel (Safari, Chrome, Brave) melakukan auto-inversi mode gelap yang merusak kontras visual. Seluruh antarmuka (Admin, Klien, Scanner, Landing Page, dan Tema Publik) menerapkan **Clean SaaS UI Standard** dengan eliminasi total dialog native browser (`window.alert` / `window.confirm`), eliminasi total ornamen panah generik bawaan AI (`→` / `<svg>`) demi menghadirkan standar *Editorial Luxury Typography* murni, proteksi tombol anti-wrap (`white-space: nowrap`) di mode mobile, modal dialog terintegrasi berlatar *backdrop blur*, floating toast alerts, dan respons status inline.

---

## Alur Kerja B2C (Lengkap)

```
[Calon Klien]
     │
     ▼
1. LANDING PAGE (/) & SHOWROOM KATALOG (/demo)
   - Katalog paket + demo tema interaktif multi-event (81 tema fisik master: 34 Pernikahan/WEDDING, 37 Personal & Keluarga/PERSONAL, dan 10 Acara & Event Umum/EVENT)
   - Filter 3 Mode Utama (`Semua Tema`, `Pernikahan`, `Personal & Keluarga`, `Acara & Event Umum`) beserta sub-filter dinamis berbasis tag `subEvent` tema aktif (Ulang Tahun, Khitanan, Aqiqah, Wisuda, Tamatan Ngaji, Corporate, Grand Opening, Seminar, Reuni, Syukuran, dll.)
   - **Studio Mandiri Showcase (Dual-Device Live Sync):** Simulasi visual panggung Laptop Editor bersanding dengan Mobile Phone Preview 1:1, live typing, gallery & audio player, serta sebar link WhatsApp instan.
   - **Alternating Zig-Zag Showcase (Koleksi, Studio, Pengalaman):** Ritme visual editorial berimbang selang-seling (Koleksi: Mockup Kanan, Studio: Mockup Kiri, Pengalaman: Mockup 3D iPad Kanan dengan *3D perspective mirroring* dan teks narasi bebas tabrakan foto latar).
   - **Panduan Terdedikasi (`/how-it-works`):** Edukasi alur mandiri dengan bahasa santun & intuitif, anti-jargon, simulasi interaktif dasbor klien 5 tab (Live Canvas, Tema Nusantara, Buku Tamu VIP, RSVP, serta Pre-Publish Audit Launchpad & Sliding Ticker sekuensial), dan FAQ lengkap.
   - Tab "Sistem & Fitur Acara" (Zero-Setup Unified Demo Sandbox):
      - `/demo/receptionist` (Sistem Resepsionis Digital, Generator Tiket QR & Pemindai Live)
      - `/demo/sharemoment` (Guest Moment Camera: Kamera Analog Retro, 14 Preset Filter Film, Date Stamp & Opening Showcase)
      - `/demo/memories` (Galeri Kenangan Tamu Roll Stack 1 Card / Tamu, Touch-Swipe Multi-Foto Lightbox & Simulasi Unduh ZIP)
      - *Otomasi Demo:* Seluruh tema showroom (`/demo/[theme]`) otomatis mengarahkan tombol fitur ke rute demo terpadu tanpa perlu setup manual.
   - Halaman Pendukung Dinamis:
     - `/terms` (Syarat & Ketentuan Layanan; pasal 7 mengatur penayangan undangan terbit di portofolio)
     - `/privacy` (Kebijakan Privasi Data; memuat pengecualian penayangan portofolio)
     - `/refund` (Kebijakan Pengembalian Dana)
     - `/contact` (Pusat Bantuan & Kontak WhatsApp/Email Resmi)
     - `/sitemap.xml` & `/robots.txt` (Dynamic SEO XML Sitemap agregasi statis, showroom tema, dan portofolio; canonical per halaman, undangan klien `X-Robots-Tag: noindex`)
   *(Seluruh informasi nama platform, kontak, meta title & tab browser terhubung dinamis ke DB Admin Settings)*
     │
     ▼
2. LOGIN + PILIH PAKET (/login → /packages)
   Daftar/Masuk Email + Kata Sandi (verifikasi OTP 6 digit via SMTP) → Pilih paket (TIER_1 Serenade / TIER_2 Symphony / TIER_3 Eternity).
   *Onboarding Guard:* Jika klien memiliki tagihan aktif berstatus PENDING, akses ke /packages otomatis dicegat dan dilempar kembali ke kasir aktif (/checkout?order=...).
     │
     ▼
3. KASIR & CHECKOUT (/checkout)
   - *Review & Nomor Kontak:* Tinjauan rincian paket, nomor WhatsApp pembeli, dan breakdown biaya transparan.
   - *Sistem Kupon Promo & Mitra Referral:* Validasi diskon instan dengan reservasi kuota 15 menit (`PromoHold`). Mencegah double-claim dan race condition.
   - *Konfirmasi Pesanan:* Mengunci diskon dan melanjutkan ke halaman pembayaran mandiri.
     │
     ▼
3b. PEMBAYARAN MANDIRI (/payment?order=ID)
   - *URL State & QRIS Hydration:* URL mengikat `?order=ID`. Refresh halaman (F5) tetap menampilkan summary dan countdown QRIS tanpa reset ke tombol awal.
   - *Penyimpanan Nyata Database:* Seluruh transaksi tersimpan permanen di PostgreSQL (`orders` table), menjamin verifikasi status dan summary 100% konsisten.
   - *Realtime SSE Stream & Zero Polling:* Menggunakan Server-Sent Events murni (`/api/payments/status-stream/[orderId]`) dengan jembatan cross-process PostgreSQL `LISTEN/NOTIFY` untuk PM2 Cluster Mode. Event pembayaran instan (<5ms) tersiar ke seluruh instance PM2 tanpa polling browser.
   - *QRIS habis = order batal:* QRIS yang habis **membatalkan order** (`EXPIRED`); pelanggan yang masih ingin membayar membuat order baru. Cron rekonsiliasi (tiap 10 menit) menutup order yang notifikasinya tidak sampai dan yang lewat batas 24 jam; order berbukti transfer tidak ditutup.
   ┌─────────────────────────────────────┬──────────────────────────┐
   │  Gateway 2-Arah (Midtrans)          │  Transfer Bank Manual    │
   │  Core API QRIS / Snap               │  (Bebas Hardcode)        │
   │  Two-Way Cancel & Zero Ghost Payment│  Upload WebP ke R2 via   │
   │  → Webhook Auto-PAID + Invoice Email│  Custom Domain Edge CDN  │
   │  → Realtime SSE Push to Client      │  → Admin Approve/Reject  │
   │  → Idempotent Promo Consumption     │  → Graceful Re-upload    │
   └─────────────────────────────────────┴──────────────────────────┘
     │
     ▼
4. ONBOARDING & SETUP IDEMPOTEN (/dashboard/setup)
   - Step 0 (wajib): Pemilih 3 Mode Kategori Acara (`WEDDING` Pernikahan, `PERSONAL` Personal & Keluarga, `EVENT` Acara & Event Umum) dilengkapi pemilih Sub-Acara Dinamis (preset populer + tombol `+ Tulis Sendiri` untuk sub-acara bebas seperti *Tamatan Ngaji*, *Tedak Siten*, *Rapat Kerja*).
   - Step 1 (boleh kosong): Data Persona Adaptif (2 Mempelai untuk `WEDDING`, 1 Profil Tokoh + Orang Tua Opsional + Atribut Akademik/Kelahiran untuk `PERSONAL`, atau Detail Acara & Penyelenggara Murni Non-Personal untuk `EVENT`).
   - Step 2 (boleh kosong): Tanggal & Lokasi Acara (label kontekstual).
   - Step 3 (boleh kosong): Katalog Tema terisolasi ketat pada mode acara aktif (`isThemeInMode`, tanpa tab/popup lintas mode). Klien dapat mengubah mode saat masih draf lewat tombol **Ubah Mode Acara** ke Step 0, atau menghubungi CS (`/contact`) untuk meminta Admin mengadaptasi desain dari mode lain via Theme Builder.
   - Wizard hanya mempercepat data awal: semua isian selain jenis acara dilengkapi di Studio Editor, dan kelengkapan baru ditegakkan oleh audit pra-rilis di tab Pengaturan.
   - Idempotent Setup & Auto-Bypass: Jika klien sudah memiliki draft terdaftar, sistem langsung mengarahkan ke Studio Undangan tanpa form ganda atau error bentrokan orderId.
     │
     ▼
5. STUDIO UNDANGAN (/dashboard/invitation/[id])
   - Pilih & ganti tema + Isolasi Ketat 3 Mode: Katalog tema (Seksi 1) terisolasi ketat pada mode undangan aktif (`WEDDING`, `PERSONAL`, atau `EVENT`, tanpa tab jelajah/popup lintas mode) dilengkapi catatan kontak CS (`/contact`) untuk permintaan adaptasi desain ke mode lain oleh Admin via Theme Builder. Selama status masih `DRAFT`, pergantian mode acara dilakukan eksplisit melalui tombol **Ganti Mode Acara** di header Studio (`CHANGE_INVITATION_MODE`).
   - Sesi Acara Utama (`isPrimary: true`) sebagai patokan mutlak (*single source of truth*) masa aktif sistem (`expiresAt`), batas retensi galeri foto tamu (`galleryExpiresAt`), Countdown Timer, dan header tanggal tema.
   - Formulir Profil Adaptif & Slot Foto Terisolasi (Seksi 3): Menyesuaikan secara otomatis sesuai `eventType` dan `subEvent`. Mode `WEDDING` menggunakan `GROOM_PHOTO` & `BRIDE_PHOTO`, mode `PERSONAL` menggunakan `PROFILE_PHOTO`, dan mode `EVENT` menggunakan `EVENT_PHOTO` (hanya menampilkan slot yang dipakai tema aktif via `Theme.mediaSlots`).
   - Seksi Kisah & Perjalanan Universal (Seksi 7): Tersedia di ketiga mode (`WEDDING`: *Kisah Cinta*, `PERSONAL`: *Kisah & Perjalanan Hidup* seperti perjalanan studi wisuda/tumbuh kembang, `EVENT`: *Tonggak Perjalanan & Riwayat Acara*) dengan sakelar ON/OFF (`showStory`) yang menyembunyikan seksi `#story` 100% jika dimatikan klien.
   - Pengaturan Musik Latar Acara (Audio background, preset sakral/perayaan, unggah MP3/M4A, sinkronisasi otomatis tombol Buka Undangan & fallback interaksi)
   - Upload foto (cover, groom, bride, gallery, dll)
   - Kustomisasi seksi (Universal Vertical Glowing Luxury Timeline untuk Kisah Cinta / Love Story pada tema master, Smart Puzzle Grid Galeri Momen 4-kolom, Gift, QR Check-in, Teks Galeri Kenangan Tamu)
   - Kelola tamu + generate WhatsApp link personal (Deteksi cerdas Custom Domain / Subdomain & proteksi draft) dengan filter toolbar **Borderless Glowing Beam Tabs** (`Semua Tamu`, `Sudah Terkirim`, `Belum Dikirim`) dan badge kategori minimalis.
   - RSVP & ucapan real-time dengan tab navigasi **Borderless Glowing Beam** beranimasi sliding light beam 60 FPS (`Semua`, `Hadir`, `Tidak Hadir`, `Ragu-ragu`).
   - **Studio Editor & Triple Native Tabs (Form Data vs Live Visual vs Build Custom):** Switcher mode ditenagai animasi **Sliding Magnetic Pill** (rel inset lembut dengan thumb fisik bergeser deterministik `Form Data`, `Live Editor`, dan `Build Custom`) yang mengintegrasikan **Direct Action Chips** (`⚠️ Perlu: [ + Sampul ] [ + Foto Mempelai ]`) di sisi kanan untuk menghemat ruang vertikal tanpa kartu bertumpuk.
      - **Mode Form Data (Master-Detail Navigator):** 16 seksi terstruktur dengan navigasi sidebar kiri (desktop) & horizontal pills (mobile). Seksi yang dipilih selalu terbuka penuh (*always expanded, zero auto-collapse on save*), eliminasi tombol toggle akordion buka/tutup yang redundan, dirty tracking per-seksi, isolasi warna swatch busana, smart dynamic gift section, dan **Seksi 16: Mitra & Vendor Pernikahan (Wedding Credits)** berantarmuka **Compact Single-Row Strip** (bebas cardception, slot logo mini 64×40 terintegrasi, input nama, akun Instagram, dan tombol hapus) dengan estetika melayang bersih tanpa card wrap (*borderless floating presentation*) tepat di atas footer (hanya tampilkan kartu rekening/QRIS tanpa tab jika alamat kado kosong, serta simpan berkas QRIS di `public/uploads/invitations/[id]/qris.webp`).
      - **Pengalaman Mobile Presisi (Anti-Matryoshka Card & Sticky Quick-Save Bar):** Menghilangkan tumpukan padding/margin berlapis di layar smartphone (< 768px). Seluruh 16 seksi formulir beradaptasi menjadi tata letak *edge-to-edge* datar (`rounded-none sm:rounded-3xl border-y sm:border p-3.5 sm:p-7`) yang membebaskan ~128px ruang horizontal berharga. Dilengkapi **Sticky Floating Quick-Save Bar** di zona jangkauan jempol bawah layar (`fixed bottom-3`) dengan indikator status dirty reaktif per-seksi dan tombol simpan instan, otomatis menyembunyikan floating dock 6-menu agar tidak bersaing sentuh dengan keyboard virtual ponsel, serta merestrukturisasi daftar tamu (`/dashboard/guests`) ke format High-Density 2-Tier. Pratinjau live di mobile menampilkan kanvas 100% native tanpa pembungkus frame mockup tiruan.
      - **Video Teaser galeri (ketiga mode):** tab Link hanya menerima YouTube/Vimeo (tautan Google Drive ditolak karena tidak bisa diputar), tab Unggah menerima MP4 H.264 yang sudah dikompres klien. Server hanya memeriksa dan me-remux tanpa enkode ulang (`prepareTeaserVideo`, slot `VIDEO_TEASER`), dan Studio menyertakan panduan kompres. Lihat `docs/SYSTEM_ARCHITECTURE.md` butir 146.
      - **Mode Live Visual:** Kanvas pengeditan langsung dengan Real-Time Palette Synchronizer dan kontrol pratinjau responsif.
      - **Mode Build Custom Studio:** Kebebasan penuh meracik sendiri desain per-seksi secara modular (8 seksi: Cover, Home, Pasangan + 5 Bingkai Foto Card-less tanpa kotak kartu ekstra di belakang foto, Acara, Kisah, Galeri, Hadiah, Penutup) dengan arsitektur split 2-kolom (kontrol kiri + sticky live preview kanan berpenghubung postMessage & endpoint instan), dual-mode segmented switcher (`[Fokus Seksi]` untuk inspeksi instan tanpa cover vs `[Undangan Utuh]`), isolasi CSS ketat BEM namespaces (`lux-{section}-{model}--{elem}`), serta dialog konfirmasi transisi anti-kehilangan draft.
   - **Live View Real-Time Palette Synchronizer, Clean Preview & Magnetic Device Switcher:** Panel palet 6 warna utama terpasang langsung di atas kanvas Live View dengan *two-way sync* instan ke Seksi 1 formulir data. Tombol *"Buka di Tab Baru"* dan tombol navigasi layar proteksi terhubung ke `mode=preview` murni untuk evaluasi visual bersih tanpa gangguan widget editor, serta kontrol pratinjau (`Mobile` vs `Layar Penuh`) mengusung animasi *Sliding Magnetic Pill*.
   - **Proteksi Pasca Publish & Buka Kunci Darurat:** Begitu terbit, form editor terkunci otomatis demi melindungi integritas QR Code fisik dan data live. Admin dapat membuka izin edit darurat via panel `/admin` (24 jam). Pengeditan menerapkan *Staging Save* (tanpa beban rebake storm) dan diakhiri dengan tombol **"Perbarui Undangan & Kunci Kembali"** untuk 1x atomic bake ke Cloudflare R2 dan auto-lock instan.
     │
     ▼
6. TERBIT & ALAMAT UNDANGAN (/dashboard/settings) — label navigasi "Terbit" (panel publikasi, tautan resmi, masa aktif, subdomain, dan domain pribadi; kata sandi akun di modal "Akun" sebelah tombol Keluar)
   - Verifikasi Sekuensial 10 Bagian dengan radar audit & jendela sliding ticker 3-baris bergulir otomatis
   - Validasi ketat tanggal acara sebagai referensi masa berlaku website & penanganan 2 opsi santun data opsional
   - HTML mandiri di-bake (Zero-Flicker) → disimpan ke lokasi statis & R2 sync (dilengkapi Arsitektur Preloader Hibrida & Anti-Visual Leak: deteksi otomatis preloader kustom master tema atau injeksi Universal Obsidian Gold Shimmer)
   - Banner sambutan formal & netral pasca-publikasi dengan Official Launch Box (SSL badge, Salin Tautan, Buka Web, WhatsApp)
   - Sinkronisasi instan seketika ke Buku Tamu (/dashboard/guests) dan Dasbor (/dashboard) tanpa caching lag
     │
     ▼
7. HARI H & PASCA ACARA (DASHBOARD OPERASIONAL BERDASARKAN TIER)
   - Tamu scan QR → Receptionist check-in (dilindungi PIN; kapabilitas `qr_checkin`, pada bawaan seed ada di paket Symphony dan Eternity)
   - Virtual Disposable Camera Retro (/sharemoment) → Didahului **Layar Pembuka Ramah Tamu (Guest Moment Opening Screen)** yang dipilih dari template aktif di tabel `card_templates` (`kind` OPENING: 3 template bawaan `editorial_showcase`, `cinematic_hero`, `polaroid_nostalgia`, 3 template siap pakai luxury berawalan `lux_` + template buatan admin dengan 5 struktur & posisi aman di builder tab "Fitur & Tampilan" (sub-tab Layar Pembuka, `/admin?tab=features&sub=opening`); template juga menentukan gaya dan palet kamera serta galeri), kustomisasi teks instruksi (`memoriesCardInstruction`, tampil di bawah tombol kamera bila diisi), cap tanggal analog, live countdown jadwal pra-acara, dan tombol pembuka sensor kamera non-agresif (*"Buka Kamera"*). Dilengkapi **Strobe Pulse Flash Hardware Burst** (lampu kilat aktif sesaat saat rana ditekan tanpa senter konstan di preview dan pemadaman mutlak di blok `finally`), **Film Winding Cooldown (1.5 detik)** untuk mencegah *burst race condition* dan memberikan feel analog realistis, 5 filter film analog branded (Aura '90s, Heritage Romance, Botanical Mist, Cinema Noir, Pure Daylight), stempel tanggal oranye retro LED (#e8875a), jadwal multi-sesi dengan **Smart Quota Boundary Guard** (`Math.min` real-time clamping, tombol bagi rata kuota, dan validasi sisi server), antrean offline, **notifikasi otomatis multi-milestone (50%, 80%, 100%) terkonfigurasi dinamis di Admin Settings via email terarah ke Dasbor privat**, banner peringatan amber & rose di Dasbor Pengantin, re-arming milestone otomatis pasca top-up kuota, serta **wording analog sopan** (*"Roll kamera kenangan telah terisi penuh dengan cinta..."*) saat kuota habis demi menjaga martabat pengantin di depan tamu.
   - **Studio Desain Kartu Cetak QR & Standing Banner (A3, A4, A5, 4R):** Generator kartu cetak interaktif siap pakai di Dasbor Klien dengan 4 model format standar percetakan, kustomisasi judul dan petunjuk tamu mandiri, serta ekspor resolusi tinggi 300 DPI (PNG) siap cetak.
   - Monitoring & moderasi kiriman foto tamu serta pengelolaan fitur acara di menu **Fitur** (`/dashboard/moments`, 4 sub-tab `?sub=`: **Kamera Tamu**, **Layar Pembuka** termasuk foto/video latar pendek ≤15d ber-loop mulus + 720p ponsel, **Kartu Meja QR**, dan **Resepsionis** untuk portal/PIN, template + teks sapaan + foto/video latar pendek loop mulus + animasi latar/kilau kedatangan + uji pratinjau Layar Sapa TV) & dasbor utama dengan grid navigasi cepat 3-kolom bersih (Studio Editor, Buku Tamu, RSVP) tanpa kartu duplikat.
   - Custom Domain Pribadi: Kapabilitas `custom_domain`, pada bawaan seed ada di paket Eternity tanpa biaya tambahan (diatur langsung lewat Dasbor Pengaturan Klien tanpa biaya tambahan).
   - Arsitektur URL Bersih & Pengalihan Mode Pasca-Acara: Halaman web undangan (`/[slug]` atau `/s/[subdomain]`) dan Custom Domain mendukung pengalihan mode otomatis pasca-acara (`EVENT_FINISHED`) ke Galeri Kenangan Tamu (`/memories`) serta kontrol manual fleksibel via tombol switch di Dasbor Klien (`/dashboard` & `/dashboard/moments`), dengan dukungan parameter `?view=invitation` bagi tamu yang ingin melihat kembali web undangan asli.
   - Siklus Hidup dengan 5 jam retensi terpisah (nilai dari Admin Setting): subdomain kembali ke pool (`subdomain_grace_days`, 7), foto candid tamu dibersihkan agar R2 lega (`retention_cleanup_days`, 30, dapat diperpanjang), arsip undangan (`nas_archive_retention_days`, 365), custom domain mengikuti slug (`retention_custom_domain_days`, 365), dan masa uji coba Draf Gratis (`retention_free_draft_days`, 14; batas foto `free_draft_max_photos`, 3). Cron (`lib/lifecycleCleanup.ts`) memverifikasi arsip NAS lebih dulu sebelum menghapus foto tamu maupun media lainnya, sementara catatan teks RSVP/doa dan daftar tamu tetap dipertahankan agar rekap CSV pada layar `ARCHIVED` dapat diunduh kapan saja.
   - Dasbor Memorial 1 Halaman & Vault Undangan Abadi (Saat ARCHIVED): Klien disajikan surat apresiasi penutup, kartu Luxenary Vault Undangan Kenangan (membuka kembali undangan digital yang tersimpan mandiri di Cold Storage NAS), 4 metrik ringkasan eksekutif, Pusat Unduhan Arsip Digital (.CSV Doa Restu & .CSV Kehadiran Tamu), serta tombol **Buat Undangan Baru** (`/packages?new=1`). Undangan berstatus `ARCHIVED`/`TAKEN_DOWN` dikunci mutlak (backend & UI baca-saja) dari edit Studio, pengaturan publikasi/subdomain/PIN/domain baru, manajemen tamu/RSVP/klaim kado/galeri, serta pembelian upgrade/add-on (admin tetap berwenang memulihkan status); akun klien disimpan abadi tanpa penghapusan.
   - Arsitektur Penyimpanan Bertingkat (Tiered Storage): Hot Storage Cloudflare R2 untuk event aktif (hingga jam galeri berakhir), dan Cold Storage NAS Standby (Luxenary Vault) untuk arsip mandiri 1 tahun pasca retensi galeri tamu berakhir. Dilengkapi sistem Plug-and-Play dormant-ready di `.env` (`NAS_ARCHIVE_ENABLED=false`).
   - Layanan Perpanjangan Masa Simpan: Add-on perpanjangan masa aktif sebelum kedaluwarsa (+30 Hari Rp50.000 / +1 Tahun Rp150.000 via QRIS).
   - Subdomain otomatis didaur ulang ke pool namespace pasca `subdomain_grace_days` jika `subdomain_auto_recycle = "true"`, sementara URL Asli (`/[slug]`) tetap aktif sebagai arsip kenangan abadi.
   - Download koleksi foto ZIP (Client-side JSZip dengan proteksi status DRAFT & peringatan unduh dini) + Perpanjang Masa Aktif URL Asli / Galeri (+30 Hari via QRIS)

[Admin]
   ▼
ADMIN PORTAL (/admin)
   - Ringkasan (Overview): Metrik transaksi, klien aktif, omset
   - Pesanan (Orders): Kelola order, konfirmasi/tolak struk manual, cancel gateway
   - Klien (Users): Manajemen akun terbagi ke dalam 3 segmen filter (*Semua*, *Klien Aktif*, dan *Calon Klien / Leads*). Tombol **Remote Dasbor Klien** hanya aktif untuk klien yang memiliki ruang kerja/undangan, sedangkan calon klien dilengkapi pintasan follow-up WhatsApp dan opsi penghapusan akun lead yang batal.
   - Undangan (Invitations): Manajemen siklus hidup (Close to Gallery, Extend), dan fitur **Remote Klien** untuk mengendalikan Dasbor Klien secara utuh tanpa password (berbasis *httpOnly Cookie Session Override* dengan *Immunity Guard* di Admin, Emergency Amber Warning Banner, dan auto-cleanup cookie saat logout).
   - Domain Kustom (Custom Domains): Monitoring domain klien, panduan konfigurasi Caddy, dan shortcut ke tab Setup DNS.
   - Tema & Musik (Themes & Music): Manajemen katalog tema dengan showcase visual interaktif Device Pair Mockup (Tablet 16:10 + Ponsel 1:2 bersanding dengan resolusi aset thumbnailDesktop & thumbnailMobile otomatis; bilah alamat tablet menampilkan domain akar host aktif lewat `getApexRootDomain()`, bukan teks tetap), Demo Studio (kustomisasi 6 seksi narasi & label tema, dynamic timeline acara, dynamic bab cerita, dynamic rekening bank, harmonisasi casing font skrip vs uppercase, dan pewarisan otomatis ke undangan klien), serta Pustaka Musik Sistem dinamis (auto-sync file fisik audio di disk `public/music/` ke database, tambah audio dengan auto-kompresi FFmpeg MP3 128kbps, preview, edit, dan toggle aktif/nonaktif untuk klien)
   - Portofolio (Portfolio): Kurasi & kloning undangan pilihan → /portfolio
   - Pengaturan (Settings): 
     - **Tab Setup & Integrasi:** Konfigurasi DNS & IP Server (auto-detect IP publik VPS, CNAME target dinamis), SMTP Email Server, Batas Upload Media & Galeri (Video Studio hingga 100 MB, Foto Studio, Foto Galeri Tamu Memories, serta ukuran dan durasi Video Teaser galeri `max_teaser_video_mb`/`max_teaser_video_seconds`, bawaan 30 MB/180 detik), dan Siklus Hidup & Retensi Sistem (empat jam terpisah: subdomain, galeri foto tamu, custom domain; masa arsip di tab Database).
     - **Tab Platform:** Branding & Identitas Platform, CS Support, Hero Tagline, Fitur Landing Page, Template WhatsApp.
     - **Tab Paket & Harga:** Konfigurasi harga paket undangan (TIER_1 Serenade, TIER_2 Symphony, TIER_3 Eternity) serta Layanan Tambahan (Add-Ons) resmi: Perpanjang Masa Aktif Bulanan (30 Hari - Rp50.000) dan Tahunan (1 Tahun - Rp150.000). Fitur custom domain sudah melekat gratis dan opsional pada Paket TIER_3 Eternity.
     - **Tab Keuangan & Gateway:** Mode pembayaran (manual/gateway), rekening transfer manual, dan kartu Midtrans dengan slot kredensial sandbox dan produksi terpisah.
   - Database (Database): Snapshot backup & restore PostgreSQL
   - Monitoring (Monitoring & Status Server): Pemantauan kestabilan sistem 60-hari interaktif (Interactive Uptime Status Bar), pemantauan memori fisik Host RAM VPS (`os.totalmem()`), Host OS Uptime, beban partisi root Linux (/), latensi & metrik ukuran terpakai Cloudflare R2 Media Storage (kapasitas terpakai, sisa kuota bebas biaya 10 GB), serta audit aktivitas staf & webhook gateway.
   - Tim & Akses (Team): Manajemen akun staf admin dengan sistem Dynamic Granular Permissions (Checklist Interaktif per Modul dengan Preset Template `SUPER_ADMIN`, `ADMIN`, `FINANCE`, `SUPPORT`), kemampuan edit hak akses real-time, serta proteksi keamanan mutlak untuk modul sensitif.
   - Pemasaran & Mitra Reseller (Marketing): Manajemen kupon promo publik mandiri (potongan persen/nominal, kuota, masa berlaku, proteksi `PromoHold` & anti-stacking), serta kemitraan WO/Reseller berbasis **Potongan Harga Langsung (%) tanpa utang komisi/payout** yang terhubung ke Portal Mitra (`/partner`) untuk pendaftaran akun klien langsung (Magic Link 48 jam via SMTP + backup WhatsApp), pemantauan data klien, dan laporan transaksi CSV.
   - **Kas & Hasil Bisnis (Finance):** Dashboard kas terpadu single-page (`AdminCashflowTab`) yang berfokus murni pada hasil bisnis riil: omzet masuk otomatis dari pesanan paket lunas (PAID), buku kas pengeluaran operasional (OPEX), visualisasi grafik batang bulanan (Jan - Des), dan kalkulasi sisa kas bersih riil tanpa birokrasi penutupan buku atau lembar pajak formalitas yang membebani.
   *(Dilengkapi Tab Memory Persistence via URL Query & LocalStorage sehingga reload halaman tidak pernah terpental kembali ke tab ringkasan)*
```

---

## URL Format Undangan & Relasi Arsitektur

```
Format Subdomain (Sementara menjelang & saat acara, H+subdomain_grace_days):
  https://dimas-clarissa.luxenary.id

Format URL Asli / Kanonikal (SATU-SATUNYA PINTU UTAMA / Single Source of Truth):
  https://luxenary.id/dimas-clarissa-030326
  (Pasca acara otomatis bertransformasi menjadi Galeri Kenangan Tamu)

Format Portofolio (HTML statis terisolasi):
  https://luxenary.id/portfolio/dimas-clarissa-030326
  (tanpa ucapan tamu, rekening, QRIS, dan alamat kirim kado; portofolio sebelum 29 Okt 2026 perlu dibuat ulang)

Format Custom Domain (Inklusif Paket Eternity):
  https://dimas-clarissa.com (Auto-SSL Caddy & internal rewrite ke endpoint URL Asli)

Sub-routes publik:
  /dimas-clarissa-030326/memories     → Galeri foto tamu (real-time SSE)
  /dimas-clarissa-030326/sharemoment  → Upload foto tamu
  /[slug]/receptionist               → Scanner QR tamu (PIN-protected, Custom Domain & Canonical)
  /s/[subdomain]/receptionist         → Scanner QR tamu via subdomain (PIN-protected)
                                        (dibuka dari host subdomain-nya sendiri, bentuk /s/[subdomain]/... dialihkan ke /receptionist, /memories, /sharemoment di host yang sama)

Pre-Flight Checklist & Smart Audit (/dashboard/settings):
  - Evaluasi sekuensial 12 komponen data sebelum rilis resmi (termasuk verifikasi seluruh slot unggahan visual & foto kedua mempelai).
  - Zero Data Bolong: Seksi bersakelar aktif wajib memiliki data lengkap; seksi yang dinonaktifkan berstatus "Nonaktif (Dilewati)" dan otomatis lolos.
  - Verifikasi Slot Upload: Menjamin tidak ada foto model atau latar demo bawaan tema yang tertinggal karena kelupaan unggah.
  - Runtime Auto-Pruning: Seksi yang dimatikan otomatis dihilangkan dari DOM dan navigasi dock bawah / tombol floating audio disembunyikan tanpa meninggalkan tombol statis kosong.
  - Gatekeeper 6 URL: Tombol "Rilis Undangan Resmi" terkunci hingga ke-6 instrumen URL (Pintu Utama, Subdomain, Tamu, Resepsionis, Galeri Kenangan /memories, dan Form Kamera /sharemoment) terkonfirmasi dengan dukungan DRAFT preview (`?preview=<token>`: token HMAC 6 jam yang diterbitkan untuk pemilik/admin, atau `?preview=true` dengan sesi pemilik/admin; tanpa itu draf tetap 403).
```

---

## Paket & Tema (All-Access 81 Tema Master Fisik Lintas 3 Mode + Diferensiasi Kapabilitas)

> **All-Access Themes Model:** Seluruh **81 tema master fisik** aktif (`34 WEDDING`, `37 PERSONAL`, `10 EVENT` — masing-masing bergaya Minimalist, Modern, maupun Traditional) **bebas dipilih di semua paket**, terisolasi ketat sesuai mode acara undangan. Setiap tema memiliki palet warna dan identitas visualnya sendiri yang sudah dikurasi oleh desainer (*Theme-Locked Palette* — tidak diubah oleh klien). Diferensiasi paket difokuskan murni pada kapasitas tamu, fitur sistem (QR check-in / custom domain), plafon kuota kamera disposable kenangan tamu, dan masa retensi.

| Paket | Kapasitas & Fitur Utama | Plafon Kamera Disposable (Admin Setting) | Pilihan Tema |
|:--|:--|:--|:--|
| **Draf Gratis (Trial)** | Eksplorasi Studio Editor ber-watermark sebelum bayar (maks. 1/akun ditegakkan *partial unique index* + *advisory lock*, buku tamu/PIN/subdomain terkunci hingga paket aktif, konversi otomatis saat lunas). Masa retensi (`retention_free_draft_days`, bawaan `14` hari), batas foto (`free_draft_max_photos`, bawaan `3` foto), & retensi akun *leads* kosong (`retention_leads_days`, bawaan `90` hari) **100% dinamis via Admin Settings** | Nonaktif (aktif setelah lunas) | **Bebas Semua Tema** sesuai Mode Acara |
| **Serenade** *(TIER_1)* | Daftar Tamu & Link WhatsApp Tanpa Batas, Subdomain Platform, RSVP & Ucapan Realtime, Musik Latar Bebas, Retensi galeri sesuai Admin Setting (bawaan 30 hari) | Kamera Tamu: **Nonaktif** *(Dapat diaktifkan via Admin)* | **Bebas Semua Tema** sesuai Mode Acara *(Minimalist, Modern, Traditional)* |
| **Symphony** *(TIER_2)* | Seluruh Fitur Serenade + **Sistem Resepsionis QR Check-In & PIN Staf Panitia**, Retensi galeri sesuai Admin Setting (bawaan 30 hari) | Total Kuota: **250 Foto Acara** *(Pengantin bebas atur roll per tamu)* | **Bebas Semua Tema** sesuai Mode Acara *(Minimalist, Modern, Traditional)* |
| **Eternity** *(TIER_3)* | Seluruh Fitur Symphony + **Hak Integrasi Custom Domain**, Dashboard Monitoring Momen Tamu, Retensi galeri sesuai Admin Setting (bawaan 30 hari) | Total Kuota: **1.000 Foto Acara** *(Pengantin bebas atur roll per tamu)* | **Bebas Semua Tema** sesuai Mode Acara *(Minimalist, Modern, Traditional)* |

> Seluruh nama tier, harga, subjudul pengantar paket di homepage (`pricing_subtitle`), butir-butir fitur (`features_tier1`, `features_tier2`, `features_tier3`), serta add-on top-up foto (+100 Foto - Rp35.000) dan perpanjangan (+30 Hari - Rp50.000) dapat diatur mandiri oleh Administrator di Admin Portal → tab Paket & Harga secara dinamis tanpa perlu deploy ulang.

### Standar Arsitektur Template Undangan
- **Cover Gate & Smart Mobile Fullscreen:** Tombol buka undangan (`data-lux-field="customLabels.openBtn"`) wajib memiliki teks fisik default `"Buka Undangan"` dan didukung fallback engine agar tidak pernah kosong/transparan. Saat tombol diklik, sistem mengeksekusi `requestSmartFullscreen()` di 30 dari 39 tema dan `starter-blueprint.html` (pengecualian: `docs/SYSTEM_ARCHITECTURE.md` bagian 26) untuk memicu Fullscreen API atau auto-hide address bar mobile via `window.scrollTo(0, 1)`.
- **Tema Tradisional Toraja (`toraja`):** Tema etnik ke-7 (tema master ke-17) yang mengangkat warisan budaya Toraja dengan ornamen asli (*Pa'barre Allo*, border bergerak *Pa'kadang Pao Seamless*, siluet ganda *Rumah Tongkonan Perspektif*, *Mandala Toraja*), bingkai foto *Arch Frame* adaptif di seksi Home dengan conditional fallback, kanvas scrim 70% seragam untuk keterbacaan teks maksimal, aset demo resmi 9 slot media penuh (`public/demo/toraja/`), tipografi berketerbacaan tinggi (*Cinzel*, *Great Vibes*, *Plus Jakarta Sans*), narasi adat puitis (*Misa' kada dipotuo, pantan kada dipomate* dan *Kurresumanga'*), serta palet dinamis Merah Tua Toraja & Emas (`#750b0a` / `#f1d17e`).
- **Tema Tradisional Bugis (`bugis`):** Tema etnik ke-8 (tema master ke-18) yang mengangkat kemegahan tradisi bangsawan Bugis Saoraja dengan Gerbang Walasuji Bambu Megah 85% (`vapillion-bamboo2.webp`), framing foto mempelai dinamis, selempang sutra Bugis (`sabbe.webp`) penutup batas bawah foto di balik tiang bambu, mahkota rumbai Bugis Atas (`bugis-atas.webp`), 4 sudut bunga emas presisi flush (`flower-tl/tr/bl/br.webp`), border horizontal emas bawah (`frame-bottom.webp`), tekstur marun sakral (`bg-maroon.webp`), narasi luhur *"Sipakatau, sipakalebbi, sipakainge"*, serta palet Bugis Royal Maroon & Gold (`#5a0b10` / `#dfb76c`).
- **Tema Tradisional Makassar (`makassar`):** Tema etnik ke-9 (tema master ke-19) yang mengangkat filosofi kehormatan dan kemaritiman agung Makassar dengan lambang Kapal Phinisi (`kapal-phinisi.webp`), bingkai border Makassar (`frame-makassar-top.webp`, `frame-makassar-bottom.webp`), tekstur navy agung (`bg-makassar.webp`), narasi *"Siri' na Pacce"* dan *"Bajiki passiriki, sombere' na malabbiri"*, seksi hero `#home` 100vh dinamis bebas terpotong, modul countdown kontekstual pada seksi acara `#events`, perapatan jarak proporsional petuah adat (`.sec-quote`) & profil mempelai (`.sec-couple`), serta palet Makassar Phinisi Navy & Gold (`#0a192f` / `#dfb76c`).
- **Tema Tradisional Toraja Rantepao (`rantepao`):** Tema etnik ke-10 (tema master ke-20) yang mengangkat kemegahan kultural adat Toraja Rantepao berbalut Crimson Marun & Kilau Emas Bambu, integrasi 9 slot media lengkap (`LANDING_COVER`, `LANDING_COVER_DESKTOP`, `HOME_PHOTO`, `DESKTOP_SIDEBAR`, `GLOBAL_FIXED_BG`, `GROOM_PHOTO`, `BRIDE_PHOTO`, `GALLERY`, `CLOSING_COVER`), ornamen ukiran Passura' & Rumah Tongkonan, narasi agung *"Misa' kada dipotuo, pantan kada dipomate"*, serta palet Toraja Crimson Marun & Gold (`#6b1414` / `#d4af37`).
- **Tema Tradisional Toraja Makale (`makale`):** Tema etnik ke-11 (tema master ke-21) yang mengangkat keagungan adat Tana Toraja Makale berbalut Royal Earth Crimson & Kilau Emas Tongkonan, integrasi 9 slot media lengkap (`LANDING_COVER`, `LANDING_COVER_DESKTOP`, `HOME_PHOTO`, `DESKTOP_SIDEBAR`, `GLOBAL_FIXED_BG`, `GROOM_PHOTO`, `BRIDE_PHOTO`, `GALLERY`, `CLOSING_COVER`), ornamen ukiran Passura' & Buntu Burake, petuah leluhur *"Misa' kada dipotuo, pantan kada dipomate"*, serta palet Toraja Crimson Marun & Gold (`#750b0a` / `#f1d17e`).
- **Dukungan Video Loop Sinematik (Seamless Crossfade):** Mendukung video background loop pada `LANDING_COVER` (Cover HP portrait 9:16), `LANDING_COVER_DESKTOP` (Cover desktop landscape 16:9 fullscreen), `DESKTOP_SIDEBAR` (Hero layar lebar), dan `GLOBAL_FIXED_BG` (Latar kartu). Sistem otomatis memotong klip maksimal 20 detik, menerapkan filter *seamless crossfade loop* (0.6s–1.2s) agar sambungan loop tak kasat mata tanpa jump cut, membuang audio track (`-an`) untuk kepatuhan autoplay instan di mobile, mengunci frame rate ke 30 fps, serta menyuntikkan tag HTML `<video class="..." autoplay loop muted playsinline webkit-playsinline>` dengan overlay gradasi kontras.
- **Arsitektur Dual Cover Responsif (Mobile 9:16 vs Desktop 16:9 Fullscreen Override):** Mendukung pemisahan cover pembuka independen antara layar ponsel (`LANDING_COVER`, Portrait 9:16) dan layar komputer (`LANDING_COVER_DESKTOP`, Landscape 16:9). Jika slot desktop tidak diisi, sistem otomatis menerapkan *graceful fallback* ke cover mobile. Pada tema dengan layout panel-terbatas (seperti Badrika, Candani, Mayang, Solaria, Lumina, Chronicle) yang membatasi kartu ke 460px, injeksi `@media (min-width: 900px)` secara cerdas mengubah cover menjadi fullscreen fixed 100vw/100vh di seluruh layar desktop tanpa mengganggu kartu undangan 460px di dalamnya.
- **Latar Belakang Seksi Home Mandiri (`HOME_PHOTO` & `homePhotoCssUrl`):** Slot foto halaman utama terinjeksi mandiri ke Seksi 1 (`.slide-opening#home` / `.fixed-bg-layer`) dengan scrim gradient pelindung teks. Jika kosong, seksi Home mempertahankan kanvas transparan murni (`homePhotoCssUrl = ""`) tanpa dipaksa melakukan fallback ke tekstur/gambar demo latar belakang (`background.webp`). Saat klien mengunggah foto home, foto mereka langsung tampil sebagai latar belakang seksi pembuka secara presisi.
- **Zero-Fake Fallback & Infinite Seamless Flow (Anti-Garis Potong):** Jika klien tidak mengunggah foto background global (`GLOBAL_FIXED_BG`), engine meneruskan string kosong (`""`) alih-alih memaksa aset demo. Kanvas latar belakang murni mengekspos warna dasar palet tema (`body { background: var(--bg-dark); }` / `--bg-light`) dan gradasi perlindungan kontras bawaan. Seluruh seksi aliran konten (`.slide-opening`, `.sec-flow`) terbebas dari garis pembatas pemotong layar (`border-bottom: none;`) dan panel gulir (`.main-scroll-panel`) 100% transparan, menciptakan transisi visual antar-seksi yang menyambung mulus sebagai satu kanvas utuh tanpa jahitan.
- **Tipografi Budaya Otentik Aksara Lontara (Tema La Galigo):** Terintegrasi langsung dengan berkas font fisik `public/fonts/Lontara.ttf` via `@font-face` lokal, menyematkan aksen tipografi aksara Bugis geometris (*Sulapa Eppa'*) pada frasa sakral adat (*Salama'* di Cover/Hero/Footer, *Botti'* di Seksi Mempelai, serta petuah luhur pernikahan Bugis *Sipakatau, Sipakalebbi, Sipakainge* di kartu doa pembuka). Teks Lontara berpadu harmonis dengan teks Latin sehingga nilai estetika budaya terangkat tanpa mengurangi kemudahan baca bagi para tamu.
- **Arsitektur Desktop Split 460px (Golden Ratio Standard):** Pada layar desktop/layar lebar (≥ 1024px atau ≥ 900px), seluruh 81 tema fisik dan 3 starter blueprint menerapkan pembagian rasio presisi: sidebar kiri dinamis mengisi ruang panggung sisa (`width: calc(100% - 460px)`), sedangkan panel undangan utama dikunci tepat pada lebar mobile flagship ideal **460px** (`width: 460px; margin-left: calc(100% - 460px)`). Lapisan latar belakang (`.fixed-bg-layer`) dan video background berposisi fokus pada kolom undangan 460px di desktop (tidak tumpah 100vw ke belakang sidebar), dan otomatis 100% fullscreen di perangkat mobile. Navigasi floating dock bawah secara matematis dipusatkan di `left: calc(100% - 230px)`. **Sampul di desktop:** tanpa cover landscape (`LANDING_COVER_DESKTOP`) unggahan klien, sampul tema split tampil di kolom 460 px sehingga foto portrait tidak terpotong (`renderTemplate` menyisipkan `#lux-cover-desktop-split` bila master memuat `calc(100% - 460px)`); dengan cover landscape, sampul layar penuh. Tema baru per mode dikompilasi dari 3 blueprint mandiri (`themes/_blueprints/wedding/starter-blueprint.html`, `themes/_blueprints/personal/starter-blueprint-personal.html`, dan `themes/_blueprints/event/starter-blueprint-event.html`).
- **Tipografi Anti-Overflow Split Desktop (Mobile-Emulation Scale):** Karena unit CSS `vw` mengevaluasi layar monitor utuh (1440–1920px), seluruh judul seksi `.sec-main-title, .sec-heading` pada mode split kanan dibatasi ketat dengan `clamp(1.75rem, 2.1rem, 2.3rem) !important;` serta proteksi `overflow-wrap: break-word !important; word-break: break-word !important;`. Padding seksi desktop dinormalisasi ke `1.8rem` (memberikan lebar efektif konten ~404px). Proteksi `overflow-wrap: break-word` terpasang di 32 dari 39 tema, serta di template developer `starter-blueprint.html` (tersedia untuk diunduh di `/downloads/starter-blueprint.html`) yang kini dilengkapi Seksi Pembuka Opening Hero 100vh `#home` dan `<nav class="bottom-dock">`.
- **Home-Safe Audio FAB Auto-Hide & Blueprint 1:1 Synchronization:** Tombol audio mengambang (`#musicToggle` / `.audio-fab`) disembunyikan secara mutlak (`fab-hidden`) saat berada di seksi pembuka `#home` agar tidak mengotori keindahan tampilan pembuka, dan otomatis muncul menyelaraskan diri dengan `.bottom-dock` saat tamu scroll melintasi batas seksi pembuka. Seluruh berkas cetak biru sistem ([`themes/_blueprints/wedding/starter-blueprint.html`](themes/_blueprints/wedding/starter-blueprint.html) dan [`public/downloads/starter-blueprint.html`](public/downloads/starter-blueprint.html)) dijaga 100% sinkron secara identik (*zero-drift*), lengkap dengan kustomisasi seleksi kursor `::selection` berbasis token palet aktif.
- **Standarisasi Universal Token Dinamis & Panduan Master Blueprint (`themes/_blueprints/wedding/BLUEPRINT_GUIDE.md`):** Saat katalog masih berisi 39 berkas tema, seluruhnya diverifikasi bebas dari teks statis/hardcode kultural (`﷽`, `WALIMATUL 'URS`, dll.). Dilengkapi token dinamis universal `{{openingGreeting}}`, `{{coverBadge}}`, `{{quoteSectionEyebrow}}`, `{{quoteSectionTitle}}`, serta dukungan penghapusan bersih string kosong (`""`). Panduan teknis lengkap bagi Theme Builder tersedia di [`themes/_blueprints/wedding/BLUEPRINT_GUIDE.md`](themes/_blueprints/wedding/BLUEPRINT_GUIDE.md).
- **Standarisasi 5-Layer Master Stacking Hierarchy (Pemisahan Kanvas & Anti-Blackout Scrim):** Menerapkan pembagian layer absolut pada seluruh master template: Lapisan 1 (`body` palet warna), Lapisan 2 (`.fixed-bg-layer` gambar/video murni), Lapisan 3 (`.scrim-canvas` gradien transparan pelindung teks 15%–45%), Lapisan 4 (`.layout-wrapper` konten undangan), dan Lapisan 5 (`#coverScreen` pembuka). Menghilangkan tabrakan opacity dan menjamin ilustrasi arsitektur tema tetap terlihat anggun.
- **Arsitektur Musik Latar Bawaan Tema (Theme Default Music & Smart Inheritance):** Setiap tema memiliki musik latar default resmi berdasarkan budayanya (`/music/bermuara.mp3` untuk traditional, `/music/canon-in-d.ogg` untuk modern & minimalist). Admin dapat mengelola lagu bawaan tema di Tab Themes -> Studio (`audioUrl`). Saat klien membuat undangan baru via `/api/client/invitations/create`, lagu ini otomatis terwariskan ke data undangan klien tanpa perlu pengaturan manual.
- **Adaptive Full-Height Closing Section (`100vh`) & Flush Alignment:** Seksi outro (`.site-footer` / `.closing-sec`) berukuran layar penuh `100vh` dengan penataan *flush* ke dasar layar (bebas celah/gap 90px–110px) dan adaptif terhadap unggahan foto penutup (`CLOSING_COVER`):
  - *Mode Kanvas Kosong (Default):* Latar murni transparan (`background: transparent;`) tanpa balok warna solid/hex mati, sehingga kanvas global (`body` dan `.fixed-bg-layer`) dan token palet tema (`--bg-dark`) tembus alami tanpa gambar dummy; teks ucapan terima kasih dan nama mempelai berposisi vertikal & horizontal tepat di tengah layar (`justify-content: center;`).
  - *Mode Foto Penutup:* Foto latar disuntikkan via `style="{{closingBgStyle}}"` berlayar penuh dengan overlay scrim gradasi (`.has-closing-photo::before`); teks ucapan bergeser elegan ke bagian bawah layar (`justify-content: flex-end;`).
- **Clean Embedded Live Visual Editor & Sinkronisasi Dua Arah Dual-View:** Kanvas pratinjau di dalam dasbor studio 100% steril bebas dari floating dock yang menutupi ornamen/logo sampul. Kontrol aksi *"Buka Amplop"* dan tombol *"Muat Ulang"* diposisikan secara elegan di toolbar atas dasbor. Mode Dual-View (Ponsel & Komputer Layar Lebar) dilengkapi sinkronisasi dua arah real-time:
  - *Two-Way Scroll Sync:* Menggulir pratinjau ponsel secara proporsional menggerakkan pratinjau desktop (dan sebaliknya) dengan anti-echo guard dan normalisasi container multi-tema.
  - *Form Input -> Dual Preview Keystroke Relay:* Pengetikan data di form dasbor (nama mempelai, kutipan, acara, cerita, rekening, label UI) langsung terproyeksi instan ke kedua iframe pratinjau tanpa perlu menyimpan atau memuat ulang browser.
  - *Universal Envelope Open Sync:* Menekan tombol buka amplop di salah satu iframe atau toolbar membuka sampul kedua layar secara serentak di semua tema fisik (termasuk split-desktop themes).
  - *Persistent DOM Mounting:* Berpindah antara tab *Form Data* dan *Live Editor* berlangsung seketika tanpa reload, mempertahankan posisi scroll, status amplop, dan state editan sementara.
- **Palet Warna Dikurasi Per Tema (Theme-Locked Palette):** Setiap tema memiliki identitas palet warnanya sendiri yang dikurasi langsung di dalam file master HTML/CSS tema. Warna tidak dapat diubah oleh klien — ini menjaga keaslian karakter visual setiap tema. Token CSS dinamis (`--primary`, `--accent`, `--bg-light`, `--bg-dark`, `color-mix(...)`) diinjeksi dari blueprint tema pada saat render, bukan dari pilihan klien. Seluruh tema dilengkapi Smart Outro Auto-Hide pada floating dock dan kontrol musik saat mencapai dasar halaman untuk estetika 100vh yang bersih.
- **Showroom Katalog Demo Ringan (`/demo`) & Unified Dual-Device Showcase:** Mengusung konsep *editorial magazine*, katalog tema menyajikan representasi simultan dual-device (tablet landscape dan smartphone portrait realistis) yang harmonis tanpa lag dan tanpa tag `<iframe>` berat. Dilengkapi URL bar dinamis yang mendeteksi hostname klien secara otomatis (`window.location.hostname`), *precision-scoped hover overlay* yang terkungkung rapi di layar tablet, serta eliminasi card border kaku untuk estetika SaaS luxury.
- **Dynamic Asset Route Handler & RFC 9111 ETag Revalidation (`/demo/[theme]/[file]`):** Mengatasi limitasi Next.js Standalone yang hanya melayani aset statis `public/` saat build-time. Route handler menyajikan file thumbnail, gambar, dan audio baru secara instan dengan proteksi path traversal, ETag berbasis mtime/size, dan header `Cache-Control: public, max-age=0, s-maxage=604800, must-revalidate`. Mengeliminasi kebutuhan query string `?v=` dengan memaksa revalidasi kondisional di sisi browser (`304 Not Modified`) sambil mempertahankan cache 7 hari di Edge CDN Cloudflare. Berkas HTML kompilasi demo (`public/demo/*/index.html`) diperlakukan sebagai runtime cache murni yang diabaikan dari Git (`.gitignore`) dan dipra-kompilasi secara mandiri saat deployment (`./deploy.sh`) atau *on-the-fly* pada kunjungan pertama.
- **Proteksi Anti-Download, Fluid Layout & Clean Lightbox Navigation Galeri Kenangan (`/memories`):** Halaman kenangan tamu dirancang *View-Only* dengan proteksi browser bawaan (blokir klik kanan `contextmenu`, pencegahan menu pop-up tahan layar `touch-callout: none`, serta blokir drag-and-drop). Tampilan menggunakan format fluid edge-to-edge `max-w-[1920px]` (2-7 kolom) yang responsif di seluruh ukuran layar dari mobile hingga desktop, dilengkapi modal preview bersih tanpa ikon panah mengambang yang mendukung tombol keyboard panah (desktop) dan touch swipe (mobile), serta real-time SSE stream terintegrasi.
- **Kamera Disposable Tamu Fleksibel, Anti-Hangus & Boundary Clamping:**
  - *Jatah Roll Bebas & Estimasi Kapasitas:* Pengantin bebas menentukan jatah roll per tamu (1 - 30 Roll/Tamu) dari Studio Editor maupun langsung dari kartu dasbor Galeri Kenangan via modal *Atur Roll Tamu*, lengkap dengan estimasi partisipasi aktif `~Floor(Sisa_Pool / Jatah_Roll) Tamu`. Jatah ini berlaku di setiap sesi kamera (tamu mendapat roll baru di sesi berikutnya), dan sesi yang mulai paling akhir otomatis memakai semua sisa foto acara.
  - *Invarian Anti-Hangus (Non-Pre-Reservation):* Setiap foto diunggah seketika per jepretan (*real-time snapshot upload*) tanpa mengunci kuota pool di muka. Tamu yang menyelesaikan sesi tanpa menghabiskan seluruh jatah roll tidak akan menghanguskan kuota pool; sisa roll otomatis kembali utuh ke pool acara.
  - *Boundary Clamping Tamu Terakhir:* Ketika sisa kuota di pool lebih sedikit daripada jatah roll (misal sisa 8 foto dengan setting 15 roll), sistem secara otomatis menyesuaikan batas roll tamu tersebut (`effectiveShotsQuota = Math.min(configuredShotsQuota, remainingPool)`) sehingga sisa pool terisi bersih hingga 100% tanpa error HTTP 403.
  - *Kompresi ulang di server:* `/api/public/memories/upload` menolak berkas di atas `max_guest_memory_upload_mb` (Admin Settings, bawaan 5 MB, rentang 1–10) lalu menulis ulang setiap foto yang lolos menjadi JPEG sisi terpanjang maks. 1440 px tanpa EXIF/GPS (`lib/guestMemoryImage.ts`), karena kompresi browser bisa dilewati dengan memanggil API langsung.
  - *Unified Addon Modal Konsisten:* Seluruh pembelian add-on kuota foto, perpanjangan masa galeri, dan upgrade paket mengadopsi palet elegan **Warm Editorial Ivory & Royal Amber Gold** (`bg-white`, `border-stone-200`, `bg-amber-800`), selaras dengan identitas visual Luxenary.
- **Pemisahan Terstruktur 4 Kolom Orang Tua (Discrete Parents Architecture) & Murni String Bebas:** Formulir profil klien dan demo studio memisahkan input nama Ayah dan Ibu secara diskret (`groomFather`, `groomMother`, `brideFather`, `brideMother`). Theme Engine secara otomatis mendeteksi awalan `{{firstParentPrefix}}` / `{{secondParentPrefix}}` ("Putra dari" untuk Groom, "Putri dari" untuk Bride) serta menyuplai token discrete `{{firstFather}}` dan `{{firstMother}}` secara bersih murni sebagai *raw string* tanpa paksaan sapaan Bpk/Ibu, sehingga klien bebas mencantumkan gelar akademik/adat, sapaan penghormatan, atau status almarhum/almarhumah (`Alm.`, `Almh.`), sekaligus mengeliminasi duplikasi label, membuang simbol `&` yang tidak diinginkan pada tata letak vertikal, dan mencegah kata menggantung (*orphan words*) pada tipografi kartu profil (`text-wrap: balance`/`pretty` baru terpasang di 1 dari 39 tema).
- **Homepage Hero Mockup, Rasio Presisi Showcase (1:2 & 16:10) & Standarisasi Aset Visual (< 200 KB WebP):** Menyelaraskan 3 mockup ponsel iPhone 16 Pro pada landing page menjadi full-bleed screenshot murni berlayar penuh (`object-fit: cover; object-position: center top;`), terbebas dari bingkai kubah kaku (`.hero-inv-arch-box`), lapisan kartu overlay (`.hero-comp-card`), scrim gelap, maupun duplikasi teks dengan penamaan independen `hero_mockup_1.webp`, `hero_mockup_2.webp`, dan `hero_mockup_3.webp`. Standarisasi rasio presisi mockup showroom ditetapkan menjadi **1 : 2** untuk Mobile (HP: 400×800 px / 800×1600 px) dan **16 : 10** untuk Desktop (Laptop: 1280×800 px / 2560×1600 px). Seluruh aset visual dikompresi ke format WebP dengan batas Retina 2048px dan penajaman unsharp mask (`sharp.sharpen()`) dengan bobot 100% di bawah 200 KB untuk menjamin skor LCP Google Core Web Vitals < 2.5s.
- **Invarian Pembersihan Total Hapus Klien (File Cleanup Invariant):** Saat admin menghapus akun klien (`DELETE /api/admin/users`), sistem secara otomatis menjalankan pembersihan komprehensif yang menjamin zero-disk-waste dan zero-orphaned-files: menghapus file canonical publikasi (`public/published/ids/[id].html`), piring undangan di tabel `invitation_drafts` ikut terhapus (FK cascade), menghapus seluruh objek media dan foto kenangan tamu dari Cloudflare R2 (`deleteFile`), serta menghapus direktori media fisik klien (`public/uploads/invitations/[id]/` dan `public/uploads/guest-memories/[id]/`) secara rekursif. Portofolio statis yang sudah dipublish tetap aman karena menggunakan klon aset mandiri.
- **Sinkronisasi Isolasi Storage & Unduh ZIP Memori Tamu (`guest-memories/`):** Direktori penyimpanan foto candid tamu diisolasi khusus ke `guest-memories/{invitationId}/` (Cloudflare R2 & lokal), terpisah dari foto resmi mempelai guna mendukung siklus auto-delete 60 hari. Fungsi pembuatan arsip ZIP (`lib/storage.ts: streamMemoriesToZip`) dan pembersihan berkala (`/api/cron/cleanup`) disinkronkan menunjuk ke prefix tersebut dengan fallback otomatis ke folder legacy.
- **Anti-Banding Smooth Gradient Hero Landing Page (`app/landing.css`):** Mengeliminasi gradasi bergaris (*color banding*) pada background landing page desktop dengan menerapkan transisi multi-stop bertingkat tinggi (*high-precision stops*) dan radial vignette halus sehingga gradasi hitam-ke-transparan terlihat mulus dan sinematik pada layar monitor sRGB/DCI-P3.
- **Standarisasi Ergonomi & Dimensi Mobile UI-UX (Golden Mobile Standard):** Mengadopsi `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">` di seluruh tema master untuk menjamin kepatuhan aksesibilitas WCAG 1.4.4 (pinch-to-zoom aktif) dan transmisi variabel `env(safe-area-inset-*)`. Menstandarisasi `font-size: 16px` pada formulir input RSVP/ucapan guna mencegah auto-zoom liar pada Safari iOS, menerapkan safe-area insets pada floating dock (`bottom: calc(18px + env(safe-area-inset-bottom))`) dan tombol audio (`top: calc(18px + env(safe-area-inset-top))`), memastikan target sentuhan menu $\ge 44\times 44\text{px}$ (Apple HIG), serta mengoptimalkan masonry galeri modal mobile menjadi 2 kolom responsif.
- **Pengerasan Keamanan Konkurensi & Anti-Race Condition Multi-Proses:** Menutup celah konkurensi pada lingkungan PM2 cluster multi-proses melalui integrasi *PostgreSQL Advisory Transaction Locks* (`pg_advisory_xact_lock`) pada mutasi buku tamu RSVP dan upload foto kenangan tamu (menjamin kuota foto dan batas pax katering tidak bocor saat ribuan tamu mengakses serentak), *Atomic Compare-and-Swap* (`updateMany`) pada sistem pemindaian QR resepsionis (mencegah souvenir ganda saat dipindai bersamaan oleh 2 tablet), serta fungsi ekstraksi IP terpercaya (`getClientIp`) untuk mencegah manipulasi rate limiter via `X-Forwarded-For`.
- **Standarisasi Universal Fallback Background & Invarian Zero-Copy (`/assets/ornaments/background/`):** Pustaka latar belakang master berlokasi terpusat di `public/assets/ornaments/background/`. Dilarang keras menyalin berkas fallback ke direktori demo (`public/demo/*/`) atau direktori unggahan klien (`public/uploads/*/`). Master stylesheet tema memanggil langsung URL publik absolut `/assets/ornaments/background/<nama-file>` dengan visibilitas penuh (`opacity: 1; filter: none;`) dan kanvas scrim transparan (`background: transparent;`). Ketika media latar global tidak diunggah klien, engine mempertahankan kanvas fallback master yang jernih tanpa layar putih pudar atau overlay pekat yang merusak kontras.
- **Standarisasi Kelengkapan Seksi Layout & Peran Peserta Dinamis (81 Master Tema Lintas 3 Mode):** Seluruh **81 tema master fisik** (`34` `wedding`, `37` `personal`, `10` `event`) menjamin kelengkapan alur tata letak terpadu sesuai mode acaranya: Seksi Pembuka Opening Hero (`#home` dengan frame foto adaptif `{{homePhotoUrl}}` dan tanggal), Profil Peserta (`#couple` dengan token dinamis `firstRoleLabel`/`secondRoleLabel`, `firstDisplayName`/`secondDisplayName`, dan discrete parents untuk `WEDDING`/`PERSONAL`; non-personal murni untuk `EVENT`), Agenda Acara (`#events`), Galeri Momen (`#gallery` / `#moments`), Kisah/Profil Acara (`#story`), Tanda Kasih Digital & Gift Registry (`#gift`), Konfirmasi Kehadiran & Doa (`#rsvp` / `#wishes` terikat ke container live feed universal), serta Seksi Penutup Layar Penuh (`footer` / `.site-footer` 100vh).
- **Arsitektur Profil Pasangan Gender-Adaptif & Anti-Desinkronisasi Switch (`#couple`):** Engine memancarkan token `firstGender` (`"groom"` / `"bride"`), `secondGender` (`"bride"` / `"groom"`), `firstPhotoUrl`, `secondPhotoUrl`, dan flag `isGroomFirst`/`isBrideFirst`. Seluruh kartu profil di seksi `#couple` mengadopsi class dinamis `couple-{{firstGender}}` dan `couple-{{secondGender}}`, memastikan ornamen fisik adat (seperti Badik Pria vs Dedaunan Wanita) dan foto personal berpindah posisi secara presisi tanpa risiko tertukar saat opsi *Mempelai Wanita Pertama* (`BRIDE_FIRST`) diaktifkan.
- **Resolusi Miss-Colour Tombol Peta & Konsistensi Kedalaman Kartu (`public/css/modules.css`):** Mengeliminasi circular reference CSS `background: currentColor; color: var(--bg-dark);` pada selektor global `.btn-map-outline:hover` yang sebelumnya menyebabkan black-on-black text disappearance saat hover. Seluruh kartu seksi acara (`.event-card`), amplop digital (`.gift-card`), form reservasi (`.rsvp-form-box`), dan ucapan (`.wish-item`) distandarisasi menggunakan translucent glassmorphism dengan dynamic tokens `color-mix(in srgb, var(--theme-card) 65%, transparent)` dan `backdrop-filter: blur(14px)`.

---

## Tech Stack

| Komponen | Teknologi |
|:--|:--|
| **Framework** | Next.js 16.4.6 (App Router, Request Proxy `proxy.ts`) |
| **Bahasa** | TypeScript 5 |
| **Styling** | Tailwind CSS v4 + Vanilla CSS |
| **Database** | PostgreSQL via Prisma (`@prisma/client` 7.9.1, CLI `prisma` 7.10.0) dan `pg` |
| **Auth** | NextAuth.js v5 — Email + Kata Sandi + OTP 6-digit SMTP (Klien) & Credential Admin |
| **Media Storage** | Cloudflare R2 (prod) + Local disk VPS (draft/dev) via `lib/storage.ts` (penamaan slot deterministik & clean overwrite) |
| **Image Processing** | `sharp` — WebP, resize, compress |
| **Video Processing** | `FFmpeg` — H.264, auto-trim 20s, no audio loop, 30fps cap, +faststart streaming (bila ffmpeg gagal atau tidak ada, unggahan video dan audio non-MP3 ditolak dengan HTTP 422 dan tidak disimpan mentah; MP3 asli disimpan tanpa kompresi; `deploy.sh` memperingatkan bila ffmpeg tidak ada atau rusak) |
| **Payment** | Gateway 2-Arah (Midtrans Core API QRIS, fallback Snap) + Transfer Bank Manual dengan transmisi profil pembeli lengkap (Nama, Email, WhatsApp/HP, Alamat, Item Branding, & Metadata) |
| **Mailer & Email Engine** | Nodemailer dengan kredensial SMTP dinamis via `admin_settings`, template HTML editorial Warm White Cream & Royal Amber Gold dengan RFC 2046 `multipart/alternative` teks polos (anti-spam deliverability), subjek editorial resmi tanpa kurung siku, peringatan retensi H-3 otomatis via cron, serta Galeri Pratinjau 7 Varian di `/admin/emails` |
| **Cron** | `POST /api/cron/cleanup` — retensi & cleanup otomatis |
| **Manajemen Proses** | PM2 (VPS) |

---

## 4 Kondisi Pembayaran & Transmisi Data Lengkap Gateway (Rich Payload)

Sistem mendukung 4 kondisi transaksi dengan integrasi 2-arah Midtrans yang dilengkapi pembatalan seketika (*two-way cancel*) dan payload lengkap:
1. **Registrasi Paket Awal (`NEW`):** Aktivasi paket baru (`TIER_1` / `TIER_2` / `TIER_3`). Setelah lunas, klien langsung diarahkan ke `/dashboard/setup`.
2. **Upgrade Layanan (`UPGRADE`):** Klien menaikkan tier paket (misal `TIER_1` ke `TIER_2` / `TIER_3`) dengan selisih harga dinamis yang bersumber dari konfigurasi database (`AdminSetting`), disajikan via modal Obsidian Gold Luxury. Tier induk diperbarui seketika.
3. **2 Add-On Layanan Tambahan Murni:**
   - **Perpanjangan Masa Aktif (`GALLERY_EXTENSION`):** Menambah masa aktif website undangan, tautan subdomain, dan penyimpanan galeri foto momen tamu (+30 hari perpanjangan) serta membuka kunci upload.
   - **Top-Up Kuota Foto Momen (`MEMORIES_TOPUP`):** Menambah plafon kapasitas foto candid tamu di album kenangan (kelipatan 100 foto).
   *(Catatan: Custom domain merupakan fitur inklusif bawaan paket Eternity tanpa biaya jasa add-on).*
4. **Checkout Terpadu Multi-Layanan (`Unified Add-on & Upgrade Hub`):** Klien dapat menggabungkan upgrade tier paket, perpanjangan galeri multi-bulan, dan top-up kuota foto tamu ke dalam **1 checkout / 1 invoice tunggal** (`itemsJson`), dengan pemenuhan atomik berurutan (`applyBundleFulfillment`).

**Data Lengkap yang Ditransmisikan ke Payment Gateway:**
- **Profil Klien (`customer_details` Midtrans):** `first_name`, `last_name`, email akun, dan `phone` (digit dan `+` saja, maks. 19 karakter; bila klien tidak punya nomor, dipakai nomor dukungan platform).
- **Alamat:** Alamat penagihan & pengiriman digital terstandarisasi ISO `IDN`.
- **Rincian Item & Branding:** Nama item spesifik, brand platform (`AdminSetting`), kategori layanan, dan biaya layanan admin (`ADMIN_FEE`) terpisah transparan.
- **Metadata Dua Arah:** Nomor invoice, UUID order, tipe pesanan, nama domain kustom, nama kedua mempelai, slug undangan, dan rincian transaksi platform.

---

## Database Models (30 Model & 18 Enum · 47 Migrasi Kronologis)

| Model | Fungsi |
|:--|:--|
| `User` | Akun klien (Email + Kata Sandi + OTP SMTP, role: `CLIENT`/`ADMIN`, `phoneNumber`, `provisionedByPartnerId`; kolom legacy `googleId`/`avatarUrl` sudah di-drop v1.1.0) |
| `Admin` | Akun tim admin (`SUPER_ADMIN`, `ADMIN`, `FINANCE`, `SUPPORT`, `permissions[]`, `sessionVersion`) |
| `AdminAuditLog` | Log audit aktivitas sensitif staf admin (terindeks `(action, createdAt)`, `(adminId, createdAt)`, `createdAt`) |
| `Order` | Invoice pembelian paket & add-on (`NEW`, `UPGRADE`, `GALLERY_EXTENSION`, `MEMORIES_TOPUP`); `fulfilledAt` idempoten, `chargedAmount`, `itemsJson`, `linkedInvitationId` |
| `Invitation` | Inti undangan (`DRAFT`, `PUBLISHED`, `EVENT_FINISHED`, `TAKEN_DOWN`, `ARCHIVED`), `eventType` (`WEDDING`/`PERSONAL`/`EVENT`), `subEvent`, `participantsJson`, `isFreeDraft`, `extraMemoriesQuota`/`extraGalleryDays` (kolom duplikat `liveStreamUrl` sudah di-drop v1.1.0) |
| `InvitationDraft` | Piring HTML draf undangan beku di DB (`eventType: EventType` ketat, cascade ke `Invitation`) |
| `InvitationMedia` | Media per slot (**11 nilai `MediaSlot`**: `LANDING_COVER`, `LANDING_COVER_DESKTOP`, `HOME_PHOTO`, `DESKTOP_SIDEBAR`, `GLOBAL_FIXED_BG`, `GROOM_PHOTO`, `BRIDE_PHOTO`, `PROFILE_PHOTO`, `EVENT_PHOTO`, `GALLERY`, `CLOSING_COVER`) |
| `Guest` | Daftar tamu + nomor kontak `phone`, `waStatus` (`PENDING`/`SENT`), `guestQuota`, `tableNumber`, & `qrToken` |
| `Rsvp` | Konfirmasi kehadiran (`hadir`/`tidak`/`ragu`) & untaian doa ucapan + balasan tuan rumah (`guest` FK `ON DELETE SET NULL`) |
| `InvitationVisit` | Statistik kunjungan per peramban (`visitorId` tanpa IP, CHECK `visit_count >= 1`) |
| `GiftClaim` | Klaim kado fisik Gift Registry anti-duplikasi (CHECK `quantity >= 1`) |
| `GuestMemory` | Foto candid kenangan tamu pasca-acara (disimpan terisolasi di `guest-memories/{invitationId}/`) |
| `Theme` & `ThemeBuilderRevision` | Katalog **81 tema master fisik** (independen tanpa `parentTheme`, `builderSpec`, `masterOverrides`, `mediaSlots`) + riwayat revisi maks. 30 versi |
| `AdminSetting` | Konfigurasi platform dinamis key-value (termasuk `retention_free_draft_days`, `free_draft_max_photos`, `retention_leads_days`, `payment_mode`, SMTP, R2) |
| `MusicPreset` | Pustaka musik sistem dinamis untuk latar undangan |
| `WebhookLog` | Log audit webhook payment Midtrans (idempotency & rekonsiliasi) |
| `Expense`, `RecurringExpense`, `FinancialClosing` | Buku kas operasional OPEX, tagihan berkala, tutup buku bulanan & rekap PPh Final 0,5% |
| `PartnerAffiliate`, `PromoCoupon`, `PromoHold`, `AffiliateCommission` | Mitra Reseller / WO (unique index case-insensitive email `partner_affiliates_email_lower_key`, potongan harga grosir zero-debt khusus tagihan `INV-WO-...` terisolasi 2 arah dari pembelian mandiri klien `INV-LUX-...`/`UPG-...`/`BDL-...`, privasi kuitansi harga grosir khusus Mitra & 1 email aktivasi ke pengantin), kupon promo publik, hold anti-race, & arsip komisi historis |
| `EmailOtpToken` & `ClientActivationToken` | Token OTP 6-digit SMTP ter-hash (CHECK `attempts >= 0`) & tautan aktivasi 48 jam klien mitra (HMAC-SHA256) |
| `RateLimitCounter` | Counter rate limiter atomic lintas worker PM2 berbasis PostgreSQL |
| `RenderVersion` & `SharedFile` | Versi render HTML terbit & indeks berkas bersama terkontrol (CHECK `size_bytes >= 0`) |
| `McpApiKey` | Kunci API Remote MCP Server (`/api/mcp`) per departemen AI (hash SHA-256, 8 scope granular termasuk `marketing:write` & `finance:guard`, status jeda/cabut, kedaluwarsa, CHECK `usage_count >= 0`) |

---

## Struktur Direktori

```
Luxenary-Invite/
├── app/
│   ├── (admin)/admin/         # Portal Admin (tab modular via components/admin/*)
│   ├── (client)/dashboard/    # Dasbor klien (setup, invitation, guests, rsvp, moments, settings)
│   ├── (public)/
│   │   ├── [slug]/            # Canonical invitation route (memories, sharemoment, receptionist, welcome)
│   │   └── s/[subdomain]/     # Sub-routes via subdomain
│   ├── api/                   # 151 REST/SSE/Webhook/MCP route handlers (137 memakai routeError/forwardException)
│   │   ├── admin/             # 68 route (overview, orders, themes, master-editor, theme-builder, settings, finance, marketing, portfolio, monitoring, camera-filters + LUT, card-templates + assets)
│   │   ├── auth/              # 5 route (nextauth, otp/request, register, reset-password, set-password)
│   │   ├── client/            # 30 route (invitations, free-draft, guests, rsvps, upload, memories, card-templates, camera-filters LUT, checkout-bundle, custom-domain)
│   │   ├── partner/           # 13 route (auth OTP/login, dashboard, clients, orders pay/status/proof)
│   │   ├── public/            # 14 route (settings, themes, music, qr, rsvp, memories, promo, resolve-custom-domain, version)
│   │   ├── payments/          # 5 route (checkout, confirm, qris/regenerate, upgrade, status-stream)
│   │   ├── receptionist/      # 4 route (verify-pin, guests, scan [300/min Wi-Fi venue], check-in)
│   │   ├── cron/              # 3 route (POST /api/cron/cleanup, POST /api/cron/backup + alert SUPER_ADMIN, reconcile-payments)
│   │   ├── sse/               # 2 route (memories & welcome TV real-time via PG LISTEN/NOTIFY)
│   │   └── health|orders|webhook|security|files/ # Health probe, invoice, Midtrans webhook, CSP report
│   ├── checkout/ payment/     # Flow kasir & pembayaran (Midtrans QRIS/Snap + transfer manual)
│   ├── demo/ portfolio/       # Showroom 81 tema publik & etalase portofolio terisolasi
│   ├── login/ onboarding/     # Login/Daftar OTP klien & dispatcher onboarding
│   ├── partner/               # Portal Mitra Reseller / WO self-service
│   ├── packages/              # Halaman paket harga & tombol Draf Gratis
│   ├── error.tsx              # React Error Boundary rute aplikasi
│   ├── global-error.tsx       # React Global Error Boundary root
│   ├── not-found.tsx          # Halaman 404 kustom ramah pengguna
│   ├── robots.ts / sitemap.ts # SEO crawler & dynamic XML sitemap
│   └── page.tsx / globals.css / landing.css
├── lib/
│   ├── themeEngine.ts         # ⭐ Facade mesin render tema (70 baris) -> lib/themeEngine/{shared,weddingComposer,modeComposers,memoriesSection,universalSections}.ts
│   ├── renderTemplate.ts      # Injeksi data & runtime -> lib/renderTemplate/{runtimeAssets,clientRuntime}.ts
│   ├── themePaths.ts          # Peta folder tunggal 81 tema lintas 3 mode (wedding/personal/event)
│   ├── themeDefaults.ts       # Kamus narasi budaya & editorial per tema
│   ├── staticPublisher.ts     # ⭐ Bake HTML statis saat Publish (disk + R2)
│   ├── invitationDraft.ts     # Pengelola piring draf DB (invitation_drafts, EventType ketat)
│   ├── lifecycleCleanup.ts    # Cron cleanup terpadu, verifikasi NAS sebelum purge + $transaction
│   ├── lifecycleDates.ts      # Kalkulasi retensi & Free Draft dinamis (retention_free_draft_days)
│   ├── cache.ts               # Cache L1 + invalidasi lintas worker PM2 (PG LISTEN/NOTIFY cache_invalidate)
│   ├── storage.ts             # Upload/delete media (R2 / S3 / Local switch)
│   ├── sharedFiles.ts         # Pengelola file bersama tervalidasi SHARED_ROOTS (0 Turbopack warning)
│   ├── mailer.ts              # ⭐ Nodemailer transaksional, OTP, invoice, & sendCronFailureAlertEmail
│   ├── email-templates.ts     # Builder template email Warm White Cream (7 varian)
│   ├── settings.ts            # Single source of truth admin_settings dari DB
│   ├── domainUtils.ts         # URL builder & resolvePublicAppOrigin() HTTPS tunggal
│   ├── gatewayRegistry.ts & gateways/ # Payment gateway 2-arah Midtrans
│   ├── paymentEvents.ts       # Lazy PG LISTEN/NOTIFY bus pembayaran anti self-echo
│   ├── rateLimit.ts           # Rate limiter PostgreSQL lintas worker PM2 (rateLimitDb)
│   ├── sseEmitter.ts          # SSE emitter real-time (memories, welcome TV, cache_invalidate; satu emitter per proses via globalThis)
│   └── videoOptimizer.ts      # FFmpeg H.264 auto-trim 20s seamless loop
├── themes/
│   ├── _blueprints/           # 3 Blueprint mandiri per mode (wedding, personal, event)
│   ├── wedding/               # 34 tema Pernikahan: minimalist (6), modern (13), traditional (15)
│   ├── personal/              # 37 tema Personal & Keluarga: minimalist (14), modern (14), traditional (9)
│   └── event/                 # 10 tema Acara & Event Umum: minimalist (3), modern (6), traditional (1)
├── components/
│   ├── BrandLogo.tsx
│   ├── client/
│   │   ├── studio/            # Studio Editor modular (Context, Workspace, Modals, Controls, Dresscode, presets + sections/)
│   │   ├── settings/          # PublishLaunchpadSection & TechnicalSettingsSection
│   │   ├── moments/           # presets, MomentsStudioPanels, MomentsModals
│   │   ├── guests/            # GuestPageModals
│   │   └── UnifiedAddonModal.tsx / PrintableQRCardModal.tsx / GuestOpeningSetupModal.tsx / FreeDraftBanner.tsx
│   ├── partner/               # Portal Mitra modular (types, PartnerAuthScreen, PartnerClientTables, PartnerPaymentModal)
│   └── admin/
│       ├── settings/          # Pengaturan modular (types, Finance, Pricing, Integrations, Operational)
│       ├── demoStudio/        # Demo Studio 3-Mode modular (Context, Visual, Profile, Stories, Narratives, Vendors)
│       ├── marketing/         # Marketing modular (types, MarketingTables, MarketingModals)
│       ├── AdminOverviewTab.tsx / AdminThemesTab.tsx / AdminDemoStudioModal.tsx
│       ├── AdminOrdersTab.tsx / AdminClientsTab.tsx / AdminInvitationsTab.tsx / AdminCustomDomainsTab.tsx
│       ├── AdminMonitoringTab.tsx / AdminCashflowTab.tsx / AdminPortfolioTab.tsx / AdminAboutSettings.tsx
│       └── AdminProfileSettings.tsx / AdminTeamManagement.tsx
├── public/
│   ├── published/             # HTML baked (ids/)
│   ├── uploads/               # Media lokal draft (disajikan dinamis via app/uploads/[...path]/route.ts)
│   ├── portfolio/             # HTML portofolio terisolasi + aset lokal WebP
│   ├── demo/                  # Preview tema (runtime cache, gitignored)
│   └── music/fonts/assets/    # Aset statis sistem (termasuk /assets/ornaments/background/)
├── prisma/
│   ├── schema.prisma          # 33 model, 18 enum (0 kolom warisan Google OAuth / duplikat)
│   ├── migrations/            # 55 migrasi kronologis (terakhir: 20261206181500_drop_memories_max_contributors)
│   ├── defaultSettings.ts     # 124 pengaturan bawaan sistem (termasuk Free Draft dinamis)
│   └── seed.ts                # Seeder non-destruktif
├── prisma.config.ts           # Prisma 7 DB URL configuration
├── docs/                      # Dokumentasi lengkap (mulai baca dari docs/README.md)
├── proxy.ts                   # ⭐ Request proxy Next.js 16 (routing, isolasi domain, CSP nonce)
├── auth.ts / auth.config.ts   # NextAuth v5 (Credentials tunggal, bebas Google OAuth)
├── README.md / AGENTS.md / CLAUDE.md
└── deploy.sh                  # Script zero-downtime deploy VPS (backup, migrate, build, PM2 reload, smoke test)
```

---

## Instalasi & Setup

### 1. Install Dependensi
```bash
npm install
```

### 2. Environment Variables (`.env`)
```env
# Database (Prisma 7 via adapter-pg)
DATABASE_URL="postgresql://luxenary_user:password_rahasia@localhost:5432/luxenary?schema=public"

# NextAuth v5
# Wajib. Tanpa AUTH_SECRET (atau NEXTAUTH_SECRET sebagai alternatif) token resepsionis melempar error; tidak ada secret cadangan.
AUTH_SECRET="min-32-chars-random"
NEXTAUTH_URL="http://localhost:3000"

# Google API (opsional, untuk galeri Google Drive pre-wedding)
GOOGLE_API_KEY="..."

# Media Storage Provider ("local" | "r2" | "s3")
STORAGE_PROVIDER="local"
S3_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com"
S3_BUCKET_NAME="..."
S3_ACCESS_KEY="..."
S3_SECRET_KEY="..."
S3_PUBLIC_URL="https://..."
S3_CUSTOM_DOMAIN="cdn.domainanda.com"
# Bucket PRIVAT terpisah (tanpa akses publik): salinan backup DB dan bukti transfer (prefix private/proofs/)
S3_BACKUP_BUCKET_NAME="..."

# Keamanan Cron Cleanup
CRON_SECRET="your-secure-cron-token-here"

# Cloudflare Cache Purge (Opsional - untuk 1-klik purge edge cache via Admin)
CF_ZONE_ID="..."
CF_API_TOKEN="..."

# Proxy tepercaya untuk IP klien (rate limiter): cloudflare (default) | nginx | none
# cloudflare = hanya cf-connecting-ip; nginx = hanya x-real-ip (nginx wajib menimpanya); none = tidak ada header dipercaya.
# Header lain diabaikan agar klien tidak bisa memalsukan IP. Kunci origin agar hanya menerima IP proxy tersebut.
TRUSTED_PROXY="cloudflare"

# App URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_ROOT_DOMAIN="localhost:3000"
```

> **Catatan Pengaturan Dinamis & Integrasi Gateway Terpadu:**  
> Kredensial Midtrans dikelola langsung melalui tab Keuangan & Gateway di Portal Admin. Midtrans menerapkan sistem **Dual Slot (Kredensial Sandbox & Produksi Disimpan Terpisah)** dengan kontrol switch mode instan tanpa copy-paste ulang; tiap slot berisi Client Key, Server Key (panggilan API), dan Signature Secret Key (verifikasi notifikasi, terpisah sejak pembaruan Access Keys Midtrans). Konfigurasi SMTP Email, tarif fee, durasi QRIS, dan harga paket dikelola **secara langsung dari Admin Portal (Tab Pengaturan)** tanpa perlu restart server atau edit `.env`.

### 3. Setup Database
```bash
# Untuk Development Lokal (pakai migrate deploy, sama seperti produksi; `db push` melewati riwayat migrasi dan
# membuat tabel _prisma_migrations tidak sinkron dengan skema, itulah yang membuat `migrate deploy` produksi sempat macet)
npx prisma migrate deploy
npx prisma db seed
# Skema dijaga database: status webhook dan kategori tema berupa enum, 23 CHECK (angka tidak negatif, persen paling besar 100,
# bulan 1-12) dan 6 kolom teks-JSON menolak teks yang bukan JSON (migrasi 20261005120000). Database baru cukup `migrate deploy`.

# Untuk Deployment Produksi (VPS) — Baseline init terverifikasi
npx prisma migrate deploy
npx prisma db seed        # pengaturan admin dan preset musik; tidak menyentuh tabel themes
npm run themes:sync       # satu-satunya sumber tema (memindai berkas tema, menjaga isActive suntingan admin; tema baru tanpa deklarasi slot di katalog masuk nonaktif)
```

### 4. Jalankan Dev Server
```bash
npm run dev
```

### 5. Sinkronisasi Tema & Purge Cache
```
Admin Portal → Tab Tema → Klik "Sinkronisasi Tema & Cache"
(Atau via Tab Settings > Setup & Integrasi → Klik "Purge Cache")
```

### 6. Membuat Tema Baru dengan Theme Builder (tanpa kode)
```
Admin Portal → Tab Tema → "Buat dengan Builder" (layar ≥ 1100 px) → /admin/theme-builder
  Warna (palet siap pakai + cek kontras; tekstur latar dan media bawaan dari pilihan bawaan atau gambar unggahan) → Huruf (9 font lokal atau cari font Google; font diunduh ke server saat dipilih)
  → Teks (teks bawaan label: tombol, judul, sapaan; klien tetap bisa mengubahnya di Studio) → Tata letak (varian per seksi; geser, lapisan maju/mundur, sembunyikan, bingkai foto berjendela, jadwal di Home)
  → Ornamen (seret dari pustaka ke pratinjau; unggah PNG/WebP) → Animasi
  → Terbit: Simpan draf → cek HP 320/375 dan Desktop → Terbitkan ke katalog
  → Thumbnail katalog dipotret otomatis; lengkapi foto demo lewat Demo Studio
```
Master builder hanya ada di disk server (`themes/`) dan gambar unggahan di `public/uploads/theme-assets/`; backup harian hanya memuat database. Setelah memulihkan DB ke server baru jalankan `npx tsx scripts/rebuild-builder-masters.ts` (rencana) lalu `--apply`, dan pulihkan folder uploads dari cadangannya. Dua admin yang membuka tema yang sama tidak saling menimpa: simpan dari salinan basi ditolak dan aksi builder tercatat di audit log.

Panel Ornamen di builder juga punya teks hias bebas (mis. "Save the Date": huruf, ukuran, dan warna dari palet tema; bawaannya tetap sama untuk semua klien; tombol "Bisa diedit klien" di inspektor, maks. 3 per tema, membuat teks itu dapat diganti klien di Studio seperti judul lain) dan ornamen yang menempel ke blok (pilih "Menempel ke blok" di inspektor: posisi dan lebar dihitung dari kotak blok sehingga ikut bergeser bersama blok dan isi klien). Judul dan nama berlabel tidak bisa ditempeli karena teksnya akan terbaca sebagai label klien. Pilihan "Sebaris" menaruh ornamen sebagai bagian alur halaman tepat di atas blok yang dipilih (pemisah atau hiasan antar judul), berlaku juga untuk judul dan nama.

Tema tulisan tangan tidak dapat diedit langsung di builder, tetapi padanan builder-nya dapat dibuat massal: `npx tsx scripts/migrate-legacy-to-builder.ts` (rencana) lalu `--apply` membuat draf `<id>-builder` untuk tiap tema pernikahan lama (palet, huruf, tekstur, media, dan musik dari tema lama; tata letak mengikuti blueprint). Tema lama tidak berubah dan drafnya tidak aktif sampai Anda menerbitkannya.

Uji peramban otomatis (lokal, DB `luxenary_test`, server menyala): `APP_URL=http://localhost:3100 npx tsx scripts/e2e-browser-smoke.ts` memeriksa halaman klien di 320 dan 375 px, sunting teks hias di Studio, dan builder admin; keluar dengan kode 1 bila ada yang gagal.

Thumbnail katalog (mobile 400×800, desktop 1280×800) dipotret otomatis di server oleh Chrome headless setiap tema builder disimpan saat aktif atau diterbitkan, dan dari tombol "Buat Thumbnail Otomatis" di Demo Studio (semua tema aktif). Server butuh Google Chrome (`google-chrome-stable`, atau `CHROME_PATH`); `deploy.sh` memperingatkan bila tidak ada. Memotret banyak tema sekaligus: `npx tsx scripts/generate-builder-thumbnails.ts <id-tema>|--all` sementara server menyala di `APP_URL`.

Panel Terbit di builder juga memuat musik bawaan tema (dipilih dari pustaka musik sistem), Duplikat tema, Ekspor berkas, dan Riwayat versi (30 penyimpanan terakhir; "Muat ke editor" mengembalikan rancangan lama sebagai perubahan yang bisa diurungkan). Tombol Impor berkas di bagian atas tema baru memuat berkas `.luxtheme.json` hasil ekspor beserta gambar unggahannya, dipakai untuk memindahkan tema dari lokal ke server. Cadangan lengkap di luar database: `npx tsx scripts/export-builder-themes.ts` (folder `backups/builder-themes`, tidak masuk git); pulihkan gambar yang hilang dengan `npx tsx scripts/rebuild-builder-masters.ts --assets-from backups/builder-themes --apply`.

Builder hanya untuk tema pernikahan dan selalu berangkat dari `themes/_blueprints/wedding/starter-blueprint.html`, sehingga label klien, 9 slot media, RSVP, dan musik tetap utuh. Draf tidak tampil di katalog; terbit ditolak bila master gagal audit. Deploy pertama setelah fitur ini menjalankan migrasi `20261023120000_theme_builder_spec` (kolom `themes.builder_spec`). Ornamen unggahan tersimpan di `public/uploads/theme-assets/` (di luar git) dan perlu dicadangkan bersama folder unggahan lain.

---

## Build Produksi & Otomatisasi Deployment (VPS)

```bash
# Opsi 1: Deployment Otomatis Lengkap (Direkomendasikan di VPS)
# Urutan: git pull --ff-only -> npm ci -> prisma generate + next build -> backup pg_dump pra-migrasi
#         (kredensial via PG* dari scripts/pg-env.cjs, aman untuk password berisi @ atau #)
#         -> prisma migrate deploy (tanpa fallback db push) -> seed + themes:sync -> pm2 reload -> health check.
# Build, backup, atau migrasi yang gagal menghentikan deploy sebelum PM2 di-reload; health check yang gagal
# menandai deploy gagal (exit 1) dan mencetak perintah rollback beserta lokasi backup pra-migrasi.
# Bila npm ci, prisma generate, atau build gagal, kode dan dependensi dikembalikan ke rilis yang berjalan
# (git reset --keep, npm ci, prisma generate) agar restart PM2 berikutnya tidak memuat dependensi baru dengan build lama.
# Caddy (di luar repo): blok luxvite.id menulis access log ke /var/log/caddy/luxvite-access.log (50 MiB x 3 berkas, 72 jam).
chmod +x deploy.sh
./deploy.sh

# Opsi 2: Manual Build & Start
npm run build
npm run start
# atau via PM2 (cluster di Node sistem; fork 1 instance bila NODE_BIN_DIR diisi di .env):
pm2 reload ecosystem.config.js --update-env || pm2 start ecosystem.config.js
```

### Server Aplikasi Tambahan (Replika)
Satu server utama dan satu atau lebih replika (`LUX_SERVER_ROLE=replica`) di belakang pembagi beban, memakai PostgreSQL dan R2 yang sama:
- Piring undangan di tabel `invitation_drafts`; unggahan klien (termasuk DRAFT) di R2.
- HTML terbit dan demo di-cache per server dan dibangun ulang bila versinya di `render_versions` berubah (`lib/renderVersion.ts`).
- Berkas buatan aplikasi (master Theme Builder, aset tema, font, aset demo, musik, logo, arsip) disalin ke bucket privat `shared/` dan ditarik server lain (dua arah) (`lib/sharedFiles.ts`).
- Panel admin, migrasi, cron pemeliharaan, dan backup hanya di server utama; deploy server utama lebih dulu.
- Server bantuan di rumah tanpa IP statis cukup lewat Tailscale; pembagi bebannya Caddy di server utama (gratis): server utama melayani lebih dulu, replika menerima limpahan di atas N permintaan bersamaan, SSE dilayani server utama dengan replika sebagai cadangan. Urutan keamanan (ACL Tailscale, `pg_hba.conf`) dan daftar aktivasi ada di Tahap 10.3–10.9.
- *Panduan lengkap:* [Tahap 10: DEPLOYMENT_VPS_CADDY.md](docs/admin/DEPLOYMENT_VPS_CADDY.md#tahap-10-server-aplikasi-tambahan-replika) dan [SYSTEM_ARCHITECTURE.md (17.13)](docs/SYSTEM_ARCHITECTURE.md#1713--arsitektur-multi-server-server-utama-dan-replika).

---

## Pengujian

| Perintah | Cakupan | Prasyarat |
|---|---|---|
| `npx tsc --noEmit`, `npm run lint`, `npm run test:hygiene` | Tipe, lint, kontrak kebersihan kode | Tidak ada |
| `npm run test:unit` | Vitest: unit dan API dengan Prisma di-mock | Tidak ada |
| `npx vitest run __tests__/integration` | Alur pembayaran nyata, isolasi antar user, XSS render, sintaks JavaScript inline seluruh tema, seed tidak menimpa suntingan admin, limiter tahan pemalsuan header IP, health, JSON rusak, backup `.dump`, integritas skema (FK tema dan tautan order, enum, presisi uang, penolakan hapus tema yang dipakai), alur registrasi (order bersamaan, promo hanya untuk paket baru, dua mode pembayaran, pembatalan vs pelunasan, unggah bukti, pembuatan undangan), terhadap PostgreSQL | `DATABASE_URL` menunjuk ke `luxenary_test` yang sudah di-seed (`prisma db seed` dan `themes:sync`) dan `STORAGE_PROVIDER=local`; tanpa itu suite di-skip otomatis. File tes berjalan berurutan (`fileParallelism: false`) karena berbagi DB dan `data/drafts` |
| `npx vitest run --coverage` | Semua tes di atas dengan ambang cakupan (lantai: lines 21, functions 43, branches 49). CI menjalankan perintah ini pada **Node 22 dan Node 24** (produksi VPS memakai Node 22 + npm 10; beda runtime/npm pernah menyembunyikan konflik peer dependency yang hanya gagal di npm 10), bersama `next build`, `npm audit --omit=dev --audit-level=critical`, rantai skrip alur E2E (`complete-system-audit`, `end-to-end-stress-audit`, `master-e2e-stress-test`, `test-security-penetration`, `test-theme-matrix`), dan menggagalkan build bila ada tes yang di-skip. Dependabot (`.github/dependabot.yml`) mengajukan pembaruan dependensi mingguan | Sama seperti baris di atas |
| `npm run test:all`, `test:audit`, `test:stress`, `test:security`, `test:themes`, `test:nas`, `npx tsx scripts/test-0{1,2,3}-*.ts` | Skrip di `scripts/` (lihat [scripts/README.md](scripts/README.md)); menguji fungsi `lib/` dan constraint DB, bukan rute HTTP | Database uji berisi seed dan tema |
| `E2E_ADMIN=… E2E_ADMIN_PASSWORD=… APP_URL=… npx tsx scripts/e2e-golive.ts [--payment=manual] [--allow-production]` | Uji go-live lewat HTTP terhadap server yang berjalan: pesan paket, bayar (gateway disimulasikan lewat fungsi webhook, atau bukti transfer + persetujuan admin), buat undangan, unggah media, terbit, unggahan setelah terbit ditolak, tamu, halaman subdomain, kunjungan, RSVP, check-in resepsionis, foto momen, ekspor CSV, media pindah ke R2. Data uji dihapus per id di akhir (dicek kosong di bucket). Matriks hasil di [docs/GO_LIVE_TEST_MATRIX.md](docs/GO_LIVE_TEST_MATRIX.md) | Dijalankan di mesin server (butuh `DATABASE_URL` dan `AUTH_SECRET` yang sama dengan aplikasi). Tanpa `--allow-production` hanya mau jalan pada `luxenary_test` |

Menyiapkan database uji terpisah (jangan memakai database kerja):

```bash
createdb luxenary_test
export DATABASE_URL="postgresql://USER:PASS@localhost:5432/luxenary_test?schema=public"
npx prisma migrate deploy && npx prisma db seed && npm run themes:sync
npx vitest run
```

---

## Keamanan

- **Webhook Payment 2-Arah (Midtrans)**: Diverifikasi signature SHA512 dengan garansi pembatalan instan untuk mencegah ghost payment
- **Auth Guard**: Middleware memisahkan Admin, Client, dan Publik
- **Routing Loop Protection**: Middleware mengisolasi seluruh rute statis sistem (`PLATFORM_EXCLUSIONS` seperti `/contact`, `/privacy`, `/terms`, `/refund`, dll.) dari Flat Slug interceptor untuk mencegah *infinite rewrite loop*.
- **Reserved Subdomains Protection**: Subdomain `cdn` (Cloudflare R2), `admin`, `api`, `auth`, `static`, `assets`, dll. diproteksi terpusat via `lib/domainUtils.ts` dan dilarang diklaim oleh klien baik saat pemeriksaan ketersediaan maupun saat pembuatan/pembaruan undangan.
- **Upload**: Validasi kepemilikan via `userId` session
- **RSVP/Memories**: Rate-limited untuk cegah spam. RSVP publik tidak memakai batas IP (tamu satu operator seluler berbagi IP): kiriman dibatasi per undangan (300/menit, 3.000/jam) dan per nama tamu (3/menit); daftar ucapan tidak dibatasi dan di-cache 15 detik per undangan. Unggah Kamera Momen juga tanpa batas IP (tamu di Wi-Fi gedung berbagi IP): per undangan 180/menit dan per perangkat pengirim 10/menit, di samping kuota paket dan kunci Momen.
- **Unggahan admin di luar git (21 Okt 2026)**: aset Studio Demo ditulis ke `public/uploads/demo/<tema>/`, logo/favicon ke `public/uploads/brand/` (disajikan `/brand/<berkas>`, bawaan git `public/assets/brand/` sebagai cadangan); keduanya diabaikan git sehingga `git pull --ff-only` saat deploy tidak terhalang. `app/icon.png`/`app/apple-icon.png` dihapus agar favicon unggahan langsung dipakai. Bila pull gagal, deploy.sh mencantumkan berkas unggahan lama yang diubah di server. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 47.
- **Perbaikan uji total (21 Okt 2026)**: nama tamu kembar dicegah dengan kunci per undangan (`lib/guestNameLock.ts`); aset Studio Demo dan musik admin dinilai dari isi berkas (SVG/HTML berkedok ditolak); tema unggahan admin dirender lewat `resolveThemeEntry`; body JSON rusak / bukan multipart dibalas 400 (`lib/requestBody.ts`); approve admin wajib bukti transfer. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 48.
- **Tautan tamu /Nama (21 Okt 2026)**: di subdomain dan custom domain, `/Nama` dialihkan ke `/?to=Nama` (dan `/v=Nama` ke `/?v=Nama`) agar nama tamu terbaca skrip undangan; redirect galeri memakai `invitationHomePath`. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 49.
- **Rate Limiter & IP Klien Tepercaya**: Login (`proxy.ts`), upload, RSVP, receptionist, serta `checkout` dan `qris/regenerate` pembayaran (15 per menit per pengguna) memakai `rateLimitDb` (PostgreSQL atomik, berlaku lintas worker PM2 dan reload). `getClientIp` hanya mempercayai header dari proxy yang dipilih lewat `TRUSTED_PROXY` (`cloudflare` default, `nginx`, `none`); `X-Forwarded-For` dan header lain diabaikan, sehingga memutar header tidak menghasilkan kunci limiter baru.
- **Content-Security-Policy (Report-Only)**: `next.config.ts` mengirim `Content-Security-Policy-Report-Only`; pelanggaran diterima `POST /api/security/csp-report` (dibatasi ukuran 8 KB dan laju) dan hanya dicatat di log. `script-src` mencantumkan beacon Cloudflare Web Analytics (`static.cloudflareinsights.com`), dijaga `__tests__/unit/cspHeaders.test.ts`. `X-Powered-By` dimatikan. Tahap berikutnya: naikkan ke `Content-Security-Policy` penuh setelah laporan produksi bersih dan alur kamera, unggah momen, serta pembayaran diuji di browser.
- **Alert (heartbeat) dan deploy tanpa jendela error**: `scripts/health-watch.sh`, `scripts/cron-cleanup.sh` (`logs/cron-cleanup.log`), dan `scripts/cron-backup.sh` (`logs/cron-backup.log`) mengirim denyut ke layanan pemantau eksternal bila `HEALTHCHECK_PING_URL`, `HEALTHCHECK_CLEANUP_PING_URL`, dan `HEALTHCHECK_BACKUP_PING_URL` diisi di `.env` (lihat `.env.example`); layanan itu memberi tahu Anda saat denyut berhenti. `deploy.sh` membangun ke `.next-a`/`.next-b` bergantian (penanda `data/.dist-dir`), sehingga aplikasi lama tidak terganggu selama build.
- **Kartu QR dan layar pembuka tamu per jenis acara**: judul kartu cetak dan pratinjau di `/dashboard/moments` memakai `resolveInvitationDisplayName` (ulang tahun, khitan, aqiqah, wisuda, gathering, pernikahan). Status order `FAILED` dihapus dari enum (`PENDING`/`PAID`/`EXPIRED`); order yang ditolak admin tetap `PENDING` dengan `rejectReason`.
- **QR check-in, tamu umum, dan dasbor ramah HP (6-8 Okt 2026)**: QR tamu berisi `LUX|<id undangan>|<nama>` dengan inisial di tengah; resepsionis hanya menolak QR acara lain dan QR yang sudah check-in, nama di luar daftar menjadi tamu `UMUM`. Custom domain klien wajib terverifikasi DNS (`lib/customDomainDns.ts`), buku tamu menolak nama kembar tanpa membedakan huruf besar/kecil, draf bertanggal lampau dapat diperbaiki tetapi tidak dapat diterbitkan, dan wizard tidak lagi menulis venue karangan. Tampilan HP: tombol wizard menempel di bawah, navigasi bawah berlabel, Buku Tamu dan Beranda diringkas. Patokan seluruh masa aktif adalah sesi **Jadwal Terima Tamu** (`isPrimary`, hari tamu datang): wizard menandai Resepsi untuk pernikahan, undangan tidak dapat terbit tanpa tanggalnya, dan semua jenis acara menampilkan tanggal dari sesi ini. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 21-23.
- **Simulasi klien sampai terbit (9 Okt 2026)**: tema Kalandra kini menampilkan rangkaian acara, editor sesi tidak memindahkan isian ke sesi lain, PIN resepsionis 4-10 huruf/angka, check-in resepsionis terkirim ke server otomatis, kamera tamu memakai jatah roll paket yang sama dengan server, dan halaman pembayaran tidak lagi memuat tanpa akhir saat gateway gagal. Setelah mengubah template tema master, hapus `data/drafts/<id>.html` undangan terkait, bangun ulang HTML terbitnya, dan restart proses (cache template di memori). Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 24.
- **Konsistensi mesin tema (9 Okt 2026)**: 39 tema diuji otomatis (`__tests__/integration/themePlaceholders.test.ts`). Galeri 11 tema yang selalu kosong, foto utama dan galeri tema non-pernikahan yang tergantikan foto demo, fakta contoh (gelar, kampus, "Cum Laude", berat lahir, tanggal) pada data kosong, musik klien yang diabaikan, dan nama tamu `?to=` di sampul non-pernikahan sudah diperbaiki. Setelah deploy jalankan `npx tsx scripts/refresh-theme-drafts.ts` (dry run), lalu `--apply`, lalu restart proses. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 25.
- **Acara non-pernikahan (9 Okt 2026)**: undangan ulang tahun, khitan, aqiqah, wisuda, dan gathering yang dibuat lewat wizard kini dapat diterbitkan (audit terbit sebelumnya selalu menolak karena nama hanya tersimpan di `participantsJson`), dan nama, gelar, kampus, serta orang tua tampil di undangan. Form editor dan Pengaturan mengikuti jenis acara, nomor seksi tidak lagi melompat. Skrip backfill nama yang semula diperlukan sudah dihapus; kolom nama lama digantikan migrasi `20261010140000` (lihat poin 10–11 Okt di bawah). Isi nomor WhatsApp dukungan (`support_whatsapp`) di admin agar tombol "Hubungi CS" tampil. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 26.
- **Reset jenis acara & tema satu nama (9 Okt 2026)**: admin dapat mereset jenis acara draf yang belum pernah terbit (tab Undangan, alasan wajib); draf dihapus, order tetap lunas, dan klien mulai ulang dari wizard. Tema dibagi dua kategori: tema pernikahan untuk pernikahan, tema satu nama untuk semua acara lain (ulang tahun, khitan, aqiqah, wisuda, acara umum dapat memakai tema non-pernikahan mana pun). Tema satu nama kini memiliki musik, hitung mundur, kartu QR check-in, ajakan Kamera Momen, dan seksi tambahan studio; QR dan Momen mengikuti fitur paket untuk semua tema. Wajib `npx tsx scripts/refresh-theme-drafts.ts --apply` setelah deploy. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 27.
- **Perubahan pasca-terbit & skema tanpa tambalan (10–11 Okt 2026)**: setelah terbit, klien tetap dapat mengganti PIN panitia (endpoint `staff-pin`) dan mengelola daftar tamu sampai hari terima tamu (zona waktu acara). Sesi QR/checkout gateway disimpan terpisah dari umur order 24 jam (regenerate QR tidak lagi selalu 410). Sejak 17 Des 2026 QRIS yang habis membatalkan order. Kuota add-on berbayar ada di kolom sendiri dan ditambah secara atomik. Kolom JSON kini jsonb dengan CHECK bentuk. Nama peserta semua jenis acara hanya di `participantsJson`: 14 kolom `groom*`/`bride*` dihapus setelah datanya dipindah; draf yang sudah bernama kini dapat memperbaiki nama mempelai (sebelumnya diam-diam diabaikan); pencarian admin mencari nama di dalam data peserta. Deploy: `prisma migrate deploy` (5 migrasi `20261010100000`–`20261010140000`), lalu `npx tsx scripts/refresh-theme-drafts.ts --apply` dan restart. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 28.
- **Audit pra-rilis (14 Okt 2026)**: kredensial SMTP dipisah dari pengaturan publik (`getSmtpSettings`); hapus berkas dikurung ke folder undangan dan `public/uploads` (endpoint `DELETE /api/client/media/{id}` dihapus); nilai URL di tema di-encode; `galleryExpiresAt` tidak pernah memendekkan galeri bawaan; cookie remote admin bertanda tangan HMAC dan akun klien terhapus langsung keluar; cache edge dibersihkan di setiap perubahan status (`purgeInvitationEdgeCache`); harga add-on/upgrade wajib dari Admin Setting (503 bila kosong); transisi status order bersyarat `PENDING`; keuangan memakai batas WIB dan `paidAt`; ekspor CSV kebal formula. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 27.
- **Audit baris-per-baris 316 berkas (15 Okt 2026)**: template WA disimpan via `PATCH` (PUT ditolak setelah terbit) dan mengikuti jenis acara (`lib/waPresets.ts`); rilis dan simpan Studio hanya mengirim field miliknya sehingga tidak menimpa tab lain dan subdomain otomatis dari nama panggilan bekerja; `saveSettings` admin menampilkan galat; aktivitas transaksi, kandidat portofolio (`GET /api/admin/portfolio` → `candidates`), masa berlaku kupon, musik bawaan Studio (`/api/public/themes` → `defaultMusicUrl`), dan modal upgrade memakai data sebenarnya. Deploy: `prisma migrate deploy` (migrasi `20261015100000`, `20261015110000`), lalu `npx tsx scripts/refresh-theme-drafts.ts --apply --keep-drafts` dan restart. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 27 butir 18.
- **Sesi dan kredensial admin (16 Okt 2026)**: kolom `admins.sessionVersion` (migrasi `20261016100000_admin_session_version`) dibandingkan dengan klaim `sv` di JWT pada setiap permintaan admin; versi naik saat password, peran, atau izin berubah, sehingga token lama berakhir (semua admin login ulang sekali setelah deploy). Seed menonaktifkan akun yang masih berpassword bawaan lama (hash dikosongkan, sesi dicabut); atur ulang dengan `npx tsx scripts/set-admin-password.ts <email>` (password acak ke berkas ber-izin 600, tidak dicetak). Diuji di `adminSessionRevocation.test.ts` dan `adminCredentials.test.ts`.
- **Galat route seragam dan env saat start**: route admin memakai `requireAdminModule` (401 belum login, 403 tanpa modul); `catch` terakhir route memakai `routeError` (`lib/routeError.ts`); `instrumentation.ts` memeriksa env (`lib/env.ts`) saat start dan meneruskan galat render ke pelacak galat (Sentry bila `SENTRY_DSN` diisi). Segmen path dari URL divalidasi `isSafePathSegment` (`lib/fsSafe.ts`).
- **Pelaku audit tunggal**: setiap catatan audit admin memakai `adminActorId(session)` (`lib/adminAuth.ts`), sehingga sesi remote tetap tercatat atas nama admin asli; hapus permanen klien wajib modul `users`, bukan dari sesi remote, dan tercatat (`DELETE_CLIENT`). Sejak 29 Okt 2026 identitas admin selama remote (profil akun, penerima default uji SMTP/pratinjau email) dibaca dari tabel `admins` (`adminActorEmail`, `GET /api/admin/profile`), dan cookie remote dihapus pada setiap login/logout admin (event NextAuth di `auth.ts`). Batas login admin kini hanya menghitung percobaan gagal (5 per IP per 15 menit).
- **Catatan audit dan galat yang terlihat**: audit buka/kunci darurat dan pengeluaran ditulis atas nama admin yang bertindak dan satu transaksi dengan perubahannya; galat pembacaan pengaturan penting, penghapusan salinan backup R2, dan pembangunan ulang HTML terbit dicatat di log, bukan ditelan (`lib/fsSafe.ts`, `readBackupPathSetting()`).
- **Health Check Minimal Publik**: `GET /api/health` publik hanya mengembalikan `status` dan `timestamp`; detail (lingkungan, memori, cache, latensi DB) hanya untuk pemegang `CRON_SECRET` lewat `Authorization: Bearer`.
- **Konfirmasi Pelunasan ke Midtrans**: webhook `settlement`/`capture` dikonfirmasi ke API status Midtrans pada lingkungan aktif sebelum order dilunasi; bila API belum menjawab PAID atau tidak terjangkau, order tetap `PENDING` dan webhook dijawab 503 agar dikirim ulang.
- **Restore Database**: hanya arsip `pg_dump -F c` (`.dump`/`.backup`, berkepala `PGDMP`); dump teks `.sql` ditolak 400 sebelum snapshot pengaman dibuat.
- **Tanggal & jam acara**: tanggal harus tanggal kalender nyata (`TTTT-BB-HH`, buntut setelah `T` dibuang) dan jam `JJ:MM`; isian lain ditolak 400 saat simpan atau buat undangan. Pembayaran upgrade tidak pernah menurunkan paket. Studio editor hanya menerima `postMessage` dari iframe pratinjau miliknya.
- **Promo & tagihan**: kode kupon 3–20 karakter huruf, angka, titik, atau minus (contoh `SOREHARI.STORY`; karakter lain ditolak dengan pesan, tidak dibuang diam-diam), paket gratis tidak didukung (diskon persen kupon maksimal 99, kode yang membuat tagihan Rp 0 ditolak), percobaan kode dibatasi 10/menit per akun, order lama yang pernah punya sesi gateway tidak dihapus permanen, dan sesi gateway order yang digantikan dibatalkan.
- **Data keuangan & audit**: klien yang punya order lunas tidak dapat dihapus (FK `orders.userId` RESTRICT), jejak audit admin yang dihapus tetap ada (`adminLabel`), tutup buku/pajak hanya untuk bulan yang sudah berakhir. **Deploy wajib**: `npx prisma migrate deploy` (migrasi `20261019100000_keep_finance_and_audit_history`) dan `NEXT_PUBLIC_APP_URL` terisi, karena URL balik/notifikasi gateway kini diambil dari sana, bukan dari header Host.
- **Snapshot undangan terbit**: undangan terbit disajikan dari `public/published/ids/<id>.html`. Perbaikan di `lib/themeEngine.ts` (mis. skrip hitung mundur aman sejak 18 Okt, isian form momen 16 px sejak 19 Okt) hanya masuk ke snapshot yang dibangun ulang, jadi `deploy.sh` kini menjalankan `scripts/refresh-theme-drafts.ts --apply --keep-drafts` sebelum reload PM2 dan sekali lagi setelah health check (purge ulang Cloudflare). Piring template klien tetap beku; tidak perlu langkah manual.
- **Uji E2E build produksi lokal (19 Okt)**: daftar → bayar manual → verifikasi admin → wizard → Studio → terbit → resepsionis QR lolos di `next start` dengan DB uji; smoke test 12/12. Perbaikan yang menyertainya (banner remote di wizard, prioritas `og:image` sampul, CSP `frame-src 'self'`, isian checkout/resepsionis 16 px) dirinci di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 37.
- **Bukti transfer privat (19 Okt)**: bukti disimpan di bucket privat `S3_BACKUP_BUCKET_NAME` (prefix `private/proofs/`) atau `data/private/proofs/` di disk, tidak lagi di bucket media publik; admin membukanya lewat tautan bertanda tangan 5 menit (`/api/admin/orders/[orderId]/proof`). `deploy.sh` memindahkan bukti lama setelah health check (`npx tsx scripts/migrate-private-proofs.ts --apply`; tanpa `--apply` = dry run). Token R2 wajib berhak tulis ke bucket privat. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 38.
- **Perbaikan audit 19 Okt**: order transfer berbukti tidak kedaluwarsa otomatis (penolakan bukti memberi 24 jam untuk unggah ulang), restore snapshot tertua tidak menghapus snapshot itu, login admin tidak peka huruf besar. Order yang sudah terlanjur `EXPIRED` dengan bukti perlu ditinjau manual. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 39.
- **Isian dasbor di HP**: di bawah 640 px semua isian di dalam `.dash-shell` (layout dasbor klien dan admin) minimal 16 px lewat satu aturan di `app/globals.css`, agar iPhone tidak memperbesar layar; desktop tetap memakai ukuran kelas Tailwind.
- **Master tema satu nama (20 Okt)**: lima master baru `toga` (wisuda), `buaian` (aqiqah), `fajar` (khitan), `riang` (ulang tahun), `prakarsa` (acara umum) memakai kerangka desktop master pernikahan (hero kiri + panel kanan 460 px) dan semua slot media, termasuk video. Saat klien memilih tema, master disalin ke piring `data/drafts/<id>.html` dan undangan mendapat label lengkap yang dapat diubah; untuk acara non-pernikahan label bawaan diambil dari teks master yang dirender untuk jenis acaranya, bukan dari blueprint (sebelumnya "THE COUPLE"/"WISHES & RSVP" tampil di undangan terbit). Katalog menaruh tema sejenis acara di depan. Saat deploy jalankan sekali `npx tsx scripts/clean-single-name-labels.ts` (dry run), lalu `--apply`, sebelum `pm2 reload`.
- **Master satu nama berilustrasi (5 Nov)**: sepuluh master baru, dua per jenis acara: `balonku`, `gala` (ulang tahun); `nur`, `sakinah` (khitan); `mungil`, `barakah` (aqiqah); `laurel`, `akademia` (wisuda); `forum`, `temu` (gathering). Ilustrasinya SVG inline berwarna token palet, tanpa foto atau aset gambar. Setiap slot foto punya ilustrasi pengganti lewat penanda engine `hasCustomMainPhoto` / `hasCustomSidebarPhoto` (`applySingleNameContract`), yang hanya benar bila fotonya bukan monogram SVG cadangan. Latar sampul wajib gradien (`background-image`), karena preloader engine memaksa `background-color` sampul. Persona demo tanpa foto ada di `lib/demoRegistry.ts`, label di `lib/themeDefaults.ts`.
- **Uji alur menyeluruh (20 Okt)**: 6 jenis acara, transfer manual, Studio, tamu, resepsionis, Kamera Momen, upgrade, dan seluruh tab admin diuji di build produksi lokal. Diperbaiki: mode galeri di subdomain kini tetap di subdomain undangan (sebelumnya dialihkan ke halaman demo platform), dan ucapan tamu baru langsung tampil di tema satu nama tanpa menunggu HTML dibangun ulang. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 41.
- **Sampul desktop foto + sampul HP video (20 Okt)**: foto sampul desktop kini tampil di layar ≥900 px walaupun sampul HP berupa video (sebelumnya video HP menutupinya). Undangan yang sudah terbit perlu dibakar ulang lewat tombol purge admin agar ikut berubah. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 42.
- **Struktur `themes/` (27 Okt 2026)**: satu aturan letak `themes/<folder-acara>/<gaya>/<id>.html` (GATHERING di `general`), pemetaan hanya di `lib/themePaths.ts`, jalur lama renderer dihapus, dijaga `__tests__/unit/themeFolders.test.ts`; lihat `themes/README.md`. Slot media di Studio klien kini satu baris ringkas dengan thumbnail selalu ada.
- **Kontainmen desktop split (27 Okt 2026)**: di layar >= 900px hero kiri tidak lagi tertimpa ornamen, bayangan, modal QR, atau toast dari kolom undangan. Blueprint dan mesin render (`luxDesktopContainment` di `lib/renderTemplate.ts`) menaikkan hero, memotong kolom 460px, dan mematok modal/toast ke kolom; berlaku untuk 33 master dan draf klien. Peta aset dan siklus demo: `docs/SYSTEM_ARCHITECTURE.md` bagian 8.1. Belum diuji visual di peramban.
- **Media bawaan tema (27 Okt 2026)**: kolom `themes.default_media` dan `invitations.theme_default_media` (migrasi `20261027100000_theme_default_media`). Slot milik tema (`LANDING_COVER`, `DESKTOP_SIDEBAR`, `GLOBAL_FIXED_BG`, `CLOSING_COVER`) punya bawaan yang disalin ke undangan saat tema dipilih; foto personal tidak pernah punya foto bawaan. Studio klien menampilkan thumbnail "Bawaan tema" dan tombol "Kembalikan bawaan". Gambar OG tanpa cover memakai `og-banner.jpg`, bukan foto demo. Saat deploy jalankan `npx tsx scripts/seed-theme-default-media.ts` (dry-run) lalu `--apply`, dan `npx tsx scripts/audit-asset-refs.ts` sebagai gerbang rujukan aset (harus exit 0). Setelah mengubah mesin render atau master, jalankan `npx tsx scripts/rebuild-static-demos.ts` agar cache demo (`public/demo/<id>/index.html`) memuat perubahan; HTML terbit klien tetap memakai snapshot lama sampai diterbitkan ulang, dan itu dikendalikan lewat `npx tsx scripts/republish-published.ts` (rencana saja; `--apply --min-days=7` hanya untuk undangan yang acaranya masih >= 7 hari lagi; `--purge` bila Cloudflare terkonfigurasi). Theme Builder punya panel "Media bawaan", mode pratinjau "Klien baru", pengaturan posisi elemen konten secara relatif (klik atau seret blok di pratinjau; tab Tata letak), dan "Mulai dari tema lama" yang menyalin palet dan latar master lama sebagai titik awal tema baru (master lama tidak diedit langsung; lihat `docs/SYSTEM_ARCHITECTURE.md` bagian 8.1 untuk alasan dan ukurannya). Slot milik tema yang kosong tanpa gambar bawaan memakai palet tema, dan Studio menampilkan swatch "Warna utama tema". Detail: `docs/SYSTEM_ARCHITECTURE.md` bagian 8.1.
- **Demo bukan isi repo (27 Okt 2026)**: `public/demo/` diabaikan git. Di server yang sudah punya berkas demo, `git pull` pada commit ini menghapus berkas yang dulu dilacak; salin `public/demo/` sebagai cadangan sebelum deploy bila thumbnailnya masih diperlukan, lalu bangun ulang dengan `npx tsx scripts/rebuild-static-demos.ts`. Tema tanpa thumbnail tampil sebagai kartu nama di wizard, Studio, `/demo`, dan tab Tema admin; landing menyembunyikan karusel koleksi bila tidak ada tema ber-thumbnail. Slot foto kosong di master lama tidak lagi menghasilkan `src=""` atau `url('')` (`lib/emptyMediaRefs.ts`).
- **Responsif semua master pernikahan (21 Okt)**: dock bawah tidak lagi melewati tepi layar HP 320 px (mesin merapatkan dock hanya bila meluber), "&" dan tombol "@" tidak tampil lagi saat nama orang tua atau Instagram kosong, label "Putra/Putri Dari" disembunyikan bila nama orang tua kosong, dan video slot media hanya berputar saat terlihat. Setelah deploy jalankan `npx tsx scripts/refresh-theme-drafts.ts --apply --keep-drafts` dan bangun ulang demo statis (`public/demo/*/index.html`). Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 43.
- **Starlit Dreams dirapikan & RSVP 16 master diperbaiki (21 Okt)**: ornamen starlit-dreams ditata ulang (buket di sudut bawah sampul, bingkai cermin hero berisi foto Home lewat aset `midnight-frame.webp`), kartu kaca bening dengan teks terang. RSVP dari form tamu di 16 master (starlit-dreams, vintage-forest, verona, burgundy-royale, aeterna, dan 11 tema tradisional) sebelumnya tidak pernah tersimpan; kini terkirim ke `/api/public/rsvp`. Foto Home tidak lagi tampil dua kali pada 19 master yang menempatkannya sendiri. Setelah deploy jalankan `npx tsx scripts/refresh-theme-drafts.ts --apply` (tanpa `--keep-drafts`, agar piring undangan memakai master yang diperbaiki) dan bangun ulang demo statis. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 44.
- **Tampilan HP**: dasbor klien dan admin diringkas di bawah `sm`/`md` (rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 25.11 butir 33); desktop tidak berubah.
- **Simpan foto kamera tamu ke HP**: thumbnail "Simpan" setelah foto terkirim (Web Share, cadangan unduhan biasa); disembunyikan saat Delayed Reveal aktif (bagian 25.11 butir 34).
- **Aset**: foto demo `memory_0X.webp` kini WebP ≤ 270 KB (sebelumnya JPEG 7–10 MB); gambar OG `og-banner.jpg` 1200×630 (60 KB) menggantikan PNG 2 MB di metadata dan cadangan `og:image` undangan (bagian 25.11 butir 35).
- **Unggahan**: jenis berkas klien wajib terdeteksi `file-type` (SVG ditolak 415); isian unggahan momen tamu divalidasi tipe dan panjangnya; batas PIN resepsionis per undangan hanya menghitung PIN yang salah.
- **Parsing Aman**: Body JSON rusak pada RSVP dan webhook Midtrans dijawab 400; `featureSettings` NULL diproses lewat `lib/featureSettings.ts` (`parseFeatureSettings`) sehingga tidak lagi membuat halaman momen tamu dan unggahan tamu 500.
- **Service Availability (Tutup Order / Maintenance / Coming Soon)**: Kontrol ketersediaan sistem terpusat dari Admin Portal (Tab Platform & Tampilan). Mendukung 4 status (`OPEN`, `CLOSED_ORDER`, `MAINTENANCE`, `COMING_SOON`) dengan notifikasi dinamis di Landing Page, Login, Paket, dan Checkout. Registrasi akun baru diblokir di NextAuth `signIn` callback dan endpoint `/api/orders/create` (HTTP 403), sementara klien lama yang telah terdaftar tetap bebas login & mengelola undangannya. Tamu undangan publik (`/[slug]`), RSVP, dan resepsionis 100% tetap aktif tanpa gangguan.
- **Receptionist**: Scanner QR dilindungi PIN panitia (AES-256-GCM), token sesi HMAC di localStorage, header profesional dengan BrandLogo dan judul terpusat, aksi navbar minimalis icon-only dengan indikator hijau online, arsitektur *Single-Screen Zero-Scroll Kiosk* (`h-screen overflow-hidden`) bebas scroll vertikal di seluruh jenis monitor/tablet, kolom kiri-kanan simetris dinamis (`h-full min-h-0`), tombol manual *"Kembali ke Siaga Scan"*, tombol Standby Screensaver di navbar, *Ambient Standby Screensaver* otomatis saat idle (Watermark inisial monogram mempelai di live dan Watermark BrandLogo platform di demo) dengan mode *True Standby* (hardware kamera mati total demi hemat daya, anti-overheating, dan perlindungan privasi; langsung aktif kembali saat layar disentuh atau barcode ditembak), auto-dismiss kartu check-in 15 detik, jeda kamera otomatis saat notifikasi aktif (anti-loop scan), judul pemindai "SCAN" & "KAMERA LIVE", daftar tamu ringkas tanpa badge count, mode Layar Penuh (Fullscreen Kiosk), isolasi warna tema (anti distorsi Dark/Light OS), serta dukungan kamera multi-device (Laptop webcam & Tablet dual-camera) dengan audio beep dan visual laser.
- **Portfolio**: Hanya SUPER_ADMIN yang bisa kloning undangan
- **SEO & Favicon Google Search Central**: Mematuhi spesifikasi Google Search dengan URL favicon stabil bebas parameter acak, aset multi-resolusi kelipatan 48px (`48x48`, `96x96`, `192x192`, `512x512`), Web App Manifest terintegrasi, perizinan bot di `robots.txt`, serta otomatisasi generate seluruh varian resolusi instan saat Admin mengunggah logo di tab Pengaturan.

---

## Protokol Otomatis Pembaruan Dokumentasi (Auto-Update on Edit/Push)

Platform ini menerapkan prinsip ketat: **Dokumentasi adalah cermin faktual dari kode riil**.
Setiap developer atau AI Agent yang melakukan modifikasi pada codebase **WAJIB** menjalankan siklus berikut:

```
[Edit / Modifikasi Kode]
         │
         ▼
[1. Baca Seluruh Kode Faktual] ──► Telusuri baris per baris tanpa asumsi
         │
         ▼
[2. Periksa & Perbarui 3 Docs] ──► docs/SYSTEM_ARCHITECTURE.md + README.md + docs/S-Invitation.md
         │
         ▼
[3. Verifikasi Empiris]        ──► Jalankan `npx tsc --noEmit` (Exit Code 0)
         │
         ▼
[4. Branch → PR → CI → Merge]  ──► Commit kode bersama docs di branch; `main` dilindungi, merge setelah 3 cek CI hijau, lalu ./deploy.sh
```

### Aturan Baku Dokumentasi:
1. **Dilarang keras push tanpa menyelaraskan docs:** Jika ada penambahan endpoint, migrasi kolom database, gateway baru, atau perubahan alur UI, ketiga file dokumen (`README.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/S-Invitation.md`) wajib langsung disinkronkan di commit yang sama.
2. **Katalog Tema Fisik:** Repositori memuat **81 tema master fisik** (`34 WEDDING`, `37 PERSONAL`, `10 EVENT` di `themes/{wedding,personal,event}/`); setiap master di repo harus punya baris tema di database (`npm run themes:sync`). Database produksi boleh memuat lebih banyak tema, karena tema buatan Theme Builder/MCP hanya disimpan di disk server, bukan di repo.
   - Sebelum menambah atau mengubah master, jalankan `npm run themes:lint`: perintah ini menolak token `{{...}}` yang tidak dikirim engine untuk mode tema (salah ketik tidak lagi tercetak kosong tanpa peringatan) dan master tanpa deklarasi slot media di `lib/themeMediaSlotsCatalog.json`. Alur kerja tema buatan tangan (token per mode, `{{#if}}`/`{{else}}`, custom label, selector gaya seksi engine, slot media) ada di [`docs/PANDUAN_PEMBUATAN_TEMA_BARU.md`](docs/PANDUAN_PEMBUATAN_TEMA_BARU.md) bagian 6.
   - Label atau eyebrow master tidak memakai kapsul berbingkai (radius penuh + border tipis): pakai teks berjarak lebar dengan garis tipis dari token tema, garis atas-bawah untuk tanggal, atau teks polos. Per 9 Des 2026 sudah 0 aturan seperti itu di 81 master (butir 150 `docs/SYSTEM_ARCHITECTURE.md`).
   - Editor Master (Tata Letak Elemen) punya kolom angka untuk geser, ukuran, dan putar; magnet ke tengah dan tepi sampul/seksi serta elemen sekitar (tahan Alt untuk melepas); panah keyboard 1 px (Shift 10 px); dan tombol "Tengahkan mendatar/tegak". Batas geser ±5000% dari ukuran elemen sendiri.
   - Nama dan judul di sampul, hero, dan penutup diskala mengikuti lebar layar (`vw`) dan dikalikan faktor panjang nama `--lux-name-fit`/`--lux-name-fit-single` yang disuntikkan engine, sehingga barisnya sama di 360–430 px. Ukur dengan `npm run audit:display-text -- --theme=<id> --strict` (panduan bagian 4B, `docs/SYSTEM_ARCHITECTURE.md` butir 148).
3. **No Phantom Docs:** Dokumentasi harus mencantumkan path dan nama variabel lingkungan aktual (misal format AWS SDK `S3_*` untuk R2, bukan format lama).
4. **Standar Kontrak Placeholder Nama Mempelai:** Cover buka undangan, hero title, sidebar desktop, dan closing footer **MUTLAK** menggunakan Nama Panggilan (`{{firstName}} & {{secondName}}`). Nama lengkap beserta gelar (`{{firstDisplayName}} & {{secondDisplayName}}`) hanya digunakan pada Seksi Profil Pasangan (*The Couple*).
5. **Standar Navigasi Imersif (Smart Auto-Hide):** Seluruh tema fisik master dan starter blueprint menerapkan interaksi smart auto-hide untuk dock navigasi dan floating audio player saat pengguna menggulir ke bawah, dan otomatis kembali meluncur masuk saat menggulir ke atas atau mencapai footer.
6. **Standar Watermark Monogram & Wording Universal:** Tema desktop sidebar mendukung watermark monogram inisial (`{{coupleMonogram}}`, `{{firstInitial}}`, `{{secondInitial}}`) dan salam pembuka universal non-sektarian (`{{coupleSectionSub}}`) untuk fleksibilitas multikultural.
7. **Standar UI Bersih & Purifikasi Tipografi Tombol:** Dilarang keras menyisipkan emoji default sistem operasi maupun simbol panah AI (`↗`) ke dalam label tombol atau badge (seperti Google Maps, Live Streaming, Instagram Filter, atau Galeri Momen). Seluruh tombol aksi wajib menggunakan tipografi bersih, elegan, atau ikon vektor SVG murni.
8. **Standar Theme Freedom & Conditional Blocks (`{{#if}}`):** Tema master memiliki kebebasan penuh merancang struktur DOM, ornamen, dan seninya sendiri tanpa dipaksa memakai kartu seragam dari Engine. Template renderer (`lib/renderTemplate.ts`) mendukung blok `{{#if <key>}} ... {{/if}}` sehingga sakelar tampil/sembunyi klien di dashboard tetap 100% dinamis dan bersih dari elemen hantu saat dinonaktifkan.
9. **Standar Palet Warna Mandiri Tema (Theme-Locked Standalone Palette) & Pembersihan Dead Assets:** Seluruh template tema master mengunci nilai warna dan latar belakangnya secara mandiri pada blok `:root` CSS, menjamin keutuhan dan ciri khas estetika tema tanpa injeksi token eksternal. Seluruh file CSS usang/mati (`app/landing.scoped.css`, `public/css/landing.css`), query relasi mati (`prisma.wish`), dan navigasi FOUC (`window.location.href`) telah dibersihkan secara bedah.
10. **Standar Ergonomi Mobile Halaman Publik:** Dilarang keras membiarkan tombol aksi utama terpotong multi-baris di viewport ponsel (`whitespace-nowrap` wajib pada tombol CTA). Filter kategori publik (`/demo`, `/portfolio`) menggunakan kontainer geser horizontal satu baris (*Horizontal Touch Rail*), bukan `flex-wrap` yang menghasilkan susunan tombol terlempar asimetris. Padding kartu mobile dinormalkan menjadi `p-4 sm:p-6` untuk menjaga keterbacaan pada layar 360px – 390px.

---

## Developer

- **Author**: [Arman Syam (AMS Dev)](https://github.com/armansyam)
- **Website**: [ammang.my.id](https://ammang.my.id)
- **License**: Proprietary & Non-Commercial — All Rights Reserved

---

> Untuk detail teknis lengkap, baca [`docs/SYSTEM_ARCHITECTURE.md`](./docs/SYSTEM_ARCHITECTURE.md)


Riwayat perubahan per rilis (September–November 2026) dipindahkan ke [`docs/archive/README_RIWAYAT_2026.md`](docs/archive/README_RIWAYAT_2026.md); riwayat terbaru ada di `docs/SYSTEM_ARCHITECTURE.md` bagian 27.
