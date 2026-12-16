# DOKUMENTASI RESMI: CRON JOB & PEMELIHARAAN OTOMATIS
**Luxenary Invite Platform — Pembersihan Data Kadaluarsa, Retensi Storage, & Snapshot Database Otomatis**

Dokumen ini membedah arsitektur operasional tugas terjadwal (*Scheduled Tasks / Cron Jobs*) pada platform Luxenary Invite, mencakup siklus pembersihan data usang, retensi media foto tamu, daur ulang subdomain, serta pencadangan database berkala.

---

## 1. Arsitektur Pemeliharaan Otomatis

Crontab server memanggil 3 endpoint cron (`cleanup` 02:00, `backup` 03:00, `reconcile-payments` tiap 10 menit) lewat skrip di `scripts/`, ditambah `scripts/health-watch.sh` tiap menit. Diagram di bawah hanya menggambarkan cleanup dan backup; rekonsiliasi dijelaskan di butir 6 bagian 2.

```mermaid
flowchart TD
    subgraph CronTrigger [Pemicu Terjadwal: Crontab VPS / Eksternal]
        A1[Setiap Pukul 02:00 Pagi] -->|POST /api/cron/cleanup| B1[Endpoint Pembersihan Otomatis]
        A2[Setiap Pukul 03:00 Pagi] -->|POST /api/cron/backup| B2[Endpoint Auto-Backup Database]
    end

    subgraph AuthGuard [Lapisan Keamanan Otorisasi]
        B1 & B2 --> C{Cek Header Authorization}
        C -->|Bearer CRON_SECRET Valid| D[Izinkan Eksekusi Proses]
        C -->|Admin Session Valid| D
        C -->|Token Salah / Kosong| E[Tolak: 401 Unauthorized]
    end

    subgraph TaskCleanup [Eksekusi Pembersihan (/api/cron/cleanup)]
        D --> F[1. Transisi Status EVENT_FINISHED & Peringatan H-3]
        D --> G[2. Daur Ulang Subdomain & Purge Free Draft > retention_free_draft_days]
        D --> H[3. Verifikasi Arsip NAS Sebelum purgeGuestMemories + $transaction ARCHIVED]
        D --> I[4. Hapus Order PENDING/EXPIRED/FAILED > retention_order_days]
        D --> J[5. Kegagalan Total/Parsial -> sendCronFailureAlertEmail ke SUPER_ADMIN]
    end

    subgraph TaskBackup [Eksekusi Pencadangan (/api/cron/backup)]
        D --> K[Cek Setting: backup_auto_enabled == true]
        K --> L[Eksekusi pg_dump Format Custom .dump]
        L --> M[Rotasi Retensi: Pertahankan backup_retention_count Terbaru]
        M --> N[Kegagalan -> sendCronFailureAlertEmail ke SUPER_ADMIN]
    end
```

---

## 2. Spesifikasi Endpoint `/api/cron/cleanup`

Endpoint ini bertugas menjaga performa database dan kapasitas storage agar tetap ramping, cepat, dan terhindar dari data sampah (*orphaned data*).

### A. Autentikasi & Keamanan
- **Metode:** `POST`
- **Header:** `Authorization: Bearer <CRON_SECRET>` (crontab membacanya dari `data/.cron-auth`), **atau** sesi admin dengan izin modul `invitations`.
- Permintaan tanpa salah satu dari keduanya ditolak 401. Di production tanpa `CRON_SECRET`, endpoint hanya terbuka untuk sesi admin.
- `?dryRun=true` menjalankan cleanup tanpa mengubah data.

