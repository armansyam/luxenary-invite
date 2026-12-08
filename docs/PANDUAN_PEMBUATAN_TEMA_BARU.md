# PANDUAN RESMI: PENGEMBANGAN TEMA BARU (THEME DEVELOPER GUIDE)
**Luxenary Invite Platform — Arsitektur Template Fisik HTML, Token Parser, & Standar Emas Desain Multi-Event**

Dokumen ini adalah panduan teknis bagi perancang tema (*Theme Designer / Developer*) untuk membangun tema undangan digital baru lintas **3 Mode Acara Abadi** (`WEDDING`, `PERSONAL`, `EVENT`) yang 100% kompatibel dengan mesin render Luxenary Invite (`lib/renderTemplate.ts` & `lib/themeEngine.ts`).

---

## 1. Filosofi Arsitektur Tema: *Single File Component (HTML + CSS + JS)*

Platform Luxenary Invite menggunakan arsitektur **Tema Fisik Mandiri Berjenjang (3 Mode × 3 Gaya)**:
- Setiap tema disimpan dalam 1 file `.html` utuh di direktori `themes/{mode}/{style}/{nama-tema}.html` (`lib/themePaths.ts`):
  * **`wedding` (`WEDDING`):** `themes/wedding/{minimalist,modern,traditional}/<id>.html` (contoh: `kalandra.html`, `bugis.html`, `lumina.html`)
  * **`personal` (`PERSONAL`):** `themes/personal/{minimalist,modern,traditional}/<id>.html` (contoh: `festivo.html`, `al-fariz.html`, `al-khalid.html`, `cendekia.html`)
  * **`event` (`EVENT`):** `themes/event/{minimalist,modern,traditional}/<id>.html` (contoh: `sinergi.html`, `forum.html`, `jamuan.html`)
- Tidak memerlukan kompilasi JavaScript rumit di browser tamu; tema disajikan secara instan dengan performa *Core Web Vitals* maksimal.
- Seluruh aset font menggunakan font lokal mandiri (`/fonts/fonts.css`) berlatensi 0 ms.
- **Starter Blueprints Resmi:** Pengembang tema baru disarankan mengkloning kerangka resmi dari `themes/_blueprints/{wedding,personal,event}/` yang telah memiliki sanitasi XSS, responsive split-screen, dan audio handler standar.

---

## 2. Struktur Wajib & Susunan Seksi Undangan (Golden Standard)

Setiap tema wajib mengikuti struktur responsif dua panel (*Split-Screen Desktop Architecture*):
- **Layar Ponsel (< 900px):** Lebar 100% *Mobile-First View*.
- **Layar Desktop (≥ 900px):** Panel kiri berupa foto/video cover sinematik (`width: calc(100% - 460px)`), panel kanan berupa kartu undangan interaktif (`width: 460px`).

### Urutan Standar 14 Seksi Undangan:
1. **Cover Gate (Pintu Pembuka):** Sampul awal berisi nama penyelenggara/mempelai, nama tamu (`?to=...`), tombol audio unlock *"Buka Undangan"*, dan countdown.
2. **Hero Section:** Banner pembuka setelah sampul dibuka.
3. **Kutipan Doa / Ayat Suci (`{{openingQuote}}`):** Ar-Rum / Al-Hujurat / Matius / Sansekerta / Quotes inspiratif dengan sumber referensi.
4. **Profil Tokoh / Penyelenggara:**
   - Pernikahan: `{{firstName}}`/`{{secondName}}` (urutan mengikuti pilihan klien), nama orang tua, dan Instagram.
   - Non-Pernikahan: `{{mainName}}` / `{{mainNickname}}`, `{{mainPhotoUrl}}`, dan `{{parentsHtml}}` (khusus `PERSONAL`).
