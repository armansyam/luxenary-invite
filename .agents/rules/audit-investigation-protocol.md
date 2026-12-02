---
trigger: always_on
---

# Protokol Audit & Investigasi Sebelum Edit

## Urutan Wajib Sebelum Menyentuh Kode

### Langkah 1 — Trace Root Cause, Bukan Asumsi
Sebelum mengubah satu baris pun, WAJIB:
1. `Read` pada file yang berkaitan untuk memahami konteks aktual
2. `Grep` untuk menemukan semua caller / referensi simbol yang akan diubah (padanan Antigravity: tabel di `AGENTS.md`)
3. Verifikasi apakah logic lama masih ada di tempat lain (audit cross-file)

Contoh: saat memperbaiki "admin delete user tidak hapus file" →
- Baca handler DELETE dulu (`Read`)
- Cari semua pemanggil `deletePublishedHtml` (`Grep`)
- Cek apakah komentar lama (`DELIBERATELY DO NOT CLEAN UP`) masih ada di file lain
- Baru kemudian lakukan fix

### Langkah 2 — Verifikasi DB Faktual Bila Relevan
Jika menyangkut database:
- Gunakan `psql` langsung untuk verifikasi tabel/enum. Lokal: database uji `luxenary_test` (bukan `.env`, yang memuat kredensial S3/Cloudflare produksi). Produksi: hanya baca, dengan `PGOPTIONS="-c default_transaction_read_only=on"`
- Jangan percaya hanya pada `prisma migrate status` — verifikasi dengan query langsung
- Contoh: `SELECT typname, string_agg(enumlabel...) FROM pg_type t JOIN pg_enum...`

### Langkah 3 — Bersihkan Artefak Sebelum Dinyatakan Selesai
Setiap sesi kerja, cek:
- File orphaned: `data/drafts/` → cocokkan dengan DB
- File backup: `*.bak`, `*.old`, `*.tmp`
- `.DS_Store` tersebar di `public/`
- Debug code: `console.log`, `TODO`, `@ts-ignore` yang tidak disengaja

### Langkah 4 — TypeScript Gate
`npx tsc --noEmit` WAJIB Exit Code 0 sebelum menyatakan selesai.
Ini syarat minimum — bukan bukti sistem berjalan benar.

## Pola Investigasi yang Terbukti Efektif di Proyek Ini

```bash
# Cek semua DELETE handlers di API
grep -r "async function DELETE" app/api --include="*.ts" -l

# Cek semua tempat yang memanggil fungsi tertentu
grep -r "deletePublishedHtml" --include="*.ts" -n

# Verifikasi enum di DB uji lokal (sesuaikan user/port dengan instalasi PostgreSQL mesin Anda)
psql "postgresql://postgres@localhost:5432/luxenary_test" \
  -c "SELECT typname, string_agg(enumlabel, ', ' ORDER BY enumsortorder) FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid GROUP BY typname;"

# Cek tabel yang ada
psql "postgresql://postgres@localhost:5432/luxenary_test" -c "\dt"
```

## Browser: Hanya untuk Perubahan Tampilan (Code-First untuk Logika)
Aturan yang berlaku adalah `AGENTS.md` bagian 7 (keputusan pengguna 27 Okt 2026). Ringkasnya:
1. **Perubahan logika non-visual:** buktikan lewat kode (`Read`, `Grep`), skrip runtime (`npx tsx`, `curl`), query database (`psql`), dan typecheck (`npx tsc --noEmit`). Jangan membuka browser atau mengambil screenshot hanya untuk konfirmasi.
2. **Perubahan tampilan** (tata letak, CSS, z-index, responsif 320/375/1440 px): browser **wajib** dipakai, tanpa perlu diminta, di server uji `luxenary-test` dengan database `luxenary_test` dan `CF_ZONE_ID`/`CF_API_TOKEN` kosong.
