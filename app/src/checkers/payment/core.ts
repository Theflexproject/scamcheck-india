/**
 * Pure core of the India verification (payment/identity) checker — the moat.
 *
 * Name matching + evidence normalization live here, free of any network. This
 * is the legally + commercially sensitive part (a registered-name vs claimed-
 * name mismatch is our strongest fraud signal), so it is deterministic and
 * heavily unit-tested. Network wrappers in `../payment.ts` call these.
 */
import type { Evidence } from "@/lib/types";

// ── Name normalization & fuzzy comparison ──────────────────────────────────

// Tokens that carry no identity signal — company/legal/role suffixes & fillers.
const NOISE_TOKENS = new Set([
  "private", "pvt", "limited", "ltd", "llp", "inc", "incorporated", "corp",
  "corporation", "company", "co", "and", "the", "msrs", "mr", "mrs", "ms",
  "shri", "smt", "m/s", "ms.", "services", "service", "solutions", "solution",
  "technologies", "technology", "tech", "enterprises", "enterprise", "industries",
  "india", "bharat", "store", "stores", "trading", "traders", "group",
]);

/** Lowercase, strip accents/punctuation, drop noise tokens, collapse spaces. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\bm\/s\b\.?/g, " ") // "M/s" / "Messrs" honorific prefix
    .replace(/\bmessrs\b\.?/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t && !NOISE_TOKENS.has(t))
    .join(" ")
    .trim();
}

function tokenSet(s: string): Set<string> {
  return new Set(s.split(/\s+/).filter(Boolean));
}

export interface NameComparison {
  /** Whether the two names are considered the same identity. */
  match: boolean;
  /** Similarity 0–1. */
  score: number;
  /** True when we can't meaningfully compare (a name is missing/empty after normalization). */
  indeterminate: boolean;
}

/**
 * Compare a claimed name to a registered name.
 *
 * Bias is intentional: we require STRONG similarity (>= 0.7) to call it a match,
 * because a false "match" would falsely reassure a victim (CLAUDE.md #2/#3).
 */
export function compareNames(claimed: string, registered: string): NameComparison {
  const a = normalizeName(claimed ?? "");
  const b = normalizeName(registered ?? "");
  if (!a || !b) return { match: false, score: 0, indeterminate: true };
  if (a === b) return { match: true, score: 1, indeterminate: false };

  // Substring containment (e.g. "flipkart" vs "flipkart internet") is a strong match.
  if ((a.length >= 4 && b.includes(a)) || (b.length >= 4 && a.includes(b))) {
    return { match: true, score: 0.9, indeterminate: false };
  }

  const A = tokenSet(a);
  const B = tokenSet(b);
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  const union = new Set([...A, ...B]).size;
  const score = union === 0 ? 0 : inter / union;
  return { match: score >= 0.7, score, indeterminate: false };
}

// ── Evidence normalizers ────────────────────────────────────────────────────

function ev(
  signal: string,
  severity: Evidence["severity"],
  polarity: Evidence["polarity"],
  detail: string,
  citation: string,
): Evidence {
  return { source: "payment", signal, severity, polarity, detail, citation };
}

export interface NameMatchInput {
  identifier: string;
  registeredName: string;
  claimedName?: string;
  citation: string;
}

/**
 * UPI VPA verification → evidence. Mismatch = critical risk; clean match =
 * strong positive. No claimed name to compare against → no comparison evidence.
 */
export function upiNameToEvidence(input: NameMatchInput): Evidence[] {
  return nameMatchToEvidence(input, {
    mismatchSignal: "upi_name_mismatch",
    matchSignal: "upi_name_match",
    noun: "UPI ID",
  });
}

/** Bank account penny-drop name-match → evidence. Same severities as UPI. */
export function bankNameToEvidence(input: NameMatchInput): Evidence[] {
  return nameMatchToEvidence(input, {
    mismatchSignal: "bank_account_name_mismatch",
    matchSignal: "bank_account_name_match",
    noun: "bank account",
  });
}

function nameMatchToEvidence(
  { identifier, registeredName, claimedName, citation }: NameMatchInput,
  opts: { mismatchSignal: string; matchSignal: string; noun: string },
): Evidence[] {
  if (!registeredName?.trim()) return [];
  if (!claimedName?.trim()) {
    // We resolved a registered name but have no claim to compare it to.
    return [
      ev(
        "registered_name_unconfirmed",
        "low",
        "risk",
        `The ${opts.noun} ${identifier} is registered to "${registeredName}", but the message does not state who it should belong to — verify this is who you expect.`,
        citation,
      ),
    ];
  }
  const cmp = compareNames(claimedName, registeredName);
  if (cmp.match) {
    return [
      ev(
        opts.matchSignal,
        "high",
        "positive",
        `The ${opts.noun} ${identifier} is registered to "${registeredName}", which matches the claimed name "${claimedName}".`,
        citation,
      ),
    ];
  }
  return [
    ev(
      opts.mismatchSignal,
      "critical",
      "risk",
      `The ${opts.noun} ${identifier} is registered to "${registeredName}", but the message claims to be "${claimedName}". The names do not match — a common sign of a fraudulent payee.`,
      citation,
    ),
  ];
}

export interface GstinResultInput {
  gstin: string;
  valid: boolean;
  active?: boolean;
  legalName?: string;
  claimedName?: string;
  citation: string;
}

/** GSTIN verification → evidence. */
export function gstinToEvidence(input: GstinResultInput): Evidence[] {
  const { gstin, valid, active, legalName, claimedName, citation } = input;
  if (!valid) {
    return [
      ev(
        "gstin_unverifiable",
        "medium",
        "risk",
        `The GSTIN ${gstin} could not be verified as a valid, registered GST number.`,
        citation,
      ),
    ];
  }
  if (active === false) {
    return [
      ev(
        "gstin_inactive",
        "high",
        "risk",
        `The GSTIN ${gstin} exists but is not active (cancelled/suspended).`,
        citation,
      ),
    ];
  }
  if (legalName && claimedName) {
    const cmp = compareNames(claimedName, legalName);
    if (cmp.match) {
      return [
        ev(
          "gstin_verified_match",
          "high",
          "positive",
          `The GSTIN ${gstin} is active and registered to "${legalName}", matching the claimed business "${claimedName}".`,
          citation,
        ),
      ];
    }
    return [
      ev(
        "gstin_name_mismatch",
        "high",
        "risk",
        `The GSTIN ${gstin} is registered to "${legalName}", but the message claims to be "${claimedName}".`,
        citation,
      ),
    ];
  }
  // Valid + active but nothing to compare to: a mild positive datapoint.
  return [
    ev(
      "gstin_active",
      "medium",
      "positive",
      `The GSTIN ${gstin} is a valid, active GST registration${legalName ? ` for "${legalName}"` : ""}.`,
      citation,
    ),
  ];
}