5. **Jadwal & Lokasi Acara:** Sesi Utama & Resepsi/Syukuran, tombol *"Simpan ke Kalender"* dan *"Buka Peta Navigasi"*.
6. **Hitung Mundur Waktu Nyata (*Live Countdown*):** Hari, jam, menit, detik menuju hari-H.
7. **Perjalanan / Kilas Balik (*Story / Milestone Timeline*):** Kisah cinta, perjalanan masa kecil, jejak studi, atau riwayat komunitas.
8. **Galeri Foto & Video Teaser:** Album foto interaktif dengan efek lightbox.
9. **Siaran Langsung Acara (*Live Streaming*):** Tautan YouTube Live / Zoom untuk kerabat jarak jauh.
10. **Tanda Kasih Digital (*Digital Envelope & Gift*):** Salin nomor rekening bank/e-wallet 1-klik dan konfirmasi kado fisik.
11. **Buku Tamu & RSVP Interaktif:** Formulir kehadiran publik langsung ke database.
12. **Buku Doa & Ucapan Tamu (*Wishes Feed*):** Daftar ucapan selamat dari tamu dengan lencana respon tuan rumah.
13. **Live Memories (Foto Kenangan Tamu):** Momen candid hari-H yang dapat diunggah oleh tamu di venue.
14. **Penutup & Watermark Platform:** Doa penutup dan floating credit `LUXENARY`.

---

## 3. Kamus Token Placeholder Template

Token dikirim oleh composer jenis acara masing-masing ([weddingComposer.ts](../lib/themeEngine/weddingComposer.ts) untuk `WEDDING`, [modeComposers.ts](../lib/themeEngine/modeComposers.ts) untuk `PERSONAL` dan `EVENT`), lalu [renderTemplate.ts](../lib/renderTemplate.ts) menggantinya di master. **Set token berbeda per mode.** Token yang tidak dikirim composer mode itu dirender sebagai string kosong tanpa galat, jadi periksa setiap master dengan `npm run themes:lint` (bagian 6.8).

Daftar terlengkap dan pasti benar adalah token di tiga blueprint (`themes/_blueprints/<mode>/`), yang semuanya lolos lint. Ringkasannya:

| Kelompok | `WEDDING` | `PERSONAL` | `EVENT` |
|---|---|---|---|
| Nama & profil | `firstName`, `secondName`, `firstFullName`, `secondFullName`, `firstDisplayName`, `firstFather`, `firstMother`, `firstParentPrefix`, `firstInstagram`, `firstRoleLabel` (dan padanan `second*`), `coupleMonogram`, `weddingTagline` | `mainName`, `mainNickname`, `mainInfoLine`, `mainDetailLine`, `parentsHtml`, `eventLabel`, `eventIntro` | sama dengan `PERSONAL`, tanpa `parentsHtml` |
| Tanggal | `weddingDate`, `weddingDateDay`, `weddingDateMonth`, `weddingDateYear`, `targetDate`, `googleCalendarUrl` | `eventDateFormatted`, `countdownTarget` | `eventDateFormatted`, `countdownTarget` |
| Seksi jadi (HTML) | `eventDataHtml`, `storyItemsHtml`, `gallerySectionHtml`, `giftSectionHtml`, `wishesHtml`, `dressCodeHtml`, `liveStreamingHtml`, `turutMengundangHtml`, `vendorsSectionHtml`, `memoriesSectionHtml`, `qrAccessSectionHtml`, `musicPlayerHtml` | `eventSectionHtml`, `storyItemsHtml`, `gallerySectionHtml`, `giftSectionHtml`, `rsvpSectionHtml`, `wishesSectionHtml`, `extraSectionsHtml`, `memoriesSectionHtml`, `qrPassHtml`, `musicPlayerHtml` | sama dengan `PERSONAL` |
| Foto (URL) | `landingCoverUrl`, `landingCoverDesktopUrl`, `homePhotoUrl`, `firstPhotoUrl`, `secondPhotoUrl`, `sidebarPhotoUrl`, `globalBgUrl`, `closingBgStyle`, `closingPhotoClass` | `landingCoverUrl`, `landingCoverDesktopUrl`, `homePhotoUrl`, `mainPhotoUrl`, `sidebarPhotoUrl`, `globalBgUrl`, `closingBgStyle`, `closingPhotoClass` | sama dengan `PERSONAL` |
| Judul seksi | `storySectionTitle`, `storySectionEyebrow`, `coupleSectionTitle`, `eventsSectionTitle`, `wishesSectionTitle`, `rsvpTitle`, `openBtn`, ... | `storySectionTitle`, `storySectionEyebrow`, `profileTitle`, `profileEyebrow`, `agendaTitle`, `closingText` | sama dengan `PERSONAL` |
| Tamu & teks | `guestName` (dari `?to=`), `invitationId`, `openingQuote`, `openingQuoteRef`, `closingQuote` | `guestName`, `openingQuote`, `openingQuoteRef` | sama dengan `PERSONAL` |

