ALTER TABLE "print_jobs" ADD COLUMN "delivery_state" varchar(16) DEFAULT 'not_sent' NOT NULL;
--> statement-breakpoint
UPDATE "print_jobs" SET "delivery_state"=CASE WHEN "status"='printed' THEN 'sent' WHEN "status" IN ('processing','failed') THEN 'unknown' ELSE 'not_sent' END;
--> statement-breakpoint
ALTER TABLE "print_jobs" ADD CONSTRAINT "print_jobs_delivery_state_check" CHECK ("delivery_state" IN ('not_sent','sending','sent','unknown'));
