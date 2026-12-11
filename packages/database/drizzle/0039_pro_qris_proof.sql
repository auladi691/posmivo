ALTER TABLE upgrade_invoices
  ADD COLUMN proof_image_url text;
--> statement-breakpoint
CREATE TABLE platform_billing_settings (
  id text PRIMARY KEY CHECK (id = 'default'),
  qris_image_url text NOT NULL DEFAULT '',
  qris_label text NOT NULL DEFAULT 'QRIS Posmivo Pro',
  updated_by text,
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
--> statement-breakpoint
ALTER TABLE platform_billing_settings ENABLE ROW LEVEL SECURITY;
