-- Expand-only: template Layar Sapa TV (/welcome) ikut disimpan di card_templates (kind WELCOME) agar dapat dibuat dan
-- diubah dari tab admin "Fitur & Tampilan" dan dipilih klien. Data awal = tampilan sebelum builder
-- (app/components/features/WelcomeScreenClient.tsx) dengan key stage_dark, bawaan untuk undangan yang belum memilih.

ALTER TABLE "card_templates" DROP CONSTRAINT "chk_card_templates_kind";
ALTER TABLE "card_templates" ADD CONSTRAINT "chk_card_templates_kind" CHECK ("kind" IN ('TABLE_QR', 'OPENING', 'WELCOME'));

INSERT INTO "card_templates" ("id", "kind", "key", "name", "badge", "description", "spec", "isBuiltin", "isActive", "sortOrder", "updatedAt") VALUES
  ('builtin_welcome_stage_dark', 'WELCOME', 'stage_dark', 'Panggung Gelap', 'Bawaan', 'Latar gelap dengan aksen emas, nama tamu besar di tengah.', '{"version":1,"colors":{"background":"#0c0a09","panel":"#1c1917","border":"#292524","accent":"#ffd230","heading":"#ffffff","glow":"#fe9a00","glowDeep":"#bb4d00"},"headingFont":"","texts":{"headerLabel":"Layar Sapa Kehadiran","spotlightLabel":"Selamat Datang","seatLabel":"Lokasi Tempat Duduk","idleGreeting":"Selamat Datang di Acara","idleInstruction":"Silakan pindai QR Code pada meja penerima tamu untuk konfirmasi kehadiran dan lokasi tempat duduk Anda.","recentLabel":"Kehadiran Terbaru:"},"behavior":{"spotlightSeconds":8,"showCounter":true,"showClock":true,"showRecent":true,"recentCount":5,"chimeOnStart":false},"backgroundImage":null,"useCoverPhoto":false}'::jsonb, true, true, 0, NOW())
;
