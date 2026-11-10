ALTER TABLE "recipe_items" ADD COLUMN IF NOT EXISTS "takeaway_only" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "orders_org_outlet_created_idx" ON "orders" ("organization_id", "outlet_id", "created_at");
