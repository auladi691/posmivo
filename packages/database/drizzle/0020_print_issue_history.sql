-- Tag only the historical backlog held during the 29 October printer release.
-- New device error messages must never be able to hide a failure as history.
UPDATE "print_jobs"
SET "payload" = "payload" || '{"historicalHold":"printer-release-20261029"}'::jsonb
WHERE "status"='failed'
  AND "last_error" LIKE 'Antrean sebelum pembaruan ditahan.%'
  AND "created_at" < TIMESTAMPTZ '2026-10-28 18:36:00+00';
