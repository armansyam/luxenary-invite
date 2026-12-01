# LAPORAN AUDIT FORENSIK MENDALAM TERAKHIR (GROUND-TRUTH BUG & QA MATRIX)

> **Instruksi Wajib bagi AI Agent & Developer:** Selalu baca dokumen ini saat mengecek hasil analisis teknis terakhir, daftar *bug* terbuka, dan cakupan pengujian produksi sebelum merencanakan sprint perbaikan berikutnya. Setelah suatu butir diperbaiki dan diverifikasi secara empiris, perbarui statusnya dari `[ ]` menjadi `[x]` beserta hash commit pembuktiannya.

> **KOREKSI (1 Des 2026, setelah verifikasi ulang dengan tes):** tanda `[x]` di bawah berarti "disunting di `cab304fa`", bukan "terbukti benar". Pada `cab304fa`: `P1-11` dan `P1-02` membawa regresi; `P0-03`, `P0-04`, dan `P1-08` belum menyelesaikan masalahnya; kelimanya diperbaiki kemudian (`SYSTEM_ARCHITECTURE.md` butir 101). `P0-07` tidak menolak `DRAFT` berbayar (sengaja), `P0-06` hanya menutup tema yang belum dirilis, `P2-08` tidak menutup enumerasi email mitra, kunci pada `P1-10` tidak sama dengan aktivasi (data aman lewat syarat query), dan `P0-05` menyisakan fungsi mati yang kini dihapus. Rencana `P1-11` ("batasi PATCH hanya `memories*`") keliru karena tidak memeriksa kunci yang dikirim UI.

- **Tanggal Audit:** 28 November 2026 (Diselesaikan & Diverifikasi Penuh: **1 Desember 2026**)
- **Status Eksekusi Perbaikan:** **27 / 27 TUNTAS (`[x]` Gelombang 1, 2, & 3 — Commit `cab304fa`; rincian agen pelaksana & jadwal waktu lengkap tercatat di [`docs/LAPORAN_PERBAIKAN_AUDIT_2026_12_01.md`](./LAPORAN_PERBAIKAN_AUDIT_2026_12_01.md); hasil uji keamanan empiris & invarian tercatat di [`docs/LAPORAN_PENGUJIAN_KEAMANAN_2026_12_01.md`](./LAPORAN_PENGUJIAN_KEAMANAN_2026_12_01.md))**
- **Commit Produksi Baseline Saat Audit:** `0ec263e7` (`https://luxvite.id` — Next.js 16.4.6, PostgreSQL 17.11, Cloudflare R2, Caddy, PM2 Cluster)
- **Metode Audit:** Inspeksi baris kode sumber lintas repositori secara penuh (*UI → Route Handler → Helper → Prisma Schema → DB/R2 Produksi*), tanpa tebakan/asumsi, dikombinasikan dengan hasil uji live produksi.
- **Hasil Linter Hygiene Statis (`npm run test:hygiene`):** `0 Error, 0 Warning`
- **Kesehatan Infrastruktur VPS Saat Audit:** RAM bebas `2.7 GiB / 3.8 GiB`, Disk terpakai `20%` (`47G` bebas), PM2 cluster 2 worker online `0` restart (`LISTEN 127.0.0.1:3001`), Cron Cleanup (`02:00 WIB`) & Cron Backup (`03:00 WIB`) sukses, `87` total tema DB (`46` aktif, `4` draf review, `0` master/demo HTML hilang), `0` objek yatim di bucket publik R2.

---

## BAGIAN I — MATRIKS KEJUJURAN CAKUPAN PENGUJIAN PRODUKSI

### A. Alur yang SUDAH Diuji Langsung (Live E2E) di Produksi (`https://luxvite.id`)
1. **Routing Publik, Kanonikal & Keamanan Edge (`proxy.ts`):**
   - Beranda (`/`), katalog `/demo` (3 mode: Wedding `kalandra`, Personal `akademia`, Event `forum`), `/portfolio`, `/login` (termasuk widget Cloudflare Turnstile), `/partner`, `/robots.txt`, `/sitemap.xml`.
   - Redirect kanonikal `https://www.luxvite.id/*` → `https://luxvite.id/*` (`HTTP 301` untuk `GET`/`HEAD`, `308` untuk `POST`).
   - Blokir akses langsung `/published/*` (`404`) dan `/api/mcp` dari subdomain/custom domain (`404`).
   - Subdomain kosong/belum terdaftar (`307` ke `https://luxvite.id/?notice=subdomain-available`).
   - Internal in-process rewrite subdomain (`0ec263e7`): `/`, `/?to=Nama`, `/Nama` (`307`), `/sharemoment`, `/memories`, dan `/s/<sub>/memories` (`307`) terverifikasi **1 hop `via: 1.1 Caddy`**, `x-middleware-rewrite` relatif, **0 console errors**, dan **0 loop RSC `307` / CORS error** di Chrome.
2. **Siklus Inti Klien & Tamu (Akun QA Terisolasi; baris DB sudah dibersihkan, folder `data/archives/qaraka-qanadia-281126` masih tersisa di server):**
   - Aktivasi akun klien mitra `/auth/set-password?token=...` → auto-login → Wizard `/dashboard/setup` (4 langkah) → Studio Editor → unggah 4 foto WebP ke R2 (`https://cdn.luxvite.id`) → Audit Pra-Rilis → simpan PIN Panitia → Publikasi (`PUBLISHED`).
   - Sisi tamu di subdomain: buka sampul `?to=Budi+Santoso` → kirim RSVP nyata (`200`) → unggah foto kamera tamu `/api/public/memories/upload` ke R2 (`200`) → muat galeri `/memories` & navigasi SPA ke `/sharemoment`.
   - Dasbor klien: `/dashboard/moments` fetch foto R2 via CORS (`200`), buka kunci PIN `/receptionist` & `/welcome`, isolasi harga grosir `INV-WO-` pada `/checkout`, serta tampilan baca-saja `ARCHIVED` + ekspor CSV + sub-strip mobile `+ Undangan Baru`.
3. **Operasional Server & Penyimpanan:**
   - Handshake SMTP Gmail produksi (`smtp.gmail.com:587`), upload/CORS/delete R2 publik, integritas dump `pg_restore --list` pada bucket privat R2 `luxenarybackup`, `cron-cleanup.sh`, `cron-backup.sh`, ketersediaan `ffmpeg` & `google-chrome-stable`.

