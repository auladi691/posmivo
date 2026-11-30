ALTER TABLE "outlets" ADD COLUMN IF NOT EXISTS "settings" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
-- Each existing outlet starts with the organization's current settings, so nothing changes until edited.
UPDATE "outlets" o SET "settings" = (org."settings" - 'operationalResetAt') || jsonb_build_object('name', org."name")
FROM "organizations" org WHERE org."id" = o."organization_id" AND o."settings" = '{}'::jsonb;
