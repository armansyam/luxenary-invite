-- Expand-only: preset filter kamera tamu pindah dari kode (lib/memoriesFilters.ts) ke database agar dapat dikelola
-- dari tab admin "Fitur & Tampilan". Data awal = 14 preset yang dirilis di e2a76a09, dengan key yang sama dengan
-- Invitation.featureSettings.memoriesFilter, jadi undangan lama tidak berubah.

CREATE TABLE "camera_filter_presets" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subName" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "badge" TEXT NOT NULL DEFAULT '',
    "look" JSONB NOT NULL,
    "planTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "camera_filter_presets_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_camera_filter_presets_key" CHECK ("key" ~ '^[a-z0-9_]{2,40}$'),
    CONSTRAINT "chk_camera_filter_presets_name" CHECK (char_length("name") BETWEEN 1 AND 60)
);

CREATE UNIQUE INDEX "camera_filter_presets_key_key" ON "camera_filter_presets"("key");

CREATE INDEX "camera_filter_presets_isActive_sortOrder_idx" ON "camera_filter_presets"("isActive", "sortOrder");

INSERT INTO "camera_filter_presets" ("id", "key", "name", "subName", "description", "badge", "look", "sortOrder", "updatedAt") VALUES
    ('seed_aura_90s', 'aura_90s', 'Aura ''90s', 'Vintage Warm', 'Hangat, kulit merona, golden hour', 'Populer', '{"color":"contrast(1.15) saturate(1.2) sepia(0.18) brightness(0.97)","vignette":0.35}'::jsonb, 0, CURRENT_TIMESTAMP),
    ('seed_heritage_romance', 'heritage_romance', 'Heritage Romance', 'Classic Sepia', 'Sepia pudar, champagne lembut, romantis klasik', 'Klasik', '{"color":"sepia(0.38) contrast(1.08) brightness(0.94) saturate(1.1)","highlightTint":[245,230,203,0.12],"vignette":0.45}'::jsonb, 10, CURRENT_TIMESTAMP),
    ('seed_botanical_mist', 'botanical_mist', 'Botanical Mist', 'Earthy Soft', 'Pastel green teduh, cocok untuk pesta outdoor/garden', 'Garden', '{"color":"contrast(1.08) saturate(0.95) hue-rotate(10deg) brightness(1.02)","vignette":0.25}'::jsonb, 20, CURRENT_TIMESTAMP),
    ('seed_cinema_noir', 'cinema_noir', 'Cinema Noir', 'Moody B&W', 'Monokrom kontras tegas, mewah & dramatis', 'Monokrom', '{"color":"grayscale(1) contrast(1.3) brightness(0.92)","vignette":0.5}'::jsonb, 30, CURRENT_TIMESTAMP),
    ('seed_pure_daylight', 'pure_daylight', 'Pure Daylight', 'True Natural', 'Warna asli alami tanpa distorsi, jernih & presisi', 'Natural', '{"color":"contrast(1.05) saturate(1.05) brightness(1.0)","vignette":0.15}'::jsonb, 40, CURRENT_TIMESTAMP),
    ('seed_potret_hangat', 'potret_hangat', 'Potret Hangat', 'Portrait 400', 'Kulit hangat natural, hijau zaitun lembut, kontras halus; nuansa film potret Amerika', 'Potret', '{"color":"saturate(0.95) sepia(0.06) brightness(1.04)","hsl":{"red":{"hue":4,"sat":-0.05},"yellow":{"hue":-4,"sat":-0.05,"light":0.05},"green":{"hue":8,"sat":-0.2},"blue":{"sat":-0.15}},"curves":{"all":[[0,12],[64,66],[128,132],[192,198],[255,250]],"b":[[0,0],[128,122],[255,245]]},"highlightTint":[255,214,175,0.12],"grain":0.02,"vignette":0.18}'::jsonb, 50, CURRENT_TIMESTAMP),
    ('seed_kenangan_emas', 'kenangan_emas', 'Kenangan Emas', 'Gold 200', 'Kuning keemasan dan merah hangat; nuansa film konsumen Amerika era 90-an', 'Nostalgia', '{"color":"contrast(1.08) saturate(1.15) sepia(0.18) brightness(1.02)","hsl":{"yellow":{"sat":0.2,"light":0.05},"red":{"sat":0.1},"green":{"hue":10,"sat":-0.1},"blue":{"sat":-0.2}},"curves":{"b":[[0,10],[128,118],[255,225]]},"highlightTint":[255,195,100,0.12],"fade":0.04,"grain":0.04,"vignette":0.3}'::jsonb, 60, CURRENT_TIMESTAMP),
    ('seed_lanskap_pekat', 'lanskap_pekat', 'Lanskap Pekat', 'Vivid 100', 'Warna pekat, langit biru dalam, hijau segar; nuansa film slide', 'Pekat', '{"color":"contrast(1.1) saturate(1.3)","hsl":{"blue":{"sat":0.15,"light":-0.15},"green":{"hue":-5,"sat":0.15},"red":{"sat":0.1}},"curves":{"all":[[0,0],[64,56],[192,202],[255,255]]},"grain":0.015,"vignette":0.25}'::jsonb, 70, CURRENT_TIMESTAMP),
    ('seed_negatif_klasik', 'negatif_klasik', 'Negatif Klasik', 'Negative 400', 'Bayangan toska, sorotan hangat, kontras tegas, hijau toska redup; nuansa film negatif Jepang', 'Jepang', '{"color":"saturate(0.95)","hsl":{"green":{"hue":-14,"sat":-0.15,"light":-0.1},"yellow":{"hue":-6,"sat":-0.1},"red":{"hue":4,"sat":0.05},"blue":{"hue":-6,"sat":0.1,"light":-0.1},"cyan":{"sat":0.1}},"curves":{"all":[[0,10],[64,52],[128,128],[192,205],[255,250]],"r":[[0,0],[64,58],[192,200],[255,255]],"b":[[0,12],[128,128],[255,240]]},"fade":0.02,"grain":0.03,"vignette":0.2}'::jsonb, 80, CURRENT_TIMESTAMP),
    ('seed_hijau_sejuk', 'hijau_sejuk', 'Hijau Sejuk', 'Green 400', 'Hijau toska, bayangan kehijauan, kulit tetap natural; nuansa film konsumen Jepang', 'Jepang', '{"color":"contrast(1.04) saturate(1.05)","hsl":{"green":{"hue":-16,"sat":0.1},"yellow":{"hue":-8},"cyan":{"sat":0.1},"red":{"hue":3}},"curves":{"g":[[0,8],[128,132],[255,250]],"r":[[0,0],[128,124],[255,255]]},"shadowTint":[20,110,90,0.1],"fade":0.03,"grain":0.035,"vignette":0.25}'::jsonb, 90, CURRENT_TIMESTAMP),
    ('seed_pastel_lembut', 'pastel_lembut', 'Pastel Lembut', 'Airy 400', 'Terang dan lapang, hijau mint, kontras rendah; nuansa film profesional Jepang', 'Jepang', '{"color":"contrast(0.92) saturate(0.88) brightness(1.04)","hsl":{"green":{"hue":-18,"sat":-0.15,"light":0.1},"cyan":{"sat":0.05,"light":0.1},"red":{"sat":-0.1},"yellow":{"sat":-0.2,"light":0.05}},"curves":{"all":[[0,22],[128,140],[255,250]],"b":[[0,10],[255,252]]},"highlightTint":[240,240,255,0.05],"grain":0.02,"vignette":0.1}'::jsonb, 100, CURRENT_TIMESTAMP),
    ('seed_chrome_tenang', 'chrome_tenang', 'Chrome Tenang', 'Muted Chrome', 'Warna diredam, hijau toska kalem, bayangan tegas; nuansa chrome Jepang, kesan editorial', 'Jepang', '{"color":"saturate(0.82)","hsl":{"green":{"hue":-10,"sat":-0.3},"yellow":{"sat":-0.25},"red":{"sat":-0.1},"blue":{"hue":-4,"sat":-0.05,"light":-0.15},"cyan":{"sat":-0.1}},"curves":{"all":[[0,0],[50,38],[128,124],[200,205],[255,250]],"b":[[0,6],[255,245]]},"shadowTint":[30,50,70,0.08],"grain":0.025,"vignette":0.25}'::jsonb, 110, CURRENT_TIMESTAMP),
    ('seed_malam_lampu', 'malam_lampu', 'Malam Lampu', 'Tungsten 800', 'Biru malam dengan lampu hangat; cocok untuk resepsi indoor', 'Malam', '{"color":"contrast(1.12) saturate(1.0) hue-rotate(-10deg) brightness(0.96)","shadowTint":[20,60,120,0.3],"highlightTint":[255,165,120,0.18],"fade":0.03,"grain":0.05,"vignette":0.4}'::jsonb, 120, CURRENT_TIMESTAMP),
    ('seed_hitam_putih_lembut', 'hitam_putih_lembut', 'Hitam Putih Lembut', 'Soft B&W 400', 'Monokrom lembut dengan grain halus, kontras rendah', 'Monokrom', '{"color":"grayscale(1) contrast(0.92) brightness(1.04)","fade":0.06,"grain":0.05,"vignette":0.25}'::jsonb, 130, CURRENT_TIMESTAMP);