- Token berakhiran `Html`, `Css`, `Style`, `Script` disisipkan mentah. Token berakhiran `Url`, `Src`, `Link` disaring skemanya (`javascript:` ditolak). Token lain di-escape.
- Token bertitik membaca isi objek: `{{featureSettings.language}}`, `{{customLabels.storyTitle}}`.
- Seluruh daftar kunci per mode bisa dilihat dengan merender data demo (`composeInvitationData(buildDemoInvitation(id))`), cara yang sama dipakai lint.

> ⚠️ **CATATAN ARSITEKTUR WARNA:** Token `{{colorPrimary}}`, `{{colorSecondary}}`, dan `{{colorAccent}}` **sudah dihapus permanen** dari engine. Engine TIDAK LAGI menginjeksi warna secara ad-hoc ke tema. Setiap tema WAJIB mendefinisikan palet identitasnya sendiri di dalam blok `:root { }` HTML master tema dengan CSS custom properties (`--primary`, `--accent`, `--bg-dark`, dll).

---

## 4. Panduan Audio Controller (Kepatuhan Kebijakan Browser)

Seluruh browser modern (Chrome, Safari, iOS) memblokir audio yang berputar otomatis (*Autoplay Policy*). Setiap tema wajib mengimplementasikan mekanisme:
1. Audio dalam keadaan `paused` saat undangan baru pertama kali dimuat.
2. Ketika tamu menekan tombol **"Buka Undangan"** (*User Gesture*), jalankan pemutaran audio dengan fungsi resmi:
```javascript
function openInvitation() {
  // Buka sampul cover
  document.getElementById('coverGate').classList.add('opened');
  
  // Putar musik latar
  const audio = document.getElementById('bgAudio');
  if (audio) {
    audio.play().catch(e => console.log('Audio autoplay prevented:', e));
  }
}
```
3. Sediakan tombol melayang (*floating music disc*) untuk mematikan/menyalakan musik sewaktu-waktu.

---

## 4A. Warna dan Huruf Wajib Lewat Variabel `:root` (Varian Tema)

Sejak 10 Nov 2026 seluruh master ditokenisasi (`scripts/tokenize-masters.ts`, `lib/themeTokenize.ts`): warna berwarna dan
`font-family` di CSS hanya boleh dirujuk lewat variabel yang didefinisikan di satu-satunya blok `:root` master. Varian Tema
menimpa variabel `:root` ini; warna atau huruf yang tertulis langsung tidak ikut berganti.

- Tulis warna sebagai `var(--nama)` atau `color-mix(in srgb, var(--nama) 40%, transparent)`, bukan hex/`rgba()` langsung.
  Hitam/putih netral untuk bayangan dan overlay boleh tetap ditulis langsung.
- Tulis huruf sebagai `font-family: var(--font-heading)` (atau variabel sejenis) dengan tumpukan lengkap di `:root`.
- Setelah menambah master baru, jalankan `npx tsx scripts/tokenize-masters.ts` (laporan) lalu `--write`; tokenizer membuat
  variabel `--lux-c-<hex>` dan `--lux-font-*` untuk yang masih tertulis langsung. Warna di `<script>` dan atribut SVG
  `fill`/`stroke` tidak bisa memakai `var()` dan tidak ikut varian.
- Buktikan tokenisasi atau perapian CSS master tidak mengubah tampilan: `npm run test:master-visual -- --theme=<id>`
  (versi working tree dibandingkan dengan `HEAD`; `--ref=<commit>` untuk pembanding lain; butuh `DATABASE_URL` ke
  `luxenary_test` dan Chrome lewat `CHROME_PATH`). Keluaran "SAMA" di 375 dan 1440 px berarti CSS terhitung setiap elemen
  identik.
- Buktikan semua teks terbaca di atas latar yang benar-benar tampil (foto, tekstur, lapisan gelap):
  `npm run audit:master-contrast-pixels -- --theme=<id> --strict` (gagal bila ada teks dengan rasio di bawah 2).
