# DOKUMENTASI RESMI: TAHAP PENGATURAN AKUN, CUSTOM DOMAIN & ADD-ON
**Luxenary Invite Platform — Subdomain Real-Time, Pemetaan CNAME, Publikasi, & Siklus Add-on**

Dokumen ini membedah spesifikasi teknis menu **Terbit** — **Terbit & Alamat Undangan** (`/dashboard/settings`), mencakup panel publikasi & audit pra-rilis, tautan resmi, masa aktif, subdomain real-time, serta custom domain (on-demand TLS). Pengaturan PIN panitia dan pemilih Layar Sapa TV dipindah ke menu **Fitur → Resepsionis** (`/dashboard/moments?sub=receptionist`), dan ganti kata sandi akun dipindah ke modal **Akun** di sebelah tombol Keluar.

---

## 1. Arsitektur Domain & Publikasi Undangan

```mermaid
flowchart TD
    subgraph ClientSettings [Pengaturan: /dashboard/settings]
        A[Input Pilihan Subdomain] --> B[Real-time Debounce Checker: 350ms]
        B --> C[GET /api/client/subdomain/check]
        C -->|Tersedia| D[Badge Hijau: Siap Digunakan]
        C -->|Duplikat| E[Badge Merah: Sudah Digunakan]
        
        F[Pengaturan Custom Domain Sendiri] --> G[Panduan DNS CNAME / A Record]
        G --> H[Simpan Custom Domain: PUT /api/client/invitations/:id]
        H --> I[Caddy Reverse Proxy: Auto On-Demand TLS SSL]
        
        J[Input 4-Digit Staff PIN] --> K[Enkripsi PIN: Akses Meja Resepsionis]
        
        L[Tombol Publikasikan Undangan] --> M{Pemeriksaan Syarat Wajib}
        M -->|Tema Belum Dipilih| N[Tolak: Alert Tema Kosong]
        M -->|Tema Valid| O[Jalankan WOW Publish Pipeline]
        O --> P[Baking / Pre-render Undangan Statis]
        P --> Q[Status Menjadi: PUBLISHED]
    end
```

---

## 2. Manajemen Subdomain & Pemeriksa Ketersediaan Real-Time

1. **Format Subdomain Bawaan:**
   Klien berhak mendapatkan alamat subdomain gratis di bawah domain induk platform:
   ```
   https://[subdomain].luxvite.id
   ```
2. **Debounced Real-Time Checker:**
   - Input dipantau dengan delay debounce 350ms untuk menghemat kuota request ke database.
   - Karakter disaring secara ketat: hanya huruf kecil `a-z`, angka `0-9`, dan tanda hubung `-` (panjang minimal 3 karakter).
   - Endpoint `/api/client/subdomain/check` memverifikasi tabel `Invitation` untuk memastikan subdomain tidak sedang dipakai oleh klien lain.
3. **Strict Subdomain Isolation Guard:**
   - Seluruh rute platform resmi (`/packages`, `/checkout`, `/login`, `/dashboard`, `/admin`, `/contact`, `/terms`, `/privacy`, `/refund`, `/how-it-works`, `/demo`, `/portfolio`) dilarang dibuka di bawah subdomain klien dan otomatis dialihkan (HTTP 307) ke domain utama `https://luxvite.id/{path}`.
   - Subdomain klien (`namaklien.luxvite.id`) eksklusif hanya melayani rute undangan acara: `/`, `/{guest}`, `/memories`, `/receptionist`, `/sharemoment`.
   - Subdomain kosong/belum terdaftar otomatis dialihkan ke `https://luxvite.id/?notice=subdomain-available`.

---

## 3. Integrasi Custom Domain Sendiri (Branded URL)

Pasangan pengantin yang menginginkan kesan mewah eksklusif dapat menggunakan nama domain mereka sendiri (misalnya `www.andi-siti-wedding.com`). Fitur custom domain telah terintegrasi langsung untuk paket **TIER_3 (Eternity)** tanpa biaya add-on terpisah.

### Panduan Konfigurasi DNS Klien:
Klien diarahkan ke dashboard registrar domain mereka (Niagahoster, Domainesia, Rumahweb, Cloudflare, Namecheap, dll) untuk menambahkan salah satu record berikut:

| Tipe DNS | Host / Name | Nilai Target (Target Value) | Keterangan |
|---|---|---|---|
| **CNAME** | `www` atau subdomain | `cname.luxvite.id` | Direkomendasikan untuk subdomain custom |
| **A Record** | `@` (Apex / Root) | `[IP_SERVER_VPS]` | Wajib jika menggunakan root domain tanpa `www` |

