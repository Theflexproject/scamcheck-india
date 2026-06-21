/**
 * Scam-DB service (Phase 7) — the compounding fraud database.
 *
 * Responsibilities:
 *  - crossCheck(): match a check's identifiers (hashed) against prior reports and
 *    emit corroboration-scaled Evidence for the Verdict Engine.
 *  - logCheckOutcome(): record anonymized signals from every completed check
 *    (audit_logs, retained >=1yr) + auto sightings on HIGH_RISK (provenance only).
 *  - submitReport() / submitDispute(): the "report a scam" + takedown flows.
 *
 * Safety posture (highest legal-risk feature):
 *  - HASHED identifiers + hashed reporter refs only. No raw PII in this store.
 *  - Verdict-moving risk comes ONLY from human reports + admin/auto corroboration,
 *    never from a single report and never from auto sightings (avoids both
 *    brigading/defamation and a self-reinforcing feedback loop).
 *  - Everything here degrades gracefully: a DB error never breaks a check.
 */
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { auditLogs, scamReportEvents, scamReports } from "@/db/schema";
import type { Evidence, InputType, Verdict } from "@/lib/types";
import {
  hashIdentifier,
  type ScamIdentifier,
  type ScamIdentifierType,
} from "@/lib/identifier-hash";
import { REPORT_AUTO_CORROBORATE_AT, reportToEvidence } from "./scamdb/core";

// ── Cross-check incoming identifiers against prior reports ──────────────────
export async function crossCheck(identifiers: ScamIdentifier[]): Promise<{ evidence: Evidence[] }> {
  const byHash = new Map<string, ScamIdentifier>();
  for (const id of identifiers) {
    const h = hashIdentifier(id.type, id.value);
    if (h) byHash.set(h, id);
  }
  if (byHash.size === 0) return { evidence: [] };

  try {
    const rows = await db
      .select()
      .from(scamReports)
      .where(inArray(scamReports.identifierHash, [...byHash.keys()]));

    const evidence: Evidence[] = [];
    for (const row of rows) {
      const id = byHash.get(row.identifierHash);
      if (!id) continue;
      const ev = reportToEvidence(id, {
        reportCount: row.reportCount,
        moderationState: row.moderationState,
        status: row.status,
      });
      if (ev) evidence.push(ev);
    }
    return { evidence };
  } catch (e) {
    console.error("[scamdb] crossCheck failed:", e);
    return { evidence: [] };
  }
}

// ── Log anonymized signals from a completed check ───────────────────────────
export async function logCheckOutcome(p: {
  verdict: Verdict;
  inputType: InputType;
  identifiers: ScamIdentifier[];
}): Promise<void> {
  try {
    const hashes = p.identifiers
      .map((i) => ({ type: i.type, hash: hashIdentifier(i.type, i.value) }))
      .filter((x): x is { type: ScamIdentifierType; hash: string } => x.hash !== null);

    // Always: retained anonymized audit log (no raw PII).
    await db.insert(auditLogs).values({
      event: "check_completed",
      anonymizedPayload: {
        verdict: p.verdict,
        inputType: p.inputType,
        identifiers: hashes.map((h) => ({ type: h.type, hash: h.hash })),
        at: new Date().toISOString(),
      },
    });

    // Auto sightings on HIGH_RISK: provenance/analytics only. They do NOT touch
    // the scam_reports rollup, so they never move a verdict (no feedback loop).
    if (p.verdict === "HIGH_RISK" && hashes.length > 0) {
      await db.insert(scamReportEvents).values(
        hashes.map((h) => ({
          identifierType: h.type,
          identifierHash: h.hash,
          source: "auto_high_risk_check" as const,
          reporterRef: null,
        })),
      );
    }
  } catch (e) {
    console.error("[scamdb] logCheckOutcome failed:", e);
  }
}

// ── Rate limiting for the public report flow (per reporter) ─────────────────
const REPORTS_PER_HOUR = 10;
const reportHits = new Map<string, number[]>();
function reportRateOk(reporterRef: string): boolean {
  const now = Date.now();
  const hits = (reportHits.get(reporterRef) ?? []).filter((t) => now - t < 3_600_000);
  if (hits.length >= REPORTS_PER_HOUR) return false;
  hits.push(now);
  reportHits.set(reporterRef, hits);
  return true;
}

