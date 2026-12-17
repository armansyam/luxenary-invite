# DOKUMENTASI RESMI: PANDUAN REFERENSI API (API REFERENCE)
**Luxenary Invite Platform — Katalog Lengkap REST Endpoints, SSE Stream, & Webhooks**

Dokumen ini memuat katalog **151 route handlers** (`app/api/**/route.ts`) yang tersedia di platform Luxenary Invite v1.1.0, dikelompokkan berdasarkan domain otorisasi dan fungsionalitas. 137 rute memakai pelacakan error terpusat (`routeError` / `forwardException`); 14 sisanya (SSE, health, NextAuth, dan utilitas) menangani galatnya sendiri.

---

## 1. Standar Format & Respons Global

### A. Headers Permintaan Standar
- `Content-Type: application/json` (Kecuali endpoint upload file yang menggunakan `multipart/form-data`).
- `Authorization: Bearer <TOKEN>` (Untuk endpoint cron job dan server-to-server).
- Cookie Sesi NextAuth (Otomatis disertakan pada peramban web klien dan admin).

### B. Format Respons Sukses
```json
{
  "success": true,
  "data": { ... },
  "message": "Operasi berhasil diselesaikan."
}
```

### C. Format Respons Error
```json
{
  "error": "Pesan deskripsi kegagalan validasi atau error sistem."
}
```

---

## 1B. API Autentikasi & OTP (`/api/auth/*`)

Autentikasi klien 100% berbasis **Email + Kata Sandi + OTP 6-digit SMTP** (Google OAuth & `lib/auth.ts` telah dihapus permanen):

| Metode | Endpoint | Deskripsi & Kegunaan |
|:---:|---|---|
| `GET`/`POST` | `/api/auth/[...nextauth]` | Handler NextAuth v5 (`Credentials` tunggal untuk klien `CLIENT_PASSWORD` dan admin `/admin/login`). `/api/auth/providers` hanya mengembalikan `credentials`. |
| `POST` | `/api/auth/otp/request` | Mengirim kode OTP 6 digit ke email via SMTP (`purpose: "CLIENT_REGISTER" \| "CLIENT_RESET_PASSWORD"`). Menolak 409 jika email sudah terdaftar pada `CLIENT_REGISTER`; respons netral anti-enumeration pada `CLIENT_RESET_PASSWORD`. |
| `POST` | `/api/auth/register` | Memverifikasi OTP `CLIENT_REGISTER`, membuat akun `User` (`email` lowercase, `passwordHash` `bcrypt` cost 12, `role: "CLIENT"`), lalu siap masuk. |
| `POST` | `/api/auth/reset-password` | Memverifikasi OTP `CLIENT_RESET_PASSWORD` dan memperbarui `passwordHash` (termasuk akun eksisting yang belum memiliki kata sandi). |

---

## 2. API Publik (Tanpa Autentikasi Klien)

Endpoint berikut dapat diakses oleh publik (tamu undangan, browser pengunjung, dan Caddy server):

| Metode | Endpoint | Deskripsi & Kegunaan |
|:---:|---|---|
| `GET` | `/api/public/settings` | Mengambil data pengaturan publik platform (nama platform, logo, WhatsApp CS, limit upload, `packages`, serta parameter Free Draft dinamis `retentionFreeDraftDays` & `freeDraftMaxPhotos`). `waTemplateMessage` kosong bila admin belum mengisi template WA; klien lalu memakai preset per mode acara. |
| `GET` | `/api/public/themes` | Mengambil katalog tema aktif (81 tema master) untuk galeri landing page & `/demo` (tiap item memuat `desc`, `tagline`, `subEvent`, `defaultMusicUrl`). Mendukung query parameter `?eventType=WEDDING\|PERSONAL\|EVENT` (cached via Cloudflare `s-maxage=86400`, `max-age=60`). |
| `GET` | `/api/public/music` | Mengambil daftar pustaka musik latar (*audio presets*) resmi. |
| `GET` | `/api/public/qr` | Membuat QR SVG di server sendiri. Parameter `data` (wajib, maksimal 600 karakter, UTF-8), `size` (80-400, bawaan 160), dan `mark` (opsional, maksimal 2 huruf/angka; digambar dalam lingkaran putih di tengah QR dengan koreksi level H). Rate limit 120 per menit per IP (HTTP 429). Respons di-cache 1 hari. |
| `POST` | `/api/public/rsvp` | Mengirim konfirmasi kehadiran tamu. Rate limit 10 per menit per IP dan 200 per menit per undangan (HTTP 429). `status` dinormalkan ke `hadir`/`tidak`/`ragu` (nilai lain: 400); `guestName` maksimal 100 dan `message` maksimal 1000 karakter (lebih: 400). Respons pertama menetapkan cookie `lux_rsvp_*` (`httpOnly`); mengirim ulang dengan nama yang sama hanya memperbarui RSVP bila cookie itu ikut terkirim, selain itu 409. |
| `GET` | `/api/public/resolve-custom-domain` | Verifikasi kepemilikan domain untuk Caddy On-Demand TLS & request proxy Next.js 16 (`proxy.ts`). |
| `POST` | `/api/public/memories/upload` | Mengunggah foto kenangan candid dari tamu hari-H (murni foto: JPEG/PNG/WebP/GIF). |
| `POST` | `/api/public/memories/message` | Pesan doa tamu kamera setelah selesai memotret (`{ invitationId, senderEmail: "gst_...", message }`). Satu pesan per perangkat (upsert, pesan kosong menghapus); hanya perangkat yang sudah mengunggah foto (403 bila belum); nama diambil dari foto; 1–1000 karakter; 5/menit per perangkat, 300/menit per undangan; undangan harus `PUBLISHED`/`EVENT_FINISHED` dengan Galeri Kenangan aktif. Diterima juga setelah sesi kamera tutup. |
| `GET` | `/api/public/memories/{invitationId}` | Mengambil feed foto kenangan tamu untuk galeri publik. |
| `GET` | `/api/sse/memories` | *Server-Sent Events* stream untuk notifikasi real-time momen baru di galeri kenangan tamu. |
| `GET` | `/api/public/version` | Mengambil versi sistem rilis aktif platform. |
| `GET` | `/api/health` | Health check untuk Caddy, Kubernetes, dan Uptime probes. Publik: `{status, timestamp}` (200/503). Dengan `Authorization: Bearer $CRON_SECRET`: ditambah status DB, latensi, memori, cache, dan lingkungan. |
| `POST` | `/api/security/csp-report` | Penerima laporan `Content-Security-Policy-Report-Only` (maks 8 KB, 30/menit/IP); 204 bila valid, 400 JSON rusak, 413 terlalu besar. |
| `POST` | `/api/public/promo/validate` | Validasi kode promo secara real-time di kasir, pengecekan kuota, masa berlaku, dan kalkulasi diskon. Hanya untuk order pendaftaran paket baru (`orderType = NEW`); order upgrade dan add-on ditolak 400. `DELETE ?orderId=` hanya untuk pemilik order atau admin (403 selain itu). |