### Otomatisasi Sertifikat SSL (Zero-Config HTTPS):
Platform menggunakan server web **Caddy** dengan fitur *On-Demand TLS*. Begitu klien menyimpan nama domainnya di `/dashboard/settings` dan mengarahkan DNS-nya, Caddy akan secara otomatis menerbitkan sertifikat SSL resmi (Let's Encrypt / ZeroSSL) pada saat pertama kali domain tersebut diakses oleh tamu via HTTPS.

---

## 4. PIN Keamanan Meja Resepsionis (Staff PIN)

- Klien mengatur PIN rahasia (*Staff PIN*) pada kartu pengaturan. Server (`PUT /api/client/invitations/{id}/staff-pin`) hanya menerima 4–10 huruf atau angka (`STAFF_PIN_PATTERN` = `^[A-Za-z0-9]{4,10}$`); tidak harus angka. PIN disimpan terenkripsi (AES) dan dapat ditampilkan ke pemilik undangan.
- Percobaan PIN dibatasi di server: 5 percobaan per IP per undangan dan 30 percobaan per undangan dalam 15 menit; kelebihannya dijawab HTTP 429 (diuji: percobaan ke-6 dari IP yang sama).
- PIN ini berfungsi sebagai autentikasi bagi petugas penerima tamu di pintu venue acara untuk masuk ke portal pemindaian tiket QR (`/s/[subdomain]/receptionist`).
- Hal ini mencegah tamu undangan umum atau pihak luar menyalahgunakan portal resepsionis tanpa izin pengantin.

### Tampilan Layar Sapa TV
- Bila paket punya fitur `qr_checkin`, halaman Pengaturan menampilkan bagian **Tampilan Layar Sapa TV** (`components/client/settings/WelcomeScreenPicker.tsx`): daftar template aktif (`GET /api/client/invitations/{id}/card-templates?kind=WELCOME`) dengan pratinjau layar asli dalam keadaan *menunggu tamu* dan *nama tamu tampil*.
- Memilih langsung tersimpan lewat PATCH undangan (`featureSettings.welcomeScreenLayout`), juga setelah undangan terbit. Key yang bukan template aktif tidak disimpan; template yang sudah dipilih tetap dipakai walau kemudian dinonaktifkan admin. Penjelasan layar sapa ada di [05_SISTEM_RESEPSIONIS_DAN_CHECKIN_QR.md](../public/05_SISTEM_RESEPSIONIS_DAN_CHECKIN_QR.md).

---

## 5. Mesin Rilis Undangan ("Smart Audit & Pre-Flight Review")

Untuk memberikan kepastian kepada pengantin tanpa ada data bolong (*Zero-Hole Policy*), platform menerapkan pipeline rilis resmi dua lapis:

1. **Pemindai Kelayakan Cerdas (*Smart Audit Protocol*):**
   - Pemindaian sekuensial 10 komponen data pada panel pengaturan.
   - **Seksi Bersakelar (`showGallery`, `showStory`, `showGift`, `showMusic`, `showVendors`):**
     - Jika sakelar hidup (*toggle ON*): Wajib terisi lengkap. Jika kosong, pemindai langsung terhenti (*HALT*) dan meminta klien melengkapi data atau mematikan sakelar seksi tersebut.
     - Jika sakelar mati (*toggle OFF*): Ditampilkan secara transparan pada radar pemindai dengan status `Nonaktif (Dilewati)` dan otomatis lolos audit.
   - **Peran Data Awal & `placeholder`:** Database awal murni kosong (`null` atau `[]`) tanpa teks dummy buatan. Input form memanfaatkan atribut `placeholder="..."` sebagai pemandu visual tanpa mengotori data asli.
2. **Tinjauan Akhir Instrumen URL (*Pre-Flight Gatekeeper Checklist*):**
   - Setelah audit lolos, sistem menyajikan daftar 5 instrumen URL ekosistem:
     1. Pintu Utama / URL Asli: `https://luxvite.id/{invitationSlug}`
     2. Subdomain Eksklusif: `https://{subdomain}.luxvite.id`
     3. Simulasi Tautan Tamu: `https://{subdomain}.luxvite.id/?to=Nama+Tamu`
     4. Portal Resepsionis & QR: `https://{subdomain}.luxvite.id/receptionist` (PIN Panitia)
     5. Portal Live Momen: `https://{subdomain}.luxvite.id/sharemoment`
   - Tombol **"Rilis Undangan Resmi"** berstatus terkunci (*disabled*) hingga ke-5 instrumen URL terkonfirmasi oleh klien (`allUrlsReviewed` di `app/(client)/dashboard/settings/page.tsx`). Kunci ini berlaku di antarmuka; ini satu-satunya tempat yang mengubah status undangan menjadi `PUBLISHED`.
3. **Baking Pipeline (Kompilasi & Pre-render):**
   - Saat tombol *"Rilis Undangan Resmi"* ditekan, antarmuka memproses pemanggangan file mandiri dan sinkronisasi CDN global.
   - Server memperbarui status `status = 'PUBLISHED'`, mengunci subdomain serta tema, dan menampilkan Hero Box Tautan Resmi.

---

## 6. Siklus Add-on & Pembaruan Layanan

Klien dapat memperluas kapabilitas undangannya melalui modul add-on:

1. **Perpanjangan Masa Aktif Galeri / Undangan (+30 Hari):**
   - Paket standar memiliki masa aktif tertentu (misal: 6 bulan pasca acara).
   - Klien dapat memperpanjang masa aktif penyimpanan foto & video di Cloudflare R2 dengan membeli voucher perpanjangan bulanan.
2. **Upgrade Tier Paket (TIER_1 $\rightarrow$ TIER_2 $\rightarrow$ TIER_3):**
   - Klien dapat meningkatkan paket sewaktu-waktu (Serenade $\rightarrow$ Symphony $\rightarrow$ Eternity).
   - Sistem secara otomatis menghitung selisih harga faktual:
     $$\text{Nominal Tagihan} = \text{Harga Paket Baru} - \text{Harga Paket Saat Ini}$$
   - Klien diarahkan ke kasir checkout untuk melunasi selisih tersebut, dan tier undangan langsung naik secara instan pasca pembayaran terkonfirmasi.