### B. Tahapan Pembersihan yang Dilakukan:
1. **Pembersihan Siklus Hidup Terpadu & Urutan Aman Arsip (Single Unified Lifecycle Cleanup):**
   - Mencari undangan yang telah melewati masa simpan pasca acara berdasarkan empat jam retensi terpisah dari acara utama pada zona waktu acara (`subdomain_grace_days`, `retention_cleanup_days` atau `galleryExpiresAt`, `nas_archive_retention_days`; custom domain ditegakkan resolver). Rute dan `npm run cron:cleanup` memanggil `lib/lifecycleCleanup.ts` yang sama; hasil `archiveFailures` berisi undangan yang gagal diarsipkan dan akan dicoba lagi.
   - **Urutan Aman Arsip (v1.1.0):** Sistem **memverifikasi sinkronisasi arsip NAS terlebih dahulu** sebelum mengeksekusi `purgeGuestMemories` dan membungkus transisi status ke `ARCHIVED` di dalam `prisma.$transaction` (mencegah kehilangan foto tamu bila salinan NAS belum tersimpan).
   - Mengunci izin upload foto tamu (`memoriesUploadLocked = true`), melepaskan subdomain kembali ke pool (`subdomain = null`) bila auto-recycle aktif, melepaskan custom domain, membersihkan data RSVP kedaluwarsa, serta memicu invalidasi cache lintas worker (`cache_invalidate`).
2. **Pembersihan Draf Gratis Kedaluwarsa (`retention_free_draft_days`):**
   - Draf Gratis (`isFreeDraft = true`) yang melewati batas hari dinamis dari `admin_settings` (`retention_free_draft_days`, bawaan `14` hari, rentang `1–365`) otomatis dibersihkan beserta piring draf dan media lokal/R2-nya.
3. **Kebijakan Nol Penghapusan Akun Klien (Zero Account Deletion):**
   - Akun pengguna (`User`) di basis data disimpan abadi (<1 KB) agar klien dapat login kembali untuk melihat dasbor memorial dan mengunduh rekapan doa (.CSV).
4. **Pembersihan Invoice Kedaluwarsa:**
   - Pesanan berstatus `EXPIRED`, `FAILED`, atau `PENDING` yang berusia lebih dari `retention_order_days` (bawaan 90 hari) dihapus permanen beserta foto bukti transfernya (`lib/lifecycleCleanup.ts`). Enum `OrderStatus` hanya berisi `PENDING`, `PAID`, `EXPIRED`, `FAILED`; tidak ada status `CANCELLED`.
5. **Email Peringatan Kegagalan Otomatis (`sendCronFailureAlertEmail`):**
   - Bila terjadi kegagalan total maupun parsial (`archiveFailures` tidak kosong atau error saat backup/cleanup), sistem mengirim email peringatan non-blocking ke seluruh akun `SUPER_ADMIN` yang memiliki email melalui `lib/mailer.ts`.
6. **Rekonsiliasi Pembayaran (`/api/cron/reconcile-payments`, tiap 10 menit lewat `scripts/cron-reconcile.sh`):**
   - Melunasi order yang sudah dibayar di Midtrans tetapi webhook-nya tidak pernah sampai. Pembayaran yang nominalnya beda atau tidak aman dilunasi otomatis dicatat sekali di `webhook_logs` (`source = "reconcile"`) dan dikirim ke email `SUPER_ADMIN`. Cron yang sama membatalkan (`EXPIRED`) order tanpa bukti transfer yang pembayarannya gagal/habis di Midtrans atau lewat batas 24 jam. Hasil yang berarti tercatat di `logs/cron-reconcile.log`.

---

## 3. Spesifikasi Endpoint `/api/cron/backup`

Endpoint ini menjamin keselamatan data pengguna (*Disaster Recovery*) dengan membuat salinan basis data PostgreSQL secara terjadwal.

### A. Autentikasi
- **Metode:** `POST` (hanya menerima `POST`)
- **Header:** `Authorization: Bearer <CRON_SECRET>` atau Sesi Aktif Admin.

### B. Logika & Mekanisme Backup (`lib/databaseBackup.ts`):
1. **Pengecekan Status Fitur:**
   Membaca nilai `backup_auto_enabled` dari tabel `AdminSetting`. Jika bernilai `false`, pencadangan otomatis dilewati secara aman.