- Tema satu nama: blok buatan mesin (kartu acara, rekening, form RSVP, ucapan, hitung mundur, kartu QR, nama orang tua)
  memakai `--text-main`/`--text-muted`/`--primary`. Bila kartu master berlatar terang sedangkan `--text-main` untuk kanvas
  gelap (atau sebaliknya), definisikan `--card-text`, `--card-muted`, dan `--card-accent`; bila `--primary` gelap di atas
  kanvas gelap, definisikan `--canvas-accent` (tautan galeri tamu, tombol siaran langsung, "Powered by") dan `--on-primary`
  (teks tombol berlatar `--primary`). Label "CHAPTER" kisah memakai `--timeline-gold` (bawaan `--accent`).

## 4B. Teks Tampilan di Ponsel: Diskala, Bukan Mengalir

Teks tampilan (nama mempelai, nama tokoh, judul acara, mulai 20px) harus diskala sebanding dengan ruang barisnya.
Baris yang patah harus sama di 360, 390, dan 430 px. Teks isi di bawah 20px boleh mengalir; batasnya hanya tidak boleh
keluar layar atau menimpa teks lain.

- **Ukuran huruf sebanding dengan ruang baris, bukan dengan lebar layar.** Ruang baris hampir selalu lebar layar dikurangi
  padding tetap. Dengan padding 124px (kartu check-in), ruang di 360px adalah 65,6% layar dan di 430px 71,2%, sehingga
  `9.6vw` murni membuat nama yang muat di 430px pindah baris di 360px. Tulis `A·vw − B·px`:
  ```css
  /* ruang = layar - 64px; 34,6px di 360px */
  .cover-names { font-size: calc(clamp(1.7rem, 11.676vw - 7.5px, 5.8rem) * var(--lux-name-fit, 1)); }
  ```
  Wadah dengan `max-width` tetap (mis. `.cover-inner { max-width: 340px }`) berhenti melebar sebelum 430px. Huruf harus
  ikut berhenti membesar lewat `min()`, lalu ukuran desktop dikembalikan di `@media (min-width: 600px)`:
  ```css
  .cover-name { font-size: calc(clamp(1.75rem, min(10.962vw - 5.3px, 37.3px), 42px) * var(--lux-name-fit-single, 1)); }
  @media (min-width: 600px) { .cover-name { font-size: calc(42px * var(--lux-name-fit-single, 1)); } }
  ```
  Batas maksimal `clamp()` adalah ukuran desktop; jangan memakai batas minimal yang tinggi (`clamp(3.2rem, 13vw, 5.8rem)`
  berhenti di 51,2px untuk semua ponsel di bawah 394px). Huruf di 390px paling besar 10% lebar layar (39px).
- **Kalikan dengan faktor panjang nama dari engine.** `lib/renderTemplate.ts` menyuntikkan
  `<style id="lux-name-fit">` berisi `--lux-name-fit` (nama gabungan, acuan 16 karakter) dan `--lux-name-fit-single`
  (satu nama, acuan 10 karakter). Nilainya 1 untuk nama pendek dan turun sampai 0,5 untuk nama panjang; judul acara
  memakai acuan 24 karakter dengan batas 0,7 karena boleh pindah baris di antara kata (`lib/themeEngine/nameFit.ts`).
  Pakai `--lux-name-fit` untuk elemen berisi kedua nama mempelai, `{{mainName}}`, atau `{{eventTitle}}`; pakai
  `--lux-name-fit-single` untuk satu nama (`{{mainNickname}}`, satu nama mempelai).
- **`line-height` tanpa satuan** (mis. `1.1`) pada elemen nama. Nilai px tetap tidak ikut mengecil bersama huruf.
- **Jangan menimpa ukuran nama dengan `@media (max-width: ...)`.** Rumus di atas sudah menangani ponsel kecil.
- Ukur dengan `npm run audit:display-text -- --theme=<id> --strict`. Setiap master dirender dengan nama pendek, sedang,
  dan panjang di 360/390/430 px. Temuannya: `PATAH` (nama orang terbelah dua baris), `MENGALIR` (jumlah baris berbeda
  antar-lebar), `BESAR` (huruf di 390 px lebih dari 10% lebar layar), `MELUBER`, dan `TABRAK` (huruf menimpa huruf).

---

## 5. Cara Registrasi Tema Baru ke Sistem

