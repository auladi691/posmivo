ALTER TABLE "order_items" ADD COLUMN "paid_quantity" numeric(12, 3) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_paid_quantity_check" CHECK ("paid_quantity" >= 0 AND "paid_quantity" <= "quantity");--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "split_mode" text DEFAULT 'full' NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "split_note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "split_items" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_split_mode_check" CHECK ("split_mode" IN ('full', 'item', 'equal', 'amount'));
