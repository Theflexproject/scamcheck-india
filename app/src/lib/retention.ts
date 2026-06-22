/**
 * Retention enforcement (the core DPDP engineering).
 *
 * Two stores, two rules:
 *  - EPHEMERAL pii_blobs: purge as soon as they expire (short TTL).
 *  - RETAINED audit_logs (anonymized): kept >= LOG_RETENTION_DAYS (1 year) even
 *    after a user erases their account, then purged for data minimization.
 * `checks` rows (anonymized) age out on the same 1-year boundary.
 *
 * Run by the scheduled cron job (see /api/cron/purge + vercel.json), or by
 * Supabase pg_cron (see docs/dpdp-retention.md).
 */
import { lt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { auditLogs, checks, piiBlobs } from "@/db/schema";
import { LOG_RETENTION_DAYS } from "@/lib/consent";

export interface RetentionResult {
  purgedPiiBlobs: number;
  purgedAuditLogs: number;
  purgedChecks: number;
  ranAt: string;
}

export async function runRetention(now: Date = new Date()): Promise<RetentionResult> {
  const cutoff = new Date(now.getTime() - LOG_RETENTION_DAYS * 86_400_000);

  // 1) Ephemeral PII past its TTL → gone.
  const piiDeleted = await db
    .delete(piiBlobs)
    .where(lt(piiBlobs.expiresAt, now))
    .returning({ id: piiBlobs.id });

  // 2) Anonymized logs older than the 1-year floor → purge (data minimization).
  const logsDeleted = await db
    .delete(auditLogs)
    .where(lt(auditLogs.createdAt, cutoff))
    .returning({ id: auditLogs.id });

  // 3) Anonymized checks older than 1 year (cascades to any stray child rows).
  const checksDeleted = await db
    .delete(checks)
    .where(lt(checks.createdAt, cutoff))
    .returning({ id: checks.id });

  return {
    purgedPiiBlobs: piiDeleted.length,
    purgedAuditLogs: logsDeleted.length,
    purgedChecks: checksDeleted.length,
    ranAt: now.toISOString(),
  };
}

/** Count rows currently eligible for purge (used by the cron endpoint dry-run). */
export async function retentionPreview(now: Date = new Date()): Promise<RetentionResult> {
  const cutoff = new Date(now.getTime() - LOG_RETENTION_DAYS * 86_400_000);
  const [pii] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(piiBlobs)
    .where(lt(piiBlobs.expiresAt, now));
  const [logs] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(auditLogs)
    .where(lt(auditLogs.createdAt, cutoff));
  const [chk] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(checks)
    .where(lt(checks.createdAt, cutoff));
  return {
    purgedPiiBlobs: Number(pii?.n ?? 0),
    purgedAuditLogs: Number(logs?.n ?? 0),
    purgedChecks: Number(chk?.n ?? 0),
    ranAt: now.toISOString(),
  };
}
