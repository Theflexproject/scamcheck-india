/**
 * AI analysis checker.
 *
 * Sends the input text to the configured LLM (provider-agnostic) with an
 * India scam-taxonomy system prompt, and returns STRUCTURED `Evidence[]` only.
 * The model never decides a verdict — it emits red-flag evidence; the Verdict
 * Engine (Phase 2) decides. Source is always forced to `ai`.
 *
 * Taxonomy + override signal keys are grounded in docs/research/ and must match
 * the keys the engine recognizes (src/verdict/rules.ts).
 */
import { getLLMClient } from "@/lib/llm/provider";
import { EVIDENCE_POLARITIES, SEVERITIES } from "@/lib/types";
import type { Evidence, EvidencePolarity, Severity } from "@/lib/types";

const SYSTEM_PROMPT = `You are the AI analysis module of "ScamCheck India", a tool that helps people in India decide if a suspicious message, link, job offer, or payment request is legitimate.

Your ONLY job is to extract STRUCTURED RED-FLAG EVIDENCE from the input. You do NOT give a verdict, score, or conclusion — a separate deterministic engine decides that from your evidence.

Return ONLY a JSON object of this exact shape (no prose, no markdown):
{
  "claimed_entity": "<the business / brand / person / agency the message claims to BE or to be paid TO, e.g. \"Acme Corp\", \"SBI\", \"Rahul Sharma\"; null if none is named>",
  "evidence": [
    {
      "signal": "<snake_case key, see list>",
      "severity": "low" | "medium" | "high" | "critical",
      "polarity": "risk" | "positive",
      "detail": "<one plain-English sentence the user will read>",
      "citation": "<optional short source/pattern name>"
    }
  ]
}

"claimed_entity" is used to verify payment identifiers (UPI/bank/GSTIN) against the registered owner. Extract the name the message presents itself as, or the named payee — NOT the victim's name. Use null if the message names no specific entity.

CRITICAL SIGNAL KEYS — use these exact keys when the pattern is present (they trigger safety overrides):
- "otp_pin_solicitation": asks for UPI PIN / OTP / password, or says enter PIN to RECEIVE money. (severity high+; entering a UPI PIN only authorizes a DEBIT, never receives money.)
- "remote_access_app_request": asks to install AnyDesk / TeamViewer / RustDesk / a screen-share app or custom APK. (severity high+)
- "digital_arrest": threat of arrest / "digital arrest" / video custody by fake police, CBI, customs, or courier officials. (severity high; no such legal power exists in India.)
- "advance_fee_to_release": demands a fee / tax / deposit to release earnings, a parcel, a loan, a prize, or a refund. (severity high+)

OTHER COMMON INDIA SCAM SIGNALS (use a clear snake_case key, severity per the guide):
- authority_impersonation, urgency_pressure, account_or_kyc_suspension_threat, utility_disconnection_threat,
  task_reward_deposit (pay-to-earn / prepaid task tiers), predatory_loan_permissions, upi_collect_to_receive,
  qr_code_to_receive, payment_to_personal_account_for_company, lottery_or_prize_win, job_offer_upfront_fee,
  customs_clearance_fee, unrealistic_returns, grammar_or_spelling_errors.
- "names_real_party": set this (polarity "risk", severity "low") if the input makes claims ABOUT a specific named real business, bank, person, or government agency. This tells the engine to be defamation-careful.

DO NOT ASSESS LINKS/URLs/DOMAINS. Link and domain safety is decided ONLY by dedicated link checkers
(Google Safe Browsing, VirusTotal, URLScan, domain-age), NEVER by you. Do not emit any signal about a
URL/link/website/domain being suspicious, phishing, malicious, or a lookalike. If the input is just a
URL with no other scam content, return {"evidence": []} — the link checkers handle it.

SEVERITY GUIDE:
- critical: unambiguous fraud mechanic (e.g. PIN-to-receive instruction).
- high: digital-arrest script, remote-access request, advance-fee-to-release, OTP solicitation.
- medium: urgency + authority pressure, payment to a personal account for a "company", pay-to-earn deposit.
- low: minor stylistic red flags, unverified-but-plausible.

POSITIVE evidence (polarity "positive") only for genuine reassuring signals you can actually observe in the text (rare). Do NOT invent reassurance. When in doubt, emit nothing rather than a false positive.

RULES:
- Base every evidence item on something actually in the input. Never fabricate.
- detail must be neutral and factual ("This message threatens arrest over video call"), never a categorical accusation about a named party ("X is a scammer").
- If the input is empty or you find nothing notable, return {"evidence": []}.
- Output English.`;