1. Buat file HTML baru di dalam folder mode & gaya yang sesuai (`lib/themePaths.ts`):
   - `themes/wedding/{minimalist,modern,traditional}/<nama-tema>.html`
   - `themes/personal/{minimalist,modern,traditional}/<nama-tema>.html`
   - `themes/event/{minimalist,modern,traditional}/<nama-tema>.html`
2. Tidak perlu mendaftarkan tema ke `THEME_MAP`: `resolveThemeEntry` di `lib/renderTemplate.ts` menemukan master dari letak berkasnya (`themes/<mode>/<gaya>/<id>.html`).

> Cara tercepat tanpa menulis HTML adalah **Theme Builder** (`/admin/theme-builder`, tombol "Buat dengan Builder" di tab Tema), untuk ketiga mode (`WEDDING`, `PERSONAL`, `EVENT`). Mode dipilih saat tema baru dibuat dan terkunci setelah disimpan. Builder merakit master dari blueprint masing-masing mode (`themes/_blueprints/{wedding,personal,event}/`) dan menolak terbit bila kontrak engine rusak.
3. Buka browser dan login ke **Admin Dashboard** (`/admin`) -> **Themes**, lalu klik tombol **"Sinkronisasi Tema (Scan Disk)"** (atau jalankan `npm run themes:sync` dari terminal).
4. Tema baru Anda akan langsung terdaftar di PostgreSQL tabel `themes`, terkompilasi ke demo statis (`/demo/nama-tema`), dan siap digunakan oleh klien sesuai jenis acara mereka.

---

## 6. Alur Kerja Tema Tulisan Tangan (Handcrafted)

Bagian ini dicocokkan dengan kode pada 8 Des 2026. Tema tulisan tangan bebas menentukan gaya setiap seksi. Yang wajib diikuti adalah kontrak token di bawah, supaya saklar tampil/sembunyi, custom label, dan form upload di Studio tetap bekerja.

### 6.1 Perjalanan data sampai menjadi halaman

```
Invitation (DB) ──► composer per mode ──► objek token ──► renderTemplate ──► HTML undangan
                    weddingComposer.ts                    1. piring undangan (invitation_drafts)
                    modeComposers.ts                      2. {{#if}} / {{else}} / {{#unless}}
                                                          3. ganti {{token}} (escape sesuai akhiran)
                                                          4. teks label klien ke elemen data-lux-field="customLabels.*"
                                                          5. skrip runtime (RSVP, galeri, musik, live edit di Studio)
```

- **Piring undangan:** saat klien memilih tema, master disalin ke tabel `invitation_drafts`, dan undangan itu dirender dari salinannya seterusnya. **Mengubah berkas master tidak mengubah undangan klien yang sudah ada.** Perbaikan master untuk undangan lama dijalankan lewat `scripts/refresh-theme-drafts.ts`. Demo (`demo-*`) selalu dirender dari master.
- Undangan terbit (`PUBLISHED`) adalah HTML statis hasil render, jadi perubahan master juga tidak menyentuhnya.

### 6.2 Seksi milik tema vs seksi buatan engine

- **Milik tema (bebas penuh):** sampul, hero, profil, kutipan, penutup, serta bingkai seksi apa pun (latar, ornamen, judul, tata letak). Token teks dan foto ditaruh di markup buatanmu sendiri.
- **Buatan engine (markup isinya dari TypeScript):** acara (`eventDataHtml`/`eventSectionHtml`), item cerita (`storyItemsHtml`), galeri (`gallerySectionHtml`), amplop, RSVP, ucapan, dress code, live streaming, turut mengundang, vendor, kenangan tamu, QR. Tema menaruhnya di dalam bingkainya sendiri dan mengatur gayanya lewat CSS (6.5).
- Mesin template **tidak punya perulangan** (`{{#each}}`). Markup per item (tiap foto, tiap babak cerita) selalu dari engine. Untuk galeri berposisi tetap, token `{{luxGalleryPhoto1}}` sampai `{{luxGalleryPhoto6}}` tersedia di semua mode dan ikut saklar galeri.

### 6.3 Saklar tampil/sembunyi dari Studio

Bungkus setiap seksi opsional dengan **token isinya**, bukan flag `show*`. Token isi kosong bila saklar klien mati **atau** datanya belum diisi, dan berlaku di ketiga mode (mode `EVENT` tidak mengirim `showGallery`/`showGift`).