---

## 3. API Portal Meja Resepsionis (`/api/receptionist/*`)

Khusus untuk operasional panitia penerima tamu di meja pintu masuk venue:

| Metode | Endpoint | Deskripsi & Kegunaan |
|:---:|---|---|
| `POST` | `/api/receptionist/verify-pin` | Verifikasi 4-digit Staff PIN panitia untuk membuka akses scanner check-in. |
| `GET` | `/api/receptionist/guests` | Mengambil daftar seluruh tamu undangan beserta kategori, `guestQuota`, `tableNumber`, `qrToken`, dan penanda check-in (`isTokenRedeemed`). Butuh sesi resepsionis (401), 60 permintaan per menit per IP (429), tanpa cache. |
| `POST` | `/api/receptionist/scan` | Check-in tamu via QR `LUX\|<id undangan>\|<nama>` atau `qrToken` lama. QR acara lain ditolak (400), QR sudah check-in ditolak (400 `alreadyRedeemed`), nama yang tidak terdaftar dibuat sebagai tamu `UMUM`. Butuh sesi resepsionis (401), rate limit sadar Wi-Fi gedung **300 permintaan per menit per IP dan 300 per menit per undangan** (429). |

---

## 4. API Sisi Klien / Pengguna (`/api/client/*`)

Memerlukan sesi aktif klien (`role: CLIENT` atau Admin Remote Session):