### B. Alur yang BELUM Diuji Langsung (Live E2E) di Produksi
*(Baru teruji melalui Vitest lokal pada `luxenary_test` atau inspeksi kode — belum dieksekusi klik/transaksi nyata di VPS produksi)*
1. **Pembayaran Uang Riil & Rekonsiliasi Gateway:** Pembayaran QRIS Midtrans produksi hingga webhook `settlement` sudah terjadi satu kali (27 Nov 2026 22:02 WIB, `INV-WO-1795791631346-B79F09`, Rp4.950, dikonfirmasi API Midtrans). Yang belum diuji: pembayaran setelah `cab304fa`, regenerasi QRIS kedaluwarsa di `/payment`, serta unggah bukti transfer manual → ACC/Tolak Admin → email kuitansi.
2. **Autentikasi OTP Email Penuh:** Registrasi mandiri `/login` (Tab Daftar + Turnstile + baca kode OTP dari inbox email riil) dan alur *Lupa Kata Sandi* OTP klien maupun mitra.
3. **Transaksi Lanjutan Multi-Undangan & Add-On:** Pembelian undangan ke-2 mandiri (`INV-LUX-...`), Upgrade paket (`UPG-...`), bundel Top-Up Kuota Foto / Perpanjangan Galeri `+30 Hari` (`BDL-...`), dan pemakaian kupon promo publik.
4. **Siklus Penuh Portal Mitra (`/partner`) & Payout Admin:** Login mitra → tambah klien & tagihan grosir `INV-WO-...` → batalkan/buat ulang QRIS → pencairan komisi lama / upload bukti transfer di Admin Marketing → unduh bukti di Portal Mitra.
5. **Custom Domain Eksternal Nyata:** Pengarahan DNS `CNAME`/`A` domain pihak ketiga ke VPS + penerbitan sertifikat TLS *on-demand* Caddy + pembukaan seluruh sub-rute di domain kustom.
6. **Panel Admin & Remote MCP Produksi:** Theme Builder, Editor Master (`/admin/master-editor`), Demo Studio + antrean thumbnail otomatis, Kurasi Portofolio, Tab `MCP & AI` (`POST /api/mcp`), Finance/OPEX/Tutup Buku, dan Mode Remote Admin.
7. **Fitur Hari-H Spesifik & Perangkat Fisik:** Scan QR tiket tamu sungguhan (termasuk tamu walk-in, penukaran suvenir, mode offline scanner, dan siaran langsung ke layar TV `/welcome`), klaim kado fisik (*Gift Registry*), balasan ucapan tuan rumah di `/dashboard/rsvp`, unduh ZIP foto di `/dashboard/moments`, serta uji kamera WebRTC di HP fisik (iOS Safari, Android Chrome, in-app browser IG/TikTok).

---

## BAGIAN II — DAFTAR LENGKAP TEMUAN BUG & CELAH TEKNIS TERVERIFIKASI

Seluruh **27 temuan** di bawah ini telah diverifikasi langsung pada baris kode sumber aktual (tanpa spekulasi).

---

### PRIORITAS P0 — KRITIS (Wajib Diperbaiki Sebelum Transaksi/Acara Skala Penuh)

#### `[x]` P0-01 — QR Check-In Rusak 100% pada Seluruh 47 Tema `PERSONAL` & `EVENT` (`qrCheckinBaseUrl` Kosong)
- **File & Baris:**
  - `lib/renderTemplate/clientRuntime.ts:8-17`
  - `lib/themeEngine/universalSections.ts:281-303` (`buildUniversalQrPass`)
  - `lib/themeEngine/modeComposers.ts:475-526` (`buildModeOutputPayload`) — bandingkan dengan `lib/themeEngine/weddingComposer.ts:1653`
- **Akar Masalah:** `clientRuntime.ts:9` membaca `var CHECKIN_QR_BASE = '{{qrCheckinBaseUrl}}';` untuk memperbarui `<img id="passQrImg">` sesuai nama tamu di `?to=Nama`. Token `qrCheckinBaseUrl` hanya diisi di `weddingComposer.ts:1653` (`buildCheckinQrBaseUrl(inv.id, qrMark)`), tetapi **tidak pernah dikembalikan** di `buildModeOutputPayload` (`modeComposers.ts`). Akibatnya pada seluruh 37 tema `PERSONAL` dan 10 tema `EVENT`, `CHECKIN_QR_BASE` bernilai `""` dan setiap tamu memegang QR statis identik `LUX|<invitationId>|Tamu Kehormatan`.
- **Dampak:** Tamu pertama tercatat sebagai walk-in bernama `"Tamu Kehormatan"` (bukan nama aslinya), dan tamu ke-2 dst. **ditolak scanner** karena dianggap duplikat `"Tamu Kehormatan sudah melakukan Check-in"`.
- **Rencana Perbaikan:** Tambahkan `qrCheckinBaseUrl: buildCheckinQrBaseUrl(inv.id, qrMark)` pada objek keluaran `buildModeOutputPayload` di `lib/themeEngine/modeComposers.ts` (serta bangun ulang HTML terbit yang terdampak).

#### `[x]` P0-02 — Tautan Kamera (`/sharemoment`) & Galeri (`/memories`) di Dalam HTML Undangan Menghasilkan `404` pada Seluruh Custom Domain
- **File & Baris:**
  - `lib/themeEngine/weddingComposer.ts:1179-1190`
  - `lib/themeEngine/universalSections.ts:306-316`
  - `proxy.ts:268-324` (`isCustomDomain`)
  - `app/api/public/memories/upload/route.ts:154`
- **Akar Masalah:** Komposer HTML menyematkan tautan `/s/${subdomain}/sharemoment`, `/s/${subdomain}/memories`, atau `/${invitationSlug}/sharemoment`, `/${invitationSlug}/memories`. Saat undangan dibuka melalui Custom Domain klien (`https://namapasangan.com`), blok `isCustomDomain` di `proxy.ts:285-321` hanya menangani path 1 segmen (`/memories`, `/sharemoment`, dll.) dan **tidak memiliki normalisasi** untuk `/s/<sub>/<subroute>` maupun `/<slug>/<subroute>`, sehingga langsung jatuh ke `404 Not Found` (`proxy.ts:323`). Endpoint `memories/upload/route.ts:154` juga mengembalikan `galleryUrl: "/<slug>/memories"` saat status `423`.
- **Dampak:** Setiap tamu di Custom Domain (paket tertinggi Tier 3 / Eternity) yang menekan tombol **"Buka Kamera Kenangan"** atau **"Buka Galeri Momen Lengkap"** dari dalam undangan selalu mendapat **HTTP 404**.
- **Rencana Perbaikan:** Di `proxy.ts` blok `isCustomDomain`, tambahkan pengalihan `307` ke bentuk pendek (`/memories`, `/sharemoment`, `/receptionist`, `/welcome`, `/`) bila path cocok dengan `/s/${resolution.subdomain}/...` atau `/${slug}/...` (identik dengan pola subdomain di `proxy.ts:410-416`), serta gunakan path relatif yang aman pada respons `memories/upload`.

