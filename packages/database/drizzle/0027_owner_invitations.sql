CREATE TABLE owner_invitations (
  organization_id uuid PRIMARY KEY REFERENCES organizations(id),
  outlet_id uuid NOT NULL REFERENCES outlets(id),
  request_id uuid NOT NULL UNIQUE,
  request_fingerprint text NOT NULL,
  email text NOT NULL,
  generation uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  expires_at timestamptz NOT NULL DEFAULT (clock_timestamp() + interval '24 hours'),
  accepted_at timestamptz
);
--> statement-breakpoint
ALTER TABLE owner_invitations ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE sessions ADD COLUMN organization_id uuid REFERENCES organizations(id);
