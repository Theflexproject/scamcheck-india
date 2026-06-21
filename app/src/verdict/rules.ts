/**
 * Verdict rules — the deterministic vocabulary the engine uses to read evidence.
 *
 * This file encodes the *machine-readable* parts of `docs/verdict-rulebook.md`:
 * the signal keys that trigger hard overrides, the named-party defamation cap,
 * and the standing disclaimers. The engine (`engine.ts`) applies them.
 *
 * Rule of the house: update the rulebook -> update these constants + the engine
 * + the tests. Nothing else in the app may convert evidence into a verdict.
 */
import type { EvidenceSource, Severity } from "@/lib/types";

/** Numeric rank for severities so we can compare them. */
export const SEVERITY_RANK: Record<Severity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

/**
 * Hard-override signal keys: presence of ANY of these forces at least HIGH_RISK,
 * regardless of score (rulebook → "Hard overrides"). These describe the *message's*
 * scam pattern, not an accusation against a named party, so they bypass the cap.
 *
 * Checkers (esp. the AI module) MUST emit these exact `signal` keys when detected.
 */
export const OVERRIDE_HIGH_RISK_SIGNALS = new Set<string>([
  // Solicits UPI PIN / OTP / password. (Entering a UPI PIN never *receives* money.)
  "otp_pin_solicitation",
  // Asks to install a remote-access / screen-share app (AnyDesk/TeamViewer/etc.).
  "remote_access_app_request",
  // "Digital arrest" / threat of arrest over video by fake police/CBI/customs.
  "digital_arrest",
  // "Pay a fee/tax/deposit to release your earnings/parcel/loan/prize."
  "advance_fee_to_release",
]);

/**
 * Marker signal indicating the input is about a NAMED real business/person.
 * Combined with the absence of confirming evidence, this caps the verdict so we
 * never assert HIGH_RISK as a factual accusation (CLAUDE.md hard rule #1).
 */
export const NAMES_REAL_PARTY_SIGNAL = "names_real_party";

/**
 * Sources whose evidence counts as externally *confirmed* fact (not mere
 * suspicion). HIGH_RISK about a named party is only allowed when backed by one
 * of these (or by positive verification). `ai`/`ocr` are interpretive, not
 * confirming.
 */
export const VERIFICATION_SOURCES = new Set<EvidenceSource>(["link", "payment", "scamdb"]);

/** Disclaimer attached to EVERY result. */
export const DISCLAIMER_ALWAYS =
  "This is decision-support, not a guarantee. We are not a law firm. When in doubt, do not pay or share personal/financial details.";

/** Additional disclaimer for SAFE and COULD_NOT_VERIFY. */
export const DISCLAIMER_NO_FLAG_NOT_SAFE =
  "No warning sign is not the same as safe — absence of a flag is not a guarantee.";
