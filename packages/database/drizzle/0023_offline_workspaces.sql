CREATE TABLE "offline_workspaces" (
  "id" uuid PRIMARY KEY,
  "organization_id" uuid NOT NULL REFERENCES "organizations"("id"),
  "outlet_id" uuid NOT NULL REFERENCES "outlets"("id"),
  "device_id" uuid NOT NULL REFERENCES "devices"("id"),
  "user_id" uuid NOT NULL REFERENCES "users"("id"),
  "state" jsonb NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "activated_at" timestamptz,
  "revoked_at" timestamptz
);
--> statement-breakpoint
CREATE UNIQUE INDEX "offline_terminal_user_unique" ON "offline_workspaces" ("outlet_id", "user_id") WHERE "revoked_at" IS NULL AND "activated_at" IS NOT NULL;