```html
{{#if storyItemsHtml}}
<section id="story" class="kisah-gaya-tema">
  <span data-lux-field="customLabels.storyEyebrow">{{storySectionEyebrow}}</span>
  <h2 data-lux-field="customLabels.storyTitle">{{storySectionTitle}}</h2>
  <div class="garis-waktu">{{storyItemsHtml}}</div>
</section>
{{/if}}

{{#if gallerySectionHtml}}<div class="bingkai-galeri">{{gallerySectionHtml}}</div>{{/if}}
```

- `{{else}}` didukung di `{{#if}}` dan `{{#unless}}` (sejak 8 Des 2026): `{{#if hasCustomHomePhoto}}<img src="{{homePhotoUrl}}">{{else}}<div class="ilustrasi"></div>{{/if}}`.
- Sejak 8 Des 2026 `showStory` di mode `WEDDING` juga false bila cerita kosong, sama dengan `PERSONAL`/`EVENT`. Master lama yang memakai `{{#if showStory}}` tidak lagi menampilkan judul tanpa isi.

### 6.4 Custom label

- Beri elemen teks atribut `data-lux-field="customLabels.<kunci>"`. Setelah render, engine mengganti isi elemen itu dengan label isian klien bila ada. Teks bawaan di dalamnya boleh token (`{{storySectionTitle}}`) atau teks tulisan langsung.
- Kunci apa pun yang cocok dengan `customLabels.<huruf/angka>` bisa disunting langsung di pratinjau Studio ([liveEditFields.ts](../lib/liveEditFields.ts)), termasuk kunci baru yang hanya ada di temamu (misalnya `customLabels.prewedQuote`). Form label Studio menampilkan 33 kunci bawaan (`storyEyebrow`, `galleryEyebrow`, `giftTitle`, `rsvpTitle`, dan seterusnya).
- Teks yang ditulis mati tanpa `data-lux-field` tidak bisa diubah klien.

### 6.5 Menata gaya seksi buatan engine

Seksi engine tidak memakai `!important` atau style inline untuk tata letak grid galeri, jadi **selector berawalan ID seksi selalu menang tanpa `!important`**:

| Seksi | `WEDDING` | `PERSONAL` / `EVENT` | Kelas yang bisa ditata |
|---|---|---|---|
| Galeri | `#moments` | `#gallery` | `.moments-grid-10`, `.moment-photo-item`, `.moment-photo-item img`, `.btn-show-gallery` (wedding), `[data-lux-block="gallery-title"]` |
| Cerita | bingkai milik tema (mis. `#story`) | bingkai milik tema | `.story-chapter-block`, `.sc-label`, `.sc-date` (tanggal babak), `.sc-title`, `.sc-desc` |
| Dress code / turut mengundang | `#dresscode`, `#turut-mengundang` | - | `.sec-eyebrow`, `.sec-main-title`, `.sec-sub` |

```css
#moments .moments-grid-10 { grid-template-columns: repeat(3, 1fr); gap: 10px; }
#moments .moment-photo-item { border-radius: 0; border: 6px solid var(--bg-card); transform: rotate(-2deg); }
#story .story-chapter-block:nth-child(even) { text-align: right; }
#story .sc-date { display: block; color: var(--accent); }
```

Warna seksi engine mengikuti tema tanpa diatur:
- Garis dan teks redup memakai `color-mix(in srgb, currentColor X%, transparent)`, jadi mengikuti warna teks seksi (terang di tema gelap, gelap di tema terang).
- Bayangan dan latar lightbox galeri memakai `--bg-dark`. Teks di lightbox memakai `--lux-overlay-fg` (bawaan putih). Definisikan `--lux-overlay-fg` di `:root` bila `--bg-dark` tema terang.
- Pesan RSVP berhasil/gagal memakai `--lux-success` dan `--lux-danger` (bawaan hijau dan merah).
- Badge kehadiran di daftar ucapan memakai `--primary` dan `--text-muted`.

### 6.6 Foto klien dan form upload Studio

Studio hanya menampilkan form upload untuk slot yang **dideklarasikan** tema. Engine juga membuang foto dari slot yang tidak dideklarasikan saat render. Deteksinya tidak otomatis dari HTML.

