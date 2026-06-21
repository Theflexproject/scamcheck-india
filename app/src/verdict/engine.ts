/**
 * The Verdict Engine — the ONLY place evidence becomes a verdict.
 *
 * Pure, deterministic, and a faithful implementation of `docs/verdict-rulebook.md`.
 * Given `Evidence[]` it returns a `CheckResult` (verdict + plain-language reasons
 * derived only from the evidence + standing disclaimers). It performs no I/O.
 *
 * Legally load-bearing (CLAUDE.md hard rules #1–#3): it can never emit a
 * categorical "scam" label about a named party, never a false "Safe", and on
 * ambiguity it always picks the more cautious verdict.
 */
import type { CheckResult, Evidence, Verdict } from "@/lib/types";
import {
  DISCLAIMER_ALWAYS,
  DISCLAIMER_NO_FLAG_NOT_SAFE,
  NAMES_REAL_PARTY_SIGNAL,
  OVERRIDE_HIGH_RISK_SIGNALS,
  SEVERITY_RANK,
  VERIFICATION_SOURCES,
} from "./rules";

/** Order risk evidence strongest-first for reason rendering. */
function bySeverityDesc(a: Evidence, b: Evidence): number {
  return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
}

/** Turn an evidence item into a user-facing reason line (cited where possible). */
function toReason(e: Evidence): string {
  return e.citation ? `${e.detail} (${e.citation})` : e.detail;
}

/**
 * Decide the verdict for a set of evidence.
 *
 * Algorithm (rulebook §"Scoring → verdict", §"Hard overrides", §"bias to caution"):
 *   1. critical risk, or >=2 high risk        -> HIGH_RISK
 *   2. exactly 1 high, or >=2 medium           -> CAUTION
 *   3. strong positive verification & no risk >= medium -> SAFE
 *   4. any remaining risk signal               -> CAUTION   (bias to caution / tiebreak;
 *                                                 subsumes rulebook rule 5 and the
 *                                                 "ambiguity -> more cautious" clause)
 *   5. otherwise (no risk signals, no strong verification) -> COULD_NOT_VERIFY
 * Then:
 *   - Hard-override signals force at least HIGH_RISK.
 *   - Named-party cap: HIGH_RISK reached WITHOUT an override and WITHOUT confirming
 *     (verification-source high/critical, or positive) evidence about a named real
 *     party is downgraded to CAUTION — we never accuse a named party as fact.
 */
export function decideVerdict(evidence: Evidence[]): CheckResult {
  const risk = evidence.filter((e) => e.polarity === "risk");
  const positive = evidence.filter((e) => e.polarity === "positive");

  const criticalCount = risk.filter((e) => e.severity === "critical").length;
  const highCount = risk.filter((e) => e.severity === "high").length;
  const mediumCount = risk.filter((e) => e.severity === "medium").length;

  const hasRisk = risk.length > 0;
  const hasMediumPlus = risk.some((e) => SEVERITY_RANK[e.severity] >= SEVERITY_RANK.medium);
  // "Strong" positive verification = a high/critical positive signal (e.g. UPI
  // registered-name matches). We require strength so we never grant a false SAFE.
  const strongPositive = positive.some((e) => SEVERITY_RANK[e.severity] >= SEVERITY_RANK.high);

  const overrideHigh = risk.some((e) => OVERRIDE_HIGH_RISK_SIGNALS.has(e.signal));

  // ── Base score ──────────────────────────────────────────────────────────
  let verdict: Verdict;
  if (criticalCount >= 1 || highCount >= 2) {
    verdict = "HIGH_RISK";
  } else if (highCount === 1 || mediumCount >= 2) {
    verdict = "CAUTION";
  } else if (strongPositive && !hasMediumPlus) {
    verdict = "SAFE";
  } else if (hasRisk) {
    verdict = "CAUTION";
  } else {
    verdict = "COULD_NOT_VERIFY";
  }

  // ── Hard overrides (always win): force at least HIGH_RISK ─────────────────
  if (overrideHigh) {
    verdict = "HIGH_RISK";
  }

  // ── Named-party defamation cap ────────────────────────────────────────────
  if (verdict === "HIGH_RISK" && !overrideHigh) {
    const namesRealParty = evidence.some((e) => e.signal === NAMES_REAL_PARTY_SIGNAL);
    const confirmingEvidence =
      risk.some(
        (e) =>
          VERIFICATION_SOURCES.has(e.source) &&
          SEVERITY_RANK[e.severity] >= SEVERITY_RANK.high,
      ) || positive.length > 0;
    if (namesRealParty && !confirmingEvidence) {
      verdict = "CAUTION";
    }
  }

  // ── Reasons (only from evidence; risk strongest-first, then positives) ─────
  const reasons = [
    ...risk.slice().sort(bySeverityDesc).map(toReason),
    ...positive.slice().sort(bySeverityDesc).map(toReason),
  ];

  // ── Disclaimers ───────────────────────────────────────────────────────────
  const disclaimers = [DISCLAIMER_ALWAYS];
  if (verdict === "SAFE" || verdict === "COULD_NOT_VERIFY") {
    disclaimers.push(DISCLAIMER_NO_FLAG_NOT_SAFE);
  }

  return { verdict, reasons, evidence, disclaimers };
}