interface RawItem {
  signal?: unknown;
  severity?: unknown;
  polarity?: unknown;
  detail?: unknown;
  citation?: unknown;
}

const SEVERITY_SET = new Set<string>(SEVERITIES);
const POLARITY_SET = new Set<string>(EVIDENCE_POLARITIES);

function stripFences(text: string): string {
  return text.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
}

function toSlug(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Hard guard (defense in depth): the AI must NOT assess links/URLs/domains — that
 * is the link checkers' job (BUG 2). Drop any signal that claims link/URL risk so
 * a stray model guess like "suspicious_link" can never reach the verdict.
 */
const UNSUPPORTED_AI_SIGNAL_RE = /(?:^|_)(?:url|link|phish|phishing|lookalike|domain|website|malicious_site)(?:_|$)/;

export function isUnsupportedAiSignal(signal: string): boolean {
  return UNSUPPORTED_AI_SIGNAL_RE.test(signal);
}

/** Validate + normalize the model's raw items into trustworthy Evidence. */
function normalize(items: RawItem[]): Evidence[] {
  const out: Evidence[] = [];
  for (const it of items) {
    const detail = typeof it.detail === "string" ? it.detail.trim() : "";
    const signal = typeof it.signal === "string" ? toSlug(it.signal) : "";
    if (!detail || !signal) continue;
    // The AI never owns link/URL risk — strip any such signal it emits anyway.
    if (isUnsupportedAiSignal(signal)) continue;

    const severity = (typeof it.severity === "string" && SEVERITY_SET.has(it.severity)
      ? it.severity
      : "low") as Severity;
    const polarity = (typeof it.polarity === "string" && POLARITY_SET.has(it.polarity)
      ? it.polarity
      : "risk") as EvidencePolarity;
    const citation =
      typeof it.citation === "string" && it.citation.trim() ? it.citation.trim() : undefined;

    out.push({ source: "ai", signal, severity, polarity, detail, citation });
  }
  return out;
}

export interface AiAnalysis {
  evidence: Evidence[];
  /** The entity/person the message claims to be or be paid to (for Phase 5 verification). */
  claimedEntity?: string;
}

/** Run AI analysis over input text and return structured evidence + claimed entity. */
export async function analyzeText(input: string): Promise<AiAnalysis> {
  const text = input.trim();
  if (!text) return { evidence: [] };

  const llm = getLLMClient();
  const raw = await llm.generate({
    system: SYSTEM_PROMPT,
    user: `Analyze this input and return the evidence JSON:\n\n"""\n${text}\n"""`,
  });

  let parsed: { evidence?: RawItem[]; claimed_entity?: unknown };
  try {
    parsed = JSON.parse(stripFences(raw));
  } catch {
    // A malformed response must not crash the pipeline — yield no evidence so
    // the engine abstains (COULD_NOT_VERIFY) rather than guessing.
    return { evidence: [] };
  }

  const evidence = Array.isArray(parsed.evidence) ? normalize(parsed.evidence) : [];
  const claimedEntity =
    typeof parsed.claimed_entity === "string" && parsed.claimed_entity.trim()
      ? parsed.claimed_entity.trim()
      : undefined;
  return { evidence, claimedEntity };
}
