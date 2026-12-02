# Daftar Pengujian Theme Engine (20 Okt 2026)

Cakupan: master tema (`themes/`), pemilihan tema oleh klien, tab Edit Undangan (Studio), live edit di pratinjau, dan HTML terbit.
Status: **[ADA]** sudah dijaga tes otomatis · **[BELUM]** belum ada tes · **[BUG]** temuan terbukti dari kode, belum diperbaiki.

## A. Master tema dan registry
1. [ADA] Setiap tema di `THEME_MAP` punya berkas master dan placeholder yang dikenal (`themePlaceholders.test.ts`, `renderTemplate.test.ts`).
2. [ADA] Skrip inline semua tema lolos parse sintaks (`inlineScriptSyntax.test.ts`).
3. [ADA] Isian klien di-escape di semua tema (`xssRender.test.ts`, `themeWishEscape.test.ts`).
4. [BELUM] Baris `themes` di DB (id, eventType, kategori, isActive) cocok 1:1 dengan `THEME_MAP` dan berkas di disk; tema `isActive=false` tidak muncul di pilihan klien dan tidak dapat dipilih lewat PUT undangan.
5. [ADA] (keputusan desain 20 Okt: piring per undangan memang disengaja agar desain undangan klien tidak berubah saat admin mendesain ulang master. Commit 17f9c68 sempat menghapus piring; dikembalikan dan dijaga `themeEngineFixes.test.ts` "piring draft per undangan". Perbaikan mesin tema sampai ke undangan lama lewat `scripts/refresh-theme-drafts.ts`.) Admin mengubah master (PUT `/api/admin/themes`, sync tema) hanya membersihkan cache memori. Undangan yang pernah dirender membaca salinan `data/drafts/<id>.html`, jadi perbaikan master tidak pernah sampai ke undangan itu sampai kliennya berganti tema. Salinan ini tidak berisi kustomisasi apa pun, karena kustomisasi ada di DB (`lib/renderTemplate.ts:1348-1428`). Uji: render undangan, ubah master, render ulang, lalu harapkan isi master baru.

## B. Pemilihan dan pergantian tema
6. [ADA] Gaya kartu pilihan tema (`themeSelectionStyle.test.ts`).
7. [BELUM] Ganti tema dari Studio menghapus draft lama dan HTML terbit dibangun dengan master tema baru, sementara label, acara, media, dan rekening tetap terbawa.
8. [BELUM] Tema untuk jenis acara lain ditolak (undangan WISUDA tidak dapat memakai tema pernikahan) di API, bukan hanya disembunyikan di UI.
9. [BELUM] Musik bawaan tema (`defaultMusicUrl`) dipakai hanya bila klien belum memilih musik.

## C. Label kustom (tab Edit Undangan)
10. [ADA] Fitur per paket muncul di tema (`themeFeatureCoverage.test.ts`).
11. [BELUM] Untuk setiap tema dan setiap dari 34 kunci `updateCustomLabel` di Studio: isi nilai unik, render, lalu harapkan nilai muncul di HTML terbit. Pemindaian atribut `data-lux-field` (indikasi, belum uji render) menunjukkan kunci yang tidak ditemukan di master: `wishesEyebrow` 29/33 tema pernikahan; `cdDays/cdHours/cdMins/cdSecs` dan `eventsEyebrow` 17/33; `rsvpCountLabel/rsvpMessageLabel` 10/33; `rsvpNameLabel/rsvpStatusLabel` 5/33. Sebagian mungkin terkirim lewat placeholder, jadi uji render yang memutuskan.
12. [ADA] (diperbaiki 20 Okt, commit 17f9c68: builder universal menerima label klien; lima master satu nama baru memakai `data-lux-field`; `themeEngineFixes.test.ts`, `singleNameLabels.test.ts`; berkas terakhir dihapus 21 Nov 2026 pada `82010c42`) 6 tema non-pernikahan (al-khalid, kalandra-birthday, festivo, sinergi, al-fariz, cendekia) tidak punya satu pun `data-lux-field="customLabels.*"`. Renderer hanya memakai `galleryTitle` dan `giftTitle` untuk acara non-pernikahan, sedangkan `buildUniversalRsvpSection` dan `buildUniversalWishesSection` tidak menerima label. Label RSVP, ucapan, acara, dan cover yang diisi klien tidak berpengaruh. Perlu dicek juga apakah Studio menyembunyikan isian itu untuk acara non-pernikahan.
13. [BELUM] Label dikosongkan (`""`) menyembunyikan teks; label `undefined` memakai teks bawaan master; ikon SVG di dalam elemen label tetap ada.
14. [BELUM] Label dengan HTML (`<b>`, `"`, `</span>`) tampil sebagai teks, tidak memecah markup.

