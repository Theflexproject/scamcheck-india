/**
 * Shared domain types for ScamCheck India.
 *
 * These are the load-bearing vocabulary of the product. The Verdict Engine
 * (Phase 2) consumes `Evidence[]` and produces a `Verdict` strictly per
 * `docs/verdict-rulebook.md`. Keep this file in sync with that document and
 * with the Drizzle enums in `src/db/schema.ts`.
 */

/**
 * The ONLY allowed verdict outputs. We never emit a categorical "scam"
 * label about a named party (CLAUDE.md hard rule #1).
 */
export const VERDICTS = ["SAFE", "CAUTION", "HIGH_RISK", "COULD_NOT_VERIFY"] as const;
export type Verdict = (typeof VERDICTS)[number];

/** Evidence severity, per the rulebook's severity guide. */
export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

/**
 * Whether a piece of evidence raises risk or supports safety. The engine
 * scores risk signals by severity but also counts positive verification
 * (e.g. UPI registered-name matches claimed entity).
 */
export const EVIDENCE_POLARITIES = ["risk", "positive"] as const;
export type EvidencePolarity = (typeof EVIDENCE_POLARITIES)[number];

/** Which checker module produced a piece of evidence. */
export const EVIDENCE_SOURCES = ["ocr", "ai", "link", "payment", "scamdb", "engine"] as const;
export type EvidenceSource = (typeof EVIDENCE_SOURCES)[number];

/** What the user submitted. `mixed` = multiple identifiers in one input. */
export const INPUT_TYPES = ["text", "screenshot", "link", "phone", "upi", "gstin", "mixed"] as const;
export type InputType = (typeof INPUT_TYPES)[number];

/** Billing tier. Expensive verification is gated to `paid` (CLAUDE.md rule #6). */
export const TIERS = ["free", "paid"] as const;
export type Tier = (typeof TIERS)[number];

/**
 * A single structured signal from a checker. Verdicts and user-facing
 * reasons are built ONLY from these — never from unstructured model output.
 */
export interface Evidence {
  source: EvidenceSource;
  /** Stable machine key for the signal, e.g. "safe_browsing_hit", "upi_name_mismatch". */
  signal: string;
  severity: Severity;
  polarity: EvidencePolarity;
  /** Plain-language explanation shown to the user. */
  detail: string;
  /** Where this came from, e.g. "Google Safe Browsing", "RBI", "WHOIS". */
  citation?: string;
}

/** The complete result the orchestrator returns for a check. */
export interface CheckResult {
  verdict: Verdict;
  /** Plain-language reasons, derived only from `evidence`. */
  reasons: string[];
  evidence: Evidence[];
  /** Standing disclaimers attached to every verdict. */
  disclaimers: string[];
}
