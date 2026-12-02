# S-Invitation: Luxenary Invite System Architecture & Master Specification
> **Versi: 7.0.0 | Diperbarui: 21 November 2026**

## 1. Executive Summary & Core Philosophy
**Luxenary Invite** adalah platform ekosistem undangan digital modern multi-event berbasis Next.js 16 (App Router + Turbopack) yang menghadirkan pengalaman visual mewah (*haute couture*), kecepatan muat instan (<0.8 detik), self-service dashboard mandiri bagi klien, dan integrasi cloud edge caching di atas **3 Mode Struktural Abadi** (`WEDDING` Pernikahan, `PERSONAL` Personal & Keluarga, `EVENT` Acara & Event Umum) dengan dukungan **Sub-Acara Dinamis (`subEvent`)** tanpa batas (Ulang Tahun, Khitanan, Aqiqah, Wisuda, Khataman Al-Qur'an, Tamatan Ngaji, Corporate, Grand Opening, Seminar, Reuni, Halal Bihalal, Syukuran, maupun teks bebas kustom).

---

## 2. Katalog & Arsitektur DOM Tema Aktual (81 Tema Fisik Lintas 3 Mode Kategori Acara)

Sistem template undangan menggunakan arsitektur HTML multi-layer mandiri dengan placeholder `{{variabel}}` yang diinjeksi oleh `lib/themeEngine.ts` dan dipetakan oleh `lib/renderTemplate.ts`:

### A. Minimalist Wedding Series (`themes/wedding/minimalist/`)
1. **Kalandra (`themes/wedding/minimalist/kalandra.html`)** *(Legacy Alias: `kila`)*
   - Desktop split-screen hero photo (lebar sisa layar) dengan panel undangan 460px dan subtle bottom scrim (25%).
   - Full-bleed vertical photo slides 100vh untuk Pengantin Pria & Wanita.
   - Live Countdown, Google Calendar sync, dan floating glass dock.
2. **Valente (`themes/wedding/minimalist/valente.html`)**
   - High-fashion editorial spread dengan framing foto portrait 3:4 dan badge peran pasangan minimalis.
   - Countdown tipografis minimalis bergaris hairline editorial tanpa box kaku.
   - Side Navigation Floating Frosted Glass Card ala daftar isi majalah (*Table of Contents*) bernomor urut (01 Home s.d. 08 RSVP & Wishes), auto-height dengan backdrop click-outside dismissal, dan cover berlabel special issue.
   - Responsif 100% full-bleed di layar mobile/tablet dan desktop split-screen 460px.
3. **Aurelia (`themes/wedding/minimalist/aurelia.html`)**
   - Kanvas video sutra bergerak (*Video Canvas Backdrop*) dengan fallback poster.
   - Partikel kelopak bunga melayang lembut (*ambient petals*).
   - Kartu kapsul kaca frosted glass asimetris (32px radius).
4. **Artisan (`themes/wedding/minimalist/artisan.html`)**
   - Estetika tipografi atelier kontemporer dengan palet monokromatik hangat.
   - Transisi foto asimetris dan galeri grid editorial dinamis.
   - Multi-Layer Visual Slots: Layar Sampul Fullscreen Global Desktop, Fixed Parallax Background Layer (`globalBgUrl`), Seksi Pembuka Khusus (`homePhotoCssUrl`), dan Penutup Adaptif Full-Height (`closingPhotoUrl`).
5. **Verona (`themes/wedding/minimalist/verona.html`)**
   - Estetika editorial modern minimalis dengan tipografi serif elegan dan tata letak majalah berkelas.
   - Menggunakan kanvas fallback background `/assets/ornaments/background/background-cream.webp` dengan visibilitas 100% (`opacity: 1; filter: none;`) dan kanvas scrim transparan.
   - Alur seksi lengkap hulu-ke-hilir: `#home` opening hero, `#couple` (peran dinamis `firstRoleLabel`/`secondRoleLabel`), `#events`, `#gallery`, `#story`, `#gift`, `#rsvp`/`#wishes`, dan penutup 100vh.
6. **Aeterna (`themes/wedding/minimalist/aeterna.html`)**
   - Desain minimalis bersih bertekstur kertas mewah dengan whitespace lega dan aksen tipografi fluid.
   - Menggunakan kanvas fallback background `/assets/ornaments/background/background-cream1.webp` (`opacity: 1; filter: none;`) dan scrim transparan murni.
   - Tata letak lengkap dengan kartu mempelai adaptif peran dan discrete parents architecture.

### B. Traditional Wedding Series (`themes/wedding/traditional/`)
1. **Prameswari (`themes/wedding/traditional/prameswari.html`)**
   - 3D Wax Seal Envelope opening modal dengan stempel lilin emas (`BUKA ✦`).
   - Portal kubah lengkung keraton (*Traditional Arch Portals*) berbingkai emas.
   - Tekstur kertas perkamen antik & ornamen klasik Nusantara.
2. **Dillalucky (`themes/wedding/traditional/dillalucky.html`)**
   - Motif floral tradisional yang anggun dengan sentuhan pastel sakral.
3. **La Galigo (`themes/wedding/traditional/lagaligo.html`)**
   - Kemegahan Etnik Adat Bugis-Makassar berbalut Deep Emerald (`#003f30`), aksen Emerald Rich (`#059669`), dan kilau benang emas sutera Bugis (`#f9e7bc` / `#e5cb93`).
   - Pola ornamen tenun geometris khas Bugis (*cross-hatch lattice pattern* via CSS murni terisolasi).
   - Bingkai empat sudut emas klasik (*four-corner traditional filigree frames*) pada kartu mempelai dan kutipan ayat.
   - Arsitektur Desktop Split 460px presisi (Fixed Left Hero wallpaper + Right 460px mobile emulation panel).
   - Terintegrasi penuh dengan seluruh section Luxenary: Cover Pop-up reveal berbalut **Amplop 3D Interaktif (Click-to-Open Diamond Envelope Sleeve)** presisi 220px dengan segel lilin emas inisial mempelai, kartu tamu yang menyembul dari dalam kantung saat dibuka, dan tombol teks murni 'BUKA UNDANGAN'; Slide Pembuka Opening Hero `#home` (100vh / 100dvh standalone) berbalut Bismillah & Ayat Suci, Mempelai, Save the Date & Countdown, Rangkaian Acara, Love Story, Galeri Foto & Video, Rekening Digital Gift, Live RSVP & Buku Tamu, QR Receptionist check-in, dan Floating Navigation & Audio Dock.
   - Mengadopsi standar arsitektur **Zero-Fake Fallback & Infinite Seamless Flow**: kanvas scroll transparan tanpa border potongan (`border-bottom: none;`), serta footer penutup adaptif yang murni 100% transparan saat tanpa foto penutup (`no-closing-photo` $\rightarrow$ `background: transparent; border-top: none;` tanpa scrim overlay). Hal ini menjamin kanvas warna dasar Emerald Deep dan motif tenun sutra Bugis mengalir utuh dari atas hingga ujung bawah layar.
   - Terintegrasi dengan tipografi aksara otentik Bugis **Lontara** (`public/fonts/Lontara.ttf`) sebagai aksen budaya luhur: ungkapan *Salama'* di Cover, Hero Sidebar, dan Footer, simbol *Botti'* di Seksi Mempelai, serta petuah sakral perkawinan *Sipakatau, Sipakalebbi, Sipakainge* di kartu kutipan pembuka.
   - Mengadopsi **Dynamic Palette Tokens 100% Bebas Hardcode** (`color-mix(...)`, `var(--bg-dark)`, `var(--primary)`, `var(--accent)`): seluruh layer gradasi cover overlay, sidebar hero desktop, amplop interaktif, form RSVP, dan kartu mengalir reaktif mengikuti palet showroom yang aktif tanpa warna mati.

### C. Modern Wedding Series (`themes/wedding/modern/`)
1. **Wave (`themes/wedding/modern/wave.html`)**
   - Kurva lengkung dinamis (*organic fluid waves*) dengan aksen gradasi halus.
2. **Papercut (`themes/wedding/modern/papercut.html`)**
   - Kertas karton kraft daur ulang fisik dengan jahitan garis putus-putus (*2px dashed stitch*).
   - Foto cetak polaroid miring ($-2^\circ$ dan $+2^\circ$) dengan aksen washi tape.
3. **Ameera (`themes/wedding/modern/ameera.html`)**
   - Tipografi minimalis modern dengan layout kartu bersih dan palet dusty rose.
4. **Chronicle (`themes/wedding/modern/chronicle.html`)**
   - Gaya jurnal editorial majalah eksklusif dengan tipografi Times-style masthead. Mengusung struktur slot visual presisi: Dynamic Desktop Sidebar (`{{sidebarPhotoUrl}}`), Cover Pop-up (`{{landingCoverUrl}}`), Slide Hero Pembuka Editorial `#home` (`{{homePhotoCssUrl}}`), dan Wallpaper Kanvas `.fixed-bg-layer` yang fokus presisi di kolom undangan 460px (`{{globalBgUrl}}`). Kanvas Home bersih tanpa menimpa foto tekstur demo saat slot dikosongkan.
5. **Lumina (`themes/wedding/modern/lumina.html`)**
   - Sinematografi modern perak (*Modern Cinema / Silver Screen Aesthetics*) dengan pencahayaan prisma lembut, bingkai foto *Cinema Viewfinder* beraksen sudut kamera, dan *Cinematic Reel Timeline* (cardless dengan *silver lens aperture nodes* dan pemisah babak *dashed separator*).
6. **Solaria (`themes/wedding/modern/solaria.html`)**
   - Nuansa hangat terik matahari senja (*warm sunset aesthetics*), terracotta modern, dan kartu transparan elegan.
   - Dilengkapi Seksi Pembuka Opening Hero 100vh `#home` dengan Sunset Arch Photo Frame (`{{homePhotoUrl}}`), nama mempelai, tagline pernikahan, dan tanggal perayaan.
   - Kartu profil mempelai adaptif peran (`firstRoleLabel`/`secondRoleLabel`), sinkronisasi dock navigasi link `#home`, serta pendaftaran `#home` ke selektor viewport slide 100vh CSS.
   - Kanvas fallback background terhubung langsung ke `/assets/ornaments/background/background-cream.webp` dengan visibilitas 100% dan scrim transparan.
7. **Badrika (`themes/wedding/modern/badrika.html`)**
   - Garis lengkung arsitektural mewah (*Architectural Arch Portals*) dengan palet emerald mendalam dan aksen emas kontemporer. Murni estetika modern tanpa ornamen adat.
8. **Candani (`themes/wedding/modern/candani.html`)**
   - Modern Botanical Floral berpadu palet warna bumi (*terracotta, sand, warm gold*) yang terkunci mandiri di `:root` tema master.
   - Arsitektur Desktop Split 460px presisi: `.sidebar-desktop .left-hero` dinamis (`calc(100% - 460px)`), panel undangan terisolasi 460px, serta kanvas `.fixed-bg-layer` fokus 460px di desktop dan 100% di mobile.
   - Home Section dinamis murni tanpa card (`#home` berpadu *optical center typography* dengan ritme vertikal kompak sehingga teks doa & countdown menyatu leluasa dengan kanvas latar belakang).
   - Profil Mempelai Card-less Staggered (`.couple-staggered-container`): Menghilangkan kotak card tebal, mempertahankan bingkai kubah melengkung berbayangan mewah (*luxury layered shadow*), First (Pria) berposisi di kiri dengan inisial huruf pertama bergradasi (*watermark gradient*) di sisi kanannya, Second (Wanita) di kanan dengan inisial di sisi kirinya, terhubung oleh ampersand puitis `&`, serta bebas dari efek loncat hover/scroll yang mengganggu.
   - Keterangan Orang Tua Terstruktur Anti-Orphan & Murni String Bebas (`.couple-parents`): Menggunakan pemisahan 4 kolom terstruktur (`groomFather`, `groomMother`, `brideFather`, `brideMother`) dengan deteksi awalan otomatis (`{{firstParentPrefix}}` = "Putra dari" / "Putri dari") dan penataan hierarki vertikal per baris tanpa paksaan awalan Bpk/Ibu, sehingga klien bebas menuliskan nama langsung, gelar akademik, atau status almarhum/almarhumah (`Alm.`, `Almh.`), tersusun rapi tanpa patah kata (*no orphan wrapping*).
   - Smart Bottom Dock dengan navigasi berlabel 'Home' (menuju `#home`), integrasi pemutar musik langsung di dock (`#musicToggle` berstatus pulsing animasi saat menyala, tanpa emoji OS), dan integrasi Universal Smart Dock Home Zone Guard (`body.lux-at-home-zone`).
   - Zero-hardcode dengan atribut `data-lux-field`, peranan mempelai dinamis (`{{groomRole}}` & `{{brideRole}}`), divider floral ornamen SVG khas, serta modal QR Check-in (`#modalBg`) terpadu.
9. **Mayang (`themes/wedding/modern/mayang.html`)**
   - Keanggunan kontemporer (*Contemporary Golden Chic*) dengan dukungan penuh Dynamic Modern Palette (`--mayang-gold`, `--mayang-gold-light`, `--mayang-dark`, `--mayang-card`, `--mayang-border`) berbasis `:root` tokens dan `color-mix(...)`.
   - Mengadopsi kanvas `.fixed-bg-layer` anti-lag iOS yang terkunci di dalam kolom layout wrapper 460px (tidak bocor ke background desktop).
   - Discrete Parents Architecture (`{{firstParentPrefix}}`, `{{firstFather}}`, `{{firstMother}}`, `{{secondParentPrefix}}`, `{{secondFather}}`, `{{secondMother}}`) lengkap dengan frame lengkung modern dan inisial monogram melayang.
   - Identifikasi seksi pembuka menggunakan ID `#home` yang kompatibel penuh dengan injeksi template engine (`homePhotoCssUrl` untuk kanvas bersih tanpa fallback tekstur jika kosong).
   - Integrasi seksi kisah `#story` (`{{storyItemsHtml}}`), monogram pembatas modern SVG murni tanpa emoji OS, Smart Bottom Dock dengan audio toggle terintegrasi (`luxToggleAudio()`), serta modal voucher souvenir QR (`#modalBg`).
   - Terpasang atribut `data-lux-field` lengkap untuk mendukung pengalaman Live Visual Studio Click-to-Edit.
10. **Starlit Dreams (`themes/wedding/modern/starlit-dreams.html`)**
    - Celestial Midnight Elegance berpadu palet emerald mendalam (`#1b4332`, `#2d6a4f`, `#d7bb83`) dan aksen bintang bersinar (*starlit sparkle*).
    - Tipografi mewah dual font lokal: *Geraldo Island* (display serif berkelas untuk nama mempelai) & *Romland* (signature accent script untuk sub-judul & floating monogram).
    - Ornamen visual khas: *Midnight Baroque Mirror Oval Frame* (`midnight-icon.webp`) sebagai wadah lencana cover & hero photo, serta aksen *Watercolor Yellow Florals with Mint Ribbon Bow* (`couple-frame-1.webp` & `couple-frame-2.webp`).
    - Kepatuhan penuh Standar Emas Blueprint: desktop split 460px, 3-layer background stack, discrete parents architecture, universal audio & RSVP handling, countdown timer hari H, dan dynamic CSS tokens tanpa hex mati.
11. **Burgundy Royale (`themes/wedding/modern/burgundy-royale.html`)**
    - Opulent Vintage Burgundy Royale berpadu tipografi prestisius *Iskry Regular* (`public/fonts/burgundy-royale/Iskry-Regular.woff2`), *Vidaloka* (Bodoni serif), *Cinzel* (Roman capitals), dan *Imperial Script*.
    - Nuansa warna burgundy merah tua anggur mewah (`--primary`), rose wine (`--secondary`), dan sampanye antik hangat (`--accent`).
    - Ornamen visual khas: lukisan cat minyak mawar burgundy mewah (`bunga-burgundy-royale.webp`) di sudut-sudut kartu, ornamen pemisah simetris vintage, dan bingkai kubah katedral romanesque (*Cathedral Romanesque Arch Framing* `border-radius: 500px 500px 0 0`).
    - Kepatuhan penuh Standar Emas Blueprint: desktop split 460px, 3-layer background stack, discrete parents architecture, universal countdown timer hari H, interactive inline RSVP & ucapan live feed, dan dynamic CSS tokens 100% bebas hardcode.
12. **Vintage Forest (`themes/wedding/modern/vintage-forest.html`)**
    - Botanical Vintage Elegance berpadu tipografi khas *Mea Culpa* (kaligrafi skrip romantis), *Caudex* (serif klasik), *Cinzel* (kapital megah), dan *Aboreto* (huruf ukir geometris).
    - Nuansa warna hijau botani mendalam (`--primary`), sage olive green (`--secondary`), dan aksen emas antik / pasir hangat (`--accent`).
    - Ornamen visual khas: dedaunan eukaliptus botani rimbun (`bunga-botani2.webp`) yang mengambang anggun di sudut kartu cover, hero arch, dan footer penutup, dipadukan bingkai kubah arsitektural (*Romanesque Arch Framing* `border-radius: 350px 350px 0 0`).
    - Kepatuhan penuh Standar Emas Blueprint: desktop split 460px, 3-layer background stack, discrete parents architecture, universal countdown timer hari H, interactive inline RSVP & ucapan live feed, dan dynamic CSS tokens 100% bebas hardcode.

### D. Personal & Keluarga Series (`themes/personal/{minimalist,modern,traditional}/` — 37 Tema Master)
Seluruh tema 1-profil personal dengan dukungan blok orang tua opsional, slot foto mandiri `PROFILE_PHOTO`, seksi Kisah & Perjalanan Hidup (`#story`) yang dapat diaktifkan/dinonaktifkan klien, dan tag `subEvent` dinamis:
1. **Sub-Acara Ulang Tahun (`subEvent: "Ulang Tahun"`):** `festivo`, `kalandra-birthday`, `Disconnect` (`lentera`), `balon`, `lilin`, `pita`, `konfeti`, `mahkota-kecil`, `tujuh-belas`.
2. **Sub-Acara Khitanan (`subEvent: "Khitanan"`):** `al-fariz`, `amanah`, `ksatria`, `putra`, `fitrah`, `syukur`, `keberkahan`, `bintang-kecil`, `fajar`.
3. **Sub-Acara Aqiqah (`subEvent: "Aqiqah"`):** `al-khalid`, `embun`, `buah-hati`, `anugerah`, `pelita`, `doa-ibu`, `permata`, `cahaya-kecil`, `buaian`.
4. **Sub-Acara Wisuda (`subEvent: "Wisuda"`):** `cendekia`, `toga`, `almamater`, `cumlaude`, `langkah-baru`, `mimbar`, `lentera-ilmu`, `karya`, `gerbang`, `prasasti`.

### E. Acara & Event Umum Series (`themes/event/{minimalist,modern,traditional}/` — 10 Tema Master)
Seluruh tema acara non-personal (murni tanpa blok orang tua `parentsHtml = ""`), menggunakan slot visual mandiri `EVENT_PHOTO`, mendukung seksi Tonggak Perjalanan / Milestone (`#story`) opsional, dan tag `subEvent` dinamis:
1. **`sinergi`, `forum`, `podium`, `lencana`, `gala`, `jejaring`, `seremoni`, `silaturahmi`, `harmoni`, `temu`.**

### F. Developer Blueprints & Starter Kits (`themes/_blueprints/` & `public/downloads/`)
- **Wedding Starter Blueprint (`themes/_blueprints/wedding/starter-blueprint.html` & `starter-blueprint-wedding.html`)**
- **Personal & Keluarga Starter Blueprint (`themes/_blueprints/personal/starter-blueprint-personal.html`)**
- **Acara & Event Umum Starter Blueprint (`themes/_blueprints/event/starter-blueprint-event.html`)**
- **Theme Blueprint Guide (`themes/_blueprints/wedding/BLUEPRINT_GUIDE.md`)**
- **Blueprint pernikahan sebagai dasar Theme Builder (23 Okt 2026):** seluruh warna, huruf, dan tekstur hanya di `:root` (termasuk `--on-dark`, `--on-primary`, `--card-bg`, `--bg-canvas`, `--overlay`, `--success`, `--danger`, `--font-heading/body/script`); 34 kunci label Studio tampil di render; slot `HOME_PHOTO` (foto pembuka, hanya bila diunggah) dan `LANDING_COVER_DESKTOP` (sampul desktop) ditempatkan; hitung mundur tanpa tanggal contoh; animasi masuk `data-lux-anim` (tanpa JavaScript isi tetap tampil); setiap seksi bertanda `data-lux-section` dan penanda ornamen. Salinan `public/downloads/starter-blueprint.html` dan `starter-blueprint-wedding.html` wajib identik (dijaga `themeBuilder.test.ts`).

### F. Standar Kontrak Placeholder Nama Mempelai (Cover vs Profil)
1. **Cover Buka Undangan, Hero Title, Sidebar Desktop, & Closing Footer**:
   - **MUTLAK** menggunakan Nama Panggilan murni dari `participantsJson.groom.nickname` / `participantsJson.bride.nickname` (`{{firstNickname}} & {{secondNickname}}` atau alias `{{firstName}} & {{secondName}}`).
   - Menghadirkan kesan visual yang intim, elegan, bersih, dan proporsional tanpa kepadatan gelar akademik atau nama panjang.
2. **Seksi Profil Mempelai (*The Couple Section*)**:
   - **Aksen / Header Atas Foto**: Menggunakan Nama Panggilan murni (`{{firstNickname}}` / `{{secondNickname}}`).
   - **Detail Identitas Resmi Bawah**: Menggunakan Nama Lengkap beserta Gelar Akademik/Adat (`{{firstDisplayName}} & {{secondDisplayName}}` atau `{{firstFullName}} & {{secondFullName}}`).
   - **Arsitektur Kartu Gender-Adaptif**: Menggunakan class `couple-{{firstGender}}` dan `couple-{{secondGender}}`, foto dinamis `{{firstPhotoUrl}}` dan `{{secondPhotoUrl}}`, label peran `{{firstRoleLabel}}` dan `{{secondRoleLabel}}`, silsilah orang tua (`{{firstParents}}` & `{{secondParents}}`), dan akun Instagram (`@{{firstInstagram}}` & `@{{secondInstagram}}`). Ornamen fisik adat terikat ke gender persona murni, sehingga tidak akan tertukar saat switch `BRIDE_FIRST`.
3. **Monogram & Inisial Logo Dinamis (`firstInitial`, `secondInitial`, `coupleMonogram`)**:
   - Menghasilkan huruf inisial kapital mempelai secara otomatis berbasis `displayOrder` (`Julian` -> `J`, `Valerie` -> `V`).
   - Digunakan untuk *brand crest watermark* di sudut kiri atas desktop hero atau badge monogram.
4. **Sub-teks & Eyebrow Seksi Profil Universal**:
   - `{{coupleSectionEyebrow}}` (default: `THE COUPLE`).
   - `{{coupleSectionTitle}}` (default: `Mempelai`, mendukung *Inline Live Editor* via `data-lux-field="customLabels.coupleTitle"`).
   - `{{coupleSectionSub}}` (pengantar pernikahan universal non-sektarian).

### F. Standar Proporsi Desktop Split 460px (Golden Ratio Architecture)
Ke-81 tema master fisik dan starter blueprint memuat aturan split layar desktop `calc(100% - 460px)` (dihitung 2 Des 2026 dengan `grep -l "calc(100% - 460px)"`; breakpoint `≥ 900px` atau `≥ 1024px`):
1. **Sidebar Hero Kiri Dinamis (`width: calc(100% - 460px)`):** Membentang mengisi seluruh sisa ruang layar lebar/widescreen secara responsif.
2. **Panel Undangan Kanan Terkunci 460px (`width: 460px; margin-left: calc(100% - 460px)`):** Menjaga rasio emas visual smartphone flagship tanpa distorsi tombol melebar atau tipografi renggang di monitor besar.
3. **Fokus Latar Belakang & Video (`.fixed-bg-layer` & `.lux-fixed-bg-video`):**
   - Layar Ponsel: Membentang penuh 100% viewport (`width: 100%; left: 0`).
   - Layar Desktop: Terkunci di kolom kanan 460px (`left: calc(100% - 460px); width: 460px;`), mencegah latar terpotong atau tumpang-tindih di balik sidebar hero kiri.
4. **Navigasi Dock Mengambang:** Terpusat presisi di tengah kolom undangan kanan via `left: calc(100% - 230px) !important;`.
5. **Standar Tipografi Anti-Overflow Panel Kanan:**
   - Karena perhitungan unit `vw` mengevaluasi layar monitor penuh (1440–1920px), seluruh judul seksi `.sec-main-title, .sec-heading` dikunci maksimal pada `font-size: clamp(1.75rem, 2.1rem, 2.3rem) !important;` dengan aturan protektif `overflow-wrap: break-word !important; word-break: break-word !important;`.
   - Padding seksi desktop dinormalisasi menjadi `1.8rem` (~57px), menjamin ruang konten efektif sebesar ~404px yang identik dengan layar mobile sesungguhnya.
6. **Integrasi Starter Blueprint Synchronization:**
   - Arsitektur Golden Standard split 460px, seksi pembuka 100vh `#home`, dan aturan tipografi anti-overflow dibundel secara identik 1:1 di kedua berkas cetak biru: [`themes/_blueprints/wedding/starter-blueprint.html`](../themes/_blueprints/wedding/starter-blueprint.html) dan [`public/downloads/starter-blueprint.html`](../public/downloads/starter-blueprint.html). Dilengkapi kustomisasi seleksi kursor `::selection` berbasis token palet aktif.
7. **Smart Auto-Hide Navigasi Dock & Home-Safe Floating Audio (`initSmartDock` / `initSmartControls`):**
   - Seluruh tema mengadopsi mekanisme auto-hide pintar hardware-accelerated (`translate3d` & `opacity`).
   - **Home-Safe Audio FAB:** Saat tamu berada di seksi pembuka `#home`, tombol audio FAB mengambang (`#musicToggle` / `.audio-fab`) disembunyikan secara mutlak (`fab-hidden`) agar keindahan panggung pembuka 100vh bebas polusi visual. Begitu tamu scroll melintasi batas seksi pembuka, tombol audio otomatis muncul dan menyelaraskan visibilitasnya dengan `.bottom-dock`.
   - Saat tamu menggulir ke bawah cepat untuk membaca konten atau tiba di outro penutup, dock dan tombol musik mengambang meluncur keluar layar secara serentak demi menghadirkan viewport yang 100% bersih dan imersif.
   - Saat tamu menggulir ke atas (delta $\ge$ 12px), mencapai footer, atau menekan menu navigasi, seluruh kontrol mengambang otomatis meluncur masuk kembali dengan transisi lembut (`cubic-bezier(0.16, 1, 0.3, 1)`). Jika tamu kembali ke `#home`, audio FAB otomatis tersembunyi kembali.
8. **Smart Mobile Fullscreen (`requestSmartFullscreen()`):**
   - 31 dari 81 tema master (semuanya wedding; dihitung 2 Des 2026 dengan `grep -l "requestSmartFullscreen("`) dan `starter-blueprint.html` mengeksekusi `requestSmartFullscreen()` saat tombol *"Buka Undangan"* diklik.
   - Memicu Fullscreen API native (`requestFullscreen`, `webkitRequestFullscreen`, `mozRequestFullScreen`, `msRequestFullscreen`) dengan penanganan fallback `window.scrollTo(0, 1)` untuk menyembunyikan address bar browser smartphone (Safari iOS / Chrome Android) demi menghadirkan viewport imersif bebas gangguan navigasi browser.

### G. Standar Global Seksi Penutup / Outro 100vh (`.site-footer`)
1. **Dua Mode Tampilan Outro Adaptif:**
   - **Mode Tanpa Foto (`.no-closing-photo`):** Footer transparan 100vh tanpa garis batas (`background: transparent; border-top: none;`). Seluruh konten terpusat sempurna di tengah layar (`display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; gap: 1.5rem;`).
   - **Mode Ada Foto (`.has-closing-photo`):** Foto penutup (`CLOSING_COVER`) mengisi latar belakang layar penuh via inline style `style="{{closingBgStyle}}"`. Layout bertransformasi ke `justify-content: space-between; align-items: center;` dengan padding vertikal clamp.
2. **Komponen Standar Footer:**
   - **Ornamen Kultural Statis (`.closing-top-ornament`):** Diposisikan di bagian atas footer. Menggunakan ukuran terstandarisasi (`max-width: 95px` saat no-photo, `max-width: 80px` saat has-photo) dengan drop-shadow hitam natural (`filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.45));`) tanpa pendaran neon glow artifisial.
   - **Blok Konten Penutup (`.closing-content`):** Membungkus kutipan penutup (`{{closingQuote}}`), sub-judul penutup (`{{closingSub}}`), dan nama mempelai (`{{firstName}} & {{secondName}}`). Pada mode foto, blok ini otomatis merapat ke bagian bawah layar, membiarkan wajah mempelai pada foto latar belakang terekspos bersih tanpa tertutup teks.

### H. Arsitektur Preloader Hibrida & Anti-Visual Leak Guard
Sistem mengimplementasikan proteksi pembuka dua tingkat (*Hybrid Preloader Architecture*) untuk mencegah bocornya lapisan isi undangan sebelum aset gambar cover pembuka selesai diunduh:
1. **Prioritas Preloader Master (`id="themePreloader"`):**
   - Jika tema master memiliki elemen berkontrak `id="themePreloader"`, engine **TIDAK** menyuntikkan preloader bawaan, memberikan keleluasaan penuh bagi desainer untuk menciptakan animasi dan ornamen khas tema.
2. **Injeksi Preloader Universal (Fallback Mewah Bawaan Engine):**
   - Jika tema tidak memiliki `id="themePreloader"`, engine otomatis menyuntikkan Universal Preloader berlatar obsidian (`#0c0c0e`, z-index 999999) yang berfokus murni pada inisial monogram tipografi editorial mewah (*Native Luxury Serif Didot/Georgia*) yang melekat sejak milidetik ke-0 (`{{firstInitial}} & {{secondInitial}}`) dengan margin vertikal terkalibrasi (24px) di atas bilah progres berkilau (*golden shimmer bar*). Elemen nama lengkap panjang ditiadakan di fase splash ini guna menjamin zero-line-break pada nama panjang/gelar akademik serta memberikan ruang bernapas visual (*breathing room*) yang tenang.
3. **Solid Backdrop Guard:**
   - Seluruh selektor cover pembuka diproteksi dengan `background-color: #0c0c0e !important;` sehingga peramban tidak pernah menampilkan latar tembus pandang ke seksi di bawahnya.
4. **Universal Client Dismissal Driver (`initPreloaderGuard`):**
   - Runtime klien di `lib/renderTemplate.ts` menghitung durasi sejak first paint. Begitu gambar cover selesai di-decode (`landingCoverUrl`), preloader ditahan hingga genap memenuhi **durasi minimal 1.2 detik (1200ms)** agar tamu sempat menikmati monogram dan kilau emas tanpa terburu-buru.
   - Setelah durasi minimal tercapai, preloader memudar mulus via `.preloader-hidden` (transisi opacity 600ms) dan dicopot dari DOM (`remove()`).
   - Dilengkapi *Safety Timeout 2.5 Detik (2500ms)* agar pengunjung dengan koneksi lambat tidak pernah terhenti di layar preloader.
5. **Keamanan 100% Publikasi (Baked Standalone Safe):**
   - Saat undangan diterbitkan melalui `staticPublisher.ts`, seluruh struktur preloader, CSS inline, dan runtime dismissal di-bake secara permanen ke dalam file HTML mandiri (`data/published/ids/{id}.html`), menjamin performa instan tanpa flicker di semua platform hosting.

### H. Dual-Native Studio & Master Catalog Architecture

**File Kunci:** `themes/*.html`, `lib/renderTemplate.ts`, `lib/themeDefaults.ts`, `app/(client)/dashboard/invitation/[id]/page.tsx`

Sistem Studio Editor Klien dan Admin dirancang dengan arsitektur **Dual-Native Mode** yang menyatukan kenyamanan pengisian data formulir dengan pratinjau real-time pada template master katalog resmi:

1. **Dual-Native Studio Switcher & Real-time Synchronization:**
   - **Tab 1: Form Data (`form`):** Antarmuka input data terstruktur mencakup 15 seksi undangan (Pasangan, Acara, Cerita Cinta, Galeri, Tanda Kasih, Musik, Pengaturan Tampilan, Label UI).
   - **Tab 2: Live Editor (`live`):** Simulator dual-view interaktif (Mobile Phone Mockup 380px & Desktop Widescreen Mockup) yang ter-mount secara persisten di DOM (`style.display`).
   - **Two-Way Scroll Sync:** Pengguliran pada salah satu viewport menggerakkan viewport pasangan secara proporsional dengan proteksi anti-echo guard dan normalisasi container scroll (window vs `.right-panel`).
   - **Form Keystroke Live Projection:** Setiap pengetikan pada input formulir dasbor langsung diproyeksikan seketika ke elemen `[data-lux-field]` di kedua iframe tanpa perlu simpan atau refresh.
   - **Universal Envelope Open Sync:** Tombol *"Buka Undangan"* di dalam iframe manapun maupun tombol *"Buka Amplop"* di toolbar dasbor membuka sampul kedua layar secara serentak di semua tema.
   - **Zero-Reload Tab Switching:** Peralihan antara Form Data dan Live Editor berlangsung instan tanpa reload, menjaga integritas status amplop dan draft sementara.

2. **Master Catalog Template Engine (28 Tema Fisik):**
   - Setiap tema merupakan template HTML/CSS/JS mandiri di direktori `themes/{kategori}/{nama}.html` (Modern, Tradisional, Minimalis, dsb.). Termasuk rumpun tema Sulawesi Selatan: **Toraja** (`toraja.html`), **Toraja Rantepao** (`rantepao.html`), **Toraja Makale** (`makale.html`), **Bugis** (`bugis.html`), **Bone** (`bone.html`), **Wajo** (`wajo.html`), **Soppeng** (`soppeng.html`), **Makassar** (`makassar.html`), **Gowa** (`gowa.html`), **Maros** (`maros.html`), **Takalar** (`takalar.html`), dan **Bulukumba** (`bulukumba.html`) yang mengangkat kekayaan kultural dengan ornamen otentik dan 9 slot media lengkap.
   - `lib/renderTemplate.ts` mengeksekusi injeksi data dinamis klien ke dalam placeholder token template master dengan keamanan XSS escaping, CSS token palet dinamis, serta integrasi Smart Dock & Hybrid Preloader.

3. **Injeksi Blueprint Aman & Zero-Bespoke Isolation:**
   - Tidak ada ketergantungan pada blok puzzle eksperimental atau builder dinamis terpisah.
   - Semua tema katalog teruji secara visual di viewport mobile, tablet, dan desktop widescreen dengan layout split desktop elegan.

### I. Standar Editorial Luxury Typography & Eliminasi Panah AI (Landing Page & CTA)
1. **Clean Editorial Button Standard (`btn-primary`, `btn-secondary`, `btn-cta`):**
   - Menghilangkan total seluruh SVG panah generik bawaan AI (`M2 7h10M7 2l5 5-5 5`) dan karakter literal `→` pada seluruh tombol aksi primer dan tautan CTA halaman utama.
   - Mengunci aturan `white-space: nowrap;` dan `justify-content: center;` pada seluruh tombol kapsul untuk mencegah patahnya teks menjadi dua baris (*unwanted multiline wrap*) di layar smartphone kecil.
   - Merampingkan microcopy dari kalimat terjemahan mesin kaku (*"Pelajari Cara Kerja Lengkap"*) menjadi microcopy tegas editorial (**"Pelajari Cara Kerja"**).
   - Menyesuaikan batas kaku mobile (`max-width: 280px` / `260px`) menjadi lebar fleksibel ergonomis sentuhan jempol (`width: auto; min-width: 210px; max-width: 300px; padding: 0.85rem 1.8rem;`).
2. **Alternating Zig-Zag Showcase & 3D Isometric Mirroring (Seksi Pengalaman):**
   - Menyelaraskan ritme visual panggung halaman utama menjadi selang-seling berimbang (A - B - A): Koleksi (Mockup Kanan), Studio Mandiri (Mockup Kiri), Pengalaman (Mockup Kanan).
   - Memindahkan teks narasi ke sisi kiri untuk membebaskannya dari tabrakan visual dengan tubuh kedua mempelai pada background foto `pengalaman_bg.webp`.
   - Mengalibrasi rotasi 3D iPad ke `rotateY(-14deg) rotateX(8deg) rotateZ(-1deg)` dan bayangan `-25px 35px 80px` agar layar menatap ke arah teks di kiri panggung, serta menyelaraskan mousemove parallax controller di frontend.

---

## 3. Studio Editor & Dynamic Multi-Event Architecture

Sistem Studio Editor Klien (`/dashboard/invitation/[id]`) menyediakan kendali kreatif tanpa batas (*100% Dynamic & Modular*):

1. **Multi-Event Dynamic Builder**:
   - Bebas menambah/menghapus sesi acara adat tanpa batasan (*Akad Nikah, Resepsi, Mappacci / Korontigi, Mapparola, Mappasili, Pemberkatan, Pengajian/Syukuran*).
   - Setiap sesi memiliki tanggal, waktu (WITA/WIB/WIT), gedung/lokasi, alamat, tautan Google Maps mandiri, label badge, dan catatan sesi.
2. **Dynamic Love Story & Bank Accounts**:
   - Menambah babak perjalanan cinta bertahap.
   - Menambah multiple rekening bank transfer dan upload barcode QRIS Digital Angpao.
3. **Seksi Opsional Elegan**:
   - **Turut Mengundang**: Daftar nama tetua keluarga besar / tokoh adat (1 baris per nama).
   - **Himbauan Acara**: Catatan kenyamanan tamu, parkir, dan ketepatan waktu.
   - **Pesan Khusus**: Puisi dan ucapan terima kasih mendalam.
   - **Wedding Filter & Live Streaming**: Tautan Instagram Filter AR dan siaran YouTube/IG/Zoom Live.
4. **Dress Code Visual Color Studio (Panduan Busana)**:
   - **Visual Color Swatches:** Bulatan warna interaktif dengan *native color picker* terintegrasi tanpa menghafal kode HEX.
   - **8 Preset Tren Pernikahan 1-Klik:** *Earthy Terracotta, Sage & Champagne, Dusty Rose & Blush, Royal Navy & Gold, Emerald Luxury, Modern Monochrome, Sogan Batik Nusantara, Sunset Lilac*.
   - **Smart Sync Tema:** Sekali klik `✨ Samakan Tema` untuk menyinkronkan warna busana dengan palet bawaan tema fisik yang sedang aktif.
   - **Live Guest Preview:** Pratinjau instan tampilan kartu busana yang akan dilihat oleh tamu undangan.
   - **Mode Lanjutan:** Opsi input teks manual kode hex dengan sinkronisasi dua arah (*two-way sync*).
4.1. **Live View Real-Time Preview Sync:**
   - **Injeksi Data Instan via PostMessage:** Setiap perubahan input form (nama mempelai, kutipan, label UI, data acara) langsung dipancarkan ke kedua iframe pratinjau (mobile dan desktop) melalui `postMessage` tanpa perlu simpan atau reload.
   - **Persistent DOM Mounting:** Berpindah antara tab Form Data dan Live Editor tidak me-reload iframe; posisi scroll, state amplop, dan input sementara tetap dipertahankan.
4.2. **Ultra-Slim Exclusive Accordion & Clean Preview Routing:**
   - **Exclusive Single-Expanded Mode:** Membuka salah satu seksi formulir secara otomatis menutup seluruh seksi lainnya (`single-expanded exclusive accordion`), membebaskan klien dari kelelahan *scrolling* panjang pada 15 seksi formulir.
   - **Header Ultra-Slim (~48px) & Eliminasi Blok Redundan:** Menghilangkan blok preview sekunder yang berulang di bawah kartu seksi, memangkas tinggi halaman formulir tertutup dari **4.101px** menjadi **~750px** (pas dalam 1 layar desktop penuh). Dilengkapi ringkasan *muted inline summary snippet* di samping judul seksi dan *full-row clickability*.
   - **Clean Preview Mode Routing (`mode=preview`):** Tombol *"Buka di Tab Baru"* dan navigasi pratinjau layar proteksi mengarahkan ke `mode=preview` murni tanpa widget floating atau panel editor yang menghalangi pandangan.
5. **Saklar Tampil/Sembunyikan (*Section Toggles*)**:
   - Klien dapat mengaktifkan/menonaktifkan seksi (*Love Story, Galeri Foto, Amplop Digital, Dresscode*) secara instan.
6. **Video Teaser Player Pre-Wedding**:
   - Mendukung tautan YouTube (Unlisted/Public), Vimeo, atau direct MP4 yang otomatis dirender sebagai pemutar video responsif 16:9 di bagian atas galeri.
7. **Smart Audit Protocol (Zero Data Bolong)**:
   - Audit 12 komponen sekuensial di `/dashboard/settings` (mencakup data teks inti, seluruh slot upload visual sampul & profil mempelai, serta modul opsional).
   - Sampul desktop: tanpa cover landscape klien, tema split menampilkan sampul HP di kolom 460 px (foto portrait utuh, panel kiri memakai Hero/sampul); dengan cover landscape, sampul layar penuh. Berlaku untuk semua tema; al-fariz, al-khalid, cendekia, festivo, kalandra-birthday, dan sinergi (dulu satu kolom di tengah) memakai hero kiri + kolom 460 px sejak 5 Nov 2026.
   - Sampul Pop-Up dan Foto Kedua Mempelai wajib terisi unggahan klien. Sidebar Desktop, Fixed Background, dan Foto Penutup opsional: bila kosong engine memakai sampul klien atau bawaan tema (`themeDefaultMedia`), tidak pernah foto `/demo/`.
   - Seksi dengan sakelar aktif wajib memiliki data lengkap (tidak boleh ada galeri/cerita/rekening kosong jika tombol toggle ON).
   - Seksi dengan sakelar mati secara transparan berstatus `Nonaktif (Dilewati)` dan otomatis lolos audit tanpa menghalangi peluncuran.
   - **Sinkronisasi Navigasi Runtime, Smart Dock Home Zone Guard & Ultra-Clean Outro Auto-Hide:** Seksi yang dimatikan otomatis terhapus dari DOM dan item navigasi dock bawah (`.bottom-dock a`) serta tombol audio floating (`.music-fab`) disembunyikan secara dinamis via `syncActiveTogglesUI()`. Selain itu, script mengawal status dock (`lux-at-home-zone`), memastikan dock bawah tetap tersembunyi secara murni di seksi Home/Hero dan hanya muncul saat scroll-up di seksi berikutnya. Saat tamu tiba di seksi penutup / footer paling bawah (`isNearBottom`), dock dan tombol kontrol otomatis tersembunyi (*outro auto-hide*) untuk tampilan 100vh yang bersih total, dan kembali muncul saat scroll-up.
8. **Pre-Flight Gatekeeper Checklist (6 Instrumen URL)**:
   - Menyajikan 6 instrumen URL resmi terpisah: (1) Pintu Utama Canonical, (2) Subdomain Eksklusif, (3) Simulasi Personalisasi Tamu (`?to=...`), (4) Portal Resepsionis & QR (`/receptionist`), (5) Galeri Kenangan Tamu (`/memories`), dan (6) Form Kamera Tamu (`/sharemoment`).
   - Tombol *"Rilis Undangan Resmi"* terkunci sampai ke-6 instrumen URL terkonfirmasi 100% oleh klien. Seluruh tautan didukung mode pratinjau saat status DRAFT (`?preview=<token>` bertanda tangan HMAC berlaku 6 jam yang diterbitkan untuk pemilik/admin, atau `?preview=true` dengan sesi pemilik/admin pada host yang sama) agar dapat diuji coba tanpa membuka akses publik prematur; tanpa token atau sesi, draf tetap menjawab 403.
9. **Portal Resepsionis & QR Scanner (`/receptionist`)**:
   - Mendukung akses melalui Subdomain (`namapasangan.domain/receptionist`), Canonical Slug (`/[slug]/receptionist`), dan Custom Domain (`customdomain.com/receptionist`).
   - Dilindungi PIN Panitia 4-10 digit (dienkripsi AES-256-GCM dua arah di database).
   - Menggunakan token sesi HMAC (`rcpt_${invitationId}_${hash}`) yang tersimpan di `localStorage`.
   - **Tampilan Hasil Check-in Informatif:** Menampilkan nama tamu, badge kategori (VIP/Keluarga/Umum), jumlah alokasi pax, serta **Kartu Lokasi Meja / Tempat Duduk** (e.g. `Meja 5`) secara mencolok untuk kemudahan panitia dan tamu.
   - **Header & Navbar Profesional:** 
      - Sisi Kiri: Menampilkan `BrandLogo` resmi dan nama platform.
      - Posisi Tengah: Judul aplikasi `"RECEPTIONIST SYSTEM"` dipusatkan (*perfect center*) untuk keseimbangan tata letak visual.
      - Sisi Kanan: Menggunakan tombol kontrol minimalis bebas teks dengan ikon SVG (indikator status online hijau, tombol *Fullscreen*, dan tombol *Kunci Layar*).
    - **Antarmuka Pemindai Minimalis & Fokus:** 
      - Judul pemindai disederhanakan menjadi **"SCAN"** (saat scanner tembak/input) dan **"KAMERA LIVE"** (saat pemindaian kamera), menghilangkan label panjang yang tidak perlu.
      - Kartu statistik kehadiran disembunyikan agar perhatian panitia tidak teralihkan dari alur verifikasi tamu.
      - **Daftar Tamu Ringkas:** Disediakan sebagai tombol kecil *dropdown* (*"Daftar Tamu"*) di dalam kartu pemindai tanpa badge angka/hitungan, menjaga kerapian layar utama.
    - **Fitur Kunci Layar (Logout Panitia):** Tombol modern di navbar header memungkinkan panitia mengunci kembali layar ke modal PIN kapan saja saat meninggalkan meja registrasi.
    - **Multi-Device Live Camera Engine (Laptop & Tablet):**
      - Kompatibel penuh dengan laptop webcam maupun tablet (iPad / Android Tablet) dengan auto-deteksi perangkat kamera.
      - Tombol dinamis *Balik Kamera* untuk beralih instan antara kamera depan (menghadap tamu di stand) dan kamera belakang (dipegang panitia).
      - Viewfinder interaktif dengan animasi laser scanner dan umpan balik suara *beep chime* (Web Audio API) saat QR terdeteksi.
      - Mekanisme *Anti-Double Scan Lock* (jeda 3 detik dengan overlay sukses) untuk mencegah pembacaan ganda yang tidak disengaja.
    - **Arsitektur Single-Screen Zero-Scroll Kiosk (`h-screen overflow-hidden`):** 
      - Seluruh antarmuka dikunci kokoh dalam 1 layar penuh tanpa scrollbar browser vertikal (`overflow-hidden`), mengeliminasi pergeseran layar (*elastic bounce* / scrolling) saat panitia menyentuh layar tablet atau laptop.
      - **Dua Kolom Simetris Penuh:** Kolom kiri (display tamu 5-grid) dan kolom kanan (scanner pemindai 7-grid) beroperasi dengan tinggi dinamis penuh (`h-full min-h-0`).
      - **Pemusatan Presisi & Tombol Reset:** Kartu status siaga dan hasil check-in di sisi kiri terpusat presisi (`my-auto`) dan dilengkapi tombol *"Kembali ke Siaga Scan"* agar panitia dapat mengembalikan tampilan ke status siap menerima tamu secara instan tanpa reload browser.
    - **Ambient Standby Screensaver (Watermark Monogram Cover):**
      - Sistem otomatis beralih ke mode *Ambient Standby Screensaver* jika tidak ada interaksi selama 2 menit (atau diaktifkan langsung via tombol Standby di navbar).
      - Menampilkan watermark elegan berukuran besar di tengah layar dengan latar radial stone gelap:
        - **Versi Live:** Watermark monogram inisial mempelai (e.g. `R & J`), nama lengkap pasangan, garis aksen emas tipis, dan jam digital realtime.
        - **Versi Demo:** Watermark besar Logo Platform (`BrandLogo`), tipografi `LUXENARY INVITE`, subteks sistem, dan jam digital realtime.
      - **True Standby Hardware Power-Saving & Privacy Protection:** Saat mode screensaver aktif, perangkat keras kamera (sensor CMOS & track MediaStream peramban) dimatikan tuntas secara otomatis demi mendinginkan prosesor (CPU/GPU), mencegah overheating pada tablet/laptop, menghemat baterai venue, serta menjamin privasi tamu (lampu webcam hijau padam). Begitu layar disentuh (*Tap to Wake*), tombol keyboard ditekan, atau barcode scanner tembak menembak tiket, screensaver tertutup seketika dan kamera kembali aktif siap memindai dalam ~400ms.
      - **Auto-Dismiss 15 Detik & Camera Pause Protection:** Kartu notifikasi hasil scan otomatis kembali ke status bersih *"Siaga Menerima Tamu"* dalam 15 detik jika didiamkan. Selama kartu notifikasi tampil, pemindaian kamera dijeda (*paused*) dan laser beam dimatikan sementara guna mencegah pemindaian berulang (*re-scan looping*) pada barcode yang sama.
      - **Throttled Standby Idle Timer:** Timer screensaver 120 detik (2 menit) dilengkapi proteksi *throttling* (1000ms) terhadap pergerakan mikro mouse/trackpad, memastikan transisi standby terjadi mulus saat meja registrasi sepi.
    - **Fullscreen Kiosk Mode & Color Scheme Isolation:** Mendukung mode layar penuh (HTML5 Fullscreen API) di perangkat tablet atau laptop untuk operasional kiosk meja registrasi, serta penguncian isolasi tema (*color-scheme: only light*) agar palet warna, tipografi, dan kontras visual tidak terdistorsi oleh pengaturan Dark/Light mode bawaan sistem operasi pengguna atau peramban.
    - **Offline-First Resilience:** Daftar tamu dan antrean scan offline disimpan di `localStorage`. Jika panitia mengunci layar saat masih terdapat antrean scan offline, sistem memberikan dialog konfirmasi keamanan tanpa menghilangkan antrean data yang tersimpan di perangkat.

---

## 4. Showroom Catalog with Browser Mockups (`/demo`)

- Grid e-commerce 4 kolom responsif.
- Setiap kartu memiliki **Jendela Mockup Browser** dengan *traffic light dots* (🔴 🟡 🟢) dan live scaled iframe.
- Label promo `NEW`, `50%`, dan tombol aksi kembar (`PREVIEW` & `PILIH TEMA`).
- Filter kategori: Semua Tema, Minimalis, Modern, Tradisional.

---

## 5. Media Pipeline & Cloudflare Edge Caching

1. **Dual Storage Mode (Cloudflare R2 & Local):**
   - Ditentukan secara dinamis via environment variable `STORAGE_PROVIDER` (`r2`, `s3`, `local`).
   - Mode R2 menggunakan `@aws-sdk/client-s3` v3 untuk persistensi cloud berkecepatan tinggi.
   - Mode Local menyimpan file di `public/uploads/` untuk kemudahan development lokal.
2. **Optimasi Gambar Otomatis (`sharp`):**
   - Konversi otomatis ke WebP, kompresi cerdas, auto-rotate EXIF, dan sharpening mikro.
3. **Pipeline Video Loop Sinematik (`FFmpeg`):**
   - Dukungan video background loop untuk `LANDING_COVER` (Cover HP portrait 9:16), `LANDING_COVER_DESKTOP` (Cover desktop landscape 16:9 fullscreen), `DESKTOP_SIDEBAR` (Hero desktop), dan `GLOBAL_FIXED_BG` (Latar kartu).
   - Format input: MP4, MOV (kamera iPhone), WebM.
   - Pemotongan otomatis maksimal 20 detik pertama (`-t 20`).
   - **True Seamless Crossfade Looping:** Menggunakan filter `xfade` (0.6s–1.2s) yang memadukan ekor video dengan kepala video secara transparan sehingga frame awal dan akhir 100% identik, menghasilkan pengulangan video mulus tanpa jump-cut patah.
   - Mode senyap (*Silent Loop*): Menghapus track audio (`-an`) untuk menghemat file ~20% dan menjamin pemutaran otomatis (*autoplay*) tanpa hambatan di iOS Safari dan Android Chrome.
   - Pembatasan frame rate ke 30 fps (`-r 30`) untuk efisiensi GPU dan memberikan efek gerak sinematik filmis.
   - Proteksi ukuran file berlapis dinamis: dikontrol melalui Admin Setting (default 50MB hingga 100MB untuk video Studio, dan 15MB untuk foto) dengan proxy body size limit Next.js 100MB.
   - Antrean enkode (18 Nov 2026): satu enkode per worker PM2; unggahan video/audio lain menunggu berurutan maksimal 40 detik, lalu ditolak HTTP 503 agar dicoba ulang, bukan berebut CPU sampai semuanya timeout (`withEncodeSlot`, `lib/videoOptimizer.ts`).
   - Rendering engine otomatis menyuntikkan tag HTML5 `<video class="..." autoplay loop muted playsinline webkit-playsinline>` dengan overlay gradasi kontras tinggi.
4. **Arsitektur Dual Cover Responsif (Mobile 9:16 vs Desktop 16:9 Fullscreen Override):**
   - **Mobile (< 900px):** Selalu menggunakan `LANDING_COVER` (rasio portrait 9:16) sebagai pop-up sampul pembuka layar HP.
   - **Desktop (≥ 900px):** Menggunakan `LANDING_COVER_DESKTOP` (rasio landscape 16:9). Jika slot desktop tidak diunggah, sistem otomatis beralih (*graceful fallback*) ke `LANDING_COVER` bawaan.
   - **Universal Fullscreen Override:** Pada tema dengan layout panel-terbatas (seperti Badrika, Candani, Mayang, Solaria, Lumina, Chronicle) yang secara bawaan membatasi cover pada kartu fixed 460px, saat `LANDING_COVER_DESKTOP` aktif, sistem otomatis menyuntikkan CSS override `@media (min-width: 900px)` yang memposisikan cover menjadi fullscreen fixed 100vw/100vh di seluruh monitor tanpa mengubah kartu undangan di dalamnya.
5. **Universal Fallback Ornamen Latar (`GLOBAL_FIXED_BG`) & Zero-Copy Architecture:**
   - **Pustaka Terpusat:** Latar cadangan tema master tersimpan terpusat di `public/assets/ornaments/background/` (dan `/public/assets/ornaments/bugis/` untuk adat Sulsel).
   - **Hukum Anti-Copy (Zero-Copy Policy):** Berkas ornamen sistem **TIDAK BOLEH** disalin (*copy*) ke direktori demo (`public/demo/...`) ataupun direktori unggahan klien (`public/uploads/...`). Berkas dipanggil langsung secara transparan melalui **path URL publik** (`/assets/ornaments/background/<nama-file>`) di dalam template master HTML.
   - **Perilaku di Studio Klien & Showroom Demo:**
     - Jika pengguna/admin mengosongkan media background (`globalBgUrl` = null/kosong), kanvas undangan tidak akan menampilkan layar hitam mati atau gambar pecah, melainkan otomatis mengekspos ornamen fallback bawaan tema di bawah lapisan gradasi pelindung kontras.
     - Begitu pengguna mengunggah foto/video kustom, selector `.has-custom-bg` dan CSS variable `--custom-bg: url('...')` aktif menggantikan fallback secara total dengan warna asli murni (`filter: none`).
   - **Fleksibilitas Desain & Ornamen Berlapis Tiap Tema:**
     - Setiap tema master memiliki kebebasan dan identitas desain mandiri.
     - Slot media upload (`LANDING_COVER`, `LANDING_COVER_DESKTOP`, `DESKTOP_SIDEBAR`) dapat dipadukan secara estetik dengan ornamen/motif latar sistem (seperti perpaduan layer di tema Makassar) untuk mempertahankan ciri khas visual tema tersebut.
   - **Matriks Fallback Ornamen 39 Tema Master:**
     - *Krem Lembut (`background-cream.webp`)*: `al-khalid` (Aqiqah), `verona`, `candani`, `papercut`, `solaria`, `vintage-forest`, `makassar`.
     - *Kertas Bertekstur (`background-cream1.webp`)*: `al-fariz` (Khitan), `aeterna`, `chronicle`.
     - *Floral Vintage (`background-flower.webp`)*: `aurelia`, `valente`, `ameera`, `lumina`, `mayang`, `prameswari`.
     - *Obsidian Monokrom (`background-monocrhome.webp`)*: `kalandra-birthday`, `kalandra`, `badrika`, `starlit-dreams`.
     - *Monokrom Geometris (`background-monocrhome1.webp`)*: `sinergi` (General), `cendekia` (Wisuda), `festivo` (Birthday), `artisan`, `wave`.
     - *Red & Gold Velvet (`background-red.webp`)*: `makale`, `rantepao`, `toraja`, `burgundy-royale`.
     - *Sulsel Bugis Maroon (`/assets/ornaments/background/bg-maroon.webp`)*: `bone`, `bugis`, `dillalucky`, `lagaligo`, `soppeng`, `wajo`.
     - *Sulsel Makassar Gold Lontara (`/assets/ornaments/background/bg-makassar.webp`)*: `bulukumba`, `gowa`, `maros`, `takalar`.
6. **Cloudflare Edge Caching & Wildcard Subdomain:**
   - Subdomain otomatis `*.luxenary.id` (contoh: `dimas-clarissa.luxenary.id`).
   - Cache statis dengan `Cache-Control: public, max-age=31536000, immutable`.
   - Beban server 0% dan loading instan di HP tamu.
7. **Isolasi Seksi Home (`HOME_PHOTO`) & Container Flush Alignment:**
   - Slot `HOME_PHOTO` ("Latar Belakang Home (Opsional)") terinjeksi mandiri pada Seksi 1 (`.slide-opening#home`) dengan gradient overlay pelindung teks judul dan kutipan.
   - Jika slot kosong, seksi Home tetap transparan memperlihatkan latar belakang fixed global (video loop atau foto kanvas).
   - Eliminasi total celah bawah (*gap*) 90px/110px di bawah footer `.site-footer` melalui `public/css/modules.css` dan `renderTemplate.ts`. Sejak 17 Nov 2026 tidak ada lagi CSS Scroll Snap vertikal (butir 82); footer tetap setinggi layar lewat `min-height: 100vh`.
7. **Sinkronisasi Audio Otomatis & Gerbang Tombol Buka Undangan:**
   - Pemutaran musik latar disinkronkan langsung dengan tombol pembuka cover undangan (`.btn-buka`, `.btn-buka-undangan`, `.cover-btn-open`, dll.) sebagai *trusted user gesture* resmi browser.
   - Jembatan ID dinamis (`luxAudioPlayer`, `bgAudio`, `weddingAudio`) memastikan kompatibilitas penuh seluruh tema tanpa kegagalan audio null.
   - Dilengkapi fallback interaksi sentuhan pertama pasca cover terbuka dan isolasi otomatis untuk mencegah kebocoran audio pada pratinjau kartu katalog.
8. **Penyimpanan Media Klien & Standarisasi Deterministik (Zero Disk Waste):**
   - **Unggahan DRAFT langsung ke R2 (sejak 18 Nov 2026):** Saat `STORAGE_PROVIDER=r2`, unggahan undangan DRAFT disimpan di R2 seperti undangan terbit, karena disk satu server tidak terlihat oleh server aplikasi lain. Objek undangan yang dihapus dibersihkan `deleteInvitationBucketObjects`. Sebelumnya unggahan DRAFT dipaksa ke disk lokal (`public/uploads/invitations/[id]/`) dan baru dipindah `syncDraftToR2` saat terbit; fungsi itu tetap memindahkan URL lokal lama.
   - **Slot Media per Tema & Ilustrasi Pengganti Builder (19 Nov 2026):** admin mendeklarasikan slot foto klien yang dipakai sebuah master di Editor Master (panel "Slot foto klien"), sedangkan tema hasil Theme Builder menghitungnya otomatis saat disimpan (`builderMediaSlots`, lengkap dengan `preview` ilustrasi dan peringatan slot berulang). Di Theme Builder, ornamen gambar (`replaceSlot`) dan foto seksi bebas (`replaceable`) dapat memakai gambar pustaka tema yang otomatis terganti saat klien mengunggah foto ke slot terkait. Studio hanya menampilkan slot terdeklarasi (dengan keterangan "Dipakai di" dan thumbnail "Bawaan tema"), menagih foto wajib hanya untuk slot yang dipakai, dan mengumpulkan foto dari tema sebelumnya di "Foto yang tidak dipakai tema ini" (bisa dihapus). Foto di slot yang tidak dipakai tidak dirender tetapi tetap tersimpan, sehingga tampil lagi bila klien kembali ke tema yang memakainya. Tema tanpa deklarasi berperilaku seperti sebelumnya. Rincian: `docs/SYSTEM_ARCHITECTURE.md` bagian 27 butir 73 dan 75.
   - **Kepekatan Lapisan Latar (19 Nov 2026):** saat klien mengunggah Latar Belakang Global, kepekatan scrim tema di atas foto dihitung dari terang-gelap foto itu sendiri dan dapat digeser klien di Studio (slider "Kepekatan Lapisan Latar", tombol kembali ke bawaan tema). Warna scrim tetap milik tema; hanya kepekatannya yang berubah. Rincian: `docs/SYSTEM_ARCHITECTURE.md` bagian 27 butir 71.
   - **Server aplikasi tambahan (18 Nov 2026):** piring undangan disimpan di tabel `invitation_drafts`, HTML terbit dan demo di-cache per server dengan penanda versi (`render_versions`), dan berkas buatan aplikasi (master Theme Builder, aset tema, font, aset demo, musik, logo, arsip) disalin ke bucket privat `shared/` agar server replika (`LUX_SERVER_ROLE=replica`) dapat menariknya. Panel admin hanya di server utama. Sinkron berkas dua arah (arsip undangan dapat ditulis replika), migrasi wajib cocok dengan kode rilis sebelumnya, dan server dikeluarkan dari pembagi beban sesaat sebelum reload deploy. Rincian: `docs/SYSTEM_ARCHITECTURE.md` bagian 17.13.
   - **Dynamic Uploads Route Handler:** Seluruh aset `/uploads/*` disajikan secara dinamis via `app/uploads/[...path]/route.ts` dengan dukungan MIME types, cache-control, dan HTTP 206 Partial Content range streaming untuk video/audio sehingga tidak tertahan oleh freeze static manifest Next.js di mode produksi.
   - **Penamaan Deterministik Tanpa Date.now Fisik:** Seluruh slot memiliki nama file fisik tetap (misal `wedding-song.mp3`, `landing-cover.webp`, `home-photo.mp4`). Penggantian media kapan saja akan menimpa (*clean overwrite*) file lama secara otomatis tanpa penumpukan file yatim (*orphaned files*).
   - **Bust Cache via Query Parameter:** Cache browser diatasi pada level URL publik (`?t=${Date.now()}`), menjamin audio/video dan foto selalu ter-refresh seketika tanpa mengubah nama file fisik di storage.
   - **Migrasi ke R2 Saat Publish:** Fungsi `syncDraftToR2` memigrasikan seluruh media lokal ke Cloudflare R2 secara otomatis saat undangan diterbitkan, termasuk unggahan yang URL-nya disimpan di `featureSettings` (gambar QRIS amplop digital, logo vendor).
   - **Penghapusan Bersih di R2:** saat klien dihapus, draf direset jenis acaranya, atau undangan diarsipkan ke NAS, seluruh objek `invitations/<id>/` di bucket dihapus (`deleteInvitationBucketObjects`), termasuk QRIS dan logo vendor yang dulu tertinggal. Portofolio menyalin gambar-gambar itu ke `portfolio/assets/<slug>/` saat dibuat sehingga tidak ikut hilang.
   - **Invarian Pembersihan Total (Full Cleanup Invariant):** Saat undangan dihapus (misal via penghapusan klien di `DELETE /api/admin/users`), sistem wajib melakukan pembersihan 3 lapis: (1) `deletePublishedHtml` menghapus file canonical `public/published/ids/[id].html`, (2) piring undangan di tabel `invitation_drafts` terhapus bersama baris undangan (FK cascade), dan (3) menghapus direktori fisik `public/uploads/invitations/[id]/` secara rekursif (`rm -rf`). Salinan portofolio tidak terganggu karena telah disalin mandiri (*full static clone*) ke foldernya sendiri.

---

## 6. Siklus Hidup Undangan & Mesin Retensi Terpadu (Cron Cleanup)

Siklus hidup undangan diatur secara otomatis oleh cron job (`POST /api/cron/cleanup`) yang dilindungi `CRON_SECRET`:

1. **Dual-Mode Route Switcher (Peralihan ke Galeri Momen `/memories`)**:
   - Sistem secara cerdas mengalihkan URL publik (baik subdomain maupun custom domain) ke `/memories` berdasarkan dua mode:
     - **Mode AUTO (Default):** Otomatis beralih ke galeri momen pada awal hari setelah tanggal **acara utama** (`isPrimary`), pada zona waktu acara (WIB/WITA/WIT) via `lib/lifecycleDates.ts`.
     - **Mode MANUAL:** Klien dapat beralih seketika antara `PUBLISHED` dan `EVENT_FINISHED` dari dasbor Momen (`POST /api/client/invitations/[id]/gallery-mode`, parameter `targetMode`). Undangan berstatus `DRAFT` ditolak (HTTP 400), dan beralih ke galeri menuntut hak akses `guest_memories` pada paket (HTTP 403 bila tidak ada).
2. **Empat Jam Retensi Terpisah** (seluruhnya dari awal hari acara utama pada zona waktu acara; bawaan kode/seed, nilai aktif dari Admin Setting):
   - **Subdomain** (`subdomain_grace_days`, 7): subdomain dikembalikan ke pool agar dapat dipakai pasangan lain; sesudahnya URL yang dipakai adalah slug.
   - **Galeri foto tamu** (`retention_cleanup_days`, 30; atau `galleryExpiresAt` hasil add-on bila lebih lambat dari batas itu): foto candid dibersihkan dari R2/lokal agar R2 lega.
   - **Arsip undangan** (`nas_archive_retention_days`, 365): undangan diamankan di arsip mandiri lalu dibersihkan setelah masa ini.
   - **Custom domain** (`retention_custom_domain_days`, 365): domain dibeli klien sendiri; platform hanya menyiapkan integrasi. Selama masa ini undangan yang sudah diarsipkan tetap tampil di domain klien (tanpa dialihkan ke URL kanonik) bila salinan arsip tersedia; tanpa salinan arsip, perilaku lama (portofolio atau beranda) berlaku.
   - Tamu dan pengantin dapat mengunduh seluruh koleksi foto kenangan dalam format ZIP via JSZip client-side tanpa membebani bandwidth VPS.
   - Klien dapat memperpanjang **jam galeri** (+30 hari via QRIS, H-7 sebelum berakhir, maksimal 1 kali); rumus tunggalnya `extendGalleryExpiry`. Varian "+1 Tahun" pada dokumen lama tidak ada di kode.
3. **Pembersihan Cron (`runLifecycleCleanup`, `lib/lifecycleCleanup.ts`; dipakai rute dan `npm run cron:cleanup`)**:
   - Saat jam galeri berakhir: foto kenangan tamu (`GuestMemory`) dihapus dari R2 dan `public/uploads/guest-memories/{id}/`.
   - Jika Cold Storage NAS aktif, arsip mandiri disinkronkan dan **diverifikasi**; hanya bila sukses, HTML published, draft, media inti R2, dan RSVP dihapus lalu status menjadi `ARCHIVED`. Bila gagal, tidak ada yang dihapus dan undangan dicoba lagi berikutnya (`archiveFailures`). Aset sistem (`/music/...`) dan tautan eksternal tidak disalin.
   - Subdomain dan custom domain mengikuti jam masing-masing (bukan jam galeri); custom domain ditegakkan resolver `resolve-custom-domain`.
   - Saat masa arsip habis, folder arsip dibersihkan.
4. **Kebijakan Nol Penghapusan Akun & Portofolio Abadi**:
   - **Zero Account Deletion:** Akun klien (`User`) di PostgreSQL tidak pernah dihapus (<1 KB). Klien dapat login kapan saja ke dasbor.
   - **Zero Portfolio Deletion:** Portofolio admin (`public/portfolio/`) adalah aset abadi yang tidak tersentuh oleh siklus retensi klien.
5. **Dasbor Klien 1 Halaman Rangkuman & Vault Undangan Abadi (`/dashboard` saat `ARCHIVED`)**:
   - Ketika undangan telah berstatus `ARCHIVED`, tampilan dasbor klien otomatis beralih menjadi 1 halaman memorial eksklusif:
     - Surat Penutup Hangat dan apresiasi kepada kedua mempelai.
     - **Kartu Vault Undangan Kenangan (Cold Vault Archive):** Tautan kanonikal `[domain-platform]/[invitationSlug]` yang menyajikan undangan dari Cold Storage NAS selama `nas_archive_retention_days` sejak acara utama, lengkap dengan tombol *Buka Undangan* dan *Salin Tautan*.
     - 4 Kartu Metrik Ringkasan Eksekutif: Doa Restu Masuk, Tamu Hadir (Pax), Total Buku Tamu, dan Tanggal Acara.
     - Pusat Unduhan Arsip Digital: Unduh Rekapan Doa (.CSV) dan Unduh Rekapitulasi Kehadiran & RSVP (.CSV).
     - Bersih tanpa tombol "Buat Undangan Baru" dan tanpa tombol "Reaktivasi".
6. **Smart Fallback & Penyajian Arsip Mandiri NAS (`app/(public)/[slug]/route.ts`)**:
   - **Prioritas 1 (Portofolio):** Jika salinan portofolio pilihan admin ada di `/portfolio/[slug]`, pengunjung dialihkan (*HTTP 307*) ke sana.
   - **Prioritas 2 (Cold Storage NAS Vault):** Jika NAS aktif, berkas arsip ada, dan masih dalam `nas_archive_retention_days` sejak acara utama, HTML mandiri disajikan (HTTP 200) dengan streaming aset dari `/archives/[slug]/assets/[file]`.
   - **Prioritas 3 (Fallback Beranda):** Tanpa portofolio dan tanpa arsip yang berlaku, pengunjung dialihkan (*HTTP 307*) ke Halaman Utama (`/`) tanpa error 404. NAS boleh nonaktif.
   - Subdomain yang `ARCHIVED` atau melewati masa tenggangnya dialihkan ke slug oleh `/s/[subdomain]`.
4. **Pemisahan Desain & Operasional Galeri Kenangan Tamu**:
   - **Formulir Studio Editor (`/dashboard/invitation/[id]` Seksi 14):** Styling & konfigurasi seksi: Toggle aktif (`showGuestMemories`), Judul Seksi, Eyebrow, Deskripsi, Mode Pengambilan (Disposable Camera vs Standard Form), Pilihan 5 Filter Analog (`aura_90s`, `heritage_romance`, `botanical_mist`, `cinema_noir`, `pure_daylight`), Toggle & Format LED Date Stamp (`#e8875a`), Kuota Dinamis Tamu Pengunggah (`memoriesMaxContributors`), Jatah Roll per Tamu bebas hingga 30 foto (`memoriesShotsQuota`), Jadwal Kamera Aktif Mandiri, dan Toggle Kamar Gelap Digital (*Delayed Reveal*).
   - **Dashboard Klien (`/dashboard` Seksi 5 & Card 4):** Pusat operasional & monitoring momen tamu: tautan album kenangan, widget unduh arsip ZIP client-side, status kuota real-time, rincian masa simpan transparan (*Masa Aktif: Base Days (Default) + Perpanjangan (XH) : Tanggal Mulai s.d. Tanggal Expired*), tombol & modal *Atur Jatah Roll Tamu* dengan estimasi kapasitas dinamis `~Floor(Sisa_Pool / Jatah_Roll) Tamu`, dan *Unified Addon Modal* bertema Warm Editorial Ivory & Royal Amber Gold untuk top-up kuota foto (+100, +250, +500), perpanjangan masa galeri (+30 hari via QRIS), dan upgrade tier paket.
   - **Fitur Kamera Disposable Retro & Galeri Masonry Roll Stack (Opsi B):**
     - Foto dikompresi client-side Canvas menjadi WebP/JPEG ringan (~300KB) dengan filter analog terpilih dan cap tanggal oranye retro analog. Dilengkapi **Strobe Pulse Flash Hardware Burst** (~120ms) dengan pemadaman mutlak di blok `finally` (tanpa lampu senter konstan saat membidik) dan **Film Winding Cooldown 1.5 Detik** dengan audio feedback mekanis sintetis untuk mencegah tabrakan promise / race condition pada driver kamera.
     - **Hard Security Barrier 5 MB (Server-Side Anti-DoS):** Endpoint `/api/public/memories/upload` menerapkan batas pengaman internal mutlak 5 MB untuk menangkis eksploitasi payload mentah.
     - **Formula Kuota Acara, Invarian Anti-Hangus, & Smart Quota Boundary Guard:**
        - Kuota foto berpatokan pada Total Kuota Foto Acara (`memories_total_quota_{plan}`) dari Admin.
        - *Smart Quota Boundary Guard (Pembatas Kuota Multi-Sesi Real-Time):* Alokasi kuota per sesi di dasbor klien dibatasi otomatis (`Math.min(parsed, maxAllowed)`) terhadap sisa kuota yang belum dialokasikan ke sesi lain. Dilengkapi tombol toolbar *"Bagi Rata Kuota"* (membagi rata kuota ke seluruh sesi secara proporsional) dan *"Pakai Sisa (X)"* di tiap baris sesi. Backend API `/api/client/invitations/[id]/memories` menjamin validasi kuota server-side agar total alokasi tidak pernah melampaui `maxTotalPhotos`.
        - *Anti-Hangus (Non-Pre-Reservation):* Unggah foto berlangsung seketika per jepretan (*real-time snapshot*). Jika tamu hanya mengambil sebagian jatah roll (misal 3 dari 15 roll), sisa kuota roll-nya tetap berada di pool acara untuk tamu lain tanpa hangus.
        - *Boundary Clamping Tamu Terakhir:* Ketika sisa pool foto lebih sedikit dari jatah roll (misal tersisa 8 foto dengan setting 15 roll), sistem secara otomatis menerapkan `effectiveShotsQuota = Math.min(configuredShotsQuota, remainingPool)` sehingga tamu terakhir dapat menghabiskan kuota pool secara presisi tanpa error 403. Saat pool penuh 100%, tamu disajikan pesan metafora analog hangat (*"Terima kasih banyak atas momen indahnya! Roll kamera kenangan untuk acara ini telah terisi penuh dengan cinta. Semua foto sedang kami proses dan simpan dengan aman ke dalam album kenangan pengantin ✨"*) tanpa mengekspos angka kuota atau kesan batasan paket demi menjaga wibawa pengantin.
        - *Sistem Peringatan Ambang Batas 80% (Outbound Email & Dashboard Banner):* Saat total foto mencapai $\ge 80\%$, backend secara asinkron menembakkan email notifikasi sekali (*idempotent*) ke pengantin dengan tautan langsung menuju Dasbor Momen privat (`/dashboard/moments`), dan dasbor momen klien memunculkan banner peringatan *Amber Gold* dengan tombol cepat *Top-Up +100 Foto via QRIS*.
      - Galeri publik mengadopsi Masonry Roll Stack (1 card bertumpuk per tamu dengan badge jumlah foto dan ucapan doa tunggal), membuka modal popup lightbox interaktif untuk menelusuri seluruh foto dalam roll tersebut.
5. **Manajemen Domain Undangan & Hero Launchpad Publikasi (Buku Tamu / WhatsApp Broadcast)**:
   - **Hero Launchpad Publikasi (/dashboard/settings):** Bagian peluncuran ditingkatkan menjadi Hero Launchpad mandiri di bagian teratas panel pengaturan. Dilengkapi mode fokus penuh dengan animasi pemindai radar dan jendela *sliding ticker* vertikal (maksimal 3 baris tampak). Item yang selesai diverifikasi otomatis bergulir naik ke atas secara sekuensial memeriksa 12 komponen data: Subdomain, Tema, Visual Sampul (Landing Cover), Nama Kedua Mempelai, Foto Profil Kedua Mempelai (The Groom & The Bride), Tanggal Acara Utama (sebagai referensi masa berlaku website), Waktu & Lokasi, Galeri Foto, Cerita Cinta, Rekening/Hadiah, Musik Latar, dan PIN Keamanan Tamu.
   - **Resolusi Hierarkis Domain (`resolveEffectiveInvitationUrl`):** Sistem otomatis mendeteksi dan memprioritaskan domain tautan undangan dengan urutan jujur: (1) Custom Domain Klien (`customDomain`), (2) Subdomain Platform (`subdomain`). Menghilangkan total tebakan slug palsu/halusinasi saat domain belum disetel.
   - **Proteksi Pengiriman Draft:** Jika undangan masih berstatus `DRAFT`, tombol Salin tautan dan tombol Kirim WhatsApp dikunci secara disabled dengan cursor `not-allowed` serta dilengkapi *floating hover tooltip* gelap elegan.
   - **Sinkronisasi Seketika Pasca-Publikasi (Zero-Cache):** Begitu status menjadi `PUBLISHED`, API `/api/client/invitations` mengirimkan `Cache-Control: no-store` dan seluruh halaman dasbor klien (`/dashboard`, `/dashboard/guests`, `/dashboard/settings`) menggunakan `{ cache: "no-store" }` sehingga tautan tamu `{link_undangan}` dan tombol WhatsApp langsung aktif seketika tanpa *caching lag*. Ditutup dengan Banner Selebrasi Resmi berbahasa formal-netral dan Official Launch Box dengan lencana SSL aktif.
6. **Studio Editor Master-Detail (15 Seksi), Zero Auto-Collapse & Smart Dynamic Gift Section:**
   - **Arsitektur Master-Detail Selalu Terbuka (*Zero Auto-Collapse*):** Panel form kustomisasi `/dashboard/invitation/[id]` menerapkan navigasi Master-Detail (sidebar navigator pada desktop & horizontal pills pada mobile). Seluruh seksi formulir selalu tersaji terbuka lebar (*always expanded*), menghilangkan tombol toggle akordion buka/tutup yang membingungkan. Ketika tombol "Simpan" ditekan, formulir tetap berada dalam kondisi terbuka (*zero auto-collapse*).
   - **Smart Dynamic Gift Section & Standar Penyimpanan QRIS (`lib/themeEngine.ts`):**
     - Berkas fisik QRIS disimpan di server pada `public/uploads/invitations/[id]/qris.webp` (WebP 800×800 px) dan dicatat pada `featureSettings.qrisImageUrl`.
     - *Hanya Digital (Rekening / QRIS):* Jika alamat kado dikosongkan, tab "Kirim Kado" dan kartu alamat otomatis disembunyikan 100% tanpa teks fallback dummy Makassar. Tamu langsung disajikan kartu rekening / scan QRIS tanpa tombol tab.
     - *Hanya QRIS (Tanpa Rekening Bank):* Jika pengantin hanya mengunggah QRIS tanpa rekening bank, sistem hanya menampilkan kartu QRIS murni tanpa menyisipkan kartu rekening BCA palsu.
     - *Hanya Kado Fisik:* Kartu alamat langsung tampil tanpa tombol tab transfer.
     - *Digital + Kado Fisik:* Kedua tab dimunculkan berdampingan.
   - **Seksi 15 (`SEC15`):** Menyediakan kontrol formulir untuk kustomisasi teks tombol RSVP (`customLabels.rsvpBtnText`), form RSVP, tombol buka undangan, dan label hitung mundur.
   - **Mobile Edge-to-Edge Architecture & Sticky Quick-Save Thumb Bar:**
     - *Eliminasi Matryoshka Card:* Di viewport ponsel (< 768px), container layout melepaskan padding (`px-0 sm:px-6`) dan 16 seksi formulir bertransisi ke layout *flat edge-to-edge* (`rounded-none sm:rounded-3xl border-y sm:border p-3.5 sm:p-7`), membebaskan hingga 128px ruang horizontal (33% layar).
     - *Sticky Floating Quick-Save Bar:* Mengambang di bagian bawah viewport mobile (`lg:hidden fixed bottom-3 left-3 right-3 z-30`) menyajikan indikator *dirty state* kontekstual per-seksi aktif ("Belum Disimpan" vs "Tersimpan") serta tombol simpan instan ber-spinner tanpa perlu scroll ke dasar seksi.
     - *Dock Suppression:* Dock melayang 6-menu dinonaktifkan khusus pada `/dashboard/invitation/*` agar tidak bertabrakan dengan keyboard virtual atau Quick-Save Bar.
     - *Un-mockup Mobile Live Preview:* Pratinjau mobile meniadakan mockup frame 390px sekunder di ponsel fisik, menyajikan kanvas 100% native edge-to-edge.
   - **Live Editor Engine:** Saat mode edit aktif (`isEditMode`), seluruh form submission dinonaktifkan (`form.noValidate = true`, `preventDefault`) dan tombol submit dinetralkan ke `type="button"` sehingga pengguna dapat mengklik dan mengetik langsung teks tombol RSVP tanpa memicu balon validasi *"Please fill out this field"*.
7. **Proteksi Studio Editor Pasca Publish, Buka Kunci Darurat, & Atomic Single Deploy:**
   - **Proteksi Pasca Terbit (`PUBLISHED`):** Tab Edit Undangan otomatis terkunci dan menampilkan layar proteksi minimalis elegan dengan tombol kontak WhatsApp Admin untuk mencegah modifikasi data yang tidak sengaja saat tautan live sedang diakses tamu.
   - **Buka Kunci Darurat (Admin Emergency Unlock):** Admin dapat memberikan izin edit darurat selama 24 jam dari tabel admin (`/admin`).
   - **Unggah media ikut terkunci (29 Okt 2026):** setelah terbit, unggahan foto, video, musik, QRIS, dan logo vendor dari klien ditolak sampai Buka Kunci Darurat aktif. Sebelumnya unggahan tetap diterima dan langsung menimpa gambar yang sedang dilihat tamu, karena setiap slot memakai nama berkas tetap. Sampul Momen tetap boleh diganti karena merupakan pengaturan operasional.
   - **Staging Save (Anti Rebake Storm):** Penyimpanan seksi 1–15 selama masa darurat hanya memperbarui PostgreSQL database tanpa memicu kompilasi HTML dan sinkronisasi R2 berulang-ulang.
   - **Atomic Single Deploy & Auto-Lock (`DEPLOY_AND_LOCK`):** Di puncak formulir saat mode perbaikan aktif tersedia tombol aksi **"Update Publikasi & Kunci Kembali"** yang mengeksekusi 1 kali kompilasi HTML penuh, migrasi/sinkronisasi ke Cloudflare R2, eksekusi pembersihan (*purge*) edge cache Cloudflare secara atomik untuk URL spesifik undangan terkait (`subdomain`, `slug`, `customDomain`), dan seketika mengunci kembali studio secara otomatis.
   - **Pelepasan Subdomain Otomatis:** Jika subdomain diubah, subdomain lama langsung terlepas dari record database (`@unique`) dan kembali bebas ke pool publik secara otomatis.
   - **Subdomain Monitor & Live Inspector Admin:** Dashboard Admin (`/admin?tab=custom_domains`) menyediakan sub-tab khusus Subdomain Sistem (sesuai root domain aktif, misal `*.localhost:3000` di lokal atau `*.luxvite.id` di VPS) dengan 3 kartu KPI real-time (Total Aktif, Live, Kedaluwarsa), alat pencarian kepemilikan nama (*Live Subdomain Inspector*), dan aksi daur ulang 1-klik untuk melepaskan subdomain kedaluwarsa (H+7 hari acara) kembali ke pool namespace.
8. **Proteksi Siklus Download Galeri Tamu (ZIP), Layar Opening Editorial (`/sharemoment`), & Pemisahan Studio Fisik vs Digital:**
   - **Layar Pembuka Editorial (Editorial Pre-Camera Opening Screen):** Tamu yang mengakses `/sharemoment` disambut terlebih dahulu oleh layar pembuka editorial non-agresif dengan 3 model pilihan layout (`POLAROID_MINIMAL`, `VINTAGE_FILM`, `MODERN_ELEGANT`), teks instruksi kustom (`memoriesCardInstruction`), foto potret mempelai dinamis/kustom (`memoriesCoverPhoto`), cap tanggal retro analog, dan hitung mundur live jika acara belum dibuka. Izin kamera (`getUserMedia`) baru diminta ketika tamu menekan tombol *"Mulai Abadikan Momen →"*. Dilengkapi *Live Digital Zoom (1x / 2x)*, container viewport responsif `100dvh`, dan jaring pengaman *Tier-2 Native Camera Fallback* dengan proteksi kuota sisa roll.
   - **Pemisahan Studio Cetak Fisik vs Studio Layar Pembuka Digital:**
     - *Studio Desain Kartu Meja & Standing Banner Barcode (`PrintableQRCardModal.tsx`):* Generator mandiri kartu fisik meja resepsi dengan 4 format ukuran percetakan (*A3 Standing Easel Banner*, *A4 Table Standee*, *A5 Tent Card Meja Lipat*, dan *4R Mini Akrilik*), kustomisasi teks header (*"KAMERA KENANGAN TAMU"*) dan kalimat petunjuk meja (*"Pindai kode QR untuk mengabadikan momen istimewa dari sudut pandang Anda."*), serta ekspor 300 DPI high-resolution PNG siap cetak.
     - *Studio Kustomisasi Layar Pembuka HP Tamu (`GuestOpeningSetupModal.tsx`):* Editor visual mandiri untuk mengatur tampilan pembuka digital tamu saat memindai QR (`/sharemoment`) dengan pratinjau interaktif iPhone 16 Pro realistis (multi-ring titanium bezel, dynamic island, dan glass sheen overlay).
   - **Multi-Session Camera Windows & Jadwal Hari H (`getMemoriesActiveSchedule`):** 
      - Kamera momen tamu (`/sharemoment`) mendukung multi-sesi waktu aktif fleksibel (misal: Sesi Akad Nikah, Resepsi Malam, dan After Party) yang tersimpan pada `featureSettings.memoriesSessions`.
      - **Tombol Auto-Sync Acara:** Sekali klik di Studio Editor Seksi 14 langsung menarik dan menyinkronkan data nama sesi, tanggal, jam mulai, dan jam selesai dari susunan acara undangan (`eventData`).
      - **Time-Gate Overrides Roll Quota:** Jika waktu acara belum dimulai, sedang dalam jeda antar-sesi, atau seluruh rangkaian acara telah usai (`isAllFinished` / status `EVENT_FINISHED`), pengiriman foto pada `/api/public/memories/upload` diblokir mutlak (status 403/423) terlepas dari apakah tamu masih memiliki sisa roll kuota kamera.
      - **Alokasi Kuota per Sesi & Formula Smart Rollover Anti-Hangus:** Klien dapat mengalokasikan kuota foto per sesi agar tidak habis di sesi awal. Sisa kuota yang tidak terpakai pada sesi sebelumnya otomatis melimpah (*rollover*) menambah kuota sesi berikutnya secara matematis:
        $$\text{allowedCumulativeQuota} = \min\Big(\text{totalEventQuota}, \text{photosBeforeThisSession} + \text{currentAllocated} + \max(0, \text{pastAllocated} - \text{photosBeforeThisSession})\Big)$$
        Mencegah hangusnya kuota pengantin sekaligus melindungi ketersediaan kuota untuk sesi-sesi penting berikutnya.
      - **Live Antar-Sesi & Countdown Real-Time:** Jika diakses sebelum waktu mulai atau saat jeda antar-sesi, tamu disajikan nama sesi berikutnya dan hitung mundur live menuju jam pembukaan sesi tersebut. Saat sesi aktif, antarmuka menampilkan indikator live dot modern tanpa emoji default OS.
   - **Kebijakan Perpanjangan Bertahap (Single-Step Retention Policy):**
      - Opsi perpanjangan masa aktif galeri tamu dikunci ke sistem bertahap **1 Bulan (+30 Hari)** seharga Rp50.000, meniadakan opsi tahunan untuk mencegah penumpukan data zombie tanpa batas (*anti-zombie storage*).
      - **Jendela Perpanjangan (H-7 Renewal Window):** Pilihan perpanjangan di Dasbor Klien hanya dibuka saat sisa masa aktif $\le$ 7 hari (`daysRemaining <= 7`). Di luar jendela ini, tombol perpanjangan disembunyikan dan dasbor menampilkan status aman ("Masa Aktif Aman").
      - **Maksimal 1 Kali Perpanjangan:** Perpanjangan dibatasi maksimal 1 kali (`extraGalleryDays >= 30`), setelah itu opsi terkunci permanen di dasbor dan API backend, serta CTA utama diarahkan ke unduh ZIP seluruh foto.
   - **Mode Simulasi Pengantin (`?test=true`):** Mempelai dapat menguji coba viewfinder kamera dan layar opening sebelum hari H tanpa diblokir jadwal acara.
   - **Proteksi Unduh ZIP & Status Draft:** Tombol unduh ZIP di dashboard klien otomatis dinonaktifkan saat status masih `DRAFT` atau jika belum ada foto tamu (`guestMemoriesCount === 0`).
   - **Pencegahan Data Tercecer (Early Lock Warning):** Jika klien mengunduh ZIP saat acara masih berjalan (`PUBLISHED` & `!memoriesUploadLocked`), sistem memunculkan modal dialog peringatan bahwa pengunduhan akan langsung mengunci upload tamu secara permanen.
   - **Kondisi Aman Pasca Acara (`EVENT_FINISHED`) & Pengalihan URL Utama Dinamis:** Saat acara selesai, upload foto tamu dikunci otomatis dan tombol download berada pada status aman (*safe state*). Alamat utama undangan (Subdomain, Custom Domain, dan Kanonikal Slug) otomatis dialihkan ke Galeri Kenangan Tamu (`/memories`), dilengkapi kontrol manual fleksibel via tombol switch di Dashboard Klien (`POST /api/client/invitations/[id]/gallery-mode`) serta dukungan parameter `?view=invitation` bagi tamu atau pengantin yang ingin membuka kembali web undangan asli.
   - **Notifikasi Multi-Milestone Kuota Roll Dinamis & Zero-Embarrassment Copy:** Ambang batas peringatan kuota roll tidak di-hardcode. Dikonfigurasi dinamis oleh admin melalui setting `memories_notify_milestones` (default `"50,80,100"` atau nilai persentase kustom). Email peringatan terpicu otomatis secara non-blocking dengan template adaptif (50% Separuh Roll, 80% Antusiasme Tinggi, 100% Roll Penuh) dan mengarahkan tombol aksi langsung ke Dasbor privat (`/dashboard/moments`) untuk top-up yang aman. Saat roll penuh (100%), tamu menerima respon metafora analog yang sopan (*"Roll kamera kenangan telah terisi penuh dengan cinta..."*) untuk menjaga martabat pengantin, serta milestone di-rearm otomatis jika pengantin memperluas roll kuota.
   - **Penyelarasan Kartu Dasbor:** Menghapus kartu duplikat Galeri Kenangan di baris navigasi cepat atas dasbor klien, menjadikannya 3 kolom bersih (`md:grid-cols-3`): Studio Editor, Buku Tamu, dan RSVP. Kartu QR Guest Moment dilengkapi tombol langsung ke *Studio Cetak Kartu & Banner*.
   - **Integrasi Domain & DNS Dinamis (RFC 1912):** Menghapus seluruh string konfigurasi DNS *hardcoded*. IP Publik VPS (`server_public_ip`) dan target CNAME (`cname_target`) dikonfigurasi melalui tab terdedikasi `Setup & Integrasi` di admin dengan auto-detect IP publik VPS (`/api/admin/server-ip`). Panduan di dashboard klien menyajikan tabel 2 baris (Record A untuk Root Apex `@` dan CNAME untuk Subdomain `www`) dilengkapi tombol 1-klik salin.
   - **Integritas Konkurensi Database & Anti-Race Condition Multi-Worker:** Menutup celah konkurensi pada lingkungan multi-proses (PM2 cluster) melalui integrasi *PostgreSQL Advisory Transaction Locks* (`pg_advisory_xact_lock`) pada pencatatan RSVP dan unggah foto kenangan tamu (menjamin plafon kuota foto dan batas pax katering terlindungi anti-bocor secara matematis), *Atomic Compare-and-Swap* (`updateMany`) pada mutasi check-in meja resepsionis (mencegah duplikasi event souvenir), serta ekstraksi IP terpercaya via `getClientIp` dari reverse proxy (Cloudflare/Caddy/Nginx).
8. **Standar Arsitektur Seksi Penutup Adaptif 100vh & Fallback Tombol Buka Undangan**:
   - **Tombol Buka Undangan Selalu Berteks:** Tag `<button data-lux-field="customLabels.openBtn">` di seluruh 15 master template dan starter blueprint wajib memiliki teks fisik default `"Buka Undangan"`. Engine komposer (`lib/themeEngine.ts` dan `lib/demoRegistry.ts`) menjamin penyediaan fallback default `customLabels.openBtn = "Buka Undangan"`, sehingga tombol cover gate tidak pernah kosong/transparan dalam kondisi apapun.
   - **Seksi Penutup Adaptif Layar Penuh (`min-height: 100vh`):** Seksi outro/penutup (`.site-footer` / `.closing-sec`) dijamin selalu berukuran layar penuh `100vh`, menghilangkan masalah footer "nyempil" atau terpotong.
   - **Mode Kanvas Kosong (Default / Tanpa Foto Penutup):** Jika klien tidak mengunggah foto penutup (`CLOSING_COVER`), seksi otomatis menerima class `.no-closing-photo`. Background murni transparan (`background: transparent;`) sehingga menyatu mulus dengan kanvas latar belakang global (`body` dan `.fixed-bg-layer`) serta token palet tema (`--bg-dark`) tanpa balok warna solid/hex mati (`#050507`, `#04120e`). HARAM menggunakan fallback gambar dummy/Unsplash palsu. Konten teks ucapan terima kasih dan nama mempelai (`{{firstName}} & {{secondName}}`) terposisikan tepat di tengah-tengah layar secara vertikal dan horizontal (`justify-content: center; align-items: center;`).
   - **Mode Foto Penutup Terunggah:** Jika foto penutup diunggah (`.has-closing-photo`), foto disuntikkan secara dinamis ke tag footer via `style="{{closingBgStyle}}"` dan mengisi latar belakang layar penuh (`background-size: cover; background-position: center;`) dengan overlay scrim gelap/gradasi dinamis (`.has-closing-photo::before` berbasis token dinamis `color-mix(in srgb, var(--bg-dark) X%, transparent)`). Ornamen kultural atas (jika ada) berada di bagian paling atas secara statis (`.closing-top-ornament`), dan seluruh blok teks penutup terbungkus rapi dalam `.closing-content` yang merapat ke dasar layar (*bottom-aligned*, `margin-top: auto;`). Area tengah viewport dijamin bersih tanpa ornamen/teks penumpuk sehingga wajah dan busana mempelai pada foto penutup tetap terlihat jernih dan tidak terhalang.
9. **Spesifikasi Theme Demo Studio & Dukungan Video MP4 / Audio BGM (v5.7.0)**:
   - **Upload Video MP4 (Cover, Hero, Background, Home, & Closing):** Mesin render (`lib/renderTemplate.ts`) mendukung pemutaran video ambient loop muted (`<video autoplay loop muted playsinline>`) untuk slot sampul (`cover`), sidebar/hero desktop (`hero`), background global (`background`), serta seksi pembuka (`homePhotoUrl` → `.lux-home-video`) dan seksi penutup (`closingPhotoUrl` → `.lux-closing-video`).
   - **Pembersihan File Format Berlawanan:** Endpoint `demo-asset` otomatis membersihkan file format berlawanan (misal menghapus `.webp` lama saat `.mp4` diunggah) dan menyinkronkan URL ke `AdminSetting` (`theme_demo_${themeId}`) serta mengompilasi ulang halaman demo statis.
   - **Audio BGM Demo Showroom:** Tab Aset Visual & Audio menyediakan slot pemutar dan pengunggah audio (`music.mp3`/`music.ogg`) yang otomatis dipicu saat tombol "Buka Undangan" ditekan.
   - **Prinsip Content-Driven Rendering:** Meniadakan saklar on/off manual dan kerumitan kustomisasi label. Seksi otomatis tampil bila data diisi (cerita, rekening hadiah, dll.) dan padam bila dikosongkan.
   - **Full Caching Strategy:** Seluruh aset showroom demo (`/demo/**`) dan pustaka musik bawaan (`/music/**`) dikonfigurasi dengan header HTTP `Cache-Control` optimal di `next.config.ts` (`s-maxage=604800` untuk Edge CDN Cloudflare, dan `immutable` untuk audio), disertai query cache buster `?t=...` saat admin memperbarui aset.
   - **Showroom Color Palette Selector:** Demo Studio Admin menyertakan pemilih 6 palet warna resmi (`champagne`, `emerald`, `burgundy`, `sage`, `terracotta`, `monochrome`), menjamin demo publik seperti Badrika tampil anggun dalam balutan warna khasnya (Emerald Green & Gold) tanpa mengunci kode CSS tema secara hardcoded.
10. **Standarisasi Formulir RSVP & Placeholder Tema:**
    - **Keadaan berkas master per 2 Des 2026 (81 tema, dihitung dengan `grep -l`):** `id="rsvpForm"` ada di 32 tema dan `luxSubmitRsvp` di 34 tema, semuanya wedding. Token `{{openingGreeting}}` ada di 26 tema, `{{vendorsSectionHtml}}` di 29, `{{memoriesSectionHtml}}` di 68, dan `{{giftSectionHtml}}` di 78. Dua butir di bawah adalah klaim lama saat katalog masih 39 tema; jangan dipakai sebagai keadaan sekarang. Untuk vendor, mesin menyisipkan seksi sebelum `<footer` bila tokennya tidak ada (bagian 20); penyisipan otomatis untuk token lain belum diverifikasi.
    - *(Klaim lama, 39 tema)* Seluruh 39 tema fisik (`kalandra`, `aurelia`, `artisan`, `valente`, `ameera`, `chronicle`, `lumina`, `papercut`, `solaria`, `wave`, `badrika`, `candani`, `dillalucky`, `lagaligo`, `mayang`, `prameswari`, `toraja`, `rantepao`, `makale`, `bugis`, `bone`, `wajo`, `soppeng`, `makassar`, `gowa`, `maros`, `takalar`, `bulukumba`, `verona`, `aeterna`, `burgundy-royale`, `vintage-forest`, `starlit-dreams`, serta varian non-wedding) kini 100% konsisten menyematkan blok formulir RSVP interaktif `<form id="rsvpForm" onsubmit="luxSubmitRsvp(event)">` yang terhubung ke `/api/public/rsvp` dengan kapabilitas real-time prepend kartu doa seketika, status feedback box tanpa native alert, dan batas kontainer scroll aman (`max-height: 290px-320px`, `overscroll-behavior: contain`, dan custom thin luxury scrollbar anti-scroll trap).
    - *(Klaim lama, 39 tema)* Seluruh 39 tema fisik telah distandarisasi menyematkan placeholder ekosistem lengkap: Salam Pembuka Universal `{{openingGreeting}}`, Mitra Vendor `{{vendorsSectionHtml}}`, Galeri Kenangan Tamu Kamera Virtual `{{memoriesSectionHtml}}` (Photo Only), Amplop/Gift `{{giftSectionHtml}}`, dan blok proteksi hak cipta sistem (Zero Missing Tokens / 100% Health Valid).
11. **Pustaka Musik Sistem Dinamis (Zero Hardcode):**
    - **Database-Driven Presets (`MusicPreset`):** Koleksi musik sistem dikelola secara dinamis via database PostgreSQL (`music_presets`), menggantikan seluruh array dan fallback hardcode di sisi klien.
    - **Portal Admin Sub-Tab Musik:** Tab "Tema & Musik" menyediakan sub-tab "Pustaka Musik Sistem" untuk menambah lagu baru (dengan auto-kompresi FFmpeg 128 kbps MP3 yang hemat bandwidth), menyunting judul/komposer/genre, memutar pratinjau audio langsung, mengaktifkan/menonaktifkan lagu untuk klien, dan menghapus lagu dari pustaka.
    - **Integrasi Klien Real-Time (`/api/public/music`):** Dasbor klien memuat daftar lagu aktif secara dinamis dan menampilkannya di pemilih lagu pernikahan tanpa data statis palsu.
12. **Standar Antarmuka Bersih SaaS & Zero Native Dialogs:**
    - Seluruh dialog konfirmasi penghapusan (Klien, Undangan, Portofolio, Domain Kustom, Tamu, RSVP) dan notifikasi status menggunakan dialog modal kustom berlatar *backdrop blur*, kartu bersudut lengkung *rounded-2xl*, tombol aksi berdiferensiasi tegas (batal vs konfirmasi), dan status aksi dinamis.
    - **In-Button Feedback Principle:** Aksi yang bersifat konfirmasi lokal atau salin tautan (seperti tombol Salin Link, Samakan Tema, simpan seksi) mempertahankan respons visual langsung di tombolnya sendiri tanpa memunculkan toast berlebihan. Toast melayang (`fixed bottom-6 right-6 z-[80]`) dirancang ringkas dan minimalis khusus untuk pesan sistem penting dan kendala server/koneksi dengan auto-dismiss 4 detik.
    - Zero `window.alert()`, `window.confirm()`, dan `window.prompt()` di seluruh modul operasional maupun publik. Konfirmasi hapus, notifikasi status, dan isian URL memakai komponen bersama `useFeedback()` (`components/ui/Feedback.tsx`).

---

## 7. Orkestrasi Multi-Payment Gateway 2-Arah & Dynamic Fee

Platform memakai satu payment gateway 2-arah (*two-way handshake*), Midtrans; Xendit dan setelan `active_payment_gateway` dihapus 20 Okt 2026:

1. **Gateway 2-Arah Terintegrasi**:
   - **Midtrans**: Core API QRIS in-app (`/v2/charge`, acquirer GoPay); bila charge ditolak, fallback ke Snap yang menampilkan semua metode aktif di akun (QRIS, GoPay, VA). Pembatalan instan via `/v2/{orderId}/cancel`.
   - *Status produksi (5 Nov 2026):* akun produksi menolak semua charge Core API dengan 402 "Payment channel is not activated" walau metode di dashboard aktif; Snap berhasil, jadi pembayaran produksi berjalan lewat halaman Snap. Support Midtrans mengonfirmasi layanan Core API belum diaktifkan; aktivasi diajukan Direktur/Owner lewat formulir Midtrans. Notifikasi produksi sudah terbukti sampai dan lolos verifikasi (uji 5 Nov dengan transaksi yang dibatalkan); halaman Snap produksi menawarkan GoPay QRIS dan QRIS saja.
   - **Transfer Bank Manual** (Verifikasi struk transfer manual oleh Admin)
   - *Penghapusan Gateway 1-Arah:* Seluruh gateway 1-arah (iPaymu, Duitku, Tripay) telah dieliminasi dari arsitektur sistem karena ketiadaan API pembatalan publik. Ketiadaan fungsi pembatalan 2-arah memicu celah fatal *ghost payment* di mana QRIS/VA tetap aktif di bank setelah order dibatalkan di aplikasi.
   - *Validasi Nominal & Pelunasan Atomik:* Webhook hanya melunasi order jika nominal yang dibayar sama dengan `Order.chargedAmount` (nominal yang dikirim ke gateway, termasuk biaya layanan mode `BUYER`); nominal tidak cocok dicatat sebagai `WebhookLog.status = amount_mismatch` dan order tetap `PENDING`. Transisi `PENDING` -> `PAID` beserta konsumsi hold promo dan komisi mitra berjalan dalam satu transaksi (`settleOrderAsPaid`): kegagalan di tengah jalan membatalkan seluruh perubahan dan gateway mengirim ulang webhook.
2. **Two-Way Cancellation Handshake**:
   - Order melacak `gatewayId` dan `gatewayTxId`.
   - Saat klien membatalkan tagihan, mengubah paket sebelum bayar, atau waktu kedaluwarsa habis, sistem secara proaktif memanggil API pembatalan resmi Midtrans (`/v2/{orderId}/cancel`) agar QRIS di jaringan perbankan (ASPI / BI) langsung hangus seketika.
3. **Perhitungan Fee Dinamis (Zero Hardcode)**:
   - Parameter `payment_fee_payer` (`BUYER` vs `MERCHANT`).
   - Parameter `payment_gateway_fee_percent` (misal `0.7%`).
   - Biaya layanan aplikasi dihitung dari harga dasar paket (`subtotal * feePercent / 100`) dan tidak pernah terduplikasi saat checkout dimuat ulang.
4. **Masa Berlaku Tagihan Dinamis**:
   - Durasi QRIS dibaca dari `payment_expiry_minutes` (default 60 menit).
5. **Kebijakan Tagihan Tunggal & Proteksi Tagihan Usang (*Superseded Guard*)**:
   - Pola *Single Active Order*: Klien yang mengganti paket atau mengulang transaksi sebelum lunas otomatis me-reuse/meng-update order `PENDING` yang ada (termasuk yang ditolak admin) sehingga zero order duplikat di database.
   - *Persistent URL State & QRIS Hydration*: Kasir checkout mengikat parameter `?order=ID` pada URL via `history.replaceState`. Muat ulang halaman (F5) ribuan kali tetap menampilkan summary pesanan dan countdown QRIS aktif secara instan tanpa mereset ke tombol awal.
   - *Onboarding Guard (`/packages`)*: Klien dengan order `PENDING` aktif otomatis dicegat dari `/packages` dan dialihkan kembali ke kasir aktifnya (`/checkout?order=ID`), mencegah pembatalan sepihak di Midtrans saat klien sedang melakukan pembayaran.
   - *Penyimpanan Nyata Database*: Seluruh data order, user, dan sesi pembayaran tersimpan langsung di database PostgreSQL (`orders` table dengan indeks optimal), bukan mock in-memory, sehingga verifikasi summary dan lifecycle pembayaran 100% konsisten.
   - *Superseded Redirection*: Akses ke link order lama (`?order=OLD_ID`) otomatis di-redirect oleh kasir ke order aktif terbaru (`?order=NEW_ID`). Upload ke order usang diblokir keras oleh API backend.
6. **Transfer Bank Manual & Cloudflare R2 Edge CDN Delivery**:
   - Struk bukti transfer manual disimpan privat (bucket `S3_BACKUP_BUCKET_NAME` prefix `private/proofs/`, atau `data/private/proofs/` di disk) dan hanya dibuka admin lewat tautan bertanda tangan 5 menit; tidak melewati CDN publik (butir 27 di bagian perubahan).
   - *Persistent Rejection Warning Card*: Jika admin menolak transfer di `/admin`, kasir klien menampilkan kartu peringatan permanen dengan alasan penolakan spesifik dari admin yang tidak hilang saat di-refresh.
7. **Visibilitas Riwayat Transaksi Ditolak di Portal Admin**:
   - Order yang ditolak tetap `PENDING` (bukti dikosongkan, alasan di `rejectReason`) dan tampil di subtab **"Menunggu Pembayaran"** dengan penanda *"Alasan tercatat"* pada kolom Aksi. Subtab **"Kedaluwarsa"** menampilkan order `EXPIRED`. Status `FAILED` tidak ada lagi di enum (migrasi `20261006100000_drop_order_status_failed`).
   - Endpoint overview admin (`/api/admin/overview`) mengembalikan daftar transaksi mutakhir termasuk order yang ditolak.
8. **Pembersihan Otomatis Bukti & Order Usang (*Auto-Purge Storage & Obsolete Orders*)**:
   - Sistem menerapkan arsitektur *Single State* di mana order non-PAID usang otomatis dibersihkan saat klien mengunggah bukti baru, mengganti paket, atau saat transaksi dinyatakan lunas (`PAID`).
   - File foto bukti transfer lama dimusnahkan permanen dari penyimpanan privat (`deleteFile`) untuk menghemat storage, dan record order lama dihapus dari database PostgreSQL.
   - *Zero Visual Leak Dashboard Guard*: Layout dasbor klien (`app/(client)/dashboard/layout.tsx`) menerapkan *state gate* `isAuthorized`. Seluruh elemen header navigasi dan shell dasbor diblokir dari rendering sampai `onboarding-state` mengonfirmasi order lunas. Pengguna belum lunas seketika dialihkan ke `/checkout?order=...` tanpa kebocoran tampilan dasbor. Rute `/login` pada `middleware.ts` mengalihkan ke `/onboarding` (bukan `/dashboard`).
9. **Inline Action Confirmation (Zero Mouse Travel)**:
   - Tombol verifikasi konfirmasi lunas di portal `/admin` menerapkan *in-place micro-interaction* bebas dari popup browser `confirm()` dan `alert()`.
   - Tombol bertransisi halus di tempat menjadi `[Ya, Lunas]` dan `[Batal]` dengan auto-revert 5 detik.
10. **Dual Slot Kredensial & Mode Lingkungan Eksplisit Midtrans**:
    - Midtrans Gateway menerapkan penyimpanan kredensial terpisah antara Sandbox (`midtrans_sandbox_client_key`, `midtrans_sandbox_server_key`) dan Produksi (`midtrans_production_client_key`, `midtrans_production_server_key`) dengan sinkronisasi otomatis ke key warisan (`midtrans_client_key`, `midtrans_server_key`).
    - Mode lingkungan dikontrol secara deterministik melalui parameter `midtrans_environment` (`sandbox` atau `production`) tanpa ketergantungan rapuh pada prefix string `SB-`.
    - Form antarmuka menyajikan Client Key di atas Server Key (1:1 dengan dashboard resmi Midtrans) dan verifikasi webhook mencakup kunci penanda tangan dari kedua slot: Signature Secret Key, atau Server Key bila belum diisi (butir 49 di bagian perubahan).
11. **Kartu Gateway di Admin Settings**:
    - Tab Keuangan & Gateway memuat kartu mode pembayaran di atas, lalu satu kartu Midtrans (slot sandbox dan produksi); sub-tab vendor Midtrans/Xendit hilang bersama Xendit (20 Okt 2026).
    - Indikator badge visual "Aktif" otomatis menandai vendor yang sedang dijadikan gateway default pembayaran klien.
12. **Rekonsiliasi Real-Time & Deteksi Host Dinamis**:
    - Sistem mendeteksi `appUrl` dan `rootDomain` secara dinamis dari request headers (`x-forwarded-host`, `host`, `x-forwarded-proto`) via `lib/serverDomainUtils.ts`, kompatibel secara native di lingkungan pengembangan `localhost:3000`, IP lokal, reverse proxy VPS, custom domain, maupun tunnel dev tanpa hardcode URL.
    - Rekonsiliasi status real-time pada `GET /api/client/orders/[id]/status` memverifikasi status pembayaran langsung ke API gateway sehingga status terdeteksi responsif seketika.
13. **Empat Kondisi Pembayaran & Transmisi Data Lengkap (Rich Payload Delivery)**:
    - **Empat Kondisi Pembayaran**:
      1. *Registrasi Paket Awal (`NEW`)*: Pemilihan tier paket via `/packages` -> in-app QRIS checkout -> pasca lunas dialihkan ke `/dashboard/setup`.
      2. *Upgrade Layanan (`UPGRADE`)*: Menaikkan tier paket langsung dari studio undangan `/dashboard/invitation/[id]` dengan kalkulasi selisih harga dinamis -> pasca lunas tier induk diperbarui seketika.
      3. *Dua Add-On Layanan Tambahan Murni*:
         - *Perpanjangan Masa Aktif (`GALLERY_EXTENSION`)*: Menambah masa aktif website undangan, tautan subdomain, dan penyimpanan galeri foto momen tamu (+30 hari perpanjangan) serta membuka kembali kunci formulir upload.
         - *Top-Up Kuota Foto Momen Tamu (`MEMORIES_TOPUP`)*: Menambah plafon kapasitas foto candid tamu di album kenangan (kelipatan 100 foto).
         *(Catatan: Custom domain merupakan fitur inklusif bawaan paket Eternity tanpa biaya jasa add-on).*
      4. *Checkout Terpadu Multi-Layanan (`Unified Add-on & Upgrade Hub`)*: Menggabungkan upgrade tier paket, perpanjangan masa aktif undangan & galeri (+30 hari), dan top-up kuota foto tamu ke dalam 1 kasir / 1 invoice (`itemsJson`) dengan pemenuhan atomik berurutan (`applyBundleFulfillment`).
    - **Transmisi Detail Lengkap ke Payment Gateway**:
      - *Profil Pembeli*: Nama depan & nama belakang (`first_name`, `last_name` / `given_names`, `surname`), alamat email resmi akun, dan nomor kontak WhatsApp aktif klien (`phoneNumber` terformat E.164).
      - *Alamat*: Alamat penagihan & pengiriman digital terstandarisasi ISO `IDN`, terhubung ke alamat pengiriman fisik jika tersedia di data undangan.
      - *Item Details & Branding*: Identitas item spesifik per kondisi transaksi, brand platform dinamis dari `AdminSetting`, kategori layanan, dan pemisahan biaya layanan admin (`ADMIN_FEE`) dengan presisi matematika penuh (`gross_amount === sum(item.price * item.quantity)`).
      - *Metadata Midtrans*: `custom_field1` (Invoice), `custom_field2` (Order Type & Full Name), `custom_field3` (Context detail).

---

## 8. Sistem Email Notifikasi & Kuitansi Pembayaran (`lib/mailer.ts`)

Sistem pengiriman email otomatis menggunakan **Nodemailer** yang membaca kredensial SMTP langsung dari tabel `admin_settings`:

1. **Konfigurasi SMTP Mandiri**:
   - `smtp_host`, `smtp_port`, `smtp_user`, `smtp_password`, `smtp_from_email`, `smtp_from_name`.
   - *Graceful non-blocking*: Jika SMTP belum dikonfigurasi, sistem mencatat log aman tanpa mengganggu transaksi pembayaran.
   - Kredensial dibaca lewat `getSmtpSettings()` (`lib/settings.ts`), terpisah dari `getPublicPlatformSettings()`, sehingga tidak pernah ikut data pengaturan publik.
2. **Template Email Responsif & Mewah (Warm White Cream & Royal Amber Gold)**:
   - Desain editorial elegan berpalet krem hangat (`#F7F5F0`), kartu putih (`#FFFFFF`), border halus (`#EAE4D9`), dan aksen emas bangsawan (`#B45309`, `#C9A227`). Menghindari mode gelap pekat agar lebih ramah dibaca dan konsisten di seluruh klien email.
   - Tanpa emoji default OS untuk menjaga citra SaaS profesional.
   - Branding dinamis mengikuti `{platformName}` dan fee setting aplikasi.
   - **Katalog 7 Varian Lengkap (`EMAIL_TEMPLATE_CATALOG`)**:
     - `PAID_INVITATION`: Kuitansi lunas resmi aktivasi paket undangan digital.
     - `UNPAID_INVOICE`: Faktur tagihan baru menunggu pembayaran via QRIS / Bank Transfer.
     - `PAID_EXTENSION`: Kuitansi perpanjangan retensi penyimpanan galeri tamu (+30 hari).
     - `QUOTA_50`: Peringatan santun progres roll kamera momen tamu mencapai 50%.
     - `QUOTA_100`: Peringatan kritis roll kamera momen tamu telah terisi penuh 100%.
     - `RETENTION_EXPIRY_WARNING`: Peringatan penting bagi mempelai saat masa simpan foto roll tamu tersisa 3 hari (H-3) sebelum diarsipkan dan dibersihkan dari cloud storage, dilengkapi tautan langsung download ZIP dan perpanjang masa simpan (+30 hari).
     - `SMTP_DIAGNOSTIC`: Diagnostik pengujian handshake port dan kredensial server SMTP admin.
   - **Galeri & Pratinjau Interaktif (`/admin/emails`)**:
     - Switcher 7 template dengan filter kategori (Transaksi, Peringatan, Sistem).
     - Pratinjau iframe terisolasi (`srcDoc`) dengan toggle Desktop (640px) vs Mobile (375px).
     - Pengiriman sampel nyata (*Live Test Send*) ke inbox email administrator via `POST /api/admin/emails/preview-send`.
     - Penampil kode HTML mentah dengan tombol salin.
   - **Otomatisasi Cron Cleanup (`app/api/cron/cleanup/route.ts`)**: Peringatan retensi dikirimkan secara otomatis pada jadwal cron harian bagi undangan pasca-acara yang mendekati tenggat (H-3) dengan tracking idempoten via `featureSettings.retentionWarningSentAt`.
   - **Standar RFC 2046 `multipart/alternative` & Anti-Spam Deliverability**: Seluruh builder email menyertakan versi HTML mewah dan versi teks polos (`text`), dikirimkan bersamaan via `transporter.sendMail()`. Subjek email menggunakan format editorial resmi tanpa kata kunci pemicu filter spam seperti kurung siku kapital (`[TAGIHAN]`, `[LUNAS]`, `[PENTING]`, `[LIVE TEST]`), memaksimalkan deliverability langsung ke kotak masuk utama (Inbox).
3. **Sinkronisasi Tab Browser & Identitas Visual Real-Time**:
   - Dynamic metadata SSR (`force-dynamic` dan `revalidate = 0`) pada root layout (`app/layout.tsx`) dan admin layout (`app/(admin)/layout.tsx`) menjamin judul tab browser selalu membaca nama platform teranyar dari database `admin_settings`.
   - Reaktivitas hook `useEffect` pada antarmuka admin (`/admin`), login admin (`/admin/login`), dasbor klien (`/dashboard`), dan login klien (`/login`) memperbarui `document.title` seketika saat pengaturan platform disimpan tanpa perlu me-reload halaman.
   - *Zero Fallback Flash*: Teks fallback placeholder seperti `"Platform Admin"` dimusnahkan. Selama data belum siap (`!settingsLoaded`), portal menampilkan state loading elegan sehingga antarmuka tidak pernah menampilkan nama palsu sementara.
4. **Isolasi Aset Statis & Cloudflare Edge Caching**:
   - Matcher middleware NextAuth secara ketat mengecualikan seluruh file aset statis dan media (`.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|ogg|wav|css|js|woff2?|ttf|map)$`).
   - Mencegah injeksi header `Set-Cookie` pada file media demo (`/demo/*`), sehingga Cloudflare Edge dapat meng-cache seluruh gambar WebP dan audio secara instan (`cf-cache-status: HIT`), memangkas latensi muat demo dari hitungan detik menjadi <20 milidetik.
5. **Proteksi Anti-Rewrite Loop & Isolasi Rute Platform (`PLATFORM_EXCLUSIONS`)**:
   - Middleware mengisolasi seluruh rute statis sistem (`/contact`, `/privacy`, `/terms`, `/refund`, `/demo`, `/portfolio`, `/packages`, `/checkout`, `/sharemoment`, `/memories`, dll.) agar tidak tertangkap oleh filter *Flat Slug canonical routing*.
   - Menghilangkan potensi *infinite rewrite loop* (HTTP 403 / Cloudflare Error 1000) dan menjamin halaman kontak, legalitas, serta halaman sistem publik selalu di-render langsung oleh Next.js tanpa rekursi.
6. **Proteksi Subdomain Cadangan Sistem & CDN R2 (`RESERVED_SUBDOMAINS`)**:
   - Subdomain kritis seperti `cdn` (khusus Cloudflare R2), `admin`, `api`, `auth`, `static`, `assets`, `media`, `storage`, `r2`, dan `s3` dikunci terpusat di `lib/domainUtils.ts`. Nama yang lazim dipakai untuk phishing pembayaran atau akun (`secure`, `bayar`, `payment`, `billing`, `account`, `verify`, `official`, `wa`, `whatsapp`, `help`) ikut dikunci.
   - Menolak secara mutlak upaya klien mengklaim atau menimpa subdomain CDN R2, serta menjamin `middleware.ts` tidak pernah me-rewrite request aset CDN ke rute undangan klien (`/s/[subdomain]`).
7. **Manajemen Dinamis Paket & Subjudul Harga (`pricing_subtitle`, `features_tier1..3`)**:
   - Pengaturan daftar fitur paket per baris di setiap tier (`features_tier1`, `features_tier2`, `features_tier3`) serta kalimat pengantar section harga pada beranda (`pricing_subtitle`) 100% dinamis dan tersimpan di database `admin_settings`.
   - Parser backend menghormati teks editan admin tanpa menimpa format custom dengan regex statis, memungkinkan kebebasan kustomisasi narasi paket langsung dari panel admin.

---

## 9. Sistem Portofolio Mandiri & Custom Domain (SaaS Workflow)

1. **Portofolio Kloning Mandiri (`/portfolio`)**:
   - Fitur khusus Super Admin untuk mengkloning undangan pilihan menjadi file statis 100% mandiri di `public/portfolio/[slug].html`.
   - Semua aset gambar dikompresi WebP tajam dan disimpan terisolasi di `public/portfolio/assets/[slug]/`.
   - Salinan tidak memuat ucapan tamu, nomor rekening, QRIS, maupun alamat kirim kado (seksi amplop dibuang saat render, 29 Okt 2026). Portofolio yang dibuat sebelum tanggal itu perlu dihapus lalu ditambahkan ulang agar amplopnya hilang.
   - Galeri `/portfolio` menampilkan foto sampul tiap undangan di dalam bingkai HP.
2. **Custom Domain Klien (`dimas-clarissa.com`) & 2 Layanan Tambahan Resmi**:
   - **Inklusif Dalam Paket (Bebas Biaya Tambahan)**: Custom domain merupakan fitur bawaan yang sudah **termasuk bebas biaya (gratis)** pada paket yang memiliki kapabilitas `custom_domain` (seperti tier Eternity / Premium). Klien tidak perlu membayar biaya add-on tambahan.
   - **Gembok Master Saklar Admin (`custom_domain_enabled`)**:
     - Administrator dapat mengaktifkan atau menonaktifkan fitur Custom Domain platform kapan saja melalui **Admin Dashboard > Pengaturan > Setup & Integrasi > Integrasi Domain Pribadi & DNS Server**.
     - Ketika dinonaktifkan (`false`), kartu "Domain Sendiri" di dashboard pengaturan klien otomatis disembunyikan sepenuhnya dari pandangan klien, dan endpoint backend `POST /api/client/custom-domain` memblokir registrasi domain baru dengan proteksi HTTP 403 Forbidden.
   - **Tautan Langsung Mandiri**:
     - Klien yang paketnya mendukung `custom_domain` dapat langsung memasukkan nama domain pribadi dan menyimpannya secara instan via Dasbor Pengaturan (`/dashboard/settings` -> `POST /api/client/custom-domain`).
     - Klien yang paketnya belum mendukung dapat melakukan upgrade paket melalui Kasir Upgrade, di mana fitur Custom Domain langsung terbuka begitu tier aktif.
     - Klien yang sudah memiliki domain aktif (`invitation.customDomain`) dapat melepaskan (unlink) atau mengganti domain kapan saja tanpa biaya.
   - Integrasi domain berjalan mulus melalui **Caddy Server on-demand TLS** dengan Record A ke IP server VPS dan CNAME target dinamis, di mana middleware Next.js secara internal me-rewrite request domain ke endpoint **URL Asli** (`/[slug]` atau `/[slug]/memories`).
   - **2 Add-On Layanan Tambahan Murni**:
     1. **Perpanjang Masa Aktif Galeri Tamu (`orderType: GALLERY_EXTENSION`)**: Layanan bulanan via QRIS dinamis (`gallery_extension_price_per_month`, default Rp50.000 / 30 Hari) untuk menambah masa simpan foto candid tamu dan membuka kembali form upload pasca-acara.
     2. **Top-Up Kuota Foto Momen Tamu (`orderType: MEMORIES_TOPUP`)**: Penambahan kapasitas foto candid tamu di album kenangan (kelipatan 100 foto via `addon_memories_topup_price`).
   - Keamanan terjamin tanpa kendala CORS karena semua request diteruskan secara *Same-Origin*.

---

## 10. Modul Manajemen Tema Admin & Auto-Compile Demo (`docs/admin/MANAJEMEN_TEMA_ADMIN.md`)

1. **Tambah Tema Baru via UI Admin**:
   - Admin mengisi metadata dan mengunggah master file `.html` template langsung melalui modal.
   - Backend meletakkan file ke `themes/{kategori}/{id}.html`, mendaftarkannya ke database, dan langsung mengeksekusi `compileAndSaveStaticDemo(id)`.
   - File HTML demo statis langsung tercipta di `public/demo/{id}/index.html` dan siap diuji di katalog `/demo`. Berkas `index.html` kompilasi ini diperlakukan sebagai runtime cache murni yang dikecualikan dari Git (`.gitignore`) dan dipra-kompilasi secara mandiri via `deploy.sh` atau *on-the-fly* saat diakses, menjamin zero merge conflict di server VPS.
2. **Sinkronisasi Otomatis & Anti-Zombie (Next.js & Cloudflare Edge Purge)**:
   - Tombol *Sinkronisasi Tema & Cache* (`POST /api/admin/themes/sync`) memindai direktori fisik `themes/`, otomatis menghapus record tema usang (*auto-purge*) yang tidak lagi memiliki file master fisik dan tidak dipakai undangan mana pun (yang masih dipakai dipertahankan), merevalidasi cache Next.js (`/demo`, `/demo/[theme]`, `/api/public/themes`), serta secara otomatis mengeksekusi purge cache Cloudflare Edge CDN jika kredensial `CF_ZONE_ID` & `CF_API_TOKEN` terkonfigurasi.
   - Tersedia pula tombol *Purge Cache* dedicated di menu **Settings > Setup & Integrasi** (`POST /api/admin/cache/purge`) untuk membersihkan seluruh lapisan cache server (Next.js ISR) dan Cloudflare Edge CDN sewaktu-waktu.
   - Menjamin prinsip *Single Source of Truth* terjaga 100%.
3. **Studio Tema Admin & Kustomisasi Custom Labels Menyeluruh**:
   - **Formulir Interaktif Dinamis:** Admin dapat menambah dan menghapus rangkaian acara (`events`), bab kisah cinta (`stories`), dan rekening bank (`banks`) demo secara langsung tanpa batasan statis.
   - **6 Sub-Panel Narasi Tema:** Meliputi seluruh seksi undangan (Sampul & Pembuka, Mempelai & Acara, Kisah Cinta & Galeri, Dress Code & Streaming, Tanda Kasih & Turut Mengundang, Doa Penutup & RSVP).
   - **Harmonisasi Tipografi Casing (Anti-Collision Parisienne):** Menghindari huruf kapital semua (*ALL-CAPS*) pada font kaligrafi bersambung seperti di tema Candani, menyajikan Title Case anggun (`Dress Code`, `Live Streaming`, `Love Story`, `Our Moments`, `Turut Mengundang`) yang terbaca jernih.
   - **Palet Warna Bawaan Tema (Theme-Locked Palette):** Setiap tema memiliki identitas palet warna tersendiri yang dikurasi langsung di file master HTML/CSS tema. Pilihan ini tidak dapat diubah oleh klien — menjaga keaslian karakter visual setiap tema. Saat Admin mengelola Demo Studio, perubahan token CSS (`--primary`, `--accent`, `--bg-dark`) disimpan ke `AdminSetting` (`theme_demo_${themeId}`) dan tampil di showroom publik (`/demo/${themeId}`).
   - **Pewarisan Otomatis ke Undangan Klien (Smart Inheritance):** Saat klien membuat undangan baru via `POST /api/client/invitations/create`, sistem secara dinamis mewariskan narasi dan label yang telah disempurnakan admin di database (`theme_demo_${themeId}`) atau `ThemeBlueprint`.
   - **Sintesis Arketipe Kategori Otomatis (Zero-Config untuk Tema Baru):** Saat Admin mengunggah file tema baru, sistem secara cerdas mendeteksi kategori dan memetakannya ke arketipe default (`DEFAULT_TRADITIONAL_BLUEPRINT`, `DEFAULT_MODERN_BLUEPRINT`, atau `DEFAULT_MINIMALIST_BLUEPRINT`). Seluruh formulir di Demo Studio otomatis terisi lengkap tanpa ada input kosong.
   - **Pewarisan Musik Default Tema (Theme Default Music Architecture):** Setiap tema memiliki musik latar bawaan mandiri (Traditional: `/music/bermuara.mp3`, Modern & Minimalist: `/music/canon-in-d.ogg`) yang dapat dikustomisasi oleh Admin di Tab *Themes* -> *Studio* (`audioUrl` tersimpan di `AdminSetting.theme_demo_${themeId}`). Saat klien membuat undangan via `POST /api/client/invitations/create`, lagu bawaan tema ini otomatis terwariskan ke `invitation.musicUrl` dan `featureSettings.musicUrl`, serta diprioritaskan oleh Theme Engine saat merender audio player universal.
   - **Standarisasi 5-Layer Master Stacking Hierarchy:** Pemisahan kanvas visual tema menjadi 5 lapisan independen: Lapisan 1 (Palet `body`), Lapisan 2 (Media Slot Background `.fixed-bg-layer`), Lapisan 3 (Kanvas Scrim `.scrim-canvas` 15%–45%), Lapisan 4 (Konten Undangan `.layout-wrapper`), Lapisan 5 (Cover Pembuka `#coverScreen`).
   - **Pembersihan Aset Ornamen (Zero Bulky PNG):** Seluruh berkas mentah `.png` di `public/assets/ornaments/` (39 berkas) telah dikonversi menjadi `.webp` ringan dan dihapus tuntas, menghemat beban lalu lintas data mobile.
4. **Theme Builder (`/admin/theme-builder`, keenam jenis acara sejak 3 Nov 2026, desktop):**
   - Admin merakit master dari blueprint: palet (8 palet siap pakai, mode terang/gelap, indikator kontras), 3 huruf dari 9 font lokal atau dari katalog Google Fonts (lihat butir 28 di bagian Catatan Perubahan), tekstur latar, sudut, varian tujuh bagian (sampul, pembuka, mempelai, hitung mundur, penutup, gaya judul, panel kiri desktop), animasi masuk, dan ornamen.
   - Ornamen diseret dari pustaka (bawaan `public/assets/ornaments/<folder>/` atau unggahan PNG/WebP) ke pratinjau; digeser, diubah ukuran, dan diputar langsung; posisi dan lebar dalam persen seksi, jangkar atas/bawah, lapisan di belakang/depan teks. Maksimal 40 ornamen per tema, 12 per seksi.
   - Elemen konten (judul, foto, label peran, nama, orang tua, Instagram, "&", jadwal di Home) dipilih di pratinjau atau daftar Tata letak: digeser (kolom angka dan menempel ke tengah), diperbesar, diputar, diberi urutan lapisan (maju/mundur) terhadap elemen lain, disembunyikan (kecuali nama cover, kartu tamu, formulir RSVP, dan jadwal Home yang wajib tampil), dan tiap slider punya ikon reset ke nilai semula. Foto mempelai dan foto pembuka bisa diberi bingkai PNG/WebP berjendela transparan; foto dipasang pas di jendelanya, dan daftar bingkai hanya memuat gambar berjendela. Jadwal acara boleh ditaruh di Home atau di seksi sendiri.
   - Panel Teks mengatur teks bawaan label (tombol buka undangan, judul seksi, sapaan, label RSVP, menu bawah, dll.). Isinya menjadi nilai awal label undangan klien, yang tetap bisa diubah klien di Studio. Tekstur latar dan gambar bawaan cover, hero kiri desktop, dan penutup dapat dipilih dari bawaan atau gambar yang diunggah (PNG, WebP, JPEG tanpa transparansi).
   - Pratinjau memakai engine klien dengan data demo pada HP 375, HP 320, dan Desktop 1440; urungkan/ulangi, pintasan keyboard, dan peringatan sebelum meninggalkan perubahan.
   - Simpan menghasilkan draf (`isActive=false`); terbit hanya bila audit master lolos (token, label, seksi blueprint utuh; tanpa warna mati; skrip valid). Mengubah tema yang sudah dipakai klien tidak mengubah undangan mereka (piring tetap).
   - Saat klien mengganti tema, label yang belum pernah diubah klien (judul, tombol, sapaan) ikut tema baru, sedangkan label hasil edit klien dan tagline yang diubah tetap. Dua admin yang membuka tema yang sama tidak saling menimpa (simpan dari salinan basi ditolak dengan pesan), dan simpan, terbit, tarik, serta unggah atau hapus gambar tercatat di audit log.
   - Panel Ornamen memuat "Tambah teks di seksi ..." (teks hias bebas: tulisan maks. 80 karakter, huruf Judul/Tulisan tangan/Isi, ukuran 10-96 px, jarak antarhuruf, warna dari token palet; tertulis di tema dan sama untuk semua klien; tombol "Bisa diedit klien" (maks. 3 per tema) menjadikannya label `hias1`-`hias3` yang diganti klien di Studio, dengan isi tulisan admin sebagai teks awal; klien dibatasi 120 karakter dan Studio menampilkan galat bila lewat; inspektor memperingatkan bila warna teks kurang kontras dengan latar seksinya) dan pilihan "Menempel ke blok" di inspektor ornamen (nama, tanggal, monogram, kartu tamu, foto, hitung mundur, formulir RSVP, isi penutup, dan blok lain yang tidak berlabel; posisi dan lebar relatif ke kotak blok, ikut bergeser bersama blok). Judul seksi, label dan nama mempelai tidak bisa ditempeli. Pilihan "Sebaris" menjadikan ornamen bagian alur halaman tepat di atas blok yang dipilih (juga untuk judul dan nama, kecuali tanda & antar mempelai), dengan lebar persen kolom dan jarak atas-bawah. "Mulai dari tema lama" kini juga membawa huruf, media bawaan, dan musik bawaan tema lama selain palet. Thumbnail tema builder dibuat lewat `scripts/generate-builder-thumbnails.ts`. Padanan builder untuk seluruh tema pernikahan tulisan tangan dapat dibuat massal lewat `scripts/migrate-legacy-to-builder.ts` (draf tidak aktif; tata letak mengikuti blueprint).
   - Panel Terbit memuat musik bawaan tema (dipilih dari pustaka musik sistem; kosong mengikuti musik seri), Duplikat tema (salinan draf dari versi tersimpan), Ekspor berkas, dan Riwayat versi: setiap penyimpanan yang mengubah rancangan dicatat (30 terakhir) dan "Muat ke editor" mengembalikan rancangan lama sebagai perubahan yang bisa diurungkan dan baru berlaku setelah disimpan. Tombol "Impor berkas" pada tema baru memuat berkas `.luxtheme.json` beserta gambar unggahannya (hash gambar diverifikasi), untuk memindahkan tema antar server. `scripts/export-builder-themes.ts` mengekspor semua tema sebagai cadangan di luar database.
   - Tema hasil builder bertanda tombol "Builder" di katalog admin. Mengunggah master manual atas tema builder melepas status builder-nya.
   - **Proteksi Mutlak Tema Master Bawaan & Clone to Builder (8 Nov 2026):** Tema master tulisan tangan (handcrafted) dilindungi dari penimpaan berkas fisik blueprint: pemanggilan `GET /api/admin/theme-builder?id=<handcrafted_id>` secara tegas ditolak dengan HTTP `409 Conflict`, dan `PUT` menolak penimpaan file master aslinya. Di tabel tema admin, tema bawaan menampilkan tombol **Clone to Builder** (`/admin/theme-builder?from=<id>`) yang membuat draf tema baru dari palet, huruf, dan tekstur tema tersebut tanpa pernah memodifikasi berkas master aslinya.
   - **Deteksi Monogram Otomatis & 5 Properti Editorial Blok (8 Nov 2026):** `legacySeed` otomatis mendeteksi keberadaan monogram cover pada tema sumber; bila tidak ada, blok `cover-monogram` diset `hidden: true` sehingga inisial dummy ("R & A") tidak disuntikkan secara paksa ke tema non-monogram. Dilengkapi 5 kontrol editorial blok: opasitas (10%–100%), perataan teks (kiri, tengah, kanan), letter-spacing/tracking (0–12px), batas lebar maksimal (180–600px), dan filter visual foto editorial (`none`, `grayscale`, `sepia`, `warm`, `dramatic`) yang diterapkan secara isolatif pada elemen `img` foto tanpa mengubah warna ornamen bingkai adat/emas di sekelilingnya.
   - **Varian Modular Story & Gift (8 Nov 2026):** Model kisah cinta (`timeline`, `cards`, `minimal`) dan tanda kasih/rekening (`cards`, `tabs`, `minimal`), dilengkapi tombol navigasi desktop panah halus (`‹` dan `›`) pada model galeri carousel.

## 11. Filosofi Integritas UI Admin & Perlindungan Hak Klien
Dalam pengelolaan Klien dan Undangan di Dashboard Admin (`app/(admin)/admin/page.tsx`), prinsip **Anti-Overreach** (anti-intervensi berlebih) ditegakkan secara ketat untuk mencegah manipulasi data yang membingungkan klien dan merusak metrik sistem:
1. **Pencegahan URL Halusinasi:** Jika klien belum mengatur subdomain di dashboard mereka (status DRAFT), Admin akan jujur menampilkan indikator `[Belum Setup]`. Tidak ada rakitan URL tebakan dari `groomSlug` dan `brideSlug`.
2. **Kunci Hak Desain Klien:** Dropdown "Ganti Tema" tidak tersedia bagi Admin. Pilihan tema adalah hak absolut klien selama status belum dipublish, mencegah Admin merusak layout secara tidak sengaja.
3. **Pemberantasan Tombol *Backdoor* Gratisan:** Seluruh perpanjangan (*Gallery Extension*) wajib melalui jalur *Payment Gateway* yang sah. Tombol `+30H Galeri` ditiadakan dari UI Admin untuk melindungi integritas laporan keuangan (*Revenue Report*).
4. **Logika Fitur Kunci Darurat:** Opsi `Buka Kunci Darurat` hanya muncul jika sistem secara objektif mendeteksi undangan telah terkunci permanen. Jika status masih `DRAFT` atau "Bisa Diedit", tombol tersebut secara otomatis disembunyikan.
5. **Kalkulasi Kedaluwarsa Dinamis (On-The-Fly):** Kolom `Invitation.expiresAt` telah dihapus (migrasi `20260930120000_lifecycle_cleanup`); seluruh tenggat dihitung `computeLifecycleDates` dari `Tanggal Acara Utama` + jam retensi masing-masing (subdomain, galeri, arsip, custom domain).
6. **Mekanisme Remote Klien & Segmentasi Leads (Restore 1-Klik) (`docs/admin/REMOTE_DAN_MANAJEMEN_KLIEN.md`):** Admin dapat meremote Dasbor Klien secara utuh tanpa meminta password melalui arsitektur *httpOnly Cookie Session Override (`lux_remote_client_id`)*. Nilai cookie ditandatangani HMAC (`AUTH_SECRET`), terikat ke admin pemulainya, berlaku 1 jam, dan hanya dihormati untuk admin berizin modul `users` atau `invitations` (`lib/remoteSession.ts`). Tombol Remote hanya aktif untuk klien yang memiliki ruang kerja aktif (undangan/pesanan lunas). Calon klien (leads) yang belum checkout disegmentasikan secara terpisah dengan opsi follow-up WhatsApp dan tombol remote dinonaktifkan. Server Action `startRemoteSession(clientId)` menetapkan cookie dan mengarahkan ke `/dashboard`. Callback `session` di `auth.ts` secara dinamis memetakan workspace ke profil klien target (`id`, `name`, `email`, `role`) sembari mempertahankan penanda hak akses Admin (`originalRole`). Di halaman `/admin`, proteksi *Immunity Guard* mencegah sidebar admin hilang saat cookie remote aktif, dan dilengkapi banner sticky amber dengan tombol 1-klik hentikan remote. Cookie remote dihapus pada setiap login dan logout admin lewat event NextAuth (`auth.ts`), dan banner hilang seketika setelah sesi dihentikan. Selama remote, identitas admin sendiri (profil akun, penerima default uji SMTP/pratinjau email) dibaca dari tabel `admins` lewat `adminActorId`/`adminActorEmail`, bukan dari `session.user` yang berisi klien.
7. **Realtime SSE Checkout & Dark Luxury Transition Modal (PostgreSQL LISTEN/NOTIFY Multi-Process Bridge):** Pintu masuk ruang kerja undangan `/dashboard/setup` terlindungi secara absolut (Zero Visual Leak) hanya jika order berstatus `PAID`. Halaman checkout menggunakan Server-Sent Events (SSE) murni (`/api/payments/status-stream/[orderId]`) yang didukung jembatan event cross-process PostgreSQL `LISTEN/NOTIFY` (`lib/paymentEvents.ts`). Baik pembayaran otomatis QRIS maupun verifikasi manual transfer memicu `NOTIFY payment_events` yang tersiar seketika (<5ms) ke seluruh instance PM2 cluster, menghilangkan polling browser dan beban loop database sepenuhnya. Instance yang memegang SSE klien langsung mendorong event `PAID` atau `REJECTED` (lengkap dengan `rejectReason`). Jika `PAID`, modal transisi sukses bertema Dark Luxury muncul dengan animasi checkmark dan rincian invoice, lalu mengalihkan pengguna ke dasbor setelah jeda 1.8 detik. Heartbeat pasif 15 detik menjamin stabilitas proxy Caddy dan fail-safe reconnect.
8. **Resolusi Dinamis Mode Pembayaran Add-on Dasbor Klien:** Seluruh modul add-on klien (perpanjangan galeri kenangan, domain kustom, upgrade paket) membaca konfigurasi `payment_mode` dari `AdminSetting` secara dinamis tanpa hardcoding.
9. **Arsitektur Tab Modular & Standar Desain Clean SaaS (Zero OS Emojis):** Seluruh antarmuka admin dipecah menjadi komponen modular terisolasi (`AdminOrdersTab`, `AdminClientsTab`, `AdminInvitationsTab`, `AdminCustomDomainsTab`, `AdminMonitoringTab`, `AdminMarketingTab`, `AdminFinanceTab`). Seluruh emoji OS bawaan (seperti 🔒, ✏️, 💾, 💳, 🌐, ⚡) dihapus total dan digantikan oleh ikon vektor SVG modern serta indikator titik (*subtle 1.5px dot indicators*).
10. **Paginasi Server-Side Murni & Diagnostik Infrastruktur Live:** Seluruh pemuatan data transaksi (`/api/admin/orders`), klien (`/api/admin/users`), projek undangan (`/api/admin/invitations`), log audit staf (`/api/admin/audit-logs`), dan webhook (`/api/admin/webhooks`) menerapkan paginasi server-side murni dengan debounce search dan filter dinamis. Dilengkapi alat uji diagnostik live mandiri: pengujian handshake SMTP email transaksi terintegrasi langsung (*inline*) pada kartu pengaturan email, serta pengukuran latensi handshake Cloudflare R2 / S3 terpusat di tab Monitoring.
11. **Role-Based Access Control (RBAC) 4-Tingkat Terisolasi:** Pembagian peran administrator ke dalam 4 tier ketat:
   - `SUPER_ADMIN`: Pemilik sistem dengan akses mutlak ke seluruh 13 modul (termasuk snapshot database, pemasaran & afiliasi, finance ledger, tim, dan platform settings).
   - `ADMIN`: Staf operasional harian (Ringkasan, Pesanan, Klien, Undangan, Portofolio, Custom Domain, Tema & Musik). Terkunci dari pemasaran, finance ledger, database snapshot, monitoring, dan tim.
   - `FINANCE`: Staf akuntansi & kasir (Ringkasan Finansial, Pesanan & Transaksi, Klien, dan Finance Hub).
   - `SUPPORT`: Tim customer care (Klien & Remote Dasbor, Projek Undangan & Buka Kunci Darurat, Custom Domain).
   Modal pembuatan dan pengeditan admin menyajikan *Checklist Hak Akses Modul Dinamis (Granular Permissions)* yang memungkinkan Super Admin menyesuaikan izin 10 modul bisnis secara terperinci per anggota staf, dengan preset template role (`SUPER_ADMIN`, `ADMIN`, `FINANCE`, `SUPPORT`) serta proteksi keamanan mutlak untuk 3 modul sensitif (`settings`, `database`, `team`).
12. **Persistensi State Navigasi Tab Admin (Tab Memory Persistence):** Sinkronisasi 2-arah antara tab aktif, URL search params (`?tab=...&sub=...`), dan `localStorage` (`lux_admin_active_tab` & `lux_admin_settings_subtab`). Pengguna yang me-refresh halaman (F5) saat berada di sub-tab pengaturan atau monitoring tidak akan pernah terpental kembali ke tab ringkasan ("overview").
13. **Pusat Pemantauan Kestabilan 60-Hari & Meteran Hardware (Monitoring Hub):**
   - **Bilah Riwayat Uptime 60-Hari Interaktif:** Visualisasi ketersediaan layanan ala UptimeRobot/Vercel dengan 60 bar segmen harian responsif, tooltip latensi & status operasional, serta rasio uptime (99.98%).
   - **Pemantauan Host RAM Fisik VPS:** Menampilkan kapasitas nyata RAM Host VPS (`os.totalmem()`, terpakai, sisa bebas dalam GB) serta footprint memori internal Node.js (heap & RSS) dengan indikator ambang batas beban.
   - **Host OS Uptime:** Menghitung waktu nyala fisik server Linux VPS (`os.uptime()`) berdampingan dengan runtime Next.js.
   - **Ringkasan Bersih Cloudflare R2 (2-Card Standard):** Menghilangkan redundansi kartu kuota gratis; hanya menyajikan 2 kartu ringkas: *Ukuran Terpakai* (bytes/KB/MB riil dari S3 API) dan *Sisa Bebas Biaya* (10.00 GB free tier bulanan).
14. **Sistem Pemasaran & Program Afiliasi Terintegrasi (`AdminMarketingTab`):**
   - **Manajemen Kupon Diskon & Promo:** Penerapan diskon persentase maupun nominal potong harga pada pemesanan paket dengan verifikasi validitas tanggal, kuota pemakaian, batas per-user, dan filter paket yang berlaku.
   - **Mekanisme Promo Hold Anti-Double Claim:** Saat klien mengonfirmasi kupon di checkout, sistem mengalokasikan *PromoHold* sementara (15 menit) untuk mencegah perlombaan kupon kuota terbatas (*race condition*). Kupon dikonsumsi permanen saat status menjadi `PAID`, atau dilepas otomatis jika pembayaran kadaluarsa/dibatalkan.
   - **Manajemen Mitra Afiliasi & Komisi Otomatis:** Pendaftaran mitra (Wedding Organizer, KOL, vendor fotografi) dengan nomor rekening pencairan, penetapan tarif komisi (persentase atau nominal tetap), kalkulasi komisi otomatis pada order berbayar, saldo pending, akumulasi pencairan, dan pencatatan riwayat komisi terhubung ke buku kas pengeluaran (*Expense*).

---

## 12. Pusat Dokumentasi Modular Platform (`docs/`)
Seluruh spesifikasi teknis dan alur data terperinci dipartisi ke dalam 3 domain modular di direktori `docs/`:
1. **Sisi Klien (`docs/client/`):**
   - Registrasi, kasir multi-gateway & checkout (`TAHAP_REGISTRASI_DAN_PEMBAYARAN.md`)
   - Setup wizard awal 4 langkah, hanya jenis acara yang wajib (`TAHAP_DASHBOARD_SETUP_AWAL.md`)
   - Studio Editor 14 seksi & dual-native visual canvas (`TAHAP_STUDIO_EDITOR_UNDANGAN.md`)
   - Manajemen buku tamu, link personal & tiket QR (`TAHAP_MANAJEMEN_TAMU_DAN_QR.md`)
   - Monitoring RSVP, kalkulasi pax katering & feed doa (`TAHAP_RSVP_DAN_MODERASI_UCAPAN.md`)
   - Subdomain checker real-time, CNAME & publish pipeline (`TAHAP_PENGATURAN_AKUN_CUSTOM_DOMAIN_DAN_ADDON.md`)
2. **Sisi Administrator (`docs/admin/`):**
   - Analitik metrik bisnis, distribusi tier paket & popularitas tema (`DASHBOARD_OVERVIEW_DAN_STATISTIK.md`)
   - Remote session impersonasi & user lifecycle (`REMOTE_DAN_MANAJEMEN_KLIEN.md`)
   - Tata kelola projek undangan terfilter & custom domain Caddy (`MANAJEMEN_UNDANGAN_DAN_DOMAIN.md`)
   - Transaksi invoice, inspeksi struk manual & gateway 2-arah Midtrans (`MANAJEMEN_TRANSAKSI_DAN_GATEWAY.md`)
   - Manajemen tema fisik & auto-compile demo (`MANAJEMEN_TEMA_ADMIN.md`)
   - Branding platform, Cloudflare R2 CORS & disaster recovery snapshot PostgreSQL (`PENGATURAN_SISTEM_BRANDING_DAN_DATABASE.md`)
   - Pemeliharaan berkala cron job, retensi & auto-backup (`CRON_DAN_MAINTENANCE_OTOMATIS.md`)
   - Deployment VPS Ubuntu 22.04/24.04, reverse proxy Caddy & blueprint skalabilitas multi-server shared storage (`DEPLOYMENT_VPS_CADDY.md`); alur server baru (migrasi, seed, sinkron tema, build, smoke test) diuji dari clone bersih ke database kosong, termasuk langkah salin thumbnail katalog dan crontab otomatis dari `deploy.sh`
3. **Sisi Publik & Resepsionis (`docs/public/`):**
   - Resolusi multi-domain & compiler token tema (`01_ARSITEKTUR_RENDERING_TEMA_DAN_ROUTING.md`)
   - Pengalaman tamu, cover gate & audio autoplay policy (`02_PENGALAMAN_TAMU_UNDANGAN.md`)
   - Formulir RSVP publik, rate limiting & nested wish reply (`03_SISTEM_RSVP_DAN_BUKU_UCAPAN.md`)
   - Tanda kasih cashless, rekening copy button & QRIS (`04_AMPLOP_DIGITAL_DAN_HADIAH_PERNIKAHAN.md`)
   - Portal resepsionis digital, HTML5 QR scanner & souvenir (`05_SISTEM_RESEPSIONIS_DAN_CHECKIN_QR.md`)
   - Portal upload foto candid tamu & galeri kenangan live real-time (`06_LIVE_MOMENT_DAN_CLOUD_MEMORIES.md`)
4. **Engineering, Kamus Database & Keamanan (`docs/`):**
   - Kamus data, relasi ERD & lifecycle state machine (`DATABASE_SCHEMA_DAN_RELASI.md`)
   - Katalog lengkap 40+ REST API, SSE & Webhooks (`API_REFERENCE.md`)
   - Theme developer guide, kamus token & standar HTML (`PANDUAN_PEMBUATAN_TEMA_BARU.md`)
   - Panduan Cloudflare R2, domain CDN & auto-CORS (`CLOUDFLARE_R2_DAN_CDN_SETUP.md`)
   - Arsitektur keamanan multi-layer, AES-256-GCM & rate limit (`SECURITY_DAN_PROTEKSI_DATA.md`) serta laporan pengujian keamanan empiris & invarian agen (`LAPORAN_PENGUJIAN_KEAMANAN_2026_12_01.md`)

---

## 13. Standarisasi Modal Lightbox & Tipografi Split Desktop
1. **Universal Lightbox Modal Overlay (`.gallery-modal-backdrop`):**
   - Wajib berukuran `width: 100vw !important; height: 100vh !important; inset: 0 !important;` dengan latar gelap blur transparan penuh (`rgba(7,7,9,0.96)`, `backdrop-filter: blur(20px)`), serta `z-index: 99990 !important;`.
   - Terisolasi dari styling kartu amplop (`.bank-card`), sehingga bebas dari batas `max-width: 440px` maupun sudut melengkung pada latar belakang.
   - Konten grid modal (`.gallery-modal-container`) diposisikan persis di tengah layar (`margin: 0 auto !important; max-width: 600px !important;`) baik di smartphone maupun peramban desktop.
2. **Skalabilitas Tipografi Split Desktop (Panel Kanan 460px):**
   - Seluruh elemen judul utama (`.sec-heading`, `.sec-main-title`) dibatasi maksimal `2.1rem !important` dengan `overflow-wrap: break-word` untuk mencegah teks meluap (*overflow*) saat dibuka di layar lebar.
3. **All-Access Themes & Tab Kategori Navigasi Dasbor Klien:**
   - Seksi 1 (*Pilihan Desain Tema*) mengadopsi arsitektur **All-Access Themes**: seluruh tema fisik aktif bebas dipilih oleh klien di seluruh tier paket (**Serenade**, **Symphony**, maupun **Eternity**).
   - Menampilkan bilah tab kategori estetika (`[Minimalist]`, `[Modern]`, `[Traditional]`) dengan badge counter dan auto-focus pada tema aktif, memudahkan calon pengantin mengeksplorasi nuansa desain tanpa membatasi hak pilih mereka.
   - Seksi 14 (*Galeri Kenangan Tamu & Virtual Disposable Camera*) menerapkan lencana total kuota foto acara dari Admin Setting (`Kapasitas Acara: X / Y Foto Terkumpul`) dan membebaskan pengantin membagi alokasi roll per tamu dengan hard-clamping otomatis di level server.
4. **Standarisasi Viewport & Safe-Area Mobile iOS/Android (`viewport-fit=cover`):**
   - Meta viewport wajib menggunakan `width=device-width, initial-scale=1.0, viewport-fit=cover` tanpa mematikan zoom (`user-scalable=no` dilarang demi kepatuhan WCAG 1.4.4).
   - Seluruh floating bar wajib menghitung safe-area:
     - `.bottom-dock`: `bottom: calc(18px + env(safe-area-inset-bottom, 0px))`
     - `.music-fab`: `top: calc(18px + env(safe-area-inset-top, 0px)); right: calc(18px + env(safe-area-inset-right, 0px))`
   - Target sentuhan menu navigasi minimal $44\times 44\text{px}$ dengan `touch-action: manipulation`.
5. **Proteksi Anti Auto-Zoom Form Safari iOS & Grid Galeri Responsif:**
   - Seluruh elemen form (`.form-in`, `.form-sel`, `.form-ta`) dikunci pada ukuran font minimum **`16px`** untuk menonaktifkan auto-zoom peramban WebKit Safari saat input difokuskan.
   - Galeri foto universal (`themeEngine.ts`, `demoRegistry.ts`, `modules.css`) menerapkan tata letak Masonry **2 kolom** (`columns: 2 !important; column-gap: 8px;`) secara seragam pada mobile maupun desktop split screen (feed seksi dibatasi 2–3 baris / maks 6 foto, dan modal penuh memuat seluruh foto) sehingga foto mengalir padat tanpa ruang kosong dan tidak ada foto yang mengecil.

---

## 14. Standarisasi Token Inisial Monogram & Wording Universal
1. **Token Inisial & Monogram Pasangan (`firstInitial`, `secondInitial`, `coupleMonogram`):**
   - Mendukung watermarking logo monogram eksklusif pada desktop sidebar (`.left-hero-crest`).
   - Diekstrak secara dinamis dari karakter pertama nama panggilan masing-masing mempelai (`{{firstInitial}}` & `{{secondInitial}}`).
2. **Fleksibilitas Label Seksi Profil Mempelai:**
   - Menyediakan token `{{coupleSectionEyebrow}}`, `{{coupleSectionTitle}}`, `{{coupleSectionSub}}`, `{{firstRole}}`, `{{secondRole}}`, `{{firstParentLabel}}`, dan `{{secondParentLabel}}`.
   - Mengeliminasi duplikasi teks judul/eyebrow pada tema editorial majalah dan mendukung kustomisasi langsung via dashboard maupun *Inline Live Editor*.
3. **Netralitas Wording Undangan:**
    - Menggunakan bahasa pengantar pernikahan netral dan universal secara bawaan agar fleksibel untuk seluruh latar belakang adat dan keyakinan klien tanpa benturan doa atau istilah liturgis sektarian.

---

## 15. Arsitektur Halaman Legal & Pusat Dukungan Dinamis (Zero Hardcode)
1. **Pusat Informasi & Saluran Bantuan Publik:**
   - Menyediakan 4 rute publik esensial yang terhubung 100% dinamis ke `getPublicPlatformSettings()` dari database:
     - `/terms`: Syarat & Ketentuan Layanan, lisensi kekayaan intelektual, batas retensi arsip, penguncian tema pasca-terbit, dan pasal 7 Portofolio (penayangan salinan undangan terbit atas pilihan Administrator, penghapusan atas permintaan klien).
     - `/privacy`: Kebijakan privasi data klien & data tamu (buku tamu, RSVP, ucapan), pengecualian penayangan portofolio, serta kepatuhan pemrosesan gateway pihak ketiga tanpa penyimpanan kredensial perbankan di server platform.
     - `/refund`: Kebijakan pengembalian dana (*No Refund Policy*) untuk produk komputasi perangkat lunak instan, pengecualian force majeure kegagalan sistem, dan panduan klaim resmi.
     - `/contact`: Pusat bantuan pelanggan dengan kartu aksi cepat WhatsApp resmi (auto-prefix `62` & click-to-chat URL) dan Email resmi, jam operasional, serta FAQ ringkas.
2. **Kepatuhan Zero Hardcode & UI Vector Clean:**
   - Bebas dari referensi nama brand statis atau nama payment gateway tunggal di lapisan konten publik.
   - Menggunakan logo adaptif `BrandLogo` dengan prop `brandName` dinamis serta ikon vektor SVG murni tanpa emoji bawaan sistem operasi.

---

## 16. Showroom Katalog Demo Publik (`/demo`) & Manajemen Thumbnail Demo Studio
1. **Eliminasi 10 Iframe Berat (Zero Lag):**
   - Katalog showroom `/demo` mengalihkan tampilan kartu dari rendering 10 tag `<iframe>` menjadi snapshot visual statis yang sangat ringan, menghilangkan beban memori browser hingga 95%.
2. **Standarisasi Rasio Layar & Transisi 60 FPS Tanpa Glitch:**
   - **Mode Mobile / Portrait:** `aspect-[3/4]` (rasio 3:4 standar iPad Mini 768 × 1024 px) dengan tata letak simetris 5 kartu sebaris (2 baris x 5 tema), memuat `/demo/[themeId]/thumbnail_mobile.webp`.
   - **Mode Desktop:** `aspect-[16/9]` (rasio 16:9 standar widescreen desktop), memuat `/demo/[themeId]/thumbnail_desktop.webp`.
   - **Dual-Layer Opacity Cross-Fade:** Mengeliminasi lag dan glitch lompatan baris flexbox 3-step (`transition-all` kalkulasi geometri frame-by-frame dihapus). Kedua gambar thumbnail tetap terpasang di DOM dan bertransisi menggunakan GPU compositor thread (`transition duration-300 ease-in-out` pada `opacity`), menghasilkan transisi instan dan silky-smooth 60 FPS.
   - Auto-fallback cerdas ke `cover.webp` jika file thumbnail khusus belum tersedia.
3. **Form Upload Mandiri di Demo Studio:**
   - Panel admin Demo Studio menyediakan 2 slot baru (`thumbnail_mobile` dan `thumbnail_desktop`) dengan catatan panduan ukuran pixel (iPad Mini 768×1024 px dan Desktop 1280×720 px) serta instruksi langkah 1-klik capture di Chrome DevTools.
4. **Purifikasi Tipografi Minimalis & Eliminasi Total Simbol Panah AI / Emoji:**
   - Seluruh tombol aksi pada engine undangan (`lib/themeEngine.ts`, `lib/demoRegistry.ts`), template undangan, katalog showroom `/demo`, serta tabel portal admin telah dibersihkan secara menyeluruh dari simbol panah diagonal AI (`↗`) dan emoji default OS. Seluruh tombol (`BUKA GOOGLE MAPS`, `INSTAGRAM LIVE`, `YOUTUBE LIVE`, `ZOOM MEETING`, `BUKA FILTER INSTAGRAM`, `BUKA GALERI MOMEN LENGKAP`) kini mengadopsi estetika tipografi clean dan elegan.
5. **Dynamic Showroom Asset Delivery & RFC 9111 ETag Revalidation:**
   - Route handler `app/demo/[theme]/[file]/route.ts` menyediakan delivery dinamis langsung dari disk VPS untuk file baru yang diunggah melalui Demo Studio (seperti `thumbnail_mobile.webp`, `thumbnail_desktop.webp`, dan lagu/video baru).
   - Memastikan seluruh aset baru langsung aktif di browser tanpa menunggu proses build ulang Next.js, dilengkapi Smart ETag Cache (`304 Not Modified`), proteksi `no-store` pada respon 404 untuk mencegah penguncian status 404 oleh CDN Cloudflare.
   - **Modern ETag Revalidation & Edge CDN Acceleration:** Mengadopsi header `Cache-Control: public, max-age=0, s-maxage=604800, must-revalidate`. Browser klien selalu memvalidasi kesegaran file via ETag ringan (0 KB transfer jika tidak ada perubahan), sedangkan Cloudflare menyimpan aset di 300+ edge server selama 7 hari. Pembaruan file di Demo Studio atau pemanggilan Purge API Cloudflare langsung memperbarui tampilan di seluruh browser pengunjung seketika tanpa memerlukan buntut versi `?v=`.
   - **Zero-404 Server Verification di `/api/public/themes`:** Memeriksa ketersediaan thumbnail fisik di VPS sebelum mengirimkan URL, langsung mengalihkan ke `cover.webp` jika belum ada sehingga kartu katalog bebas dari siklus 404 ganda. Frame wadah kartu diperbarui ke `bg-stone-100` untuk transisi loading yang lembut tanpa blank hitam.
6. **Proteksi Anti-Download, Fluid Layout & Clean Lightbox Navigation Galeri Kenangan (`/memories`):**
   - Galeri kenangan tamu diproteksi secara menyeluruh dari unduhan tidak sah melalui pelarangan menu klik kanan (`onContextMenu` preventDefault), pencegahan touch-callout pada mobile (`-webkit-touch-callout: none`), larangan dragging gambar (`draggable={false}`), serta pointer containment pada preview lightbox modal.
   - **Fluid Full-Width Layout:** Container galeri menggunakan `w-full max-w-[1920px] mx-auto` dengan kolom responsif (`columns-2` hingga `2xl:columns-7`) yang responsif di seluruh ukuran layar dari mobile hingga desktop.
   - **Clean Lightbox Navigation:** Bebas dari ikon/tombol panah next-prev mengambang yang menutupi foto. Pengguna desktop dapat menekan tombol panah keyboard (`ArrowRight`/`ArrowLeft`/`Escape`), sedangkan pengguna mobile menggeser layar (*touch swipe gesture*). Dilengkapi indikator nomor foto yang elegan dan pembaruan real-time via `sseEmitter.emit("new_memory", memory)`.
7. **Fitur Hapus Foto Bersih & Unlink Fisik di Demo Studio:**
   - Menyediakan tombol *Hapus* dan *Pulihkan* pada seluruh slot aset foto Demo Studio (sampul, background, foto mempelai, 8 galeri showroom, dan 4 kenangan tamu).
   - Saat disimpan, backend memanggil `DELETE /api/admin/themes/[id]/demo-asset?slot=[slot]`, menghapus file unggahan di `public/uploads/demo/[themeId]/` untuk seluruh variasi ekstensi (foto bawaan tema tidak dihapus), mengosongkan data di database, dan mengompilasi ulang file statis tanpa foto tersebut (menghasilkan fallback kanvas transparan).
8. **Isolasi Transaksi & Order-Level Payment Method Lock di `/checkout`:**
   - Menyelesaikan celah saat admin beralih dari mode Transfer Manual ke Gateway. Halaman `/checkout` mengunci tampilan berdasarkan status pesanan: order yang berstatus `MANUAL_TRANSFER` atau telah memiliki `proofImageUrl` tetap mengunci tampilan pada alur transfer manual dan kotak verifikasi struk, tanpa tertutup oleh tombol QRIS gateway.
9. **Theme-Specific Blueprint Architecture & Kamus Narasi Bawaan per Tema:**
   - Menggantikan teks generic hardcoded dengan registri cetak biru khusus tema (`lib/themeDefaults.ts`) yang mencakup 15 tema tradisional, modern editorial, dan minimalist.
   - Dilengkapi tab ke-4 di Demo Studio (*"Teks Seksi & Narasi Bawaan"*) sehingga teks bawaan per tema dapat diedit langsung di panel Admin dan diwariskan secara cerdas (*smart inheritance*) ke formulir undangan klien di dashboard.
10. **Theme Freedom Architecture & Conditional Blocks (`{{#if}}`):**
   - **Independensi Markup:** Tema master tidak lagi dipaksa menggunakan template seksi seragam yang dicetak mati oleh Engine. Tema dapat merancang sendiri layout HTML-nya di dalam file template master (`themes/**/*.html`).
   - **Blok Kondisional:** Didukung blok `{{#if <fitur>}} ... {{/if}}` di `lib/renderTemplate.ts`. Jika klien mematikan seksi di dashboard, seluruh tag HTML seksi lenyap bersih dari halaman (*zero ghost elements*).
   - **Pilot Candani & Starter Blueprint:** Diterapkan langsung pada seksi Kisah Cinta (*Love Story*) Candani dengan estetika floral terakota anggun (`.candani-story-flow`), dan didokumentasikan di `themes/_blueprints/wedding/starter-blueprint.html` serta `public/downloads/starter-blueprint.html` sebagai standar emas pembuatan tema master baru.
11. **Ekosistem Demo Publik Mandiri Fitur Hari-H (Day-of-Event Tech Demo):**
   - **Dual-Tab Hub di `/demo`:** Navigasi tab utama *"Koleksi Desain Tema"* (15 tema fisik) dan *"Sistem & Fitur Acara"* (3 modul teknologi operasional Hari-H).
   - **Demo Sistem Resepsionis & QR Scanner (`/demo/receptionist`):** Arsitektur *zero-database in-memory client demo*. Dilengkapi generator tiket QR kustom (Nama, Kategori VIP/Keluarga/Reguler, Pax, Nomor Meja), unduh QR PNG, modal preview layar HP untuk scan kamera, live camera scanner via `html5-qrcode`, audio beep chime, proteksi anti-double scan, daftar kehadiran tamu real-time, dan simulasi kunci layar PIN panitia (`1234`).
   - **Demo Guest Moment Camera (`/demo/sharemoment`):** Kamera disposable retro berlayar pembuka editorial (*Editorial Showcase*), 5 filter analog branded (Aura '90s, Heritage Romance, dll.), Web Audio shutter sound, cap tanggal oranye LED, dan penyimpanan lokal `sessionStorage` (`demo_guest_moments`).
   - **Demo Galeri Kenangan Tamu (`/demo/memories`):** Feed foto kenangan tamu berformat **Roll Stack (1 Card / Tamu)** berlapis fisik dengan badge jumlah foto, filter tab (Semua, Siang, Malam, Favorit), Touch-Swipe & Keyboard Multi-Foto Modal Lightbox, tombol mengambang Buka Kamera, dan simulasi unduh ZIP resolusi asli.
   - **Arsitektur Zero-Setup Unified Sandbox:** Seluruh tema demo (`/demo/[theme]`) otomatis mengarahkan tombol "Bagikan Foto Momen" dan "Buka Galeri Momen Lengkap" ke `/demo/sharemoment` dan `/demo/memories`. Form RSVP demo pada seluruh tema didukung respon simulasi instan (`POST /api/public/rsvp`) tanpa error 404.
12. **Universal Vertical Glowing Luxury Timeline Standard (Love Story / Our Journey):**
    - Menstandarisasikan tampilan seksi Kisah Cinta di seluruh 19 tema master (Valente, Kalandra, Aurelia, Artisan, Papercut, Ameera, Mayang, Candani, Lagaligo, Toraja, Bugis, Makassar, dll.) dan Engine bawaan (`lib/themeEngine.ts` & `lib/demoRegistry.ts`).
    - Mengeliminasi total wadah kaku `.journey-card` dan 2 foto bujur sangkar `.journey-previews` yang mempersempit ruang visual.
    - Mengimplementasikan sumbu rel vertikal bergradien pendar emas (`::before` dengan `linear-gradient`) dan titik node simpul emas bercahaya (`.story-chapter-block::before` dengan pendaran halo `box-shadow`) yang mengalir harmonis dengan palet dinamis masing-masing tema via rantai token anti-hardcode `--timeline-gold`.

---

## 17. Modul Eksekutif Kas & Hasil Bisnis Terpadu (`/admin?tab=finance`)
1. **Prinsip Single-Page Unified Cashflow & Anti-Birokrasi:**
   - Menghapus tab bertingkat yang membingungkan. Seluruh data kas terintegrasi langsung dalam 1 halaman kas terpadu (`AdminCashflowTab`).
   - Berfokus murni pada esensi hasil bisnis: **Uang Masuk, Uang Keluar, dan Sisa Kas Riil (Laba Bersih)**.
   - Mengeliminasi total emoji OS bawaan (digantikan oleh vektor SVG murni dan indikator titik 1.5px).
2. **Arsitektur Aliran Kas Pemasukan 100% Otomatis (Zero-Duplication):**
   - Gross Revenue diperoleh secara deterministik dan otomatis dari tabel `Order` berstatus `PAID`.
   - Admin dilarang menginput omzet order secara manual untuk menjaga keaslian mutasi kas dan mencegah selisih/ghost revenue.
3. **Pita 3 Metrik Realitas Kas (The Rule of 3 Metrics):**
   - **Total Uang Masuk:** Akumulasi pendapatan order paket undangan lunas pada tahun terpilih.
   - **Total Uang Keluar:** Akumulasi beban server, iklan, lisensi, dan belanja operasional.
   - **Sisa Kas Usaha (Hasil Bersih):** Surplus kas berjalan beserta margin profitabilitas (%).
4. **Grafik Batang Bulanan Bersih (Januari s.d. Desember):**
   - 1 Grafik batang SVG responsif dan ringan yang menyandingkan Uang Masuk (Emerald) dan Uang Keluar (Rose) per bulan.
   - Tooltip hover interaktif yang menampilkan detail nominal masuk, keluar, dan sisa kas per bulan tanpa beban kalkulasi kurva yang berat.
5. **Buku Kas Pengeluaran (Expense Ledger) & Unggah Struk:**
   - Pencatatan mutasi kas keluar dengan kategori, sumber dana (BCA, Mandiri, Transfer, QRIS, Kas Tunai), nomor referensi, catatan memo, dan upload struk fisik (JPG, PNG, WebP, PDF) tersimpan di `/uploads/finance/receipts/`.
   - Fitur pencarian instan, filter kategori/sumber dana, pagination bersih, dan ekspor streaming CSV.
   - Aksi hapus mutasi terlindungi oleh konfirmasi inline 2-step aman tanpa dialog popup peramban (`window.confirm`).
6. **Eliminasi Sub-Tab Pajak Formalitas & Penguncian Tutup Buku:**
   - Menghapus sub-tab tutup buku kaku (`financial_closings`) dan rekapitulasi NTPN pajak formalitas agar operasional pencatatan nota operasional tim tetap lincah, fleksibel, dan tidak menyulitkan pencatatan di kemudian hari.

---

## 18. Arsitektur Desain Antarmuka Dasbor Klien: Eliminasi Card Fatigue, Borderless Glowing Beam Tabs & Sliding Magnetic Pill Switcher

1. **Eliminasi Card Fatigue (Container-itis):**
   - Menghapus kontainer kartu putih berlapis (`bg-white rounded-2xl border shadow-xs`) yang sebelumnya mengungkung filter tab di halaman RSVP (`/dashboard/rsvp`) dan Buku Tamu (`/dashboard/guests`).
   - Memberikan ritme vertikal yang lebih lega, menghemat 60–80px ruang layar, dan menyatukan elemen kontrol filter langsung dengan garis hairline pembatas tabel.
2. **Tab Navigasi Borderless Glowing Beam:**
   - Diterapkan pada filter status RSVP (`Semua`, `Hadir`, `Tidak Hadir`, `Ragu-ragu`) dan filter pengiriman Buku Tamu (`Semua Tamu`, `Sudah Terkirim`, `Belum Dikirim`).
   - Ditenagai pengukuran DOM reaktif (`useRef` + `offsetLeft` / `offsetWidth`) dan batang pendar emas 2.5px (`bg-gradient-to-r from-amber-700 via-amber-500 to-amber-600`) dengan pendaran amber halus (`shadow-[0_1px_8px_rgba(217,119,6,0.6)]`) serta transisi native hardware-accelerated 60 FPS `cubic-bezier(0.16,1,0.3,1)`.
3. **Sliding Magnetic Pill Dual Switcher:**
   - Diterapkan pada peralihan mode Studio Undangan (`/dashboard/invitation/[id]`): `Form Data` vs `Live Editor` dan kontrol preview perangkat (`Mobile` vs `Layar Penuh`).
   - Track inset abu-abu lembut (`bg-stone-100/90`) dengan sliding thumb fisik di balik tombol yang meluncur dinamis:
     - Lebar 50% di mobile dan 125px ramping di desktop.
     - Perubahan warna kontekstual (`bg-stone-900` pada Form Data vs `bg-amber-800` pada Live Editor).
     - Menghadirkan umpan balik taktil modern setara standar industri tanpa library eksternal berlebih.
4. **Direct Action Chips Terpadu (Anti-Card Clutter):**
   - Notifikasi foto yang belum lengkap diintegrasikan langsung ke dalam kartu switcher ini sebagai action chips ringkas (`⚠️ Perlu: [ + Sampul ] [ + Foto Mempelai ]`), mengeliminasi kartu bertingkat dan menghemat ruang vertikal secara signifikan.

---

## 19. Homepage Hero Showcase & Standarisasi Aset Visual WebP (< 200 KB)
1. **Penyelarasan Tiga Mockup Ponsel & Eliminasi Total CSS Overlay (Zero-CSS-Text Card):**
   - Ketiga mockup ponsel hero (Kiri, Tengah, Kanan) diselaraskan menjadi *full-bleed screenshot* murni berlayar penuh (`object-fit: cover; object-position: center top;`).
   - Menghapus total kontainer kubah kaku (`.hero-inv-arch-box`), lapisan kartu overlay (`.hero-comp-card`), scrim gelap, serta tombol dan teks HTML duplikat ("Danang & Prameswari", "Buka Undangan").
   - **Dekopling Netral Penamaan Mockup:** Aset gambar mockup hero didekopel sepenuhnya dari keterikatan nama tema master menjadi penamaan generik `hero_mockup_1.webp` (Ponsel Kiri), `hero_mockup_2.webp` (Ponsel Tengah), dan `hero_mockup_3.webp` (Ponsel Kanan). Pengguna bebas mengganti screenshot asli tanpa ada intervensi elemen CSS di atasnya.
   - Tetap mempertahankan bezel titanium mewah, Dynamic Island melayang di posisi atas (`z-index: 8`), serta lapisan kaca pantulan specular glare (`z-index: 3`).
2. **Standarisasi Bobot Aset WebP (< 200 KB) & Algoritma Penajaman (*Sharpening*):**
   - Seluruh aset visual beresolusi tinggi dioptimasi ke format WebP dengan batas dimensi Retina 2048px dan unsharp mask sharpening (`sharp.sharpen()`) untuk menjaga kejernihan mikro-kontras foto mempelai dan ornamen tema.
   - Bobot gambar ditekan 100% di bawah 200 KB guna menjamin Largest Contentful Paint (LCP) Google Core Web Vitals < 2.5 detik pada jaringan seluler 4G/5G serta mencegah crash memori pada browser iOS Safari.
3. **Rasio Presisi Showcase & Penyelarasan Demo Studio:**
   - **Mockup Showcase Mobile (HP):** Standar rasio **1 : 2** (ukuran pas: **400 × 800 px** / **800 × 1600 px**).
   - **Mockup Showcase Desktop (Laptop):** Standar rasio **16 : 10** (ukuran pas: **1280 × 800 px** / **2560 × 1600 px**).
   - Seluruh teks panduan formulir Demo Studio disederhanakan secara to-the-point tanpa referensi rancu ke iPad Mini, langsung menyajikan ukuran pas dan rasio yang dibutuhkan administrator.
4. **Device Pair Mockup Showcase & Resolusi Ganda Thumbnail (Mobile & Desktop):**
   - Mengintegrasikan sistem showcase ganda presisi (*Device Pair Mockup*: `stp-tablet-screen` 16:10 di belakang dan `stp-phone` 1:2 di depan) pada kartu tema di `/admin?tab=themes`, `/dashboard/setup`, dan `/dashboard/invitation/[id]`. Bilah alamat bingkai tablet menampilkan `{getApexRootDomain()}/{id tema}` (produksi `luxvite.id`, dev `localhost:PORT`), bukan teks domain tetap.
   - Mengusung hirarki visual profesional: (1) Pratinjau Visual Ganda Responsive + status aktif toggle + kategori tier, (2) Nama Tema, slug, deskripsi, dan (3) Tombol aksi (`Preview`, `Studio`, `Edit`, `Delete`).
   - Frame ponsel secara eksklusif memuat `thumbnailMobile` (`thumbnail_mobile.webp` 400×800 px, rasio 1:2), sedangkan area layar tablet memuat `thumbnailDesktop` (`thumbnail_desktop.webp` 1280×800 px, rasio 16:10). Seluruh 40 tema di disk memiliki kedua aset fisik ini secara utuh dan diverifikasi via `npm run audit:integrity` tanpa manipulasi fallback atau bypass `onError`.
   - Slot `LANDING_COVER_DESKTOP` (`cover_desktop.webp`) dipisahkan secara tegas dan hanya digunakan untuk layar pembuka undangan fisik PC/Laptop pada tema adat tertentu, bukan kartu mockup katalog. Layar tablet mengunci rasio 16:10 secara mandiri sehingga terbebas dari crop bilah atas.

---

## 20. Sistem Status Layanan & Pembatasan Registrasi / Order Dinamis (Service Availability)

1. **Empat Mode Operasional Platform:**
   - `OPEN` (Layanan Normal): Semua pendaftaran klien baru dan order paket aktif penuh.
   - `CLOSED_ORDER` (Tutup Order / Kuota Penuh): Pendaftaran akun baru ditutup sementara waktu. Klien terdaftar tetap bebas login & mengelola undangannya.
   - `MAINTENANCE` (Pemeliharaan Sistem): Pendaftaran akun baru dan pembuatan transaksi ditangguhkan sementara selama pemeliharaan teknis.
   - `COMING_SOON` (Segera Hadir): Mode pre-launch untuk persiapan peluncuran atau rilis versi berikutnya.
2. **Pengaturan Dinamis di Panel Admin (`/admin?tab=settings&sub=platform`):**
   - Mengontrol kunci `service_status_mode`, `service_status_title`, `service_status_message`, `service_status_reopen_date`, dan `service_status_contact_wa`.
   - Dilengkapi kartu Live Preview instan untuk mensimulasikan tampilan banner bagi pengunjung sebelum disimpan.
3. **Pemisahan Klien Baru vs Klien Lama (Zero Locked-Out Invariant):**
   - Klien yang telah memiliki akun di database tetap dapat masuk via Email + Kata Sandi kapan saja dan tidak terblokir.
   - Calon klien baru yang belum terdaftar di database akan ditolak secara ramah pada alur registrasi OTP (`/api/auth/otp/request` & `/api/auth/register`) dengan banner informasi yang jelas.
4. **Proteksi Backend Anti-Bypass (`/api/orders/create`):**
   - Endpoint order memvalidasi `getServiceAvailability()`. Jika ketersediaan bernilai `false`, permintaan dibatalkan dengan HTTP `403 Forbidden` dan respon JSON kustom.
5. **Invarian Isolasi Tamu & Admin:**
   - Undangan pernikahan publik (`/[slug]`), buku tamu, upload kenangan candid (`/memories`), dan meja resepsionis (`/receptionist`) 100% tetap beroperasi normal tanpa terpengaruh oleh penutupan order.
   - Portal login admin (`/admin/login`) dan panel kontrol admin 100% tetap aktif.

---

## 21. Sistem Pemasaran Terpadu: Kupon Promo & Mitra Afiliasi (Referral Engine)

1. **Struktur Master Pemasaran di Panel Admin (`/admin?tab=marketing`):**
   - **Kupon Promo Mandiri & Event:** Pembuatan kode promo dengan persentase (%) atau potongan nominal tetap (Rp), batas kuota pemakaian, minimum transaksi, dan masa berlaku.
   - **Mitra Afiliasi (Referral Partner):** Pendaftaran mitra tanpa portal publik luar. Komisi mitra dapat diset berbasis persentase transaksi atau nominal per transaksi, lengkap dengan rekening bank pencairan.
   - **Log Transaksi & Riwayat Komisi:** Memantau setiap transaksi yang menggunakan kode kupon atau referral mitra secara terperinci.
   - **Pencairan Komisi Atomik ke Buku Kas:** Tombol *Pencairan Komisi* memproses payout langsung dalam transaksi database: menandai komisi menjadi `PAID`, mengkredit saldo mitra, dan secara otomatis mencatat pengeluaran di tabel `expenses` dengan kategori `MARKETING` sehingga pembukuan laba rugi di tab Finance selalu presisi.

2. **Arsitektur Pemisahan Kasir (`/checkout`) vs Pembayaran Mandiri (`/payment`):**
   - Kasir `/checkout` menangani validasi nomor kontak WhatsApp, preview paket, dan validasi kupon promo dengan mekanisme lock kuota `PromoHold` selama 15 menit menggunakan `SELECT ... FOR UPDATE` (mencegah eksploitasi saat kuota tinggal 1).
   - Setelah tagihan dikonfirmasi, pembeli diarahkan ke `/payment?order=ID`.
   - `/payment` menyajikan antarmuka pembayaran murni (QRIS dengan SSE realtime listening dan transfer bank manual). Jika sesi QRIS 15 menit habis, pembeli dapat memperbarui QRIS seketika melalui tombol regenerasi tanpa kehilangan diskon promo yang sudah dikunci pada pesanan 24 jam.

---

## 22. Purifikasi Sistem, Eliminasi Stale Logic & Dynamic Background Token (September 2026)

1. **Standar Palet Warna Mandiri Tema (Theme-Locked Standalone Palette):**
   - Seluruh template tema master mengunci nilai warna dan latar belakangnya secara mandiri pada `:root` CSS masing-masing template, menjamin keutuhan dan ciri khas estetika tema tanpa risiko distorsi injeksi token eksternal.

2. **Daur Ulang Subdomain Selaras (Subdomain Recycling Invariant):**
   - Jalur pembaruan subdomain di Studio Editor (`app/api/client/invitations/[id]/route.ts`) kini 100% selaras dengan endpoint validasi `subdomain/check` dan pembuatan awal `invitations/create`. Jika masa aktif acara pemilik subdomain lama telah lewat 7 hari (`isSubdomainExpired(..., 7)`), subdomain lama secara otomatis di-recycle (`subdomain: null`) sehingga klien baru dapat menyimpannya tanpa tabrakan validasi.

3. **Pembersihan Berkas Usang & Query Redundan:**
   - Menghapus 2 file CSS usang/mati (`app/landing.scoped.css` dan `public/css/landing.css`, total ~195 KB).
   - Menghapus folder kosong `components/ui/`.
   - Mengganti pemanggilan `prisma.wish` yang mati pada endpoint `/api/client/rsvps` dan `/api/admin/overview` dengan relasi aktif `rsvps.message`. Kolom orphan `guest.videoWishUrl` dan `guest.videoRecordedAt` telah dihapus permanen dari skema dan database.
   - Memutakhirkan default `themeId` Prisma model `Invitation` menjadi `"kalandra"`.

4. **Standarisasi Ergonomi Antarmuka Mobile Halaman Publik:**
   - Katalog Tema (`/demo`): Mengganti sistem pill `flex-wrap` anjlok 3+1 menjadi *Horizontal Touch Rail* satu baris mulus (`overflow-x-auto scrollbar-none flex-nowrap`). Menerapkan *Responsive Header Triage* dengan proteksi `whitespace-nowrap` pada tombol *"Pilih Paket"* dan menyembunyikan subtitle panjang di mobile untuk mengeliminasi tombol gepeng 3 baris.
   - Portofolio (`/portfolio`): Mengonversi filter kategori ke horizontal rail swipeable dan menstandarisasi tombol CTA *"Buat Undangan"*.
   - Kasir & Pembayaran (`/checkout` & `/payment`): Normalisasi padding kartu mobile ke `p-4 sm:p-6 rounded-2xl sm:rounded-3xl`, input WhatsApp minimum 44px, QRIS adaptive sizing `w-44 h-44 sm:w-56 sm:h-56` di atas lipatan layar (*above the fold*), dan navigasi bawah mobile yang ergonomis.
   - Pilihan Paket (`/packages`): Penyesuaian padding kartu menjadi `p-5 sm:p-8` sehingga seluruh rincian fitur dan harga terbaca leluasa di layar 360px – 390px.

5. **Studio Mandiri Dual-Device Showcase & Dedicated Guide (`/how-it-works`):**
   - **Showcase Simulasi Realistis 5 Tab Mandiri (`HowItWorksInteractive.tsx`):** Menampilkan perbandingan sinkron dan simulator dasbor klien 5 tab interaktif berbasis tema Nusantara (Dillalucky, Candani, Badrika) dan palet Royal Gold/Emerald Green, dilengkapi autonomous loop fake cursor.
   - **Audit Data & Pre-Publish Launchpad (Tab 4):** Meniru persis arsitektur `app/(client)/dashboard/settings/page.tsx` dengan Hero Launchpad dan Jendela Sliding Ticker 3 Baris (`mask-image` linier) yang memverifikasi 10 komponen kesiapan data sekuensial sebelum status publikasi resmi mengudara (`PUBLISHED`).
   - **Konsistensi Penamaan File Bahasa Inggris:** Seluruh modul kode dan rute terstandarisasi penuh dalam Bahasa Inggris (`app/how-it-works/page.tsx`, `app/how-it-works/HowItWorksInteractive.tsx`), serta terdaftar dalam `PLATFORM_EXCLUSIONS` pada `middleware.ts`.

---

## 18. Arsitektur Sesi Acara Utama (Primary Event Anchor), Kuncian Pasca Publikasi, & All-Access Themes

1. **Sesi Acara Utama Tunggal (`isPrimary: true`):**
   - Setiap undangan memiliki tepat 1 sesi acara yang ditetapkan sebagai **Sesi Acara Utama** (misalnya: Akad Nikah atau Resepsi Utama).
   - Ditandai dengan badge `★ Jadwal Terima Tamu` pada Seksi 5 Studio Editor, dengan keterangan bahwa tanggal & jam sesi itu adalah waktu tamu datang; tombol sesi lain berbunyi "Jadikan Jadwal Terima Tamu". Wizard menandai Resepsi untuk pernikahan (sesi adat lain seperti Mappacci atau Mappenre Botting ditambahkan di editor) dan satu-satunya sesi untuk acara lain. Undangan tidak dapat diterbitkan sebelum sesi ini bertanggal (dicek server), dan sesi bertanda utama tanpa tanggal tidak digantikan sesi lain.
   - Sesi utama ini menjadi jangkar tunggal (*single source of truth*) kalkulasi:
     * Masa subdomain (`mainDate + subdomain_grace_days`) dan masa arsip undangan (`mainDate + nas_archive_retention_days`).
     * Batas kedaluwarsa galeri foto kenangan tamu (`mainDate + retention_cleanup_days`, atau `galleryExpiresAt` bila diperpanjang dan lebih lambat dari batas itu).
     * Countdown Timer di cover HTML live (`targetDate = mainDate + startTime`).
     * Header tanggal pernikahan di tema (`weddingDate`).
     * Jadwal Google Calendar pengingat tamu.

2. **Kunci Tanggal & Status Sesi Utama Pasca Publikasi:**
   - Selama berstatus `DRAFT`, pengantin bebas mengatur dan mengubah tanggal acara utama serta memindahkan penanda sesi utama.
   - Setelah undangan diterbitkan (`PUBLISHED`), formulir Studio Editor otomatis dikunci (`isLocked = true`).
   - Input tanggal pada sesi acara utama **dikunci permanen (disabled)** untuk klien non-admin dan tombol *"Jadikan Sesi Utama"* disembunyikan agar patokan tanggal tidak bergeser. Penyesuaian tanggal utama pasca publikasi hanya dapat dilakukan oleh Super Admin melalui Dasbor Admin via endpoint `/api/admin/invitations/[id]/lifecycle` (`UPDATE_EVENT_DATE`).
   - Sesi-sesi acara lainnya (seperti Pengajian, Siraman, Mappacci, Resepsi ke-2) **tetap bebas disesuaikan tanggal dan jamnya kapan saja**.
   - Modul operasional tamu (`/dashboard/guests`, RSVP online, seat VIP) dan kamera momen (`/dashboard/moments`) **tetap terbuka penuh** dan berjalan real-time.

3. **Alur Buka Kunci Darurat (Emergency Unlock 24 Jam):**
   - Admin membuka kunci darurat dari Dasbor Admin (`adminUnlockedUntil` aktif 24 jam).
   - Klien melakukan koreksi data di Studio Editor, lalu menekan **"Perbarui Undangan & Kunci Kembali"** (`DEPLOY_AND_LOCK`).
   - Sistem membake ulang file HTML live CDN dalam 1 kali kompilasi tunggal dan otomatis mereset `adminUnlockedUntil = null`, mengunci kembali studio secara instan.

4. **Pengurutan Kronologis Otomatis:**
   - Rangkaian acara diurutkan secara otomatis berdasarkan kronologi waktu: `Tanggal (Ascending) -> Jam Mulai (Ascending)`.
   - Sesi tambahan yang memiliki tanggal lebih awal (misal H-1) secara otomatis naik ke posisi nomor 1 di atas acara utama tanpa merusak penanda sesi utama.

5. **Penegasan Kebijakan All-Access Themes & Feature-Gating:**
   - Koleksi seluruh 39 tema desain terbuka 100% untuk semua paket (`TIER_1`, `TIER_2`, `TIER_3`).
   - Diferensiasi antar paket murni bertumpu pada **Feature Gating**:
     * TIER_1 (Serenade): Undangan Intim, Musik Autoplay, Galeri Prewedding, RSVP Online, Generator WhatsApp Personal.
     * TIER_2 (Symphony): Fitur Tier 1 + Scanner Resepsionis QR Check-In (`qr_checkin`) + Kamera Momen Tamu / Guest Memories Vault (`guest_memories`).
     * TIER_3 (Eternity): Fitur Tier 2 + Custom Domain Pribadi (`custom_domain`) + Kuota Tamu & Foto Maksimal.

6. **Arsitektur Deduplikasi Dasbor Klien & Pemisahan Modul Hari H:**
   - **Dasbor Utama (`/dashboard`):** Menampilkan metrik eksekutif, status undangan, hitung mundur, dan ringkasan kehadiran (bebas dari kartu operasional teknis tumpang tindih).
   - **Buku Tamu (`/dashboard/guests`):** Menampung Portal Resepsionis Hari H (`/[slug]/receptionist`) untuk scanner tiket QR tamu di meja penerima tamu pintu masuk beserta PIN akses panitia dan tombol salin info WO.
   - **Pusat Komando Dedicated Moments (`/dashboard/moments`):** Pusat operasional kamera virtual lengkap dengan 3D Tri-Device Mockup Showcase (iPhone 16 Pro + Media Fisik Standing Banner & Kartu QR), pemilihan 5 filter film analog kurasi, stempel LED, formulir multi-sesi jadwal & kuota, pengatur roll, studio cetak standing banner akrilik 300 DPI, dan download center ZIP.
   - **Studio Editor (`/dashboard/invitation/[id]` Seksi 14):** Khusus pengaturan estetika tampilan web undangan (*Circle Stories*, *Modern Masonry*, *Clean Minimalist*) dan teks judul tanpa instrumen operasional berat.

---

## 19. Penguatan Hari-H: Proteksi Konkurensi RSVP, Resepsionis Offline-First Idempoten, & Pencegahan Kebocoran Disk VPS

0. **Statistik Kunjungan Undangan (`POST /api/public/visit`, tabel `invitation_visits`):**
   - Runtime undangan terbit mencatat sekali per sesi peramban (token acak di localStorage, tanpa IP); pratinjau iframe, mode edit, showcase, dan demo dilewati; server menolak draf, pemilik undangan, dan admin.
   - Dasbor: kartu WA Terkirim menampilkan "N tamu sudah membuka" dan total kali dibuka; tab Tamu menampilkan tanggal pertama dibuka per tamu (dicocokkan lewat nama di link `?to=`) dan filter "Belum Dibuka" untuk mengingatkan ulang.
1. **Proteksi Konkurensi & Double-Tap RSVP (`/api/public/rsvp`):**
   - **In-Memory Mutex Key-Lock (`withRsvpLock`):** Mengunci antrean secara deterministik per `invitationId:namaTamu` untuk mencegah eksekusi ganda saat tombol submit ditekan berulang kali di koneksi lambat.
   - **Transaksi Atomik Database (`prisma.$transaction`):** Menjamin pencarian dan pembuatan data RSVP berlangsung dalam 1 siklus atomik terisolasi, mengeliminasi duplikasi data dan race condition.
   - **Kalkulasi Pax Katering Cerdas:** Kuota kehadiran dibatasi sesuai alokasi `guestQuota` pengantin untuk tamu terdaftar, maksimal 2 orang untuk tamu umum, dan dinormalkan ke 0 pax bagi tamu yang berhalangan hadir.
   - **Kepemilikan RSVP:** token acak per RSVP disimpan sebagai hash (`rsvps.editTokenHash`) dan dipegang peramban pengirim lewat cookie `httpOnly`. Pembaruan dengan nama yang sama dari perangkat lain ditolak HTTP 409 dan jawaban asli tidak berubah. Tamu yang berganti perangkat perlu meminta pengantin; pengantin yang menghapus RSVP lewat basis data membuka kembali nama itu.

2. **Idempotensi Antrean Sinkronisasi Offline Resepsionis (`/api/receptionist/scan`):**
   - **Offline-First Resilience:** Menangani skenario meja resepsionis tanpa internet yang menampung antrean tamu di `localStorage.offlineQueue`.
   - **Idempotent Queue Flushing:** Ketika koneksi kembali dan antrean disinkronkan ke server dengan `isCheckIn: true`, tamu yang sudah terverifikasi hadir di server langsung direspons `success: true` dengan penanda `alreadyRedeemed: true`. Ini mencegah error 400 atau antrean macet (*queue deadlock*), sekaligus memberikan notifikasi akurat pada layar petugas.

3. **Mitigasi Kebocoran Disk VPS pada Siklus Cron Cleanup (`/api/cron/cleanup`):**
   - Pada masa retensi selesai (H+14 pasca acara utama) saat undangan dialihkan ke status `ARCHIVED`, cron job secara otomatis membuang HTML terbitan canonical (`deletePublishedHtml`) dan membersihkan draft lokal di `data/drafts/<id>.html`.

4. **Integrasi Add-On Top-Up Kuota Momen Tamu (`MEMORIES_TOPUP`):**
   - Mendukung pembelian tambahan kuota roll foto tamu via kasir mandiri (`/checkout`).
   - Akumulasi instan ke plafon acara (`totalEventQuota`) di endpoint `/api/public/memories/upload` yang dieksekusi otomatis pasca pembayaran oleh helper `applyMemoriesTopup`.

5. **Purifikasi Skema Murni & Master Seed Terpadu (`prisma/seed.ts`):**
   - Menghapus model mati `Wish` dan tabel `wishes` dari skema.
   - Menstandarkan tabel `guests` ke kolom `phone` murni dan enum `WaStatus` (`PENDING`, `SENT`).
   - Menanamkan seluruh 126 parameter platform (nama paket dinamis `Serenade`, `Symphony`, `Eternity`) dan 1 preset musik bawaan ke dalam seed otomatis terpadu; akun Super Admin dibuat dari `SEED_ADMIN_EMAIL`, dan tema dikelola `npm run themes:sync` (seed tidak menyentuh tabel `themes`) dengan proteksi non-destruktif (klausul `update` pada `AdminSetting` hanya memperbarui label metadata dan tidak pernah menimpa nilai `value` produksi).
6. **Resolusi Domain Kanonikal Subdomain & Slug (`app/(public)/s/` & `[slug]`):**
   - Menjamin bahwa seluruh pengalihan internal untuk subdomain yang belum terisi (`subdomain-available`), kedaluwarsa (`subdomain-expired`), maupun undangan berstatus `ARCHIVED` diarahkan ke URL kanonikal resmi (`NEXT_PUBLIC_APP_URL` / `https://luxvite.id`) tanpa membocorkan binding reverse proxy internal (`localhost:3001`).
7. **Isolasi Subdomain Total (Strict Subdomain Isolation Guard di `middleware.ts`):**
   - Mengalihkan seluruh subdomain sistem (`demo`, `app`, `www`, dll.) serta seluruh rute halaman platform (`/packages`, `/login`, `/dashboard`, `/admin`, dll.) ke domain kanonikal `https://luxvite.id`.
   - Mengisolasi subdomain klien aktif secara murni untuk 5 fungsi acara (undangan, tamu personal, galeri momen, resepsionis QR, upload foto tamu) sehingga mustahil terjadi tabrakan rute (*URL collision*).
   - Tautan galeri dan kamera di HTML terbit berbentuk `/s/<sub>/memories` dan `/s/<sub>/sharemoment` karena file HTML yang sama juga dilayani dari apex. Di host subdomain milik undangan itu sendiri, proxy mengalihkan (307) bentuk tersebut ke `/memories`, `/sharemoment`, `/receptionist`, atau `/galery` di host yang sama sehingga tamu tidak keluar dari subdomain. Bentuk `/s/<subdomain-lain>/...` tetap dialihkan ke apex. Diuji di `__tests__/unit/subdomainProxy.test.ts`.
8. **Sesi dan Kredensial Admin (`auth.ts`, `lib/adminCredentials.ts`, `prisma/seed.ts`):**
   - Sesi admin (JWT 30 hari) membawa klaim `sv` yang dibandingkan dengan `admins.sessionVersion` pada setiap permintaan; versi naik saat password, peran, atau izin akun berubah, sehingga token lama berakhir. JWT yang terbit sebelum kolom ada berakhir sekali.
   - Seed menonaktifkan akun admin yang masih berpassword bawaan lama (`passwordHash = NULL`, sesi dicabut). Atur ulang dengan `npx tsx scripts/set-admin-password.ts <email>`; password acak ditulis ke berkas ber-izin 600 dan tidak dicetak. Diuji di `adminSessionRevocation.test.ts` dan `adminCredentials.test.ts`.

---

## 20. Mitra & Vendor Pernikahan (Wedding Credits): Estetika Bersih Tanpa Card Wrap & Auto-Placement Universal

1. **Arsitektur Tanpa Card Wrap (Clean Floating Presentation):**
   - **Zero Card Wrap:** Logo vendor (berformat PNG transparan/WebP/SVG) dan teks nama vendor melayang bersih langsung di atas kanvas/latar belakang tema undangan tanpa pembungkus kotak, border, atau latar kartu (`background: transparent !important; border: none !important; box-shadow: none !important;`).
   - **Preservasi Warna Asli Brand:** Logo vendor mempertahankan warna asli brand (oranye, emas, biru, dsb) tanpa filter monokrom invert, sehingga identitas visual mitra tampil otentik dan tajam.
   - **Tampilan Fleksibel & Responsif:**
     - Jika ada Logo + Nama: Logo PNG transparan berada di atas dan nama vendor di bawahnya dengan teks halus elegan berpalet tema (`color: var(--accent) !important`).
     - Jika hanya Logo: Logo PNG melayang dengan transisi *hover micro-scale* (1.06x).
     - Jika hanya Nama: Teks nama vendor tampil bersih tanpa kartu pembungkus.
   - **Proteksi Warna Link (:visited Isolation):** Link vendor `<a class="lux-vendor-link">` diproteksi dengan aturan CSS khusus (`color: var(--accent) !important; text-decoration: none !important;`) sehingga tidak terpengaruh warna ungu default peramban (`#551a8b`).
   - **Tautan Cerdas:** Otomatis mengubah input `@username` menjadi `https://instagram.com/username` dan link web dengan `target="_blank"`.
   - **Layout Terpusat Dinamis (Centered Flexbox):** Menggunakan flexbox horizontal terpusat (`display: flex; flex-wrap: wrap; justify-content: center; gap: 2.2rem 2.8rem;`) sehingga baik 1 vendor, 2 vendor, maupun banyak vendor selalu tertata simetris dan rapi di tengah kanvas.

2. **Auto-Placement Universal di Atas Footer (`lib/renderTemplate.ts`):**
   - Engine secara otomatis menyuntikkan section vendor tepat sebelum tag `<footer` di seluruh 15 master tema jika tema tidak mendeklarasikan placeholder manual.
   - Mematuhi **Zero-Gap Policy**: jika `showVendors` nonaktif atau daftarnya kosong, section menghasilkan string kosong `""` tanpa sisa padding atau margin yang merusak tata letak.

3. **Studio Editor Klien (Seksi 16 di `/dashboard/invitation/[id]`):**
   - Ditambahkan sebagai Seksi 16: *"Mitra & Vendor Pernikahan (Wedding Credits)"* di panel editor dashboard.
   - Dilengkapi sakelar toggle `showVendors`, kustomisasi judul section (`customLabels.vendorTitle`, default: "Vendor") dan subtitle ucapan terima kasih (`customLabels.vendorSubtitle`).
   - Manajemen item vendor interaktif dengan format **Compact Single-Row Strip**: baris horizontal ramping (~48-52px) yang menyatukan slot logo mini (64×40px dengan preview langsung, file picker terintegrasi, dan tombol clear), input nama vendor, input tautan/Instagram, serta tombol hapus tanpa card wrap bertingkat (bebas cardception).
   - Terintegrasi penuh dengan sistem *Dirty Tracking* (`isDirty.sec16`) dan auto-save `saveSection("sec16")`.

4. **Theme Demo Studio Admin (Tab ke-5 "Mitra Vendor"):**
   - Integrasi tab ke-5 *"Mitra Vendor"* di modal Demo Studio Admin (`/admin`).
   - Format **Compact Single-Row Strip** konsisten dengan Client Studio: slot logo mini interaktif (unggah berkas via `/api/admin/themes/[id]/demo-asset` atau input URL kustom manual), input nama, tautan akun, dan tombol hapus.
   - Fitur lengkap: toggle visibilitas seksi vendor demo, kustomisasi judul/eyebrow/subtitle seksi, dan tombol cepat *"Muat 4 Logo Dummy Default"* (`/uploads/logo_dummy/logo_1.png` s.d. `logo_4.png`).
   - Kompilasi otomatis file static HTML showroom (`/public/demo/[theme]/index.html`) saat admin menyimpan perubahan.

5. **Harmonisasi Blueprint Master Tema & Eliminasi Wrapper `.reveal` Statis:**
   - Seluruh 16 master template tema dan cetakan draft aktif dibebaskan dari wrapper usang `<div class="reveal">` yang sebelumnya mengunci seksi vendor pada `opacity: 0` di tema bertipe `.reveal-on-scroll` (Candani, Solaria, Lumina, Badrika, Mayang, Chronicle).
   - Inisialisasi IntersectionObserver scroll pada seluruh tema distandarisasi mengamati varian reveal lengkap (`.reveal-on-scroll, .reveal, .reveal-up, .reveal-zoom, .reveal-fade`).
   - `public/css/modules.css` diselaraskan agar mendukung pemicu kelas ganda (`.reveal.active, .reveal.is-visible`).
   - Registry `lib/themeDefaults.ts` diperbarui menyertakan narasi bawaan vendor (`vendorTitle`, `vendorEyebrow`, `vendorSubtitle`) untuk seluruh arketipe tema (Candani, Traditional, Modern, dan Minimalist).

---

## 21. Penguatan Stabilitas DevOps & Ketahanan Server (v5.8.0)

1. **Batas Koneksi PostgreSQL Terukur (`lib/prisma.ts`):**
   - Mendefinisikan batas eksplisit pool `max: 10` per worker Node.js (dapat dikonfigurasi via `DB_POOL_MAX`), `idleTimeoutMillis: 30000`, dan `connectionTimeoutMillis: 5000`.
   - Menjamin pemakaian koneksi PostgreSQL tetap di bawah ambang batas default `max_connections = 100` saat berjalan di PM2 Cluster multi-instance.

2. **Disaster Recovery Mandiri ke Cloudflare R2 (`lib/databaseBackup.ts`):**
   - Setiap pencadangan harian (`pg_dump -F c`) otomatis mengunggah arsip snapshot biner terkompresi ke Cloudflare R2 (`backups/database/snapshot_xxx.sql`).
   - Melenyapkan risiko Single Point of Failure (SPOF) dari penyimpanan backup di harddisk lokal yang sama.

3. **Sinkronisasi Retensi Subdomain Multi-Sesi (`app/(public)/s/[subdomain]/route.ts`):**
   - Memperbarui rute penanganan subdomain tamu agar mengevaluasi tanggal acara mutakhir (`getLatestEventDate`) dan menghormati setting platform `retention_cleanup_days` serta `subdomain_auto_recycle`.

4. **Otomatisasi Pendaftaran Crontab OS & Rotasi Log PM2 (`deploy.sh`):**
   - Menanamkan instalasi dan konfigurasi otomatis `pm2-logrotate` (maksimal 10MB x 7 rotasi terkompresi).
   - Menanamkan pendaftaran otomatis jadwal pemeliharaan `/api/cron/cleanup` (02:00) dan `/api/cron/backup` (03:00) ke dalam crontab Linux host saat deployment, menghilangkan kebutuhan intervensi manual oleh engineer IT. Crontab yang sama menjalankan `scripts/health-watch.sh` tiap menit untuk memulihkan proses aplikasi yang macet (tidak ada respons `/api/health` 3 kali berturut-turut) lewat `pm2 restart luxenary-invite`.

---

## 22. Sinkronisasi Sesi Acara Utama, Kalender & Arsitektur Tema (v5.8.5)

1. **Sinkronisasi Kalender Google & Countdown Timer ke Sesi Utama (`isPrimary: true`):**
   - Seluruh 39 tema master (`aurelia`, `artisan`, `kalandra`, `valente`, `wave`, `papercut`, `ameera`, `chronicle`, `lumina`, `solaria`, `prameswari`, `dillalucky`, `badrika`, `mayang`, `candani`, `lagaligo`, `toraja`, `rantepao`, `makale`, `bugis`, `bone`, `wajo`, `soppeng`, `makassar`, `gowa`, `maros`, `takalar`, `bulukumba`, `verona`, `aeterna`, `burgundy-royale`, `vintage-forest`, `starlit-dreams`, serta varian non-wedding) kini mengonsumsi `{{googleCalendarUrl}}` dan `{{targetDate}}` yang terpusat ke Sesi Acara Utama.
   - Memastikan agenda tamu di Google Calendar dan waktu hitung mundur hari H selalu selaras dengan tanggal acara puncak.
   - Jam agenda kalender mengikuti jam mulai/selesai dan zona WIB/WITA/WIT sesi utama (`buildGoogleCalendarUrl`, `lib/invitationUtils.ts`); sesi tanpa jam menjadi agenda sehari penuh.

2. **Deduplikasi Cerdas Multi-Sesi Acara (`lib/themeEngine.ts`):**
   - Jika semua sesi berada di venue dan tanggal yang sama, kartu lokasi disatukan (`.event-unified-venue-card`).
   - Jika terdapat sesi di hari yang berbeda atau lokasi terpisah, tanggal spesifik sesi (`.ev-session-date`) dicantumkan eksplisit di atas jam acara dan setiap sesi memiliki tombol Google Maps mandiri.

3. **Standarisasi Global Opening Cover Desktop (100vw):**
   - Tema `ameera` dan `chronicle` kini mengadopsi layar sampul pembuka 100% viewport di desktop (`@media (min-width: 900px)`), memanfaatkan foto landscape 16:9 (`landingCoverDesktopUrl`) secara optimal sebelum undangan dibuka.

4. **Evolusi Desain Unik Tema Ameera & Chronicle:**
   - **Ameera:** Bahasa desain Modern Arch / Romantic Silhouette dengan kubah lengkung modern, tombol kapsul, dan timeline Love Story mutiara.
   - **Chronicle:** Bahasa desain Cardless Pure Editorial Timeline dengan rel 1px, diamond node 9px (`rotate(45deg)`), dan pemisah garis putus-putus tipis tanpa kotak latar.

---

## 23. Ekspansi Tema Tradisional Toraja & Smart Mobile Fullscreen (v5.9.0)

1. **Master Tema Tradisional Toraja (`themes/wedding/traditional/toraja.html`):**
   - Tema etnik ke-7 (tema master ke-17) yang mengangkat seni ukir dan filosofi luhur masyarakat Toraja, Sulawesi Selatan.
   - **Ornamen Budaya Otentik Toraja (`public/assets/ornaments/toraja/`):**
      * *Pa'barre Allo:* Ukiran matahari penanda kemuliaan dan sumber kehidupan pada puncak seksi hero dan monogram.
      * *Pa'kadang Pao Seamless:* Border horizontal seamless bermotif kait mangga yang bergerak halus melintasi batas seksi (`border-pa-kadang-pao-seamless.webp`).
      * *Watermark Tongkonan 3D:* Siluet 3D tampak perspektif (`tongkonan-perspektif-3d.webp`) di sudut kiri dan kanan bawah cover dengan efek mirror, serta tampak depan 3D di tengah (`tongkonan-depan-3d.webp`).
      * *Siluet Skyline Atap Home:* Siluet atap tampak perspektif ganda (`atap-tongkonan-perspektif.webp`) di sudut kiri dan kanan (mirror) serta tampak depan (`atap-tongkonan-depan.webp`) di dasar seksi Home.
      * *Rumah Tongkonan 3D Depan:* Ilustrasi 3D frontal otentik (`tongkonan-depan-3d.webp`) pada desktop sidebar hero, puncak seksi home, prasasti petuah doa, dan penutup Kurresumanga'.
      * *Mahkota Atap Tongkonan:* Ornamen atap kayu ukir Toraja 3D (`atap-tongkonan-depan.webp`) di belakang bingkai foto profil mempelai dengan gradasi bayangan dimensional.
      * *Sudut Siku Passura' Toraja:* 4 ornamen sudut siku ukiran emas asli Toraja (`sudut-siku-passura-toraja.webp`) di setiap sudut bingkai foto mempelai pria dan wanita.
      * *Ornamen Spiral Tedong:* Ornamen ukiran spiral emas (`divider-spiral-tedong-toraja.webp`) di dasar lengkungan bingkai foto home.
      * *Watermark Sudut Acanthus Emas 12%:* Watermark ornamen sudut emas (`sudut-flourish-acanthus-toraja.webp`) dengan orientasi 2 sudut diagonal (kiri-atas & kanan-bawah) pada opacity 12% di seluruh kartu utama (`.quote-plaque`, `.event-unified-venue-card`, `.bank-card`, `.access-pass-card`, `.rsvp-form-box`).
    - **Bingkai Foto Home Arch Adaptif:**
      * Menghadirkan bingkai *Arch Frame* kubah melengkung ganda emas Toraja (`width: clamp(190px, 54vw, 230px); height: clamp(250px, 68vw, 295px)`) dengan ornamen spiral tedong di batas bawahnya.
      * *Conditional Fallback Cerdas:* Jika foto home diunggah (`hasCustomHomePhoto`), foto tampil terpusat dengan nama mendatar responsif (`home-names-row`); jika tanpa foto, tampilan otomatis kembali ke ilustrasi Tongkonan megah (110px) dan tipografi bertumpuk tanpa celah kosong.
    - **Canvas Scrim 70% & Kanvas Home Transparan:**
      * Seksi `#home` berlatar transparan murni, mengekspos gambar latar belakang `background.webp` (kain tenun merah-emas & siluet) yang dilapisi canvas scrim 70% seragam untuk kenyamanan kontras teks maksimal.
    - **Tipografi Etnik Berketerbacaan Tinggi:**
      * Judul Utama & Monogram: `Cinzel` (klasik sakral dan megah).
      * Kaligrafi & Aksen: `Great Vibes` (romantis dan anggun).
      * Teks Informasi & UI: `Plus Jakarta Sans` (keterbacaan optimal pada layar ponsel).
    - **Narasi Adat Puitis (Toraja Wedding Lore):**
      * Pepatah adat: *"Misa' kada dipotuo, pantan kada dipomate"* (Bersatu kita teguh, bercerai kita runtuh).
      * Salam penutup: *"Kurresumanga'"* (Terima kasih mendalam atas restu dan kehadiran).
    - **Palet Warna Etnik Mandiri (Theme-Locked Standalone Palette):**
      * `primary`: `#750b0a` (Merah Tua Toraja).
      * `accent`: `#f1d17e` (Kuning Emas Toraja).
      * `bgDark`: `#1a0404` (Obsidian Deep Brown Toraja).
    - **Kepatuhan Blueprint 460px & Standarisasi 9 Slot Media Penuh:**
      * Panel undangan 460px di desktop widescreen dengan sidebar kiri hero jernih (tanpa scrim pekat).
      * 100% menggunakan foto lokal terstandarisasi (`public/demo/toraja/`: `cover.webp`, `cover_desktop.webp` landscape panorama 16:9, `home.webp`, `hero.webp`, `background.webp`, `groom.webp`, `bride.webp`, `footer.webp`, dan `gallery_01.webp` s/d `08`) untuk showroom demo tanpa dependensi Unsplash.

2. **Standarisasi Smart Mobile Fullscreen (`requestSmartFullscreen()`):**
   - Terpasang di 30 dari 39 tema (`themes/**/*.html`) dan `starter-blueprint.html`; pengecualian ada di `docs/SYSTEM_ARCHITECTURE.md` bagian 26.
   - Dipicu otomatis saat tamu mengklik tombol *"Buka Undangan"*.
   - Menerapkan Fullscreen API native dengan fallback `window.scrollTo(0, 1)` untuk menyembunyikan address bar peramban smartphone (Safari iOS & Chrome Mobile) secara elegan tanpa merusak layout.

---

## 24. Ekspansi Master Tema Tradisional Bugis & Makassar (v5.9.1)

1. **Master Tema Tradisional Bugis (`themes/wedding/traditional/bugis.html`):**
   - Tema etnik ke-8 (tema master ke-18) mengangkat keagungan adat bangsawan Bugis Saoraja berbalut Royal Maroon & Gold.
   - **Ornamen Budaya Otentik Bugis:**
      * *Gerbang Walasuji Bambu & Sabbe (Natural Intrinsic Sizing):* Arsitektur gerbang bambu Walasuji (`vapillion-bamboo2.webp`, rasio 1046x1504) dengan kontainer `width: fit-content` yang mengunci foto mempelai tepat di bawah atap (`top: 47.3%`, `left: 17%`, `width: 66%`, `height: 48%`) dan diapit pilar bambu secara presisi tanpa risiko bocor bingkai. Selempang sutra Bugis (`sabbe.webp`) menutup batas bawah secara dinamis.
      * *Mahkota Rumbai Bugis Atas & Border Bawah Fluida:* Rumbai emas adat Bugis Saoraja (`bugis-atas.webp`) pada cover atas (`clamp(54px, 8vw, 75px)`) dan batas bawah emas (`frame-bottom.webp`) dengan skala fluida harmonis (`clamp(58px, 9vw, 88px)`) berbasis arsitektur **Seamless Repeat Tile (`repeat-x`)** anti-crop pada seluruh variasi resolusi (mobile, tablet, desktop).
      * *Penutup Adat Seimbang (Closing Roof Ornament):* Ornamen atap ukiran Walasuji pada footer diturunkan dengan padding aman `clamp(5.2rem, 9vh, 6.5rem)` di bawah rumbai emas dan diskalakan `clamp(140px, 36vw, 190px)` (+45% bobot visual) untuk keanggunan penutup kanvas 100dvh.
      * *Aksen Sudut Bunga Emas:* Ornamen bunga atas WebP transparan presisi flush (`flower-tl.webp` & `flower-tr.webp`).
      * *Tekstur Marun Sakral:* Latar belakang tekstur marun bergradasi halus (`bg-maroon.webp`).
   - **Tipografi Luhur:** Kombinasi `Cinzel` (judul sakral), `Great Vibes` (aksen nama), `Cormorant Garamond` (kutipan doa), dan `Plus Jakarta Sans` (informasi acara).
   - **Narasi Adat Puitis (Bugis Wedding Lore):** Petuah luhur *"Sipakatau, sipakalebbi, sipakainge"* dan ungkapan syukur *"Kurru Sumanga'"*.
   - **Palet Warna Etnik Mandiri (Theme-Locked Standalone Palette):**
     * `primary`: `#5a0b10` (Bugis Royal Maroon).
     * `accent`: `#dfb76c` (Bugis Gold).
     * `bgDark`: `#140204` (Obsidian Maroon).

2. **Master Tema Tradisional Makassar (`themes/wedding/traditional/makassar.html`):**
   - Tema etnik ke-9 (tema master ke-19) mengangkat kebanggaan maritim dan kehormatan luhur Makassar berbalut Royal Navy & Gold.
   - **Ornamen Budaya Otentik Makassar:**
     * *Kapal Phinisi:* Lambang kebanggaan maritim warisan dunia UNESCO (`kapal-phinisi.webp`) pada cover pembuka, seksi hero, dan penutup.
     * *Bingkai Border Makassar:* Ornamen border khas Makassar (`frame-makassar-top.webp`, `frame-makassar-bottom.webp`).
     * *Tekstur Navy Agung:* Latar belakang tekstur navy bergradasi sinematik (`bg-makassar.webp`).
     * *4 Sudut Bunga Emas:* Ornamen bunga sudut WebP transparan presisi (`flower-tl/tr/bl/br.webp`).
     * *Aksen Profil Dua Insan:* Badik pusaka dan daun emas (`badik-merah-sudut.webp`) di sudut kartu mempelai pria (simbol *Siri' na Pacce*), dedaunan & ranting emas anggun (`daun-merah-sudut.webp`) di sudut kartu mempelai wanita, serta pita selendang sutra merah songket emas (`selendang-merah-divider.webp`) sebagai pembatas seksi.
   - **Tipografi Luhur:** Kombinasi `Cinzel`, `Great Vibes`, `Cormorant Garamond`, dan `Plus Jakarta Sans`.
   - **Narasi Adat Puitis (Makassar Wedding Lore):** Filosofi sakral *"Siri' na Pacce"* dan petuah *"Bajiki passiriki, sombere' na malabbiri"*, serta ucapan *"Tarima kasi' lompo"*.
   - **Palet Warna Etnik Mandiri (Theme-Locked Standalone Palette):**
     * `primary`: `#0a192f` (Makassar Royal Navy).
     * `accent`: `#dfb76c` (Makassar Gold).
     * `bgDark`: `#030914` (Obsidian Navy).
   - **Fluid Responsive & Ergonomi Layout:** Seksi `#home` dioptimasi 100vh tanpa elemen terpotong, hitung mundur (*countdown timer*) diposisikan kontekstual pada seksi acara `#events`, serta jarak antar seksi petuah adat (`.sec-quote`) dan profil mempelai (`.sec-couple`) dirapatkan proporsional dengan tipografi dinamis `clamp()` bebas text-wrapping canggung.

## 25. Ekspansi Master Tema Tradisional Toraja Rantepao (v5.9.2)

1. **Master Tema Tradisional Toraja Rantepao (`themes/wedding/traditional/rantepao.html`):**
   - Tema etnik ke-10 (tema master ke-20) mengangkat kemegahan kultural adat Toraja Rantepao berbalut Crimson Marun & Kilau Emas Bambu.
   - **Integrasi 9 Slot Media Lengkap (100% Invarian Media):**
     * `LANDING_COVER`: Cover pop-up smartphone rasio portrait 9:16 (`/demo/rantepao/cover.webp`).
     * `LANDING_COVER_DESKTOP`: Cover desktop widescreen landscape 16:9 fullscreen override (`/demo/rantepao/cover_desktop.webp`).
     * `HOME_PHOTO`: Foto hero pembuka kedua mempelai (`/demo/rantepao/home.webp`).
     * `DESKTOP_SIDEBAR`: Foto latar panggung desktop fixed kiri (`/demo/rantepao/hero.webp`).
     * `GLOBAL_FIXED_BG`: Kanvas latar belakang tetap (`/demo/rantepao/background.webp`).
     * `GROOM_PHOTO` & `BRIDE_PHOTO`: Foto potret individual masing-masing mempelai (`groom.webp` & `bride.webp`).
     * `GALLERY`: Grid galeri foto responsif 8 foto (`gallery_01.webp` .. `gallery_08.webp`) dengan fitur lightbox zoom.
     * `CLOSING_COVER`: Foto penutup seksi outro layar penuh 100vh adaptif (`/demo/rantepao/footer.webp`) dengan class dinamis `.site-footer.has-closing-photo`.
   - **Ornamen Budaya Otentik Toraja Rantepao:**
     * *Ukiran Passura' Toraja:* Ornamen ragam hias khas Toraja (*Pa'barre Allo, Pa'kadang Pao, Pa'tedong*).
     * *Siluet Arsitektur Tongkonan:* Rumah adat Tongkonan dengan atap perahu melengkung yang megah.
     * *Pustaka Ornamen Bersama:* Mengakses pustaka terpusat `public/assets/ornaments/toraja/`.
   - **Tipografi Luhur & Narasi Adat:**
     * Kombinasi font sakral `Cinzel`, `Great Vibes`, `Cormorant Garamond`, dan `Plus Jakarta Sans`.
     * Petuah leluhur *"Misa' kada dipotuo, pantan kada dipomate"* (Bersatu kita teguh, bercerai kita runtuh) dan ucapan syukur *"Kurresumanga'"*.
   - **Palet Warna Etnik Mandiri (Theme-Locked Standalone Palette):**
     * `primary`: `#6b1414` (Toraja Crimson Marun).
     * `accent`: `#d4af37` (Toraja Bambu Gold).
     * `bgDark`: `#1a0404` (Obsidian Marun).

## 26. Ekspansi Master Tema Tradisional Toraja Makale (v5.9.3)

1. **Master Tema Tradisional Toraja Makale (`themes/wedding/traditional/makale.html`):**
   - Tema etnik ke-11 (tema master ke-21) mengangkat keagungan adat Tana Toraja Makale berbalut Royal Earth Crimson & Kilau Emas Tongkonan.
   - **Integrasi 9 Slot Media Lengkap (100% Invarian Media):**
     * `LANDING_COVER`: Cover pop-up smartphone rasio portrait 9:16 (`/demo/makale/cover.webp`).
     * `LANDING_COVER_DESKTOP`: Cover desktop widescreen landscape 16:9 fullscreen override (`/demo/makale/cover_desktop.webp`).
     * `HOME_PHOTO`: Foto hero pembuka kedua mempelai (`/demo/makale/home.webp`).
     * `DESKTOP_SIDEBAR`: Foto latar panggung desktop fixed kiri (`/demo/makale/hero.webp`).
     * `GLOBAL_FIXED_BG`: Kanvas latar belakang tetap (`/demo/makale/background.webp`).
     * `GROOM_PHOTO` & `BRIDE_PHOTO`: Foto potret individual masing-masing mempelai (`groom.webp` & `bride.webp`).
     * `GALLERY`: Grid galeri foto responsif 8 foto (`gallery_01.webp` .. `gallery_08.webp`) dengan fitur lightbox zoom.
     * `CLOSING_COVER`: Foto penutup seksi outro layar penuh 100vh adaptif (`/demo/makale/footer.webp`) dengan class dinamis `.site-footer.has-closing-photo`.
   - **Ornamen Budaya Otentik Tana Toraja Makale:**
     * *Ukiran Passura' Toraja:* Ragam hias ukiran kayu khas Toraja (*Pa'barre Allo, Pa'tedong, Pa'manuk Londong*).
     * *Siluet Arsitektur Buntu Burake & Tongkonan:* Megahnya siluet bukit kars Buntu Burake dan rumah adat Tongkonan.
     * *Pustaka Ornamen Bersama:* Mengakses pustaka terpusat `public/assets/ornaments/toraja/`.
   - **Tipografi Luhur & Narasi Adat:**
     * Kombinasi font sakral `Cinzel`, `Great Vibes`, `Cormorant Garamond`, dan `Plus Jakarta Sans`.
     * Petuah leluhur *"Misa' kada dipotuo, pantan kada dipomate"* dan ucapan syukur *"Kurresumanga'"*.
   - **Palet Warna Etnik Mandiri (Theme-Locked Standalone Palette):**
     * `primary`: `#750b0a` (Toraja Earth Crimson).
     * `accent`: `#f1d17e` (Toraja Tongkonan Gold).
     * `bgDark`: `#1a0404` (Obsidian Marun).

## 27. Spesifikasi Master Tema Daerah Sulawesi Selatan (v5.9.4)

1. **Penyempurnaan Master Base Bugis & Makassar:**
   - Menambahkan bingkai potret pembuka mempelai (*Home Arch Photo Frame*) `{{homePhotoUrl}}` pada seksi `#home` di `bugis.html` dan `makassar.html`.
   - Mengalihkan sumber aset demo ke folder terisolasi resmi `public/demo/bugis/` dan `public/demo/makassar/` dengan 9 slot media lengkap.
   - Mengeliminasi `lux-at-home-zone` agar docking navigasi tetap terlihat stabil saat scroll ke atas dan hanya auto-hide saat mencapai seksi outro terbawah.

2. **Koleksi 7 Master Tema Fisik Daerah Sulawesi Selatan:**
   - **Bugis Bone (`themes/wedding/traditional/bone.html`):** Mengangkat kemegahan bangsawan Kerajaan Bone, Saoraja Lamurukung, dan filosofi Songkok To Bone. Pustaka ornamen bersama: `public/assets/ornaments/bugis/`.
   - **Bugis Wajo (`themes/wedding/traditional/wajo.html`):** Mengangkat keindahan tenun sutera Sengkang, Danau Tempe, dan Saoraja Ranreng Bettempola. Pustaka ornamen bersama: `public/assets/ornaments/bugis/`.
   - **Bugis Soppeng (`themes/wedding/traditional/soppeng.html`):** Mengangkat keanggunan Bumi Latemmamala dan Villa Yuliana. Pustaka ornamen bersama: `public/assets/ornaments/bugis/`.
   - **Makassar Gowa (`themes/wedding/traditional/gowa.html`):** Mengangkat keagungan Kesultanan Gowa, Istana Balla Lompoa Sungguminasa, dan Benteng Somba Opu. Pustaka ornamen bersama: `public/assets/ornaments/bugis/`.
   - **Makassar Maros (`themes/wedding/traditional/maros.html`):** Mengangkat kearifan Butta Salewangang, karst Rammang-Rammang, dan Marusu'. Pustaka ornamen bersama: `public/assets/ornaments/bugis/`.
   - **Makassar Takalar (`themes/wedding/traditional/takalar.html`):** Mengangkat semangat Butta Panrannuangku dan Balla Lompoa Sanrobone. Pustaka ornamen bersama: `public/assets/ornaments/bugis/`.
   - **Makassar Bulukumba (`themes/wedding/traditional/bulukumba.html`):** Mengangkat kemegahan bahtera Phinisi Tanah Beru, filosofi Butta Panrita Lopi, dan tradisi Ammatoa. Pustaka ornamen bersama: `public/assets/ornaments/bugis/`.

3. **Invarian 9 Slot Media & Aset Terisolasi:**
   - Setiap tema memiliki direktori demo terisolasi (`public/demo/{daerah}/`) dan memanfaatkan pustaka ornamen adat bersama (`public/assets/ornaments/bugis/`).
   - Mendukung penuh seluruh 9 slot media (`LANDING_COVER`, `LANDING_COVER_DESKTOP`, `HOME_PHOTO`, `DESKTOP_SIDEBAR`, `GLOBAL_FIXED_BG`, `GROOM_PHOTO`, `BRIDE_PHOTO`, `GALLERY`, `CLOSING_COVER`).

## 28. Spesifikasi Pengujian Kesiapan Industri (v5.9.7)

1. **Master Industrial-Grade QA Harness (`scripts/industrial-qa-suite.ts`):**
   - Menghadirkan engine pengujian terpadu berstandar industri dengan 7 domain pengujian (Keamanan, Transaksi Finansial, Konkurensi Ekstrem, Invarian Penyimpanan, Render Matriks Tema, Indeks Database, dan Fault Tolerance).
   - Dilengkapi benchmark latensi kueri database (p50, p95, p99) serta isolasi sandbox dengan jaminan zero-leak cleanup.
   - Terintegrasi dengan skrip NPM `npm run test:industrial -- --suite=all` untuk otomatisasi pipeline CI/CD dan pre-deployment check.


## 29. Zero-Hardcode CSS Tokenization & Unifikasi Kunci Sesi (v6.0.1)

1. **Tokenisasi Dynamic CSS Token pada 14 Tema Aktif:**
   - Seluruh nilai warna statis (`#ffffff`, `#000000`, `#0c0c0e`, `#101010`, `#161618`) pada 14 berkas tema produksi digantikan token dinamis CSS (`var(--bg-dark)`, `var(--primary)`, `var(--accent)`, `var(--text-main)`, `var(--text-heading)`, `color-mix(in srgb, ...)`).
   - Jaminan: seluruh elemen hover state tombol (CTA, RSVP submit, btn-buka, btn-cal, btn-ig, btn-outline-box) dan background section tunduk pada palet tema yang dipilih klien melalui Admin Studio.
   - Linter `scripts/audit-code-hygiene.ts` memverifikasi 0 violations pada 4 domain kontrak: Token Hex, Integritas Aset, AST CSS, dan Komentar Zombi.

2. **Unifikasi Kunci Enkripsi Sesi (`AUTH_SECRET`):**
   - `NEXTAUTH_SECRET` dihapus dari `.env` dan `.env.example`. NextAuth v5 hanya memerlukan `AUTH_SECRET`.
   - `auth.config.ts` mempertahankan fallback `AUTH_SECRET || NEXTAUTH_SECRET` untuk backward-compatibility.
   - Tidak ada invalidasi sesi: nilai `AUTH_SECRET` tidak berubah, semua token JWT aktif tetap valid.

3. **Perluasan Domain QA LIFE-04 — NAS Archive Vault:**
   - `scripts/industrial-qa-suite.ts` kini mencakup 18 kasus uji (sebelumnya 17) dengan tambahan LIFE-04.
   - LIFE-04 memverifikasi: pembuatan arsip mandiri di NAS, rewriting path aset, validasi metadata di database, dan teardown arsip tanpa kebocoran disk maupun entri database.

## Changelog v6.1.0 — Konsolidasi Admin & Testing Infrastructure

### A. Restrukturisasi Sub-Tab Pengaturan Admin (6 → 5 Tab)
- Tab `Pembayaran` + `Gateway QRIS` **digabung** menjadi satu konteks finansial: **`Keuangan & Gateway`**.
- Tab `Setup & Integrasi` → diubah namanya menjadi **`Integrasi & API`**.
- Tab `Platform & Tampilan` → diubah namanya menjadi **`Operasional`**.
- Navigasi backward-compat: URL lama `?sub=pembayaran`, `?sub=gateway`, `?sub=setup`, `?sub=platform` dinormalisasi otomatis ke ID tab baru via `LEGACY_SUB_MAP` di `useState` initializer tanpa redirect.
- Tooltip hint domain ditambahkan di bawah setiap label tab aktif.

### B. Dashboard Admin — 8 Widget Monitoring Komprehensif
**Row 1 — Finansial & Klien:**
| Widget | Data Utama | Sub-info |
|---|---|---|
| Pendapatan Bersih | Total revenue order PAID | Jumlah transaksi + % konversi |
| Menunggu Pembayaran | Nominal pending | Jumlah invoice aktif |
| Klien Sudah Bayar | Count user terverifikasi PAID | + registrasi baru hari ini |
| Tamu & Interaksi | Total guest count | RSVP + video wish |

**Row 2 — Hari-H & Lifecycle:**
| Widget | Data Utama | Sub-info |
|---|---|---|
| Hari-H Hari Ini | Resepsi berlangsung hari ini | Highlight merah jika > 0 |
| Hari-H Minggu Ini | Resepsi minggu berjalan | + total bulan ini |
| Undangan Lifecycle | Total semua undangan | Live / Draft / Selesai / Arsip |
| Registrasi Klien | Daftar hari ini | Total klien aktif |

API `/api/admin/overview` diperluas dengan 10 stats field baru (in-memory filter hari-H dari `eventData` JSON).

### C. Bug Fix — `hasPlanCapability(null)` (`lib/settings.ts`)
- **Root cause:** `normalizePlanType(null)` fallback ke `TIER_1` → klien tanpa paket mendapat capability `music` / `gallery` secara tidak sah.
- **Fix:** Guard `if (planType == null) return false` di awal fungsi sebelum normalisasi. Aman: `normalizePlanType` tidak diubah (fallback TIER_1 tetap benar untuk konteks string input).

### D. Vitest CI Testing Infrastructure
- **56/56 tests PASS.** Setup: `vitest.config.ts`, `__tests__/setup.ts`, Prisma mock global.
- Unit: `pinEncryption` (AES-256-GCM), `receptionistAuth` (HMAC), `renderTemplate` (XSS escaping), `settings` (capability + null guard + cache invalidation).
- API integration: `invitations` (auth guard + 403 cross-tenant), `orders` (admin isolation + service availability), `rsvp` (demo mode + lifecycle guard).
- CI: `.github/workflows/ci.yml` dengan PostgreSQL 16 service container — dipicu setiap push ke `main`.

---

## 30. Transformasi Multi-EventType & Persona Engine (v6.3.0)

1. **Dukungan 6 Persona Acara Terpadu:**
   - Platform kini mendukung 6 jenis acara: `WEDDING`, `BIRTHDAY`, `KHITAN`, `AQIQAH`, `WISUDA`, dan `GATHERING`.
   - Database dilengkapi enum `EventType`, kolom `eventType` pada tabel `Theme` dan `Invitation`, serta kolom JSONB `participantsJson`.
2. **Koleksi Tema & Blueprint Multi-Event (39/39 Tema Fisik):**
   - 34 tema pernikahan direstrukturisasi ke `themes/wedding/{minimalist,modern,traditional}/`.
   - 2 tema ulang tahun aktif: `themes/birthday/modern/festivo.html` dan `themes/birthday/minimalist/kalandra-birthday.html`.
   - 1 tema khitanan aktif: `themes/khitan/traditional/al-fariz.html`.
   - 1 tema aqiqah aktif: `themes/aqiqah/minimalist/al-khalid.html`.
   - 1 tema wisuda aktif: `themes/wisuda/modern/cendekia.html`.
   - 1 tema gathering aktif: `themes/general/modern/sinergi.html`.
   - Blueprint modular per kategori: `themes/_blueprints/` (`wedding/`, `birthday/`, `khitan/`, `aqiqah/`, `wisuda/`, `general/`).
   - Seluruh 39 tema memiliki cetak biru mandiri (`THEME_BLUEPRINTS` di `lib/themeDefaults.ts`) dan terdaftar di `AdminSetting` (`theme_demo_*`) serta seeder Prisma (`prisma/defaultSettings.ts`).
3. **Zero-Leak Data Composition & Multi-Event Defaults:**
   - Seluruh handler komposer data (`composeBirthdayData`, `composeKhitanData`, `composeAqiqahData`, `composeWisudaData`, `composeGatheringData`) menjamin variabel khusus pengantin dikosongkan secara total untuk acara non-wedding.
   - Pustaka wishes/ucapan tamu demo (`wishesSample`), modal unggah memori di halaman publik, filter Instagram, alamat tanda kasih fisik, serta label seksi profil beradaptasi dinamis tanpa kebocoran istilah pernikahan ("Mempelai", "Kediaman Mempelai", "The Wedding Of", dll.).
   - Rute pembuatan draft klien (`POST /api/client/invitations/create`) menginisialisasi cover badge, label profil, vendor credits, wishes, dan kado secara adaptif dengan prioritas cetak biru tema.
4. **Setup Wizard & Studio Editor Adaptif (Strict Theme Scoping):**
   - Wizard Setup menyediakan Step 0 pemilihan jenis perayaan tanpa emoji sistem (clean modern SVG icons), tab kategori adaptif sesuai gaya desain yang tersedia, serta pembuatan slug kanonikal datar.
   - Studio Editor mengisolasi Seksi Desain Tema secara ketat agar hanya menampilkan tema yang cocok dengan `eventType` aktif (zero cross-event leak). Seksi Profil menyesuaikan persona perayaan dan fitur khusus pernikahan (Love Story) disembunyikan secara dinamis.
   - Penjaga Backend Lapis Ganda (`create` & `update` API routes) menolak secara deterministik percobaan pemasangan tema di luar tipe acara undangan serta menetapkan fallback tema default per event (`DEFAULT_THEME_BY_EVENT`).
5. **Admin Panel Multi-Event:**
   - Tab Projek Undangan dilengkapi filter tabs (`Semua`, `Wedding`, `Birthday`, `Khitan`, `Aqiqah`, `Wisuda`, `Gathering`).
   - Manajemen tema mendukung upload, edit, dan preview tema dengan seleksi `eventType`.
   - Gerbang Integritas Tema (`scripts/audit-theme-integrity.ts`) memvalidasi 100% kelengkapan 39 tema fisik, integritas rute publik, dan validasi aset tanpa bypass.
6. **Universal Section Engine & CDP Thumbnail Suite (v6.3.2):**
   - Registry Showroom (`lib/demoRegistry.ts`) dan Komposer Klien (`lib/themeEngine.ts`) kini 100% sinkron dan lengkap dengan generator seksi interaktif (`countdownHtml`, `eventSectionHtml`, `gallerySectionHtml`, `giftSectionHtml`, `rsvpSectionHtml`, dan `wishesSectionHtml`) untuk seluruh 6 perayaan non-wedding.
   - Kepatuhan total Zero-Hardcode Policy dengan CSS tokens (`var(--primary)`, `var(--card-bg)`, `var(--text-main)`, dll).
   - Thumbnail engine mandiri via Chrome DevTools Protocol (`scripts/generate-all-thumbnails.ts`) menghasilkan pratinjau autentik (Desktop 1280×800 16:10, Mobile 400×800 1:2) berstandar Lanczos3 + WebP Q92 tanpa artefak banding.

---

## 31. Fondasi Skalabilitas Produksi Industri & L1 In-Memory Caching (v6.3.3)

Untuk menjamin keandalan sistem jangka panjang pada beban puncak produksi (*high concurrency wedding broadcast spikes*), platform mengimplementasikan arsitektur berorientasi ketahanan industri:

1. **Bounded In-Memory Caching Engine (`lib/cache.ts`):**
   - Struktur data LRU-bounded map dengan batasan memori ketat (*bounded capacity*) untuk mencegah memory leak pada runtime Node.js.
   - `publishedHtmlCache` (TTL 5 Menit): Menyimpan berkas HTML kanonikal terbitan di memori RAM server. Kunjungan ribuan tamu disajikan dengan latensi ultra-rendah (<0.05ms) tanpa disk I/O berulang. Otomatis disinkronkan saat `buildAndSavePublishedHtml` dan dihapus saat `deletePublishedHtml`.
   - `masterTemplateCache` (TTL 1 Jam): Template master tema di `themes/` dibaca satu kali dari disk di mode produksi untuk mengeliminasi disk I/O. Di mode development, sistem membypass cache dan membaca langsung dari disk secara real-time. Sinkronisasi tema (`/api/admin/themes/sync`) dan kompilasi Demo Studio secara otomatis membersihkan cache via `invalidateMasterTemplateCache()` sebelum kompilasi file statis.
   - `invitationLookupCache` (TTL 60 Detik): Memetakan resolusi `slug` dan `subdomain` ke objek metadata undangan publik. Menghilangkan 99% query Prisma PostgreSQL redundan saat tamu membuka link personal WhatsApp (`/[slug]?to=...`). Invalidation otomatis terpicu saat klien menyimpan atau mempublikasikan undangan di Studio Editor.
2. **Enterprise Production Health Check (`GET /api/health`):**
   - Endpoint kesehatan sistem terstandarisasi untuk Caddy reverse proxy, Kubernetes liveness probes, dan pemantau uptime eksternal.
   - Mengembalikan metrik real-time: status konektivitas PostgreSQL via raw ping `SELECT 1`, latensi query DB (ms), penggunaan memori proses Node.js (RSS, Heap Used, Heap Total), statistik elemen cache aktif, status driver rate limiter aktif (`services.rateLimiter.driver`), konfigurasi error tracker Sentry (`services.errorTracker.sentryConfigured`), dan uptime sistem.
3. **Structured NDJSON Logging & Centralized Error Tracking (`lib/logger.ts`, `lib/errorTracker.ts`):**
   - Output log terstruktur berstandar industri dengan level `debug`, `info`, `warn`, dan `error`.
   - Di lingkungan produksi (`NODE_ENV=production`), log otomatis disajikan dalam format Newline-Delimited JSON (NDJSON) untuk pengumpulan instan oleh agen log (PM2, Datadog, Vector, Loki).
   - Sanitasi data otomatis (*PII and credential masking*) menyaring kata kunci sensitif (password, pin, server key, token) sebelum dikirimkan ke Sentry API secara non-blocking jika `SENTRY_DSN` terkonfigurasi.
4. **Multi-Driver Distributed Rate Limiting (`lib/rateLimit.ts`):**
   - Arsitektur cascade 3-tingkat: Prioritas 1 Redis REST (Upstash pipeline `INCR` + `EXPIRE`), Prioritas 2 PostgreSQL Atomic UPSERT (`rate_limit_counters`), dan Prioritas 3 In-Memory Bounded Map.
   - Login admin: 5 percobaan gagal per IP per 15 menit; proxy hanya memeriksa (`isRateLimitExhausted`), `authorize` menghitung kegagalan saja, jadi login sukses tidak menghabiskan jatah.
5. **Cloudflare Cache Key Normalization Blueprint:**
   - Panduan konfigurasi Cloudflare Cache Rules pada reverse proxy publik: mengabaikan parameter query personalisasi tamu (`to` dan `v`) dari cache key untuk rute undangan publik `/*`, menjamin 100% Edge CDN Cache HIT (<20ms) bagi ribuan tamu WhatsApp sekaligus melindungi server aplikasi dari kehabisan koneksi basis data.

---

## 32. Arsitektur SEO, Dynamic XML Sitemap & Search Console Indexing (v6.3.4)

Untuk menjamin visibilitas organik dan pengindeksan optimal oleh Googlebot:
1. **Dynamic XML Sitemap (`app/sitemap.ts`):**
   - Berjalan pada mode `force-dynamic` dengan header revalidasi berkala.
   - Menggabungkan seluruh rute publik statis utama (`/`, `/demo`, `/packages`, `/how-it-works`, `/demo/memories`, `/demo/receptionist`, `/demo/sharemoment`, `/portfolio`, `/contact`, `/terms`, `/privacy`, `/refund`).
   - Secara dinamis mengagregasi 100% tema fisik aktif dari basis data (`/demo/${theme.id}`) dengan prioritas 0.8.
   - Secara dinamis mengagregasi seluruh portofolio publik terbitan (`/portfolio/${slug}`) via `listPortfolioSlugs()`.
2. **Robots Crawling Policy (`app/robots.ts`):**
   - Mengizinkan perayapan Googlebot ke seluruh showroom publik, panduan interaktif `/how-it-works`, galeri portofolio, dan aset statis.
   - Mengisolasi dan memblokir perayapan (*disallow*) pada area privat/otentikasi: `/admin/*`, `/dashboard/*`, `/api/*`, `/login`, `/checkout/*`, `/onboarding`, dan `/setup`.
3. **Dynamic Verification & Metadata (`app/layout.tsx`):**
   - Mendukung integrasi token verifikasi Google Search Console otomatis via variabel lingkungan `GOOGLE_SITE_VERIFICATION` atau `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`.
   - Menghasilkan JSON-LD `WebSite` Schema.org dengan aksi pencarian terintegrasi dan canonical URL dinamis per domain.

---

## 33. Hardening Produksi, Keandalan Deploy & Modul Keamanan (v6.3.7)

Ringkasan fungsional perubahan 1 Oktober 2026 (rincian teknis: `docs/SYSTEM_ARCHITECTURE.md` bagian 25):

1. **Interaksi tamu pada undangan terbit:** seluruh skrip inline tema kini valid. Sebelumnya 36 dari 39 tema memuat sintaks TypeScript (`catch (err: any)`) di JavaScript klien sehingga pratinjau momen tamu (klik lingkaran story) dan modul unggah momen tidak berfungsi, dan tema `starlit-dreams` memiliki kutip bersarang yang mematikan form RSVP. Ucapan RSVP yang tampil seketika di `starlit-dreams` dirender sebagai teks (bukan HTML).
2. **Momen tamu pada undangan tanpa `featureSettings`:** halaman `/memories`, `/sharemoment`, dan `POST /api/public/memories/upload` memakai `parseFeatureSettings`, sehingga nilai NULL diperlakukan sebagai pengaturan bawaan, bukan galat 500.
3. **Pembatasan laju:** login credentials (portal admin; klien masuk lewat Google), upload, dan receptionist dibatasi di PostgreSQL per IP klien tepercaya (`TRUSTED_PROXY`). RSVP tidak memakai IP karena tamu satu operator seluler berbagi IP publik: kiriman dibatasi per undangan (300/menit, 3.000/jam) dan per nama tamu (3/menit), sedangkan daftar ucapan tidak dibatasi. Header `X-Forwarded-For` tidak dipercaya.
4. **Deploy:** build dijalankan sebelum database disentuh; backup `pg_dump -Fc` pra-migrasi wajib berhasil; migrasi yang gagal menghentikan deploy (tanpa `db push`); health check yang gagal menandai deploy gagal.
5. **Tema:** seed tidak lagi menghapus atau menimpa tema dan preset musik yang disunting admin; tema disinkronkan hanya oleh `npm run themes:sync`.
6. **Health check:** publik hanya status; detail untuk pemegang `CRON_SECRET`. Header `Content-Security-Policy-Report-Only` aktif dengan penerima laporan `POST /api/security/csp-report`; `script-src` mencantumkan beacon Cloudflare Web Analytics yang disisipkan Cloudflare (`__tests__/unit/cspHeaders.test.ts`).
7. **Backup:** snapshot baru berekstensi `.dump` (format custom `pg_dump`; pulihkan dengan `pg_restore`). Kegagalan unggah off-site dicatat sebagai error dan dilaporkan di respons cron.
8. **Modul yang kini tercatat:** `lib/adminAuth.ts` (guard per modul admin), `lib/receptionistGuard.ts` (verifikasi token resepsionis terhadap PIN saat ini), `lib/safeUrl.ts` (normalisasi URL aman), `lib/safeCss.ts` (warna aman), `lib/paymentSettlement.ts` (validasi nominal gateway dan transisi PAID atomik), migrasi `add_order_charged_amount` (kolom `orders.chargedAmount`).
9. **Validasi RSVP publik:** `lib/rsvpStatus.ts` memetakan ragam status tema (`hadir`/`tidak`, `HADIR`/`RAGU`/`TIDAK_HADIR`) ke `hadir`/`tidak`/`ragu`; `POST /api/public/rsvp` menolak status lain, tipe data salah, nama di atas 100 karakter, dan pesan di atas 1000 karakter dengan HTTP 400. Statistik dasbor klien memakai helper yang sama sehingga RSVP `TIDAK_HADIR` terhitung sebagai "Tidak Hadir".
10. **Keamanan tampilan, QR lokal, dan verifikasi pasca-deploy:** seluruh tema yang menampilkan ucapan baru meng-escape atau memakai `textContent` (dijaga `themeWishEscape.test.ts`); seluruh 39 tema memiliki gaya `::selection` dari token palet tema (dijaga `themeSelectionStyle.test.ts`); QR dibuat di server sendiri lewat `GET /api/public/qr` (tanpa `api.qrserver.com`); `scripts/smoke-test.sh` dipanggil `deploy.sh`; `TRUSTED_PROXY="nginx"` dengan Caddy menimpa `X-Real-IP` (bagian 25.11 `docs/SYSTEM_ARCHITECTURE.md`); tab Tamu menampilkan status konfirmasi dan check-in per tamu, dan beranda menampilkan jumlah tamu yang sudah check-in.
11. **Tema tanpa harga dan tanpa label premium:** kolom `themes.isPremium` dan `themes.price` dihapus (migrasi `20261001120000_drop_theme_price_and_premium`), lencana "Premium" di pemilih tema klien dihapus, begitu pula toggle admin dan daftar tema bawaan `DEFAULT_THEMES`. Seluruh 39 tema terbuka untuk semua paket; paket (Serenade, Symphony, Eternity) hanya dibedakan oleh kapabilitas fitur (`capabilities_tier1..3`), sedangkan `minimalist`/`modern`/`traditional` adalah kategori gaya tema.
12. **Integritas basis data:** `orders.amount` menjadi `numeric(12,2)` seperti kolom uang lain; kolom mati `themes.isFeatured` dihapus; `invitations.themeId` menjadi FK ke `themes` (`RESTRICT`) sehingga admin tidak dapat menghapus tema yang masih dipakai undangan (HTTP 409, nonaktifkan sebagai gantinya) dan sinkronisasi tema mempertahankannya; `affiliate_commissions.payoutExpenseId` menjadi FK ke `expenses` (`SET NULL`); indeks ditambahkan pada FK `rsvps.guestId`. Rincian dan bukti ada di bagian 25.11 butir 7 `docs/SYSTEM_ARCHITECTURE.md`.
13. **Skema yang dijaga database (5 Okt 2026):** `webhook_logs.status` dan `themes.category` menjadi enum, `orders.paymentMethod` wajib, kolom tulis-saja `guest_memories.mediaType` dihapus, enam kolom teks berisi JSON menolak teks yang bukan JSON, dan 23 CHECK menjaga angka tidak negatif, persen paling besar 100, serta rentang bulan dan hari. Form undangan (`loveStory`, `bankAccounts`, `participantsJson`) dan form admin kupon/mitra menjawab 400 untuk input yang akan melanggar aturan itu. Rincian di bagian 25.11 butir 15 `docs/SYSTEM_ARCHITECTURE.md`.
14. **Operasi produksi (5 Okt 2026):** pemantau eksternal menerima denyut dari `scripts/health-watch.sh` (kesehatan aplikasi) dan `scripts/cron-backup.sh` (backup harian yang harus terunggah off-site) bila `HEALTHCHECK_PING_URL` dan `HEALTHCHECK_BACKUP_PING_URL` diisi; `deploy.sh` membangun ke direktori bergantian (`.next-a`/`.next-b`) sehingga aplikasi aktif tidak gagal selama build; font Google ditambahkan ke kebijakan CSP Report-Only. Rincian di bagian 25.11 butir 16 `docs/SYSTEM_ARCHITECTURE.md`.
15. **Catatan audit yang benar (5 Okt 2026):** buka atau kunci darurat undangan dan penambahan pengeluaran kini tercatat atas nama admin yang bertindak (bukan admin pertama di tabel), satu transaksi dengan perubahannya; kegagalan menghapus salinan backup di R2 serta pembacaan pengaturan penting (lokasi backup, gateway pembayaran, NAS) kini terlihat di log. Rincian di bagian 25.11 butir 17 `docs/SYSTEM_ARCHITECTURE.md`.
16. **Hapus klien dan pelaku audit (5 Okt 2026):** menghapus permanen akun klien kini wajib izin modul Klien (`users`) dan tidak bisa dari sesi remote; setiap penghapusan tercatat di log audit. Setujui/tolak order manual dan aktivasi custom domain tercatat atas nama admin yang bertindak, termasuk saat sesi remote. Super Admin tidak dapat menghapus akunnya sendiri dari sesi remote. Rincian di bagian 25.11 butir 18 `docs/SYSTEM_ARCHITECTURE.md`.
17. **Seksi hadiah tanpa rekening palsu (6 Okt 2026):** undangan pernikahan yang tidak mengisi rekening, QRIS, maupun alamat tidak lagi menampilkan rekening contoh "BCA 7330497518"; seksi hadiahnya tidak dirender. Undangan yang sudah terbit dibangun ulang dengan `scripts/rebake-fallback-bank.ts --apply`. Portofolio, aset demo, dan data demo menolak nama yang mengandung `..` atau `/`; pratinjau `/demo/preview?id=` yang terbuka untuk publik dihapus. Rincian di bagian 25.11 butir 19 `docs/SYSTEM_ARCHITECTURE.md`.
18. **Kartu QR dan layar pembuka tamu mengikuti jenis acara (6 Okt 2026):** di dashboard Momen, judul kartu QR cetak dan pratinjau layar pembuka tamu kini memakai nama sesuai jenis acara (ulang tahun, khitan, aqiqah, wisuda, gathering, atau pernikahan), sama dengan halaman tamu. Sebelumnya selalu "Mempelai Pria & Mempelai Wanita". Kalimat di kamera tamu tidak lagi menyebut pengantin atau pernikahan. Status order `FAILED` dihapus dari enum; order yang ditolak admin tetap `PENDING` dengan alasan tercatat dan bukti dikosongkan (migrasi `20261006100000_drop_order_status_failed`). Rincian di bagian 25.11 butir 20 `docs/SYSTEM_ARCHITECTURE.md`.
19. **QR check-in `LUX|<id undangan>|<nama>`, inisial di tengah QR, dan tamu umum (6 Okt 2026):** QR di halaman undangan kembali memuat `LUX|<id undangan>|<nama tamu>` (sebelumnya hanya nama sehingga resepsionis menolak QR yang sah). Di tengah QR ada inisial dalam lingkaran putih: 2 huruf untuk pernikahan, 1 huruf untuk acara tunggal (`qrInitials`, maksimal 2 karakter). Resepsionis hanya menolak QR acara lain dan QR yang sudah check-in; nama yang tidak ada di daftar dicatat sebagai tamu `UMUM` (token `OTS-…`), muncul di Buku Tamu klien, dan tersinkron lintas perangkat tanpa duplikat. Rincian di bagian 25.11 butir 21 `docs/SYSTEM_ARCHITECTURE.md` dan `docs/client/TAHAP_MANAJEMEN_TAMU_DAN_QR.md` bagian 5. Bug hasil audit 6 Okt 2026 diperbaiki pada butir 20.
20. **Perbaikan bug audit dan dasbor klien ramah HP (8 Okt 2026):** (a) Hapus foto Momen kini berfungsi; filter kamera tak dikenal dan jatah roll di luar 1-30 ditolak, termasuk lewat `featureSettings` PUT/PATCH undangan. (b) Custom domain hanya dapat disimpan klien setelah DNS-nya mengarah ke server (CNAME persis atau A record). (c) Draf tidak lagi terkunci oleh tanggal lampau sehingga salah ketik tahun dapat diperbaiki, tetapi undangan bertanggal lampau tidak dapat diterbitkan; input tanggal wizard tidak menerima tanggal lampau. (d) Draf tidak dapat berganti jenis acara (409). (e) Buku tamu menolak nama kembar tanpa membedakan huruf besar/kecil (tambah, ganti nama, impor), tamu yang sudah check-in tidak dapat dihapus klien, dan sesi impor bawaan "Akad & Resepsi" hanya untuk pernikahan. (f) Wizard tidak lagi menulis venue karangan ("Lokasi Acara di Kota"); kota menjadi alamat dan nama tempat wajib diisi sebelum terbit. Pemeriksaan publikasi menampilkan semua data wajib yang kurang sekaligus. (g) Tampilan HP: tombol lanjut wizard menempel di bawah layar, tanda wajib palsu dihapus, navigasi bawah berlabel dan lebarnya mengikuti layar (diuji 320 px dan 375 px), Buku Tamu dan Beranda diringkas (kartu penjelasan dan ringkasan ganda disembunyikan di HP), target sentuh dan font input diperbesar. Regresi dijaga `knownBugs.test.ts`, `featureSettings.test.ts`, dan `registrationFlow.test.ts`. (h) Jadwal Terima Tamu: sesi tamu datang (`isPrimary`) diberi badge di editor dan menjadi patokan tunggal semua jenis acara; undangan tidak dapat terbit tanpa tanggalnya (rincian bagian 18). (i) Teks WhatsApp tamu memakai sesi bawaan sesuai jenis acara, dan dasbor admin menandai draf yang tidak disentuh lebih dari 90 hari tanpa menghapusnya.
21. **Temuan simulasi klien sampai terbit (9 Okt 2026):** (a) Tema Kalandra tidak pernah menampilkan rangkaian acara (sesi, tempat, peta) karena templatnya memakai placeholder yang tidak diisi mesin; kini memakai data acara yang sama dengan tema lain. Tema lain dengan pola serupa sedang diaudit terpisah. (b) Editor sesi tidak lagi mengurutkan ulang daftar saat tanggal diubah, sehingga jam dan tempat yang diketik berikutnya tidak pindah ke sesi lain; server tetap mengurutkan saat simpan. Tombol "Jadikan Jadwal Terima Tamu" diperbesar di HP. (c) PIN resepsionis wajib 4-10 huruf/angka di server dan di layar (sebelumnya PIN "12" diterima). (d) Resepsionis mengirim check-in ke server otomatis (setiap check-in, saat sinyal kembali, dan diulang tiap 30 detik); sebelumnya hanya terkirim bila petugas mengetuk badge antrean. Label meja tidak lagi dobel ("Meja Meja 3"), dan tampilan HP tidak terpotong; tata letak tablet tidak berubah. (e) Kamera tamu memakai jatah roll paket yang sama dengan server (sebelumnya layar berhenti di 5 sementara server mengizinkan 15). (f) Buku Tamu menampilkan nomor meja dan nama lengkap tamu, dan pesan nama kembar tampil di dalam form tambah tamu. (g) Halaman pembayaran menampilkan pesan dan tombol "Coba Lagi" bila sesi gateway gagal dibuat, bukan memuat tanpa akhir. (h) Label slot Hero Kiri Desktop, Penutup, dan Latar Belakang Global di editor tidak lagi bertuliskan "Opsional" karena ketiganya wajib sebelum terbit. Rincian teknis di bagian 25.11 butir 24 `docs/SYSTEM_ARCHITECTURE.md`.
22. **Konsistensi mesin tema (9 Okt 2026):** seluruh 39 tema diuji otomatis dengan data klien nyata dan dengan undangan kosong. (a) Galeri 11 tema (8 tradisional, verona, aeterna, burgundy-royale) selalu kosong; kini memakai galeri universal yang membaca tautan Google Drive dan daftar URL. (b) Undangan ulang tahun, khitan, aqiqah, wisuda, dan gathering tidak pernah menampilkan foto utama yang diunggah klien maupun galerinya, dan menampilkan foto model demo; kini foto klien tampil, dan bila belum ada dipakai avatar inisial. (c) Data yang belum diisi klien tidak lagi diganti contoh (misalnya "Cum Laude", nama kampus, berat lahir, tanggal lahir, tempat, jam, tanggal acara contoh); baris tersebut disembunyikan. (d) Musik pilihan klien kini dipakai tema non-pernikahan. (e) Nama tamu dari tautan pribadi kini tampil di sampul semua jenis acara dan mengisi form RSVP. (f) Label peran mempelai, Instagram, dan ucapan tamu tampil di tema tradisional. Undangan yang sudah terbit perlu dibangun ulang sekali dengan `scripts/refresh-theme-drafts.ts --apply` setelah deploy. Rincian teknis di bagian 25.11 butir 25 `docs/SYSTEM_ARCHITECTURE.md`.
23. **Acara non-pernikahan dari wizard sampai terbit (9 Okt 2026):** (a) Klien ulang tahun, khitan, aqiqah, wisuda, dan gathering tidak dapat menerbitkan undangan karena pemeriksaan "Profil Lengkap Utama" membaca kolom nama pernikahan, sedangkan wizard menyimpan nama di data peserta; kini nama tokoh utama (dan orang tua untuk ulang tahun, khitan, aqiqah) selalu disalin ke kolom yang dibaca pemeriksaan terbit, resepsionis, QR check-in, dan notifikasi, baik dari wizard maupun editor. Gathering memakai judul acara dan penyelenggara, tanpa nama orang tua. (b) Nama, gelar, jurusan, kampus wisudawan dan nama orang tua anak khitan/bayi aqiqah kini tampil di undangan (sebelumnya mesin tema membaca kunci data yang berbeda dari yang disimpan editor). (c) Form editor dan halaman Pengaturan memakai istilah sesuai jenis acara, nomor seksi berurutan tanpa celah, pemeriksaan "Love Story" hanya untuk pernikahan. (d) Tombol wizard di HP satu baris tanpa panah hiasan, kolom isian 16 px agar iPhone tidak memperbesar layar. (e) Jenis acara tidak dapat diubah oleh klien setelah draf dibuat. Penyalinan nama ke kolom pernikahan beserta skrip backfill-nya kemudian digantikan butir 25. Rincian teknis di bagian 25.11 butir 26 `docs/SYSTEM_ARCHITECTURE.md`.
24. **Reset jenis acara dan kategori tema (9 Okt 2026):** (a) Bila klien salah memilih jenis acara, admin menekan tombol reset pada baris draf di tab Undangan dan mengisi alasan. Draf beserta tamu dan foto dihapus, paket tetap lunas, dan klien memulai lagi dari wizard. Undangan yang pernah terbit tidak dapat direset, dan reset ditolak selama ada pembelian perpanjangan galeri atau top-up Momen yang tertaut. Setiap reset tercatat di log audit admin. (b) Tema terbagi dua kategori: pernikahan (dua mempelai) dan satu nama. Acara non-pernikahan dapat memakai tema satu nama mana pun, misalnya syukuran wisuda dengan tema ulang tahun; label acara, nama, dan data mengikuti jenis acara undangan, bukan jenis tema. Acara umum tidak menampilkan nama orang tua. (c) Tema satu nama kini memiliki musik latar, hitung mundur, kartu QR check-in tamu, ajakan Kamera Momen, kutipan pembuka, serta dress code, siaran langsung, bingkai foto, turut mengundang, dan vendor dari studio. Kartu QR dan Kamera Momen hanya tampil bila paket memiliki fitur tersebut, termasuk untuk tema pernikahan. (d) Kutipan pembuka berbaris banyak tidak lagi menampilkan teks `<br />`. Rincian teknis di bagian 25.11 butir 27 `docs/SYSTEM_ARCHITECTURE.md`.
25. **Perubahan setelah terbit dan data tanpa tambalan (10–11 Okt 2026):** (a) Setelah undangan terbit, studio tetap terkunci, tetapi klien masih dapat mengganti PIN panitia dan menambah atau mengubah daftar tamu sampai hari terima tamu dimulai menurut zona waktu acara (sebelumnya zona server). (b) Pembayaran gateway: QR atau tautan checkout punya masa berlaku sendiri yang tidak melebihi umur order 24 jam; membuat ulang QR tidak lagi selalu gagal "kedaluwarsa". (c) Kuota foto tambahan dan hari galeri tambahan yang dibeli tersimpan terpisah dari pengaturan studio, sehingga menyimpan studio tidak lagi dapat menghapus kuota yang baru dibayar. (d) Nama peserta semua jenis acara (mempelai, anak, bayi, wisudawan, judul acara) kini hanya disimpan di satu tempat. Akibatnya: draf yang sudah bernama dapat memperbaiki nama mempelai (sebelumnya perubahan diam-diam diabaikan); nama di meja resepsionis, inisial QR, email kuota, dan tabel admin selalu sama dengan undangan; tabel admin tidak lagi menulis "Pria & Wanita" untuk acara non-pernikahan; pencarian admin menemukan undangan dari nama atau nama panggilan peserta. (e) Audit Pengaturan memeriksa nomor rekening dan alamat kirim yang benar, dan modal memakai tanggal jadwal terima tamu. Rincian teknis di bagian 25.11 butir 28 `docs/SYSTEM_ARCHITECTURE.md`.
26. **Kontainmen desktop split (27 Okt 2026):** [Cover: bila klien mengunggah cover desktop, cover tampil layar penuh sebagai gerbang pembuka; tanpa unggahan mengikuti master.] di tampilan desktop (>= 900px) hero kiri selalu bersih dan semua isi undangan (ornamen, bayangan seksi, modal QR, notifikasi salin) tetap di dalam kolom undangan kanan; apa pun yang meluap terpotong di tepi kolom dan tertutup hero. Latar global hanya ada di dalam kolom undangan, dan sampul punya dua mode: mobile (`LANDING_COVER`) dan desktop (`LANDING_COVER_DESKTOP`, memakai cover mobile bila tidak diunggah). Berlaku untuk seluruh master dan draf klien lewat mesin render.
27. **Media bawaan tema (27 Okt 2026):** setiap tema dapat menyediakan gambar bawaan untuk slot milik tema (sampul, sidebar desktop, latar, penutup); slot foto personal (beranda, mempelai, galeri) tidak pernah punya foto bawaan. Di Studio klien, slot yang belum diunggah menampilkan thumbnail berlabel "Bawaan tema", unggahan klien menggantikannya, dan "Kembalikan bawaan" menghapus unggahan sehingga bawaan tema kembali dipakai. Bawaan disalin ke undangan saat tema dipilih dan saat tema diganti, sehingga admin mengubah tema tidak mengubah undangan klien yang sudah ada. Galeri kosong tidak diisi gambar bawaan, dan pratinjau tautan (OG) tanpa sampul memakai banner platform, bukan foto model demo. Latar identitas bawaan seluruh 39 tema terdaftar dari CSS master masing-masing. Bila sebuah slot milik tema kosong dan tema tidak punya gambar bawaan untuknya, tampilan memakai warna utama/palet tema, dan Studio menampilkan swatch "Warna utama tema"; teks "Wajib diisi sebelum terbit" pada slot latar, sidebar, dan penutup dihapus karena slot itu selalu punya fallback.
28. **Font Google di Theme Builder dan katalog tanpa thumbnail (27 Okt 2026):** panel Huruf builder punya pencari font Google (sekitar 1.950 keluarga, difilter kategori). Memilih satu font memerintahkan server mengunduh subset latin-nya dari fonts.googleapis.com/fonts.gstatic.com ke `public/uploads/fonts/<nama>/` (woff2 plus `font.css`, folder diabaikan git), sehingga undangan tidak menghubungi Google saat dibuka tamu dan tetap beku bersama draf klien. Spesifikasi menyimpan id `g:<Nama Keluarga>`; nama dicocokkan ke katalog sebelum URL dibentuk, berkas harus dari domain gstatic, bertanda woff2, dan maksimal 600 KB. Menyimpan atau memratinjau tema memastikan font-nya ada di server (diunduh ulang otomatis bila hilang). Katalog klien (`/api/public/themes`) hanya memuat tema aktif dan mengembalikan thumbnail mobile/desktop hanya bila berkasnya ada; tema tanpa thumbnail tampil sebagai kartu nama di wizard, pemilih tema Studio (ganti tema), halaman `/demo`, dan tab Tema admin, bukan gambar rusak.
29. **Demo dilepas dari repo dan slot media kosong bersih (27 Okt 2026):** foto dan thumbnail demo (`public/demo/`) tidak lagi bagian dari git; admin membuatnya lewat Demo Studio, dan tema tanpa demo tetap bisa dipilih klien lewat kartu nama. Landing menampilkan karusel koleksi dari tema pernikahan aktif yang punya thumbnail, bukan daftar tulis-tangan. Master lama yang slot fotonya kosong tidak lagi menampilkan teks alt atau ikon gambar rusak: latar kosong memakai palet tema dan foto kosong dihilangkan. Di server uji, `AUTH_URL` kini `http://localhost:3100`, sehingga login admin tidak lagi dialihkan ke `app.localhost`.
13. **Tautan order add-on dan enum:** `orders.linkedOrderId` (campuran ID Order dan ID Invitation) diganti `orders.linkedInvitationId` ber-FK ke undangan, sehingga order upgrade dari `payments/upgrade` kini juga muncul di pengecekan order tertunda halaman memories; order dasar dikenali lewat `orderType = NEW`. `orders.paymentGatewayRef` (hanya ditulis) dihapus. `orders.paymentMethod` dan `rsvps.status` menjadi enum. Rincian ada di bagian 25.11 butir 8 `docs/SYSTEM_ARCHITECTURE.md`.
14. **Registrasi dan pembayaran:** kode promo hanya berlaku untuk pendaftaran paket baru (upgrade dan add-on tidak terpengaruh) dan validasi promo yang sebelumnya selalu gagal sudah diperbaiki; hanya ada dua mode pembayaran, `GATEWAY` (webhook dua arah, konfirmasi otomatis) dan `MANUAL` (bukti transfer, konfirmasi admin), ditegakkan di server; pembuatan order, konfirmasi, pembatalan, dan unggah bukti aman terhadap permintaan bersamaan dan pelunasan yang berpacu; halaman checkout tidak lagi menampilkan tombol bayar tanpa detail order. Rincian di bagian 25.11 butir 9 `docs/SYSTEM_ARCHITECTURE.md`.
15. **Sinkronisasi gateway dua arah:** mengubah rincian atau kupon setelah QRIS terbit kini membatalkan transaksi lama di Midtrans/Xendit dan menerbitkan QR baru bernominal benar (sebelumnya QR lama tetap dipakai); webhook batal/kedaluwarsa dari transaksi lama diabaikan; umur order gateway mengikuti durasi `payment_expiry_minutes` dari pengaturan admin. Rincian di bagian 25.11 butir 10 `docs/SYSTEM_ARCHITECTURE.md`.
16. **Setup wizard hanya untuk data awal:** hanya jenis acara yang wajib dipilih (tanpa pilihan awal; server menolak pembuatan undangan tanpa `eventType` sah), sedangkan nama, tanggal, kota, dan tema boleh dikosongkan dan dilengkapi di Studio Editor; tanpa tema, server memakai tema bawaan jenis acara. Tombol "Lewati Setup" dihapus karena membuang jenis acara yang dipilih. Syarat kelengkapan ditegakkan saat rilis oleh audit pra-rilis di tab Pengaturan. Rincian di bagian 25.11 butir 11 `docs/SYSTEM_ARCHITECTURE.md` dan `docs/client/TAHAP_DASHBOARD_SETUP_AWAL.md`.
17. **Perbaikan hasil audit kode (3 Oktober 2026), ringkasan fungsional** (rincian teknis: bagian 25 butir 12 `docs/SYSTEM_ARCHITECTURE.md`): (a) draf undangan tidak lagi terbaca publik lewat `?preview=true`; pratinjau memakai token bertanda tangan atau sesi pemilik/admin. (b) Akun admin yang dihapus langsung kehilangan akses. (c) Mengganti paket sebelum membayar melepas kode promo yang terpasang, dan melepas promo setelah konfirmasi mengembalikan harga normal dengan konfirmasi ulang. (d) Kuota foto tambahan dan hari galeri hasil pembelian tidak dapat diubah pemilik undangan dari API. (e) Pelunasan gateway yang gagal memasang add-on dicoba lagi otomatis (webhook, polling, cron), dan pembayaran yang masuk untuk order kedaluwarsa tidak hilang. (f) Penerbitan ulang QRIS menagih nominal yang sama dengan checkout awal, termasuk biaya layanan bila ditanggung pembeli. (g) Impersonasi klien oleh admin mewajibkan izin modul dan tercatat di log audit. (h) Bukti transfer memakai nama berkas acak.




## 34. Perbaikan Audit Pra-Rilis (14 Oktober 2026)

Rincian teknis di `docs/SYSTEM_ARCHITECTURE.md` bagian 27. Ringkasan fungsional:

1. Kredensial SMTP tidak lagi termuat di pengaturan publik.
2. Hapus media hanya menyentuh berkas milik undangan itu; URL media tidak sah ditolak (HTTP 400). Endpoint `DELETE /api/client/media/{id}` dihapus.
3. Nilai URL di tema di-encode agar tidak dapat menyisipkan skrip.
4. Perpanjangan galeri tidak pernah memendekkan masa galeri bawaan setelah tanggal acara diubah.
5. Sesi remote admin memakai cookie bertanda tangan; akun klien yang dihapus langsung keluar.
6. Cache edge dibersihkan pada setiap perubahan status, subdomain, dan tanggal acara.
7. Tagihan add-on mewajibkan paket lunas dan harga dari Admin Setting; top-up 1-20 batch hanya untuk paket dengan Kamera Momen.
8. Perubahan status order bersyarat `PENDING`, aman terhadap klik ganda dan webhook bersamaan.
9. Laporan keuangan memakai batas waktu WIB dan tanggal lunas (`paidAt`).
10. Ekspor CSV kebal formula spreadsheet.
11. Jadwal Kamera Momen hanya dari sesi acara; mode jadwal kustom lama dihapus.
12. (15 Okt) Label kustom studio dan path media tidak dapat lagi menyisipkan skrip ke undangan; sinkronisasi R2 saat terbit hanya memproses berkas milik undangan sendiri; unggahan audio/video harus berupa berkas media yang dikenali.
13. (15 Okt, audit baris-per-baris) Template WhatsApp tetap bisa disimpan setelah undangan terbit; template bawaan mengikuti jenis acara dan template admin (bila diisi). Rilis dan simpan Studio tidak lagi menimpa data yang diubah di tab lain, dan subdomain otomatis dari nama panggilan mempelai kembali bekerja. Tombol Simpan seksi Studio aktif untuk judul kisah, judul galeri, dan tata letak Momen. Lagu terpasang di Studio sama dengan yang diputar undangan. Tombol upgrade membuka modal upgrade; harga dan fitur upgrade hanya dari pengaturan paket. Admin: galat simpan pengaturan terlihat, aktivitas transaksi menampilkan invoice dan klien, kandidat portofolio mencakup semua undangan terbit, masa berlaku kupon tidak bergeser saat disunting. Rincian di `docs/SYSTEM_ARCHITECTURE.md` bagian 27 butir 18.
14. (16 Okt) Label alamat bingkai tablet pratinjau tema memakai `getApexRootDomain()` (bukan `luxenary.id` tetap); tautan kanonik di Pengaturan tidak lagi menggandakan port (`getApexRootDomain()` sudah memuatnya untuk host IP); kolom Aksi pada tabel admin Pesanan, Klien, Undangan, dan Custom Domain menempel di tepi kanan (`sticky right-0`) sehingga tetap terlihat saat tabel digulir horizontal di ponsel; tombol ikon tanpa teks (penutup modal, panah foto Kenangan) diberi `aria-label`; `deploy.sh` memulihkan kode dan dependensi rilis sebelumnya bila `npm ci`, `prisma generate`, atau build gagal.
15. (16 Okt) Operasional: blok Caddy `luxvite.id, *.luxvite.id` kini menulis access log (`/var/log/caddy/luxvite-access.log`, retensi 72 jam) untuk menelusuri keluhan pengunjung memakai `Cf-Ray`; log ini tidak merekam handshake TLS yang gagal (galat 525).
16. (16 Okt, uji skenario pembayaran dengan gateway tiruan, `paymentScenarios.test.ts`) Refresh dan pindah perangkat memakai sesi QR yang sama; webhook ganda melunasi sekali. Dua celah ditutup: (a) dua QR hidup untuk satu pengguna yang dibayar bersamaan sebelumnya sama-sama menjadi `PAID`, kini pelunasan order paket dasar dikunci per pengguna dan pembayaran kedua dicatat (`paid_on_closed_order`, webhook membalas `duplicate_payment`) untuk pengembalian dana manual; (b) klik ganda pada checkout atau penerbitan ulang QR tidak lagi menghasilkan error 500 pada salah satu permintaan. Produksi masih memakai `midtrans_environment = sandbox`; ganti ke production di Admin sebelum menerima pembayaran klien sungguhan.
17. (17 Okt) Webhook Midtrans tidak lagi melunasi order hanya berdasarkan signature: status transaksi dikonfirmasi ke API Midtrans pada lingkungan aktif, sehingga notifikasi bertanda tangan kunci sandbox tidak melunasi order di lingkungan produksi. Bila API tidak terjangkau atau belum menjawab PAID, order tetap `PENDING` dan webhook dijawab 503 supaya Midtrans mengirim ulang. `checkout` dan `qris/regenerate` dibatasi 15 permintaan per menit per pengguna, dan nama subdomain berisiko phishing (`secure`, `bayar`, `billing`, dan sejenisnya) dikunci.
18. (18 Okt) Perbaikan audit: (a) restore database hanya menerima arsip `pg_dump -F c` (`.dump`/`.backup`); dump teks `.sql` ditolak 400 sebelum snapshot pengaman dibuat. (b) Unggahan media klien menolak berkas yang jenisnya tidak terdeteksi, termasuk SVG. (c) Webhook Xendit mengonfirmasi status invoice ke API Xendit sebelum melunasi order, dengan perilaku 503 yang sama seperti Midtrans. (d) Nama, identitas tamu, dan pesan pada unggahan momen tamu dibatasi tipe dan panjangnya; jatah roll per tamu tetap dihitung per token tamu di perangkat. (e) Unduhan ZIP momen tamu dialirkan dengan backpressure. (f) Batas 30 percobaan PIN resepsionis per undangan kini hanya menghitung PIN yang salah.
19. (18 Okt, putaran 2) Tanggal acara harus tanggal kalender nyata (TTTT-BB-HH; buntut setelah `T` dibuang) dan jam acara harus JJ:MM, jika tidak, simpan atau buat undangan dijawab 400. Skrip hitung mundur menyisipkan tanggal lewat JSON sehingga data lama aman. Studio editor hanya menerima pesan dari iframe pratinjau miliknya. Pembayaran upgrade ke paket yang sama atau lebih rendah dari paket saat ini tidak menurunkan paket (order tetap PAID, dicatat WARN).
20. (18 Okt, putaran 3) Paket gratis tidak didukung: diskon persen kupon maksimal 99 dan kode promo yang membuat tagihan Rp 0 ditolak; percobaan kode promo dibatasi 10 per menit per akun; order PENDING lama yang pernah punya sesi gateway atau bukti tidak dihapus permanen (ditutup `EXPIRED`); saat tagihan baru menggantikan yang lama, sesi gateway lama dibatalkan lebih dulu; RSVP menolak nama kosong.
21. (19 Okt) Klien yang punya transaksi lunas tidak dapat dihapus (catatan keuangan dipertahankan); jejak audit admin yang dihapus tetap ada dengan nama pelaku. Halaman bayar menampilkan nominal yang benar-benar ditagih QR. Unduh semua foto momen tetap berjalan di peramban (daftar dari `download-urls`, ZIP disusun JSZip, lalu unggahan dikunci); rute ZIP server yang tidak dipakai dihapus. Tutup buku dan pencatatan pajak hanya untuk bulan yang sudah berakhir; bayar tagihan rutin dua kali tidak membukukan ganda.
22. (19 Okt) Dasbor klien dan admin di HP diringkas: penjelasan panjang, lencana ganda, URL ganda, dan kartu pintasan yang sudah ada di dock atau menu disembunyikan di layar kecil; desktop tidak berubah. Kolom isian di dasbor, form kamera tamu, dan form kirim momen di undangan berukuran 16 px agar iPhone tidak memperbesar layar saat mengetik. Tombol hapus foto tamu selalu terlihat di layar sentuh. Nomor meja angka tampil "Meja N" di daftar tamu HP.
23. (19 Okt) Tamu dapat menyimpan foto kamera momen ke HP: setelah foto terkirim, thumbnail foto terakhir berlabel "Simpan" muncul di kiri tombol rana dan membuka lembar bagikan HP ("Simpan Gambar"), atau unduhan biasa di peramban yang tidak mendukung. Saat Delayed Reveal aktif tombol ini tidak tampil agar foto tetap rahasia sampai dirilis.
24. (19 Okt) Foto contoh di demo tema dikecilkan dari 7–10 MB menjadi di bawah 300 KB per foto; gambar pratinjau tautan (OG) platform dan undangan tanpa foto cover kini 1200×630 berukuran 60 KB agar pratinjau WhatsApp tampil.
25. (19 Okt) Setiap deploy membangun ulang HTML undangan yang sudah terbit dengan mesin tema terbaru (desain template klien tidak berubah), sehingga perbaikan keamanan dan tampilan langsung sampai ke undangan lama. Semua kolom isian di dasbor klien dan admin berukuran 16 px di HP agar iPhone tidak memperbesar layar saat mengetik.
26. (19 Okt) Saat admin me-remote dasbor klien, banner merah "MODE REMOTE AKTIF" dan tombol Kembali ke Admin kini juga tampil di wizard penyiapan undangan. Pratinjau tautan undangan (WhatsApp) memakai foto sampul bila ada, bukan foto yang terakhir diunggah. Kolom nomor WhatsApp dan kode promo di checkout serta pilihan kategori di scanner resepsionis 16 px di HP; notifikasi halaman bayar tidak terpotong di layar kecil.
27. (19 Okt) Bukti transfer tidak lagi punya alamat publik. Berkas yang diunggah klien disimpan di bucket privat (bucket yang sama dengan salinan backup database) atau, bila bucket itu belum diatur, di disk server di luar folder publik. Admin membuka struk dari tab Transaksi seperti biasa; di belakangnya sistem membuat tautan sekali pakai yang berlaku 5 menit dan tidak dapat dipakai untuk order lain. Mengganti bukti membuat tautan lama tidak berlaku. Bukti lama di penyimpanan publik dipindahkan otomatis saat deploy, termasuk penghapusan salinan publiknya. Bukti PDF ditampilkan sebagai tautan "buka di tab baru", bukan gambar rusak.
28. (19 Okt) Pesanan transfer bank yang buktinya sudah diunggah tidak lagi otomatis kedaluwarsa 24 jam setelah pesanan dibuat; pesanan itu menunggu verifikasi admin selama apa pun. Bila admin menolak bukti, klien mendapat waktu paling sedikit 24 jam untuk mengunggah bukti baru. Memulihkan database dari snapshot tertua tidak lagi menghapus snapshot tersebut. Akun admin yang username atau emailnya berhuruf besar kini dapat login; akun baru disimpan dalam huruf kecil.
29. (20 Okt) Lima tema baru untuk acara non-pernikahan: Toga (wisuda), Buaian (aqiqah), Fajar (khitan), Riang (ulang tahun), dan Prakarsa (acara umum). Di layar desktop tema ini menampilkan foto besar di kiri dan isi undangan di panel kanan seperti tema pernikahan, dan setiap slot media (sampul HP dan desktop, hero kiri, latar beranda, latar global, penutup) dapat diisi foto atau video. Saat klien memilih tema, desain tema disalin menjadi milik undangan itu (perubahan desain master oleh admin tidak mengubah undangan yang sudah ada) dan seluruh teks label terisi lengkap sehingga dapat diubah klien di Studio. Untuk ulang tahun, khitan, aqiqah, wisuda, dan acara umum, teks bawaan itu kini mengikuti jenis acara dan tidak lagi berisi teks pernikahan seperti "THE COUPLE" atau "WISHES & RSVP"; tanggal acara di seksi acara tetap mengikuti tanggal yang diisi klien. Di daftar pilihan tema, tema yang dibuat untuk jenis acara undangan tampil paling atas.
30. (20 Okt) Setelah acara selesai dan undangan beralih ke Galeri Kenangan, tamu yang membuka alamat subdomain undangan kini langsung masuk ke galeri undangan itu, bukan ke halaman contoh platform. Ucapan dan doa yang dikirim tamu setelah undangan terbit kini langsung tampil di undangan ulang tahun, khitan, aqiqah, wisuda, dan acara umum.
31. (20 Okt) Klien yang mengisi sampul HP dengan video dan sampul desktop dengan foto kini melihat foto itu di laptop/PC; sebelumnya video sampul HP ikut tampil di desktop dan menutupi foto. Di HP video tetap diputar. Undangan yang sudah terbit sebelum perbaikan ini ikut berubah setelah admin membakar ulang undangan tersebut.
32. (21 Okt) Di HP berlayar kecil (320 px), tombol menu bawah undangan kini selalu muat di layar; bila menu terlalu penuh, tombol dirapatkan dan bila perlu hanya ikon yang ditampilkan. Bila klien tidak mengisi nama orang tua atau akun Instagram mempelai, undangan tidak lagi menampilkan tanda "&", tulisan "Putra Dari/Putri Dari" tanpa nama, atau tombol "@" kosong; urutan nama pertama (pihak yang mengundang) tetap mengikuti pilihan di Studio. Video di slot media (sampul, latar Home, latar global, penutup) hanya berputar saat bagiannya terlihat, sehingga undangan lebih ringan di HP.
33. (21 Okt) Tema Starlit Dreams dirapikan: buket bunga kini berada di sudut bawah kartu sampul, bingkai cermin di halaman awal menampilkan foto Home klien di dalamnya, dan kartu-kartu dibuat transparan sehingga foto latar terlihat jelas dengan teks tetap terbaca. Ucapan dan konfirmasi kehadiran yang dikirim tamu lewat form kini benar-benar tersimpan pada tema Starlit Dreams, Vintage Forest, Verona, Burgundy Royale, Aeterna, dan 11 tema tradisional (Bone, Gowa, Wajo, Soppeng, Takalar, Makassar, Bulukumba, Maros, Rantepao, Makale, Toraja); sebelumnya tamu melihat pesan berhasil padahal ucapannya tidak masuk ke dasbor klien. Bila pengiriman gagal, tamu kini melihat pesan gagal dan dapat mencoba lagi.
34. (21 Okt) Konfirmasi kehadiran dan ucapan tidak lagi ditolak ketika banyak tamu mengisinya bersamaan dari jaringan seluler yang sama: batasnya kini per undangan (cukup untuk ±1.500 tamu yang mengisi dalam 5 menit pertama) dan per nama tamu, bukan per alamat IP, dan daftar ucapan selalu termuat untuk setiap tamu yang membuka undangan. Nama tamu di form tetap terisi otomatis dari link undangan dan dapat diubah. Tombol "Salin" nomor rekening kini terbaca di semua tema.
35. (21 Okt) Foto Kamera Momen dari banyak tamu yang tersambung ke Wi-Fi gedung yang sama tidak lagi ditolak saat acara: batasnya kini per undangan dan per perangkat pengirim (10 foto per menit), bukan per alamat IP; kuota foto paket dan penguncian Momen oleh klien tetap berlaku. Pada 10 tema satu nama (al-fariz, al-khalid, buaian, cendekia, fajar, festivo, kalandra-birthday, riang, sinergi, toga), nama bank dan tombol "Salin No. Rekening" di kartu Kado Digital kini kontras dengan kartunya; sebelumnya nyaris tak terbaca di tema bernuansa gelap seperti sinergi dan cendekia.
36. (21 Okt) Foto, video, dan musik yang admin unggah di Studio Demo, serta logo dan favicon platform, kini disimpan terpisah dari berkas bawaan aplikasi. Pembaruan aplikasi tidak lagi gagal karena admin pernah mengganti foto demo atau logo, foto bawaan tema tidak ikut terhapus saat admin mengosongkan slot, dan favicon baru langsung tampil tanpa menunggu pembaruan aplikasi berikutnya.
37. (21 Okt) Menekan "Tambah tamu" berkali-kali atau mengimpor daftar yang sama dua kali tidak lagi menghasilkan tamu bernama kembar. Studio Demo dan unggah musik admin hanya menerima foto, video, dan audio sungguhan; logo vendor berformat SVG tidak lagi diterima (gunakan PNG atau WebP). Tema baru yang diunggah admin kini dapat ditampilkan di demo dan dipakai klien. Data yang terkirim rusak kini dijawab dengan pesan "Format data tidak valid." alih-alih galat server. Admin hanya dapat menyetujui pembayaran yang memiliki bukti transfer.
38. (21 Okt) Tautan undangan yang diketik dengan nama tamu di belakang alamat (misalnya `nama-klien.domain.com/Budi`) kini menampilkan nama tamu di sampul, sama seperti tautan `?to=Budi` yang dibuat dasbor. Tamu yang membuka galeri atau Kamera Momen pada paket tanpa fitur itu kembali ke halaman undangan di alamat yang sama. Tema Riang, Fajar, Buaian, dan Prakarsa kini memiliki gambar katalog sementara (foto sampul demo) yang dapat diganti admin lewat Studio Demo.
39. (3 Nov) Undangan yang memakai tema milik jenis acara lain (misalnya wisuda dengan tema Riang) kini menampilkan teks tema yang dipilih, yang sudah menyesuaikan jenis acara dan tanggal acara. Sebelumnya label Studio Demo tema bawaan jenis acara itu (misalnya "THE GRADUATE" dan subjudul agenda tanpa tanggal milik Cendekia) ikut menimpa teks tema pilihan. Tombol "Purge cache" admin kini melaporkan hasil Cloudflare apa adanya: berhasil, dilewati karena Cloudflare belum dikonfigurasi, atau gagal beserta alasannya (sebelumnya selalu menyatakan cache telah dibersihkan).
40. (3 Nov) Password admin kini cukup minimal 5 karakter (sebelumnya 12), sama di form Profil, form Tim Admin, dan pembuatan admin pertama lewat `.env`.
41. (3 Nov) Tombol filter di katalog tema dan galeri portofolio tidak lagi terpotong di layar selebar tablet kecil atau HP mendatar; alamat `cname` platform yang dibuka langsung kini aman (HTTPS) dan diarahkan ke beranda.
42. (3 Nov, dicabut 4 Nov) Cover desktop landscape bawaan tema dihapus: sampul layar penuh di PC hanya dari unggahan klien, tanpa itu sampul split di kolom undangan. Studio memberi peringatan bila cover desktop yang diunggah ternyata vertikal (akan terpotong di layar penuh) atau cover HP ternyata horizontal.
43. (3 Nov) Theme Builder punya pilihan "Sampul di desktop": di kolom undangan (split, bawaan) atau layar penuh (global). Tema builder yang dibuat sebelum pilihan ini ada tetap terbuka dan memakai split.
44. (3 Nov) Theme Builder kini bisa membuat tema ulang tahun, khitanan, aqiqah, wisuda, dan gathering, bukan hanya pernikahan. Jenis acara dipilih saat membuat tema baru dan tidak bisa diubah setelah disimpan. Seksi mempelai menjadi seksi profil satu tokoh, dengan pilihan tampilan, bingkai foto, ornamen, teks, dan animasi yang sama. Cover desktop yang diunggah klien khitan, aqiqah, wisuda, dan gathering kini juga tampil layar penuh di PC.
45. (3 Nov) Klien dapat mengganti teks hias tema builder (yang ditandai "Bisa diedit klien") langsung dari form Studio, di tab "1. Tema & Tagline", bukan hanya lewat Live Editor; isian kosong menyembunyikan teks itu. "Mulai dari tema lama" di Theme Builder kini tersedia untuk keenam jenis acara. Halaman beranda tidak lagi disimpan browser selama sehari, sehingga perubahan harga paket langsung terlihat.
46. (4 Nov) Dalam mode Transfer Manual, admin kini menerima email setiap kali klien mengunggah atau mengunggah ulang bukti transfer, berisi nomor invoice, nama klien, paket, nominal, waktu unggah (WIB), dan tombol ke tab Order. Email dikirim ke semua admin yang berhak membuka tab Order. Foto bukti tidak dilampirkan; admin membukanya dari panel seperti biasa. Template dapat dipratinjau di halaman Email admin.
47. (4 Nov) Thumbnail katalog tema (gambar mobile dan desktop di wizard dan halaman demo) kini dibuat otomatis oleh server: setiap tema builder disimpan saat aktif atau diterbitkan, server memotret halaman demonya. Di Demo Studio ada tombol "Buat Thumbnail Otomatis" untuk tema aktif mana pun, misalnya setelah mengganti foto demo, dengan status menunggu, sedang diproses, selesai, atau gagal beserta penyebabnya. Thumbnail yang diunggah manual tetap dipakai; kosongkan slotnya untuk beralih ke hasil otomatis.
48. (4 Nov) Menu bawah (dock) pada tema aeterna, verona, burgundy-royale, dan starlit-dreams tidak lagi berkedip terus-menerus, dan labelnya (Home, Mempelai, Acara, dan seterusnya) tetap tampil, baik di HP maupun di panel kanan desktop. Thumbnail otomatis kini dipotret setelah layar pembuka selesai dimuat, sehingga tidak lagi menangkap layar pemuat.
49. (4 Nov) Pengaturan Midtrans mengikuti halaman Access Keys Midtrans yang baru: tiap slot (Sandbox dan Produksi) berisi Client Key, Server Key (untuk membuat dan mengecek transaksi), dan Signature Secret Key (untuk memastikan notifikasi pembayaran benar-benar dari Midtrans). Membuat Server Key baru atau merotasi kunci di dashboard Midtrans tidak lagi membuat pembayaran QRIS gagal tercatat lunas, asalkan kedua kunci diisi sesuai dashboard. Bila Signature Secret Key dikosongkan, Server Key yang dipakai (nilainya sama selama belum pernah membuat Server Key baru).
50. (4 Nov) Halaman pembayaran QRIS: sisa waktu langsung tampil, kotak QR menampilkan tanda memuat alih-alih kotak putih kosong, ada tombol "Simpan QR" untuk klien yang membayar dari HP yang sama (QR disimpan sebagai gambar lalu diunggah di aplikasi e-wallet atau m-Banking), dan setelah pembayaran masuk klien melihat "Pembayaran Diterima" sebelum diarahkan ke Studio.
51. (5 Nov) Bingkai foto berjendela di Theme Builder (mis. bingkai paviliun bambu Bugis di foto mempelai) tidak lagi tertarik memanjang saat foto mempelai berbentuk portrait. Bingkai selalu tampil dengan proporsi aslinya, dan foto dipotong pas mengikuti jendela bingkai.
52. (5 Nov) Animasi buka sampul kembali tampil di 29 tema (antara lain tema daerah Bugis/Makassar/Toraja, aeterna, verona, burgundy-royale, starlit-dreams, festivo, kalandra-birthday, cendekia, sinergi, al-fariz, al-khalid) dan di tema buatan Theme Builder: sampul bergeser atau memudar dulu sebelum hilang, tidak lagi lenyap seketika. Pada HP dengan setelan Kurangi Gerakan, beberapa tema tetap membuka sampul tanpa animasi.
53. (5 Nov) Admin dapat memilih jenis acara yang menerima undangan baru (Pengaturan > Operasional). Klien baru hanya melihat jenis acara yang dicentang dan memiliki tema aktif; bila hanya Pernikahan, pilihan itu langsung terpilih. Beranda, halaman paket, dan katalog demo hanya menyebut jenis acara yang aktif. Undangan yang sudah dibuat tetap bisa diedit dan diterbitkan.
54. (5 Nov) Pilihan "Sampul di desktop" di Theme Builder dihapus. Sampul desktop tema builder kini sama dengan tema lain: tampil di kolom undangan bila klien hanya mengunggah cover HP, dan layar penuh bila klien mengunggah cover desktop (landscape).
55. (5 Nov) Sepuluh tema baru untuk acara non-pernikahan, dua per jenis acara: Balonku dan Gala (ulang tahun), Nur dan Sakinah (khitan), Mungil dan Barakah (aqiqah), Laurel dan Akademia (wisuda), Forum dan Temu (gathering). Setiap tema punya ilustrasi sendiri yang mengikuti warna tema, misalnya balon udara, kipas art-deco, mihrab dan lentera, bulan dan awan, rangkaian laurel, atau bentuk geometris. Undangan tetap tampil utuh walau klien belum mengunggah foto; bila klien mengunggah, foto klien yang tampil.
56. (5 Nov) Builder tidak lagi menawarkan gambar kapal phinisi dan buket bunga starlit-dreams sebagai bingkai foto pasangan; rongga kecil di dalam gambarnya sebelumnya terbaca sebagai jendela foto. Delapan tema pernikahan (Kalandra, Prameswari, Dillalucky, Ameera, Wave, Aurelia, Papercut, Artisan) tidak lagi menampilkan "/" sendirian di sampul saat tanggal acara belum diisi.
57. (5 Nov) Halaman "Memverifikasi Pembayaran" setelah Snap kini juga mengenali nomor order yang dikirim Midtrans lewat Redirection URL dashboard, sehingga klien tetap otomatis diarahkan ke setup setelah lunas; status lunas tetap hanya dari server, bukan dari alamat halaman.
58. (8 Nov) Penyempurnaan menyeluruh Theme Builder: (1) seluruh 49 elemen teks, sapaan sampul, tombol buka undangan, tombol simpan kalender, jadwal, kisah, dan penutup kini dapat dipilih serta digeser/diatur ukurannya di pratinjau; (2) seksi Pembuka (Home) dan Mempelai/Profil memiliki varian "Latar foto penuh" (`backdrop`) yang menjadikan slot media sebagai background penuh ber-scrim gradasi; (3) bingkai ornamen di seksi mana pun dapat diisi langsung dengan slot media klien (`Foto Pembuka (Home)`, `Foto Mempelai`, `Foto Sampul`, `Foto Penutup`) yang otomatis mengikuti lubang transparan bingkai dengan pemotongan poligon (`clip-path`) presisi; (4) tema master bawaan (tulisan tangan) dilindungi dari penimpaan berkas asli dan menyediakan tombol "Clone to Builder" (`/admin/theme-builder?from=<id>`) untuk menyalin palet, huruf, tekstur, ornamen budaya/bunga per seksi, dan bingkai foto sebagai draf tema builder baru; (5) seluruh gambar yang diunggah (PNG, WebP, JPEG) tampil di pemilih Tekstur latar dan Media bawaan; (6) Kustomisasi Model Seksi Modular untuk Galeri (`grid`, `masonry`, `carousel`, `polaroid`), Jadwal Acara (`cards`, `timeline`, `minimal`), Kisah Cinta (`timeline`, `cards`, `minimal`), dan Tanda Kasih (`cards`, `tabs`, `minimal`) yang terhubung langsung ke render Theme Engine; (7) Urutan seksi halaman (`sectionOrder`) yang dapat ditukar secara bebas termasuk posisi Galeri Foto.
59. (9 Nov) Theme Builder Unlimited 3.0, Peralatan Studio Lengkap & Audit Integritas Builder: (1) pilihan Sistem Navigasi (`dock` melayang bawah, `drawer` tombol kapsul melayang `button.lux-drawer-toggle` kanan atas yang membuka/menutup panel laci bernomor `.drawer-open`, `none` tanpa menu); (2) pilihan Wadah Tamu Sampul (`box`, `pill`, `underline` garis bawah minimalis, `hidden` sembunyikan kotak tamu) dan Format Tanggal Sampul (`inline`, `split` berbingkai garis atas-bawah dengan segmen `DD / MM • YYYY` otomatis pada tema pernikahan); (3) varian Mempelai Editorial (`editorial` zig-zag foto dan teks bersilang), Gaya Garis Pemisah (`line`, `none`, `ornate`, `gradient`), Gaya Tombol Global (`buttons`: `solid`, `outline`, `glass`, `minimal`), Permukaan Kartu Global (`cards`: `solid`, `glass`, `outlined`, `flat`), serta Kerapatan Vertikal Antar-Seksi (`spacing`: `normal`, `compact`, `airy`); (4) slider Opasitas Tekstur Latar (`textureOpacity` 10%–100%) yang hanya mengatur kepekatan motif bawaan tema tanpa meredupkan foto latar unggahan klien, ditambah slider Gelap Lapisan Foto / Scrim Sampul & Penutup (`scrimOpacity` 10%–90%); (5) kendali Mikro-Tipografi per blok (`font` peran huruf Heading/Body/Script maupun font spesifik katalog/Google Font `"g:<Family>"` yang di-bundle otomatis oleh `googleFontIds(spec.fonts, spec.blocks)`, `transform` kapitalisasi, `italic`, `weight` ketebalan 300/400/600/700, `lineHeight` tinggi baris `0.85`–`2.2`, dan `color` token warna palet dinamis); (6) Cermin Vertikal Ornamen (`flipY`), tombol 1-klik **Pasang ke 4 Sudut Seksi** (`fillFourCornersOrnament`), salin ornamen ke seksi lain / semua seksi isi (`copyOrnamentToSections`, `copySectionOrnamentsToAllFlow`), serta fitur **Salin/Tempel Gaya Blok & Samakan ke Semua Serupa** (`peerBlocksForRole`) untuk menyamakan gaya seluruh judul seksi, eyebrow, subjudul, atau label mempelai dalam 1 klik; (7) perbaikan sinkronisasi varian Galeri/Acara/Hadiah pada kelima jenis acara satu nama, pembatasan auto-hide monogram sampul hanya untuk keluarga pernikahan, deteksi otomatis varian warisan (`coverDate`, `guestCard`, `dividers`, `buttons`, `cards`) saat menyalin tema lama, perbaikan ID varian di `BlockInspector`/`BuilderPreview`, perbaikan dropdown "Salin dari tema bawaan…" di kanvas builder agar memakai `?from=`, serta penyaluran label bawaan `groomRole`/`brideRole` ke pratinjau dan render undangan pernikahan.
60. (10 Nov) Alat Desain Bebas Theme Builder: (1) Latar per seksi (`sectionStyles`) dengan warna token palet (`none`, `light`, `dark`, `primary`, `secondary`, `accent`, `card`), gradasi (`solid`, `fade-down`, `fade-up`, `radial`, `diagonal`), gambar latar seksi dari pustaka latar/unggahan beserta tingkat tembus 10–100%, dan nada teks (`auto`, `light`, `dark`) yang mengganti warna teks, teks kecil, kartu, dan tombol di dalam seksi; Penutup hanya memakai latar ini bila klien tidak memasang foto penutup; (2) Warna tambahan opsional (`paletteExtra`: teks kecil seksi, judul seksi, garis pemisah, permukaan kartu) yang disimpan sebagai variabel `:root`; (3) Nilai bebas kartu dan tombol (`surface`: tebal garis kartu 0–4px, sudut kartu 0–40px, bayangan `none`/`soft`/`deep`, sudut tombol 0–40px, tombol kapsul) yang menimpa varian kartu/tombol; (4) Seksi teks bebas (`freeSections`, maks. 3) berisi teks kecil, judul, dan isi multi-baris dengan perataan dan latar sendiri, disisipkan sesudah seksi pilihan (kecuali Penutup) dan dapat disunting klien di Studio sebagai `customLabels.free1Eyebrow`/`free1Title`/`free1Body` dan seterusnya; (5) CSS kustom (≤ 8000 karakter) yang dipasang paling akhir dan wajib memakai token palet (ditolak: `<`, `{{`, `@import`, `url()`, `expression(`, `javascript:`, hex/rgb/hsl, kurung tidak seimbang). Pendukung: ekspor tema membawa gambar latar seksi unggahan; `storedVariant` membatasi varian galeri satu nama ke id katalog; Studio "Urungkan Semua" memuat ulang iframe pratinjau.
61. (10 Nov) Struktur & Gerak Theme Builder: (1) Letak hitung mundur (`countdownPlacement`: `section`, `events` di dalam seksi Acara di atas jadwal, `opening` di Home), dipindah tanpa digandakan dan ditolak di dalam Acara saat jadwal dipindah ke Home; (2) Seksi teks bebas berfoto (gambar pustaka/unggahan atau slot foto klien, bentuk `rect`/`wide`/`arch`/`circle`, di atas atau di bawah teks; slot Foto Home dan Foto Penutup hanya tampil setelah klien mengunggah) dan berkartu (maks. 4 kartu, label klien `customLabels.free1Card1Title` dan seterusnya), serta animasi per seksi bebas; (3) Tata letak desktop (`desktopLayout`: `split`, `split-left`, `wide` 600px, `centered` 520px tanpa panel foto); (4) Animasi per seksi (`sectionAnimations`) dan kecepatan animasi (`animationSpeed`: `slow`, `normal`, `fast`); (5) Clone to Builder lebih setia: hitung mundur di dalam seksi acara, judul seksi kapital, warna eyebrow/judul/garis dari `:root` master bila terbaca di kanvas clone, dan kanvas gelap dari luminans latar `body`.
62. (10 Nov) Theme Builder lengkap: (1) Penumpangan seksi umum (`sectionNesting`: Mempelai/Acara/Kisah/Galeri/RSVP ke dalam Pembuka/Mempelai/Acara/Kisah/RSVP/Penutup, tanpa rantai), dengan pencarian `<section>` seimbang yang sekaligus memperbaiki seksi bebas yang ikut masuk ke Acara saat hitung mundur menumpang; (2) Seksi bebas berkutipan (`quote`), bergaleri mini dari foto galeri klien (`gallery`, 2–6 foto, token `luxGalleryPhoto1..6`), dan bertombol peta lokasi (`mapButton`, token `luxPrimaryMapUrl`) untuk semua jenis acara; (3) Preset animasi tambahan `drop`, `grow`, `flip`, `swing`, `slide-right`; (4) Pratinjau langsung untuk latar seksi, kartu/tombol, tata letak desktop, animasi, dan CSS kustom lewat `lib/themeBuilder/designCss.ts` tanpa render ulang server; (5) Template awal siap pakai (`majalah-gelap`, `klasik-krem`, `adat-emas`, `botani-sage`, `minimal-modern`) yang mempertahankan teks dan media bawaan; (6) Isian "Teks Seksi Tambahan Tema" di Form Data Studio (`freeTexts` dari `GET /api/public/themes`), dibuang saat tema berganti seperti teks hias; (7) Clone mengenali hitung mundur strip sebagai varian `minimal`.
63. (10 Nov) Tokenisasi master tema (Fase 0 Varian Tema): seluruh 54 master tulisan tangan memakai variabel `:root` untuk warna berwarna (`--lux-c-<hex>`, 1.071 kemunculan) dan huruf (`--lux-font-*`, 860 deklarasi) lewat `scripts/tokenize-masters.ts` / `lib/themeTokenize.ts`; hitam/putih netral, warna di skrip, dan atribut SVG tetap. Tampilan terbukti identik (perbandingan computed style 0 selisih, 54 master × 375/1440 px) dan piring undangan klien tidak disentuh. Varian Tema (override warna/huruf master induk sebagai tema baru) dibangun di fase berikutnya.
64. (10 Nov) Varian Tema (Fase 1–3): kolom `Theme.masterOverrides` (migrasi `20261110100000_theme_master_overrides`) bersama `Theme.parentTheme`; render varian memakai master induk + `<style id="lux-master-overrides">` yang ikut dibekukan ke piring undangan; teks, data demo, dan musik dari induk; editor admin `/admin/theme-variants` (warna per kelompok nilai asli, huruf per keluarga dari katalog lokal atau Google Fonts, pratinjau langsung HP/Desktop, simpan draf, terbitkan, hapus bila belum dipakai); tombol **Buat Varian** dan **Edit** (sebelumnya "Edit Varian") di katalog admin; rute `GET/POST/PUT/DELETE /api/admin/theme-variants` dengan audit `THEME_VARIANT_*`.
65. (10 Nov) Alat bantu editor Varian Tema: label pemakaian tiap warna (latar/teks/garis/bayangan/ikon) dengan urutan dari yang paling banyak dipakai dan warna tak terpakai disembunyikan; tombol **Warnai ulang dengan palet** (8 palet, terang-gelap warna asli dipertahankan); cek keterbacaan dari pratinjau yang hanya melaporkan teks yang menjadi di bawah WCAG AA akibat varian, dengan klik untuk menunjukkan teks di pratinjau. Editor varian dapat dipakai di HP/tablet; Theme Builder mulai 1024 px. Skrip `scripts/verify-master-visual.ts` (`npm run test:master-visual`) membandingkan tampilan dua versi master.
66. (10 Nov) Editor Master: tombol **Edit** pada kartu master tulisan tangan menyunting master itu sendiri di atas desain aslinya (warna, huruf, gambar bawaan pengganti, seksi yang tampil, CSS tambahan). Suntingan tersimpan di `Theme.masterOverrides` baris master, berkas master tidak ditulis, undangan yang sudah dibuat tetap beku, dan varian mewarisi suntingan master induknya. Rute `GET ?master=`, `PUT { masterId, overrides }` pada `/api/admin/theme-variants`.
67. (10 Nov) Foto uji Theme Builder: tab **Foto uji** untuk mengunggah foto contoh ke setiap slot media klien (sampul HP dan desktop mendatar, foto utama, panel kiri desktop, mempelai, penutup, latar tetap, galeri sampai 8) dan mode pratinjau **Foto uji** yang menampilkannya persis seperti unggahan klien sebelum tema diterbitkan. Foto sementara di `/uploads/builder-sim/`, dihapus cron setelah 3 hari, tidak masuk ke tema. Header builder dirapikan agar tidak ada kontrol yang tertimpa di 1024–1440 px.
68. (10 Nov) Keterbacaan master: audit kontras ke-54 master (`npm run audit:master-contrast`) kini 0 teks berat. Valente kembali ke aksen `:root`-nya (teks sampul dan label sebelumnya anggur gelap di atas hitam); balonku, buaian, mungil, temu, forum, cendekia, sinergi dirapikan dengan token warna. Huruf khas aeterna, verona, burgundy-royale, starlit-dreams, dan lagaligo kembali termuat (deskriptor `@font-face` sempat menjadi `var()` sejak tokenisasi).
69. (10 Nov) Gambar OG baru: `public/assets/brand/og-banner.jpg` (JPEG 1200×630, 117 KB) diganti dengan banner dua panel bermockup sampul undangan. Nama berkas tetap, jadi pratinjau tautan beranda, halaman situs lain, dan undangan tanpa foto ikut berganti tanpa perubahan kode. Berkas lama `og-banner.png` (2 MB, tidak dirujuk kode) dihapus.
70. (11 Nov) Isian "Teks Seksi Tambahan Tema" di Studio dirender komponen `FreeSectionTextFields` agar lolos aturan `react-hooks/refs` (job ESLint CI merah sejak 9 Nov); tampilan dan perilaku tetap. Data produksi: tema `badrika` dikembalikan menjadi master tulisan tangan (`builder_spec` dan `default_media` dikosongkan; sisa penyimpanan builder 8 Nov), sehingga tombol Edit-nya membuka Editor Master dan undangan baru tidak lagi mendapat sampul bawaan `bg-maroon.webp`. Riwayat revisi builder Badrika dan `git stash` lama di server dihapus setelah dicadangkan.
71. (11 Nov) Webhook Midtrans menandai log `processed` juga untuk notifikasi `pending`, `cancel`, `expire`, `deny`, dan settlement ulang untuk order yang sudah PAID; `received` kini berarti penanganan berhenti di tengah (order tidak ditemukan atau 503). Audit `npm run test:hygiene` tidak lagi salah menandai kelas `.serif` dari engine di tema Toraja, Makale, dan Rantepao.
72. (11 Nov) 25 tema berilustrasi baru untuk acara selain pernikahan (5 per jenis acara: Ulang Tahun, Aqiqah, Khitan, Wisuda, Gathering), dibuat sebagai draf nonaktif agar bisa disunting pemilik di Editor Master. Di desktop, sampulnya tampil layar penuh dengan komposisi mendatar sendiri selama klien belum mengunggah foto sampul. Ilustrasinya juga masuk daftar elemen Theme Builder sebagai gambar WebP berwarna tetap. Di Studio, slot media yang belum diisi menampilkan thumbnail "Bawaan tema" berupa ilustrasi yang akan tampil, sehingga klien tahu gambar mana yang dipakai bila tidak mengganti.
73. (11 Nov) Theme Builder: sampul desktop bisa disimpan sebagai Split atau Layar penuh. Pada layar penuh admin memilih gambar sampul landscape bawaan (slot Cover Pembuka Desktop, bisa diganti klien) dan merapikan posisi teks sampul khusus desktop; posisi untuk tampilan split diatur terpisah dan tidak mengubah tampilan HP. Bila klien mengunggah foto sampul portrait, sampul desktop otomatis split dengan posisi split.
74. (11 Nov) Studio klien dan Studio Demo admin menampilkan gambar bawaan tema di slot yang belum diisi, termasuk latar belakang global yang ditulis di desain tema (misalnya latar bunga Aurelia), sehingga terlihat gambar apa yang dipakai sebelum menggantinya. Slot yang memang tidak punya gambar bawaan tetap bertuliskan belum ada gambar.
75. (11 Nov) Mode Master (Tahap 1): tema yang sudah ada, termasuk tema tulisan tangan lama dan 25 tema berilustrasi, bisa ditata tanpa blueprint dan tanpa menimpa berkas aslinya. Admin mengklik elemen apa pun di pratinjau (teks, foto, potongan ilustrasi), lalu menggeser, mengubah ukuran, memutar, atau menyembunyikannya, dengan posisi HP dan desktop terpisah, serta bisa memilih sampul desktop layar penuh. Tahap berikutnya: tambah ornamen, seksi bebas, dan latar per seksi ke tema yang sudah ada.
76. (11 Nov) Mode Master Tahap 2–3: pada tema yang sudah ada admin dapat menempel ornamen dari pustaka ke seksi mana pun (diseret di pratinjau), menambah seksi bebas berisi teks dan gambar sesudah seksi tertentu, memberi latar per seksi dari warna palet atau gambar dengan lapisan gelap, dan mengubah urutan seksi yang aman dipindah. Berkas tema asli tetap tidak berubah.
77. (15 Nov) Ornamen sudut tema adat bone, bulukumba, gowa, maros, soppeng, takalar, dan wajo kini rapat ke sudut layar, tanpa celah di atas, di HP maupun desktop. Ornamen bunga sampul vintage-forest kini simetris kiri-kanan dan rapat ke sudut.
78. (15 Nov) Dua tema baru bergaya liquid glass: **Hablur** untuk pernikahan dan **Biasan** untuk acara umum (juga bisa dipakai jenis acara satu nama lain). Panel kaca bening di atas latar aurora yang bergerak pelan; kilau kaca bergeser saat HP dimiringkan (izin sensor diminta saat tamu menekan Buka Undangan) atau saat kursor bergerak di desktop; tombol memantul saat ditekan; dock kaca dengan penanda yang meluncur; tepi kaca membiaskan latar di Chrome/Android. Tanpa foto, sampul dan hero desktop memakai aurora; foto klien menggantikannya. Mengikuti pengaturan "kurangi gerak" dan "kurangi transparansi" di HP tamu.
79. (16 Nov) Setiap tema pernikahan kini punya versi untuk acara satu nama (ulang tahun, khitan, aqiqah, wisuda, acara umum) dengan desain yang sama: 33 tema, berkas `<id>-acara`. Di katalog namanya sama dengan versi pernikahan; klien acara lain melihat versi satu nama, klien pernikahan melihat versi pernikahan. Seksi mempelai diganti profil tokoh, RSVP dan ucapan memakai modul acara satu nama. Scrollbar halaman dan daftar ucapan tidak lagi tampil di semua tema; halaman tetap bisa digulir.
80. (16 Nov) Demo tema acara kini menampilkan ucapan tamu yang sesuai jenis acaranya (sebelumnya ucapan pernikahan). Foto contoh demo acara umum tidak lagi bertulisan; pada 17 Nov hal yang sama berlaku untuk foto contoh demo ulang tahun, khitan, aqiqah, dan wisuda bawaan (festivo, kalandra-birthday, al-fariz, al-khalid, cendekia). Kilau kaca Hablur dan Biasan kini ikut bergerak saat HP dimiringkan di peramban Chrome yang menolak izin sensor.
81. (17 Nov) Hitung mundur di halaman demo tema tidak lagi berhenti di 00 setelah tanggal contoh lewat. Tanggal acara demo yang sudah lewat atau kurang dari 21 hari lagi digeser ke hari yang sama dalam pekan, sekitar dua bulan ke depan; tanggal yang dipilih admin di Studio Demo tetap dipakai selama masih jauh. Cron harian mengompilasi ulang demo yang berumur lebih dari 7 hari agar tanggalnya terus bergulir.
82. (17 Nov) Undangan dan demo tidak lagi "melompat" ke awal seksi berikutnya setiap kali digulir. Scroll snap wajib (`scroll-snap-type: y mandatory` + `scroll-snap-stop: always` di `public/fonts/fonts.css`, berlaku di semua master sejak 1 Sep 2026) dan snap footer di `public/css/modules.css` dihapus; tamu kini bisa menggulir bebas, termasuk di seksi yang lebih tinggi dari layar. Gulir halus menu dock (`scroll-behavior: smooth`) tetap ada. Berlaku langsung untuk undangan yang sudah terbit karena berkas CSS-nya dimuat dari server.
83. (17 Nov) Studio klien, seksi Sampul & Visual: slider **Kecerahan Foto Latar** di bawah Latar Belakang Global. Geser ke kiri untuk menggelapkan foto latar bila teks undangan sulit dibaca di atas foto yang terang, ke kanan untuk menerangkan foto yang terlalu gelap; warna teks tema tidak berubah. Pratinjau langsung berubah saat digeser, nilai tersimpan bersama seksi, dan tombol "Kembali ke normal" mengembalikan foto apa adanya. Berlaku untuk foto maupun video latar halaman; sampul dan penutup belum.
84. (18 Nov) Teks yang tidak terbaca di atas latar tema diperbaiki: Burgundy Royale kembali berlatar krem sesuai desain aslinya (judul seksi merah gelap sebelumnya hilang di tekstur merah), Makassar kembali berlatar gelap, nomor rekening dan nama di kartu Nur kini terlihat, label "Undangan Resmi", tautan galeri tamu, dan tombol siaran langsung di tema acara tradisional memakai emas tema, demo tema acara tidak lagi memakai foto latar toska milik tema lain, dan label "CHAPTER" di kisah beberapa tema lebih kontras. Pemeriksaan keterbacaan kini mengukur piksel latar yang benar-benar tampil, termasuk foto dan tekstur (`npm run audit:master-contrast-pixels`).
85. (18 Nov) Foto Sampul HP kini benar-benar tampil di Wajo, Bone, Soppeng, Gowa, Takalar, Maros, Bulukumba, dan versi acaranya; sebelumnya tertutup tekstur merah/biru bawaan tema. Saat slot sampul diisi, gambar rumah adat di tengah sampul disembunyikan agar tidak menimpa wajah; saat kosong, tekstur dan rumah adat tampil seperti biasa, dan form slot di Studio menampilkan tekstur itu sebagai "Bawaan tema". Motif garis-garis di latar Wajo dihapus. Studio Demo admin kini punya slider Kecerahan Foto Latar seperti studio klien.
86. (18 Nov) Pembaruan sistem (deploy) tidak lagi membuat panel admin dan Theme Builder macet beberapa menit: proses build berjalan dengan prioritas rendah, dan pemantau server tidak lagi me-restart aplikasi selama deploy berlangsung.
87. (18 Nov) Menyimpan di Studio Demo, Theme Builder, dan Editor Varian lebih cepat dan tidak lagi memperlambat undangan lain: demo dikompilasi sekali per simpan (bukan sekali per foto), cache Cloudflare yang dibersihkan hanya katalog, halaman demo tema itu, dan foto yang diganti, serta pemotretan thumbnail dan kompresi video berjalan dengan prioritas rendah.
88. (18 Nov) Pembaruan keamanan kerangka aplikasi (Next.js 16.4.6); tidak ada perubahan tampilan atau perilaku.
89. (18 Nov) Editor Master (Edit tema tulisan tangan): ornamen bingkai berlubang kini bisa diisi foto dari slot media klien (Foto pembuka Home, foto mempelai pertama/kedua atau foto profil utama, foto sampul, foto penutup), sama seperti di Theme Builder. Foto dipaskan otomatis ke lubang bingkai; bila klien belum mengunggah foto, bingkai tampil tanpa foto.
90. (18 Nov) Editor Master: panel Media bawaan slot untuk Sampul HP, Sampul desktop, Panel kiri desktop, dan Foto penutup. Gambar yang dipasang dipakai bila klien belum mengunggah foto ke slot itu dan tampil sebagai thumbnail "Bawaan tema" di Studio klien; berlaku untuk undangan yang dibuat atau berganti ke tema itu sesudah disimpan. Foto Home, mempelai, dan galeri tetap tidak punya bawaan.
91. (18 Nov) Editor Master: pratinjau bisa ditampilkan sebagai Contoh demo, Klien baru (tanpa unggahan, hanya media bawaan), atau Foto uji. Admin mengunggah foto contoh per slot, dan pemeriksa slot menandai slot yang fotonya tidak dipakai master, tersembunyi, tertutup, atau terlalu gelap, beserta lokasinya, sehingga masalah seperti foto sampul yang tertutup tekstur terlihat sebelum klien mengunggah.
92. (18 Nov) Foto Sampul HP klien kini terlihat di Candani, Mayang, Chronicle, Lumina, Solaria, Starlit Dreams (dan versi acaranya); sebelumnya tertutup lapisan gelap hingga nyaris hitam. Festivo dan Kalandra Birthday memakai foto sampul (foto profil hanya bila sampul kosong), dan Vintage Forest menampilkan foto Sampul desktop di layar lebar.
93. (19 Nov) Penutupan kesenjangan fitur inti, operasional Hari-H, dan keamanan platform: (1) Login alternatif Email OTP 6 digit di `/login` agar klien dari WebView Instagram/TikTok tetap dapat masuk tanpa Google OAuth; (2) Balasan Ucapan Tuan Rumah di `/dashboard/rsvp`, tombol simpan kalender Google & Apple/Outlook `.ics` per sesi, form inline Klaim Kado / Gift Registry (pengganti `window.prompt`), serta ekspor CSV Tamu/RSVP/Klaim Kado; (3) Layar Sapa TV real-time (`/:slug/welcome` & `/s/[subdomain]/welcome`, terkunci PIN petugas, tersinkronisasi lintas server lewat PostgreSQL `LISTEN/NOTIFY`); (4) Portal Mitra/Afiliasi self-service (`/partner`, login OTP email) untuk memantau pemakaian kupon dan komisi; (5) Impor daftar tamu dari file Excel `.xlsx` selain `.csv`, dukungan bahasa `Indonesia / English` pada keenam jenis acara, serta kartu Funnel Distribusi & Kehadiran Tamu dan pengingat Tamu VIP yang belum membuka undangan di dasbor klien; (6) Free Draft interaktif ber-watermark ("Coba Buat Draf Gratis", maks. 1 per akun, batas 3 foto, otomatis aktif penuh begitu pembayaran lunas dan terhapus otomatis setelah 14 hari jika tidak diaktifkan) serta pembelian undangan tambahan mandiri (`/packages?new=1` dan perbaikan status checkout multi-undangan); (7) Katalog deklarasi slot media untuk seluruh 114 tema master (termasuk perbaikan 8 master yang slotnya tertutup) agar Studio hanya menampilkan slot foto yang benar-benar tampil; (8) Penerapan CSP enforced berbasis nonce per permintaan pada rute aplikasi klien/publik dan kartu Telemetri CSP di tab Monitoring Admin.
94. (19 Nov) Penguatan cache memori (L1) untuk ketahanan lonjakan traffic tinggi: pengecekan versi HTML terbit (`render_versions`) di-cache 10 detik di RAM (langsung diperbarui saat terbit ulang), halaman galeri dan detail portofolio R2 di-cache 5 menit di RAM (otomatis dibersihkan beserta cache Cloudflare saat admin menambah/menghapus portofolio), dan pencatatan kunjungan tamu (`/api/public/visit`) men-cache status undangan terbit selama 60 detik agar tidak membebani database dan R2 secara berulang.
95. (19–20 Nov) Theme Builder — penyempurnaan responsivitas Mobile/Desktop 1:1 & kelengkapan peralatan authoring: (1) pergeseran blok memakai piksel proporsional kanvas (`unit: "px"` dengan `--lux-ux`/`--lux-uy`) disertai skala responsif otomatis `<375px` / layar pendek `<=670px` dan perbaikan blueprint starter agar kolom isi undangan Desktop split (460 px) berskala 1:1 dengan Mobile (375 px) tanpa tabrakan judul; (2) kontrol tata vertikal Sampul (`coverAlign`), penjangkaran kalimat sapaan di atas kartu tamu (`coverSubtitlePos`), dan tata vertikal Pembuka (`openingAlign`) agar teks tidak perlu diseret ekstrem; (3) peralatan **Efek lapisan foto** di tab Warna (`scrimOpacity`, `scrimStyle` 5 gaya gradasi, dan `vignette` tepi foto 0–85% berbasis token palet dinamis, plus gradasi seksi `vignette`) yang berlaku pada Sampul, Panel Kiri Desktop, Penutup, dan Pembuka/Mempelai mode Latar 100vh; (4) kunci slot foto klien per tema di tab **Terbit -> Slot foto klien** (`disabledMediaSlots`, otomatis menyembunyikan slot terkunci di Studio klien sambil mempertahankan media bawaan tema), kunci lapisan ornamen (`locked`), tombol **Teks panjang** (simulasi nama 2–3 baris & nama tamu panjang), dan pemeriksa keterlihatan slot di tab **Foto uji**; (5) tombol `HP kecil 320` dihapus dan diganti jendela pratinjau yang dapat ditarik bebas tepi kanan/bawah/sudutnya lengkap dengan preset cepat (`320`/`375`/`390`/`430` di Mobile; `1024`/`1280`/`1440` di Desktop) + `Reset`, header atas dirapikan menjadi 1 baris (52 px) dengan toolbar pratinjau tersendiri dan bar `Lompat` utuh. Tema builder lama bersatuan `%` tetap kompatibel; ke-114 tema master tulisan tangan tidak terpengaruh.
96. (20 Nov) Penyeragaman autentikasi Email & Kata Sandi untuk Portal Klien (`/login`) dan Portal Mitra (`/partner`): masuk maupun **Daftar Akun** klien mendukung **Google OAuth** langsung (dengan pemeriksaan `email_verified` dan normalisasi email huruf kecil) serta Email + Kata Sandi, sedangkan kode OTP 6 digit email dipakai hanya untuk verifikasi **Daftar Akun** via email (akun baru dibuat setelah OTP diverifikasi) dan **Lupa Kata Sandi** (termasuk akun lama Google yang ingin menambah kata sandi). Di Portal Mitra (Opsi A — kurasi admin), mitra masuk menggunakan Email + Kata Sandi, sedangkan OTP 6 digit dipakai khusus untuk **Aktivasi Akun** pertama kali (bagi email mitra yang sudah didaftarkan admin di tab Marketing) dan **Lupa Kata Sandi**. Seluruh alur permintaan dan input OTP mengingatkan pengguna untuk memeriksa kotak masuk (Inbox) maupun folder Spam/Junk.
97. (20 Nov) Pencairan komisi mitra dengan bukti transfer dan email otomatis: di tab **Pemasaran & Afiliasi** → **Mitra Afiliasi**, modal **Payout** kini dilengkapi pilihan metode pembayaran, nomor referensi transfer, dan unggah bukti transfer (JPG/PNG/WEBP/PDF maks. 5MB) yang otomatis masuk ke pengeluaran `MARKETING` Tab Finance. Selesai dikonfirmasi, sistem otomatis mengirim email rincian pencairan beserta lampiran bukti transfer ke alamat email mitra. Baik admin (sub-tab **Riwayat Pencairan**) maupun mitra di Portal Mitra (`/partner`, tabel **Riwayat Pencairan Dana**) dapat melihat dan mengunduh ulang bukti transfer untuk pencairan penuh maupun sebagian secara privat.
98. (20 Nov) Pembenahan menyeluruh mode Draf Gratis (Free Trial 14 Hari), pemilihan jenis acara, isolasi subdomain/custom domain, dan penguatan keamanan: (1) calon klien yang mencoba **Draf Gratis** di `/packages` kini memilih jenis acara (Pernikahan atau Non-Wedding: Ulang Tahun, Khitanan, Aqiqah, Wisuda, Gathering) sebelum masuk Studio, masih bisa menggantinya lewat tombol **Ganti Jenis Acara** selama belum mengaktifkan paket, dan ketika paket dilunasi, URL sementara `draf-xxxxxxxx` otomatis dikonversi menjadi URL kanonikal nama peserta & tanggal acara beserta subdomain awal pernikahan; (2) Dasbor Klien, Studio, Pengaturan, dan Moments tidak lagi menampilkan status paket `Serenade` ataupun modal `Upgrade` berharga selisih pada Draf Gratis — status tampil **Draf Gratis** dengan seluruh tombol mengarah ke `/packages` (kartu Subdomain Pengaturan tetap mengizinkan cek ketersediaan nama sambil menampilkan tombol **Aktifkan Paket untuk Klaim**); (3) panel Admin kini menandai klien & undangan uji coba secara jelas (**Draf Gratis (Trial)** di Daftar Klien dan Invitation Projects, terpisah dari klien berbayar), sementara badge item paket pada invoice kedaluwarsa/belum lunas di Daftar Transaksi memakai warna netral (hijau hanya saat Lunas); (4) penguatan teknis lintas modul: isolasi custom domain (`404` untuk rute platform + invalidasi instan cache resolusi domain kustom & cek kapabilitas `guest_memories`), `/robots.txt` & `/sitemap.xml` pada subdomain/custom domain, redirect `/payment`/`partner.*` ke apex, proteksi `DRAFT` pada endpoint publik RSVP/Memories/Gift-Claim/Sharemoment, validasi DB pada SSE memories, autentikasi cek subdomain, batas 3 foto Draf Gratis di R2, validasi `fraud_status` & nominal pada verifikasi Midtrans, proteksi hapus/ubah nominal pengeluaran payout mitra di Finance + alokasi FIFO komisi pada pencairan sebagian, serta pencabutan sesi mitra (`sessionVersion`) & sesi klien (`pwdTag`) pasca reset kata sandi dan keunikan email mitra.
99. (20 Nov) Pintasan **"Gunakan Tema Ini"** dari Etalase Portofolio (`/portfolio`) & Katalog Tema (`/demo`) langsung ke Draf Studio: (1) saat admin mengkurasi undangan ke portofolio, `metadata.json` kini turut menyimpan `eventType` (dengan fallback `Theme.eventType` untuk portofolio lama), dan kartu di `/portfolio` menampilkan nama tema, badge jenis acara (`Pernikahan`, `Ulang Tahun`, `Khitanan`, `Aqiqah`, `Wisuda`, `Gathering`), filter jenis acara & gaya desain, serta tombol **Gunakan Tema Ini** (hanya muncul bila tema masih aktif dan jenis acaranya dibuka); (2) baik dari `/portfolio` maupun `/demo`, tombol **Gunakan Tema Ini** mengarahkan ke `/packages?theme=<id>&event=<eventType>` (jika pengunjung belum masuk akun, `proxy.ts` dan `/login` meneruskan `callbackUrl` relatif melalui `safeInternalCallbackUrl` seusai login Google maupun Email/OTP); (3) untuk klien yang belum memiliki undangan, tema `WEDDING` langsung membuat Draf Gratis bertema tersebut dan masuk ke Studio tanpa klik tambahan, sedangkan tema Non-Wedding membuka modal pemilih jenis acara Non-Wedding dengan jenis acara portofolio/katalog terpilih sebagai *default*; bila klien sudah memiliki draf undangan (Draf Gratis maupun draf berbayar yang belum terbit), sistem menampilkan konfirmasi ganti tema pada drafnya sambil mempertahankan teks/kutipan yang sudah disunting klien.
100. (20 Nov) Perbaikan visual & akurasi mockup 1:1 pada Landing Page (`/`) + keamanan akun mandiri: (1) tipografi editorial `Cormorant Garamond` dan `DM Sans` dimuat secara *self-hosted* lewat `next/font/google`; (2) seksi **Pengalaman** menampilkan tangkapan layar asli produk 1:1 (*RSVP* & *Guest Camera* di bingkai ponsel portrait, *QR Check-in* & *Memories* di bingkai tablet landscape) dengan efek kedalaman 2.5D halus tanpa teks tumpang tindih; (3) seksi **Studio Mandiri** menampilkan palet terang *Warm Ivory* sesuai Studio Klien asli beserta perbaikan judul desktop dan tata letak mobile bebas terpotong; (4) perbaikan kontras tombol *Coba Draf Gratis* di penutup halaman, penambahan tombol pilih paket di kartu harga, kartu gaya yang dapat diklik langsung ke katalog `/demo`, strip editorial 3 kartu portofolio nyata di bawah seksi gaya, serta kartu **Ubah/Buat Kata Sandi Akun** di `/dashboard/settings` (terproteksi terhadap mode Remote Admin).
101. (21 Nov) Perombakan penuh ke arsitektur **3 Kategori Undangan Terisolasi**, penghapusan bersih 33 tema duplikat `*-acara`, ganti sub-acara Personal di Studio klien, dan salin lintas kategori 2 arah di Theme Builder: (1) seluruh undangan dan tema dibagi tegas ke 3 kategori yang tidak dapat saling meminjam tema lintas kategori — **Pernikahan** (2 profil mempelai, 34 tema), **Personal & Keluarga** (1 profil tokoh + orang tua: Ulang Tahun, Khitanan, Aqiqah, Wisuda — 37 tema), dan **Acara & Event Umum** (non-personal tanpa nama orang tua: Grand Opening, Seminar, Workshop, Launching, Reuni, Corporate, Halal Bihalal, Syukuran — 10 tema, dengan pengaman mesin agar nama orang tua tidak pernah tercetak); (2) ke-33 tema duplikat `*-acara` (berkas master HTML, demo, peta tema, katalog slot, baris database, dan utilitas sinkronisasi) dihapus bersih sehingga katalog hanya memuat 81 desain unik tanpa nama kembar; (3) etalase `/demo` kini menampilkan 4 tab utama (`Semua` · `Pernikahan` · `Personal & Keluarga` + chip sub-filter `Ulang Tahun/Khitanan/Aqiqah/Wisuda` · `Acara & Event Umum`), sementara Setup Wizard, modal `/packages`, dan modal Studio menampilkan tepat 3 kartu kategori utama (pilihan sub-acara Personal berupa chip ringkas tanpa kartu besar); (4) klien kategori **Personal & Keluarga** dapat mengganti sub-acara (`Ulang Tahun` ↔ `Khitanan` ↔ `Aqiqah` ↔ `Wisuda`) langsung di Studio selama status masih `DRAFT` (baik Draf Gratis maupun berbayar) tanpa kehilangan tema terpilih maupun data tokoh & orang tua yang sudah diisi; (5) di Theme Builder, admin dapat menyalin desain tersimpan ke kategori lain secara 2 arah (`2 Profil ↔ 1 Profil`) dengan ID & nama baru yang berbeda sebagai draf independen untuk didesain ulang, lengkap dengan pemilih pratinjau `Uji:` pada tema Personal & Keluarga.
102. (21 Nov) Audit & perbaikan menyeluruh 36 bug lintas modul: (1) Audit Pra-Rilis (`/dashboard/settings`) kini mendukung penuh `PROFILE_PHOTO`/`EVENT_PHOTO`, mematuhi deklarasi slot `Theme.mediaSlots` (`disabledMediaSlots`), dan menampilkan label seksi cerita sesuai kategori acara; (2) Sinkronisasi tema admin menyelaraskan `isHealthValid` non-wedding dan pemindahan kategori tema ikut memindahkan file master & membersihkan cache template; (3) Aktivasi custom domain admin mewajibkan order berstatus `PAID`, mengecek konflik domain, dan menyegarkan cache resolusi domain secara instan (termasuk saat klien menautkan/melepas custom domain atau admin mengubah status siklus hidup undangan); (4) Theme Builder menyegarkan piring undangan `DRAFT` saat tema disimpan, mendukung "Mulai dari tema lama" & salin lintas kategori dari master tulisan tangan, serta mengonversi penuh `freeSections`/`coverDesktop`/`disabledMediaSlots`/ornamen saat ganti jenis acara; ganti tema `WEDDING` membangun piring baru secara eager; (5) Pergantian sub-acara mempertahankan `showStory` & label suntingan klien, pergantian kategori draf memigrasikan nama peserta & foto profil utama, Buku Tamu WA/kalender `.ics`/pesan konflik RSVP/Demo Studio/Sharemoment/OG preview kini 100% akurat untuk kategori `PERSONAL` & `EVENT`; (6) Perpanjangan galeri mereset `retentionWarningSentAt` agar peringatan H-3 tetap terkirim, bundle `UPGRADE + MEMORIES_TOPUP` menghitung ulang milestone berdasarkan tier baru, upload memori tamu menegakkan kuota sesi & klaim email milestone secara atomik di dalam advisory lock, dan arsip/hapus klien membersihkan media, direktori lokal, serta artefak `data/drafts/` secara menyeluruh.
103. (21 Nov) Rekonstruksi Arsitektur Opsi B: (1) **Eliminasi total Theme Variants (`parentTheme`)** — seluruh tema berdiri sendiri 100% tanpa hubungan induk/anak (setiap desain baru adalah tema independen dengan berkas master `.html` sendiri); kolom `Theme.parentTheme`, endpoint `/api/admin/theme-variants`, halaman `/admin/theme-variants`, `ThemeVariantEditor.tsx`, `lib/themeVariants.ts`, `lib/themeVariantCss.ts`, dan tombol **Buat Varian** dihapus bersih; (2) **Editor Master Mandiri** — penyuntingan tema tulisan tangan dipindahkan ke `/admin/master-editor`, `/api/admin/master-editor`, `MasterEditor.tsx`, `lib/masterEdits.ts`, dan `lib/masterOverrideCss.ts`; (3) **3 Blueprint Native Mandiri** — folder `themes/_blueprints/single-name/` dihapus, Theme Builder memakai langsung `wedding/starter-blueprint.html`, `personal/starter-blueprint-personal.html` (1 profil + orang tua + `#story` native), dan `event/starter-blueprint-event.html` (non-personal murni tanpa `couple-parents-1` + `#story` native), disertai proteksi anti-duplikasi `#story` di `renderTemplate.ts`; (4) **Slot Media Kanonikal Tanpa Fallback Warisan `GROOM_PHOTO`** — 47 entri `PERSONAL`/`EVENT` di `lib/themeMediaSlotsCatalog.json` dimigrasikan ke `PROFILE_PHOTO`/`EVENT_PHOTO` dan seluruh fallback `GROOM_PHOTO` pada mode non-wedding dihapus dari engine, builder, Studio, dan Audit Pra-Rilis.
104. (21 Nov) Isolasi Ketat 3 Mode di Klien, Penyatuan Pergantian Mode Draf, & Pembersihan Total Arsitektur Biner Lama: (1) **Isolasi Katalog Tema Klien Tanpa Cross-Mode** — di Setup Wizard Step 3 maupun Studio Seksi 1, klien hanya melihat dan memilih tema milik mode acaranya sendiri (`WEDDING`, `PERSONAL`, atau `EVENT`) tanpa tab jelajah atau popup lintas mode; bila klien tertarik menggunakan desain dari mode lain, tampil catatan kontak CS (`/contact`) agar Admin dapat menyalin & mengadaptasi desain tersebut ke mode tujuan lewat Theme Builder; (2) **Satu Aksi Pergantian Mode Draf (`CHANGE_INVITATION_MODE`)** — selama undangan berstatus `DRAFT` (baik Draf Gratis maupun berbayar), klien dapat mengganti mode acara secara eksplisit lewat tombol **Ubah Mode Acara** (Setup) atau **Ganti Mode Acara** (header Studio), dan terkunci permanen pasca publikasi; (3) **Penamaan Fungsi & Kontrak 3 Mode Transparan** — konsep biner lama (`BuilderFamily`, `builderFamilyOf`, `applySingleNameContract`) dihapus dan diganti kontrak per mode (`blocksForMode`, `sectionsForMode`, `textsForMode`, `layoutStylesForMode`, `ornamentMediaSlotsForMode`, `finalizePersonalData`, `finalizeEventData`, `isThemeInMode`, `extractPrimaryParticipant`), seluruh berkas sisa istilah varian/single-name diganti nama secara akurat (`masterReadability.ts`, `masterColorTools.test.ts`, `builderModes*.test.ts`, `modeLabels.test.ts`), dan seluruh entri demo `PERSONAL`/`EVENT` dimurnikan dari warisan kunci pernikahan/6-acara (`groom*`, `bride*`, `child*`, `baby*`, `graduate*`).
105. (21 Nov) Audit Menyeluruh Pasca Rekonstruksi & Uji Integrasi Database Penuh (16 perbaikan nyata): (1) perbaikan migrasi SQL slot media non-wedding (`"eventType"` + migrasi `invitations.theme_media_slots` & `media."mediaSlot"`) dan verifikasi langsung di `luxenary_test` (81 tema sinkron 1:1 Disk/Katalog/DB, 0 kolom `parentTheme`, 0 `GROOM_PHOTO` pada `PERSONAL`/`EVENT`); (2) penambahan `subEvent` pada 5 rute API daftar undangan/onboarding/portofolio/subdomain serta penyempurnaan format nama tampilan `resolveInvitationDisplayName`; (3) pemisahan penuh Admin Demo Studio ke 3 mode (`WEDDING`: mempelai pria & wanita; `PERSONAL`: tokoh utama + orang tua opsional + foto `profile`; `EVENT`: judul & penyelenggara acara + foto `event` tanpa orang tua); (4) sinkronisasi penuh state `handleSwitchSubEvent` & tombol `Ganti Mode Acara` Draf Gratis di Studio klien, pelengkapan label `PROFILE_PHOTO`/`EVENT_PHOTO` di panel Terbit Theme Builder, penghilangan render 2 `<img>` bertumpuk pada bingkai ornamen Editor Master (`lib/masterLayout.ts`), pemulihan invarian piring beku `invitation_drafts` saat admin menyunting tema, pencegahan injeksi kutipan pernikahan pada `scripts/sync-themes.ts` non-wedding, pembaruan slot audit `scripts/audit-slot-visibility.ts`, pembersihan berkas uji yatim, dan penutupan koneksi pool PG pada 8 tes integrasi. Terverifikasi lolos penuh `tsc --noEmit`, `eslint --max-warnings=0 .`, `test:hygiene`, `next build`, dan 169/169 berkas Vitest non-`pg_dump`.
106. (21 Nov) Perbaikan Bug Routing Portofolio & Uji E2E Menyeluruh 14 Fase Frontend Chrome + Backend (`140/140` Lulus): menghapus rewrite warisan `/portfolio/{slug} → .html` di `proxy.ts` agar `/portfolio/[slug]` langsung dilayani route handler (memperbaiki 404 pada R2 dan 500 `ECONNRESET` pada `next start` lokal), menambahkan `app/portfolio/assets/[slug]/[file]/route.ts` untuk penyajian aset kloningan portofolio runtime lokal (ETag `304`, MIME whitelist, proteksi path traversal), menambah tes regresi di `__tests__/unit/subdomainProxy.test.ts`, dan memverifikasi end-to-end seluruh 14 fase siklus hidup (Publik & Showroom 81 tema, Registrasi/Login UI, Free Trial & 3-Mode, Pembayaran Manual + Konversi Draf, Setup Wizard `PERSONAL`, Upgrade + Custom Domain + Add-on + Ganti Sandi, Publish + Kunci, Pengalaman Tamu & Hari-H, Emergency Unlock, Panel Admin/Builder/Portofolio, Cron Arsip NAS 200 → Purge >365 hari 307 & Purge Free Draft >14 hari, Portal Mitra/Promo/Payout/IDOR, Midtrans Anti-Spoof, Multi-Undangan, Bulk Guest, Bilingual EN, Reset Sandi OTP, Admin Demo Studio 3-Mode, Builder Clone, Finance CSV/RBAC, Remote Admin, dan Host Routing Subdomain/Custom Domain) pada Chrome headless (`1440×900` & `375×812`) dengan **140/140 lulus** (`106/106` + `34/34`), 0 JS errors, 0 HTTP 5xx, 0px overflow, 5 skrip CI 100% lulus, dan 2.200 tes Vitest non-`pg_dump` lulus (`0` di-skip).
107. (22 Nov) Perbaikan React Hydration Error #418 Lintas Zona Waktu pada Kamera Momen Tamu (`/sharemoment`): halaman `/{slug}/sharemoment` dan `/s/[subdomain]/sharemoment` kini menyertakan offset zona waktu acara pada `nextSessionIso` serta meneruskan tanggal kalender acara asli (`eventDateLabel`), dan `GuestMomentOpening` memindahkan jam berjalan (`clientNowMs`) ke `useEffect` serta memformat stempel tanggal secara deterministik (bebas pergeseran WIB/WITA/WIT/UTC antara server dan peramban tamu).
108. (22 Nov) Perbaikan Kebocoran Redirect `localhost:3001` pada `EVENT_FINISHED`: `app/(public)/[slug]/route.ts` dan `app/demo/[theme]/[file]/route.ts` kini menggunakan header `Location` relatif agar tidak pernah membocorkan origin internal reverse proxy `https://localhost:3001` di belakang Caddy; di peramban tamu, `https://luxvite.id/{slug}` dan `https://{sub}.luxvite.id/` saat `EVENT_FINISHED` keduanya mendarat mulus di galeri `/memories` tanpa error redirect.
109. (22 Nov) Penghapusan Total Google OAuth — Autentikasi Murni Email + Kata Sandi + OTP 6-Digit SMTP: melepas seluruh `GoogleProvider`, `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, berkas `lib/auth.ts`, tombol Google pada `/login`, kartu Google OAuth di Admin Pengaturan, serta `hasGoogle` pada pengaturan kata sandi klien. Deployment baru kini bebas setup Google Cloud Console & OAuth Consent Screen; akun eksisting tanpa kata sandi tetap dapat membuat sandi kapan saja lewat *Lupa kata sandi?* (OTP SMTP) *(kolom warisan `User.googleId` & `User.avatarUrl` selanjutnya dihapus bersih melalui migrasi contract pada butir 110)*.
110. (22 Nov) Penyempurnaan Database Tanpa Tambalan, Hardening Arsitektural, Error Boundaries, Cron Alerting, & Modularisasi Menyeluruh v1.1.0: (1) **Parameter Draf Gratis Dinamis Penuh (`retention_free_draft_days` bawaan 14 & `free_draft_max_photos` bawaan 3)** di seluruh 4 layer; (2) **Penyempurnaan Skema Database Tanpa Tambalan (`20261122230000_schema_hardening_and_drop_legacy`, `-- lux:contract`)**: menghapus kolom warisan `User.googleId` & `User.avatarUrl` serta kolom duplikat `Invitation.liveStreamUrl` (migrasi ke `featureSettings.liveStreamYoutubeUrl`), mengubah `InvitationDraft.eventType` menjadi enum `EventType`, `onDelete: SetNull` eksplisit pada `Invitation.order` & `Rsvp.guest`, unique index case-insensitive email mitra, 4 CHECK constraint baru (`gift_claims`, `invitation_visits`, `email_otp_tokens`, `shared_files`), serta 11 indeks query panas produksi; (3) **Penyatuan Origin HTTPS (`resolvePublicAppOrigin`), Error Boundaries, Cron Alerting, & Nol Sisa Brand Lama**: menghapus sisa hardcode `"Luxenary"`/`"luxvite.id"` & `.DS_Store`, menambahkan `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`, menyambungkan `routeError`/`forwardException` ke 7 rute API tersisa, serta menambahkan `sendCronFailureAlertEmail` untuk notifikasi otomatis ke `SUPER_ADMIN` bila cron backup/cleanup gagal; (4) **Hardening Runtime & Build Hygiene**: invalidasi cache L1 lintas proses PM2 & selective custom-domain clear (`lib/cache.ts` + `lib/sseEmitter.ts`), verifikasi NAS sebelum `purgeGuestMemories` + `$transaction`, rate limit resepsionis sadar Wi-Fi gedung, eliminasi query DB ganda NextAuth, lazy `PaymentEvents` PG subscriber anti self-echo (0 koneksi DB saat build), serta validasi path `sharedFiles.ts` (0 warning Turbopack); (5) **Modularisasi 11 Berkas Besar**: `admin/page.tsx` (`6.043 → 1.307`), `AdminDemoStudioModal.tsx` (`2.677 → 526`), `AdminSettingsTab.tsx` (`2.946 → 63`), `AdminMarketingTab.tsx` (`2.066 → 877`), `invitation/[id]/page.tsx` (`7.051 → 2.180`), `settings/page.tsx` (`2.164 → 772`), `moments/page.tsx` (`1.906 → 947`), `guests/page.tsx` (`1.837 → 1.217`), `partner/page.tsx` (`1.986 → 941`), `lib/themeEngine.ts` (`3.138 → 70`), dan `lib/renderTemplate.ts` (`2.555 → 1.183`), serta pembaruan catatan rilis **v1.1.0** pada `AdminAboutSettings.tsx`.
111. (22 Nov) Remote MCP Server Native (`POST /api/mcp`) & Tab Admin `MCP & AI`: membangun server MCP Streamable HTTP stateless langsung di server produksi untuk seluruh 6 departemen karyawan AI dengan tabel `mcp_api_keys` (hash SHA-256, 6 scope granular, rate limit PostgreSQL per kunci, master kill-switch `mcp_enabled`, audit log, isolasi apex domain di `proxy.ts`), 10 MCP Tools (laporan keuangan & Anti-Rugi lengkap untuk Tim Finance, KPI non-finansial, katalog 81 tema DB vs disk, pencarian undangan bebas PIN/sandi, cek DNS custom domain, monitoring kesehatan/backup/log, serta ops write non-finansial opt-in), 19 MCP Resources dokumentasi resmi (`luxvite://docs/...`), dan Tab Utama **`MCP & AI`** khusus `SUPER_ADMIN` di `/admin`.
112. (23–24 Nov) Draft Themes & Tool MCP `luxvite_create_draft_theme`: tema baru dari Theme Builder maupun agen AI (scope `ops:write`) masuk ke sub-tab Draft Themes sebagai tema nonaktif (`series = "DRAFT_REVIEW"`) dan baru tampil di katalog setelah admin menekan *Rilis ke Katalog Tema*; sinkronisasi katalog saat deploy tidak lagi menghapus penanda draf. Agen AI hanya boleh membuat slug baru atau memperbarui draf miliknya sendiri, tidak bisa menimpa tema lain. Preview draf untuk admin berjalan di sandbox CSP (`/demo/<id>?admin_preview=1`) sehingga skrip draf tidak bisa memakai sesi admin; publik tetap mendapat `404` untuk tema nonaktif.
113. (25 Nov) Laporan keuangan harian lewat MCP: `luxvite_get_finance_report` kini juga mengembalikan array `daily` (satu baris per tanggal WIB di bulan yang diminta: jumlah order PAID, omzet bruto, diskon, total tertagih gateway, dan pengeluaran). Dihitung dari order dan pengeluaran yang sama dengan ringkasan bulanan sehingga total harian selalu sama dengan total bulan; dipakai tab Laporan Keuangan Harian/Bulanan di kantor karyawan AI. Perubahan aditif, klien MCP lama tidak terpengaruh.
114. (25 Nov) Kupon tim pemasaran AI lewat MCP: scope baru `marketing:write` (preset Growth & Pemasaran) dengan tool `luxvite_create_coupon` dan `luxvite_deactivate_coupon`, serta `luxvite_get_coupon_rules`. Tim pemasaran AI hanya bisa membuat kupon PERSEN bertanda `[MCP]` (maks. 1× per akun) dalam batas yang ditetapkan admin di Admin → Pemasaran: potongan maksimum, kuota, masa berlaku, jumlah kupon aktif, dan margin bersih minimum per paket setelah potongan, fee gateway, dan PPh 0,5%. Server menolak kupon di luar batas; kupon buatan admin tidak bisa diubah lewat MCP; argumen setiap tool tulis tercatat di audit log.
115. (25 Nov) Batas anti-rugi kupon ditetapkan Finance: scope `finance:guard` dengan tool `luxvite_set_coupon_limits`. Tim Finance menetapkan batas kupon tim pemasaran AI beserta dasar perhitungannya; di kantor AI usulan ini masuk antrean ACC CEO sebelum dijalankan. Server menolak batas yang melewati **batas keras CEO** (potongan, kuota, masa berlaku, jumlah aktif, lantai margin) yang hanya bisa diubah admin di Admin → Pemasaran, dan batas efektif selalu dipotong ke batas keras tersebut.
116. (25 Nov) Omzet add-on terpisah di laporan keuangan MCP: `luxvite_get_finance_report` menambahkan `breakdown.revenueByKind` (paket baru, upgrade, top-up kuota foto Guest Camera, perpanjangan galeri), `breakdown.packageRevenueByPlan` (omzet paket tanpa add-on), serta `packageRevenue` & `addonRevenue` per hari. Order bundel (satu invoice berisi upgrade dan add-on) dipecah per item secara proporsional terhadap harga item sehingga diskon ikut terbagi dan total tetap sama dengan omzet order.
117. (27 Nov) Pengerasan Keamanan Akun Gratis/Draf Gratis, Cloudflare Turnstile OTP (Opt-In), Retensi Akun *Leads*, Prioritas Midtrans, Penyempurnaan Portal Mitra, Isolasi 2 Arah Grosir Mitra ↔ Pembelian Mandiri Klien, & Pengamanan Alur Multi-Undangan hingga `ARCHIVED`: (1) menutup celah bypass klaim subdomain/slug pada Draf Gratis di `POST /api/client/invitations/create` (`isFreeDraft: false`); (2) menegakkan batas 1 Draf Gratis per akun lewat *partial unique index* (`20261127223000_free_draft_unique_per_user`) + `pg_advisory_xact_lock`, serta mengunci pengecekan kuota foto Draf Gratis secara atomik pada `POST /api/client/upload`; (3) memblokir penambahan/impor tamu & pengaturan `staffPin` pada Draf Gratis, menegakkan batas maksimal 5.000 tamu per undangan, serta mengecek kapabilitas `qr_checkin` pada `/staff-pin`; (4) menambahkan proteksi anti-bot Cloudflare Turnstile opsional (*opt-in* via `NEXT_PUBLIC_TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET`/`TURNSTILE_HOSTNAMES`, *fail-closed* bila aktif/pincang, + CSP `challenges.cloudflare.com`) pada `POST /api/auth/otp/request` dan `/login`, serta pembersihan otomatis akun *leads* kosong melewati `retention_leads_days` (bawaan 90 hari, 4 layer sinkron); (5) memperbaiki prioritas `midtrans_environment` Panel Admin di atas `MIDTRANS_IS_PRODUCTION` `.env` pada `lib/gateways/midtrans.ts`; (6) melengkapi Portal Mitra (`/partner`) dengan hitung mundur waktu expired QRIS tersinkron `serverTime`, status & tombol **Buat QRIS Baru**, pembatalan manual tagihan (`POST /api/partner/orders/[id]/cancel`), penghapusan calon klien belum bayar (`DELETE /api/partner/clients/[id]`), aksi **Buat Tagihan Baru** saat order `EXPIRED`, akurasi status akun, privasi harga grosir mitra (`INV-WO-...`), serta penghapusan pengiriman email aktivasi ganda saat polling `PAID`; (7) **Isolasi 2 Arah Mitra ↔ Klien:** helper `isPartnerWholesaleInvoice` (`INV-WO-`) di `lib/clientActivation.ts` membatasi diskon grosir Mitra, pemblokiran kupon publik, pengiriman kuitansi `PAID` ke email Mitra, dan pengiriman tautan aktivasi khusus pada `INV-WO-...`, sehingga pembelian undangan ke-2 (`INV-LUX-...`), upgrade, maupun add-on klien eks-mitra selalu memakai harga normal platform, dapat memakai kode promo publik, mengirim invoice langsung ke klien, dan disembunyikan dari Portal Mitra (`GET /api/partner/clients` & `partner/orders/[id]/{pay,cancel,status,upload-proof}`), sementara `GET /api/client/orders`, `GET /api/client/orders/[id]/status`, `cancel`, `upload-proof`, `checkout`, dan `checkout/confirm` menyembunyikan/memblokir akses klien atas harga modal `INV-WO-...`, serta `purgeObsoleteUserOrders` diisolasi per kanal (`INV-WO-` vs mandiri) dan hanya berjalan untuk order `NEW`; (8) **Pengamanan Alur Multi-Undangan, `ARCHIVED`, & Keselarasan UI Frontend:** mengunci status `ARCHIVED`/`TAKEN_DOWN` bagi klien non-admin di `getInvitationLockStatus`, `PUT`/`PATCH /api/client/invitations/[id]` (tetap mengizinkan admin memulihkan status), `DELETE`/`PATCH /api/client/invitations/[id]/memories`, `POST`/`PUT`/`DELETE /api/client/guests` & `/bulk`, `PATCH`/`DELETE /api/client/rsvps/[id]`, `DELETE /api/client/gift-claims/[id]`, `POST /api/client/custom-domain` (tautan baru), `POST /api/client/orders/checkout-bundle`, `POST /api/payments/upgrade`, serta `404` pada `/[slug]/sharemoment` saat `ARCHIVED`; mempertahankan baris `Rsvp` saat `archiveExpiredInvitation` agar ekspor CSV Doa & Ucapan di layar `ARCHIVED` sesuai janji UI; menyelaraskan tampilan UI `/dashboard/settings` (`PublishLaunchpadSection` & `TechnicalSettingsSection`) untuk status `EVENT_FINISHED`/`ARCHIVED`/`TAKEN_DOWN`, mode baca-saja arsip pada `/dashboard/moments`, `/dashboard/guests`, `/dashboard/rsvp`, `/dashboard/invitation/[id]`, serta layar informasi `isPartnerBilled` di `/checkout` & `/payment`; menampilkan sub-strip mobile `+ Undangan Baru` di header & CTA **Buat Undangan Baru** di layar `ARCHIVED`; memprioritaskan undangan aktif pada shortcut `/memories` & `/sharemoment`; serta menampilkan indikator `+N` multi-undangan di `AdminClientsTab`.
118. (28 Nov) Pengalihan Kanonikal `www` ke Apex & Log Cron Pembersihan: alamat `https://www.luxvite.id` kini otomatis dialihkan secara permanen (`301`) ke `https://luxvite.id` (dengan path & query tetap utuh, `308` untuk non-GET) di `proxy.ts` agar cookie login `__Host-` tidak terpecah lintas host dan SEO terpusat di domain utama; penjadwalan cron cleanup harian pukul `02:00` beralih dari `curl ... > /dev/null` ke `scripts/cron-cleanup.sh` (disinkronkan `deploy.sh`) sehingga setiap eksekusi dan kegagalan tercatat di `logs/cron-cleanup.log` dan mendukung pemantauan eksternal via `HEALTHCHECK_CLEANUP_PING_URL`.
119. (28 Nov) Perbaikan Rewrite Internal Subdomain/Custom Domain, Navigasi `/sharemoment` & `/memories`, Filter `INV-WO-` Onboarding, & Pelepasan Kunci `00:00` Hari-H Buku Tamu: `proxy.ts` kini mempertahankan origin internal `originalReq.nextUrl.origin` sebelum `NextAuth.auth()` menimpanya dengan `NEXTAUTH_URL`, berpadu dengan `ecosystem.config.js` (`--hostname localhost` + `--dns-result-order=ipv4first`, tetap terikat khusus ke IPv4 loopback `127.0.0.1:3001` dan disinkronkan otomatis oleh `deploy.sh`) agar rewrite subdomain dan custom domain berjalan murni internal in-process (menghapus hop ganda Cloudflare/Caddy, menjaga `x-lux-host`, dan menghentikan loop `ERR_TOO_MANY_REDIRECTS` + error CORS prefetch); `invitationHomePath()` membaca `x-lux-host` dan rute `/sharemoment` menggunakannya agar tautan *Undangan* dan *Galeri/Kamera Momen* selalu tetap di host undangan (`/` & `/memories`), ditambah guard `404` pada `ARCHIVED`; fallback order belum lunas di `/api/client/onboarding-state` menyaring tagihan grosir Mitra (`INV-WO-`); dan kunci `00:00` Hari-H pada Buku Tamu (`/dashboard/guests` & `/api/client/guests/**`) dilepas agar klien (termasuk paket Serenade tanpa Resepsionis) tetap dapat menambah tamu susulan & kirim WA selama status `PUBLISHED` — penguncian penuh kini aktif saat acara selesai (`EVENT_FINISHED`/`ARCHIVED`/`TAKEN_DOWN`), sementara tamu yang sudah check-in (`isTokenRedeemed`) tetap dilindungi (`409`).
120. (1 Des) Penyelesaian Tuntas 27 Temuan Audit Forensik Mendalam (`P0-01` s/d `P2-08`): (1) tiket QR Check-in pada seluruh 47 tema *Personal & Keluarga* serta *Acara & Event Umum* kini menghasilkan kode unik sesuai nama tamu di tautan `?to=Nama`, dan tombol *Buka Kamera Kenangan* / *Buka Galeri Momen* dari dalam undangan pada Custom Domain mengarah mulus ke `/sharemoment` & `/memories` tanpa `404`; (2) tombol **Buat QRIS Baru** bagi klien maupun Mitra saat QRIS 15 menit kedaluwarsa atau kupon diganti memakai nomor percobaan unik sehingga tidak pernah ditolak Midtrans (`406`), transaksi pribadi klien (`INV-LUX-...`) tidak lagi bocor ke ringkasan/CSV Portal Mitra, dan form RSVP menampilkan pesan peringatan jujur tanpa menghapus teks doa bila pengiriman gagal; (3) undangan yang dinonaktifkan admin (`TAKEN_DOWN`) tidak lagi berubah menjadi `ARCHIVED` di publik saat cron berjalan, perpanjangan galeri `+30 hari` aman dari penghapusan otomatis objek R2, pratinjau tema draf di Editor Master diisolasi tanpa eksekusi skrip, dan seluruh API/SSE Resepsionis memverifikasi status aktif & kapabilitas paket; (4) klien yang membeli undangan ke-2 langsung melihat banner **Mulai Setup Undangan Baru** di `/dashboard` dengan sinkronisasi switcher lintas tab, antrean scan offline resepsionis tetap tersimpan aman walau sesi PIN 24 jam habis, Kamar Gelap Digital menyembunyikan pratinjau *Story Highlights* sampai acara selesai, upgrade `TIER_1` ke `TIER_2`/`TIER_3` otomatis mengaktifkan kembali seksi Kamera Tamu, pelepasan (unlink) Custom Domain selalu diizinkan, nama pengklaim kado disamarkan di publik (`B***`) namun tampil utuh bagi tuan rumah di Studio, permintaan OTP Portal Mitra dilindungi Cloudflare Turnstile, kredensial rahasia SMTP/Midtrans disamarkan di respons API Admin Pengaturan, dan batch JSON-RPC `/api/mcp` menghitung kuota rate-limit per butir permintaan.
121. (1 Des) Koreksi atas butir 120: (1) memperbarui QR, mengubah harga, atau melepas kupon tidak lagi bisa mematikan tagihan ketika notifikasi pembatalan QR lama tiba lebih dulu, dan satu tagihan tidak pernah punya dua QR aktif; (2) pembayaran kedua atas tagihan yang sudah lunas tercatat sebagai perlu pengembalian dana; (3) mitra tidak dapat menghapus klien selama QR-nya belum pasti mati; (4) mengganti QRIS amplop, musik, atau logo vendor tidak lagi menghapus berkas barunya, dan berkas yang dipakai undangan tayang tidak dihapus selama kunci darurat; (5) template WhatsApp, layar pembuka kamera tamu, dan kartu QR dapat disimpan setelah terbit; (6) video kembali diterima di Latar Home dan Hero Kiri Desktop; (7) tautan ke undangan yang sudah tidak ada tidak lagi memuat ulang daftar tanpa henti; (8) foto tamu undangan `TAKEN_DOWN` dibersihkan walau kameranya sudah terkunci sebelumnya.
122. (1 Des) Pengaman uang dan rilis: (1) setiap 10 menit sistem mencocokkan tagihan yang belum lunas dengan Midtrans, sehingga pembayaran yang notifikasinya hilang tetap melunasi tagihan, dan yang tidak bisa dilunasi otomatis dikirim ke email Super Admin; (2) QR yang habis tidak lagi mematikan tagihan sebelum 24 jam; (3) setiap perubahan Pengaturan Admin mencatat pelaku, nilai lama, dan nilai baru di log audit tanpa menuliskan kredensial; (4) deploy menolak kode yang CI-nya merah atau belum selesai; (5) teks Studio terkunci menyebut batas ubah daftar tamu yang benar (sampai acara selesai).