## D. Live edit di pratinjau
15. [ADA] (diperbaiki 20 Okt, commit 17f9c68: `FEATURE_SETTING_LIVE_FIELDS` di `lib/liveEditFields.ts`; `themeEngineFixes.test.ts`) Tagline yang diedit langsung di pratinjau (`weddingTagline`, dari `fallbackMappings`) jatuh ke cabang `else` di `page.tsx:837` dan tersimpan sebagai `invitation.weddingTagline` di level atas. Studio dan renderer membaca `featureSettings.weddingTagline`, jadi editannya hilang setelah disimpan.
16. [ADA] (diperbaiki 20 Okt, commit 17f9c68: pratinjau menunggu `LUX_INLINE_SAVE_RESULT` dari Studio, batas 20 detik; `themeEngineFixes.test.ts`) Tombol Simpan di dock pratinjau langsung menampilkan "Semua perubahan tersimpan" setelah `postMessage`, tanpa menunggu hasil `saveSection()` (`renderTemplate.ts:742-773`). `saveSection` juga keluar diam-diam bila sedang menyimpan (`page.tsx:614`). Bila PUT gagal atau terlewat, klien tetap melihat "tersimpan".
17. [BELUM] Edit di pratinjau mobile tercermin di pratinjau desktop dan di isian Studio (relay `LUX_REMOTE_EDIT_CHANGE`), dan sebaliknya.
18. [BELUM] Kunci yang dipetakan `fallbackMappings` (mis. `customLabels.coupleTitle` lewat selector `#couple .sec-main-title`) benar-benar dirender ulang dari nilai tersimpan. Penyisipan server hanya menyentuh elemen yang punya atribut `data-lux-field` di master, jadi elemen yang atributnya ditambahkan JavaScript saat edit bisa kembali ke teks bawaan setelah terbit.
19. [ADA] Pesan dari jendela lain ditolak (cek `origin` dan sumber iframe di `page.tsx:774-775`).

## E. Terbit dan salinan
20. [ADA] HTML terbit dibangun ulang saat deploy (`settingsPublish.test.ts`), dan subdomain dilepas akan membangun ulang tautan (`auditFixes20261014.test.ts`).
21. [ADA] Salinan portofolio tanpa RSVP asli dan tanpa ID undangan asli (`auditFixes20261020.test.ts`, `portfolioHtml.test.ts`).
22. [BELUM] Perubahan label setelah terbit langsung tampil di URL publik (cache `publishedHtmlCache` dan Cloudflare dibersihkan).

## Uji alur 6 akun (20 Okt 2026, build produksi lokal port 3200, DB `luxenary_test`)

Wizard → katalog → Studio (6 slot media + foto profil, label langsung, ganti tema) → syarat terbit → terbit → halaman `/s/<subdomain>` pada 375 dan 1440 px untuk pernikahan, ulang tahun, khitan, aqiqah, wisuda, dan acara umum. Temuan: label blueprint pernikahan ("THE COUPLE", "WISHES & RSVP", "Waktu & Tempat") tersalin ke undangan non-pernikahan dan menimpa token jenis acara. Diperbaiki dengan menyalin label dari master yang dirender untuk jenis acara undangan (piring dan label lengkap tetap disalin saat tema dipilih); dijaga `singleNameLabels.test.ts`, undangan lama diisi ulang `scripts/clean-single-name-labels.ts`. Diuji ulang setelah perbaikan: keenam undangan mendapat piring saat dibuat, non-pernikahan 19–20 label sesuai jenis acara, ganti tema menyalin ulang piring dan mempertahankan suntingan label klien, keenam halaman terbit tanpa teks pernikahan, tanggal acara tampil. Belum terverifikasi: pemutaran video di peramban (tab uji berjalan di latar).

## Uji alur menyeluruh (20 Okt 2026, build produksi lokal port 3200)

6 jenis acara (pernikahan TIER_3, ulang tahun TIER_1 lalu upgrade TIER_2, khitan TIER_2, aqiqah TIER_3 dengan sesi hari ini, wisuda TIER_2, acara umum TIER_1) lewat rute HTTP asli: ±560 pemeriksaan untuk pembayaran transfer, Studio, tamu, halaman tamu, resepsionis, Kamera Momen, upgrade, custom domain, dan admin; peramban: 6 halaman dasbor klien, 13 tab admin, sesi remote, XSS ucapan di 6 halaman terbit. Bug yang ditemukan: redirect mode galeri di subdomain ke apex dan ucapan baru yang tidak tampil di tema satu nama; keduanya diperbaiki dan dijaga `e2eFindings20261020.test.ts`, diuji ulang 20/20 di build produksi. Tidak diuji: gateway Midtrans (butuh kunci), pengiriman email sungguhan, Cloudflare/R2 produksi, restore database, purge undangan, endpoint cron (butuh secret), pemutaran video di peramban.

## Uji layout desktop split di browser (27 Okt 2026)

