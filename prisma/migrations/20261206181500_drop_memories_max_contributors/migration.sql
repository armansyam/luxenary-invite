-- Hapus kunci pengaturan warisan batas kontributor kamera tamu agar tabel admin_settings bersih.
DELETE FROM "admin_settings"
WHERE "key" IN (
  'memories_max_contributors_tier1',
  'memories_max_contributors_tier2',
  'memories_max_contributors_tier3'
);

-- Hapus properti warisan memoriesMaxContributors dari konfigurasi JSONB undangan yang pernah menyimpannya.
UPDATE "invitations"
SET "featureSettings" = "featureSettings" - 'memoriesMaxContributors'
WHERE "featureSettings" IS NOT NULL
  AND jsonb_typeof("featureSettings") = 'object'
  AND "featureSettings" ? 'memoriesMaxContributors';
