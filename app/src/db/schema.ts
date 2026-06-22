/**
 * Drizzle schema for ScamCheck India (Postgres / Supabase).
 *
 * Maps ARCHITECTURE.md → Data model. Two-store DPDP discipline (CLAUDE.md #5):
 *   - `pii_blobs`   = ephemeral raw PII / screenshots, short TTL, purge fast.
 *   - `audit_logs`  = anonymized signals, retained >= 1 year, never mixed with PII.
 *
 * Enum values are sourced from `src/lib/types.ts` so the DB and the app share
 * one vocabulary. Update the rulebook → update types → update this schema.
 */
import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import {
  VERDICTS,
  SEVERITIES,
  EVIDENCE_POLARITIES,
  EVIDENCE_SOURCES,
  INPUT_TYPES,
  TIERS,
} from "../lib/types";

// ── Enums ────────────────────────────────────────────────────────────────
export const verdictEnum = pgEnum("verdict", VERDICTS);
export const severityEnum = pgEnum("severity", SEVERITIES);
export const evidencePolarityEnum = pgEnum("evidence_polarity", EVIDENCE_POLARITIES);
export const evidenceSourceEnum = pgEnum("evidence_source", EVIDENCE_SOURCES);
export const inputTypeEnum = pgEnum("input_type", INPUT_TYPES);
export const tierEnum = pgEnum("tier", TIERS);

/** Kinds of identifier we can record in the compounding scam DB. */
export const identifierTypeEnum = pgEnum("identifier_type", [
  "number",
  "upi",
  "url",
  "domain",
  "gstin",
]);

/** Moderation lifecycle for a community-sourced scam report. */
export const moderationStateEnum = pgEnum("moderation_state", [
  "pending",
  "corroborated",
  "rejected",
]);

/** Where a scam-report event came from (provenance). */
export const reportSourceEnum = pgEnum("report_source", [
  "user", // a person used the "Report a scam" flow
  "auto_high_risk_check", // an automated sighting from a HIGH_RISK check result
  "dispute", // an owner/affected party disputed an entry (takedown path)
]);

/** Paid products. */
export const paymentProductEnum = pgEnum("payment_product", ["deep_check", "monthly_pass"]);

/** Payment lifecycle. */
export const paymentStatusEnum = pgEnum("payment_status", ["created", "paid", "failed"]);

/** Grievance lifecycle (DPDP grievance redressal). */
export const grievanceStatusEnum = pgEnum("grievance_status", ["open", "in_progress", "resolved"]);

/** Personal-data-breach handling lifecycle. */
export const breachStatusEnum = pgEnum("breach_status", [
  "detected",
  "reported_dpbi",
  "users_notified",
  "closed",
]);

// ── checks ───────────────────────────────────────────────────────────────
// One row per "is this legit?" check. NO raw PII lives here.
export const checks = pgTable("checks", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  inputType: inputTypeEnum("input_type").notNull(),
  locale: text("locale").notNull().default("en"),
  tier: tierEnum("tier").notNull().default("free"),
  /** Null until the Verdict Engine decides. */
  verdict: verdictEnum("verdict"),
  /** Short anonymized summary of the outcome (no PII). */
  resultSummary: text("result_summary"),
});

// ── evidence ─────────────────────────────────────────────────────────────
// Structured signals emitted by checkers; verdict + reasons derive only from these.
export const evidence = pgTable(
  "evidence",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    checkId: uuid("check_id")
      .notNull()
      .references(() => checks.id, { onDelete: "cascade" }),
    source: evidenceSourceEnum("source").notNull(),
    signal: text("signal").notNull(),
    severity: severityEnum("severity").notNull(),
    polarity: evidencePolarityEnum("polarity").notNull(),
    detail: text("detail").notNull(),
    citation: text("citation"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("evidence_check_id_idx").on(t.checkId)],
);

// ── pii_blobs ────────────────────────────────────────────────────────────
// EPHEMERAL store: the ONLY place raw screenshots/identifiers live. Short TTL.
// A retention job purges rows past `expires_at` (DPDP, CLAUDE.md #5).
export const piiBlobs = pgTable(
  "pii_blobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    checkId: uuid("check_id")
      .notNull()
      .references(() => checks.id, { onDelete: "cascade" }),
    /** Encrypted payload (raw text / screenshot bytes / identifiers). */
    encryptedPayload: text("encrypted_payload").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("pii_blobs_expires_at_idx").on(t.expiresAt)],
);

// ── scam_reports ─────────────────────────────────────────────────────────
// Compounding scam DB. Identifiers are stored HASHED, never in the clear.
export const scamReports = pgTable(
  "scam_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifierType: identifierTypeEnum("identifier_type").notNull(),
    /** Hash of the normalized identifier (number/upi/url/domain/gstin). */
    identifierHash: text("identifier_hash").notNull(),
    reportCount: integer("report_count").notNull().default(1),
    /** Free-form lifecycle status, e.g. "active" / "disputed" / "removed". */
    status: text("status").notNull().default("active"),
    moderationState: moderationStateEnum("moderation_state").notNull().default("pending"),
    firstSeen: timestamp("first_seen", { withTimezone: true }).defaultNow().notNull(),
    lastSeen: timestamp("last_seen", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("scam_reports_identifier_hash_idx").on(t.identifierHash)],
);