Kode dan tes tidak bisa membuktikan urutan tumpukan atau pemotongan; ukur di browser. Jalankan server uji (`luxenary-test`, database `luxenary_test`, Cloudflare dikosongkan), buka `/demo/<id>`, dan tempel skrip berikut di konsol. Skrip memuat setiap demo di iframe 1440×900 yang terlihat (iframe `pointer-events:none` membuat `elementFromPoint` selalu salah), menyembunyikan sampul dan preloader (sampul layar penuh menutupi hero), lalu menaruh probe `fixed` di dalam kolom yang menjulur 300 px ke area hero.

```js
(async () => {
  const ids = (await (await fetch('/api/public/themes')).json()).map(t => t.id);
  const rows = [];
  for (const id of ids) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:0;top:0;width:1440px;height:900px;border:0;z-index:2147483000;background:#fff';
    document.body.appendChild(f);
    await new Promise(res => { f.onload = res; f.src = '/demo/' + id; setTimeout(res, 8000); });
    await new Promise(r => setTimeout(r, 500));
    const d = f.contentDocument, w = f.contentWindow;
    d.querySelectorAll('.cover-screen,.cover-overlay,.lux-universal-preloader,#themePreloader').forEach(e => e.style.display = 'none');
    const hero = d.querySelector('.sidebar-desktop,.left-hero'), panel = d.querySelector('.main-scroll-panel,.right-panel,.page-wrap');
    const row = { id, split: !!(hero && panel) };
    if (hero && panel) {
      const pb = panel.getBoundingClientRect(), probe = d.createElement('div');
      probe.style.cssText = 'position:fixed;left:' + (pb.x - 300) + 'px;top:100px;width:600px;height:200px;background:red;z-index:5';
      panel.appendChild(probe);
      const el = d.elementFromPoint(pb.x - 150, 200);
      row.heroOnTop = !!el && hero.contains(el);
      row.clip = ['clip', 'hidden'].includes(w.getComputedStyle(panel).overflowX);
      probe.remove();
    }
    rows.push(row); f.remove();
  }
  const split = rows.filter(r => r.split), bad = split.filter(r => !r.heroOnTop || !r.clip);
  return { demo: rows.length, split: split.length, lulus: split.length - bad.length, gagal: bad, tanpaSplit: rows.filter(r => !r.split).map(r => r.id) };
})()
```

Hasil 27 Okt 2026: 38 dari 38 demo ber-layout split lulus; 6 tema (`kalandra-birthday`, `festivo`, `al-fariz`, `al-khalid`, `cendekia`, `sinergi`) memakai latar layar penuh tanpa hero kiri. Demo harus dibangun ulang lebih dulu (`npx tsx scripts/rebuild-static-demos.ts`), karena yang disajikan adalah cache `public/demo/<id>/index.html`.

## F. Pengujian Komprehensif Theme Builder Unlimited 3.0 (9 Nov 2026)

Cakupan suite pengujian Theme Builder per 9 Nov 2026 (9 berkas uji, 135 tes, 100% lulus). Pada 21 Nov 2026 (commit `82010c42`, rekonstruksi 3 mode Opsi B), dua berkas satu-nama di butir 2 dihapus bersama blueprint `single-name`; angka di atas belum dihitung ulang sejak itu.
1. **`__tests__/integration/themeBuilder.test.ts` (42 tes):** Kontrak blueprint (pernikahan & satu nama), validasi `parseBuilderSpec`, kompilator `compileBuilderMaster`, isolasi tema handcrafted (HTTP 409), kloning tema bawaan (`?from=`), varian navigasi (`drawer`), tanggal sampul (`split`), mikro-tipografi per blok, varian tombol/kartu/kerapatan seksi (`spacing`), gelap lapisan foto (`scrimOpacity`), cermin vertikal (`flipY`), dan audit 0 hex statis di luar `:root`.
2. *(Dihapus 21 Nov 2026, `82010c42`)* **`__tests__/integration/builderSingleName.test.ts` (10 tes) & `builderSingleNameFlow.test.ts` (4 tes):** Kontrak blueprint satu nama (`themes/_blueprints/single-name/starter-blueprint-single.html`), isolasi `SINGLE_ABSENT_BLOCKS`, dan varian galeri/jadwal/hadiah lintas kelima jenis acara satu nama.
3. **`__tests__/integration/builderThemeClientFlow.test.ts` (4 tes):** Alur klien dari pemilihan tema builder hingga studio dan publikasi.
4. **`__tests__/integration/builderTextsLayers.test.ts` (9 tes):** Alur 3 lapis teks (blueprint default $\rightarrow$ builder custom default $\rightarrow$ client studio override) serta sinkronisasi label peran mempelai (`groomRole`/`brideRole`).
5. **`__tests__/integration/builderHardening.test.ts` (6 tes):** Pengujian ketahanan batas input ekstrim, sanitasi, dan isolasi aset.
6. **`__tests__/unit/builderLayout.test.ts` (18 tes) & `builderAttach.test.ts` (30 tes):** Algoritma peletakan blok relatif dan penempelan ornamen/bingkai.
7. **`__tests__/unit/googleFonts.test.ts` (12 tes):** Penanganan font Google dinamis dan caching lokal `.woff2`.