| Modul | Metode | Endpoint | Deskripsi |
|---|:---:|---|---|
| **Onboarding** | `GET` | `/api/client/onboarding-state` | Decision tree penentu navigasi klien pasca-login (ke `/dashboard`, `/setup`, `/checkout`, atau `/packages`). |
| **Akun** | `GET`/`PUT` | `/api/client/account/password` | Cek status `hasPassword` atau buat/ubah kata sandi klien (`bcrypt`; ditolak 403 untuk sesi remote admin). |
| **Undangan** | `GET` | `/api/client/invitations` | Mengambil seluruh undangan milik user aktif (termasuk `subEvent`). |
| | `POST` | `/api/client/invitations/free-draft` | Membuat 1 Draf Gratis ber-watermark (wajib `eventType`: `WEDDING`/`PERSONAL`/`EVENT` + `subEvent`; masa retensi mengikuti `retention_free_draft_days` bawaan 14 hari & batas unggah foto mengikuti `free_draft_max_photos` bawaan 3 foto dari `admin_settings`). |
| | `POST` | `/api/client/invitations/create` | Membuat draf undangan berbayar setelah aktivasi invoice `PAID`. Mendukung `eventType` (`WEDDING`, `PERSONAL`, `EVENT`), `subEvent`, `themeId`, `participantsJson`, `groomName`/`brideName`/`groomNickname`/`brideNickname`, dan `eventTime`; memvalidasi kecocokan `theme.eventType` dengan fallback `DEFAULT_THEME_BY_EVENT` (`kalandra`/`festivo`/`sinergi`). |
| | `GET` | `/api/client/invitations/{id}` | Mengambil detail konfigurasi lengkap satu undangan beserta relasi media, audio, dan event. |
| | `PUT` | `/api/client/invitations/{id}` | Memperbarui konten 16 seksi formulir Studio Editor secara menyeluruh. Draf tidak dikunci oleh tanggal acara yang sudah lewat (tanggal salah ketik dapat diperbaiki), tetapi klien tidak dapat menerbitkan undangan bertanggal lampau atau tanpa tanggal pada sesi jadwal terima tamu (`isPrimary`) (HTTP 400). Setelah terbit, jadwal tidak dapat dikosongkan dan tanggal jadwal terima tamu tidak dapat diubah klien (HTTP 403). `memoriesFilter`/`memoriesShotsQuota` yang tidak sah di `featureSettings` dikembalikan ke nilai tersimpan (`keepValidMemoriesSettings`). |
| | `PATCH` | `/api/client/invitations/{id}` | Memperbarui atribut parsial undangan, termasuk perubahan `themeId` dengan pengawalan ketat *cross-event guard* (`theme.eventType === invitation.eventType`). Validasi kamera sama dengan PUT. |
| | `POST` | `/api/client/invitations/{id}/preview` | Preview real-time live perubahan draf undangan ke canvas iframe. |
| | `GET` | `/api/client/invitations/{id}/export` | Mengunduh berkas rekap data undangan dan respons kehadiran tamu. |
| **Media** | `POST` | `/api/client/upload` | Mengunggah aset foto, video, lagu, atau QRIS (`slot: QRIS` WebP 800×800) ke Storage lokal / Cloudflare R2. `slot: VIDEO_TEASER` menerima MP4 H.264 + AAC hasil kompres klien (batas `max_teaser_video_mb`/`max_teaser_video_seconds`), me-remux tanpa enkode ulang, dan menjawab `url` + `posterUrl`; berkas yang tidak lolos pemeriksaan ditolak 422 dengan pesan langkah perbaikan. |
| **Buku Tamu** | `GET` | `/api/client/guests` | Mengambil daftar tamu undangan penyelenggara. |
| | `POST` | `/api/client/guests` | Menambahkan satu tamu baru secara manual. Nama yang sudah ada (tanpa membedakan huruf besar/kecil) ditolak 400. |
| | `POST` | `/api/client/guests/bulk` | Mengimpor puluhan/ratusan tamu sekaligus via berkas CSV (dengan parser koma/titik-koma cerdas). Nama kembar di berkas maupun yang sudah terdaftar dilewati dan dilaporkan di `skippedNames`. Sesi kosong menjadi "Akad & Resepsi" hanya untuk pernikahan. |
| | `PUT` | `/api/client/guests/{id}` | Mengubah data tamu; ganti nama ke nama tamu lain ditolak 400. |
| | `DELETE` | `/api/client/guests/{id}` | Menghapus tamu dari daftar buku tamu. Tamu yang sudah check-in tidak dapat dihapus klien (HTTP 409). |
| **RSVP** | `GET` | `/api/client/rsvps` | Mengambil data kehadiran dan ucapan dari tamu untuk dimoderasi. |
| **Domain** | `GET` | `/api/client/subdomain/check` | Memeriksa ketersediaan nama subdomain secara instan. |
| | `POST` | `/api/client/custom-domain` | Menyimpan, memperbarui, atau melepaskan tautan custom domain pribadi. Klien hanya dapat menyimpan domain yang DNS-nya (domain atau `www.`) sudah mengarah ke `cname_target` (CNAME persis) atau `server_public_ip` (A record); bila belum, HTTP 422 beserta record yang terdeteksi. Admin tidak diperiksa. |
| **Moments** | `GET` | `/api/client/invitations/{id}/memories` | Mengambil feed kenangan tamu, pesan doa per perangkat (`messages`: `senderEmail`, `message`), pilihan filter kamera (`filters`: semua preset aktif, ditambah preset yang sedang dipakai walau sudah dinonaktifkan; preset ber-LUT membawa `lutInfo` tanpa data), status order perpanjangan pending, dan kalkulasi kuota foto (`baseTotalPhotos`, `extraMemoriesQuota`, `usedPhotos`, `remainingPhotos`). |
| | `GET` | `/api/client/invitations/{id}/card-templates` | `?kind=WELCOME` untuk template Layar Sapa TV (pemilih di `/dashboard/settings`, disimpan lewat PATCH undangan `featureSettings.welcomeScreenLayout`, diizinkan setelah terbit); `?kind=OPENING` untuk template Layar Pembuka (dasbor Momen dan modal pengaturan layar pembuka); tanpa parameter: Template Kartu Meja QR untuk studio cetak dasbor Momen: semua template aktif ditambah template undangan ini bila sudah dinonaktifkan (`selectedKey`, `templates` berisi `key`, `name`, `badge`, `description`, `spec`). 401 tanpa sesi, 404 bila undangan bukan milik akun (kecuali admin dengan izin `invitations`). Pilihan disimpan lewat `featureSettings.memoriesCardLayout`; PUT/PATCH undangan mempertahankan nilai lama bila key bukan template aktif. |
| | `GET` | `/api/client/camera-filters/{key}/lut` | Data LUT satu preset untuk pratinjau pemilih filter dasbor Momen. Wajib sesi masuk (401 tanpa sesi), 404 untuk key yang tidak ada, `Cache-Control: private, max-age=300`. |
| | `PATCH` | `/api/client/invitations/{id}/memories` | Mengonfigurasi kamera tamu (`memoriesOpeningLayout`, `memoriesCardInstruction`, `memoriesFilter`, `memoriesDateStamp`, jatah roll, dan jadwal `memoriesSessions` dengan pembatas kuota server-side). Filter tak dikenal, jatah roll di luar 1-30, atau `memoriesOpeningLayout` yang bukan template Layar Pembuka aktif (selain pilihan yang sudah tersimpan) ditolak 400. |
| | `DELETE` | `/api/client/invitations/{id}/memories` | Menghapus satu foto kenangan; `memoryId` dari query string atau body JSON. |
| | `GET` | `/api/client/memories/download-urls` | Daftar URL foto kenangan tamu; dasbor Momen mengunduh tiap foto dari storage dan menyusun satu berkas `.zip` di peramban (JSZip), lalu memanggil `lock`. |
| | `POST` | `/api/client/memories/lock` | Mengunci unggahan momen tamu setelah acara selesai. |
| **Pesanan** | `GET` | `/api/client/orders` | Mengambil riwayat transaksi pesanan paket atau add-on. |
| | `GET` | `/api/client/orders/{id}/status` | Mengecek status pelunasan transaksi pesanan secara spesifik. |
| | `POST` | `/api/client/orders/{id}/cancel` | Membatalkan tagihan pesanan berstatus pending. |
| | `POST` | `/api/client/orders/{id}/upload-proof` | Klien mengunggah slip bukti transfer manual (gambar atau PDF, maksimal 10 MB). File tidak valid dijawab 400 tanpa menghapus bukti lama; hanya order `PENDING` yang menerima bukti (409 selain itu); ditolak 409 bila mode pembayaran `GATEWAY`. |
| | `POST` | `/api/client/orders/checkout-bundle` | Penerbitan tagihan terpadu 1-Invoice multi-layanan (Upgrade Paket, Perpanjangan Galeri, dan Top-Up Kuota Foto Acara). |

