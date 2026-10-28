-- Preserve legacy staff jobs; new bar and kitchen jobs have independent claims.
ALTER TABLE "print_jobs" DROP CONSTRAINT "print_jobs_target_check";
--> statement-breakpoint
ALTER TABLE "print_jobs" ADD CONSTRAINT "print_jobs_target_check"
CHECK ("target" IN ('customer', 'staff', 'bar', 'kitchen'));
