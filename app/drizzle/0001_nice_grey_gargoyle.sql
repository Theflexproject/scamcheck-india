CREATE TYPE "public"."report_source" AS ENUM('user', 'auto_high_risk_check', 'dispute');--> statement-breakpoint
CREATE TABLE "scam_report_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier_type" "identifier_type" NOT NULL,
	"identifier_hash" text NOT NULL,
	"source" "report_source" NOT NULL,
	"reporter_ref" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scam_reports" ALTER COLUMN "moderation_state" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "scam_reports" ALTER COLUMN "moderation_state" SET DEFAULT 'pending'::text;--> statement-breakpoint
DROP TYPE "public"."moderation_state";--> statement-breakpoint
CREATE TYPE "public"."moderation_state" AS ENUM('pending', 'corroborated', 'rejected');--> statement-breakpoint
ALTER TABLE "scam_reports" ALTER COLUMN "moderation_state" SET DEFAULT 'pending'::"public"."moderation_state";--> statement-breakpoint
ALTER TABLE "scam_reports" ALTER COLUMN "moderation_state" SET DATA TYPE "public"."moderation_state" USING "moderation_state"::"public"."moderation_state";--> statement-breakpoint
CREATE INDEX "scam_report_events_identifier_hash_idx" ON "scam_report_events" USING btree ("identifier_hash");