export type ReportResult =
  | { ok: true; reportCount: number; moderationState: string; alreadyReported: boolean }
  | { ok: false; reason: "rate_limited" | "invalid_identifier" | "error" };

/** A user reports a scammer identifier. Dedupes per reporter; rate-limited. */
export async function submitReport(p: {
  type: ScamIdentifierType;
  value: string;
  reporterRef: string;
  note?: string;
}): Promise<ReportResult> {
  const hash = hashIdentifier(p.type, p.value);
  if (!hash) return { ok: false, reason: "invalid_identifier" };
  if (!reportRateOk(p.reporterRef)) return { ok: false, reason: "rate_limited" };

  try {
    // Dedupe: one human reporter counts once per identifier.
    const existing = await db
      .select({ id: scamReportEvents.id })
      .from(scamReportEvents)
      .where(
        and(
          eq(scamReportEvents.identifierHash, hash),
          eq(scamReportEvents.reporterRef, p.reporterRef),
          eq(scamReportEvents.source, "user"),
        ),
      )
      .limit(1);
    const alreadyReported = existing.length > 0;

    if (!alreadyReported) {
      await db.insert(scamReportEvents).values({
        identifierType: p.type,
        identifierHash: hash,
        source: "user",
        reporterRef: p.reporterRef,
        note: p.note?.slice(0, 500),
      });
    }

    // Corroboration = distinct human reporters.
    const [{ distinct }] = await db
      .select({ distinct: sql<number>`count(distinct ${scamReportEvents.reporterRef})::int` })
      .from(scamReportEvents)
      .where(
        and(eq(scamReportEvents.identifierHash, hash), eq(scamReportEvents.source, "user")),
      );
    const distinctReporters = Number(distinct) || 0;

    const existingReport = await db
      .select()
      .from(scamReports)
      .where(eq(scamReports.identifierHash, hash))
      .limit(1);

    // Never override a terminal admin state (rejected). Promote pending ->
    // corroborated only with enough INDEPENDENT human reporters.
    const current = existingReport[0];
    const nextModeration =
      current?.moderationState === "rejected"
        ? "rejected"
        : distinctReporters >= REPORT_AUTO_CORROBORATE_AT
          ? "corroborated"
          : (current?.moderationState ?? "pending");

    if (current) {
      await db
        .update(scamReports)
        .set({
          reportCount: distinctReporters,
          moderationState: nextModeration,
          lastSeen: new Date(),
        })
        .where(eq(scamReports.id, current.id));
    } else {
      await db.insert(scamReports).values({
        identifierType: p.type,
        identifierHash: hash,
        reportCount: distinctReporters,
        moderationState: nextModeration,
        status: "active",
      });
    }

    return { ok: true, reportCount: distinctReporters, moderationState: nextModeration, alreadyReported };
  } catch (e) {
    console.error("[scamdb] submitReport failed:", e);
    return { ok: false, reason: "error" };
  }
}

/** Owner/affected party disputes an entry (takedown path, IT Act §79). */
export async function submitDispute(p: {
  type: ScamIdentifierType;
  value: string;
  reason: string;
}): Promise<{ ok: boolean }> {
  const hash = hashIdentifier(p.type, p.value);
  if (!hash) return { ok: false };
  try {
    await db.insert(scamReportEvents).values({
      identifierType: p.type,
      identifierHash: hash,
      source: "dispute",
      reporterRef: null,
      note: p.reason.slice(0, 1000),
    });
    // Flag the entry as disputed (down-weighted to `low` until reviewed).
    await db
      .update(scamReports)
      .set({ status: "disputed", lastSeen: new Date() })
      .where(eq(scamReports.identifierHash, hash));
    await db.insert(auditLogs).values({
      event: "scam_report_disputed",
      anonymizedPayload: { type: p.type, hash, at: new Date().toISOString() },
    });
    return { ok: true };
  } catch (e) {
    console.error("[scamdb] submitDispute failed:", e);
    return { ok: false };
  }
}