---

## 5. API Kasir Pembayaran & Webhook Gateway

| Metode | Endpoint | Deskripsi |
|:---:|---|---|
| `POST` | `/api/payments/checkout` | Membuat tagihan baru (charge QRIS Core API Midtrans, fallback URL Snap, atau transfer manual). |
| `POST` | `/api/payments/checkout/confirm` | Mengonfirmasi pesanan dan mengunci diskon kupon promo (reservasi PromoHold 15 menit). |
| `POST` | `/api/payments/qris/regenerate` | Menerbitkan sesi QRIS baru untuk order yang masih `PENDING` (mis. sesi lama dibatalkan karena ganti kupon). Order yang QRIS-nya sudah habis berstatus `EXPIRED` dan ditolak; buat order baru. |
| `POST` | `/api/payments/upgrade` | Menghitung selisih harga dan membuat invoice kenaikan paket langganan. |
| `GET` | `/api/payments/status-stream/{orderId}` | Long-polling / SSE stream status lunas invoice di kasir ditenagai PostgreSQL LISTEN/NOTIFY. |
| `POST` | `/api/webhook/midtrans` | Webhook HTTP callback notifikasi pembayaran resmi Midtrans. |

---

## 6. API Sisi Administrator (`/api/admin/*`)

Memerlukan autentikasi admin (`role: ADMIN` atau `SUPER_ADMIN`):

