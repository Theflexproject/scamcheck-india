CREATE TYPE "public"."evidence_polarity" AS ENUM('risk', 'positive');--> statement-breakpoint
CREATE TYPE "public"."evidence_source" AS ENUM('ocr', 'ai', 'link', 'payment', 'scamdb', 'engine');--> statement-breakpoint
CREATE TYPE "public"."identifier_type" AS ENUM('number', 'upi', 'url', 'domain', 'gstin');--> statement-breakpoint
CREATE TYPE "public"."input_type" AS ENUM('text', 'screenshot', 'link', 'phone', 'upi', 'gstin', 'mixed');--> statement-breakpoint
CREATE TYPE "public"."moderation_state" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."severity" AS ENUM('low', 'medium', 'high', 'critical');--> statement-breakpoint
CREATE TYPE "public"."tier" AS ENUM('free', 'paid');--> statement-breakpoint
CREATE TYPE "public"."verdict" AS ENUM('SAFE', 'CAUTION', 'HIGH_RISK', 'COULD_NOT_VERIFY');--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"event" text NOT NULL,
	"anonymized_payload" jsonb
);
--> statement-breakpoint
CREATE TABLE "checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"input_type" "input_type" NOT NULL,
	"locale" text DEFAULT 'en' NOT NULL,
	"tier" "tier" DEFAULT 'free' NOT NULL,
	"verdict" "verdict",
	"result_summary" text
);
--> statement-breakpoint
CREATE TABLE "evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"check_id" uuid NOT NULL,
	"source" "evidence_source" NOT NULL,
	"signal" text NOT NULL,
	"severity" "severity" NOT NULL,
	"polarity" "evidence_polarity" NOT NULL,
	"detail" text NOT NULL,
	"citation" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pii_blobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"check_id" uuid NOT NULL,
	"encrypted_payload" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scam_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier_type" "identifier_type" NOT NULL,
	"identifier_hash" text NOT NULL,
	"report_count" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"moderation_state" "moderation_state" DEFAULT 'pending' NOT NULL,
	"first_seen" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_check_id_checks_id_fk" FOREIGN KEY ("check_id") REFERENCES "public"."checks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pii_blobs" ADD CONSTRAINT "pii_blobs_check_id_checks_id_fk" FOREIGN KEY ("check_id") REFERENCES "public"."checks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "evidence_check_id_idx" ON "evidence" USING btree ("check_id");--> statement-breakpoint
CREATE INDEX "pii_blobs_expires_at_idx" ON "pii_blobs" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "scam_reports_identifier_hash_idx" ON "scam_reports" USING btree ("identifier_hash");