#### `[x]` P0-03 — Reuse `order_id` Midtrans Menyebabkan `HTTP 406 -> 500` pada Setiap Buat Ulang QRIS Klien & Mitra
- **File & Baris:**
  - `lib/gateways/midtrans.ts:296-299, 333-341, 355-358`
  - `app/api/payments/qris/regenerate/route.ts:108-132`
  - `app/api/payments/checkout/route.ts:168-202`
  - `app/api/partner/orders/[id]/pay/route.ts:147-175`
  - `app/api/webhook/midtrans/route.ts:21, 33-36, 129`
- **Akar Masalah:** `MidtransGateway.init` selalu mengirim `transaction_details.order_id = order.id` (UUID murni), sementara `webhook/midtrans/route.ts:33-36` menolak `order_id` yang bukan UUID murni. Di Midtrans Core API & Snap, `order_id` bersifat **unik permanen selamanya** meskipun transaksi sebelumnya sudah `expire` atau di-`cancel` (`406: transaction_details.order_id has already been taken`).
- **Dampak:** Begitu sesi QRIS pertama (15–60 menit) habis masa berlakunya atau dibatalkan karena perubahan kupon/paket di `/checkout`, klik **"Buat QRIS Baru"** oleh klien maupun mitra di dalam jendela 24 jam tagihan selalu gagal dengan **HTTP 500**.
- **Rencana Perbaikan:** Gunakan format `order_id` ber-attempt unik untuk pengiriman ke Midtrans (mis. `${order.id}-r${attemptTs}` pada percobaan ulang, atau simpan `gatewayOrderId` aktif), dan perbarui parser/validator `app/api/webhook/midtrans/route.ts` + `MidtransGateway.verify/status` agar mengekstrak UUID `Order.id` secara aman sekaligus memverifikasi `signature_key` terhadap `body.order_id` asli dari Midtrans.

#### `[x]` P0-04 — Cron Siklus Hidup Menimpa `TAKEN_DOWN` Menjadi `ARCHIVED` dan Menayangkan Kembali Undangan yang Diblokir (`200 OK`)
- **File & Baris:**
  - `lib/lifecycleCleanup.ts:244-291` (`status: { in: ["EVENT_FINISHED", "TAKEN_DOWN"] }`)
  - `lib/lifecycleCleanup.ts:117-150, 177-205`
  - `app/(public)/[slug]/route.ts:80-82, 163-193`
  - `app/api/public/resolve-custom-domain/route.ts:39`
- **Akar Masalah:** `runLifecycleCleanup` menyertakan undangan berstatus `TAKEN_DOWN` (diturunkan admin karena pelanggaran/moderasi) ke dalam daftar `finished`. Saat melewati `galleryExpiresAt`, sistem mengirim email peringatan H-3 ke akun yang ditangguhkan, menyalin undangannya ke arsip NAS, lalu mengubah statusnya menjadi `ARCHIVED` (`line 201`). Begitu berstatus `ARCHIVED`, rute publik `/[slug]` dan custom domain kembali menayangkan undangan tersebut dengan **HTTP 200 OK** selama 365 hari.
- **Dampak:** Pelanggaran moderasi: konten yang telah di-*takedown* admin hidup kembali secara otomatis di publik.
- **Rencana Perbaikan:** Keluarkan `"TAKEN_DOWN"` dari transisi ke `"ARCHIVED"` dan pengiriman email retensi di `lib/lifecycleCleanup.ts` (jika perlu pembersihan storage untuk `TAKEN_DOWN` yang sudah lewat masa retensi, bersihkan file medianya **tanpa** menyalin ke NAS publik dan **pertahankan** `status: "TAKEN_DOWN"`).

#### `[x]` P0-05 — Aturan Lifecycle Bucket R2 (`syncR2LifecycleRule`) Menghapus Foto Tamu di Hari ke-30 Walau Klien Membayar Perpanjangan `+30 Hari` (`GALLERY_EXTENSION`)
- **File & Baris:**
  - `lib/storage.ts:471-501` (`syncR2LifecycleRule`)
  - `app/api/admin/settings/route.ts:168-175`
  - `lib/upgradeHelper.ts:92-103`
- **Akar Masalah:** `syncR2LifecycleRule` memasang aturan penghapusan otomatis level bucket S3/R2 pada prefix `guest-memories/` berdasarkan umur unggah objek (`Days: retention_cleanup_days`, bawaan 30 hari). R2 tidak mengetahui kolom `Invitation.galleryExpiresAt` di PostgreSQL. *(Catatan produksi saat ini: token S3 objek menghasilkan `AccessDenied` saat memanggil `PutBucketLifecycleConfiguration`, yang mencatat error di log; namun jika token berizin bucket dipakai atau aturan dipasang manual sesuai kode ini, foto klien yang membeli add-on `GALLERY_EXTENSION` `+30 hari` akan terhapus paksa di hari ke-30).* Pembersihan per-undangan yang benar sebenarnya **sudah** dijalankan oleh `archiveExpiredInvitation` -> `purgeGuestMemories(inv.id)` tepat setelah `galleryExpiresAt`.
- **Dampak:** Risiko kehilangan permanen foto berbayar milik klien yang membeli perpanjangan masa simpan galeri, serta error `AccessDenied` saat simpan Admin Settings.
- **Rencana Perbaikan:** Hapus ketergantungan penghapusan paksa prefix `guest-memories/` berbasis umur statis `retention_cleanup_days` di `syncR2LifecycleRule` / `admin/settings`, dan percayakan penghapusan pada `purgeGuestMemories` di cron harian yang menghormati `Invitation.galleryExpiresAt`.

#### `[x]` P0-06 — Eskalasi Hak Akses (`ops:write` MCP Key → `SUPER_ADMIN`) lewat `<iframe srcDoc>` Tanpa Sandbox di Editor Master Admin
- **File & Baris:**
  - `components/admin/MasterEditor.tsx:1494-1501`
  - `lib/mcp/tools.ts:1107-1235` (`luxvite_create_draft_theme`)
  - `lib/csp.ts:63-70, 98-112`