| Kategori | Metode | Endpoint | Fungsi |
|---|:---:|---|---|
| **Overview** | `GET` | `/api/admin/overview` | Statistik total klien, undangan aktif, GMV omset, dan grafik 30 hari. |
| **Klien** | `GET` | `/api/admin/users` | Daftar seluruh akun pengguna terdaftar beserta filter status dan role. |
| **Klien** | `DELETE` | `/api/admin/users?id=` | Hapus permanen klien beserta undangan dan medianya. Wajib modul `users`, ditolak (401) dari sesi remote; tercatat `DELETE_CLIENT` di log audit. |
| | `POST` | `/api/admin/remote-session` | Membuka sesi kendali jarak jauh (*Remote Session*) ke dashboard klien. |
| **Admin Team** | `GET` / `POST` | `/api/admin/admins` | Mengambil dan mendaftarkan akun administrator baru. |
| | `PUT` / `DELETE` | `/api/admin/admins/{id}` | Mengubah hak akses atau menonaktifkan akun admin. |
| **Audit Logs** | `GET` | `/api/admin/audit-logs` | Mengambil log jejak audit aktivitas sensitif admin dan sistem. |
| **Undangan** | `GET` | `/api/admin/invitations` | Mengambil katalog seluruh undangan digital platform. |
| | `POST` | `/api/admin/invitations/{id}/lifecycle` | Aksi siklus hidup undangan: `CLOSE_TO_GALLERY`, `EXTEND_GALLERY`, `UPDATE_EVENT_DATE`, `TAKE_DOWN` (wajib `reason`, hanya dari `PUBLISHED`/`EVENT_FINISHED`, 409 bila status tidak sesuai) dan `REOPEN` (hanya dari `TAKEN_DOWN`). Modul `invitations`. |
| | `POST` | `/api/admin/invitations/{id}/unlock` | Membuka kunci edit undangan klien yang terkunci pasca-publikasi. |
| | `DELETE` | `/api/admin/invitations/{id}/purge` | Pembersihan total permanen: baris DB + HTML statis + folder aset `public/uploads/invitations/{id}/`. |
| **Subdomain** | `GET` | `/api/admin/subdomains` | Daftar seluruh subdomain aktif dan yang terdaftar. |
| | `POST` | `/api/admin/subdomains/recycle` | Memicu daur ulang paksa subdomain yang telah kedaluwarsa atau dilepas. |
| **Custom Domain**| `POST` | `/api/admin/custom-domains/check-dns` | Verifikasi propagasi DNS A/CNAME record custom domain klien. |
| | `POST` | `/api/admin/custom-domains/activate` | Mengaktifkan penerbitan On-Demand TLS Caddy untuk custom domain yang lolos verifikasi. |
| **Orders** | `GET` | `/api/admin/orders` | Riwayat pesanan dan status invoice lintas klien. |
| | `POST` | `/api/admin/orders/{id}/approve` | Persetujuan 1-klik pembayaran transfer bank manual. |
| | `POST` | `/api/admin/orders/{id}/reject` | Menolak transfer bank manual dengan alasan verifikasi. |
| **Marketing** | `GET` | `/api/admin/marketing` | Mengambil data kupon promo publik mandiri, daftar mitra WO (beserta jumlah klien terdaftar), dan arsip historis. |
| | `POST` | `/api/admin/marketing` | Membuat/mengubah kupon promo publik mandiri dan mendaftarkan/mengelola mitra WO (potongan harga langsung tanpa payout baru). |
| **Portal Mitra** | `GET` | `/api/partner/dashboard` | Ringkasan tarif potongan mitra, katalog paket harga mitra, statistik klien, serta laporan transaksi paket awal klien (order `NEW`). |
| | `GET` / `POST` | `/api/partner/clients` | Daftar klien yang didaftarkan mitra serta pendaftaran klien baru + pilihan paket (`TIER_1`/`TIER_2`/`TIER_3`) untuk dibayarkan langsung oleh Mitra WO dengan harga potongan. |
| | `POST` | `/api/partner/orders/{id}/pay` | Memulai sesi pembayaran paket klien oleh Mitra WO (QRIS/Snap Midtrans atau info rekening transfer manual). |
| | `GET` | `/api/partner/orders/{id}/status` | Memeriksa & merekonsiliasi status lunas tagihan paket mitra; begitu `PAID`, tautan aktivasi 48 jam otomatis dikirim ke pengantin. |
| | `POST` | `/api/partner/orders/{id}/upload-proof` | Mengunggah bukti transfer manual oleh Mitra WO beserta notifikasi otomatis ke Admin. |
| | `POST` | `/api/partner/clients/{id}/resend-activation` | Menerbitkan ulang tautan aktivasi 48 jam baru (menggugurkan token lama) untuk klien yang paketnya sudah `PAID` namun belum aktif. |
| **Aktivasi Klien** | `GET` / `POST` | `/api/auth/set-password` | Memeriksa validitas token aktivasi 48 jam dan mengonsumsi token secara atomik untuk menetapkan kata sandi klien baru. |
| **Finance** | `GET` | `/api/admin/finance/overview` | Ringkasan laba/rugi, pendapatan kotor, beban operasional, dan grafik arus kas SVG. |
| | `POST` | `/api/admin/finance/expenses` | Mencatat beban pengeluaran operasional baru (server, gaji, marketing, dll). |
| | `DELETE` | `/api/admin/finance/expenses/{id}` | Menghapus entri beban pengeluaran operasional. |
| | `POST` | `/api/admin/finance/closing` | Mengunci pembukuan bulanan (*financial closing snapshot*) yang tidak dapat diubah lagi. |
| | `GET` / `POST` | `/api/admin/finance/recurring` | Kelola daftar tagihan rutin berulang (server, domain, lisensi). |
| | `POST` | `/api/admin/finance/recurring/{id}/pay` | Melakukan pelunasan tagihan server/software berkala dalam 1-klik. |
| | `GET` | `/api/admin/finance/tax` | Menghitung dan merekapitulasi setoran PPh Final 0,5% UMKM (PP 55/2022). |
| | `POST` | `/api/admin/finance/upload-receipt` | Mengunggah bukti kuitansi fisik pengeluaran operasional. |
| **Fitur & Tampilan** | `GET` | `/api/admin/camera-filters` | Semua preset filter kamera (termasuk nonaktif) dan jumlah undangan per preset (`usage`: `total`, `live` = PUBLISHED). Modul izin `features`. |
| | `POST` | `/api/admin/camera-filters` | Membuat preset (`key`, `name`, `look` wajib; `look` divalidasi `parseFilmLook`, nilai di luar rentang ditolak 400 dengan nama kolomnya). Key ganda 409. Tercatat di audit (`CAMERA_FILTER_CREATE`). |
| | `PATCH` | `/api/admin/camera-filters/{id}` | Mengubah nama, deskripsi, `look`, `isActive`, atau `sortOrder`. Preset tidak dibatasi per paket: akses kamera diatur fitur paket `guest_memories`. `key` tidak bisa diubah (400). Preset bawaan `aura_90s` tidak bisa dinonaktifkan (409). |
| | `DELETE` | `/api/admin/camera-filters/{id}` | Menghapus preset yang tidak dipakai undangan mana pun; preset yang dipakai atau preset bawaan ditolak 409 (nonaktifkan sebagai gantinya). |
| | `GET` | `/api/admin/camera-filters/{id}/lut` | Data LUT lengkap preset (`lut`: `size`, `data` base64, `name`) untuk pratinjau dan duplikat; daftar `GET /api/admin/camera-filters` hanya membawa `lutInfo`. |
| | `POST` | `/api/admin/camera-filters/{id}/lut` | Multipart `file` berakhiran `.cube`, maks. 12 MB. LUT 3D 2–65 titik (`LUT_3D_SIZE`, `DOMAIN_MIN/MAX`), di atas 33³ diperkecil ke 33³; LUT 1D, jumlah baris salah, atau angka rusak ditolak 400. Jawaban `lutInfo` dan `originalSize`. Audit `CAMERA_FILTER_LUT_UPLOAD`. `PATCH` preset tidak mengubah LUT. |
| | `DELETE` | `/api/admin/camera-filters/{id}/lut` | Menghapus LUT, pengaturan lain tetap. Audit `CAMERA_FILTER_LUT_DELETE`. |
| | `GET` | `/api/admin/card-templates` | `?kind=OPENING` untuk template Layar Pembuka (pemakaian dihitung dari `memoriesOpeningLayout`), `?kind=WELCOME` untuk template Layar Sapa TV (`welcomeScreenLayout`, `spec` divalidasi `parseWelcomeSpec`: 7 warna, 6 teks, lama tampil nama 3–30 detik, tampil/sembunyi jumlah hadir, jam, kehadiran terbaru 1–10, nada sapa, gambar latar pustaka, foto sampul undangan), jenis lain 400. Tanpa parameter: semua template Kartu Meja QR (termasuk draf) dan jumlah undangan per key (`usage`). Modul izin `features`. |
| | `POST` | `/api/admin/card-templates` | `kind: "OPENING"` membuat template Layar Pembuka (`spec` divalidasi `parseOpeningSpec`: struktur `photo_card`/`full_bleed`/`polaroid`, warna `#rrggbb`, teks tombol wajib, rasio foto 4/5, 1/1, 3/4, gambar latar hanya dari pustaka aset); tanpa `kind`: Kartu Meja QR. Membuat template (`key`, `name`, `spec` wajib; `spec` divalidasi `parseTableCardSpec`: warna `#rrggbb`, angka dalam rentang, font dari daftar lokal, gambar hanya dari `/uploads/theme-assets/` atau `/assets/ornaments/`). Template baru berstatus draf (`isActive: false`) kecuali dikirim lain. Key ganda 409. Audit `CARD_TEMPLATE_CREATE`. |
| | `PATCH` | `/api/admin/card-templates/{id}` | Mengubah nama, label, deskripsi, `spec`, `isActive`, `sortOrder`. Template bawaan (`isBuiltin`) hanya bisa diubah status aktif dan urutannya (desain 409; duplikat dulu). `warm_editorial` tidak bisa dinonaktifkan (409). Audit `CARD_TEMPLATE_UPDATE`. |
| | `DELETE` | `/api/admin/card-templates/{id}` | Menghapus template yang tidak dipakai undangan; template bawaan atau yang dipakai ditolak 409. Audit `CARD_TEMPLATE_DELETE`. |
| | `GET` | `/api/admin/card-templates/assets` | Pustaka gambar bersama Theme Builder (`uploads`, `builtin` per folder ornamen) untuk latar dan ornamen kartu, dengan modul `features`. |
| | `POST` | `/api/admin/card-templates/assets` | Unggah gambar ke pustaka bersama (PNG/WebP/JPEG dari isi berkas, maks. 6 MB, diperkecil ke WebP bernama hash; logika sama dengan unggahan Theme Builder lewat `saveLibraryImage`). Audit `CARD_ASSET_UPLOAD`. Penghapusan tetap dari Theme Builder, yang kini juga memeriksa pemakaian di template kartu. |
| | `POST` | `/api/admin/card-templates/video` | Unggah video latar pendek untuk template Layar Sapa TV dan Layar Pembuka (`multipart`, field `file`; isi berkas harus video menurut `file-type`, MP4/WebM/MOV, maks. 30 MB). `optimizeFeatureLoopVideo` memotong ke maks. 15 detik tanpa suara (crossfade ekor ke kepala bila durasi ≥ 2,4 detik), lalu menghasilkan MP4 1080p, MP4 720p untuk ponsel, dan poster WebP, disimpan lewat `uploadFile()` sebagai `theme-assets/vid_<hash>.mp4`, `-720p.mp4`, `-poster.webp`. Jawaban: `url`, `mobileUrl`, `posterUrl`, `sizeBytes`, `mobileSizeBytes`. 400 tanpa berkas, 413 di atas 30 MB, 415 bukan video. Modul izin `features`. Audit `CARD_VIDEO_UPLOAD`. |
| **Tema** | `GET` | `/api/admin/themes` | Daftar seluruh 81 master tema di sistem lintas 3 mode (`WEDDING`, `PERSONAL`, `EVENT`). |
| | `POST` | `/api/admin/themes` | Unggah tema fisik mandiri baru (`themes/{wedding,personal,event}/{style}/{id}.html`). Tanpa entri di `lib/themeMediaSlotsCatalog.json` tema dibuat nonaktif walau `isActive=true` dikirim. |
| | `PUT` | `/api/admin/themes` | Mengubah metadata, status aktif, `defaultMedia`, `mediaSlots`, atau mengganti berkas master. HTTP 422 bila hasilnya tema aktif tanpa deklarasi slot karena tema diaktifkan atau deklarasinya dikosongkan; tema aktif lama tanpa deklarasi tetap bisa diubah kolom lainnya. |
| | `DELETE` | `/api/admin/themes?id={id}` | Menghapus tema beserta berkas master dan demo-nya. Membalas HTTP 409 bila tema masih dipakai undangan (FK `ON DELETE RESTRICT`); nonaktifkan tema sebagai gantinya. |
| | `POST` | `/api/admin/themes/sync` | Sinkronisasi master tema fisik di disk ke database (termasuk `subEvent` & `mediaSlots`; tema baru tanpa entri katalog slot dibuat nonaktif), auto-compile static demo, dan auto-purge Cloudflare edge cache. Tema tanpa berkas yang masih dipakai undangan dipertahankan (`retainedWithoutFile`); sisanya dihapus (`purgedCount`). |
| | `POST` | `/api/admin/themes/{id}/demo-asset` | Mengunggah foto demo 3 mode (`groom`/`bride`, `profile`, `event`), sampul, atau video demo tema resmi. |
| | `POST` | `/api/admin/themes/{id}/demo-data` | Menyimpan custom mock dataset untuk rendering preview demo statis tema tertentu. |
| **Editor Master** | `GET` | `/api/admin/master-editor?id={id}` | Membaca master tulisan tangan beserta suntingan tersimpannya (`masterOverrides`), token warna/huruf, gambar bawaan, dan seksi. |
| | `PUT` | `/api/admin/master-editor` | Menyimpan suntingan master (`colors`, `fonts`, `images`, `hiddenSections`, `css`) tanpa merusak piring draf klien (`invitation_drafts`); demo dikompilasi ulang; audit `THEME_MASTER_EDIT`. Menghapus deklarasi slot (`mediaSlots: null`) milik tema aktif ditolak HTTP 422. |
| | `POST` | `/api/admin/master-editor?preview` | Merender pratinjau master mentah dengan suntingan override secara langsung. |
| **Theme Builder** | `GET` | `/api/admin/theme-builder?id={id}` | Membaca spesifikasi builder tema (`Theme.builderSpec`). Tema handcrafted ditolak dengan HTTP 409 (`code: "HANDCRAFTED"`). |
| | `GET` | `/api/admin/theme-builder?from={id}` | Mengekstrak palet, huruf, tekstur, ornamen, dan bingkai dari master fisik bawaan untuk draf baru (Clone to Builder). |
| | `GET` | `/api/admin/theme-builder?legacy=1` | Daftar tema master bawaan yang dapat disalin menjadi draf builder baru (filter opsional: `eventType`). |
| | `POST` | `/api/admin/theme-builder` | Membuat draf tema builder baru: menulis berkas master fisik di `themes/`, baris di `themes`, dan revisi awal di `theme_builder_revisions`. |
| | `PUT` | `/api/admin/theme-builder` | Menyimpan spesifikasi builder, mengompilasi master fisik, mencatat revisi baru (maks. 30 per tema), dan memperbarui demo katalog jika aktif. |
| | `POST` | `/api/admin/theme-builder/preview` | Merender pratinjau tema builder on-the-fly (`persona: demo|client`) tanpa menulis berkas fisik. |
| | `PATCH` | `/api/admin/theme-builder` | Menerbitkan atau menarik tema dari katalog (`{ id, isActive }`). Terbit ditolak HTTP 422 beserta daftar `issues` bila `builderPublishIssues` menemukan masalah. Tidak ada rute `/publish` terpisah. |
| | `GET` | `/api/admin/theme-builder?revisions={themeId}` | Daftar riwayat revisi tema (`theme_builder_revisions`). |
| | `GET` | `/api/admin/theme-builder?revision={revisionId}` | Spesifikasi satu revisi. Untuk memulihkan, editor memuat spesifikasi ini lalu menyimpannya lewat `PUT`; tidak ada rute `/restore-revision`. |
| | `POST` | `/api/admin/theme-builder/import` | Membaca berkas ekspor tema builder: gambar yang lolos verifikasi hash ditulis ke pustaka, lalu spesifikasi dikembalikan untuk dimuat editor sebagai rancangan baru. Tidak membuat tema. |
| | `GET` / `POST` | `/api/admin/theme-builder/fonts` | Membaca katalog Google Fonts atau mengunduh & meng-cache berkas font `.woff2` secara lokal di server. |
| | `GET` | `/api/admin/theme-builder/frame-window` | Memindai dan mengukur lubang transparan poligon jendela bingkai foto dari pustaka ornamen. |
| | `POST` / `DELETE` | `/api/admin/theme-builder/assets` | Mengunggah ornamen/tekstur baru ke pustaka (PNG dikonversi ke WebP) atau menghapus aset yang tidak sedang digunakan tema. |
| | `POST` | `/api/admin/theme-builder/sim-media` | Foto uji pratinjau (PNG/WebP/JPEG, maks. 12 MB) → WebP sementara di `/uploads/builder-sim/<hash>.webp`; dihapus cron setelah 3 hari. Dipakai `POST /api/admin/theme-builder/preview` dengan `mode: "sim"` dan `sim: { slots, gallery }`. |
| **Pustaka Musik**| `GET` / `POST` | `/api/admin/music` | Mengambil katalog musik latar dan mengunggah berkas audio MP3/OGG resmi. |
| | `PUT` / `DELETE` | `/api/admin/music/{id}` | Memperbarui metadata lagu atau menghapus berkas musik dari disk dan database. |
| **Portfolio** | `GET` / `POST` | `/api/admin/portfolio` | Mengelola katalog showcase etalase publik (kloning mandiri aset & HTML undangan terpilih). `GET` → `{ portfolios, candidates }`; `candidates` = seluruh undangan `PUBLISHED` (id, status, invitationSlug, eventType, participantsJson). |
| **Diagnostik** | `GET` | `/api/admin/monitoring/health` | Health check real-time: status koneksi PostgreSQL, latensi disk, konsumsi memori, dan uptime Node.js. |
| | `GET` | `/api/admin/server-ip` | Mendeteksi alamat IP publik server VPS untuk panduan DNS klien. |
| | `POST` | `/api/admin/test-smtp` | Menguji pengiriman email transaksional via gateway SMTP. |
| | `POST` | `/api/admin/test-storage` | Menguji kapabilitas read/write file ke Cloudflare R2 / local storage. |
| | `GET` | `/api/admin/webhooks` | Melihat log incoming webhook transaksi dari gateway pembayaran. Filter `status` harus salah satu `received`, `processed`, `amount_mismatch`, `paid_on_closed_order`, `stale_session`, atau `ALL` (lainnya: 400). |
| **Cache** | `POST` | `/api/admin/cache/purge` | Membersihkan server cache Next.js ISR dan edge CDN Cloudflare secara serentak. |
| **Database** | `POST` | `/api/admin/database/backup` | Memicu pembuatan snapshot basis data manual. |
| | `GET` | `/api/admin/database/download` | Mengunduh file snapshot database (`.dump`, format custom `pg_dump`; snapshot lama `.sql`/`.backup`) ke komputer lokal. Pulihkan dengan `pg_restore`. |
| | `POST` | `/api/admin/database/restore` | Mengembalikan (*restore*) database dari berkas snapshot. |
| **Storage** | `POST` | `/api/admin/r2-cors` | Menerapkan konfigurasi CORS JSON otomatis ke bucket Cloudflare R2. |
| **Settings** | `GET` / `PUT` | `/api/admin/settings` | Membaca dan memperbarui pengaturan konfigurasi platform (paket, gateway, limits). |
| | `POST` | `/api/admin/upload-brand` | Mengunggah logo platform, favicon, atau aset branding resmi. |
| | `GET` / `PUT` | `/api/admin/profile` | Memperbarui profil akun administrator yang sedang login. Mengganti password butuh `currentPassword` yang benar (400 bila salah), mencabut semua JWT akun itu termasuk sesi yang sedang dipakai, dan dijawab 409 untuk akun tanpa password aktif. |

