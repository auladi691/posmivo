CREATE TABLE support_tickets (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations(id),
  outlet_id uuid NOT NULL REFERENCES outlets(id),
  reporter_id uuid NOT NULL REFERENCES users(id),
  category text NOT NULL CHECK (category IN ('printer', 'payment', 'sync', 'access', 'other')),
  title text NOT NULL,
  description text NOT NULL,
  reference_code text,
  app_version text,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'high', 'critical')),
  assignee text,
  incident_code text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'waiting', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_tickets_org_outlet_idx ON support_tickets (organization_id, outlet_id, updated_at DESC);
CREATE INDEX support_tickets_incident_idx ON support_tickets (incident_code) WHERE incident_code IS NOT NULL;
CREATE TABLE support_messages (
  id uuid PRIMARY KEY,
  ticket_id uuid NOT NULL REFERENCES support_tickets(id),
  author_user_id uuid REFERENCES users(id),
  body text NOT NULL,
  internal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_messages_ticket_idx ON support_messages (ticket_id, created_at, id);
CREATE TABLE support_admin_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id uuid NOT NULL REFERENCES support_tickets(id),
  actor text NOT NULL,
  action text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_admin_events_ticket_idx ON support_admin_events (ticket_id, created_at DESC);
