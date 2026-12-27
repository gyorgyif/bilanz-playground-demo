CREATE TYPE "public"."expense_kind" AS ENUM('food', 'misc');--> statement-breakpoint
CREATE TABLE "balance_checks" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "balance_checks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint,
	"date" date NOT NULL,
	"balance_cents" bigint NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "expenses_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint,
	"kind" "expense_kind" NOT NULL,
	"date" date NOT NULL,
	"amount_cents" bigint NOT NULL,
	"note" text
);
--> statement-breakpoint
DROP TABLE "food_expenses" CASCADE;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "monthly_misc_budget_cents" bigint DEFAULT 20000 NOT NULL;