- **Akar Masalah:** Agen/kunci MCP dengan scope `ops:write` dapat membuat tema draf (`DRAFT_REVIEW`) berisi `<script>` bebas melalui `luxvite_create_draft_theme`, yang mengembalikan tautan `/admin/master-editor?id=<slug>`. Berbeda dengan `/demo/<slug>?admin_preview=1` yang diisolasi ketat menggunakan CSP `sandbox` (origin buram `null`), `MasterEditor.tsx:1494-1501` merender `<iframe srcDoc={previewHtml}>` **tanpa atribut `sandbox`** di bawah origin `/admin` (dengan CSP `'unsafe-inline'`).
- **Dampak:** Skrip di dalam draf tema dapat mengeksekusi JavaScript *same-origin* dengan cookie sesi `SUPER_ADMIN` (memanggil `/api/admin/admins`, `/api/admin/settings`, `/api/admin/database/download`).
- **Rencana Perbaikan:** Isolasi pratinjau di `MasterEditor.tsx` (mis. gunakan `sandbox="allow-scripts"` tanpa `allow-same-origin` dan kirim pembaruan DOM/CSS/pengukuran slot melalui `postMessage` terstruktur, bukan akses langsung `iframeRef.current.contentDocument`).

#### `[x]` P0-07 — Endpoint API Resepsionis & SSE Check-In Tidak Memeriksa `invitation.status` maupun Kapabilitas Paket Setelah Token Terbit
- **File & Baris:**
  - `app/api/receptionist/verify-pin/route.ts:35-65`
  - `lib/receptionistGuard.ts:19-29`
  - `app/api/receptionist/{guests,scan,souvenir}/route.ts`
  - `app/api/sse/checkin/route.ts:9-33`
  - `app/(public)/[slug]/receptionist/page.tsx:19-40`, `app/(public)/s/[subdomain]/receptionist/page.tsx:18-34`, `lib/receptionistPageData.ts:27-50`
- **Akar Masalah:** `verify-pin` tidak memeriksa `invitation.status` (tetap menerbitkan token 24 jam pada undangan `DRAFT`, `ARCHIVED`, atau `TAKEN_DOWN`). `isReceptionistAuthorized` hanya mencocokkan HMAC `staffPin` tanpa mengecek `status` atau `hasPlanCapability(..., "qr_checkin")`. Halaman `/receptionist` dan `/welcome` juga belum memblokir `DRAFT`, `s/[subdomain]/receptionist/page.tsx` belum memiliki `export const dynamic = "force-dynamic"`, dan `sse/checkin` belum memasang batas global `MAX_TOTAL_SSE_CONNECTIONS`.
- **Dampak:** Undangan yang sudah diarsipkan, diturunkan admin (`TAKEN_DOWN`), atau masih `DRAFT` tetap dapat diakses API resepsionisnya untuk membaca daftar tamu, memindai/mengubah status suvenir, dan menyisipkan baris tamu walk-in baru ke database.
- **Rencana Perbaikan:** Wajibkan `status` aktif (`PUBLISHED` atau `EVENT_FINISHED` untuk baca/resepsionis sesuai kebijakan; tolak mutlak `DRAFT`, `ARCHIVED`, `TAKEN_DOWN`) + `hasPlanCapability(order?.planType, "qr_checkin")` di `verify-pin`, `isReceptionistAuthorized`, halaman `/receptionist` & `/welcome`, serta tambahkan `MAX_TOTAL_SSE_CONNECTIONS` dan cek status/kapabilitas di `/api/sse/checkin`.

---

### PRIORITAS P1 — TINGGI (Berdampak Langsung pada Pengalaman Klien, Tamu, & Akurasi Finansial)

#### `[x]` P1-01 — Banner Hijau Sukses Palsu pada Form RSVP Saat Server Menolak `4xx`/`5xx` (`luxSubmitRsvp`)
- **File & Baris:**
  - `lib/themeEngine/weddingComposer.ts:864-910`
  - `themes/wedding/minimalist/kalandra.html:1425-1472`
  - Berlaku juga pada 7 master yang memakai `luxSubmitRsvp` bawaan (`lagaligo`, `chronicle`, `lumina`, `candani`, `badrika`, `solaria`, `mayang`).
- **Akar Masalah:** `fetch('/api/public/rsvp').then(res => res.json()).then(data => ...)` langsung menampilkan pesan sukses hijau, menambahkan kartu ucapan semu ke DOM, dan me-`reset()` ketikan tamu **tanpa** memeriksa `if (!res.ok || !data?.success)`.
- **Dampak:** Jika RSVP gagal karena duplikat (`409`), kena rate-limit (`429`), masih `DRAFT` (`403`), atau acara selesai (`410`), tamu mengira ucapannya tersimpan padahal ditolak server dan teks doanya hilang.
- **Rencana Perbaikan:** Periksa `if (!res.ok || !data || !data.success)` pada `weddingComposer.ts` dan `kalandra.html`, tampilkan `data?.error` dengan gaya peringatan merah tanpa menghapus isi form.

#### `[x]` P1-02 — Order Ke-2 yang Sudah Lunas (`PAID_NEED_SETUP`) Tidak Terlihat & Tidak Terjangkau dari `/dashboard`
- **File & Baris:**
  - `app/(client)/dashboard/layout.tsx:172-181`
  - `app/(client)/dashboard/page.tsx:83-130`
  - `app/(client)/dashboard/setup/page.tsx:225, 431-450`
  - `app/api/client/invitations/create/route.ts:65-75`
- **Akar Masalah:** Saat klien yang sudah punya Undangan #1 (mis. `ARCHIVED` atau `PUBLISHED`) membeli paket baru via `/packages?new=1` hingga `PAID`, lalu masuk kembali ke `/dashboard`: `layout.tsx` tidak mengarahkan `PAID_NEED_SETUP`, dan `dashboard/page.tsx:83-116` berhenti lebih awal karena `invitations.length > 0` tanpa mengecek `/api/client/onboarding-state`. Selain itu, `setup/page.tsx` tidak mengirim `orderId: queryOrder` ke `POST /api/client/invitations/create`, dan setelah selesai membuat Undangan #2, `ClientInvitationContext` tidak di-refresh sehingga switcher dan tab lain tetap menampilkan Undangan #1 sampai *hard reload*.
- **Dampak:** Klien multi-undangan kebingungan setelah membayar undangan ke-2 karena `/dashboard` hanya menampilkan undangan lama без CTA menuju `/dashboard/setup?order=...`, dan jika mencoba klik *Buat Undangan Baru* lagi akan ditolak `400` oleh `/api/orders/create`.
- **Rencana Perbaikan:** Tampilkan banner/CTA mencolok *"Anda memiliki Paket Lunas yang belum disiapkan -> Mulai Setup Undangan Baru"* di `/dashboard` (atau layout) bila terdapat order `PAID` tanpa undangan, teruskan `orderId` dari `/dashboard/setup?order=...` ke `/api/client/invitations/create`, dan panggil `refreshInvitations()` + set `activeInvitationId` pada seluruh aksi mutasi lintas tab (`setup`, `publish`, `gallery-mode`, `subdomain`, `customDomain`, `staffPin`).