---

## 7. API Portal Mitra / Afiliasi (`/api/partner/*`)

| Metode | Endpoint | Deskripsi |
|:---:|---|---|
| `POST` | `/api/partner/auth/request-otp` | Kirim OTP 6 digit SMTP untuk aktivasi akun mitra (yang sudah dikurasi admin) atau lupa kata sandi. |
| `POST` | `/api/partner/auth/set-password` | Verifikasi OTP dan tetapkan/reset kata sandi mitra (`bcrypt`), sekaligus menaikkan `sessionVersion` untuk membatalkan sesi lama. |
| `POST` | `/api/partner/auth/login` | Login mitra via Email + Kata Sandi (`lux_partner_session` HttpOnly HMAC cookie). |
| `POST` | `/api/partner/auth/logout` | Hapus sesi mitra. |
| `GET` | `/api/partner/dashboard` | Statistik pemakaian kupon, saldo komisi tertunda/cair, dan riwayat payout mitra. |
| `GET` | `/api/partner/payouts/{expenseId}/receipt` | Unduh bukti transfer pencairan komisi milik mitra (terisolasi per `partnerId`). |

---

## 8. API Pemeliharaan Berkala (`/api/cron/*`)

Endpoint otomatis yang dipanggil oleh Crontab Linux dengan proteksi `CRON_SECRET` (kegagalan total/parsial otomatis mengirim email peringatan ke seluruh `SUPER_ADMIN` via `sendCronFailureAlertEmail`):
- `POST /api/cron/cleanup`: Pembersihan data kadaluarsa, verifikasi arsip NAS sebelum `purgeGuestMemories` + `$transaction`, daur ulang subdomain, dan penghapusan Free Draft melewati `retention_free_draft_days` (bawaan 14 hari).
- `POST /api/cron/backup`: Pencadangan database PostgreSQL harian otomatis (`pg_dump` format custom `.dump`, rotasi `backup_retention_count`, hanya menerima `POST`).
- `POST /api/cron/reconcile-payments`: Tiap 10 menit (`scripts/cron-reconcile.sh`), mencocokkan order `PENDING`/`EXPIRED` yang sesi gateway-nya berakhir dalam 24 jam terakhir dengan status Midtrans, lalu membatalkan (`EXPIRED`) order tanpa bukti transfer yang pembayarannya habis/gagal atau lewat batas 24 jam. Hanya `CRON_SECRET`, tanpa jalur sesi admin.

