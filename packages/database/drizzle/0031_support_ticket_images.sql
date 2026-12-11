ALTER TABLE support_tickets DROP CONSTRAINT support_tickets_status_check;
ALTER TABLE support_tickets ADD CONSTRAINT support_tickets_status_check
  CHECK (status IN ('new', 'in_progress', 'waiting', 'resolved', 'cancelled'));

CREATE TABLE support_ticket_images (
  ticket_id uuid PRIMARY KEY REFERENCES support_tickets(id) ON DELETE CASCADE,
  mime_type text NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp')),
  data bytea NOT NULL CHECK (octet_length(data) BETWEEN 1 AND 1048576)
);