// ── scam_report_events ─────────────────────────────────────────────────────
// Per-report PROVENANCE log behind the scam_reports rollup. Stores who reported
// what, when — but only HASHED identifiers and a HASHED reporter reference
// (never a raw IP / phone / UPI). Corroboration = COUNT(DISTINCT reporter_ref).
export const scamReportEvents = pgTable(
  "scam_report_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifierType: identifierTypeEnum("identifier_type").notNull(),
    identifierHash: text("identifier_hash").notNull(),
    source: reportSourceEnum("source").notNull(),
    /** HMAC-hashed reporter reference (e.g. hashed IP). Never a raw identifier. */
    reporterRef: text("reporter_ref"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("scam_report_events_identifier_hash_idx").on(t.identifierHash)],
);

// ── audit_logs ───────────────────────────────────────────────────────────
// RETAINED store (>= 1 year, DPDP). Anonymized payloads only — no direct PII.
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    event: text("event").notNull(),
    anonymizedPayload: jsonb("anonymized_payload"),
  },
  (t) => [index("audit_logs_created_at_idx").on(t.createdAt)],
);

// ── entitlements ───────────────────────────────────────────────────────────
// Server-side source of truth for a user's paid status. Keyed by the Supabase
// auth user id (no cross-schema FK to auth.users). Tier is DERIVED from this —
// never trusted from the client (CLAUDE.md #6).
export const entitlements = pgTable("entitlements", {
  userId: uuid("user_id").primaryKey(), // = auth.users.id
  /** Active monthly pass expiry (unlimited deep checks until then). */
  monthlyPassUntil: timestamp("monthly_pass_until", { withTimezone: true }),
  /** Pay-per-check credits (consumed one per deep check when no active pass). */
  deepCheckCredits: integer("deep_check_credits").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ── payments ───────────────────────────────────────────────────────────────
// Record of Razorpay orders/payments. A user is only ever granted entitlement
// after the payment SIGNATURE is verified server-side.
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    razorpayOrderId: text("razorpay_order_id").notNull(),
    razorpayPaymentId: text("razorpay_payment_id"),
    product: paymentProductEnum("product").notNull(),
    /** Amount in paise. */
    amount: integer("amount").notNull(),
    currency: text("currency").notNull().default("INR"),
    status: paymentStatusEnum("status").notNull().default("created"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("payments_razorpay_order_id_idx").on(t.razorpayOrderId)],
);

// ── profiles ───────────────────────────────────────────────────────────────
// Minimal correctable user profile (the bit of PII a user can rectify). Keyed
// by the Supabase auth user id. Deleted on erasure (logs are NOT — see below).
export const profiles = pgTable("profiles", {
  userId: uuid("user_id").primaryKey(), // = auth.users.id
  displayName: text("display_name"),
  preferredLocale: text("preferred_locale").notNull().default("en"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ── user_consents ──────────────────────────────────────────────────────────
// Record of affirmative, itemized consent (DPDP §6). One row per grant; we keep
// the consent version + the items accepted for audit.
export const userConsents = pgTable(
  "user_consents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id"), // null = consent captured before sign-in (client token)
    consentVersion: text("consent_version").notNull(),
    locale: text("locale").notNull().default("en"),
    /** The itemized purposes the user affirmatively accepted. */
    items: jsonb("items"),
    grantedAt: timestamp("granted_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("user_consents_user_id_idx").on(t.userId)],
);

// ── grievances ─────────────────────────────────────────────────────────────
// DPDP grievance intake. Resolve within the published window; status tracked.
export const grievances = pgTable(
  "grievances",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id"),
    name: text("name").notNull(),
    email: text("email").notNull(),
    category: text("category").notNull().default("general"),
    message: text("message").notNull(),
    status: grievanceStatusEnum("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("grievances_status_idx").on(t.status)],
);

// ── breach_events ──────────────────────────────────────────────────────────
// Personal-data-breach register. Drives the 72-hour DPBI + user notification.
export const breachEvents = pgTable("breach_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  detectedAt: timestamp("detected_at", { withTimezone: true }).notNull(),
  summary: text("summary").notNull(),
  natureOfData: text("nature_of_data").notNull(),
  approxAffected: integer("approx_affected").notNull().default(0),
  mitigation: text("mitigation"),
  status: breachStatusEnum("status").notNull().default("detected"),
  reportedDpbiAt: timestamp("reported_dpbi_at", { withTimezone: true }),
  usersNotifiedAt: timestamp("users_notified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Inferred row types for use across the app.
export type Check = typeof checks.$inferSelect;
export type NewCheck = typeof checks.$inferInsert;
export type EvidenceRow = typeof evidence.$inferSelect;
export type NewEvidenceRow = typeof evidence.$inferInsert;
export type PiiBlob = typeof piiBlobs.$inferSelect;
export type NewPiiBlob = typeof piiBlobs.$inferInsert;
export type ScamReport = typeof scamReports.$inferSelect;
export type NewScamReport = typeof scamReports.$inferInsert;
export type ScamReportEvent = typeof scamReportEvents.$inferSelect;
export type NewScamReportEvent = typeof scamReportEvents.$inferInsert;
export type Entitlement = typeof entitlements.$inferSelect;
export type NewEntitlement = typeof entitlements.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
export type UserConsent = typeof userConsents.$inferSelect;
export type NewUserConsent = typeof userConsents.$inferInsert;
export type Grievance = typeof grievances.$inferSelect;
export type NewGrievance = typeof grievances.$inferInsert;
export type BreachEvent = typeof breachEvents.$inferSelect;
export type NewBreachEvent = typeof breachEvents.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;
