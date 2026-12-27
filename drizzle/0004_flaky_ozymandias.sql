ALTER TABLE "wishes" ADD COLUMN "color" text NOT NULL;--> statement-breakpoint
ALTER TABLE "wishes" ADD COLUMN "urgency" smallint NOT NULL;--> statement-breakpoint
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_urgency_check" CHECK ("wishes"."urgency" BETWEEN 1 AND 3);