---

## 9. Remote MCP Server (`/api/mcp`) & Manajemen Admin MCP (`/api/admin/mcp*`)

| Metode | Endpoint | Autentikasi & Kegunaan |
|:---:|---|---|
| `POST` | `/api/mcp` | Remote MCP Server **Streamable HTTP (JSON-RPC 2.0 Stateless)** khusus domain apex (`404` pada subdomain/custom domain via `proxy.ts`). Autentikasi `Authorization: Bearer <lux_mcp_...>`, rate limit PostgreSQL per kunci (`mcp_rate_limit_per_min`), master kill-switch (`mcp_enabled`). Mendukung `initialize`, `ping`, `notifications/initialized`, `tools/list`, `tools/call` (16 tools lintas 8 scope, termasuk `luxvite_set_coupon_limits` (`finance:guard`) untuk batas kupon tim AI di dalam batas keras CEO `mcp_coupon_ceo_*`, termasuk `luxvite_create_draft_theme` (`ops:write`) yang hanya membuat slug baru atau memperbarui draf MCP sendiri, `luxvite_set_theme_active` (`ops:write`) yang menerbitkan draf tim AI (`DRAFT_REVIEW`, wajib `reviewedBy` dan deklarasi slot media) ke katalog atau menariknya kembali (hanya tema seri `AI_LAB` yang diterbitkan lewat alat ini), serta `luxvite_create_coupon` / `luxvite_deactivate_coupon` (`marketing:write`) untuk kupon persen bertanda `[MCP]` dalam batas admin `mcp_coupon_*` dan `luxvite_get_coupon_rules` (`marketing:write` atau `finance:read`): `docs:read`, `catalog:read`, `support:read`, `ops:read`, `finance:read`, `ops:write`, `marketing:write`, `finance:guard`), `resources/list`, dan `resources/read` (19 dokumentasi resmi `luxvite://docs/...`). |
| `GET` / `POST` / `PATCH` | `/api/admin/mcp` | Khusus `SUPER_ADMIN` (modul `mcp`): memuat status server/kunci/log, menerbitkan kunci baru (tampil 1x, disimpan SHA-256), mengubah `mcp_enabled` & `mcp_rate_limit_per_min`, serta menjalankan uji handshake live (`action: "test_handshake"`). |
| `PATCH` / `DELETE` | `/api/admin/mcp/{id}` | Khusus `SUPER_ADMIN`: mengubah nama/scope/status jeda kunci MCP, mencabut kunci (`DELETE`), atau menghapus permanen riwayat kunci yang sudah dicabut (`DELETE ?permanent=1`). |


