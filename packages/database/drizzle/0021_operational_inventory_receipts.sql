ALTER TABLE ingredients ADD COLUMN preparation_area text NOT NULL DEFAULT 'unassigned'
  CHECK (preparation_area IN ('unassigned','bar','kitchen','both'));
--> statement-breakpoint
ALTER TABLE inventory_movements ADD COLUMN received_on date;
--> statement-breakpoint
ALTER TABLE payments ADD COLUMN receipt_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb;
--> statement-breakpoint
CREATE INDEX inventory_receiving_date_idx ON inventory_movements (outlet_id, ingredient_id, received_on) WHERE type='receiving';
