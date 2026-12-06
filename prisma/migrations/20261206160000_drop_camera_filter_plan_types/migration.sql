-- lux:contract kolom planTypes pada camera_filter_presets tidak dibaca atau ditulis kode sejak 3 Des 2026 (bef0ddd7).
ALTER TABLE "camera_filter_presets" DROP COLUMN IF EXISTS "planTypes";