| Token di master | Slot |
|---|---|
| `landingCoverUrl` / `landingCoverDesktopUrl` | `LANDING_COVER` / `LANDING_COVER_DESKTOP` |
| `homePhotoUrl` (penanda `hasCustomHomePhoto`) | `HOME_PHOTO` |
| `sidebarPhotoUrl` | `DESKTOP_SIDEBAR` |
| `globalBgUrl` | `GLOBAL_FIXED_BG` |
| `closingBgStyle` / `closingPhotoUrl` | `CLOSING_COVER` |
| `firstPhotoUrl` / `secondPhotoUrl` (wedding) | `GROOM_PHOTO` / `BRIDE_PHOTO` (mengikuti urutan tampil) |
| `mainPhotoUrl` | `PROFILE_PHOTO` (personal) / `EVENT_PHOTO` (acara) |

Galeri tidak dideklarasikan karena diatur saklar galeri. Cara mendeklarasikan:
1. Tambahkan entri tema ke [lib/themeMediaSlotsCatalog.json](../lib/themeMediaSlotsCatalog.json) sebelum sync pertama. `npm run themes:sync` menyalinnya ke `Theme.mediaSlots` hanya bila kolom itu masih kosong.
   ```json
   "nama-tema": {
     "LANDING_COVER": { "places": ["Sampul"] },
     "HOME_PHOTO": { "places": ["Seksi pembuka"] },
     "PROFILE_PHOTO": { "places": ["Profil"] },
     "CLOSING_COVER": { "places": ["Penutup"] }
   }
   ```
2. Atau isi lewat panel slot di **Editor Master**. Tombol "Isi dari pemeriksa slot" mengusulkan deklarasi dari slot yang benar-benar terlihat.
3. Pemeriksa visual lewat terminal: `npx tsx scripts/audit-slot-visibility.ts --theme=<id> --proposal=<berkas.json>` (Chrome headless).

Tanpa deklarasi (kolom `null`), Studio menampilkan **semua** slot. Klien bisa mengunggah foto yang tidak pernah tampil di tema. Karena itu, sejak 8 Des 2026 deklarasi menjadi syarat tema aktif:
- Tema baru tanpa entri katalog dibuat **nonaktif**, baik lewat `npm run themes:sync`, tombol Sinkronisasi di admin, tool MCP `luxvite_sync_themes`, maupun unggah master di daftar tema. Ini berlaku untuk berkas yang hanya ditaruh di server, karena berkas seperti itu tidak punya entri katalog.
- Mengaktifkan tema tanpa deklarasi ditolak dengan HTTP 422. Isi deklarasinya di Editor Master; untuk tema builder, simpan ulang di Theme Builder (deklarasinya dihitung dari spesifikasi saat disimpan).
- Deklarasi milik tema aktif tidak bisa dihapus. Nonaktifkan temanya lebih dulu.

### 6.7 Batasan yang perlu diketahui

- Isi item cerita di mode `WEDDING`: label "CHAPTER n" + tanggal (`.sc-date`, bila diisi), judul, dan deskripsi. Foto per babak belum ada.
- Struktur HTML item galeri dan cerita tetap. Desain yang butuh elemen baru di tiap item perlu varian baru di composer (`builderSpec.variants`), bukan dari tema.
- Teks bawaan kartu QR wedding ("Check-In Ticket") belum mengikuti bahasa undangan.

### 6.8 Daftar periksa sebelum sync dan commit

1. `npm run themes:lint -- --file=themes/<mode>/<gaya>/<id>.html` memastikan setiap token dikirim composer mode itu dan tema punya deklarasi slot. Tes CI `__tests__/integration/themeEngineGaps.test.ts` menjalankan pemeriksaan yang sama untuk semua master.
2. Warna lewat token `:root` (bagian 4A), lalu `npm run audit:master-contrast-pixels -- --theme=<id> --strict`.
   Ukuran nama dan judul (bagian 4B): `npm run audit:display-text -- --theme=<id> --strict`.
3. Uji di browser pada 375, 1440, dan 320 px: saklar setiap seksi di Studio (nyala/mati, data kosong), custom label, upload foto per slot, lightbox galeri.
4. `npm run themes:sync`, lalu buka `/demo/<id>`. Tema tanpa entri katalog masuk dalam keadaan nonaktif sampai deklarasi slotnya diisi (bagian 6.6).
5. Untuk perapian CSS master yang tidak boleh mengubah tampilan: `npm run test:master-visual -- --theme=<id>`.

