# Panduan Lengkap Deployment Produksi VPS (Ubuntu 22.04/24.04 LTS)
## Arsitektur: Next.js 16 + PostgreSQL + Cloudflare + Caddy Server (On-Demand TLS)

> **Spesifikasi Server Target:** 2 Core CPU, 2 GB RAM (+ 2 GB Swap), 58 GB SSD  
> **Status:** Siap Produksi (*Production Ready*) | Diperbarui: September 2026

Dokumen ini adalah buku panduan operasional (*runbook*) langkah demi langkah untuk membangun dan menyalakan platform **Luxenary Invite** di server VPS baru dari nol hingga berjalan otomatis (*autopilot*).

---

## DAFTAR TAHAPAN DEPLOYMENT

1. [Tahap 1: Setup Awal VPS & Swap Memori](#tahap-1-setup-awal-vps--swap-memori)
2. [Tahap 2: Instalasi Node.js 22 LTS, PM2 & PostgreSQL](#tahap-2-instalasi-nodejs-22-lts-pm2--postgresql)
3. [Tahap 3: Konfigurasi DNS & SSL Cloudflare (Tameng Luar)](#tahap-3-konfigurasi-dns--ssl-cloudflare-tameng-luar)
4. [Tahap 4: Setup Caddy Web Server (Reverse Proxy & Auto SSL)](#tahap-4-setup-caddy-web-server-reverse-proxy--auto-ssl)
5. [Tahap 5: Pemasangan Kode Program & Environment (.env)](#tahap-5-pemasangan-kode-program--environment-env)
6. [Tahap 6: Migrasi Database & Seeding Data Awal](#tahap-6-migrasi-database--seeding-data-awal)
7. [Tahap 7: Eksekusi Deploy Otomatis (`./deploy.sh`)](#tahap-7-eksekusi-deploy-otomatis-deploysh)
8. [Tahap 8: Setup Cron Job Pemeliharaan Otomatis](#tahap-8-setup-cron-job-pemeliharaan-otomatis)
9. [Tahap 9: Checklist Verifikasi Pasca-Deploy](#tahap-9-checklist-verifikasi-pasca-deploy)
10. [Panduan Pembaruan Kode Selanjutnya (Update/Maintenance)](#panduan-pembaruan-kode-selanjutnya-updatemaintenance)
11. [Tahap 10: Server Aplikasi Tambahan (Replika)](#tahap-10-server-aplikasi-tambahan-replika)

---

## Tahap 1: Setup Awal VPS & Swap Memori

Login ke server VPS via SSH:
```bash
ssh root@IP_VPS_ANDA
```

### 1.1 Update Paket Sistem
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git ufw build-essential ffmpeg
```

### 1.2 Pastikan Swap File 2 GB Aktif (Krusial untuk Server RAM 2 GB)
Periksa apakah server sudah memiliki Swap:
```bash
swapon --show
```
*Jika belum ada Swap atau kurang dari 2 GB, jalankan:*
```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### 1.3 Firewall (ufw) Aktif dan Tetap Aktif Setelah Reboot
Hanya buka SSH, HTTP, dan HTTPS:
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```
Pastikan layanannya ikut menyala saat boot. Aturan bisa aktif sementara layanan `ufw` berstatus `disabled`; setelah reboot
firewall tidak dimuat lagi (terjadi di produksi sampai 8 Des 2026):
```bash
systemctl is-enabled ufw       # harus: enabled
sudo systemctl enable ufw      # bila hasilnya disabled
sudo ufw status verbose        # Default: deny (incoming)
```
**Tailscale melewati ufw.** Bila Tailscale terpasang, rantai `ts-input` miliknya dipasang sebelum aturan ufw dan menerima
semua lalu lintas di antarmuka `tailscale0` serta UDP 41641 dari mana saja (`sudo iptables -S INPUT` lalu
`sudo iptables -S ts-input`). Aturan `ufw allow in on tailscale0 ...` karena itu tidak membatasi apa pun. Batasi akses
antar-node dengan ACL Tailscale dan dengan alamat dengar layanan (Tahap 10.4).

---

## Tahap 2: Instalasi Node.js 22 LTS, PM2 & PostgreSQL

### 2.1 Install Node.js v22 LTS
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v # Pastikan v22.x.x
npm -v
```

Bila server yang sama menjalankan aplikasi lain yang bergantung pada Node lama (mis. addon native seperti `better-sqlite3` yang dikompilasi untuk Node 20), jangan ubah Node sistem. Pasang Node 22 dari tarball resmi nodejs.org (verifikasi checksum `SHASUMS256.txt`) ke folder terpisah, mis. `/home/amsdev/node22`, lalu isi `NODE_BIN_DIR=/home/amsdev/node22/bin` di `.env`. `deploy.sh` dan `ecosystem.config.js` akan memakainya untuk aplikasi ini saja (PM2 fork mode 1 instance).

### 2.2 Install PM2 Global
```bash
sudo npm install -g pm2
```

### 2.3 Install & Konfigurasi PostgreSQL
```bash
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

Buat database dan user khusus aplikasi:
```bash
sudo -u postgres psql
```
*Di dalam prompt PostgreSQL (`postgres=#`), jalankan perintah berikut (ganti `PasswordKuat123!` dengan password rahasia Anda):*
```sql
CREATE DATABASE luxenary_db;
CREATE USER lux_user WITH ENCRYPTED PASSWORD 'PasswordKuat123!';
GRANT ALL PRIVILEGES ON DATABASE luxenary_db TO lux_user;
ALTER DATABASE luxenary_db OWNER TO lux_user;
\q
```

---

## Tahap 3: Konfigurasi DNS & SSL Cloudflare (Tameng Luar)

Buka dashboard [Cloudflare](https://dash.cloudflare.com) untuk domain Anda:

### 3.1 Setup DNS Records (Hanya 2 Baris A Record)
Masuk ke menu **DNS** > **Records**, tambahkan:
1. **Domain Utama:**
   - **Type:** `A`
   - **Name:** `@`
   - **IPv4 address:** `IP_VPS_ANDA`
   - **Proxy status:** **Proxied (Awan Oranye)**
2. **Wildcard Subdomain (Untuk Semua Undangan Klien):**
   - **Type:** `A`
   - **Name:** `*`
   - **IPv4 address:** `IP_VPS_ANDA`
   - **Proxy status:** **Proxied (Awan Oranye)**

### 3.2 Setup Enkripsi SSL Cloudflare
Masuk ke menu **SSL/TLS** > **Overview**:
- Pilih mode enkripsi: **Full**. Caddyfile di Tahap 4.3 memakai `tls internal` untuk domain platform (sertifikat wildcard tidak bisa diterbitkan ACME tanpa tantangan DNS), dan Cloudflare mode **Full** menerima sertifikat itu. **Full (Strict)** menolaknya kecuali Anda memasang Cloudflare Origin Certificate di Caddy. Jangan pakai **Flexible**: Cloudflare menghubungi origin lewat HTTP, Caddy mengalihkan ke HTTPS, dan pengunjung terjebak redirect loop.

### 3.3 Konfigurasi Cloudflare Cache Rules (100% Edge Hit untuk Link Undangan WhatsApp)
Tamu undangan membuka tautan personal dengan parameter query (misal `https://luxvite.id/romeo-juliet?to=Bapak+Budi`). Agar Cloudflare Edge menyajikan HTML terpublikasi dari cache tanpa membebani server VPS:
1. Masuk ke **Caching** > **Cache Rules** > **Create Rule**.
2. **Rule Name:** `Undangan Publik Edge Cache`.
3. **When incoming requests match:**
   - Field: `URI Path` -> `does not start with` -> `/api/`
   - AND Field: `URI Path` -> `does not start with` -> `/dashboard/`
   - AND Field: `URI Path` -> `does not start with` -> `/admin/`
4. **Cache eligibility:** `Eligible for cache`.
5. **Edge TTL:** `Override origin` -> `7 days`.
6. **Browser TTL:** `Respect origin`.
7. **Cache Key Settings:**
   - Centang **Query string** -> Pilih **Ignore query string** (atau abaikan parameter `to` dan `v`).
   *Dengan aturan ini, seluruh 1,000 tamu yang mengklik tautan WhatsApp akan dilayani langsung oleh Cloudflare Edge (<20ms) dengan 0 query ke database PostgreSQL VPS Anda.*

---

## Tahap 4: Setup Caddy Web Server (Reverse Proxy & Auto SSL)

Caddy menggantikan Nginx karena Caddy **100% otomatis** mengelola SSL, On-Demand TLS untuk custom domain, dan sangat hemat memori (~30 MB RAM).

### 4.1 Matikan Nginx (Jika Terpasang Bawaan)
```bash
sudo systemctl stop nginx 2>/dev/null || true
sudo systemctl disable nginx 2>/dev/null || true
```

### 4.2 Install Caddy Resmi
```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install -y caddy
```

### 4.3 Konfigurasi Caddyfile Master
Buka file Caddyfile:
```bash
sudo nano /etc/caddy/Caddyfile
```
Hapus seluruh isi default, lalu isi dengan konfigurasi berikut *(ganti `domainanda.id` dengan nama domain asli Anda)*:

```caddyfile
# ------------------------------------------------------------------------------
# 1. Konfigurasi On-Demand TLS (Untuk Custom Domain Klien di Masa Depan)
# ------------------------------------------------------------------------------
{
    on_demand_tls {
        ask http://127.0.0.1:3001/api/public/resolve-custom-domain
    }
    # CF-Connecting-IP hanya dipercaya bila koneksi datang dari Cloudflare (https://www.cloudflare.com/ips-v4 dan
    # ips-v6). Port 443 terbuka untuk domain kustom, jadi tanpa ini siapa pun bisa menembak IP origin langsung dengan
    # header palsu dan mendapat kunci pembatas laju baru di setiap permintaan.
    servers {
        trusted_proxies static 173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22 141.101.64.0/18 108.162.192.0/18 190.93.240.0/20 188.114.96.0/20 197.234.240.0/22 198.41.128.0/17 162.158.0.0/15 104.16.0.0/13 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22 2400:cb00::/32 2606:4700::/32 2803:f800::/32 2405:b500::/32 2405:8100::/32 2a06:98c0::/29 2c0f:f248::/32
        client_ip_headers CF-Connecting-IP
    }
}

# ------------------------------------------------------------------------------
# 1b. Target CNAME Custom Domain Klien (record DNS only, tidak lewat Cloudflare)
# ------------------------------------------------------------------------------
cname.domainanda.id {
    # Caddy memakai sertifikat wildcard di bawah (CA internal) untuk subdomain yang tercakup; host ini butuh sertifikat publik sendiri.
    tls force_automate
    redir https://domainanda.id{uri} 301
}

# ------------------------------------------------------------------------------
# 2. Domain Utama & Seluruh Wildcard Subdomain Platform
# ------------------------------------------------------------------------------
domainanda.id, *.domainanda.id {
    # Di belakang proxy Cloudflare (mode SSL "Full"): sertifikat wildcard butuh tantangan DNS, jadi origin memakai CA internal Caddy.
    tls internal
    encode zstd gzip
    reverse_proxy 127.0.0.1:3001 {
        # {client_ip} = CF-Connecting-IP bila koneksi dari Cloudflare (trusted_proxies), selain itu alamat koneksi.
        header_up X-Real-IP {client_ip}
    }
}

# ------------------------------------------------------------------------------
# 3. Router Penangkap Otomatis untuk Seluruh Custom Domain Klien
# ------------------------------------------------------------------------------
https:// {
    tls {
        on_demand
    }
    encode zstd gzip
    reverse_proxy 127.0.0.1:3001 {
        # Domain kustom klien tidak lewat Cloudflare kita: IP klien adalah alamat koneksi, header Cloudflare palsu dibuang.
        header_up X-Real-IP {remote_host}
        header_up -CF-Connecting-IP
    }
}
```

Tulis `127.0.0.1:3001`, bukan `localhost:3001`. Aplikasi hanya mendengarkan di IPv4 loopback (`--hostname 127.0.0.1`), sedangkan di Ubuntu `localhost` juga mengarah ke `::1`; Caddy yang mengetuk `[::1]:3001` mendapat `connection refused` dan pengunjung melihat 502 Bad Gateway (ditemukan saat instalasi server `luxvite.id`, 3 Nov 2026).

Dengan dua blok di atas, setel `TRUSTED_PROXY="nginx"` di `.env` aplikasi (aplikasi hanya mempercayai `X-Real-IP`, yang selalu ditimpa Caddy). Urutan yang aman: ubah Caddy lebih dulu (`caddy validate`, lalu `systemctl reload caddy`), baru ubah `.env` dan restart aplikasi. Uji dengan 12 POST ke `/api/public/rsvp` memakai `X-Real-IP` palsu yang berbeda-beda: permintaan ke-11 harus 429 (header palsu diabaikan). Uji juga jalur langsung ke origin yang melewati Cloudflare: 32 POST ke `/api/security/csp-report` (batas 30/menit per IP) dengan `curl --resolve DOMAIN:443:IP_VPS -H "CF-Connecting-IP: <berganti tiap permintaan>"` harus berakhir 429; sebelum `trusted_proxies` dipasang (sampai 4 Nov 2026) ke-32 permintaan itu lolos. Bila `TRUSTED_PROXY=nginx` dipasang tanpa blok Caddy di atas, semua permintaan berbagi satu kunci pembatas laju. Daftar IP Cloudflare berubah sesekali; bandingkan dengan https://www.cloudflare.com/ips-v4 dan ips-v6 saat memeriksa server.

Simpan file (`CTRL + O`, lalu `Enter`, lalu `CTRL + X`), kemudian jalankan ulang Caddy:
```bash
sudo systemctl restart caddy
sudo systemctl enable caddy
```

---

## Tahap 5: Pemasangan Kode Program & Environment (.env)

### 5.1 Clone Repository ke Server
```bash
cd ~
git clone URL_REPOSITORY_ANDA luxenary-invite
cd ~/luxenary-invite
```

### 5.2 Siapkan Konfigurasi `.env`
Salin template konfigurasi:
```bash
cp .env.example .env
nano .env
```

Sesuaikan nilai variabel-variabel kunci berikut:
```env
# URL & Host
NEXT_PUBLIC_APP_URL="https://domainanda.id"
NEXT_PUBLIC_ROOT_DOMAIN="domainanda.id"
NEXTAUTH_URL="https://domainanda.id"

# Database PostgreSQL (Gunakan password yang dibuat di Tahap 2.3)
DATABASE_URL="postgresql://lux_user:PasswordKuat123!@localhost:5432/luxenary_db?schema=public"
# Ukuran pool koneksi (bawaan 10 per proses) diatur lewat DB_POOL_MAX; parameter URL connection_limit/pool_timeout tidak dipakai Prisma 7 + adapter pg.
# Hindari karakter @ dan # mentah di password (gunakan password acak heksadesimal).

# Kunci Enkripsi (Otomatis dibuat jika dibiarkan kosong, atau buat manual via openssl rand -base64 32)
AUTH_SECRET=""
NEXTAUTH_SECRET=""
CRON_SECRET=""
PIN_ENCRYPTION_KEY=""

# (Catatan: GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET sudah tidak diperlukan; autentikasi klien murni Email + Kata Sandi + OTP SMTP via Admin Settings)

# Penyimpanan Cloudflare R2 (Sangat Direkomendasikan)
STORAGE_PROVIDER="r2"
S3_ENDPOINT="https://ACCOUNT_ID_ANDA.r2.cloudflarestorage.com"
S3_BUCKET_NAME="nama-bucket-r2-anda"
S3_ACCESS_KEY="access-key-r2"
S3_SECRET_KEY="secret-key-r2"
S3_CUSTOM_DOMAIN="https://cdn.domainanda.id"

# Opsional: Distributed Redis Rate Limiter (Upstash Serverless Redis)
# Melepaskan beban disk I/O PostgreSQL saat lonjakan ribuan tamu WhatsApp
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""

# Opsional: Centralized Error Monitoring (Sentry)
# Notifikasi error otomatis saat terjadi exception runtime di backend
SENTRY_DSN=""
```
Simpan file (`CTRL + O`, `Enter`, `CTRL + X`).

---

## Tahap 6: Migrasi Database & Seeding Data Awal

Jalankan sinkronisasi skema database dan pengisian katalog tema & akun admin:
```bash
# 1. Install dependensi persis sesuai package-lock.json
npm ci

# 2. Buat seluruh tabel (29+ migrasi) di database kosong
npx prisma generate
npx prisma migrate deploy

# 3. Seed: pengaturan platform bawaan, preset musik, dan akun Super Admin dari SEED_ADMIN_* (tidak menyentuh tema)
npx prisma db seed

# 4. Daftarkan katalog tema dari folder themes/ ke database
npm run themes:sync
```
Langkah ini opsional bila Anda langsung menjalankan `./deploy.sh` di Tahap 7, karena skrip itu menjalankan keempatnya. Diuji 29 Okt 2026 dari clone bersih `main` ke database kosong: migrasi tanpa selisih skema, seed membuat 116 pengaturan dan admin, sinkron tema mendaftarkan 44 tema.

> **Pindah dari server lama (opsional).** Bila ada data produksi lama: pulihkan dump PostgreSQL sebelum `migrate deploy`, salin `public/uploads/` (atau tetap pakai bucket R2 yang sama), lalu setelah deploy jalankan `npx tsx scripts/rebuild-builder-masters.ts --apply` (master tema builder hanya ada di disk, bukan di git) dan `npx tsx scripts/republish-published.ts --apply` (HTML undangan terbit dibangun ulang dengan mesin terbaru). Tanpa data lama, lewati langkah ini.
> **Akun Super Admin Awal (tanpa kredensial bawaan):**  
> Seed hanya membuat akun jika `SEED_ADMIN_EMAIL` diset di `.env` (opsional: `SEED_ADMIN_PASSWORD` minimal 5 karakter, `SEED_ADMIN_USERNAME`, `SEED_ADMIN_NAME`).  
> Jika `SEED_ADMIN_PASSWORD` kosong, seed membuat password acak dan **menampilkannya sekali** di output terminal; simpan segera.  
> - **URL Admin:** `https://domainanda.id/admin/login`  
> Setiap kali seed berjalan, akun admin yang masih memakai password lama `admin123` dinonaktifkan (hash dikosongkan, sesi dicabut) dan dilaporkan dengan `🚨` di output. Atur ulang dengan `npx tsx scripts/set-admin-password.ts <email>`; kredensial baru ditulis ke berkas ber-izin 600 di home pengguna dan tidak dicetak.

---

## Tahap 7: Eksekusi Deploy Otomatis (`./deploy.sh`)

> [!IMPORTANT]
> **Aplikasi hanya boleh dijangkau lewat Caddy.** `ecosystem.config.js` menjalankan `next start --hostname 127.0.0.1`, sehingga port 3001 hanya mendengarkan di loopback. Tanpa itu Next mendengarkan di semua antarmuka dan siapa pun dapat memanggil `http://IP_VPS:3001` langsung, melewati Caddy dan Cloudflare serta memalsukan `X-Real-IP` untuk melewati pembatas laju. `deploy.sh` membuat ulang proses PM2 bila `ss -ltn` masih menunjukkan port 3001 terbuka ke jaringan. Periksa setelah deploy dari mesin lain: `curl -m 5 http://IP_VPS:3001/api/health` harus gagal, sedangkan `https://DOMAIN/api/health` harus 200. Sebagai lapisan kedua, blokir 3001 di firewall (mis. `ufw deny 3001/tcp`) dan hanya buka 22, 80, 443; itu keputusan operator server, bukan bagian `deploy.sh`.

> [!NOTE]
> **Rotasi password database (`scripts/rotate-db-password.sh`).** Password user PostgreSQL harus sama di dua tempat: PostgreSQL dan `DATABASE_URL` di `.env`. Skrip ini mengganti keduanya sekaligus, membuat backup `pg_dump` lebih dulu, menguji login, restart, kesehatan aplikasi, dan backup lewat aplikasi, lalu **memulihkan password dan `.env` lama secara otomatis** bila ada langkah yang gagal. Password baru (32 heksadesimal) dibuat di server dan tidak pernah dicetak. Jalankan dari Mac di folder proyek: pemeriksaan saja `ssh -i KUNCI.pem USER@HOST 'DRY_RUN=1 bash -s' < scripts/rotate-db-password.sh`, ganti sungguhan `ssh -i KUNCI.pem USER@HOST 'CONFIRM=ya bash -s' < scripts/rotate-db-password.sh`. Tanpa salah satu variabel itu skrip menolak berjalan. Diuji pada klaster PostgreSQL sementara dengan autentikasi `scram-sha-256` (27 pemeriksaan: sukses, gagal setelah password diganti, password `.env` salah, aplikasi tidak sehat sebelum rotasi, dan rotasi berturut-turut).

Jalankan skrip deploy yang telah dioptimasi untuk server 2GB:
```bash
chmod +x deploy.sh
./deploy.sh
```

Skrip ini akan otomatis:
0. Berhenti di awal bila `node`, `npm`, `npx`, `pg_dump`, `openssl`, atau `curl` belum terpasang, dan memperingatkan bila `ffmpeg` tidak ada atau rusak (tanpa ffmpeg video/musik unggahan tidak dikompresi dan video HEVC iPhone tidak dikonversi).
1. Memeriksa & membuat kunci rahasia acak (`AUTH_SECRET`, `CRON_SECRET`, dll) jika masih kosong.
2. Menjalankan `npm ci` dan `npx prisma generate`.
3. Membangun Next.js produksi ke direktori build baru dengan proteksi memori: `NODE_OPTIONS="--max-old-space-size=1536" npm run build` (build gagal = database tidak disentuh, rilis lama tetap jalan).
4. `npx prisma migrate deploy`, seed, `npm run themes:sync`, dan pra-kompilasi demo tema.
5. Membangun ulang HTML undangan terbit (`refresh-theme-drafts.ts --apply --keep-drafts`).
6. Menyalakan atau me-reload aplikasi via PM2 (`ecosystem.config.js`, port 3001 hanya di 127.0.0.1).
7. Memasang crontab pemeliharaan (Tahap 8) dan menjalankan `scripts/smoke-test.sh`.

> **Deploy pertama di database kosong:** log build memuat `The table public.admin_settings does not exist` dari halaman statis. Itu wajar: `deploy.sh` sengaja membangun sebelum migrasi (build gagal tidak boleh menyentuh database), sehingga halaman itu memakai nilai bawaan yang sama dengan seed. Tidak muncul lagi pada deploy berikutnya.

### Thumbnail Katalog Tema (Deploy Pertama)
`public/demo/` tidak ada di git (keputusan 27 Okt 2026), jadi server baru menampilkan katalog tema sebagai kartu nama tanpa gambar sampai thumbnail tersedia. Salin dari komputer yang memilikinya (sekitar 6 MB), dijalankan dari folder proyek di komputer lokal:
```bash
rsync -av --include='*/' --include='thumbnail_*.webp' --exclude='*' public/demo/ USER@HOST:~/luxenary-invite/public/demo/
```
Atau buat di server bila Chrome terpasang: `npx tsx scripts/generate-all-thumbnails.ts`. Landing page hanya menampilkan tema pernikahan yang thumbnail-nya lengkap.

### Setup PM2 Auto-Start Saat VPS Reboot:
Agar aplikasi otomatis menyala kembali jika server VPS mengalami restart/reboot:
```bash
pm2 startup
# Jalankan baris perintah 'sudo env PATH=...' yang muncul di layar terminal Anda
pm2 save
```

---

## Tahap 8: Setup Cron Job Pemeliharaan Otomatis

**Tidak perlu diisi manual.** `deploy.sh` memasang (dan pada tiap deploy menyelaraskan ulang) jadwal berikut, dengan secret disimpan di `data/.cron-auth` (izin 600) agar tidak tampil di `crontab -l`:
- 02.00: `POST /api/cron/cleanup` (data kedaluwarsa, arsip, pembersihan media)
- 03.00: `scripts/cron-backup.sh` (snapshot database, unggah off-site ke `S3_BACKUP_BUCKET_NAME`, lapor ke `HEALTHCHECK_BACKUP_PING_URL`)
- tiap menit: `scripts/health-watch.sh` (restart bila `/api/health` tidak merespons 3 kali)

Verifikasi setelah deploy pertama:
```bash
crontab -l
bash scripts/cron-backup.sh && echo "backup OK"
```
Jangan menambah baris `curl ... Bearer <secret>` sendiri: secret menjadi terbaca di daftar proses, dan endpoint backup hanya menerima `POST` di port 3001.

Dengan `STORAGE_PROVIDER=r2` (atau `s3`), `cron-backup.sh` menganggap backup sehat hanya bila snapshot juga terunggah off-site, jadi skrip ini keluar dengan kode 1 selama `S3_BACKUP_BUCKET_NAME` kosong walaupun snapshot lokal berhasil dibuat; buat bucket R2 privat terpisah dan isi variabel itu sebelum produksi. Dengan `STORAGE_PROVIDER=local` snapshot hanya disimpan di disk dan dilaporkan sehat. Lihat `logs/cron-backup.log` untuk alasannya. Bila log berisi `Unauthorized`, `data/.cron-auth` tidak sama dengan `CRON_SECRET` di `.env`: jalankan ulang `./deploy.sh` (sebelum 29 Okt 2026 skrip memotong `=` di akhir secret base64 buatannya sendiri sehingga setiap cron ditolak 401).

---

## Tahap 9: Checklist Verifikasi Pasca-Deploy

Buka peramban (browser) Anda dan uji beberapa hal berikut:
1. **Akses Web Utama:** Buka `https://domainanda.id` (Pastikan berlogo gembok HTTPS aman).
2. **Login Portal Admin:** Buka `https://domainanda.id/admin/login` dengan akun Super Admin dari langkah seed (email = `SEED_ADMIN_EMAIL`, password = `SEED_ADMIN_PASSWORD` atau password acak yang tercetak saat seed).
3. **Pengaturan Identitas Platform:** Di dasbor Admin > Tab **Platform**, ubah nama platform, kontak WhatsApp, dan email dukungan resmi Anda.
4. **Uji Demo Tema:** Buka `https://domainanda.id/demo` dan buka salah satu tema (misal `kalandra`).
5. **Uji Subdomain:** Buat 1 pesanan undangan uji coba dan terbitkan ke subdomain (misal `tes-link.domainanda.id`). Pastikan link terbuka tanpa kendala SSL.

---

## Panduan Pembaruan Kode Selanjutnya (Update/Maintenance)

Jika di kemudian hari Anda melakukan update kode dari komputer lokal dan melakukan `git push` ke GitHub, cara memperbarui server produksi sangat praktis karena skrip `./deploy.sh` sudah otomatis menjalankan `git pull origin main`:

```bash
cd ~/luxenary-invite
./deploy.sh
```
*Skrip akan otomatis menarik kode terbaru dari GitHub (`git pull origin main`), memperbarui dependensi, migrasi database, me-rebuild Next.js, dan me-reload PM2 secara zero-downtime!*

---

## Tahap 10: Server Aplikasi Tambahan (Replika)

Sejak 18 Nov 2026 aplikasi dapat dijalankan di lebih dari satu server di belakang satu pembagi beban. Satu server tetap
**utama**; server lain berperan **replika** (`LUX_SERVER_ROLE=replica`). Rancangan lama dengan folder bersama NFS dan
symlink tidak dipakai.

```
                [ Pengunjung ]
                      │
   [ Pembagi beban: Caddy di server utama (10.3) ]
          │ /admin, /api/admin           │ sisanya
          ▼                              ▼
   [ Server utama ] ◄──── sama ────► [ Replika ]
          │                              │
          ├──── PostgreSQL (satu, di server utama atau terkelola) ────┤
          ├──── R2 publik: unggahan klien, foto kenangan, portofolio ─┤
          └──── R2 privat shared/: berkas buatan aplikasi ───────────┘
```

### 10.1 Apa yang dibagi dan bagaimana
| Data | Tempat | Keterangan |
|---|---|---|
| Akun, pesanan, undangan, RSVP | PostgreSQL | Semua server memakai `DATABASE_URL` yang sama. |
| Piring undangan (salinan master beku) | PostgreSQL `invitation_drafts` | Sebelumnya `data/drafts/` di disk. |
| Unggahan klien (termasuk undangan DRAFT), foto kenangan | R2 publik | `STORAGE_PROVIDER=r2`. |
| Master Theme Builder, aset ornamen, font Google, aset demo, musik, logo/favicon, foto uji, arsip undangan | Disk server penulis + R2 privat `shared/<path>` + tabel `shared_files` | Setiap server menarik berkas yang ditulis server lain (`lib/sharedFiles.ts`); arsip dapat ditulis replika. |
| HTML terbit (`public/published/`) dan HTML demo (`public/demo/<id>/index.html`) | Cache di disk tiap server | Dibangun ulang bila versinya di `render_versions` berbeda. |

### 10.2 Aturan wajib
1. **Panel admin hanya di server utama.** Unggahan admin ditulis ke disk server yang melayaninya; hanya server utama yang
   menyalinnya ke replika. Replika menjawab `/admin` dan `/api/admin` dengan 503 agar salah arah ketahuan.
2. **Deploy server utama lebih dulu.** Migrasi dijalankan server utama; `deploy.sh` di replika berhenti bila
   `prisma migrate status` masih menunjukkan migrasi tertunda.
3. **Cron pemeliharaan dan backup hanya di server utama.** `deploy.sh` replika hanya memasang pemantau health dan
   `scripts/sync-shared-files.ts` tiap menit.
4. **Migrasi hanya boleh menambah** (tabel, kolom nullable, kolom ber-`DEFAULT`). Menghapus, mengganti nama, mengubah tipe,
   atau menambah nilai enum dipecah menjadi beberapa rilis (expand/contract), karena kode lama tetap berjalan di server lain
   selama deploy. `scripts/check-migrations.ts` menolak deploy bila aturan ini dilanggar; migrasi tahap penghapusan yang
   kodenya sudah tidak memakai objek itu sejak rilis sebelumnya ditandai baris `-- lux:contract <alasan>`.
5. **Database tidak boleh terbuka ke internet.** Replika di luar jaringan server utama tersambung lewat jaringan privat
   terenkripsi (WireGuard/Tailscale), bukan port 5432 publik. ufw tidak menyaring lalu lintas Tailscale (Tahap 1.3), jadi
   batasnya ACL Tailscale, `listen_addresses`, dan `pg_hba.conf` (10.4).
6. **Koneksi SSE tidak ikut dibagi rata.** Stream Layar Sapa TV, galeri kenangan, dan status pembayaran terbuka selama
   acara berlangsung. Rute ini dilayani server utama dan baru pindah ke replika bila server utama tidak sehat (10.6
   langkah 5).

### 10.3 Peran server bantuan dan syarat jaringan
Rancangan yang disepakati pemilik (8 Des 2026): server utama (VPS) tetap melayani lebih dulu; server bantuan di rumah
(homelab) menerima limpahan saat server utama penuh, mengambil pekerjaan berat yang bisa diarahkan ke sana, dan menjadi
cadangan bila server utama sedang deploy.

- **Tanpa IP statis.** Homelab cukup tersambung ke Tailscale. Caddy di server utama menjangkaunya lewat alamat Tailscale
  `100.x.y.z`; pengunjung tidak pernah tersambung langsung ke rumah. Cloudflare Tunnel dan Cloudflare Load Balancer tidak
  diperlukan.
- **Pembagi beban gratis = Caddy di server utama.** Database tetap satu di server utama; bila server utama mati, replika
  juga tidak dapat melayani. Pembagi beban berbayar di depan dua server tidak menambah ketahanan selama database belum
  dipindah.
- **Spesifikasi (rencana: RAM 32 GB, SSD/NVMe).** Membantu enkode ffmpeg, Chrome headless, dan banyak proses sekaligus. Tidak
  memperpendek jeda database: setiap query dari replika menempuh Tailscale ke server utama. Diukur 8 Des 2026 dari VPS:
  35 ms per bolak-balik untuk node rumah dengan koneksi langsung, 44 ms untuk node yang lewat relay DERP Singapura. Kode
  belum mendukung salinan database khusus baca.
- **Ukur sebelum memasang:** dari server utama jalankan `tailscale ping -c 10 <nama-node>`. Hasil `via <ip>:<port>` berarti
  koneksi langsung; `via DERP(...)` berarti lewat relay (lebih lambat dan bergantung pada relay).
- **Perangkat:** kabel LAN (bukan Wi-Fi) dan UPS. Kecepatan **upload** internet rumah menentukan seberapa cepat hasil kerja
  homelab (mis. video hasil enkode) sampai ke R2.
- **Yang tidak bisa dikerjakan replika tanpa ubah kode:** rute admin (`proxy.ts` menjawab 503 untuk `/admin` dan
  `/api/admin` di replika), termasuk enkode ffmpeg musik admin (`/api/admin/music`), aset demo tema
  (`/api/admin/themes/[id]/demo-asset`), video template kartu (`/api/admin/card-templates/video`), dan antrean thumbnail
  Chrome (`lib/themeThumbnailJob.ts`). Memindahkannya ke homelab butuh antrean pekerjaan di database yang diambil worker
  homelab; rancang setelah beban terukur. Enkode video/audio unggahan klien (`POST /api/client/upload`) bisa diarahkan ke
  homelab lewat Caddy (10.6 langkah 5).

### 10.4 Keamanan jaringan: ACL Tailscale dan PostgreSQL
Kerjakan sebelum replika dinyalakan. Urutan ini juga melindungi server utama dari perangkat tailnet lain yang hilang atau
disusupi, jadi langkah 1 boleh dikerjakan sebelum homelab ada.

1. **ACL Tailscale** (konsol admin Tailscale → Access controls). Beri tag pada server, lalu izinkan hanya jalur yang perlu.
   Contoh:
   ```json
   {
     "tagOwners": {
       "tag:lux-utama":   ["autogroup:admin"],
       "tag:lux-replika": ["autogroup:admin"]
     },
     "acls": [
       { "action": "accept", "src": ["tag:lux-replika"], "dst": ["tag:lux-utama:5432"] },
       { "action": "accept", "src": ["tag:lux-utama"],   "dst": ["tag:lux-replika:3001", "tag:lux-replika:22"] },
       { "action": "accept", "src": ["autogroup:member"], "dst": ["autogroup:self:*"] }
     ]
   }
   ```
   Kebijakan ini menggantikan kebijakan bawaan "semua boleh ke semua". Baris ketiga mempertahankan akses antar-perangkat
   pribadi pemilik, tetapi perangkat pribadi tidak lagi bisa menjangkau server bertag; tambahkan baris eksplisit bila perlu
   (mis. laptop ke `tag:lux-utama:22`). Periksa node lain di tailnet (mis. node agen dan homelab lain) dan tulis jalur yang
   mereka butuhkan sebelum menyimpan. Pasang tag dari konsol (Machines → menu mesin → Edit ACL tags): `tag:lux-utama` untuk
   VPS (`luxvite-utama`) dan `tag:lux-replika` untuk homelab. Jangan memakai `tailscale up --advertise-tags` tanpa
   mengulang flag yang sudah aktif, karena perintah itu mengatur ulang flag lain. Uji dengan `tailscale ping`, lalu hapus
   perangkat yang lama tidak aktif dari daftar mesin.
2. **PostgreSQL di server utama mendengar di alamat Tailscale-nya juga.** `/etc/postgresql/17/main/postgresql.conf`:
   ```
   listen_addresses = 'localhost,100.100.104.38'
   ```
   Alamat VPS saat ini `100.100.104.38` (`tailscale ip -4`). Port 5432 tetap tidak terbuka ke internet karena tidak
   mendengar di alamat publik.
3. **Pengguna database khusus replika**, supaya aksesnya bisa dicabut tanpa mengganggu server utama:
   ```bash
   sudo -u postgres psql -c "CREATE ROLE lux_replika LOGIN PASSWORD '<sandi acak>' IN ROLE lux_user;"
   ```
   `IN ROLE lux_user` mewariskan hak tabel milik `lux_user`. Migrasi tetap hanya dijalankan server utama.
4. **`pg_hba.conf` hanya untuk alamat replika** (`/etc/postgresql/17/main/pg_hba.conf`, di bawah baris
   `host all all ::1/128`). SSL dan `scram-sha-256` sudah aktif di produksi (`show ssl` = `on`):
   ```
   hostssl  luxenary_db  lux_replika  100.x.y.z/32  scram-sha-256
   ```
   Lalu `sudo systemctl restart postgresql` dan periksa `sudo ss -tlnp | grep 5432` (harus `127.0.0.1`, `[::1]`, dan alamat
   Tailscale saja).
5. **Uji dari replika:** `psql "postgresql://lux_replika:<sandi>@100.100.104.38:5432/luxenary_db?sslmode=require" -c 'select 1'`.
   Dari perangkat tailnet lain koneksi yang sama harus gagal.

### 10.5 `.env` replika
Salin `.env` server utama, lalu ubah:
```bash
LUX_SERVER_ROLE="replica"
LUX_SERVER_NAME="homelab"          # unik per replika; tampil di header X-Lux-Server
LB_DRAIN_SECONDS="10"              # >= jeda cek kesehatan Caddy; isi juga di .env server utama
LUX_BIND_HOST="100.x.y.z"          # alamat Tailscale replika ini (tailscale ip -4); hanya 127.0.0.1 atau 100.64.0.0/10
DATABASE_URL="postgresql://lux_replika:...@100.100.104.38:5432/luxenary_db?sslmode=require"   # pengguna dari 10.4
```
Nilai berikut **wajib sama** dengan server utama: `AUTH_SECRET`/`NEXTAUTH_SECRET`, `PIN_ENCRYPTION_KEY`, `CRON_SECRET`,
`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (dibuat otomatis oleh `deploy.sh` server utama), seluruh `S3_*` termasuk
`S3_BACKUP_BUCKET_NAME`, dan `NEXT_PUBLIC_*`.

### 10.6 Langkah pemasangan replika
1. Tahap 1–2 (Node 22, PM2, ffmpeg, Chrome). PostgreSQL dan Caddy publik tidak diperlukan bila pembagi beban berada di depan.
2. Clone repo ke `~/luxenary-invite`, isi `.env` seperti 10.5.
3. Jalankan `./deploy.sh`. Di replika skrip ini: build, menolak jalan bila ada migrasi tertunda, mengosongkan cache HTML
   terbit/demo, menarik berkas bersama, reload PM2, smoke test, lalu memasang cron replika.
4. Batasi port aplikasi replika. `LUX_BIND_HOST` (10.5) membuat Next hanya mendengar di alamat Tailscale, jadi 3001 tidak
   terbuka ke LAN rumah maupun internet. Siapa yang boleh menjangkaunya di tailnet diatur ACL (10.4 langkah 1:
   `tag:lux-utama` → `tag:lux-replika:3001`); aturan `ufw allow in on tailscale0 ...` tidak berpengaruh (Tahap 1.3).
   Pasang ufw di replika seperti Tahap 1.3, cukup dengan OpenSSH (80/443 tidak perlu karena replika tidak menerima
   pengunjung langsung). Periksa dari perangkat lain di LAN rumah: `curl -m 5 http://<ip-lan-homelab>:3001/api/health`
   harus gagal.
5. Pembagi beban di Caddyfile server utama. Server utama melayani lebih dulu (`lb_policy first`); replika menerima
   permintaan baru hanya saat server utama sedang menangani lebih dari N permintaan bersamaan (`unhealthy_request_count`,
   tentukan N lewat 10.7) atau saat server utama tidak sehat (deploy membuat `/api/health` menjawab 503 `draining`).
   Ganti `100.x.y.z` dengan alamat Tailscale replika:
   ```
   (lux_upstreams) {
       health_uri /api/health
       health_interval 5s
       health_timeout 3s
       fail_duration 30s
   }

   luxvite.id, *.luxvite.id {
       tls internal
       encode zstd gzip

       # Panel admin hanya di server utama (replika menjawab 503).
       @admin path /admin /admin/* /api/admin /api/admin/*
       handle @admin {
           reverse_proxy 127.0.0.1:3001 {
               header_up X-Real-IP {client_ip}
           }
       }

       # SSE: server utama; replika hanya cadangan. Tanpa batas jumlah permintaan karena stream terbuka berjam-jam.
       # localhost:3001 (bukan 127.0.0.1:3001) agar stream tidak ikut hitungan permintaan blok terakhir.
       @sse path /api/sse/* /api/payments/status-stream/*
       handle @sse {
           reverse_proxy localhost:3001 100.x.y.z:3001 {
               header_up X-Real-IP {client_ip}
               import lux_upstreams
               lb_policy first
           }
       }

       # Opsional: unggahan klien (enkode ffmpeg) dikerjakan replika lebih dulu.
       @upload path /api/client/upload
       handle @upload {
           reverse_proxy 100.x.y.z:3001 127.0.0.1:3001 {
               header_up X-Real-IP {client_ip}
               import lux_upstreams
               lb_policy first
           }
       }

       handle {
           reverse_proxy 127.0.0.1:3001 100.x.y.z:3001 {
               header_up X-Real-IP {client_ip}
               import lux_upstreams
               lb_policy first
               lb_try_duration 5s
               unhealthy_request_count 40
           }
       }
   }
   ```
   Blok `https://` (custom domain klien, On-Demand TLS) diberi `handle` yang sama, dengan `header_up X-Real-IP {remote_host}`
   dan `header_up -CF-Connecting-IP` seperti aslinya. Tanpa itu trafik custom domain tidak pernah sampai ke replika.
   Catatan:
   - **Kenapa SSE dipisah:** stream yang terbuka lama akan terhitung sebagai permintaan bersamaan. Layar TV dan galeri
     kenangan yang dibuka tamu selama acara bisa membuat server utama terus dianggap penuh, sehingga semua pengunjung baru
     terlempar ke replika. SSE yang dilayani replika juga bergantung pada internet rumah dan koneksi `LISTEN` replika ke
     database lewat Tailscale. Dengan replika sebagai cadangan, stream tersambung ulang ke replika saat server utama
     deploy, dan event tetap sampai karena NOTIFY lewat database yang sama.
   - **Hitungan permintaan dibagi per alamat dial, bukan per blok.** Caddy menyimpan status upstream (termasuk jumlah
     permintaan yang sedang berjalan) di pool global berkunci string alamat (`modules/caddyhttp/reverseproxy/hosts.go`:
     `hosts.LoadOrStore(u.String(), host)`). Bila blok SSE memakai `127.0.0.1:3001` seperti blok terakhir, stream tetap
     ikut terhitung. Karena itu blok SSE memakai `localhost:3001`. Di VPS `localhost` diresolusi ke `::1` lalu
     `127.0.0.1`; `::1` ditolak seketika dan Caddy tersambung ke `127.0.0.1` (diuji: `curl http://localhost:3001/api/health`
     200). Alamat replika sama di kedua blok, jadi stream yang pindah ke replika saat server utama deploy ikut terhitung di
     replika selama itu.
   - **N berlaku untuk setiap upstream di blok itu, termasuk replika.** Bila server utama dan replika sama-sama menangani N
     permintaan, permintaan baru menunggu `lb_try_duration` lalu dijawab 503 `no upstreams available`. Batas per server yang
     berbeda hanya bisa lewat konfigurasi JSON (`max_requests` per upstream); Caddyfile tidak punya sub-arahan untuk itu.
   - **Rute unggahan:** berkas mengalir server utama → replika lewat Tailscale, lalu replika mengunggah hasilnya ke R2 dengan
     kecepatan upload rumah. Pakai bila upload rumah cukup besar; bila tidak, hapus blok `@upload`.
   - **Alternatif pembagian tetap:** `lb_policy weighted_round_robin 3 1` (utama 3 bagian, replika 1) bila ingin replika
     selalu ikut melayani. `least_conn` membagi rata dan tidak cocok karena replika lebih lambat per query database.
   - Contoh di atas sudah divalidasi dengan Caddy 2.11.7 (`caddy validate`, 8 Des 2026).

   Uji dengan `sudo caddy validate --config /etc/caddy/Caddyfile`, lalu `sudo systemctl reload caddy`. Header `X-Lux-Server`
   pada respons menunjukkan server yang melayani.
6. Deploy otomatis: isi `REPLICA_HOSTS="luxenary@100.x.y.z"` di `.env` server utama dan pasang kunci SSH server utama di
   replika; `deploy.sh` server utama men-deploy replika setelah dirinya berhasil (log `logs/deploy-replica-<ip>.log`).
7. Uji: buka `/demo/<tema builder>` dan satu undangan terbit lewat replika; ubah demo di admin (server utama), lalu muat
   ulang lewat replika dan pastikan perubahannya tampil.

### 10.7 Menentukan batas overflow (N)
Angka 40 di contoh belum diukur. Tentukan dengan uji beban terhadap server uji yang spesifikasinya sama dengan server utama
(jangan terhadap produksi yang sedang melayani klien):
1. Pilih halaman yang paling sering dibuka tamu (undangan terbit) dan satu rute API ringan.
2. Naikkan jumlah permintaan bersamaan bertahap (10, 20, 40, 80) dengan alat uji beban seperti `oha` atau `hey`, sambil
   mencatat p95 waktu respons dan pemakaian CPU.
3. Ambil jumlah bersamaan tepat sebelum p95 melonjak atau CPU menempel 100%, lalu pakai sekitar 70% dari angka itu sebagai N.
4. Uji ulang setelah memasang replika: pada beban di atas N, header `X-Lux-Server` harus mulai menunjukkan nama replika.

### 10.8 Batas yang diketahui
- Replika bergantung pada server utama untuk database: bila server utama mati, replika ikut tidak dapat melayani.
- Setiap query dari replika ke database menempuh jaringan antar server; ukur jedanya sebelum memakai server di lokasi jauh
  (10.3: 35–44 ms dari VPS ke node rumah).
- Rute admin dan pekerjaan admin (ffmpeg musik/aset demo/video template, thumbnail Chrome) hanya berjalan di server utama
  (10.3).
- Event SSE tidak disimpan. Klien yang terputus saat berpindah server tidak menerima event selama jeda itu; Layar Sapa TV
  membetulkan angka hadir setelah tersambung lagi (SYSTEM_ARCHITECTURE butir 140), galeri kenangan belum diperiksa untuk
  hal yang sama.
- Cache memori per proses (pengaturan 30–60 detik, resolusi slug/subdomain 60 detik) dapat basi sebentar di server lain.
- Berkas yang diletakkan manual di disk server utama (mis. scp foto demo) baru sampai ke replika setelah
  `npx tsx scripts/share-existing-files.ts --apply` (dijalankan otomatis setiap deploy server utama).

### 10.9 Urutan aktivasi server bantuan (ringkas)
| # | Langkah | Di mana | Bukti selesai |
|---|---|---|---|
| 1 | ACL Tailscale + tag, hapus perangkat lama | Konsol Tailscale | `tailscale ping` replika ↔ utama berhasil; ponsel/laptop tidak bisa menjangkau `luxvite-utama:5432` |
| 2 | Pasang homelab: Ubuntu, Tailscale, ufw (Tahap 1.3, hanya OpenSSH), Node 22, PM2, ffmpeg, Chrome | Homelab | `tailscale ping` dari VPS `via <ip>:<port>` (langsung) |
| 3 | `listen_addresses`, `lux_replika`, `pg_hba.conf` | Server utama | `psql ... sslmode=require` dari replika berhasil, dari node lain gagal |
| 4 | `.env` replika (10.5), `./deploy.sh` | Homelab | Smoke test lulus; `curl http://100.x.y.z:3001/api/health` dari VPS 200 |
| 5 | Uji beban, tetapkan N (10.7) | Server uji | Angka N tercatat |
| 6 | Caddy overflow, kedua blok (10.6 langkah 5) | Server utama | `caddy validate` lulus; `X-Lux-Server` menunjukkan replika saat beban > N |
| 7 | `REPLICA_HOSTS` untuk deploy otomatis | Server utama | Deploy berikutnya menulis `logs/deploy-replica-<ip>.log` |
| 8 | Uji Layar Sapa TV saat server utama deploy | Keduanya | Layar tersambung ulang (ke replika), angka hadir tepat |
