/**
 * Pure core of the scam-DB checker.
 *
 * `collectScamIdentifiers` pulls cross-checkable identifiers (phone / UPI /
 * domain) out of input text. `reportToEvidence` turns a scam_reports rollup into
 * `Evidence`, scaling severity by CORROBORATION — never by a single unverified
 * report (gameable + defamation risk, per the Phase-7 brief).
 *
 * Severity ladder (one identifier can reach at most `high` from unverified
 * volume; only an admin/auto-`corroborated` entry reaches `critical`):
 *   1 report                         -> low      (-> CAUTION at most)
 *   2 reports                        -> medium
 *   >= CORROBORATION_HIGH_AT (3)     -> high     (-> CAUTION at most)
 *   moderationState "corroborated"   -> critical (-> can reach HIGH_RISK)
 *   status "disputed"                -> low      (contested; do not act strongly)
 *   "rejected"/"removed"             -> excluded (null)
 * Because HIGH_RISK needs a critical or two highs, a lone reported identifier
 * cannot by itself flip a verdict to HIGH_RISK unless it is corroborated.
 */
import type { Evidence, Severity } from "@/lib/types";
import { extractIdentifiers } from "@/checkers/identifiers";
import { extractUrls, hostnameOf, registrableDomain } from "@/checkers/link/core";
import {
  SCAM_IDENTIFIER_TYPES,
  type ScamIdentifier,
  type ScamIdentifierType,
} from "@/lib/identifier-hash";

/** Distinct independent reports needed before a (non-corroborated) entry is `high`. */
export const CORROBORATION_HIGH_AT = 3;
/** Distinct independent reporters at which a report auto-promotes to `corroborated`. */
export const REPORT_AUTO_CORROBORATE_AT = 5;

const PHONE_RE = /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)/g;

/** Pull phone / UPI / domain identifiers from free text (deduped). */
export function collectScamIdentifiers(text: string): ScamIdentifier[] {
  const out: ScamIdentifier[] = [];
  const seen = new Set<string>();
  const add = (type: ScamIdentifierType, value: string) => {
    const key = `${type}:${value.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ type, value });
    }
  };

  const ids = extractIdentifiers(text);
  for (const upi of ids.upiIds) add("upi", upi);

  for (const phone of text.match(PHONE_RE) ?? []) {
    add("number", phone.replace(/\D/g, "").slice(-10));
  }

  for (const url of extractUrls(text, 5)) {
    const host = hostnameOf(url);
    if (host) add("domain", registrableDomain(host));
  }

  return out.filter((i) => SCAM_IDENTIFIER_TYPES.includes(i.type));
}

const LABEL: Record<ScamIdentifierType, string> = {
  number: "phone number",
  upi: "UPI ID",
  domain: "website",
  url: "website",
};

export interface ReportRollup {
  reportCount: number;
  moderationState: "pending" | "corroborated" | "rejected";
  status: string; // "active" | "disputed" | "removed" | ...
}

/** Decide severity for a matched scam-DB rollup (null = excluded). */
export function severityForReport(r: ReportRollup): Severity | null {
  if (r.moderationState === "rejected" || r.status === "removed") return null;
  if (r.status === "disputed") return "low";
  if (r.moderationState === "corroborated") return "critical";
  if (r.reportCount >= CORROBORATION_HIGH_AT) return "high";
  if (r.reportCount === 2) return "medium";
  return "low";
}

/** Turn a matched scam-DB rollup into user-facing risk Evidence (or null). */
export function reportToEvidence(
  identifier: ScamIdentifier,
  rollup: ReportRollup,
): Evidence | null {
  const severity = severityForReport(rollup);
  if (!severity) return null;

  const label = LABEL[identifier.type];
  const verified = rollup.moderationState === "corroborated";
  const disputed = rollup.status === "disputed";
  const n = rollup.reportCount;

  let detail: string;
  if (disputed) {
    detail = `This ${label} (${identifier.value}) has prior scam reports on ScamCheck, but the entry is currently under dispute/review — treat as unconfirmed.`;
  } else if (verified) {
    detail = `This ${label} (${identifier.value}) is a corroborated scam identifier on ScamCheck, reported by ${n} independent ${n === 1 ? "person" : "people"}.`;
  } else if (n >= 2) {
    detail = `This ${label} (${identifier.value}) has been reported as a scam by ${n} independent ${n === 1 ? "person" : "people"} on ScamCheck.`;
  } else {
    detail = `This ${label} (${identifier.value}) has been reported once before on ScamCheck — unconfirmed, treat with caution.`;
  }

  const citation = disputed
    ? "ScamCheck — community reports (under review)"
    : verified
      ? "ScamCheck — corroborated community reports"
      : "ScamCheck — community reports";

  return {
    source: "scamdb",
    signal: `scamdb_${identifier.type}_reported`,
    severity,
    polarity: "risk",
    detail,
    citation,
  };
}
