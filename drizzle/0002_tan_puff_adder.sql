ALTER TABLE "expenses" ADD COLUMN "avoidable_cents" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" DROP COLUMN "monthly_misc_budget_cents";--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_avoidable_check" CHECK ("expenses"."avoidable_cents" >= 0 AND "expenses"."avoidable_cents" <= "expenses"."amount_cents");