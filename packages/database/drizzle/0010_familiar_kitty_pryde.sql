ALTER TABLE "pin_terminals" ALTER COLUMN "expires_at" SET DEFAULT 'infinity'::timestamptz;--> statement-breakpoint
UPDATE "pin_terminals" SET "expires_at" = 'infinity'::timestamptz WHERE "revoked_at" IS NULL;
