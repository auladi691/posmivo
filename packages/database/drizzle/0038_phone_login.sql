ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE users ADD COLUMN phone text;
--> statement-breakpoint
CREATE UNIQUE INDEX users_phone_key ON users (phone);
--> statement-breakpoint
ALTER TABLE users ADD CONSTRAINT users_contact CHECK (email IS NOT NULL OR phone IS NOT NULL);
--> statement-breakpoint
ALTER TABLE owner_invitations ALTER COLUMN email DROP NOT NULL;
