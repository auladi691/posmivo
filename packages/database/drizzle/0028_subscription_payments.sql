CREATE TABLE subscription_payments (
  sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES owner_invitations(organization_id),
  request_id uuid NOT NULL,
  package text NOT NULL CHECK (package IN ('starter', 'bisnis')),
  outlet_limit integer NOT NULL CHECK ((package = 'starter' AND outlet_limit = 1) OR (package = 'bisnis' AND outlet_limit > 0)),
  amount bigint NOT NULL CHECK (amount > 0),
  paid_at timestamptz NOT NULL,
  active_until timestamptz NOT NULL,
  UNIQUE (organization_id, request_id)
);
--> statement-breakpoint
CREATE INDEX subscription_payments_latest_idx ON subscription_payments (organization_id, sequence DESC);
--> statement-breakpoint
ALTER TABLE subscription_payments ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE TABLE product_stock_movements (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  outlet_id uuid NOT NULL REFERENCES outlets(id),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_id uuid REFERENCES orders(id),
  quantity bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX product_stock_movements_balance_idx ON product_stock_movements (outlet_id, product_id);
--> statement-breakpoint
CREATE INDEX product_stock_movements_order_idx ON product_stock_movements (order_id) WHERE order_id IS NOT NULL;
--> statement-breakpoint
ALTER TABLE product_stock_movements ENABLE ROW LEVEL SECURITY;