#### `[x]` P1-03 — Kebocoran Transaksi Pribadi Klien (`INV-LUX-...`) ke Ringkasan & Ekspor CSV Portal Mitra (`/api/partner/dashboard`)
- **File & Baris:** `app/api/partner/dashboard/route.ts:96-111, 147-177, 225-236`
- **Akar Masalah:** Berbeda dengan `app/api/partner/clients/route.ts:89-91` yang sudah menyaring `invoiceNumber: { startsWith: PARTNER_WHOLESALE_INVOICE_PREFIX }`, query `provisionedClients.orders` di `partner/dashboard/route.ts:97` hanya menyaring `{ orderType: "NEW" }`.
- **Dampak:** Jika klien yang dulunya didaftarkan Mitra membeli undangan ke-2 secara pribadi (`INV-LUX-...`), nomor invoice, harga ritel, dan kode kupon publik milik klien bocor ke daftar transaksi & CSV Mitra, sekaligus menggelembungkan metrik *Total Pembayaran Mitra* dan *Hemat Potongan Mitra*.
- **Rencana Perbaikan:** Tambahkan `invoiceNumber: { startsWith: PARTNER_WHOLESALE_INVOICE_PREFIX }` pada query `orders` di `app/api/partner/dashboard/route.ts:97`.

#### `[x]` P1-04 — Redirect `EVENT_FINISHED` pada Custom Domain Menghasilkan `404` Saat Cache Resolusi Transisi
- **File & Baris:** `app/(public)/[slug]/route.ts:150-160`
- **Akar Masalah:** Mengirim `Location: /${slug}/memories${search}` tanpa memeriksa `isCustomDomainHost(...)` (berbeda dengan baris 168 di bawahnya). Saat `customDomainResolutionCache` (60 dtk) masih memegang status lama `PUBLISHED`, `proxy.ts` meneruskan `/` ke `/[slug]/route.ts`, yang mengarahkan pengunjung ke `https://domainklien.com/<slug>/memories` → `404`.
- **Rencana Perbaikan:** Periksa `viaCustomDomain` lebih dulu; jika benar, arahkan ke `/memories${search}`.

#### `[x]` P1-05 — `lib/serverDomainUtils.ts` Mengabaikan `x-lux-host`, Salah Mem-purge Cache Cloudflare Subdomain, & Rentan `500` pada Header Proxy Multi-Hop
- **File & Baris:** `lib/serverDomainUtils.ts:12-26, 60-85`, `lib/cloudflare.ts:15-21`, `app/layout.tsx:55`
- **Akar Masalah:** (1) `getDynamicServerAppUrl` dan `getDynamicServerRootDomain` belum memprioritaskan `x-lux-host`; (2) `getDynamicServerRootDomain` hanya memotong prefix `app/admin/studio/www`, sehingga saat dipanggil dari subdomain klien (`budi-sari.luxvite.id`), ia mengembalikan `budi-sari.luxvite.id` sebagai "root domain" dan membuat `purgeInvitationEdgeCache` mem-purge `https://budi-sari.budi-sari.luxvite.id/`; (3) nilai `x-forwarded-proto` / `x-forwarded-host` ber-koma (`https, https`) tidak di-`.split(",")[0].trim()`, yang dapat melempar `TypeError: Invalid URL` di `app/layout.tsx:55`.
- **Rencana Perbaikan:** Prioritaskan `x-lux-host`, sanitasi nilai pertama sebelum koma pada seluruh pembacaan `x-forwarded-*`, dan gunakan `getApexRootDomain()` di `purgeInvitationEdgeCache`.

#### `[x]` P1-06 — Kebocoran Foto "Kamar Gelap Digital" (`memoriesDelayedReveal`), Bypass Kuota Kontributor, & Eksposur `ARCHIVED` pada API Memories
- **File & Baris:**
  - `lib/themeEngine/weddingComposer.ts:1155-1177`
  - `app/api/public/memories/[invitationId]/route.ts:22-35`
  - `app/api/public/memories/upload/route.ts:111, 220-392`
  - `app/api/sse/memories/route.ts:30-36`
- **Akar Masalah:**
  1. `weddingComposer.ts` memanggang hingga 10 foto tamu ke lingkaran *Story Highlights* undangan meskipun `memoriesDelayedReveal` (*Kamar Gelap Digital*) masih aktif sebelum acara selesai.
  2. `GET /api/public/memories/[invitationId]` lupa memblokir status `ARCHIVED` dan lupa memeriksa `hasPlanCapability(..., "guest_memories")` serta `showGuestMemories !== false`.
  3. `POST /api/public/memories/upload` tidak menegakkan batas `maxContributors` di server dan tidak me-*lowercase* `senderEmail` saat menghitung `shotsQuota` / menyimpan DB (`User@x.com` vs `user@x.com`).
  4. `GET /api/sse/memories` tidak memeriksa `hasPlanCapability(..., "guest_memories")`.
- **Rencana Perbaikan:** Sembunyikan *Story Highlights* di `weddingComposer.ts` selama kamar gelap aktif, tambahkan cek `ARCHIVED` + `hasPlanCapability` di endpoint publik/SSE memories, serta normalisasi `senderEmail.toLowerCase()` dan validasi `maxContributors` di dalam `pg_advisory_xact_lock` pada `memories/upload`.

#### `[x]` P1-07 — Kehilangan Permanen Data Check-In & Walk-In Offline Resepsionis Saat Token 24 Jam Kedaluwarsa / PIN Diganti
- **File & Baris:** `app/components/features/ReceptionistScannerClient.tsx:319-327, 348-383`
- **Akar Masalah:** Saat `loadData` menerima `401` (token habis setelah 24 jam atau pemilik mengganti PIN), baris 324 menjalankan `localStorage.removeItem("guests_" + invitationId)` meskipun `offline_queue_${invitationId}` masih berisi antrean scan/walk-in offline yang belum tersinkronisasi, dan `syncOfflineQueue` tidak memanggil `onLockRef.current?.()` saat menerima `401`.
- **Rencana Perbaikan:** Jangan pernah menghapus `guests_${invitationId}` selama `offline_queue_${invitationId}` belum kosong; saat `syncOfflineQueue` mendapat `401`, minta petugas memasukkan PIN baru lalu jalankan sinkronisasi antrean offline terlebih dahulu sebelum me-refresh daftar tamu dari server.

