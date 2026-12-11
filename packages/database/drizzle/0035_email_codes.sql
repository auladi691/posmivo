CREATE TABLE email_codes (
  email text NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('register','recover')),
  digest text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
  PRIMARY KEY (email, purpose)
);
--> statement-breakpoint
ALTER TABLE email_codes ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE owner_invitations ADD COLUMN self_registered boolean NOT NULL DEFAULT false;
--> statement-breakpoint
ALTER TABLE owner_invitations ADD COLUMN setup_step integer NOT NULL DEFAULT 2 CHECK (setup_step BETWEEN 0 AND 2);
