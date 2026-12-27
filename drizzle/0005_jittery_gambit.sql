CREATE TYPE "public"."debt_kind" AS ENUM('one_off', 'installments');--> statement-breakpoint
ALTER TABLE "debts" ADD COLUMN "kind" "debt_kind" DEFAULT 'one_off' NOT NULL;--> statement-breakpoint
ALTER TABLE "debts" ADD COLUMN "monthly_rate_cents" bigint;--> statement-breakpoint
ALTER TABLE "debts" ADD COLUMN "first_rate_date" date;--> statement-breakpoint
ALTER TABLE "debts" ADD CONSTRAINT "debts_installment_check" CHECK (("debts"."monthly_rate_cents" IS NULL AND "debts"."first_rate_date" IS NULL)
				OR ("debts"."kind" = 'installments' AND "debts"."monthly_rate_cents" > 0 AND "debts"."first_rate_date" IS NOT NULL));