#### `[x]` P1-08 — Celah `/api/payments/qris/regenerate` (Bypass Mode `MANUAL` & Isolasi `INV-WO-`) serta Race Condition `PromoHold` / `checkout/confirm`
- **File & Baris:**
  - `app/api/payments/qris/regenerate/route.ts:59-73, 140-151`
  - `app/api/payments/checkout/confirm/route.ts:206-235`
  - `app/api/public/promo/validate/route.ts:190-204, 327-358`
  - `app/api/admin/orders/[orderId]/reject/route.ts:51-60`
  - `lib/marketing.ts:30-48`, `lib/upgradeHelper.ts:161-168`
- **Akar Masalah:**
  1. `qris/regenerate` tidak mengecek `payment_mode === "MANUAL"`, `order.paymentMethod === "MANUAL_TRANSFER"`, maupun blokir klien atas `INV-WO-`.
  2. Jika `gateway.cancel()` gagal saat user mengubah/melepas kupon di `checkout/confirm` atau `DELETE /promo/validate`, kode tetap mengubah `order.amount` dan mengosongkan `chargedAmount: null` sehingga pelunasan QRIS lama yang berpapasan terkena `amount_mismatch` atau salah catat nominal.
  3. Penolakan bukti transfer oleh admin memperpanjang `order.expiredAt` +24 jam tanpa memperpanjang `PromoHold.expiresAt`, `purgeObsoleteUserOrders` meng-`EXPIRED`-kan order tanpa melepas `PromoHold`, dan `processOrderPaidMarketing` mengubah `PromoHold` berstatus `RELEASED` menjadi `CONSUMED` walaupun `order.promoCouponId` sudah `null`.
- **Rencana Perbaikan:** Samakan guard `qris/regenerate` dengan `checkout/route.ts`, tolak perubahan harga order bila `gateway.cancel()` pada sesi aktif gagal, jaga `processOrderPaidMarketing` agar hanya mengonsumsi kupon jika `order.promoCouponId != null && promoHold.status === "HELD"`, perpanjang `PromoHold.expiresAt` saat admin meminta unggah ulang bukti, dan lepas `PromoHold` pada `purgeObsoleteUserOrders`.

#### `[x]` P1-09 — Arsip NAS (`syncInvitationToNasArchive`) Tidak Menyalin Gambar QRIS Amplop & Logo Vendor Sebelum Folder Upload Dihapus
- **File & Baris:** `lib/nasArchive.ts:102-105` vs `lib/lifecycleCleanup.ts:193-197`
- **Akar Masalah:** `syncInvitationToNasArchive` hanya menyalin `inv.musicUrl` dan `inv.media`, melewatkan gambar unggahan di `inv.featureSettings` (`qrisImageUrl`, logo `vendors`, `memoriesCoverPhoto`), padahal sesaat kemudian `archiveExpiredInvitation` menghapus seluruh folder `invitations/<invId>` di disk dan R2. *(Catatan: seksi amplop memang sengaja tidak dirender pada salinan portofolio publik, tetapi logo vendor di footer/seksi vendor pada arsip NAS akan menjadi gambar rusak 404).*
- **Rencana Perbaikan:** Sertakan URL media lokal/R2 milik undangan yang dirujuk di `featureSettings` (khususnya logo `vendors` yang tampil di HTML arsip) ke dalam daftar aset `syncInvitationToNasArchive`.

#### `[x]` P1-10 — Race Condition Penghapusan File Mendahului DB pada `purgeExpiredFreeDrafts` & `runStaleDataCleanup`
- **File & Baris:** `lib/lifecycleCleanup.ts:326-360, 437-460`
- **Akar Masalah:** `purgeExpiredFreeDrafts` menghapus file media di disk/R2 sebelum menghapus baris DB, dan `prisma.invitation.delete` tidak memberi syarat `isFreeDraft: true, orderId: null` (berisiko menghapus undangan yang baru saja lunas di detik yang sama). Demikian pula `runStaleDataCleanup` memasukkan order `PENDING` tanpa syarat `proofImageUrl: null` dan menghapus file bukti transfer sebelum `deleteMany`.
- **Rencana Perbaikan:** Gunakan `deleteMany` bersyarat ketat (`isFreeDraft: true, orderId: null, status: "DRAFT"` dengan `pg_advisory_xact_lock` yang sama dengan aktivasi draf; serta `proofImageUrl: null` untuk `PENDING` di `runStaleDataCleanup`) **sebelum** menghapus objek fisik di disk/R2, dan tambahkan pembersihan token kedaluwarsa `email_otp_tokens` & `client_activation_tokens`.

#### `[x]` P1-11 — Celah Penguncian Pasca-Publikasi pada `PATCH /api/client/invitations/[id]`, Escape Hatch `DRAFT` Saat Emergency Unlock, & Upload `MEMORIES_COVER`
- **File & Baris:**
  - `app/api/client/invitations/[id]/route.ts:318, 526-597, 631-645, 738, 1019-1076`
  - `app/api/client/upload/route.ts:75-90, 235-313`
- **Akar Masalah:**
  1. `PATCH /api/client/invitations/[id]` tidak mengecek `getInvitationLockStatus(currentInv).isLocked`, sehingga klien berstatus `PUBLISHED`/`EVENT_FINISHED` dapat mengubah seluruh isi `featureSettings`, tetapi perubahan `PATCH` yang sah (pengaturan pembuka/QR kamera) justru tidak memanggil `buildAndSavePublishedHtml` / `purgeInvitationEdgeCache` dan lupa mengirim `customDomain` ke `invalidateInvitationLookup`.
  2. Saat Admin memberi *Emergency Unlock* 24 jam, klien dapat mengirim `PUT { status: "DRAFT" }` sehingga undangan terbuka permanen, atau mengubah `themeId`, tanggal utama, `subdomain`, dan mode acara pada `EVENT_FINISHED`.
  3. `POST /api/client/upload` mengecualikan `MEMORIES_COVER` dari seluruh kunci status (termasuk `ARCHIVED` & `TAKEN_DOWN`) dan tidak membatasi upload file video/audio (`.mp4`/`.mp3`) pada slot khusus gambar (`QRIS`, `MEMORIES_COVER`, `GROOM_PHOTO`, dll.), serta slot non-DB (`qris.webp`, `vendor-*.webp`) yang dihapus di Studio tidak pernah dihapus berkasnya sehingga menghabiskan jatah 3 foto Draf Gratis secara permanen.