2. **Pembuatan Snapshot:**
   - Memanggil utilitas bawaan PostgreSQL `pg_dump` dengan koneksi langsung ke `DATABASE_URL`.
   - Format penamaan file: `snapshot_YYYY-MM-DD_HH-mm-ss[_label]_<16 hex acak>.dump` (`pg_dump -F c`; pulihkan dengan `pg_restore`, bukan `psql`). Bagian acak membuat nama tidak bisa ditebak. Snapshot lama berekstensi `.sql`/`.backup` tetap dikenali, tetapi dump teks `.sql` tidak bisa dipulihkan dari menu admin.
   - Berkas disimpan di direktori aman yang ditentukan oleh setting `backup_path` (bawaan: `data/backups` di folder proyek).
3. **Pembersihan Snapshot Lama (Rotasi Otomatis):**
   - Sistem membaca tanggal pembuatan berkas snapshot.
   - Retensi dihitung per jumlah berkas, bukan umur: snapshot terlama dihapus bila jumlahnya melebihi `backup_retention_count` (bawaan 10), demi mencegah kepenuhan ruang disk VPS. Dump baru berekstensi `.dump` (format custom); `.sql` lama tetap dikenali.

---

## 4. Konfigurasi Crontab Server Produksi

`deploy.sh` memasang dan menyelaraskan crontab ini otomatis pada setiap deploy; tidak perlu `crontab -e`. Bentuk yang dipasang (aplikasi di port 3001, secret dibaca dari `data/.cron-auth` ber-izin 600):

```cron
0 2 * * * PATH=/usr/local/bin:/usr/bin:/bin bash /home/USER/luxenary-invite/scripts/cron-cleanup.sh > /dev/null 2>&1
0 3 * * * PATH=/usr/local/bin:/usr/bin:/bin bash /home/USER/luxenary-invite/scripts/cron-backup.sh > /dev/null 2>&1
*/10 * * * * PATH=/usr/local/bin:/usr/bin:/bin bash /home/USER/luxenary-invite/scripts/cron-reconcile.sh > /dev/null 2>&1
* * * * * PATH=/usr/local/bin:/usr/bin:/bin bash /home/USER/luxenary-invite/scripts/health-watch.sh
```

Sumber kebenaran: blok crontab di `deploy.sh`. Hasil tiap skrip dicatat di `logs/cron-cleanup.log`, `logs/cron-backup.log`, dan `logs/cron-reconcile.log`. Di server replika (`LUX_SERVER_ROLE=replica`), cleanup, backup, dan rekonsiliasi tidak dipasang; yang dipasang hanya `health-watch.sh` dan `scripts/sync-shared-files.ts` (tiap menit).

> **Catatan:** `/api/cron/backup` hanya menerima `POST`. Versi lama dokumen ini memakai `GET` dan port 3000, yang di produksi gagal diam-diam (keluaran curl dibuang), sehingga backup harian tidak pernah berjalan. Periksa dengan `crontab -l` dan `bash scripts/cron-backup.sh`.

---

## 5. Pemeliharaan & Eksekusi Manual via Dashboard Admin

1. **Pembersihan Manual:** UI admin **tidak** punya tombol cleanup penuh. Jalankan `npm run cron:cleanup` di server, atau `POST /api/cron/cleanup` dengan sesi admin yang berizin. Yang ada di UI hanya tombol **"Daur Ulang (n)"** di tab Custom Domain (`POST /api/admin/subdomains/recycle`), yang melepas subdomain kedaluwarsa saja.
2. **Pencadangan Manual:** Tab **Database Backup** (`components/admin/AdminDatabaseTab.tsx`) punya tombol **"Buat Snapshot Sekarang"**, tautan unduh snapshot `.dump` (`/api/admin/database/download`), dan restore dari berkas (safety backup dibuat otomatis sebelum data ditimpa).
