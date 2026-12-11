CREATE TABLE platform_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  authenticator text NOT NULL,
  last_step bigint NOT NULL DEFAULT -1,
  backup_codes text[] NOT NULL,
  failed_attempts integer NOT NULL DEFAULT 0,
  retry_after timestamptz,
  disabled_at timestamptz
);
--> statement-breakpoint
CREATE TABLE platform_admin_sessions (
  token_hash text PRIMARY KEY,
  admin_id uuid NOT NULL REFERENCES platform_admins(id),
  expires_at timestamptz NOT NULL
);
--> statement-breakpoint
CREATE INDEX platform_admin_sessions_admin_idx ON platform_admin_sessions(admin_id);
--> statement-breakpoint
CREATE TABLE platform_admin_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  admin_id uuid NOT NULL REFERENCES platform_admins(id),
  action text NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
