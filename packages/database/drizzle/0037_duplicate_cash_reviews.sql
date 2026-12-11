CREATE TABLE offline_duplicate_cash_reviews (
  event_id uuid PRIMARY KEY,
  event jsonb NOT NULL,
  workspace_id uuid NOT NULL REFERENCES offline_workspaces(id),
  order_id uuid NOT NULL REFERENCES orders(id),
  amount integer NOT NULL CHECK (amount > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  returned_at timestamptz,
  confirmed_by uuid REFERENCES users(id),
  CHECK ((returned_at IS NULL) = (confirmed_by IS NULL))
);
