ALTER TABLE "owner_invitations" ADD COLUMN "free_plan" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "subscription_payments"
  DROP CONSTRAINT "subscription_payments_package_check",
  DROP CONSTRAINT "subscription_payments_check",
  ADD CONSTRAINT "subscription_payments_package_check" CHECK (package IN ('starter', 'bisnis', 'pro', 'custom')),
  ADD CONSTRAINT "subscription_payments_check" CHECK (
    (package = 'starter' AND outlet_limit = 1) OR
    (package = 'bisnis' AND outlet_limit > 0) OR
    (package = 'pro' AND outlet_limit BETWEEN 1 AND 3) OR
    (package = 'custom' AND outlet_limit > 0)
  );
