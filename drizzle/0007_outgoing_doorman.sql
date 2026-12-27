ALTER TABLE "debts" ADD COLUMN "date" date;--> statement-breakpoint
ALTER TABLE "debts" ADD CONSTRAINT "debts_date_check" CHECK ("debts"."date" IS NULL OR "debts"."kind" = 'one_off');