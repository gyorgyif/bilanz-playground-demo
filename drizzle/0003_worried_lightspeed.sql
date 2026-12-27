CREATE TYPE "public"."one_off_kind" AS ENUM('fixed', 'travel');--> statement-breakpoint
ALTER TABLE "one_off_items" ADD COLUMN "kind" "one_off_kind" DEFAULT 'fixed' NOT NULL;