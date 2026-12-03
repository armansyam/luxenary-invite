-- Expand-only: template Kartu Meja QR pindah dari kode (components/client/PrintableQRCardModal.tsx) ke database agar
-- dapat dibuat dan diubah dari tab admin "Fitur & Tampilan". Data awal = 4 desain sebelum builder dengan key yang sama
-- dengan Invitation.featureSettings.memoriesCardLayout, jadi pilihan klien yang tersimpan tetap berlaku.

CREATE TABLE "card_templates" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'TABLE_QR',
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "badge" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "spec" JSONB NOT NULL,
    "isBuiltin" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "card_templates_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_card_templates_kind" CHECK ("kind" IN ('TABLE_QR')),
    CONSTRAINT "chk_card_templates_key" CHECK ("key" ~ '^[a-z0-9_]{2,40}$'),
    CONSTRAINT "chk_card_templates_name" CHECK (char_length("name") BETWEEN 1 AND 60)
);

CREATE UNIQUE INDEX "card_templates_key_key" ON "card_templates"("key");
CREATE INDEX "card_templates_kind_isActive_sortOrder_idx" ON "card_templates"("kind", "isActive", "sortOrder");

INSERT INTO "card_templates" ("id", "kind", "key", "name", "badge", "description", "spec", "isBuiltin", "isActive", "sortOrder", "updatedAt") VALUES
  ('builtin_warm_editorial', 'TABLE_QR', 'warm_editorial', 'Warm Editorial', 'Populer', 'Latar ivory hangat dan judul serif tebal.', '{"version":1,"background":{"color":"#f5f2eb","image":null},"frame":{"show":false,"color":"#e5e5e5","width":0.004,"insetX":0.04,"insetY":0.03},"ornaments":[],"qr":{"top":0.05,"size":0.7,"radius":0.04,"boxColor":"#ffffff","shadow":true,"padding":0.09},"texts":{"eyebrow":{"show":true,"letterSpacing":6,"uppercase":true,"lineHeight":0.03,"font":"sans-serif","weight":700,"size":0.028,"color":"#6b625b","offset":0.06},"title":{"show":true,"letterSpacing":1,"uppercase":true,"lineHeight":0.04,"font":"serif","weight":700,"size":0.056,"color":"#26211d","offset":0.045},"date":{"show":true,"letterSpacing":3,"uppercase":true,"lineHeight":0.03,"font":"sans-serif","weight":600,"size":0.024,"color":"#7c7269","offset":0.035},"instruction":{"show":true,"letterSpacing":0,"uppercase":false,"lineHeight":0.03,"font":"sans-serif","weight":400,"size":0.028,"color":"#4a423d","offset":0.045},"footer":{"show":true,"letterSpacing":4,"uppercase":false,"lineHeight":0.03,"font":"serif","weight":700,"size":0.022,"color":"#8a8077","offset":0.02,"text":"GUEST · MOMENTS"}}}'::jsonb, true, true, 0, NOW()),
  ('builtin_modern_minimalist', 'TABLE_QR', 'modern_minimalist', 'Modern Minimalist', 'Clean', 'Putih bersih dengan garis tepi tipis dan judul sans-serif.', '{"version":1,"background":{"color":"#ffffff","image":null},"frame":{"show":true,"color":"#e5e5e5","width":0.004,"insetX":0.04,"insetY":0.03},"ornaments":[],"qr":{"top":0.05,"size":0.7,"radius":0.04,"boxColor":"#ffffff","shadow":true,"padding":0.09},"texts":{"eyebrow":{"show":true,"letterSpacing":6,"uppercase":true,"lineHeight":0.03,"font":"sans-serif","weight":700,"size":0.028,"color":"#6b625b","offset":0.06},"title":{"show":true,"letterSpacing":2,"uppercase":true,"lineHeight":0.04,"font":"sans-serif","weight":700,"size":0.052,"color":"#26211d","offset":0.045},"date":{"show":true,"letterSpacing":3,"uppercase":true,"lineHeight":0.03,"font":"sans-serif","weight":600,"size":0.024,"color":"#7c7269","offset":0.035},"instruction":{"show":true,"letterSpacing":0,"uppercase":false,"lineHeight":0.03,"font":"sans-serif","weight":400,"size":0.028,"color":"#4a423d","offset":0.045},"footer":{"show":true,"letterSpacing":4,"uppercase":false,"lineHeight":0.03,"font":"serif","weight":700,"size":0.022,"color":"#8a8077","offset":0.02,"text":"GUEST · MOMENTS"}}}'::jsonb, true, true, 10, NOW()),
  ('builtin_royal_heritage', 'TABLE_QR', 'royal_heritage', 'Royal Heritage', 'Klasik', 'Garis tepi emas, kotak QR membulat, dan aksen warna emas.', '{"version":1,"background":{"color":"#fdfbf7","image":null},"frame":{"show":true,"color":"#c5a880","width":0.006,"insetX":0.04,"insetY":0.03},"ornaments":[],"qr":{"top":0.05,"size":0.7,"radius":0.12,"boxColor":"#ffffff","shadow":true,"padding":0.09},"texts":{"eyebrow":{"show":true,"letterSpacing":6,"uppercase":true,"lineHeight":0.03,"font":"sans-serif","weight":700,"size":0.028,"color":"#9b784e","offset":0.06},"title":{"show":true,"letterSpacing":1,"uppercase":true,"lineHeight":0.04,"font":"serif","weight":700,"size":0.056,"color":"#26211d","offset":0.045},"date":{"show":true,"letterSpacing":3,"uppercase":true,"lineHeight":0.03,"font":"sans-serif","weight":600,"size":0.024,"color":"#a3825a","offset":0.035},"instruction":{"show":true,"letterSpacing":0,"uppercase":false,"lineHeight":0.03,"font":"sans-serif","weight":400,"size":0.028,"color":"#4a423d","offset":0.045},"footer":{"show":true,"letterSpacing":4,"uppercase":false,"lineHeight":0.03,"font":"serif","weight":700,"size":0.022,"color":"#8a8077","offset":0.02,"text":"GUEST · MOMENTS"}}}'::jsonb, true, true, 20, NOW()),
  ('builtin_retro_polaroid', 'TABLE_QR', 'retro_polaroid', 'Retro Polaroid', 'Vintage', 'Latar krem kertas foto lama.', '{"version":1,"background":{"color":"#f3eee5","image":null},"frame":{"show":false,"color":"#e5e5e5","width":0.004,"insetX":0.04,"insetY":0.03},"ornaments":[],"qr":{"top":0.05,"size":0.7,"radius":0.04,"boxColor":"#ffffff","shadow":true,"padding":0.09},"texts":{"eyebrow":{"show":true,"letterSpacing":6,"uppercase":true,"lineHeight":0.03,"font":"sans-serif","weight":700,"size":0.028,"color":"#6b625b","offset":0.06},"title":{"show":true,"letterSpacing":1,"uppercase":true,"lineHeight":0.04,"font":"serif","weight":700,"size":0.056,"color":"#26211d","offset":0.045},"date":{"show":true,"letterSpacing":3,"uppercase":true,"lineHeight":0.03,"font":"sans-serif","weight":600,"size":0.024,"color":"#7c7269","offset":0.035},"instruction":{"show":true,"letterSpacing":0,"uppercase":false,"lineHeight":0.03,"font":"sans-serif","weight":400,"size":0.028,"color":"#4a423d","offset":0.045},"footer":{"show":true,"letterSpacing":4,"uppercase":false,"lineHeight":0.03,"font":"serif","weight":700,"size":0.022,"color":"#8a8077","offset":0.02,"text":"GUEST · MOMENTS"}}}'::jsonb, true, true, 30, NOW())
;
