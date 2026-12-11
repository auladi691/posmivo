CREATE TABLE support_failure_signals (
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('payment', 'sync')),
  operation_hash text NOT NULL,
  detected_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (organization_id, category, operation_hash)
);

CREATE INDEX support_failure_signals_detected_idx ON support_failure_signals (detected_at);