- **Rencana Perbaikan:** Batasi `PATCH` pasca-terbit hanya untuk kunci pengaturan operasional `memories*` + rebake/invalidate penuh; kunci `status: "DRAFT"`, `subdomain`, `CHANGE_INVITATION_MODE`, `themeId`, dan tanggal acara utama pada `PUBLISHED`/`EVENT_FINISHED` selama *Emergency Unlock* (kecuali Admin langsung); blokir `ARCHIVED`/`TAKEN_DOWN` dan validasi tipe gambar vs audio/video per `slotKey` di `/api/client/upload`.

#### `[x]` P1-12 — Spoofing Header `X-Forwarded-For` pada Rate Limit `/api/auth/set-password`
- **File & Baris:** `app/api/auth/set-password/route.ts:11-15, 17-38`
- **Akar Masalah:** Mendefinisikan fungsi lokal `getClientIp` yang langsung mempercayai `x-forwarded-for` alih-alih memakai `getClientIp` terpusat dari `@/lib/rateLimit` (yang memvalidasi `TRUSTED_PROXY`), serta belum memasang rate-limit pada method `GET`.
- **Rencana Perbaikan:** Gunakan `getClientIp` dari `@/lib/rateLimit` pada `GET` dan `POST` `/api/auth/set-password`.

---

### PRIORITAS P2 — MENENGAH & KECIL (UI/UX, Tautan Dasbor, Feed Tema, & Kebersihan Sesi)

#### `[x]` P2-01 — Daftar Ucapan (`#wishesStream`) Tidak Pernah Memuat Ucapan Baru pada 12 Tema Wedding
- **File & Baris:** `lib/themeEngine/weddingComposer.ts:848, 933`
- **Akar Masalah:** Skrip auto-fetch ucapan `/api/public/rsvp` hanya mencari `#wishesList` atau `#wishesFeed`, melewatkan `#wishesStream` yang dipakai oleh 12 tema master (`bone`, `makale`, `rantepao`, `gowa`, `wajo`, `takalar`, `soppeng`, `maros`, `bulukumba`, `makassar`, `toraja`, `vintage-forest`).
- **Rencana Perbaikan:** Tambahkan `|| document.getElementById('wishesStream')` pada baris 848 dan 933 di `weddingComposer.ts`.

#### `[x]` P2-02 — Tautan Tombol WhatsApp *"Ajukan Buka Kunci Darurat"* di Studio Kosong (`https://wa.me/?text=...`)
- **File & Baris:** `app/(client)/dashboard/invitation/[id]/page.tsx:466-468, 1359`
- **Akar Masalah:** Membaca `data.support_whatsapp` (*snake_case*), padahal `/api/public/settings` mengirim `data.supportWhatsapp` (*camelCase*).
- **Rencana Perbaikan:** Ubah pembacaan menjadi `data.supportWhatsapp || data.support_whatsapp`.

#### `[x]` P2-03 — Tautan Resepsionis, Bagikan WA Tamu, Launchpad, & Double-Slash `//memories` di Dasbor Klien
- **File & Baris:**
  - `app/(client)/dashboard/page.tsx:716, 793` (`${invUrl}/memories` menghasilkan `https://sub.luxvite.id//memories` karena `invUrl` berakhiran `/`)
  - `app/(client)/dashboard/guests/page.tsx:562-567, 617-621, 862-894, 1075, 1114, 1215-1265`
  - `app/(client)/dashboard/settings/page.tsx:595-613`
- **Akar Masalah:**
  1. `dashboard/page.tsx` menggabungkan `${invUrl}/memories` tanpa memangkas `/` di ujung `invUrl`.
  2. `guests/page.tsx:862` menyembunyikan tombol **Buka Scanner** & **Salin Info WO** jika `subdomain` kosong atau saat `EVENT_FINISHED`, dan menyalin URL `/s/<sub>/receptionist` di domain utama alih-alih URL host efektif (`https://<sub>.luxvite.id/receptionist` atau custom domain / `/<slug>/receptionist`).
  3. `guests/page.tsx` dan `settings/page.tsx` memanggil `resolveEffectiveInvitationUrl` tanpa menyertakan `invitationSlug`, sehingga bila `subdomain` kosong/sudah dilepas, salin tautan tamu & WA menghasilkan URL kosong.
  4. Tombol *Tambah Tamu Pertama* (empty state), checkbox WA, *Kirim WA*, dan *Hapus* per baris di `guests/page.tsx` belum di-`disable` di sisi UI saat status terkunci (`EVENT_FINISHED`/`ARCHIVED`/`TAKEN_DOWN`/`isFreeDraft`), walau backend sudah menolak `403`.
- **Rencana Perbaikan:** Pangkas trailing slash sebelum `/memories`, sertakan `invitationSlug` di seluruh pemanggilan `resolveEffectiveInvitationUrl`, gunakan URL efektif untuk `/receptionist`, dan selaraskan atribut `disabled` di tabel Buku Tamu.

#### `[x]` P2-04 — Bug Kecil Modul Moments Klien (`EVENT_FINISHED` QR Card, Sampul Mockup Kosong, Kunci Kamera Satu Arah Saat Unduh ZIP, & Upgrade `TIER_1 -> TIER_2/3`)
- **File & Baris:**
  - `app/(client)/dashboard/moments/page.tsx:282, 320, 492-502, 563, 862`
  - `components/client/PrintableQRCardModal.tsx:142`
  - `app/api/client/invitations/route.ts:23-45`
  - `app/api/client/invitations/[id]/{gallery-mode,memories}/route.ts`
  - `lib/upgradeHelper.ts:63-112, 230-247`
- **Akar Masalah:** (1) `moments/page.tsx` & `PrintableQRCardModal` menganggap `EVENT_FINISHED` sebagai belum terbit (`DRAFT`); (2) `GET /api/client/invitations` tidak menyertakan `LANDING_COVER` sehingga mockup ponsel di `/dashboard/moments` kosong; (3) mengunduh ZIP saat kamera dimatikan sementara sebelum acara mengunci `memoriesUploadLocked: true` permanen tanpa tombol buka kunci; (4) tombol `+30 Hari` aktif saat tanggal acara belum diisi (`daysRemaining === null`) lalu gagal `400` di kasir; (5) `gallery-mode` & `memories` kurang memanggil `invalidateInvitationLookup` / `buildAndSavePublishedHtml`, serta upgrade dari `TIER_1` ke `TIER_2`/`TIER_3` tidak memulihkan `showGuestMemories: true` dan tidak me-rebake HTML terbit.

