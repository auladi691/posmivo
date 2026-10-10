CREATE UNIQUE INDEX memberships_org_user_global ON memberships(organization_id,user_id) WHERE outlet_id IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX feature_flags_org_key_global ON feature_flags(organization_id,key) WHERE outlet_id IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX recipes_one_active ON recipes(product_id) WHERE active;
--> statement-breakpoint
CREATE UNIQUE INDEX shifts_one_open ON shifts(outlet_id,user_id) WHERE closed_at IS NULL;
--> statement-breakpoint
ALTER TABLE products ADD CONSTRAINT products_price_nonnegative CHECK (price >= 0);
--> statement-breakpoint
ALTER TABLE ingredients ADD CONSTRAINT ingredients_cost_nonnegative CHECK (unit_cost >= 0);
--> statement-breakpoint
ALTER TABLE recipe_items ADD CONSTRAINT recipe_quantity_positive CHECK (quantity > 0);
--> statement-breakpoint
ALTER TABLE recipes ADD CONSTRAINT recipe_yield_positive CHECK (yield_quantity > 0);
--> statement-breakpoint
ALTER TABLE orders ADD CONSTRAINT order_totals_valid CHECK (grand_total >= 0 AND subtotal >= 0 AND discount_total >= 0 AND discount_total <= subtotal AND grand_total = subtotal - discount_total + tax_total + service_total);
--> statement-breakpoint
ALTER TABLE order_items ADD CONSTRAINT order_item_quantity_positive CHECK (quantity > 0);
--> statement-breakpoint
CREATE FUNCTION pos_immutable_ledger() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Ledger is append-only'; END $$;
--> statement-breakpoint
CREATE TRIGGER inventory_append_only BEFORE UPDATE OR DELETE ON inventory_movements FOR EACH ROW EXECUTE FUNCTION pos_immutable_ledger();
--> statement-breakpoint
CREATE TRIGGER audit_append_only BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION pos_immutable_ledger();
