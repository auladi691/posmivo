ALTER TABLE organizations
  ADD COLUMN suspension_type text CHECK (suspension_type IN ('standard', 'security')),
  ADD COLUMN suspension_reason text,
  ADD COLUMN suspension_notice_at timestamptz,
  ADD COLUMN suspended_at timestamptz,
  ADD COLUMN closed_at timestamptz;
--> statement-breakpoint
CREATE TABLE free_waitlist (
  email text PRIMARY KEY,
  queued_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  invited_at timestamptz,
  claim_expires_at timestamptz,
  claim_token text UNIQUE,
  claimed_at timestamptz,
  notify_failed_at timestamptz
);
--> statement-breakpoint
CREATE INDEX free_waitlist_queue_idx ON free_waitlist (queued_at) WHERE claimed_at IS NULL;
--> statement-breakpoint
ALTER TABLE free_waitlist ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE TABLE platform_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  issue_key text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  note text,
  updated_by text,
  resolved_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (organization_id, issue_key)
);
--> statement-breakpoint
ALTER TABLE platform_issues ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE subscription_payments
  ADD COLUMN correction_of_sequence bigint REFERENCES subscription_payments(sequence),
  ADD COLUMN correction_note text;
--> statement-breakpoint
CREATE TABLE upgrade_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES owner_invitations(organization_id),
  request_id uuid NOT NULL,
  package text NOT NULL CHECK (package = 'pro'),
  outlet_limit integer NOT NULL CHECK (outlet_limit BETWEEN 1 AND 3),
  amount bigint NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'approved', 'rejected', 'cancelled', 'expired')),
  transfer_reference text,
  transfer_note text,
  submitted_at timestamptz,
  expires_at timestamptz NOT NULL,
  reviewed_by text,
  reviewed_at timestamptz,
  review_note text,
  payment_sequence bigint REFERENCES subscription_payments(sequence),
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (organization_id, request_id)
);
--> statement-breakpoint
CREATE UNIQUE INDEX upgrade_invoices_one_active_idx ON upgrade_invoices (organization_id) WHERE status IN ('pending', 'submitted');
--> statement-breakpoint
CREATE INDEX upgrade_invoices_org_idx ON upgrade_invoices (organization_id, created_at DESC);
--> statement-breakpoint
ALTER TABLE upgrade_invoices ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE TABLE self_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  outlet_id uuid NOT NULL REFERENCES outlets(id),
  order_code text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('qr', 'whatsapp')),
  customer_name text NOT NULL,
  customer_phone text,
  table_number integer CHECK (table_number IS NULL OR table_number > 0),
  order_type text NOT NULL CHECK (order_type IN ('dine_in', 'takeaway')),
  note text,
  items jsonb NOT NULL,
  subtotal bigint NOT NULL CHECK (subtotal >= 0),
  tax_total bigint NOT NULL CHECK (tax_total >= 0),
  service_total bigint NOT NULL CHECK (service_total >= 0),
  grand_total bigint NOT NULL CHECK (grand_total >= 0),
  status text NOT NULL DEFAULT 'pending_confirmation' CHECK (status IN ('pending_confirmation', 'confirmed', 'rejected', 'expired')),
  confirmed_order_id uuid UNIQUE REFERENCES orders(id),
  confirmed_by uuid REFERENCES users(id),
  confirmed_at timestamptz,
  rejected_reason text,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (outlet_id, order_code)
);
--> statement-breakpoint
CREATE INDEX self_orders_outlet_status_idx ON self_orders (outlet_id, status, created_at DESC);
--> statement-breakpoint
ALTER TABLE self_orders ENABLE ROW LEVEL SECURITY;
