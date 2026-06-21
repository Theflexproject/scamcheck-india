/**
 * Deterministic extraction of Indian financial identifiers from free text.
 *
 * Pure + unit-tested. We use regex (not the LLM) for the identifier *strings*
 * because they have strict formats and we want them exact and reproducible.
 * The semantic "claimed entity/person name" still comes from the AI module.
 */

export interface ExtractedIdentifiers {
  /** UPI VPAs, e.g. "name@oksbi", "9999@paytm". */
  upiIds: string[];
  /** GSTINs (15-char), uppercased. */
  gstins: string[];
  /** IFSC codes (11-char), uppercased. */
  ifscCodes: string[];
  /** Candidate bank account numbers (9–18 digits). */
  accountNumbers: string[];
}

// UPI VPA: local@handle where the handle has NO dot (that would be an email TLD).
// The trailing lookahead rejects email domains like "user@gmail.com".
const UPI_RE = /[a-z0-9][a-z0-9.\-_]{1,}@[a-z][a-z0-9]{1,}(?![a-z0-9.])/gi;

// GSTIN: 2 state digits, 5 letters (PAN), 4 digits, 1 letter, 1 entity char, 'Z', 1 checksum.
const GSTIN_RE = /\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g;

// IFSC: 4 letters + '0' + 6 alphanumerics.
const IFSC_RE = /\b[A-Z]{4}0[A-Z0-9]{6}\b/g;

// Bank account: 9–18 digits, not adjacent to other digits.
const ACCOUNT_RE = /(?<!\d)\d{9,18}(?!\d)/g;

function uniq(arr: string[]): string[] {
  return Array.from(new Set(arr));
}

export function extractIdentifiers(text: string): ExtractedIdentifiers {
  const upper = text.toUpperCase();

  const upiIds = uniq((text.match(UPI_RE) ?? []).map((s) => s.toLowerCase()));
  const gstins = uniq(upper.match(GSTIN_RE) ?? []);
  const ifscCodes = uniq(upper.match(IFSC_RE) ?? []);

  // Account numbers overlap with phone numbers / amounts, so only keep them as
  // candidates; the payment checker uses them ONLY when an IFSC is also present.
  const accountNumbers = uniq(
    (text.match(ACCOUNT_RE) ?? []).filter((n) => !gstins.some((g) => g.includes(n))),
  );

  return { upiIds, gstins, ifscCodes, accountNumbers };
}

/** True if there is at least one identifier worth a (paid) verification call. */
export function hasVerifiableIdentifier(ids: ExtractedIdentifiers): boolean {
  return (
    ids.upiIds.length > 0 ||
    ids.gstins.length > 0 ||
    (ids.ifscCodes.length > 0 && ids.accountNumbers.length > 0)
  );
}
