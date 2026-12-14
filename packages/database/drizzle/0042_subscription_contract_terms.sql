CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
CREATE TABLE subscription_contract_terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  reference text NOT NULL CHECK (length(trim(reference)) BETWEEN 1 AND 120),
  starts_on date NOT NULL,
  ends_on date NOT NULL CHECK (ends_on > starts_on),
  billing_interval_months integer NOT NULL CHECK (billing_interval_months IN (1, 12)),
  recurring_amount bigint NOT NULL CHECK (recurring_amount >= 0),
  one_time_amount bigint NOT NULL DEFAULT 0 CHECK (one_time_amount >= 0),
  UNIQUE (organization_id, reference),
  EXCLUDE USING gist (organization_id WITH =, daterange(starts_on, ends_on, '[)') WITH &&)
);
--> statement-breakpoint
ALTER TABLE subscription_contract_terms ENABLE ROW LEVEL SECURITY;