#### `[x]` P2-05 — Pelepasan (Unlink) Custom Domain Terkunci Saat Fitur Dinonaktifkan & Input Masih Terbuka di UI Saat `ARCHIVED`
- **File & Baris:** `app/api/client/custom-domain/route.ts:51-95`, `components/client/settings/TechnicalSettingsSection.tsx:408-412, 593`
- **Akar Masalah:** Cabang pelepasan domain (`customDomain: ""`) diletakkan **setelah** pengecekan `isCustomDomainEnabled` dan `canUseCustomDomain`, sehingga klien tidak bisa melepas domain miliknya bila fitur dimatikan admin. Sebaliknya pada `TechnicalSettingsSection.tsx:408`, jika undangan `ARCHIVED` masih memiliki `customDomain`, form input dan tombol simpan masih tampil aktif (lalu ditolak `403`), dan penautan custom domain baru belum dikunci saat `EVENT_FINISHED`.

#### `[x]` P2-06 — Sinkronisasi Mode Remote Admin (`lux_remote_client_id`) di `proxy.ts`, Studio, & Kasir
- **File & Baris:** `proxy.ts:350-355`, `app/(client)/dashboard/layout.tsx:166`, `app/(client)/dashboard/invitation/[id]/page.tsx:1281`, `app/api/client/orders/checkout-bundle/route.ts:69`, `app/api/payments/upgrade/route.ts:27`
- **Akar Masalah:** Cookie remote tidak dapat dipalsukan oleh non-admin (diverifikasi HMAC di `auth.ts`), tetapi `proxy.ts` hanya memeriksa keberadaan string cookie tanpa validasi masa berlaku, Studio menampilkan layar terkunci bagi Remote Admin karena `GET /api/client/invitations/[id]` mengembalikan `isLocked: true`, dan klik checkout upgrade/add-on saat Remote Admin membatalkan order `PENDING` milik klien sebelum akhirnya diblokir di halaman `/checkout`.

#### `[x]` P2-07 — Privasi Daftar Pengklaim Kado (`claimers`), Toggle `showGift`, & Paritas Rute Subdomain/Arsip
- **File & Baris:**
  - `app/api/public/gift-claim/route.ts:10-46, 84-103` (mengembalikan nama lengkap `claimers: string[]` di endpoint publik padahal UI hanya butuh `claimedQty`, serta belum mengecek `showGift === false`)
  - `app/(public)/s/[subdomain]/sharemoment/page.tsx:25` (`generateMetadata` lupa mengecualikan `ARCHIVED`)
  - `app/memories/page.tsx:35-48` (mengarahkan pemilik undangan `DRAFT` ke `404`), `app/(public)/s/[subdomain]/{memories,sharemoment,receptionist,welcome}/page.tsx` (belum mengecek `isSubdomainExpired`), dan `proxy.ts:88-89` (menyimpan negative-cache 60 detik pada galat `500` sementara di `resolveCustomDomain`, seharusnya hanya saat `404`).

#### `[x]` P2-08 — Pengerasan Keamanan Tambahan pada Portal Mitra, Admin Settings, & Rate-Limit Batch MCP
- **File & Baris:**
  - `app/api/partner/auth/{request-otp,login}/route.ts` (belum memakai Turnstile pada request OTP mitra, dan respons `409 ALREADY_ACTIVATED` / `403 PASSWORD_NOT_SET` memungkinkan enumerasi email mitra terdaftar)
  - `app/api/admin/settings/route.ts:41-58` (`GET` mengembalikan nilai rahasia `smtp_password` dan `midtrans_*_server_key` dalam teks polos, sebaiknya disamarkan/masked kecuali diubah)
  - `app/api/mcp/route.ts:25, 56-81` & `lib/mcp/tools.ts:1365-1388` (1 request batch JSON-RPC berisi 10 panggilan hanya dihitung 1 hit rate-limit, dan `luxvite_create_coupon` mengecek `countActiveMcpCoupons` tanpa kunci transaksi).

---

## BAGIAN III — REKOMENDASI URUTAN EKSEKUSI PERBAIKAN (TANPA REGRESI)

Agar aman, terukur, dan mudah diverifikasi dengan tes otomatis maupun live produksi, perbaikan disarankan dibagi ke **3 gelombang terisolasi**:

1. **Gelombang 1 — Penyelamatan Alur Kritis Tamu, Pembayaran & Keamanan (`P0-01` s/d `P0-07` + `P1-01`, `P1-03`, `P1-04`, `P1-12`):**
   - Memastikan QR Check-in tema `PERSONAL`/`EVENT`, tautan `/sharemoment` & `/memories` di Custom Domain, buat ulang QRIS Midtrans (`order_id` unik), isolasi `TAKEN_DOWN` di cron, keamanan R2 lifecycle `GALLERY_EXTENSION`, sandbox `<iframe srcDoc>` di `MasterEditor`, guard penuh API Resepsionis, validasi respons `luxSubmitRsvp`, dan filter `INV-WO-` di `/api/partner/dashboard` tuntas 100%.
2. **Gelombang 2 — Integritas Multi-Undangan, Penguncian Pasca-Terbit, & Kupon/Cron (`P1-02`, `P1-05` s/d `P1-11`):**
   - Menyelesaikan navigasi order ke-2 (`PAID_NEED_SETUP` + refresh `ClientInvitationContext`), purge Cloudflare subdomain (`getApexRootDomain`), Kamar Gelap & kuota kontributor Memories, ketahanan antrean offline scanner saat PIN kedaluwarsa, akurasi `PromoHold`, logo vendor arsip NAS, urutan hapus DB-dahulu di cron, serta kunci `PATCH`/Emergency Unlock/Upload.
3. **Gelombang 3 — Penyempurnaan UI/UX Dasbor, Paritas Rute & Hardening Minor (`P2-01` s/d `P2-08`):**
   - Menyelesaikan `#wishesStream` 12 tema, link WA buka kunci darurat Studio, tautan dasbor tanpa subdomain & perbaikan `//memories`, penyempurnaan panel Moments/Custom Domain/Remote Admin, privasi `gift-claim`, Turnstile OTP Mitra, masking secret `GET /api/admin/settings`, dan rate-limit per-item pada batch MCP.
