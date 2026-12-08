# PLATFORM UNDANGAN (WHITE-LABEL) — DOKUMENTASI ARSITEKTUR SISTEM
## Versi: 7.1.0 | Diperbarui: 2 Desember 2026

> **SUMBER KEBENARAN ARSITEKTUR** untuk semua developer dan AI Agent yang bekerja di repositori ini.  
> **Peta Cepat 1-Menit:** Mulai dari [`docs/README.md`](./README.md) (ringkasan ground truth & peta seluruh dokumen aktif).  
> **Arsip Historis:** Log audit lama (Sept–20 Nov 2026) dipisahkan ke [`docs/archive/CHANGELOG_ARSITEKTUR_2026.md`](./archive/CHANGELOG_ARSITEKTUR_2026.md) agar dokumen ini tetap ringkas dan bebas kontradiksi.
> Quick start: lihat [`README.md`](../README.md) untuk setup lokal dan panduan singkat.

---

## DAFTAR ISI
1. [Fondasi Infrastruktur](#1-fondasi-infrastruktur)
2. [Struktur Folder Aktual](#2-struktur-folder-aktual-v110--modular)
3. [Arsitektur URL & Routing](#3-arsitektur-url--routing)
4. [Mesin Publikasi Statis](#4-mesin-publikasi-statis)
5. [Sistem Penyimpanan Media](#5-sistem-penyimpanan-media)
6. [Siklus Hidup Undangan Terpadu](#6-siklus-hidup-undangan-terpadu-unified-lifecycle)
7. [Sistem Subdomain & Manajemen Onboarding](#7-sistem-subdomain--manajemen-onboarding)
8. [Tema & Template Engine](#8-tema--template-engine)
9. [Autentikasi & Otorisasi](#9-autentikasi--otorisasi)
10. [API Route Map](#10-api-route-map)
11. [Skema Database](#11-skema-database-30-model--18-enum--47-migrasi)
12. [File yang Tidak Terpakai / Warisan Google Drive](#12-file-yang-tidak-terpakai--warisan-google-drive)
13. [Panduan Kerja Agent AI](#13-panduan-kerja-agent-ai-mandatory-reading)
14. [Sistem Portofolio Mandiri](#14-sistem-portofolio-mandiri)
15. [Orkestrasi Multi-Payment Gateway & Dynamic Fee](#15-orkestrasi-multi-payment-gateway--dynamic-fee)
16. [Sistem Notifikasi Email & Faktur Transaksi](#16-sistem-notifikasi-email--faktur-transaksi)
17. [Arsitektur Infrastruktur & Deployment (VPS)](#17-arsitektur-infrastruktur--deployment-vps)
18. [Sistem Kas & Hasil Bisnis Terpadu](#18-sistem-kas--hasil-bisnis-terpadu-cashflow-hub)
19. [Pemantauan Server & Kesehatan Sistem](#19-arsitektur-pemantauan-server--kesehatan-sistem-monitoring-hub)
20. [Antarmuka Dasbor Klien](#20-arsitektur-antarmuka-dasbor-klien-modern-borderless-glowing-beam--sliding-magnetic-pill) — memuat subbagian berikut, yang nomornya historis:
    - 21.0 [Homepage Hero & Standar Aset WebP](#210--homepage-hero-device-mockup-architecture--webp-asset-standardization--200-kb)
    - 22.0 [Status Layanan & Pembatasan Registrasi](#220--arsitektur-status-layanan--pembatasan-registrasi--order-service-availability)
    - 23.0 [Sistem Pemasaran & Mitra Reseller](#230--arsitektur-sistem-pemasaran--mitra-reseller-kupon-publik-direct-wo-provisioning--potongan-langsung)
23. [3 Mode Struktural, Sub-Acara Dinamis & Isolasi Lintas Mode](#23-arsitektur-3-mode-struktural-abadi-sub-acara-dinamis--isolasi-lintas-mode-v700)
24. [Invarian Bisnis, Payment Barrier & VPS](#24-invarian-bisnis-mutlak-payment-barrier--vps-infrastruktur-v633)
25. [Hardening Produksi & Modul Keamanan](#25-hardening-produksi--modul-keamanan-v637-1-oktober-2026)
26. [Matriks Fitur Tema (historis, 39 tema per 1 Okt 2026)](#26-matriks-fitur-tema-hasil-render-mesin-nyata-1-oktober-2026)
27. [Riwayat Perubahan Terbaru (butir 86 ke atas; butir 1–85 di arsip)](#27-riwayat-perubahan-terbaru-butir-86-ke-atas)

---

## 1. FONDASI INFRASTRUKTUR

| Komponen | Detail |
|---|---|
| **Framework** | Next.js 16.4.6 (App Router, TypeScript strict) |
| **Runtime** | Node.js 22 di VPS (bukan Vercel/Edge Function) |
| **Database** | PostgreSQL 17 via Prisma ORM + `@prisma/adapter-pg` (**33 model, 18 enum, 55 migrasi**) |
| **ORM** | Prisma v7.9/7.10 (Konfigurasi URL via `prisma.config.ts`, bukan schema) |
| **Autentikasi** | NextAuth v5 (Auth.js Beta 32) — `Credentials` murni: Email + Kata Sandi (`bcrypt`) + OTP 6-digit SMTP (Klien) & Credential Admin (Google OAuth & `lib/auth.ts` sudah dihapus penuh) |
| **Penyimpanan Media** | Dual Mode: Cloudflare R2 (produksi) + Local `/uploads/` (development) via `lib/storage.ts` |
| **Image Processing** | `sharp` v0.35.5 (WebP compression, resize, auto-rotate, sharpening) |
| **Manajemen Proses** | PM2 |
| **Request Proxy** | `proxy.ts` di root (Next.js 16 file convention, Edge-compatible, async) |
| **Color Scheme** | Strictly Locked to Light Mode (`color-scheme: only light !important`, `<meta name="color-scheme" content="only light">`, warm ivory `#faf8f5`, proteksi total terhadap auto-inversi dark mode device/browser via W3C `only light` keyword) |

---

## 2. STRUKTUR FOLDER AKTUAL (v1.1.0 — Modular)

```
/ (Root Project)
├── app/
│   ├── (admin)/              # Panel Admin (dilindungi role ADMIN/SUPER_ADMIN + RBAC granular)
│   │   ├── layout.tsx        # Dynamic metadata layout (platform branding title & favicon)
│   │   └── admin/page.tsx    # Orchestrator dashboard admin (1.307 baris; tab modular di components/admin/)
│   │
│   ├── (client)/             # Area Client yang sudah login
│   │   └── dashboard/
│   │       ├── page.tsx      # Dashboard utama client
│   │       ├── layout.tsx    # Layout dengan sidebar navigasi & mobile dock
│   │       ├── guests/       # Buku tamu (+62 auto-format, impor CSV/XLSX; modal di components/client/guests/)
│   │       ├── invitation/   # Studio Editor 16 seksi (modular di components/client/studio/)
│   │       ├── moments/      # Pusat komando Live Moments & kuota (modular di components/client/moments/)
│   │       ├── rsvp/         # Manajemen RSVP, balasan tuan rumah & ucapan
│   │       ├── settings/     # Subdomain, custom domain, PIN, sandi & publish (modular di components/client/settings/)
│   │       └── setup/        # Wizard setup awal 3 mode (WEDDING, PERSONAL, EVENT)
│   │
│   ├── (public)/             # Halaman publik (tanpa autentikasi)
│   │   ├── [slug]/           # ← CANONICAL ROUTE UTAMA (flat slug)
│   │   │   ├── page.tsx      # Serve undangan HTML
│   │   │   ├── route.ts      # Redirect pintar relatif (EVENT_FINISHED → memories, ARCHIVED → portfolio/graceful)
│   │   │   ├── memories/     # Galeri momen tamu (real-time SSE)
│   │   │   ├── sharemoment/  # Kamera disposable & upload foto tamu (real-time)
│   │   │   ├── receptionist/ # Scanner QR tamu (Custom Domain & Canonical, dilindungi PIN)
│   │   │   ├── welcome/      # Layar Sapa TV real-time via PG LISTEN/NOTIFY
│   │   │   └── galery/       # Alias untuk memories
│   │   └── s/[subdomain]/    # Sub-routes untuk fitur interaktif via subdomain
│   │
│   ├── api/                  # 135 REST/SSE/Webhook route handlers (seluruh rute terhubung routeError)
│   │   ├── admin/            # 60 route (overview, orders, themes, master-editor, theme-builder, settings, finance, marketing, portfolio, monitoring)
│   │   ├── auth/             # 5 route (nextauth, otp/request, register, reset-password, set-password)
│   │   ├── client/           # 28 route (invitations, free-draft, guests, media, rsvps, upload, memories, custom-domain, checkout-bundle)
│   │   ├── partner/          # 11 route (Portal Mitra Reseller OTP/login, dashboard, clients, orders pay/status/proof)
│   │   ├── public/           # 13 route (settings, themes, music, qr, rsvp, memories, promo, resolve-custom-domain, version)
│   │   ├── payments/         # 5 route (checkout, confirm, qris/regenerate, upgrade, status-stream)
│   │   ├── receptionist/     # 4 route (verify-pin, guests, scan [300/min Wi-Fi venue], check-in)
│   │   ├── cron/             # 2 route (POST /api/cron/cleanup & POST /api/cron/backup + email alert SUPER_ADMIN)
│   │   ├── sse/              # 2 route (memories & welcome TV real-time)
│   │   └── health|orders|webhook|security|files/
│   │
│   ├── checkout/ payment/    # Halaman kasir & pembayaran (Midtrans QRIS/Snap + transfer manual)
│   ├── demo/ portfolio/      # Showroom 81 tema publik & etalase portofolio terisolasi
│   ├── login/ onboarding/    # Autentikasi Email + Kata Sandi + OTP SMTP & dispatcher onboarding
│   ├── partner/              # Portal Mitra Reseller / WO (modular di components/partner/)
│   ├── packages/             # Halaman paket harga & tombol Draf Gratis
│   ├── error.tsx             # React Error Boundary rute aplikasi
│   ├── global-error.tsx      # React Global Error Boundary root
│   ├── not-found.tsx         # Halaman 404 kustom ramah pengguna
│   ├── 403/ privacy/ terms/ refund/ contact/
│   ├── robots.ts / sitemap.ts / layout.tsx / page.tsx / globals.css / landing.css
│
├── components/               # React components modular (root)
│   ├── BrandLogo.tsx
│   ├── client/
│   │   ├── studio/           # StudioEditorContext, StudioLiveWorkspace, StudioModals, StudioFormControls, DresscodeStudioBlock, studioPresets + sections/ (6 file)
│   │   ├── settings/         # PublishLaunchpadSection, TechnicalSettingsSection
│   │   ├── moments/          # presets, MomentsStudioPanels, MomentsModals
│   │   ├── guests/           # GuestPageModals
│   │   └── GuestOpeningSetupModal.tsx / PrintableQRCardModal.tsx / UnifiedAddonModal.tsx / FreeDraftBanner.tsx
│   ├── partner/              # types, PartnerAuthScreen, PartnerClientTables, PartnerPaymentModal
│   ├── features/             # DisposableCameraViewfinder, GuestMomentClient, ReceptionistScannerClient, StaffLockScreen
│   └── admin/
│       ├── settings/         # types, AdminFinanceSettings, AdminPricingSettings, AdminIntegrationsSettings, AdminOperationalSettings
│       ├── demoStudio/       # DemoStudioContext, DemoVisualTab, DemoProfileTab, DemoStoriesTab, DemoNarrativesTab, DemoVendorsTab
│       ├── marketing/        # types, MarketingTables, MarketingModals
│       ├── AdminOverviewTab.tsx / AdminThemesTab.tsx / AdminDemoStudioModal.tsx / AdminSettingsTab.tsx / AdminMarketingTab.tsx
│       ├── AdminOrdersTab.tsx / AdminClientsTab.tsx / AdminInvitationsTab.tsx / AdminCustomDomainsTab.tsx
│       ├── AdminMonitoringTab.tsx / AdminCashflowTab.tsx / AdminPortfolioTab.tsx / AdminAboutSettings.tsx
│       └── AdminProfileSettings.tsx / AdminTeamManagement.tsx
│
├── lib/                      # Business logic & service layer
│   ├── themeEngine.ts        # ⭐ Facade mesin render tema (70 baris) -> lib/themeEngine/{shared,weddingComposer,modeComposers,universalSections}.ts
│   ├── renderTemplate.ts     # Injeksi data & runtime -> lib/renderTemplate/{runtimeAssets,clientRuntime}.ts
│   ├── themePaths.ts         # Peta folder tunggal 81 tema lintas 3 mode
│   ├── staticPublisher.ts    # ⭐ Bake HTML statis saat publish (disk + R2)
│   ├── invitationDraft.ts    # Piring draf undangan DB (invitation_drafts, enum EventType ketat)
│   ├── participantUtils.ts   # Parser & normalisasi partisipan 3 mode (safeParseParticipants)
│   ├── invitationUtils.ts    # Resolver nama, path, judul kalender & label slot 3 mode
│   ├── lifecycleCleanup.ts   # Cron cleanup terpadu, verifikasi NAS sebelum purge + $transaction
│   ├── lifecycleDates.ts     # Kalkulasi retensi & Free Draft dinamis (retention_free_draft_days)
│   ├── cache.ts              # Cache L1 + invalidasi lintas worker PM2 via PG LISTEN/NOTIFY (cache_invalidate)
│   ├── storage.ts            # Upload/delete file (R2, S3, atau Local switch env)
│   ├── sharedFiles.ts        # Validasi path SHARED_ROOTS (0 warning Turbopack)
│   ├── mailer.ts             # ⭐ Nodemailer invoice, OTP, & sendCronFailureAlertEmail (alert SUPER_ADMIN)
│   ├── settings.ts           # Single source of truth admin_settings dari DB
│   ├── planUtils.ts          # Pemetaan nama komersial paket (Serenade, Symphony, Eternity)
│   ├── domainUtils.ts        # URL builder & resolvePublicAppOrigin() HTTPS tunggal
│   ├── prisma.ts             # Prisma 7 client singleton (@prisma/adapter-pg)
│   ├── videoOptimizer.ts     # FFmpeg video compression
│   ├── escapeHtml.ts         # HTML escape utility
│   ├── rateLimit.ts          # Rate limiter PostgreSQL lintas worker PM2 (rateLimitDb)
│   ├── sseEmitter.ts         # Server-Sent Events emitter & PG LISTEN/NOTIFY dispatcher (state di globalThis, butir 128)
│   ├── gatewayRegistry.ts & gateways/ # Payment gateway 2-arah Midtrans
│   ├── paymentEvents.ts      # Lazy PG LISTEN/NOTIFY bus pembayaran anti self-echo
│   ├── upgradeHelper.ts      # Eksekutor upgrade paket & perpanjangan galeri (+30 hari)
│   ├── demoPublisher.ts / demoRegistry.ts
│   ├── databaseBackup.ts     # Hot-backup PostgreSQL (pg_dump custom .dump)
│   └── session.tsx           # Session provider wrapper (catatan: lib/auth.ts sudah dihapus permanen)
│
├── prisma/
│   ├── schema.prisma         # Skema database PostgreSQL 17 (33 model, 18 enum, 0 kolom legacy)
│   ├── migrations/           # 55 migrasi kronologis (terakhir: 20261206181500_drop_memories_max_contributors)
│   ├── defaultSettings.ts    # 124 pengaturan bawaan sistem
│   └── seed.ts               # Script seed non-destruktif
│
├── prisma.config.ts          # Konfigurasi Prisma 7 DB URL
│
├── themes/                   # Template HTML tema undangan (81 Tema Fisik Lintas 3 Mode Kategori Acara)
│   ├── _blueprints/          # 3 Master Blueprints Mandiri per EventType (wedding, personal, event)
│   ├── wedding/              # 34 Tema Pernikahan (Minimalist 6, Modern 13, Traditional 15)
│   ├── personal/             # 37 Tema Personal & Keluarga (Minimalist 14, Modern 14, Traditional 9)
│   └── event/                # 10 Tema Acara & Event Umum (Minimalist 3, Modern 6, Traditional 1)
│
├── public/
│   ├── published/ids/        # ⭐ Output HTML statis kanonikal per invitationId (+ salinan R2)
│   ├── uploads/              # Media upload lokal (invitations/, guest-memories/, themes-builder/)
│   ├── portfolio/            # Klon statis portofolio terisolasi
│   ├── assets/               # Aset statis sistem (termasuk /assets/ornaments/background/)
│   ├── demo/                 # Preview tema HTML (runtime cache, di luar Git)
│   ├── downloads/ / music/ / fonts/ / css/
│
├── scripts/                  # QA suites, cron-cleanup, themes:sync, check-migrations, e2e-golive
├── docs/                     # Dokumentasi lengkap (lihat indeks di docs/README.md)
├── proxy.ts                  # ⭐ Edge request proxy & routing utama (Next.js 16)
├── auth.ts / auth.config.ts  # NextAuth v5 (Credentials tunggal; Google OAuth dihapus total)
├── README.md / AGENTS.md / CLAUDE.md / deploy.sh
└── tsconfig.json / package.json / next.config.ts
```

---

## 3. ARSITEKTUR URL & ROUTING

### 3.1 — Tiga Format URL & Relasi ke URL Asli

```
FORMAT 1 — Subdomain (Sementara Menjelang & Saat Acara, H + subdomain_grace_days)
  URL  : dimas-clarissa.luxenary.id
  Flow : Middleware deteksi host = subdomain → Menunjuk ke Endpoint URL Asli
  Notes: Setelah acara + subdomain_grace_days, file HTML dihapus dan subdomain dilepas ke pool (subdomain = null).

FORMAT 2 — URL Asli / Canonical Flat Slug (SATU-SATUNYA PINTU UTAMA / Single Source of Truth)
  URL  : luxenary.id/dimas-clarissa-030326
  Flow : Endpoint inti Next.js (/[slug] dan /[slug]/memories).
  Notes: Selalu aktif selama masa retensi. Setelah acara selesai (EVENT_FINISHED), URL asli inilah
         yang otomatis beralih peran menyajikan Galeri Kenangan Tamu (/memories).

FORMAT 3 — Custom Domain Klien (Termasuk dalam Paket / Terhubung Langsung)
  URL  : dimas-clarissa.com (domain pribadi milik klien)
  Flow : Middleware deteksi isCustomDomain → Fetch /api/public/resolve-custom-domain
         → Internal rewrite ke Endpoint URL Asli (/[slug] atau /[slug]/memories)
  Notes: Custom Domain dapat dipasang langsung oleh klien dari menu Pengaturan (bebas/termasuk paket).

FORMAT TAUTAN NAMA TAMU (Clean Guest Path Routing Tanpa Embel-Embel)
  Subdomain     : https://dimas-clarissa.luxenary.id/Budi-Santoso
  Custom Domain : https://dimas-clarissa.com/Budi-Santoso
  Flow          : Middleware mendeteksi path tunggal /[namaTamu], melakukan internal rewrite
                  ke URL undangan dengan parameter to=Budi-Santoso tanpa merubah tampilan address bar browser.
```

> **Proteksi Subdomain Khusus (`RESERVED_SUBDOMAINS`):**  
> Subdomain sistem (`cdn` untuk Cloudflare R2, `admin`, `api`, `auth`, `receptionist`, `dashboard`, `demo`, `login`, `checkout`, `pay`, `app`, `www`, `cname`, `host`, `alias`, `invite`, `static`, `assets`, `media`, `storage`, `r2`, `s3`, serta nama berisiko phishing `secure`, `bayar`, `payment`, `billing`, `account`, `verify`, `official`, `wa`, `whatsapp`, `help`) dikunci secara terpusat di `lib/domainUtils.ts`, divalidasi ketat pada endpoint pembuatan/pembaruan undangan (`create` & `[id]`), serta dilewati di `proxy.ts` sehingga tidak dapat diklaim oleh klien atau di-rewrite ke portal undangan.


### 3.2 — Format invitationSlug (Sistem Baru Sept 2026)

```
Format   : {panggilan pria}-{panggilan wanita}-{DDMMYY}   (pernikahan)
           {panggilan}-{birthday|khitan|aqiqah|wisuda}-{DDMMYY}, {judul}-{DDMMYY} (gathering)
Contoh   : dimas-clarissa-030326
Collision: + kota → dimas-clarissa-030326-jakarta
Extreme  : + random 4char → dimas-clarissa-030326-jakarta-x7k
```

> **PENTING:** `invitationSlug` adalah `@unique` di Prisma schema dan dibangun sekali oleh `buildBaseSlug`
> (`POST /api/client/invitations/create`) dari `participantNames(eventType, participantsJson)`. Kolom `groomSlug`/`brideSlug`
> sudah dihapus (migrasi `20261010140000_participants_single_source`).

### 3.3 — Sub-routes Publik

```
/{slug}/memories      → Galeri foto tamu (SSR, realtime SSE)
/{slug}/sharemoment   → Upload foto tamu hari H
/{slug}/galery        → Alias untuk memories
/{subdomain}.domain/memories     → Sama tapi via subdomain
/{subdomain}.domain/receptionist → Scanner QR (PIN-protected)
/{subdomain}.domain/sharemoment  → Upload via subdomain
```

### 3.4 — Platform Exclusions & Anti-Rewrite Loop di `proxy.ts`
Seluruh rute sistem platform dikelompokkan dalam array `PLATFORM_EXCLUSIONS` (`/contact`, `/privacy`, `/terms`, `/refund`, `/how-it-works`, `/demo`, `/portfolio`, `/packages`, `/checkout`, `/login`, `/onboarding`, `/dashboard`, `/admin`, `/api`, `/_next`, `/static`, `/s/`, `/sharemoment`, `/memories`). Rute-rute ini dilewati langsung (`NextResponse.next()`) tanpa di-intercept oleh *Flat Slug Routing* untuk mencegah siklus rekursif (*infinite rewrite loop*) dan error 403/1000 pada reverse proxy/CDN.

### 3.5 — Middleware Logic Flowchart

```
Request masuk
    │
    ├─ /admin/login          → Redirect jika sudah login sebagai Admin
    ├─ /login                → Redirect ke dashboard jika client login
    ├─ /admin/**             → Guard: hanya ADMIN/SUPER_ADMIN
    ├─ /dashboard/**         → Guard: hanya Client (non-Admin)
    │
    ├─ Host = subdomain milik kita (e.g. dimas-clarissa.luxenary.id)
    │   ├─ /                 → Rewrite → /s/{subdomain} (route handler)
    │   ├─ /memories         → Rewrite → /s/{subdomain}/memories
    │   ├─ /receptionist     → Rewrite → /s/{subdomain}/receptionist
    │   ├─ /sharemoment      → Rewrite → /s/{subdomain}/sharemoment
    │   ├─ /s/{subdomain}[/memories|/sharemoment|/receptionist|/galery|/gallery]
    │   │                    → Redirect 307 ke bentuk pendek di host yang sama (tautan di HTML terbit dan halaman /s/ berbentuk ini)
    │   └─ /{guest}          → Rewrite → /s/{subdomain}?to={guest}
    │
    ├─ Host = custom domain klien (e.g. dimas-clarissa.com) — INFRASTRUKTUR SIAP
    │   └─ Fetch resolve-custom-domain API → dapat subdomain → rewrite
    │
    └─ Root domain path (e.g. luxenary.id/dimas-clarissa-030326)
        ├─ /{slug}                    → Route handler /[slug]/route.ts (serve from published/ids/)
        └─ /{slug}/memories|sharemoment → NextResponse.next() (ke Next.js page)
```

### 3.6 — Pre-Flight Final Review Checklist & Smart Audit Protocol (Zero Data Bolong)

Sebelum undangan dapat dirilis (`PUBLISHED`), sistem menerapkan evaluasi sekuensial 10 komponen data pada panel Pengaturan (`/dashboard/settings`):

1. **Prinsip Hubungan Sakelar (*Toggle*) & Kewajiban Data:**
   - **Seksi Wajib Mutlak (Tanpa Sakelar):** Subdomain, Tema, Nama Kedua Mempelai, Tanggal Acara, Lokasi & Waktu, PIN Panitia. Wajib terisi 100%.
   - **Seksi Bersakelar (`showGallery`, `showStory`, `showGift`, `showMusic`):**
     - Jika **AKTIF (Toggle ON)**: Data wajib ada isinya. Jika kosong $\rightarrow$ verifikasi gagal (**HALT**).
     - Jika **NONAKTIF (Toggle OFF)**: Tampil pada radar pemindai dengan status **`Nonaktif (Dilewati)`** $\rightarrow$ verifikasi **LOLOS**.
2. **Data Awal Bersih & Peran `placeholder`:**
   - Database awal murni kosong (`null` atau `[]`) tanpa data contoh/dummy buatan agar mesin audit dapat mendeteksi kekosongan dengan akurasi 100%.
   - Input formulir Studio Editor menggunakan atribut HTML `placeholder="..."` sebagai pemandu visual elegan bagi klien tanpa mencemari nilai data asli.
3. **Pre-Flight Gatekeeper Checklist (6 Instrumen URL):**
   - Begitu audit lolos, sistem menyajikan kartu review 6 instrumen URL terpisah:
     1. **Pintu Utama / URL Asli:** `https://luxenary.id/{invitationSlug}` (Single Source of Truth permanen)
     2. **Subdomain Eksklusif:** `https://{subdomain}.luxenary.id` (atau Custom Domain klien)
     3. **Simulasi Tautan Tamu:** `https://{subdomain}.luxenary.id/?to=Nama+Tamu` (Uji coba personalisasi nama tamu)
     4. **Portal Resepsionis & QR:** `https://{subdomain}.luxenary.id/receptionist` (Validasi PIN Panitia)
     5. **Galeri Kenangan Tamu:** `https://{subdomain}.luxenary.id/memories` (Live Album Kenangan Tamu)
     6. **Form Kamera Tamu:** `https://{subdomain}.luxenary.id/sharemoment` (Input foto momen tamu langsung)
   - **Mode Preview DRAFT:** Sebelum status `PUBLISHED`, tombol "Buka Web" menyertakan `?preview=<token>` sehingga klien dan panitia dapat menguji coba tampilan dan fitur tanpa membuka akses publik prematur. Parameter hanya sah bila berisi token pratinjau HMAC valid (`lib/previewAccess.ts`, terikat satu undangan, berlaku 6 jam, diterbitkan oleh `GET /api/client/invitations/[id]` kepada pemilik atau admin), atau `?preview=true` dengan sesi pemilik/admin pada host yang sama dengan login. Tanpa itu rute publik memperlakukan permintaan sebagai biasa (DRAFT menjawab 403, `TAKEN_DOWN` menjawab 410).
   - Tombol **"Rilis Undangan Resmi"** terkunci (*disabled*) hingga ke-6 checkbox konfirmasi dicentang oleh klien.

---

## 4. MESIN PUBLIKASI STATIS

**File:** `lib/staticPublisher.ts`

Saat client menekan tombol "Publish", sistem memanggil `buildAndSavePublishedHtml(invitationId)`:

```
1. Query semua data undangan dari DB (themeId, nama, foto, acara, dll)
2. Compose data via themeEngine.composeTemplateData()
3. Render HTML via renderTemplateFile() → HTML lengkap + inline CSS/JS
4. Inject Open Graph meta tags
5. Simpan ke SATU lokasi (Single Source of Truth by ID):
   a. public/published/ids/{invitationId}.html  → Single canonical file
6. Simpan secara instan ke L1 Memory Cache (`publishedHtmlCache`) untuk akses berkecepatan mikro-detik (<0.05ms)
7. Return HTML string
```

**Saat Unpublish/Hapus**, `deletePublishedHtml(invitationId)` menghapus file HTML publikasi canonical (`public/published/ids/{invitationId}.html`) sekaligus menginvaliasi L1 memory cache. Saat penghapusan akun/undangan permanen (misal via `DELETE /api/admin/users`), piring undangan (tabel `invitation_drafts`) ikut terhapus lewat FK cascade, dan sistem membersihkan direktori media fisik (`public/uploads/invitations/{invitationId}/`) secara rekursif tanpa mengganggu klon portofolio statis yang tersimpan mandiri.

**KRITIS:** File HTML ini adalah satu-satunya yang disajikan ke tamu. Tidak ada SSR/API aktif untuk tamu saat undangan sudah published.

### 4.1 In-Memory Bounded Caching Layer (`lib/cache.ts`)
Untuk menjamin stabilitas produksi jangka panjang dan menahan lonjakan trafik (*traffic spikes*) ribuan tamu serentak, platform mengintegrasikan modul memory cache berbatas (*bounded in-memory cache*):
1. **`masterTemplateCache` (TTL 1 Jam):** Membaca berkas template HTML tema dari disk hanya 1x per proses di mode produksi. Di mode development (`NODE_ENV !== "production"`), pembacaan selalu langsung ke disk. Selain itu, sinkronisasi tema (`/api/admin/themes/sync`) dan kompilasi Demo Studio secara otomatis memanggil `masterTemplateCache.clear()` untuk menjamin file demo statis selalu mencerminkan revisi template master terbaru.
2. **`publishedHtmlCache` (TTL 5 Menit):** Menyimpan berkas HTML publikasi kanonikal di RAM. Kunjungan tamu dilayani langsung dari memori tanpa pembacaan berkas disk berulang.
3. **`invitationLookupCache` (TTL 60 Detik):** Memetakan resolusi routing publik (`slug` dan `subdomain`) ke status dan metadata undangan. Menghilangkan 99% query redundan ke basis data PostgreSQL saat ribuan tamu mengklik tautan undangan WhatsApp secara bersamaan. Di-invalidate seketika saat undangan di-publish atau diedit di Studio Klien.
4. **Health Check Enterprise (`GET /api/health`):** Endpoint verifikasi status kesehatan sistem bagi reverse proxy Caddy, probe Kubernetes, dan monitoring uptime (melacak uptime, database latency ping `SELECT 1`, pemakaian memori RSS/heap, metrik ukuran cache, serta status driver rate limiter & error tracker).

### 4.2 Structured Logging, Error Tracking & Multi-Driver Rate Limiting
Untuk memastikan stabilitas operasional SaaS di lingkungan produksi skala industri:
1. **Structured NDJSON Logger (`lib/logger.ts`):** Menggantikan log teks mentah dengan format Newline Delimited JSON di lingkungan produksi. Setiap event mencatat `timestamp` ISO-8601, `level` (`debug`, `info`, `warn`, `error`), `context`, `message`, dan `data` metadata kontekstual (misal `orderId`, `trxStatus`, `planType`). Siap diindeks oleh PM2, Datadog, Vector, Grafana Loki, atau CloudWatch.
2. **Centralized Error Tracking (`lib/errorTracker.ts`):** Menangkap exception operasional dan runtime, menyaring data sensitif (*PII and credential masking* seperti password, pin, auth token, dan server key), serta secara non-blocking mengirim error envelope ke Sentry API jika `SENTRY_DSN` terkonfigurasi pada environment.
3. **Multi-Driver Distributed Rate Limiting (`lib/rateLimit.ts`):** Mengadopsi arsitektur 3-tier cascade yang fleksibel:
   - **Tier 1 (Redis REST):** Jika `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` tersedia, query atomik dijalankan via Redis HTTP pipeline (`INCR` + `EXPIRE`), melepaskan PostgreSQL dari 100% beban disk I/O request counter.
   - **Tier 2 (PostgreSQL Atomic UPSERT):** Jika Redis tidak dikonfigurasi, rate limiter berjalan di level engine basis data via tabel `rate_limit_counters` (`INSERT ... ON CONFLICT DO UPDATE`).
   - **Tier 3 (In-Memory Bounded Map):** Fallback darurat jika koneksi basis data terputus agar endpoint publik tidak mati total.

---

## 5. SISTEM PENYIMPANAN MEDIA

**File:** `lib/storage.ts`

```
Storage provider ditentukan oleh environment variable:
  STORAGE_PROVIDER=r2    → Upload ke Cloudflare R2 (S3-compatible SDK v3)
  STORAGE_PROVIDER=local → Upload ke public/uploads/ (default development)
  (Mendukung juga STORAGE_PROVIDER=s3 untuk AWS S3 standar)

Fungsi utama di lib/storage.ts:
  uploadFile(buffer, relativePath, mimeType) → URL publik (R2 URL atau /uploads/...); undangan DRAFT juga langsung ke R2 sejak 18 Nov 2026
  deleteFile(publicUrl)                                   → Hapus file: R2 hanya di bawah base URL publik tanpa segmen `..`; lokal hanya di dalam public/uploads (resolveLocalUploadPath)
  isInvitationOwnedUpload(url, invitationId)              → true hanya untuk berkas di folder undangan itu; syarat sebelum media slot dihapus
  streamMemoriesToZip(archive, invitationId)              → Stream ZIP foto tamu langsung dari R2 (zero disk RAM)
  syncDraftToR2(invitationId)                             → Migrasi otomatis aset lokal ke R2 saat publish: tabel media, musicUrl, dan sejak 29 Okt 2026 juga URL unggahan di featureSettings (gambar QRIS amplop, logo vendor) yang dulu tertinggal di disk VPS; hanya berkas milik undangan itu. Diuji pada bucket R2 asli (9/9 berkas, HTML tanpa rujukan /uploads); regresi __tests__/unit/syncDraftToR2.test.ts
  deleteInvitationBucketObjects(invitationId)             → Hapus semua objek R2 berawalan invitations/<id>/ (ListObjectsV2 berhalaman, lalu DeleteObject per kunci); mengembalikan jumlah objek. Dipanggil removeInvitationFiles (hapus klien, reset jenis acara) dan archiveExpiredInvitation saat arsip NAS aktif. Sebelum 29 Okt 2026 QRIS, logo vendor, dan musik unggahan yang tidak tercatat di tabel media tertinggal di bucket selamanya. Foto tamu ada di guest-memories/<id>/ dan tidak tersentuh. Karena itu POST /api/admin/portfolio kini juga menyalin setiap URL milik undangan yang dirujuk HTML (bukan hanya tabel media dan musicUrl), agar logo vendor dan QRIS di portofolio tidak rusak setelah arsip. Regresi __tests__/unit/deleteInvitationBucketObjects.test.ts dan __tests__/integration/portfolioMetadata.test.ts
```

---

## 6. SIKLUS HIDUP UNDANGAN TERPADU (UNIFIED LIFECYCLE)

```
[DRAFT] ──→ [PUBLISHED] ──→ [EVENT_FINISHED] (H+1 atau Manual Switch ke /memories)
                                 │
                                 ├── URL publik otomatis dialihkan ke /memories (Dual-Mode Route Switcher)
                                 ├── Formulir upload foto tamu tetap aktif hingga masa retensi / kunci manual
                                 ├── Tamu & Klien unduh koleksi foto via JSZip (aman dari beban VPS)
                                 └── Opsi perpanjangan masa simpan (+30 Hari / +1 Tahun via Add-on QRIS)
                                 │
                                 ▼ (acara utama + retention_cleanup_days [bawaan 30 hari] atau galleryExpiresAt)
                            [ARCHIVED]
                                 ├── Foto momen tamu di R2 & lokal dihapus; RSVP dibersihkan demi privasi
                                 ├── Arsip mandiri diverifikasi dulu (bila NAS aktif), baru HTML published & media inti dihapus
                                 ├── Zero Account Deletion: Akun klien (User) tetap tersimpan abadi (<1 KB)
                                 ├── No Portfolio Deletion: Portofolio admin tidak pernah disentuh
                                 └── Dasbor Klien beralih ke 1 Halaman Rangkuman & Arsip Digital (Closing Memorial)
```

Empat jam retensi **terpisah**, seluruhnya dihitung dari **awal hari acara utama** (`isPrimary`; bila tidak ada, acara pertama bertanggal) pada **zona waktu acara** (WIB +07:00, WITA +08:00, WIT +09:00) oleh `lib/lifecycleDates.ts`:

| Jam | Setting admin (bawaan) | Efek |
|---|---|---|
| EVENT_FINISHED | tetap H+1 | `PUBLISHED` menjadi `EVENT_FINISHED` pada awal hari berikutnya menurut zona acara |
| Subdomain | `subdomain_grace_days` (7) | Subdomain kembali ke pool; sesudahnya URL yang dipakai adalah slug. Rute `/s/` mengalihkan ke slug |
| Galeri | `retention_cleanup_days` (30), atau `galleryExpiresAt` (add-on perpanjangan) hanya bila lebih lambat dari batas bawaan itu | Foto tamu dibersihkan agar R2 lega, undangan menjadi `ARCHIVED` |
| Arsip | `nas_archive_retention_days` (365) | Arsip mandiri undangan dibersihkan setelah masa ini |
| Custom domain | `retention_custom_domain_days` (365) | Resolver custom domain berhenti melayani; undangan `ARCHIVED` tetap tampil di domain klien selama masa ini bila salinan arsip tersedia (lihat bagian 25 butir 13) |
| Draf Gratis | `retention_free_draft_days` (14) & `free_draft_max_photos` (3) | Draf gratis tanpa order (`isFreeDraft = true`) dibatasi kuota foto dinamis dan dibersihkan otomatis oleh cron setelah masa uji coba berakhir |

Nilai bawaan di atas adalah bawaan kode/seed; nilai aktif selalu dari Admin Setting. Seluruh perhitungan tanggal memakai satu modul (`lib/lifecycleDates.ts`), sehingga tidak ada lagi patokan "acara terakhir", `parsed[0]`, atau UTC tengah malam.

### 6.1 — Status Undangan (Enum `InvitationStatus` di DB)
- `DRAFT` — Masih dalam pengaturan, URL publik belum aktif, download ZIP dinonaktifkan.
- `PUBLISHED` — URL publik aktif, file HTML statis telah di-bake ke disk (`/published/`). Tamu dapat mengirim foto momen dan RSVP.
- `EVENT_FINISHED` — Acara utama selesai; URL publik otomatis menyajikan **Galeri Kenangan Tamu (`/memories`)** (baik lewat mode AUTO H+1 pasca-acara maupun toggle MANUAL dari Studio Seksi 14).
- `TAKEN_DOWN` — Diturunkan oleh Admin karena pelanggaran (aksi `TAKE_DOWN` di tab Projek Undangan, wajib beralasan, tercatat di `admin_audit_logs`). Rute publik menjawab 410 dan klien tidak dapat menayangkannya kembali sendiri; Admin membukanya lewat `REOPEN` (kembali `PUBLISHED`).
- `ARCHIVED` — Diarsipkan setelah jam galeri (`retention_cleanup_days` pasca acara utama atau `galleryExpiresAt`) berakhir. Foto dihapus dari cloud storage R2, subdomain dilepas ke pool umum, dan dasbor klien bertransformasi menjadi 1 Halaman Penutup & Pusat Unduhan Rekapitulasi (.CSV).

### 6.2 — Cron Cleanup (`POST /api/cron/cleanup`, `npm run cron:cleanup`)
Cron job dilindungi oleh header `Authorization: Bearer <CRON_SECRET>` atau sesi Admin. Rute dan skrip memanggil **satu implementasi** yang sama, `runLifecycleCleanup` di `lib/lifecycleCleanup.ts` (opsi `dryRun`: `?dryRun=true` atau `--dry-run`). Tanpa `CRON_SECRET`, request tanpa sesi admin ditolak 401; crontab yang gagal terotorisasi tidak akan berjalan, jadi periksa keluarannya:
1. **Empat jam terpisah (lihat tabel di bagian 6):**
   - `PUBLISHED` menjadi `EVENT_FINISHED` pada awal hari setelah acara utama (zona waktu acara).
   - Subdomain dikembalikan ke pool pada acara utama + `subdomain_grace_days` (bila `subdomain_auto_recycle` aktif); status apa pun `EVENT_FINISHED`/`ARCHIVED`/`TAKEN_DOWN`.
   - Pada acara utama + `retention_cleanup_days` (atau `galleryExpiresAt`): bila NAS aktif arsip mandiri disinkronkan dan **diverifikasi lebih dulu**; hanya jika berhasil foto tamu R2/lokal, HTML published, draft lokal, dan media inti R2 dihapus lalu status undangan diubah menjadi `ARCHIVED` (`memoriesUploadLocked = true`). Catatan teks `Rsvp` (doa/ucapan), `Guest`, dan `GiftClaim` tetap dipertahankan agar statistik dan ekspor CSV pada layar `ARCHIVED` klien selalu dapat diunduh. Bila arsip gagal, tidak ada data (termasuk foto tamu) yang terlanjur dihapus dan undangan dicoba lagi pada eksekusi berikutnya (tercatat di `archiveFailures`).
   - Pada acara utama + `nas_archive_retention_days`: folder arsip dibersihkan.
   - Custom domain tidak diproses cron: `GET /api/public/resolve-custom-domain` berhenti melayani setelah acara utama + `retention_custom_domain_days`.
   - Peringatan email retensi H-3 dikirim sekali sebelum jam galeri berakhir; tanggalnya diformat pada zona waktu acara.
2. **Kebijakan Nol Penghapusan Akun (Zero Account Deletion Policy):**
   - Akun klien (`User`) di database PostgreSQL berukuran sangat kecil (<1 KB) dan **TIDAK PERNAH DIHAPUS**.
   - Klien tetap dapat login kapan saja ke dasbor untuk melihat rangkuman acara dan mengunduh rekapan doa restu.
3. **Portofolio Admin Abadi (Zero Portfolio Deletion Policy):**
   - Portofolio showcase (`public/portfolio/`) adalah aset promosi abadi milik admin dan tidak terpengaruh oleh pembersihan undangan klien.
4. **Demo statis basi:** rute yang sama memanggil `recompileStaleStaticDemos()` (`lib/demoPublisher.ts`) agar tanggal acara demo bergulir tetap di masa depan; demo aktif yang berkasnya berumur > 7 hari dikompilasi ulang (bagian 27 butir 56).

### 6.3 — Arsitektur URL Bersih & Mandiri (Unhijacked Clean URLs)
- **Pemisahan URL Modul Fungsional:** Sistem menerapkan arsitektur URL bersih tanpa pembajakan rute (*zero route-hijacking*):
  - **Halaman Web Undangan (`/[slug]` atau `/s/[subdomain]`):** Selalu menyajikan halaman undangan pernikahan penuh secara konsisten sepanjang masa aktif layanan.
  - **Kamera Momen Tamu (`/[slug]/sharemoment` atau `/s/[subdomain]/sharemoment`):** Portal kamera disposable khusus bagi tamu untuk mengabadikan momen candid.
  - **Galeri Kenangan Tamu (`/[slug]/memories` atau `/s/[subdomain]/memories`):** Album foto candid tamu pasca-acara yang dilengkapi tombol navigasi bersih `← Kembali ke Undangan`.
  - **Seksi 14 Studio Editor:** Murni toggle aktivasi/deaktivasi seksi (`showGuestMemories: true/false`) di dalam web undangan, selaras dengan seksi lainnya (RSVP, Cerita Cinta, Rekening).

### 6.3.2 — Siklus Jadwal Buka Kamera Momen Tamu (`/sharemoment`), Layar Pembuka Editorial, & Studio Cetak QR

1. **Layar Pembuka Editorial (Editorial Pre-Camera Opening Screen — `GuestMomentOpening.tsx`):**
   - **Anti-Aggressive Permission Guard:** Tamu yang membuka link atau memindai QR code tidak langsung ditembak oleh browser request kamera `getUserMedia()`. Halaman menyambut tamu terlebih dahulu dengan tampilan sambutan editorial yang estetik. Sensor kamera hanya diaktifkan setelah tamu menekan tombol **"Mulai motret →"**.
   - **3 Model Pilihan Layar Opening:**
     1. `editorial_showcase`: Frame foto lengkung 4:5 di tengah, tipografi bold editorial serif, cap tanggal retro, dan tombol kapsul gelap (Desain Morements).
     2. `cinematic_hero`: Foto mempelai fullscreen dengan gradient vignette dramatis dan floating glassmorphism action card.
     3. `polaroid_nostalgia`: Frame foto polaroid instan miring dengan stempel tanggal analog di sudut bawah foto.
   - **Sinkronisasi Jadwal Hari H & Countdown:** Jika diakses sebelum jam acara (`now < startTime`), layar menampilkan *live countdown* pembukaan kamera dan info jadwal resmi (dapat di-bypass dengan `?test=true` untuk simulasi klien).

2. **Studio Desain Kartu Meja & Standing Banner Barcode (`PrintableQRCardModal.tsx`):**
   - **4 Format Ukuran Standar Percetakan:**
     1. **A3 (29.7 × 42.0 cm):** Standing Easel Banner / Welcome Sign di samping meja resepsionis atau gerbang masuk ballroom.
     2. **A4 (21.0 × 29.7 cm):** Table Standee Akrilik di meja buffet, meja kado, atau meja photobooth.
     3. **A5 (14.8 × 21.0 cm):** Tent Card Meja Lipat Segitiga di atas masing-masing meja tamu VIP.
     4. **4R (10.2 × 15.2 cm):** Mini Akrilik untuk meja bundar (*round table*).
   - **4 Model Desain Kartu Cetak:**
     1. `warm_editorial`: Palet warm ivory, bingkai rounded, QR vector tajam, tipografi serif bold.
     2. `modern_minimalist`: Monokrom studio putih bersih, garis pemisah hairline, crosshair presisi.
     3. `royal_heritage`: Bingkai kubah emas (gold arch), palet champagne, tipografi roman klasik.
     4. `retro_polaroid`: Frame foto instan vintage dengan stempel stiker dan cap tanggal retro.
   - **Kustomisasi Foto Opening & Teks Mandiri:** Klien dapat mengunggah foto vertikal khusus untuk layar opening (`featureSettings.memoriesCoverPhoto`), serta menyesuaikan eyebrow header dan petunjuk tamu.
   - **Ekspor Resolusi Tinggi 300 DPI:** Generator merender layout kartu ke Canvas beresolusi cetak tinggi (2480×3508px) untuk hasil print yang tajam tanpa pecah, serta integrasi `@media print` untuk cetak langsung via browser.

3. **Penyelarasan Kartu Dasbor Klien:**
   - Menghapus kartu duplikat Galeri Kenangan di grid navigasi cepat atas dan memfokuskan grid menjadi **3 kolom bersih (`md:grid-cols-3`)**: Studio Editor, Buku Tamu, dan RSVP.
   - Tombol **"Studio Cetak Kartu & Banner"** tersedia langsung pada kartu *QR Guest Moment* di dasbor klien untuk memudahkan klien merancang dan mencetak materi dekorasi meja kapan saja (baik status DRAFT maupun PUBLISHED).
   - Seluruh instrumen pemantauan, tautan album publik, masa simpan, dan unduh ZIP terpusat penuh di Seksi 5 Dasbor Klien.

### 6.4 — Dasbor Klien 1 Halaman Rangkuman & Arsip Digital (`/dashboard` saat `ARCHIVED`)
Ketika undangan telah berstatus `ARCHIVED`, dasbor klien secara otomatis beralih menjadi 1 halaman memorial eksklusif:
- **Surat Penutup Hangat (Closing Memorial Letter):** Ucapan terima kasih dan apresiasi kepada kedua mempelai atas terselenggaranya pernikahan dengan sempurna.
- **Ringkasan Eksekutif & Statistik Acara (4 Kartu Metrik):** Total Doa & Ucapan Restu, Total Tamu Hadir (Pax), Total Buku Tamu, dan Tanggal Pelaksanaan Acara.
- **Pusat Unduhan Arsip Digital (Download Center):**
  - Unduh Rekapan Doa & Ucapan Tamu format `.CSV` (`/api/client/invitations/[id]/export?type=wishes`).
  - Unduh Rekapitulasi Kehadiran & RSVP format `.CSV` (`/api/client/invitations/[id]/export?type=guests`).
- **Kartu Vault Undangan Kenangan (Cold Vault Archive):** Pengantin dapat membuka kembali undangan digital asli mereka yang tersimpan mandiri di Cold Storage NAS kapan saja via tautan kanonikal abadi `luxvite.id/[invitationSlug]`, lengkap dengan tombol *Buka Undangan* dan *Salin Tautan*.
- **Tanpa Tombol Menyesatkan:** Tidak ada tombol "Buat Undangan Baru" dan tidak ada tombol "Reaktivasi" (karena foto galeri tamu sudah dibersihkan permanen dari server).

### 6.5 — Layanan Tambahan (Add-Ons) & Perpanjangan Masa Aktif
1. **Perpanjangan Galeri (+30 Hari) (`orderType: GALLERY_EXTENSION`):**
   - Menambah 30 hari di atas jam galeri yang berlaku (`extendGalleryExpiry` di `lib/lifecycleDates.ts`, satu-satunya rumus untuk add-on klien, upgrade, dan aksi admin) via QRIS (harga `gallery_extension_price_per_month`). Hanya jam galeri yang berubah; jam subdomain, arsip, dan custom domain tidak ikut berubah.
   - Aturan checkout (`checkout-bundle`): hanya pada H-7 sebelum jam galeri berakhir dan maksimal 1 kali per undangan. Varian "+1 Tahun" yang ada di dokumen lama tidak diimplementasikan di kode.
2. **Custom Domain Pribadi:**
   - Fitur gratis dan opsional pada paket dengan kapabilitas `custom_domain`. Masa aktifnya `retention_custom_domain_days` sejak acara utama, mengikuti gerbang slug (tidak terkait perpanjangan galeri).

### 6.6 — Smart Fallback Lifecycle Routing (`app/(public)/[slug]/route.ts`)
1. **Fase Acara Selesai (`EVENT_FINISHED` / H+7 Pasca-Acara):**
   - **Paket dengan kapabilitas `guest_memories`:** Pengunjung yang mengakses `/[slug]` otomatis dialihkan ke Galeri Kenangan Tamu (`/[slug]/memories`).
   - **Paket tanpa `guest_memories`:** Pengunjung disajikan layar penutup resmi yang anggun (*Graceful Event Closed Page*) bertema dark luxury yang berisi ucapan terima kasih tulus dari kedua mempelai, tanpa diarahkan ke galeri kosong.
2. **Fase Arsip (`ARCHIVED`)**, urutan keputusan admin:
   - **Prioritas 1 (Portofolio Admin):** bila undangan dijadikan portofolio (`hasPortfolio(slug)`), pengunjung dialihkan (*HTTP 307*) ke `/portfolio/[slug]`.
   - **Prioritas 2 (Cold Storage NAS / Luxenary Vault):** bila NAS aktif, berkas arsip ada, dan masih dalam `nas_archive_retention_days` sejak acara utama, HTML mandiri disajikan langsung (HTTP 200) dan aset di-stream dari `/archives/[slug]/assets/[file]` ([lib/nasArchive.ts](../lib/nasArchive.ts)).
   - **Prioritas 3 (Fallback Beranda):** tanpa portofolio dan tanpa arsip yang berlaku (NAS nonaktif, belum ada, atau masa arsip habis), pengunjung dialihkan (*HTTP 307*) ke `/`.
   - Slug adalah gerbang tetap. Custom domain di-rewrite proxy ke slug. Subdomain (`/s/[subdomain]`) yang berstatus `ARCHIVED` atau melewati `subdomain_grace_days` dialihkan ke slug, dan subdomain dikembalikan ke pool.

### 6.7 — Arsitektur Penyimpanan Bertingkat: Hot Storage (Cloudflare R2) & Cold Storage (NAS Archive Vault)
Sistem menerapkan prinsip *Tiered Storage* untuk memisahkan beban operasional live dan retensi jangka panjang:
1. **Tier Panas / Hot Storage (Cloudflare R2):**
   - Aktif selama persiapan hingga jam galeri berakhir (`retention_cleanup_days` pasca acara utama atau `galleryExpiresAt`) untuk `DRAFT`, `PUBLISHED`, `EVENT_FINISHED`.
   - Menyajikan berkas media dengan latensi milidetik melalui Cloudflare Global CDN Edge.
   - Menampung ratusan foto candid tamu (*Guest Memories / Virtual Disposable Camera*).
2. **Tier Dingin / Cold Storage (NAS Lokal Standby / Luxenary Vault):**
   - Modul: `lib/nasArchive.ts` dan route stream `app/archives/[slug]/assets/[...file]/route.ts`.
   - Menggunakan konfigurasi dinamis `nas_archive_enabled`, `nas_archive_path`, dan `nas_archive_retention_days`.
   - Bekerja secara *Plug-and-Play (Dormant Ready)*: default `false` atau path lokal `./data/archives`.
   - Saat status berubah ke `ARCHIVED`: foto tamu dibersihkan, dan bila NAS aktif media inti R2 dihapus **hanya setelah** `syncInvitationToNasArchive` sukses menyalin seluruh aset milik platform (aset sistem seperti `/music/...` dan tautan eksternal tidak disalin dan tetap dirujuk apa adanya). Arsip yang tidak lengkap tidak pernah menggantikan arsip sebelumnya. NAS boleh dinonaktifkan; urutan fallback ARCHIVED lihat 6.5.

### 6.8 — Manajemen Projek Undangan di Admin Dashboard (`app/(admin)/admin/page.tsx`)
1. **Nama Tab & Elevasi Konseptual:** Tab navigasi diubah dari sekadar "Undangan" menjadi **"Projek Undangan" (Invitation Projects)** untuk mencerminkan satu siklus hidup utuh (persiapan, tayang, pasca-acara, hingga pengarsipan).
2. **Quick Status Filter Tabs:** Bar penyaring cepat dengan counter otomatis:
   - `Semua (Total Projek)`
   - `Draft` (Sedang disusun klien / belum rilis)
   - `Undangan Aktif` (Sedang tayang sebelum & pada hari H)
   - `Galeri Momen` (Acara selesai, masa H+30 galeri aktif)
   - `Selesai / Arsip` (Masa galeri selesai, dialihkan ke Portofolio / Beranda)
3. **Minimalist Dot Indicators & Zero-Badge Clutter:**
   - Menghilangkan badge teks besar/berat, digantikan dengan indikator bulatan warna halus 2px/6px:
     - 🟡 Oranye lembut: *Draft (Belum Rilis)*
     - 🟢 Hijau berpendar (*subtle pulse*): *Undangan Tayang* + Tanggal Acara
     - 🟣 Ungu elegan: *Galeri Momen Tamu* + Tanggal Habis / Penanda `✦ Extended: [Tanggal]`
     - ⚪ Abu-abu netral: *Selesai / Arsip*
4. **Indikator Kolom Arah URL:** Menampilkan secara transparan ke mana URL publik diarahkan secara *real-time* (Undangan Lengkap, Galeri Momen, atau Portofolio / Beranda).

### 6.9 — Hero Launchpad Publikasi Undangan & Verifikasi Sekuensial 3-Baris Bergulir
1. **Pemisahan & Elevasi ke Hero Launchpad:**
   - Tombol publikasi di `/dashboard/settings` dielevasi menjadi Hero Launchpad mandiri di posisi paling atas, terpisah dari form pengaturan teknis biasa.
2. **Mode Fokus Penuh & Sliding Ticker (Maksimal 3 Baris):**
   - Saat proses pemeriksaan dimulai, seluruh kartu form di bawahnya meluncur menutup secara mulus (`hidden`). Layar fokus pada satu kartu audit dengan radar pemindai dan jendela *sliding ticker* vertikal (tinggi 156px) dengan efek *fade mask* atas-bawah.
   - Item yang telah selesai diperiksa akan bergulir naik ke atas secara otomatis (`transform: translateY(...)`), item aktif disorot di baris tengah, dan item antrean berikutnya berada di baris bawah.
3. **10 Poin Pemeriksaan Integritas:**
   - Subdomain / Tautan Resmi (Wajib)
   - Desain Tema Pilihan (Wajib)
   - Profil Lengkap Kedua Mempelai (Wajib)
   - Tanggal Acara Utama — *Sebagai Referensi Masa Berlaku Website* (Wajib Utama)
   - Waktu & Lokasi Acara (Wajib)
   - Galeri Foto & Cover (Opsional)
   - Cerita Kisah Kasih / Love Story (Opsional)
   - Rekening & Hadiah Digital (Opsional)
   - Musik Latar Pengiring (Opsional)
   - PIN Keamanan Meja Tamu (Wajib)
4. **Penanganan Opsi Santun & Catatan Diskret:**
   - Jika data wajib belum lengkap (terutama tanggal acara): Sistem menolak dengan santun tanpa merusak alur, menjelaskan fungsinya sebagai referensi masa berlaku, lalu menyediakan tombol kembali ke pengisian.
   - Jika data opsional kosong: Menyajikan ringkasan elegan dengan 2 tombol (`Kembali & Lengkapi Data` dan `Tetap Lanjutkan Publikasi`) didampingi catatan diskret berukuran kecil di bawah tombol (tanpa popup mengganggu) bahwa tema dan tautan resmi akan dikunci setelah peluncuran.
5. **Banner Selebrasi Resmi & Sinkronisasi Seketika (Zero Cache):**
   - Menggunakan bahasa formal, santun, dan netral layanan SaaS (*"Selamat Berbahagia untuk [Mempelai Pria] & [Mempelai Wanita] — Website Undangan Resmi Anda Telah Aktif Mengudara"*).
   - Menampilkan Official Launch Box dengan lencana enkripsi SSL aktif, tombol salin tautan, tombol buka website, dan tombol bagikan via WhatsApp.
   - Menampilkan kartu keterhubungan Buku Tamu dan tombol pintas `Buka Buku Tamu →`.
   - Endpoint `GET /api/client/invitations` menyertakan header `Cache-Control: no-store, no-cache, must-revalidate` serta pemanggilan `fetch` di `/dashboard/guests` dan `/dashboard` menyematkan `{ cache: "no-store" }` agar tautan personal tamu aktif seketika saat tab berpindah tanpa *caching lag*.
6. **Streamlined Compact Dashboard Layout & Floating Glass Dock Hierarchy:**
   - Navigasi utama klien menggunakan Apple-Style Floating Liquid Glass Dock yang diurutkan secara hierarki prioritas:
     `[ Beranda (/dashboard) ]` | `[ Studio Editor (/dashboard/invitation) ]` | `[ Moments (/dashboard/moments) ]` | `[ Buku Tamu (/dashboard/guests) ]` | `[ Konfirmasi & Doa (/dashboard/rsvp) ]` | `[ Pengaturan (/dashboard/settings) ]`.
   - Top header action card di seluruh modul dasbor klien dirapatkan presisi ke navbar (`pt-2 sm:pt-2.5`, padding internal `px-4 py-3 sm:px-6 sm:py-3.5`, serta spasi antar kartu `space-y-2.5 sm:space-y-3`) guna mengeliminasi whitespace berlebih dan menjaga estetika antarmuka yang padat, rapi, dan modern.

### 6.10 — Pemisahan UX Galeri Kenangan Tamu, Pusat Setup Moments & Standarisasi Musik Latar
1. **Pusat Komando Dedicated Moments (`/dashboard/moments`):**
   - Menjadi pusat kendali operasional kamera virtual lengkap dengan Pratinjau Smartphone Layar Pembuka Tamu, selector preset filter film analog, stempel LED, formulir multi-sesi jadwal & kuota (dengan autosave debounced anti-lag), pengatur roll per tamu, studio cetak standing banner & kartu QR 300 DPI, tombol aksi unduh ZIP instan di sudut kanan header galeri, dan feed moderasi foto candid.
   - Terpisah dari siklus hidup (*lifecycle*) static build undangan sehingga pengantin dapat mengubah konfigurasi kamera dan mengunduh foto kapan saja tanpa terhambat status publikasi undangan.
2. **Formulir Studio Editor (`/dashboard/invitation/[id]` Seksi 14):**
   - Tetap menyediakan integrasi konfigurasi konten Seksi 14 (Galeri Kenangan Tamu) di dalam formulir undangan dengan 2 tab editor murni (`Form Data` dan `Live Editor`).
3. **Dashboard Utama (`/dashboard`):**
   - Berfungsi sebagai **Pusat Informasi & Ringkasan Eksekutif Murni** (Status Undangan, Countdown Hari H, dan Metrik Kehadiran & Ucapan).
   - Seluruh instrumen operasional Hari H telah dibersihkan dari Beranda agar antarmuka tidak tumpang tindih dan tidak membingungkan pengantin.
4. **Pemisahan Modul Operasional Hari H yang Intuitif:**
   - **Portal Resepsionis Meja Penerima Tamu (`/dashboard/guests`):** Ditempatkan di dalam modul Buku Tamu, menyediakan tautan langsung ke scanner kamera check-in (`/[slug]/receptionist`), penampil PIN akses panitia, serta tombol salin info WO 1-klik untuk petugas meja depan.
   - **Pusat Komando Dedicated Moments (`/dashboard/moments`):** Menjadi pusat kendali operasional kamera virtual lengkap dengan 3D Tri-Device Mockup Showcase (iPhone 16 Pro + Media Fisik Standing Banner & Kartu QR), 3 layout layar pembuka (`editorial_showcase` bawaan, `cinematic_hero`, `polaroid_nostalgia`; `OPENING_LAYOUTS` di `components/client/moments/presets.ts`), kustomisasi teks instruksi kartu, selector preset filter film analog, stempel LED, formulir multi-sesi jadwal & kuota dengan Smart Quota Boundary Guard, pengatur roll per tamu, studio cetak standing banner akrilik 300 DPI, pusat unduh ZIP terpadu (client-side streaming JSZip), dan feed foto candid.
   - **Formulir Studio Editor (`/dashboard/invitation/[id]` 15 Seksi Master-Detail):** Panel form menerapkan arsitektur Master-Detail yang selalu terbuka penuh (*always expanded, zero auto-collapse on save*), eliminasi tombol toggle akordion redundan, sidebar navigator (desktop) & horizontal pills (mobile), dirty state tracker per seksi, dan penanganan styling tema web undangan.
    - **Proteksi Anti-Download & Privasi Tamu Galeri Kenangan (`/memories` & `/sharemoment`):**
      - Halaman galeri bersifat murni *View-Only* untuk publik.
      - Perlindungan browser berlapis dipasang pada seluruh media foto (kartu masonry, lingkaran sorotan story, lightbox popup, dan sorotan uploader):
        - `onContextMenu={(e) => e.preventDefault()}`: Mencegah menu klik kanan bawaan browser (*"Save image as..."*).
        - `-webkit-touch-callout: none` & `user-select: none`: Mencegah menu pop-up tahan layar (*long-press* *"Simpan Gambar"*) pada perangkat iOS Safari dan Android Chrome.
        - `draggable={false}` dan `pointer-events-none` pada tag `img`: Mencegah penarikan gambar (*drag-and-drop*) ke luar browser.
        - Lightbox modal memblokir event contextmenu pada level modal pembungkus.
     - **Isolasi Folder Penyimpanan & Sinkronisasi Unduh ZIP (`guest-memories/`):**
       - Foto kenangan tamu diisolasi secara khusus ke prefix `guest-memories/{invitationId}/` (Cloudflare R2) dan `public/uploads/guest-memories/{invitationId}/` (Lokal), terpisah dari media inti mempelai.
       - Mesin pembuatan arsip ZIP (`lib/storage.ts: streamMemoriesToZip`) dan cron pembersihan otomatis (`/api/cron/cleanup`) disinkronkan menunjuk ke `guest-memories/` dengan *fallback* pencarian ke direktori legacy, menjamin pengunduhan ZIP foto kenangan tamu oleh pengantin selalu berhasil tanpa error `EMPTY`.
2. **Standarisasi Fitur Musik Latar Pernikahan (Audio Background):**
   - Musik latar merupakan fitur esensial dari setiap paket undangan (Bebas dari pembungkus capability semu).
   - Klien dapat mengatur lagu otomatis berputar saat tamu klik "Buka Undangan", memilih dari preset kurasi klasik sakral, mengunggah berkas MP3/M4A sendiri (hingga 15 MB), atau memasukkan URL audio kustom/YouTube.
3. **Keamanan Enkripsi Dua Arah & Dekripsi Otomatis `staffPin`:**
   - PIN panitia dienkripsi dengan AES-256-GCM (`lib/pinEncryption.ts`).
   - Endpoint backend (`GET/PUT /api/client/invitations/{id}` dan `GET /api/client/invitations`) secara konsisten mendekripsi `staffPin` sebelum dikirimkan ke frontend klien, sehingga browser selalu menerima teks PIN asli yang bersih.
   - `decryptPin` hanya menerima format terenkripsi `iv:tag:data`; PIN polos di database tidak lagi diterima `verifyPin` (kompatibilitas data lama dihapus 20 Okt 2026).
4. **Pembersihan Total Media & Memori Tamu Saat Hapus Klien (`DELETE /api/admin/users`):**
   - Mengeliminasi berkas yatim piatu (*orphaned files*) di Cloudflare R2: Sistem secara otomatis mengiterasi dan menghapus seluruh media (`localPath`) dan memori tamu (`mediaUrl`) dari storage R2/lokal via `deleteFile()`, serta membersihkan folder direktori lokal `guest-memories/{id}/` dan `invitations/{id}/`.
5. **Virtual Disposable Camera & Dynamic Roll Stack Architecture (Opsi B):**
   - **Live WebRTC Viewfinder & Analog Shutter with Strobe Pulse Flash & Film Winding Cooldown:** Menggantikan pemilih file konvensional dengan layar bidik kamera analog retro, tombol zoom digital (1x, 2x), flash arming mode dengan Strobe Pulse hardware burst (~120ms) & finally-block auto-turn-off, jeda winding roll film mekanik 1.5 detik (mencegah burst/race condition pada driver LED kamera), kamera depan/belakang, dan suara klik shutter serta putaran winding mekanis sintetis via Web Audio API tanpa berkas audio eksternal.
   - **5 Branded Film Filters:** Pilihan filter analog terkurasi: `aura_90s` (Analog 90s hangat), `heritage_romance` (Sepia klasik lembut), `botanical_mist` (Fuji herb sejuk), `cinema_noir` (Hitam putih Tri-X kontras tinggi), dan `pure_daylight` (Bersih jernih alami).
   - **Retro LED Date Stamp:** Stempel tanggal oranye retro analog khas kamera saku tahun 90-an (`#e8875a`) dengan pendar neon di sudut kanan bawah foto.
   - **Formula Kuota Dinamis (Total Kuota Foto Acara) & Jatah Roll Fleksibel:** Kuota foto diatur secara transparan dan efisien berdasarkan **Total Kuota Foto Acara** (`memories_total_quota_{plan}`) per paket (misal: Symphony = 250 Foto, Eternity = 1.000 Foto). Pengantin dibebaskan mengatur alokasi roll per tamu (1 - 30 Roll/Tamu) secara fleksibel, baik di Studio Editor maupun langsung dari dasbor kartu Galeri Kenangan via modal *Atur Jatah Roll Tamu* dengan estimasi kapasitas partisipasi dinamis: `~Floor(Sisa_Pool / Jatah_Roll) Tamu`.
   - **Jadwal Multi-Sesi & Smart Quota Boundary Guard:**
     - Alokasi kuota per sesi kamera (Akad, Resepsi, After Party) dibatasi secara real-time pada UI klien: $\text{maxAllowed} = \text{totalEventQuota} - \sum \text{otherAllocated}$ menggunakan `Math.min(parsed, maxAllowed)`.
     - Sesi yang mulai paling akhir tidak punya kolom jatah: dasbor menulis "Otomatis: semua sisa" dan server memakai seluruh sisa total acara untuk sesi itu. Tombol *"Bagi Rata Kuota"* membagi total ke setiap sesi (butir 114).
     - Jatah roll per tamu berlaku di setiap sesi: tamu yang hadir di Akad dan Resepsi mendapat roll baru di Resepsi (butir 114).
     - Penegakan integritas sisi server (`PATCH /api/client/invitations/{id}/memories`) memotong alokasi berlebih agar total seluruh sesi tidak pernah melampaui `maxTotalPhotos`.
   - **Invarian Anti-Hangus & Unggah Riil per Jepretan (Non-Pre-Reservation):** Setiap jepretan kamera Disposable tamu diunggah dan disimpan seketika (*real-time snapshot upload*) ke storage Cloudflare R2 / DB tanpa ada reservasi jatah di awal. Apabila seorang tamu tidak menghabiskan kuota roll-nya (misal dijatah 15 tapi hanya mengambil 3 foto lalu menutup sesi), sisa 12 kuota roll tersebut **tetap utuh berada di pool acara** untuk dinikmati oleh tamu-tamu berikutnya.
   - **Penyesuaian Batas Tamu Terakhir (Boundary Clamping):** Pada kondisi batas di mana sisa kuota foto di pool lebih sedikit daripada jatah roll yang disetel pengantin (contoh sisa 8 foto di pool, sedangkan roll diset 15), sistem secara dinamis menerapkan `effectiveShotsQuota = Math.min(configuredShotsQuota, remainingPool)`. Tamu terakhir mendapatkan jatah tepat 8 foto dan pool terisi bersih hingga 100% tanpa risiko kegagalan upload HTTP 403. Ketika pool 100% habis, tamu baru disambut dengan kartu status elegan *"Kuota Roll Kenangan Telah Penuh"* dan diarahkan langsung ke galeri.
   - **Pusat Layanan Tambahan Terpadu (Unified Addon Modal):** Modal terpadu untuk top-up kuota foto (+100, +250, +500), perpanjangan masa aktif galeri (+30 hari), dan upgrade paket mengadopsi palet desain **Warm Editorial Ivory & Royal Amber Gold** (`bg-white`, `border-stone-200`, `text-stone-900`, `bg-amber-800`), konsisten dengan estetika platform Luxenary dan mengeliminasi gaya gelap bawaan AI.
   - **Galeri Publik Opsi B (Masonry Roll Stack):** Seluruh foto yang diunggah oleh satu tamu dikelompokkan ke dalam 1 kartu Roll Stack bertumpuk dengan efek visual lapisan foto (*layered photo print stack*), lencana jumlah foto (`5 Foto`), dan pesan doa tunggal (bebas duplikasi). Klik pada kartu membuka popup lightbox modal dengan dukungan navigasi swipe sentuh, keyboard panah, dan bilah thumbnail interaktif.
   - **Kamar Gelap Digital (Delayed Reveal):** Opsi klien, bawaannya nonaktif (galeri langsung terbuka untuk umum). Bila aktif, foto ditahan hingga jam selesai acara utama (`getPrimaryEventEnd`, `now < eventEndTime`), baik di halaman galeri maupun `GET /api/public/memories/[id]`. Pengunjung galeri melihat layar "Galeri Belum Dibuka / Foto Ditampilkan Setelah Acara" beserta jam buka galeri dan tombol membuka kamera (teks kiasan "Dicuci & Dicetak" diganti 2 Des 2026).
6. **Smart Dynamic Gift Section & Standar Penyimpanan QRIS (`lib/themeEngine.ts`):**
   - **Penyimpanan Berkas QRIS:** Berkas fisik QRIS disimpan secara deterministik pada `public/uploads/invitations/[id]/qris.webp` (format WebP terkompresi, resolusi maks 800×800 px) dan dicatat pada `featureSettings.qrisImageUrl`.
   - **Aturan Cerdas Penayangan Tab Undangan:**
     - *Hanya Digital:* Jika alamat pengiriman kado dikosongkan, tab tombol pemilih dan kartu "Kirim Kado" otomatis dihilangkan total dari undangan. Tamu langsung disajikan kartu rekening / scan QRIS tanpa tombol tab, dan bebas dari teks fallback dummy Makassar.
     - *Hanya QRIS (Tanpa Rekening Bank):* Jika pengantin hanya mengunggah QRIS tanpa mendaftarkan rekening bank, sistem hanya merender kartu scan QRIS murni tanpa menyisipkan kartu rekening BCA tiruan.
     - *Hanya Kado Fisik:* Jika pengantin hanya mengisi alamat kado, kartu alamat langsung tampil tanpa tab transfer bank.
     - *Digital + Kado Fisik:* Kedua tab dimunculkan berdampingan secara harmonis.
7. **All-Access Themes Model & Restrukturisasi Paket Estetis:**
   - **Nama Paket Estetis & Puitis:**
     - **Serenade** (Dasar / Traditional - Intim & Esensial): Undangan digital berkelas, musik latar, RSVP online, bebas pilih seluruh tema fisik, retensi terpadu standar.
     - **Symphony** (Menengah / Modern - Harmoni Pesta): Seluruh fitur Serenade + Sistem Resepsionis QR Check-In & Kamera Momen Tamu (bawaan: total 200 foto per acara, 5 per tamu), retensi terpadu standar.
     - **Eternity** (Tertinggi / Premium - Mahakarya Abadi): Seluruh fitur Symphony + Integrasi Custom Domain (.com/.id) & Kamera Momen Tamu kapasitas besar (bawaan: total 500 foto per acara, 15 per tamu), retensi terpadu standar. Semua angka kuota diatur admin lewat `memories_total_quota_tier*` dan `memories_shots_quota_tier*` (`prisma/defaultSettings.ts`).
   - **Pemisahan Estetika vs Kapabilitas:** Menghilangkan restriksi tema berbasis tier paket. Klien pada seluruh paket (Serenade, Symphony, Eternity) mendapatkan akses penuh tanpa batas ke seluruh katalog tema fisik aktif.
   - **Diferensiasi Murni Fungsional:** Paket dibedakan secara objektif berdasarkan kapasitas operasional dan infrastruktur server:
     - Kuota Kamera Momen Tamu per paket (lihat di atas). Jumlah tamu **tidak dibatasi** dan tidak dibedakan per paket (batas tetap 5.000 dihapus 2 Des 2026, butir 105). Impor massal tetap maksimal 500 baris per kiriman dan 15 kiriman per 10 menit per undangan, dan Draf Gratis tidak bisa menambah tamu (HTTP 403 `FREE_DRAFT_GUESTS_BLOCKED`).
     - Sistem Resepsionis Check-In QR Code & PIN Keamanan panitia (Symphony & Eternity).
     - Hak integrasi Custom Domain sendiri (Eksklusif Eternity).
     - Plafon kuota Total Foto Acara (`memories_total_quota_{plan}`) yang dikendalikan penuh oleh Admin.
     - **Sistem Retensi Terpadu Tunggal (Unified Service Lifecycle):** Seluruh paket menggunakan retensi dasar yang terpusat pada pengaturan Admin (`retention_cleanup_days`, default 30 hari pasca acara) tanpa hardcode tier. Seluruh aset situs web, subdomain, kamera tamu, dan arsip galeri foto kadaluarsa secara serentak dalam 1 fase terpadu, dan dapat diperpanjang via add-on (+30 hari per paket perpanjangan).
   - **Pemisahan Studio Cetak Fisik vs Studio Layar Pembuka Digital:**
     - *Studio Kartu Cetak (`PrintableQRCardModal.tsx`):* 100% didedikasikan untuk kartu cetak fisik meja resepsi (A3, A4, A5, 4R) dengan export 300 DPI PNG & Print.
     - *Studio Layar HP Tamu (`GuestOpeningSetupModal.tsx`):* Didedikasikan untuk konfigurasi layar pembuka tamu (`/sharemoment`) dengan mockup iPhone 16 Pro multi-ring titanium standar landing page dan pratinjau reaktif real-time.
   - **Standar Copywriting Mewah Pernikahan:** Menghilangkan frasa informal kasual seperti *"SCAN & JEPRET"*, digantikan dengan *"KAMERA KENANGAN TAMU"* dan instruksi resmi *"Pindai kode QR untuk mengabadikan momen istimewa dari sudut pandang Anda."*.
7. **Plafon Kuota Kamera Terkendali Admin & Add-On State Machine:**
   - **Konfigurasi Mandiri di Admin Portal:** Melalui Tab Paket & Harga di `/admin`, Admin memiliki hak absolut menentukan kuota plafon foto acara (`memories_total_quota_{plan}`) dan add-on top-up foto (`addon_memories_topup_photos` & `addon_memories_topup_price`). Mencentang Galeri Kenangan pada sebuah tier memunculkan dua kolom wajib (Total Foto Acara 1–100.000 dan Jatah Foto per Tamu 1–30; `lib/memoriesQuotaRules.ts`; batas Maks. Kontributor dihapus total agar sisa jatah tamu lain tidak hangus). `POST /api/admin/settings` menolak 0 atau kosong (`findMemoriesQuotaSettingsError`), dan kuota 0 tidak pernah berarti tanpa batas.
   - **Proteksi Dua Lapis (Defense-in-Depth):**
     - *Client Studio Editor (`/dashboard/invitation/[id]` Seksi 14):* Menampilkan badge counter kapasitas acara (`Kapasitas Acara: X / Y Foto Terkumpul`). Pengantin mengatur jatah roll per kontributor secara independen.
     - *Backend Server Enforcement (`/api/public/memories/upload`):* Endpoint membaca tier paket klien via `getPlanMemoriesQuota(invitation.user.plan)` dan secara otomatis melakukan *hard-clamping* pada total kuota foto acara. Eksploitasi payload HTTP di sisi client akan teredam aman di level server.
   - **Smart State Machine Tombol Add-On & Auto-Expiration:**
     - *State 1 (Normal):* Tombol bertuliskan nominal resmi add-on (misal `+30 Hari Galeri (Rp 50.000)`).
     - *State 2 (Menunggu Pembayaran):* Menampilkan `💳 Selesaikan Tagihan (EXT-...)` dengan countdown kadaluarsa 24 jam. Klien diarahkan ke `/payment` untuk bayar.
     - *State 3 (Menunggu Verifikasi Admin):* Jika bukti transfer sudah diunggah, tombol berubah menjadi `⏳ Verifikasi Admin (EXT-...)` dan mengunci pembuatan pesanan baru ganda.
     - *State 4 (Kadaluarsa Otomatis):* Jika pesanan tidak dibayar dalam 24 jam, background checker otomatis mengubah status menjadi `EXPIRED` dan tombol klien kembali ke State 1 secara mulus.
   - **Proteksi Kasir Pembayaran (`/payment`):**
     - Tombol batalkan pesanan dan ubah kupon otomatis disembunyikan jika bukti transfer sudah diunggah.
     - Disediakan tombol navigasi "Dasbor" di header dan tombol "Kembali ke Dasbor Klien" di kartu verifikasi struk.

### 6.11 — Ultra-Slim Exclusive Accordion & Clean Preview Architecture (Studio Editor 15 Seksi)
1. **Single-Expanded Exclusive Accordion Pattern:**
   - **Logika Otomatisasi Penutupan Seksi:** Membuka salah satu seksi formulir secara otomatis menutup seluruh seksi lainnya (`single-expanded exclusive accordion`). Klien tidak lagi mengalami *scroll fatigue* akibat tumpukan formulir terbuka panjang.
   - **Penyimpanan State Sesi:** State seksi aktif disimpan ke `localStorage` (`lux_studio_collapsed_{invitationId}`) dengan isolasi aman per undangan.

2. **Ultra-Slim Collapsed Headers (~48px) & Eliminasi Blok Redundan:**
   - **Pemangkasan Ketinggian Vertikal Radikal:** Menghapus blok preview duplikat bawah (`p-5 bg-stone-50/60`) yang sebelumnya merender ringkasan besar berulang di setiap seksi. Ketinggian halaman tertutup berhasil dipangkas dari **4.101px** menjadi **~750px** (pas dalam 1 layar desktop penuh).
   - **Muted Inline Summary Snippets:** Informasi ringkas seksi (tema & palet aktif, nama mempelai, jumlah sesi acara, status fitur) ditampilkan secara elegan sebagai cuplikan inline di samping judul seksi (`text-xs text-stone-500 font-normal`).
   - **Full-Row Clickability:** Seluruh area header seksi dapat diklik (`onClick={() => toggleSection("secX")}`) dengan proteksi `e.stopPropagation()` pada tombol simpan/aksi agar interaksi tidak saling tumpang tindih.

3. **Clean Preview Mode Routing (`mode=preview`):**
   - Tombol *"Buka di Tab Baru"* di Studio Editor dan tombol navigasi layar proteksi *"Lihat Undangan Online"* diarahkan ke `mode=preview` (bukan `mode=edit`), menjamin evaluasi visual klien murni tanpa gangguan widget editor atau toolbar floating.

---

## 7. SISTEM SUBDOMAIN & MANAJEMEN ONBOARDING

### 7.1. Alur Idempotensi Onboarding Pasca-Bayar
- **Pemeriksaan Draft (`existingDraft`):** Saat klien mengakses `/dashboard/setup`, sistem melakukan `fetch('/api/client/onboarding-state')`. Jika klien sudah memiliki draft terdaftar dari order aktifnya, sistem otomatis membypass form kosong dan langsung mengarahkan klien ke Studio Undangan (`/dashboard/invitation/[id]`).
- **Operasi Idempoten Backend:** Di `app/api/client/invitations/create/route.ts`, sistem memeriksa ketersediaan draft sebelum melakukan operasi DB:
  - Jika draft sudah ada: mengeksekusi `prisma.invitation.update()` untuk memperbarui tema/nama tanpa membuat baris baru.
  - Jika belum ada: mengeksekusi `prisma.invitation.create()`.
- **Target-Specific P2002 Catch (Anti-False Claim):** Error database `P2002` dipilah secara presisi:
  - `target.includes('subdomain')`: Menampilkan pesan bentrok subdomain asli.
  - `target.includes('orderId')`: Melakukan *self-healing* pemulihan data dengan mengembalikan `invitationId` draft yang sudah ada.
  - `target.includes('invitationSlug')`: Menambahkan sufiks unik otomatis.

### 7.2. Dual-Check Ketersediaan Subdomain
1. **Setup Awal (Onboarding):** `POST /api/client/invitations/create` → cek `prisma.invitation.findUnique({ where: { subdomain } })`
2. **Settings Page:** `GET /api/client/subdomain/check?subdomain=xxx` → cek ketersediaan real-time

### 7.3. Subdomain Monitor & Live Inspector (Admin Panel)
- **Endpoint Terpusat:** `GET /api/admin/subdomains`
  - Agregasi metrik KPI real-time: `totalActive`, `totalPublished`, `totalDraft`, `totalExpired`.
  - **Live Subdomain Inspector (`?search=xxx`):** Memvalidasi status ketersediaan subdomain instan:
    - *Available*: Bebas diklaim oleh calon klien baru.
    - *Occupied*: Menampilkan kartu pemilik lengkap (Klien, Email, WhatsApp, Mempelai, Status Undangan, Tanggal Acara).
    - *Reserved*: Terlindungi sistem (CDN, Auth, Admin, Receptionist).
  - **Daftar Tabel Subdomain:** Menampilkan seluruh subdomain aktif di sistem lengkap dengan URL langsung dan tombol salin.

### 7.4. Recycle Subdomain Kedaluwarsa
- **Endpoint:** `POST /api/admin/subdomains/recycle`
- **Mekanisme:** Jika acara telah melewati masa tenggang (*grace period*, default 7 hari), admin dapat melakukan daur ulang 1-klik untuk melepaskan `subdomain` menjadi `null`, sehingga nama tersebut kembali ke pool umum tanpa menghapus data acara klien.

---

## 8. TEMA & TEMPLATE ENGINE

**Files:** `lib/themeEngine.ts` (~124KB), `lib/renderTemplate.ts`, `lib/participantUtils.ts`, `lib/invitationUtils.ts`, `themes/`

```
Katalog Tema Aktual: 35 Tema Fisik (33 Wedding + 2 Birthday):
  Wedding (33 Tema):
    Minimalist (6) : kalandra.html, valente.html, aurelia.html, artisan.html, verona.html, aeterna.html
    Modern (12)    : wave.html, papercut.html, ameera.html, chronicle.html, lumina.html, solaria.html, badrika.html, candani.html, mayang.html, starlit-dreams.html, burgundy-royale.html, vintage-forest.html
    Traditional (15): prameswari.html, dillalucky.html, lagaligo.html, toraja.html, rantepao.html, makale.html, bugis.html, bone.html, wajo.html, soppeng.html, makassar.html, gowa.html, maros.html, takalar.html, bulukumba.html
  Birthday (2 Tema):
    Minimalist (1) : kalandra-birthday.html (child theme dari kalandra)
    Modern (1)     : festivo.html
  Blueprints:
    themes/_blueprints/wedding/starter-blueprint.html
    themes/_blueprints/birthday/starter-blueprint-birthday.html

Backward Compatibility Alias Mapping (di lib/renderTemplate.ts):
  - "kila"                   → mapped ke wedding/minimalist/kalandra.html
  - THEME_MAP deterministik 36 tema dengan resolusi path terstruktur:
    `themes/{eventType}/{category}/{themeId}.html` (Zero greedy directory traversal)
```

**Alur render Multi-Event:**
```
themes/{eventType}/{category}/{themeId}.html   ← File template mentah
        ↓
renderTemplateFile(themeId, data, options)     ← Prioritas: options.templateSource (pratinjau builder) > piring invitation_drafts > master theme file
        ↓
themeEngine.composeTemplateData(invitationId)   ← Router per eventType:
        ├── WEDDING   → composeWeddingData() (Data pengantin, akad, resepsi, love story)
        ├── BIRTHDAY  → composeBirthdayData() (Data person, umur, orang tua, party)
        └── LAINNYA   → composePersonaData() (Khitan, Aqiqah, Wisuda, Gathering)
        ↓
Injeksi: persona/pasangan, foto, acara, RSVP form, countdown, musik
        ↓
HTML standalone lengkap (self-contained, inline CSS/JS)
```

### 8.1 — Theme Builder Admin (`/admin/theme-builder`, 23 Okt 2026 - Diperbarui 10 Nov 2026)

Admin membuat master tema pernikahan dan multi-event tanpa menulis kode. Builder **merakit di atas blueprint**, bukan kanvas kosong: hasilnya selalu satu berkas master biasa di `themes/<kategori>/<gaya>/<id>.html`, sehingga engine, Studio klien, dan model salin piring (`data/drafts/<id>.html`) tidak berubah.

**Fitur & Kemampuan Mutakhir (Theme Builder Unlimited 3.0 - Nov 2026):**
1. **Pemasangan Bingkai Otomatis & Kontur Poligon (`clip-path`):**
   - Pemindaian lubang jendela transparan otomatis (`lib/themeBuilder/frameWindow.ts`) dengan algoritma flood-fill exterior pixels.
   - Jendela bingkai non-persegi (lengkung, kubah, asimetris, ornamen adat) otomatis dipotong menggunakan poligon 24-titik presisi (`clip-path: polygon(...)`) ditambah 1px bleed ke batas opaque untuk menghilangkan bocoran foto di luar bingkai.
2. **Bantuan Magnetik Tepi & Tengah (Full Edge Snapping):**
   - Menyeret ornamen dan blok di panggung editor memiliki magnet cerdas ke Tepi Kiri (`0%`), Tengah X (`50%`), Tepi Kanan (`100%`), Tepi Atas (`0%`), Tengah Y (`50%`), dan Tepi Bawah (`100%`) dengan panduan garis putus-putus oranye (*dashed alignment guides*).
   - Menu aksi cepat perataan (Rapatkan Kiri, Tengah X, Kanan, Atas, Tengah Y, Bawah) di inspektor dan menu konteks.
3. **Mode Pratinjau Cover Layar Penuh Desktop (`desktopCoverFull` 100vw):**
   - Editor dapat mengaktifkan toggle mode cover 100vw di layar desktop untuk melihat, menguji, dan menata ornamen cover berorientasi landscape secara menyeluruh.
4. **Menu Konteks Klik Kanan / Dua Jari Mac:**
   - Klik kanan pada elemen ornamen atau blok membuka menu cepat floating untuk menjajarkan posisi (snap), mengubah layer (depan/belakang teks), duplikasi instan, reset posisi, atau ganti mode tampilan foto.
5. **Tipografi Dinamis Inisial & Monogram (`OrnamentTextToken`):**
   - Teks hias dapat ditautkan ke token dinamis klien: `MONOGRAM_AMP` (`{{coupleMonogram}}`), `MONOGRAM_JOINED` (`{{firstInitial}}{{secondInitial}}`), `FIRST_INITIAL` (`{{firstInitial}}`), `SECOND_INITIAL` (`{{secondInitial}}`), `COUPLE_NAMES` (`{{coupleNames}}`), dan `EVENT_DATE` (`{{eventDateFormatted}}`). Nilai otomatis disinkronkan saat undangan dibuat di studio.
6. **Kustomisasi Urutan Seksi Undangan (`sectionOrder`):**
   - Admin dapat mengatur urutan alur membaca tamu (`opening`, `couple`, `countdown`, `events`, `story`, `rsvp`, `closing`). Kompilator master otomatis menyusun ulang elemen `<section>` di DOM dan tautan navigasi dock bawah (`.bottom-dock`) secara konsisten.
7. **Animasi Berputar Terus-Menerus (`LoopAnimation`):**
   - Preset animasi kontinu: `float` (mengambang), `sway` (bergoyang), `pulse` (berdenyut), `shimmer` (kilau berkilau), dan `spin` (berputar perlahan). Kompilator menginjeksi keyframes terisolasi dengan proteksi `prefers-reduced-motion`.
8. **Fitur Urungkan Semua Perubahan (Undo/Revert):**
   - Tombol "Urungkan Semua" di Theme Builder Admin mengembalikan seluruh rancangan ke kondisi tersimpan terakhir.
   - Tombol "Urungkan Semua" di Studio Editor Klien (`app/(client)/dashboard/invitation/[id]/page.tsx`) mengembalikan seluruh data formulir, media, acara, cerita, dan rekening ke snapshot terakhir tersimpan.
9. **Kustomisasi Model Seksi Modular (Galeri, Jadwal Acara, Kisah, dan Tanda Kasih):**
   - **Model Galeri (`spec.variants.gallery`):** Pilihan tata letak galeri dinamis mencakup `grid` (simetris teratur), `masonry` (mosaik kolom dinamis asimetris), `carousel` (slider horizontal snap layar penuh dengan panah navigasi desktop `‹` dan `›`), dan `polaroid` (kartu berbingkai putih miring dengan bayangan halus).
   - **Model Jadwal Acara (`spec.variants.events`):** Pilihan tata letak jadwal mencakup `cards` (kartu mandiri berbingkai per sesi), `timeline` (garis waktu vertikal bertitik penanda menyambung), dan `minimal` (tipografi ringkas bergaris pemisah tipis).
   - **Model Kisah Cinta (`spec.variants.story`):** Pilihan mencakup `timeline` (alur garis waktu vertikal), `cards` (kartu mandiri bertumpuk), dan `minimal` (daftar tipografi ringkas bergaris pemisah).
   - **Model Tanda Kasih / Hadiah (`spec.variants.gift`):** Pilihan mencakup `cards` (kartu rekening teratur), `tabs` (tampilan ringkas bertumpuk), dan `minimal` (baris data rekening minimalis).
   - Seksi galeri (`gallery`) terintegrasi penuh ke dalam `ORDERABLE_SECTIONS` dan `ORNAMENT_SECTIONS`, memungkinkan admin mengubah urutan kemunculan galeri serta menyematkan ornamen visual langsung ke dalam seksi galeri.
10. **Proteksi Mutlak Tema Master Bawaan (Anti-Overwrite):**
    - Tema master fisik tulisan tangan (*handcrafted*) dilindungi dari penimpaan berkas fisik blueprint: pemanggilan `GET /api/admin/theme-builder?id=<handcrafted_id>` secara tegas ditolak dengan HTTP `409 Conflict`.
    - Di tabel tema admin, tema bawaan menampilkan tombol **Salin ke Builder** (dahulu "Clone to Builder", `/admin/theme-builder?from=<id>`) yang membuat draf tema baru dari palet, huruf, dan tekstur tema tersebut tanpa pernah memodifikasi berkas master aslinya.
11. **Deteksi Monogram Otomatis (`legacySeed`):**
    - Algoritma pembacaan tema lama (`lib/themeBuilder/legacySeed.ts`) memeriksa keberadaan token atau elemen monogram di cover khusus tema pernikahan (`builderFamilyOf(eventType) === "wedding"`). Jika tema sumber tidak memiliki monogram, blok `cover-monogram` otomatis disetel `hidden: true` sehingga inisial dummy ("R & A") tidak disuntikkan secara paksa, tanpa mencemari spesifikasi tema satu nama (`SINGLE_ABSENT_BLOCKS`).
12. **11 Properti Editorial & Mikro-Tipografi Blok (`BlockProps`) + Salin/Samakan Gaya Serupa:**
    - `opacity` (10%–100%): Pengaturan opasitas elemen visual individual.
    - `align` (`left`, `center`, `right`): Perataan teks individual per blok.
    - `tracking` (0–12px): Penyesuaian letter-spacing untuk tipografi editorial.
    - `lineHeight` (`0.85`–`2.2`): Penyesuaian tinggi baris per blok teks.
    - `maxWidth` (180–600px): Batas lebar elemen dengan penataan otomatis `margin: auto`.
    - `filter` foto editorial (`none`, `grayscale`, `sepia`, `warm`, `dramatic`): Diterapkan secara isolatif pada tag `img` di dalam pembungkus foto, menjaga ornamen bingkai adat/emas tetap berkarakter asli.
    - `font` (`heading`, `body`, `script`, atau ID font spesifik dari `FONT_OPTIONS` / Google Fonts `"g:<Family>"`): Pengaturan peran huruf (`var(--font-heading)`, `var(--font-body)`, `var(--font-script)`) maupun keluarga font spesifik per blok individual melalui `blockFontFamilyCss(font)`. Font Google yang digunakan pada blok individual otomatis diunduh dan ditautkan oleh `googleFontIds(spec.fonts, spec.blocks)`.
    - `transform` (`none`, `uppercase`, `capitalize`, `lowercase`): Transformasi kapitalisasi huruf per blok.
    - `italic` (`boolean`) & `weight` (`300`, `400`, `600`, `700`): Gaya miring dan ketebalan huruf mikro per blok.
    - `color` (`primary`, `secondary`, `accent`, `textMain`, `textMuted`, `textLight`, `onPrimary`): Pemilihan warna teks berbasis token CSS dinamis (`var(--primary)`, `var(--accent)`, dll.) tanpa nilai hex statis di luar `:root`.
    - **Salin / Tempel Gaya Blok & Samakan ke Semua Serupa (`peerBlocksForRole`):** Menyalin properti gaya/tipografi blok dan menerapkannya ke blok lain atau sekaligus dalam 1 klik ke seluruh blok sejenis (`section-titles`, `section-eyebrows`, `section-subs`, `hero-names`, `couple-names`, `couple-roles`, `couple-parents`).
13. **Varian Arsitektur Navigasi, Sampul, Mempelai Editorial, Garis Pemisah, Tombol, Kartu, Kerapatan Seksi, Otomasi Ornamen & Opasitas Tekstur/Scrim (9 Nov 2026):**
    - **Sistem Navigasi (`spec.variants.nav`):** `dock` (bilah melayang bawah), `drawer` (tombol kapsul melayang `button.lux-drawer-toggle` "Menu" di kanan atas yang membuka/menutup panel laci bernomor `.drawer-open` saat diklik dan otomatis menutup saat item menu dipilih), dan `none` (tanpa menu navigasi untuk fokus gulir penuh).
    - **Wadah Kartu Tamu Sampul (`spec.variants.guestCard`):** `box` (kotak berbingkai kaca), `pill` (kapsul membulat kompak), `underline` (garis bawah minimalis editorial tanpa kotak), dan `hidden` (sembunyikan kartu tamu di sampul).
    - **Format Tanggal Sampul (`spec.variants.coverDate`):** `inline` (satu baris standar) dan `split` (blok editorial berbingkai garis atas-bawah dengan pemecahan segmen `{{weddingDateDay}} / {{weddingDateMonth}} • {{weddingDateYear}}` otomatis pada tema pernikahan dan fallback `{{weddingDate}}` yang lolos audit).
    - **Mempelai Editorial (`spec.variants.couple = "editorial"`):** Tata letak majalah dengan foto dan teks mempelai saling bersilang kiri-kanan secara zig-zag.
    - **Gaya Garis Pemisah (`spec.variants.dividers`):** `line` (garis tipis dengan berlian tengah), `none` (tanpa garis pemisah), `ornate` (garis melebar dengan aksen berlian ganda), dan `gradient` (pudar cahaya gradasi halus).
    - **Gaya Tombol Global (`spec.variants.buttons`):** `solid` (penuh warna utama), `outline` (garis tepi transparan), `glass` (kaca buram semi-transparan), dan `minimal` (teks dengan garis bawah editorial).
    - **Permukaan Kartu Global (`spec.variants.cards`):** `solid` (kertas klasik), `glass` (kaca buram `backdrop-filter: blur(14px)`), `outlined` (bingkai tipis transparan), dan `flat` (menyatu dengan kanvas tanpa kotak).
    - **Kerapatan Vertikal Antar-Seksi (`spec.variants.spacing`):** `normal` (standar), `compact` (jarak vertikal rapat), dan `airy` (ruang napas vertikal lega bergaya majalah).
    - **Opasitas Tekstur Latar (`spec.textureOpacity`) & Gelap Lapisan Foto (`spec.scrimOpacity`):** Slider kepekatan tekstur latar (10%–100%) yang dikompilasi ke `.fixed-bg-layer:not(.has-custom-bg)` serta slider kepekatan lapisan gelap foto Sampul, Panel Kiri Desktop, dan Penutup (`10`–`90`%, bawaan `55`%) berbasis `color-mix(in srgb, var(--overlay) ...%, transparent)`.
    - **Cermin Vertikal Ornamen (`flipY`) & Otomasi Ornamen 4 Sudut / Lintas-Seksi:** Ornamen mendukung `flipY` (`scaleY(-1)`), tombol 1-klik **"Pasang ke 4 Sudut Seksi"** (`fillFourCornersOrnament`), serta fitur menyalin ornamen ke seksi lain atau ke seluruh seksi isi (`copyOrnamentToSections`, `copySectionOrnamentsToAllFlow`).
    - **Deteksi Varian Warisan (`legacyVariants`):** `seedSpecFromMaster` mengenali `coverDate: "split"`, `guestCard: "pill" | "underline"` (dengan boundary regex aman dari `.pass-guest-box`), `dividers: "none" | "ornate" | "gradient"`, `buttons: "outline" | "glass" | "minimal"`, serta `cards: "glass" | "outlined"` saat menyalin dari tema master bawaan.
    - **Sinkronisasi Engine Satu Nama & Peran Mempelai:** Composer acara satu nama (`BIRTHDAY`, `KHITAN`, `AQIQAH`, `WISUDA`, `GATHERING`) membaca `builderSpec.variants` dari database untuk merender struktur `.event-block-item`, `.moments-carousel-wrap`, dan `.bank-card` secara konsisten dengan varian CSS builder; composer pernikahan menyalurkan label `customLabels.groomRole` dan `customLabels.brideRole` ke token `{{firstRoleLabel}}`, `{{secondRoleLabel}}`, `{{groomRole}}`, dan `{{brideRole}}`. Varian galeri satu nama dibaca lewat `storedVariant(raw, key)` (`lib/themeBuilder/spec.ts`) yang hanya menerima id katalog `VARIANT_GROUPS`, karena nilainya disisipkan ke atribut `class`.
14. **Alat Desain Bebas — Latar per Seksi, Warna Tambahan, Nilai Bebas Kartu/Tombol, Seksi Teks Bebas & CSS Kustom (10 Nov 2026):** Lima kolom opsional baru di `BuilderSpec`; spesifikasi lama tanpa kolom ini tetap sah dan berarti bawaan.
    - **`sectionStyles`** (`Partial<Record<OrderableSection, SectionStyle>>`): per seksi `bg` (token `none`, `light`, `dark`, `primary`, `secondary`, `accent`, `card`), `gradient` (`solid`, `fade-down`, `fade-up`, `radial`, `diagonal`), `tone` (`auto`, `light`, `dark`), `image` (pustaka latar/unggahan, divalidasi `isAllowedBackdropSrc`) dan `imageOpacity` (10–100%, bawaan 40). Dikompilasi ke `[data-lux-section="<seksi>"] { background: ... !important; }` (Penutup memakai `.no-closing-photo` sehingga foto penutup klien tetap menang). Nada teks mendefinisikan ulang `--text-main`, `--text-muted`, `--primary`, `--card-bg`, dan variabel warna tambahan di dalam seksi; latar `primary`/`card` membaca salinan `--lux-base-primary`/`--lux-base-card` di `:root` agar tidak ikut berubah oleh nada.
    - **`paletteExtra`** (`eyebrow`, `heading`, `line`, `card`; hex `#rrggbb`): disimpan sebagai `--lux-eyebrow`, `--lux-heading`, `--lux-line`, dan `--card-bg` di `:root` (satu-satunya tempat hex yang lolos `auditBuilderMaster`), lalu dipakai oleh `.sec-eyebrow`, `.sec-main-title`, dan `.sec-divider`.
    - **`surface`** (`cardBorder` 0–4px, `cardRadius` 0–40px, `cardShadow` `none`/`soft`/`deep`, `buttonRadius` 0–40px, `buttonPill`): menimpa varian `cards`/`buttons` dengan `!important` pada daftar selektor kartu (`.opening-quote-card`, `.rsvp-form-box`, `.wish-item`, `.event-block-item`, `.event-unified-venue-card`, `.bank-card`, `.story-chapter-block`) dan tombol (`.cover-btn-open`, `.btn-cal`, `.btn-submit-rsvp`, `.btn-map-outline`, `.btn-outline-box`, `.btn-copy`).
    - **`freeSections`** (maks. 3, id `free1`–`free3`): `after` (seksi orderable keluarga acara kecuali `closing`), `eyebrow` ≤ 60, `title` ≤ 120, `body` ≤ 800 karakter (tanpa `< >` atau `{{ }}`), `align`, dan `style` (`SectionStyle`). `insertFreeSections` menyisipkan `<section class="sec-flow lux-free-sec" id="freeN" data-lux-section="free">` sesudah seksi tuannya setelah `reorderSections`; teksnya berlabel `customLabels.freeNEyebrow|Title|Body` sehingga klien bisa menyuntingnya di Studio dan `renderTemplate` mengganti isinya dengan label klien.
    - **`customCss`** (≤ 8000 karakter): disisipkan paling akhir sebagai `<style id="lux-builder-custom">`. `customCssError` menolak `<`, `{{`, `@import`/`@charset`/`@namespace`, `url(`, `expression(`/`javascript:`/`behavior`/`-moz-binding`, warna mati (hex, `rgb()`, `hsl()`), dan kurung kurawal tidak seimbang.
    - **UI:** `ColorsPanel` menambah "Warna tambahan" dan "Latar per seksi" (`SectionStyleEditor`); `LayoutPanel` menambah "Kartu & tombol (nilai bebas)", "Seksi teks bebas", dan "CSS kustom (lanjutan)" (draf baru dikirim ke rancangan bila lolos `customCssError`). Ekspor tema (`uploadedAssetFiles`) ikut membawa gambar latar seksi hasil unggahan.
    - **Studio klien:** "Urungkan Semua" kini juga memuat ulang iframe pratinjau (`setLiveIframeKey`), karena sunting langsung mengubah DOM iframe yang tidak tersentuh oleh pengembalian state.
15. **Struktur & Gerak — Hitung Mundur Menumpang, Seksi Bebas Berfoto/Berkartu, Tata Letak Desktop, Animasi per Seksi & Clone Lebih Setia (10 Nov 2026):**
    - **`countdownPlacement`** (`section` bawaan, `events`, `opening`): `nestCountdown` memindahkan (tidak menggandakan) `<section data-lux-section="countdown">` ke dalam seksi Acara sebelum `[data-lux-block="events-list"]` atau ke Home sebelum `.home-schedule`, diberi kelas `lux-nested-countdown`. `id="countdownTimer"` tetap tunggal karena skrip hitung mundur mencarinya dengan id. `events` ditolak bila `eventsPlacement === "home"` (seksi Acara disembunyikan); UI mengembalikan hitung mundur ke seksinya saat jadwal dipindah ke Home. Seksi bebas tidak bisa memakai hitung mundur yang menumpang sebagai tuannya.
    - **Seksi bebas berfoto dan berkartu:** `photo` (`source: "asset"` dari pustaka ornamen/latar/unggahan, atau `source: "slot"` dengan slot klien `HOME_PHOTO`/`GROOM_PHOTO`/`BRIDE_PHOTO`/`LANDING_COVER`/`CLOSING_COVER` yang dirender lewat `ORNAMENT_SLOT_TOKEN` dan dibungkus `{{#if}}` untuk slot bersyarat), `shape` (`rect`, `wide`, `arch`, `circle`), `position` (`top`/`bottom`); `cards` (maks. 4, judul ≤ 80, isi ≤ 300) berlabel klien `customLabels.<id>Card<n>Title|Body` dan ikut `surface` lewat `.lux-free-card`; `animation` per seksi bebas.
    - **`desktopLayout`** (`split` bawaan, `split-left`, `wide` 600px, `centered` 520px tanpa panel foto): `desktopLayoutCss` menyalin lebar dan posisi kolom ke semua elemen fixed yang di blueprint memakai 460px (kolom, latar, sampul, dock, modal, toast) di `@media (min-width: 900px)`. Sampul `fullscreen` tidak dipaksa ke lebar kolom; navigasi `drawer` menempel ke tepi kanan kolom.
    - **`sectionAnimations`** (per seksi orderable, menimpa `animation` global) dan **`animationSpeed`** (`slow` 1.4s, `normal` 0.9s, `fast` 0.5s): `animationPlan` menulis aturan `html.lux-anim-ready [data-lux-section="<s>"] [data-lux-anim]:not(.lux-in)` per preset. Bila global `none` tetapi ada seksi beranimasi, `<html data-lux-anim-preset>` menjadi `fade` (agar skrip menyalakan `lux-anim-ready`) dan aturan dasar mengembalikan elemen lain tampil.
    - **Clone lebih setia (`legacyStructure` di `lib/themeBuilder/legacySeed.ts`):** mendeteksi hitung mundur (`id="cdDays"`) di dalam seksi acara master → `countdownPlacement: "events"` dengan judul hitung mundur disembunyikan; judul seksi `text-transform: uppercase` → `transform: "uppercase"` pada semua judul seksi; warna eyebrow/judul/garis dari variabel `:root` master → `paletteExtra`, hanya bila kontrasnya cukup terhadap kanvas clone (3 : 1, 4.5 : 1, 1.3 : 1). Kanvas kini juga dibaca dari luminans warna latar `body` untuk master tanpa `--bg-dark`/`--bg-light` (Valente terbaca gelap). Ke-54 master tetap lolos `parseBuilderSpec` dan `auditBuilderMaster` setelah clone.
    - **UI:** `LayoutPanel` menambah "Letak hitung mundur" dan "Tata letak desktop" (dengan thumbnail); editor seksi bebas menambah foto (pustaka/slot klien, bentuk, letak), kartu, dan animasi; `MotionPanel` menambah "Kecepatan animasi" dan "Animasi per seksi".
16. **Penumpangan Seksi Umum, Seksi Bebas Lengkap, Animasi Tambahan, Pratinjau Langsung, Template Awal & Isian Studio (10 Nov 2026):**
    - **`sectionNesting`** (`Partial<Record<NestableGuest, NestingHost>>`): tamu `couple`, `events`, `story`, `gallery`, `rsvp`; tuan `opening`, `couple`, `events`, `story`, `rsvp`, `closing`. Ditolak: menumpang pada diri sendiri, rantai (tuan yang sedang menumpang), tuan Acara saat `eventsPlacement === "home"`, dan seksi yang tidak ada di keluarga acara. `nestSections` memindahkan seksi tamu ke akhir isi tuannya (sebelum `</section>`/`</footer>` tuan), memberi kelas `lux-nested-sec`, dan membawa pembungkus `{{#if showStory}}` milik Kisah. Seksi bebas tidak bisa memakai seksi yang menumpang sebagai tuannya.
    - **`sectionRange`** (pencarian `<section>` seimbang) menggantikan regex `[\s\S]*?</section>` untuk penyisipan seksi bebas dan penumpangan. Regex lama berhenti di `</section>` pertama sehingga seksi bebas "sesudah Acara" ikut masuk ke dalam Acara bila hitung mundur menumpang di sana (bug di `373b0e2`, kini dijaga tes regresi).
    - **Seksi bebas:** `quote` (teks ≤ 400, sumber ≤ 80; label `<id>Quote`/`<id>QuoteSource`), `gallery` (`count` 2–6 dari token `luxGalleryPhoto1..6`, tiap foto dibungkus `{{#if}}` sendiri karena engine tidak mendukung `{{#if}}` bersarang; wadah tanpa foto disembunyikan `:not(:has(img))`), dan `mapButton` (label ≤ 40, `{{#if luxPrimaryMapUrl}}`; label `<id>MapBtn`).
    - **Token engine:** `composeInvitationData` menambahkan `luxGalleryPhoto1..6` (enam foto galeri pertama klien, kosong bila galeri dimatikan) dan `luxPrimaryMapUrl` (tautan peta acara pertama yang punya peta, mentah karena `renderTemplate` meng-escape token) untuk semua jenis acara lewat `builderFreeSectionTokens`. `collectGalleryPhotos` dimemoisasi per objek undangan (`WeakMap`) agar folder Drive tidak dibaca dua kali.
    - **Preset animasi tambahan:** `drop`, `grow`, `flip`, `swing`, `slide-right` (`EXTRA_ANIMATION_PRESETS`); aturan globalnya dipasang di gaya desain karena blueprint hanya punya aturan untuk preset bawaan.
    - **`lib/themeBuilder/designCss.ts`:** seluruh pembangkit CSS desain (latar seksi, warna tambahan, kartu/tombol, seksi bebas, seksi tumpangan, tata letak desktop, animasi) dipindah ke modul murni tanpa akses disk. `compileBuilderMaster` selalu memasang `<style id="lux-builder-design">` (boleh kosong); pratinjau builder (`BuilderPreview` prop `design`) menulis ulang isinya, `<style id="lux-builder-custom">`, dan `data-lux-anim-preset` langsung saat alat desain berubah. `structuralKey` mengecualikan `sectionStyles`, `surface`, `desktopLayout`, `sectionAnimations`, `animationSpeed`, `customCss`, serta gaya dan animasi seksi bebas, sehingga perubahan itu tidak memicu render ulang server.
    - **Template awal (`lib/themeBuilder/templates.ts`):** `BUILDER_TEMPLATES` (`majalah-gelap`, `klasik-krem`, `adat-emas`, `botani-sage`, `minimal-modern`) berupa spesifikasi builder biasa per jenis acara; `applyBuilderTemplate` mempertahankan `eventType`, `texts`, dan `defaultMedia`. Dipasang dari panel Warna dengan konfirmasi dan tercatat sebagai satu langkah undo. Kelima template lolos `parseBuilderSpec`, `auditBuilderMaster`, dan `paletteChecks` di keenam jenis acara; CSS desainnya dijaga snapshot Vitest.
    - **Isian Studio:** `freeSectionTextsOf(builderSpec)` (`lib/themeBuilder/texts.ts`) dikirim sebagai `freeTexts` di `GET /api/public/themes`; Studio tab Tema menampilkan "Teks Seksi Tambahan Tema" (dikelompokkan per seksi, ikut penanda perubahan bagian 1). Label seksi bebas (`isFreeSectionLabelKey`) tidak dibawa saat tema berganti (`reconcileLabelsOnThemeChange`), sama seperti teks hias.
    - **Clone:** `legacyVariants` mengenali hitung mundur strip (`countdown-editorial-strip` dan sejenisnya) sebagai `countdown: "minimal"`.
17. **Varian Tema — Fase 0: Tokenisasi Master (10 Nov 2026):** Fondasi Varian Tema (baris `Theme` baru dengan `parentTheme` yang menimpa variabel `:root` master induk, Fase 1–3 berikutnya). Survei 54 master: 3.217 warna tertulis langsung di luar `:root` (31% bernilai sama dengan variabel `:root`, 64% hitam/putih netral, 6% lain) dan tidak ada master yang seluruh `font-family`-nya lewat variabel.
    - **`lib/themeTokenize.ts` (`tokenizeMaster`, `masterTokenNames`)** mengganti warna berwarna di konteks CSS (isi `<style>` dan atribut `style=""`, hanya badan deklarasi, bukan selektor) dengan variabel baru `--lux-c-<hex>` (alfa menjadi `color-mix(in srgb, var(--lux-c-…) N%, transparent)`) dan setiap tumpukan `font-family` dengan `--lux-font-<keluarga>[-n]`, lalu menambahkannya ke blok `:root`. Warna selalu dijadikan variabel baru per nilai, bukan dipetakan ke variabel lama bernilai sama: variabel lama bisa didefinisikan ulang di cakupan lain atau ditimpa saat render (percobaan pertama memetakan ke variabel lama mengubah warna di 8 master dan ditolak harness). Tidak disentuh: hitam/putih netral, isi `url(...)`, token engine `{{...}}`, nilai di dalam `:root`, `font-family` yang sudah `var()`/`inherit`/`initial`/`monospace`, warna di `<script>` (102 kemunculan berwarna di skrip dan atribut SVG `fill`/`stroke`, yang tidak mendukung `var()`).
    - **Hasil (`scripts/tokenize-masters.ts --write`):** 54 master, 1.071 warna dan 860 deklarasi huruf menjadi variabel; jalankan ulang menghasilkan 0 perubahan (idempoten, dijaga `__tests__/unit/themeTokenize.test.ts`).
    - **Bukti tampilan tidak berubah:** setiap master dirender dengan data demo sebelum dan sesudah tokenisasi, lalu `getComputedStyle` seluruh elemen beserta `::before`/`::after` dibandingkan di peramban pada lebar 375 dan 1440 px (16 properti warna dan huruf, toleransi pembulatan warna ±1,5 kanal / ±0,011 alfa): 108 run, 41.560 elemen, 0 selisih. Kontrol negatif (mengubah satu variabel warna atau huruf) terdeteksi.
    - **Piring undangan klien (tabel `invitation_drafts`, sebelum 18 Nov 2026 `data/drafts`) tidak disentuh**; undangan yang sudah ada tetap memakai salinan bekunya. Demo dan undangan baru memakai master yang sudah ditokenisasi.
    - **`legacyFonts`** (Clone to Builder) membaca `var(--lux-font-*)` dari `:root`, sehingga hasil clone ke-54 master identik dengan sebelum tokenisasi.
18. **Varian Tema — Fase 1–3: Model Data, Render, Editor Admin (10 Nov 2026):**
    - **Data:** kolom `Theme.masterOverrides` (JSONB `master_overrides`, migrasi `20261110100000_theme_master_overrides`) bersama `Theme.parentTheme` yang sudah ada. Varian adalah baris `Theme` biasa (katalog, aktif/nonaktif, demo, thumbnail) tanpa berkas master sendiri.
    - **`lib/themeVariantCss.ts` (murni, dipakai server dan editor peramban):** `masterTokens` (variabel warna hex/rgb dan huruf `--lux-font-*`/`--font-*` di `:root` master), `masterColorGroups` (kelompok per nilai asli: `--bg-main` dan `--lux-c-101010` bernilai sama berganti bersama), `parseMasterOverrides` (kunci wajib ada di master induk, nilai hex `#rrggbb`, huruf dari `FONT_OPTIONS` atau `g:<Nama>`, nilai yang sama dengan aslinya dibuang, maks. 300), `masterOverrideCss`/`overrideCssFromTokens` (deklarasi `:root` dengan validasi ulang nama dan nilai; huruf pengganti mempertahankan cadangan generik tumpukan aslinya), `applyMasterOverridesTo` (sisip `<link>` font dan `<style id="lux-master-overrides">` terakhir di `<head>`).
    - **`lib/themeVariants.ts`:** `resolveVariant(themeId)` (cache 30 detik per proses, `clearVariantCache` dipanggil rute admin) dan `applyMasterOverrides` (entri tidak sah di DB dilewati dan dicatat).
    - **Render:** `renderTemplateFile` memakai master induk bila id tidak punya berkas tetapi punya baris varian, lalu menyisipkan override **sebelum** piring `data/drafts/<id>.html` dibekukan (penanda `lux-theme` memakai id varian). `composeInvitationData` mengompos dengan id induk sehingga teks bawaan, data demo, dan musik sama dengan induk. `compileAndSaveStaticDemo` memakai data dan foto demo induk lalu menulis `public/demo/<id-varian>/index.html`.
    - **Rute `app/api/admin/theme-variants/route.ts`** (modul `themes`): GET `?parent=`/`?id=`, POST (buat nonaktif, menyalin kategori/jenis acara/seri/musik/media bawaan induk, unduh font Google lewat `ensureGoogleFont`), POST `?preview` (render master induk + override dengan data demo induk), PUT (ubah/terbit: demo statis, antrean thumbnail, revalidate, purge Cloudflare), DELETE (409 bila dipakai undangan). Semua aksi tercatat di audit admin (`THEME_VARIANT_*`).
    - **Editor `/admin/theme-variants`** (`components/admin/ThemeVariantEditor.tsx`): daftar warna per kelompok nilai asli (swatch, hex, kembalikan), huruf per keluarga (katalog lokal atau Google Fonts lewat `GoogleFontPicker` yang langsung memasang font), pratinjau HP/Desktop yang dirender server sekali lalu override ditulis langsung ke `<style id="lux-master-overrides">` di iframe tanpa render ulang. Katalog admin menampilkan **Buat Varian** pada tema tulisan tangan dan **Edit** pada varian.
    - **Diuji:** `__tests__/integration/themeVariants.test.ts` (validasi, penyisipan, render dari induk, piring beku tidak berubah saat varian diubah) dan `__tests__/integration/themeVariantsApi.test.ts` (auth, buat/tolak, pratinjau, terbit menulis demo, master induk tidak berubah, hapus diblokir saat dipakai).
19. **Varian Tema — alat bantu editor dan pembanding tampilan (10 Nov 2026):**
    - **Pemakaian warna (`masterColorUsage`, `lib/themeVariantCss.ts`):** menghitung pemakaian tiap variabel per jenis properti (latar, teks, garis, bayangan, ikon) di `<style>` dan atribut `style` master di luar `:root`, termasuk lewat variabel lokal di selektor (`.kartu { --isi: var(--bg-card) }` meneruskan pemakaian ke `--bg-card`). Dikirim GET `/api/admin/theme-variants` sebagai `usage`. Editor memberi label "Latar 17 · Teks 10", mengurutkan dari yang paling banyak dipakai, dan menyembunyikan warna yang tidak dipakai CSS (bisa ditampilkan).
    - **Warnai ulang dengan palet (`recolorWithPalette`):** delapan palet `PALETTE_PRESETS` builder; terang-gelap (lightness) tiap warna asli dipertahankan sehingga hubungan kontras teks/latar master tetap, rona dari palet (warna netral diberi sedikit rona latar palet, warna gelap berona ikut warna utama, warna terang ikut aksen).
    - **Cek keterbacaan (`components/admin/variantReadability.ts`):** diukur dari dokumen pratinjau pada saat yang sama tanpa override lalu dengan override (transisi dibekukan sementara agar `getComputedStyle` memberi nilai akhir); latar efektif = tumpukan `background-color` leluhur, gradasi dihitung sebagai rata-rata titik gradasinya, teks di atas foto tanpa gradasi tidak dinilai. Hanya teks yang terbaca di master asli lalu jatuh di bawah WCAG AA (4,5; 3 untuk teks besar) yang dilaporkan; klik membuka sampul lewat tombol buka master bila teks berada di luar sampul, lalu menggulir dan menandai teksnya.
    - **Layar:** editor varian tersusun bertumpuk di bawah 768 px; Theme Builder kini bisa dibuka mulai 1024 px (tablet mendatar) dengan panel 300/260 px dan header dua baris di bawah 1280 px.
    - **Pembanding tampilan master (`scripts/verify-master-visual.ts`, `npm run test:master-visual`):** merender dua versi master (git `--ref` vs working tree, atau `--transform=tokenize`) dengan data demo, membandingkan CSS terhitung tiap elemen plus `::before`/`::after` di Chrome headless (skrip halaman mati, animasi beku) pada 375/1440 px, dengan kontrol negatif wajib. Bukti 10 Nov: `--ref=709a4c5e~1` (sebelum tokenisasi) → 108 perbandingan sama (54 master × 2 lebar).
    - **Diuji:** `__tests__/unit/variantColorTools.test.ts`.
20. **Editor Master: menyunting master tulisan tangan di atas desain aslinya (10 Nov 2026):**
    - **Alasan:** Theme Builder menyusun tema dari blueprint, jadi master tulisan tangan yang dibuka lewat "Salin ke Builder" hanya mendekati aslinya. Editor Master menyunting master itu sendiri tanpa menyusun ulang: tata letak, animasi, dan ornamen tetap identik, dan berkas master tidak pernah ditulis.
    - **Data:** suntingan disimpan di `Theme.masterOverrides` baris master itu sendiri (`parentTheme = null`, `builderSpec = null`); varian tetap baris dengan `parentTheme`. Penanda "varian" di kode kini `parentTheme && masterOverrides` (kartu admin, `loadParent`). `MasterOverrides` (`lib/themeVariantCss.ts`) bertambah `images` (path `/assets/...` master → `/uploads/theme-assets/<hash>.webp`), `hiddenSections` (id `<section>` master) dan `css` (aturan `customCssError` Theme Builder). Fungsi baru: `masterImageRefs`, `masterSections`, `masterExtraCss`, `overrideCount`; `applyMasterOverridesTo` mengganti rujukan gambar lalu menyisipkan `<style>` dengan id yang bisa dipilih.
    - **Render (`renderTemplateFile`):** `resolveMasterEdits(id)` (`lib/themeVariants.ts`, cache 30 detik bersama `resolveVariant`) diterapkan sebagai `<style id="lux-master-edits">` sebelum piring undangan dibekukan; override varian (`lux-master-overrides`) ditumpuk di atasnya, sehingga varian mewarisi gambar, seksi, dan CSS master induknya. Undangan yang sudah dibuat tidak berubah.
    - **Rute `app/api/admin/theme-variants/route.ts`:** GET `?master=<id>`, PUT `{ masterId, overrides }` (suntingan kosong = `masterOverrides` NULL; audit `THEME_MASTER_EDIT`; demo master dan demo varian aktifnya dibuat ulang), POST `?preview` dengan `mode: "master"`. Varian hanya boleh warna dan huruf (400 bila membawa gambar/seksi/CSS). `assetUsage` (`lib/themeBuilder/server.ts`) ikut memeriksa `masterOverrides`, sehingga gambar pengganti yang dipakai tidak bisa dihapus dari pustaka builder.
    - **UI:** tombol **Edit** pada kartu master tulisan tangan membuka `/admin/theme-variants?master=<id>` (`ThemeVariantEditor` mode master): warna, huruf, panel Gambar bawaan (unggah pengganti lewat `/api/admin/theme-builder/assets`, kembalikan ke asli), Seksi yang tampil, dan CSS tambahan dengan validasi langsung. Pergantian gambar merender ulang pratinjau di server; seksi dan CSS diterapkan langsung ke iframe.
    - **Diuji:** `__tests__/integration/themeMasterEdit.test.ts` (validasi, render dengan gambar/seksi/CSS/warna, piring beku tidak berubah, varian mewarisi suntingan, suntingan kosong mengembalikan aslinya, berkas master tidak berubah).
21. **Foto uji pratinjau Theme Builder dan perapian header (10 Nov 2026):**
    - **Slot (`lib/themeBuilder/simSlots.ts`, murni):** `SIM_SLOTS` (LANDING_COVER, LANDING_COVER_DESKTOP, HOME_PHOTO, DESKTOP_SIDEBAR, GROOM_PHOTO/BRIDE_PHOTO khusus pernikahan, CLOSING_COVER, GLOBAL_FIXED_BG) dan galeri maks. 8; `parseSimMedia` hanya menerima slot dikenal dan URL `/uploads/builder-sim/<24hex>.webp`.
    - **Unggah (`app/api/admin/theme-builder/sim-media/route.ts`, modul `themes`):** jenis berkas dari isi (PNG/WebP/JPEG), batas 12 MB dan 50 MP, diperkecil ke WebP 2000 px bernama hash isi di `public/uploads/builder-sim/` (gitignore). Foto tidak masuk ke spesifikasi tema; `runStaleDataCleanup` (`lib/lifecycleCleanup.ts`, cron 02:00) menghapus foto yang lebih tua dari `SIM_MEDIA_MAX_AGE_DAYS` (3 hari, `purgedSimMedia`).
    - **Pratinjau:** `renderBuilderPreview(spec, demoThemeId, "sim", sim)` = mode klien baru (data contoh, tanpa foto demo, media bawaan tema) ditambah foto uji sebagai baris `media` per slot (galeri sebagai `GALLERY`), sehingga engine memperlakukannya persis seperti unggahan klien, termasuk sampul desktop layar penuh dari `LANDING_COVER_DESKTOP`.
    - **UI:** tab **Foto uji** (`SimulatePanel`, `BuilderPanels.tsx`) dan tombol mode **Foto uji** di samping "Contoh demo"/"Klien baru"; daftar foto disimpan di `localStorage` peramban admin (`lux-builder-sim-media`), foto yang sudah dihapus cron (HEAD 404) dibuang saat builder dibuka.
    - **Perapian header builder:** header kini boleh dua baris di semua lebar (sebelumnya dipaksa satu baris di atas 1280 px sehingga "Mulai dari tema lama…" dan "Impor berkas" tertimpa grup perangkat di 1440 px); label tombol perangkat tampil mulai 1536 px; label "Lompat ke" tidak lagi terpecah; tombol sampul desktop berlabel "Sampul: terbelah / Sampul: layar penuh" dengan keterangan kapan sampul tampil penuh. Diaudit di 1024 dan 1440 px: tidak ada elemen header bertumpuk atau terpotong, dan delapan panel tanpa luapan horizontal.
    - **Diuji:** `__tests__/integration/builderSimMedia.test.ts`.
22. **Audit dan perbaikan keterbacaan master; perbaikan huruf `@font-face` (10 Nov 2026):**
    - **Alat:** `scripts/audit-master-contrast.ts` (`npm run audit:master-contrast`) dengan `scripts/masterHarness.ts` (daftar master, render demo yang disajikan server statis lokal bersama `public/` agar `/css/modules.css` termuat, Chrome headless). Pengukur `components/admin/variantReadability.ts` mendapat mode `hitTest` (`stackBackground`: latar dari tumpukan `elementsFromPoint`, termasuk `.fixed-bg-layer` yang bukan leluhur; pseudo-elemen hanya dihitung bila menutupi ≥ separuh elemen; `background-clip: text` diperlakukan sebagai warna teks; `gradientAverage` menumpuk tiap lapisan gradasi, foto di bawah scrim ≥ 45% dinilai dengan warna scrim). `scripts/verify-master-visual.ts` memakai harness yang sama dan ikut membandingkan keluarga `@font-face` yang terdaftar.
    - **Hasil:** pengukuran awal (hanya rantai leluhur, tanpa stylesheet bersama) 278 teks berat dan sebagian besar salah ukur; setelah alat diperbaiki 21 teks berat di 8 master, kini **0 berat**. Tersisa 53 teks dengan rasio 3–4,5 yang tidak diubah (termasuk tombol "Buka Undangan" candani/mayang/solaria).
    - **Perbaikan master (token, tanpa hex baru):** Valente: `<body style="--accent: var(--lux-c-54192b)">` (warna anggur gelap di atas hitam, rasio ±1,1–1,5, terbawa sejak berkas dibuat di 8964b7c5) dihapus sehingga `--accent` kembali ke `:root` Valente; balonku, buaian, mungil, temu, forum: warna teks/tombol pada selektor terkait memakai `color-mix` dengan token master; cendekia dan sinergi menetapkan `--event-accent`, kait opsional baru yang dibaca `buildUniversalEventCards` (`lib/themeEngine.ts`, `var(--event-accent, var(--primary))`) untuk label acara dan tautan peta.
    - **Bug `@font-face` sejak tokenisasi (709a4c5e, sudah tayang):** tokenizer mengganti deskriptor `font-family` di dalam `@font-face` menjadi `var(--lux-font-*)`, yang tidak sah, sehingga huruf khas aeterna, verona, burgundy-royale, starlit-dreams, dan lagaligo tidak termuat. `lib/themeTokenize.ts` kini menyamarkan blok `@font-face`, kelima master dikembalikan ke nama keluarga, dan `__tests__/unit/themeTokenize.test.ts` menjaga semua master.
    - **Tes builder:** "mendefinisikan semua variabel CSS yang dibaca potongan HTML engine" kini hanya mewajibkan variabel yang dibaca tanpa cadangan.

```
Spesifikasi (Theme.builderSpec, lib/themeBuilder/spec.ts)
  palet 8 warna + mode kanvas terang/gelap, 3 huruf (9 font lokal atau id "g:<Nama>" dari Google Fonts), tekstur, sudut,
  varian seksi (sampul, pembuka, mempelai, hitung mundur, penutup, judul, panel kiri desktop),
  animasi masuk, ornamen (seksi, x/y %, jangkar atas/bawah, lebar %, putar, kepekatan, cermin, lapisan)
        ↓ parseBuilderSpec: hex #rrggbb, pilihan katalog, angka dibatasi, src hanya pustaka ornamen
compileBuilderMaster (lib/themeBuilder/compile.ts)
  blueprint pernikahan → ganti blok :root → CSS varian (hanya menata markup yang ada)
  → ornamen di penanda <!-- lux-ornaments:<seksi> --> → data-lux-anim-preset di <html>
        ↓
auditBuilderMaster (lib/themeBuilder/audit.ts)
  wajib: semua token, data-lux-field, dan data-lux-section blueprint tetap ada;
  tidak ada hex/rgb di luar :root; semua skrip inline lolos parse
        ↓
POST/PUT /api/admin/theme-builder → tulis master + Theme(isActive=false, builderSpec)
PATCH → terbit hanya bila audit lolos → compileAndSaveStaticDemo
```

- **Pratinjau:** `renderTemplateFile(..., { templateSource })` merender master hasil kompilasi tanpa berkas dan tanpa piring, dengan data demo `buildDemoInvitation("kalandra")`. Ornamen digeser, diubah ukuran, dan diputar langsung di iframe; geometri diterapkan ke DOM tanpa render ulang, perubahan struktur memicu render ulang (debounce 400 ms).
- **Responsif:** kolom undangan (≤460 px) dirancang sekali untuk HP dan desktop; posisi/lebar ornamen dalam persen seksi sehingga menyesuaikan lebar 320–460 px; jangkar bawah menjaga ornamen dasar sampul/penutup pada tinggi layar berbeda. Panel kiri desktop memakai varian posisi teks.
- **Aset ornamen:** unggahan dikonversi ke WebP bernama hash isi (tidak pernah ditimpa) karena piring dan HTML terbit menautkan URL-nya. SVG ditolak.
- **Font Google (27 Okt 2026):** `lib/themeBuilder/fonts.ts` memuat katalog `fonts.google.com/metadata/fonts` (cache 12 jam, endpoint tidak resmi sehingga galatnya dilaporkan apa adanya) dan `ensureGoogleFont`: nama dicocokkan ke katalog, CSS diminta dari `fonts.googleapis.com/css2` dengan User-Agent peramban modern (agar woff2), hanya blok subset `latin` disimpan, berkas harus dari `fonts.gstatic.com`, berawalan `wOF2`, maksimal 600 KB, ditulis ke folder sementara lalu di-rename atomik ke `public/uploads/fonts/<slug>/` (`font.css` + `<n>.woff2`; permintaan serentak digabung). `compileBuilderMaster` menyisipkan `<link>` ke `/uploads/fonts/<slug>/font.css` dan `--font-*` dengan cadangan generik per peran. Rute `GET/POST /api/admin/theme-builder/fonts` (modul themes); simpan dan pratinjau memanggil `ensureSpecFonts`. `app/uploads/[...path]/route.ts` menyajikan `.woff2` dan `.css`. Folder diabaikan git dan diunduh ulang otomatis saat tema disimpan di lingkungan baru; undangan terbit tidak menghubungi Google.
- **Katalog klien (27 Okt 2026):** `GET /api/public/themes` memuat tema `isActive`; `thumbnailMobile/thumbnailDesktop` hanya berisi URL yang berkasnya ada (`lib/publicAsset.ts`, URL http(s) kustom dianggap ada), selain itu `null`, dan wizard serta `/demo` menampilkan kartu nama. Tautan "Lihat Demo" tetap memakai `/demo/<id>`.
- **Demo bukan isi repo (27 Okt 2026):** `public/demo/` diabaikan git (`.gitignore`, dilepas dari indeks; riwayat git tetap menyimpannya). Thumbnail dan foto demo adalah hasil turunan yang dibuat admin lewat Demo Studio atau `scripts/generate-all-thumbnails.ts`; render demo (`lib/demoInvitation.ts`) melewati berkas yang tidak ada, dan semua daftar tema (wizard, Studio ganti tema, `/demo`, tab Tema admin, landing) memakai `themeThumbnails` (`lib/publicAsset.ts`) sehingga tema tanpa thumbnail tampil sebagai kartu nama. Karusel koleksi landing (`lib/landingShowcase.ts`) diambil dari tema WEDDING aktif yang punya kedua thumbnail (maksimal 6, urut `sortOrder`) dan disembunyikan bila tidak ada; publikasi lewat builder me-revalidasi `/`. `scripts/audit-asset-refs.ts` mengecualikan rujukan `/demo/`. Tes tidak lagi bergantung pada berkas demo di repo (`emptyMediaRefs`, `catalogThumbnails`, `adminUploadsOutsideGit` membuat berkas contoh sendiri).
- **Rujukan media kosong (27 Okt 2026):** `lib/emptyMediaRefs.ts` dijalankan di akhir `renderTemplateFile`: `url('')` menjadi `none` dan `<img src="">` tanpa `id` dibuang (yang ber-`id`, mis. `luxMemPreviewImg` dan `luxLightboxImg`, diisi skrip dan dibiarkan). Sebelumnya 37 dari 44 tema menghasilkan 86 `url('')` dan 51 `src=""` saat slot kosong. `/uploads` hanya menyajikan `.css` dan `.woff2` dari `uploads/fonts/`.
- **Jenis acara (sejak 3 Nov 2026, bagian 27 butir 24):** keenam jenis acara. Pernikahan memakai `_blueprints/wedding/starter-blueprint.html`; ulang tahun, khitan, aqiqah, wisuda, dan gathering berbagi `_blueprints/single-name/starter-blueprint-single.html`.
- **Belum dicakup:** kolom form Studio untuk label baru (teks hias `hias1`–`hias3` hanya bisa diubah klien lewat Live Editor), impor "Mulai dari tema lama" untuk tema satu nama.
- **Uji:** `__tests__/integration/themeBuilder.test.ts` (19 tes: kontrak blueprint, injeksi spesifikasi, setiap varian, rute end-to-end).

**Struktur Folder `themes/` (27 Okt 2026):** satu aturan letak, `themes/<folder-acara>/<gaya>/<id>.html` untuk master dan `themes/_blueprints/<folder-acara>/` untuk kerangka (rincian dan tabel di `themes/README.md`). Folder acara adalah nama jenis acara huruf kecil, kecuali GATHERING yang di `general`. Pemetaan dan pembentukan path hanya ada di `lib/themePaths.ts` (`eventFolderOf`, `THEME_EVENT_FOLDERS`, `masterDir`, `masterFilePath`, `masterPathOf`), dipakai renderer (`lib/renderTemplate.ts`), rute admin tema (POST/PUT/DELETE dan sinkronisasi), builder (`lib/themeBuilder/server.ts`), `scripts/sync-themes.ts`, dan `scripts/seed-theme-default-media.ts`. Jalur lama di renderer dihapus karena tidak ada berkas di sana: `themes/<gaya>/<id>.html`, `themes/<id>.html`, dan `themes/gathering/`. Dijaga `__tests__/unit/themeFolders.test.ts` (6 tes: pemetaan, isi `themes/`, tidak ada master liar, ID unik huruf kecil, setiap master ditemukan renderer di letaknya). Folder `general` tidak diganti nama menjadi `gathering` karena akan mengubah nama unduhan blueprint dan banyak rujukan tanpa manfaat setelah pemetaan dipusatkan.

**Peta Aset & Siklus Demo (27 Okt 2026):**
* **Pemilik tiap folder di `public/`:** `assets/` (ornamen, merek, lottie: milik platform, dilacak git; master tema, draf klien, dan HTML terbit menautnya dengan URL absolut sehingga path ini **tidak boleh dipindah**), `fonts/`, `css/`, `music/` (milik platform), `theme-assets/<idTema>/` (aset milik tema yang baru, dilacak git; path sah media bawaan), `demo/<idTema>/` (hanya etalase: foto contoh dan thumbnail dilacak git, `index.html` hasil generate di-gitignore), `uploads/` (runtime, tidak dilacak: `invitations`, `guest-memories`, `proofs`, `theme-assets` unggahan builder, `demo` unggahan admin produksi, `brand`), `published/` (HTML terbit hasil generate, di-gitignore), `downloads/` (salinan blueprint, identik dengan sumber dan dijaga tes).
* **Siklus demo:** teks demo ada di DB (`admin_settings.theme_demo_<id>`) dengan bawaan di `lib/demoRegistry.ts`; foto berupa berkas (`public/demo/<id>/`, tidak dilacak git sejak 27 Okt 2026; unggahan admin produksi di `public/uploads/demo/<id>/`); `public/demo/<id>/index.html` adalah cache. Cache dibuat saat admin menyimpan tema/Studio Demo/foto demo atau menekan sinkronisasi (`compileAllStaticDemos`), dan oleh `app/demo/[theme]/route.ts` saat ada pengunjung membuka demo yang belum punya cache. Cron harian mengompilasi ulang cache yang berumur > 7 hari karena tanggal acara demo dihitung saat kompilasi (`demoEventDate`, bagian 27 butir 56). Hapus tema (`DELETE /api/admin/themes`, ditolak 409 bila dipakai undangan) menghapus baris tema, `theme_demo_<id>`, master, `public/demo/<id>`, dan `public/uploads/demo/<id>`.
* **Berkas demo dirujuk dinamis:** `memory_01..04.webp` dirujuk lewat `lib/demoInvitation.ts`, bukan lewat path tertulis; jangan menghapus berkas demo berdasarkan pencarian path teks saja.
* **Gerbang rujukan aset:** `scripts/audit-asset-refs.ts` harus exit 0 sebelum deploy.

**Kontainmen Tata Letak Desktop Split (27 Okt 2026):** di layar >= 900px hero kiri harus bersih dan isi undangan tidak boleh keluar dari kolom kanan 460px. Akar masalah: kolom (z-index 20 di 24 master) berada di atas hero dan tidak memotong luapan, sehingga ornamen builder yang berada di luar tepi kolom (posisi -20..120% dengan lebar sampai 140%), bayangan kolom, modal QR (`position: fixed; inset: 0`), dan toast (`left: 50%` dari viewport) menimpa hero. Perbaikan: blueprint (`themes/_blueprints/wedding/starter-blueprint.html` dan dua salinan unduhan) menaikkan hero (z-index 12, `overflow: hidden`), memotong kolom (`overflow-x: clip`, cadangan `hidden`), dan mematok modal serta toast ke kolom; mesin render menyisipkan `<style id="luxDesktopContainment">` (`DESKTOP_CONTAINMENT_STYLE` di `lib/renderTemplate.ts`) untuk dua keluarga master (`.sidebar-desktop`+`.main-scroll-panel`, dan `.left-hero`+`.right-panel`/`.page-wrap`) sehingga 33 master, draf klien, dan HTML terbit berikutnya ikut tertangani tanpa menyunting berkas satu per satu. Latar global (`.fixed-bg-layer`, `.scrim-canvas`) dan sampul desktop memang sudah dipatok ke kolom; cover punya dua slot (`LANDING_COVER` mobile, `LANDING_COVER_DESKTOP` desktop yang jatuh ke mobile bila kosong). Uji kontrak: `__tests__/unit/desktopSplitContainment.test.ts`. Belum diuji visual di peramban.

**Slot Media per Tema (`Theme.mediaSlots`, `Invitation.themeMediaSlots`, 19 Nov 2026):** tema mendeklarasikan slot foto klien yang benar-benar tampil (`{ SLOT: { places: string[], preview? } }`, `lib/themeMediaSlots.ts`; galeri tidak ikut). Kolom `themes.media_slots` dan `invitations.theme_media_slots` (JSONB, migrasi `20261119130000_media_slots`); `null` = belum dideklarasikan, semua slot berlaku seperti sebelumnya (114 master tulisan tangan saat fitur ini rilis). Untuk tema Theme Builder, deklarasi dan `preview` ilustrasi diturunkan otomatis dari spesifikasi saat disimpan/dimigrasi/dibangun ulang (`builderMediaSlots` di `lib/themeBuilder/mediaSlots.ts`, disimpan oleh `app/api/admin/theme-builder/route.ts`, `scripts/migrate-legacy-to-builder.ts`, dan `scripts/rebuild-builder-masters.ts`). Salinan diambil saat undangan dibuat dan saat tema diganti (`loadThemeMediaSnapshot`, `lib/themeDefaultMedia.ts`; Varian Tema tanpa deklarasi memakai deklarasi master induknya). Mesin membuang media slot yang tidak dideklarasikan sebelum `applyThemeDefaultMedia` (`filterDeclaredMedia`), sehingga foto sisa tema lama tidak menutup gambar tema atau membatalkan cover bawaan; baris `invitation_media` tidak dihapus. Detail perilaku: bagian 27 butir 73 dan 75.

**Media Bawaan Tema (`Theme.defaultMedia`, `Invitation.themeDefaultMedia`, 27 Okt 2026):**
* **Model data:** `themes.default_media` (JSONB) memetakan slot ke path aset milik tema; `invitations.theme_default_media` adalah salinan yang diambil saat undangan dibuat (`app/api/client/invitations/create/route.ts`) dan saat klien/admin mengganti tema (`app/api/client/invitations/[id]/route.ts`). Mengubah bawaan tema oleh admin tidak menyentuh undangan yang sudah ada; ganti tema menyalin ulang. Logika dan aturan ada di `lib/themeDefaultMedia.ts`.
* **Slot yang boleh punya bawaan:** `LANDING_COVER`, `DESKTOP_SIDEBAR`, `GLOBAL_FIXED_BG`, `CLOSING_COVER`. Foto personal (`HOME_PHOTO`, `GROOM_PHOTO`, `BRIDE_PHOTO`, `GALLERY`) tidak pernah punya foto bawaan (foto model orang lain tidak boleh sampai ke klien; mempelai tanpa foto memakai monogram inisial). Path yang sah hanya `/theme-assets/`, `/assets/ornaments/`, `/uploads/theme-assets/`; `/demo/` (foto etalase) dan unggahan klien ditolak oleh `parseThemeDefaultMedia` dan `validateThemeDefaultMedia`.
* **Resolusi di mesin:** `composeInvitationData` menambahkan bawaan ke `inv.media` untuk slot yang belum diisi klien (`applyThemeDefaultMedia`), sehingga seluruh composer jenis acara membaca jalur yang sama. Foto klien selalu menang; cover bawaan tidak dipakai bila klien sudah punya cover atau latar sendiri. `GLOBAL_FIXED_BG` tidak disuntikkan karena latar bawaan sudah dirender CSS master (`.fixed-bg-layer`, `--canvas-texture`); nilainya hanya menjadi thumbnail "Bawaan tema" di Studio. Galeri kosong tidak lagi diisi gambar bawaan, dan gambar OG tanpa cover memakai `/assets/brand/og-banner.jpg` (bukan `/demo/<tema>/cover.webp`).
* **Sumber nilai:** tema builder menurunkan `GLOBAL_FIXED_BG` dari `spec.texture` saat simpan (`builderDefaultMedia`); master tulisan tangan diisi dari CSS `.fixed-bg-layer` oleh `scripts/seed-theme-default-media.ts` (dry-run default, `--apply` menulis; juga mengisi salinan undangan lama dari piring draf miliknya dan mengosongkan isian Studio Demo yang menaut latar yang filenya tidak ada). Admin dapat menyetel lewat `PUT /api/admin/themes` (`defaultMedia`, divalidasi).
* **Studio klien:** `PhotoInput` satu baris ringkas per slot (thumbnail 48×64 px di HP): thumbnail selalu ada, berupa unggahan klien, gambar bawaan tema ("Bawaan tema"), swatch palet ("Warna utama tema"), atau bingkai kosong ("Belum ada gambar"). Tidak ada kotak unggah terpisah; aksinya "Ganti gambar" atau "Unggah gambar", "Hapus gambar" (hanya bila ada unggahan; kembali ke bawaan tema), dan "Tempel URL". Diuji di browser pada 320 px. Slot milik tema yang kosong **dan** tanpa gambar bawaan jatuh ke palet tema: master merender gradient/warna dari token (`var(--bg-canvas)`, `var(--primary)`), dan Studio menampilkan swatch "Warna utama tema" dari `--primary` di `:root` piring draf (`lib/themePalette.ts`, dikirim `GET /api/client/invitations/[id]` sebagai `themeMainColor`, hanya warna yang lolos `safeCssColor`). Teks "Wajib diisi sebelum terbit" pada slot sidebar, penutup, dan latar dihapus karena tidak pernah ditegakkan di kode dan bertentangan dengan adanya bawaan. Lima tema satu nama (`riang`, `fajar`, `buaian`, `toga`, `prakarsa`) tidak punya gambar latar bawaan; latarnya gradient palet.
* **Builder:** `BuilderSpec.defaultMedia` (`LANDING_COVER`, `DESKTOP_SIDEBAR`, `CLOSING_COVER`, dari pustaka latar `/assets/ornaments/background/*` atau gambar tanpa transparansi yang diunggah admin (`/uploads/theme-assets/<hash>`, divalidasi `isAllowedBackdropSrc`, juga untuk `spec.texture`); spesifikasi lama tanpa field ini tetap sah). `builderDefaultMedia(spec)` = `GLOBAL_FIXED_BG` dari `spec.texture` + pilihan admin, disimpan ke `Theme.defaultMedia` saat simpan. Panel "Media bawaan" (tab Warna) memilih per slot (atau "Palet" = tanpa gambar), dan toolbar punya dua mode pratinjau: "Contoh demo" (foto dan data contoh) dan "Klien baru" (`renderBuilderPreview(spec, "kalandra", "client")`: tanpa media dan galeri klien, hanya bawaan tema, monogram, dan palet). Diuji di browser: ornamen builder di x=-18% yang menjulur 242 px ke kiri kolom terpotong, hero di atasnya, toast berpusat di kolom.
* **Blok konten dengan properti relatif (tingkat A, 27 Okt):** `BuilderSpec.blocks` (`cover-names`, `opening-photo`, `opening-names`, `couple-photo-1`, `couple-photo-2`, `countdown`, `closing-content`) dengan `x`, `y` (persen ukuran elemen itu sendiri, -60..60), `scale` (0,5..2), `rotate` (-180..180). Penanda `data-lux-block` ada di blueprint pernikahan (7, dijaga tes dan audit kode `block`). Kompilasi memakai properti CSS individual `translate`, `rotate`, `scale` (tidak menimpa `transform` varian dan animasi masuk), sehingga blok tetap mengalir bersama isi klien. Di pratinjau, klik blok memilihnya, seret menggeser (menempel ke 0 bila dekat), panah menggeser 0,5 (Shift 2), Delete mengatur ulang, dan inspektur punya slider; daftar "Posisi elemen" ada di tab Tata letak. Properti diterapkan langsung ke pratinjau tanpa muat ulang. Diuji di browser: geser 20%/10%/25% terukur tepat di lebar 320, 375, dan 460 px, tetap benar dengan nama yang membuat blok setinggi 320 px, dan tidak menghasilkan gulir samping bahkan pada geser maksimum dan skala 2x. Belum ada: ornamen yang menempel ke blok (ornamen masih persen terhadap seksi).
* **Penyempurnaan builder (28 Okt):**
  * **Blok dan lapisan:** blueprint punya 28 penanda `data-lux-block` (judul, foto, label peran, nama, orang tua, Instagram, "&", jadwal Home, dll.; dijaga tes). Batas geser ±1500 persen dengan kolom angka, tombol Tengahkan, menempel ke tengah, dan ikon reset di tiap slider yang sudah berubah (`Slider.resetTo`). `BlockProps.z` (-9..9) menambah `position:relative; z-index:2+z` hanya bila bukan 0: blok bersarang bertumpuk di dalam wadahnya (wadah seksi z-index 2), blok yang langsung berada di seksi juga bersaing dengan ornamen (belakang 1, depan 3). Blok opsional boleh disembunyikan; `cover-names`, `cover-guest`, `rsvp-form`, `home-schedule` wajib tampil. Ornamen: lapisan belakang/depan plus urutan tumpuk (`moveOrnament`).
  * **Bingkai foto berjendela:** `lib/themeBuilder/frameWindow.ts` mengukur jendela transparan dari alpha (sharp, isi-banjir dari tengah, bbox pecahan dan rasio piksel; jendela harus tertutup, tiap sisi ≥ 8% dan luas ≥ 12% gambar, lihat butir 41 bagian 27); `frameCss` menaruh `::after` sehingga jendela tepat menimpa wadah foto (wadah `min-height:0`, lihat butir 35 bagian 27), dan `fitSpecFrames` selalu menghitung ulang di server (nilai klien tidak dipercaya). Daftar bingkai di picker hanya memuat gambar berjendela dari seluruh pustaka (`GET /api/admin/theme-builder/frame-window`), tanpa folder khusus. Gambar tanpa jendela tidak ditawarkan; spesifikasi lama yang memakainya tetap dirender sebagai overlay.
  * **Jadwal acara di Home:** `eventsPlacement` ("section" | "home"); token `{{eventDataHtml}}` dipindah, tidak digandakan, dan seksi Acara disembunyikan lewat `<style id="lux-builder-events">`.
  * **Teks bawaan (`spec.texts`):** 40 kunci label (`BUILDER_TEXTS`, kunci sama dengan `data-lux-field="customLabels.<kunci>"`), satu baris, maks. 300 karakter, tanpa `<`, `>`, `{{`. Jenis "static" (teks tertulis di master) diganti saat kompilasi (`applyStaticTexts`, ikon SVG dipertahankan, di-escape); jenis "engine" (token mesin seperti `{{openBtn}}`) tetap bertoken supaya audit lolos dan dipasang lewat `applyBuilderTexts` (`lib/themeBuilder/texts.ts`) pada blueprint di `composeWeddingData` (dibaca dari `Theme.builderSpec`, atau `inv.builderTexts` untuk pratinjau rancangan belum tersimpan). `POST /api/client/invitations/create` menumpuk `spec.texts` di atas label awal undangan, karena label awal itu menimpa teks master; tanpa langkah ini teks admin tidak sampai ke klien (ditemukan tes alur klien). Isian klien di Studio tetap menang. Panel "Teks" menampilkan teks yang sedang tampil (respons pratinjau memuat `labels` hasil `extractRenderedLabels`), menandai yang diubah, dan bisa dikembalikan per kunci atau semua. Halaman Studio klien masih memakai `getThemeBlueprint` di sisi klien sebagai cadangan tampilan; label tersimpan di undangan didahulukan, jadi teks builder tampil benar untuk undangan yang dibuat sesudah perubahan ini.
  * **Tekstur latar dan media bawaan dari unggahan:** panel Warna punya tombol unggah (PNG, WebP, JPEG); gambar tanpa transparansi tampil di pilihan tekstur dan tiga slot media bawaan, yang bertransparansi di ornamen dan bingkai. Penanda `opaque` dibaca dari metadata WebP hasil konversi, jadi ornamen yang sama sekali tidak punya piksel transparan masuk ke daftar latar, bukan ke daftar ornamen (admin diberi tahu lewat pesan setelah unggah).
  * **Pratinjau:** tautan non-`#` diblokir agar klik tidak membuka halaman lain di dalam iframe. Font Google dipilih per peran dan diunduh ke server saat dipilih.
  * **Dependensi dan lingkungan uji:** next 16.4.3, vitest 5, prisma 7.10.1 (`npm audit` 0). Server uji `luxenary-test` memakai `AUTH_URL=http://localhost:3100`. Akun uji lokal `admin123` hanya di `luxenary_test` dan dinonaktifkan tiap `vitest run` penuh (`adminCredentials.test.ts`), jadi dibuat ulang sesudah tes terakhir; jangan dibuat di produksi.
  * **Pengerasan alur admin dan ganti tema (28 Okt, lanjutan):**
    * **Label saat klien ganti tema:** `lib/themeLabels.ts` menyatukan penyusun label awal (`loadThemeLabelContext`, sebelumnya inline di rute `create`) dan `featureSettingsForThemeChange`. Undangan menyimpan `featureSettings.labelDefaults` (snapshot label awal tema yang dibekukan, ditulis saat dibuat, saat tema berganti, dan oleh `seedRenderedLabels` untuk non-pernikahan). Saat tema berganti (PUT `/api/client/invitations/[id]` dan masuk ulang wizard `create`), label klien yang masih sama dengan snapshot mengikuti tema baru, label hasil edit klien dan tagline cover yang diedit dipertahankan. Undangan pernikahan lama tanpa snapshot memakai bawaan tema lama yang dihitung ulang; non-pernikahan lama tanpa snapshot semua labelnya dianggap hasil edit (bawaannya berasal dari render master dan tidak bisa dihitung ulang tanpa merender tema lama). Keterbatasan: undangan lama yang labelnya dibekukan dari tema selain yang sekarang dipakai tidak cocok dengan pembanding dan labelnya tetap.
    * **Versi simpan (etag):** `GET /api/admin/theme-builder?id=` mengembalikan `etag` (sha1 16 hex dari `builderSpec` tersimpan); PUT menerima `baseEtag` dan menjawab 409 `code: "STALE"` bila admin lain sudah menyimpan, sehingga perubahannya tidak tertimpa diam-diam. POST/PUT mengembalikan etag baru. Tanpa `baseEtag` simpan tetap diterima (klien lama).
    * **Jejak audit:** `recordBuilderAudit` menulis `AdminAuditLog` untuk `THEME_BUILDER_CREATE`, `THEME_BUILDER_SAVE`, `THEME_BUILDER_PUBLISH`, `THEME_BUILDER_UNPUBLISH`, `THEME_ASSET_UPLOAD`, `THEME_ASSET_DELETE`. Kegagalan menulis jejak dicatat sebagai galat dan tidak membatalkan aksi yang sudah berhasil.
    * **Batas unggahan:** `limitInputPixels` 50 MP pada unggahan pustaka (PNG 9000x9000 hanya ~700 KB tetapi mengembang ratusan MB saat didekode; di VPS 2 GB itu cukup untuk mematikan proses); lewat batas dijawab 413.
    * **Cache katalog:** simpan tema aktif, terbit, dan tarik memanggil `purgeCloudflareCache({ purgeEverything: true })` (dilewati bila `CF_*` kosong) karena `/api/public/themes` berumur `s-maxage=86400`.
    * **Pemulihan:** backup harian hanya snapshot DB; master builder di `themes/` dan gambar di `public/uploads/theme-assets/` tidak ikut. `scripts/rebuild-builder-masters.ts` (rencana saja; `--apply` menulis) mengompilasi ulang master dari `Theme.builderSpec` dan melaporkan aset unggahan yang hilang (exit 1). Gambar unggahan tetap harus dipulihkan dari cadangan folder uploads.
    * **Diperiksa dan aman:** semua handler `/api/admin/theme-builder/*` memakai `requireAdminModule("themes")`; token label berada di konteks teks (bukan atribut atau skrip) dan `<`, `>`, `{{`, `}}` ditolak sehingga teks bermusuhan (`$&`, kutip, `javascript:`) tampil sebagai teks tanpa elemen baru. Teks "static" di-escape saat kompilasi dan teks "engine" di-escape oleh engine saat render (`A & "B"` tampil `A &amp; &quot;B&quot;` di HTML); teruji di `builderLifecycle`.
  * **Siklus hidup tema (28 Okt, lanjutan 2):**
    * **Musik bawaan:** `Theme.defaultMusicUrl` dapat dipilih di panel Terbit dari pustaka musik sistem (`MusicPreset` aktif). POST/PUT menerima `defaultMusicUrl`; nilai di luar pustaka dijawab 400, string kosong menghapus (ikut musik seri), dan PUT tanpa field itu mempertahankan nilai lama (`resolveThemeMusic`). Rute `create` klien sudah membaca kolom ini.
    * **Riwayat versi:** tabel `theme_builder_revisions` (`ThemeBuilderRevision`, cascade ke `themes`) menyimpan spesifikasi tiap penyimpanan yang mengubahnya (`recordBuilderRevision`; pembanding memakai JSON berkunci terurut karena JSONB tidak menjaga urutan kunci), 30 terbaru per tema. Tema yang dibuat sebelum ada riwayat mendapat versi dasar (tanpa nama admin) saat disimpan pertama kali. `GET ?revisions=<id>` daftar, `GET ?revision=<revId>` spesifikasi satu versi. "Muat ke editor" mengganti rancangan di editor sebagai perubahan biasa (bisa diurungkan, nama dan musik tidak berubah) dan baru berlaku setelah disimpan lewat alur PUT biasa dengan etag.
    * **Duplikat:** `POST /api/admin/theme-builder {duplicateFrom}` menyalin spesifikasi dan musik tersimpan di server (bukan isi editor) menjadi draf `<nama> Salinan` dengan ID unik berurutan (`-2`, `-3`, ...); hanya tema builder, tema tulisan tangan dijawab 404.
    * **Ekspor dan impor:** `lib/themeBuilder/bundle.ts`. `GET ?export=<id>` mengunduh `<id>.luxtheme.json` (`format: "luxenary-builder-theme"`, `version: 1`) berisi identitas, spesifikasi, dan gambar unggahan yang ditaut (base64). `POST /api/admin/theme-builder/import` memverifikasi seluruh berkas sebelum menulis: bentuk dan versi, spesifikasi lewat `parseBuilderSpec`, nama gambar harus `<24 hex>.webp`, hash isi harus sama dengan nama (rusak atau diubah ditolak), WebP harus terbaca (batas 50 MP, 6 MB per gambar, 80 gambar, 30 MB berkas). Gambar yang lolos ditulis tanpa menimpa; impor tidak membuat tema, tetapi mengembalikan spesifikasi dan identitas yang dimuat editor sebagai draf baru. Gambar yang ditaut tetapi tidak ada di berkas dan di disk dilaporkan (`missingAssets`); musik yang tidak ada di pustaka server tujuan dilepas (`musicDropped`).
    * **Cadangan di luar DB:** `scripts/export-builder-themes.ts [folder]` (bawaan `backups/builder-themes`, diabaikan git) mengekspor semua tema builder sebagai berkas di atas; `scripts/rebuild-builder-masters.ts --assets-from <folder> [--apply]` memulihkan gambar unggahan yang hilang dari folder itu sebelum memeriksa master. Audit: `THEME_BUILDER_EXPORT`, `THEME_BUILDER_IMPORT`; duplikat tercatat sebagai `THEME_BUILDER_CREATE`.
  * **Teks hias dan ornamen menempel ke blok (28 Okt, lanjutan 3):** keduanya memakai tipe `BuilderOrnament` yang sama, sehingga geser, putar, ukuran, lapisan, urutan tumpukan, duplikat, urung, ekspor, dan riwayat tidak ditulis ulang.
    * **Teks hias:** `ornament.text` (`OrnamentText`: `value` maks. 80 karakter satu baris tanpa `<`, `>`, `{{`, `}}`; `font` salah satu peran `heading|script|body` yang dipetakan ke `var(--font-<peran>)`; `size` 10-96 px; `spacing` 0-0.5 em; `color` hanya token palet `primary|secondary|accent|text|on-dark`, jadi ikut berganti bersama palet). `src` dikosongkan. Teks di-escape saat kompilasi (`ornamentHtml`) dan secara bawaan tidak diedit klien.
    * **Teks hias yang bisa diedit klien (29 Okt):** `ornament.text.labelKey` (`hias1`-`hias3`, `EDITABLE_TEXT_KEYS`, unik per tema, divalidasi parser; salinan ornamen dibuat statis agar kunci tidak ganda). Kompilasi menambah `data-lux-field="customLabels.<kunci>"` pada elemen ornamen itu sendiri (bukan anak elemen berlabel, jadi tidak bocor ke label lain) dan membuang `aria-hidden` karena isinya kini isi undangan. Render menerapkan `customLabels[kunci]` klien ke elemen itu dengan escape (mekanisme label yang sama), dan `extractRenderedLabels` membekukan teks admin sebagai label awal. `<style id="lux-builder-editable">` menjaga `position:absolute` karena mode sunting Studio memberi `[data-lux-field]{position:relative}`, dan membuat teks menerima klik hanya saat `contenteditable`. Terbukti: render mode sunting (`?mode=edit`) memberi `contenteditable` hanya pada teks editable, posisi tetap absolut, mengetik menghasilkan `LUX_INLINE_EDIT_CHANGE` dengan `customLabels.hias1`; Studio menyimpan seluruh objek undangan lewat `saveSection()` sehingga kunci baru ikut tersimpan (tes `builderThemeClientFlow`: simpan lewat PUT lalu pratinjau menampilkan teks klien ter-escape). Mengubah teks awal di tema tidak mengubah undangan yang labelnya sudah diubah klien. Saat klien ganti tema, `reconcileLabelsOnThemeChange` tidak membawa kunci `hias1`-`hias3` (terikat pada posisi dan gaya satu tema, bukan arti seperti `openBtn`), sehingga tema baru memakai teks hias bawaan adminnya; label lain mengikuti aturan lama (belum diubah klien ikut tema baru, yang diedit dipertahankan). Belum diuji di Studio sungguhan (login klien memakai Google).
    * **Pembatasan label klien:** `validateCustomLabels` (`lib/featureSettings.ts`, dipakai `mergeFeatureSettingsInput`): kunci `^[A-Za-z0-9_]{1,60}$`, nilai string maks. 1000 karakter, teks hias `hias1`-`hias3` maks. 120 karakter (admin 80; kotaknya berukuran tetap di atas desain), maks. 100 kunci. Pelanggaran menolak seluruh simpan dengan galat yang ditampilkan Studio (mis. "Teks hias maksimal 120 karakter (sekarang 130)"), bukan dibuang diam-diam; nilai yang sama dengan tersimpan selalu lolos. Inspektor builder memperingatkan kontras rendah warna teks hias (perkiraan latar: `bgDark` untuk sampul, panel kiri, dan penutup berlatar foto, kanvas untuk seksi lain; ambang 3:1 untuk 24 px ke atas, 4.5:1 di bawahnya).
    * **Uji peramban otomatis:** `scripts/e2e-browser-smoke.ts` (Chrome headless lewat DevTools Protocol, tanpa dependensi baru; hanya `luxenary_test` dan server lokal; sesi untuk akun yang terdaftar di DB uji). Memeriksa 6 halaman klien plus Live Editor tanpa luapan horizontal di 320 dan 375 px, ketik teks hias editable lalu "Simpan Semua" tersimpan di DB, teks hias 130 karakter ditolak dengan pesan, dan builder admin termuat tanpa galat skrip di 1440 px; label yang diubah uji dikembalikan. Putaran pertama menemukan luapan 20 px di `/dashboard/moments` pada 320 px (select format stempel tanggal berhuruf 16 px tidak bisa menyusut; diperbaiki dengan `min-w-0 flex-1`). `mergeFeatureSettingsInput` menggabungkan `customLabels` per kunci (Studio hanya pernah menulis kunci, tidak pernah menghapusnya), sehingga tab Studio yang basi tidak menghapus label yang baru diubah dari tab lain; untuk kunci yang sama, nilai terakhir yang disimpan menang. `line-height` ditulis inline di `ornamentStyle` karena `.lux-orn` di blueprint memakai 0; cermin tidak berlaku pada teks. Panel Ornamen punya "Tambah teks di seksi ...", dan teks baru di sampul, panel kiri, dan penutup otomatis berwarna `on-dark`.
    * **Menempel ke blok:** `ornament.attach` (id dari `ATTACHABLE_BLOCKS`); `section` dipaksa mengikuti seksi blok. Posisi `x`/`y` dan `width` berupa persen kotak blok (jangkauan `ORNAMENT_POSITION_LIMITS.block` x -150..250, y -400..500, karena blok bisa setinggi satu baris), bukan seksi. `compileBuilderMaster` memasang ornamen sebagai anak pertama elemen blok (`attachToBlocks`, galat bila penanda blok hilang dari blueprint), berupa `span` agar tetap sah di dalam `<p>` (`div` menutup `<p>` otomatis), dan `<style id="lux-builder-attach">` memberi blok `position:relative; isolation:isolate`, ornamen belakang `z-index:-1` (di bawah isi blok, di atas latarnya) dan depan `z-index:3`. Blok foto (`opening-photo`, `couple-photo-1/2`) yang ditempeli dibuka dari `overflow:hidden` dan pemotongan sudut dipindah ke `> img` (`border-radius:inherit`); aturan bingkai foto juga memakai `> img` agar gambar ornamen tidak ikut dipotong.
    * **Blok yang tidak bisa ditempeli:** semua blok yang elemennya membawa `data-lux-field` (judul seksi, label dan nama mempelai, orang tua). `extractRenderedLabels` dan sunting langsung Studio (`el.innerText`) mengambil seluruh isi elemen berlabel, sehingga ornamen di dalamnya bocor sebagai teks label klien. Daftar `ATTACHABLE_BLOCKS` dicocokkan dengan blueprint oleh tes `builderAttach`, dan `auditBuilderMaster` kini melaporkan kode `ornament` bila ada `lux-orn` di dalam elemen berlabel.
    * **Pratinjau builder:** ornamen menempel diseret terhadap kotak blok memakai tiga penanda tanpa ukuran di pojok blok (`measureBlockFrame`), sehingga geser dan ubah ukuran benar walau blok digeser, diputar, atau diskalakan (uji: blok 25 derajat, skala 1,3, geser 60x20 px menggeser ornamen tepat 60x20 px). Urutan tumpukan ornamen menempel disusun per blok (`isStackPeer`: seksi, lapisan, dan `attach` sama). `structuralKey` memuat `attach` dan jenis teks/gambar; isi, huruf, ukuran, dan warna teks diterapkan langsung ke dokumen pratinjau.
  * **Ornamen sebaris, thumbnail, dan jembatan master lama (28 Okt, lanjutan 4):**
    * **Sebaris sebelum blok:** `ornament.before` (id blok mana pun, termasuk yang berlabel) dan `ornament.gap` (0-96 px). Ornamen menjadi elemen alur `<div class="lux-flow">` yang dipasang sebagai saudara tepat sebelum elemen blok (`insertBeforeBlocks`), di tengah kolom dengan `width` maks. 100 persen kolom dan `margin: gap auto`; `x`, `y`, `anchor`, `layer` dipaksa tetap. Karena bukan anak elemen berlabel, pembaca label dan Studio tidak terpengaruh (diuji). Tidak bersama `attach`. Kelas `lux-orn` (absolut) tidak dipakai; pratinjau menyorot dan memilihnya tanpa pegangan seret. Ornamen sebaris ikut tersembunyi bila bloknya disembunyikan: elemennya diberi `data-orn-before="<blok>"` dan kelas `lux-flow-off` (`<style id="lux-builder-flow">`), diatur saat kompilasi dan langsung di pratinjau (diuji menyembunyikan dan menampilkan blok). Inspektor memakai satu kontrol "Penempatan" (Bebas, Menempel, Sebaris) lewat `OrnamentPlacement`.
    * **Thumbnail otomatis:** `scripts/generate-builder-thumbnails.ts <id>|--all` mengompilasi demo statis tema (`compileAndSaveStaticDemo`) lalu memotretnya lewat `generate-all-thumbnails.ts` (Chrome lokal via DevTools Protocol, 400x800 dan 1280x800) ke `public/demo/<id>/thumbnail_*.webp`, yang dibaca katalog otomatis (`lib/publicAsset.ts`). Server Next.js harus menyala di `APP_URL`. `public/demo/` tidak ikut git, jadi thumbnail harus dibuat di mesin yang menyajikannya; sejak 4 Nov 2026 server produksi memotretnya sendiri lewat antrean (bagian 27 butir 27).
    * **Jembatan master lama:** `seedSpecFromMaster` kini juga membaca huruf (`legacyFonts`: keluarga `font-family` paling sering per peran heading/body/script; hanya keluarga Google yang dikenali, yang bukan bawaan builder dipasang sebagai `g:<Nama>`), media bawaan (`legacyDefaultMedia`: hanya nilai yang sah untuk slot builder) dan musik bawaan tema lama. Teruji pada seluruh master pernikahan. Master tulisan tangan tetap tidak dapat diedit langsung di builder (lihat entri "Tema lama dan builder").
    * **Temuan uji menyeluruh (29 Okt):** (1) Sapuan 54 kombinasi (7 kelompok varian x semua opsi x ornamen menempel di 16 blok atau sebaris di 25 blok, lebar 320 px, lewat `POST /api/admin/theme-builder/preview`) menemukan satu luapan horizontal: ornamen sebaris di depan `couple-amp` pada varian Mempelai "Berdampingan" (anak langsung `.couple-grid` yang berbaris menyamping, 12 px). `couple-amp` kini masuk `FLOW_EXCLUDED_BLOCKS` (ditolak parser, tidak ditawarkan inspektor); menempel ke blok itu tetap boleh. (2) Pratinjau: klik di area kosong sampul memilih blok tersembunyi di balik sampul karena `elementsFromPoint` memuat elemen di bawah sampul; `editableAt` kini hanya menerima isi sampul selama sampul tampil. (3) Dua blok bersyarat di blueprint, `opening-photo` (`{{#if hasCustomHomePhoto}}`) dan `story-title` (`{{#if showStory}}`): ornamen menempel atau sebaris pada keduanya ikut hilang bersama blok bila syaratnya tidak terpenuhi (disengaja; tidak ada foto berarti tidak ada hiasan foto). (4) Mode pratinjau klien dengan 24 ornamen: 60 label identik dengan tanpa ornamen, tidak ada kebocoran.
    * **Uji Studio klien sungguhan (29 Okt):** login klien hanya lewat Google (penyedia sandi di `auth.ts` khusus portal admin), dan kunci Google belum dikonfigurasi di lingkungan uji. Uji memakai pengguna klien yang sudah terdaftar di `luxenary_test` dengan sesi yang diterbitkan lewat `encode` dari `next-auth/jwt` (`AUTH_SECRET` lokal, salt `authjs.session-token`, klaim `id`, `email`, `role: CLIENT`, `isAdmin: false`); aplikasi mengakhiri sesi bila pengguna tidak ada di tabel `users`, jadi hanya akun terdaftar yang bisa. Tanpa mengubah kode `auth.ts`. Hasil di Studio (mode klien murni, tanpa remote): sunting teks hias editable lewat klik dan ketik, "Simpan Semua", label tersimpan di `featureSettings.customLabels` dengan 46 label lain utuh, bertahan setelah muat ulang, dapat dikosongkan lalu dipulihkan. Temuan: tab Live Editor membuat halaman bergeser ke samping 25 px di 320 px (baris alat tanpa `flex-wrap`); diperbaiki di `dashboard/invitation/[id]/page.tsx`.
    * **Migrasi massal master lama (29 Okt):** `scripts/migrate-legacy-to-builder.ts [id ...] [--apply]` (rencana saja tanpa `--apply`) membuat draf `<id>-builder` (`isActive=false`, versi dasar di riwayat) untuk tiap tema pernikahan tulisan tangan memakai `seedSpecFromMaster` ditambah media dan musik tema lama. Tema lama dan undangan klien tidak disentuh; yang sudah punya padanan dilewati sehingga aman diulang. Hasilnya padanan, bukan salinan: tata letak mengikuti blueprint dan desain tulisan tangan tidak ikut. Pada DB uji: 33 dari 33 draf lolos audit; palet terbaca penuh (6 dari 8) pada 24 master dan hanya 2 dari 8 pada 9 master yang warnanya tertulis mati di luar `:root` (ameera, artisan, aurelia, dillalucky, kalandra, papercut, prameswari, valente, wave); huruf 2-3 dari 3. Master hasilnya berada di `themes/` (tidak ikut git) seperti master builder lain.
    * **Catatan rilis:** aturan bingkai foto berubah menjadi `> img`, jadi master builder yang sudah ada dan memakai bingkai foto perlu dikompilasi ulang: `npx tsx scripts/rebuild-builder-masters.ts` (rencana) lalu `--apply`.
  * **Uji:** `builderLayout`, `builderAttach`, `frameWindow`, `googleFonts` (unit); `themeBuilder`, `builderThemeClientFlow`, `builderBackdropUpload`, `builderTextsLayers`, `builderHardening`, `builderLifecycle`, `builderMigration` (integrasi: draf dari master lama lewat rute builder, terbit, undangan klien, pratinjau Studio).
* **Tema lama dan builder (27 Okt):** master tulisan tangan tidak dapat diedit langsung di builder. Ukuran: 0 dari 44 punya `data-lux-section`; 1605 warna hex tertulis mati di luar `:root`; rata-rata 4,9 dari 11 variabel `:root`; dua keluarga struktur (`.sidebar-desktop`+`.main-scroll-panel`, `.left-hero`+`.right-panel`); 44 master hanya 33 rangka body unik (kelompok sama: papercut/wave/dillalucky/prameswari, bulukumba/gowa/maros/takalar, bone/soppeng/wajo, makale/rantepao/toraja, artisan/ameera). Karena itu migrasi penuh berarti menulis ulang 28+ templat dengan verifikasi visual masing-masing, dan tidak dilakukan sekaligus. Jembatan yang ada: "Mulai dari tema lama" di builder (hanya tema baru) membaca palet `:root` dan latar `.fixed-bg-layer` master lama lewat `lib/themeBuilder/legacySeed.ts` (`GET /api/admin/theme-builder?legacy=1` daftar, `?from=<id>` titik awal beserta laporan palet terbaca dan warna mati yang tidak ikut) dan mengisi rancangan baru berbasis blueprint; master lama dan undangan klien tidak disentuh, dan tata letak mengikuti blueprint. Teruji untuk 33 dari 33 master pernikahan (spesifikasi valid, palet dari `:root`).
* **Cover desktop (koreksi 27 Okt):** mesin sudah punya dua mode yang disengaja. Cover mobile layar penuh di HP; bila klien mengunggah `LANDING_COVER_DESKTOP` (`hasCustomCoverDesktop`), mesin menampilkannya **layar penuh** (`FULLSCREEN OVERRIDE`, 100vw) sebagai gerbang pembuka yang hilang setelah undangan dibuka. Tanpa unggahan, cover mengikuti master (kolom 460 px pada blueprint dan `candani`, layar penuh pada `valente`). Jangan memaksa kolom 460 px: itu merusak mode landscape desktop.
* **Terbit ulang terkendali:** `scripts/republish-published.ts` (rencana saja tanpa `--apply`; `--min-days=7`; `--purge` opsional) memilih undangan PUBLISHED tidak terkunci permanen dengan hari tamu datang >= N hari lagi (`lib/republishPlan.ts`, 3 tes). Penerbit memulai sinkron arsip NAS di latar belakang, jadi skrip menunggu `waitForPendingArchiveSyncs()` sebelum menutup koneksi. Diuji pada DB uji: 8 PUBLISHED, 7 diterbitkan ulang, 0 galat, idempoten.
* **Cache demo harus dibangun ulang setelah perubahan mesin/master:** `scripts/rebuild-static-demos.ts` (hanya menulis `public/demo/<id>/index.html`; tidak menyentuh Cloudflare, draf klien, atau HTML terbit). Temuan uji browser 27 Okt: demo yang disajikan masih cache lama sampai dibangun ulang, sehingga perbaikan kontainmen desktop tidak terlihat.
* **Gerbang:** `scripts/audit-asset-refs.ts` (hanya membaca) memindai kode, seed, master, dan DB; gagal bila ada path aset yang tidak ada di `public/` atau master/bawaan yang menaut `/demo/`. Uji: `__tests__/integration/themeDefaultMedia.test.ts`.
* **Belum dicakup:** pemilih bawaan cover/sidebar/penutup untuk 33 master tulisan tangan lewat UI admin (hanya lewat `PUT /api/admin/themes`; tema builder sudah punya panelnya). Slot foto personal yang kosong memakai monogram inisial (pernikahan) atau bingkai kosong di Studio.

**Arsitektur Piring Mandiri & Mekanisme Penghapusan Tema:**
* **Batas pembekuan:** piring hanya membekukan HTML master (struktur, CSS, ornamen, label). Data dihitung langsung setiap render dari DB (mis. `Theme.defaultMusicUrl`, setelan `theme_demo_<id>`), sedangkan HTML terbit di `public/published` adalah snapshot statis sampai diterbitkan ulang. Draf yang hilang atau korup disalin ulang dari master saat ini.
* **Forking ke Piring Mandiri:** Saat klien membuka studio undangan, sistem menyalin template master ke piring undangan di tabel `invitation_drafts` (sebelum 18 Nov 2026: `data/drafts/{invitationId}.html`).
* **Prioritas Piring:** `renderTemplateFile` selalu memprioritaskan piring draft fisik klien sebelum mencari file master.
* **Resiliensi Penghapusan Tema oleh Admin:**
  1. Penghapusan tema di Admin menghapus row database, master `themes/`, dan folder `public/demo/` (*Hard Delete Steril*).
  2. Undangan klien yang sudah memiliki piring (`invitation_drafts`) tetap **100% aman dan utuh** tanpa terpengaruh penghapusan master.
  3. Klien yang belum memiliki piring draft akan melihat layar panduan transparan *"Tema Tidak Tersedia"* (bebas dari fallback siluman/hardcode) untuk memilih tema aktif lain.
  4. Penggantian tema oleh klien di Dashboard otomatis me-unlink piring draft lama dan menyalin template master baru.
* **Standar Kontrak Placeholder Nama Mempelai (Cover vs Profil):**
  - **Cover Buka Undangan, Hero Title, Sidebar Desktop, & Closing Footer:** Wajib menggunakan Nama Panggilan (`{{firstName}} & {{secondName}}`). Menghasilkan impresi visual yang elegan, intim, dan bersih.
  - **Seksi Profil Pasangan (*The Couple*):** Menggunakan Nama Lengkap beserta Gelar Akademik/Adat (`{{firstFullName}} & {{secondFullName}}`), dilengkapi info orang tua (`{{firstParents}}` & `{{secondParents}}`) dan akun Instagram.
  - **Monogram & Inisial Logo Dinamis (`firstInitial`, `secondInitial`, `coupleMonogram`):** Mengambil huruf awal nama panggilan mempelai secara otomatis sesuai `displayOrder` untuk *brand watermark* atau *crest logo* di desktop hero.
  - **Label Seksi & Pengantar Profil Universal (`coupleSectionEyebrow`, `coupleSectionSub`):** Menjamin pengantar profil bersifat universal dan elegan tanpa benturan terminologi keagamaan yang kaku.
* **Arsitektur Seksi Penutup Adaptif 100vh (`.site-footer` / `.closing-sec`) & Fallback Label:**
  - **Variabel Dinamis Template Engine:**
    - `closingPhotoUrl`: URL foto dari slot media `CLOSING_COVER` (atau `null` jika kosong).
    - `hasClosingPhoto`: Boolean ketersediaan foto.
    - `closingPhotoClass`: `"has-closing-photo"` bila ada foto, atau `"no-closing-photo"` bila kosong.
    - `closingBgStyle`: CSS inline `background-image: url(...)` dinamis yang disematkan langsung pada tag `<footer class="site-footer {{closingPhotoClass}}" style="{{closingBgStyle}}">` di 29 dari 39 tema dan blueprint, menjamin foto penutup yang diunggah klien langsung tampil mulus.
  - **Dua Mode Tampilan Outro 100vh & Standarisasi Layout Dinamis:**
    1. *Mode Kanvas Kosong (`no-closing-photo`):* Layar penuh 100vh murni transparan (`background: transparent;`) menyatu sempurna dengan kanvas latar belakang global (`body` dan `.fixed-bg-layer`) dan token palet tema (`--bg-dark`) tanpa balok warna solid / hex mati. Blok ucapan terima kasih dan nama mempelai terpusat rapi di tengah layar (`justify-content: center; align-items: center; text-align: center; gap: 1.5rem;`).
    2. *Mode Foto Penutup (`has-closing-photo`):* Foto penutup mengisi background layar penuh via `style="{{closingBgStyle}}"` dengan overlay gradasi/scrim pelindung keterbacaan teks. Tata letak footer bertransformasi ke `justify-content: space-between;` dengan ornamen kultural statis di atas (`.closing-top-ornament`, scale 80px) dan blok konten doa/mempelai (`.closing-content`) merapat elegan ke bagian bawah layar. Hal ini menjamin foto mempelai di latar tengah tetap terekspos jelas tanpa tertutup teks.
  - **Standarisasi Proporsi Split Desktop (Golden Ratio 460px di Seluruh 19 Tema Master):**
    - 33 dari 39 tema fisik (semua tema wedding) kini mengadopsi rasio proporsional desktop presisi: panel undangan kanan dikunci pada lebar ideal smartphone flagship **`width: 460px; margin-left: calc(100% - 460px);`**, sementara sidebar Hero kiri otomatis membentang mengisi seluruh sisa panggung layar widescreen (`width: calc(100% - 460px);`).
    - Menghilangkan total masalah konten melar pada monitor besar (1920px Full HD atau ultrawide), dan menjamin floating dock navigasi (`.bottom-dock`) selalu terpusat simetris di tengah panel undangan (`left: calc(100% - 230px) !important;`).
  - **Arsitektur Layar Sampul Pembuka Full-Global Desktop (`.cover-screen` / `.cover-overlay` 100vw):**
    - Pada tema modern dan minimalist (`aurelia`, `valente`, `artisan`, `ameera`, `chronicle`, dan `lumina`), layar sampul pembuka (`.cover-screen` / `.cover-overlay`) pada layar lebar (`@media (min-width: 900px)`) membentang penuh 100% viewport (`width: 100%; left: 0; right: 0; padding: 4rem 2.5rem;`).
    - Memanfaatkan foto landscape 16:9 (`LANDING_COVER_DESKTOP`) secara maksimal sebelum undangan dibuka. Elemen konten terpusat rapi dengan sub-kontainer adaptif (`.cover-top (max-width: 1100px)`, `.cover-center (max-width: 850px)`, `.cover-bottom (max-width: 520px)`).
    - Setelah tombol *"Buka Undangan"* diklik, panel konten kanan berukuran 460px aktif berdampingan dengan hero sidebar kiri.
  - **Arsitektur Desain Silver Screen & Cinema Viewfinder (Tema Lumina):**
    - Tema `lumina.html` mengadopsi bahasa desain **Modern Cinema / Silver Screen Aesthetics**:
      - **Global Cinema Opening Cover 100vw:** Layar pembuka `.cover-overlay` membentang penuh 100% viewport (`width: 100%; left: 0; right: 0; padding: 4rem 2.5rem;`) dengan sub-kontainer adaptif `.cover-center` (`max-width: 850px`), tipografi judul `Cinzel` berskala responsif (`clamp(3.2rem, 5.5vw, 5.2rem)`), transisi curtain slide-up (`translateY(-100%)`), serta dukungan foto landscape 16:9 (`landingCoverDesktopUrl`).
      - **Cinema Viewfinder Frame:** Frame foto mempelai (`.couple-photo-wrap`) berukuran 165px x 220px dengan rasio portrait 3:4 tegas (`border-radius: 4px; padding: 4px;`), dilengkapi aksen sudut *viewfinder* kamera perak halus (`::before` dan `::after` dengan `border-color: var(--silver-white)`).
      - **Cinematic Reel Love Story Timeline:** Seksi Love Story (`#story`) mengadopsi rel film vertikal 1px dengan pendaran perak (`.journey-timeline::before`), penanda babak berupa *lens aperture node* 11px konsentris berkilau perak, serta narasi babak melayang tanpa kotak latar (*cardless*) dengan pemisah *dashed chapter separator* (`border-bottom: 1px dashed var(--cinema-border)`).
  - **Arsitektur Desain Editorial Newspaper & Magazine Timeline (Tema Chronicle):**
    - Tema `chronicle.html` mengadopsi bahasa desain **High-Fashion Editorial & Magazine**:
      - **Global Opening Cover 100vw:** Layar pembuka `.cover-overlay` membentang penuh 100% viewport dengan sub-kontainer adaptif `.cover-center` (`max-width: 850px`), tipografi headline `Bellefair` berskala responsif (`clamp(3.2rem, 5.5vw, 5.5rem)`), dan tombol pembuka majalah `.btn-open-issue`.
      - **Editorial Love Story Timeline (Pure Editorial / Cardless):** Seksi Love Story (`#story`) mengadopsi rel garis vertikal editorial 1px bergradasi (`.journey-timeline::before`), penanda babak berupa diamond node 9px (`transform: rotate(45deg)`), dan babak narasi majalah tanpa kotak latar (*cardless*) dengan pembatas garis putus-putus halus (`border-bottom: 1px dashed var(--editorial-border)`).
  - **Arsitektur Desain Modern Arch & Romantic Silhouette (Tema Ameera):**
    - Tema `ameera.html` mengadopsi bahasa desain **Modern Arch / Romantic Silhouette** yang membedakannya secara tegas dari karakter tajam/kaku tema `artisan.html`:
      - **Modern Arch Dome:** Kartu acara (`.event-block-item`, `.event-unified-venue-card`, `.access-pass-card`) menggunakan kubah lengkung modern (`border-radius: 80px 80px 20px 20px` hingga `90px 90px 24px 24px`) dengan efek *frosted glassmorphism* (`backdrop-filter: blur(20px)`).
      - **Capsule & Pill Ergonomics:** Seluruh tombol CTA (`.btn-buka`, `.btn-outline-box`, `.btn-map-outline`, `.btn-rsvp-submit`, `.gift-tab-btn`, `.btn-copy`) menggunakan bentuk kapsul ergonomis (`border-radius: 9999px`).
      - **Romantic Countdown Shrine:** Modul hitung mundur dibungkus kontainer kapsul melengkung halus (`border-radius: 20px`) berlatar semi-transparan `color-mix(in srgb, var(--bg-dark) 55%, transparent)`.
      - **Modern Arch Love Story Timeline:** Seksi Love Story (`#story`) dilengkapi rel garis vertikal bergradasi (`.journey-timeline::before`), penanda node mutiara berkilau (`.story-chapter-block::before`), kartu babak kubah lengkung (`border-radius: 28px 28px 16px 16px`), dan pill badge babak (`border-radius: 9999px`).
      - **Soft Rounded Form & Cards:** Input RSVP (`border-radius: 12px`), kartu ucapan (`border-radius: 14px`), dan kartu rekening bank (`border-radius: 18px`) memberikan kesan modern, ramah, dan anggun.
  - **Orkestrasi Multi-Sesi Acara & Sinkronisasi Kalender (`lib/themeEngine.ts`):**
    - **Deduplikasi Cerdas Lokasi & Tanggal (`isSameLocationForAll`):**
      - *Skenario 1 (Satu Tempat & Satu Hari):* Jika seluruh sesi berada pada tanggal dan venue yang sama, kartu venue disatukan di bagian bawah (`.event-unified-venue-card`) dengan satu tombol Google Maps terpusat.
      - *Skenario 2 (Beda Hari atau Beda Lokasi):* Jika terdapat sesi pada hari yang berbeda (misal: Mappacci hari Jumat, Akad & Resepsi hari Sabtu) atau gedung berbeda, setiap sesi dirender dalam kartu mandiri dengan tombol Google Maps masing-masing, serta mencantumkan tanggal spesifik sesi (`.ev-session-date`) secara eksplisit di atas jam acara guna mengeliminasi kebingungan tamu.
    - **Prioritas Acara Utama pada Tautan Kalender (`googleCalendarUrl`):**
      - Tautan Google Calendar secara konsisten membaca tanggal dan lokasi dari sesi yang ditandai sebagai **Acara Utama (`isPrimary: true`)** (`primaryEvent?.location || primaryEvent?.address`), menjamin agenda kalender tamu sinkron 1:1 dengan acara puncak pernikahan.
      - Jam dibangun `buildGoogleCalendarUrl` (`lib/invitationUtils.ts`, dipakai mesin pernikahan dan satu nama): jam mulai/selesai sesi (`startTime`/`endTime`, atau teks `time` seperti "19.00 – 22.00 WITA") dikonversi dari WIB/WITA/WIT (+7/+8/+9) ke UTC; tanpa jam selesai berdurasi 3 jam, lewat tengah malam dihitung ke hari berikutnya, tanpa jam mulai menjadi acara sehari penuh. Sebelum 29 Okt 2026 jam ditulis mati `T010000Z-T140000Z` (08.00-21.00 WIB), sehingga resepsi 19.00 WITA tercatat 09.00 di kalender tamu. HTML yang sudah terbit membawa tautan lama sampai dibangun ulang (`scripts/republish-published.ts --apply`).
    - **Sinkronisasi Hitung Mundur (*Countdown Timer*) ke Sesi Acara Utama (`targetDate`):**
      - Seluruh 39 tema master (`aurelia`, `artisan`, `kalandra`, `valente`, `wave`, `papercut`, `ameera`, `chronicle`, `lumina`, `solaria`, `prameswari`, `dillalucky`, `badrika`, `mayang`, `candani`, `lagaligo`, `toraja`, `rantepao`, `makale`, `bugis`, `bone`, `wajo`, `soppeng`, `makassar`, `gowa`, `maros`, `takalar`, `bulukumba`, `verona`, `aeterna`, `burgundy-royale`, `vintage-forest`, `starlit-dreams`, serta varian multi-event) kini mengonsumsi `targetDate` yang ditambatkan secara presisi ke `primaryEventDate` dan jam mulai acara utama, menjamin angka hitung mundur hari H selalu aktif dan seragam.
  - **Standarisasi Tipografi Anti-Overflow Split Desktop (Mobile-Emulation Scale):**
    - **Akar Masalah Tipografi `vw`:** Unit CSS `vw` mengevaluasi lebar seluruh layar peramban (1440px - 1920px), bukan lebar kontainer 460px. Hal ini membuat judul besar berhuruf kapital (misal "LIVE STREAMING") atau font kaligrafi (seperti *Parisienne* / *Cinzel*) membengkak hingga >54px dan meluap keluar dari panel split kanan.
    - **Pemberian Cap Maksimal:** Pada media query `@media (min-width: 900px)`, seluruh judul seksi `.sec-main-title, .sec-heading` dikunci maksimal pada `font-size: clamp(1.75rem, 2.1rem, 2.3rem) !important;` dengan proteksi `overflow-wrap: break-word !important; word-break: break-word !important;`.
    - **Penerapan pada Starter Blueprint (`themes/_blueprints/wedding/starter-blueprint.html` & `public/downloads/starter-blueprint.html`):** Arsitektur `.layout-wrapper`, `.sidebar-desktop`, `.main-scroll-panel` (460px), seksi pembuka 100vh `#home`, dan aturan tipografi anti-overflow telah diintegrasikan langsung ke dalam master starter blueprint sebagai standar emas bagi para Theme Builder.
  - **Standarisasi Ergonomi & Dimensi Mobile UI-UX (Golden Mobile Standard):**
    - **Aksesibilitas Viewport & iOS Dynamic Island / Home Bar Insets:**
      - Seluruh tema master wajib mengadopsi `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">` tanpa atribut `user-scalable=no` (sesuai WCAG 1.4.4 Text Resizing). Parameter `viewport-fit=cover` memastikan WebKit Safari mengaktifkan variabel lingkungan `env(safe-area-inset-*)`.
      - Komponen navigasi mengambang (`.bottom-dock`) wajib menggunakan `bottom: calc(18px + env(safe-area-inset-bottom, 0px))` untuk mencegah tabrakan dengan garis gestur *Home Indicator* 34px iOS.
      - Kontrol musik mengambang (`.music-fab`) wajib menggunakan `top: calc(18px + env(safe-area-inset-top, 0px))` dan `right: calc(18px + env(safe-area-inset-right, 0px))` untuk menghindari tabrakan dengan *Dynamic Island* / Notch kamera depan iPhone.
    - **Proteksi Anti-Zoom Liar Safari iOS pada Form Input:**
      - Seluruh elemen kontrol formulir (`.form-in, .form-sel, .form-ta`) dikunci pada ukuran font minimum **`16px`** (`font-size: 16px;`). Hal ini mencegah Safari iOS melakukan pembesaran paksa (*auto-zoom jarring*) saat tamu memfokuskan input RSVP atau ucapan.
    - **Standar Ukuran Area Sentuh (Apple HIG & Google Material Compliance):**
      - Tombol menu dock navigasi (`.dock-a` / `.dock-btn`) memiliki dimensi sentuhan minimum **44 × 44 px** dengan deklarasi `touch-action: manipulation;`.
      - Tombol salin rekening (`.btn-copy`) dinormalisasi dengan tinggi sentuhan $\ge 38\text{px}$ dan padding nyaman ($0.55\text{rem } 1.1\text{rem}$) demi kenyamanan tamu lansia.
    - **Standarisasi Galeri Masonry Universal (Mobile & Desktop Split 100% Identik):**
      - Engine universal `lib/themeEngine.ts`, `lib/demoRegistry.ts`, dan `public/css/modules.css` menerapkan tata letak Masonry **2 kolom** (`columns: 2 !important; column-gap: 8px;`) secara universal pada feed seksi Our Moment (dibatasi 2–3 baris pertama / maks 6 foto) maupun pada modal galeri penuh. Tidak ada disparitas media query antara desktop dan mobile karena panel kanan desktop berukuran representasi mobile yang identik (~460px). Setiap foto mengalir alami (`break-inside: avoid; height: auto;`) mengisi ruang secara padat tanpa menyisakan ruang kosong atau foto mengecil.
    - **Standarisasi Dasbor Klien pada Layar Ponsel (`/dashboard`):**
      - Dock navigasi bawah mengambang (`layout.tsx`) diperbarui menggunakan `bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]` guna mencegah interferensi gestur Home Indicator iOS 34px.
      - Grid metrik lisensi akun (`page.tsx`) dioptimalkan menjadi flex wrap responsif (`flex-col sm:flex-row gap-1.5`) agar teks paket dan tombol upgrade tidak saling bertubrukan pada perangkat sempit 360px.
      - Menghilangkan redundansi jarak kosong bawah di halaman RSVP (`pb-20` dihapus, mengandalkan proteksi padding dock terpusat `pb-28` di layout).
      - Tombol salin link tamu pada buku tamu (`guests/page.tsx`) ditingkatkan ke ukuran ergonomis minimum 36px (`touch-manipulation`), dan tabel pratinjau CSV dibungkus kontainer `overflow-x-auto min-w-[340px]`.
  - **Arsitektur Lapisan Zero-Fake Fallback & Infinite Seamless Flow:**
    - **Standarisasi Universal Fallback Background Tema Master (`/assets/ornaments/background/`):**
      - **Penetapan Pustaka Terpusat (Canonical Directory):** Seluruh tema master sistem Luxenary-Invite menggunakan pustaka ornamen latar terpusat yang berlokasi di `public/assets/ornaments/background/` (dapat diakses oleh browser melalui path URL publik `/assets/ornaments/background/<nama-file>`) dan pustaka adat di `/assets/ornaments/bugis/`.
      - **Hukum Arsitektur Anti-Copy (Zero-Copy Invariant):**
        - DILARANG KERAS menyalin (*copy*) atau menduplikasi berkas fisik ornamen latar ke folder demo (`public/demo/<tema>/`) maupun folder unggahan klien (`public/uploads/...`).
        - Berkas demo (`/public/demo/...`) adalah aset konten mandiri untuk keperluan showcase studio, sedangkan `/public/uploads/...` adalah data privat klien. Menimpa atau menyalin aset ornamen sistem ke dalam folder demo/klien adalah pelanggaran fatal pemisahan domain aset (*separation of concerns*).
        - Seluruh template tema master WAJIB memanggil langsung berkas melalui **path URL publik absolut** (`/assets/ornaments/background/<nama-file>`) di dalam stylesheet internalnya.
      - **Katalog 6 Aset Ornamen Fallback Kanonikal:**
        1. `/assets/ornaments/background/background-cream.webp`: Tekstur lembut palet krem hangat (standar tema modern minimalis).
        2. `/assets/ornaments/background/background-cream1.webp`: Serat kertas mewah bertekstur (*warm textured paper*) untuk tema kontemporer & editorial.
        3. `/assets/ornaments/background/background-flower.webp`: Ilustrasi botani klasik (*vintage floral lace*) untuk tema floral & botanical luxury.
        4. `/assets/ornaments/background/background-monocrhome.webp`: Gradasi obsidian monokrom bersih (*clean dark monochrome*) untuk tema modern arsitektural.
        5. `/assets/ornaments/background/background-monocrhome1.webp`: Tekstur monokrom artistik (*monochrome architectural weave*) untuk tema seni kontemporer & wisuda.
        6. `/assets/ornaments/background/background-red.webp`: Beludru marun mendalam & emas adat (*royal red velvet & gold*) untuk tema adat Toraja, Makale, dan Rantepao.
        7. `/assets/ornaments/background/bg-maroon.webp`: Beludru marun sakral Bugis (*Bugis royal velvet*) untuk tema rumpun Bugis (`bugis`, `bone`, `soppeng`, `wajo`, `lagaligo`, `dillalucky`).
        8. `/assets/ornaments/background/bg-makassar.webp`: Tekstur kain pelaminan aksara Lontara kuno & motif emas adat Makassar (*Makassar royal gold lontara*) untuk tema rumpun Makassar (`makassar`, `gowa`, `maros`, `takalar`, `bulukumba`).
      - **Kontrak Teknis CSS & Template Rendering:**
        - Latar belakang fallback dideklarasikan pada selector `.fixed-bg-layer` sebagai jaring pengaman terbawah di bawah lapisan scrim/gradasi pelindung:
          ```css
          .fixed-bg-layer {
            position: fixed;
            inset: 0;
            width: 100%;
            height: 100vh;
            background-image: linear-gradient(
              180deg,
              color-mix(in srgb, var(--bg-dark) 20%, transparent) 0%,
              color-mix(in srgb, var(--primary) 22%, transparent) 35%,
              color-mix(in srgb, var(--bg-dark) 42%, transparent) 75%,
              color-mix(in srgb, var(--bg-dark) 62%, transparent) 100%
            ), url('/assets/ornaments/background/<nama-file>.png');
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;
            z-index: 1;
            pointer-events: none;
          }
          .fixed-bg-layer.has-custom-bg {
            background-image: linear-gradient(
              180deg,
              color-mix(in srgb, var(--bg-dark) 20%, transparent) 0%,
              color-mix(in srgb, var(--primary) 22%, transparent) 35%,
              color-mix(in srgb, var(--bg-dark) 42%, transparent) 75%,
              color-mix(in srgb, var(--bg-dark) 62%, transparent) 100%
            ), var(--custom-bg);
          }
          ```
        - Struktur HTML elemen kanvas:
          ```html
          <div class="fixed-bg-layer{{#if globalBgUrl}} has-custom-bg{{/if}}" aria-hidden="true"{{#if globalBgUrl}} style="--custom-bg: url('{{globalBgUrl}}');"{{/if}}></div>
          ```
        - **Logika Eksekusi Hulu-ke-Hilir:**
          - Saat klien/admin **tidak mengunggah media latar** (`globalBgUrl` kosong/null), engine `lib/themeEngine.ts` meneruskan string kosong (`""`), class `.has-custom-bg` tidak dicetak, dan browser otomatis menampilkan gambar ornamen fallback bawaan sistem di balik gradasi warna palet aktif. Tidak ada gambar rusak (*broken image 404*) atau layar hitam polos.
      - **Fleksibilitas Desain Slot Media & Layering Ornamen Khas Tema:**
        - `GLOBAL_FIXED_BG`: Kanvas latar belakang seluruh undangan pada `.fixed-bg-layer` dengan fallback ornamen bawaan sistem saat slot tidak diisi.
        - `LANDING_COVER` / `LANDING_COVER_DESKTOP`: Slot media unggahan untuk layar pembuka / cover gateway (`.cover-screen`). Setiap tema memiliki kebebasan desain tersendiri; tema bebas memadukan slot `landingCoverUrl` dengan aset ornamen/motif latar sistem (seperti perpaduan layer di tema Makassar) untuk mempertahankan identitas estetik dan ciri khas budaya tema tersebut.
        - `DESKTOP_SIDEBAR` / `HOME_PHOTO`: Slot media hero dan sidebar layar lebar yang dapat berdiri sendiri atau berpadu dengan tekstur ornamen tema sesuai karakter visual tema masing-masing.
      - **Matriks Pemetaan Fallback Background 39 Tema Master:**
        | No | Tema | Kategori | File Fallback Background Bawaan |
        | :--- | :--- | :--- | :--- |
        | 1 | `al-khalid` | Aqiqah / Minimalist | `/assets/ornaments/background/background-cream.webp` |
        | 2 | `kalandra-birthday` | Birthday / Minimalist | `/assets/ornaments/background/background-monocrhome.webp` |
        | 3 | `festivo` | Birthday / Modern | `/assets/ornaments/background/background-monocrhome1.webp` |
        | 4 | `sinergi` | General / Modern | `/assets/ornaments/background/background-monocrhome1.webp` |
        | 5 | `al-fariz` | Khitan / Traditional | `/assets/ornaments/background/background-cream1.webp` |
        | 6 | `artisan` | Wedding / Minimalist | `/assets/ornaments/background/background-monocrhome1.webp` |
        | 7 | `aurelia` | Wedding / Minimalist | `/assets/ornaments/background/background-flower.webp` |
        | 8 | `kalandra` | Wedding / Minimalist | `/assets/ornaments/background/background-monocrhome.webp` |
        | 9 | `verona` | Wedding / Minimalist | `/assets/ornaments/background/background-cream.webp` |
        | 10 | `aeterna` | Wedding / Minimalist | `/assets/ornaments/background/background-cream1.webp` |
        | 11 | `valente` | Wedding / Minimalist | `/assets/ornaments/background/background-flower.webp` |
        | 12 | `ameera` | Wedding / Modern | `/assets/ornaments/background/background-flower.webp` |
        | 13 | `badrika` | Wedding / Modern | `/assets/ornaments/background/background-monocrhome.webp` |
        | 14 | `burgundy-royale` | Wedding / Modern | `/assets/ornaments/background/background-red.webp` |
        | 15 | `candani` | Wedding / Modern | `/assets/ornaments/background/background-cream.webp` |
        | 16 | `chronicle` | Wedding / Modern | `/assets/ornaments/background/background-cream1.webp` |
        | 17 | `lumina` | Wedding / Modern | `/assets/ornaments/background/background-flower.webp` |
        | 18 | `mayang` | Wedding / Modern | `/assets/ornaments/background/background-flower.webp` |
        | 19 | `papercut` | Wedding / Modern | `/assets/ornaments/background/background-cream.webp` |
        | 20 | `solaria` | Wedding / Modern | `/assets/ornaments/background/background-cream.webp` |
        | 21 | `starlit-dreams` | Wedding / Modern | `/assets/ornaments/background/background-monocrhome.webp` |
        | 22 | `vintage-forest` | Wedding / Modern | `/assets/ornaments/background/background-cream.webp` |
        | 23 | `wave` | Wedding / Modern | `/assets/ornaments/background/background-monocrhome1.webp` |
        | 24 | `bone` | Wedding / Traditional | `/assets/ornaments/background/bg-maroon.webp` |
        | 25 | `bugis` | Wedding / Traditional | `/assets/ornaments/background/bg-maroon.webp` |
        | 26 | `bulukumba` | Wedding / Traditional | `/assets/ornaments/background/bg-makassar.webp` |
        | 27 | `dillalucky` | Wedding / Traditional | `/assets/ornaments/background/bg-maroon.webp` |
        | 28 | `gowa` | Wedding / Traditional | `/assets/ornaments/background/bg-makassar.webp` |
        | 29 | `lagaligo` | Wedding / Traditional | `/assets/ornaments/background/bg-maroon.webp` |
        | 30 | `makale` | Wedding / Traditional | `/assets/ornaments/background/background-red.webp` |
        | 31 | `makassar` | Wedding / Traditional | `/assets/ornaments/background/background-cream.webp` |
        | 32 | `maros` | Wedding / Traditional | `/assets/ornaments/background/bg-makassar.webp` |
        | 33 | `prameswari` | Wedding / Traditional | `/assets/ornaments/background/background-flower.webp` |
        | 34 | `rantepao` | Wedding / Traditional | `/assets/ornaments/background/background-red.webp` |
        | 35 | `soppeng` | Wedding / Traditional | `/assets/ornaments/background/bg-maroon.webp` |
        | 36 | `takalar` | Wedding / Traditional | `/assets/ornaments/background/bg-makassar.webp` |
        | 37 | `toraja` | Wedding / Traditional | `/assets/ornaments/background/background-red.webp` |
        | 38 | `wajo` | Wedding / Traditional | `/assets/ornaments/background/bg-maroon.webp` |
        | 39 | `cendekia` | Wisuda / Modern | `/assets/ornaments/background/background-monocrhome1.webp` |
    - **Pencegahan Duplikasi Foto ke Seksi Home:** Jika klien tidak mengunggah foto khusus `HOME_PHOTO`, seksi `#home` berstatus transparan (`background: transparent;`) tanpa memaksa duplikasi dari foto latar, menjaga tampilan bersih dengan tipografi, kaligrafi, dan monogram artistik.
    - **Infinite Seamless Flow (Anti-Garis Potongan Seksi):** Seluruh seksi aliran konten (`.slide-opening`, `.sec-flow`) dilarang memiliki `border-bottom` pemotong layar. Panel scroll (`.main-scroll-panel`) berlatar transparan penuh (`background: transparent;`) di mobile maupun desktop, menjamin seluruh pergantian seksi mengalir mulus sebagai satu kanvas utuh yang elegan.
  - **Standarisasi Smart Auto-Hide Navigasi Dock & Kontrol Audio Mengambang:**
    - Seluruh tema master dan `starter-blueprint.html` dilengkapi mekanisme auto-hide pintar berbasis hardware acceleration (`translate3d` & `opacity`).
    - **Home-Safe Audio FAB Auto-Hide & Dock Visibility Sync:**
      - Saat sampul dibuka (`openInvitation()`) atau pengunjung berada di seksi pembuka `#home`, tombol audio FAB mengambang (`#musicToggle` / `.audio-fab`) **tersembunyi secara mutlak** (`fab.classList.add('fab-hidden')`) agar visual Opening Hero 100vh tetap bersih dan elegan tanpa polusi tombol mengambang.
      - Begitu tamu men-scroll melewati seksi `#home` (`currentScrollY > homeThreshold`), tombol audio FAB muncul dan secara harmonis mengikuti visibilitas `.bottom-dock`.
      - Pada pergerakan scroll ke bawah cepat, kedua kontrol bersembunyi bersamaan; pada scroll ke atas, kedua kontrol meluncur masuk kembali bersamaan.
      - Jika tamu scroll kembali ke atas memasuki `#home`, audio FAB kembali tersembunyi secara otomatis (`setControls(true, false)`).
    - **Sinkronisasi Baku Cetak Biru (Blueprint 1:1 Synchronization):**
      - Seluruh berkas cetak biru sistem dijaga 100% identik tanpa deviasi baris kode (*zero drift*):
        1. [`themes/_blueprints/wedding/starter-blueprint.html`](../themes/_blueprints/wedding/starter-blueprint.html) (Master Sistem).
        2. [`public/downloads/starter-blueprint.html`](../public/downloads/starter-blueprint.html) (File Unduhan Desainer di UI Admin).
      - Dilengkapi kustomisasi gaya seleksi kursor `::selection` dinamis berbasis `color-mix(in srgb, var(--primary) 30%, transparent)`.
    - **Ultra-Clean Outro Auto-Hide:** Saat tamu tiba di seksi penutup / outro footer paling bawah (`isNearBottom`), dock navigasi (`.bottom-dock`) dan kontrol mengambang (`.music-fab` / `#musicToggle`) otomatis tersembunyi (*autohide*) secara mutlak agar tampilan outro 100vh bebas gangguan visual dan bersih total. Seluruh kontrol akan meluncur masuk kembali (*reveal*) secara instan begitu tamu melakukan gestur scroll ke atas (`delta < -SCROLL_THRESHOLD`).
    - **Akar Masalah Kebocoran Visual (Visual Leak):** Pada peramban ponsel atau jaringan lambat, DOM HTML di-parse lebih cepat daripada unduhan berkas gambar cover pembuka (`landingCoverUrl`). Jika layar penutup (*cover screen*) memiliki gradasi transparan, seksi isi undangan di bawahnya (`.page-wrap`, profil mempelai, floating bar) sempat bocor terlihat sekejap (*flash of unstyled/underlying content*).
    - **Prinsip Arsitektur Hibrida (Theme-First with Engine Fallback):**
      1. *Master Preloader Khusus (`id="themePreloader"`):* Jika berkas HTML tema master/piring telah memiliki elemen dengan atribut `id="themePreloader"`, engine `lib/renderTemplate.ts` secara otomatis **TIDAK AKAN** menyuntikkan preloader bawaan engine. Gaya, animasi, atau ornamen khas milik tema tersebut akan dihormati sepenuhnya.
      2. *Universal Fallback Preloader (Injeksi Bawaan Engine):* Bila tema master belum mendefinisikan `id="themePreloader"`, engine secara cerdas menyuntikkan Universal Luxury Preloader tepat di bawah tag pembuka `<body>` dan CSS inline di `<head>`. Preloader ini berlatar obsidian pekat (`#0c0c0e`, z-index 999999), menampilkan tipografi monogram murni yang minimalis (*Native Luxury Serif Didot/Georgia*) yang melekat sejak milidetik ke-0 (`{{firstInitial}} & {{secondInitial}}`), nama panggilan mempelai (`{{firstName}} & {{secondName}}`), dan *hairline shimmer progress bar* yang tenang tanpa elemen lingkaran/frame yang ramai.
      3. *Solid Backdrop Guard:* Seluruh selektor cover (`.cover-screen, #coverScreen, .screen-cover, #coverOverlay`) diberikan `background-color: #0c0c0e !important;`, menjamin tidak ada lapisan di baliknya yang tembus pandang sebelum tombol buka undangan ditekan.
      4. *Universal Dismissal Driver (`initPreloaderGuard`):* Skrip terpadu di `UNIFIED_CLIENT_RUNTIME_SCRIPT` menghitung selisih waktu tayang sejak first paint. Begitu proses decode gambar cover selesai (`img.complete` / `img.onload`), sistem menghitung sisa waktu hingga genap memenuhi **durasi minimal 1.2 detik (1200ms)** agar tamu sempat menikmati monogram dan kilau emas tanpa terburu-buru. Setelah durasi minimal tercapai, preloader memudar dengan transisi halus 600ms (`.preloader-hidden`) lalu dicabut bersih dari DOM (`remove()`).
      5. *Safety Timeout 2.5 Detik (2500ms):* Pengunjung dengan koneksi lemah atau saat CDN gambar mengalami degradasi dilindungi batas waktu aman maksimal 2.5 detik agar tamu tidak pernah mengalami layar macet (*frozen*).
      6. *Keamanan 100% Saat Publish (Standalone Baked):* Generator publikasi (`lib/staticPublisher.ts`) mengeksekusi `renderTemplateFile()` secara atomik. Berkas HTML statis mandiri (`data/published/ids/{id}.html`) langsung memuat struktur preloader dan script dismissal secara mandiri (*self-contained*), bebas dari dependensi server.
      7. *Kekebalan Mode Pratinjau Kartu (Catalog & Admin Preview):* Pada mode showcase kartu (`?autoplay=1`), `AUTOPLAY_SHOWCASE_SCRIPT` langsung menyembunyikan `#themePreloader` tanpa jeda, memastikan katalog tema dan cuplikan admin tetap responsif dan instan.
  - **Standarisasi Slot Visual & Background Layer Fokus Khusus Tema Chronicle:**
    - Background global tidak lagi dipasang pada `body` 100vw, melainkan menggunakan elemen kanvas independen `.fixed-bg-layer`:
      - Di HP/Mobile (`< 900px`): Memenuhi 100% layar vertikal ponsel.
      - Di Komputer/Desktop (`≥ 900px`): Dibatasi presisi hanya menyelimuti kolom undangan kanan (`width: 460px; left: calc(100% - 460px);`), sehingga titik fokus foto simetris di tengah undangan dan tidak terpotong atau tertutup oleh panel Hero kiri.
    - Seksi awal panel scroll kanan memiliki slide pembuka editorial resmi `<section id="home" class="slide-section sec-hero-editorial">` yang menggunakan `{{homePhotoCssUrl}}` (Slot *Latar Belakang Home*), menyajikan impresi cover majalah eksklusif dengan judul masthead dan tanggal acara yang sangat memukau di perangkat Mobile maupun Desktop. Jika slot Home sengaja dikosongkan oleh klien atau tema tidak memiliki foto spesifik, kanvas tetap bersih tanpa dipaksa memuat foto background fallback.
    - Sisi kiri widescreen dikendalikan oleh `.sidebar-desktop` via `{{sidebarPhotoUrl}}` (Slot *Desktop Sidebar*).
  - **Standarisasi Slot Visual & Refinement Khusus Tema Candani:**
    - Background kanvas tidak lagi dipasang pada `body` 100vw, melainkan menggunakan elemen kanvas independen `.fixed-bg-layer` (460px di desktop `≥ 900px`, 100% di mobile) dengan URL dinamis `{{homePhotoCssUrl}}` berbalut radial gradient pelindung. Saat slot Home tidak diisi foto, `homePhotoCssUrl` bernilai string kosong `""` sehingga kanvas hanya menampilkan gradasi gelap tema yang bersih tanpa menimpa foto tekstur demo.
    - Seksi Home (`#home`) dirancang murni tanpa card berbingkai (*optical center typography* dengan ritme vertikal kompak), menjaga keterbacaan teks doa pembuka, monogram, dan grid hitung mundur tetap 100% kontras dan menyatu dengan latar belakang.
    - Profil Mempelai (`#section-couple` via `.couple-staggered-container`) mengadopsi arsitektur *Card-less Counter-Balance*: menghilangkan kotak kartu pembatas, mempertahankan bingkai kubah melengkung berbayangan mewah (*luxury layered shadow*), First (Pria) berposisi kiri dengan inisial huruf pertama bergradasi (*watermark gradient*) di sisi kanannya, Second (Wanita) di kanan dengan inisial di sisi kirinya, terhubung oleh ampersand puitis `&`, serta bebas dari efek loncat hover/scroll yang mengganggu.
    - Bottom Dock terintegrasi penuh: tombol pertama diarahkan ke `#home` dengan label 'Home', dan tombol musik ditempatkan langsung di dock (`#musicToggle` / `.dock-music-btn`) yang tersinkronisasi otomatis dengan status audio engine (`.playing` dengan pulse animation saat memutar, tanpa emoji sistem bawaan).
    - Terintegrasi penuh dengan Universal Smart Dock Home Zone State Guard (`body.lux-at-home-zone`), memastikan seksi Home bebas dari dock saat pertama dibuka atau di-scroll balik ke paling atas.
    - Dilengkapi modal terpadu `#modalBg` untuk kartu akses QR dan souvenir voucher, serta seluruh elemen teks menggunakan atribut standar `data-lux-field`.
  - **Standarisasi Smart Mobile Fullscreen (`requestSmartFullscreen()`):**
    - 30 dari 39 tema fisik (pengecualian: bagian 26) dan `starter-blueprint.html` mengimplementasikan fungsi `requestSmartFullscreen()` yang dipicu tepat saat tamu menekan tombol *"Buka Undangan"*.
    - **Akar Masalah Browser Mobile Bar:** Pada peramban smartphone (Safari iOS, Chrome Mobile, Samsung Internet), address bar dan navigation bar sering kali memakan ruang vertikal dan mengganggu pengalaman visual imersif undangan pernikahan digital.
    - **Solusi Dua Tingkat (Native Fullscreen + Smart Window Scroll Offset):**
      1. *Native Fullscreen API:* Memeriksa `requestFullscreen`, `webkitRequestFullscreen`, `mozRequestFullScreen`, atau `msRequestFullscreen` pada `document.documentElement` dengan penanganan `catch()` non-blocking.
      2. *Smart Address Bar Auto-Hide Fallback:* Jika fullscreen native ditolak atau pada peramban yang membatasi API fullscreen tanpa interaksi video (seperti Safari iOS), sistem secara otomatis mengeksekusi `window.scrollTo(0, 1)` setelah jeda 100ms untuk memaksa peramban mobile menyembunyikan address bar (*minimal UI mode*).
  - **Arsitektur Tema Tradisional Toraja (`themes/wedding/traditional/toraja.html`):**
    - Tema `toraja.html` merupakan tema tradisional ke-7 (tema master ke-17) yang dirancang khusus mengangkat warisan budaya luhur suku Toraja, Sulawesi Selatan:
      - **Ornamen Budaya Otentik Toraja:** Mengintegrasikan aset vektor/WebP resmi di `public/assets/ornaments/toraja/`:
        - *Pa'barre Allo:* Simbol matahari dan keagungan Toraja yang diletakkan di puncak seksi hero dan monogram.
        - *Pa'kadang Pao Seamless:* Border horizontal seamless bermotif kait mangga yang bergerak halus melintasi batas seksi (`border-pa-kadang-pao-seamless.webp`).
        - *Watermark Tongkonan 3D:* Siluet 3D tampak perspektif (`tongkonan-perspektif-3d.webp`) di sudut kiri dan kanan bawah cover dengan efek mirror, serta tampak depan 3D di tengah (`tongkonan-depan-3d.webp`).
        - *Siluet Skyline Atap Home:* Siluet atap tampak perspektif ganda (`atap-tongkonan-perspektif.webp`) di sudut kiri dan kanan (mirror) serta tampak depan (`atap-tongkonan-depan.webp`) di tengah dasar seksi Home di balik hitung mundur.
        - *Rumah Tongkonan 3D Depan:* Ilustrasi 3D frontal otentik (`tongkonan-depan-3d.webp`) pada desktop sidebar hero, puncak seksi home, prasasti petuah doa, dan penutup Kurresumanga'.
        - *Mahkota Atap Tongkonan:* Ornamen atap kayu ukir Toraja 3D (`atap-tongkonan-depan.webp`) di belakang bingkai foto profil mempelai dengan gradasi bayangan dimensional.
      - **Tipografi Etnik Berketerbacaan Tinggi:** Mengombinasikan `Cinzel` untuk judul sakral, `Great Vibes` untuk aksen kaligrafi romantis, dan `Plus Jakarta Sans` untuk teks narasi, informasi acara, dan kontrol antarmuka.
      - **Bingkai Foto Home Arch Adaptif:** Seksi `#home` menghadirkan bingkai *Arch Frame* kubah melengkung ganda emas Toraja dengan fallback kondisional cerdas: jika foto home diunggah (`hasCustomHomePhoto`), foto tampil terpusat dengan nama mendatar responsif; jika tanpa foto, tampilan otomatis kembali ke ilustrasi Tongkonan megah (110px) dan tipografi bertumpuk tanpa celah kosong.
      - **Canvas Scrim 70% & Kanvas Home Transparan:** Seksi `#home` berlatar transparan murni, memperlihatkan gambar latar belakang `background.webp` (kain tenun merah-emas & siluet) yang dilapisi canvas scrim 70% seragam untuk keterbacaan teks maksimal.
      - **Narasi Adat Puitis (Toraja Wedding Lore):** Dilengkapi pepatah luhur Toraja *"Misa' kada dipotuo, pantan kada dipomate"* (Bersatu kita teguh, bercerai kita runtuh) dengan rujukan sastra otentik *Kada Dipotuo Toraja* pada seksi doa, serta ungkapan syukur *"Kurresumanga'"* pada seksi penutup.
      - **Palet Warna Otentik Toraja:** Terkunci mandiri pada `:root` CSS tema dengan warna dasar Merah Tua Toraja (`primary: #750b0a`), Kuning Emas Toraja (`accent: #f1d17e`), dan Obsidian Deep Brown (`bgDark: #1a0404`).
      - **Aset Resmi `public/demo/toraja/` & 9 Slot Media Penuh:** 100% menggunakan foto lokal terstandarisasi (`cover.webp`, `cover_desktop.webp` landscape panorama Tongkonan 16:9, `home.webp`, `hero.webp`, `background.webp`, `groom.webp`, `bride.webp`, `footer.webp`, dan `gallery_01.webp` s/d `08`), layout split 460px desktop, dan Smart Auto-Hide dock navigasi.
  - **Arsitektur Tema Tradisional Bugis (`themes/wedding/traditional/bugis.html`):**
    - Tema `bugis.html` merupakan tema tradisional ke-8 (tema master ke-18) yang dirancang mengangkat kemegahan tradisi bangsawan Bugis Saoraja:
      - **Ornamen Budaya Otentik Bugis:** Mengintegrasikan Gerbang Walasuji Bambu Megah 85% (`/assets/ornaments/bugis/vapillion-bamboo2.webp`) dengan framing foto mempelai dinamis, selempang sutra Bugis Sabbe (`sabbe.webp`), mahkota rumbai Bugis Atas (`bugis-atas.webp`) dan border songket emas bawah (`frame-bottom.webp`) berbasis arsitektur **Seamless Repeat Tile (`repeat-x`)** anti-crop, 4 sudut bunga emas presisi flush (`flower-tl/tr/bl/br.webp`), serta latar belakang tekstur marun sakral (`bg-maroon.webp`).
      - **Tipografi Etnik Berketerbacaan Tinggi:** Mengombinasikan `Cinzel` untuk judul sakral, `Great Vibes` untuk kaligrafi nama mempelai, `Cormorant Garamond` untuk kutipan doa, dan `Plus Jakarta Sans` untuk teks informasi.
      - **Narasi Adat Puitis (Bugis Wedding Lore):** Petuah luhur *"Sipakatau, sipakalebbi, sipakainge"* (Saling menghormati, saling menghargai, saling mengingatkan) dan *"Kurru Sumanga'"* sebagai ungkapan syukur.
      - **Palet Warna Bugis Royal Maroon & Gold:** Terkunci mandiri pada `:root` CSS tema (`primary: #5a0b10`, `accent: #dfb76c`, `bgDark: #140204`).
      - **Zero-Unsplash & Kepatuhan Blueprint 460px:** 100% menggunakan foto lokal dummy, layout split desktop 460px, Smart Mobile Fullscreen, dan Smart Auto-Hide dock navigasi.
  - **Arsitektur Tema Tradisional Makassar (`themes/wedding/traditional/makassar.html`):**
    - Tema `makassar.html` merupakan tema tradisional ke-9 (tema master ke-19) yang mengangkat filosofi kehormatan dan kemaritiman agung suku Makassar:
      - **Ornamen Budaya Otentik Makassar:** Mengintegrasikan lambang Kapal Phinisi (`/assets/ornaments/bugis/kapal-phinisi.webp`), bingkai border Makassar (`frame-makassar-top.webp`, `frame-makassar-bottom.webp`), 4 sudut bunga emas, ornamen profil mempelai (badik pusaka `badik-merah-sudut.webp` pada kartu pria, dedaunan emas `daun-merah-sudut.webp` pada kartu wanita), divider selendang songket emas (`selendang-merah-divider.webp`), dan latar belakang tekstur navy agung (`bg-makassar.webp`).
      - **Tipografi Luhur:** Kombinasi `Cinzel`, `Great Vibes`, `Cormorant Garamond`, dan `Plus Jakarta Sans`.
      - **Narasi Adat Puitis (Makassar Wedding Lore):** Filosofi kehormatan *"Siri' na Pacce"* dan *"Bajiki passiriki, sombere' na malabbiri"* (Menjaga martabat dengan budi pekerti yang ramah dan mulia), serta ucapan *"Tarima kasi' lompo"*.
      - **Palet Warna Makassar Phinisi Navy & Gold:** Terkunci mandiri pada `:root` CSS tema (`primary: #0a192f`, `accent: #dfb76c`, `bgDark: #030914`).
      - **Zero-Unsplash, Fluid Responsive & Kepatuhan Blueprint 460px:** 100% menggunakan foto lokal dummy, layout split desktop 460px, Smart Mobile Fullscreen, dan Smart Auto-Hide dock navigasi. Seksi hero `#home` dioptimasi 100vh murni tanpa sesak, modul hitung mundur (*countdown timer*) diposisikan kontekstual pada seksi acara `#events`, serta jarak antar seksi petuah adat (`.sec-quote`) dan profil mempelai (`.sec-couple`) dirapatkan proporsional dengan tipografi dinamis `clamp()` anti-awkward text wrap.
  - **Arsitektur Tema Tradisional Toraja Rantepao (`themes/wedding/traditional/rantepao.html`):**
    - Tema `rantepao.html` merupakan tema tradisional ke-10 (tema master ke-20) yang mengangkat kemegahan adat Toraja Rantepao berbalut Crimson Marun & Kilau Emas Bambu:
      - **Integrasi 9 Slot Media Lengkap:** Mendukung secara penuh `LANDING_COVER` (mobile 9:16), `LANDING_COVER_DESKTOP` (desktop 16:9 fullscreen override), `HOME_PHOTO` (hero pembuka), `DESKTOP_SIDEBAR` (hero panel kiri desktop), `GLOBAL_FIXED_BG` (kanvas latar tetap), `GROOM_PHOTO` & `BRIDE_PHOTO` (avatar foto mempelai), `GALLERY` (8 grid foto & lightbox), dan `CLOSING_COVER` (seksi outro 100vh adaptif `.site-footer.has-closing-photo`).
      - **Ornamen Budaya Otentik Toraja Rantepao:** Mengintegrasikan ukiran Toraja Passura', siluet Tongkonan, dan bingkai ornamen khas Toraja Rantepao dari pustaka bersama (`public/assets/ornaments/toraja/`).
      - **Tipografi Luhur & Narasi Adat:** Mengombinasikan `Cinzel`, `Great Vibes`, `Cormorant Garamond`, dan `Plus Jakarta Sans`, dengan petuah agung *"Misa' kada dipotuo, pantan kada dipomate"* dan ungkapan rasa syukur *"Kurresumanga'"*.
      - **Palet Warna Toraja Crimson Marun & Gold:** Terikat dinamis pada token CSS (`primary: #6b1414`, `accent: #d4af37`, `bgDark: #1a0404`).
      - **Zero-Unsplash & Kepatuhan Blueprint 460px:** 100% menggunakan foto lokal dummy, layout split desktop 460px, Smart Mobile Fullscreen, dan Smart Outro Auto-Hide pada floating dock dan kontrol audio saat mencapai dasar halaman.
  - **Arsitektur Tema Tradisional Toraja Makale (`themes/wedding/traditional/makale.html`):**
    - Tema `makale.html` merupakan tema tradisional ke-11 (tema master ke-21) yang mengangkat kemegahan kultural Tana Toraja Makale berbalut Royal Earth Crimson & Kilau Emas Tongkonan:
      - **Integrasi 9 Slot Media Lengkap:** Mendukung secara penuh `LANDING_COVER` (mobile 9:16), `LANDING_COVER_DESKTOP` (desktop 16:9 fullscreen override), `HOME_PHOTO` (hero pembuka), `DESKTOP_SIDEBAR` (hero panel kiri desktop), `GLOBAL_FIXED_BG` (kanvas latar tetap), `GROOM_PHOTO` & `BRIDE_PHOTO` (avatar foto mempelai), `GALLERY` (8 grid foto & lightbox), dan `CLOSING_COVER` (seksi outro 100vh adaptif `.site-footer.has-closing-photo`).
      - **Ornamen Budaya Otentik Tana Toraja Makale:** Mengintegrasikan motif ukiran Passura', siluet agung Buntu Burake & Tongkonan, serta bingkai ornamen khas Tana Toraja dari pustaka bersama (`public/assets/ornaments/toraja/`).
      - **Tipografi Luhur & Narasi Adat:** Mengombinasikan `Cinzel`, `Great Vibes`, `Cormorant Garamond`, dan `Plus Jakarta Sans`, dengan petuah agung *"Misa' kada dipotuo, pantan kada dipomate"* dan ungkapan rasa syukur *"Kurresumanga'"*.
      - **Palet Warna Toraja Crimson Marun & Gold:** Terikat dinamis pada token CSS (`primary: #750b0a`, `accent: #f1d17e`, `bgDark: #1a0404`).
      - **Zero-Unsplash & Kepatuhan Blueprint 460px:** 100% menggunakan foto lokal dummy, layout split desktop 460px, Smart Mobile Fullscreen, dan Smart Outro Auto-Hide pada floating dock dan kontrol audio saat mencapai dasar halaman.
  - **Arsitektur Rumpun 7 Tema Daerah Sulawesi Selatan (v5.9.4):**
    - Ekspansi 7 tema master fisik daerah Sulawesi Selatan (`bone`, `wajo`, `soppeng`, `gowa`, `maros`, `takalar`, `bulukumba`) menggenapkan koleksi menjadi **28 tema master** mandiri:
      - **Rumpun Bugis Tellumpoccoe:**
        * **Bone (`bone.html`):** Mengangkat kemegahan bangsawan Kerajaan Bone, Arung Palakka, Saoraja Lamurukung, dan filosofi Songkok To Bone berbalut Royal Maroon & Gold (`#5a0b10` / `#dfb76c`). Pustaka ornamen: `public/assets/ornaments/bugis/`.
        * **Wajo (`wajo.html`):** Mengangkat keindahan tenun sutera Sengkang, Danau Tempe, dan Saoraja Ranreng Bettempola berbalut Sutera Maroon & Gold Wajo (`#5a0b10` / `#dfb76c`). Pustaka ornamen: `public/assets/ornaments/bugis/`.
        * **Soppeng (`soppeng.html`):** Mengangkat keanggunan Bumi Latemmamala, keteduhan Villa Yuliana, dan petuah leluhur Soppeng berbalut Royal Maroon & Gold (`#5a0b10` / `#dfb76c`). Pustaka ornamen: `public/assets/ornaments/bugis/`.
      - **Rumpun Makassar & Maritim:**
        * **Gowa (`gowa.html`):** Mengangkat keagungan Kesultanan Gowa, Istana Balla Lompoa Sungguminasa, dan Benteng Somba Opu berbalut Royal Navy & Gold (`#0a192f` / `#dfb76c`). Pustaka ornamen: `public/assets/ornaments/bugis/`.
        * **Maros (`maros.html`):** Mengangkat kearifan Butta Salewangang, kemegahan bukit karst Rammang-Rammang, dan pesona Marusu' berbalut Royal Navy & Gold (`#0a192f` / `#dfb76c`). Pustaka ornamen: `public/assets/ornaments/bugis/`.
        * **Takalar (`takalar.html`):** Mengangkat semangat Butta Panrannuangku dan kawasan adat Balla Lompoa Sanrobone berbalut Royal Navy & Gold (`#0a192f` / `#dfb76c`). Pustaka ornamen: `public/assets/ornaments/bugis/`.
        * **Bulukumba (`bulukumba.html`):** Mengangkat keperkasaan bahtera Phinisi Tanah Beru, filosofi Butta Panrita Lopi, dan tradisi luhur Ammatoa berbalut Royal Navy & Gold (`#0a192f` / `#dfb76c`). Pustaka ornamen: `public/assets/ornaments/bugis/`.
      - **Integrasi 9 Slot Media & Standarisasi Emas:** Ketujuh tema secara penuh mengintegrasikan 9 slot media (`LANDING_COVER`, `LANDING_COVER_DESKTOP`, `HOME_PHOTO`, `DESKTOP_SIDEBAR`, `GLOBAL_FIXED_BG`, `GROOM_PHOTO`, `BRIDE_PHOTO`, `GALLERY`, `CLOSING_COVER`), Home Arch Photo Frame mempelai, folder demo terisolasi (`public/demo/{daerah}/`), pustaka ornamen adat bersama (`public/assets/ornaments/bugis/`), serta Smart Outro Auto-Hide pada floating dock.
  - **Arsitektur & Standardisasi 6 Tema Modern & Minimalis Baru (v6.3.6):**
    - Menggenapkan total katalog platform menjadi **39 tema master** aktif (33 Wedding, 2 Birthday, 1 Khitan, 1 Aqiqah, 1 Wisuda, 1 Gathering):
      1. **Verona (`verona.html`):**
         * Arsitektur Editorial Minimalis Modern dengan tipografi *Playfair Display*, *Cormorant Garamond*, dan skrip kaligrafi romantis *The Nautigal*.
         * Fallback background kanonikal `/assets/ornaments/background/background-cream.webp` dengan visibilitas 100% (`opacity: 1; filter: none;`) dan scrim transparan murni (`background: transparent;`).
         * Kelengkapan alur tata letak sekuensial penuh: `#home`, `#couple` (peran dinamis `firstRoleLabel`/`secondRoleLabel`), `#events`, `#gallery`, `#story`, `#gift`, `#rsvp`/`#wishes` (`#wishesFeed`), dan penutup 100vh.
      2. **Aeterna (`aeterna.html`):**
         * Varian Minimalist Noir Kontemporer bertekstur kertas halus dengan tipografi *Cormorant Garamond* & *Yaqoote Script*, serta fallback kanonikal `/assets/ornaments/background/background-cream1.webp` (`opacity: 1; filter: none;`).
         * Tata letak lengkap dengan kartu mempelai adaptif peran dan discrete parents architecture.
      3. **Burgundy Royale (`burgundy-royale.html`):**
         * Opulent Vintage Burgundy Royale berpadu ornamen lukisan mawar cat minyak (`bunga-burgundy-royale.webp`) dan kubah katedral romanesque.
         * Fallback background kanonikal `/assets/ornaments/background/background-red.webp` (`opacity: 1; filter: none;`) dan scrim transparan murni (`background: transparent;`).
         * Peran mempelai dinamis (`firstRoleLabel`/`secondRoleLabel`), feed ucapan live terpadu (`id="wishesList"`), dan eliminasi ketergantungan background webp duplikat di demo.
      4. **Vintage Forest (`vintage-forest.html`):**
         * Botanical Vintage Elegance berbalut hijau hutan, ornamen dedaunan eukaliptus rimbun (`bunga-botani2.webp`), dan lengkungan kubah arsitektural.
         * Fallback background kanonikal `/assets/ornaments/background/background-cream.webp` (`opacity: 1; filter: none;`) dan scrim transparan murni.
         * Dynamic role badge pills pada kartu profil mempelai dan feed ucapan real-time (`data-feed-id="wishesFeed"`).
      5. **Starlit Dreams (`starlit-dreams.html`):**
         * Celestial Midnight Elegance berbalut palet emerald gelap (`#1b4332`, `#2d6a4f`) dan aksen bintang bersinar.
         * Fallback background kanonikal `/assets/ornaments/background/background-monocrhome.webp` (`opacity: 1; filter: none;`) dan scrim transparan murni.
         * Koreksi posisi kartu profil mempelai: Kartu 1 terikat ke persona pertama (`firstPhotoUrl`, `firstDisplayName`, `firstRoleLabel`, `firstParents`) dan Kartu 2 ke persona kedua (`secondPhotoUrl`, `secondDisplayName`, `secondRoleLabel`, `secondParents`). Feed container universal `id="wishesList"`.
      6. **Solaria (`solaria.html`):**
         * Warm Modern Terracotta & Sunset Elegance.
         * Penanaman seksi pembuka Opening Hero 100vh `#home` yang sebelumnya terlewat (dilengkapi Sunset Arch Photo Frame `{{homePhotoUrl}}`, judul, pasangan, dan tanggal), dock navigasi terhubung ke `#home`, dan pendaftaran ID `#home` ke selektor viewport slide CSS.
    - **Invarian Zero-Copy & Pembersihan Redundansi Aset:**
      * DILARANG KERAS menyalin atau menduplikasi file fallback background ke `public/demo/` atau `public/uploads/`.
      * Seluruh duplikasi file `background.webp` di `public/demo/{burgundy-royale, vintage-forest, starlit-dreams}/` telah dihapus permanen.
      * `globalBgUrl` di `lib/demoRegistry.ts` dinormalisasi menjadi string kosong `""` agar tema demo menampilkan keindahan ornamen fallback kanonikal tanpa memicu override `--custom-bg`.
    - **Gender-Adaptive Couple Framework & Anti-Desynchronization Architecture (`#couple`):**
      * Engine ([lib/themeEngine.ts](../lib/themeEngine.ts) & [lib/demoRegistry.ts](../lib/demoRegistry.ts)) memancarkan token `firstGender` (`"groom"` / `"bride"`), `secondGender` (`"bride"` / `"groom"`), `firstPhotoUrl`, `secondPhotoUrl`, `firstGenderLabel`, `secondGenderLabel`, dan boolean `isGroomFirst`/`isBrideFirst`.
      * Master template ([themes/wedding/traditional/makassar.html](../themes/wedding/traditional/makassar.html) & starter blueprint) mengikat kartu profil ke class `.couple-{{firstGender}}` dan `.couple-{{secondGender}}`. Ornamen khas adat (seperti Badik Pria vs Dedaunan Wanita) diikat ke class CSS `.couple-groom` dan `.couple-bride`, sehingga berpindah posisi otomatis mengikuti orangnya tanpa risiko tertukar saat opsi `BRIDE_FIRST` diaktifkan.
    - **Resolusi Miss-Colour Tombol Maps & Glassmorphism Depth Consistency:**
      * Menghapus circular dependency `background: currentColor; color: var(--bg-dark);` pada [public/css/modules.css](../public/css/modules.css) baris 351 yang menyebabkan teks tombol peta hilang saat hover (black-on-black).
      * Menyelaraskan seluruh kartu seksi acara (`.event-card`), amplop digital (`.gift-card`), reservasi (`.rsvp-form-box`), dan ucapan (`.wish-item`) ke formula glassmorphism seragam (`color-mix(in srgb, var(--theme-card) 65%, transparent); backdrop-filter: blur(14px)`).
      * Menyelaraskan ID countdown timer `id="cdMinutes"` & `id="cdSeconds"` dengan fallback dual-query di runtime JS.



### 8.1 Studio Editor: Dual-Native Mode (Form Data & Live Editor)

**File:** `app/(client)/dashboard/invitation/[id]/page.tsx`, `lib/renderTemplate.ts`

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ DUAL-NATIVE STUDIO ARCHITECTURE                                              │
├──────────────────────────────────────┬───────────────────────────────────────┤
│ 1. TAB FORM DATA                     │ 2. TAB LIVE EDITOR                    │
│ • Input formulir lengkap 8 seksi     │ • Simulasi iframe ponsel interaktif   │
│ • Pemilihan tema katalog resmi       │ • Sinkronisasi palet warna instan     │
│ • Simpan seksi dengan feedback in-app│ • Auto-refresh pratinjau saat simpan  │
└──────────────────────────────────────┴───────────────────────────────────────┘
```

#### 1. Form Data Tab (`activeTab === "form"`)
- Formulir modular yang mencakup data pasangan, tanggal & lokasi multi-acara, kisah cinta, galeri foto, rekening tanda kasih, musik latar, serta pemilihan tema katalog resmi dan palet warna.
- Setiap seksi dilengkapi tombol simpan mandiri dengan feedback status in-app toast tanpa dialog alert bawaan browser.

#### 2. Live Editor Tab (`activeTab === "preview"`)
- Menampilkan simulator perangkat mobile beresolusi presisi (390×844) yang memuat iframe undangan draft klien (`/api/client/invitations/[id]/preview`).
- Panel kontrol samping memungkinkan klien melihat pratinjau live secara langsung dengan palet warna terstandarisasi mandiri (*Theme-Locked Palette*).

#### 3. Universal PostMessage Dispatcher
- Runtime script terpadu (`UNIFIED_CLIENT_RUNTIME_SCRIPT`) mendengarkan event window message:
  - `LUX_SCROLL_TO_SECTION`: Menghubungkan selektor seksi di panel kontrol dengan iframe pratinjau, menggulir layar secara otomatis dan halus (*smooth scroll*) ke seksi yang sedang diedit (Cover, Pasangan, Acara, Galeri, Hadiah, Penutup).

#### 4. Single Draft & Single Output Invariant
- Seluruh perubahan data formulir dirender dari satu piring undangan (`invitation_drafts`) dan saat diterbitkan menghasilkan satu file HTML statis publik (`public/published/ids/<id>.html`) yang 100% identik dengan hasil pratinjau.

#### 5. Two-Way Dual-View Synchronization (Real-time Cross-Iframe Relay)
- Dalam mode Dual-View (`previewDevice === "dual"`), Tampilan Ponsel (`liveMobileIframeRef`) dan Tampilan Komputer (`liveDesktopIframeRef`) tersinkronisasi dua arah secara instan melalui Parent Window Dispatcher:
  - **Sinkronisasi Buka Amplop Universal (`LUX_INVITATION_OPENED` & `LUX_REMOTE_OPEN_INVITATION`):** Saat tombol buka sampul diklik di salah satu iframe atau tombol toolbar luar (*"Buka Amplop"*) ditekan, sinyal disebarkan ke kedua iframe. Script editor runtime menghapus seluruh varian cover screen (`#coverScreen, #coverOverlay, .cover-screen, .cover-overlay, .envelope-overlay`) di semua tema (termasuk split-desktop themes) dengan animasi halus dan transisi display zero-delay.
  - **Sinkronisasi Gulir Layar Dua Arah (Two-Way Scroll Sync via `LUX_SCROLL_SYNC`):** Menggulir pratinjau mobile secara proporsional menggerakkan pratinjau desktop, dan sebaliknya. Dilengkapi *Anti-Echo Guard* (`isProgrammaticScroll`) dan pendeteksi container universal (`window` vs `#rightPanel/.right-panel`), mencegah infinite loop dan menjaga kedua tampilan berada pada rasio section yang identik.
  - **Sinkronisasi Ketukan Formulir Instan (Form Input -> Dual Preview Keystrokes):** Pengetikan pada seluruh field formulir dashboard (`updateField`, `updateCustomLabel`, `updateFeatureSetting`, `updateEventItem`, `updateStoryItem`, `updateBankItem`) langsung memancarkan `LUX_REMOTE_EDIT_CHANGE` ke kedua iframe secara live, memproyeksikan perubahan seketika ke elemen `[data-lux-field]` tanpa perlu menyimpan atau memuat ulang browser.
  - **Direct Role Routing (`senderRole: 'mobile' | 'desktop'`):** Pesan antar-iframe membawa identitas role sumber sehingga perutean ke iframe pasangan berlangsung langsung dan deterministik tanpa bergantung pada perbandingan objek `WindowProxy` browser.
  - **Arsitektur Persistent DOM Mounting (Zero-Reload Tab Switch):** Kontainer Live Editor dan Form Editor tetap ter-mount di dalam DOM menggunakan kontrol visibilitas CSS (`style.display`). Pengguna dapat berpindah antara tab *Form Data* dan *Live Editor* secara instan tanpa reload, mempertahankan posisi scroll, status amplop terbuka, dan hasil editan yang belum disimpan.
  - **Clean Embedded View (Anti-Obstruction Floating Dock):** Ketika iframe dirender di dalam dasbor studio (`window !== window.top`), dock mengambang `#luxLiveEditorDock` otomatis disembunyikan 100% agar kanvas undangan steril tanpa elemen asing yang menutupi ornamen/logo sampul. Kontrol aksi diposisikan rapi pada toolbar luar dasbor.

---

## 9. AUTENTIKASI & OTORISASI

**File:** `auth.ts`, `auth.config.ts`, `proxy.ts` (Google OAuth & `lib/auth.ts` dihapus penuh 22 Nov 2026)

```
Metode Autentikasi Aktif (100% Tanpa Google OAuth):
  Portal Klien (/login)       → Daftar Akun via OTP 6 digit SMTP (/api/auth/otp/request -> /api/auth/register, bcrypt cost 12),
                                Masuk via Credentials portal "CLIENT_PASSWORD" (bcrypt + rateLimitDb),
                                Lupa Kata Sandi via OTP 6 digit (/api/auth/reset-password).
                                /api/auth/providers hanya mengekspos provider "credentials".
  Portal Admin (/admin/login) → Credentials Admin (SUPER_ADMIN, ADMIN, FINANCE, SUPPORT) dengan RBAC & sessionVersion.
  Portal Mitra (/partner)     → Kurasi admin -> aktivasi & reset sandi via OTP 6 digit (/api/partner/auth/set-password) ->
                                login Email + Kata Sandi (cookie HttpOnly HMAC lux_partner_session).

Peran (role) & Matriks Hak Akses Granular Dinamis (lib/adminPermissions.ts):
  SUPER_ADMIN → Akses mutlak semua 13 modul sistem (Ringkasan, Pesanan, Klien, Undangan, Portofolio, Custom Domain, Tema & Musik, Pengaturan, Database, Monitoring, Tim & Hak Akses, Pemasaran & Afiliasi, Finance). Memiliki wewenang eksklusif mengelola tim, pengaturan platform, dan manipulasi database.
  ADMIN       → Akses operasional harian default (Ringkasan, Pesanan, Klien, Undangan, Portofolio, Custom Domain, Tema & Musik). Dapat diberikan izin kustom tambahan secara granular oleh Super Admin.
  FINANCE     → Akses finansial & kas (Ringkasan Finansial, Pesanan & Transaksi, Daftar Klien, Finance & Pembukuan). Terisolasi mutlak dari pengelolaan konten tema & kustomisasi domain.
  SUPPORT     → Akses customer care & darurat (Klien & Remote Dasbor, Projek Undangan & Buka Kunci Darurat Studio, Custom Domain). Terisolasi mutlak dari pembukuan keuangan & pengaturan platform.
  CLIENT/USER → Akses /dashboard/** (klien biasa pemilik undangan, diblokir total dari seluruh modul /api/admin/**)

Matriks Izin Tim Dinamis (Admin.permissions String[]):
  - Setiap akun staf (ADMIN, FINANCE, SUPPORT) memiliki array `permissions` dinamis di database.
  - Otoritas tunggal divalidasi oleh `hasAdminPermission(user, moduleKey)` di server backend & client UI.
  - Modul sensitif tingkat tinggi (`settings`, `database`, `team`) di-sandbox secara ketat dan hanya dapat diakses oleh SUPER_ADMIN untuk mencegah eskalasi hak istimewa (privilege escalation).
  - Dilengkapi proteksi anti-self-delete dan anti-self-downgrade bagi akun Super Admin aktif.

Guard di middleware & layout:
  /admin/**     → Hanya akun terautentikasi dengan role SUPER_ADMIN, ADMIN, FINANCE, atau SUPPORT
  /dashboard/** → Klien biasa (atau Admin dalam sesi Remote Klien yang sah)
  /api/admin/** → Server-side check via auth() & hasAdminPermission()
  /api/client/** → Server-side check via auth() + userId match (atau impersonated userId pada mode remote)

Persistensi Navigasi Admin (Tab Memory Persistence):
  Navigasi tab (/admin?tab=...&sub=...) dan sub-tab pengaturan/monitoring disimpan secara otomatis ke URL search params dan localStorage (lux_admin_active_tab & lux_admin_settings_subtab).
  Saat pengguna me-reload halaman (F5) atau kembali dari rute lain, portal admin tidak pernah terpental kembali ke tab ringkasan ("overview").

Sub-Tab Pengaturan Admin (6 Grup):
  Sebelumnya 6 tab terpisah (pembayaran, gateway, setup, platform, dll), dikonsolidasikan menjadi 5 tab domain-grouped; tab ke-6 "tentang" ditambahkan pada rilis v1.0.0 (29 Okt 2026):
  - akun       → Akun & Keamanan (profil & password admin)
  - keuangan   → Keuangan & Gateway (mode pembayaran, bank manual, QRIS Midtrans)
  - paket      → Paket & Harga (tier pricing & capabilities)
  - integrasi  → Integrasi & API (SMTP, DNS, custom domain)
  - operasional → Operasional (status layanan, WhatsApp, landing page)
  - tentang    → Tentang Aplikasi (`components/admin/AdminAboutSettings.tsx`: versi dari `package.json` dan commit build lewat `GET /api/public/version`, plus catatan rilis v1.0)
  URL backward-compat: ?sub=pembayaran, ?sub=gateway, ?sub=setup, ?sub=platform diredirect otomatis ke grup baru via LEGACY_SUB_MAP di useState initializer.
```

### 9.1 Mekanisme Remote Klien (Cookie-Based Workspace Override)
Fitur *Remote* memungkinkan Admin untuk masuk ke dasbor Klien dan mengendalikannya secara penuh tanpa mengetahui *password* klien. Sistem ini dirancang menggunakan arsitektur **httpOnly Cookie (`lux_remote_client_id`)** dan resolusi sesi dinamis tanpa perlu memanipulasi atau merusak JWT Admin:

1. **Inisiasi (Admin Dashboard):** Admin mengklik tombol Remote (ikon monitor) pada baris undangan atau detail klien. Tombol Remote hanya aktif pada klien yang sudah memiliki ruang kerja (memiliki undangan atau pesanan berbayar). Untuk calon klien (leads) yang belum checkout, tombol Remote dinonaktifkan guna mencegah admin terlempar ke halaman checkout kosong. Server Action `startRemoteSession(clientId)` di `app/(admin)/admin/actions/remote.ts` memverifikasi hak akses Admin via `auth()`, memastikan klien ada di database, menetapkan cookie `lux_remote_client_id` (httpOnly, Secure, SameSite: Lax, path: "/", maxAge: 1 jam) bernilai `<clientId>.<expiresAtMs>.<hmac>` yang ditandatangani `AUTH_SECRET` dan terikat ke ID admin pemulainya (`lib/remoteSession.ts`), dan memanggil `redirect("/dashboard")` dari server.
2. **Perizinan Gerbang (Middleware & AuthConfig):**
   - Di `proxy.ts`, proteksi rute `/dashboard` memberikan bypass bagi Admin yang memiliki cookie `lux_remote_client_id`. `auth.config.ts` tidak lagi memasang callback `authorized()`: proxy memakai handler kustom sehingga Auth.js mengabaikan hasil boolean callback itu, dan aturannya sudah menyimpang dari proxy.
   - `startRemoteSession` mewajibkan izin modul `users` atau `invitations` dan menulis `AdminAuditLog` bertindakan `REMOTE_SESSION_START` (pelaku = `originalAdminId`).
3. **Resolusi Workspace Dinamis (`auth.ts`):** Pada setiap pemanggilan `auth()` di sisi server (Route Handlers & Server Components), callback `session` memverifikasi cookie `lux_remote_client_id` dengan `readRemoteClientId` (tanda tangan, admin yang sama, belum kedaluwarsa) dan mewajibkan izin modul `users` atau `invitations`; cookie yang ditulis tangan atau milik admin lain diabaikan. Sistem memuat data klien target dari Prisma (`id`, `name`, `email`, `role`) dan menyematkannya ke `session.user` dengan atribut `isRemote: true`, `originalAdminId`, dan `originalRole: token.role`. Hal ini membuat seluruh ratusan API klien (`/api/client/**`) otomatis membaca dan mengelola data klien yang di-remote secara transparan tanpa mengubah JWT session token.
4. **Indikator UI & Proteksi Dasbor (`layout.tsx` & `/admin`):**
   - Komponen `app/(client)/dashboard/layout.tsx` mengambil status sesi via `GET /api/admin/remote-session` dan menampilkan banner merah bertuliskan *"MODE REMOTE AKTIF: Anda sedang mengendalikan dashboard milik [Nama Klien]"*.
   - Komponen `app/(admin)/admin/page.tsx` memiliki *Immunity Guard*: jika Admin kembali ke halaman admin saat cookie remote aktif, `userRole` tetap mempertahankan hak akses Admin asli sehingga sidebar navigasi admin tidak pernah hilang. Selain itu, banner peringatan amber sticky ditampilkan di bagian atas `/admin` dengan tombol 1-klik untuk menghentikan sesi remote.
   - Pengecekan status pembayaran onboarding di-bypass saat mode remote aktif agar Admin dapat leluasa menginspeksi atau membantu setup undangan klien.
5. **Pemulihan Bersih (Restore 1-Klik & Auto Cleanup on Logout):** Saat Admin mengklik tombol *"Kembali ke Admin"* atau *"Hentikan Sesi Remote"*, sistem mengirim request `DELETE /api/admin/remote-session` yang menghapus cookie `lux_remote_client_id`. Cookie juga dihapus oleh `events.signIn` dan `events.signOut` NextAuth (`auth.ts`) pada setiap login dan logout lewat jalur mana pun (tombol Logout, logout otomatis setelah ganti password, POST `/api/auth/signout`), sehingga admin yang masuk lagi dalam satu jam tidak kembali mengemulasikan klien. Karena `SessionProvider` dipasang sekali di root layout, banner remote memuat ulang sesi peramban: "Hentikan Sesi Remote" memanggil `update()` dari `useSession`, dan "Kembali ke Admin" dari dasbor memakai navigasi penuh ke `/admin` (memperbarui sesi selagi masih di `/dashboard` membuat proxy menendang admin ke `/login`).
6. **Identitas admin selama remote:** `session.user.id`, `name`, dan `email` adalah milik klien. Kode admin yang butuh identitas dirinya memakai `adminActorId(session)` dan `adminActorEmail(session)` (`lib/adminAuth.ts`, dibaca dari tabel `admins`). Formulir Profil & Keamanan Akun mengambil datanya dari `GET /api/admin/profile`, dan penerima default uji SMTP serta kirim pratinjau email adalah email admin dari DB (bukan `session.user.email`, yang dulu mengirim email uji ke klien dan menimpa nama/email admin dengan milik klien saat profil disimpan). Regresi: `__tests__/integration/remoteAdminIdentity.test.ts`. Akun klien sendiri tidak dapat memakai mode remote: `UserRole` hanya `CLIENT`, callback `session` mensyaratkan `isAdmin` dan izin modul, dan `/admin` mengalihkan sesi klien ke `/admin/login`.
6. **Segmentasi Klien di Admin:** Endpoint `/api/admin/users` menyediakan filter `all`, `active` (berbayar/punya undangan), dan `leads` (calon klien belum checkout). Admin dapat mem-follow-up calon klien via WhatsApp atau menghapus akun abandoned lead yang menumpuk.
7. **Realtime SSE Checkout & Zero-Leak Gatekeeper (PostgreSQL LISTEN/NOTIFY Multi-Process Bridge):** Halaman checkout mendengarkan status pembayaran secara realtime melalui Server-Sent Events (SSE) murni (`/api/payments/status-stream/[orderId]`) tanpa interval polling yang membebani browser maupun database. Untuk mendukung PM2 Cluster Mode (multi-worker process), sistem mengintegrasikan jembatan event-driven native PostgreSQL `LISTEN payment_events` dan `NOTIFY payment_events` (`lib/paymentEvents.ts`). Ketika webhook pembayaran Midtrans atau approval Admin (`/api/admin/orders/[orderId]/approve`) dieksekusi di instance PM2 manapun, PostgreSQL mem-broadcast sinyal secara instan (<5ms) ke seluruh instance PM2 aktif. Instance yang memegang koneksi SSE klien langsung menerima notifikasi, mem-push event `PAID` atau `REJECTED` (beserta `rejectReason`), dan menutup koneksi secara rapi. Heartbeat pasif (15 detik) melengkapi stream sebagai fail-safe cadangan tanpa polling aktif. Saat status `PAID` diterima, modal transisi sukses bertema *Dark Luxury* muncul mengonfirmasi invoice lunas dan memberikan jeda persiapan visual (1.8s) sebelum mengalihkan pengguna ke `/dashboard/setup`. Tidak ada data dasbor atau undangan yang dapat diakses sebelum status transaksi benar-benar berstatus `PAID`.
8. **Resolusi Dinamis Mode Pembayaran Add-on Dasbor Klien:** Seluruh transaksi pembelian add-on di dalam dasbor klien (checkout bundle `/api/client/orders/checkout-bundle` dan upgrade paket `/api/payments/upgrade`) tidak lagi di-hardcode ke metode tertentu, melainkan secara dinamis membaca konfigurasi `payment_mode` dari `AdminSetting` (`GATEWAY` atau `MANUAL`) untuk menentukan `paymentMethod` (`GATEWAY` atau `MANUAL_TRANSFER`).

---

## 10. API ROUTE MAP

```
PUBLIC (tanpa auth):
  GET  /api/public/settings           → Platform settings global
  GET  /api/public/themes             → List tema aktif; thumbnail null bila berkas demo tidak ada (cached via Cloudflare s-maxage=86400, max-age=60, auto-purged on admin sync)
  POST /api/public/rsvp               → Submit RSVP tamu (in-memory key-lock withRsvpLock & atomic transaction prisma.$transaction, proteksi double-tap & kalkulasi pax katering cerdas; pembaruan RSVP yang sudah ada hanya dari peramban pembuatnya lewat cookie token `lux_rsvp_*`, selain itu HTTP 409)
  POST /api/public/visit              → Catat kunjungan undangan (runtime `recordVisit` di lib/renderTemplate.ts, sekali per sesi peramban; dilewati di iframe pratinjau, ?mode=edit, ?autoplay=1, dan id demo). Hanya PUBLISHED/EVENT_FINISHED; pemilik dan admin (termasuk remote) tidak dihitung; batas 600/menit per undangan (tidak per IP). Upsert atomik ON CONFLICT (invitation_id, visitor_id). Ringkasan di `GET /api/client/guests/{id}?summary=1` (openCount, visitorCount, openedGuestCount) dan `openedAt` per tamu di daftar tamu (dicocokkan lewat nama ?to=, tidak peka huruf besar). HTML yang terbit sebelum fitur ini perlu dibangun ulang (`scripts/republish-published.ts --apply`).
  GET  /api/public/memories/{id}      → List foto momen
  POST /api/public/memories/upload    → Upload foto tamu (rate-limited, kalkulasi kuota total acara totalEventQuota + extraMemoriesQuota top-up & batas per-sesi)
  GET  /api/public/resolve-custom-domain → Resolve custom domain ke subdomain
  GET  /api/public/version            → Versi sistem (`version` dari package.json, `hash` commit dari env GIT_COMMIT_SHA/COMMIT_HASH atau `git rev-parse`, dimemo per proses)
  GET  /api/sse/memories              → SSE stream momen real-time

CLIENT (auth required, role=USER):
  GET/PUT/PATCH /api/client/invitations/{id}    → Detail, update penuh, atau update parsial setting operasional (featureSettings, staffPin terdekripsi otomatis di respons)
  POST      /api/client/invitations/{id}/gallery-mode → Pengalihan manual mode tampilan URL utama antara PUBLISHED (Web Undangan) & EVENT_FINISHED (Mode Galeri Kenangan Tamu) dengan validasi kapabilitas paket (guest_memories) dan re-bake HTML otomatis
  GET/DELETE/PATCH /api/client/invitations/{id}/memories → List, hapus foto momen, atau atur konfigurasi kamera tamu (memoriesOpeningLayout, memoriesCardInstruction, memoriesFilter, memoriesDateStamp, shotsQuota 1-30, dan jadwal memoriesSessions dengan Smart Quota Boundary Guard)
  GET       /api/client/invitations         → List undangan client (termasuk status retensi, lock memori & staffPin terdekripsi)
  POST      /api/client/invitations/create  → Buat undangan baru
  GET/POST  /api/client/guests              → Manajemen tamu (kolom `phone`, tanpa `phoneNumber`)
  POST      /api/client/guests/bulk         → Import tamu massal (CSV/JSON, max 500 baris, auto slug, qrToken, tableNumber; didukung modal UI client Drag & Drop CSV + generator template + integrasi Web Contact Picker API untuk ponsel Android)
  GET       /api/client/subdomain/check     → Cek ketersediaan subdomain
  POST      /api/client/upload             → Upload media undangan (WebP Sharp, MP4 H.264 FFmpeg Loop maks 20s & 30MB, MP3 Audio wedding-song.mp3 maks 20MB via storage.ts; penamaan slot deterministik & clean overwrite otomatis). Mengikuti kunci Studio (`getInvitationLockStatus`): setelah terbit klien mendapat 403 kecuali Buka Kunci Darurat aktif; slot MEMORIES_COVER (disimpan lewat PATCH) dan admin dikecualikan. Sebelum 29 Okt 2026 unggahan setelah terbit lolos dan menimpa berkas yang sedang tampil karena nama berkas per slot tetap. Regresi `__tests__/integration/uploadStudioLock.test.ts`
  GET       /api/client/orders            → List order client
  POST      /api/client/orders/checkout-bundle → Penerbitan tagihan terpadu 1-Invoice multi-layanan (Upgrade Paket, Perpanjangan Galeri, dan Top-Up Kuota Foto Acara) dengan itemsJson terstruktur & auto-supersede order lama
  GET       /api/client/orders/{id}/status → Cek status tagihan terpadu (menyertakan itemsJson rincian layanan)
  POST      /api/payments/upgrade         → Upgrade paket undangan mandiri dengan auto-supersede & checkoutConfirmedAt
  POST      /api/client/custom-domain     → Hubungkan atau lepaskan (set/unlink) Custom Domain pribadi (Inklusif Paket Tier 3)
  (Catatan WA: Route wa-link dihapus; digantikan client-side wa.me direct linking + auto-format +62)

ADMIN (auth required, role=ADMIN/SUPER_ADMIN):
  GET  /api/admin/overview            → Statistik platform
  GET  /api/admin/orders              → List transaksi terpaginasi server-side, filter status, tanggal, multi-search & streaming CSV
  POST /api/admin/orders/{id}/approve → Konfirmasi lunas transfer bank manual & auto-audit log
  POST /api/admin/orders/{id}/reject  → Tolak bukti transfer dengan alasan penolakan & auto-audit log
  GET  /api/admin/users               → List akun klien terpaginasi server-side dengan totalSpent & histori transaksi
  DELETE /api/admin/users             → Hapus permanen klien, relasi DB (undangan, transaksi) & pembersihan fisik file (published HTML, draft HTML, folder uploads rekursif)
  GET  /api/admin/invitations         → List projek undangan terpaginasi server-side dengan filter status & pencarian multi-field
  GET/POST/PUT/DELETE /api/admin/themes → Manajemen tema (Upload master .html, update metadata, auto-compile demo, hard-delete steril)
  POST /api/admin/themes/sync         → Sinkronisasi tema disk-to-DB, auto-discovery, auto-compile static demo, revalidate cache & Cloudflare edge purge; tema tanpa berkas yang masih dipakai undangan dipertahankan
  (DELETE /api/admin/themes menolak tema yang dipakai undangan dengan HTTP 409)
  (PUT /api/admin/themes menolak mengaktifkan tema builder yang masternya gagal audit (422); unggah master manual mengosongkan builderSpec)
  GET/POST/PUT/PATCH /api/admin/theme-builder → Theme Builder: buka spesifikasi (?id=), buat draf (isActive=false; `duplicateFrom` menyalin tema tersimpan), simpan ulang master (menyimpan versi di riwayat), terbit/tarik (PATCH, audit wajib lolos); GET ?export=<id> unduh berkas ekspor, ?revisions=<id> dan ?revision=<revId> riwayat versi
  POST /api/admin/theme-builder/import → Verifikasi berkas ekspor (hash gambar, spesifikasi), tulis gambar yang lolos ke pustaka, kembalikan spesifikasi untuk dimuat editor; tidak membuat tema
  POST /api/admin/theme-builder/preview → Render rancangan belum tersimpan lewat engine klien + data demo; tanpa menulis disk/DB
  GET/POST/DELETE /api/admin/theme-builder/assets → Pustaka gambar: bawaan public/assets/ornaments + unggahan PNG/WebP/JPEG → WebP nama hash di public/uploads/theme-assets/ (GET menandai tiap unggahan `opaque`: tanpa transparansi = pilihan tekstur latar dan media bawaan, bertransparansi = ornamen dan bingkai); hapus ditolak (409) selama ditaut tema/piring/HTML terbit/demo
  GET/POST /api/admin/theme-builder/frame-window → GET: bingkai berjendela transparan dari seluruh pustaka (bawaan dan unggahan, diukur dari alpha, cache 60 dtk); POST {srcs ≤ 80}: jendela tiap gambar atau null
  POST /api/admin/cache/purge         → Purge Next.js ISR & Cloudflare Edge CDN Cache (homepage, sitemap, packages, demo, public themes)
  POST /api/admin/settings            → Update platform settings
  POST /api/admin/test-smtp           → Uji coba handshake live email SMTP & pengiriman pesan diagnostik
  POST /api/admin/emails/preview-send → Pengiriman live sampel template email tertentu ke inbox administrator
  POST /api/admin/test-storage        → Uji coba penulisan & pengukuran latensi cloud storage Cloudflare R2/S3
  GET  /api/admin/monitoring/health   → Metrik proses (CPU/RAM), kapasitas disk root VPS, kuota & ukuran riil Cloudflare R2 (ListObjectsV2), latensi database PostgreSQL, status SMTP
  POST /api/admin/custom-domains/check-dns → Live DNS resolver evaluator untuk A record & CNAME
  POST /api/admin/custom-domains/activate  → 1-klik aktivasi tautan custom domain ke undangan klien
  GET  /api/admin/audit-logs          → Riwayat audit aktivitas staf administrator terpaginasi
  GET  /api/admin/webhooks            → Riwayat payload & status webhook payment gateway terpaginasi
  POST /api/admin/database/backup     → Backup database
  POST /api/admin/subdomains/recycle  → Daur ulang subdomain kedaluwarsa
  GET/POST/DELETE /api/admin/portfolio → Manajemen kloning portofolio statis mandiri
  POST /api/admin/invitations/{id}/lifecycle → Kontrol siklus hidup (CLOSE_TO_GALLERY, EXTEND_GALLERY, UPDATE_EVENT_DATE, TAKE_DOWN, REOPEN, TOGGLE_EMERGENCY_UNLOCK)
  GET/DELETE /api/admin/remote-session → Manajemen sesi Remote Klien (Baca status & hapus cookie remote)
  GET/POST /api/admin/music            → Pustaka musik sistem (List all & upload audio + kompresi FFmpeg 128kbps)
  PATCH/DELETE /api/admin/music/{id}   → Edit metadata/status & hapus lagu sistem
  GET  /api/admin/finance/overview     → Executive finance metrics (Revenue, OPEX, Margin, MoM), native SVG time-series, alokasi kategori, agenda tagihan
  GET/POST /api/admin/finance/expenses → Buku kas keluar terpaginasi, multi-filter, ekspor CSV, dan catat mutasi baru (cek lock closing)
  PUT/DELETE /api/admin/finance/expenses/{id} → Koreksi mutasi kas dan hapus transaksi (dilindungi validasi isLocked & status closing)
  POST /api/admin/finance/upload-receipt → Unggah berkas fisik struk/nota/invoice (WebP/PDF maks 5MB)
  GET/POST/PUT/DELETE /api/admin/finance/recurring → Manajemen komitmen pengeluaran rutin bulanan (server, wifi, PLN)
  POST /api/admin/finance/recurring/{id}/pay → Eksekusi 1-klik pembayaran tagihan rutin langsung masuk ke Expense buku kas
  GET/POST/DELETE /api/admin/finance/closing → Prosedur audit-safe tutup buku bulanan, penguncian mutasi kas permanen & reopen approval
  GET/POST /api/admin/finance/tax      → Lembar kerja rekapitulasi PPh Final UMKM 0,5% 12 bulan (PP 55/2022) & pencatatan nomor NTPN resmi


PUBLIC:
  GET  /api/public/music               → Pustaka musik sistem aktif untuk pemilih lagu klien (auto-seed fallback)

RECEPTIONIST (public + PIN-protected di client side):
  POST /api/receptionist/verify-pin   → Verifikasi PIN panitia (AES-256-GCM 32-byte key) & penerbitan token sesi HMAC
  GET  /api/receptionist/guests       → List tamu untuk scanner offline-first
  POST /api/receptionist/scan         → Tandai tamu hadir dari QR `LUX|<id undangan>|<nama>` (validasi token sesi panitia; QR acara lain ditolak; nama tak terdaftar dibuat sebagai tamu UMUM; idempotent offline queue flush dengan alreadyRedeemed: true & success: true)
  StaffLockScreen & ReceptionistClient:
    - Context & Hook: StaffAuthContext & useStaffAuth()
    - Mekanisme Kunci Layar / Logout: Revokasi token staff_auth_token_${id} di localStorage, transisi instan ke layar PIN Akses Terkunci, peringatan keamanan antrean offline.
    - Check-in Card: Menampilkan Nomor Meja (Focal Card) dan kuota Pax secara presisi saat check-in berhasil maupun duplikat.
    - Clean Professional Navbar: BrandLogo terpusat bersama nama platform di sisi kiri, judul "RECEPTIONIST SYSTEM" berada di posisi tengah persis, dan aksi sisi kanan menggunakan tombol ikon SVG minimalis (indikator online hijau bulat, tombol fullscreen ikon, tombol kunci sesi ikon).
    - Minimalist Scanner UI: Judul pemindai ringkas ("SCAN" & "KAMERA LIVE"), kartu statistik kehadiran disembunyikan agar perhatian fokus pada proses check-in, dan daftar tamu diringkas menjadi tombol kecil dropdown di dalam kartu tanpa badge count yang mengganggu.
    - Multi-Device Camera Engine: Mendukung laptop webcam dan tablet (iPad/Android) dengan auto-deteksi device, tombol Balik Kamera (depan/belakang), overlay laser scanline animasi, chime audio Web Audio API, serta anti-double scan cooldown (3s).
    - Unified Card Control: Menggantikan tab 50/50 kaku dengan single dynamic switcher button yang mulus berganti status tanpa DOM unmount.
    - Fullscreen Kiosk Mode & Color Scheme Isolation: Tombol Layar Penuh terintegrasi di navbar header (HTML5 Fullscreen API dengan event tracking) serta penguncian colorScheme: 'light' untuk menjamin warna antarmuka 100% konsisten terlepas dari tema Dark/Light bawaan perangkat.

PAYMENT & WEBHOOKS (Gateway 2-Arah Terintegrasi):
  POST /api/orders/create             → Buat pesanan baru
  POST /api/payments/checkout         → Proses pembayaran
  GET  /api/payments/status-stream/{id} → SSE status pembayaran
  POST /api/webhook/midtrans          → Webhook Midtrans (2-arah)

STATUS WARISAN / DEPRECATED:
  - /api/webhook/ipaymu            → 🗑️ Dihapus (Gateway 1-arah tidak didukung)
  - /api/webhook/duitku            → 🗑️ Dihapus (Gateway 1-arah tidak didukung)
  - /api/webhook/tripay            → 🗑️ Dihapus (Gateway 1-arah tidak didukung)
  - /api/cdn/drive                 → 🗑️ Sudah Terhapus
  - /api/admin/test-google         → 🗑️ Sudah Terhapus
  - /api/client/.../retention-sync → 🗑️ Sudah Terhapus
  - /api/client/guests/.../wa-link → 🗑️ Sudah Terhapus
```

---

## 11. SKEMA DATABASE (30 Model · 18 Enum · 47 Migrasi)

**File:** `prisma/schema.prisma`

```
Model Utama (30 Model):
  User                  → Akun klien (Email + Kata Sandi + OTP SMTP, role: CLIENT | ADMIN, phoneNumber, provisionedByPartnerId; kolom warisan googleId & avatarUrl telah di-drop v1.1.0)
  Admin                 → Akun admin terpisah dari User (role: SUPER_ADMIN | ADMIN | FINANCE | SUPPORT, permissions: String[], sessionVersion)
  Order                 → Pesanan paket undangan & add-on (NEW | UPGRADE | GALLERY_EXTENSION | MEMORIES_TOPUP)
  Invitation            → Inti undangan (DRAFT | PUBLISHED | EVENT_FINISHED | TAKEN_DOWN | ARCHIVED; order FK ON DELETE SET NULL; kolom duplikat liveStreamUrl telah di-drop v1.1.0)
  InvitationDraft       → Piring HTML draf undangan beku di DB (eventType: EventType ketat sejak 20261122230000, CASCADE ke Invitation)
  Theme                 → Katalog 81 tema fisik (independen tanpa parentTheme; eventType: EventType, subEvent, category, mediaSlots, builderSpec, masterOverrides, defaultMedia)
  ThemeBuilderRevision  → Riwayat revisi Theme Builder (maks. 30 versi per tema, CASCADE ke Theme)
  Guest                 → Daftar tamu per undangan (phone, waStatus: PENDING | SENT, qrToken, guestQuota, tableNumber)
  Rsvp                  → Konfirmasi kehadiran & untaian doa ucapan + balasan tuan rumah (guest FK ON DELETE SET NULL)
  InvitationVisit       → Statistik kunjungan (visitorId lokal tanpa IP; CHECK visit_count >= 1)
  GiftClaim             → Klaim kado fisik Gift Registry anti-duplikasi (CHECK quantity >= 1)
  GuestMemory           → Foto candid tamu (hari H & pasca-acara)
  InvitationMedia       → File media undangan (11 nilai MediaSlot: LANDING_COVER, LANDING_COVER_DESKTOP, HOME_PHOTO, DESKTOP_SIDEBAR, GLOBAL_FIXED_BG, GROOM_PHOTO, BRIDE_PHOTO, PROFILE_PHOTO, EVENT_PHOTO, GALLERY, CLOSING_COVER)
  AdminSetting          → Konfigurasi platform global (key-value dinamis, termasuk retention_free_draft_days & free_draft_max_photos)
  WebhookLog            → Log audit webhook payment Midtrans
  AdminAuditLog         → Log audit aktivitas admin
  MusicPreset           → Pustaka musik sistem dinamis (id, title, composer, genre, url, durationSec, isActive, sortOrder)
  Expense               → Buku kas mutasi pengeluaran operasional (OPEX)
  RecurringExpense      → Tagihan komitmen berkala bulanan
  FinancialClosing      → Snapshot tutup buku permanen bulanan & pajak PPh Final 0,5%
  PartnerAffiliate      → Mitra reseller / WO (potongan harga langsung zero-debt; partial unique index case-insensitive email partner_affiliates_email_lower_key)
  ClientActivationToken → Token aktivasi 48 jam sekali pakai (HMAC-SHA256) untuk klien yang didaftarkan Mitra WO
  PromoCoupon           → Kupon diskon publik mandiri
  PromoHold             → Alokasi kupon checkout sementara (anti-race)
  AffiliateCommission   → Arsip historis komisi lama (read-only)
  EmailOtpToken         → Token OTP 6-digit SMTP ter-hash (CHECK attempts >= 0)
  RateLimitCounter      → Tabel rate limiting atomic lintas worker PM2 berbasis PostgreSQL
  RenderVersion         → Jejak versi hasil kompilasi HTML terbit
  SharedFile            → Indeks berkas bersama terkontrol (validasi SHARED_ROOTS; CHECK size_bytes >= 0)
  McpApiKey             → Kunci API Remote MCP Server (/api/mcp) per departemen AI (hash SHA-256, 6 scope, CHECK usage_count >= 0)

Enum Inti (18 Enum):
  EventType             → 3 Nilai Abadi: WEDDING | PERSONAL | EVENT (sub-acara dinamis disimpan di kolom subEvent)
  MediaSlot             → 11 Nilai: LANDING_COVER | LANDING_COVER_DESKTOP | HOME_PHOTO | DESKTOP_SIDEBAR | GLOBAL_FIXED_BG | GROOM_PHOTO | BRIDE_PHOTO | PROFILE_PHOTO | EVENT_PHOTO | GALLERY | CLOSING_COVER
  ExpenseCategory       → INFRASTRUCTURE | UTILITIES | MARKETING | SOFTWARE_LICENSES | OPERATIONAL | OTHER

Indeks & Hardening Produksi (20260922010000 s/d 20261122230000_schema_hardening_and_drop_legacy):
  - invitations: themeId, galleryExpiresAt (partial), expiresAt, status+galleryExpiresAt, createdAt DESC, eventType
  - themes: eventType, category, isActive, sortOrder, (eventType, isActive, sortOrder)
  - orders: createdAt DESC, paidAt, status+createdAt, planType, (userId, orderType, status), (orderType, status, createdAt), promoCouponId
  - rsvps: guestId (ON DELETE SET NULL), status, invitationId+guestId, (invitationId, status, createdAt)
  - guests: invitationId+isTokenRedeemed (partial), waStatus, invitationId+category
  - guest_memories: invitationId+senderEmail, invitationId+createdAt DESC, (invitationId, isApproved, createdAt)
  - media: invitationId+mediaSlot, (invitationId, mediaSlot, sortOrder)
  - admin_audit_logs: (action, createdAt), (adminId, createdAt), createdAt
  - partner_affiliates: partner_affiliates_email_lower_key (partial unique LOWER(email) WHERE email IS NOT NULL)
  - email_otp_tokens: expiresAt; rate_limit_counters: expires_at
  - 4 CHECK constraints v1.1.0: chk_gift_claims_quantity_positive, chk_invitation_visits_count_positive, chk_email_otp_tokens_attempts_nonnegative, chk_shared_files_size_nonnegative

Field Kritis di Order:
  orderType       NEW | UPGRADE | GALLERY_EXTENSION | MEMORIES_TOPUP
  gatewayId       String?   ← "midtrans" (null untuk transfer manual)
  gatewayTxId     String?   ← ID transaksi di sisi gateway (untuk cancel API saat switch gateway)
  linkedInvitationId String? ← FK ke invitations (SET NULL): undangan sasaran order UPGRADE / GALLERY_EXTENSION / MEMORIES_TOPUP
  requestedDomain String?   ← Nama domain yang direquest klien
  itemsJson       Json?     ← jsonb array rincian layanan multi-item pada tagihan terpadu (CHECK: array)
  checkoutConfirmedAt DateTime? ← Timestamp konfirmasi checkout klien untuk proteksi anti-bounce di /payment
  expiredAt       DateTime? ← Umur order (24 jam); bukan umur sesi gateway
  gatewayQrString / gatewayCheckoutUrl / gatewaySessionExpiresAt ← Sesi gateway aktif (QRIS atau URL checkout)

Field Kritis di Invitation:
  eventType       EventType @default(WEDDING) ← 3 Mode Abadi: WEDDING, PERSONAL, EVENT (+ kolom bebas subEvent)
  participantsJson Json?    ← jsonb objek, satu-satunya sumber nama peserta semua mode acara (CHECK: objek)
  invitationSlug  @unique   ← Flat slug canonical: dimas-clarissa-030326 atau arkan-birthday-17
  subdomain       @unique   ← Subdomain: dimas-clarissa (nullable saat di-recycle)
  customDomain    @unique   ← Custom domain klien (nullable, fitur & UI aktif)
  staffPin        String?   ← PIN panitia terenkripsi AES-256-GCM
  eventData       Json?     ← jsonb array multi-event (CHECK: array); loveStory dan bankAccounts juga jsonb array
  featureSettings Json?     ← jsonb objek settings fitur (termasuk liveStreamYoutubeUrl tunggal; warna tema dikunci di blueprint)
  extraMemoriesQuota Int / extraGalleryDays Int / memoriesNotifiedMilestones Int[] / retentionWarningSentAt DateTime?
  status          DRAFT | PUBLISHED | EVENT_FINISHED | TAKEN_DOWN | ARCHIVED
  galleryExpiresAt DateTime? ← Batas masa aktif galeri foto tamu (diperpanjang via QRIS)
  memoriesUploadLocked Boolean ← Dikunci otomatis saat masa galeri habis / ZIP diunduh

Field Kritis di Guest:
  phone           String?   ← Nomor kontak tunggal
  waStatus        PENDING | SENT
  qrToken         String? @unique ← Token QR check-in resepsi hari H

Media di InvitationMedia:
  localPath       String?   ← URL R2 (produksi) atau path lokal /uploads/ (development)
```

---

## 12. FILE YANG TIDAK TERPAKAI / WARISAN GOOGLE DRIVE

### 12.1 — Warisan yang Masih Ada di Kode (JANGAN hapus sembarangan)

| File/Modul | Status | Penjelasan |
|---|---|---|
| `lib/driveHelper.ts` | ✅ Diperbarui | Dirombak total menggunakan Google Drive API v3 resmi (`GOOGLE_API_KEY`) dengan fitur auto-detect subfolder cerdas (otomatis menelusuri subfolder seperti '1. Galeri Sellected' jika folder induk tidak memiliki file foto langsung). |
| `GOOGLE_DRIVE_WEBHOOK_URL` | 🗑️ Terhapus | Variabel webhook Google Apps Script lama dihapus dari .env, digantikan Cloudflare R2 / S3 dan Google Drive API v3 resmi. |
| `app/api/cdn/drive/route.ts` | 🗑️ Terhapus | Proxy CDN Google Drive sudah dihapus. |
| `app/api/client/invitations/[id]/retention-sync/route.ts` | 🗑️ Terhapus | API sinkronisasi Drive ke DB lokal sudah dihapus. |
| `app/api/admin/test-google/route.ts` | 🗑️ Terhapus | Test koneksi Google OAuth sudah dihapus dari codebase. |
| `InvitationMedia.driveViewUrl & driveFileId` | 🗑️ Terhapus | Kolom warisan sudah dihapus dari Prisma schema secara penuh. |
| `GuestMemory.driveFileId` | 🗑️ Terhapus | Sudah dihapus dari schema. |

### 12.2 — File Sampah yang Sudah Dihapus (Sept 2026)

- `extract.js`, `parse.js`, `get_themes.js` — Script analisis satu kali
- `test-heic.js`, `test_put.js`, `test-prisma.js` — Script tes manual
- `reconstruct.txt`, `text_audit.txt`, `extracted_views.txt` — Hasil audit lama
- `all_texts.txt`, `all_hardcoded_texts.txt` — Hasil ekstraksi teks
- `ref.md` — Catatan sementara
- `app/(public)/[groom]-[bride]/[invitationSlug]/` — Route lama (diganti `[slug]`)
- `public/uploads/dummy/*.jpg` & `public/uploads/themes-builder/example-assets/*.jpg` — 26 file mentah JPG (~237 MB) dihapus karena sistem murni menggunakan format `.webp`
- `public/assets/ornaments/*.zip` — 3 file arsip mentah grafis (~31.6 MB) dibersihkan dari disk lokal
- `ChatGPT Image Sep 9, 2026, 05_58_23 PM.png` — Screenshot referensi mockup AI di root dihapus (~1.8 MB)
- `public/assets/thumbnile/` — Direktori kosong akibat salah ketik (*typo*) dihapus
- `scratch/test_all_toggles.ts` — Skrip tes sakelar ad-hoc lama dihapus
- `AUDIT_REPORT.md` & `Luxvite_Landing_Page_Redesign_Spec.md` — Dipindahkan rapi ke `docs/archive/` agar folder root bersih

---

## 13. PANDUAN KERJA AGENT AI (MANDATORY READING)

> Bagian ini adalah **instruksi perilaku untuk AI Agent (Antigravity/Claude/Gemini)** yang bekerja di repositori ini.  
> Aturan utama ada di `AGENTS.md` dan `.agents/rules/`; bila bertentangan, `AGENTS.md` yang berlaku. Bagian ini menambahkan pola teknis khusus proyek (lookup database, URL builder, storage media).

---

### 13.1 — SIKLUS KERJA WAJIB (Claude-style Agentic Loop)

Setiap tugas, sekecil apapun, HARUS mengikuti urutan ini:

```
FASE 1: INVESTIGASI (TANPA MENGUBAH KODE)
  a. Baca file yang relevan terlebih dahulu (Read / Grep; padanan Antigravity di AGENTS.md)
  b. Pahami konteks lengkap: siapa yang memanggil? Apa yang diharapkan?
  c. Identifikasi ROOT CAUSE, bukan gejala
  d. Periksa apakah ada pola serupa di kodebase yang sudah ada

FASE 2: PERENCANAAN (BUAT RENCANA JELAS)
  a. Tulis daftar file yang AKAN diubah
  b. Jelaskan MENGAPA perubahan itu diperlukan (bukan hanya apa)
  c. Identifikasi risiko: apakah ada yang bisa rusak?
  d. Untuk perubahan besar: buat implementation_plan.md dan minta approval

FASE 3: IMPLEMENTASI (SURGICAL PRECISION)
  a. Edit hanya baris yang diperlukan (Edit)
  b. TIDAK mengoverwrite file besar tanpa alasan (Write hanya untuk file BARU)
  c. Satu perubahan per file secara serial jika ada ketergantungan
  d. Jalankan `npx tsc --noEmit` setelah setiap batch perubahan

FASE 4: VERIFIKASI EMPIRIS
  a. TypeCheck HARUS exit code 0 sebelum menyatakan selesai
  b. Baca output error secara menyeluruh sebelum klaim "berhasil"
  c. Jangan declare "sudah fixed" tanpa bukti dari tool execution
  d. Jika ada side effect tak terduga, lapor jujur ke user

FASE 5: DOKUMENTASI
  a. Update docs/SYSTEM_ARCHITECTURE.md jika mengubah arsitektur
  b. Update AGENTS.md jika ada pola kerja baru yang perlu diingat
```

---

### 13.2 — ANTI-PATTERN YANG DILARANG KERAS

```
❌ DILARANG: Swallow error dengan try-catch kosong tanpa logging
❌ DILARANG: Return { success: true } padahal operasi gagal
❌ DILARANG: Tambah fallback "OR id = ?" untuk bypass auth
❌ DILARANG: Menghapus file tanpa grep terlebih dahulu apakah masih diimport
❌ DILARANG: Mengedit file berdasarkan asumsi tanpa membaca isinya dulu
❌ DILARANG: Menyatakan "sudah fix" tanpa menjalankan typecheck
❌ DILARANG: Overwrite file panjang hanya untuk perubahan kecil
❌ DILARANG: Menggunakan emoji di elemen UI profesional (navbar, card, badge) atau simbol panah AI (seperti ↗) di tombol aksi undangan (Maps, Streaming, Filter), badge, tabel admin, dan showroom katalog
❌ DILARANG: Modifikasi file di luar scope yang diminta tanpa izin
❌ DILARANG: Membuat solusi baru tanpa mengecek apakah pola serupa sudah ada
❌ DILARANG: Menggunakan secret key selain tepat 32-byte pada AES-256-GCM (memicu fatal crash ERR_CRYPTO_INVALID_KEYLEN)
❌ DILARANG: Menaruh datasource.url di prisma/schema.prisma (Prisma 7 mewajibkan URL ditaruh di prisma.config.ts)
```

---

### 13.3 — CHECKLIST SEBELUM EDIT DATABASE/SCHEMA

```
[ ] Apakah ini development atau production?
[ ] Apakah ada data yang akan hilang (--accept-data-loss)?
[ ] Apakah semua unique constraint konsisten dengan kode?
[ ] Menggunakan Prisma 7: URL database berada di prisma.config.ts, bukan di schema.prisma
[ ] Sudah jalankan `npx prisma generate` setelah schema diubah?
[ ] Semua caller Prisma sudah diupdate ke field/relasi baru?
```

---

### 13.4 — POLA LOOKUP DATABASE YANG BENAR

```typescript
// ✅ BENAR — gunakan @unique field langsung
prisma.invitation.findUnique({ where: { invitationSlug: slug } })
prisma.invitation.findUnique({ where: { subdomain: subdomain } })
prisma.invitation.findUnique({ where: { id: id } })

// ❌ SALAH (schema lama, sudah dihapus)
prisma.invitation.findUnique({
  where: {
    groomSlug_brideSlug_invitationSlug: { groomSlug, brideSlug, invitationSlug }
  }
})
```

---

### 13.5 — URL BUILDER YANG BENAR

```typescript
import { getInvitationPublicUrl, resolveEffectiveInvitationUrl } from "@/lib/domainUtils";

// Resolusi URL Undangan Terpadu (Prioritas: Custom Domain > Subdomain > Fallback Draft):
const { url, domainType, domainIdentifier, isConfigured } = resolveEffectiveInvitationUrl({
  customDomain: inv.customDomain,
  subdomain: inv.subdomain,
  invitationSlug: inv.invitationSlug,
  guestSlug: "Bpk. Abiyoga",
});
// 1. Jika ada customDomain: https://yoga-nisa.com/Bpk.%20Abiyoga
// 2. Jika ada subdomain: https://abiyoga-nisa.luxenary.id/Bpk.%20Abiyoga
// 3. Jika belum diatur (Draft): http://abiyoga-nisa.localhost:3000/Bpk.%20Abiyoga (simulasi)

// Subdomain URL (sementara):
getInvitationPublicUrl("dimas-clarissa")
// → http://dimas-clarissa.localhost:3000 (dev)
// → https://dimas-clarissa.luxenary.id (prod)

// Canonical URL (permanen, by invitationSlug flat path — single source of truth):
// https://luxenary.id/{invitationSlug}
// File disimpan di: public/published/ids/{invitationId}.html
// Catatan: getPermanentPathUrl() telah dihapus (dead code, format URL lama).
```

---

### 13.6 — STORAGE MEDIA YANG BENAR

```typescript
import { uploadFile, deleteFile } from "@/lib/storage";

// Upload (otomatis pilih R2 atau Local berdasarkan STORAGE_PROVIDER env)
const url = await uploadFile(buffer, "invitations/{id}/cover.webp", "image/webp");
// Simpan url ke DB sebagai localPath (bukan driveViewUrl)

// Resolusi URL media dari DB:
const url = media.localPath || "/default.jpg";
//          ^^^ localPath menampung URL R2 atau path lokal secara polimorfik
```

---

### 13.7 — CARA MEMBACA KODE INI PERTAMA KALI

Jika Anda agent baru yang masuk ke proyek ini, baca file-file ini secara berurutan:

```
1. docs/README.md                         → Peta cepat 1-menit & Ground Truth mutakhir
2. AGENTS.md & .agents/rules/             → Aturan eksekusi, anti-hardcode, & kontrak teknikal
3. prisma/schema.prisma                   → Struktur 33 model & 18 enum (EventType 3 nilai, MediaSlot 11 nilai, 55 migrasi)
4. proxy.ts & auth.ts                     → Routing multi-domain, CSP nonce, & autentikasi murni Email+Password+OTP
5. lib/themePaths.ts & lib/staticPublisher.ts → 81 tema 3 mode & alur publikasi statis
6. lib/themeEngine.ts & lib/themeEngine/  → Mesin render tema 3 mode (modular)
7. app/(client)/dashboard/settings/       → Self-service client & audit pra-rilis (modular di components/client/settings/)
```

---

*Audit basis: Empiris — langsung dari kode sumber aktual, bukan asumsi.*

---

## 14. SISTEM PORTOFOLIO MANDIRI

**Files:** `app/api/admin/portfolio/route.ts`, `app/portfolio/page.tsx`, `app/portfolio/PortfolioGallery.tsx`

Kartu galeri `/portfolio` (v1.0.0) menampilkan `cover.webp` di dalam bingkai HP (CSS Tailwind, tanpa gambar bingkai) dengan nama di bagian bawah layar, meniru layar pembuka undangan. Bingkai tablet+HP seperti katalog `/demo` tidak dipakai karena portofolio tidak punya tangkapan layar: `cover.webp` hanyalah foto sampul yang dipotong 800×1000.

Salinan portofolio dirender dengan `renderPublishedHtml(id, { includeRsvps: false, includeGift: false })`. `includeGift: false` mengosongkan `bankAccounts`, `shippingAddress`, dan `featureSettings.qrisImageUrl` serta menyetel `showGift: false` di `composeTemplateData` sebelum mesin tema mana pun berjalan, karena master `aeterna`, `verona`, dan `burgundy-royale` memakai `{{giftAddress}}` langsung (bukan hanya `giftSectionHtml`). Sebelum 29 Okt 2026 portofolio publik menampilkan nomor rekening, QRIS, dan alamat kirim kado klien. Portofolio yang dibuat sebelum tanggal itu tetap memuatnya sampai dihapus lalu ditambahkan ulang dari Admin > Portofolio. Regresi `__tests__/integration/portfolioMetadata.test.ts` (master `kalandra`, `aeterna`, `fajar`).

Sistem portofolio memungkinkan Admin (SUPER_ADMIN) mengkurasi undangan klien pilihan menjadi **salinan HTML statis yang 100% mandiri** — semua aset media sudah disalin lokal, tidak ada URL eksternal tersisa.

### Alur Kloning
```
Admin klik "Jadikan Portofolio" → POST /api/admin/portfolio
  Step 1: Baca HTML dari public/published/slugs/{slug}.html
  Step 2: Bersihkan & buat public/portfolio/assets/{slug}/
  Step 3: InvitationMedia semua slot (R2/Local → salin nama asli)
  Step 4: GuestMemory thumbnails — max 10, sharp 120x120 WebP 65%
  Step 5: Drive CDN URLs — max 15, sharp 1200px WebP 75%
  Step 6: Tulis HTML final ke public/portfolio/{slug}.html
```

### Routing Portofolio (di `proxy.ts` & Route Handlers)
```
/portfolio                      → app/portfolio/page.tsx (galeri indeks)
/portfolio/{slug}               → app/portfolio/[slug]/route.ts (R2/S3 + L1 cache / public/portfolio/{slug}.html)
/portfolio/assets/{slug}/{file} → app/portfolio/assets/[slug]/[file]/route.ts (fallback lokal runtime; R2 dilayani langsung via domain CDN)
```

### Halaman Indeks `/portfolio`
- Hanya tampilkan undangan yang ada file `.html`-nya di `public/portfolio/`
- Cover dari `/portfolio/assets/{slug}/cover.webp` (fallback ke `localPath`)
- `publicUrl` mengarah ke `/portfolio/{slug}` bukan URL undangan aktif

### Kompresi Aset
| Kategori | Dimensi | Format | Quality |
|---|---|---|---|
| InvitationMedia | original | original | tanpa kompres |
| GuestMemory thumbnail | 120×120px | WebP | 65% |
| Drive gallery | max 1200px | WebP | 75% |

### API Endpoints
| Method | Fungsi |
|---|---|
| `GET /api/admin/portfolio` | List slug portofolio aktif (dari filesystem) |
| `POST /api/admin/portfolio` | Kloning undangan ke portofolio statis |
| `DELETE /api/admin/portfolio?clientName={slug}` | Hapus portofolio + aset |

### Folder Output
```
public/portfolio/
  {slug}.html              ← HTML terisolasi
  assets/{slug}/
    cover.webp             ← LANDING_COVER
    home_photo.webp        ← HOME_PHOTO
    groom.webp/bride.webp  ← GROOM/BRIDE_PHOTO
    background.webp        ← GLOBAL_FIXED_BG
    sidebar.webp           ← DESKTOP_SIDEBAR
    closing.webp           ← CLOSING_COVER
    music.mp3              ← musicUrl
    memory_01-10.webp      ← GuestMemory thumbnails (max 10)
    gallery_01-15.webp     ← Drive Our Moments (max 15)
```

---

### 14.2 - Dynamic Manifest & PWA

Platform menggunakan `app/manifest.ts` dinamis secara server-side yang mengambil nama PWA dari `admin_settings` (`platform_name`). Hal ini menghilangkan ketergantungan pada file `.env` untuk pengaturan _app name_.

### 14.3 - Keamanan Custom Domain (CORS / Cross-Origin POST)

Permintaan (POST/GET) yang dilakukan melalui domain kustom yang terhubung via CNAME dijamin keamanannya dan **tidak terkena pemblokiran CORS**. Hal ini karena fitur **Next.js Proxy Rewrite (`proxy.ts`)** meneruskan _request_ secara transparan dalam server, sehingga bagi _browser_, _client_, dan _API endpoint_, transaksi tersebut tetap berada pada **Same-Origin**.

### 14.4 - Arsitektur Pemrosesan Video Loop & Media Engine

Sistem mendukung video loop bergerak (*ambient video*) pada 3 slot visual utama: **`LANDING_COVER`** (Opening Pop-up), **`DESKTOP_SIDEBAR`** (Hero Desktop 70% kiri), dan **`GLOBAL_FIXED_BG`** (Latar Belakang Kartu Undangan).

### 1. Pipeline Konversi & Optimalisasi Server (`videoOptimizer.ts`)
- **Engine:** FFmpeg (`libx264`, preset `fast`, CRF 26, YUV420p).
- **Auto-Trim Durasi:** Maksimal 20 detik pertama (`-t 20`). Video di atas 20 detik otomatis dipotong di server.
- **True Seamless Crossfade Looping (Zero-Jump Loop):** Sistem mendeteksi durasi video via `ffprobe` dan menerapkan filter `xfade` (durasi 0.6s–1.2s) yang memadukan ekor video dengan kepala video secara transparan. Frame akhir dan frame awal dibuat 100% identik, sehingga ketika atribut HTML5 `loop` browser mereset ke detik ke-0, transisi berputar mengalir mulus tanpa patahan atau lompatan visual (jump cut).
- **Silent Loop Optimization & Kepatuhan Autoplay:** Menghapus seluruh track audio (`-an`) untuk menghemat kapasitas ~20% dan memastikan kepatuhan mutlak terhadap kebijakan *mobile browser autoplay* (iOS Safari & Android Chrome mewajibkan video berstatus `muted` agar bisa autoplay).
- **FPS Capping:** Dibatasi maksimal 30 fps (`-r 30`) untuk menjaga efisiensi rendering GPU/CPU perangkat tamu.
- **Streaming Instan:** Flag `+faststart` menempatkan moov atom di awal file MP4 sehingga video langsung berputar sebelum unduhan tuntas.

### 2. Validasi & Proteksi Ukuran File (2 Lapis)
- **Frontend:** Validasi instan sebelum pengiriman file (Maks. 30MB untuk video, Maks. 15MB untuk foto, format `.mp4`, `.mov`, `.webm`).
- **Backend API (`/api/client/upload`):** Proteksi HTTP 400 Bad Request jika ukuran file melebihi 30MB (video) atau 15MB (foto).

### 3. Rendering Engine Dinamis (`renderTemplate.ts`)
- `renderTemplateFile` secara cerdas mendeteksi tipe media melalui ekstensi URL (kebal query timestamp).
- **Isolasi Split Screen Desktop:** Pada layar desktop (>= 900px), video background global (`GLOBAL_FIXED_BG`) dikunci secara ketat pada kolom panel undangan kanan (`left: 55%; width: 45%;`), sehingga tidak bocor ke bawah hero kiri (`.left-hero`). Hero kiri tetap murni menampilkan medianya sendiri (`DESKTOP_SIDEBAR`).
- **Pencahayaan Soft Scrim:** Menggunakan rasio gradien transparan seimbang (puncak 0.55, tengah 0.38, dasar 0.70) sehingga video prewedding tetap hidup dan dinamis namun teks kutipan, doa, dan tipografi di atasnya memiliki kontras tinggi yang mudah dibaca.
- Jika berformat video (`.mp4`, `.webm`, `.mov`), template tema otomatis menyuntikkan elemen HTML5 `<video class="..." autoplay loop muted playsinline webkit-playsinline>` dengan `object-fit: cover` dan `object-position: center center`.
- Jika berformat gambar, tetap mempertahankan CSS `background-image` standar tanpa regresi.

### 14.5 - Arsitektur Seksi Home Mandiri & Eliminasi Gap Bawah Footer (Container Flush Alignment)

### 1. Isolasi Latar Belakang Seksi Home (`HOME_PHOTO`)
- **Independensi Seksi:** Slot `HOME_PHOTO` ("Latar Belakang Home (Opsional)") diinjeksi secara langsung dan adaptif ke elemen `.slide-opening#home, section#home, .sec-hero-slideshow#home` lengkap dengan *scrim gradient* pelindung tipografi.
- **Fallback Cerdas:** Jika klien tidak mengunggah foto home, seksi Home tetap transparan memperlihatkan latar belakang fixed global (`GLOBAL_FIXED_BG` baik video loop maupun foto) sesuai spesifikasi tema.
- **Pemisahan Layer:** `.fixed-bg-layer` dikembalikan secara murni ke `globalBgUrl` untuk latar belakang kartu undangan, terpisah dari latar pembuka seksi Home.

### 2. Eliminasi Celah Bawah Footer (*Flush to Bottom*) & Standarisasi Kanvas Transparan
- **Pemberantasan Gap 90px / 110px:** Redundant `padding-bottom` pada `.right-panel` dan `.main-scroll-panel` dinetralkan secara global via `public/css/modules.css` dan `lib/renderTemplate.ts` (`padding-bottom: 0 !important;`).
- **Footer 100vh Sempurna:** Footer penutup (`.site-footer` / `.closing-sec`) kini duduk pas (*flush*) menyentuh dasar layar tanpa celah bocor yang memperlihatkan layer video di baliknya.
- **Standarisasi Zero-Background & Zero-Scrim pada Footer (`no-closing-photo`):** Ketika klien tidak mengunggah foto penutup, seksi footer diwajibkan 100% transparan (`background: transparent; border-top: none;`) tanpa scrim layer `::before`. Hal ini menjamin kanvas warna dasar tema dan motif tekstur (tenun Bugis, floral, dsb.) mengalir menyatu hingga ujung bawah layar (*Infinite Seamless Flow*) tanpa terpotong oleh balok warna solid. Scrim overlay dan background image hanya aktif secara adaptif saat klien mengunggah foto penutup (`has-closing-photo`).
- **Perlindungan Dock Navigasi:** Teks dan konten penutup tetap aman terlindungi dari tumpang-tindih dock navigasi bawah berkat padding bawah internal bawaan footer sebesar `6.5rem` (104px).

### 14.6 - Sinkronisasi Audio Universal & Autoplay Gesture Engine

### 1. Kepatuhan Kebijakan Browser Modern (*Autoplay Policy*)
- Browser modern (Chrome, Safari, iOS WebKit, Firefox) secara ketat memblokir audio tanpa *user gesture* terpercaya.
- Tombol pembuka cover (`.btn-buka`, `.btn-buka-undangan`, `.cover-btn-open`, `#btnOpenInvitation`) difungsikan sebagai gerbang pemicu audio resmi sehingga audio berputar mulus tanpa pemblokiran browser.

### 2. Arsitektur Sinkronisasi Multi-Layer
- **Capture-Phase Delegation Listener:** Menangkap klik pada seluruh variasi tombol buka undangan di fase *capture* dokumen (`{ capture: true }`), menjamin eksekusi audio berada langsung dalam *call stack trusted user gesture*.
- **Pembungkusan `window.openInvitation()`:** Membungkus fungsi pembuka cover master tema untuk mengeksekusi `window.playAudio()` dan sinkronisasi kelas status pemutar (`.music-fab.playing`).
- **Jembatan ID Audio Dinamis (`luxAudioPlayer` / `bgAudio` / `weddingAudio`):** Resolusi dinamis elemen audio pada runtime tanpa ketergantungan urutan parsing DOM atau ID template legacy.
- **Fallback Interaksi Sekunder:** Listener sentuhan/klik satu-kali setelah cover terbuka memastikan audio segera mulai berputar jika tamu membuka undangan melalui tautan langsung tanpa cover.
- **Isolasi Mode Pratinjau:** Kartu katalog `/demo` (`mode=cover`) tetap dibisukan agar tidak bersuara bersamaan, sementara studio visual klien (`mode=edit`) dan tautan tamu publik bebas memutar audio secara penuh.

### 14.7 - Sinkronisasi Sakelar Seksi (Feature Toggles) & Auto-Sync Navigasi Dock

### 1. Sepuluh Sakelar Fitur Mandiri (`featureSettings`)
Seluruh sakelar seksi dikelola dalam JSON field `featureSettings` pada model `Invitation` dan dikompilasi secara on-the-fly oleh `lib/themeEngine.ts`:
1. `showStory`: Mengontrol seksi perjalanan cinta (`#story`).
2. `showGallery`: Mengontrol seksi galeri foto & video (`#moments`).
3. `showGift`: Mengontrol seksi tanda kasih, amplop digital & rekening bank (`#gift`).
4. `showDresscode`: Mengontrol panduan busana tamu (`#dresscode`).
5. `showLiveStream`: Mengontrol seksi siaran virtual / live wedding (`#live`).
6. `showFilter`: Mengontrol bingkai filter Instagram / wedding frame (`#frame`).
7. `showTurutMengundang`: Mengontrol seksi daftar keluarga besar (`#turut-mengundang`).
8. `showQrCheckin`: Mengontrol kartu akses masuk QR & tombol tiket modal (`#checkin`).
9. `showMusic`: Mengontrol pemutar audio pengiring (`#luxAudioPlayer`).
10. `showGuestMemories`: Mengontrol feed foto momen tamu interaktif (`#section-memories`).

### 2. Auto-Sync Navigasi Dock & Tombol Audio FAB (`syncActiveTogglesUI`)
- **Dock Link Auto-Pruning:** Saat seksi dinonaktifkan oleh user, elemen HTML seksi tersebut sepenuhnya ditiadakan dari DOM. Runtime script (`lib/renderTemplate.ts`) secara otomatis memindai tautan dock (`.bottom-dock a, .side-nav a`) dan menyembunyikan item navigasi (`display: none`) apabila elemen target berawalan `#id` tidak ditemukan pada dokumen.

### 3. Verifikasi Mandatori Seluruh Slot Unggahan Visual (Pre-Flight Gatekeeper)
- **Slot Wajib vs Opsional:** Hero Launchpad di `/dashboard/settings` mengevaluasi 12 komponen data secara sekuensial. Aturan media `coverVisuals` dan `couplePhotos` mewajibkan:
  1. `LANDING_COVER` (Sampul Pop-Up)
  2. `GROOM_PHOTO` (Foto Mempelai Pria)
  3. `BRIDE_PHOTO` (Foto Mempelai Wanita)
- `DESKTOP_SIDEBAR`, `GLOBAL_FIXED_BG`, dan `CLOSING_COVER` opsional (Studio Seksi 2 menyebutnya "Bila dikosongkan, tampilan memakai bawaan tema"): engine jatuh ke sampul klien atau `themeDefaultMedia`, tidak pernah ke foto `/demo/` (`lib/themeEngine.ts`). Sebelum 4 Nov 2026 ketiganya ikut diwajibkan sehingga klien tidak bisa terbit tanpa mengunggahnya.
- **Dynamic Missing Feedback:** Jika terdapat slot yang belum diunggah, pemindai otomatis berhenti sementara (*HALT_MANDATORY*) dan merinci secara spesifik nama slot yang belum lengkap sehingga klien dipandu langsung untuk melengkapinya di Edit Undangan.

### 14.8 - Standardisasi Dynamic Token Pasangan, Watermark Monogram, & Universal Wording

### 1. Token Monogram & Inisial Pasangan (`firstInitial`, `secondInitial`, `coupleMonogram`)
- Disuntikkan secara dinamis oleh `lib/themeEngine.ts` dan `lib/demoRegistry.ts`:
  - `{{firstInitial}}`: Inisial huruf kapital pertama dari mempelai pertama (`{{firstName}}`).
  - `{{secondInitial}}`: Inisial huruf kapital pertama dari mempelai kedua (`{{secondName}}`).
  - `{{coupleMonogram}}`: Kombinasi terformat `J & V`.
- Diaplikasikan pada elemen watermark desktop `.left-hero-crest` di sudut kiri atas layar untuk sentuhan visual editorial mewah layaknya majalah mode haute-couture.

### 2. Token Label Dinamis Seksi Profil (`#couple`)
- Menghilangkan duplikasi teks statis dan memastikan fleksibilitas Live Editor:
  - `{{coupleSectionEyebrow}}`: Label kecil atas (default: `"THE COUPLE"`).
  - `{{coupleSectionTitle}}`: Judul utama (default: `"Mempelai"`, mendukung live editor via `data-lux-field="customLabels.coupleTitle"`).
  - `{{coupleSectionSub}}`: Teks pengantar ramah dan universal (mendukung `data-lux-field="customLabels.coupleSub"`).
  - `{{firstRole}}` & `{{secondRole}}`: Label peran mempelai dinamis ("Groom" / "Bride") yang otomatis berotasi saat urutan mempelai (`displayOrder`) diubah.
  - `{{firstParentLabel}}` & `{{secondParentLabel}}`: Label silsilah keluarga ("Putra Dari" / "Putri Dari" atau kustom).

### 3. Netralitas Budaya & Wording Universal
- Seluruh template master dan data demo mengadopsi standar salam pernikahan universal elegan non-sektarian secara default:
  > *"Dengan penuh rasa syukur dan sukacita, kami mengundang Anda untuk merayakan persatuan cinta kami dalam ikatan suci pernikahan."*
- Penamaan sesi acara default diatur ke standar universal: `WEDDING CEREMONY` dan `DINNER RECEPTION`.

### 4. Arsitektur Pemisahan Orang Tua & Deteksi Otomatis Relasi (Zero-Dropdown)
- **Pemisahan Ayah & Ibu di `participantsJson`:**
  - `groom.father` & `groom.mother` (Ayah & Ibu Mempelai Pria)
  - `bride.father` & `bride.mother` (Ayah & Ibu Mempelai Wanita)
  - Kunci template tetap `groomFather`, `groomMother`, `brideFather`, `brideMother` (dirakit `composeWeddingData`).
- **Deteksi Relasi Otomatis (Zero-Hardcode & Zero-Dropdown):**
  - Groom secara otomatis mendapat awalan `"Putra dari"`.
  - Bride secara otomatis mendapat awalan `"Putri dari"`.
  - Mengeliminasi kebutuhan dropdown urutan anak ("anak ke-1", "anak bungsu", dsb) yang rentan typo dan memperlambat onboarding user.
- **Format Rendering Bersih & Anti-Orphan:**
  - `candani.html` dkk menyusunnya dalam struktur vertikal terorganisir:
    ```html
    <div class="couple-parents" data-lux-field="groomParents">
      <span class="parent-prefix">{{firstParentPrefix}}</span>
      <span class="parent-father">{{firstFather}}</span>
      <span class="parent-mother">{{firstMother}}</span>
    </div>
    ```
  - Menjamin nama orang tua dan gelar kehormatan tersusun murni dan natural secara vertikal tanpa simbol `&` liar di awal baris nama ibu (*zero awkward orphan symbols*).
- **Murni String Bebas & Otonomi Sapaan Klien (Pure Raw String Input):**
  - Sistem tidak menyisipkan atau memaksakan prefix sapaan seperti `"Bpk."` atau `"Ibu"` pada nama orang tua.
  - Klien memiliki kebebasan penuh menuliskan gelar akademik/adat, sapaan penghormatan, status almarhum/almarhumah (misal: `"Alm."`, `"Almh."`, `"†"`), atau nama langsung tanpa manipulasi otomatis string.
- **Kalimat orang tua:** `lib/themeEngine.ts` merakit `groomParents`/`brideParents` ("Putra dari ..."/"Putri dari ...") serta `firstParents`/`secondParents` dari nama ayah dan ibu. Kolom teks gabungan lama `groomParents`/`brideParents` dan pengurai string warisannya sudah dihapus (migrasi `20261010140000` menolak berjalan bila kolom itu masih berisi teks).

---

## 15. ORKESTRASI MULTI-PAYMENT GATEWAY & DYNAMIC FEE

**Files:** `lib/gateways/`, `lib/gatewayRegistry.ts`, `app/api/payments/checkout/route.ts`, `app/checkout/page.tsx`

Gateway pembayaran satu-satunya adalah Midtrans (Core API QRIS); Xendit dan setelan `active_payment_gateway` dihapus 20 Okt 2026.

### 15.1 — Registry Gateway
```
lib/gatewayRegistry.ts → lib/gateways/midtrans.ts (Core API QRIS / Snap UI)
```
Antarmuka `PaymentGateway` (`lib/gateways/types.ts`) dan kolom `orders.gatewayId` dipertahankan agar sesi gateway tetap tercatat per order. Gateway 1-arah (iPaymu, Duitku, Tripay) sudah lama dihapus karena tidak punya API pembatalan publik; pembatalan lokal meninggalkan QRIS tetap aktif dan memicu *ghost payment*. Midtrans dibatalkan lewat `/v2/{orderId}/cancel`.

### 15.2 — Kondisi Pembayaran & Sinkronisasi Gateway
Alur pembayaran memakai Midtrans Core API QRIS, didukung transfer bank manual:
1. **Registrasi Paket Awal (`orderType: NEW`) & Upgrade Tier (`orderType: UPGRADE`):**
   - Pembayaran aktivasi lisensi paket undangan (`TIER_1` / Serenade, `TIER_2` / Symphony, `TIER_3` / Eternity) atau kenaikan tier dengan nominal selisih harga dinamis dari `AdminSetting`.
   - Pada tier `TIER_3` (Eternity), fitur Custom Domain sudah **termasuk bebas biaya (gratis)** tanpa biaya integrasi tambahan.
   - Setelah pelunasan, tier diperbarui seketika dan klien diarahkan ke Studio/Dashboard (`/dashboard?msg=plan_upgraded`).
2. **Perpanjangan Galeri Tamu (`orderType: GALLERY_EXTENSION`):**
   - Menambahkan masa simpan foto tamu (+1 s.d. 12 bulan) ke `invitation.galleryExpiresAt` dan membuka kembali kunci unggah momen foto tamu (`memoriesUploadLocked: false`).
   - Dikelola dari kartu operasional galeri atau modal layanan tambahan di Dashboard klien, dialihkan ke `/checkout` atau kasir bundle, dan setelah lunas dialihkan ke `/dashboard?msg=gallery_extended`.
3. **Top-Up Kuota Foto Momen Tamu (`orderType: MEMORIES_TOPUP` / Bundle):**
   - Menambah plafon kuota foto candid tamu (kelipatan 100 foto) yang disimpan di `extraMemoriesQuota`.
4. **Fitur Custom Domain (Inklusif Bebas Biaya):**
   - Custom domain bukan merupakan add-on berbayar, melainkan fitur inklusif bawaan untuk paket yang memenuhi syarat (TIER_3). Klien dapat langsung mendaftarkan atau memutuskan domain mandiri melalui `/dashboard/settings` (`POST /api/client/custom-domain`) tanpa melalui kasir/order. Saklar master platform dikontrol admin via `custom_domain_enabled`.

### 15.2.1 — Transmisi Data Lengkap ke Payment Gateway (Rich Payload Delivery)
Setiap inisialisasi tagihan ke Midtrans mengirimkan informasi komprehensif untuk pelacakan keuangan, notifikasi multi-kanal, dan audit perbankan:
- **Profil Pembeli Lengkap (`customer_details` / `customer`):**
  - Nama depan (`first_name` / `given_names`) dan nama belakang (`last_name` / `surname`) yang diekstrak dari profil akun Google atau konfirmasi klien di `/checkout`.
  - Alamat email terverifikasi (`email`).
  - Nomor telepon seluler aktif klien (`phone` / `mobile_number` dari `user.phoneNumber`, diformat standar E.164/lokal).
  - Alamat penagihan & pengiriman digital (`billing_address`, `shipping_address`, dan `addresses` array): mencakup alamat surat-menyurat fisik jika tercantum pada undangan atau alamat layanan default berstandar ISO `IDN`.
- **Rincian Item Kontekstual & Branding (`item_details` / `items`):**
  - Mengirimkan deskripsi item yang presisi sesuai kondisi transaksi dengan atribut `brand`, `category`, dan `merchant_name` dinamis dari konfigurasi `AdminSetting`:
    - *Paket Undangan Digital - [Tier]* (Kategori: *Paket Undangan*)
    - *Upgrade: [Tier Asal] ke [Tier Tujuan]* (Kategori: *Upgrade Paket*)
    - *Perpanjangan Masa Aktif (+30 Hari)* (Kategori: *Add-on Masa Aktif*)
    - *Jasa Integrasi Domain: [Domain Kustom]* (Kategori: *Add-on Domain*)
  - Rincian biaya layanan gateway (`ADMIN_FEE`) terpisah dan transparan dengan jumlah matematis presisi (`gross_amount === sum(item.price * item.quantity)`).
- **Metadata Pelacakan Midtrans:**
  - `custom_field1` = Nomor Invoice resmi (`INV-LUX-...`).
  - `custom_field2` = Tipe Pesanan & Nama Lengkap (`orderType | customerFullName`).
  - `custom_field3` = Detail kontekstual transaksi (`Domain: ...`, `Upgrade: ...`, atau `Paket: ...`).

### 15.2.2 — Pembatalan Resmi Dua Arah (*Two-Way Cancellation Handshake*)
- Saat order dibuat, sistem menyimpan `gatewayId` dan `gatewayTxId` pada record `Order`.
- Jika klien membatalkan tagihan (`handleCancelOrder`), mengganti paket, atau waktu pembayaran kedaluwarsa, API memanggil `cancel()` Midtrans (`POST /v2/{orderId}/cancel`) sehingga transaksi di switch perbankan langsung void/hangus.
- **Proteksi Pembatalan Transaksi Terbayar:** Jika gateway melaporkan bahwa transaksi telah lunas (*settlement/paid*), API pembatalan menolak pembatalan untuk mencegah penimpaan status lunas.

### 15.3 — Perhitungan Biaya Layanan Dinamis (Zero Hardcode)
- **Penanggung Biaya (`payment_fee_payer`):**
  - `"BUYER"`: Biaya layanan ditambahkan ke total yang harus dibayar klien.
  - `"MERCHANT"`: Biaya layanan ditanggung oleh platform (klien hanya membayar harga paket).
- **Tarif Persentase (`payment_gateway_fee_percent`):**
  - Nilai desimal persentase (misal `0.7%`).
  - `appFee = feePayer === "BUYER" ? Math.round(subtotal * (feePercent / 100)) : 0`.
  - `totalAmount = subtotal + appFee`.
  - Perhitungan dilakukan pada tingkat checkout dengan idempotensi penuh agar reload halaman tidak melipatgandakan biaya.

### 15.4 — Batas Waktu Pembayaran Dinamis & Native In-App QRIS
- Durasi aktif sesi QRIS dibaca langsung dari `payment_expiry_minutes` (default: 60 menit) dan dikirimkan ke payload gateway.
- **Midtrans Native In-App QRIS & Smart Fallback:**
  - Integrasi Midtrans mengutamakan Core API (`POST /v2/charge` dengan `payment_type: "qris"` dan `item_details` lengkap) untuk menghasilkan string QRIS EMVCo langsung di antarmuka checkout tanpa membuang pembeli ke halaman eksternal Snap.
  - Jika charge Core API ditolak (mis. 402 "Payment channel is not activated"), `MidtransGateway` mencatat peringatan "Charge QRIS Core API gagal; beralih ke Snap" lalu membuat token Snap (`/snap/v1/transactions`) tanpa `enabled_payments`, sehingga halaman Snap menampilkan semua metode yang aktif di akun. Callback `finish` ke `/checkout/success?order=<id>`; charge maupun Snap mengirim `override_notification_urls` ke `/api/webhook/midtrans` (kecuali `APP_URL` localhost).
  - **Status produksi (diuji 5 Nov 2026 dari server luxvite.id):** semua jenis `/v2/charge` ditolak 402 (`qris` acquirer `gopay` dan `airpay shopee`, `gopay`, `bank_transfer` BNI, `echannel` Mandiri) walau halaman Payment Methods menandai metode itu aktif dan Access Key Core API berizin Write; token Snap berhasil (201). Support Midtrans mengonfirmasi penyebabnya: layanan Core API di akun produksi belum diaktifkan; aktivasi lewat formulir pengajuan Midtrans oleh Direktur/Owner setelah review akun selesai. Sampai itu, pembayaran produksi berjalan lewat Snap.
  - **Bukti jalur notifikasi produksi (5 Nov 2026):** transaksi Snap uji Rp10.000 (QRIS diterbitkan, tidak dibayar, lalu dibatalkan lewat `/v2/{id}/cancel`) menghasilkan notifikasi `pending` dan `cancel` yang lolos verifikasi signature (tercatat `received` di `webhook_logs`); `signature_key` dari API status Midtrans cocok dengan `midtrans_production_signature_key`, bukan dengan Server Key. Halaman Snap produksi hanya menawarkan GoPay QRIS dan QRIS; Snap yang dibatasi `enabled_payments: ["bni_va"]` menampilkan "No payment channels available", jadi VA belum aktif walau dashboard menandainya aktif.
  - Kredensial dibaca dari `midtrans_<mode>_server_key` / `midtrans_<mode>_client_key` (mode `sandbox`/`production`); kunci tunggal lama `midtrans_server_key`/`midtrans_client_key` dihapus 20 Okt 2026. Webhook tetap mengenali server key yang tertukar ke kolom client key (prefix `Mid-server-`/`SB-Mid-server-`). Sejak 4 Nov 2026 ada `midtrans_<mode>_signature_key` (Signature Secret Key, verifikasi notifikasi); Server Key hanya untuk panggilan API (bagian 27 butir 29).
- **Idempotency & Session Reuse Guard (`/api/payments/checkout`):**
  - Jika sebuah order berstatus `PENDING` telah memiliki sesi QRIS aktif yang belum kedaluwarsa pada gateway yang sama, API langsung mengembalikan sesi yang ada tanpa melakukan re-init atau memanggil API gateway berulang kali. Hal ini mencegah error duplikasi `order_id has already been taken`.
- **Tampilan fallback Snap (`app/payment/page.tsx`):**
  - Jika gateway mengembalikan `checkoutUrl`, kasir tidak berpindah otomatis; kartu "Selesaikan Pembayaran" menampilkan nominal dan tautan "Buka Halaman Pembayaran" (tab yang sama) ke halaman Snap.
  - Listener SSE tetap memantau order; bila koneksi realtime putus, tombol cek status memanggil `/api/client/orders/[id]/status`, yang mencocokkan status ke Midtrans (`verify`) selama sesi gateway belum kedaluwarsa.

### 15.5 — Kebijakan Tagihan Tunggal & Proteksi Tagihan Usang (Single State Architecture)
- **Satu Klien = Satu Tagihan Aktif per Tipe Layanan:**
  - Klien yang bolak-balik mengubah paket (`/packages`) sebelum pembayaran lunas tidak akan melipatgandakan baris transaksi di database.
  - Endpoint `POST /api/orders/create` secara otomatis mencari order berstatus `PENDING` (termasuk yang ditolak admin), lalu melakukan *reuse/update* pada baris yang sama.
- **Persistent URL State & QRIS Hydration Across Refreshes:**
  - Kasir checkout (`app/checkout/page.tsx`) selalu mengikat parameter `?order=${orderId}` pada browser URL via `window.history.replaceState`.
  - Seluruh order tersimpan permanen di PostgreSQL (`orders` table). Pada saat refresh halaman (F5), status order dan sesi gateway (`gatewayQrString`/`gatewayCheckoutUrl` dan `gatewaySessionExpiresAt`) dihidrasi kembali secara instan dari database tanpa kehilangan sesi QRIS atau mereset antarmuka kasir.
- **Onboarding Guard pada Halaman Pemilihan Paket (`/packages`):**
  - Halaman `/packages` (`app/packages/page.tsx`) memvalidasi status onboarding via `/api/client/onboarding-state`.
  - Jika klien memiliki tagihan aktif berstatus `PENDING`, akses ke `/packages` seketika dicegat dan dialihkan kembali ke kasir aktif (`/checkout?order=${orderId}`). Hal ini mencegah klien keluar jalur dan membatalkan pesanan gateway secara tidak sengaja.
- **Penyimpanan Murni Database Produksi:**
  - Seluruh pengguna, order, dan sesi gateway disimpan langsung ke dalam tabel database PostgreSQL produksi (`orders`, `users`, `invitations`) dengan indexing optimal, tanpa flag simulasi buatan.
  - Ringkasan pesanan (*summary*), nomor invoice, snapshot nominal, dan sesi gateway dibaca langsung dari database PostgreSQL, menjamin performa cepat dan konsistensi data 100%.
- **Ketepatan Single State Guard (`isUserPaid`):**
  - Evaluasi `isUserPaid` dikunci secara presisi **hanya untuk order pendaftaran awal (`NEW`)**.
  - Klien yang telah memiliki undangan lunas diizinkan secara bebas untuk memesan upgrade atau add-on (`UPGRADE`, `GALLERY_EXTENSION`, dan `MEMORIES_TOPUP`) tanpa terkunci atau terlempar ke form setup undangan.
- **Proteksi Tagihan Usang (*Superseded Order Guard*):**
  - Jika klien membuka tautan riwayat/bookmark invoice lama (`?order=OLD_ID`) padahal sudah memiliki tagihan baru dengan `orderType` yang sama:
    - API `GET /api/client/orders/[id]/status` mendeteksi `isSuperseded: true` dan menyertakan `activeOrderId`.
    - Kasir [`app/checkout/page.tsx`](../app/checkout/page.tsx) otomatis melakukan *instant redirection* ke tagihan aktif terbaru (`/checkout?order=NEW_ID`).
  - Endpoint `POST /api/client/orders/[id]/upload-proof` memblokir keras upaya pengunggahan bukti bayar pada order usang yang telah digantikan oleh order baru.

### 15.6 — Alur Transfer Bank Manual & Pengiriman Cloudflare R2
- **Zero Hardcoded Fallback:** Data rekening bank (`bank_name`, `bank_account_number`, `bank_account_holder`) 100% dinamis dari tabel `admin_settings`. Tidak ada nilai dummy/fallback palsu di input formulir.
- **Penyimpanan Gambar Berkecepatan Tinggi (Cloudflare R2 + Edge CDN):**
  - Struk bukti transfer dikompresi menjadi WebP tajam (1400px, 82%) dan disimpan privat lewat `uploadPrivateFile` (bukan bucket media publik); admin membukanya lewat tautan bertanda tangan 5 menit. Rincian di bagian 25.11 butir 38.
- **Verifikasi Manual Terpadu:**
  - Pengunggahan bukti transfer otomatis mencatat status order dan menunggu persetujuan admin.
  - Persetujuan admin di portal `/admin` seketika mengubah status menjadi `PAID` dan mengeksekusi `applyUpgradePlan` untuk mengaktifkan paket/add-on secara instan.

### 15.7 — Identitas Publik & Proteksi Hak Cipta Statis (Luxenary Public Identity Banner & DevTools Guard)
- **Banner ASCII & Lisensi Eksklusif:** Setiap dokumen publik (Root Layout [`app/layout.tsx`](../app/layout.tsx), 16 master template [`themes/`](../themes), serta seluruh kompilasi demo statis [`public/demo/`](../public/demo)) dilengkapi komentar lisensi resmi di baris pertama dokumen.
- **Isolasi Brand & Dynamic Domain Penuh (Zero-Hardcode Whitelabel):** Seluruh antarmuka publik, modul tamu (Guest Moments, Receptionist Scanner), layout metadata, gateway invoice, dan fitur paket tidak lagi menggunakan nilai hardcode. Nama platform dan domain aktif diselesaikan secara dinamis melalui `admin_settings.platform_name` dan environment `NEXT_PUBLIC_ROOT_DOMAIN` / request host. Penamaan paket antar-tier, subjudul section harga homepage (`pricing_subtitle`), dan butir-butir fitur (`features_tier1`, `features_tier2`, `features_tier3`) diresolusi dinamis dari database tanpa pembatasan regex statis, sehingga perubahan di panel admin `/admin` langsung tampil apa adanya secara instan.
- **Pipeline Kompilasi Otomatis:** Engine [`lib/renderTemplate.ts`](../lib/renderTemplate.ts) dan [`lib/staticPublisher.ts`](../lib/staticPublisher.ts) menjamin setiap undangan yang dibake saat publish (`public/published/ids/[id].html`) maupun diakses di subdomain/custom domain secara otomatis menyertakan banner identitas dan skrip proteksi konsol sebelum tag `</body>`.
- **Kartu Notifikasi Penolakan Menetap (*Persistent Rejection Card*):**
  - Jika admin menolak bukti pembayaran di portal `/admin`, order tetap `status: "PENDING"`, bukti lama dihapus (`proofImageUrl` kosong), dan alasan dicatat di `rejectReason` sehingga klien dapat mengunggah ulang. Enum `OrderStatus` hanya `PENDING`/`PAID`/`EXPIRED`; nilai `FAILED` dihapus oleh migrasi `20261006100000_drop_order_status_failed` (baris lama: ditolak admin → `PENDING` + alasan tanpa bukti, gagal gateway → `EXPIRED`).
  - Kasir klien menampilkan kartu peringatan merah permanen tepat di atas formulir unggah ulang yang menampilkan alasan penolakan dari admin secara dinamis dan tidak hilang saat halaman di-refresh.
- **Visibilitas Order Ditolak & Kedaluwarsa di Portal Admin:**
  - Order `EXPIRED` tampil di subtab **"Kedaluwarsa"** dan **"Semua Transaksi"** di `/admin`. Order yang ditolak admin berada di **"Menunggu Pembayaran"** (status `PENDING`) dengan penanda *"Alasan tercatat"* di kolom Aksi sampai klien mengunggah bukti baru.
  - Endpoint `GET /api/admin/overview` mengembalikan seluruh transaksi mutakhir (`recentOrders`), termasuk order yang ditolak, sehingga admin dapat melacak nominal dan alasan penolakan kapan saja.
- **Auto-Purge Obsolete Records & Storage Assets (Single State Architecture):**
  - Saat klien mengunggah bukti pembayaran baru (`upload-proof`), mengganti paket (`orders/create`), atau saat transaksi disetujui lunas (`PAID` via webhook gateway / approval admin), sistem otomatis memindai dan membersihkan seluruh order non-PAID usang milik klien tersebut (`PENDING`, `FAILED`, `EXPIRED`).
  - Seluruh file foto struk lama langsung dihapus permanen dari Cloudflare R2 bucket (`deleteFile`), menghemat biaya storage dan mencegah penumpukan file sampah.
  - Record order usang dimusnahkan dari database PostgreSQL sehingga portal admin selalu rapi dan setiap klien hanya memiliki tepat 1 transaksi tunggal.
  - **Single State Checkout Guard (`isUserPaid`):** Klien yang sudah lunas dicegat dari membuka kasir checkout paket baru dan seketika dialihkan ke Dashboard/Setup Undangan.
  - **Zero Visual Leak Dashboard Guard (`isAuthorized` State Gate):**
    - Layout dasbor klien (`app/(client)/dashboard/layout.tsx`) menerapkan *blocking gate state* (`isAuthorized`).
    - Sebelum API `onboarding-state` mengonfirmasi bahwa klien telah memiliki order lunas (`hasPaidOrder === true`), elemen `<header>` navigasi, menu, dan isi halaman tidak di-render ke DOM (hanya menampilkan preloader netral).
    - Jika klien belum lunas atau masih berstatus pending, sistem langsung mengalihkan rute ke kasir (`/checkout?order=...`) tanpa pernah menampilkan kilatan antarmuka dasbor (*Zero Visual Leak / Zero FOUC*).
    - Rute `/login` pada `proxy.ts` mengalihkan klien aktif ke `/onboarding` (bukan langsung ke `/dashboard`), sehingga status pesanan dievaluasi secara aman sebelum menyentuh dasbor.
  - **Inline Action Confirmation (Zero Mouse Travel & Anti-Native Alert):**
  - Tombol verifikasi persetujuan di portal `/admin` (baik di modal bukti transfer maupun tabel transaksi) menerapkan pola *In-Place Confirmation*.
  - Mengeliminasi popup kaku browser `window.confirm()` dan `alert()`. Tombol bertransisi halus di tempat menjadi `[Ya, Lunas]` dan `[Batal]` dengan proteksi auto-revert 5 detik jika tidak diklik, memangkas jarak gerak mouse dari ~800px menjadi 0px.

### 15.8 — Sinkronisasi Dinamis Tab Browser & Favicon (Zero Build-Time Hardcode)
- **Dynamic Metadata & Zero Caching SSR:**
  - Root layout (`app/layout.tsx`) dan Admin layout (`app/(admin)/layout.tsx`) menerapkan `export const dynamic = "force-dynamic"` dan `export const revalidate = 0`.
  - Fungsi `generateMetadata()` membaca nama platform real-time dari tabel database via `getPublicPlatformSettings()`. Mencegah build-time static HTML caching yang dapat membekukan judul tab ke nilai default saat aplikasi di-build.
- **Client-Side Document Title Reactivity & Eliminasi Flash Fallback Teks:**
  - Halaman interaktif (`app/(admin)/admin/page.tsx`, `app/(admin)/admin/login/page.tsx`, `app/(client)/dashboard/layout.tsx`, dan `app/login/page.tsx`) memiliki hook `useEffect` reaktif yang menyinkronkan `document.title` dengan nilai `platform_name` dari state/API settings secara langsung.
  - Saat nama platform diperbarui oleh administrator di menu Pengaturan, nama tab browser langsung terbarukan secara instan tanpa perlu memuat ulang seluruh halaman (*zero reload*).
  - **Zero Fallback Flash (`settingsLoaded` Guard):** Komponen `BrandLogo` dan header dashboard admin dibersihkan dari fallback teks seperti `"Platform Admin"`. Selama proses loading data awal (`!settingsLoaded || status === "loading"`), sistem menampilkan layar tunggu elegan (*loading state*), sehingga saat UI tampil, nama platform yang valid langsung tampil seketika tanpa ada kedipan pergantian nama sementara.

### 15.9 — Isolasi Aset Statis Middleware & Cloudflare Edge Caching
- **Eliminasi Cookie Injeksi pada Aset Media:**
  - Konfigurasi `matcher` pada `proxy.ts` secara eksplisit mengecualikan seluruh file media dan aset statis (`.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|ogg|wav|css|js|woff2?|ttf|map)$`).
  - Mencegah NextAuth menginjeksi header `Set-Cookie` (`__Host-authjs.csrf-token`) pada file gambar WebP/audio di `/demo/*`, `/assets/*`, dan `/public/*`.
  - Tanpa `Set-Cookie`, Cloudflare Edge secara otomatis meng-cache aset secara penuh (`cf-cache-status: HIT`), memangkas waktu muat gambar dari ~7 detik (akibat bottleneck stream auth Node.js) menjadi <20 milidetik via Anycast CDN terdekat.

### 15.10 — Arsitektur Dual Slot Kredensial & Mode Lingkungan Eksplisit Midtrans
- **Penyimpanan Dual Slot Terpisah (Independent Sandbox & Production Slots):**
  - Midtrans Gateway menerapkan pemisahan penyimpanan kredensial independen di database (`admin_settings`):
    - Slot Sandbox: `midtrans_sandbox_client_key` & `midtrans_sandbox_server_key`
    - Slot Produksi: `midtrans_production_client_key` & `midtrans_production_server_key`
  - Dilengkapi sinkronisasi otomatis ke key warisan (`midtrans_client_key`, `midtrans_server_key`) saat setting disimpan agar modul pihak ketiga/skrip tetap kompatibel.
- **Mode Lingkungan Eksplisit (Midtrans Deterministic Environment Control):**
  - Mode transaksi dikontrol via parameter `midtrans_environment` (`sandbox` atau `production`) di Admin Setting.
  - Menghilangkan ketergantungan rapuh pada deteksi string prefix (seperti `SB-` atau `Mid-`) karena Midtrans pada portal Sandbox terbarunya mengeluarkan key berawalan `Mid-server-...` tanpa `SB-`.
  - Jika mode `sandbox` aktif: gateway otomatis menggunakan kredensial slot Sandbox dan menembak ke server simulator Midtrans (`api.sandbox.midtrans.com` dan `app.sandbox.midtrans.com`).
  - Jika mode `production` aktif: gateway otomatis menggunakan kredensial slot Produksi dan menembak ke server live Midtrans (`api.midtrans.com` dan `app.midtrans.com`).
  - Dilengkapi tata letak form berurutan Client Key di atas dan Server Key di bawah (1:1 dengan dashboard Midtrans) serta *auto-swap guard* pencegah kunci tertukar.
- **Verifikasi Webhook Terpadu:**
  - Endpoint webhook (`/api/webhook/midtrans`) memverifikasi signature terhadap kunci penanda tangan kedua slot (Signature Secret Key, atau Server Key bila belum diisi; Sandbox maupun Produksi) sehingga pengujian simulasi dan transaksi nyata berjalan simultan tanpa kendala autentikasi. Karena kunci sandbox yang tersimpan ikut lolos validasi signature, event `settlement`/`capture` yang nominalnya cocok masih dikonfirmasi ke API status Midtrans pada lingkungan aktif (`MidtransGateway.verify`, timeout 8 detik) sebelum order dilunasi. API menjawab selain PAID atau tidak terjangkau: order tetap `PENDING`, webhook dijawab 503 (`status_unconfirmed` / `gateway_status_unavailable`) agar Midtrans mengirim ulang, dan baris `webhook_logs` tetap `received`.

### 15.11 — Rekonsiliasi Real-Time & Deteksi Host Dinamis
- **Deteksi Host & Protokol Dinamis (Zero Domain Hardcode):**
  - Sistem mendeteksi `appUrl` dan `rootDomain` secara dinamis dari request headers (`x-forwarded-host`, `host`, `x-forwarded-proto`) melalui modul terpadu `lib/serverDomainUtils.ts` (`getDynamicServerAppUrl()` dan `getDynamicServerRootDomain()`).
  - Digunakan secara menyeluruh di `app/layout.tsx` (Metadata & JSON-LD Schema.org), `app/sitemap.ts`, `app/robots.ts`, `app/terms/page.tsx`, `lib/settings.ts`, dan modul publishing, menjamin kompatibilitas native 100% otomatis di lingkungan pengembangan `localhost:3000`, IP lokal, tunnel, hingga production domain tanpa string hardcode.
  - Pada antarmuka klien browser, fungsi `getApexRootDomain()` (`lib/domainUtils.ts`) membaca `window.location.host` secara reaktif sehingga seluruh preview dan tautan subdomain (`*.localhost:3000` vs `*.luxvite.id`) tersaji akurat sesuai host aktif. Label alamat pada bingkai tablet kartu tema (`stp-tablet-url` di `/admin?tab=themes`, `/dashboard/setup`, `/dashboard/invitation/[id]`) memakai fungsi yang sama; sebelumnya tertanam `luxenary.id`.
- **Rekonsiliasi Status Real-Time:**
  - Endpoint `GET /api/client/orders/[id]/status` melakukan verifikasi langsung ke gateway vendor (`gw.verify()`) saat status order masih `PENDING`.
  - Memastikan pengujian pembayaran di lingkungan pengembangan lokal (`localhost`) yang tidak dapat menerima webhook internet langsung terdeteksi seketika saat tombol "Cek Status Pembayaran" diklik atau melalui polling SSE, mengubah status menjadi `PAID` dan mengarahkan klien ke setup undangan.

### 15.12 — Clean SaaS UI Standard & Eliminasi Total Dialog Native Browser (Zero window.alert / window.confirm)
- **Zero Native Browser Dialogs & In-Button Micro Feedback:**
  - Seluruh pemanggilan `window.alert()`, `window.confirm()`, dan `window.prompt()` telah dieliminasi 100% dari `app/` dan `components/` (diverifikasi grep: 0 sisa; sebelumnya masih 13 titik di admin, dashboard, guests, moments, settings, editor undangan, `GuestOpeningSetupModal`, dan `PrintableQRCardModal`).
  - **Komponen bersama `components/ui/Feedback.tsx`:** `FeedbackProvider` dipasang sekali di `lib/session.tsx` (di dalam layout root) dan diakses lewat hook `useFeedback()` yang menyediakan `notify(pesan, "success" | "error" | "info")` (toast, otomatis hilang 3,8 detik), `confirm({ title, message, confirmLabel, danger })` yang mengembalikan `Promise<boolean>`, dan `prompt({ title, initialValue, placeholder })` yang mengembalikan `Promise<string | null>`. Dialog memakai `role="alertdialog"`, menutup dengan Esc atau klik latar, mengembalikan fokus ke elemen sebelumnya, dan memakai z-index `100`. Hook di luar provider melempar error.
  - Digantikan dengan komponen dialog konfirmasi kustom modern berlatar belakang gelap transparan (*backdrop blur*), kartu bersudut membulat (*rounded-2xl*), ikon vektor SVG minimalis tanpa emoji OS kaku, serta feedback interaktif saat memproses.
  - **Prinsip Feedback Mandiri di Tombol (In-Button Feedback):** Aksi yang bersifat konfirmasi lokal atau salin tautan (misal "Salin Link", "Samakan Tema", simpan seksi) mempertahankan umpan balik langsung di dalam tombol itu sendiri (seperti label sementara *"✓ Tersalin!"*, *"✓ Tersimpan"*, atau indikator visual tersinkronisasi) tanpa memunculkan toast melayang yang berlebihan.
  - **Minimalist Floating Toast:** Floating toast (`fixed bottom-6 right-6 z-[80]`) dirancang ringkas (dot indicator 2px, backdrop-blur, tanpa dekorasi berlebihan) dan hanya dipicu untuk notifikasi sistem penting, error server/koneksi, atau konfirmasi tingkat halaman dengan timer auto-dismiss 4 detik.
- **Enhanced Multi-Layer Video Background Engine:**
  - `lib/renderTemplate.ts` kini mendukung injeksi video penuh `<video autoplay loop muted playsinline>` untuk seksi pembuka (`homePhotoUrl` → `.lux-home-video`) dan seksi penutup (`closingPhotoUrl` → `.lux-closing-video`), melengkapi slot latar sampul (`coverVideoHtml`), panel desktop split (`sidebarVideoHtml`), dan latar global (`fixedBgVideoHtml`).
  - Umpan balik RSVP dan formulir upload foto tamu pada tema undangan (`lib/themeEngine.ts`) kini menggunakan status box terintegrasi `#luxRsvpStatusBox` dan `#luxMemErrorBox` tanpa dialog popup browser.

### 15.13 — Unified Add-On & Upgrade Checkout Hub (Checkout Terpadu Multi-Layanan)
- **Konsep Arsitektur:**
  - Platform Luxenary menerapkan **2 Add-On Berbayar Murni**:
    1. **Perpanjangan Masa Simpan Galeri Tamu (`GALLERY_EXTENSION`):** Fleksibel per bulan (+1, +2, +3, +6, atau 12 bulan).
    2. **Top-Up Kuota Foto Momen Tamu (`MEMORIES_TOPUP`):** Penambahan plafon kapasitas foto candid tamu (kelipatan 100 foto).
  - *Catatan Penting Custom Domain:* Custom domain (`custom_domain`) merupakan **fitur bawaan paket inklusif** (khususnya tier Eternity) tanpa biaya jasa add-on terpisah.
  - Hub Checkout Terpadu memungkinkan klien menggabungkan upgrade tier paket akun (`UPGRADE`) bersama perpanjangan galeri dan top-up kuota foto ke dalam **1 invoice tunggal / 1 checkout terpadu**.
  - Mengeliminasi pembayaran berkali-kali, menghemat biaya admin/gateway bagi klien, dan menyederhanakan proses verifikasi transfer bank manual oleh Admin menjadi 1 kali klik persetujuan.
- **Skema Database & Snapshot Item Terstruktur:**
  - Kolom `itemsJson` (TEXT/JSON) pada tabel `orders` PostgreSQL menyimpan snapshot lengkap setiap item transaksi: tipe layanan (`type`: `UPGRADE`, `GALLERY_EXTENSION`, `MEMORIES_TOPUP`), label deskriptif (`label`), nominal satuan (`price`), target paket (`targetPlan`), jumlah bulan (`months`), jumlah hari (`days`), dan jumlah kuota foto (`photos`).
  - Nilai harga satuan ditarik secara dinamis dari `admin_settings` (`price_tier1`, `price_tier2`, `price_tier3`, `gallery_extension_price_per_month`, `addon_memories_topup_price`, `addon_memories_topup_photos`) tanpa nilai hardcode.
- **Eksekusi Pemenuhan Transaksi Atomik (`applyBundleFulfillment` di `lib/upgradeHelper.ts`):**
  - Seluruh pemenuhan multi-layanan dibungkus dalam transaksi atomik database (`prisma.$transaction`) dengan urutan eksekusi bergaransi:
    1. **Upgrade Tier:** Akun dan order registrasi induk dinaikkan terlebih dahulu ke tier target (Serenade ➔ Symphony/Eternity, atau Symphony ➔ Eternity).
    2. **Top-Up Kuota Foto:** Saldo kuota foto tambahan diakumulasikan ke kolom `invitations.extraMemoriesQuota` (increment atomik saat order lunas). Plafon total foto dihitung secara adaptif: Total Plafon Foto = Kuota Dasar Paket + extraMemoriesQuota.
    3. **Perpanjangan Galeri Pasca-Acara:** Saldo hari perpanjangan galeri diakumulasikan ke `invitation.featureSettings.extraGalleryDays`. Jika undangan masih dalam status draft / persiapan sebelum tanggal resepsi, saldo hari disimpan utuh dan tanggal kedaluwarsa galeri (`galleryExpiresAt`) dihitung dari tanggal resepsi acara terbaru (`getLatestEventDate(invitation.eventData)` + retensi dasar paket + `extraGalleryDays`), menjamin masa aktif tidak hangus sebelum pernikahan berlangsung.
- **Visibilitas Kasir & Portal Admin:**
  - Kasir pembayaran klien (`/payment?order=...`) secara cerdas mendeteksi `order.itemsJson` dan merender tabel rincian transaksi terpadu berpalet *Dark Luxury* yang transparan sebelum instruksi QRIS/Transfer Bank.
  - Tab Transaksi Admin (`components/admin/AdminOrdersTab.tsx`) menampilkan badge `Tagihan Terpadu ({count} Item)` pada kolom item, serta menyediakan rincian komprehensif pada modal inspeksi bukti bayar dan ekspor streaming CSV.
  - Kartu Pengaturan Layanan Tambahan di Portal Admin difokuskan murni pada 2 Add-On: Tarif Perpanjangan Galeri Bulanan dan Top-Up Kuota Foto Tamu.

---

## 16. SISTEM NOTIFIKASI EMAIL & FAKTUR TRANSAKSI

**File:** `lib/mailer.ts`

Sistem menggunakan library **Nodemailer** yang dikonfigurasi secara dinamis melalui nilai di tabel `admin_settings`.

### 16.1 — Kredensial SMTP Dinamis
Sistem membaca konfigurasi server email secara real-time:
- `smtp_host`, `smtp_port` (default 587 / SSL 465), `smtp_user`, `smtp_password`
- `smtp_from_email`, `smtp_from_name`
- **Graceful Non-Blocking Fallback:** Jika SMTP belum diisi oleh Admin, sistem mencatat pesan log aman dan proses aktivasi order/webhook tetap berjalan sukses 100% tanpa error fatal.

### 16.2 — Sistem Template Email Editorial Mewah (Warm White Cream & Royal Amber Gold)
- **Palet Editorial Warm White Cream:** Menggunakan kanvas krem hangat (`#F7F5F0`), kartu putih bersih (`#FFFFFF`), border halus (`#EAE4D9`), tipografi elegan, dan aksen emas bangsawan (`#B45309`, `#C9A227`). Menghilangkan mode gelap gulita agar email tampil lebih ramah, hangat, dan konsisten di berbagai email client (Gmail, Apple Mail, Outlook).
- **Modul Murni (`lib/email-templates.ts`):** Terisolasi penuh dari dependensi Node.js / `nodemailer`, sehingga aman diimpor di Client Component (Galeri Pratinjau), API Route, maupun Server Mailer.
- **Katalog 7 Varian Lengkap (`EMAIL_TEMPLATE_CATALOG`):**
  1. `PAID_INVITATION`: Kuitansi lunas resmi aktivasi paket undangan digital.
  2. `UNPAID_INVOICE`: Faktur tagihan baru menunggu pembayaran via QRIS / Payment Gateway.
  3. `PAID_EXTENSION`: Kuitansi konfirmasi perpanjangan retensi penyimpanan galeri tamu (+30 hari).
  4. `QUOTA_50`: Peringatan santun kuota roll kamera tamu terisi 50%.
  5. `QUOTA_100`: Peringatan kritis kuota roll kamera tamu 100% penuh.
  6. `RETENTION_EXPIRY_WARNING`: Peringatan penting bagi mempelai saat masa simpan foto roll tamu tersisa 3 hari (H-3) sebelum diarsipkan dan dibersihkan dari cloud storage, dilengkapi tautan langsung download ZIP dan perpanjang masa simpan (+30 hari).
  7. `SMTP_DIAGNOSTIC`: Hasil uji coba koneksi handshake server SMTP admin.
- **Halaman Galeri & Pratinjau Interaktif (`/admin/emails`):**
  - Switcher 7 template dengan filter kategori (Transaksi, Peringatan, Sistem).
  - Tampilan responsif ganda: Desktop (640px) vs Mobile (375px) via iframe terisolasi (`srcDoc`).
  - Pengujian live (*Live Test Send*) ke email administrator via endpoint `POST /api/admin/emails/preview-send`.
  - Penampil kode sumber HTML mentah dan tombol salin clipboard.
- **Otomatisasi Cron Cleanup (`app/api/cron/cleanup/route.ts`):** Peringatan retensi dikirimkan secara otomatis pada jadwal cron harian bagi undangan pasca-acara yang mendekati tenggat (H-3) dengan tracking idempoten via `featureSettings.retentionWarningSentAt`.
- **Standar RFC 2046 `multipart/alternative` & Anti-Spam Deliverability:** Seluruh builder email menyertakan versi HTML mewah dan versi teks polos (`text`), dikirimkan bersamaan via `transporter.sendMail()`. Subjek email menggunakan format editorial resmi tanpa kata kunci pemicu filter spam seperti kurung siku kapital (`[TAGIHAN]`, `[LUNAS]`, `[PENTING]`, `[LIVE TEST]`), memaksimalkan deliverability langsung ke kotak masuk utama (Inbox).
- Bebas dari emoji default OS untuk menjaga citra SaaS profesional.
- Pengiriman email invoice dijalankan secara asynchronous non-blocking di dalam `applyUpgradePlan` setelah status order berubah menjadi `PAID`.

### 16.3 — Arsitektur Favicon & SEO Standar Google Search Central
Untuk memenuhi spesifikasi Google Search agar logo/favicon muncul pada SERP:
- **URL Favicon Statis & Stabil:** Menghapuskan seluruh query timestamp acak (`?t=Date.now()`) pada `app/layout.tsx` agar bot perayap Google Favicon dapat melakukan caching canonical yang stabil.
- **Standar Ukuran Kelipatan 48px:** Menyediakan aset favicon dalam kelipatan 48 piksel (`48x48`, `96x96`, `192x192`, `512x512`) serta Apple Touch Icon (`180x180`).
- **Integrasi App Router & Web App Manifest:** Ikon dideklarasikan lewat `icons` di `app/layout.tsx` dan multi-size di `app/manifest.ts` (berkas `app/icon.png`/`app/apple-icon.png` dihapus 21 Okt 2026 karena berkas konvensi mengalahkan `generateMetadata`), serta perizinan akses bot di `app/robots.ts`.
- **Otomatisasi Upload Brand di Admin Setting (`/api/admin/upload-brand`):** Saat Admin mengunggah 1 master file favicon persegi di Portal Pengaturan, engine Sharp secara instan men-generate seluruh paket variasi Google Search (`favicon.png`, `48x48`, `96x96`, `192x192`, `512x512`, `apple-touch-icon.png`) ke `public/uploads/brand/` (di luar git); logo ke `public/uploads/brand/logo.webp`. Rute `app/brand/[file]/route.ts` menyajikan berkas unggahan atau, bila belum ada, bawaan git `public/assets/brand/` (`Cache-Control: public, no-cache` + ETag). `public/favicon.ico` tetap bawaan git.

---

## 17. ARSITEKTUR INFRASTRUKTUR & DEPLOYMENT (VPS)

**File:** `deploy.sh`, `ecosystem.config.js`

Sistem Luxenary Invite dirancang sebagai aplikasi *self-hosted* yang berjalan pada mesin Virtual Private Server (VPS) Ubuntu/Linux mandiri.

### 17.1 — PM2 Daemon & Deployment Engine
- **Skrip Deployment Otomatis:** `deploy.sh` menangani pembersihan drift `package-lock.json` lintas arsitektur, pembaruan repositori git (`origin main`) dengan abort protection, penyiapan direktori runtime (`logs`, `public/uploads`, `data/drafts`), inisialisasi kunci rahasia (*secret generator*), sinkronisasi Prisma, *build* Next.js (dengan alokasi 2GB RAM), proses *restart* peladen PM2 zero-downtime, persistensi konfigurasi `pm2 save`, serta health-check verifikasi port 3001.
- **Manajemen Proses:** Node.js (Next.js) dijalankan menggunakan PM2 di belakang layar pada port internal (`localhost:3001`). Tanpa `NODE_BIN_DIR` di `.env` memakai mode `cluster` multi-core di Node sistem; dengan `NODE_BIN_DIR` (produksi saat ini) memakai mode `fork` 1 instance di Node khusus aplikasi, karena PM2 cluster mengabaikan `interpreter` (worker di-fork dari daemon PM2 dan memakai Node milik daemon).

### 17.2 — Caddy Server & Otomatisasi SSL SaaS (On-Demand TLS)
Untuk menangani arsitektur Multi-Tenant Custom Domain, sistem NGINX tradisional digantikan secara total oleh **Caddy Server**.

- **Keamanan Cloudflare Strict:** Caddy bertindak sebagai pintu gerbang (*reverse proxy*) yang mewajibkan lalu lintas melalui port 443 (HTTPS). Cloudflare utama aplikasi menggunakan mode **Full (Strict)**.
- **On-Demand TLS (Autopilot SSL):** Caddy menghilangkan kebutuhan menerbitkan sertifikat Let's Encrypt secara manual untuk domain klien.
  Saat pengunjung mengakses domain baru (misal `arman.com`), Caddy akan memvalidasinya dengan menembak API internal `GET /api/public/resolve-custom-domain`. Jika API merespon bahwa domain tersebut sah, Caddy dalam hitungan detik akan meng- *generate* SSL Let's Encrypt secara mandiri.
- **Konfigurasi Fundamental (Caddyfile):**
  ```caddyfile
  # 1. Mencegah akses langsung ke CNAME Target (Anti-Kloning Web)
  cname.domain-utama.id {
      redir https://domain-utama.id 301
  }
  
  # 2. Otomatisasi SSL untuk Ribuan Custom Domain
  {
      on_demand_tls {
          ask http://127.0.0.1:3001/api/public/resolve-custom-domain
      }
  }
  
  https:// {
      tls {
          on_demand
      }
      reverse_proxy 127.0.0.1:3001
  }
  ```
- **Kelebihan Caddy vs NGINX dalam SaaS:** Meringankan beban operasional Admin (Zero-Touch Provisioning), kode *proxy* jauh lebih pendek (5 baris vs 100 baris NGINX), serta menghapuskan risiko sertifikat SSL kadaluarsa.

### 17.3 — Konfigurasi DNS Multi-Tenant Dinamis & Tab Admin "Setup & Integrasi"
Untuk mengeliminasi seluruh string konfigurasi *hardcoded* dan mematuhi spesifikasi DNS registrar global (RFC 1912):

1. **Tab Terdedikasi `Setup & Integrasi` di Admin:**
   - Memisahkan urusan infrastruktur teknis dari tab `Platform` (branding & marketing).
   - Mengelola **Integrasi Domain & DNS Server**, **Server Email (SMTP)**, **Batas Upload Media & Galeri** (Video Studio Klien hingga 100 MB via FFmpeg auto-compression, Foto Studio Klien, dan Foto Galeri Tamu Memories), dan **Siklus Hidup Subdomain & Retensi**.
2. **IP Publik VPS & CNAME Target Dinamis:**
   - `server_public_ip`: Disimpan di database `AdminSetting` dan dapat dideteksi secara otomatis real-time melalui endpoint `GET /api/admin/server-ip` (fallback multi-upstream ipify, icanhazip) dengan validasi IPv4 ketat.
   - `cname_target`: Hostname CNAME target perantara (misal: `cname.domain-anda.id`), dengan tombol *preset auto-fill* cepat dari hostname browser aktif.
3. **Standar Setup DNS Klien (2 Baris Bebas Ambiguitas):**
   - **Record A (Wajib untuk Root Apex `@`):** Mengarah ke `server_public_ip` (IP Publik VPS). Karena standar RFC 1912 dan registrar domain melarang CNAME pada apex root `@`.
   - **Record CNAME (Untuk Subdomain `www`):** Mengarah ke `cname_target`.
   - Dilengkapi tombol 1-klik salin (`handleCopyDns`) dan live preview simulasi di dashboard admin agar admin dapat memverifikasi persis apa yang dilihat oleh klien.

### 17.4 — Arsitektur Theme Demo Studio: Video MP4 Loop, Audio BGM, & Content-Driven Rendering
Untuk memastikan showroom demo tema publik (`/demo/[themeId]`) tampil memukau dan realistis bagi calon klien:

1. **Dukungan Video MP4 Loop (Cover, Hero/Sidebar, & Background):**
   - Slot `cover`, `hero`, dan `background` di Demo Studio mendukung upload file foto (`.webp`, `.jpg`, `.png`) maupun file video ambient (`.mp4`, `.webm`).
   - Endpoint `POST /api/admin/themes/[id]/demo-asset` mendeteksi MIME type `video/*` atau ekstensi file video, menyimpan file dengan ekstensi aslinya, serta secara otomatis membersihkan file format berlawanan (misal menghapus `.webp` lama saat `.mp4` diunggah agar tidak terjadi tumpang tindih aset).
   - Mesin render (`lib/renderTemplate.ts`) secara otomatis membaca ekstensi `.mp4` dan menginjeksi elemen video HTML5 (`<video autoplay loop muted playsinline>`) dengan overlay gradasi elegan.
2. **Audio BGM Demo Showroom & Sinkronisasi Universal:**
   - Tab 1 ("Aset Visual & Audio") dilengkapi kontrol pemutar dan upload lagu latar (`music.mp3` / `music.ogg`).
   - Lagu tersimpan di `/demo/[themeId]/music.mp3` dan tersinkronisasi otomatis dengan tombol *"Buka Undangan"* di seluruh demo tema via `UNIFIED_CLIENT_RUNTIME_SCRIPT`.
3. **Prinsip Content-Driven Rendering (Zero-Toggle Philosophy):**
   - Meniadakan saklar on/off manual dan form kustomisasi label yang membebani Admin.
   - Penampilan seksi diatur sepenuhnya oleh keberadaan data (*content-driven*): jika data (kisah cinta, rekening hadiah, kutipan) terisi maka seksi otomatis tampil; jika kosong maka seksi otomatis off.
   - Label teks tombol dan cover tetap menggunakan standar baku bawaan sistem (`customLabels.openBtn = "Buka Undangan"`).
4. **Full Caching Strategy (Browser & Cloudflare Edge CDN):**
   - Konfigurasi `next.config.ts` menetapkan `Cache-Control` eksplisit:
     - `/`: tanpa aturan khusus. Layout root (`app/layout.tsx`, `force-dynamic` + `revalidate = 0`) membuat beranda dirender per permintaan dengan `private, no-cache, no-store` bawaan Next, sehingga harga paket dari pengaturan admin langsung tampil.
     - `/music/:path*`: `public, max-age=31536000, immutable` (Cache permanen 1 tahun di browser dan CDN karena aset musik bawaan tidak pernah berubah).
     - `/demo/:path*`: `public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800` (1 hari di browser, 7 hari di Edge Cloudflare CDN dengan background revalidation).
     - `/css/:path*`: `public, max-age=604800, stale-while-revalidate=86400` (Cache 7 hari untuk modul CSS sistem dengan background revalidasi).
     - `/assets/homepage/:path*`: `no-cache, must-revalidate` (Browser selalu revalidasi ke server via ETag sehingga aset hero/mockup homepage yang diperbarui langsung tersaji seketika tanpa terhalang cache statis).
     - `/assets/:path*`: `public, max-age=604800, stale-while-revalidate=86400` (Cache 7 hari untuk aset statis sistem seperti logo brand, favicon, dan icon vektor).
     - `/uploads/:path*`: `public, max-age=86400, stale-while-revalidate=86400` (Cache 1 hari untuk media draft dengan background revalidasi dan clean overwrite).
     - File baru yang diunggah dari Demo Studio maupun Client Dashboard disematkan query buster timestamp (`?t=...`) sehingga pembaruan aset tetap tampil seketika.
5. **Showroom Color Palette Selector & Per-Theme Default Palette:**
   - Tab Aset Visual & Audio di Demo Studio dilengkapi pemilih 6 palet warna resmi (`champagne`, `emerald`, `burgundy`, `sage`, `terracotta`, `monochrome`).
   - Admin dapat menetapkan palet resmi showroom per tema (misal Badrika $\rightarrow$ `emerald`, Candani $\rightarrow$ `terracotta`, Ameera $\rightarrow$ `burgundy`, Chronicle $\rightarrow$ `monochrome`).
   - Mesin kompilasi (`lib/demoPublisher.ts` & `lib/demoRegistry.ts`) mengevaluasi `defaultPalette` dinamis dan mengompilasi halaman statis `/demo/[theme]` dengan token warna yang presisi.
6. **Desktop Split Invitation Background Isolation (`.fixed-bg-layer`):**
   - Tema berformat split-desktop (seperti Badrika, Chronicle, Kalandra, Aurelia, Artisan, Lumina, Solaria) menggunakan elemen latar belakang terisolasi `.fixed-bg-layer` yang di-lock pada `width: 460px; left: calc(100% - 460px);`.
   - Menggantikan penempatan background langsung di elemen `body` (100vw) yang rawan tersembunyi di balik sidebar kiri desktop, serta menerapkan scrim overlay bertingkat semi-transparan (`color-mix` transparan 60%–80%) sehingga tekstur foto/kain adat terlihat hidup dengan kontras teks yang tetap maksimal.
7. **Snapshot Visual Katalog `/demo` — Unified Dual-Device Showcase (Tablet & Mobile):**
   - Halaman katalog showroom publik (`/demo`) menggunakan mockup simultan dual-device (tablet landscape 16:9 / 4:3 di belakang dan smartphone portrait 9:19.5 di depan dengan dynamic island) yang elegan tanpa lag dan tanpa beban multi-iframe.
   - **Zero Hardcode Domain (`siteHost`):** Address bar pada mockup tablet mendeteksi nama host secara dinamis di sisi klien melalui `window.location.hostname` (bebas dari hardcode domain statis).
   - **Precision Scoped Overlay:** Efek *hover overlay* aksi ("Lihat Demo") terkungkung secara presisi di dalam batas fisik layar tablet (`overflow: hidden`), mengeliminasi artefak kotak gelap yang meluap ke luar frame scene.
   - **Pure Editorial Grid:** Menghilangkan border kartu kaku yang redundan dan teks status dekoratif yang tidak perlu, menyajikan katalog dengan nuansa editorial majalah kelas atas.
8. **Dynamic Asset Route Handler & RFC 9111 ETag Revalidation (`/demo/[theme]/[file]`):**
   - Mengatasi limitasi bawaan Next.js Standalone / Production yang hanya melayani file statis di `public/` saat proses build-time.
   - Route handler `app/demo/[theme]/[file]/route.ts` membaca langsung file runtime (`thumbnail_mobile.webp`, `thumbnail_desktop.webp`, lagu, dan aset visual lainnya) dari disk `public/demo/[theme]/[file]`.
   - Dilengkapi proteksi anti-cache 404 (`Cache-Control: no-store, no-cache, must-revalidate, max-age=0`) agar CDN Cloudflare dan browser tidak mengunci status 404 saat file baru belum diunggah.
   - **Modern ETag Revalidation & Edge CDN Acceleration:** Menggunakan header `Cache-Control: public, max-age=0, s-maxage=604800, must-revalidate` disertai ETag berbasis ukuran dan waktu modifikasi file (`stat.mtimeMs`). Browser klien selalu melakukan revalidasi kondisional (`If-None-Match: ETag`), sementara Cloudflare Edge CDN meng-cache aset selama 7 hari (`s-maxage`). Setiap kali admin memperbarui media atau melakukan Purge Cache Cloudflare, seluruh browser pengunjung langsung menyajikan aset terbaru seketika tanpa tertahan di disk cache lokal dan tanpa memerlukan query string cache-buster redundan (`?v=`).
   - **Unified ISR & Edge Invalidation:** Endpoint Demo Studio (`/api/admin/themes/[id]/demo-asset` dan `demo-data`) merevalidasi cache halaman utama (`/`), katalog (`/demo`), rute demo (`/demo/[id]`), dan API tema secara atomik sekaligus memicu Cloudflare Cache Purge.
9. **Universal Preloader Monogram-Only Splash & Landing Footer 2-Tier:**
   - **Monogram-Only Preloader:** Preloader universal (`lib/renderTemplate.ts` dan 15 tema demo statis) mengeliminasi elemen nama lengkap panjang (`.lux-preloader-names`) yang rawan *line-wrapping* canggung, beralih murni ke inisial monogram serif elegan dengan margin vertikal proporsional (24px) di atas garis shimmer emas.
   - **2-Tier Landing Footer:** Struktur footer landing page ditata ulang secara semantik menjadi dua baris terpisah: baris atas untuk identitas brand dan navigasi utama, baris bawah untuk tautan legalitas (Syarat, Kebijakan, Pengembalian) dan hak cipta.
10. **Arsitektur Cache Demo Statis Bebas Konflik Git (Untracked Runtime Cache):**
    - Berkas kompilasi demo `public/demo/*/index.html` diklasifikasikan secara tegas sebagai *generated runtime artifact* dan dikecualikan dari pelacakan Git (`.gitignore`). Git hanya melacak aset mentah gambar/audio (`.webp`, `.mp4`) dan master template (`themes/**/*.html`).
    - Skrip deployment otomatis (`deploy.sh`) menyertakan langkah pra-kompilasi mandiri via `compileAllStaticDemos()` pasca sinkronisasi skema database Prisma, membaca konfigurasi aktual dari database PostgreSQL server target.
    - Pada rute publik `/demo/[theme]`, sistem didukung logika *on-the-fly compilation* otomatis jika berkas cache fisik belum ada di disk, menjamin zero-downtime dan mengeliminasi 100% potensi konflik merge Git di server VPS.

### 17.5 — Penghapusan Aset Bersih & Fallback Kanvas Transparan di Demo Studio
1. **Pembersihan Fisik & Basis Data Terpadu:**
   - Endpoint `DELETE /api/admin/themes/[id]/demo-asset?slot=[slot]` memverifikasi sesi admin, menghapus file unggahan di `public/uploads/demo/[themeId]/` (foto bawaan git di `public/demo/[themeId]/` tidak disentuh sejak 21 Okt 2026) untuk seluruh variasi format (`.webp`, `.jpg`, `.png`, `.mp4`, `.mp3`, dll.), dan memperbarui data JSON di `adminSetting.theme_demo_[themeId]` dengan string kosong `""`.
   - Mengompilasi ulang file statis `index.html` dan merevalidasi cache Next.js (`/demo`, `/demo/[themeId]`, `/api/public/themes`).
2. **Staged Deletion & Restorasi di UI Admin:**
   - Menyediakan tombol *Hapus* dan *Pulihkan* (undo) pada setiap slot foto sampul, 8 galeri showroom, dan 4 kenangan tamu.
   - Status draft penghapusan ditandai dengan badge tegas *"✕ Dikosongkan"* dan placeholder netral.
3. **Graceful Zero-Asset Handling:**
   - Resolusi template di `lib/demoRegistry.ts` membedakan antara field yang sengaja dikosongkan (`""`) versus field yang belum didefinisikan (`undefined`), sehingga foto default tidak dipaksakan muncul kembali saat admin sengaja mengosongkannya.
   - Dilengkapi aturan CSS global di `public/css/modules.css`: `img[src=""], img:not([src]) { display: none !important; }`.

### 17.7 — Ekosistem Demo Publik Mandiri Fitur Hari-H (Day-of-Event Tech Demo)

Untuk memberikan pengalaman interaktif penuh bagi calon klien sebelum memesan paket, platform menghadirkan rute demo mandiri non-rute tema (*zero-database client demo*):
1. **Dual-Tab Hub di `/demo`:**
   - Menyediakan dua tab utama di bagian atas katalog showroom: *"Koleksi Desain Tema"* (menampilkan 15 desain undangan visual) dan *"Sistem & Fitur Acara"* (menampilkan kartu modul teknologi operasional Hari-H).
2. **Demo Sistem Resepsionis & QR Scanner (`/demo/receptionist`):**
   - Beroperasi 100% di memori browser tanpa mutasi basis data.
   - Dilengkapi **Generator Tiket QR Kustom** (input nama tamu, kategori VIP/Keluarga/Reguler, alokasi pax, dan nomor meja) dengan fitur unduh gambar QR PNG dan preview fullscreen untuk pengujian kamera.
   - Mode Scanner Kamera Live berbasis `html5-qrcode` dengan deteksi multi-kamera (laptop & tablet), laser viewfinder, feedback audio *beep chime* via Web Audio API, serta tombol *Simulasi Scan Cepat 1-Klik*.
   - Dilengkapi proteksi anti-double scan, daftar kehadiran tamu real-time, dan simulasi kunci layar PIN panitia (PIN Demo: `1234`).
3. **Demo Guest Moment Camera (`/demo/sharemoment`):**
   - Portal kamera mandiri bagi tamu untuk mengambil foto selfie/candid dan mengirimkan doa restu dari smartphone tanpa instalasi aplikasi.
   - Menampilkan tahapan simulasi upload realistis (kompresi gambar, enkripsi stempel waktu, dan konfirmasi sukses) tanpa menyimpan file ke storage cloud/disk.
   - Hasil simulasi disimpan pada `sessionStorage` peramban (`demo_guest_moments`) dan otomatis terpampang di posisi teratas pada galeri kenangan tamu.
4. **Demo Galeri Kenangan Tamu Live Feed (`/demo/memories`):**
   - Menampilkan feed kumpulan foto kenangan tamu berformat **Fluid Full-Width Masonry Grid** (`max-w-[1920px]` dengan rentang responsif 2 kolom di mobile hingga 7 kolom di layar monitor lebar), mengeliminasi margin kosong raksasa dan menyajikan rasio kartu yang proporsional dan elegan.
   - Dilengkapi **Instagram Story Highlights Rail** (`Sorotan Cerita Tamu`) di bagian atas feed dengan avatar lingkaran beraksen gradasi emas yang dapat digulir horizontal, identik dengan fitur pada sistem live (`/s/[subdomain]/memories`).
   - Dilengkapi modal perbesar foto resolusi penuh berfitur **Clean Lightbox Navigation** tanpa ikon panah mengambang:
     - *Desktop:* Navigasi tombol keyboard (Panah Kanan `ArrowRight` untuk next, Panah Kiri `ArrowLeft` untuk prev, `Escape` untuk tutup).
     - *Mobile:* Gesture sentuh jari (*touch swipe left* untuk next, *touch swipe right* untuk prev).
     - Menjaga estetika foto tetap 100% bersih, rapi, dan elegan dengan counter halus (`1 / 16`).
   - Berlaku seragam pada **Demo Memories** (`/demo/memories`) dan **Live Memories** (`/[slug]/memories` & `/s/[subdomain]/memories`) dengan layout fluid edge-to-edge `max-w-[1920px]` (2 hingga 7 kolom), klik instan reload pada toast momen baru, serta pemancaran event real-time `sseEmitter.emit("new_memory", memory)` pada endpoint upload publik.
   - Dilengkapi tombol *Simulasi Unduh Arsip ZIP* untuk mendemonstrasikan kemudahan pengantin menyimpan seluruh kenangan acara.

### 17.8 — Isolasi Transaksi & Order-Level Payment Method Lock
1. **Pemisahan Daur Hidup Transaksi:**
   - Transaksi di tabel `orders` menyimpan data metode (`GATEWAY` vs `MANUAL_TRANSFER`), sesi gateway (`gatewayQrString`/`gatewayCheckoutUrl`/`gatewaySessionExpiresAt`), dan `proofImageUrl` secara mandiri.
   - Perubahan toggle global `payment_mode` oleh admin di menu Pengaturan hanya mengubah baris setting platform, tidak mengubah status maupun riwayat order yang sedang berjalan.
2. **Order-Level Lock di Halaman Checkout (`/checkout`):**
   - Halaman checkout mengunci mode tampilan secara presisi: jika pesanan memiliki `paymentMethod === "MANUAL_TRANSFER"` atau sudah ada `proofImageUrl`, tampilan klien dikunci ke mode `MANUAL` (menampilkan status *"Menunggu Verifikasi Admin"* dan struk pembayaran).
   - Menjamin bahwa klien yang sudah transfer manual tidak akan pernah terganggu atau tertutup oleh tampilan QRIS gateway meskipun Admin mengubah toggle global di tengah jalan.

### 17.9 — Arsitektur Theme-Specific Blueprint, Theme-Locked Standalone Palette & Dynamic Custom Labels
1. **Registri Kamus Budaya & Narasi Bawaan (`lib/themeDefaults.ts`):**
   - Mendefinisikan cetak biru teks narasi spesifik untuk seluruh 39 tema fisik master lintas 6 jenis acara resmi (`EventType`):
     - **Wedding — Tradisional (15 Tema):** Sentuhan bahasa adat & doa kedaerahan (Jawa Keraton Dillalucky, Keraton Prameswari, La Galigo, Toraja, Rantepao, Makale, Bugis, Makassar, Bone, Wajo, Soppeng, Gowa, Maros, Takalar, Bulukumba).
     - **Wedding — Modern Editorial & Floral (12 Tema):** Narasi puitis editorial majalah & estetika modern floral kontemporer (Ameera, Chronicle, Lumina, Papercut, Solaria, Wave, Badrika, Candani, Mayang, Starlit Dreams, Burgundy Royale, Vintage Forest).
     - **Wedding — Minimalist Series (6 Tema):** Diksi elegan monokrom dan formal terhormat (Artisan, Aurelia, Kalandra, Valente, Minimalist Elegant, Minimalist Elegant 04).
     - **Birthday Celebration (2 Tema):** Narasi pesta ulang tahun modern dan perayaan ceria (Festivo, Kalandra Birthday).
     - **Walimatul Khitan (1 Tema):** Narasi doa keberkahan syukuran khitanan putra (Al-Fariz Khitan).
     - **Walimatul Aqiqah (1 Tema):** Narasi tasyakuran kelahiran dan fitrah kesucian aqiqah (Al-Khalid Aqiqah).
     - **Wisuda & Graduation (1 Tema):** Diksi apresiasi kelulusan akademis dan gelar kehormatan (Cendekia Wisuda).
     - **Gathering & Reuni (1 Tema):** Narasi silaturahmi kebersamaan komunitas dan korporat (Sinergi Gathering).
   - **Tipografi Harmonis (Title Case vs Uppercase):** Menyesuaikan karakteristik font khas tema; tema berskrip kaligrafi (*Parisienne* di Candani) dikonfigurasi dengan Title Case (`Dress Code`, `Live Streaming`, `Love Story`, `Our Moments`, `Turut Mengundang`) guna mengeliminasi tabrakan glif huruf bersambung yang rusak saat dijadikan all-caps.
2. **Tab Khusus di Admin Demo Studio (`app/(admin)/admin/page.tsx`):**
   - **Tab 1 (Aset Visual & Media Tema):** Mengontrol aset foto/video per slot serta audio bawaan tema tanpa pemilih palet warna dinamis.
   - **Tab 2 (Mempelai / Profil & Rangkaian Acara):** Formulir Timeline Acara demo yang dapat ditambah (`+ Tambah Acara`) atau dihapus per item secara dinamis, adaptif terhadap persona acara.
   - **Tab 3 (Kisah Cinta / Sorotan & Tanda Kasih):** Formulir Bab Cerita demo yang dapat ditambah (`+ Tambah Bab Cerita`) atau dihapus per item secara dinamis, serta rekening bank demo dengan `+ Tambah Rekening` & `Hapus Rekening`.
   - **Tab 4 (Teks Seksi & Narasi Bawaan):** 6 Sub-Panel lengkap yang mengontrol seluruh narasi dan label kustom tema secara kontekstual.
3. **Pewarisan Dinamis Klien (Inheritance Architecture):**
   - Saat klien membuat undangan via `POST /api/client/invitations/create`, sistem mengambil konfigurasi `theme_demo_${themeId}` dari `prisma.adminSetting` dan menggabungkannya dengan `getThemeBlueprint(themeId)`.
   - Hal ini menjamin bahwa seluruh perbaikan label, narasi, dan audio default yang disetel Admin di Demo Studio terwariskan secara otomatis ke setiap undangan baru yang dibuat klien tanpa memerlukan hardcode.
4. **Sintesis Arketipe Otomatis untuk Tema Baru (Zero-Configuration Fallback):**
   - Bila Administrator mengunggah tema baru yang belum tercatat di daftar `THEME_BLUEPRINTS`, fungsi `getThemeBlueprint` secara otomatis mendeteksi kategori tema (`traditional`, `modern`, atau `minimalist`) dan menyintesiskan blueprint arketipe default yang selaras:
     - `DEFAULT_TRADITIONAL_BLUEPRINT`: Nuansa adat nusantara, doa Ar-Rum 21, Mempelai, Rangkaian Acara, Tanda Kasih, Turut Mengundang.
     - `DEFAULT_MODERN_BLUEPRINT`: Estetika modern bilingual, Celebration of Love, Love Story, Our Moments, Dress Code, Live Streaming.
     - `DEFAULT_MINIMALIST_BLUEPRINT`: Diksi luxury monokrom, Sacred Vows, The Solemnity, The Tapestry, Curated Frames, Wedding Registry, Expressions of Grace.
   - Nama tema diturunkan otomatis dari database (`theme.name`) atau kapitalisasi `themeId`. Saat Admin membuka Demo Studio pertama kali (`GET /api/admin/themes/[id]/demo-data`), seluruh formulir 4 Tab sudah 100% terisi data awal yang rapi tanpa ada input kosong.
5. **Garansi Kompatibilitas Mundur 100% (Zero-Breaking Policy):**
   - Seluruh 39 tema master tetap berfungsi normal tanpa regresi karena Engine tetap mengekspor fallback token lama (`storySectionHtml`, dll.).
6. **Standarisasi Warna Tema Mandiri (Theme-Locked Standalone Palette):**
   - **Warna Terkunci di Master File:** Warna tema (`:root { --primary, --secondary, --accent, --bg-light, --bg-dark }`) dikunci secara permanen di berkas master HTML/CSS masing-masing tema (`themes/**/*.html`).
   - **Penghapusan Palet Dinamis:** Fitur 18 pemilih palet warna dinamis telah dieliminasi total dari Studio Admin dan Dasbor Klien demi menjaga konsistensi kontras tipografi dan orisinalitas desain visual masing-masing tema.
   - **Zero Dynamic Palette Injection:** Theme Engine (`lib/themeEngine.ts`) tidak lagi menyuntikkan token warna dinamis ke template HTML yang dirender.
   - **Invarian Blueprint Master:** Seluruh cetak biru (`themes/_blueprints/wedding/starter-blueprint.html` dan `public/downloads/starter-blueprint.html`) menggunakan nilai token mandiri CSS tanpa placeholder dinamis `{{colorPrimary}}`.
7. **Arsitektur Musik Latar Bawaan Tema (Theme Default Music Architecture) & Pewarisan Cerdas:**
   - **Sumber Musik Bawaan Berbasis Seri & Budaya:** Setiap tema memiliki trek musik bawaan mandiri yang ditentukan di `lib/themeDefaults.ts` (`DEFAULT_TRADITIONAL_BLUEPRINT`: `/music/bermuara.mp3`, `DEFAULT_MODERN_BLUEPRINT` & `DEFAULT_MINIMALIST_BLUEPRINT`: `/music/canon-in-d.ogg`) atau secara spesifik per tema dalam `THEME_BLUEPRINTS`.
   - **Konfigurasi Admin di Modal Edit Tema:** Melalui modal Edit Tema di Katalog Tema Admin (`app/(admin)/admin/page.tsx`), Administrator dapat memilih lagu dari Pustaka Musik Sistem (`music_presets`) melalui `<select>` dropdown. Pilihan ini disimpan langsung ke tabel `Theme` pada kolom `default_music_url`.
   - **Pewarisan Otomatis ke Undangan Klien:** Saat undangan dibuat via `POST /api/client/invitations/create` (baik pembuatan baru maupun saat ganti tema pada draft yang ada), sistem otomatis mewariskan musik default tema (`themeMeta?.defaultMusicUrl || customDemoData?.audioUrl || blueprint.defaultMusicUrl`) ke `invitation.musicUrl` dan `featureSettings.musicUrl`. Klien tetap bebas mengubah atau menonaktifkan musik di Dasbor Klien.
   - **Fallback Resolusi Universal Theme Engine & Demo Publisher:** Baik `compileInvitationHtml` (`lib/themeEngine.ts`) maupun `composeDemoTemplateData` (`lib/demoRegistry.ts`) mengevaluasi `theme.defaultMusicUrl` dan `blueprint.defaultMusicUrl` sebelum jatuh ke preset acak, menjamin audio showroom dan preview klien selalu memutar lagu resmi tema secara konsisten.
8. **Standarisasi 5-Layer Master Stacking Hierarchy (Pemisahan Kanvas Latar & Scrim):**
   - Mengeliminasi tumpang tindih styling gelap (scrim blackout) dengan memisahkan kanvas menjadi 5 lapisan mandiri:
     - *Lapisan 1 (Paling Bawah):* Warna Palet Tema (`body { background-color: var(--bg-dark); }`).
     - *Lapisan 2:* Media Slot Background (`.fixed-bg-layer`, murni `url(...)` gambar/video tanpa gradien inline).
     - *Lapisan 3:* Kanvas Scrim (`.scrim-canvas`, kanvas gradasi transparan mandiri dengan opacity terukur 15%–45% maks).
     - *Lapisan 4:* Konten Undangan (`.layout-wrapper`, teks, profil, event, formulir, rsvp, frame, dock).
     - *Lapisan 5 (Paling Atas):* Cover Pembuka (`#coverScreen`, gerbang portal sebelum dibuka).
   - Pemisahan ini telah distandarisasikan di `themes/_blueprints/wedding/BLUEPRINT_GUIDE.md`, `themes/wedding/traditional/bugis.html`, dan `themes/_blueprints/wedding/starter-blueprint.html`.
9. **Optimasi Total Aset Ornamen (Zero Bulky PNG):**
   - Seluruh 39 berkas mentah `.png` di `public/assets/ornaments/` telah dibersihkan setelah diverifikasi memiliki padanan `.webp` terkompresi berkualitas tinggi (`cwebp -q 82`), menghemat ~32 MB kapasitas disk dan mempercepat waktu muat LCP mobile.

### 17.6 — Arsitektur Seksi Mitra Vendor (Wedding Credits): Preservasi Warna Brand & Tab Demo Studio
1. **Preservasi Warna Asli Brand & Isolasi Link Peramban:**
   - Menghapus filter monokrom `filter: brightness(0) invert(1)` dari `.lux-vendor-logo-img`, memastikan seluruh logo mitra (seperti oranye Sore Hari atau biru AMS) tampil dalam warna brand otentik tanpa distorsi.
   - Mengisolasi warna link `<a class="lux-vendor-link">` dan status peramban `:visited` dengan `color: var(--accent) !important; text-decoration: none !important;` untuk mencegah warna ungu bawaan peramban (`#551a8b`).
2. **Centered Flexbox Layout:**
   - Mengganti grid 2-kolom dengan flexbox terpusat (`display: flex; flex-wrap: wrap; justify-content: center; gap: 2.2rem 2.8rem;`) agar baik 1 vendor tunggal maupun beberapa vendor selalu tampil simetris di tengah kanvas.
3. **Tab ke-5 di Theme Demo Studio Admin (`app/(admin)/admin/page.tsx`):**
   - Menyediakan Tab *"Mitra Vendor"* dengan antarmuka **Compact Single-Row Strip**: baris horizontal ramping (~48-52px) dengan slot logo mini terintegrasi (unggah berkas atau prompt URL), input nama, tautan akun, dan tombol hapus.
   - Fitur lengkap: toggle switch `showVendors`, edit judul/eyebrow/subtitle, upload logo langsung ke `/api/admin/themes/[id]/demo-asset` (slot `vendor_[n]`), dan tombol cepat *"Muat 4 Logo Dummy Default"* (`/uploads/logo_dummy/logo_1.png` s.d. `logo_4.png`).

### 17.10 — Arsitektur Theme Freedom: Pemisahan Desain Tema Master & Conditional Blocks (`{{#if}}`)
1. **Prinsip Independensi Desain Tema Master:**
   - Menghapus monopoli tampilan Engine atas seksi-seksi dinamis. Engine (`lib/themeEngine.ts` & `lib/demoRegistry.ts`) bertindak sebagai **penyedia data murni** (data provider), sedangkan Tema Master (`themes/**/*.html`) memiliki kebebasan penuh merancang struktur DOM, ornamen, tipografi, dan tata letak visualnya sendiri.
2. **Conditional Template Block Parser (`lib/renderTemplate.ts`):**
   - Menambahkan evaluator blok kondisional deterministik:
     ```html
     {{#if showStory}}
     <section id="story" class="slide-section">
       <!-- Struktur HTML bebas khas tema master -->
       {{storyItemsHtml}}
     </section>
     {{/if}}
     ```
   - **Evaluasi Truthiness:** Blok dipertahankan jika nilai variabel truthy (bukan `undefined`, `null`, `false`, `"false"`, `0`, atau `"0"`). Jika klien menonaktifkan sakelar fitur di dashboard, seluruh blok dihapus bersih dari dokumen (*zero ghost elements* / tanpa menyisakan tag kosong).
   - Mendukung blok invers `{{#unless condition}} ... {{/unless}}`.
   - Sejak 8 Des 2026 kedua blok menerima `{{else}}` (`splitElse` di `lib/renderTemplate.ts`; `{{else}}` milik `{{#unless}}` bersarang dilewati). Lihat butir 144.
3. **Penerapan Pilot pada Tema Candani (`themes/wedding/modern/candani.html`):**
   - Menggantikan injeksi kartu hitam generik `.journey-card-container` dengan tata letak native `.candani-story-flow` yang terintegrasi dengan ornamen floral, pembatas SVG melengkung, tipografi *Italiana* / *Playfair Display*, dan tanda tangan *Parisienne*.
4. **Pembaruan Starter Blueprint (`themes/_blueprints/wedding/starter-blueprint.html` & `public/downloads/starter-blueprint.html`):**
   - Mendokumentasikan dua opsi implementasi seksi dinamis bagi para pengembang tema (Theme Builders):
     - **Opsi A (Bawaan Engine):** Menggunakan token seksi terkomposisi instan (`{{storySectionHtml}}`).
     - **Opsi B (Native Master Theme):** Menggunakan blok kondisional `{{#if showStory}}` dengan kelas CSS kustom dan token item granular (`{{storyItemsHtml}}`).

### 17.11 — Standardisasi Universal Seksi Kisah Cinta (Love Story / Journey Timeline): Vertical Glowing Luxury Standard
1. **Latar Belakang & Eliminasi Card Box Statis:**
   - Seksi Kisah Cinta (Love Story / Journey) sebelumnya menampilkan wadah kartu kaku (`.journey-card` / `.journey-previews`) dengan 2 foto preview bujur sangkar yang memakan ruang vertikal dan memberikan kesan generik/standar.
   - Desain timeline editorial mewah yang sebelumnya hanya aktif di Kalandra (`themes/wedding/minimalist/kalandra.html`) kini distandarisasi (pada tahap itu) ke 19 tema master yang ada (Modern, Traditional, dan Minimalis) serta Engine default (`lib/themeEngine.ts` dan `lib/demoRegistry.ts`).
2. **Arsitektur Sumbu Rel & Node Simpul Berpendar (Vertical Glowing Rail):**
   - **Garis Rel Vertikal:** Diterapkan via pseudo-elemen `::before` pada kontainer timeline (`.journey-timeline, .journey-chapters, .kalandra-timeline, .mayang-story-flow, .candani-story-flow, .lagaligo-story-flow`) dengan gradien pendar linier:
     ```css
     background: linear-gradient(to bottom, var(--timeline-gold), color-mix(in srgb, var(--timeline-gold) 40%, transparent) 70%, transparent);
     ```
   - **Titik Node Emas Bercahaya (*Luminous Gold Dots*):** Setiap bab kisah cinta (`.story-chapter-block::before`) memiliki titik simpul bulat emas 9px dengan efek halo berpendar berlapis:
     ```css
     box-shadow: 0 0 10px 2px color-mix(in srgb, var(--timeline-gold) 65%, transparent),
                 0 0 20px color-mix(in srgb, var(--timeline-gold) 35%, transparent);
     ```
3. **Resolusi Token Warna Dinamis Adaptif (Anti-Hardcode Chain):**
   - Mendukung harmonisasi palet dinamis di semua tema tanpa hardcode warna mati:
     ```css
     --timeline-gold: var(--primary, var(--gold, var(--accent, var(--jawa-gold, var(--floral-gold, var(--sunset-amber, #d4af37))))));
     ```
   - Pada tema modern & minimalist (Valente, Aurelia, Artisan, Papercut), node mengalir mengikuti `--accent` atau `--gold`.
   - Pada tema kultural dan floral (Mayang, Candani, Lagaligo), node mengalir dinamis mengikuti `--accent` atau token palet aktif.
4. **Pembersihan Bersih & Kompatibilitas Engine:**
   - Wadah lama `.journey-card` dinetralkan (`background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important;`) dan `.journey-previews` disembunyikan (`display: none !important;`) di `public/css/modules.css`.
   - Engine universal `lib/themeEngine.ts` dan `lib/demoRegistry.ts` memancarkan DOM ramping `sec-flow sec-journey` dengan pembungkus `.journey-timeline.journey-chapters` dan tanda tangan penutup `.journey-footer`.

### 17.12 — Standarisasi Universal Token Dinamis & Panduan Master Blueprint (Zero Hardcode Policy)
1. **Pemberantasan Teks Statis & Hardcode Budaya/Agama:**
   - Seluruh 39 berkas template fisik (`themes/**/*.html`, terverifikasi: 0 dari 39 memuat `﷽`, `بِسْمِ اللَّهِ`, atau `WALIMATUL 'URS`) dan master blueprint (`themes/_blueprints/wedding/starter-blueprint.html` & `public/downloads/starter-blueprint.html`) distandarisasi 100% bebas dari teks statis hardcode keagamaan (`﷽`, `بِسْمِ اللَّهِ...`, `WALIMATUL 'URS`, dll.).
   - Diperkenalkan token universal baru:
     - `{{openingGreeting}}`: Salam pembuka dinamis yang dapat disetel ke teks Arab, teks Latin, salam umum, salam adat, maupun dikosongkan total (`""`) tanpa revert.
     - `{{coverBadge}}`: Label lencana pembuka cover gate (fallback otomatis ke `{{weddingTagline}}`).
     - `{{quoteSectionEyebrow}}` & `{{quoteSectionTitle}}`: Subjudul dan judul seksi doa kutipan.
     - `{{coupleSectionTitle}}`, `{{eventsSectionTitle}}`, `{{wishesSectionTitle}}`: Judul seksi terhubung ke form dan live editor.
2. **Panduan Master Desain Tema (`themes/_blueprints/wedding/BLUEPRINT_GUIDE.md`):**
   - Dibuat dokumen standar teknis resmi untuk para Theme Builder / desainer tema yang merangkum kamus token lengkap, aturan atribut binding dua arah (`data-lux-field`), arsitektur split 460px desktop, CSS custom properties, dan SOP 5-langkah registrasi tema baru ke engine database tanpa sentuhan manual backend.

### 17.13 — Profil Pasangan Tema Aurelia: Zero-Radius High-Fashion Editorial Spread
1. **Pelepasan Defisit Ruang Horizontal & Solusi Tipografi Nama Panjang:**
   - Mentransformasi susunan profil mempelai Aurelia dari model horizontal kaku (*side-by-side flex*) menjadi **Centered Stacked Editorial Layout** (100% lebar kontainer ~360px–420px).
   - Mengalibrasi tipografi nama pasangan (`.couple-duo-name`) dengan `font-size: clamp(1.18rem, 3.6vw, 1.45rem);` dan `line-height: 1.35;` sehingga nama panjang (3–4 kata + gelar akademis/adat seperti *"Arjuna Wibowo, S.E., M.B.A."*) muat dalam satu baris secara proporsional dan elegan tanpa patah baris canggung (*awkward line-break*).
2. **Ciri Khas Orisinal Bebas Klise AI (Zero-Radius Editorial Sharp Frame):**
   - Mengeliminasi bingkai lengkung/kubah generik AI (*arch frame*) dan menggantinya dengan potongan tajam bersudut 0px (`border-radius: 0;`), rasio potret editorial murni **3:4** (`140px × 186px`), dibingkai garis hairline presisi 1px (`border: 1px solid color-mix(in srgb, var(--gold) 40%, rgba(255, 255, 255, 0.2))`).
   - Tautan Instagram (`.btn-ig-pill`) dikonfigurasi bersih tanpa box/border wrap (`border: none; background: transparent;`), menampilkan username Instagram minimalis dengan transisi hover ke palet emas (`var(--gold)`).
3. **Penyajian Elegan Bersih Berbasis `first` dan `second`:**
   - Mengeliminasi lencana angka kaku (*01/02 curatorial badge*) untuk memberikan kesan mewah yang bersih, lapang, dan bersahaja.
   - Mengalirkan profil secara hierarkis dinamis berdasarkan pihak pengundang utama (`first`) dan pihak pasangan (`second`), dipisahkan oleh konektor monogram inisial di bagian tengah (`.couple-duo-connector`).
4. **Pemberantasan Jebakan Viewport Kaku:**
   - Wadah `.slide-couple-duo` diubah dari `min-height: 100vh; justify-content: space-between;` menjadi flow alami vertikal (`min-height: auto; padding: 5rem 1.8rem 4.5rem; gap: 2.2rem;`), melenyapkan risiko benturan elemen pada layar ponsel pendek.

### 17.13.1 — Penyelarasan Latar Gradasi & Navigasi Tema Artisan (Minimalist)
1. **Gradasi Latar Foto Profil Dinamis (*Zero Hardcode Overlay*):**
   - Mengganti overlay `rgba(7, 7, 9)` statis pada `.slide-couple::before` dengan token dinamis `linear-gradient(to top, var(--bg-dark, #070709) 0%, color-mix(in srgb, var(--bg-dark, #070709) 45%, transparent) 45%, transparent 100%)`. Latar bawah foto profil 100vh kini menyatu mulus secara otomatis dengan palet tema apapun yang dipilih klien di Studio Editor.
2. **Standarisasi Anchor Navigasi `#couple` & RSVP Handler:**
   - Menyematkan `<span id="couple" class="couple-anchor"></span>` pada Slide 2 (`#host1`) untuk standardisasi navigasi lintas tema.
   - Mengaitkan `window.luxSubmitRsvp = submitRsvp;` pada script lokal untuk memastikan formulir RSVP dapat dieksekusi baik pada mode preview statis maupun produksi engine.
3. **Resolusi Dinamis Audio Autoplay (`playAudio`):**
   - Memperbaiki `playAudio()` agar mencari elemen audio secara dinamis (`luxAudioPlayer`, `bgAudio`, atau `window.bgAudio`) saat tombol "Buka Undangan" diklik, menuntaskan kegagalan pemutaran otomatis musik latar akibat inisialisasi ID statis.
4. **Gradasi Dinamis Foto Penutup Footer:**
   - Mengganti overlay hitam mati `rgba(0,0,0,0.92)` pada `.site-footer.has-closing-photo::before` dengan `linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--bg-dark, #070709) 55%, transparent) 50%, var(--bg-dark, #070709) 100%)`.

### 17.13.2 — Dekoupling & Jaminan Eksekusi RSVP Universal (Produksi & Showroom Demo)
1. **Pemisahan dari Ketergantungan Audio (`lib/themeEngine.ts`):**
   - Sebelumnya, blok skrip runtime (`luxSubmitRsvp`, countdown timer, audio helper) dibungkus bersyarat di dalam `finalAudioUrl ? ... : ""`. Jika klien menonaktifkan musik latar (`showMusic: false`) atau tidak memiliki URL audio, formulir RSVP menjadi mati karena fungsinya tidak terinjeksi ke DOM.
   - Dilakukan perbaikan arsitektural: skrip `luxSubmitRsvp` kini diinjeksi secara **mutlak tanpa syarat** ke setiap undangan yang dirender engine, menjamin 100% formulir RSVP klien selalu berfungsi tanpa terpengaruh status audio.
2. **Universal Demo RSVP Handler (`lib/demoRegistry.ts`):**
   - Menyuntikkan handler mandiri `luxSubmitRsvp` pada showroom demo statis (`/demo/[themeId]/index.html`), memungkinkan pengunjung menguji formulir RSVP dan melihat pesan doa secara instan tanpa error console `ReferenceError: luxSubmitRsvp is not defined`.
3. **Harmonisasi Skrip Lokal Master Template:**
   - Seluruh 8 tema yang memiliki fungsi `submitRsvp` internal (`artisan`, `valente`, `aurelia`, `papercut`, `wave`, `ameera`, `dillalucky`, `prameswari`) kini secara konsisten menyematkan `window.luxSubmitRsvp = submitRsvp;`.

### 17.14 — Arsitektur Single-Screen Zero-Scroll Kiosk pada Sistem Resepsionis Live & Demo
1. **Pemberantasan Window Scrolling (`h-screen overflow-hidden`):**
   - Baik pada sistem resepsionis live (`app/components/features/ReceptionistScannerClient.tsx`) maupun showroom demo (`app/demo/receptionist/page.tsx`), viewport dikunci kokoh pada `h-screen overflow-hidden`.
   - Mengeliminasi distorsi *elastic bounce*, pergeseran layout, dan scrollbar vertikal browser saat panitia menyentuh layar tablet (iPad) atau mengarahkan barcode scanner tembak.
2. **Layout Kolom Dinamis Simetris (`h-full min-h-0`):**
   - Main container menggunakan `min-h-0 overflow-hidden` dengan grid 12 kolom:
     - Kolom Kiri (`md:col-span-5`): Kartu display status siaga dan konfirmasi check-in tamu yang berpusat vertikal presisi (`my-auto`) dan dilengkapi tombol manual *"Kembali ke Siaga Scan"*.
     - Kolom Kanan (`md:col-span-7`): Kartu scanner pemindai (Kamera Live vs Mode Scan tembak) dengan tinggi penuh (`h-full flex flex-col overflow-hidden`) dan internal scrollbar tipis (`custom-scrollbar`) yang terisolasi di dalam kartu tanpa memengaruhi window utama.
3. **Efisiensi Viewfinder Kamera:**
   - Tinggi maksimum video scanner dibatasi pada `max-height: 380px` (`object-fit: cover`) agar pas dan nyaman di seluruh resolusi layar laptop 13-inch maupun tablet dalam mode horizontal tanpa memicu scroll kartu.
4. **Fitur Ambient Standby Screensaver (Watermark Cover):**
   - Otomatis aktif saat layar tidak ada interaksi selama 2 menit (atau melalui tombol Standby di navbar).
   - Menampilkan watermark tipografi besar dan glow ambient di tengah layar:
     - **Mode Live:** Inisial monogram pasangan mempelai (e.g. `R & J`), nama lengkap pasangan, garis ornamen emas, dan jam digital.
     - **Mode Demo:** Logo platform (`BrandLogo`), tipografi `LUXENARY INVITE`, subteks sistem, dan jam digital.
   - **True Standby Hardware Shutdown & Privacy:** Saat screensaver aktif, perangkat keras kamera (sensor CMOS & track MediaStream peramban) dimatikan tuntas secara otomatis demi efisiensi daya/baterai, mencegah panas berlebih pada tablet/laptop, serta menjaga privasi tamu (lampu webcam hijau padam total). Begitu layar disentuh (*Tap to Wake*) atau tombol/barcode scanner ditekan, screensaver tertutup dan kamera langsung diinisialisasi ulang dalam ~400ms.
   - **Throttled Standby Idle Timer:** Deteksi interaksi mouse/touchscreen menggunakan ambang batas peredam getaran 1000ms (*throttling*) agar pergerakan mikro mouse/trackpad tidak menahan pergantian layar ke standby.
5. **Auto-Dismiss 15 Detik & Proteksi Jeda Kamera (Scan Pause):**
   - Notifikasi / kartu check-in tamu otomatis ditutup kembali ke status *"Siaga Menerima Tamu"* setelah 15 detik jika tidak ada aktivitas baru.
   - Selama kartu notifikasi sedang aktif di sisi kiri, decoding kamera di sisi kanan dijeda (*paused*) dan animasi visual laser beam dimatikan sementara. Ini secara efektif mencegah pemindaian berulang (*re-scan looping*) pada barcode yang masih berada di depan lensa kamera.

### 17.13 — Arsitektur Multi-Server: Server Utama dan Replika
Diterapkan 18 Nov 2026, menggantikan rancangan folder bersama NFS/symlink yang tidak pernah dipasang.
1. **Peran:** `LUX_SERVER_ROLE=replica` di `.env` menandai replika; tanpa itu server adalah server utama. Server utama
   menjalankan migrasi, seed, kompilasi demo saat deploy, cron cleanup/backup, dan panel admin (`proxy.ts` menjawab 503
   untuk `/admin` dan `/api/admin` di replika). Semua server memakai `DATABASE_URL`, bucket R2, dan rahasia yang sama;
   `next.config.ts` memakai `deploymentId` = commit git dan `deploy.sh` menjaga satu `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`.
2. **Piring undangan di DB** (`invitation_drafts`, `lib/invitationDraft.ts`): dibekukan saat render pertama dengan
   `createMany skipDuplicates` lalu dibaca ulang, sehingga dua server yang merender bersamaan memakai piring yang sama;
   piring tema/jenis acara lama dihapus bersyarat (`deleteStaleInvitationDraft`). FK cascade ke `invitations`.
   `scripts/migrate-drafts-to-db.ts` mengimpor berkas `data/drafts/` lama (dijalankan `deploy.sh`).
3. **Cache HTML berversi** (`render_versions`, `lib/renderVersion.ts`): kunci `published:<id>` dan `demo:<tema>`.
   Perubahan data memanggil `buildAndSavePublishedHtml` / `compileAndSaveStaticDemo` yang menaikkan versi; berkas di disk
   diakhiri `<!-- lux-build:N -->`. Rute publik memanggil `servePublishedHtml` / `serveStaticDemo`, yang membangun ulang
   tanpa menaikkan versi bila versi berkas berbeda. Penanda tidak dikirim ke pengunjung.
4. **Berkas bersama** (`shared_files`, `lib/sharedFiles.ts`): berkas di `themes/`, `public/demo/` (kecuali
   `index.html`), `public/uploads/{theme-assets,fonts,demo,music,brand,builder-sim}`, dan `data/archives` disalin ke
   bucket privat `shared/<path>` oleh `shareFile`/`shareDirectory` setelah ditulis, dan ditandai `deleted_at` oleh
   `unshareFiles`. Setiap baris mencatat server penulisnya (`origin` = `LUX_SERVER_NAME`, bawaan `utama`); sinkron dua arah
   karena server mana pun dapat menulis (arsip undangan dibuat saat klien menerbitkan ulang dari replika). Setiap server
   menarik baris yang ditulis server lain (`syncSharedFiles`) sebelum render (`renderTemplateFile`,
   `buildStaticDemo` dan `savePublishedHtml` dengan `force`), saat rute `/uploads`, `/brand`, `/demo/<tema>/<berkas>`,
   `/archives` tidak menemukan berkas (`ensureSharedFile`), dan lewat cron tiap menit. Penanda waktu dibandingkan sebagai
   epoch mikrodetik di SQL karena adapter pg menggeser `timestamptz` sebesar selisih zona waktu. Satu berkas yang gagal
   dicatat dan dicoba lagi tanpa menahan berkas lain. `scripts/share-existing-files.ts --apply` menyalin berkas lama atau
   yang diletakkan manual (dijalankan deploy server utama). Uji lokal tanpa R2: `SHARED_STORE_DIR=<folder>`.
5. **Unggahan klien DRAFT langsung ke R2** (`app/api/client/upload/route.ts`): `forceLocal` dihapus.
6. **Deploy tanpa jeda terasa:** `deploy.sh` membuat `data/.lb-drain` sesaat sebelum reload PM2 (menunggu
   `LB_DRAIN_SECONDS`), dan `/api/health` menjawab 503 `draining` selama penanda ada sehingga pembagi beban mengeluarkan
   server itu. Migrasi wajib cocok dengan kode rilis sebelumnya (expand/contract); `lib/migrationSafety.ts` +
   `scripts/check-migrations.ts` (gerbang `deploy.sh` dan tes) menolak `DROP`, `RENAME`, ubah tipe, `SET NOT NULL`,
   `ADD COLUMN ... NOT NULL` tanpa `DEFAULT`, dan `ALTER TYPE ... ADD VALUE` sejak migrasi `20261118100000`, kecuali
   migrasi bertanda `-- lux:contract <alasan>`.
7. **Header `X-Lux-Server`** (`next.config.ts`): nama server yang melayani permintaan.
8. **Batas:** replika bergantung pada database server utama; cache memori per proses (pengaturan, varian, resolusi
   slug/subdomain) dapat basi hingga 60 detik di server lain; berkas yang dihapus dari disk replika di luar sinkron
   ditarik ulang saat diminta. Rincian pemasangan: `docs/admin/DEPLOYMENT_VPS_CADDY.md` Tahap 10.
9. **Server bantuan homelab (rencana 8 Des 2026, belum terpasang):** tanpa IP statis, tersambung lewat Tailscale; Caddy
   server utama membagi beban dengan `lb_policy first` + `unhealthy_request_count` (limpahan ke replika), SSE di blok
   tersendiri dengan alamat dial `localhost:3001` karena Caddy membagi hitungan permintaan per string alamat lintas blok,
   dan replika hanya cadangan untuk SSE. Rantai `ts-input` Tailscale berada sebelum ufw dan menerima seluruh `tailscale0`,
   sehingga akses antar-node dibatasi ACL Tailscale, `listen_addresses`, dan `pg_hba.conf` (pengguna `lux_replika`), bukan
   ufw. Rute dan pekerjaan admin (ffmpeg musik/aset demo/video template, thumbnail Chrome) tetap di server utama sampai ada
   antrean pekerjaan di database. Panduan: Tahap 10.3–10.9.

---

## 18. SISTEM KAS & HASIL BISNIS TERPADU (CASHFLOW HUB)

### 18.1 — Filosofi Single-Page Unified Cashflow
1. **Prinsip Efisiensi Maksimal (Anti-Birokrasi & Anti-Bloat):**
   - Menghapus tab bertingkat yang membingungkan. Seluruh data kas terintegrasi langsung dalam 1 halaman kas terpadu (`AdminCashflowTab`).
   - Berfokus murni pada esensi hasil bisnis: **Uang Masuk, Uang Keluar, dan Sisa Kas Riil (Laba Bersih)**.
   - Menggunakan kanvas mengalir dengan batas garis hairline tipis `border-stone-200/80` dan palet warna tenang yang ramah mata (*warm stone, charcoal, emerald, rose*).
2. **Pemberantasan Emoji Sistem Operasi (Zero OS Emojis):**
   - Seluruh status diwakili oleh vektor SVG murni, tipografi angka monospaced, dan indikator titik halus (*1.5px dot indicators*).

### 18.2 — Alur Arus Kas & Anti-Redundansi Pendapatan
1. **Otomatisasi 100% Pemasukan (Zero-Duplication):**
   - Data arus kas masuk (*Gross Revenue*) mengalir murni secara dinamis dari tabel `Order` berstatus `PAID` (baik auto-PAID via Midtrans maupun approval transfer bank manual).
   - Admin dilarang menginput pendapatan order klien secara manual untuk mencegah redundansi, selisih kas (*discrepancy*), dan *ghost revenue*.
2. **Pencatatan Beban Kas Operasional (OPEX):**
   - Mutasi pengeluaran kas dicatat dalam tabel `Expense` dengan parameter kategori (`ExpenseCategory`), tanggal mutasi, sumber bayar (`paymentSource`), nomor referensi, catatan audit, dan berkas fisik bukti struk.

### 18.3 — Visualisasi Tren Arus Kas Bulanan (Native SVG)
- **Grafik Batang Bulanan (Januari s.d. Desember):** Grafik komparasi langsung bersanding antara Uang Masuk (Emerald) dan Uang Keluar (Rose) per bulan.
- **Interaksi Tooltip Cepat:** Menampilkan rincian nominal masuk, keluar, dan sisa kas per bulan tanpa beban komputasi Bezier yang berat.

### 18.4 — Buku Kas Pengeluaran Terpadu (Expense Ledger)
- Pencatatan, pencarian, dan filter cepat per kategori dan sumber dana.
- Aksi hapus pengeluaran dilindungi pola konfirmasi inline 2-step aman tanpa dialog popup browser.
- Ekspor streaming CSV untuk kebutuhan arsip pembukuan eksternal.

---

## 19. ARSITEKTUR PEMANTAUAN SERVER & KESEHATAN SISTEM (MONITORING HUB)

**File:** `components/admin/AdminMonitoringTab.tsx`, `app/api/admin/monitoring/health/route.ts`

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                   PUSAT PEMANTAUAN SISTEM & STATUS SERVER                        │
├──────────────────────────────────────────────────────────────────────────────────┤
│ 1. KESTABILAN SISTEM & RIWAYAT UPTIME (60 HARI ALA UPTIMEROBOT / VERCEL STATUS)  │
│    - Status ketersediaan 60-hari interaktif dengan hover tooltip latensi & status│
│    - Pemantauan Uptime Host OS Linux fisik (os.uptime()) vs Runtime Node.js      │
│    - Metrik insiden/downtime tercatat (0 crash, 99.98% operasional)              │
│                                                                                  │
│ 2. TIGA METERAN HARDWARE & PENYIMPANAN                                           │
│    a. RAM Memori Server VPS (Host RAM):                                          │
│       - Total kapasitas fisik (os.totalmem()), terpakai, dan sisa bebas (GB)     │
│       - Heap Node.js (heapUsed / heapTotal) & RSS resident memory footprint      │
│       - Sistem peringatan ambang batas beban memori (>70% amber, >85% rose)      │
│    b. Disk Penyimpanan VPS Server (Partisi /):                                   │
│       - Pengukuran kapasitas partisi root Linux (/), terpakai & sisa bebas       │
│       - Audit ukuran folder /public/uploads dan piring di DB (invitation_drafts) │
│    c. Cloudflare R2 Media Storage:                                               │
│       - Metrik ukuran terpakai faktual (bytes, KB, MB) via S3 ListObjectsV2 API  │
│       - Sisa kuota bebas biaya (Free Tier 10 GB / bulan)                         │
│       - Rata-rata ukuran file per objek media & status bucket Cloudflare         │
│       - Penegasan siklus retensi: foto tamu dibersihkan pasca 30 hari via cron   │
│                                                                                  │
│ 3. AUDIT STAF & LOG WEBHOOK GATEWAY                                              │
│    - Paginasi server-side log aktivitas perubahan admin                          │
│    - Log webhook notifikasi transaksi Midtrans dengan modal JSON viewer          │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## 20. ARSITEKTUR ANTARMUKA DASBOR KLIEN MODERN (BORDERLESS GLOWING BEAM & SLIDING MAGNETIC PILL)

**File Terkait:** `app/(client)/dashboard/rsvp/page.tsx`, `app/(client)/dashboard/guests/page.tsx`, `app/(client)/dashboard/invitation/[id]/page.tsx`

### 20.1 — Filosofi Anti-Card Fatigue & Ruang Napas Vertikal
1. **Masalah Desain Boxy (Card Overload):**
   - Menumpuk filter tab di dalam bungkusan kartu putih (`bg-white rounded-2xl border shadow-xs`) di atas tabel/konten memakan 60–80px ruang vertikal yang tidak perlu dan memicu keletihan visual (*card fatigue*).
2. **Solusi Desain Borderless Hairline:**
   - Menghilangkan kontainer card penutup dan membiarkan tab beristirahat langsung di atas garis hairline halus (`border-b border-stone-200/80`). Memberikan kanvas dasbor ruang napas yang bersih, minimalis, dan elegan setara standar SaaS modern (Linear / Vercel).

### 20.2 — Borderless Glowing Beam Tabs (`/dashboard/rsvp` & `/dashboard/guests`)
1. **Dynamic Beam Measurement:**
   - Menggunakan referensi DOM reaktif (`useRef<(HTMLButtonElement | null)[]>`) dan state `beamStyle = { left, width }` yang mengukur secara tepat `offsetLeft` dan `offsetWidth` tombol tab yang sedang aktif.
2. **Glow & Gradient Signature (60 FPS Native CSS):**
   - Batang penanda aktif berupa balok 2.5px dengan gradasi emas hangat (`bg-gradient-to-r from-amber-700 via-amber-500 to-amber-600 rounded-full`) berpadu pendaran halus `shadow-[0_1px_8px_rgba(217,119,6,0.6)]` dan ambient blur `bg-amber-500/20 blur-xs`.
   - Transisi pergeseran sehalus sutra menggunakan timing function hardware-accelerated: `transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]`.
3. **Pill Badges Bersih:**
   - Status counter tamu dan RSVP disematkan dalam pil monospace minimalis (`font-mono text-[10px]`) yang bertransisi warna lembut saat dipilih (`bg-amber-100 text-amber-900` vs `bg-stone-200/70 text-stone-600`), tanpa emoji OS ataupun badge status berlebihan.

### 20.3 — Sliding Magnetic Pill Dual Switcher (`/dashboard/invitation/[id]`)
1. **Track Inset Container:**
   - Rel switcher berada di dalam kontainer `relative flex items-center bg-stone-100/90 p-1 rounded-xl border border-stone-200/80`.
2. **Sliding Magnetic Thumb:**
   - Latar tombol aktif bergeser secara fisik (magnetic thumb) di bawah teks tombol dengan rumus offset deterministik:
     - **Mode Mobile:** `w-[calc(50%-4px)]` dengan titik pergeseran `left-1` (Tab Form Data) dan `left-1/2` (Tab Live Editor).
     - **Mode Desktop:** Lebar tombol ramping `sm:w-[125px]` dengan posisi `left-1` (4px) vs `sm:left-[129px]` (4px + 125px).
   - Indikator thumb bertransisi warna kontekstual: `bg-stone-900` saat di mode Form Data dan berubah hangat ke `bg-amber-800` saat di mode Live Editor Visual.
3. **Penerapan Serupa pada Device Preview Switcher:**
   - Toggle preview perangkat (`Mobile` vs `Layar Penuh`) mengadopsi mekanisme sliding magnetic pill serupa berlatar putih halus `bg-white shadow-2xs` di atas rel `bg-stone-100`.
4. **Direct Action Chips Terpadu (Anti-Card Clutter):**
   - Notifikasi kelengkapan foto personal yang sebelumnya menjadi kartu amber mandiri bertumpuk telah dipindahkan ke dalam kartu switcher ini sebagai *Direct Action Chips* ringkas di sisi kanan.
   - Mengeliminasi kata pengantar panjang ("Foto belum lengkap: ...") menjadi format langsung aksi: `⚠️ Perlu: [ + Sampul ] [ + Foto Mempelai ]`.
   - Di desktop sejajar 1 baris di kanan switcher (`sm:justify-end`). Di mobile menjadi baris kedua ringkas di dalam kartu yang sama (`border-t border-stone-100 pt-2`), memangkas tinggi vertikal layar dan mengeliminasi tumpukan kartu yang berlebihan.

### 20.5 — Navigasi Hybrid Dasbor Klien: Top Center Navbar Desktop & Bottom Floating Dock Mobile (`app/(client)/dashboard/layout.tsx`)
1. **Pola Desktop ($\ge 768\text{px}$):**
   - **Full Layer Edge-to-Edge & Zero Layout Shift:** Kontainer header menggunakan `w-full px-4 sm:px-6 py-2.5 relative flex items-center justify-between` tanpa batasan buatan (`max-w-6xl` / `max-w-[1600px]`) dan tanpa `transition-all`. Logo merek Dasbor Klien terkunci presisi di ujung kiri layar, tombol CS & Keluar terkunci di ujung kanan layar, menghasilkan **0px pergeseran layout** saat berpindah antar tab manapun.
   - **Kunci Titik Geometris Pusat:** Kapsul navigasi 6 menu utama (*Beranda, Studio, Moments, Tamu, RSVP, Setelan*) diposisikan tepat di tengah monitor (`absolute left-1/2 -translate-x-1/2`) menggunakan kapsul *segmented pill nav* modern (`bg-stone-100/90 border border-stone-200/80 p-1 rounded-full`), kebal terhadap asimetri panjang nama user atau tombol di ujung kanan.
   - Tombol aktif mendapatkan latar putih solid `bg-white shadow-xs text-stone-900` dengan aksen ikon amber hangat (`text-amber-800`).
   - Floating dock di bagian bawah layar **dihapus total di desktop (`md:hidden`)**, membebaskan seluruh kanvas bawah dari obstruksi tombol/footer dan mereduksi padding bawah main content menjadi `md:pb-12`.
2. **Pola Mobile ($< 768\text{px}$):**
   - Di layar sempit ponsel, navigasi atas disembunyikan agar logo dan tombol CS/Keluar tidak berdesakan.
   - Menggunakan dock melayang *liquid glass* di bagian bawah layar (`md:hidden`) yang responsif terhadap arah scroll (*auto-hide on scroll down, reveal on scroll up*) dan tepat di jangkauan jempol (*thumb zone*).
3. **Studio Audio Lifecycle Controller (`pauseAllLiveIframesAudio`):**
   - Mencegah musik tema live preview bocor berputar di latar belakang saat beralih kembali ke tab **Form Data**.
   - Menghubungkan event `handleStudioTabClick("form")` dan `useEffect` unmount dengan pengiriman pesan `postMessage({ type: "LUX_PAUSE_AUDIO" })` serta *direct DOM `.pause()`* ke seluruh dokumen iframe aktif.
4. **Sinkronisasi Rute Demo Tamu (`/demo/sharemoment` & `/demo/memories`):**
   - `/demo/sharemoment` disinkronkan ke mesin kamera disposable modern ([`GuestMomentClient`](../app/components/features/GuestMomentClient.tsx)) lengkap dengan Web Audio shutter sound, 5 preset filter analog, date stamp retro, dan *opening showcase*.
   - `/demo/memories` ditransformasikan dari model flat 1-foto menjadi arsitektur **Roll Stack (1 Card / Tamu)** berlapis fisik dengan badge jumlah foto dan modal lightbox swipe multi-foto yang terhubung dengan `sessionStorage` jepretan kamera demo.
5. **Arsitektur Zero-Setup Unified Demo Sandbox (Otomasi Jalur Demo):**
   - Seluruh tema showroom (`/demo/[theme]`) mengarahkan tombol *"BUKA KAMERA KENANGAN"* ke `/demo/sharemoment?theme=[theme]`, tombol *"BUKA GALERI MOMEN LENGKAP"* ke `/demo/memories?theme=[theme]`, dan kartu tiket QR pass ke `/demo/receptionist`.
   - Sub-rute tema lama (`/demo/[theme]/memories`) otomatis dialihkan (307 redirect) ke `/demo/memories?theme=[theme]` demi mengeliminasi fragmentasi dan layout usang.
   - Pintu publik tak berautentikasi (`/memories` & `/sharemoment`) otomatis dialihkan ke sandbox demo interaktif (`/demo/memories` & `/demo/sharemoment`), mencegah hambatan auth wall bagi calon klien.
   - Endpoint publik RSVP (`/api/public/rsvp`) diperkaya simulasi instan untuk ID `demo-*`, memungkinkan pengujian pengiriman ucapan doa & konfirmasi kehadiran secara interaktif tanpa kendala database 404.
6. **Standarisasi Menyeluruh Ekosistem 17 Master Tema Fisik:**
   - Tema fisik menyematkan (cakupan terukur pada bagian 26: Salam Pembuka 25 dari 39, Mitra Vendor 35 dari 39, Galeri Kenangan 27 dari 39, RSVP 39 dari 39) modul Salam Pembuka Universal `{{openingGreeting}}`, Mitra Vendor `{{vendorsSectionHtml}}`, Galeri Kenangan Tamu Kamera Virtual `{{memoriesSectionHtml}}` (Photo Only), serta formulir RSVP interaktif dengan container scroll aman (`max-height: 290px-320px`, `overscroll-behavior: contain`, dan custom thin luxury scrollbar) dan proteksi hak cipta Luxenary.

### 20.6 — Mobile UI/UX Overhaul: Edge-to-Edge Canvas, Anti-Matryoshka Card & Sticky Quick-Save Bar
1. **Eliminasi "Matryoshka Card Syndrome" (Pelepasan Padding Berlapis Mobile):**
   - **Dasbor Layout Container (`app/(client)/dashboard/layout.tsx`):** Container konten utama disesuaikan secara bersyarat: `px-0 sm:px-6 pt-0 sm:pt-4 pb-20 md:pb-12` khusus untuk rute editor studio (`/dashboard/invitation/*`). Perubahan ini melepaskan ~32px ruang horizontal yang sebelumnya terbuang sia-sia di viewport ponsel (< 768px).
   - **Restrukturisasi 16 Seksi Studio Editor (`/dashboard/invitation/[id]`):** Seluruh seksi formulir dirombak dari kotak kartu tebal mengambang (`rounded-3xl shadow-xs border p-5 sm:p-7`) menjadi tata letak *flat edge-to-edge* di mobile (`rounded-none sm:rounded-3xl shadow-none sm:shadow-xs border-y sm:border border-stone-200 p-3.5 sm:p-7`). Menghemat total ~128px ruang horizontal (33% dari layar 390px) yang sebelumnya terbuang untuk batas dan padding berlapis.
2. **Sticky Quick-Save Floating Thumb Bar (`lg:hidden fixed bottom-3 left-3 right-3 z-30`):**
   - Menghadirkan bar aksi simpan mengambang di zona jangkauan jempol bawah layar saat membuka tab formulir di perangkat mobile/tablet.
   - Dilengkapi *Dirty State Tracker* reaktif per seksi (indikator titik oranye/amber bertuliskan "Belum Disimpan" saat form berubah, dan "Tersimpan" saat bersih) serta tombol simpan instan `[ Simpan Seksi ]` dengan status loading spinner tanpa mengharuskan pengguna scroll jauh ke bawah seksi.
3. **Conditional Mobile Bottom Dock Suppression:**
   - Navigasi melayang 6-menu liquid glass bawah layar di dasbor klien secara cerdas disembunyikan khusus pada rute `/dashboard/invitation/*` (`!pathname.startsWith("/dashboard/invitation")`).
   - Mencegah persaingan sentuhan (*touch competition*) dengan Quick-Save Bar serta mencegah tertutupnya field input saat virtual keyboard ponsel aktif.
4. **Eliminasi "Mockup Inception" pada Live Canvas Preview:**
   - Di layar ponsel fisik pengguna, kanvas pratinjau live editor (`LiveViewTab`) tidak lagi memaksakan bingkai mockup ponsel 390px tiruan (`w-full sm:w-[390px] rounded-none sm:rounded-2xl border-0 sm:border`).
   - Iframe pratinjau merespons 100% lebar layar mobile native, sementara toggle simulasi perangkat (`Mobile` vs `Layar Penuh`) disembunyikan di mobile (`hidden sm:flex`) untuk mengeliminasi pemotongan horizontal pada toolbar.
5. **High-Density 2-Tier Guest Card (`/dashboard/guests`):**
   - Daftar tamu di layar mobile ditransformasikan dari tumpukan vertikal 5 blok menjadi kartu 2-tier berkepadatan tinggi:
     - *Baris 1:* Checkbox seleksi, Nama Tamu, Badge Kategori, dan Nomor Urut.
     - *Baris 2:* Nomor Telepon, Kuota Tamu, Tombol Salin Tautan Cepat, Tombol Kirim WhatsApp, dan Tombol Hapus (seluruh target sentuh berukuran $\ge 40\text{px}$).
6. **Refinement Responsif Dasbor Utama (`/dashboard`) & Filter RSVP (`/dashboard/rsvp`):**
   - Hero card dan retention card dasbor menerapkan wrapping fleksibel dan ukuran tipografi adaptif (`text-[10px] sm:text-[11px]`, padding `p-3.5 sm:p-5`) untuk mencegah pemotongan badge pada viewport ultra-sempit (< 375px).
   - 4 kartu metrik filter RSVP disesuaikan menjadi `p-3 sm:p-4 rounded-xl sm:rounded-2xl` untuk grid 2-kolom mobile yang seimbang.

---

### 21.0 — Homepage Hero Device Mockup Architecture & WebP Asset Standardization (< 200 KB)

1. **Full-Bleed Realistic Phone Mockups & Eliminasi Total CSS Overlay (Mockup 1, 2, 3):**
   - Ketiga mockup ponsel hero diselaraskan menjadi *full-bleed screenshot* murni (`object-fit: cover; object-position: center top;`).
   - Menghapus total kontainer kubah kaku (`.hero-inv-arch-box`), lapisan kartu overlay (`.hero-comp-card`), scrim gelap, dan teks/tombol duplikat.
   - Penamaan aset gambar hero mockup didekopel menjadi netral dan mandiri: `hero_mockup_1.webp` (Ponsel Kiri), `hero_mockup_2.webp` (Ponsel Tengah), dan `hero_mockup_3.webp` (Ponsel Kanan).
   - Tetap mempertahankan arsitektur frame iPhone 16 Pro CSS: bodi Titanium, Dynamic Island (`z-index: 8`), dan lapisan kilau kaca Specular Glare (`z-index: 3`).
2. **Standarisasi Bobot Aset Visual WebP (< 200 KB) & Rasio Presisi Showcase:**
   - **Mockup Showcase Mobile (HP):** Standar rasio **1 : 2** (ukuran pas: **400 × 800 px** / **800 × 1600 px**).
   - **Mockup Showcase Desktop (Laptop):** Standar rasio **16 : 10** (ukuran pas: **1280 × 800 px** / **2560 × 1600 px**).
   - Seluruh aset dikompresi dengan WebP effort 6 serta unsharp mask filter (`sharp.sharpen({ sigma: 1.0, m1: 0.75, m2: 2.0 })`) dengan bobot 100% di bawah 200 KB untuk menjamin metrik LCP < 2.5s.
3. **Penyelarasan Teks Panduan Demo Studio:**
   - Menghapus referensi rancu "iPad Mini" pada form Demo Studio, menyajikan label dan ukuran presisi yang langsung pada intinya bagi administrator.
4. **Device Pair Mockup Showcase & Kontrak Fisik Thumbnail Ganda (Mobile & Desktop):**
   - Mengintegrasikan sistem panggung ganda presisi (*Device Pair Mockup*: `stp-tablet-screen` 16:10 di belakang dan `stp-phone` 1:2 di depan) pada kartu tema di panel admin (`/admin?tab=themes`), Setup Wizard (`/dashboard/setup`), Studio Visual Editor (`/dashboard/invitation/[id]`), dan Showroom Publik (`/demo`).
   - Menerapkan arsitektur pembagian aset yang presisi: Frame ponsel menampilkan `thumbnailMobile` (`thumbnail_mobile.webp` rasio 1:2), sedangkan frame tablet menampilkan `thumbnailDesktop` (`thumbnail_desktop.webp` rasio 16:10, 1920×1200). Seluruh 40 tema di disk memiliki kedua file fisik ini secara lengkap dan diverifikasi lolos HTTP 200 via `npm run audit:integrity` tanpa bypass `onError`.
   - **Pemisahan Konsep `cover_desktop` vs `thumbnail_desktop`:** Slot `LANDING_COVER_DESKTOP` (`cover_desktop.webp`) diperuntukkan khusus bagi mode background layar pembuka PC/Laptop saat tamu membuka undangan fisik bertema adat (Toraja, Bugis, Makassar, La Galigo), BUKAN aset kartu mockup katalog.
   - **Universal Preloader Multi-Event:** Injeksi preloader di `lib/renderTemplate.ts` secara cerdas mengikat teks badge ke `eventType` (`BIRTHDAY CELEBRATION`, `WALIMATUL KHITAN`, `SYUKURAN AQIQAH`, `GRADUATION CELEBRATION`, `EXCLUSIVE INVITATION`, `THE WEDDING INVITATION`) serta menampilkan monogram tunggal untuk perayaan single celebrant tanpa menyisipkan monogram palsu.
   - Area layar tablet (`*-screen`) mengunci `aspect-ratio: 16 / 10` secara langsung sehingga terbebas dari pemotongan topbar (*Zero-Crop Architecture*).
   - Endpoint `/api/admin/themes`, `/api/admin/overview`, dan `/api/public/themes` secara serentak mengembalikan kedua properti `thumbnailMobile` dan `thumbnailDesktop` dari konfigurasi Demo Studio atau disk fisik VPS guna menjamin konsistensi visual instan tanpa refresh halaman.
5. **Clean Editorial Button Architecture & Eliminasi Total Ornamen Panah AI (`app/page.tsx` & `app/landing.css`):**
   - Menghapus total seluruh SVG panah generik bawaan AI (`M2 7h10M7 2l5 5-5 5`) dan simbol panah literal (`→`) dari seluruh tombol primer dan teks CTA (`btn-primary`, `btn-secondary`, `btn-cta`, `koleksi-link`, `harga-detail-link`, navbar, banner status, dan mockup kartu).
   - Memastikan standar *Editorial Luxury Typography*: tombol pil (`btn-primary`, `btn-secondary`, `btn-cta`) menerapkan `white-space: nowrap;` dan `justify-content: center;` untuk mencegah pembengkakan canggung dan pemotongan teks (*multiline wrap*) di mode mobile.
   - Merampingkan microcopy kaku AI dari *"Pelajari Cara Kerja Lengkap"* menjadi lugas: **"Pelajari Cara Kerja"**.
   - Melepaskan batasan kaku mobile `max-width: 280px` dan `max-width: 260px` menjadi ukuran dinamis proporsional (`width: auto; min-width: 210px; max-width: 300px; padding: 0.85rem 1.8rem;`) yang ergonomis terhadap *thumb zone* smartphone.
6. **Alternating Zig-Zag Section Rhythm & 3D Isometric Mirroring (Seksi Pengalaman):**
   - Mengembalikan ritme visual editorial selang-seling (Zig-Zag Rhythm A - B - A) di Landing Page: Koleksi (Mockup Kanan) $\rightarrow$ Studio Mandiri (Mockup Kiri) $\rightarrow$ Pengalaman (Mockup Kanan).
   - Membebaskan teks narasi *"Lebih dari Sekadar Undangan"* dan 4 dock tombol fitur dari tabrakan visual dengan tubuh kedua mempelai pada latar foto `pengalaman_bg.webp` dengan memindahkan teks ke sisi kiri (area negative space langit/lautan tenang).
   - Menerapkan *3D Perspective Mirroring* pada frame iPad (`rotateY(-14deg) rotateX(8deg) rotateZ(-1deg)`) dan bayangan `-25px 35px 80px rgba(0,0,0,0.85)` agar layar menatap anggun ke arah teks narasi di kiri, serta menyelaraskan kalkulasi parallax mousemove di `components/landing/LandingInteractive.tsx`.
   - Pada viewport mobile/tablet ($< 1024\text{px}$), urutan bertransisi natural: teks narasi dan tab fitur di baris atas (`grid-row: 1`), diikuti langsung oleh panggung display iPad interaktif di baris bawah (`grid-row: 2`).

---

### 22.0 — Arsitektur Status Layanan & Pembatasan Registrasi / Order (Service Availability)

Fitur kontrol ketersediaan sistem terpusat yang dikelola secara dinamis oleh Administrator melalui panel pengaturan Platform (`/admin?tab=settings&sub=platform`):

1. **Empat Mode Ketersediaan Sistem (`ServiceStatusMode`):**
   - **`OPEN` (Buka Normal — Default):** Seluruh pendaftaran akun baru klien (Email + OTP SMTP) dan pembuatan pesanan paket berjalan tanpa batasan.
   - **`CLOSED_ORDER` (Tutup Order / Kuota Penuh):** Pendaftaran calon klien baru ditolak sementara waktu demi menjaga kualitas dan kapasitas pengerjaan. Klien terdaftar tetap bebas login & mengelola undangannya.
   - **`MAINTENANCE` (Pemeliharaan Sistem):** Sistem dalam proses peningkatan atau pemeliharaan berkala. Transaksi dan registrasi baru ditangguhkan.
   - **`COMING_SOON` (Segera Hadir):** Mode pra-peluncuran platform atau pembaruan besar versi berikutnya.
2. **Kunci Konfigurasi Global (`prisma.adminSetting`):**
   - `service_status_mode`: Nilai enum mode aktif (`OPEN`, `CLOSED_ORDER`, `MAINTENANCE`, `COMING_SOON`).
   - `service_status_title`: Judul pengumuman notifikasi kustom.
   - `service_status_message`: Pesan detail penjelasan yang ditampilkan kepada pengunjung.
   - `service_status_reopen_date`: Teks estimasi tanggal dibuka kembali (misal: "15 Oktober 2026").
   - `service_status_contact_wa`: Nomor WhatsApp kontak bantuan atau pendaftaran antrean (waiting list).
3. **Prinsip Isolasi & Invarian Ketat (Zero Side-Effects):**
   - **Tamu Undangan & Resepsionis:** Halaman undangan publik (`/[slug]`), buku tamu, upload kenangan (`/memories`), dan meja check-in resepsionis (`/receptionist`) **100% tetap aktif** dan tidak terpengaruh oleh penutupan pendaftaran.
   - **Portal Administrator:** Admin login (`/admin/login`) dan seluruh manajemen panel admin **100% tetap aktif**.
   - **Klien Lama (Existing Clients):** Pengguna yang sudah memiliki akun di database `User` **tetap diizinkan masuk** via Email + Kata Sandi untuk mengelola undangan mereka di `/dashboard`.
4. **Pertahanan Multi-Lapisan (Defense-in-Depth):**
   - **Lapisan UI/UX:**
     - Landing Page (`/`): Top announcement notice bar luxury di atas navbar berlatar `#18130e` dengan aksen Lux Gold `#C9A227`.
     - Halaman Login (`/login`): Dynamic notice card di atas form login dan alert penolakan spesifik jika calon klien baru mencoba masuk.
     - Halaman Paket (`/packages`): Notice card penjelasan kuota dan tombol pemilihan paket dialihkan ke status nonaktif (disabled) atau konsultasi WhatsApp.
     - Halaman Checkout (`/checkout`): Peringatan order ditutup dan pencegahan submit order baru.
   - **Lapisan Autentikasi (`auth.ts` -> `signIn` Callback):**
     - Memeriksa `getServiceAvailability()`. Jika `!isOpen`, query `prisma.user` untuk memeriksa keberadaan akun. Jika pengguna baru, NextAuth membatalkan registrasi dan meredirect ke `/login?error=RegistrationClosed&mode={mode}` tanpa membuat record di database.
   - **Lapisan Backend API Guard (`/api/orders/create`):**
     - Memvalidasi `getServiceAvailability()`. Jika status bukan `OPEN`, request langsung ditolak dengan HTTP `403 Forbidden` dan pesan JSON kustom, mencegah celah bypass via automated tools atau direct HTTP POST.

---

### 23.0 — Arsitektur Sistem Pemasaran & Mitra Reseller (Kupon Publik, Direct WO Provisioning & Potongan Langsung)

Sistem pemasaran terpusat memisahkan secara tegas antara **Kupon Promo Publik Mandiri** dan **Mitra Reseller / WO (Zero-Debt / Upfront Wholesale Discount)**:

1. **Model Data Relasional (`prisma/schema.prisma`):**
   - **`PartnerAffiliate` (`partner_affiliates`):** Entitas mitra WO/vendor yang login mandiri di `/partner` (cookie sesi bertanda tangan HMAC + `sessionVersion`). Menyimpan profil mitra dan tarif potongan langsung (`commissionType`: `PERCENT` / `NOMINAL`, `commissionValue`). Tidak lagi menambah utang `pendingBalance` atau memerlukan payout baru.
   - **`User.provisionedByPartnerId` & `ClientActivationToken` (`client_activation_tokens`):** Menautkan akun klien yang didaftarkan mitra langsung dari `/partner`, lengkap dengan token aktivasi sekali pakai berlaku **48 jam** (hash HMAC-SHA256) untuk alur `/auth/set-password`.
   - **`PromoCoupon` (`promo_coupons`) & `PromoHold` (`promo_holds`):** Kupon promo publik mandiri (bukan untuk tracking WO) dengan proteksi *row lock* (`SELECT ... FOR UPDATE`) dan masa hold mengikuti `order.expiredAt` (24 jam). Diblokir otomatis (anti-stacking) khusus pada tagihan grosir Mitra WO (`INV-WO-...`), sementara pembelian mandiri klien eks-mitra (`INV-LUX-...`, misal undangan ke-2) tetap bebas memakai kupon promo publik.
   - **`AffiliateCommission` (`affiliate_commissions`):** Dipertahankan *expand-only* sebagai arsip historis semata; tidak ada baris baru yang ditulis oleh `processOrderPaidMarketing()`.

2. **Split Responsibility: Pemisahan Kasir (`/checkout`) dan Pembayaran (`/payment`):**
   - **Halaman Kasir (`/checkout`):** Menampilkan detail paket, kontak WA pembeli, dan penerapan diskon:
     - **Tagihan Grosir Mitra WO (`INV-WO-...`):** Potongan harga grosir mitra (`calculatePartnerWholesaleDiscount`) **hanya** berlaku pada tagihan yang diterbitkan langsung oleh Mitra di `/partner` (`isPartnerWholesaleInvoice`). Pembelian mandiri klien (`INV-LUX-...`, termasuk undangan ke-2 dst. oleh klien eks-mitra) selalu memakai harga normal platform dan tetap dapat memakai kupon promo publik.
     - **Akun Publik & Pembelian Mandiri Klien (`INV-LUX-...`):** Dapat menerapkan kupon promo publik via `POST /api/public/promo/validate` (validasi atomik `SELECT ... FOR UPDATE`, kuota efektif `usageCount + activeHolds`).
     - **Penguncian Tagihan (`/api/payments/checkout/confirm`):** Menolak klien non-admin menyentuh tagihan `INV-WO-...` (`403`), mengunci `amount`, `discountAmount`, `promoCodeApplied`, dan `checkoutConfirmedAt` pada tagihan mandiri, lalu mengarahkan ke `/payment?order={id}`.
   - **Halaman Pembayaran Mandiri (`/payment`):** QRIS dinamis dengan SSE realtime, sinkronisasi `serverTimeOffset`, regenerasi sesi QRIS tanpa kehilangan diskon terkunci, serta jalur transfer manual dengan unggah bukti WebP.

3. **Orkestrasi Pembayaran & Webhook Idempoten (`lib/marketing.ts`):**
   - `settleOrderAsPaid(orderId, data)` (`lib/paymentSettlement.ts`): pintu tunggal transisi `PENDING` -> `PAID` di bawah `pg_advisory_xact_lock` per pengguna dalam satu transaksi Prisma bersama `processOrderPaidMarketing(orderId, tx)`.
   - `processOrderPaidMarketing(orderId, client)`:
     - Mengubah status `PromoHold` menjadi `CONSUMED` (idempoten).
     - Menginkremen `PromoCoupon.usageCount` sebesar `+1` untuk kupon promo publik.
     - **Zero-Debt Policy:** Tidak membuat baris `AffiliateCommission` baru dan tidak menambah `PartnerAffiliate.pendingBalance`.
   - `releaseOrderPromoHold(orderId)`: Melepaskan hold (`RELEASED`) saat pesanan dibatalkan atau kedaluwarsa.

4. **Portal Mitra Self-Service (`/partner`):**
   - Autentikasi mandiri Email + Kata Sandi + OTP 6-digit SMTP (`lib/partnerAuth.ts`, `sessionVersion`).
   - **Direct Client Provisioning (`POST /api/partner/clients`):** Membuat akun klien (`passwordHash: null`), menerbitkan token aktivasi 48 jam, mengirim email co-branded `{Nama WO} × Luxvite` via SMTP (`lib/mailer.ts`), serta menyediakan tombol salin/buka WhatsApp cadangan dan tombol **Kirim Ulang Link Aktivasi** (`POST /api/partner/clients/[id]/resend-activation`).
   - **Data Klien Ditangani & Laporan Transaksi:** Menampilkan daftar klien (status aktivasi, jumlah undangan, order terakhir), laporan transaksi lengkap (Harga Normal → Potongan Mitra → Total Dibayar), total akumulasi penghematan mitra, dan ekspor **CSV Laporan Transaksi**.

---

> **Catatan Arsip Historis:** Catatan audit September 2026 (sebelumnya duplikat bab 24–32 & 17.20–17.22) telah dipindahkan tanpa kehilangan data ke [`docs/archive/CHANGELOG_ARSITEKTUR_2026.md`](./archive/CHANGELOG_ARSITEKTUR_2026.md).

---

## 23. ARSITEKTUR 3 MODE STRUKTURAL ABADI, SUB-ACARA DINAMIS & ISOLASI LINTAS MODE (v7.0.0)

### 23.1 Latar Belakang & Filosofi Desain (3 Mode Struktural + `subEvent` Dinamis)
Platform mengonsolidasikan seluruh jenis perayaan ke dalam **3 Mode Struktural Abadi (`enum EventType`)** ditambah kolom **`subEvent` (`String?`)** yang fleksibel (mendukung preset maupun input teks bebas kustom tanpa perlu mengubah skema database):
1. **`WEDDING` (Pernikahan — 2 Profil + 2 Pasang Orang Tua):**
   - Struktur: Mempelai Pria & Mempelai Wanita (`participantsJson.groom`, `participantsJson.bride`), silsilah kedua pasang orang tua, akad/pemberkatan, resepsi, dan kisah perjalanan cinta (*Journey of Love*).
   - Direktori Fisik: `themes/wedding/{minimalist,modern,traditional}/` (34 tema master).
   - Slot Foto Profil Utama: `GROOM_PHOTO` & `BRIDE_PHOTO`.
2. **`PERSONAL` (Personal & Keluarga — 1 Profil + Orang Tua Opsional + `subEvent` Dinamis):**
   - Struktur: Satu tokoh utama (`participantsJson.person` / `child` / `baby` / `graduate`) beserta nama Ayah & Ibu opsional (`parents.father`, `parents.mother`), serta `subEvent` dinamis (Preset: *Ulang Tahun*, *Khitanan*, *Aqiqah*, *Wisuda*, *Khataman Al-Qur'an*, *Tamatan Ngaji*, *Walimatul Safar*, atau teks kustom bebas hingga 50 karakter seperti *Tedak Siten*, *7 Bulanan*, *Sweet Seventeen*).
   - Direktori Fisik: `themes/personal/{minimalist,modern,traditional}/` (37 tema master).
   - Slot Foto Profil Utama: **`PROFILE_PHOTO`** (`profile-photo.webp`).
3. **`EVENT` (Acara & Event Umum — Non-Personal, Strictly Zero Parents + `subEvent` Dinamis):**
   - Struktur: Entitas acara/organisasi (`participantsJson.event`: `title`, `subtitle`, `organizer`), **murni tanpa silsilah orang tua (`parentsHtml = ""`)**, serta `subEvent` dinamis (Preset: *Corporate*, *Grand Opening*, *Seminar & Workshop*, *Gathering*, *Product Launch*, *Reuni*, *Halal Bihalal*, *Syukuran*, atau teks kustom bebas).
   - Direktori Fisik: `themes/event/{minimalist,modern,traditional}/` (10 tema master).
   - Slot Visual Utama: **`EVENT_PHOTO`** (`event-photo.webp`).

### 23.2 Prinsip Inti Rekayasa & Isolasi Mode
1. **Isolasi Mode Ketat (`isThemeInMode`) & Perpindahan Mode Eksplisit (`CHANGE_INVITATION_MODE`):**
   - Setiap tema terikat ketat pada 1 mode struktural (`WEDDING`, `PERSONAL`, atau `EVENT`). Endpoint `PUT /api/client/invitations/[id]` menolak penggantian `themeId` lintas mode dengan HTTP 400.
   - Setup Wizard Step 3 dan Studio Seksi 1 hanya menampilkan tema dalam mode aktif (`isThemeInMode`) tanpa tab/popup lintas mode (dilengkapi catatan permintaan adaptasi desain ke `/contact`).
   - Selama undangan masih berstatus `DRAFT` (Draf Gratis maupun berbayar), pergantian mode dilakukan eksplisit lewat tombol **Ganti Mode Acara** (`CHANGE_INVITATION_MODE`); setelah `PUBLISHED`, mode terkunci permanen (`403 EVENT_TYPE_LOCKED`).
2. **11 Slot Media Terisolasi per Mode (`enum MediaSlot`):**
   - `LANDING_COVER`, `LANDING_COVER_DESKTOP`, `HOME_PHOTO`, `DESKTOP_SIDEBAR`, `GLOBAL_FIXED_BG`, `GROOM_PHOTO`, `BRIDE_PHOTO`, **`PROFILE_PHOTO`**, **`EVENT_PHOTO`**, `GALLERY`, `CLOSING_COVER`.
   - Mode `PERSONAL` murni menggunakan `PROFILE_PHOTO` dan mode `EVENT` murni menggunakan `EVENT_PHOTO` (seluruh warisan `GROOM_PHOTO` di non-wedding sudah dihapus penuh via migrasi `20261121194500_migrate_single_event_media_slots`).
   - Studio Editor hanya menampilkan input foto untuk slot yang benar-benar dideklarasikan oleh tema aktif (`Theme.mediaSlots` & `isSlotUsed`).
3. **Seksi Cerita / Perjalanan Universal Lintas 3 Mode (`sec7` / `#story` dengan Toggle ON/OFF):**
   - Tersedia di ketiga mode:
     - `WEDDING`: *"Kisah Cinta (Journey of Love)"*
     - `PERSONAL`: *"Kisah & Perjalanan Hidup (Life Story)"* (sangat relevan untuk Wisuda, Ulang Tahun, Khataman, dll.)
     - `EVENT`: *"Tonggak Perjalanan & Riwayat (Milestone)"* (sejarah organisasi, perjalanan komunitas, milestone perusahaan).
   - Klien memiliki kendali penuh untuk menyalakan atau mematikan seksi ini (`featureSettings.showStory`). Jika dimatikan (`showStory: false`) atau daftar babak cerita kosong, seksi `#story` disembunyikan 100% dari hasil render undangan.
   - Di Theme Builder Admin, fitur salin/konversi tema lintas mode (`convertBuilderSpecForEvent`) mempertahankan seksi `story` dan memetakan slot foto profil secara otomatis (`GROOM_PHOTO` $\leftrightarrow$ `PROFILE_PHOTO` $\leftrightarrow$ `EVENT_PHOTO`).
4. **Zero-Leak Convention (Tanpa Kebocoran Istilah Pernikahan):**
   - Saat me-render undangan `PERSONAL` (`composePersonalData`) atau `EVENT` (`composeEventData`), `themeEngine` mengosongkan variabel pengantin (`groomName: ""`, `brideName: ""`) dan menyuntikkan token kontekstual sesuai `resolveSubEventMeta(eventType, subEvent)`.
   - Meta tag HTML, pratinjau sosial WhatsApp, template pesan buku tamu (`waPresets`), dan judul kalender disesuaikan secara dinamis via `resolveInvitationDisplayName()` dan `buildCalendarTitle()`.

### 23.3 Universal Section Engine & High-Fidelity Thumbnail System (v6.3.2)
1. **Showroom Registry & Client Generator Parity:**
   - Seluruh seksi interaktif (`countdownHtml`, `eventSectionHtml`, `gallerySectionHtml`, `giftSectionHtml`, `rsvpSectionHtml`, dan `wishesSectionHtml`) memiliki implementasi lengkap di Showroom Demo Registry (`lib/demoRegistry.ts`) dan Komposer Klien (`lib/themeEngine.ts`).
   - Helper modular `buildUniversalGallerySection`, `buildUniversalGiftSection`, `buildUniversalRsvpSection`, dan `buildUniversalWishesSection` mengeliminasi duplikasi kode serta menjamin ketaatan 100% pada variabel CSS dinamis (`var(--primary)`, `var(--card-bg)`, `var(--text-main)`, dll).
2. **Headless Chrome DevTools Protocol (CDP) Screenshot Engine:**
   - Menggunakan `scripts/generate-all-thumbnails.ts` (`npm run generate:thumbnails`) untuk mengotomatisasi pembuatan thumbnail autentik tanpa memodifikasi template fisik master via native `Page.captureScreenshot`:
     - **Desktop Target**: 1280 × 800 px (Rasio 16:10, DevTools Emulation)
     - **Mobile Target**: 400 × 800 px (Rasio 1:2, DevTools Emulation dengan Touch Emulation & Retina 2x)
     - **Anti-Banding Filter**: Lanczos3 resampling kernel + Sharp WebP Q90 dengan `smartSubsample: true` dan `effort: 4`.
   - **Isolasi Target Bersih**: Setiap tema diproses dalam tab target terisolasi (`Target.createTarget` -> render -> capture -> `Target.closeTarget`), menjamin zero-leak memori dan eksekusi bebas macet.
3. **Pintu Gerbang Kepatuhan Terpadu:**
   - `npm run audit:integrity`: Memverifikasi 100% dari 39 tema di disk memiliki file `thumbnail_desktop.webp` dan `thumbnail_mobile.webp`, merespons HTTP 200, bebas duplikasi hash, dan bersih dari kebocoran teks pernikahan.
   - `npm run test:hygiene`: Menguji ketiadaan kode hex mati (Zero-Hardcode Policy) pada tema dan komponen dinamis.

---

## 24. INVARIAN BISNIS MUTLAK, PAYMENT BARRIER & VPS INFRASTRUKTUR (v6.3.3)

### 24.1 Gerbang Pembayaran Mutlak (*Hard Payment Barrier*)
1. **Aturan Akses Dasbor Klien:**
   - Akses ke `/dashboard`, `/dashboard/invitation/[id]`, `/dashboard/guests`, `/dashboard/rsvp`, `/dashboard/moments`, dan `/dashboard/settings` **DIBLOKIR MUTLAK** bagi pengguna yang belum menyelesaikan transaksi (`status: PAID`).
   - Penanganan pada level client component ([`app/(client)/dashboard/page.tsx`](../app/%28client%29/dashboard/page.tsx)) dan endpoint state ([`app/api/client/onboarding-state/route.ts`](../app/api/client/onboarding-state/route.ts)):
     - Pengguna tanpa pesanan $\rightarrow$ dialihkan otomatis ke `/packages`.
     - Pengguna dengan pesanan `PENDING` $\rightarrow$ dialihkan ke `/payment` (jika checkout terkonfirmasi) atau `/checkout`.
     - Hanya pengguna dengan pesanan `PAID` yang diizinkan masuk ke `/dashboard/setup` lalu ke `/dashboard`.
2. **Aturan Backend Pembuatan Draf ([`app/api/client/invitations/create/route.ts`](../app/api/client/invitations/create/route.ts)):**
   - API memverifikasi kepemilikan record `Order` dengan `status: "PAID"`.
   - Jika order berbayar tidak ditemukan, request pembuatan draf langsung dibatalkan dengan **HTTP 403 Forbidden**. Tidak ada celah bagi pengguna belum bayar untuk membuat draf undangan.

### 24.2 Kontrol Saluran Pembayaran (*100% Admin Controlled*)
1. **Zero Client Decision:**
   - Klien tidak dapat memilih sendiri apakah ingin mentransfer manual atau membayar via gateway.
   - Mode ditentukan tunggal oleh Admin via database `AdminSetting` key `payment_mode`:
     - `"GATEWAY"`: Menampilkan QRIS otomatis Midtrans (atau tautan Snap bila Core API ditolak). Saluran manual transfer disembunyikan secara total.
     - `"MANUAL"`: Menampilkan nomor rekening bank admin & form unggah bukti bayar. Saluran gateway dinonaktifkan.

### 24.3 Multi-Tier In-Memory Caching (v6.3.3)
1. **L1 RAM Cache (`publishedHtmlCache` di `lib/cache.ts`):**
   - Menghasilkan respon HTML undangan terbit dalam waktu < 0.05ms tanpa menyiksa database atau I/O disk saat lonjakan ribuan tamu undangan membuka tautan secara bersamaan.
   - Invalidation otomatis terjadi saat klien menekan tombol *Simpan Perubahan* atau *Publikasi*.
2. **Rate Limiting Multi-Driver (`lib/rateLimit.ts`):**
   - Membatasi brute-force dan spam pada login credentials, RSVP, upload, dan endpoint receptionist dengan counter jendela tetap (*fixed window*). `rateLimitDb` memakai cascade Redis REST (Upstash, bila dikonfigurasi), lalu PostgreSQL UPSERT atomik (`rate_limit_counters`), lalu memori sebagai fallback terakhir. Kunci dibentuk dari IP klien tepercaya (bagian 25.1). Pengecualian: `POST /api/payments/checkout` dan `POST /api/payments/qris/regenerate` dibatasi per pengguna login (`payments_checkout:<userId>`, `payments_qris_regenerate:<userId>`), 15 permintaan per menit per rute, lalu 429.

### 24.4 Infrastruktur VPS Produksi (`luxvite.id`)
1. **Domain:** `https://luxvite.id` via Reverse Proxy Caddy On-Demand TLS + Cloudflare DNS/Proxy.
2. **Process Management:** Cluster PM2 2-instance port 3001, node environment `production`, zero-downtime reloads.
3. **Kontrol Status Layanan:** Kunci `service_status_mode` di `admin_settings` (`OPEN` / `CLOSED_ORDER` / `MAINTENANCE` / `COMING_SOON`) dikendalikan dinamis dari Admin > Pengaturan > Operasional.
4. **Maintenance Automation (OS Crontab Linux):**
   - 02:00 WIB: Pembersihan file draf dan data sementara (`/api/cron/cleanup`).
   - 03:00 WIB: Pencadangan otomatis database PostgreSQL (`/api/cron/backup`).
5. **Pemanggilan cron:** `deploy.sh` menulis `Authorization: Bearer <CRON_SECRET>` ke `data/.cron-auth` (izin 600) dan crontab memakai `curl -H @data/.cron-auth`, sehingga secret tidak tampil di `crontab -l` maupun daftar proses. Nilai dibaca dengan `cut -d '=' -f2-`: sebelum 29 Okt 2026 `-f2` memotong `=` di akhir secret base64 buatan `deploy.sh`, sehingga di server baru backup dan cleanup harian selalu ditolak 401 (ditemukan saat menjalankan `deploy.sh` di sandbox). `deploy.sh` juga berhenti di awal bila `node`, `npm`, `npx`, `pg_dump`, `openssl`, atau `curl` tidak ada, dan memperingatkan bila `ffmpeg` tidak dapat dijalankan.
6. **Pemulihan otomatis proses yang macet:** crontab juga menjalankan `scripts/health-watch.sh` tiap menit. Skrip memanggil `http://localhost:3001/api/health` (timeout 10 detik) dan menjalankan `pm2 restart luxenary-invite` hanya bila tidak ada respons HTTP sama sekali (kode 000) 3 kali berturut-turut, maksimal satu restart per 15 menit. Respons HTTP apa pun, mis. 503 saat database bermasalah, tidak memicu restart. Jejak di `logs/health-watch.log`, status di `data/.health-watch-fails` dan `data/.health-watch-restart`. Skrip tidak mengirim notifikasi; peringatan ke pemilik memerlukan pemantau luar (mis. UptimeRobot terhadap `https://<domain>/api/health`).

---

## 25. Hardening Produksi & Modul Keamanan (v6.3.7, 1 Oktober 2026)

### 25.1 IP Klien Tepercaya & Rate Limiter (`lib/rateLimit.ts`)
1. `getClientIp(req)` hanya membaca header dari proxy yang dipilih env `TRUSTED_PROXY`: `cloudflare` (default) memakai `cf-connecting-ip`; `nginx` memakai `x-real-ip` (nginx wajib menimpanya dengan `$remote_addr`); `none` tidak mempercayai header apa pun. `x-forwarded-for` tidak pernah dipercaya kecuali `NODE_ENV=development`.
2. Tanpa header tepercaya, semua permintaan berbagi satu kunci (`untrusted-origin`), sehingga memutar header tidak menghasilkan kunci limiter baru. Origin sebaiknya juga dikunci di firewall ke IP proxy.
3. Login admin: 5 percobaan **gagal** per IP per 15 menit (`LOGIN_FAILURE_LIMIT`, `lib/rateLimit.ts`). `proxy.ts` hanya memeriksa sisa jatah (`isRateLimitExhausted`), dan `authorize` di `auth.ts` menambah hitungan hanya saat login ditolak. Sebelum 29 Okt 2026 setiap POST dihitung, sehingga login sukses ke-6 dalam 15 menit dari satu IP (misalnya beberapa admin di satu kantor) ditolak 429. Upload klien (`app/api/client/upload/route.ts`) memakai `rateLimitDb` (PostgreSQL atomik, lintas worker PM2 dan reload). `rateLimit()` in-memory hanya tersisa sebagai fallback di dalam `rateLimitDb`.
4. RSVP publik (`app/api/public/rsvp/route.ts`) tidak memakai batas IP (sejak 21 Okt 2026, butir 45): `POST` dibatasi per undangan (`rsvp_post:inv:<id>` 300/menit dan `rsvp_post:invh:<id>` 3.000/jam) dan per undangan + nama tamu (`rsvp_post:name:<id>:<nama>` 3/menit); `GET` daftar ucapan tidak dibatasi dan memakai cache 15 detik per undangan yang dihapus saat RSVP baru diterima.

### 25.2 Pipeline Deploy (`deploy.sh`)
`git pull --ff-only` → `npm ci` → `prisma generate` + `next build` → backup `pg_dump -Fc` ke `data/backups/pre-deploy_<waktu>.dump` (kredensial diteruskan lewat `PGHOST/PGUSER/PGPASSWORD/PGDATABASE` yang dihasilkan `scripts/pg-env.cjs`; parser itu membelah `DATABASE_URL` pada `@` terakhir sehingga password mentah berisi `@`, `#`, atau `/` tetap terbaca, dan password tidak tampil di daftar proses maupun log deploy) → `prisma migrate deploy` (tanpa fallback `db push`) → `prisma db seed` + `themes:sync` + kompilasi demo statis → `pm2 reload` → health check `/api/health` (10 percobaan, 30 detik). Kegagalan `npm ci`, `prisma generate`, atau build memanggil `restore_previous_release` (`git reset --keep $PREVIOUS_COMMIT` lalu `npm ci` dan `prisma generate`) agar kode, `node_modules`, dan klien Prisma kembali cocok dengan build yang masih dilayani PM2; `--keep` menolak bila ada perubahan lokal pada berkas terlacak dan deploy mencetak perintah manualnya (dijaga `__tests__/unit/deployScript.test.ts`). Kegagalan build, backup, atau migrasi menghentikan deploy sebelum PM2 di-reload; health check gagal menandai deploy gagal (exit 1) dan mencetak perintah rollback kode serta lokasi backup pra-migrasi.

### 25.3 Seed vs Sinkronisasi Tema
`prisma/seed.ts` tidak lagi menyentuh tabel `themes` (sebelumnya `deleteMany` pada tema di luar daftar 28 dan menimpa `name`/`isPremium`/`isActive`/`sortOrder`), dan tidak menimpa preset musik yang sudah ada (`update: {}`); nilai `AdminSetting` sejak awal tidak ditimpa. Satu-satunya sumber tema adalah `scripts/sync-themes.ts` (`npm run themes:sync`), yang menjaga `isActive` bila tema sudah ada.

### 25.4 Header Keamanan
`next.config.ts`: `poweredByHeader: false`; `Content-Security-Policy-Report-Only` (default-src `'self'`, script/style `'unsafe-inline'` karena tema memuat skrip dan gaya inline, `fonts.googleapis.com` untuk gaya dan `fonts.gstatic.com` untuk font, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'self'`, `report-uri /api/security/csp-report`). `POST /api/security/csp-report` (`app/api/security/csp-report/route.ts`) hanya mencatat log, dibatasi 8 KB dan 30 laporan/menit/IP. Setelah laporan bersih, naikkan ke `Content-Security-Policy`.

### 25.5 Health Check
`GET /api/health`: publik hanya `{status, timestamp}` (200 atau 503 tanpa pesan error). Dengan `Authorization: Bearer $CRON_SECRET` (dibandingkan `timingSafeEqual`) ditambah `environment`, `uptimeSeconds`, `database.latencyMs`, `memory`, `cacheStats`, `services`. Agen pemantau VPS wajib mengirim header itu.

### 25.6 `featureSettings` NULL (`lib/featureSettings.ts`)
`parseFeatureSettings(raw)` selalu mengembalikan objek (menolak `null`, array, JSON korup dengan log peringatan). Dipakai oleh halaman `/[slug]/memories`, `/[slug]/sharemoment`, `/s/[subdomain]/sharemoment`, `POST /api/public/memories/upload`, dan `/api/client/invitations/[id]/memories`. Pola lama `typeof x === "object" ? x : JSON.parse(x)` mengembalikan `null` untuk NULL dan membuat `fs.showGuestMemories` melempar TypeError (HTTP 500).

### 25.7 Skrip Klien pada HTML Tema
Semua `<script>` inline hasil render harus valid JavaScript. Perbaikan: `catch (err: any)` (sintaks TypeScript) di `lib/themeEngine.ts` dan kutip ganda bersarang di `themes/wedding/modern/starlit-dreams.html` (`luxSubmitRsvp`, kini menyusun ucapan dengan `textContent`, bukan `innerHTML`). Penjaga regresi: `__tests__/integration/inlineScriptSyntax.test.ts` mem-parse seluruh skrip inline untuk 39 tema (terbit, pratinjau, demo).

### 25.8 Backup
Snapshot baru berformat custom `pg_dump -F c` dan berekstensi `.dump` (pulihkan dengan `pg_restore`); `.sql`/`.backup` lama tetap dikenali lewat `isSnapshotFile`, tetapi restore hanya menerima arsip berkepala `PGDMP` (`isCustomFormatDump`); dump teks `.sql` ditolak 400. Kegagalan unggah off-site R2 dicatat `logger.error`, dan `POST /api/cron/backup` menambahkan `warning` pada respons.

### 25.9 Modul Baru yang Sebelumnya Tidak Terdokumentasi
| Modul | Fungsi |
|---|---|
| `lib/adminAuth.ts` | Guard server-side per modul admin: `requireAdminModule(id)`, `requireSuperAdmin()`, `requireAnyAdmin()`; 401 bila bukan admin, 403 bila peran tidak mencakup modul. Modul `settings`, `database`, `team` hanya SUPER_ADMIN |
| `lib/receptionistGuard.ts` | Membaca token sesi resepsionis (`x-receptionist-token` atau Bearer) dan memverifikasinya terhadap PIN undangan saat ini |
| `lib/safeUrl.ts` | `safeExternalUrl`, `normalizeFeatureUrls`, `safeHref`: hanya http/https atau path lokal; skema `javascript:`/`data:` dan `//host` ditolak |
| `lib/safeCss.ts` | `safeCssColor`: hanya hex, rgb()/hsl() numerik, dan nama warna |
| `lib/safeJson.ts` | `jsonForInlineScript`: JSON aman ditanam di `<script>` (meloloskan `<`, `>`, `&`, U+2028/2029) |
| `lib/paymentSettlement.ts` | `isGatewayAmountValid` (nominal gateway harus sama dengan `chargedAmount`; order lama tanpa kolom itu boleh `>= amount`) dan `settleOrderAsPaid` (PENDING→PAID beserta efek marketing dalam satu transaksi) |
| `lib/lifecycleCleanup.ts`, `lifecycleDates.ts`, `lifecycleSettings.ts` | `lifecycleCleanup`: pembersihan siklus hidup (arsip, draf yatim, order lama); `lifecycleDates`: perhitungan masa aktif dari acara utama beserta parsing dan nilai bawaan pengaturan; `lifecycleSettings`: membaca pengaturan siklus hidup dari AdminSetting (server saja) |

Migrasi: `20260930045346_add_order_charged_amount` (kolom `orders.chargedAmount`) dan `20260930120000_lifecycle_cleanup` (hapus kolom `invitations.expiresAt`, bersihkan kunci pengaturan usang, ubah bawaan retensi custom domain menjadi 365 hari).

### 25.10 Paritas Runtime, Reproduksibilitas, dan Status Migrasi Produksi
1. **Runtime produksi:** aplikasi berjalan di Node 22.23 dan npm 10.9 (`/home/amsdev/node22`, dipilih lewat `NODE_BIN_DIR` di `.env`); Node sistem VPS tetap 20.20 karena Wisuda dan pick-your-photo memakai `better-sqlite3` yang dikompilasi untuk Node 20 (NODE_MODULE_VERSION 115) dan gagal dimuat di Node 22. Pengembangan memakai Node 24 dan npm 11. CI (`.github/workflows/ci.yml`) diuji pada matriks Node 22 dan 24 dan menjalankan rantai skrip alur E2E. `package.json` mendeklarasikan `engines.node >= 22.0.0`. `deploy.sh` memakai `NODE_BIN_DIR` untuk `npm ci`, build, dan seed, menjalankan ulang dirinya sekali bila `git pull` mengganti `deploy.sh`, dan mengembalikan `PATH` ke Node sistem sebelum perintah PM2 supaya modul `pm2-logrotate` milik daemon bersama tidak ikut pindah Node.
2. **`overrides`:** `next-auth@5.0.0-beta.32` memiliki `peerOptional nodemailer "^7.0.7 || ^8.0.5"`. Proyek memakai nodemailer 10, yang ditolak `npm ci` di npm 10 (ERESOLVE) tetapi lolos di npm 11. `overrides.next-auth.nodemailer = "$nodemailer"` menyamakannya (provider Email NextAuth tidak dipakai).
3. **`tsx` terkunci:** `tsx` (4.23.15) kini devDependency. Sebelumnya `prisma db seed`, `themes:sync`, skrip uji, `deploy.sh`, dan CI memakainya lewat `npx tsx` yang mengunduh dari jaringan tanpa versi terkunci.
4. **Dependabot:** pembaruan npm mingguan (versi mayor Next/Prisma ditinjau manual) dan GitHub Actions bulanan.
5. **Status migrasi produksi:** migrasi `20260925000000_baseline_clean` sempat tercatat gagal di database produksi (kode 42710) karena skema sebelumnya dibuat lewat `db push`. Skema produksi hanya berbeda dari `schema.prisma` pada dua pernyataan (migrasi `add_order_charged_amount` dan `lifecycle_cleanup`). Penyelesaian: `prisma migrate resolve --applied` untuk `baseline_clean`, `add_event_type`, `add_admin_permissions`, lalu `prisma migrate deploy`. Latihan pada replika skema produksi menghasilkan "Database schema is up to date" dan diff ke `schema.prisma` kosong.

### 25.11 IP klien di produksi, smoke test pasca-deploy, QR lokal, dan tampilan kehadiran

1. **IP klien (F-30, selesai):** Caddy (`/etc/caddy/Caddyfile`) menimpa `X-Real-IP` di dua blok milik aplikasi ini: blok `luxvite.id, *.luxvite.id` memakai `{http.request.header.CF-Connecting-IP}`, dan blok penangkap domain kustom memakai `{remote_host}` serta membuang `CF-Connecting-IP` kiriman klien. `.env` produksi memakai `TRUSTED_PROXY="nginx"`. Terbukti: 12 POST `/api/public/rsvp` dengan `X-Real-IP` palsu berbeda-beda lewat jalur publik menghasilkan 10 kali 200 lalu 429; direktif blok domain kustom diuji pada instance Caddy sementara dengan backend pantul header (belum ada domain kustom di produksi). Sejak 16 Okt 2026 blok `luxvite.id, *.luxvite.id` juga punya `log` sendiri ke `/var/log/caddy/luxvite-access.log` (rotasi 50 MiB, 3 berkas, 72 jam; berisi `Cf-Ray` dan `Cf-Connecting-Ip`, cookie disamarkan Caddy). Sebelumnya blok `log` global hanya menulis log runtime Caddy ke `access.log`, jadi tidak ada jejak permintaan. Log akses hanya merekam permintaan yang lolos handshake TLS; galat 525 Cloudflare (handshake gagal) tidak muncul di sana dan di log runtime tercatat 0 galat handshake. Cadangan konfigurasi sebelum perubahan: `/etc/caddy/Caddyfile.bak-20261016-152551`. **4 Nov 2026 (server luxvite.id):** port 443 terbuka untuk semua (domain kustom), dan blok utama mengisi `X-Real-IP` dari `CF-Connecting-IP` kiriman siapa pun, sehingga permintaan langsung ke IP origin dengan header palsu yang berganti-ganti lolos pembatas laju (32 POST `/api/security/csp-report`, batas 30/menit, semuanya 400 tanpa 429). Kini opsi global `servers { trusted_proxies static <rentang Cloudflare>; client_ip_headers CF-Connecting-IP }` dan `header_up X-Real-IP {client_ip}`; uji ulang yang sama berakhir 429 pada permintaan ke-31, dan permintaan lewat Cloudflare tercatat dengan IP pengunjung asli (kunci `csp_report:<IP publik penguji>`). Cadangan: `/etc/caddy/Caddyfile.bak-20261104-192908`.
2. **Smoke test:** `scripts/smoke-test.sh` (dipanggil `deploy.sh` setelah health check, tidak membatalkan deploy bila gagal) memeriksa health, beranda, login, demo, 404, QR, validasi RSVP demo, tidak ada `X-Powered-By`, dan admin tanpa sesi 401. Hanya memakai undangan demo.
3. **QR lokal:** `GET /api/public/qr?data=...&size=...` membuat QR SVG di server (`qrcode-generator`, UTF-8, data maksimal 600 karakter, ukuran 80-400, 120 per menit per IP) menggantikan `api.qrserver.com` di mesin tema, demo, dan halaman pembayaran. Next.js melarang `react-dom/server` di `app/`, sehingga SVG disusun langsung dari matriks modul. Terbukti terbaca: 5 dari 5 payload (termasuk nama beraksen dan 300 karakter) didekode ulang dengan jsQR dari hasil render. HTML undangan yang sudah terbit sebelum perubahan ini baru memakai QR lokal setelah dibangun ulang.
4. **Tampilan kehadiran:** tab Tamu menampilkan per tamu status konfirmasi (hadir, tidak, ragu, belum menjawab) dan status check-in; beranda dasbor menampilkan "tamu sudah check-in" berdampingan dengan pax rencana hadir; tab RSVP berlabel "Konfirmasi & Doa".
5. **Pembangunan di folder terpisah (F-31, diterapkan 5 Okt 2026):** hasil build tidak dipindahkan; aplikasi dijalankan dari direktori build yang berbeda. Risiko `tsconfig.json` terbukti nyata (Next menulis ulang berkas terlacak itu untuk `distDir` kustom), dan diatasi dengan mendaftarkan `.next-a` dan `.next-b` di `include` dengan format asli. Rincian di butir 16 di bawah.

6. **Pembersihan logika tema berbayar:** kolom `themes.isPremium` dan `themes.price` dihapus (migrasi `20261001120000_drop_theme_price_and_premium`; `price` tidak dibaca kode mana pun, `isPremium` hanya menampilkan lencana "Premium" di pemilih tema klien untuk 8 tema bergaya minimalist). Dihapus juga: toggle dan penulisannya di API admin tema, sinkronisasi tema, API publik tema, dan seluruh dokumen yang menyebut paket sebagai Traditional/Modern/Premium (nama paket yang berlaku: Serenade, Symphony, Eternity; `minimalist`/`modern`/`traditional` hanya kategori gaya). Daftar tema bawaan `DEFAULT_THEMES` beserta seed otomatis saat tabel kosong di `GET /api/admin/themes` ikut dihapus karena menggandakan `npm run themes:sync` dan berisi 16 tema usang; tsc tidak menangkap kolom yang dihapus di objek yang di-spread ke Prisma, sehingga pemeriksaan runtime tetap wajib setiap kali kolom dihapus.
7. **Integritas skema (migrasi `20261001150000_db_integrity_theme_fk_amount_precision`):** `orders.amount` dari `numeric(65,30)` menjadi `numeric(12,2)` (semua kolom uang lain sudah `numeric(12,2)`); `themes.isFeatured` dihapus (tidak dibaca/ditulis kode mana pun); FK `invitations.themeId → themes.id` `ON DELETE RESTRICT` sehingga tema yang dipakai undangan tidak bisa terhapus (`DELETE /api/admin/themes` membalas 409, sync mempertahankannya); FK `affiliate_commissions.payoutExpenseId → expenses.id` `ON DELETE SET NULL`; indeks FK `rsvps.guestId` dan `affiliate_commissions.payoutExpenseId`. Produksi ternyata sudah memiliki `rsvps_guestId_idx` versi parsial (`WHERE "guestId" IS NOT NULL`) dari migrasi hardening lama yang kemudian dipadatkan ke baseline (commit 13cf3c9), sehingga deploy pertama gagal dengan 42P07 (atomik, tanpa perubahan); migrasi kini menjatuhkan indeks itu dan membuat versi penuh. Pelajaran: DB yang dibangun ulang dari berkas migrasi tidak sama dengan DB produksi yang punya riwayat lebih panjang, jadi bandingkan objek produksi (`pg_indexes`, `pg_constraint`) sebelum menambah migrasi. Migrasi menolkan `payoutExpenseId` yatim dan sengaja gagal dengan pesan yang menyebut ID tema bila ada `themeId` yatim; keduanya dibuktikan pada DB sementara dengan data yatim. Perilaku sebelumnya (hapus tema yang dipakai, mengandalkan piring draf `data/drafts/` atau layar "Tema Tidak Tersedia") berubah menjadi penolakan. 
8. **Tautan order, enum, dan kolom tulis-saja (migrasi `20261001160000_order_link_invitation_enums_drop_gateway_ref`):** `orders.linkedOrderId` berisi ID Order (jalur `payments/upgrade`) atau ID Invitation (jalur `checkout-bundle`) sehingga tidak bisa ber-FK, dan route memories tidak pernah menemukan order upgrade dari jalur pertama. Diganti `orders.linkedInvitationId` (FK ke `invitations`, `SET NULL`) yang diisi kedua jalur; migrasi memindahkan data lama (ID Invitation dipakai apa adanya, ID Order dipetakan ke undangan pemilik order itu, sisanya dilepas). Order dasar kini dikenali lewat `orderType = NEW`, bukan `linkedOrderId = null`, sehingga undangan yang terhapus tidak mengubah order add-on menjadi "order dasar". `orders.paymentGatewayRef` dihapus (hanya ditulis, tak pernah dibaca; muatan webhook lengkap ada di `webhook_logs`, persetujuan manual di `admin_audit_logs`). `orders.paymentMethod` menjadi enum `PaymentMethod` (`GATEWAY`, `MANUAL_TRANSFER`) dan `rsvps.status` menjadi enum `RsvpStatus` (`hadir`, `tidak`, `ragu`); skrip uji lama ternyata menulis `ATTENDING` dan `QRIS` yang tidak pernah valid di aplikasi. `guest_memories.mediaType` sengaja belum enum (nilai `IMAGE` dan `PHOTO` bercampur). Respons `GET /api/client/orders/{id}/status` memakai field `linkedInvitationId`.
9. **Audit alur registrasi (1 Okt 2026, dijaga `__tests__/integration/registrationFlow.test.ts`):** (a) `POST /api/public/promo/validate` selalu menolak kupon karena query mentah `SELECT *` mengembalikan kolom enum[] `applicablePlans` sebagai teks `"{}"` (galat `applicablePlans.join is not a function`); kini hanya mengunci baris lewat SQL mentah dan memuat kupon lewat Prisma bertipe. (b) Kode promo hanya berlaku untuk order `NEW`; upgrade dan add-on ditolak di server dan kotak promo disembunyikan di halaman checkout (sebelumnya diskon persen dihitung dari harga paket penuh, bukan dari nominal order). (c) `DELETE /api/public/promo/validate` kini memeriksa kepemilikan order (sebelumnya pengguna mana pun dapat melepas hold promo order orang lain). (d) `POST /api/orders/create`: tahap hapus-lalu-buat diserialkan per pengguna dengan `pg_advisory_xact_lock`; enam permintaan bersamaan sebelumnya menghasilkan enam order `PENDING` dan saling menghapus. (e) `confirm`, `cancel`, pembatalan lunak di `orders/create`, kedaluwarsa otomatis di route status, dan unggah bukti memakai `updateMany` bersyarat status sehingga order yang baru lunas tidak tertimpa menjadi `EXPIRED`/`PENDING`/jumlah baru. (f) `upload-proof` memvalidasi dan memproses file baru (maksimal 10 MB, PDF harus berawalan `%PDF`, gambar harus terbaca sharp, kalau tidak 400) sebelum menghapus bukti lama; sebelumnya file rusak menghapus bukti lama lalu 500. (g) `POST /api/client/invitations/create`: hanya order `NEW` yang lunas membuka hak membuat undangan (order upgrade/add-on sebelumnya cukup untuk membuat undangan kedua), dan `themeId` disimpan dalam bentuk kanonik huruf kecil, termasuk tema bawaan acara saat tidak dikirim (sebelumnya `""`, yang kini ditolak FK dan menghasilkan 500). (h) Penegakan dua mode pembayaran di server (lihat `docs/admin/MANAJEMEN_TRANSAKSI_DAN_GATEWAY.md`); nilai lama `BOTH` dihapus dari default admin dan UI. (i) Galat internal: `cancel` tidak lagi menyembunyikan penyebab di luar produksi, `confirm` tidak lagi membocorkan `error.message` di produksi. (j) Halaman checkout tidak merender tombol "Konfirmasi & Lanjut Pembayaran" bila order gagal dimuat dan menampilkan tombol "Muat ulang" dan "Kembali ke pilihan paket".
10. **Sinkronisasi dua arah dengan gateway (1 Okt 2026, dibuktikan terhadap Midtrans sandbox):** (a) Umur order di jalur gateway mengikuti durasi dinamis `payment_expiry_minutes` (diset admin, 5 sampai 1440 menit): `payments/checkout` meneruskannya ke Midtrans sebagai `custom_expiry` dan menimpa `order.expiredAt` dengan waktu habis QR; saat habis, webhook `expire` (atau route status bila webhook tidak sampai) menjadikan order `EXPIRED`. (b) `POST /api/payments/checkout/confirm`: bila order sudah punya sesi gateway (`snapToken`/`gatewayTxId`) dan nominal berubah (misalnya kupon diterapkan lewat "Ubah Rincian & Kupon Promo") atau metode platform berpindah ke `MANUAL`, transaksi lama dibatalkan di gateway (409 bila ternyata sudah terbayar) lalu `snapToken`, `gatewayTxId`, dan `chargedAmount` dikosongkan; `/payment` kemudian menerbitkan QR baru bernominal benar. Sebelumnya QR lama dikembalikan apa adanya sehingga klien membayar nominal tanpa diskon sementara kupon terpakai. Midtrans menerima `order_id` yang sama setelah transaksi lamanya dibatalkan (diuji di sandbox). (c) Webhook Midtrans dan Xendit mengabaikan `cancel`/`expire`/`deny` dari transaksi yang bukan sesi aktif (`isStaleGatewaySession` di `lib/paymentSettlement.ts`; dicatat `stale_session` di `webhook_logs`), sehingga pembatalan transaksi lama tidak mematikan order yang sudah punya QR baru; pelunasan dari sesi lama tetap diterima bila nominalnya cukup. (d) Halaman `/payment` memuat ulang status saat hitung mundur QR habis (order `EXPIRED` menampilkan layar "Pilih Paket Baru") dan tidak lagi menampilkan galat mentah dari `qris/regenerate` yang menjawab 410 untuk order kedaluwarsa; klaim "Diskon Anda tetap terjaga" pada banner dihapus karena order baru harus dibuat dan promo diterapkan ulang. Dijaga `registrationFlow.test.ts` dan `paymentFulfillment.test.ts` (bagian E).
11. **Setup wizard hanya memudahkan data awal (3 Okt 2026, dijaga `registrationFlow.test.ts`):** (a) Hanya jenis acara yang wajib: state `eventType` di `/dashboard/setup` kosong sejak awal (sebelumnya `WEDDING` terpilih bawaan) dan tombol lanjut nonaktif sampai satu kartu dipilih; `POST /api/client/invitations/create` menjawab 400 ("Jenis acara wajib dipilih.") bila `eventType` kosong atau tidak sah (sebelumnya jatuh diam-diam ke `WEDDING`). (b) Tombol "Lewati Setup (Atur Nanti)" dan `handleSkipSetup` dihapus: tombol itu membuat undangan dari nol tanpa membawa `eventType` yang sudah dipilih sehingga acara Aqiqah/Wisuda/Ulang Tahun menjadi Pernikahan dan tidak dapat diubah (rute `PUT /api/client/invitations/{id}` tidak menerima `eventType`). (c) Validasi pemblokir nama, tanggal, kota, dan tema di langkah 2 sampai 4 dihapus; semuanya boleh dikosongkan dan dilengkapi di Studio Editor, dan tanpa tema server memakai tema bawaan jenis acara (diuji untuk keenam jenis acara dengan payload kosong). Kelengkapan data tetap ditegakkan saat rilis oleh audit pra-rilis `AUDIT_RULES` di `/dashboard/settings` (hanya di klien; rute PUT tidak mengulangnya). Konsekuensi yang diketahui: klien yang mengosongkan nama mendapat `invitationSlug` kanonikal acak `undangan-{randomId}` yang tidak berubah saat nama diisi kemudian.

12. **Perbaikan keamanan dan integritas hasil audit kode (3 Okt 2026, dijaga `previewAccess`, `adminSessionRevocation`, `promoPlanSwitch`, `featureSettingsTamper`, `paymentRecovery`, `paymentFees`, `securityContract`):**
    - **Pratinjau draf:** `?preview=` tidak lagi dipercaya tanpa sesi atau token (lihat bagian pratinjau di atas). Rute publik juga menjawab 410 untuk `TAKEN_DOWN`, dan `GET /api/public/memories/[invitationId]` menjawab 404 untuk `DRAFT`/`TAKEN_DOWN`.
    - **Pencabutan admin:** callback `jwt` di `auth.ts` mengembalikan `null` (sesi berakhir) bila baris `Admin` dari token sudah dihapus. Sebelumnya JWT lama (bawaan 30 hari) mempertahankan `isAdmin` dan role saat login. Mengembalikan objek tanpa `user` dari callback `session` tidak mencabut akses: Auth.js mengisi `user` dari token.
    - **Versi sesi admin (16 Okt 2026; dijaga `adminSessionRevocation.test.ts`, `adminCredentials.test.ts`):** kolom `admins.sessionVersion` (migrasi `20261016100000_admin_session_version`, bawaan 0) disalin ke JWT sebagai `sv` saat login dan dibandingkan pada setiap permintaan admin di callback `jwt`; selisih atau `sv` yang hilang mengakhiri sesi. Versi dinaikkan oleh ganti password sendiri (`PUT /api/admin/profile`), ganti password, peran, atau izin akun lain (`PUT /api/admin/admins/[id]`), `scripts/set-admin-password.ts`, dan penegakan seed. Sebelumnya hanya penghapusan akun yang mencabut sesi, padahal izin dan role tersimpan di JWT 30 hari. Konsekuensi satu kali: JWT admin yang terbit sebelum migrasi tidak membawa `sv`, sehingga semua admin login ulang sekali setelah deploy.
    - **Penegakan password bawaan (16 Okt 2026):** seed (`prisma/seed.ts`) memanggil `disableLegacyDefaultPasswordAdmins` (`lib/adminCredentials.ts`): akun yang hash-nya cocok dengan password bawaan lama diubah menjadi `passwordHash = NULL`, versi sesinya dinaikkan, dan dicatat `ADMIN_DEFAULT_PASSWORD_DISABLED`. `authorize` menolak akun tanpa hash, jadi akun itu tidak dapat login sampai `npx tsx scripts/set-admin-password.ts <email>` dijalankan (password acak 24 karakter ke berkas ber-izin 600, tidak dicetak). `PUT /api/admin/profile` kini menjawab 409 untuk akun tanpa password aktif; string pintas lama `default_admin_password_bypass_check` dihapus.
    - **Promo vs ganti paket:** `orders/create` melepas PromoHold dan mengosongkan `discountAmount`, `promoCodeApplied`, `promoCouponId`, `checkoutConfirmedAt`, `chargedAmount` saat paket berganti (juga pada jalur lomba di dalam transaksi). `checkout/confirm` menolak hold bila paket di luar `applicablePlans` dan membatasi diskon pada harga paket. `DELETE /api/public/promo/validate` setelah konfirmasi mengembalikan order ke harga normal, membatalkan sesi gateway berdiskon, dan mewajibkan konfirmasi ulang.
    - **Add-on berbayar:** `extraMemoriesQuota`, `extraGalleryDays`, `memoriesNotifiedMilestones`, `memoriesNotified80` di `featureSettings` hanya dapat diubah server atau admin (`mergeClientFeatureSettings`, `lib/featureSettings.ts`), pada PUT maupun PATCH. `featureSettings: null` dari non-admin mempertahankan kunci itu. Gating fitur per paket (`gateFeaturesByPlan`) berlaku di PUT dan PATCH. JSON atau `eventData` yang tidak valid ditolak 400, bukan disimpan mentah. PATCH `participantsJson` mengikuti kunci nama inti.
    - **Pemenuhan layanan setelah PAID:** kolom `orders.fulfilledAt` (migrasi `20261003100000_order_fulfilled_at`, order PAID lama diisi `paidAt`) menjadi klaim idempoten di `applyUpgradePlan`; kegagalan melepas klaim dan melempar ulang. Webhook, polling status, dan cron `runStaleDataCleanup` (order PAID tanpa `fulfilledAt` lebih dari 5 menit) mengulangnya. Pembayaran gateway valid untuk order `EXPIRED`/`FAILED` kini dilunasi (`settlementSourceStatuses`), kecuali pengguna sudah punya order paket `NEW` berstatus PAID: kasus itu dicatat `WebhookLog.status = paid_on_closed_order` dan butuh rekonsiliasi manual.
    - **Sesi gateway:** `order_id` Midtrans yang sudah dibatalkan atau kedaluwarsa boleh dipakai ulang (dokumentasi Midtrans, Technical FAQ), sehingga penerbitan ulang sesi tetap memakai ID order yang sama; catatan lama di `orders/create` yang menyebut larangan reuse tidak berlaku untuk transaksi yang sudah di-cancel/expire. Nominal tagihan dan masa berlaku dihitung satu tempat (`lib/paymentFees.ts`) sehingga `payments/qris/regenerate` ikut menambah biaya layanan BUYER. Parameter `gateway` dari klien diabaikan (gateway ditentukan admin). Polling status memanggil `verify(order.gatewayTxId)`, bukan ID order (Xendit membutuhkan ID invoice). `loadGateway` tidak lagi menerima `ipaymu`/`duitku`/`tripay`.
    - **Bukti transfer:** nama berkas memuat 96 bit acak (`proofs/<tanggal>-<pengguna>-<hex>.webp|pdf`).
    - **Permukaan serangan:** `exceedsDeclaredBodySize` (`lib/requestLimits.ts`) menolak body > 8 MB pada upload momen tamu dan > 64 KB pada RSVP sebelum dibaca ke memori; blok `images`/`remotePatterns` dihapus dari `next.config.ts` (tidak ada komponen `next/image`); resolusi custom domain di `proxy.ts` selalu ke `http://127.0.0.1:$PORT` (bukan host dari header `Host`) dan cache dibatasi 2000 entri, sehingga `PORT` wajib sama dengan port `next start` bila bukan 3000.
    - **Skema dan kode mati:** kolom `themes.previewUrl`, `promo_coupons.isSingleUse`, `guests.waSentAt` dihapus (migrasi `20261003110000_drop_unused_columns`); `publishedAt` kini diisi saat transisi DRAFT ke PUBLISHED (bukan saat draf dibuat); `create` tidak lagi mengganti slug/subdomain milik draf sendiri saat dikirim ulang; `subdomain/check` memakai `isSubdomainExpired` dan `subdomain_grace_days`; baris `rate_limit_counters` kedaluwarsa dihapus cron (SQL mentah: filter DateTime Prisma pada kolom `timestamptz` bergeser oleh zona waktu sesi). Handler dan state mati di `app/(admin)/admin/page.tsx` serta deklarasi tak terpakai di `app/api` dan `lib` dibuang (`tsc --noUnusedLocals` untuk `app/api`, `lib`, `auth`, `proxy`: 0).

13. **Arsip di custom domain (3 Okt 2026, dijaga `archivedCustomDomain.test.ts`):** custom domain dibeli klien sendiri dan masa aktifnya mengikuti `retention_custom_domain_days` (365 hari sejak acara utama), sejalan dengan `nas_archive_retention_days` (365). Rute slug (`app/(public)/[slug]/route.ts`) kini mengenali permintaan lewat custom domain undangan itu (`isCustomDomainHost` di `lib/domainUtils.ts`, header Host dengan port dan `www.` diabaikan). Untuk undangan `ARCHIVED` dari custom domain: arsip (NAS) disajikan langsung di domain itu dan TIDAK dialihkan ke portofolio atau domain utama. Bila salinan arsip tidak tersedia (NAS nonaktif atau masa arsip habis), perilaku lama berlaku: portofolio bila ada, selain itu beranda. URL slug dan subdomain tidak berubah: portofolio, arsip, beranda. Salinan arsip hanya dibuat bila `nas_archive_enabled` = true saat undangan diarsipkan; tanpa itu `archiveExpiredInvitation` hanya menghapus HTML terbit, sehingga fitur ini membutuhkan arsip NAS atau folder arsip lokal aktif untuk klien yang memakai custom domain.

14. **Aplikasi hanya mendengarkan di loopback (3 Okt 2026):** pemeriksaan produksi menemukan `next start` mendengarkan di `*:3001` dan port itu terjangkau dari internet (respons aplikasi diterima dari jaringan lain), melewati Caddy dan Cloudflare. Karena `TRUSTED_PROXY=nginx` mempercayai `X-Real-IP` (diisi Caddy dari `CF-Connecting-IP` atau `remote_host`), jalur langsung memungkinkan pemalsuan header itu untuk melewati pembatas laju login dan RSVP. Perbaikan: `ecosystem.config.js` memakai `args: 'start --hostname 127.0.0.1'` dan `deploy.sh` membuat ulang proses PM2 bila `ss -ltn` menunjukkan 3001 mendengarkan di luar loopback (`pm2 reload` tidak membaca ulang argumen). Dibuktikan lokal: terikat `127.0.0.1`, 200 via `127.0.0.1` dan `localhost`, gagal via IP jaringan. Caddy (`localhost:3001`), `ask` TLS on-demand, health check, dan proxy custom domain (`127.0.0.1:$PORT`) tetap berfungsi. Port 5432 hanya loopback. Firewall tidak diubah oleh deploy; menutup 3001 di firewall adalah keputusan operator.

15. **Izin modul pada akses admin ke data klien, kepemilikan RSVP, dan takedown (5 Okt 2026, dijaga `securityContract`, `rsvpValidation`, `invitationTakedown`, `themeWishEscape`, `themeSelectionStyle`):**
    - **Izin modul:** sebelumnya `isAdmin === true` (atau role `ADMIN`/`SUPER_ADMIN`) meloloskan staf mana pun di `/api/client/**`, `/api/payments/**`, `promo/validate`, dan cron admin tanpa memeriksa modul. Sekarang setiap bypass admin memakai `hasAdminPermission(session.user, <modul>)`: `invitations` untuk undangan, tamu, RSVP, media, momen, dan upload; `orders` untuk pesanan, bukti transfer, checkout, dan stream status pembayaran; `custom_domains` untuk `/api/client/custom-domain`; `database` untuk `cron/backup`; `invitations` untuk `cron/cleanup`. Staf `FINANCE` tidak lagi dapat membaca atau mengubah undangan klien, dan staf `SUPPORT` tidak lagi dapat membuka transaksi. `orders/create` tidak diubah: di sana `isAdmin` memblokir admin membuat pesanan, bukan memberi akses.
    - **Kepemilikan RSVP:** `POST /api/public/rsvp` tidak punya akun, jadi nama yang diketik tidak membuktikan pengirim. Saat RSVP dibuat, server menerbitkan token acak (cookie `httpOnly`, `SameSite=Lax`, path `/api/public/rsvp`, 1 tahun, satu cookie per undangan dan nama) dan menyimpan hash SHA-256-nya di `rsvps.editTokenHash` (migrasi `20261005100000_rsvp_edit_token`). Pembaruan RSVP dengan nama yang sama hanya diterima bila cookie cocok; pengirim lain mendapat HTTP 409 dan jawaban asli tidak berubah. Baris lama tanpa token tidak dapat diperbarui dari form publik. Batas yang diketahui: tanpa tautan personal per tamu, siapa pun yang mengirim nama itu lebih dulu memegang RSVP-nya; tamu yang berganti perangkat atau menghapus cookie perlu meminta pengantin.
    - **Takedown:** `POST /api/admin/invitations/{id}/lifecycle` menerima `TAKE_DOWN` (hanya dari `PUBLISHED`/`EVENT_FINISHED`, `reason` wajib maksimal 500 karakter) dan `REOPEN` (hanya dari `TAKEN_DOWN`, kembali `PUBLISHED`), keduanya dalam satu transaksi dengan `admin_audit_logs`, membersihkan cache pencarian dan edge Cloudflare. Tombolnya ada di tab Projek Undangan. Pembaca `TAKEN_DOWN` (rute publik 410, RSVP/galeri ditutup, daftar admin) sudah ada sebelumnya; penetapnya baru ada sekarang.
    - **Skema (migrasi `20261005120000_schema_typing_and_check_constraints`, dijaga `schemaConstraints.test.ts`):** `webhook_logs.status` menjadi enum `WebhookLogStatus` (`received`, `processed`, `amount_mismatch`, `paid_on_closed_order`, `stale_session`; `GET /api/admin/webhooks` menjawab 400 untuk filter di luar daftar), `themes.category` menjadi enum `ThemeCategory`, `orders.paymentMethod` wajib terisi, dan kolom `guest_memories.mediaType` dihapus (hanya ditulis, tidak pernah dibaca; atribut `data-type` yang memakainya di `themeEngine.ts` tidak dibaca skrip mana pun). Enam kolom teks berisi JSON (`participantsJson`, `eventData`, `loveStory`, `bankAccounts`, `featureSettings`, `orders.itemsJson`) kini ditolak database bila bukan JSON (`CHECK ... ::jsonb IS NOT NULL`); `normalizeJsonText` (`lib/jsonText.ts`) membuat route `PUT`/`PATCH`/`create` undangan menjawab 400 untuk `loveStory`, `bankAccounts`, dan `participantsJson` yang bukan JSON, dan string kosong menjadi NULL. Ada 23 CHECK lain: nominal dan saldo tidak negatif, diskon dan komisi persen paling besar 100, `validUntil` tidak sebelum `validFrom`, bulan 1-12, hari jatuh tempo 1-31, jumlah tamu dan kuota tidak negatif. Route marketing admin menjawab 400 untuk input yang akan melanggar aturan itu. Migrasi dijalankan dari database kosong dan dari database berisi: keduanya tanpa selisih (`prisma migrate diff`). Penemuan sampingan: `GET /api/public/themes` (jalur penyembuhan tabel tema kosong) menulis kolom `previewUrl` yang sudah dihapus pada 3 Okt, sehingga akan gagal; baris itu dibuang. Sengaja belum diubah: kolom JSON-di-teks belum `jsonb` (puluhan titik baca-tulis, dikerjakan setelah ada data klien) dan `orders.snapToken` masih menampung sesi QR (JSON) atau URL checkout (dikerjakan setelah uji sandbox Midtrans).
    - **Tema:** `vintage-forest` menyisipkan nama dan pesan tamu mentah ke `innerHTML`; kini memakai `textContent`. Delapan tema lain sudah meng-escape sebelumnya, dan `themeWishEscape.test.ts` sekarang juga menolak interpolasi `${name}`/`${message}`/`${count}` di template literal `innerHTML`. QR memang sudah dibuat di server sendiri (`api.qrserver.com` nol kemunculan, dijaga `qrEndpoint.test.ts`).

16. **Alert, deploy tanpa jendela error, dan CSP (5 Okt 2026, dijaga `heartbeatScripts.test.ts`):**
    - **Heartbeat ke pemantau eksternal:** `scripts/health-watch.sh` (tiap menit) mengirim `GET <HEALTHCHECK_PING_URL>` bila `/api/health` menjawab 200 dan `<URL>/fail` bila tidak; `scripts/cron-backup.sh` (menggantikan `curl` langsung ke `/api/cron/backup` di crontab, 03:00) mengirim ke `HEALTHCHECK_BACKUP_PING_URL` hanya bila snapshot dibuat dan terunggah off-site (respons `success:true` tanpa `warning`); auto-backup yang dimatikan, galat HTTP, atau unggahan R2 yang gagal dilaporkan `/fail` dan skrip keluar dengan kode 1. Layanan pemantau (healthchecks.io atau yang berpola sama) yang memberi tahu pemilik, termasuk saat seluruh server mati, sesuatu yang tidak dapat dilakukan skrip di server itu sendiri. URL dibaca dari lingkungan atau `.env`, tidak pernah dicetak atau dicatat di log, dan kegagalan mengirim tidak menggagalkan skrip. Tanpa URL, tidak ada yang dikirim. Pemilik perlu membuat dua check dan mengisi dua variabel (lihat `.env.example`).
    - **Deploy tanpa jendela error (F-31):** `next.config.ts` memakai `distDir: process.env.NEXT_DIST_DIR || ".next"`. `deploy.sh` membaca penanda `data/.dist-dir`, membangun ke direktori yang tidak aktif (`.next-a` atau `.next-b`, dibersihkan dulu) selagi aplikasi lama tetap melayani dari direktori aktifnya, menulis penanda baru hanya setelah migrasi berhasil, lalu me-reload PM2 (`ecosystem.config.js` membaca penanda untuk `NEXT_DIST_DIR`; jalur `reload --update-env` memakai variabel yang di-export). Direktori sebelumnya dibiarkan untuk rollback cepat (perintahnya dicetak saat health check gagal); direktori `.next` lama dihapus setelah deploy pertama yang sehat. Typecheck build memakai `tsconfig.next-a.json` atau `tsconfig.next-b.json` (dipilih `typescript.tsconfigPath` di `next.config.ts` dari `NEXT_DIST_DIR`), masing-masing hanya memuat tipe rute direktori build-nya sendiri; `tsconfig.json` (dev, IDE, `tsc --noEmit`) mengecualikan keduanya. Sebelumnya `tsconfig.json` memuat tipe ketiga direktori, sehingga deploy 10 Okt 2026 gagal di tahap TypeScript (`TS2307 Cannot find module '../../app/demo/preview/route.js'` dari `.next/types/validator.ts` milik build aktif yang lebih lama); setiap rilis yang menghapus rute akan gagal dengan cara yang sama. Dibuktikan lokal dengan proses PM2 bernama khusus: start dari `.next-a`, `reload --update-env` ke `.next-b`, dan aplikasi tetap sehat setelah `.next-a` dihapus. Yang belum dibuktikan: urutan lengkap `deploy.sh` di VPS (deploy pertama dengan skema ini perlu dipantau). Menjalankan `next start` manual di server kini butuh `NEXT_DIST_DIR=$(cat data/.dist-dir)`.
    - **CSP:** 10 tema memuat stylesheet dari `fonts.googleapis.com` dan 5 memuat font dari `fonts.gstatic.com`, yang dilarang kebijakan lama; keduanya ditambahkan ke `style-src` dan `font-src`. Pada 16 Okt 2026 uji browser di luxvite.id menunjukkan beacon Cloudflare Web Analytics (`static.cloudflareinsights.com/beacon.min.js`, disisipkan Cloudflare, bukan kode aplikasi) melanggar `script-src`; host itu kini ditambahkan ke `script-src` dan dijaga `__tests__/unit/cspHeaders.test.ts`. Mode tetap Report-Only: menaikkannya ke enforce tanpa pemeriksaan runtime berisiko merusak unggah foto tamu (`connect-src` tidak mengizinkan `blob:`/`data:`), pekerja berbasis `blob:`, atau alur Midtrans. Syaratnya: laporan produksi bersih dan uji kamera, unggah momen, serta pembayaran di browser.

17. **Penelanan galat (`catch` kosong) di sisi server dirapikan (5 Okt 2026, dijaga `auditActor.test.ts` dan `fsSafe.test.ts`):** `catch` tanpa penanganan turun dari 153 menjadi 87 (yang tersisa: 26 di skrip browser yang dibangkitkan `themeEngine.ts`/`renderTemplate.ts`, dan komponen React yang butuh uji tampilan). Temuan nyata, bukan sekadar gaya: (a) log audit buka/kunci darurat undangan selalu ditulis atas nama `prisma.admin.findFirst()` (admin pertama di tabel), bukan admin yang bertindak; kini memakai `originalAdminId ?? id` dan satu transaksi dengan perubahannya. (b) Log audit pengeluaran memakai `adminId` string `"admin"` yang melanggar FK dan galatnya ditelan, jadi tidak pernah tertulis; kini transaksi bersama pengeluaran. (c) `backup_path` dibaca di 7 tempat dengan galat database ditelan (backup diam-diam pindah ke lokasi bawaan); kini satu fungsi `readBackupPathSetting()` yang melempar galat. (d) Gagal menghapus salinan R2 saat hapus atau rotasi snapshot dahulu tidak meninggalkan jejak (snapshot lama menumpuk, penghapusan dilaporkan `success: true`); kini dicatat `logger.error`. (e) Gagal membaca `active_payment_gateway` jatuh ke Midtrans tanpa jejak, bahkan bila admin memilih Xendit; kini `logger.error`. (f) Pembangunan ulang HTML terbit setelah hapus memori, purge Cloudflare setelah ubah aset demo, notifikasi SSE, pembacaan pengaturan NAS dan batas unggah, serta JSON data demo yang rusak kini dicatat `logger.warn`. Penghapusan berkas memakai `removeIfExists` (`lib/fsSafe.ts`): hanya "tidak ada" yang wajar, galat izin atau I/O dicatat. `catch` yang memang mengharapkan kegagalan (DNS tanpa record, `controller.close()` pada stream tertutup, body opsional, `snapToken` berisi URL) diberi alasan tertulis. `reports/*` (keluaran skrip QA) tidak lagi dilacak git.
18. **Pelaku audit tunggal dan otorisasi hapus klien (5 Okt 2026, dijaga `auditActor.test.ts`, 9 tes):** pelaku setiap catatan `admin_audit_logs` kini berasal dari satu fungsi `adminActorId(session)` (`lib/adminAuth.ts`, `originalAdminId ?? id`). Temuan nyata: (a) setujui dan tolak order manual serta aktivasi custom domain mencari admin lewat email session; saat sesi remote email itu milik klien, sehingga catatan audit dilewati diam-diam. Kini ditulis atas nama admin asli, satu transaksi dengan perubahannya (tolak order, aktivasi domain), atau atomik bersama webhook log setelah pelunasan (setujui order; kegagalannya `logger.error`). (b) `DELETE /api/admin/users` (hapus permanen klien beserta undangan dan media) hanya memeriksa `isAdmin`, sehingga staf SUPPORT/FINANCE tanpa modul `users` dan sesi remote lolos, dan tidak ada catatan audit. Kini wajib modul `users` dan bukan sesi remote (sama dengan GET), baris DB dihapus bersama catatan `DELETE_CLIENT` dalam satu transaksi, baru berkas fisik dibersihkan. (c) Cek "tidak boleh menghapus/menurunkan akun sendiri" di `admins/[id]` membandingkan dengan `session.user.id`, yang saat sesi remote adalah ID klien; Super Admin bisa menghapus akunnya sendiri dari sesi remote. Kini memakai `adminActorId`, dan buat/ubah/hapus admin satu transaksi dengan auditnya. (d) Lima route klien/pembayaran (`client/guests/[id]`, `client/media/[id]`, `client/invitations/[id]/memories`, rilis promo, `payments/qris/regenerate`) mengembalikan `err.message` mentah ke klien tanpa mencatat apa pun di server; kini `logger.error` dan pesan umum. Cast `session.user as any` di `app/api` (43) dihapus karena `Session` sudah diaugmentasi (`types/next-auth.d.ts`); cast `any` di jalur uang (checkout, upgrade, status-stream, webhook Midtrans/Xendit, `upgradeHelper`) diganti tipe Prisma. `console.log` server di `lib/` diganti `logger` terstruktur. Penilaian struktur menyeluruh: `docs/archive/AUDIT_STRUKTUR_KODE_2026-10-05.md`.
19. **Rekening palsu di undangan, path traversal, dan galat route seragam (6 Okt 2026, dijaga `giftSectionNoFallback.test.ts`, `pathTraversal.test.ts`, `routeError.test.ts`, `envCheck.test.ts`):** (a) `composeWeddingData` (`lib/themeEngine.ts`) menyisipkan rekening tetap "BCA 7330497518" atas nama mempelai ke seksi hadiah undangan terbit bila mempelai tidak mengisi rekening, QRIS, maupun alamat; tamu bisa mentransfer ke rekening yang bukan milik mempelai. Kini tidak ada rekening cadangan dan seksi hadiah tidak dirender bila datanya kosong. HTML yang sudah terbit dibangun ulang dengan `npx tsx scripts/rebake-fallback-bank.ts --apply` (tanpa `--apply` hanya menampilkan daftar). Halaman bayar menampilkan "-" alih-alih "BCA" bila nama bank belum diatur. (b) Path traversal: `DELETE /api/admin/portfolio?clientName=` diteruskan ke `fs.rm(..., { recursive: true })` (staf bermodul portofolio dapat menghapus direktori di luar `public/portfolio`); `demo-asset` (`themeId`, `slot`) dan `demo-data` menulis/menghapus berkas di luar `public/demo`; route publik `/portfolio/[slug]` dan `/demo/[theme]/[file]` dapat membaca berkas `.html`/media di luar foldernya (termasuk draf di `data/drafts`). Semua segmen path dari URL kini divalidasi `isSafePathSegment` (`lib/fsSafe.ts`), juga di `deletePortfolio` dan `compileAndSaveStaticDemo`. (c) `GET /demo/preview?id=` merender undangan apa pun (termasuk draf dan yang di-take-down) tanpa pemeriksaan akses dan mengirim stack trace saat galat; route ini tidak dipakai aplikasi dan dihapus. (d) Seluruh route admin memakai `requireAdminModule` (staf yang login tetapi tanpa modul kini 403, bukan 401). Seluruh `catch` terakhir route memakai `routeError` (`lib/routeError.ts`): `HttpError` diteruskan, pelanggaran unik Prisma menjadi 409, baris hilang 404, galat lain dicatat `logger` + diteruskan ke Sentry bila `SENTRY_DSN` diisi, dan di produksi pesan internal diganti pesan umum. Pesan validasi promo kini `HttpError(400)` sehingga galat database tidak lagi keluar sebagai 400 berisi pesan Prisma. `console.*` sisi server tinggal 0 (kecuali `lib/participantUtils.ts` yang ikut ke browser). Penyisiran terpisah menemukan 22 `catch` route lain yang membalas 500 tanpa mencatat apa pun (RSVP publik, resepsionis, pengaturan admin, daur ulang subdomain, backup cron, dan lain-lain); semuanya kini lewat `routeError` atau `logger`. (e) Unggahan momen tamu yang ditolak karena kuota penuh tidak pernah dibersihkan (`deleteFile` dipanggil dengan path relatif, bukan URL); kini memakai URL hasil unggah. `try/catch` di sekitar `deleteFile` dibuang karena fungsi itu tidak pernah melempar. (f) `instrumentation.ts`: `checkServerEnv` (`lib/env.ts`) memeriksa env saat start; tanpa `DATABASE_URL` atau `AUTH_SECRET` server produksi menjawab 500 dengan penyebab tertulis di log, kekurangan lain (kredensial R2, `PIN_ENCRYPTION_KEY`, nama variabel salah ketik seperti `S3_BUCKET`) dicatat sebagai galat; `onRequestError` meneruskan galat render dan server action ke pelacak galat. (g) Klien: melepas promo di checkout kini hanya menghapus promo dari tampilan bila server berhasil melepasnya (sebelumnya harga di layar bisa berbeda dari tagihan); gagal hapus momen dan gagal memuat daftar snapshot backup kini diberi tahu ke pengguna.
20. **Kartu QR klien mengikuti jenis acara, dan enum `OrderStatus` tanpa `FAILED` (6 Okt 2026, dijaga `clientInvitationEventType.test.ts`):** (a) `PrintableQRCardModal` (kartu QR cetak) dan `GuestOpeningSetupModal` (pratinjau layar pembuka tamu) di `/dashboard/moments` membangun judul dari `groomNickname & brideNickname`, sehingga undangan non-pernikahan tercetak "MEMPELAI PRIA & MEMPELAI WANITA". Penyebab utama: `GET /api/client/invitations` tidak mengirim `eventType` dan `participantsJson`. Kini keduanya dikirim dan kedua modal memakai `resolveInvitationDisplayName` (`lib/invitationUtils.ts`), helper yang sama dengan halaman tamu `/[slug]/sharemoment`. Nama berkas unduhan memakai `invitationSlug`. Kalimat di `DisposableCameraViewfinder` ("pengantin dan keluarga", "momen pernikahan ini") dan label foto layar pembuka dibuat netral. Respons `PATCH /api/client/invitations/[id]` memakai `include`, jadi `eventType` tidak hilang setelah menyimpan. Belum diubah: halaman demo `/demo/sharemoment` (nama tetap "Raditya & Alana", parameter `?theme=` diabaikan) dan `/demo/[theme]/sharemoment` (hanya BIRTHDAY dibedakan). (b) Enum `OrderStatus` kini `PENDING`/`PAID`/`EXPIRED`. `FAILED` terakhir ditulis route tolak sampai commit `ea9595d`; migrasi `20261006100000_drop_order_status_failed` memetakan baris lama: ditolak admin (ada `rejectReason`) menjadi `PENDING` dengan bukti dikosongkan, gagal gateway menjadi `EXPIRED`, lalu membuat ulang tipe enum. Pembaca `FAILED` dibuang dari 12 berkas (admin orders/overview, checkout, status-stream, onboarding-state, upload-proof, `paymentSettlement`, `upgradeHelper`, `lifecycleCleanup`). Hasil `verify()` gateway tetap bernilai `FAILED` karena itu hasil gateway, bukan status order.
21. **Kontrak QR check-in, inisial QR, dan tamu umum (6 Okt 2026; dijaga `checkinQr`, `receptionistScan`, `qrSvg` unit test serta `receptionistWalkIn` integration test):** (a) Kontrak `LUX|<id undangan>|<nama>[|<kategori>]` ada di satu modul, `lib/checkinQr.ts`, yang dipakai pembuat QR (`lib/themeEngine.ts`, `lib/renderTemplate.ts`), pemindai, dan rute scan. Regresi sebelumnya (commit `4c0ee61`): QR hanya memuat nama, sedangkan pemindai dan rute scan mengharuskan `LUX|` sehingga QR sah ditolak. (b) `GET /api/public/qr` menerima `mark` (maksimal 2 huruf/angka); `lib/qrSvg.ts` memakai koreksi level H dan menggambar lingkaran putih seluas 22% lebar QR berisi inisial. `qrInitials` menentukan inisial: pernikahan 2 huruf mengikuti `displayOrder`, acara tunggal 1 huruf dari nama utama (gathering dari judul acara). Keterbacaan diuji dengan ZXing pada ukuran tampil 160 px; ZXing gagal sesekali pada raster sangat besar bahkan untuk QR tanpa inisial, sehingga uji tidak memakai raster besar. (c) `POST /api/receptionist/scan` menolak hanya QR acara lain dan QR yang sudah check-in. Nama tak terdaftar dibuat lewat `findOrCreateWalkInGuest` (`lib/walkInGuest.ts`): pencarian nama tanpa membedakan huruf besar/kecil, kategori selalu `UMUM`, token `OTS-<id undangan>-<waktu>-<hex>`, ulang hingga 5 kali pada bentrok `P2002` (slug atau balapan dua perangkat) dan memakai baris yang sudah ada bila nama sama. (d) Pemindai (`ReceptionistScannerClient`) offline-first: keputusan per pemindaian di `resolveScan` (`match`, `walkin`, `wrong-event`, `invalid`, `ambiguous`, `unknown`), penggabungan daftar server dengan perangkat di `mergeServerGuests` (tamu umum yang belum tersinkron dan penanda check-in lokal dipertahankan), nama kembar diberi akhiran `nextDuplicateName`, status terbaru dibaca lewat ref agar sinkronisasi tidak menimpa pemindaian yang terjadi saat permintaan berjalan, dan sinkronisasi berhenti saat 429. (e) Terbukti di peramban nyata terhadap server build produksi dan basis data uji: QR di dashboard Momen terdekode `http://tamu.example.test/sharemoment` dengan inisial RD, dan PNG kartu cetak 2480x3508 yang diekspor tetap memuat QR yang terbaca. (f) Bug hasil audit 6 Okt 2026 diperbaiki pada butir 22.
22. **Perbaikan bug audit dan dasbor klien ramah HP (8 Okt 2026; dijaga `knownBugs.test.ts`, `featureSettings.test.ts`, `registrationFlow.test.ts`):** (a) `DELETE /api/client/invitations/[id]/memories` membaca `memoryId` dari query atau body JSON (dashboard Momen mengirim body). (b) Validasi kamera disatukan di `lib/featureSettings.ts` (`MEMORIES_FILTER_IDS`, `isValidMemoriesFilter`, `isValidShotsQuota`, `keepValidMemoriesSettings`): PATCH Momen menolak nilai tidak sah dengan 400, sedangkan PUT/PATCH undangan mengembalikan nilai tidak sah ke nilai tersimpan; `memoriesFilter`/`memoriesShotsQuota` tidak lagi disalin mentah lewat `allowedFields`. Dashboard Momen membatalkan perubahan optimistis bila server menolak. (c) `lib/customDomainDns.ts` (`checkDomainPointsToPlatform`) dipakai rute admin `check-dns` dan `POST /api/client/custom-domain`; klien hanya dapat menyimpan domain yang DNS-nya mengarah ke `cname_target` (CNAME persis, setelah titik akhir dibuang) atau `server_public_ip` (A record), selain itu 422. Pencocokan CNAME lama memakai `includes` dua arah sehingga `target.penyerang.com` ikut lolos. (d) `getInvitationLockStatus` tidak mengunci DRAFT karena tanggal lampau; PUT yang menerbitkan undangan bertanggal lampau ditolak 400; input tanggal wizard memakai `min` hari ini. (e) `POST /api/client/invitations/create` menolak penggantian `eventType` draf (409), karena tema dan label draf dibangun untuk jenis acara semula. Rute ini juga tidak lagi menulis "Lokasi Acara di {kota}"; kota menjadi `address` dan `location` kosong sehingga aturan audit publikasi "location" benar-benar meminta nama tempat. Audit publikasi (`settings/page.tsx`) menampilkan semua aturan yang gagal sekaligus. (f) Buku tamu: POST dan PUT menolak nama yang sudah ada tanpa membedakan huruf besar/kecil, impor massal melewati nama kembar (`skippedNames`) dan memberi sesi bawaan "Akad & Resepsi" hanya untuk WEDDING, DELETE menolak tamu yang sudah check-in (409, kecuali admin), dan `GET /api/client/guests/[id]` tidak lagi menelan galat menjadi `[]`. (g) Rute unggah kamera menghitung awal sesi dengan zona waktu sesi (`resolveEventTimezone`), dan pesan sesi berikutnya memakai zona sesi, bukan "WIB". (h) Mobile: konstanta `WIZARD_ACTION_BAR` (sticky di bawah, statis mulai `sm`), dock bawah `app/(client)/dashboard/layout.tsx` berlabel dengan lebar `calc(100% - 1.5rem)` maks 360 px dan tombol `flex-1` (tanpa luapan di 320 px), Buku Tamu memakai `flex-col` dengan kartu Resepsionis `order-last` di HP dan kartu ringkasan `hidden sm:grid`, target sentuh utama ≥44 px, input pencarian dan tagline `text-base` di HP (cegah zoom iOS). Manifest PWA memakai `theme_color`/`background_color` `#faf8f5` sama dengan `themeColor` aplikasi.
23. **Jadwal terima tamu sebagai patokan tunggal (8 Okt 2026; dijaga `lifecycleDates.test.ts`, `registrationFlow.test.ts`, `knownBugs.test.ts`):** (a) `getPrimaryEvent` kini memakai sesi `isPrimary` apa adanya; bila sesi itu belum bertanggal hasilnya `null` (sebelumnya diam-diam memakai sesi lain yang bertanggal). Undangan lama tanpa penanda tetap memakai sesi pertama yang bertanggal. (b) `POST /api/client/invitations/create` menulis `isPrimary` (Resepsi untuk WEDDING, satu-satunya sesi untuk acara lain) dan field `timezone` di setiap sesi; sebelumnya zona waktu hanya tersimpan sebagai akhiran teks jam sehingga hilang bila jam kosong. Riwayat: rute ini tidak pernah menulis `isPrimary` (`git log -S isPrimary`), sehingga server menandai sesi pertama (Akad) pada simpan pertama. (c) PUT undangan: klien tidak dapat menerbitkan undangan tanpa tanggal jadwal terima tamu (400), karena tanpa patokan `computeLifecycleDates` bernilai null dan seluruh konsumen (`lifecycleCleanup`, `isSubdomainExpired`, `resolve-custom-domain`, jadwal kamera) melewatinya sehingga undangan aktif selamanya. Setelah terbit, jadwal tidak dapat dikosongkan (403) walau kunci darurat dibuka. (d) `composeBirthdayData`, `composeKhitanData`, `composeAqiqahData`, `composeWisudaData`, `composeGatheringData` (dibuat 26 Sep pada `8964b7c`) membaca `events[0]`; kini memakai `getPrimaryEvent` seperti `composeWeddingData`, dan tanggal contoh ("Sabtu, 12 Desember 2026" dan sejenisnya) diganti "Tanggal belum ditentukan". (e) Studio Editor menandai sesi pertama saat memuat undangan lama tanpa penanda (sama dengan normalisasi server), dan audit publikasi di Pengaturan memakai `getPrimaryEvent` untuk aturan tanggal dan tempat. (f) Buku Tamu: form tambah tamu tidak lagi terisi "Akad & Resepsi"; teks WhatsApp dan pratinjau template memakai sesi bawaan "Akad & Resepsi" untuk pernikahan dan judul sesi jadwal terima tamu untuk acara lain. (g) `GET /api/admin/overview` mengirim `staleDraftCount` (draf yang `updatedAt` lebih dari `STALE_DRAFT_DAYS` = 90 hari) dan dasbor admin menampilkannya sebagai badge "Draft >90 hari". Draf tidak masuk siklus hidup (cleanup hanya memproses undangan terbit) dan sengaja tidak dihapus otomatis karena klien sudah membayar. (h) Form login admin terverifikasi di peramban (submit form sungguhan menghasilkan sesi admin); kegagalan pada uji sebelumnya berasal dari alat uji (klik koordinat dan origin `127.0.0.1` vs `AUTH_URL` localhost).
24. **Simulasi klien sampai terbit dan fitur hari H (9 Okt 2026; dijaga `knownBugs.test.ts` blok PIN, `addonPurchase.test.ts`):** Simulasi di build produksi lokal + DB uji, viewport 375 px: wizard, 16 seksi editor dengan unggahan nyata, Pengaturan, audit, terbit, undangan publik, buku tamu, resepsionis, kamera tamu, galeri tamu, Momen, top-up. (a) `themes/wedding/minimalist/kalandra.html` memakai `{{eventCardsHtml}}` sejak dibuat (`2c449ce`, 26 Agt) sedangkan mesin hanya menghasilkan `eventDataHtml`, sehingga rangkaian acara tidak pernah dirender; kini `{{eventDataHtml}}` dalam pembungkus `.events-stack` (pembungkus lama `.events-grid` tidak punya aturan CSS). Pemindaian token template vs kunci composer menemukan pola serupa di ±19 tema lain (mis. `openBtnText`, `galleryItemsHtml`, `groomIg`); ditangani terpisah. Catatan operasional: salinan template per undangan `data/drafts/<id>.html` hanya ditulis `renderTemplate` saat belum ada, jadi perbaikan template master tidak sampai ke undangan lama sampai salinannya dihapus dan HTML terbit dibangun ulang; di produksi cache template master juga di memori proses (`masterTemplateCache`), sehingga perlu restart. (b) `updateEventItem` di Studio Editor tidak lagi mengurutkan daftar saat tanggal berubah (kartu dirender per indeks, `key={idx}`, sehingga isian berikutnya masuk ke sesi lain; terbukti: tempat Mappacci tersimpan ke Resepsi). Server tetap mengurutkan kronologis saat simpan. (c) `STAFF_PIN_PATTERN` (`lib/invitationUtils.ts`, `^[A-Za-z0-9]{4,10}$`) dipakai PUT undangan (400) dan form/audit Pengaturan; nilai berformat ciphertext tidak lagi disimpan mentah (`isPinEncrypted` dibuang dari rute). Batas `verify-pin` 30 percobaan/15 menit hanya berarti bila ruang tebakan cukup besar. (d) `ReceptionistScannerClient`: `syncOfflineQueue` kini `useCallback` dengan kunci `isSyncingRef`, dipicu otomatis saat antrean bertambah, pada event `online`, dan tiap 30 detik; antrean akhir dihitung ulang dari `queueRef` sehingga check-in yang masuk selama sinkronisasi tidak hilang (sebelumnya disalin di awal lalu ditimpa), dan berhenti pada 429/401. Sebelumnya sinkronisasi hanya lewat tombol badge, sehingga `isTokenRedeemed` tidak pernah sampai ke DB bila petugas tidak mengetuknya. `tableLabel` mencegah "Meja Meja 3". Di bawah `md`: halaman boleh bergulir, judul tengah header disembunyikan, input `min-w-0` dan tombol CARI `shrink-0`; tata letak `md` ke atas (tablet/laptop) tidak berubah. Jalur kamera memakai `processScanToken` yang sama dengan scanner fisik. (e) `/[slug]/sharemoment` dan `/s/[subdomain]/sharemoment` memakai `getPlanMemoriesQuota` untuk bawaan `shotsQuota`/`maxContributors` (sebelumnya 5/100 tetap, sedangkan `POST /api/public/memories/upload` dan dasbor Momen memakai paket: TIER_3 15/200). (f) Buku Tamu: nomor meja tampil di daftar (sebelumnya hanya di pratinjau impor CSV), nama tamu `line-clamp-2`, pesan galat server ditampilkan di dalam modal tambah tamu (`addError`), input modal `text-base` di HP. (g) `app/payment/page.tsx`: kegagalan `POST /api/payments/checkout` disimpan di `gatewayInitError` dan ditampilkan dengan tombol "Coba Lagi" (sebelumnya "Menyiapkan sesi pembayaran..." selamanya). (h) Dasbor Momen menulis alasan ZIP nonaktif di HP (`title` tidak tampil di layar sentuh); notifikasi "momen baru" di galeri tamu `pointer-events-none` selama tersembunyi (sebelumnya menutupi area ketuk 187x56 px). (i) Label editor Hero Kiri Desktop, Penutup, Latar Belakang Global tidak lagi "(Opsional)" karena audit publikasi mewajibkannya (aturan dibuat `295806b`, label "Opsional" ditambahkan belakangan di `70bea08`). (j) `addonPurchase.test.ts`: perpanjangan ditolak di luar H-7, diterima di H-7 dan lunas menambah tepat 30 hari, perpanjangan kedua ditolak; upgrade TIER_2→TIER_3 menagih selisih harga dan menaikkan `planType` order induk; turun/sama paket ditolak. Top-up diuji di peramban: lunas menambah `extraMemoriesQuota` 100 (kuota 500→600) dan persetujuan kedua ditolak 400.
25. **Konsistensi mesin tema (9 Okt 2026; dijaga `themePlaceholders.test.ts`, 78 tes: setiap tema di `THEME_MAP` dirender lewat `composeTemplateData` → `renderTemplateFile` dengan undangan berisi lengkap dan undangan kosong):** Renderer (`lib/renderTemplate.ts`) hanya mengenal `{{#if}}`, `{{#unless}}`, `{{kunci}}`; kunci yang tidak ada dirender kosong tanpa peringatan, `{{#each}}` dan `{{else}}` tidak didukung. Tes merekam kunci yang dibaca template tetapi tidak ada di data (Proxy), memastikan foto `GROOM_PHOTO`, foto galeri, dan tempat jadwal benar-benar tampil, serta undangan tanpa data tidak memuat `/demo/` maupun fakta contoh. Temuan dan perbaikan: (a) 20 tema memakai kunci yang tidak pernah dihasilkan: `galleryItemsHtml`/`galleryPhotosHtml` (bone, gowa, wajo, soppeng, maros, takalar, bulukumba, makassar, verona, aeterna, burgundy-royale; galeri selalu kosong) kini `{{gallerySectionHtml}}` (galeri universal dengan Drive, daftar URL, zoom; CSS galeri lama dihapus, tautan dock `#gallery` → `#moments`); `wishesItemsHtml` → `wishesHtml`; `groomIg`/`brideIg` → `groomInstagram`/`brideInstagram`; `groomRole`/`brideRole` kini dihasilkan composer pernikahan ("Mempelai Pria"/"Mempelai Wanita", tidak ikut `displayOrder`); `guestName` dihasilkan composer pernikahan dan ulang tahun; sinergi memakai `{{else}}` (lencana tampil ganda atau kosong). Alias `kila` di `THEME_MAP` (sejak `2338932`, tidak ada di tabel `themes` yang ber-FK) dihapus. (b) Composer khitan/aqiqah/wisuda/gathering membaca foto utama dari slot `GROOM`/`AVATAR` yang tidak ada (editor menyimpan ke `GROOM_PHOTO`; sejak `8964b7c`), sehingga foto klien tidak pernah tampil dan diganti foto model demo; ulang tahun membaca `CLOSING_PHOTO`/`HERO_PHOTO`. Kini slot resmi, tanpa foto demo: foto utama kosong → avatar inisial (`generateInitialAvatarSvg`, sama dengan pernikahan), sampul → `GLOBAL_FIXED_BG` atau kosong; `onerror` template yang memuat foto demo atau `/images/default-avatar.png` (berkas tidak ada) diganti menyembunyikan gambar, termasuk di `themes/_blueprints` dan `public/downloads`. (c) Galeri non-pernikahan hanya membaca slot `GALLERY_1..12` yang tidak ada di enum `MediaSlot`, sehingga selalu menampilkan 4 foto demo dan mengabaikan tautan Drive/daftar URL klien. `collectGalleryPhotos` (Drive → daftar URL → slot `GALLERY`, tanpa foto demo, galat Drive dicatat `logger.warn`) kini dipakai semua composer; galeri tanpa foto tidak dirender; `src` foto di galeri universal di-escape. (d) Fakta contoh tercetak saat data kosong (wizard hanya mewajibkan jenis acara): wisuda "Sarjana Komputer (S.Kom.)", "Universitas Hasanuddin", "Cum Laude"; aqiqah lahir "15 September 2026", "3.4 kg", "50 cm"; khitan usia "9", tempat "Kediaman Mempelai"; gathering "Panitia Penyelenggara", dresscode; ulang tahun jam "19.00 WIB", tempat "Lokasi Acara"; kalender "Makassar". Kini kosong dan barisnya disembunyikan (`childInfoLine`, `birthMetrics`, `graduateCoverLine`, `graduateStudyLine`, `{{#if}}`). Kartu sesi keempat composer disatukan di `buildUniversalEventCards` (tanggal sesi kini tampil, peta lewat `safeHref`). (e) Tanggal contoh: pernikahan memberi draf tanpa tanggal angka sampul 05/10/2026 dan hitung mundur ke 5 Okt; ulang tahun ke 31 Des 2026; 6 tema modern (candani, lumina, chronicle, badrika, solaria, mayang) dan lagaligo punya tanggal cadangan di skrip, enam di antaranya juga hitung mundur 100 hari dari sekarang bila tanggal tidak valid. Kini target kosong → hitung mundur tidak berjalan, tautan kalender kosong. (f) Musik: keempat composer universal membaca `inv.audioUrl` (kolomnya `musicUrl`) dengan cadangan `/audio/sample.mp3` (tidak ada); kini `musicUrl` klien → musik bawaan tema, menghormati `showMusic`. (g) Nama tamu: skrip runtime `?to=` kini juga mengisi `.guest-name`, `.guest-name-val`, `.guest-name-text` (sampul tema non-pernikahan sebelumnya selalu "Tamu Undangan"/"Rekan & Sahabat") dan `#universalRsvpName`; RSVP universal tidak lagi terisi "Rekan & Sahabat", dan input RSVP tema tradisional tidak lagi `value="{{guestName}}"` (nilai statis menghalangi skrip mengisi nama tamu). (h) `scripts/refresh-theme-drafts.ts` (dry run; `--apply`, `--themes=`) menyalin ulang piring draft dan membangun ulang HTML terbit; dijalankan setelah deploy yang mengubah template atau mesin tema, lalu restart proses. (i) Catatan uji: `lifecycleCleanup.test.ts` dulu menjalankan sapuan siklus hidup terhadap seluruh DB uji (sampai +366 hari) dan mengarsipkan data simulasi manual; kini dibatasi lewat `runLifecycleCleanup({ invitationIds })` (lihat butir 26).
26. **Acara non-pernikahan dari wizard sampai terbit (9 Okt 2026; dijaga `registrationFlow.test.ts`, `knownBugs.test.ts`, `themePlaceholders.test.ts`, `lifecycleCleanup.test.ts`):** Simulasi klien wisuda (admin menyetujui transfer manual → remote → wizard 4 langkah di 375×667 → studio → Pengaturan) menemukan: (a) Audit terbit di Pengaturan menolak semua acara non-pernikahan ("Profil utama belum diisi") karena membaca `groomName`, sedangkan wizard hanya menulis nama ke `participantsJson`; salinan ke kolom `groom*` hanya dilakukan editor studio saat nama disunting. Resepsionis, inisial QR, notifikasi kamera tamu, dan email retensi membaca kolom yang sama. Kini `mirrorParticipantNames` (`lib/participantUtils.ts`) menjadi satu-satunya pemetaan (ulang tahun `person`, khitan `child`+`parents.father/mother`, aqiqah `baby`+`parents`, wisuda `person`, gathering `event.title`) dan dipakai wizard (`POST /api/client/invitations/create`), PUT/PATCH `/api/client/invitations/[id]`, serta editor studio. `scripts/backfill-participant-names.ts` (dry run; `--apply`) menyalin nama untuk undangan lama. (b) Mesin tema membaca kunci yang tidak pernah ditulis UI: wisuda `participants.graduate.*`/`university` (UI menulis `person.*`/`institution`), khitan/aqiqah `parents.fatherName` (UI menulis `parents.father`), ulang tahun `person.parentName`; nama, gelar, jurusan, kampus, dan orang tua tidak pernah tampil. Tes tema sebelumnya tidak menangkapnya karena data ujinya mengisi `groomName`/`groomFather` langsung dan memakai bentuk `graduate`; kini kolom `groom*` non-pernikahan dikosongkan dan bentuk data mengikuti wizard, dengan pemeriksaan teks peserta (dibuktikan gagal bila `p.graduate` dikembalikan). Orang tua khitan/aqiqah tidak lagi diisi "Bapak"/"Ibu", subjudul gathering tidak lagi diisi slogan karangan. (c) Teks pernikahan di form acara lain kini mengikuti `eventNoun()` (`lib/invitationUtils.ts`): judul tema, petunjuk foto sampul, tempat, galeri, filter Instagram, vendor, ajakan kamera tamu, Pengaturan (deskripsi audit, subdomain, arsip); label "Seksi Mempelai"/"Kisah Kasih" hanya untuk pernikahan; audit "Love Story" tidak ikut untuk acara lain. (d) Nomor seksi editor dihitung dari seksi yang tampil (sebelumnya statis sehingga melompat 6→8 untuk acara lain dan untuk paket tanpa QR check-in); judul di dalam seksi memakai judul yang sama dengan navigasi (`sectionHeading`). (e) Wizard di HP: tombol utama satu baris (`flex-1 whitespace-nowrap`, "Masuk ke Studio" di bawah `sm`), panah teks dihapus dari tombol dan tautan di seluruh UI kecuali yang bermakna (tombol keyboard galeri, jalur menu dasbor Midtrans/Xendit), kolom isian `text-base sm:text-xs` agar Safari iOS tidak memperbesar layar. Tombol "Hubungi CS" di header dasbor disembunyikan bila `support_whatsapp` kosong. (f) `runLifecycleCleanup` menerima `invitationIds` (tidak dipakai cron); tes lifecycle memakainya dan memeriksa undangan di luar cakupan tidak berubah. (g) Galeri tamu lewat subdomain (`/galery`, `/gallery`, `/memories` → `/s/[subdomain]/memories`) tidak punya `generateMetadata`, sehingga pratinjau tautan memakai judul platform; kini meneruskan metadata rute slug. Judul galeri dan kamera tamu tidak lagi menambahkan nama platform sendiri (templat `%s | <platform>` di `app/layout.tsx` sudah menambahkannya, sebelumnya tercetak dua kali), dan kamera tamu lewat subdomain kini "Kamera Momen" seperti rute slug. Tombol dock tema yang menunjuk seksi yang tidak dirender (galeri/amplop kosong; 13 tema) sudah disembunyikan oleh `syncActiveTogglesUI` di skrip runtime bersama. Jenis acara tetap tidak dapat diubah klien (PUT tidak menerima `eventType`, wizard menolak 409 bila draf jenis lain sudah ada); penggantian jenis acara dilakukan admin lewat butir 27(a).
27. **Reset jenis acara oleh admin dan kategori tema satu nama (9 Okt 2026; dijaga `resetEventType.test.ts`, `themePlaceholders.test.ts`, `knownBugs.test.ts`, `receptionistWalkIn.test.ts`):** (a) `POST /api/admin/invitations/[id]/reset-event-type` (modul admin `invitations`, sesi remote ditolak, alasan wajib) menghapus draf yang **belum pernah terbit** (`status = DRAFT` dan `publishedAt` kosong; selain itu 409) beserta tamu, media, berkas unggahan, dan piring draft (`removeInvitationFiles`, `lib/invitationFiles.ts`, juga dipakai penghapusan akun admin). Order paket tetap PAID sehingga klien kembali ke wizard dan memilih jenis acara baru dengan order yang sama. Ditolak 409 bila ada order perpanjangan galeri atau top-up Momen berstatus PENDING/PAID yang tertaut (nomor invoice disebutkan), karena penghapusan undangan akan memutus tautannya. Penghapusan dijalankan dengan syarat status yang sama di dalam transaksi (`deleteMany` + cek `count`) sehingga terbit bersamaan tidak ikut terhapus, dan tercatat di `adminAuditLog` (`RESET_EVENT_TYPE`). Tombol ada di tab Undangan admin untuk baris DRAFT. Undangan yang sudah pernah terbit tidak dapat direset karena tautannya sudah tersebar ke tamu. (b) Tema dibagi dua kategori: pernikahan dan satu nama. `isThemeCompatible` (`lib/invitationUtils.ts`) mengizinkan tema pernikahan hanya untuk pernikahan, dan tema non-pernikahan mana pun untuk jenis acara non-pernikahan mana pun; dipakai guard wizard (`create`), PUT `[id]`, daftar tema wizard langkah 3, dan daftar tema studio. `DEFAULT_THEME_BY_EVENT` dipindah ke modul yang sama. (c) Kontrak satu nama: `applySingleNameContract` (`lib/themeEngine.ts`) membungkus setiap composer non-pernikahan dan menambahkan kunci seragam (`mainName`, `mainNickname`, `mainPhotoUrl`, `mainInfoLine`, `mainDetailLine`, `eventLabel`, `eventIntro`, `openingQuote(Ref)`, `parentsHtml`, data jadwal utama, `eventSectionHtml`, `countdownHtml`, `qrPassHtml`, `memoriesSectionHtml`, `musicPlayerHtml`, `extraSectionsHtml`, `brandWatermarkHtml`). Keenam tema non-pernikahan (al-fariz, al-khalid, cendekia, sinergi, festivo, kalandra-birthday) dan kelima blueprint starter (`themes/_blueprints/*`, salinan identik di `public/downloads/`) hanya memakai kunci ini; tes matriks 6 tema × 5 jenis acara memeriksa tidak ada token kosong, teks peserta tampil, dan label jenis acara lain tidak bocor. Panduan kunci di `themes/_blueprints/birthday/BLUEPRINT_GUIDE_BIRTHDAY.md`. (d) Kesetaraan fitur: tema satu nama sebelumnya tidak punya pemutar musik, kartu QR check-in, ajakan Kamera Momen, seksi tambahan studio (dress code, siaran langsung, bingkai, turut mengundang, vendor), maupun kutipan pembuka; hitung mundur ulang tahun tidak pernah berjalan dan tautan Momen ulang tahun menunjuk rute yang tidak ada (`/invitations/<slug>/sharemoment`). Kini dibangun builder bersama (`buildUniversalCountdown` memakai zona waktu jadwal, `buildUniversalMusicPlayer`, `buildUniversalQrPass`, `buildUniversalMemoriesCta`, `buildUniversalExtraSections`); musik mengikuti `showMusic`. (e) QR check-in dan Momen tamu kini juga dibatasi paket (`hasPlanCapability(order.planType, "qr_checkin" | "guest_memories")`) untuk tema pernikahan; sebelumnya tampil hanya berdasarkan sakelar studio. (f) Kutipan pembuka/penutup berbaris banyak sebelumnya menampilkan teks `<br />` mentah karena `nl2br` dijalankan sebelum escape; kini `openingQuote`/`closingQuote` dikirim sebagai teks biasa dan renderer (`MULTILINE_TEXT_KEYS`, `lib/renderTemplate.ts`) meng-escape lalu mengubah baris baru. Piring draft adalah salinan beku template, jadi `scripts/refresh-theme-drafts.ts --apply` wajib dijalankan setelah deploy agar undangan yang sudah ada memakai template baru.
28. **Perubahan pasca-terbit dan penyempurnaan skema (10–11 Okt 2026; commit `549e8b7`, `47fc6e0`, `d58254e`, `e442fbb`, `6d49e0d`; dijaga `publishedEdits`, `gatewaySession`, `paymentFulfillment`, `schemaConstraints`, `participantsSource`, `registrationFlow`, `knownBugs`):** Belum ada klien, sehingga data lama dipindahkan oleh migrasi dan kolom tambalan dihapus, bukan dipertahankan berdampingan. (a) **Setelah terbit** studio tetap terkunci, tetapi PIN panitia (`PUT /api/client/invitations/[id]/staff-pin`: pemilik/admin, `STAFF_PIN_PATTERN`, disimpan `encryptPin`; 409 untuk TAKEN_DOWN/ARCHIVED atau kunci selain "PUBLISHED") dan daftar tamu tetap dapat diubah. Kunci daftar tamu memakai `getPrimaryEventDate` (awal hari terima tamu pada zona waktu acara; sebelumnya zona server). Layar kunci studio menautkan "Kelola Daftar Tamu" dan "Ganti PIN Panitia". (b) **Sesi gateway terpisah dari umur order** (migrasi `20261010100000_split_gateway_session`): `gatewayQrString`, `gatewayCheckoutUrl`, `gatewaySessionExpiresAt` menggantikan `snapToken`; `expiredAt` kini hanya umur order 24 jam dan sesi dibatasi olehnya. Sebelumnya sesi QR menimpa `expiredAt`, sehingga regenerate selalu 410. Sapuan kedaluwarsa admin memakai `expiredAt` saja. (c) **Kuota add-on di kolom sendiri** (migrasi `20261010110000_addon_quota_columns`): `extraMemoriesQuota`, `extraGalleryDays`, `memoriesNotifiedMilestones Int[]`; pemenuhan order memakai `increment` atomik dan `rearmQuotaMilestones` (`upgradeHelper`). Sebelumnya kuota ditulis ke `featureSettings` dengan baca-ubah-tulis sehingga simpan studio bersamaan dapat menimpanya; `SERVER_MANAGED_FEATURE_KEYS`/`mergeClientFeatureSettings` dihapus. `retentionWarningSentAt` (migrasi `20261010130000`) menggantikan penanda di `featureSettings`. (d) **Kolom JSON menjadi jsonb dengan CHECK bentuk** (migrasi `20261010120000_json_columns_to_jsonb`): `participantsJson`/`featureSettings` objek, `eventData`/`loveStory`/`bankAccounts`/`itemsJson` array; NULL ditulis `Prisma.DbNull`, body permintaan dinormalkan `normalizeJsonInput` (`lib/jsonText.ts`), penggabungan `featureSettings` di `mergeFeatureSettingsInput` (`lib/featureSettings.ts`). Bug yang ditemukan saat konversi: audit terbit membaca kunci rekening yang salah (`b.number`) dan alamat kirim, darkroom tidak pernah aktif (kini `getPrimaryEventEnd`), modal memakai tanggal sesi pertama (kini `formatPrimaryEventDate`), bawaan `displayOrder` tidak seragam (kini `GROOM_FIRST` di mesin tema, studio, buku tamu, QR), dan pemeriksaan perubahan peserta studio selalu bernilai "berubah". (e) **`participantsJson` satu-satunya sumber nama peserta** (migrasi `20261010140000_participants_single_source`, menggantikan `mirrorParticipantNames` dan `scripts/backfill-participant-names.ts` dari butir 26): kolom `groomName`, `groomNickname`, `groomFather`, `groomMother`, `groomInstagram`, `groomParents`, padanan `bride*`, serta `groomSlug`/`brideSlug` dihapus setelah isinya dipindah ke `{groom:{...}, bride:{...}}` (migrasi menolak berjalan bila `groomParents`/`brideParents` masih berisi teks). Pembaca: `participantNames(eventType, participantsJson)` → `{full, short, first, second}` untuk resepsionis, inisial QR, email kuota/retensi, deskripsi tagihan Xendit, audit admin, purge, portofolio; `resolveInvitationDisplayName` untuk tabel admin dan klien (sebelumnya "Pria & Wanita" untuk acara non-pernikahan). Kunci template (`{{groomName}}`, `data-lux-field="groomName"`) tidak berubah; studio memetakan field template ke peserta lewat `WEDDING_PARTICIPANT_FIELDS`/`withWeddingField`, termasuk sunting langsung di pratinjau (dibatasi undangan pernikahan). Wizard mengirim `participantsJson` untuk semua jenis acara; slug dibangun `buildBaseSlug` dari nama yang sama. Subdomain pernikahan dibuat dari nama panggilan saat studio pertama kali menyimpan peserta bila belum ada. Bug terbukti: draf yang sudah bernama tidak dapat mengganti nama mempelai (PUT 200, nama tetap) karena `isCoreLocked`; field itu dihapus, draf sepenuhnya dapat disunting sampai terbit, dan PATCH peserta mengikuti `isLocked`. Pencarian admin `GET /api/admin/invitations?search=` mencocokkan nilai kunci `name`/`nickname`/`title` di dalam `participantsJson` (query jsonb; `%`/`_` dari kotak pencarian diperlakukan sebagai huruf). Nama berkas ekspor CSV dan ZIP memakai `invitationSlug`. Setelah deploy: `prisma migrate deploy` (lima migrasi di atas), `scripts/refresh-theme-drafts.ts --apply`, restart proses.
29. **Perbaikan audit 18 Okt 2026 (dijaga `auditFixes20261018.test.ts`):** (a) **Restore hanya menerima arsip format custom**: `restoreDatabaseSnapshot` dan unggahan di `POST /api/admin/database/restore` memeriksa kepala berkas `PGDMP` (`isCustomFormatDump`) dan menjawab 400 sebelum safety snapshot dibuat; dump teks `.sql` tidak dapat dibaca `pg_restore` (sebelumnya galat 500 setelah snapshot pengaman terbentuk). `.sql` lama tetap tampil di daftar. (b) **`POST /api/client/upload` mewajibkan jenis berkas terdeteksi `file-type`** untuk semua jenis media; SVG (tidak terdeteksi, tetapi dirender `sharp` lewat librsvg) dijawab 415. (c) **Webhook Xendit** mengonfirmasi status invoice ke API Xendit (`XenditGateway.verify`, ID invoice dari `Order.gatewayTxId`, bukan dari payload) sebelum `settleOrderAsPaid`; API belum PAID atau tidak terjangkau → order tetap `PENDING`, jawaban 503. (d) **`POST /api/public/memories/upload`** menolak isian non-teks dan panjang berlebih (nama maks `RSVP_NAME_MAX`, identitas tamu 254, pesan `RSVP_MESSAGE_MAX`) dengan 400 sebelum menyentuh DB. Jatah roll per tamu tetap dihitung per `senderEmail` (token `gst_…` dari `localStorage` kamera), sehingga tamu yang menghapus `localStorage` mendapat jatah baru; batasnya hanya total kuota acara dan 15 permintaan per menit per IP. (e) **`GET /api/client/memories/download`** memakai `new ZipArchive` (API archiver 8; pemanggilan fungsi `archiver("zip")` gaya v7 melempar TypeError) dan `Readable.toWeb(archive)` sehingga backpressure berlaku; dengan klien yang berhenti membaca, RSS naik ±9 MB (sebelumnya ±94 MB untuk ZIP 200 MB). Antarmuka klien memakai `download-urls`, bukan rute ini. (f) **`POST /api/receptionist/verify-pin`**: batas per undangan (30 per 15 menit) hanya menghitung PIN yang salah lewat `isRateLimitExhausted` (`lib/rateLimit.ts`, pembacaan tanpa menambah hitungan, driver sama dengan `rateLimitDb`); batas per IP+undangan (5 per 15 menit) tetap menghitung semua percobaan.
30. **Perbaikan audit 18 Okt 2026, putaran 2 (dijaga `auditFixes20261018b.test.ts`):** (a) **Tanggal dan jam acara tervalidasi**: `normalizeEventDateInput` dan `isClockTimeInput` (`lib/lifecycleDates.ts`). `PUT /api/client/invitations/[id]` dan `POST /api/client/invitations/create` menjawab 400 untuk tanggal yang bukan tanggal kalender nyata dan jam selain JJ:MM, dan menyimpan tanggal tanpa buntut setelah `T`. Sebelumnya tanggal hanya di-`trim`, dan bagian setelah `T` lolos `getEventDayStart` sehingga ikut ke `targetDate`; jam mulai tepat lima karakter juga ikut ke sana. (b) **Skrip hitung mundur** (`musicPlayerHtml` di `lib/themeEngine.ts`) menyisipkan `targetDate` lewat `jsonForInlineScript`, bukan `"${targetDate}"`, sehingga data lama bermuatan skrip menjadi string aman; tes menggagalkan kode lama. (c) **Studio editor undangan** hanya menerima `postMessage` dari origin sendiri dan dari jendela iframe pratinjau miliknya (`getAllLiveWindows`); sebelumnya jendela mana pun yang memegang rujukan ke tab dasbor dapat mengisi kolom undangan (termasuk rekening) lalu memicu simpan atas nama klien yang login. (d) **Pemenuhan upgrade tidak menurunkan paket**: `applyUpgradePlan` dan `applyBundleFulfillment` (`lib/upgradeHelper.ts`) hanya menulis `planType` bila tier tujuan lebih tinggi dari tier paket dasar saat itu (`isHigherPlan`); selain itu dicatat WARN dan order tetap PAID.
31. **Perbaikan audit 18 Okt 2026, putaran 3 (dijaga `auditFixes20261018c.test.ts`):** (a) **Tagihan Rp 0 ditolak**: `POST /api/public/promo/validate` menjawab 400 bila diskon sama dengan harga paket, dan `POST /api/payments/checkout/confirm` menjawab 400 (`promoRevoked`) serta melepas hold bila `finalBaseAmount <= 0`; gateway menolak nominal nol dan tidak ada jalur pelunasan tanpa pembayaran, sehingga order macet di halaman bayar. Paket gratis tidak didukung (keputusan pemilik 18 Okt 2026): form kupon admin menolak diskon persen di atas 99 (`couponInputError` di `app/api/admin/marketing/route.ts`), dan kupon 100% yang sudah ada tetap ditolak saat dipakai. (b) **`POST /api/public/promo/validate`** dibatasi 10 percobaan per menit per akun (`promo_validate:{userId}`) karena pesan "kode tidak ditemukan" memungkinkan penebakan kode. (c) **Order PENDING lama tidak lagi dihapus permanen** oleh `upload-proof` dan `orders/create`; keduanya memakai `purgeObsoleteUserOrders` (hapus hanya draf tanpa sesi gateway dan tanpa bukti, sisanya `EXPIRED`) karena QR lama masih bisa dibayar dan webhook membutuhkan barisnya. (d) **`expireSupersededOrders`** (`lib/paymentSession.ts`) dipakai `checkout-bundle` dan `payments/upgrade`: sesi gateway order yang digantikan dibatalkan lebih dulu, order yang ternyata sudah terbayar di gateway dibiarkan PENDING untuk dilunasi webhook, galat gateway tidak menghalangi penutupan, dan order berbukti transfer tidak disentuh. (e) **`POST /api/public/rsvp`** menolak nama yang hanya spasi (400). Cascade hapus klien/admin dikerjakan di butir 32.

32. **Perbaikan audit 19 Okt 2026 (dijaga `auditFixes20261019.test.ts`, migrasi `20261019100000_keep_finance_and_audit_history`):** (a) **Riwayat keuangan dan audit tidak ikut terhapus**: FK `orders.userId` menjadi `ON DELETE RESTRICT`; `DELETE /api/admin/users` menjawab 409 untuk klien yang punya order PAID dan hanya menghapus order PENDING/EXPIRED beserta berkas buktinya. `admin_audit_logs.adminId` boleh null (`ON DELETE SET NULL`) dan kolom baru `adminLabel` diisi nama pelaku saat admin dihapus (`DELETE /api/admin/admins/[id]`); tab Monitoring menampilkannya. (b) **Halaman bayar** menampilkan `chargedAmount` (nominal yang ditagih gateway, termasuk biaya layanan BUYER) dari `GET /api/client/orders/[id]/status`. (c) **URL balik dan notifikasi gateway** dari `getTrustedAppUrl()` (`lib/serverDomainUtils.ts`: `NEXT_PUBLIC_APP_URL`, lalu `NEXT_PUBLIC_ROOT_DOMAIN`), bukan header Host. (d) **Isian tamu** lewat `lib/guestInput.ts` (nama teks 1..100, jatah orang 1..100, teks opsional dipangkas) di POST/PUT tamu dan impor massal (baris tidak sah 400 tanpa menyimpan apa pun). (e) **Slug undangan** yang sama dengan segmen rute aplikasi (`RESERVED_SLUGS` di `lib/domainUtils.ts`, mis. gathering "Demo" tanpa tanggal) diberi akhiran. (f) **Feed RSVP publik** kosong untuk undangan TAKEN_DOWN; halaman resepsionis 404 untuk TAKEN_DOWN/ARCHIVED. (g) **Range** `/uploads` dan aset arsip lewat `parseByteRange` (`lib/httpRange.ts`): `bytes=-N` dan akhir melewati ujung berkas tidak lagi 500/416. (h) **Portofolio**: cache 1 jam (`s-maxage=3600`) menggantikan `immutable` 1 tahun karena penerbitan ulang tidak membersihkan CDN; metadata dibaca paralel; cover tanpa basis URL publik memakai jalur lokal. (i) **Rute ZIP server `/api/client/memories/download` dan `streamMemoriesToZip` dihapus** beserta dependensi `archiver`: sejak `ed6bf4c` (16 Sep 2026) tombol unduh di dasbor Momen memakai `download-urls` + JSZip di peramban, dan rute itu tidak punya pemanggil. Alur yang dipakai klien kini dijaga tes. (j) Halaman pratinjau email admin mengambil email dari sesi (endpoint `/api/client/user/profile` tidak pernah ada). (k) `runStaleDataCleanup` menghapus `webhook_logs` lebih dari 365 hari (`purgedWebhookLogs`). (l) Draf wizard setup disimpan per akun (`app_setup_draft:{userId}`); kunci lama tanpa akun dibuang. (m) Dasbor klien memakai `GET /api/client/guests/[id]?summary=1` (tiga hitungan) alih-alih memuat semua tamu beserta RSVP. (n) **Keuangan admin** (`lib/financeInput.ts`): nominal, kategori enum, teks, dan URL bukti (`safeExternalUrl`) divalidasi di pengeluaran dan tagihan rutin; ekspor CSV memakai `csvCell`; bayar tagihan rutin memakai kunci advisory per referensi (klik ganda membukukan satu kali) dan menulis audit; batas bulan tagihan rutin memakai WIB; tutup buku dan pencatatan pajak menolak bulan yang belum berakhir.
33. **Tampilan HP dasbor klien dan admin (19 Okt 2026, diuji di peramban 375 px):** Semua perubahan memakai breakpoint `sm:`/`md:`, jadi tampilan desktop tetap. (a) **Beranda klien** (`app/(client)/dashboard/page.tsx`): lencana jenis acara, baris URL ganda, ikon dan subjudul kartu statistik, serta tiga kartu pintasan (Studio/Tamu/RSVP, sudah ada di dock bawah `md:hidden`) disembunyikan di bawah `sm`/`md`; tinggi halaman 1583 → 812 px. (b) **Momen** (`moments/page.tsx`): kicker dan paragraf penjelas disembunyikan, mockup ponsel pratinjau layar pembuka disembunyikan di HP (pilihan gaya dan tombol Tes Kamera tetap ada), kartu ganda "Ubah Foto Cover" dan "Cetak QR" disembunyikan di HP (tombolnya sudah ada di daftar ringkas dan header), isian sesi dan format stempel 16 px agar iOS tidak memperbesar layar, grid sesi dua kolom, tombol hapus foto selalu terlihat di layar sentuh; 4859 → 2661 px. (c) **RSVP**: empat kartu statistik disembunyikan di HP karena tab filter sudah memuat hitungan yang sama; kolom cari 16 px. (d) **Pengaturan** pasca-terbit: kartu subdomain terkunci disembunyikan di HP karena tautan yang sama sudah di hero, banner Buku Tamu disembunyikan di bawah `md` (ada di dock); 1898 → 1045 px. (e) **Buku Tamu**: nomor meja berupa angka saja ditampilkan "Meja N" di HP agar tidak terbaca sebagai jumlah orang. (f) **Admin** (`app/(admin)/admin/page.tsx`, `components/admin/*Tab.tsx`): kicker dan deskripsi header tab disembunyikan di HP, kolom cari 16 px, tiga kartu pintasan Ringkasan disembunyikan di bawah `md` (ada di menu), mockup perangkat kartu tema disembunyikan di HP (status Aktif/Nonaktif dan Preview tetap di baris aksi); tab Tema 21118 → 6150 px. (g) **Isian tamu 16 px**: form nama/pesan kamera tamu (`DisposableCameraViewfinder.tsx`) dan form kirim momen di undangan (`luxMemoryForm`, `lib/themeEngine.ts`). Undangan terbit disajikan dari snapshot `public/published/ids/<id>.html`; perubahan `themeEngine.ts` berlaku untuk snapshot yang dibangun setelahnya. Snapshot dibangun ulang otomatis saat berkasnya tidak ada (`[slug]/route.ts`, `s/[subdomain]/route.ts`), jadi menghapus `public/published/ids/*.html` setelah deploy membuat semua undangan memakai mesin tema terbaru.
34. **Simpan foto kamera tamu ke HP (19 Okt 2026):** setelah unggahan sukses, `DisposableCameraViewfinder` menyimpan foto terakhir (`lastShot`, data URL hasil kanvas) dan badge "Sisa" di kiri tombol rana berganti thumbnail berlabel Simpan. Ketukan memanggil `navigator.share({ files })` bila `navigator.canShare` menerima berkas (lembar bagikan iOS/Android, "Simpan Gambar"); tamu menutup lembar bagikan (`AbortError`) tidak memicu apa pun; peramban tanpa share berkas mendapat unduhan blob `momen_<waktu>.jpg`. Foto yang gagal diunggah (jatah dikembalikan) tidak ditawarkan. Prop `canSaveToDevice` diisi `!fs.memoriesDelayedReveal` di `[slug]/sharemoment` dan `s/[subdomain]/sharemoment`, sehingga saat Delayed Reveal aktif tombol tidak tampil dan foto tetap di "kamar gelap"; halaman demo selalu `true`. Tidak ada endpoint atau kolom baru.
35. **Aset berat dan aksesibilitas galeri (19 Okt 2026):** (a) `public/demo/kalandra{,-birthday}/memory_0[1-4].webp` ternyata JPEG ukuran kamera (sampai 4000×6000, 7–10 MB) berekstensi `.webp`; kini WebP sungguhan maksimal 1365×2048 (96–270 KB). (b) Gambar OG: `app/layout.tsx` mengklaim 1200×630 PNG padahal `og-banner.png` berukuran 1672×941 dan 2 MB (WhatsApp sering tidak menampilkan pratinjau sebesar itu). `og-banner.jpg` baru 1200×630 (60 KB) dipakai layout dan sebagai cadangan `og:image` undangan tanpa cover di `lib/staticPublisher.ts` (yang memang mendeklarasikan `image/jpeg`); `og-banner.png` saat itu dibiarkan agar tautan lama tetap hidup, lalu dihapus 10 Nov 2026 (butir 44). (c) Toast "Ada N Momen Baru" di galeri tamu (`[slug]/memories`) diberi `aria-hidden` sampai SSE benar-benar mengirim momen, sehingga pembaca layar tidak membacakan "Ada 0 Momen Baru".
36. **Deploy membangun ulang HTML terbit, isian 16 px di HP, logo contoh (19 Okt 2026):** (a) `deploy.sh` langkah 7c menjalankan `refresh-theme-drafts.ts --apply --keep-drafts` sebelum `pm2 reload` (server baru membaca snapshot yang sudah dibangun dengan mesin tema rilis ini, cache memori 5 menit kosong saat start) dan sekali lagi setelah health check (purge ulang URL undangan di Cloudflare atas salinan lama yang sempat dicache tepi dari server lama). Sebelumnya langkah ini manual dan mudah terlupa, padahal perbaikan keamanan di mesin tema baru berlaku setelahnya. (b) **Galat pool di skrip CLI**: `buildAndSavePublishedHtml` memicu sinkron arsip NAS tanpa ditunggu, sehingga `refresh-theme-drafts.ts` dan `rebake-fallback-bank.ts` menutup pool DB saat sinkron undangan terakhir masih berjalan ("Cannot use a pool after calling end"). `lib/staticPublisher.ts` kini mencatat sinkron yang berjalan dan mengekspor `waitForPendingArchiveSyncs()`, yang ditunggu kedua skrip sebelum `pool.end()`. Di server web perilakunya tidak berubah. (c) **Isian dasbor 16 px di HP**: pemindaian JSX menemukan 228 `<input>/<select>/<textarea>` dasbor dan admin ber-font < 16 px tanpa varian `sm:`. Alih-alih 228 edit, satu aturan di `app/globals.css` (di luar `@layer` agar menang atas utilitas) menetapkan 16 px di bawah 640 px untuk isian di dalam `.dash-shell`; kelas itu dipasang di layout dasbor klien dan `app/(admin)/layout.tsx` (`display: contents`, tata letak tidak berubah). Checkbox, radio, file, range, dan color dikecualikan; halaman tamu dan undangan tidak terpengaruh. Diuji: login admin 12 px → 16 px di 375 px, tetap 12 px di 1280 px. (d) Logo vendor contoh `public/uploads/logo_dummy/logo_[1-4].png` (sampai 4501×4501, 5,2 MB total) dikecilkan ke lebar ≤ 600 px dengan transparansi tetap (385 KB total).
37. **Uji E2E build produksi lokal (19 Okt 2026, `next start` dari `.next-b`, DB `luxenary_test`, 375 px):** alur klien baru (pengguna dibuat lewat `upsertGoogleUser`, sama dengan callback Google) → pilih paket Eternity → checkout → transfer manual + unggah bukti → admin login form → verifikasi lunas (persetujuan ganda serentak ditolak 400) → remote admin → wizard 4 langkah → Studio → gerbang terbit (8 syarat wajib terdeteksi, lalu 12/12 lolos + 6 URL dikonfirmasi) → terbit → undangan publik → resepsionis (PIN salah ditolak, QR dari kamera palsu → tamu umum check-in, scan ulang terdeteksi tanpa baris ganda). `scripts/smoke-test.sh` 12/12 lolos. Perbaikan dari uji ini: (a) **banner MODE REMOTE** juga tampil di `/dashboard/setup` (`remoteBanner` di layout dasbor; sebelumnya cabang wizard merender anak tanpa penanda sehingga admin bisa mengisi wizard atas nama klien tanpa sadar). (b) **`og:image` HTML terbit** memilih slot menurut prioritas (`LANDING_COVER` lebih dulu) di `lib/staticPublisher.ts`, bukan unggahan terbaru; dijaga `ogImagePriority.test.ts` (gagal pada logika lama). (c) **CSP `frame-src 'self'`** (`next.config.ts`): pratinjau Studio (`/api/client/invitations/[id]/preview`) satu origin dan sebelumnya selalu dilaporkan melanggar, sehingga CSP tidak akan pernah bisa dinaikkan dari Report-Only tanpa merusak Live Editor. (d) Toast halaman bayar tidak lagi terpotong di HP (`inset-x-4` di bawah `sm`). (e) Isian di luar `.dash-shell` yang masih < 16 px: nomor WA dan kode promo checkout, pilihan kategori scanner resepsionis, demo resepsionis, dan dialog `prompt` bersama (`components/ui/Feedback.tsx`). Catatan terbuka saat itu (bukti transfer di bucket publik) ditutup di butir 38.
38. **Bukti transfer privat (19 Okt 2026, dijaga `privateProofs.test.ts` dan `privateStorage.test.ts`):** sebelumnya `upload-proof` memakai `uploadFile` sehingga bukti (rekening, nominal) berada di bucket media R2 yang dibuka publik lewat custom domain, atau di `public/uploads/proofs` yang dilayani `/uploads/[...path]` tanpa autentikasi; siapa pun yang memegang URL dapat membukanya. Prefix privat di bucket media tidak cukup karena akses publik R2 berlaku untuk seluruh bucket. Sekarang: (a) **Penyimpanan** — `uploadPrivateFile`/`readPrivateFile` di `lib/storage.ts` menulis ke bucket privat `S3_BACKUP_BUCKET_NAME` (kunci `private/proofs/<nama>`, `Cache-Control: private, no-store`; ditolak bila namanya sama dengan `S3_BUCKET_NAME`), atau ke `data/private/proofs/<nama>` di disk bila bucket privat tidak tersedia atau `STORAGE_PROVIDER=local`. `orders.proofImageUrl` kini menyimpan referensi berskema `private-bucket:proofs/...` atau `private-disk:proofs/...`, bukan URL; referensi dengan segmen kosong, `.`, `..`, atau `\` ditolak. `deleteFile` mengenali skema ini, sehingga tolak, batal, ganti bukti, `purgeObsoleteUserOrders`, `lifecycleCleanup`, dan hapus klien menghapus berkas privat tanpa perubahan. Kredensial `S3_ACCESS_KEY` harus berhak tulis ke bucket privat (sama dengan backup off-site). (b) **Akses admin** — `GET /api/admin/orders/[orderId]/proof` (guard modul `orders`) menjawab 302 ke `/api/files/proof/[orderId]?exp=&sig=` dengan `Cache-Control: no-store`; 409 bila bukti masih berupa URL lama. Tanda tangan HMAC-SHA256 (`AUTH_SECRET`, `lib/proofLink.ts`) atas ID order, referensi berkas, dan waktu kedaluwarsa; berlaku 5 menit, dan `exp` lebih jauh dari 5 menit ditolak. Rute berkas tanpa sesi memeriksa tanda tangan terhadap referensi yang sedang tersimpan, jadi tautan lama mati begitu bukti diganti; tanda tangan salah, kedaluwarsa, atau order tanpa bukti dijawab 403 yang sama. Respons `private, no-store`, `Referrer-Policy: no-referrer`. `AdminOrdersTab` memakai rute admin untuk `<img>` dan "Buka Ukuran Penuh"; bukti PDF ditampilkan sebagai keterangan + tautan (sebelumnya `<img>` rusak). Pemindai rute publik (`adminAuth.test.ts`) mengenali `verifyProofLink` sebagai mekanisme autentikasi. (c) **Migrasi** — `scripts/migrate-private-proofs.ts` (dry run bawaan, `--apply`) menyalin bukti lama dari bucket media (`proofs/`) atau `public/uploads/proofs` ke penyimpanan privat, mengganti `proofImageUrl` secara bersyarat pada URL lama (bukti baru di tengah migrasi tidak tertimpa), menghapus salinan publik, lalu menghapus berkas di prefix publik `proofs/` yang tidak dirujuk order mana pun (dicocokkan per nama berkas agar URL berdomain lama tidak dianggap yatim; `.gitkeep` dilewati). Sumber yang hilang dilaporkan `HILANG` dan barisnya dibiarkan. `deploy.sh` menjalankannya dengan `--apply` setelah health check, karena server lama masih menulis bukti ke publik sampai reload; skrip idempoten. Belum diuji terhadap R2 sungguhan: jalur bucket diuji dengan S3Client tiruan, jalur disk dan migrasi diuji terhadap DB `luxenary_test`.
39. **Perbaikan audit 19 Okt 2026 (dijaga `auditFixes20261019b.test.ts` dan `adminLoginCase.test.ts`; ketiganya direproduksi gagal sebelum diperbaiki):** (a) **Order berbukti transfer tidak kedaluwarsa otomatis.** Batas hidup 24 jam dihitung sejak order dibuat, sehingga bukti yang diunggah mendekati batas itu mati sebelum diperiksa: sapuan di `GET /api/admin/overview` (setiap admin membuka Ringkasan) dan `GET /api/client/orders/[id]/status` mengubahnya menjadi `EXPIRED`, lalu persetujuan admin ditolak 400. Kini keduanya, serta `POST /api/payments/checkout`, hanya mengedaluwarsakan order tanpa `proofImageUrl` (bersyarat juga di `updateMany`); `POST /api/payments/qris/regenerate` menolak order berbukti dengan 409. Penolakan bukti (`reject`) menetapkan `expiredAt` paling sedikit 24 jam sejak penolakan agar klien sempat mengunggah ulang. Order yang sudah terlanjur `EXPIRED` dengan bukti tidak dipulihkan otomatis. (b) **Restore snapshot tidak menghapus snapshot sumbernya.** `restoreDatabaseSnapshot` membuat snapshot pengaman `pre_restore` lebih dulu, dan retensi di dalamnya menghapus snapshot tertua; bila jumlah snapshot sudah di batas `backup_retention_count`, snapshot yang hendak dipulihkan ikut terhapus (lokal dan off-site) dan `pg_restore` gagal. `createDatabaseSnapshot` kini menerima `protectFilenames` yang diteruskan ke `pruneOldSnapshots`, dan restore melindungi berkas sumbernya. (c) **Login admin tidak peka huruf besar.** `authorize` me-lowercase isian, sedangkan tab Tim dan profil menyimpan username/email apa adanya, sehingga admin berhuruf besar tidak pernah bisa masuk. Rute `admins`, `admins/[id]`, dan `profile` kini menyimpan keduanya dalam huruf kecil tanpa spasi, dan `authorize` mencocokkan dengan `mode: "insensitive"` agar akun lama tetap bisa masuk.
40. **Master tema satu nama dan label jenis acara (20 Okt 2026; dijaga `singleNameLabels.test.ts`, `demoRender.test.ts`, `themePlaceholders.test.ts`):** (a) **Lima master baru** `toga` (WISUDA), `buaian` (AQIQAH), `fajar` (KHITAN), `riang` (BIRTHDAY), `prakarsa` (GATHERING) memakai kerangka master pernikahan: `.left-hero` (slot `DESKTOP_SIDEBAR`) selebar `calc(100% - 460px)` dan `.right-panel` 460 px pada ≥ 900 px, `.fixed-bg-layer` (`GLOBAL_FIXED_BG`), `section#home` (`HOME_PHOTO`), `footer.site-footer {{closingPhotoClass}}` (`CLOSING_COVER`), sampul `.cover-screen#coverScreen`; engine menyisipkan video ke setiap slot itu. Warna hanya token `:root`; judul seksi memakai token `{{profileEyebrow}}`, `{{profileTitle}}`, `{{profileSub}}`, `{{agendaTitle}}`, `{{closingText}}` (`SINGLE_NAME_LABELS`) sehingga master dapat dipakai jenis acara non-pernikahan mana pun. Terdaftar di `THEME_MAP`, `THEME_BLUEPRINTS`, `DEMO_REGISTRY`; demo Toga dari foto `public/demo/toga/*.webp`; demo empat master lain masih memakai aset kakaknya (al-khalid, al-fariz, festivo, sinergi) yang memuat nama persona lain dan menunggu foto dari pemilik. (b) **Slot media satu nama**: composer per jenis acara tidak mengisi `hasCustomHomePhoto`, `closingPhotoUrl`, `closingPhotoClass`, `closingBgStyle`, dan `DESKTOP_SIDEBAR` (hero kiri selalu foto tokoh), sehingga penyisipan foto/video beranda, penutup, dan hero kiri di `renderTemplate` tidak pernah berjalan untuk acara non-pernikahan. `applySingleNameContract` kini membaca kelima kunci itu dari `inv.media` dengan semantik pernikahan. (c) **Label bawaan non-pernikahan dari master, bukan blueprint**: rute `POST /api/client/invitations/create` menyalin ±45 label blueprint ke `featureSettings.customLabels`, dan blueprint satu nama berisi cadangan pernikahan; label tersimpan menimpa token master, sehingga halaman terbit wisuda/khitan/aqiqah/ulang tahun/acara umum menampilkan "THE COUPLE", "WISHES & RSVP", dan "Waktu & Tempat" di tempat tanggal acara (ditemukan uji alur 6 akun 20 Okt). Model kerja tetap: saat klien memilih tema, master disalin ke piring `data/drafts/<id>.html` dan undangan berisi label lengkap yang dapat diubah klien. Pernikahan tetap menyalin label blueprint; undangan non-pernikahan kini menyalin teks setiap elemen `data-lux-field="customLabels.*"` dari master terpilih yang dirender untuk jenis acaranya (`seedRenderedLabels`, `lib/renderedLabels.ts`; `extractRenderedLabels` di `lib/renderTemplate.ts`), sehingga label bawaan memuat token jenis acara dan label Studio Demo tema sejenis. Label yang teks masternya memuat data klien (`{{eventDateFormatted}}`, `{{mainName}}`; `labelKeysWithClientData`) tidak dibekukan agar tetap mengikuti isian. Render pertama itu juga membuat piring (untuk pernikahan lewat `copyMasterToDraft`). Commit 17f9c68 sempat menghapus piring (render selalu dari master); dikembalikan 20 Okt beserta penghapusan piring saat ganti tema (`PUT /api/client/invitations/[id]`), saat undangan dihapus (`removeInvitationFiles`), saat diarsipkan, sapuan piring yatim (`runStaleDataCleanup` → `orphanedDrafts`), dan ukuran folder di Monitoring. Render dengan ID `demo-...` (demo, portofolio) tidak membuat piring. `GET /api/admin/themes/[id]/demo-data` juga tidak lagi mengisi cadangan blueprint untuk tema non-pernikahan (data demo tema satu nama berlaku untuk undangan klien sejenis lewat `applySingleNameContract`). `scripts/clean-single-name-labels.ts` (dry run; `--apply`) memproses undangan non-pernikahan yang berisi salinan lama (eyebrow profil atau ucapan bernilai cadangan pernikahan) atau labelnya kosong: menghapus nilai yang persis sama dengan salinan blueprint, mempertahankan suntingan klien, mengisi ulang label dari master (`seedRenderedLabels`), dan membangun ulang HTML terbit; `theme_demo_<id>` tema satu nama hanya dibersihkan. Jalankan sekali saat deploy sebelum `pm2 reload` (cache HTML terbit di memori bertahan 5 menit); dijalankan ulang tidak memproses apa pun. (d) **Katalog**: `sortThemesForEvent` (`lib/invitationUtils.ts`) menaruh tema yang dibuat untuk jenis acara undangan di depan pada wizard langkah 3 dan daftar tema Studio. (e) Meta description khitan, aqiqah, wisuda tidak lagi menulis titik ganda setelah gelar ("S.Kom.."). (f) `scripts/sync-themes.ts` hanya menyalin `customLabels` dari data demo, bukan seluruh blueprint.
41. **Uji alur menyeluruh 20 Okt 2026 (build produksi lokal port 3200, DB `luxenary_test`; dijaga `e2eFindings20261020.test.ts`):** 6 jenis acara × paket berbeda lewat HTTP ke rute asli dan peramban: login admin kredensial, transfer manual (order, konfirmasi, unggah bukti, tolak lalu unggah ulang, setujui), wizard dan katalog, seluruh seksi Studio dan 8 slot media, tamu (tambah, impor, kuota, WA, ekspor), terbit dan kunci Studio, halaman tamu, RSVP, resepsionis + QR check-in, Kamera Momen (kunci, hapus, kuota), upgrade paket lewat transfer, custom domain, serta seluruh tab admin (tema, Studio Demo, kupon, mitra, keuangan, siklus hidup, buka kunci, portofolio, tim, backup, sesi remote). Dua bug ditemukan dan diperbaiki: (a) undangan mode galeri (EVENT_FINISHED) yang dibuka di subdomain asli dialihkan ke `/memories` milik apex (halaman demo platform), karena `app/(public)/s/[subdomain]/route.ts` membangun URL absolut dari `req.url` yang origin-nya apex (Auth.js menggantinya dengan `NEXTAUTH_URL`). Kini `Location` relatif: `/memories` bila host adalah subdomain undangan, `/s/<sub>/memories` untuk bentuk apex. (b) Tema satu nama hanya menampilkan ucapan yang ada saat HTML terbit dibuat; ucapan tamu sesudahnya baru tampil setelah snapshot dibangun ulang. `buildUniversalWishesSection` kini menyertakan pemuat yang mengambil `/api/public/rsvp?invitationId=` saat halaman dibuka dan merender ulang `#universalWishesList` dengan teks di-escape (sama dengan pemuat `#wishesList` tema pernikahan). Catatan terbuka: batas per IP RSVP 10/menit (`rsvp_post`; dihapus 21 Okt, butir 45) dan unggah Studio 10/menit dapat tercapai bila banyak tamu memakai satu Wi-Fi/CGNAT; klien dapat beralih ke mode galeri sebelum hari acara (sakelar bolak-balik).
42. **Sampul HP video + sampul desktop foto (20 Okt 2026, undangan uji `arya-nadia`; dijaga `e2eFindings20261020.test.ts`):** bila `LANDING_COVER` berupa video dan `LANDING_COVER_DESKTOP` berupa foto, `renderTemplateFile` mengganti `background-image` sampul ke foto desktop pada ≥900 px, tetapi `<video class="lux-cover-video">` (absolute, inset 0) tetap tampil di atasnya sehingga foto desktop tidak pernah terlihat. Blok gaya foto desktop di `lib/renderTemplate.ts` kini menyembunyikan `.lux-cover-video` di dalam `@media (min-width: 900px)`; di HP video tetap diputar. HTML terbit adalah berkas statis (`lib/staticPublisher.ts`), jadi undangan yang sudah terbit baru memakai perbaikan ini setelah dibakar ulang (rute admin `POST /api/admin/invitations/[id]/purge`, atau perubahan lain yang memicu `buildAndSavePublishedHtml`).
43. **Uji responsif semua master pernikahan (21 Okt 2026, demo statis di 320 px dan 375 px; dijaga `e2eFindings20261020.test.ts`):** tiga cacat lintas tema diperbaiki di mesin, sehingga piring `data/drafts` yang sudah ada ikut beres saat dibangun ulang. (a) Dock bawah meluber di 320 px pada 18 dari 32 master ber-dock: tombol Ticket yang disisipkan mesin (`qrDockButtonHtml`) membuat isi dock lebih lebar dari layar (kalandra +15 px, mayang +100 px; aeterna/burgundy-royale/verona dock-nya sendiri lebih lebar dari layar). `fitBottomDock()` di runtime `lib/renderTemplate.ts` mengukur dock dan bertahap memasang `lux-dock-compact` (tombol navigasi berbagi lebar `100vw - 16px`), `lux-dock-tight` (label dirapatkan), lalu `lux-dock-icons` (label disembunyikan) hanya bila masih meluber; dock yang muat tidak berubah, tombol audio berukuran tetap tidak direntangkan. Lebar tahap compact mengikuti ruang di sekitar titik tengah dock (layar penuh di HP, panel kanan 460 px di desktop; aeterna, burgundy-royale, dan verona juga meluber di panel desktop). Diukur ulang saat resize, `document.fonts.ready`, dan setiap ukuran dock atau tombolnya berubah (ResizeObserver, sekali per frame; aeterna mengubah lebar dock sendiri setelah dimuat); dock tersembunyi tidak diukur agar kelas tidak terhapus. (b) Nama orang tua atau Instagram kosong menghasilkan "&" dan tombol "@" yatim di semua master: `&amp;` literal di antara `{{first|secondFather}}` dan `{{...Mother}}` kini diganti token `{{first|secondParentsJoinHtml}}` (terisi hanya bila kedua nama ada), label "Putra/Putri Dari" dan awalan dikosongkan bila kedua nama kosong (`lib/themeEngine.ts`, mengikuti switch nama pertama `displayOrder`), dan tautan `instagram.com/` tanpa handle dibuang setelah token diganti. (c) Video slot media berputar walau tidak terlihat: video sampul tetap berputar di balik undangan yang sudah dibuka dan latar Home/penutup didekode sejak awal. `initSlotVideoVisibility()` memutar video `lux-*-video` hanya saat benar-benar berada di layar dan tidak `visibility: hidden` (IntersectionObserver ditambah pemeriksaan ulang setiap `transitionend`, karena sampul yang dibuka digeser tepat ke tepi atas layar dan disembunyikan lewat transisi); video Home dan penutup tidak lagi `autoplay` sendiri, video penutup `preload="metadata"`. Demo statis `public/demo/<tema>/index.html` (diabaikan git) dan HTML terbit baru memakai perbaikan ini setelah dibangun ulang: saat deploy jalankan `npx tsx scripts/refresh-theme-drafts.ts --apply --keep-drafts` dan bangun ulang demo lewat `compileAndSaveStaticDemo` (atau hapus `public/demo/*/index.html` agar dikompilasi ulang saat dibuka).
44. **Master starlit-dreams dirapikan + RSVP 16 master tidak tersimpan (21 Okt 2026; dijaga `e2eFindings20261020.test.ts`):** (a) Ornamen: buket `couple-frame-2`/`couple-frame-1` dipasang di sudut bawah kartu sampul sesuai arah gambarnya (sebelumnya mungil di sudut atas dan satu dicerminkan); bingkai cermin hero memakai aset baru `public/assets/ornaments/starlit-dreams/midnight-frame.webp` (kaca `midnight-icon.webp` dibuat transparan) dengan foto slot HOME_PHOTO di belakangnya; emblem seksi dipusatkan (`.sec-emblem`); tagline sampul ganda dihapus. (b) Kartu dibuat kaca bening (`--glass-bg` 14% + `--glass-blur` 4px) dan seluruh teks undangan memakai tinta terang (`.main-content section`, `.cover-card`); kartu buatan mesin (`.bank-card`, `.wish-item`) disamakan; tombol "Salin" `modules.css` (`background: currentColor` = warna teksnya sendiri) diperbaiki di master. (c) Mesin: bila master menempatkan `{{homePhotoUrl}}` sendiri (19 master), latar penuh `section#home` tidak lagi disuntikkan (sebelumnya foto Home tampil dua kali); slot video mengganti `<img>` itu dengan `<video class="lux-home-video lux-home-video-inline">`. (d) Token di dalam komentar HTML (`<!-- ... {{giftSectionHtml}} -->`) ikut diganti HTML seksi yang berkomentar, sehingga `-->` pertama menutup komentar master, tag pembuka seksi tertelan, dan `.main-content` tertutup terlalu awal (RSVP dan penutup keluar dari pembungkus); nama token dihapus dari komentar starlit-dreams. (e) RSVP: 5 master (starlit-dreams, vintage-forest, verona, burgundy-royale, aeterna) tidak memuat `{{musicPlayerHtml}}` (tempat handler RSVP universal) dan handler sendirinya tidak mengirim apa pun; 11 master tradisional (bone, gowa, wajo, soppeng, takalar, makassar, bulukumba, maros, rantepao, makale, toraja) mengirim `name`/`pax` sehingga API menolak 400 tanpa memeriksa `res.ok` (rantepao/makale/toraja bahkan menampilkan "Ucapan tersimpan di perangkat"). Semua kini mengirim `guestName`/`guestCount` ke `/api/public/rsvp`, ucapan baru tampil hanya bila server menerima, dan kegagalan ditampilkan jujur. Diuji lewat form di 33 demo master pernikahan (HTTP 200) dan undangan uji terbit `uji-starlit` (baris tersimpan di DB).
45. **RSVP tanpa batas IP, tombol Salin, dan versi modules.css (21 Okt 2026; dijaga `rateLimitSpoofing.test.ts` dan `e2eFindings20261020.test.ts`):** (a) Tamu yang memakai operator seluler yang sama berbagi IP publik (CGNAT), sehingga batas IP RSVP (POST 10/menit, GET 30/menit) menolak tamu sah saat link disebar ke ratusan tamu. Batas IP dihapus: `POST` kini per undangan 300/menit (±1.500 tamu dalam 5 menit) dan 3.000/jam, serta per undangan + nama 3/menit; `GET` tanpa batas dengan cache 15 detik per undangan (`BoundedMemoryCache`, 2.000 entri) yang dihapus saat RSVP baru diterima. Uji HTTP build 3200: 60 tamu berbeda dari satu IP semuanya 200 dan tersimpan; 1.500 GET dari satu IP (25 paralel) semuanya 200; nama sama ke-4 dalam semenit 429. (b) `.btn-copy` di `public/css/modules.css` memakai `background: currentColor` sekaligus `color: var(--bg-dark)`, sehingga latar dan teks tombol "Salin" sama warnanya pada tema yang tidak menimpanya (12 tema, mis. vintage-forest dan tema satu nama); kini tombol garis yang mengikuti warna teks sekitarnya. Diukur di 33 demo master pernikahan: semua terbaca. (c) `/css/*` disajikan dengan `Cache-Control` 7 hari, jadi tautan `modules.css` kini berversi hash isi berkas (`getModulesCssHref()` di `lib/renderTemplate.ts`), termasuk tautan yang ditulis master sendiri (9 master tradisional); HTML terbit lama memakai versi baru setelah dibangun ulang. (d) `starter-blueprint.html` (template dan salinan unduhan `public/downloads/`) tidak lagi menulis token di dalam komentar.
46. **Kamera Momen tanpa batas IP + kontras Kado Digital tema satu nama (21 Okt 2026; dijaga `e2eFindings20261020.test.ts`):** (a) `app/api/public/memories/upload/route.ts` tidak lagi membatasi per IP (`memories_upload:<ip>` 15/menit menolak tamu sah yang berbagi Wi-Fi gedung atau IP CGNAT saat acara). Batas kini dihitung setelah validasi data, sebelum kueri DB: per undangan 180/menit (`memories_upload:inv:<id>`) dan per undangan + `senderEmail` 10/menit (`memories_upload:sender:<id>:<email>`); kuota per undangan dan kunci Kamera Momen tetap berlaku. Uji: 30 pengirim berbeda dari satu IP tidak ada yang 429; pengirim yang sama ke-11 dan ke-12 dalam semenit 429. (b) `buildUniversalGiftSection` (`lib/themeEngine.ts`, dipakai 10 tema satu nama: al-fariz, al-khalid, buaian, cendekia, fajar, festivo, kalandra-birthday, riang, sinergi, toga) menulis nama bank dan tombol "Salin No. Rekening" dengan `var(--primary)` murni di atas kartu bernada sama: kontras 1,9:1 di sinergi. Kini `color-mix(in srgb, var(--primary) 30%, var(--text-main))`; diukur di 10 demo: 5,1:1 (sinergi) sampai 17,6:1. Pemeriksaan visual 11 master non-pernikahan di 375 px (buka sampul, gulir penuh): tidak ada elemen tersangkut transparan dan tidak ada luapan horizontal. Catatan deploy: undangan terbit lama memakai master yang diperbaiki (RSVP butir 44) hanya setelah `npx tsx scripts/refresh-theme-drafts.ts --apply` dijalankan sekali tanpa `--keep-drafts` (deploy.sh memakai `--keep-drafts`).
47. **Unggahan admin di luar git (21 Okt 2026, temuan sedang audit 19 Okt; dijaga `adminUploadsOutsideGit.test.ts`):** unggah aset Studio Demo menimpa `public/demo/<tema>/<slot>.*` (724 berkas dilacak git), unggah logo/favicon menimpa `public/assets/brand/*`, `public/favicon.ico`, `app/icon.png`, dan `app/apple-icon.png`; `git pull --ff-only` di deploy.sh berhenti bila commit baru mengubah berkas yang sama, dan hapus slot menghapus foto bawaan git. Kini (a) `app/api/admin/themes/[id]/demo-asset/route.ts` menulis dan menghapus di `public/uploads/demo/<tema>/` dan menyimpan URL `/uploads/demo/<tema>/<slot>.<ext>` di `theme_demo_<tema>` (disajikan rute `app/uploads/[...path]`, karena Next hanya menyajikan berkas `public/` yang ada saat build); hapus tema ikut membersihkan folder itu. (b) Logo/favicon ke `public/uploads/brand/`, disajikan `/brand/<berkas>` dengan bawaan git sebagai cadangan; seluruh rujukan (`app/layout.tsx`, `app/(admin)/layout.tsx`, `app/manifest.ts`, `components/BrandLogo.tsx`, `/api/public/settings`) memakai `/brand/`. (c) `app/icon.png` dan `app/apple-icon.png` dihapus dari repo: berkas konvensi Next mengalahkan `icons` metadata, sehingga favicon unggahan sebelumnya baru tampil setelah build ulang (isinya identik dengan `public/assets/brand/favicon-96x96.png` dan `apple-touch-icon.png`). (d) `.gitignore` mengabaikan `/public/uploads/demo/` dan `/public/uploads/brand/`. (e) Bila pull gagal, deploy.sh mencantumkan berkas unggahan lama yang diubah di server. Unggahan lama di server tetap tampil (URL `/demo/<tema>/...` dan berkas `public/assets/brand/` masih dibaca); pull pertama commit ini berhenti hanya bila `app/icon.png`/`app/apple-icon.png` pernah ditimpa unggahan favicon di server. Uji HTTP build produksi port 3200: 20/20 (head memakai `/brand/favicon-*`, `/icon.png` 404, logo unggahan langsung tersaji + ETag 304, aset demo tersaji dan dipakai demo statis, hapus slot mempertahankan foto bawaan, `git status` berkas terlacak tidak berubah). Di luar cakupan: unggah master tema (`themes/<acara>/<kategori>/<id>.html`) masih menulis ke folder yang dilacak git karena master adalah bagian model salin tema; perlu keputusan pemilik.
48. **Perbaikan uji total 21 Okt 2026 (di luar payment gateway dan login Google; dijaga `fullAudit20261021.test.ts`):** (a) Nama tamu kembar: `POST /api/client/guests`, `/guests/bulk`, dan `PUT /guests/[id]` memeriksa nama lalu menulis tanpa kunci, sehingga 6 permintaan bersamaan menyimpan 2 baris bernama sama (klik ganda "Tambah", impor ganda). Kini pemeriksaan dan penulisan berjalan di bawah `withGuestNameLock` (`lib/guestNameLock.ts`, `pg_advisory_xact_lock` per undangan); slug tamu memakai akhiran acak, bukan `Date.now()`. (b) Aset Studio Demo dinilai dari isi berkas (`file-type`): hanya JPG/PNG/WebP, MP4/WebM/MOV, dan audio; SVG (dapat menjalankan skrip di origin platform karena CSP masih Report-Only) dan HTML berkedok gambar ditolak 415; ekstensi mengikuti isi dan hasil pengoptimal; mengosongkan atau mengganti slot menghapus semua format slot itu termasuk `.svg` unggahan lama. Input logo vendor admin tidak lagi menawarkan SVG. (c) Musik preset admin dinilai dari isi berkas (audio, atau `video/mp4` untuk M4A), bukan nama/tipe kiriman browser. (d) Tema unggahan admin dirender: `resolveThemeEntry` (`lib/renderTemplate.ts`) membaca entri dari letak master `themes/<acara>/<gaya>/<id>.html` bila id tidak ada di `THEME_MAP` (sebelumnya `renderTemplateFile` melempar galat sehingga demo dan undangan tema itu gagal). (e) Body rusak: `readJsonBody`/`readFormBody` (`lib/requestBody.ts`) melempar `HttpError(400)`; 27 rute POST/PUT/PATCH yang membalas 500 untuk JSON rusak atau body bukan multipart kini 400 tanpa mencatat galat server. (f) Approve admin mewajibkan bukti transfer untuk semua order (unggah bukti menjadikan order `MANUAL_TRANSFER`); order gateway tanpa bukti tidak lagi dapat disetujui lewat API. Uji HTTP build produksi 3200: 39/39 (8 tambah bersamaan -> 1 baris, 7 x 400; dua impor bersamaan -> 30 baris; ganti nama bersamaan -> 200 + 400; SVG/HTML 415, WebP asli tersaji; teks berkedok MP3 400, MP3 asli tersaji `audio/mpeg`; tema unggahan aktif terender di `/demo/<id>`; 0 rute 500 untuk body rusak; approve GATEWAY tanpa bukti 400 dan order tetap PENDING), matriks otorisasi 206 rute tidak berubah.
49. **Tautan tamu bentuk /Nama (21 Okt 2026; dijaga `subdomainProxy.test.ts`):** di subdomain atau custom domain, `proxy.ts` me-rewrite `/Nama` ke `?to=Nama` secara internal, sedangkan skrip runtime (`resolveGuestName`) dan 22 master tema membaca nama tamu dari `location.search` peramban, sehingga undangan tampil tanpa nama tamu. Kini `guestPathRedirect` mengalihkan (307) `/Nama` ke `/?to=Nama` dan `/v=Nama` ke `/?v=Nama` di host yang sama (persen-encoding di-decode; encoding rusak dipakai apa adanya; query lain ikut). Akibatnya `/<slug>` di host undangan kini dibaca sebagai nama tamu, jadi redirect paket tanpa Kamera Momen di `/memories` dan `/sharemoment` serta tautan "lihat undangan"/"Kamera Momen" di galeri memakai `invitationHomePath` (`lib/serverDomainUtils.ts`): `/` di subdomain atau custom domain undangan, `/<slug>` di apex. Uji HTTP build produksi 3200 (header Host subdomain): `/Budi%20Santoso` -> `/?to=Budi+Santoso`, `/v=Rina` -> `/?v=Rina`, `/memories` paket TIER_1 -> `/` (apex tetap `/<slug>`), galeri subdomain menautkan `/?view=invitation` dan `/sharemoment`, rute `/memories`, `/sharemoment`, `/receptionist`, `/galery` tetap 200. Cabang custom domain memakai fungsi yang sama tetapi belum diuji lewat HTTP. Deteksi host undangan (`invitationHomePath` dan redirect mode galeri di `app/(public)/s/[subdomain]/route.ts`) kini mencocokkan host persis dengan `<subdomain>.<apex>` (`getApexRootDomain`), bukan awalan `<subdomain>.`: awalan juga cocok dengan apex itu sendiri bila subdomain klien sama dengan label pertama domain utama. Thumbnail katalog riang, fajar, buaian, dan prakarsa diisi sementara dari foto sampul dummy yang dipakai demo masing-masing (festivo, al-fariz, al-khalid, sinergi; 600x900 dan 900x600) sampai admin mengunggah penggantinya di Studio Demo (`thumbnailMobileUrl`/`thumbnailDesktopUrl` mengalahkan berkas bawaan). Thumbnail al-fariz, al-khalid, cendekia, dan sinergi dibangun ulang dari demo terkini lewat `scripts/generate-all-thumbnails.ts <tema>` (400x800 dan 1280x800): thumbnail sinergi lama menampilkan token mentah `{{eventBadge || "UNDANGAN RESMI"}}`. 37 thumbnail bawaan masih tangkapan layar batch `8964b7c` dan belum mengikuti perubahan master sesudahnya. Teks samar di belakang kartu sampul tema satu nama berasal dari gambar sampul dummy yang memuat teks (bukan galat render). README tidak lagi menyebut batas 300/1.000 tamu: teks paket untuk pembeli (`features_tier1`) menjanjikan tautan tamu tanpa batas dan kode tidak membatasi jumlah tamu.
50. **Pemeriksaan database untuk server baru (23 Okt 2026):** pada database kosong, 24 migrasi + `prisma db seed` + `npm run themes:sync` menghasilkan 22 tabel, 116 pengaturan, 44 tema aktif, dan 44 data demo; skema hasil migrasi identik dengan `schema.prisma` (`prisma migrate diff --exit-code` = 0). Satu-satunya foreign key tanpa indeks, `invitations.themeId` (dipakai cek tema terpakai saat hapus tema dan kueri per tema), kini berindeks (migrasi `20261023100000_invitations_theme_index`). Akun Super Admin pertama hanya dibuat bila `SEED_ADMIN_EMAIL` (dan opsional `SEED_ADMIN_PASSWORD`) diisi di `.env` server sebelum deploy pertama; kunci payment gateway diisi dari tab pengaturan admin.

## 26. Matriks Fitur Tema (hasil render mesin nyata, 1 Oktober 2026)

Katalog saat ini berisi **81 tema master fisik** (34 `wedding`, 37 `personal`, 10 `event`; hitung ulang dengan `find themes -path themes/_blueprints -prune -o -name '*.html' -print | wc -l`). Semuanya terbuka untuk semua paket (`TIER_1`, `TIER_2`, `TIER_3`); tema tidak punya harga maupun label premium (kolom `isPremium` dan `price` dihapus oleh migrasi `20261001120000_drop_theme_price_and_premium`, termasuk lencana "Premium" di pemilih tema klien). Paket (Serenade, Symphony, Eternity) dibedakan oleh kapabilitas fitur (`capabilities_tier1..3`, kuota roll kamera, retensi), bukan oleh tema; `minimalist`/`modern`/`traditional` adalah kategori gaya desain, bukan nama paket.

> *Catatan Evolusi:* Matriks pengukuran di bawah adalah hasil audit baseline 39 tema awal (1 Oktober 2026). Pada 3–5 November 2026, katalog diperluas menjadi **54 tema fisik mandiri** (penambahan 15 master berilustrasi non-wedding baru: `balonku`, `gala`, `riang`, `fajar`, `nur`, `sakinah`, `barakah`, `buaian`, `mungil`, `akademia`, `laurel`, `toga`, `forum`, `prakarsa`, `temu`) yang seluruhnya telah mengadopsi layout split desktop dan token dinamis, serta diperkaya oleh generator visual **Theme Builder Unlimited 3.0** di `/admin/theme-builder` (November 2026).

Angka berikut diukur dengan merender seluruh 39 tema lewat `renderTemplateFile` (`lib/renderTemplate.ts`) memakai data berpenanda unik pada database uji, lalu memeriksa keluarannya. Pernyataan "seluruh tema" di bagian lain dokumen ini bersifat historis per tahap pengembangan. Matriks ini juga historis: hanya mencakup 39 tema per 1 Oktober 2026 dan belum diukur ulang untuk 81 tema saat ini. Tidak ada error render pada 39 tema itu.

| Fitur | Jumlah tema | Tema yang tidak memilikinya |
|---|---|---|
| Tinggi `100dvh` | 39 / 39 | - |
| Skrip RSVP `/api/public/rsvp` | 39 / 39 | - |
| Bebas teks statis `﷽` pada hasil render | 39 / 39 | - |
| Layout split desktop 460px | 33 / 39 | al-khalid, kalandra-birthday, cendekia, festivo, sinergi, al-fariz |
| Hitung mundur (`eventCountdownTarget`) | 33 / 39 | al-khalid, kalandra-birthday, cendekia, festivo, sinergi, al-fariz |
| `requestSmartFullscreen()` | 30 / 39 | aeterna, verona, burgundy-royale, al-khalid, kalandra-birthday, festivo, sinergi, cendekia, al-fariz |
| Mitra Vendor (`vendorsSectionHtml`) | 35 / 39 | aeterna, verona, burgundy-royale, starlit-dreams |
| Galeri Kenangan Tamu (`memoriesSectionHtml`) | 27 / 39 | aeterna, verona, burgundy-royale, vintage-forest, bone, bulukumba, gowa, makassar, maros, soppeng, takalar, wajo |
| Salam Pembuka (`openingGreeting`) | 25 / 39 | al-khalid, kalandra-birthday, cendekia, festivo, sinergi, al-fariz, bone, bulukumba, gowa, makassar, maros, soppeng, takalar, wajo |
| Tautan Google Calendar (`googleCalendarUrl`) | 21 / 39 | aeterna, verona, burgundy-royale, al-khalid, kalandra-birthday, festivo, sinergi, cendekia, al-fariz, bone, bugis, bulukumba, gowa, makassar, maros, soppeng, takalar, wajo |
| `overflow-wrap: break-word` | 32 / 39 | al-khalid, kalandra-birthday, cendekia, festivo, sinergi, starlit-dreams, al-fariz |
| Gaya `::selection` kustom | 39 / 39 | - (5 Okt 2026: 27 tema yang tertinggal memakai `color-mix` dari token `--accent` atau `--gold` milik tema; dijaga `themeSelectionStyle.test.ts`) |
| `text-wrap: balance`/`pretty` | 1 / 39 | 38 tema |

Status RSVP yang dikirim tema berbeda-beda (15 tema `hadir`/`tidak`; 17 tema `HADIR`/`TIDAK_HADIR`, 14 di antaranya juga `RAGU`). `lib/rsvpStatus.ts` menormalkannya ke `hadir`/`tidak`/`ragu` saat `POST /api/public/rsvp` (nilai lain: HTTP 400; nama maksimal 100 dan pesan maksimal 1000 karakter), dan dipakai juga oleh statistik dan filter dasbor klien.

Tanggal acara untuk kalender dan hitung mundur diambil dari Sesi Acara Utama (`isPrimary: true`, jatuh ke sesi pertama bila tidak ada), di `lib/themeEngine.ts`. Skrip pengukurnya tidak disimpan di repo; `scripts/test-theme-matrix.ts` dan `scripts/audit-theme-integrity.ts` tetap menjadi uji rutin (render tanpa error, tanpa XSS, aset ada), bukan uji cakupan fitur.





## 27. Riwayat Perubahan Terbaru (Butir 86 ke Atas)

Diuji dengan `__tests__/unit/auditFixes20261014.test.ts` dan `__tests__/integration/auditFixes20261014.test.ts` (database `luxenary_test`).

> **Arsip Butir 1–85 (14 Okt – 21 Nov 2026):** Seluruh riwayat butir 1–85 tersimpan utuh di [`docs/archive/CHANGELOG_ARSITEKTUR_2026.md`](./archive/CHANGELOG_ARSITEKTUR_2026.md). Di bawah ini adalah log arsitektur mutakhir aktif (butir 86–100):

86. **Rekonstruksi Arsitektur Opsi B: Eliminasi Total Theme Variants (`parentTheme`), Editor Master Mandiri, 3 Blueprint Native Terpisah, & Pembersihan Total Warisan `GROOM_PHOTO` (21 Nov 2026, keputusan pemilik).**
    - **Eliminasi 100% Theme Variants (`parentTheme`):** Setiap tema kini mutlak berdiri sendiri (*1 baris DB = 1 berkas master `.html` mandiri*; setiap variasi desain dibuat sebagai tema baru terpisah). Kolom `Theme.parentTheme` dihapus dari `prisma/schema.prisma` (migrasi `prisma/migrations/20261121193000_drop_theme_parent_theme/migration.sql`); seluruh berkas varian lama (`lib/themeVariants.ts`, `lib/themeVariantCss.ts`, `app/api/admin/theme-variants/route.ts`, `app/(admin)/admin/theme-variants/page.tsx`, `components/admin/ThemeVariantEditor.tsx`, `__tests__/integration/themeVariants*.test.ts`) dihapus dan seluruh cabang `resolveVariant`/`parentTheme` dibersihkan dari `lib/renderTemplate.ts`, `lib/themeEngine.ts`, `lib/demoPublisher.ts`, `lib/themeArtPreview.ts`, `lib/themeDefaultMedia.ts`, `app/api/admin/themes/{route,sync/route}.ts`, `app/api/admin/theme-builder/route.ts`, `app/api/public/themes/route.ts`, `app/demo/page.tsx`, `app/api/client/invitations/{free-draft,[id]}/route.ts`, serta katalog admin `app/(admin)/admin/page.tsx` (tombol **Buat Varian** dihapus).
    - **Editor Master Mandiri (`/admin/master-editor`):** Fitur sunting tema master tulisan tangan dipertahankan bersih tanpa konsep induk/varian di `app/(admin)/admin/master-editor/page.tsx`, `components/admin/MasterEditor.tsx`, `app/api/admin/master-editor/route.ts` (`GET ?id=`, `POST ?preview`, `PUT { masterId, overrides, defaultMedia?, mediaSlots? }` + penyegaran piring `invitation_drafts` berstatus `DRAFT`), `lib/masterEdits.ts`, dan `lib/masterOverrideCss.ts`.
    - **3 Blueprint Native Mandiri & Seksi `#story` Native di Semua Mode:** Folder `themes/_blueprints/single-name/` dan `SHARED_BLUEPRINT_FOLDERS` (`lib/themePaths.ts`) dihapus total. `lib/themeBuilder/compile.ts` kini memetakan `BLUEPRINT_FILES: Record<BuilderEventType, string>` langsung ke 3 blueprint mandiri: `wedding/starter-blueprint.html`, `personal/starter-blueprint-personal.html`, dan `event/starter-blueprint-event.html` (beserta salinan sinkron di `public/downloads/`). Blueprint `PERSONAL` dan `EVENT` kini memiliki blok native `{{#if showStory}}<section class="sec-flow" id="story" data-lux-section="story">...</section>{{/if}}` dan tautan dock `#story`; blueprint `EVENT` menghapus total `couple-parents-1` / `{{parentsHtml}}` dan CSS `.couple-parents` agar murni non-personal. `lib/themeBuilder/spec.ts` membuka seksi/blok/varian `story` untuk ketiga mode, mengeluarkan `couple-parents-1` dari `familyBlocks("EVENT")`, dan memetakan `photoBlockMediaInfo("couple-photo-1", eventType)` ke slot kanonikal per mode. `lib/renderTemplate.ts` menyaring duplikasi `<section id="story">` dari `{{extraSectionsHtml}}` apabila template sudah memuat `{{storyItemsHtml}}`/`{{storySectionHtml}}` native.
    - **Eliminasi Total Warisan `GROOM_PHOTO` di `PERSONAL` & `EVENT`:** 47 entri `PERSONAL`/`EVENT` di `lib/themeMediaSlotsCatalog.json` dimigrasikan ke `PROFILE_PHOTO`/`EVENT_PHOTO` (dilengkapi migrasi SQL `prisma/migrations/20261121194500_migrate_single_event_media_slots/migration.sql`). Seluruh fallback warisan `GROOM_PHOTO` dihapus dari `lib/themeMediaSlots.ts` (`parseThemeMediaSlots(raw)` murni), `lib/themeEngine.ts` (`clientPhotoFlags`, `composePersonalData`, `composeEventData`), `lib/themeBuilder/{mediaSlots,server}.ts`, Studio (`app/(client)/dashboard/invitation/[id]/page.tsx`), dan Audit Pra-Rilis (`app/(client)/dashboard/settings/page.tsx`).
    - **Verifikasi Empiris:** `grep` 0 sisa simbol `parentTheme`/`resolveVariant`/`themeVariantCss`/`theme-variants`/`ThemeVariantEditor`/`SHARED_BLUEPRINT_FOLDERS`/`starter-blueprint-single`; `npx prisma generate` + `npx tsc --noEmit` Exit 0; seluruh 65 berkas tes unit + `builderSingleName.test.ts` lulus 100%; dan skrip asersi runtime `npx tsx` memverifikasi `compileAndAudit` 3 mode + konversi 6 arah `WEDDING ↔ PERSONAL ↔ EVENT` (0 issue), `id="story"` tepat 1× tanpa duplikasi, `couple-parents-1` hadir di `PERSONAL` dan absen di `EVENT`, slot native `builderMediaSlots`, serta 0 `GROOM_PHOTO` pada entri `PERSONAL`/`EVENT` di `lib/themeMediaSlotsCatalog.json`.
87. **Isolasi Ketat 3 Mode di Klien, Penyatuan Aksi `CHANGE_INVITATION_MODE`, Eliminasi Arsitektur Biner `BuilderFamily`, & Pemurnian Kontrak Data/Demo 3 Mode (21 Nov 2026, keputusan pemilik).**
    - **Isolasi Ketat Pemilihan Tema 3 Mode & Penyatuan `CHANGE_INVITATION_MODE` (`app/(client)/dashboard/setup/page.tsx`, `app/(client)/dashboard/invitation/[id]/page.tsx`, `app/api/client/invitations/[id]/route.ts`, `app/packages/page.tsx`, `lib/invitationUtils.ts`):** (a) Setup Wizard Step 3 dan Studio Seksi 1 menghapus total state & UI lintas mode (`setupBrowseMode`, `studioBrowseMode`, `pendingSetupCrossTheme`, `pendingCrossModeTheme`, `handleConfirmCrossModeTheme`, tab mode lain, serta modal konfirmasi lintas mode); klien hanya melihat tema milik mode aktif via `isThemeInMode(theme.eventType, activeMode)` (pengganti `isThemeCompatible`) disertai banner informasi & tautan ke `/contact` agar klien dapat meminta CS/Admin menyalin & mengadaptasi desain dari mode lain via Theme Builder (dan tombol **Ubah Mode Acara** kembali ke Step 0 pada Setup Wizard); (b) aksi duplikat `CHANGE_FREE_DRAFT_EVENT_TYPE` + `CHANGE_DRAFT_EVENT_TYPE` pada `PUT /api/client/invitations/[id]` disatukan menjadi satu aksi eksplisit **`CHANGE_INVITATION_MODE`** (`handleChangeInvitationMode` di Studio) yang berlaku selama `status === "DRAFT"` (termasuk Draf Gratis maupun berbayar), *emergency unlock*, atau Admin, dan ditolak `403 EVENT_TYPE_LOCKED` setelah undangan terbit; (c) cabang warisan `GROOM_PHOTO` non-wedding dihapus dari `getMediaSlotLabel()`.
    - **Eliminasi Arsitektur Biner `BuilderFamily` & Kejelasan Penamaan (`lib/themeBuilder/{spec,compile,mediaSlots,templates,legacySeed,texts}.ts`, `lib/themeEngine.ts`, `lib/participantUtils.ts`, `components/admin/{MasterEditor,masterReadability}.tsx`, `components/admin/themeBuilder/{OrnamentInspector,BuilderPanels,ThemeBuilder}.tsx`):** (a) menghapus tipe/helper biner `BuilderFamily`, `builderFamilyOf`, `SINGLE_ABSENT_BLOCKS`, `SINGLE_TEXT_KEYS`, dan `applySingleNameContract`; menggantinya dengan kontrak deklaratif 3 mode (`ABSENT_BLOCKS_BY_MODE`, `TEXT_KEYS_BY_MODE`, `EVENTS_TOKEN`, `ORNAMENT_SLOT_TOKEN` via `ornamentSlotBinding`, `ORNAMENT_TEXT_TOKEN_MARKUP` bertipe `Record<BuilderEventType, ...>`) dan penamaan fungsi eksplisit (`blocksForMode`, `sectionsForMode`, `orderableSectionsForMode`, `textsForMode`, `layoutStylesForMode`, `ornamentMediaSlotsForMode`, `ornamentTextTokensForMode`); (b) memecah `applySingleNameContract` di `lib/themeEngine.ts` menjadi `finalizePersonalData` dan `finalizeEventData` di atas helper murni `buildModeOutputPayload`, serta mengganti nama `themeVariants` → `builderSectionLayouts` dan `singlePerson` → `extractPrimaryParticipant` (`lib/participantUtils.ts`); (c) mengganti nama berkas & tes sisa istilah varian/single-name menjadi jelas dan akurat: `components/admin/masterReadability.ts`, `__tests__/unit/masterColorTools.test.ts`, `__tests__/integration/builderModes.test.ts`, `__tests__/integration/builderModesFlow.test.ts`, dan `__tests__/integration/modeLabels.test.ts`, serta membersihkan komentar usang `"Varian Tema"` pada `lib/themeTokenize.ts` dan `scripts/audit-master-contrast.ts`.
    - **Pemurnian Kontrak Data & Demo 3 Mode Murni (`lib/demoRegistry.ts`, `lib/demoInvitation.ts`, `prisma/defaultSettings.ts`, `lib/themeEngine.ts`, `lib/renderTemplate.ts`, `lib/invitationUtils.ts`, `lib/participantUtils.ts`, `app/demo/[theme]/sharemoment/page.tsx`, `app/api/public/themes/route.ts`, `app/api/public/invitations/[slug]/calendar.ics/route.ts`, `app/api/admin/themes/[id]/demo-data/route.ts`):** menghapus seluruh warisan 6 jenis acara & kebocoran kunci pernikahan (`p.child`/`p.baby`, `childName`/`babyName`/`graduateName`, `childPhotoUrl`/`babyPhotoUrl`/`graduatePhotoUrl`, `|| demo.groomPhotoUrl` fallback pada non-wedding, serta kunci `groom*`/`bride*` pada seluruh entri demo `PERSONAL`/`EVENT`) sehingga `participantsJson` dan `DEMO_REGISTRY` 100% murni 3 mode (`WEDDING`: `{ groom, bride }`, `PERSONAL`: `{ person, parents? }`, `EVENT`: `{ event }`). Selektor DOM/CSS template master (`#couple`, `.couple-card`, `data-lux-block="couple-*"`, `customLabels.coupleTitle`) tetap dipertahankan agar kompatibel penuh dengan seluruh 81 berkas master HTML dan `public/css/modules.css`.
    - **Verifikasi Empiris:** (1) `grep` sweep 0 match untuk seluruh simbol yang dieliminasi (`BuilderFamily`, `builderFamilyOf`, `applySingleNameContract`, `isThemeCompatible`, `CHANGE_FREE_DRAFT_EVENT_TYPE`, `CHANGE_DRAFT_EVENT_TYPE`, `setupBrowseMode`, `studioBrowseMode`, `pendingSetupCrossTheme`, `pendingCrossModeTheme`, `variantReadability`, `familyBlocks`, `familySections`, `familyTexts`, `familyVariantGroups`, `SINGLE_ABSENT_BLOCKS`, `SINGLE_TEXT_KEYS`); (2) `npx tsc --noEmit` Exit 0; (3) Vitest (`__tests__/unit/` + `builderModes.test.ts` + `modeLabels.test.ts`): **66/66 berkas tes lulus (1058 passed, 10 DB-gated skipped, 0 failed)**; (4) `npm run test:hygiene`: **0 Error, 0 Warning** (4 domain); (5) asersi runtime `npx tsx`: `ALL_RUNTIME_ASSERTIONS_PASSED totalThemes=81 wedding=34 personal=37 event=10` (kompilasi & audit 3 blueprint + konversi 6 arah 0 issue, isolasi slot & mode ketat, 0 kunci warisan/pernikahan di `DEMO_REGISTRY` non-wedding, serta render nyata seluruh 81 berkas master HTML tanpa token `{{...}}` tersisa dan `parentsHtml === ""` pada seluruh tema `EVENT`).
88. **Audit Menyeluruh Pasca Rekonstruksi (16 Perbaikan Bug Lintas DB, API, Admin Demo Studio, Master Editor, & Suite Integrasi Penuh 172 Berkas — 21 Nov 2026).**
    - **Perbaikan Migrasi SQL & Verifikasi DB Nyata (`prisma/migrations/20261121194500_migrate_single_event_media_slots/migration.sql`):** memperbaiki nama kolom `"event_type"` → `"eventType"` pada `UPDATE "themes"` (sebelumnya pasti gagal `42703` saat `prisma migrate deploy`) serta melengkapi migrasi slot `GROOM_PHOTO` → `PROFILE_PHOTO`/`EVENT_PHOTO` untuk `invitations.theme_media_slots` dan `media."mediaSlot"`; kedua migrasi Opsi B (`20261121193000_drop_theme_parent_theme` & `20261121194500_migrate_single_event_media_slots`) diterapkan dan diverifikasi langsung pada `luxenary_test` (`parentThemeCol=0`, `nonWeddingGroomSlots=0`, paritas 1:1 `disk=81 catalog=81 db=81`).
    - **Perbaikan 5 API Missing `subEvent` & Format Nama Undangan (`app/api/client/{invitations,onboarding-state}/route.ts`, `app/api/admin/{portfolio,subdomains,subdomains/recycle}/route.ts`, `lib/invitationUtils.ts`):** menambahkan `subEvent: true` pada kelima query Prisma dan menyempurnakan `resolveInvitationDisplayName()` (usia ulang tahun `"Rani — Ulang Tahun ke-7"` pada `PERSONAL` serta judul bersih tanpa duplikasi sub-acara pada `EVENT`).
    - **Admin Demo Studio 3-Mode Murni & Sinkronisasi Studio Klien (`app/(admin)/admin/page.tsx`, `app/api/admin/themes/[id]/demo-asset/route.ts`, `app/(client)/dashboard/invitation/[id]/page.tsx`, `app/api/client/invitations/[id]/route.ts`):** (a) Demo Studio Admin dipisah tegas 3 mode (`WEDDING`: `groom`/`bride`; `PERSONAL`: `profile` → `personPhotoUrl` + `personName`/`personNickname`/`parentName`/`personInstagram`; `EVENT`: `event` → `eventPhotoUrl` + `eventTitle`/`eventSubtitle` tanpa kolom orang tua) lengkap dengan dukungan upload/hapus slot `profile` & `event` di `demo-asset`; (b) `handleSwitchSubEvent` di Studio klien kini menyinkronkan ulang `subEvent`, `openingQuote`, `openingQuoteRef`, `featureSettings`, `savedSnapshot`, dan menyegarkan iframe pratinjau; tombol header Draf Gratis diseragamkan (`Ganti Mode Acara` + reset `selectedFreeSubEvent` + tampilan badge `subEvent`); migrasi `CHANGE_INVITATION_MODE` `PERSONAL → WEDDING` mempertahankan nama lengkap `prevNames.full`.
    - **Engine, Master Layout, Builder & Penegakan Invarian Piring (`lib/masterLayout.ts`, `components/admin/themeBuilder/BuilderPanels.tsx`, `app/api/admin/{theme-builder,master-editor,themes}/route.ts`, `app/api/admin/themes/sync/route.ts`, `scripts/{sync-themes,audit-slot-visibility,tokenize-masters}.ts`, `lib/themeBuilder/spec.ts`):** (a) `SLOT_PHOTO_TOKENS` di `lib/masterLayout.ts` dibersihkan menjadi tepat 1 token kanonikal per slot (`GROOM_PHOTO` → `firstPhotoUrl`, `BRIDE_PHOTO` → `secondPhotoUrl`, `PROFILE_PHOTO`/`EVENT_PHOTO` → `mainPhotoUrl`) untuk mencegah duplikasi 2 `<img>` pada bingkai ornamen `PERSONAL`; (b) `SLOT_LABELS` pada `BuilderPanels.tsx` melengkapi label `PROFILE_PHOTO` & `EVENT_PHOTO`; (c) menghapus `invitationDraft.deleteMany` yang melanggar invarian piring beku (`invitation_drafts`) pada `PUT /api/admin/{theme-builder,master-editor,themes}` (menyelaraskan kembali dengan `builderThemeClientFlow.test.ts` dan `scripts/refresh-theme-drafts.ts`); (d) `scripts/sync-themes.ts` memakai `resolveSubEventMeta` untuk kutipan demo `PERSONAL`/`EVENT` (tidak lagi menyuntikkan QS Ar-Rum 21), `app/api/admin/themes/sync/route.ts` membuang loop legacy `themes/<style>/` dan ikut menyinkronkan `subEvent`/`mediaSlots`, `scripts/audit-slot-visibility.ts` memakai `PROFILE_PHOTO`/`EVENT_PHOTO` per mode, serta berkas uji yatim `themes/personal/modern/cpw*.html`, `public/demo/{cpwpaluh8,__slotaudit}`, dan `themes/.DS_Store` dibersihkan (beserta perbaikan `afterAll` 3-folder `themeBuilder.test.ts` dan penambahan `pool.end()` pada 8 tes integrasi agar koneksi PG tidak bocor).
    - **Verifikasi Empiris Penuh:** `npx next typegen` + `npx tsc --noEmit` Exit 0; `npx eslint --max-warnings=0 .` (seluruh repo) Exit 0; `npm run test:hygiene` 0 Error / 0 Warning; `npm run build` (`next build` 16.4.6 Turbopack) Exit 0; paritas DB `luxenary_test` `disk=81 catalog=81 db=81 parentThemeCol=0 nonWeddingGroomSlots=0`; serta Vitest terhadap `luxenary_test`: **169/169 berkas non-`pg_dump` lulus 100%** (8/8 berkas perbaikan ulang lulus 127/127 tes; 3 tes backup `pg_dump` hanya butuh biner CLI `pg_dump` yang tidak dibundel di `@embedded-postgres` lokal).
89. **Perbaikan Bug Produksi Routing Portofolio (`/portfolio/[slug]` & `/portfolio/assets/[slug]/[file]`) + Pengujian E2E Penuh 14 Fase Frontend Chrome & Backend (`140/140` Lulus — 21 Nov 2026).**
    - **Akar Masalah yang Ditemukan lewat Pengujian E2E Nyata (`proxy.ts`, `app/portfolio/assets/[slug]/[file]/route.ts`):** Blok warisan `// 7. Isolated Portfolio Routing` di `proxy.ts` (peninggalan sebelum `app/portfolio/[slug]/route.ts` dibuat pada 3 Sep 2026) masih me-rewrite setiap permintaan `/portfolio/{slug}` menjadi `/portfolio/{slug}.html`. Karena `isSafePathSegment` menolak segmen bertitik (`.html`), rewrite ini menyebabkan **404 di produksi R2/S3** (karena handler mencari `portfolio/{slug}.html.html` dan ditolak `isSafePathSegment`) serta **HTTP 500 `ECONNRESET`** saat `next start` lokal mencoba mem-proxy file runtime yang dibuat pasca build.
    - **Perbaikan Bedah:** (1) menghapus blok rewrite warisan `.html` di `proxy.ts` sehingga `/portfolio/{slug}` diteruskan langsung (`passNext()`) ke `app/portfolio/[slug]/route.ts`; (2) menambahkan route handler `app/portfolio/assets/[slug]/[file]/route.ts` (validasi `isSafePathSegment`, whitelist MIME media gambar/audio/video — menolak `.json`/`.html`, `ensureSharedFile`, ETag `304`, dan `Cache-Control`) agar aset kloningan runtime lokal seperti `cover.webp` tetap dilayani `200 OK` pada `next start` tanpa bergantung manifest build-time; (3) menambahkan tes regresi di `__tests__/unit/subdomainProxy.test.ts`.
    - **Verifikasi Empiris:** `next typegen` + `tsc --noEmit` Exit 0; `eslint --max-warnings=0 .` Exit 0; `npm run test:hygiene` 0 Error/0 Warning; `scripts/check-migrations.ts` lolos; `scripts/audit-asset-refs.ts` 0 rujukan putus; 5 skrip CI (`complete-system-audit` 14/14, `end-to-end-stress-audit` 16/16, `master-e2e-stress-test` 6/6, `test-security-penetration` 4/4, `test-theme-matrix` 81/81); Vitest penuh pada `luxenary_test` **2.200/2.202 lulus & `numPendingTests: 0`** (2 tes `pg_dump` hanya butuh CLI `pg_dump` lokal); `next build` Exit 0; serta pengujian E2E nyata pada server produksi terisolasi (`next start`, `luxenary_test`, kredensial Cloudflare/R2 dikosongkan) dengan Chrome headless CDP pada viewport Desktop `1440×900` & Mobile `375×812` dari Registrasi, Free Trial, Pembayaran, Setup Wizard, Upgrade/Add-on, Publish, Hari-H, Mitra/Promo/Payout, Midtrans Anti-Spoof, Multi-Undangan, Bulk Guest, Bilingual EN, Admin Demo Studio 3-Mode, Builder Clone, Finance/RBAC, Remote Admin, Host Routing, hingga Arsip NAS & Purge: **140/140 asersi LULUS (`106/106` Tahap 1 + `34/34` Tahap 2; 0 gagal, 0 JS exception, 0 HTTP 5xx, 0px horizontal overflow di seluruh halaman teruji)**.
90. **Perbaikan React Hydration Error #418 Lintas Zona Waktu pada Kamera Momen Tamu (`/sharemoment`) & Audit Produksi Langsung `https://luxvite.id` (22 Nov 2026).**
    - **Akar Masalah yang Terdeteksi saat Uji Real-Browser di Produksi (`app/components/features/GuestMomentOpening.tsx`, `app/components/features/DisposableCameraViewfinder.tsx`, `app/(public)/[slug]/sharemoment/page.tsx`, `app/(public)/s/[subdomain]/sharemoment/page.tsx`):** Server produksi berjalan di WIB (`UTC+7`), sedangkan pengunjung di WITA (`UTC+8`), WIT (`UTC+9`), atau luar negeri membuka `/{slug}/sharemoment`. `GuestMomentOpening` sebelumnya memanggil `new Date()` & `.getDate()` lokal di dalam render body sehingga tanggal `startTime` ISO (`2026-11-21T16:00:00.000Z` untuk sesi `2026-11-22 00:00 WITA`) dirender `"21  11  '26"` saat SSR server (WIB) namun `"22  11  '26"` saat hidratasi peramban (WITA) → memicu `Minified React error #418` (`args[]=text`). Selain itu `nextSessionIso` di kedua halaman server `sharemoment` dikirim tanpa offset zona waktu acara.
    - **Perbaikan Bedah:** (1) kedua halaman `sharemoment` (`[slug]` & `s/[subdomain]`) kini menyertakan offset zona waktu acara via `getEventTimezoneOffset(resolveEventTimezone(schedule.nextSession))` pada `nextSessionIso` dan meneruskan `eventDateLabel` (`YYYY-MM-DD` kalender acara asli); (2) `DisposableCameraViewfinder` meneruskan `eventDateLabel` ke `GuestMomentOpening`; (3) `GuestMomentOpening` memindahkan pembacaan jam berjalan (`clientNowMs`) ke `useEffect` (initial render 100% mengikuti flag server deterministik `isAllFinished`/`isSessionActive`) dan `getRetroDateStamp()` memprioritaskan ekstraksi langsung `YYYY-MM-DD` dari `eventDateLabel` (dengan fallback `Intl.DateTimeFormat(..., { timeZone: "Asia/Jakarta" })`), menjamin SSR dan client hydration 100% identik di seluruh zona waktu dunia.
91. **Perbaikan Kebocoran Redirect `localhost:3001` & Preservasi Host Asli `x-lux-host` Pasca Rewrite Proxy pada `EVENT_FINISHED` / Custom Domain (22 Nov 2026).**
    - **Akar Masalah yang Ditemukan lewat Uji Live Produksi (`app/(public)/[slug]/route.ts`, `app/(public)/s/[subdomain]/route.ts`, `app/demo/[theme]/[file]/route.ts`, `proxy.ts`):** (1) di belakang Caddy reverse proxy (`127.0.0.1:3001`), `new URL(..., req.url)` di dalam App Router Route Handler menghasilkan origin `https://localhost:3001`, sehingga redirect `EVENT_FINISHED` di `app/(public)/[slug]/route.ts` mengirim `Location: https://localhost:3001/{slug}/memories` (dan `/demo/<tema>/index.html` mengirim `localhost:3001`); (2) karena Auth.js mengubah origin `req.url` menjadi `NEXTAUTH_URL`, `NextResponse.rewrite` di `proxy.ts` menimpa header `Host` ke domain apex saat meneruskan permintaan subdomain/custom domain sehingga `app/(public)/s/[subdomain]/route.ts` menghasilkan `Location: /s/{sub}/memories` (bocor prefix internal) dan `viaCustomDomain` di `app/(public)/[slug]/route.ts` tidak mengenali host custom domain asli.
    - **Perbaikan Bedah:** (1) `app/(public)/[slug]/route.ts` & `app/demo/[theme]/[file]/route.ts` mengganti `NextResponse.redirect(new URL(..., req.url), 307)` menjadi `Location` relatif (`/${slug}/memories${search}` & `/demo/${cleanTheme}`) agar tidak pernah membocorkan `https://localhost:3001` di belakang Caddy; (2) `proxy.ts` mempertahankan rewrite berbasis `req.url` (mencegah external redirect loop `ERR_TOO_MANY_REDIRECTS` ketika Auth.js mengubah `req.nextUrl.origin` ke `NEXTAUTH_URL`, dibuktikan lewat tes regresi di `__tests__/unit/subdomainProxy.test.ts`), sementara pengalihan `/s/{sub}/memories` di host subdomain otomatis dinormalisasi `proxy.ts` ke `https://{sub}.luxvite.id/memories`; (3) `proxy.ts` menyematkan `x-lux-host = cleanHost` yang dibaca `app/(public)/s/[subdomain]/route.ts` & `app/(public)/[slug]/route.ts`.
92. **Penghapusan Penuh Google OAuth — Autentikasi Murni Email + Kata Sandi + OTP 6-Digit SMTP (22 Nov 2026).**
    - **Tujuan Arsitektural:** Menghilangkan ketergantungan setup *Google Cloud Console / OAuth Consent Screen* dan kredensial `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` di setiap deployment baru, karena alur autentikasi native **Email + Kata Sandi (`bcrypt`) + OTP 6-digit SMTP** (`/api/auth/register`, `/api/auth/reset-password`, dan `Credentials` provider) sudah mencakup pendaftaran, login, verifikasi email, dan pemulihan akun secara mandiri.
    - **Perubahan Bedah Lintas Layer:** (1) `auth.ts`: menghapus `GoogleProvider`, pembacaan `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, cabang `account?.provider === "google"` pada `callbacks.signIn` & `callbacks.jwt`; hanya `Credentials` provider yang aktif pada `/api/auth/providers`; (2) menghapus berkas mati `lib/auth.ts` (`upsertGoogleUser`); (3) `app/login/page.tsx`: menghapus tombol *Masuk/Daftar dengan Akun Google*, ikon SVG Google, state `googleLoading`, serta peringatan `EmailNotVerified`; (4) `components/admin/AdminSettingsTab.tsx`: menghapus kartu panduan Google OAuth 2.0 dan menyelaraskan hint sub-tab `Integrasi & API` menjadi `"SMTP, DNS, domain"`; (5) `app/api/client/account/password/route.ts` & `components/client/AccountPasswordCard.tsx`: menghapus properti `hasGoogle` dan label khusus Google sementara tetap mempertahankan dukungan pembuatan sandi awal bagi akun eksisting yang `passwordHash`-nya masih `null`; (6) `app/api/orders/create/route.ts`, `app/api/client/onboarding-state/route.ts`, `.env.example`, `scripts/complete-system-audit.ts`, dan `__tests__/integration/securityAudit20261120.test.ts`: membersihkan pesan error/komentar/variabel env dan tes terkait Google OAuth.
    - **Keamanan Skema & Kompatibilitas Mundur:** Pengguna lama yang belum memiliki `passwordHash` tetap dapat membuat kata sandi baru secara mandiri melalui alur *Lupa kata sandi?* (OTP email 6 digit) di `/login`. (Kolom warisan `User.googleId` kemudian dihapus bersih via migrasi contract resmi pada butir 93.)
93. **Hardening 6 Celah Arsitektural, Pembersihan Total Sisa Legacy, Build Hygiene, & Modularisasi Monolith v1.1.0 (22 Nov 2026).**
    - **Parameter Draf Gratis Dinamis Penuh Lintas 4 Layer:** Menambahkan `retention_free_draft_days` (bawaan `14`, rentang `1–365`) dan `free_draft_max_photos` (bawaan `3`, rentang `1–50`) ke `prisma/defaultSettings.ts`, `lib/lifecycleDates.ts`, `lib/lifecycleSettings.ts`, `lib/settings.ts`, `/api/public/settings`, `/api/admin/settings`, `/api/client/upload`, `/api/client/invitations/[id]`, `AdminIntegrationsSettings` (kartu Siklus Hidup & Retensi), `AdminInvitationsTab`, `FreeDraftBanner`, `/packages`, `/dashboard`, dan `purgeExpiredFreeDrafts` (`lib/lifecycleCleanup.ts`). Tidak ada lagi angka statis 14 hari / 3 foto yang tertanam di kode.
    - **Penghapusan Bersih Warisan & Penyempurnaan Skema Database Tanpa Tambalan (`prisma/schema.prisma`, `prisma/migrations/20261122230000_schema_hardening_and_drop_legacy/migration.sql`):**
      - Menghapus kolom warisan Google OAuth (`User.googleId`, `User.avatarUrl`) dan kolom duplikat `Invitation.liveStreamUrl` (setelah memigrasikan data non-null ke `featureSettings.liveStreamYoutubeUrl` agar satu sumber kebenaran tunggal).
      - Mengubah `InvitationDraft.eventType` dari `TEXT` bebas menjadi enum ketat `EventType`, menambahkan `onDelete: SetNull` eksplisit pada `Invitation.order` dan `Rsvp.guest`, menegakkan unique case-insensitive `partner_affiliates_email_lower_key` pada `partner_affiliates(LOWER(email))`, menambahkan 4 CHECK constraint integritas baru (`chk_gift_claims_quantity_positive`, `chk_invitation_visits_count_positive`, `chk_email_otp_tokens_attempts_nonnegative`, `chk_shared_files_size_nonnegative`), serta menambahkan 11 indeks query panas pada `admin_audit_logs`, `orders`, `media`, `rsvps`, `guest_memories`, `themes`, dan `email_otp_tokens`.
      - Menyatukan resolusi origin HTTPS melalui `resolvePublicAppOrigin()` (`lib/domainUtils.ts`) pada seluruh publisher/composer/email/ICS, menghapus sisa hardcode nama lama `"Luxenary"` di `lib/renderTemplate/runtimeAssets.ts`, `lib/email-templates.ts`, `lib/themeDefaults.ts`, dan `AdminDatabaseTab.tsx`, serta menghapus seluruh `.DS_Store`.
    - **6 Perbaikan Arsitektural, Error Boundaries, Cron Alerting & Build Hygiene:**
      1. *Cross-Process L1 Cache Invalidation & Selective Custom Domain Clear* (`lib/cache.ts`, `lib/sseEmitter.ts`, `proxy.ts`): `clearLocalInvitationLookup` menghapus tepat host/www/slug terkait tanpa mengosongkan seluruh cache domain lain dan menyiarkan invalidasi lintas worker PM2 lewat PostgreSQL `LISTEN/NOTIFY` (`cache_invalidate`).
      2. *Urutan Aman & Atomisitas Arsip (`lib/lifecycleCleanup.ts`)*: `archiveExpiredInvitation` memverifikasi sinkronisasi NAS sebelum menghapus media kenangan tamu (`purgeGuestMemories`) dan membungkus `rsvp.deleteMany` + update status `ARCHIVED` di dalam `prisma.$transaction`.
      3. *Rate Limit Resepsionis Sadar Wi-Fi Gedung (`app/api/receptionist/scan/route.ts`)*: pemisahan pre-auth per IP (`300/menit`) dan post-auth per undangan (`300/menit`) agar beberapa tablet panitia di satu NAT gedung tidak saling memblokir.
      4. *Eliminasi Query DB Ganda NextAuth (`auth.ts`)*: penyatuan sinkronisasi `role`/`permissions`/`id` pada callback `jwt()`.
      5. *Lazy PostgreSQL Subscriber + Anti Self-Echo (`lib/paymentEvents.ts`, `lib/sseEmitter.ts`)* & *Validasi Path Zero-Warning Turbopack (`lib/sharedFiles.ts`)*: subscriber `LISTEN payment_events` hanya aktif saat listener pertama dipasang (nol koneksi PG saat `next build`) dengan `INSTANCE_ID` dan `timer.unref()`; `applyRow` memvalidasi segmen path terhadap `SHARED_ROOTS` dengan `/*turbopackIgnore: true*/`.
      6. *React Error Boundaries, Pelaporan Error API Lengkap, & Cron Failure Alerting*: menambahkan [app/error.tsx](../app/error.tsx), [app/global-error.tsx](../app/global-error.tsx), dan [app/not-found.tsx](../app/not-found.tsx); melengkapi `routeError`/`forwardException` pada 7 rute API tersisa (`admin/cache/purge`, `client/invitations`, `client/invitations/[id]/memories`, `client/invitations/[id]/preview`, `client/subdomain/check`, `payments/qris/regenerate`, `public/resolve-custom-domain`); serta menambahkan `sendCronFailureAlertEmail` (`lib/mailer.ts`) yang memberi tahu `SUPER_ADMIN` secara otomatis saat cron backup/cleanup gagal atau mengalami partial failure.
    - **Modularisasi 9 Berkas Monolith Utama & Catatan Rilis v1.1.0:**
      - `app/(admin)/admin/page.tsx` (**6.043 → 1.307 baris**, `-78%`) → `AdminOverviewTab.tsx`, `AdminThemesTab.tsx`, `AdminDemoStudioModal.tsx`.
      - `components/admin/AdminDemoStudioModal.tsx` (**2.677 → 526 baris**, `-80%`) → `components/admin/demoStudio/{DemoStudioContext,DemoVisualTab,DemoProfileTab,DemoStoriesTab,DemoNarrativesTab,DemoVendorsTab}.tsx`.
      - `components/admin/AdminSettingsTab.tsx` (**2.946 → 63 baris**, `-98%`) → `components/admin/settings/{types,AdminFinanceSettings,AdminPricingSettings,AdminIntegrationsSettings,AdminOperationalSettings}`.
      - `components/admin/AdminMarketingTab.tsx` (**2.066 → 877 baris**, `-58%`) → `components/admin/marketing/{types,MarketingTables,MarketingModals}`.
      - `app/(client)/dashboard/invitation/[id]/page.tsx` (**7.051 → 2.180 baris**, `-69%`) → `StudioEditorContext`, `StudioLiveWorkspace`, `StudioModals`, `StudioFormControls`, `DresscodeStudioBlock`, `studioPresets`, dan 6 modul di `components/client/studio/sections/`.
      - `app/(client)/dashboard/settings/page.tsx` (**2.164 → 772 baris**, `-64%`) → `components/client/settings/{PublishLaunchpadSection,TechnicalSettingsSection}.tsx`.
      - `app/(client)/dashboard/moments/page.tsx` (**1.906 → 947 baris**, `-50%`) → `components/client/moments/{presets,MomentsStudioPanels,MomentsModals}`.
      - `app/(client)/dashboard/guests/page.tsx` (**1.837 → 1.217 baris**, `-34%`) → `components/client/guests/GuestPageModals.tsx`.
      - `app/partner/page.tsx` (**1.986 → 941 baris**, `-53%`) → `components/partner/{types,PartnerAuthScreen,PartnerClientTables,PartnerPaymentModal}`.
      - `lib/themeEngine.ts` (**3.138 → 70 baris**, `-98%`) → `lib/themeEngine/{shared,weddingComposer,modeComposers,universalSections}.ts`.
      - `lib/renderTemplate.ts` (**2.555 → 1.183 baris**, `-54%`) → `lib/renderTemplate/{runtimeAssets,clientRuntime}.ts`.
      - Pembaruan catatan rilis **Versi 1.1.0** pada `components/admin/AdminAboutSettings.tsx`.
94. **Remote MCP Server Native (`POST /api/mcp`) & Tab Admin `MCP & AI` untuk 6 Departemen Karyawan AI (22 Nov 2026).**
    - **Protokol & Arsitektur (`lib/mcp/{constants,auth,resources,tools,protocol}.ts`, `app/api/mcp/route.ts`):** Mengimplementasikan Remote MCP Server **Streamable HTTP (JSON-RPC 2.0 Stateless)** agar 100% stabil di atas PM2 cluster 2 worker dan dapat diakses oleh seluruh klien AI (Antigravity, Claude, Cursor, n8n, dan kantor AI lokal `Karyawan-Luxvite`). `GET /api/mcp` membalas `405` dengan `Allow: POST`; `proxy.ts` memblokir `/api/mcp` pada subdomain & custom domain (`404`) sehingga hanya aktif di domain apex utama.
    - **Skema & Keamanan (`prisma/migrations/20261122234500_add_mcp_api_keys`, `mcp_api_keys`):** Kunci API (`lux_mcp_...`) disimpan hanya sebagai hash **SHA-256** (`keyHash`) + `keyPrefix`, dilindungi rate limit PostgreSQL per kunci (`mcp_rate_limit_per_min`, bawaan `60` req/menit), master kill-switch (`mcp_enabled`), validasi jeda/cabut/kedaluwarsa, serta pencatatan audit otomatis ke `AdminAuditLog` (`MCP_TOOL_CALL`, `MCP_RESOURCE_READ`, `MCP_SCOPE_DENIED`, `MCP_KEY_*`, `MCP_CONFIG_UPDATE`).
    - **6 Scope Granular, 10 MCP Tools, & 19 MCP Resources:** `docs:read` (19 berkas dokumentasi resmi via `luxvite://docs/...` dengan allowlist anti path-traversal), `catalog:read` (`luxvite_list_themes_catalog` audit DB vs disk & `luxvite_get_packages_and_settings` bebas secret), `support:read` (`luxvite_search_invitations` bebas `staffPin`/`passwordHash` & `luxvite_check_custom_domain_dns`), `ops:read` (`luxvite_get_platform_health`, `luxvite_get_business_kpi_report`, `luxvite_get_ops_logs`), `finance:read` (`luxvite_get_finance_report` lengkap: omzet WIB per bulan beserta array `daily` per tanggal WIB (order PAID, omzet, diskon, tertagih gateway, pengeluaran, `packageRevenue` & `addonRevenue`; jumlahnya sama dengan total bulan), `breakdown.revenueByKind` (NEW / UPGRADE / MEMORIES_TOPUP / GALLERY_EXTENSION) dan `breakdown.packageRevenueByPlan` (omzet paket tanpa add-on) yang dihitung per item — order bundel `itemsJson` dibagi proporsional harga item (`lib/orderRevenueSplit.ts`), breakdown OrderType/PlanType/PaymentMethod, antrean `PENDING`, OPEX, tagihan rutin, margin & status Anti-Rugi, estimasi PPh Final 0,5%, tutup buku, kupon & mitra + `luxvite_get_business_kpi_report`), serta `ops:write` opt-in non-finansial (`luxvite_sync_themes` & `luxvite_purge_cache`, 0 mutasi uang/akun/DB). Pembaruan 25 Nov 2026: scope ke-7 `marketing:write` (preset `DEPT_GROWTH_MARKETING`) untuk `luxvite_create_coupon` & `luxvite_deactivate_coupon` — kupon PERSEN bertanda `[MCP]`, maks. 1× per akun, ditolak bila melewati batas admin `mcp_coupon_max_percent` / `_max_quota` / `_max_valid_days` / `_max_active` atau margin bersih paket mana pun (setelah potongan, `mcp_coupon_gateway_fee_percent`, dan PPh 0,5%) di bawah `mcp_coupon_min_margin_percent`; kupon buatan admin tidak bisa diubah. Batas diatur di Admin → Pemasaran (panel *Batas Kupon Tim Pemasaran AI*, `lib/mcpCouponLimits.ts` + `lib/mcpCouponGuard.ts`), dibaca lewat `luxvite_get_coupon_rules` (`marketing:write` atau `finance:read`). Tool tulis kini menyimpan argumennya di catatan audit `admin_audit_logs`. Scope ke-8 `finance:guard` (preset Dept 6 Finance) untuk `luxvite_set_coupon_limits`: Finance menetapkan batas `mcp_coupon_*` dengan `reason` wajib, ditolak bila melewati batas keras CEO `mcp_coupon_ceo_max_percent` / `_max_quota` / `_max_valid_days` / `_max_active` atau di bawah lantai `mcp_coupon_ceo_min_margin_percent`; batas keras CEO hanya bisa diubah admin, dan batas efektif selalu dipotong ke batas keras (`clampToCeoBounds`). Total 8 scope & 15 tools.
    - **Tab Utama Admin `MCP & AI` (`components/admin/AdminMcpTab.tsx`, `/api/admin/mcp`, `/api/admin/mcp/[id]`, `lib/adminPermissions.ts`):** Menambahkan modul ke-14 `mcp` terkunci mutlak `SUPER_ADMIN`, lengkap dengan kill-switch, rate limit, tombol uji handshake live, preset 6 departemen karyawan AI, modal kunci sekali tampil + snippet JSON/cURL siap tempel, editor scope, jeda/cabut kunci, katalog tools/resources, dan log aktivitas MCP. Terverifikasi lolos `tsc --noEmit`, `eslint --max-warnings=0`, `test:hygiene`, `next build` (0 warning Turbopack), serta 41/41 tes Vitest (`mcpServer.test.ts`, `adminAuth.test.ts`, `subdomainProxy.test.ts`).
95. **Draft Themes (Review Tema Baru), Tool MCP `luxvite_create_draft_theme`, & Pengerasan Keamanannya (23–24 Nov 2026).**
    - **Penanda draf (`Theme.series = "DRAFT_REVIEW"`):** Tema baru dari Theme Builder (`POST /api/admin/theme-builder`) dan dari tool MCP masuk ke sub-tab **Draft Themes** di `components/admin/AdminThemesTab.tsx` dalam keadaan nonaktif. Rilis lewat tombol *Rilis ke Katalog Tema* (`PUT /api/admin/themes` `{ isActive: true, series: null }`) atau `PATCH /api/admin/theme-builder` (seri gaya diisi dari `SERIES[category]`); keduanya tetap menjalankan `builderPublishIssues`. Ketiga jalur sinkronisasi katalog (`scripts/sync-themes.ts` di setiap deploy, `POST /api/admin/themes/sync`, dan `luxvite_sync_themes`) mempertahankan `DRAFT_REVIEW` alih-alih menimpanya dengan seri gaya, sehingga draf tidak berpindah diam-diam ke tab Katalog setelah deploy.
    - **Tool MCP ke-11 `luxvite_create_draft_theme` (scope `ops:write`, `lib/mcp/tools.ts`):** Menulis master HTML ke `themes/<mode>/<gaya>/<slug>.html` (+ `shareFile` untuk replika) dan baris `Theme` nonaktif ber-seri `DRAFT_REVIEW`. Hanya menerima slug baru atau draf MCP yang sudah ada dengan mode & gaya yang sama (nonaktif, `DRAFT_REVIEW`, tanpa `builderSpec`); slug di `THEME_MAP`, tema Theme Builder (termasuk master yang hanya ada di disk server), tema non-draf, dan slug yang berkasnya sudah ada di folder lain ditolak.
    - **Preview admin di sandbox CSP:** `/demo/<id>` untuk tema nonaktif tetap `404` bagi publik. Bagi admin, rute mengalihkan (`307`, `Location` relatif) ke `/demo/<id>?admin_preview=1`, dan `proxy.ts` menambahkan direktif `sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox` (tanpa `allow-same-origin`) lewat `withAdminPreviewSandbox` di `lib/csp.ts`. Direktif dipasang di proxy karena header CSP dari proxy menimpa header CSP yang dikirim rute. Skrip master draf berjalan di origin buram (`self.origin === "null"`), sehingga tidak bisa membaca cookie maupun memanggil `/api/admin/*` dengan sesi admin. `/fonts/*` kini mengirim `Access-Control-Allow-Origin: *` agar `@font-face` tetap termuat di origin buram. Keterbatasan yang disengaja: daftar ucapan contoh (`/api/public/rsvp`) tidak tampil di preview admin. Tema yang sudah dirilis tidak di-sandbox, jadi skripnya wajib ditinjau sebelum rilis.
    - **Banner preview & UI Draft Themes:** Banner admin memakai warna sistem CSS (`Canvas`/`CanvasText`) dan ikon SVG, ditempatkan `left/right: 16px` agar tidak terlipat di 320–375 px; emoji OS di sub-tab Draft Themes diganti teks, indikator titik 1,5 px, dan ikon SVG.
    - **Verifikasi:** `tsc --noEmit` exit 0, `eslint` exit 0, Vitest `demoDraftPreview.test.ts`, `mcpServer.test.ts`, `seedPreservesAdminEdits.test.ts`, `themeBuilder.test.ts`, `cspHeaders.test.ts`; header akhir lewat proxy dicek dengan `curl` (`307` → `200` + `sandbox`, anonim `404`), dan Brave headless di 320/375/1440 px memastikan origin `null`, fetch `/api/admin/themes` diblokir CORS, 11 font termuat, skrip tema (countdown, buka undangan) berjalan, tanpa scroll horizontal.
96. **Pengerasan Keamanan Akun Gratis/Draf Gratis, Cloudflare Turnstile OTP Opt-In, Retensi Akun *Leads*, Prioritas Midtrans, & Penyempurnaan Portal Mitra (27 Nov 2026).**
    - **Penutupan Bypass Subdomain & Kunci *Race Condition* Draf Gratis:** (1) `POST /api/client/invitations/create` kini menyaring `isFreeDraft: false` pada pencarian draf eksisting sehingga akun gratis tidak dapat mengklaim subdomain eksklusif atau slug kanonikal tanpa order `PAID`; (2) migrasi expand-only `prisma/migrations/20261127223000_free_draft_unique_per_user/migration.sql` menambahkan *partial unique index* `invitations_one_free_draft_per_user_idx` (`UNIQUE ("userId") WHERE "is_free_draft" = true`) yang berpadu dengan `pg_advisory_xact_lock` di `POST /api/client/invitations/free-draft` (mencegah duplikasi draf gratis saat permintaan paralel); (3) `POST /api/client/upload` membungkus validasi kuota `free_draft_max_photos` + unggahan dalam `pg_advisory_xact_lock` per undangan agar unggahan paralel tidak dapat menembus batas foto draf gratis.
    - **Pembatasan Endpoint Tamu & PIN Panitia:** `POST /api/client/guests` dan `POST /api/client/guests/bulk` kini menolak Draf Gratis (`403 FREE_DRAFT_GUESTS_BLOCKED`), menerapkan batas kumulatif `MAX_GUESTS_PER_INVITATION = 5000` di dalam `withGuestNameLock`, dan menambahkan rate limit pada impor massal (`15/10 menit/undangan`); UI `/dashboard/guests` menampilkan banner aktivasi paket saat `isFreeDraft`. `PUT /api/client/invitations/[id]/staff-pin` dan cabang `staffPin` pada `PUT /api/client/invitations/[id]` menolak Draf Gratis (`403 FREE_DRAFT_STAFF_PIN_BLOCKED`) serta memeriksa kapabilitas paket `qr_checkin`.
    - **Cloudflare Turnstile Opt-In pada Permintaan OTP & Retensi Akun *Leads*:** (1) `lib/turnstile.ts`, `components/auth/TurnstileWidget.tsx`, `app/api/auth/otp/request/route.ts`, `app/api/public/settings/route.ts`, `app/login/page.tsx`, `lib/csp.ts`, dan `.env.example` menambahkan dukungan anti-bot Turnstile (*opt-in* aktif otomatis bila `NEXT_PUBLIC_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET` terisi, *fail-closed* bila konfigurasi pincang/token gagal/action atau hostname tidak cocok; CSP mengizinkan `https://challenges.cloudflare.com` pada `script-src` & `frame-src`); (2) parameter 4-layer `retention_leads_days` (bawaan `90` hari, rentang `30–3650`, di `prisma/defaultSettings.ts`, `/api/admin/settings`, `AdminIntegrationsSettings`, `lib/lifecycleCleanup.ts: purgeStaleLeadUsers`, dan `POST /api/cron/cleanup`) membersihkan akun `CLIENT` kosong tanpa order, tanpa undangan, tanpa promo hold, dan tanpa tautan aktivasi mitra aktif.
    - **Portal Mitra (`/partner`) & Prioritas `midtrans_environment`:** (1) `lib/gateways/midtrans.ts` kini memprioritaskan `midtrans_environment` dari Panel Admin di atas `MIDTRANS_IS_PRODUCTION` `.env` (`.env` hanya cadangan saat DB kosong); (2) `components/partner/PartnerPaymentModal.tsx` & `app/partner/page.tsx` menampilkan hitung mundur waktu expired QRIS tersinkron `serverTime`, batas waktu transfer manual, tampilan kedaluwarsa (`EXPIRED`/sesi QRIS habis), tombol **Buat QRIS Baru**, dan tombol **Batalkan Tagihan**; (3) penambahan `POST /api/partner/orders/[id]/cancel` (soft-cancel + `gateway.cancel` race-safe) dan `DELETE /api/partner/clients/[id]` (khusus calon klien milik mitra yang belum aktif, 0 undangan, 0 order `PAID`, dan tanpa bukti transfer berjalan); (4) `components/partner/PartnerClientTables.tsx` memperbaiki label & filter status akun (*Menunggu Pembayaran*, *Tagihan Dibatalkan/Kedaluwarsa*, *Menunggu Aktivasi*, *Link Kedaluwarsa*, *Aktif*) serta mengganti dead-end *"Menunggu Order"* dengan aksi **Buat Tagihan Baru** dan **Hapus**; (5) **Privasi Harga Grosir & Anti-Email Aktivasi Ganda Mitra:** `lib/upgradeHelper.ts` mengirim email invoice `PAID` khusus untuk tagihan grosir Mitra (`INV-WO-...`) ke **email Mitra** (bukan email pengantin agar harga potongan grosir tidak bocor), dan polling `PAID` pada `app/partner/page.tsx` tidak lagi memanggil `resend-activation` otomatis sehingga pengantin menerima tepat **1 email aktivasi** dengan token valid (penerbitan tautan baru untuk salin WA hanya dijalankan eksplisit atas aksi Mitra).
97. **Isolasi 2 Arah Grosir Mitra ↔ Pembelian Mandiri Klien & Pengamanan Alur Multi-Undangan hingga `ARCHIVED` (27 Nov 2026).**
    - **Isolasi 2 Arah Tagihan Grosir Mitra (`INV-WO-...`) vs Mandiri Klien (`INV-LUX-...`/`UPG-...`/`BDL-...`):** (1) `lib/clientActivation.ts` menambahkan `PARTNER_WHOLESALE_INVOICE_PREFIX` & `isPartnerWholesaleInvoice()` serta mengunci `triggerPartnerClientActivationOnPaid` khusus pada `INV-WO-...`; (2) `POST /api/orders/create`, `POST /api/payments/checkout/confirm`, `POST /api/public/promo/validate`, dan `lib/upgradeHelper.ts` mengisolasi diskon grosir & kuitansi ke Mitra hanya untuk `INV-WO-...` sehingga pembelian undangan ke-2 klien eks-mitra (`INV-LUX-...`) selalu memakai harga reguler platform, bisa memakai kupon promo publik, dan menerima invoice langsung ke email klien; (3) `GET /api/client/orders` menyaring `INV-WO-...`, `GET /api/client/orders/[id]/status` menyamarkan `invoiceNumber`/`amount`/`chargedAmount`/`discountAmount`/`partnerDiscount` untuk klien non-admin pada `INV-WO-...` (menandai `isPartnerBilled: true` sambil mempertahankan `status`/`planType` bagi `/dashboard/setup`), dan `cancel`/`upload-proof`/`checkout`/`checkout/confirm` menolak klien non-admin atas `INV-WO-...` (`403`); (4) sebaliknya, `GET`/`POST /api/partner/clients` dan seluruh `app/api/partner/orders/[id]/{pay,cancel,status,upload-proof}` hanya mengakses tagihan `INV-WO-...` sehingga order pribadi klien (`INV-LUX-...`, `UPG-...`, `BDL-...`) tidak pernah terlihat atau terganggu dari Portal Mitra; (5) `purgeObsoleteUserOrders` di `lib/upgradeHelper.ts` kini hanya dijalankan untuk order `NEW` dan dipisahkan per kanal (`INV-WO-` vs non-`INV-WO-`) agar pelunasan upgrade/add-on undangan #1 tidak menghapus draf pembelian undangan #2.
    - **Pengamanan Status `ARCHIVED`/`TAKEN_DOWN` & Alur Multi-Undangan:** (1) `getInvitationLockStatus()` (`app/api/client/invitations/[id]/route.ts`), `PUT`/`PATCH /api/client/invitations/[id]` (dengan pengecualian `!isAdmin` pada `lockStatus.isLocked` agar `SUPER_ADMIN` tetap dapat memulihkan `TAKEN_DOWN`/`ARCHIVED`), `DELETE`/`PATCH /api/client/invitations/[id]/memories`, `POST /api/client/guests`, `POST /api/client/guests/bulk`, `PUT`/`DELETE /api/client/guests/[id]`, `PATCH`/`DELETE /api/client/rsvps/[id]`, `DELETE /api/client/gift-claims/[id]`, `POST /api/client/custom-domain` (untuk tautan domain baru), `POST /api/client/orders/checkout-bundle`, dan `POST /api/payments/upgrade` kini menolak tegas mutasi non-admin maupun pembelian upgrade/add-on pada undangan berstatus `ARCHIVED` atau `TAKEN_DOWN`, serta `/[slug]/sharemoment` mengembalikan `404` saat `ARCHIVED`; (2) `archiveExpiredInvitation` (`lib/lifecycleCleanup.ts`) mempertahankan baris teks `Rsvp` saat transisi `ARCHIVED` (seragam dengan `Guest` & `GiftClaim`, sedangkan foto candid tamu, HTML publik, draf, dan media R2 tetap dihapus) agar angka statistik dan ekspor CSV Doa & Ucapan di layar `ARCHIVED` benar-benar berisi data; (3) UI frontend diselaraskan menyeluruh: `PublishLaunchpadSection` & `TechnicalSettingsSection` (`/dashboard/settings`) menampilkan status akurat untuk `EVENT_FINISHED`, `ARCHIVED`, dan `TAKEN_DOWN` (bukan jatuh ke tampilan `DRAFT`), sub-tab `/dashboard/moments`, `/dashboard/guests`, `/dashboard/rsvp`, dan `/dashboard/invitation/[id]` menyajikan mode baca-saja arsip yang bersih (ekspor CSV tetap tersedia, tautan pratinjau diarahkan ke arsip kanonikal), `/checkout` & `/payment` menampilkan kartu informasi bersih bila dibuka dengan tagihan `isPartnerBilled: true`, tombol `+ Baru` / `Undangan Baru` tampil di sub-strip mobile header (`app/(client)/dashboard/layout.tsx`) dan CTA **Buat Undangan Baru** di layar `ARCHIVED`; (4) shortcut `/memories` dan `/sharemoment` memprioritaskan undangan aktif (`PUBLISHED`/`EVENT_FINISHED`) di atas `ARCHIVED`; (5) `GET /api/admin/users` mengurutkan `invitations` terbaru dahulu dan `AdminClientsTab` menampilkan badge `+N` bila akun klien memiliki lebih dari 1 undangan.
    - **Verifikasi Empiris:** `npx tsc --noEmit` Exit 0, `npx eslint --max-warnings=0` Exit 0, `scripts/check-migrations.ts` lulus, dan Vitest pada `luxenary_test` lulus pada seluruh suite kontrak keamanan, siklus hidup, pembayaran, dan pengerasan (`securityContract`, `lifecycleChain`, `lifecycleCleanup`, `securityHardening20261127`, `archivedCustomDomain`, `invitationTakedown`, `paymentFulfillment`, `paymentScenarios`, `wave2Features`, `wave3Features`).
98. **Redirect Kanonikal `www` ke Apex Domain & Logging + Heartbeat Cron Cleanup (28 Nov 2026).**
    - **Pengalihan Kanonikal `www.<rootDomain>` → `<rootDomain>` (`proxy.ts`):** `proxy.ts` kini mengalihkan permintaan non-`/api/` pada `www.<rootDomain>` ke apex domain secara absolut (`301` untuk `GET`/`HEAD`, `308` untuk metode lain) dengan preservasi `pathname`, `search`, dan protokol `x-forwarded-proto` agar cookie `__Host-authjs.csrf-token` tidak terbelah lintas host dan kanonikal SEO konsisten di apex (`https://luxvite.id`).
    - **Wrapper Log & Heartbeat Cron Cleanup (`scripts/cron-cleanup.sh`, `deploy.sh`, `.env.example`):** menggantikan `curl ... > /dev/null 2>&1` di crontab jam `02:00` dengan `scripts/cron-cleanup.sh` (disinkronkan otomatis oleh `deploy.sh`) yang mencatat timestamp dan ringkasan hasil/kegagalan ke `logs/cron-cleanup.log`, mengirim denyut opsional ke `HEALTHCHECK_CLEANUP_PING_URL` (tanpa pernah menulis URL rahasia ke log), dan keluar dengan kode `1` bila `success` bukan `true` atau aplikasi tidak terjangkau.
    - **Verifikasi Empiris:** `bash -n scripts/cron-cleanup.sh deploy.sh`, `npx tsc --noEmit`, `npx eslint --max-warnings=0`, dan Vitest `__tests__/unit/subdomainProxy.test.ts` (20/20) + `__tests__/unit/heartbeatScripts.test.ts` (14/14).
99. **Perbaikan Loop Redirect RSC Subdomain (`/sharemoment` & `/memories`), Dukungan `x-lux-host` pada `invitationHomePath`, & Filter `INV-WO-` pada `onboarding-state` (28 Nov 2026).**
    - **`invitationHomePath()` Sadar `x-lux-host` (`lib/serverDomainUtils.ts`):** membaca `x-lux-host` (yang disimpan `proxy.ts` sebelum rewrite lintas-origin) lebih dulu daripada `x-forwarded-host`/`host`, sehingga halaman `/memories` dan `/sharemoment` yang di-rewrite dari subdomain maupun custom domain mengenali host aslinya dan menghasilkan tautan relatif `/` dan `/memories` (menutup error CORS prefetch lintas-origin ke apex).
    - **Konsistensi Tautan & Internal Rewrite In-Process (`proxy.ts`, `ecosystem.config.js`, `deploy.sh`, `app/(public)/s/[subdomain]/sharemoment/page.tsx`, `app/(public)/[slug]/sharemoment/page.tsx`):** `proxy.ts` kini menyimpan `internalOrigin = originalReq.nextUrl.origin` sebelum `NextAuth.auth()` (`reqWithEnvURL`) menimpanya menjadi `NEXTAUTH_URL`, lalu memakainya pada seluruh `passRewrite()`. Karena `NextURL` Next.js 16 menormalisasi `127.0.0.1` → `localhost` sementara `resolve-routes.js` membentuk `initUrl` langsung dari `--hostname`, `ecosystem.config.js` memakai `--hostname localhost` bersama `--dns-result-order=ipv4first` (saat `LUX_BIND_HOST=127.0.0.1`; replika Tailscale tetap memakai IP Tailscale) sehingga proses tetap terikat khusus ke IPv4 loopback `127.0.0.1:3001` sekaligus menyamakan origin `initUrl` & `NextURL` (`deploy.sh` otomatis membuat ulang proses PM2 bila argumen `--hostname` berubah). Hasilnya seluruh rewrite subdomain & custom domain berjalan 100% internal in-process (menghilangkan external HTTP proxy ganda keluar ke Cloudflare/Caddy, menjaga header `x-lux-host` & header RSC `x-nextjs-rewritten-path`, memangkas latensi ~110 ms, dan menghentikan loop `ERR_TOO_MANY_REDIRECTS` + error CORS prefetch). Rute `/sharemoment` memakai `invitationHomePath()` untuk `backUrl`/`galleryUrl` serta menolak status `ARCHIVED` (`404`).
    - **Isolasi Penuh `INV-WO-` pada `GET /api/client/onboarding-state`:** mengecualikan tagihan grosir Mitra (`PARTNER_WHOLESALE_INVOICE_PREFIX`) pada query fallback `latestOrder` belum lunas agar nominal/nomor invoice grosir tidak pernah muncul di respons onboarding klien (tagihan `PAID` tetap langsung masuk `PAID_NEED_SETUP`).
    - **Pelepasan Kunci `00:00` Hari-H Buku Tamu (`app/api/client/guests/**`, `app/(client)/dashboard/guests/page.tsx`):** atas keputusan pemilik, daftar tamu tetap dapat ditambah/diimpor/diubah selama status masih `DRAFT` atau `PUBLISHED` (termasuk pagi Hari-H agar klien paket Serenade tanpa Resepsionis maupun klien paket lain dapat mengirim link WA tamu susulan); penguncian penuh kini aktif setelah acara selesai (`EVENT_FINISHED`, `ARCHIVED`, `TAKEN_DOWN`, `403` + banner baca-saja & ekspor CSV di UI), sementara tamu yang sudah check-in (`isTokenRedeemed: true`) tetap dilindungi (`409`) terhadap perubahan nama/kuota maupun penghapusan (status `waStatus` tetap boleh diperbarui).
100. **Penyelesaian Tuntas 27 Temuan Audit Forensik Mendalam & Verifikasi Keamanan Menyeluruh (`P0-01`..`P2-08`, 1 Des 2026 — dijaga [`docs/LAPORAN_AUDIT_MENDALAM_TERAKHIR.md`](./LAPORAN_AUDIT_MENDALAM_TERAKHIR.md), [`docs/LAPORAN_PERBAIKAN_AUDIT_2026_12_01.md`](./LAPORAN_PERBAIKAN_AUDIT_2026_12_01.md), & [`docs/LAPORAN_PENGUJIAN_KEAMANAN_2026_12_01.md`](./LAPORAN_PENGUJIAN_KEAMANAN_2026_12_01.md)).**
    - **Gelombang 1 — Penyelamatan Alur Kritis Tamu, Pembayaran & Keamanan (`P0-01`..`P0-07`, `P1-01`, `P1-03`, `P1-04`, `P1-12`):** (1) `buildModeOutputPayload` (`lib/themeEngine/modeComposers.ts`) kini menyertakan `qrCheckinBaseUrl` dinamis (`LUX|<id>|`) untuk seluruh 47 tema `PERSONAL` & `EVENT`; (2) `proxy.ts` menormalisasi `/s/<sub>/<subroute>` dan `/<slug>/<subroute>` di Custom Domain ke path pendek (`307`), melewati negative-cache pada galat non-`404`, dan `[slug]/route.ts` memeriksa `viaCustomDomain` saat redirect `EVENT_FINISHED` ke `/memories`; (3) `MidtransGateway.init` menghasilkan `order_id` unik berakhiran `-r<attempt>` pada buat ulang QRIS/Snap dan `webhook/midtrans/route.ts` memverifikasi `rawOrderId` ke Midtrans sekaligus memetakan kembali ke UUID `Order.id`; (4) `lib/lifecycleCleanup.ts` mengeluarkan `TAKEN_DOWN` dari transisi ke `ARCHIVED`/NAS publik (membersihkan media setelah retensi sambil mempertahankan `status: "TAKEN_DOWN"`); (5) menonaktifkan aturan penghapusan paksa prefix bucket R2 `syncR2LifecycleRule` agar foto perpanjangan `+30 hari` (`GALLERY_EXTENSION`) tidak terhapus di hari ke-30; (6) `MasterEditor.tsx` memasang `sandbox="allow-same-origin"` (tanpa `allow-scripts`) pada tema nonaktif/`DRAFT_REVIEW` dan `lib/mcp/tools.ts` memakai `resolvePublicAppOrigin()`; (7) penegakan status & kapabilitas `qr_checkin` + `MAX_TOTAL_SSE_CONNECTIONS` di `verify-pin`, `isReceptionistAuthorized`, halaman `/receptionist` & `/welcome`, serta `/api/sse/checkin`; (8) pemeriksaan `res.ok && data.success` pada `luxSubmitRsvp` (`weddingComposer.ts` & `kalandra.html`), filter `PARTNER_WHOLESALE_INVOICE_PREFIX` di `/api/partner/dashboard`, serta `getClientIp` terpusat + rate-limit `GET`/`POST` di `/api/auth/set-password`.
    - **Gelombang 2 — Integritas Multi-Undangan, Penguncian Pasca-Terbit, & Kupon/Cron (`P1-02`, `P1-05`..`P1-11`):** (1) banner `PAID_NEED_SETUP` di `/dashboard` untuk pembelian undangan ke-2, penerusan `orderId` di `/dashboard/setup` → `/api/client/invitations/create`, dan sinkronisasi otomatis `ClientInvitationContext` (`refreshInvitations`); (2) sanitasi `x-lux-host` & header ber-koma di `lib/serverDomainUtils.ts` + `getApexRootDomain()` pada `purgeInvitationEdgeCache`; (3) proteksi Kamar Gelap Digital (`memoriesDelayedReveal`) terhadap kebocoran *Story Highlights*, normalisasi `senderEmail.toLowerCase()` + validasi atomik `maxContributors` di `memories/upload`, serta cek `ARCHIVED`/kapabilitas di endpoint publik & SSE memories; (4) perlindungan `guests_${invitationId}` di `ReceptionistScannerClient` saat token `401` selama antrean offline belum kosong; (5) guard mode `MANUAL` & `INV-WO-` pada `qris/regenerate`, pembatalan perubahan harga bila `gateway.cancel` gagal, serta akurasi siklus `PromoHold` pada `reject`, `purgeObsoleteUserOrders`, dan `processOrderPaidMarketing`; (6) penyertaan aset `qrisImageUrl`, `memoriesCoverPhoto`, dan `vendors[].logoUrl` di `lib/nasArchive.ts`; (7) urutan hapus DB-dahulu ber-advisory-lock pada `purgeExpiredFreeDrafts` & `runStaleDataCleanup` (+ pembersihan token OTP/aktivasi kedaluwarsa >7 hari); (8) pembatasan `PATCH /api/client/invitations/[id]` pasca-terbit ke kunci operasional `memories*` + rebake, kunci penuh `DRAFT`/subdomain/tema/mode/tanggal utama selama *Emergency Unlock*, validasi slot media di `/api/client/upload`, serta pembersihan berkas non-slot DB yang dihapus di Studio.
    - **Gelombang 3 — Penyempurnaan UI/UX Dasbor, Paritas Rute & Hardening Minor (`P2-01`..`P2-08`):** dukungan `#wishesStream` pada 12 tema wedding, pembacaan `supportWhatsapp` di Studio, pemangkasan double-slash `//memories` & penyertaan `invitationSlug` di Buku Tamu/Pengaturan, penyempurnaan panel Moments & pemulihan `showGuestMemories` + rebake saat upgrade `TIER_1 → TIER_2/3`, pelepasan (unlink) Custom Domain selalu diizinkan & tampilan baca-saja saat terkunci, validasi kedaluwarsa cookie Remote Admin di `proxy.ts` + blokir kasir upgrade/bundle + rebake edit langsung Admin di Studio, penyamaran nama publik pengklaim kado (`B***`) + cek `showGift` (tuan rumah di Studio tetap melihat nama penuh via `/api/client/gift-claims`), cek `isSubdomainExpired` pada sub-rute `/s/[subdomain]/*`, widget Cloudflare Turnstile pada request OTP Mitra + rate-limit percobaan login mitra belum aktif, masking secret `smtp_password` & `midtrans_*_server_key`/`signature_key` pada `GET`/`POST /api/admin/settings`, serta perhitungan rate-limit per-item pada batch JSON-RPC `/api/mcp` dan kunci transaksi `pg_advisory_xact_lock` pada `luxvite_create_coupon`.
    - **Verifikasi Empiris:** `npx tsc --noEmit` Exit 0, `npx eslint --max-warnings=0` Exit 0 (0 warning), `npm run test:hygiene` Exit 0 (0 Error/0 Warning), dan 23 berkas uji unit & integrasi Vitest pada `luxenary_test` lulus 100% (termasuk tes regresi baru `qrCheckinBaseUrl` `PERSONAL`/`EVENT`, webhook Midtrans `-r<attempt>`, dan normalisasi Custom Domain `307`). *Koreksi: hanya 23 dari 177 berkas yang dijalankan; suite penuh saat itu gagal. Lihat butir 101.*
101. **Koreksi regresi `cab304fa` & kunci sesi gateway (1 Des 2026 — dijaga `auditRegression20261201.test.ts`, 31 tes; 27 di antaranya gagal pada `f0a7bc73`).**
    - **Sesi gateway diklaim sebelum Midtrans dihubungi (`lib/paymentSession.ts`):** `openGatewaySession` (dipakai `payments/checkout`, `qris/regenerate`, `partner/orders/[id]/pay`) dan `closeGatewaySession` (dipakai `checkout/confirm` dan `DELETE promo/validate`) mengganti `Order.gatewayTxId` dengan `claim:<waktu>:<uuid>` lewat compare-and-set. Notifikasi `cancel` QR lama yang tiba sebelum sesi baru tersimpan menjadi `stale_session`, bukan mematikan order; hanya pemegang klaim yang menerbitkan QR sehingga satu order tidak pernah punya dua QR hidup; klaim lebih tua dari 30 detik boleh diambil alih; QR yang terlanjur terbit untuk order yang sudah ditutup langsung dibatalkan. Tanpa perubahan skema. Kode yang membaca `gatewayTxId` wajib memakai `isGatewayClaim` bila nilainya dipakai sebagai ID transaksi.
    - **Pembayaran ganda (`webhook/midtrans`, `isDifferentGatewayPayment`):** pelunasan menyimpan ID transaksi yang dibayar; pelunasan kedua dari transaksi lain (atau QR atas order yang lunas manual) dicatat `paid_on_closed_order` setelah dikonfirmasi ke API Midtrans. QR lain yang masih tersimpan dibatalkan saat order lunas. `MidtransGateway.cancel` memeriksa status saat Midtrans menjawab 412 (settlement bukan keberhasilan) dan menolak `status_code` galat di HTTP 200.
    - **Mitra menghapus klien:** baris order hanya dihapus bila sesi gateway-nya pasti mati (502 bila gateway tidak terjangkau), termasuk order `EXPIRED`.
    - **Berkas di luar tabel media (`PUT /api/client/invitations/[id]`):** pembanding URL tanpa query karena nama berkas per slot tetap; penghapusan hanya selama `DRAFT` karena HTML terbit masih memakai berkas lama.
    - **PATCH pasca-terbit:** daftar kunci memuat semua kunci yang dikirim UI (`waTemplate`, `memoriesCardLayout`, `memoriesCardEyebrow`, `memoriesCardInstruction`); lima kunci `memoriesQrCard*` yang tidak dipakai di mana pun dihapus.
    - **Lain-lain:** video diterima lagi di `HOME_PHOTO` dan `DESKTOP_SIDEBAR`; `ClientInvitationContext` memuat ulang sekali per ID yang tidak ditemukan (sebelumnya tanpa henti); pembersihan `TAKEN_DOWN` tidak lagi bergantung pada `memoriesUploadLocked`; `syncR2LifecycleRule` (tanpa pemanggil) dihapus; `cross-spawn` 7.1.2 sehingga gerbang `npm audit` CI lolos.
    - **Sengaja tidak diubah:** portal resepsionis tetap dapat dibuka undangan `DRAFT` berbayar (uji coba sebelum terbit); webhook `expire` dari sesi aktif tetap menutup order (`paymentFulfillment.test.ts`); enumerasi email mitra lewat 409/403; sandbox Editor Master lepas setelah draf dirilis admin.
    - **Verifikasi Empiris:** `tsc --noEmit` Exit 0, `eslint --max-warnings=0` Exit 0, `test:hygiene` 0 masalah, `next build` Exit 0, `npm audit --omit=dev --audit-level=critical` Exit 0 setelah `npm ci`, Vitest seluruh 178 berkas 2290/2293 (3 gagal karena Mac lokal tanpa `pg_dump`), dan simpan template WA, layar pembuka kamera, serta kartu QR diuji di browser pada build produksi lokal. Belum diuji dengan Midtrans Sandbox/produksi nyata.
102. **Gerbang CI deploy, rekonsiliasi pembayaran, dan jejak audit pengaturan (1 Des 2026 — dijaga `ciGate.test.ts` & `paymentReconcile.test.ts`).**
    - **Gerbang CI (`scripts/lib-ci-gate.sh`, `deploy.sh`):** commit hanya dipasang bila workflow `ci.yml` selesai dan sukses untuk commit itu (API publik GitHub, tanpa `gh`/token). Gagal menghubungi GitHub dianggap belum lulus; kode dikembalikan ke rilis yang berjalan. Darurat: `SKIP_CI_CHECK=1 ./deploy.sh`. Menggantikan `REQUIRE_CI_PASS` yang mati secara bawaan.
    - **Rekonsiliasi (`lib/paymentReconcile.ts`, `POST /api/cron/reconcile-payments`, `scripts/cron-reconcile.sh` tiap 10 menit):** order `PENDING`/`EXPIRED` yang sesi gateway-nya berakhir dalam 24 jam terakhir ditanyakan ke Midtrans; yang lunas dilunasi dan dipenuhi, yang nominalnya beda atau tidak aman dilunasi dicatat sekali di `webhook_logs` (`source = "reconcile"`) dan dikirim ke email `SUPER_ADMIN`.
    - **QR habis bukan tagihan habis:** notifikasi `expire` dari sesi aktif hanya menandai sesi QR habis selama `Order.expiredAt` belum lewat; QR baru dapat diterbitkan sampai batas hidup order (24 jam). Order tanpa `expiredAt` atau yang batasnya lewat tetap `EXPIRED`. Mengganti keputusan "sengaja tidak diubah" di butir 101.
    - **Jejak audit pengaturan (`POST /api/admin/settings`):** nilai dan `admin_audit_logs` (`UPDATE_SETTINGS`, nilai lama -> baru) disimpan dalam satu transaksi; kredensial hanya dicatat "diganti"/"dikosongkan".
103. **Sertifikat `cname.luxvite.id`, pelepasan UpYu, dan perapian dokumentasi tahap 1 (2 Des 2026):**
    - **Caddy:** sejak 17 Nov 2026, blok `upyu.my.id` ber-`tls internal` digabung Caddy dengan aturan `*.luxvite.id, luxvite.id` dan diurutkan di depan `cname.luxvite.id`, sehingga host CNAME itu memakai sertifikat CA internal. UpYu (proyek terpisah pemilik, layanan `upyu-portal` di port 8090) dilepas dari VPS atas perintah pemilik: layanan, baris cron, blok Caddy, dan foldernya dihapus. `cname.luxvite.id` kembali memakai sertifikat Let's Encrypt (sah sampai 1 Feb 2027); cadangan konfigurasi di `/etc/caddy/Caddyfile.bak-before-upyu-removal-20261202070143`.
    - **Midtrans `order_id`:** diuji di Sandbox, `order_id` ditolak 406 hanya selama transaksinya pending dan diterima lagi setelah `cancel`. Komentar di `lib/gateways/midtrans.ts` yang menyebut penolakan permanen dibetulkan; akhiran `-r…` tetap dipakai agar notifikasi QR lama dapat dibedakan.
    - **Dokumentasi:** 127 tautan `file:///Users/...` diganti tautan relatif (pemeriksaan: 183 tautan, 0 rusak). Nama tool di `.agents/rules` diseragamkan dengan tabel padanan Claude Code/Antigravity di `AGENTS.md`. Aturan browser di `audit-investigation-protocol.md` disamakan dengan `AGENTS.md` bagian 7. `docs/README.md` mendapat panduan cara membaca dokumen. Selisih dengan kode diperbaiki: crontab dan nama backup (`CRON_DAN_MAINTENANCE_OTOMATIS.md`), urutan dispatcher dan Draf Gratis (`TAHAP_REGISTRASI_DAN_PEMBAYARAN.md`), angka migrasi/tema, serta hitungan fitur 81 tema di `S-Invitation.md`.
104. **Perapian dokumentasi tahap 2 dan 3 (2 Des 2026):**
    - **Riwayat dipisah dari dokumen utama:** changelog di akhir `README.md` (193 baris) dipindah ke `docs/archive/README_RIWAYAT_2026.md`; "Changelog v6.1.0" dan log butir 1–122 `S-Invitation.md` ke `docs/archive/S-INVITATION_RIWAYAT_2026.md` (dipindah utuh, diverifikasi byte demi byte). Nomor bagian ganda dibetulkan (`S-Invitation.md` 18–22 kedua → 23–39; `SYSTEM_ARCHITECTURE.md` 3.6 dan 6.6–6.11), daftar isi disusun ulang dengan 28 anchor yang valid, dan salinan indeks dokumen usang di `S-Invitation.md` §12 diganti rujukan ke `docs/README.md`.
    - **Selisih dokumen dengan kode yang dibetulkan:** layout kartu Moments (`editorial_showcase`, `cinematic_hero`, `polaroid_nostalgia`; nama `POLAROID_MINIMAL`/`VINTAGE_FILM`/`MODERN_ELEGANT` tidak pernah ada di kode); rute Theme Builder `/publish`, `/revisions`, `/restore-revision` tidak ada (terbit lewat `PATCH`, revisi lewat `GET ?revisions=`/`?revision=`); rate limit RSVP 300/menit + 3.000/jam per undangan dan 3/menit per nama, tanpa batas per IP, feed `GET` tidak dibatasi; unggah foto tamu 180/menit per undangan + 10/menit per email; batas tamu 5.000 per undangan untuk semua paket (bukan 300/1.000/Unlimited); kuota Moments bawaan 200/500 foto per acara; kategori tamu `VIP`/`KELUARGA`/`TEMAN`/`UMUM`; kunci `payment_mode` (bukan `active_payment_gateway`); contoh aksi audit; kolom `customer_details` Midtrans; tes satu-nama yang dihapus 21 Nov; klien hanya bisa memilih tema `isActive` (produksi 2 Des: 46 dari 87).
105. **Batas jumlah tamu per undangan dihapus (2 Des 2026 — dijaga `guestNoLimit.test.ts`):** `MAX_GUESTS_PER_INVITATION = 5000` ditambahkan agen lain pada `ac2cff9e` (27 Nov) tanpa permintaan pemilik dan tertanam di kode. Atas keputusan pemilik, pemeriksaan itu dihapus dari `POST /api/client/guests` dan `POST /api/client/guests/bulk`, tanpa setelan pengganti. Diukur di database uji: ±500 byte per tamu (5.000 tamu = 2,4 MB; 50.000 = 23,7 MB). Pengaman yang tetap berlaku: impor maksimal 500 baris per kiriman, 15 kiriman per 10 menit per undangan, nama tamu unik per undangan, dan Draf Gratis tidak bisa menambah tamu. Satu-satunya beban yang ikut membesar adalah unduhan daftar tamu ke tablet resepsionis (`/api/receptionist/guests`) untuk mode offline.
106. **Tes CI yang kadang merah karena rebake latar belakang (2 Des 2026):** CI `main` untuk `6b85b03d` gagal di Node 24 walau 2.319/2.319 tes lulus, dengan `EnvironmentTeardownError: Closing rpc while "onUserConsoleLog" was pending`. Penyebabnya: tes template WA di `clientUiAudit20261015.test.ts` mem-`PATCH` undangan `PUBLISHED`, dan rute itu menjalankan `buildAndSavePublishedHtml` + `purgeInvitationEdgeCache` tanpa ditunggu (`app/api/client/invitations/[id]/route.ts`, blok rebake pasca-PATCH). Tes lalu menghapus data dan `afterAll` menutup pool sementara rebake masih berjalan, sehingga log `Rebake HTML pasca-PATCH gagal ... Cannot use a pool after calling end` tiba setelah worker ditutup. Dibuktikan dengan reproduksi (respons 200 tiba sebelum rebake selesai). Perbaikan hanya di tes: kedua fungsi di-mock parsial seperti di `settingsPublish.test.ts`, plus asersi bahwa PATCH tetap meminta rebake. Kode produksi tidak berubah. Tes lain yang mem-PATCH undangan terbit tanpa mock (mis. `securityContract`, `knownBugs`, `wave3Features`) berpola sama tetapi belum terbukti memicu galat ini.
107. **Kartu "Tautan tanpa daftar tamu" di Buku Tamu (2 Des 2026):** klien kini diberi tahu bahwa tautan `?to=<nama>` bisa dibuat tanpa menambah tamu. Kartu lipat `components/client/guests/ManualGuestLinkCard.tsx` membentuk tautan lewat `resolveEffectiveInvitationUrl` (sama dengan tombol Salin di daftar tamu), menyediakan Salin tautan dan Kirim ke WhatsApp. Atas keputusan pemilik tidak ada isian pax: kiriman ini memakai template WA aktif dengan baris `{kuota_tamu}`/`{{GUEST_QUOTA}}` dibuang (`renderWaText` parameter `omitQuotaLines`). Tidak ada data yang disimpan. Kartu tampil hanya bila Buku Tamu boleh diubah (bukan Draf Gratis, bukan `EVENT_FINISHED`/`ARCHIVED`/`TAKEN_DOWN`); sebelum terbit tombolnya nonaktif. Diperiksa di browser server uji pada 375 px dan desktop (tanpa geser horizontal) serta keadaan `DRAFT`.
108. **Koreksi teks kartu "Tautan tanpa daftar tamu" (2 Des 2026):** butir 107 dan catatan kaki kartu keliru menyatakan tautan manual tidak membuat tiket QR. Faktanya halaman undangan membuat QR `LUX|<id undangan>|<nama>` dari `?to=` (`lib/renderTemplate/clientRuntime.ts`), dan pemindaian nama yang tidak terdaftar mencatatnya sebagai tamu `UMUM` (`lib/walkInGuest.ts`). Catatan kaki kini menyebut hal itu dan meminta nama berbeda untuk setiap tamu (nama yang sama dihitung satu tamu), hanya bila paket memuat `qr_checkin` (prop `hasQrCheckin`; perhitungan paket di `app/(client)/dashboard/guests/page.tsx` dipindah ke tingkat komponen agar dipakai bersama kartu Portal Resepsionis). Frasa "tanpa baris kuota" dihapus dari kartu karena bisa dikira batas daftar tamu, padahal yang dibuang adalah jumlah pax.
109. **Kuota kamera tamu wajib diatur; 0 tidak lagi berarti tanpa batas (2 Des 2026):** sebelumnya `POST /api/admin/settings` tidak memvalidasi `memories_*_tierN`, rute unggah melewatkan kuota total dan batas kontributor bila nilainya 0, jatah per tamu jatuh ke angka 5 di kode, dan `memoriesMaxContributors` dari klien disalin tanpa validasi. Sekarang: (1) form Paket & Harga menampilkan tiga kolom wajib saat Galeri Kenangan dicentang (`MemoriesQuotaFields`); tier tanpa Galeri Kenangan tidak diperiksa sehingga Tier 1 boleh kosong; (2) `findMemoriesQuotaSettingsError` (`lib/settings.ts`) menolak simpanan yang meninggalkan tier bergaleri tanpa kuota sah, membaca nilai yang tidak dikirim dari database; (3) `getPlanMemoriesQuota` mengembalikan `isConfigured: false` bila kuota ≤ 0, dan rute unggah menjawab 403 sementara halaman `/sharemoment` menutup kamera; (4) `effectiveShotsQuota`/`effectiveMaxContributors` (`lib/featureSettings.ts`) dipakai rute unggah, kedua halaman kamera, dan dasbor Momen: batas kontributor klien harus bilangan bulat ≥ 1 dan dipotong batas paket; (5) dasbor Momen menampilkan angka dari server, bukan 250/1.000/5 karangan. Tes: `__tests__/integration/memoriesQuotaGuard.test.ts` (7 kasus). Diperiksa di browser server uji: kolom wajib bergaris merah, simpan ditolak 400, 375 px tanpa geser horizontal.
110. **Galeri tamu mengikuti palet kamera (2 Des 2026):** galeri `/[slug]/memories` (dan versi subdomain) sebelumnya selalu gelap (`bg-stone-950`, hex `#121215`) sejak `40d932bc`, sedangkan kamera mengikuti tata letak Layar Pembuka, sehingga tamu berpindah dari kamera ivory ke galeri hitam. Kini palet tiga tata letak (`editorial_showcase` ivory, `polaroid_nostalgia` krem, `cinematic_hero` gelap) hanya ditulis di `lib/memoriesPalette.ts` dan dipasang sebagai token `--mg-*`: galeri lewat `memoriesPaletteStyle(fs.memoriesOpeningLayout)` di `<main>`, kamera lewat pembungkus `display: contents` di `GuestMomentClient`. Hex `#0c0a09`/`#ede8df`/`#f9f6f0` di `DisposableCameraViewfinder` diganti `var(--mg-bg)`. Area foto lightbox, lencana di atas foto, dan tombol amber tidak berubah. Diperiksa di browser server uji: ketiga palet, lightbox, layar Kamar Gelap, dan lebar 320/375/1440 px tanpa geser horizontal.
111. **Tab sesi kamera di galeri tamu (2 Des 2026):** bila jadwal kamera (`memoriesSessions`, atau sesi yang disusun otomatis dari susunan acara) punya lebih dari satu sesi, galeri menampilkan tab "Semua" lalu satu tab per nama sesi (urutan kronologis) beserta jumlah fotonya. Tanpa kolom baru: `memoriesSessionIndexAt` (`lib/domainUtils.ts`) memasukkan foto ke sesi yang jendelanya memuat `createdAt`, memakai jendela yang sama dengan rute unggah (mulai sampai selesai + 15 menit, `memoriesSessionWindow`). Foto yang jam unggahnya di luar semua sesi (jam sesi diubah setelah foto masuk) hanya tampil di tab "Semua". Roll Stack dibangun per tab (kunci berawalan `all`/`s0`/`s1`...), sehingga tamu yang memotret di dua sesi punya kartu terpisah di tiap tab. Tes: `__tests__/unit/memoriesSessionTabs.test.ts`. Diperiksa di browser server uji: 3 sesi (Semua 5, Akad Nikah 2, Resepsi 3, After Party 0 dengan pesan kosong), lightbox per sesi, satu sesi tanpa tab, 375 px tanpa geser horizontal.
112. **Pesan doa tamu ditulis setelah memotret (2 Des 2026):** sebelumnya kamera meminta nama dan pesan sebelum memotret, lalu menyalin pesan ke setiap baris foto (`guest_memories.message`), sehingga pesan yang diubah tidak berlaku untuk foto lama. Kini form awal hanya meminta nama; tombol "Selesai Memotret" (muncul setelah ada jepretan) atau roll habis (`remainingShots === 0`) membuka popup pesan yang bisa dilewati. Pesan disimpan di tabel baru `guest_memory_messages` (model ke-31, migrasi `20261202230000_add_guest_memory_messages`, unik per `invitationId` + token perangkat, `CHECK` 1–1000 karakter) lewat `POST /api/public/memories/message` (rute ke-142): hanya perangkat yang sudah mengunggah foto, nama dari foto terakhir, pesan kosong menghapus, 5/menit per perangkat, diterima setelah sesi tutup selama undangan `PUBLISHED`/`EVENT_FINISHED`. Galeri dan lingkaran story di undangan membaca tabel ini lebih dulu, lalu `guest_memories.message` untuk unggahan lama. Kartu galeri tidak lagi menampilkan pesan; pesan tampil di popup roll. `purgeGuestMemories` ikut menghapus pesan. Tes: `__tests__/integration/guestMemoryMessage.test.ts` (6 kasus); daftar rute publik di `__tests__/unit/adminAuth.test.ts` ditambah `public/memories/message`. Diperiksa di browser server uji: tombol muncul, popup, kirim 200 dan notifikasi, pesan tampil di popup galeri, kartu tanpa pesan.
113. **Layar penutup kamera tamu (3 Des 2026):** setelah Kirim Pesan atau Lewati, tamu sebelumnya kembali ke kamera yang masih menyala sehingga ragu apakah sudah selesai. Kini `finishShootingSession` menghentikan aliran kamera (lampu indikator padam) dan menampilkan layar penutup: "Terima kasih, {nama}!", jumlah foto, status pesan, tombol **Lihat Galeri Kenangan**, **Lanjut Memotret** (hanya bila jatah tersisa; menyalakan kamera lagi), dan tautan **Kembali ke Undangan**. Bila Delayed Reveal masih menahan galeri, tombol galeri diganti jadwal "Galeri kenangan dibuka {tanggal} • {jam} {zona}" dari `delayedGalleryOpenLabel` (`lib/lifecycleDates.ts`, jam selesai acara utama, aturan sama dengan halaman galeri), dikirim server sebagai prop `galleryOpensLabel`. Tes: `__tests__/unit/delayedGalleryOpenLabel.test.ts`. Diperiksa di browser server uji pada 375 px: layar penutup tanpa dan dengan Delayed Reveal, dan Lanjut Memotret kembali ke kamera.114. **Roll tamu per sesi dan sesi terakhir memakai sisa foto (3 Des 2026):** sebelumnya jatah roll tamu (`shotsQuota`) dihitung untuk seluruh acara (`guestMemory.count({ invitationId, senderEmail })`), sehingga tamu yang menghabiskan roll di Akad tidak bisa memotret di Resepsi. Selain itu, jatah sesi yang diisi lebih kecil dari total (mis. 300 + 300 dari 1000) membuat 400 foto tidak pernah terpakai. Kini (a) rute unggah menghitung roll di dalam jendela sesi berjalan (`currentMemoriesSessionRange`, mulai sampai selesai + 15 menit), dan status kontributor tetap dihitung per acara, jadi tamu lama tidak terkena batas kontributor di sesi berikutnya; (b) `calculateSessionCumulativeQuota` mengembalikan total acara untuk sesi kronologis terakhir. PATCH Momen menyimpan jatah sesi yang mulai paling akhir sebagai 0 (`lastMemoriesSessionIndex`, urutan jam, bukan urutan baris), dan dasbor menampilkan "Otomatis: semua sisa" untuk sesi itu. Tombol "Pakai Sisa (X)" dihapus, bar jatah per sesi ditambahkan, dan muncul peringatan bila sesi awal memakai semua foto; (c) penghitung roll di HP dipisah per sesi (`lux_shots_taken_<inv>_<token>_<sessionId>`). Angka sisa di kamera juga dipotong sisa foto sesi saat halaman dimuat (prop `photosLeft`). Pesan batas untuk tamu ditulis di satu tempat (`lib/memoriesRollCopy.ts`), mis. "Jatah foto Anda di sesi Akad sudah habis. Anda dapat 15 foto baru saat Resepsi dibuka pukul 11.00 WITA.", dan layar penutup menampilkannya bila roll sesi habis. Tes: `__tests__/unit/memoriesSessionRoll.test.ts`, `__tests__/integration/memoriesRollPerSession.test.ts`. Diperiksa di browser server uji: dasbor 661 dan 375 px (sesi terakhir otomatis walau di baris pertama, peringatan Akad 200/200, Bagi Rata 100 + sisa 100 tersimpan sebagai Resepsi 0 / Akad 100), dan kamera 375 px (roll sesi penuh 2/2, layar penutup dengan jadwal roll baru).
115. **Teks kotak kamera saat sesi penuh (3 Des 2026):** bila izin kamera ditolak dan sisa foto 0, kotak di layar bidik selalu menulis "Roll Film Anda Sudah Habis", juga ketika yang habis adalah kuota sesi (bukan roll tamu). Kini teksnya mengikuti penyebab (`isRollEmpty`): "Roll Film Anda Sudah Habis" atau "Foto Sesi Ini Penuh", sama dengan baris status di bawahnya. Ditemukan saat uji PR #41 di produksi; diperiksa di browser server uji pada 375 px untuk kedua kondisi.
116. **Filter kamera di iPhone, tautan galeri, dan tombol Simpan (3 Des 2026):** diuji pemilik di iPhone pada produksi. (a) Pratinjau berfilter (CSS) tetapi foto tersimpan berwarna: Safari (semua browser iPhone) mengabaikan `CanvasRenderingContext2D.filter`; dibuktikan di Safari 26.5.2 (piksel merah tetap `[255,0,0]` di bawah `grayscale(1)`). Kini warna filter dihitung per piksel oleh `lib/cssColorFilter.ts` (matriks spesifikasi Filter Effects W3C untuk grayscale, sepia, saturate, hue-rotate, brightness, contrast; berurutan dengan pemotongan 0–255) di kedua jalur kamera. Dibanding `ctx.filter` Chrome pada gambar uji 256×256, selisih rata-rata 0,46–0,95 dari 255 per preset (maks 2–3; 5 untuk Cinema Noir + flash), 41 ms (Chrome) dan 63 ms (Safari) untuk 1080×1440; Safari menghasilkan `[30,30,30]` untuk merah di bawah Cinema Noir. (b) Kartu galeri tidak bisa dibuka setelah datang dari tombol Galeri kamera tanpa refresh: skrip galeri (`app/(public)/[slug]/memories/page.tsx`) menunggu `DOMContentLoaded`, yang tidak terjadi pada navigasi `next/link`; dibuktikan di produksi (modal tetap `display: none`, setelah refresh `flex`). Semua tautan di `DisposableCameraViewfinder` dan `GuestMomentOpening` (galeri dan undangan, yang disajikan route handler) kini `<a href>` biasa. (c) Tombol Simpan di thumbnail tidak memasukkan foto ke Photos: `navigator.share` dipanggil setelah `await fetch(...)`, sehingga Safari dapat menolaknya dan jatuh ke unduhan (Files > Downloads). Kini file disiapkan saat foto terkirim, tombol "Simpan N Foto ke HP" ada di layar penutup dan memanggil `navigator.share` tanpa jeda (diuji: dipanggil saat `userActivation.isActive` true), label "Simpan" di thumbnail dihapus. Tes: `__tests__/unit/cssColorFilter.test.ts`. Diperiksa di browser server uji pada 375 px: foto Cinema Noir tersimpan abu-abu `[59,59,59]`/`[72,72,72]`, layar penutup dengan tombol Simpan, galeri dimuat penuh dan popup terbuka.
117. **13 preset filter berkarakter film dan pemilih filter baru (3 Des 2026):** (a) Daftar filter sebelumnya ditulis di tiga tempat (`components/client/moments/presets.ts`, `FILTER_PRESETS` di `DisposableCameraViewfinder`, `MEMORIES_FILTER_IDS` di `lib/featureSettings.ts`); kini satu daftar `MEMORIES_FILTERS` di `lib/memoriesFilters.ts` dipakai ketiganya. (b) Mesin olah foto `lib/filmLook.ts` (`applyFilmLook`/`bakeFilmLook`) menambah tint bayangan dan sorotan, fade, vignette per piksel, dan grain deterministik di atas rantai warna `lib/cssColorFilter.ts`; kedua jalur kamera (langsung dan kamera bawaan HP) kini memakai fungsi yang sama, sehingga jalur kamera bawaan HP mendapat vignette dan tint yang sebelumnya tidak ada. Overlay soft-light Heritage Romance diganti tint sorotan setara. (c) 8 preset baru tanpa nama merek: Potret Hangat, Kenangan Emas, Lanskap Pekat, Hijau Sejuk, Pastel Lembut, Chrome Tenang, Malam Lampu, Hitam Putih Lembut; 5 preset lama tetap, jadi undangan yang sudah memilihnya tidak berubah. Parameter disetel lewat halaman banding pada dua foto contoh. (d) Layar bidik memakai pendekatan CSS (`FilmLookPreviewLayers`: tint, fade `lighten`, vignette radial, grain SVG) karena olah per frame terlalu berat di HP. (e) Dasbor Momen: kartu gradien diganti `FilterPicker` (daftar + pratinjau dengan slider sebelum/sesudah, diolah `applyFilmLook` pada foto sampul kamera atau foto contoh). (f) Menyimpan pengaturan apa pun di dasbor Momen sebelumnya melempar halaman ke atas: `refreshInvitations()` memicu efek muat halaman yang menyalakan layar muat penuh; kini layar muat hanya untuk undangan yang berganti (`loadedInvitationIdRef`). Tes: `__tests__/unit/filmLook.test.ts` (8 kasus). Diperiksa di browser server uji pada 1440 dan 375 px: 13 preset, pratinjau berganti dan tersimpan (`memoriesFilter = malam_lampu` di DB), slider, posisi gulir tetap 1614 sesudah memilih.
118. **Feed foto dasbor Momen per tamu (3 Des 2026):** grid foto besar tidak terkelola saat foto mencapai ratusan. `GuestPhotoFeed` (`components/client/moments/GuestPhotoFeed.tsx`) mengelompokkan foto per perangkat tamu (`groupPhotosByGuest`, kunci `senderEmail`, urut foto terbaru): satu baris berisi satu thumbnail (foto terbaru) dengan badge jumlah foto, nama, waktu, dan pesan doa; ketuk baris membuka popup (`z-[60]`, di atas navigasi bawah dasbor `z-50` dan di bawah dialog konfirmasi `z-[100]`) berisi pesan lengkap dan semua foto tamu dengan tombol hapus, ditutup lewat ×, ketuk di luar, atau Esc; 20 tamu per halaman dengan tombol "Tampilkan N tamu lagi". Atas masukan pemilik: dasbor hanya monitor galeri, jadi detail foto cukup di popup. `GET /api/client/invitations/{id}/memories` kini mengirim `messages` (`senderEmail`, `message`) dari `guest_memory_messages`. Tes: `__tests__/unit/guestPhotoFeed.test.ts`. Diperiksa di browser server uji pada 1440 dan 375 px dengan 25 tamu: 20 grup lalu 25 setelah "Tampilkan 5 tamu lagi", popup tamu 12 foto menampilkan 12 tombol hapus, hapus satu foto lewat dialog (tampil di atas popup) menjadi 11 di popup dan badge baris, Esc menutup popup tanpa melempar halaman, popup di HP tidak tertutup navigasi bawah, tanpa geser horizontal.
119. **Mesin filter lengkap: HSL per warna, kurva nada, pengaman adaptif, preset bernuansa film Jepang/Amerika (3 Des 2026):** atas permintaan pemilik agar hasil foto mendekati karakter warna Fujifilm/Kodak tanpa nama merek. (a) `lib/filmLook.ts` menambah penyesuaian per rentang warna (`applyHslToPixel`, 6 rentang merah–magenta dengan bobot segitiga 60°, geser hue, saturasi, dan kecerahan yang diskalakan saturasi) dan kurva nada kubik monoton Fritsch–Carlson (`buildCurveLut`, utama dan per kanal R/G/B), diterapkan sesudah rantai warna dan sebelum tint, fade, vignette, grain. (b) Pengaman adaptif bawaan aktif (`measureFrame`): 5 frame iPhone dari kamera tamu terukur jauh berbeda dari foto contoh yang dipakai menyetel PR #44 (810×1080, kontras 0,14–0,21 vs 0,23–0,32, saturasi 0,16–0,24 vs 0,24–0,50, derau ±2×). Sebelum preset: warna lampu dikurangi 35% (`softenColorCast`, penguatan kanal 0,9–1,1, sehingga dinding bata merah tidak dianggap lampu merah), rentang nada sempit diregangkan 60% (`stretchLevels`); fade dikurangi pada foto berkontras rendah dan grain dikurangi pada foto gelap atau berderau. (c) Disempurnakan dengan HSL dan kurva: Chrome Tenang, Hijau Sejuk, Pastel Lembut (hijau toska ala film Jepang), Potret Hangat, Kenangan Emas, Lanskap Pekat; baru: Negatif Klasik (bayangan toska, sorotan hangat). Id preset lama tidak berubah; total 14. (d) Disetel dan dinilai pemilik pada 9 frame asli kamera tamu dari iPhone (ruangan dengan lampu kuning, ruangan gelap, dinding bata merah, kain warna-warni); warna kulit dari dekat belum diuji karena foto uji tidak memuat wajah. Pembacaan LUT `.cube` belum ada. Tes: `__tests__/unit/filmLook.test.ts` (14 kasus).
120. **Tab admin "Fitur & Tampilan" (Fase 1: preset filter kamera, 3 Des 2026):** atas permintaan pemilik agar fitur bisa diatur dinamis dari admin. (a) Preset filter pindah dari kode ke tabel `camera_filter_presets` (model ke-32 `CameraFilterPreset`, migrasi `20261203150000_add_camera_filter_presets` dengan 14 preset awal dan key lama, sehingga undangan lama tidak berubah). `lib/memoriesFilters.ts` kini hanya tipe. (b) `lib/cameraFilters.ts`: cache 30 detik per worker (worker yang menyimpan mengosongkan cachenya seketika), `resolveCameraFilter` memakai preset yang sudah dipilih walau sudah dinonaktifkan dan jatuh ke `aura_90s` untuk key kosong/terhapus; baris `look` rusak di database dilempar sebagai galat, bukan diganti diam-diam. Halaman kamera (`/[slug]/sharemoment`, `/s/[subdomain]/sharemoment`, kedua demo) mengirim objek preset ke kamera; dasbor Momen menerima daftar dari `GET /api/client/invitations/{id}/memories` (`filters`); PATCH Momen menolak preset nonaktif atau di luar paket (400). `isValidMemoriesFilter` di `lib/featureSettings.ts` kini hanya cek bentuk key; `mergeFeatureSettingsInput` (PUT undangan dari Studio) memeriksa preset ke database dan mengembalikan nilai lama bila key asing, nonaktif, atau di luar paket, sehingga batasan paket tidak bisa dilewati lewat rute itu. (c) Modul izin baru `features` (`lib/adminPermissions.ts`, bawaan SUPER_ADMIN dan ADMIN, dapat dicentang per akun di Tim & Akses); rute `GET/POST /api/admin/camera-filters` dan `PATCH/DELETE /api/admin/camera-filters/{id}` dengan `requireAdminModule("features")`, audit `CAMERA_FILTER_*`, validasi `parseFilmLook` (`lib/filmLookSchema.ts`) dan `parseCameraFilterInput` (`lib/cameraFilterAdmin.ts`). Preset yang dipakai undangan atau preset bawaan tidak bisa dihapus (409); key tidak bisa diubah. (d) Editor `components/admin/features/CameraFilterManager.tsx`: daftar dengan urutan dan jumlah pemakaian, slider warna dasar, HSL per warna, kurva (hitam/tengah/putih), tint, fade, grain, vignette, batasan paket, pratinjau sebelum/sesudah `FilmLookCompare` (dipisah dari FilterPicker, mesin dan pengaman adaptif yang sama dengan kamera), peringatan saat menyimpan preset yang dipakai. Tes: `__tests__/integration/cameraFilterPresets.test.ts` (7 kasus). Diperiksa di browser server uji dengan akun ADMIN (izin bawaan): tab tampil, 14 preset, buat preset lewat UI (`saturate(0.6)` tersimpan), hapus lewat dialog, kamera demo merender dengan preset dari database. Fase berikutnya: LUT `.cube`, layar pembuka dan kartu galeri, resepsionis.
121. **LUT `.cube` untuk preset filter kamera (Fase 2 tab "Fitur & Tampilan", 3 Des 2026):** (a) `lib/cubeLut.ts` mengurai LUT 3D format Adobe/Resolve (`LUT_3D_SIZE` 2–65, `DOMAIN_MIN/MAX`, komentar, `TITLE`, kata kunci lain dilewati; LUT 1D, jumlah baris salah, dan angka rusak ditolak dengan nomor barisnya), menyimpan RGB 8-bit urutan merah tercepat, dan memperkecil LUT di atas 33³ ke 33³ dengan trilinear (33³ = 107.811 byte, ±144 KB base64). (b) LUT disimpan di `look.lut` (`size`, `data` base64, `name`) pada `camera_filter_presets`; `parseFilmLook` memeriksa ukuran dan panjang data. `applyFilmLook` menerapkan LUT (trilinear) sesudah pengaman adaptif dan sebelum rantai warna, HSL, kurva, tint, fade, vignette, grain; LUT diurai sekali per objek preset (`WeakMap`). Layar bidik kamera (pendekatan CSS) tidak bisa menampilkan LUT; LUT hanya terlihat di foto hasil. (c) Rute `GET/POST/DELETE /api/admin/camera-filters/{id}/lut` (modul `features`, `.cube` maks. 12 MB, audit `CAMERA_FILTER_LUT_UPLOAD`/`_DELETE`) dan `GET /api/client/camera-filters/{key}/lut` (wajib sesi). `PATCH` preset tidak menyentuh LUT. Daftar admin dan dasbor Momen hanya membawa `lutInfo`; `FilmLookCompare` (prop `lutUrl`) mengambil data LUT saat preset dipratinjau. Halaman kamera menerima LUT lengkap preset undangannya. (d) Editor admin: unggah/ganti/hapus LUT, duplikat preset ikut menyalin LUT, catatan lisensi komersial. Tes: `__tests__/unit/cubeLut.test.ts` (9 kasus: identitas, urutan kanal, trilinear, domain, resample 48→33, berkas rusak, base64, validasi, mesin) dan kasus LUT di `__tests__/integration/cameraFilterPresets.test.ts`. Diperiksa di browser server uji dengan akun ADMIN: unggah LUT 17³ lewat UI (rata-rata merah pratinjau 90,4 dengan LUT, 76,3 setelah LUT dihapus), duplikat menyalin LUT, hapus lewat dialog, kamera demo membawa `lut` preset bawaan.
122. **Preset filter tidak lagi dibatasi per paket (3 Des 2026):** atas keputusan pemilik, filter adalah bagian dari fitur kamera tamu, bukan add-on: siapa yang boleh memakai kamera sudah diatur fitur paket `guest_memories` (pengaturan Paket), sehingga centang Tier 1/2/3 di editor preset (butir 120) menggandakan aturan paket di tempat kedua dan dihapus. `selectableCameraFilters()`/`isSelectableCameraFilter(key)` kini hanya memeriksa preset ada dan aktif; PATCH Momen dan PUT Studio memakai aturan yang sama; `parseCameraFilterInput` tidak lagi menerima pembatasan paket. Kolom warisan pembatasan paket pada `camera_filter_presets` ditinggalkan sementara di database pada rilis expand tersebut (`listCameraFilters` menyebut kolomnya satu per satu agar worker lama saat `deploy.sh` tetap aman), lalu dihapus permanen lewat migrasi contract pada butir 136.
123. **Foto uji sendiri di pratinjau editor filter (3 Des 2026):** atas permintaan pemilik, admin dapat memilih foto JPG/PNG/WebP dari perangkatnya ("Pakai foto sendiri") untuk menguji hasil slider dan LUT. Foto hanya dibuka di peramban sebagai blob URL (`URL.createObjectURL`): tidak diunggah, tidak tersimpan, dicabut saat dilepas atau saat tab ditutup. Berkas yang tidak bisa didekode peramban (mis. HEIC di Chrome) ditolak dengan pesan. Diperiksa di browser server uji: foto uji masuk ke daftar dan menjadi pratinjau (kanvas 720×960), berkas rusak ditolak dengan pesan, 0 permintaan ke server saat foto ditambahkan, "Lepas" kembali ke foto contoh.
124. **Builder template Kartu Meja QR (tab "Fitur & Tampilan", 4 Des 2026):** atas permintaan pemilik agar desain kartu cetak bisa diubah dan ditambah seperti Theme Builder. (a) Temuan awal: 4 desain lama ditulis dua kali di `PrintableQRCardModal.tsx` (pratinjau JSX dan gambar kanvas PNG) dengan warna mati, dan keduanya tidak sama (mis. "Retro Polaroid" tidak punya bingkai polaroid di PNG, "Royal Arch" hanya kotak di PNG). (b) Model ke-33 `CardTemplate` (`card_templates`, migrasi `20261204090000_add_card_templates`) dengan 4 template bawaan berkey lama (`warm_editorial`, `modern_minimalist`, `royal_heritage`, `retro_polaroid`), nilai `spec` = gambar PNG lama, `isBuiltin` (desain dikunci, ubah lewat duplikat), `isActive` (draf/aktif). (c) `lib/tableCard/spec.ts` (`TableCardSpec`: latar warna + gambar, garis tepi, hingga 6 ornamen, kotak QR, 5 blok teks dengan font lokal `public/fonts/fonts.css`; `parseTableCardSpec` menolak warna bukan `#rrggbb`, angka di luar rentang, font asing, dan gambar di luar `/uploads/theme-assets/` atau `/assets/ornaments/` agar kanvas tetap bisa diekspor) dan `lib/tableCard/render.ts` (`drawTableCard`, `renderTableCardPng`, `wrapCanvasText`) sebagai satu-satunya penggambar untuk pratinjau (`components/tableCard/TableCardCanvas.tsx`) dan PNG 300 DPI. (d) `lib/cardTemplates.ts` (cache 30 detik, `cardTemplatesForClient`, `isSelectableCardTemplate`, `parseCardTemplateInput`, `cardTemplateUsage`); rute admin `GET/POST /api/admin/card-templates`, `PATCH/DELETE /api/admin/card-templates/{id}`, `GET/POST /api/admin/card-templates/assets` (modul `features`, audit `CARD_TEMPLATE_*`/`CARD_ASSET_UPLOAD`) dan rute klien `GET /api/client/invitations/{id}/card-templates`; `mergeFeatureSettingsInput` mempertahankan `memoriesCardLayout` lama bila key bukan template aktif. (e) Unggahan gambar dipindah ke `saveLibraryImage` (`lib/themeBuilder/server.ts`) dan dipakai Theme Builder serta builder kartu; `assetUsage` kini juga memeriksa `card_templates`, sehingga Theme Builder tidak menghapus gambar yang dipakai kartu. (f) Modal studio cetak klien (`z-[60]`, sebelumnya `z-50` sehingga navigasi bawah dasbor menutupi tombol unduh di HP) memuat template dari rute klien dan menggambar pratinjau serta PNG dengan penggambar yang sama. (g) Builder `components/admin/features/CardTemplateManager.tsx`: daftar, urutan, jumlah pemakaian, pratinjau per ukuran kertas dengan nama dan QR contoh, pengaturan latar, garis tepi, kotak QR, teks per blok, ornamen dari pustaka (unggah atau pilih), duplikat, hapus. Bukti: PNG dari kode lama dan kode baru dibandingkan pixel per pixel lewat tombol unduh asli dasbor klien untuk 4 template × 4 ukuran; 12 identik, A3 berbeda karena render A3 di Chrome tidak deterministik (kode yang sama menghasilkan selisih 36 byte, maksimal 1 nilai warna, antar dua unduhan). Tes: `__tests__/integration/cardTemplates.test.ts` (8 kasus). Diperiksa di browser server uji: duplikat template bawaan, latar #1f2a24, judul Cormorant Garamond, ornamen pustaka dan unggahan, simpan sebagai draf, aktifkan, template muncul di studio cetak klien, PNG A4 2480×3508 memuat latar dan ornamen, pilihan tersimpan, key asing ditolak, 375 px tanpa geser horizontal dan tombol unduh tidak tertutup navigasi.
125. **Builder template Layar Pembuka kamera (tab "Fitur & Tampilan", 4 Des 2026):** atas permintaan pemilik, sambungan butir 124. (a) Temuan awal: 3 layout ditulis manual di `GuestMomentOpening.tsx`, disalin lagi sebagai maket mini di `GuestOpeningSetupModal.tsx` dan `MomentsStudioPanels.tsx` (berbeda dari aslinya, mis. tombol "Mulai motret" dan teks bawah nama mempelai di maket), daftar layout ada di 3 tempat (`components/client/moments/presets.ts`, modal, `lib/memoriesPalette.ts`), palet kamera/galeri ditulis di `memoriesPalette.ts`, dan `memoriesOpeningLayout` diterima tanpa validasi. Kolom "Kalimat Petunjuk untuk Tamu" di modal mengaku tampil di bawah tombol kamera, padahal halaman tamu memakai teks tertanam. (b) `card_templates` menerima `kind` OPENING (migrasi `20261204150000_add_opening_templates`, CHECK diperluas) dengan 3 template bawaan berkey lama; nilai `spec` diambil dari warna yang benar-benar dirender (Tailwind lab → sRGB 8-bit) dan palet `memoriesPalette.ts` lama. `lib/openingTemplate/spec.ts` (`OpeningSpec`: struktur `photo_card`/`full_bleed`/`polaroid`, 7 warna, font nama, 5 teks, foto (rasio, sudut, kemiringan, sepia, kecerahan), gambar latar dari pustaka, palet kamera/galeri 8 token; `parseOpeningSpec`). (c) `lib/cardTemplates.ts` per jenis (`listCardTemplates(kind)`, `resolveCardTemplate`, `isSelectableCardTemplate(key, kind)`, `cardTemplateUsage(kind)`); rute admin menerima `kind`, rute klien `?kind=OPENING`; PATCH Momen menolak (400) dan PUT/PATCH undangan mempertahankan nilai lama bila `memoriesOpeningLayout` bukan template aktif. (d) `GuestMomentOpening` menerima `spec`; struktur menentukan tata letak dan gaya kamera (`DisposableCameraViewfinder` `openingSpec`), `memoriesPaletteStyle(spec.gallery)` memasang token `--mg-*` di kamera dan galeri; halaman kamera (slug, subdomain, kedua demo) dan galeri me-resolve template di server. `memoriesCardInstruction` dari klien menggantikan teks petunjuk template bila tersimpan. (e) Pratinjau dasbor dan modal memakai `components/openingTemplate/OpeningPreview.tsx`: komponen asli dirender di layar 375×812 lalu diperkecil (`transform` menahan elemen `fixed` struktur foto penuh di dalam bingkai), dengan pilihan keadaan kamera dibuka/menunggu sesi/acara selesai; `presets.ts` dihapus; modal layar pembuka `z-[60]`. (f) Builder `components/admin/features/OpeningTemplateManager.tsx` dan kontrol bersama `components/admin/features/controls.tsx` (dipakai juga builder kartu). Bukti: gaya terhitung semua elemen sebelum dan sesudah refactor dibandingkan untuk 3 layout × 3 keadaan di layar 375×812 (warna dinormalkan ke sRGB 8-bit): identik kecuali `opacity` titik berkedip (animasi). Perbedaan yang disengaja: hover tombol kini meredupkan warna (`opacity-90`) karena warnanya datang dari template. Tes: kasus Layar Pembuka di `__tests__/integration/cardTemplates.test.ts` dan `clientUiAudit20261015.test.ts`. Diperiksa di browser server uji: duplikat Polaroid, latar #24382e + gambar pustaka, font Great Vibes, kemiringan 3°, teks atas/tombol/bawah baru, simpan draf, aktifkan, template muncul di dasbor klien dan modal (pratinjau 3 keadaan), pilihan tersimpan, halaman kamera tamu dan galeri memakai template dan palet baru, 375 px tanpa geser horizontal.
126. **Builder template Layar Sapa TV resepsionis (tab "Fitur & Tampilan", 4 Des 2026):** atas permintaan pemilik, sambungan butir 125. (a) Temuan audit: di sisi resepsionis hanya PIN panitia yang bisa diatur; `/welcome` (`WelcomeScreenClient.tsx`) satu tampilan tetap dengan warna, teks, lama sorotan 8 detik, dan 5 kehadiran terbaru tertanam, dan nada sapa selalu mati saat dibuka. (b) `card_templates` menerima `kind` WELCOME (migrasi `20261204210000_add_welcome_templates`) dengan template bawaan `stage_dark` bernilai tampilan lama; `lib/welcomeTemplate/spec.ts` (`WelcomeSpec`: 7 warna, font nama, 6 teks, `behavior` (lama nama tamu tampil 3–30 detik, jumlah hadir, jam, kehadiran terbaru 1–10, nada sapa saat dibuka), gambar latar pustaka, foto sampul undangan; `parseWelcomeSpec`). `lib/cardTemplates.ts` mendapat jenis WELCOME dan peta kolom `TEMPLATE_FIELD`; `mergeFeatureSettingsInput` mempertahankan `welcomeScreenLayout` lama bila key bukan template aktif; kunci itu masuk daftar PATCH pasca-terbit. (c) `WelcomeScreenClient` menerima `spec`, `coverUrl`, dan `preview` (data contoh tanpa PIN/SSE); warnanya lewat token `--w-*`. Loader `lib/receptionistPageData.ts` mengembalikan `welcomeLayout` dan `coverUrl` (foto sampul kamera atau LANDING_COVER); halaman `/welcome` (slug dan subdomain) me-resolve template di server. (d) Pratinjau `components/welcomeTemplate/WelcomePreview.tsx` (layar 1280×720 diperkecil, keadaan menunggu/nama tamu tampil); pemilih klien `components/client/settings/WelcomeScreenPicker.tsx` di `/dashboard/settings` (bila paket punya `qr_checkin`); builder `components/admin/features/WelcomeTemplateManager.tsx`. Bukti: gaya terhitung sebelum/sesudah di 1280×720 untuk keadaan menunggu dan sorotan; selisih yang tersisa adalah pemetaan disengaja (ikon kunci, label sapaan menunggu, kategori tamu, bingkai label sapaan kini memakai warna aksen/cahaya template, dulu amber-200/400) dan pembulatan warna ≤10/255 pada cahaya transparan 10–40% karena warna Tailwind asli sedikit di luar gamut sRGB. Tes: kasus Layar Sapa TV di `__tests__/integration/cardTemplates.test.ts`. Diperiksa di browser server uji: duplikat bawaan, latar hijau, font Playfair Display, sapaan baru, jam disembunyikan, foto sampul, lama tampil 12 detik, simpan, aktifkan, dipilih klien di Pengaturan (tersimpan), `/welcome` asli dibuka dengan PIN uji dan memakai template, check-in sungguhan lewat `/api/receptionist/scan` menampilkan nama tamu selama 12,04 detik.
127. **Template siap pakai bergaya luxury (4 Des 2026):** atas permintaan pemilik ("tanpa ornamen berlebihan, konsep luxury, bersih"), migrasi data `20261205090000_add_luxury_templates` mengisi 9 baris `card_templates` non-bawaan (`isBuiltin = false`, aktif, `sortOrder` 100–120, id `seed_<key>`, `ON CONFLICT ("key") DO NOTHING`): Layar Pembuka `lux_ivory_noir` (foto + judul, ivory/hitam, Cormorant Garamond), `lux_noir_champagne` (foto penuh layar diredupkan, Playfair Display), `lux_champagne_frame` (bingkai lurus tanpa kemiringan); Kartu Meja QR `lux_card_ivory_noir` (garis tepi hitam 0,15%), `lux_card_noir_champagne` (latar #111111, garis champagne), `lux_card_champagne` (tanpa garis tepi, Cinzel), semuanya tanpa ornamen, tanpa bayangan QR, isi kartu di tengah vertikal; Layar Sapa TV `lux_tv_noir_champagne`, `lux_tv_midnight_sapphire`, `lux_tv_emerald_noir` (latar gelap karena teks bingkai layar sapa dirancang untuk latar gelap). Semua `spec` lolos `parseOpeningSpec`/`parseTableCardSpec`/`parseWelcomeSpec` sebelum ditulis. Karena bukan template bawaan, admin bebas mengubah, menonaktifkan, atau menghapusnya. Diperiksa di browser server uji: 9 pratinjau dirender komponen asli (kartu A5, layar pembuka 375×812, layar sapa 1280×720 menunggu dan nama tamu tampil); tata letak kartu diseimbangkan (kotak QR turun ke 15% tinggi, garis tepi digeser keluar agar kalimat petunjuk tidak menempel); pemilih Layar Pembuka (dasbor Momen) dan Layar Sapa (Pengaturan) memuat template baru di 375 px tanpa geser horizontal; memilih `lux_tv_noir_champagne` tersimpan (PATCH 200).
128. **Perbaikan singleton per proses untuk SSE, event pembayaran, dan cache L1 (4 Des 2026):** (a) Temuan saat uji produksi butir 127: nama tamu dari scan resepsionis tidak pernah sampai ke Layar Sapa TV di produksi. Bukti di luxvite.id (rilis `f18b11ef`, undangan QA): stream `/api/sse/checkin` tersambung (200, `text/event-stream`, heartbeat terkirim), tetapi `pg_notify` manual ke `sse_events` dan 4 dari 4 scan sukses (200) tidak sampai ke stream. (b) Akar masalah: build produksi Turbopack menyalin `lib/sseEmitter.ts` ke 26 chunk server, masing-masing dengan lingkup modul sendiri, sementara `sseEmitter`, `paymentEmitter`, dan 8 cache di `lib/cache.ts` hanya disimpan di `globalThis` bila `NODE_ENV !== "production"` (pola HMR). Di produksi, rute scan memancarkan ke emitter yang tidak didengar rute SSE, dan hanya salinan modul yang pertama membuka koneksi `LISTEN` (yang dibagi lewat `global`) yang menerima `NOTIFY`. Event pembayaran tidak terlihat rusak karena stream status punya cadangan cek database tiap 15 detik untuk PAID/EXPIRED. Invalidasi cache L1 lintas worker hanya membersihkan salinan cache milik satu modul. (c) Perbaikan: emitter, id proses (anti self-echo), dan status koneksi `LISTEN` di `lib/sseEmitter.ts` serta `lib/paymentEvents.ts`, dan 8 cache di `lib/cache.ts`, kini selalu disimpan di `globalThis`. Emitter pembayaran dibuat dan ditambal sekali per proses (`createPaymentEmitter`), dan tambalannya memanggil `EventEmitter.prototype` langsung agar salinan modul lain tidak menambal di atas tambalan (siaran ganda). `lib/prisma.ts` memakai pola yang sama (3 salinan di build), tetapi tidak diubah: koneksi produksi 3 dari 100 dan pool dibuka saat dipakai. (d) Bukti di build produksi lokal (`next build`, 6 salinan modul, DB uji): `NOTIFY` manual sampai ke stream check-in, 4 dari 4 scan sampai tepat 1 kali (tanpa siaran ganda), `NOTIFY` manual sampai ke stream pembayaran, dan penolakan order oleh admin mengirim `REJECTED` tepat 1 kali. (e) Bukti di produksi setelah rilis `26d7adc7` (undangan QA): `NOTIFY` manual dan 4 dari 4 scan sampai ke stream `/api/sse/checkin`; E2E template + `/welcome` 20/20, termasuk "layar sapa menerima nama tamu lewat SSE" yang sebelumnya gagal.
129. **Sub-tab di tab admin "Fitur & Tampilan" (4 Des 2026):** atas masukan pemilik (empat editor bertumpuk di satu halaman, Layar Sapa TV baru terlihat setelah menggulir jauh). `AdminFeaturesTab.tsx` kini menampilkan sub-tab Filter Kamera · Layar Pembuka · Kartu Meja QR · Layar Sapa TV (`role="tablist"`), hanya editor terpilih yang dimuat, pilihan diingat di `?sub=filters|opening|card|welcome` dan localStorage `lux_admin_features_subtab`; di HP deret sub-tab digeser di dalam wadahnya sendiri. Efek URL di `app/(admin)/admin/page.tsx` tidak lagi menghapus `sub` saat tab Fitur aktif. Temuan saat uji: `"features"` tidak ada di `VALID_ADMIN_TABS` sejak tab dibuat, sehingga `/admin?tab=features` dan tab tersimpan setelah reload selalu jatuh ke Ringkasan; ditambahkan. Diperiksa di browser server uji: tautan langsung `?tab=features&sub=welcome` membuka Layar Sapa TV, pindah sub-tab mengubah URL, reload mempertahankan sub-tab, pindah ke Ringkasan membuang `sub` lalu kembali ke Fitur memulihkan pilihan, 375 px tanpa geser horizontal halaman (deret sub-tab 497 px digeser di wadah 351 px).
130. **Restrukturisasi navigasi dasbor klien: "Fitur" (4 sub-tab), "Terbit", dan modal "Akun" (6 Des 2026):** menyelaraskan sisi klien dengan tab admin "Fitur & Tampilan" tanpa mengubah URL rute, API, maupun skema database. (a) Navigasi klien (`app/(client)/dashboard/layout.tsx`): label `"Moments"` menjadi **`"Fitur"`** (`/dashboard/moments`) dan `"Pengaturan/Setelan"` menjadi **`"Terbit"`** (`/dashboard/settings`). Kartu ganti kata sandi (`AccountPasswordCard`) dipindah ke modal **`"Akun"`** di sebelah tombol Keluar. (b) Halaman Fitur (`app/(client)/dashboard/moments/page.tsx`) dibagi menjadi 4 sub-tab (`?sub=camera|opening|card|receptionist`, `localStorage` `lux_client_features_subtab`, `role="tablist"`): **Kamera Tamu**, **Layar Pembuka**, **Kartu Meja QR** (`PrintableQRCardModal` mode `inline`), dan **Resepsionis** (`ReceptionistFeaturePanel`: tautan portal `/receptionist` & `/welcome`, PIN Keamanan Panitia dipindah dari `TechnicalSettingsSection`, dan `WelcomeScreenPicker` dipindah dari `/dashboard/settings`). Sub-tab di luar paket tetap tampil dengan kartu catatan upgrade. (c) Halaman Terbit (`app/(client)/dashboard/settings/page.tsx`) berjudul `"Terbit & Alamat Undangan"`, hanya memuat panel publikasi, subdomain, dan domain pribadi; audit pra-publikasi tetap mewajibkan PIN dan menautkan langsung ke `/dashboard/moments?sub=receptionist`. Halaman Tamu (`/dashboard/guests`) tetap mempertahankan kartu resepsionis dan menambah tautan ke `/dashboard/moments?sub=receptionist`. (d) Verifikasi empiris: `tsc --noEmit` Exit 0, `eslint --max-warnings=0` Exit 0, `test:hygiene` 0 masalah, `next build` Exit 0, Vitest 190/193 berkas lulus (2.395/2.398 tes; 3 gagal hanya `pg_dump` lokal Mac), dan uji browser headless Chrome 16/16 lulus (0 console error, 0 overflow horizontal pada 320/375/1024/1440 px).
131. **Pengaturan Layar Sapa TV sisi klien: teks sapaan, foto latar, & uji pratinjau TV (6 Des 2026):** sambungan Fase Lanjutan 1 pada menu **Fitur → Resepsionis** (`/dashboard/moments?sub=receptionist`), tanpa perubahan skema database. (a) Kunci baru `featureSettings.welcomeGreetingText` (maks. 60 karakter, kosong = bawaan template) dan `featureSettings.welcomeBgPhoto` (disanitasi via `safeMediaUrl` di `lib/featureSettings.ts`, disalin di `lib/nasArchive.ts`) diizinkan di `POST_PUBLISH_PATCH_KEYS` (`app/api/client/invitations/[id]/route.ts`). Slot unggah non-DB `WELCOME_BG` (`welcome-bg`) ditambahkan di `POST /api/client/upload` dan diizinkan pasca-terbit seperti `MEMORIES_COVER`. (b) `applyWelcomeOverrides` (`lib/welcomeTemplate/spec.ts`) menerapkan teks sapaan & foto latar kustom klien di atas `WelcomeSpec` pada `/[slug]/welcome`, `/s/[subdomain]/welcome` (via `lib/receptionistPageData.ts`), serta `WelcomePreview`. (c) `WelcomeScreenPicker.tsx` mendapat input **Teks Sapaan Layar TV** (pratinjau langsung, Simpan & Reset Bawaan), unggah/hapus **Foto Latar Layar Sapa**, dan modal **Uji Pratinjau TV** 16:9 dengan tombol **Simulasikan Tamu Datang**. (d) Verifikasi empiris: `tsc --noEmit` Exit 0, `eslint --max-warnings=0` Exit 0, `test:hygiene` 0 masalah, `next build` Exit 0, `__tests__/integration/cardTemplates.test.ts` + `auditRegression20261201.test.ts` 42/42 lulus, dan uji browser headless Chrome 9/9 lulus (termasuk unggah PNG nyata pada undangan `PUBLISHED`, 0 console error, 0 overflow horizontal pada 320/375/1024/1440 px).
132. **Animasi latar Layar Sapa TV & perbaikan tata letak header/sub-tab klien (6 Des 2026):** (a) **Animasi latar Layar Sapa TV (Fase Lanjutan 2, bawaan mati):** `WelcomeSpec.behavior` dan `featureSettings` (`welcomeBgAnimation`, `welcomeArrivalShimmer`, diizinkan pasca-terbit di `POST_PUBLISH_PATCH_KEYS` dan disanitasi di `lib/featureSettings.ts`) mendukung `none` (bawaan), `mist` (*Kabut cahaya*), dan `gold_dust` (*Debu emas*, 18 partikel deterministik) serta toggle *Kilau kedatangan tamu* (`arrivalShimmer`) pada kartu sorotan; seluruh warna memakai token `var(--w-*)` tanpa hex mati dan menghormati `prefers-reduced-motion: reduce`. Kontrol tersedia di `WelcomeScreenPicker.tsx` (klien) dan `WelcomeTemplateManager.tsx` (admin). (b) **Perbaikan UI header & sub-tab klien:** menghapus `absolute left-1/2 -translate-x-1/2` di `app/(client)/dashboard/layout.tsx` (yang sebelumnya menimpa nama profil di kanan pada layar `1024–1279 px`) — navigasi desktop masuk flex flow normal pada `xl:` ke atas dan turun rapi ke baris kedua terpusat pada `md`–`xl` (`768–1279 px`). Sub-tab `/dashboard/moments` diubah menjadi *full-width underline tab bar* 4 kolom berikon yang menyatu di tepi bawah header, dan baris duplikat *Layar Pembuka Tamu* dihapus dari sub-tab Kamera Tamu. (c) Verifikasi empiris: `tsc --noEmit` Exit 0, `eslint --max-warnings=0` Exit 0, `test:hygiene` 0 masalah, `next build` Exit 0, Vitest 42/42 lulus, dan uji browser headless Chrome 7/7 lulus (bounding-box collision `0` & overflow `0` di 9 lebar `320..1440 px`, tablist `1102/1104 px`, `mist`, `gold_dust` 18 partikel, `arrivalShimmer` aktif, 0 console error).
133. **Video latar pendek Layar Sapa TV dengan loop mulus otomatis, varian 720p ponsel, & poster WebP (Fase Lanjutan 3A, 6 Des 2026):** (a) **Prasyarat empiris CDN & `Range 206`:** diuji di produksi `luxvite.id`, objek `.mp4` di R2 CDN (`https://cdn.luxvite.id/...` lewat `uploadFile()` `lib/storage.ts`) membalas `HTTP 206 Partial Content` + `cf-cache-status: HIT`, sedangkan `/uploads/*.mp4` di disk lokal belakang proxy membalas `HTTP 200` penuh (ditolak Safari iOS). Oleh sebab itu baik unggahan klien (`POST /api/client/upload` slot `WELCOME_BG_VIDEO`) maupun unggahan admin (`POST /api/admin/card-templates/video`, modul `features`, maks. 30 MB, audit `CARD_VIDEO_UPLOAD`, `theme-assets/vid_<sha256>*`) menyimpan ketiga berkas lewat `uploadFile()`. (b) **Enkode loop mulus (`optimizeFeatureLoopVideo` di `lib/videoOptimizer.ts`):** durasi dipangkas maks. 15 detik tanpa audio (`-an`), H.264 `yuv420p`, `-g 30`, `+faststart`, menghasilkan 3 berkas dalam satu slot antrean: `desktopMp4` (maks. 1080p), `mobileMp4` (`-720p.mp4` khusus layar ponsel `<= 768 px`), dan `posterWebp` (frame pertama WebP). Kontinuitas loop dijaga lewat crossfade `xfade=transition=fade` antara ekor dan kepala video (durasi `>= 2,4` detik; diukur selisih rata-rata piksel RGB frame akhir ke frame awal `0,67/255` dibanding `80,0/255` pada video mentah) serta pantul maju-mundur (`reverse` + `concat`) untuk klip `< 2,4` detik (`0,0/255`). (c) **Spesifikasi, prioritas, & komponen pemutar (`lib/featureVideo.ts`, `lib/welcomeTemplate/spec.ts`, `components/welcomeTemplate/FeatureVideoBackdrop.tsx`):** `WelcomeSpec.backgroundVideo` memvalidasi URL pustaka lokal maupun origin R2 CDN (`S3_CUSTOM_DOMAIN`/`S3_PUBLIC_URL`); `featureSettings` menerima `welcomeBgVideo`, `welcomeBgVideoMobile`, dan `welcomeBgPoster` pasca-terbit (`POST_PUBLISH_PATCH_KEYS`, disanitasi `safeMediaUrl`, disalin `lib/nasArchive.ts`, dibersihkan pada draf). Urutan prioritas: video klien > foto klien > video template > foto sampul/gambar template. `FeatureVideoBackdrop` memasang lapisan poster frame-0 permanen di bawah `<video autoPlay loop muted playsInline>`, memilih `-720p.mp4` otomatis pada `<= 768 px`, mengabaikan `AbortError` saat pergantian sumber, dan jatuh bersih ke poster pada `prefers-reduced-motion: reduce`, Penghemat Data, mode Hemat Daya, atau galat jaringan. (d) Verifikasi empiris: `tsc --noEmit` Exit 0, `eslint --max-warnings=0` Exit 0, `test:hygiene` 0 masalah, `next build` Exit 0, Vitest 48/48 lulus, uji FFmpeg nyata lulus (`1920×1080` + `1280×720` + poster WebP + `moov < mdat`), dan uji browser headless Chrome 7/7 lulus (`readyState: 4`, transisi `1440 px` 1080p → `375 px` 720p → `prefers-reduced-motion` poster fallback, 0 overflow, 0 console error).
134. **Video latar pendek Layar Pembuka kamera (`/sharemoment`) dengan loop mulus otomatis & 720p ponsel (Fase Lanjutan 3B, 6 Des 2026):** memperluas pipa video latar butir 133 ke Layar Pembuka tanpa duplikasi enkode maupun komponen. (a) `OpeningSpec` (`lib/openingTemplate/spec.ts`) menambahkan `backgroundVideo?: FeatureVideoSpec | null` serta helper `applyOpeningOverrides` (prioritas: video klien > pada struktur `full_bleed` foto sampul kustom klien mematikan video bawaan template > video template). (b) `POST /api/client/upload` menambahkan slot non-DB pasca-terbit `OPENING_BG_VIDEO` (`opening-bg-video.{mp4,-720p.mp4,-poster.webp}` lewat `optimizeFeatureLoopVideo` + `uploadFile()`); kunci `openingBgVideo`, `openingBgVideoMobile`, dan `openingBgPoster` disanitasi via `safeMediaUrl` di `lib/featureSettings.ts` & `PATCH /api/client/invitations/[id]/memories`, diizinkan pasca-terbit di `POST_PUBLISH_PATCH_KEYS`, diarsipkan di `lib/nasArchive.ts`, dan dibersihkan pada draf. (c) `GuestMomentOpening.tsx` memasang `FeatureVideoBackdrop` pada ketiga struktur (`full_bleed`, `polaroid`, `photo_card`), diteruskan di `/[slug]/sharemoment`, `/s/[subdomain]/sharemoment`, `MomentsStudioPanels.tsx`, `GuestOpeningSetupModal.tsx` (unggah/hapus video latar), serta `OpeningTemplateManager.tsx` (builder admin). (d) Verifikasi empiris: `tsc --noEmit` Exit 0, `eslint --max-warnings=0` Exit 0, `test:hygiene` 0 masalah, `next build` Exit 0, Vitest 26/26 lulus, dan uji browser headless Chrome lulus penuh (unggah MP4 nyata, render 720p di `375 px` `/sharemoment?test=true` pada ketiga struktur, tombol kamera utuh, `prefers-reduced-motion` fallback, 0 overflow, 0 console error).
135. **Opsi Desain Bebas A pada Layar Pembuka & Layar Sapa TV: struktur kurasi tambahan & kontrol posisi aman (Fase Lanjutan 4, 6 Des 2026):** atas persetujuan pemilik, memperkaya kebebasan desain builder di tab admin **Fitur & Tampilan** sembari menjamin seluruh elemen fungsional tidak pernah terpotong atau tertutup. (a) **Layar Pembuka (`lib/openingTemplate/spec.ts`, `GuestMomentOpening.tsx`, `DisposableCameraViewfinder.tsx`, `OpeningTemplateManager.tsx`):** struktur diperluas menjadi 5 pilihan (`photo_card`, `full_bleed`, `polaroid`, `arch_window` jendela lengkung, dan `typographic_poster` poster tipografi tanpa kotak foto; kontras layar bidik kamera mengikuti `isDarkOpeningSpec` dari luminansi `spec.gallery.bg`), ditambah objek `layout` berbatas aman (`verticalAlign` `top|center|bottom`, `textAlign` `left|center|right`, `photoWidthPct` `60–100%`, `headingScale` `0,8–1,35`, `offsetY` `-32..+32 px`; bawaan identik dengan tata letak lama). Navigasi atas, tombol kamera, dan kartu jadwal sesi dijamin tetap di alur flex dan lebar penuh. (b) **Layar Sapa TV (`lib/welcomeTemplate/spec.ts`, `WelcomeScreenClient.tsx`, `WelcomeTemplateManager.tsx`):** struktur diperluas menjadi 3 pilihan (`classic_stage` bawaan, `split_editorial` dua kolom 16:9 kiri identitas acara + kanan sorotan tamu, dan `minimal_cinema` transparan penuh tanpa bar latar pekat) serta objek `layout` berbatas aman (`verticalAlign`, `textAlign`, `headingScale` `0,8–1,35`, `panelOpacity` `0,2–1` berbasis token `var(--w-panel-fill)`, `offsetY` `-40..+40 px`). Indikator *Live Sync*, tombol nada/fullscreen/kunci PIN, nama tamu, kartu nomor meja, dan ticker kehadiran terbaru tetap utuh. (c) Verifikasi empiris: `tsc --noEmit` Exit 0, `eslint --max-warnings=0` Exit 0, `test:hygiene` 0 masalah, `next build` Exit 0, Vitest lulus penuh, dan uji browser headless Chrome memverifikasi kelima struktur Layar Pembuka (`320/375 px`) + ketiga struktur Layar Sapa TV (`1280×720`) dengan nilai posisi ekstrem tanpa elemen fungsional terpotong dan `0` overflow horizontal.
136. **Penghapusan kolom mati pembatasan paket pada `camera_filter_presets` (migrasi contract ke-54, 6 Des 2026):** menuntaskan tahap *contract* dari butir 122 (`bef0ddd7`, 3 Des 2026). Kolom warisan pembatasan paket yang tidak lagi dibaca maupun ditulis kode sejak rilis sebelumnya dihapus dari `model CameraFilterPreset` (`prisma/schema.prisma`), komentar usang di `lib/cameraFilters.ts` dibersihkan, dan migrasi `20261206160000_drop_camera_filter_plan_types` (`-- lux:contract` + `DROP COLUMN IF EXISTS`) diverifikasi lolos `scripts/check-migrations.ts`, `prisma migrate deploy`, `psql` (`0` kolom mati), `tsc --noEmit` Exit 0, `eslint` Exit 0, serta Vitest `cameraFilterPresets` + `migrationSafety`.
137. **Penghapusan batas kontributor kamera tamu di seluruh 4 layer (migrasi ke-55, 6 Des 2026):** agar sisa kuota foto dari tamu yang tidak menghabiskan jatah roll-nya tidak hangus dan tetap dapat dipakai tamu lain selama plafon foto acara belum penuh. Kuota kamera tamu kini murni terdiri dari 2 parameter wajib pada setiap paket bergaleri: **Total Foto Acara** (`memories_total_quota_tier*`, 1–100.000) dan **Jatah Foto per Tamu** (`memories_shots_quota_tier*`, 1–30; `lib/memoriesQuotaRules.ts`, `lib/settings.ts`, `components/admin/settings/AdminPricingSettings.tsx`). Seluruh validasi batas kontributor, prop tampilan penuh berbasis kontributor (`DisposableCameraViewfinder.tsx` kini memakai `isPoolExhausted`), pengaturan klien, seeder `prisma/defaultSettings.ts` (kini 124 pengaturan), serta query yatim di `GET /api/client/invitations/[id]/memories` dihapus bersih, dilengkapi migrasi `20261206181500_drop_memories_max_contributors` yang menghapus baris warisan di `admin_settings` dan kunci warisan di `invitations.featureSettings`. Diverifikasi lolos `scripts/check-migrations.ts`, `prisma migrate deploy`, `tsc --noEmit` Exit 0, `eslint` Exit 0, `test:hygiene` 0 masalah, `next build` Exit 0, Vitest (`memoriesQuotaGuard`, `memoriesRollPerSession`, `cameraFilterPresets`), serta uji Chrome CDP `13/13` pada `320/375/1440 px`.
138. **Aktivasi penuh 3 gaya seksi Kamera Tamu di undangan (`memoriesWebLayout`: Circle Stories, Modern Masonry, Clean Minimalist), ilustrasi SVG Studio, hidrasi foto live hari-H, & mode View/Edit panel Batas Kupon MCP (6 Des 2026):** (a) **Studio Klien (`StudioExtrasSections.tsx`, `lib/featureSettings.ts`, `POST_PUBLISH_PATCH_KEYS`):** ketiga kartu pilihan `memoriesWebLayout` (`stories`, `grid`, `minimal`) dilengkapi ilustrasi pratinjau SVG mini vektor agar bentuk seksi terlihat jelas sebelum ada foto masuk, dinormalisasi via `normalizeMemoriesWebLayout`, dan diizinkan diubah pasca-terbit lewat `PATCH /api/client/invitations/[id]` dengan rebake otomatis. (b) **Mesin Tema Lintas 3 Mode (`lib/themeEngine/memoriesSection.ts`, `weddingComposer.ts`, `universalSections.ts`, `modeComposers.ts`, `lib/renderTemplate.ts`):** membangun perender terpadu berbasis token CSS dinamis (`var(--primary)`, `var(--accent)`, `var(--bg-dark)`, `color-mix(...)`, 0 hex mati): `stories` merender deretan lingkaran avatar (marquee otomatis bila > 5 foto), `grid` merender mosaik multi-kolom berselang-seling rasio `3:4` & `1:1` (maks. 6 foto terbaru), dan `minimal` merender tombol kamera & galeri penuh tanpa cuplikan foto. Sekaligus menghapus modal form upload email warisan yang sudah mati di `weddingComposer.ts` dan menambahkan fallback penempatan `{{gallerySectionHtml}}` di `lib/renderTemplate.ts` sehingga 3 tema yang sebelumnya melewatkan seksi memori (`aeterna`, `verona`, `burgundy-royale`) kini seluruhnya menampilkannya (`81/81` tema). (c) **Hidrasi Live Hari-H (`GET /api/public/memories/[invitationId]`):** endpoint kini menyertakan pesan tamu dari `guest_memory_messages` tanpa pernah membocorkan `senderEmail`, dan pada undangan nyata berstatus terbit (`stories`/`grid`), `IntersectionObserver` menghidrasi cuplikan foto tamu baru secara aman (`createElement`, bebas `innerHTML`) tanpa perlu republish manual (tetap kosong rapat selama *Delayed Reveal* aktif). (d) **Panel Admin Pemasaran (`components/admin/marketing/McpCouponLimitsPanel.tsx`):** direfaktor menggunakan `SettingsCard` (`AdminSettingsUI.tsx`) sehingga secara bawaan dan otomatis sesudah klik *Simpan Perubahan* terlipat ke *View Mode* ringkas (2 kartu ringkasan baca-saja *Batas Keras CEO* & *Batas yang Ditetapkan Finance* + tombol *Ubah*), dan hanya membuka ke-11 input angka saat mode sunting diaktifkan. (e) Verifikasi empiris: `tsc --noEmit` Exit 0, `eslint` Exit 0, `test:hygiene` 0 masalah, `next build` Exit 0, Vitest (`memoriesWebLayout` 6/6, `themePlaceholders` 380/380, `securityContract`), dan uji Chrome CDP 14/14 lulus pada `320/375/1440 px` (SVG Studio, hidrasi live pasca-terbit, klik lightbox + pesan, mode `minimal`, serta siklus View → Ubah → Simpan → View pada `McpCouponLimitsPanel`).
139. **Sinkronisasi angka dokumentasi dengan kode (8 Des 2026):** audit menyeluruh menemukan angka basi sejak PR #59, yang menambah rute ke-151 `POST /api/admin/card-templates/video` tanpa memperbarui katalog. Dihitung ulang dari kode: 151 rute (137 memakai `routeError`/`forwardException`, 14 menangani galatnya sendiri), 55 migrasi, 33 model, 18 enum. Diperbaiki di `docs/README.md` (perintah hitung ulang, Kontrak butir 5, tabel dokumen), `docs/API_REFERENCE.md` (jumlah rute dan entri rute video), `README.md` (pohon direktori: 151 rute, 33 model), butir pohon direktori di dokumen ini (29 → 33 model), dan `docs/SECURITY_DAN_PROTEKSI_DATA.md`. Hanya dokumen; kode tidak berubah.
140. **Sinkron ulang jumlah hadir Layar Sapa TV setelah koneksi putus (8 Des 2026):** (a) Temuan audit: `WelcomeScreenClient.tsx` mengambil daftar tamu hadir hanya sekali saat dibuka, dan `es.onerror` hanya mengubah status ke "Menyambung Ulang". Event `guest_checkin` dari `LISTEN/NOTIFY` tidak disimpan dan `/api/sse/checkin` tidak memakai `id:`/`Last-Event-ID`, sehingga check-in selama layar terputus tidak pernah sampai dan angka hadir tertinggal sampai halaman dimuat ulang. Tidak ada antrean, jadi tamu yang sudah lewat memang tidak disapa ulang. (b) Perbaikan: `syncPresence()` dipakai saat dibuka dan setiap `onopen` sesudah `onerror`; hasilnya digabung dengan ID yang sudah terlihat (event bisa tiba sebelum respons, dan check-in tidak pernah dibatalkan) tanpa sorotan, bunyi, atau penambahan kehadiran terbaru, karena `guests` tidak menyimpan waktu check-in. (c) Temuan saat uji: header `/api/sse/checkin` baru terkirim bersama potongan pertama, yaitu heartbeat 30 detik, sehingga `onopen` dan sinkron ulang tertunda 30 detik (diukur dengan curl: header di +30 detik). Rute kini mengirim `: connected` begitu stream dibuka (header di +0 detik). `/api/sse/memories` memakai pola heartbeat yang sama dan tidak diubah di rilis ini. (d) Bukti di build produksi lokal (`next build` + `next start`, DB uji, 4 tamu, 1 hadir): layar Live Sync 1/4; server dihentikan, 2 tamu ditandai hadir di database, layar "Menyambung Ulang" tetap 1; server dinyalakan lagi tanpa memuat ulang halaman (umur halaman 65 detik) dan layar menjadi Live Sync 3/4 tanpa sorotan; scan berikutnya lewat `/api/receptionist/scan` menampilkan sorotan "Tamu Dua" dan 4 hadir. `tsc --noEmit` exit 0, ESLint exit 0, `test:hygiene` lolos, 5 berkas tes terkait 56/56 lulus.
141. **Panduan server bantuan homelab dan firewall saat boot (8 Des 2026):** atas permintaan pemilik ("lengkapi docs plan agar memudahkan setup server bantuan"). (a) Audit server 8 Des: layanan `ufw` berstatus `disabled` walau aturannya aktif, sehingga firewall tidak dimuat setelah reboot; diperbaiki di produksi (`systemctl enable ufw`, reboot ke kernel `5.15.0-208`) dan ditulis sebagai Tahap 1.3 `docs/admin/DEPLOYMENT_VPS_CADDY.md`. Rantai `ts-input` Tailscale dipasang sebelum ufw dan menerima seluruh `tailscale0` serta UDP 41641 (`iptables -S INPUT`), jadi aturan `ufw allow in on tailscale0` di Tahap 10 lama tidak berpengaruh; diganti dengan `LUX_BIND_HOST` + ACL Tailscale. (b) Tahap 10 disusun ulang: 10.3 peran server bantuan (tanpa IP statis, Caddy server utama sebagai pembagi beban gratis, jeda Tailscale terukur 35–44 ms, spesifikasi tidak memperpendek jeda database, rute dan pekerjaan admin tetap di server utama), 10.4 ACL Tailscale + `listen_addresses` + pengguna `lux_replika` + `pg_hba.conf` (`show ssl` = `on`, `scram-sha-256`), 10.6 langkah 5 Caddy dengan `lb_policy first` + `unhealthy_request_count`, blok SSE tersendiri dan blok unggahan opsional, 10.7 cara menentukan N, 10.8 batas, 10.9 urutan aktivasi. (c) Temuan dari kode sumber Caddy (`reverseproxy/hosts.go`): status upstream disimpan di pool global berkunci string alamat dial, sehingga blok SSE yang memakai `127.0.0.1:3001` tetap ikut hitungan blok lain; blok SSE memakai `localhost:3001` (di VPS diresolusi ke `::1` lalu `127.0.0.1`, `curl http://localhost:3001/api/health` 200). `unhealthy_request_count` berlaku untuk setiap upstream di blok itu; batas per server hanya lewat JSON `max_requests`. Contoh Caddyfile divalidasi dengan Caddy 2.11.7 di server (`Valid configuration`, berkas sementara dihapus). Hanya dokumen; kode tidak berubah.
142. **Kompresi ulang foto Kamera Momen di server & batas berkas dari Admin Settings (8 Des 2026):** (a) Temuan: `/api/public/memories/upload` publik (tamu tanpa akun) dan kompresi 810×1080 hanya terjadi di peramban, sehingga skrip yang memanggil API langsung bisa menyimpan berkas apa adanya hingga 5 MB, termasuk EXIF/GPS. Batas 5 MB juga tertanam di kode dan tidak terhubung ke kartu "Batas Upload Media & Galeri" (yang hanya mengatur unggahan Studio klien). Token tamu `gst_...` dibuat peramban, jadi batas 10/menit per pengirim dan jatah roll per tamu dapat dilewati dengan mengganti token; kuota total acara dan 180/menit per undangan tetap berlaku. (b) Perbaikan: `lib/guestMemoryImage.ts` (`normalizeGuestMemoryPhoto`) menulis ulang setiap foto yang lolos menjadi JPEG kualitas 82 (mozjpeg), sisi terpanjang maks. 1440 px (foto kamera 810×1080 tidak diperkecil), orientasi EXIF diterapkan lalu seluruh metadata dibuang, transparansi PNG diratakan, `limitInputPixels` 40 juta menolak bom dekompresi, dan gambar rusak berkepala JPEG/PNG kini ditolak 400. JPEG dipilih (bukan WebP) karena foto diunduh klien dalam ZIP dan dicetak. Batas berkas mentah dibaca dari `max_guest_memory_upload_mb` (`lib/settings.ts` `parseGuestMemoryUploadMb`, bawaan 5, rentang 1–10 divalidasi `POST /api/admin/settings`), dan batas `content-length` awal dihitung dari nilai yang sama. Kartu admin mendapat isian ketiga "Batas Foto Kamera Momen Tamu (MB)". (c) Tidak diubah: batas unggahan per IP. Usulan ini dibatalkan karena commit `09de0418` (21 Okt 2026) sengaja menghapusnya: tamu berbagi Wi-Fi gedung/CGNAT, dan batas per IP yang cukup ketat untuk berguna akan menolak tamu sah, sedangkan pelaku tetap tertahan 180/menit per undangan. (d) Bukti: tes baru `memoriesUploadReencode.test.ts` 10/10 (3000×2250 ber-GPS → JPEG 1440 px tanpa EXIF di disk, PNG → `.jpg`, berkas rusak 400 tanpa baris DB, batas 1 MB menolak 3,1 MB lalu 5 MB menerimanya, admin menolak 50 dan menyimpan " 3 " sebagai `3`); seluruh Vitest 2412/2415 (3 gagal = `pg_dump` tidak ada di Mac, sama seperti sebelumnya); `tsc --noEmit` exit 0; ESLint exit 0; uji browser server uji pada 1440 dan 375 px: kartu menampilkan 3 kolom/1 kolom, nilai 50 ditolak dengan toast galat, nilai 3 tersimpan dan tampil.
143. **Titik diizinkan di kode kupon dan karakter tak sah ditolak, bukan dibuang (8 Des 2026):** (a) Temuan dari pemilik: kupon `SOREHARI.STORY` dibuat di admin tetapi tersimpan sebagai `SOREHARISTORY`, karena `CREATE_COUPON` di `app/api/admin/marketing/route.ts` membuang semua karakter selain `A-Z0-9-` tanpa pesan. `POST /api/public/promo/validate` hanya merapikan spasi tepi dan huruf besar, sehingga pembeli yang mengetik kode berpromosi `SOREHARI.STORY` mendapat "Kode promo tidak ditemukan". (b) Perbaikan: kode kini harus cocok `^[A-Z0-9][A-Z0-9.-]{1,18}[A-Z0-9]$` setelah trim dan huruf besar (3–20 karakter, titik dan minus boleh di tengah); kode lain ditolak 400 dengan contoh format. Kupon MCP (`lib/mcp/tools.ts`, 4–20 huruf besar/angka) tidak diubah. (c) Bukti: `couponCodeFormat.test.ts` 8/8 (kode bertitik tersimpan apa adanya dan tidak ada versi tanpa titik; pembeli mengetik huruf kecil bertitik mendapat diskon; garis bawah, spasi tengah, titik di awal/akhir, 2 karakter, dan 21 karakter ditolak tanpa baris baru); seluruh Vitest 2420/2423 (3 gagal = `pg_dump` tidak ada di Mac); `tsc --noEmit` exit 0; ESLint exit 0. Kupon produksi `SOREHARISTORY` (0 pemakaian) diganti `SOREHARI.STORY` setelah deploy.
144. **Celah mesin tema untuk master buatan tangan (8 Des 2026 — dijaga `themeEngineGaps.test.ts` dan `npm run themes:lint`):** atas permintaan pemilik ("langsung kerjakan semuanya") setelah tanya jawab soal gaya seksi tema buatan tangan. (a) **`{{else}}`**: `{{#if}}` dan `{{#unless}}` kini menerima cabang `{{else}}` (`splitElse` di `lib/renderTemplate.ts`; `{{else}}` milik `{{#unless}}` bersarang dilewati karena `#if` diproses lebih dulu). Pengganti `String.replace` memakai fungsi agar isi berpola `$&` tidak ditafsirkan. `{{#each}}` sengaja tidak ditambahkan: item berulang (galeri, kisah, acara) tetap dirakit composer agar escaping, indeks live edit `data-lux-field="stories.N"`, dan 81 master yang ada tidak berubah. (b) **Kisah pernikahan**: `showStory` di `weddingComposer.ts` kini `storyItemsHtml !== ""` (sakelar klien tetap berlaku, karena item hanya dirakit bila sakelar aktif). Diukur dengan render tanpa kisah: 20 master pernikahan sebelumnya menampilkan judul `#story` dengan timeline kosong; sekarang seksi itu hilang. Tanggal bab (`loveStory[].date`) dicetak sebagai `<span class="sc-date"> · 2020</span>` di label bab; sebelumnya diisi di Studio tetapi tidak pernah tampil. (c) **Galeri**: aturan grid galeri di `weddingComposer.ts` dan `public/css/modules.css` bagian 2 kini berawalan `[data-lux-section="gallery"]` dan tanpa `!important`, sehingga selector master berawalan `#moments`/`#gallery` bisa menata ulang galeri. Style inline pada item dan grid galeri universal (`universalSections.ts`) dihapus karena selalu kalah oleh `!important` modules.css (kode mati). Teks bawaan galeri ("Galeri", "LIHAT SEMUA FOTO", "FOTO") ikut `locale` (`galleryEyebrow`, `galleryViewAll`, `galleryPhotoUnit` di `locale.ts`). (d) **Warna mati ke token**: semua `rgba(...)` di `weddingComposer.ts`, `events.ts`, dan `wishes.ts` diganti `color-mix` dengan `currentColor`, `var(--bg-dark)`, `var(--primary)`, `var(--text-muted)`; lightbox memakai `var(--lux-overlay-fg, #fff)`, status RSVP memakai `var(--lux-success)`/`var(--lux-danger)` dengan fallback. Latar putih kode QR/QRIS sengaja tetap (pemindai butuh kode gelap di latar terang). Akibat yang terlihat: border dan bayangan galeri terbaca di tema terang (sebelumnya putih 12% di latar terang), latar lightbox mengikuti `--bg-dark` tema, dan teks kartu QR terbaca di master bermodal terang (`starlit-dreams`, `vintage-forest`; sebelumnya putih di atas `#f2f7f9`/`#f4f7f4`). Sembilan `rgba` di luar bagian 1–3 `modules.css` belum disentuh. (e) **Lint tema**: `npm run themes:lint` (`scripts/lint-theme-tokens.ts` + `lib/themeTokenLint.ts`) merender data demo per mode dan menolak token `{{...}}` yang tidak dikirim engine, serta master tanpa deklarasi slot di `lib/themeMediaSlotsCatalog.json`; `--file=<path>` untuk satu berkas. (f) **Panduan**: `docs/PANDUAN_PEMBUATAN_TEMA_BARU.md` bagian 3 ditulis ulang dengan token yang dicocokkan ke kunci composer (versi lama memuat token yang tidak ada di mode mana pun, mis. `degree`, `organizer`, `eventLocation`) dan bagian 6 baru untuk alur kerja tema buatan tangan. (g) Bukti: `themeEngineGaps.test.ts` 10/10; fixture `builderMediaSlotsE2E` dan `builderTextsLayers` kini mengisi satu kisah karena seksi kisah tidak lagi dirender tanpa isi; seluruh Vitest 2430/2433 (3 gagal = `pg_dump` tidak ada di Mac); `tsc --noEmit` exit 0; `themes:lint` 84 berkas, 0 temuan (kasus negatif token salah ketik keluar dengan kode 1). Pembanding gaya terhitung (Chrome headless, 81 master × 375/1440 px, sebelum vs sesudah): 72 render identik; selisih lainnya hanya warna border/bayangan/latar galeri, lightbox, dress code, dan turut mengundang, serta tinggi seksi kisah akibat label bertanggal. Tidak ada properti tata letak (kolom grid, lebar, `aspect-ratio`, margin) yang berubah. Diperiksa di browser: `vintage-forest` 375 px (galeri, lightbox, label `CHAPTER One · 2020`), `kalandra-birthday` 320 px tanpa geser horizontal, `aurelia` 1440 px.
145. **Video Teaser galeri untuk ketiga mode, unggah file tanpa enkode ulang, dan penolakan tautan Google Drive (8 Des 2026 — dijaga `videoTeaser.test.ts`):** atas permintaan pemilik ("kerjakan lah semuanya") setelah diskusi soal tautan Google Drive di form Video Teaser. (a) **Temuan:** `parseVideoEmbed` mengembalikan tautan non-YouTube/Vimeo apa adanya, lalu `weddingComposer` memasangnya sebagai `<source type="video/mp4">`. Halaman `drive.google.com/file/d/…/view` adalah HTML, sehingga tamu melihat pemutar yang tidak bisa diputar tanpa pesan galat. Drive hanya punya CDN untuk gambar (`lh3.googleusercontent.com`, dipakai galeri folder Drive), tidak untuk video. Form juga tampil di mode `PERSONAL`/`EVENT`, padahal `composePersonalData`/`composeEventData` tidak pernah membaca `videoGalleryUrl` (`git log -S`: fitur lahir di `23389326` saat platform masih khusus pernikahan; galeri universal dibuat belakangan tanpa video). (b) **Pemutar bersama:** `buildVideoTeaserHtml` (`lib/themeEngine/shared.ts`) dipakai ketiga composer. YouTube (termasuk `/shorts/` dan `/live/`) dan Vimeo dirender sebagai iframe; berkas `.mp4`/`.webm` sebagai `<video preload="metadata" poster>`; tautan lain tidak dirender. `buildUniversalGallerySection` menerima `videoTeaserHtml` dan tetap merender seksi galeri bila hanya ada video. Ke-81 master memakai token `gallerySectionHtml`, jadi tidak ada berkas tema yang diubah. (c) **Aturan tautan** di `lib/videoTeaser.ts` (tanpa impor server, dipakai Studio dan rute): `videoEmbedUrl`, `isDirectVideoFile`, `videoLinkError` (pesan khusus Google Drive). `PUT`/`PATCH /api/client/invitations/[id]` menolak `videoGalleryUrl` baru yang bukan YouTube/Vimeo atau unggahan milik undangan itu (HTTP 400, `code: "VIDEO_TEASER_INVALID"`). Nilai lama yang tidak berubah tidak diperiksa ulang supaya tautan Drive lama tidak menggagalkan simpan bagian Studio lain. (d) **Unggah file (slot non-DB `VIDEO_TEASER`, berkas `video-teaser.mp4` + `video-teaser-poster.webp`):** klien mengompres sendiri; server tidak mengenkode ulang. `prepareTeaserVideo` (`lib/videoOptimizer.ts`) memeriksa dengan ffprobe: video H.264 4:2:0 8-bit (HEVC iPhone, 10-bit/HDR, VP9 ditolak), audio AAC atau tanpa audio, durasi ≤ `max_teaser_video_seconds`, sisi terpanjang ≤ 1920 px. Lalu remux `-c copy -map_metadata -1 -movflags +faststart` (moov di depan, metadata termasuk lokasi GPS dibuang, rotasi tetap terbawa) dan satu frame poster WebP. Prosesnya hanya baca-tulis berkas, tanpa antrean enkode. Ukuran dibatasi `max_teaser_video_mb` sebelum diproses. Kedua batas ada di Admin Settings → Integrasi → Batas Upload Media & Galeri (bawaan 30 MB/180 detik, rentang 5–90 MB dan 15–600 detik, `TEASER_VIDEO_MB`/`TEASER_VIDEO_SECONDS` di `lib/videoTeaser.ts`; plafon 90 MB di bawah batas body 100 MB Cloudflare) dan diteruskan `/api/public/settings` sebagai `max_teaser_video_mb`/`max_teaser_video_seconds`. Draf gratis tetap tidak bisa mengunggah video. (e) **Siklus berkas:** `videoGalleryUrl`/`videoGalleryPoster` ikut pembersihan berkas non-slot saat diganti selama DRAFT, salinan arsip NAS (`lib/nasArchive.ts`), dan disalin ke portofolio lewat pola URL milik undangan; portofolio kini memberi `video/mp4` pada berkas `.mp4` (sebelumnya `application/octet-stream`). `videoGalleryPoster` dinormalkan `safeMediaUrl`. (f) **Studio:** `components/client/studio/TeaserVideoField.tsx` dengan tab Link YouTube/Vimeo dan Unggah Video, cek ukuran dan durasi di peramban sebelum unggah, progres unggah, pratinjau dengan poster, Ganti/Hapus, dan panduan "Cara mengecilkan ukuran video" (HandBrake dengan bitrate yang dihitung dari batas admin, CapCut, format "Paling Kompatibel" iPhone). (g) Bukti: `videoTeaser.test.ts` 20/20 dengan ffmpeg 6.0 lokal (termasuk remux tanpa enkode ulang: jumlah frame sama, ukuran berubah < 5%); CI kini memasang ffmpeg dari apt sebelum Vitest, karena tanpa ffmpeg 9 tes ini ter-skip dan ditolak langkah "Fail on Skipped Tests"; `prepareTeaserVideo` juga dijalankan langsung di VPS produksi (ffmpeg 4.4.2): 13 kasus sesuai, termasuk video 3 menit 720p 28 MB diremux dalam 0,74 detik dan rotasi 90° yang tetap terjaga beserta poster tegak; Vitest penuh 2449/2452 (3 gagal = `pg_dump` tidak ada di Mac); `tsc --noEmit` exit 0; ESLint berkas yang diubah exit 0. Diperiksa di browser (server uji `luxenary_test`): Studio mode Acara (pesan galat Drive, WebM/VP9 ditolak, unggah MP4 H.264 hasil `MediaRecorder` hingga "Video siap", simpan), undangan Acara 375/320/1440 px dengan `<video>` + poster tanpa geser horizontal, undangan Personal 375 px memutar YouTube di galeri tanpa foto, Wedding dengan Vimeo lewat API, dan kartu batas unggah di Admin Settings (tampilan dan mode ubah).
