/**
 * India verification checker (Phase 5) — the moat.
 *
 * Verifies financial identifiers against their REGISTERED owner and compares to
 * the name the message CLAIMS, turning mismatches into strong fraud evidence:
 *   - UPI VPA validation (Razorpay)        -> registered name
 *   - Bank account penny-drop (Razorpay X) -> registered name
 *   - GSTIN verification (Cashfree)        -> legal name + active status
 *
 * HARD REQUIREMENTS (CLAUDE.md #6):
 *   - COST-GATED: these are paid per-call APIs. They run ONLY on the paid tier,
 *     and behind an additional process-level rate limit. NEVER on the free path.
 *   - GRACEFUL DEGRADATION: a missing key / API error / timeout skips that check;
 *     it never throws into the request.
 *   - Razorpay TEST keys are fine for VPA validation in dev. Bank penny-drop needs
 *     a LIVE, KYC-activated RazorpayX account (clearly marked below).
 */
import type { Evidence, Tier } from "@/lib/types";
import type { ExtractedIdentifiers } from "./identifiers";
import { hasVerifiableIdentifier } from "./identifiers";
import {
  bankNameToEvidence,
  gstinToEvidence,
  upiNameToEvidence,
} from "./payment/core";

type ProviderStatus = "ran" | "skipped" | "error";

interface ProviderResult {
  provider: string;
  status: ProviderStatus;
  reason?: string;
  evidence: Evidence[];
}

export interface PaymentCheckOutcome {
  evidence: Evidence[];
  providersRun: string[];
  providersSkipped: { provider: string; reason: string }[];
  /** True when checks were withheld because the request isn't on the paid tier. */
  costGated: boolean;
}

export interface PaymentCheckInput {
  identifiers: ExtractedIdentifiers;
  claimedEntity?: string;
  tier: Tier;
}

const TIMEOUT_MS = 8000;

// ── Process-level rate limit (defense-in-depth; real limits land in Phase 8) ──
const RATE_MAX = 20; // paid verification calls
const RATE_WINDOW_MS = 60_000;
let rateHits: number[] = [];
function rateLimitOk(): boolean {
  const now = Date.now();
  rateHits = rateHits.filter((t) => now - t < RATE_WINDOW_MS);
  if (rateHits.length >= RATE_MAX) return false;
  rateHits.push(now);
  return true;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(t);
  }
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

// ── Razorpay: UPI VPA validation ────────────────────────────────────────────
// TEST keys work for VPA validation. Auth = Basic base64(key_id:key_secret).
async function verifyUpi(vpa: string, claimedEntity?: string): Promise<ProviderResult> {
  const name = `upi:${vpa}`;
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return { provider: name, status: "skipped", reason: "no RAZORPAY keys", evidence: [] };
  }
  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetchWithTimeout("https://api.razorpay.com/v1/payments/validate/vpa", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Basic ${auth}` },
      body: JSON.stringify({ vpa }),
    });
    if (!res.ok) return { provider: name, status: "error", reason: `HTTP ${res.status}`, evidence: [] };
    const data = (await res.json()) as { success?: boolean; customer_name?: string };
    if (!data.success || !data.customer_name) {
      return {
        provider: name,
        status: "ran",
        evidence: [
          {
            source: "payment",
            signal: "upi_invalid",
            severity: "high",
            polarity: "risk",
            detail: `The UPI ID ${vpa} could not be validated as an active, payable address.`,
            citation: "Razorpay VPA validation",
          },
        ],
      };
    }
    return {
      provider: name,
      status: "ran",
      evidence: upiNameToEvidence({
        identifier: vpa,
        registeredName: data.customer_name,
        claimedName: claimedEntity,
        citation: "Razorpay VPA validation",
      }),
    };
  } catch (e) {
    return { provider: name, status: "error", reason: errMsg(e), evidence: [] };
  }
}

// ── Razorpay X: bank account penny-drop name-match ──────────────────────────
// NOTE: requires a LIVE, KYC-activated RazorpayX account + a registered fund
// account; not available with plain test keys. We attempt the validation API and
// degrade gracefully. Wire the real fund-account flow when RazorpayX is live.
async function verifyBank(
  account: string,
  ifsc: string,
  claimedEntity?: string,
): Promise<ProviderResult> {
  const name = `bank:${account}`;
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return { provider: name, status: "skipped", reason: "no RAZORPAY keys", evidence: [] };
  }
  if (process.env.RAZORPAYX_LIVE !== "true") {
    return {
      provider: name,
      status: "skipped",
      reason: "bank penny-drop needs live RazorpayX (set RAZORPAYX_LIVE=true)",
      evidence: [],
    };
  }
  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    // RazorpayX Account Validation (composite) endpoint.
    const res = await fetchWithTimeout("https://api.razorpay.com/v1/fund_accounts/validations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Basic ${auth}` },
      body: JSON.stringify({
        account: { bank_account: { ifsc, account_number: account } },
      }),
    });
    if (!res.ok) return { provider: name, status: "error", reason: `HTTP ${res.status}`, evidence: [] };
    const data = (await res.json()) as {
      results?: { account_status?: string; registered_name?: string };
    };
    const registeredName = data.results?.registered_name;
    if (!registeredName) {
      return { provider: name, status: "ran", reason: "no registered name returned", evidence: [] };
    }
    return {
      provider: name,
      status: "ran",
      evidence: bankNameToEvidence({
        identifier: `${account} (${ifsc})`,
        registeredName,
        claimedName: claimedEntity,
        citation: "Razorpay penny-drop",
      }),
    };
  } catch (e) {
    return { provider: name, status: "error", reason: errMsg(e), evidence: [] };
  }
}

// ── Cashfree: GSTIN verification ────────────────────────────────────────────
async function verifyGstin(gstin: string, claimedEntity?: string): Promise<ProviderResult> {
  const name = `gstin:${gstin}`;
  const clientId = process.env.CASHFREE_CLIENT_ID;
  const clientSecret = process.env.CASHFREE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return { provider: name, status: "skipped", reason: "no CASHFREE keys", evidence: [] };
  }
  try {
    const res = await fetchWithTimeout("https://api.cashfree.com/verification/gstin", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": clientId,
        "x-client-secret": clientSecret,
      },
      body: JSON.stringify({ GSTIN: gstin }),
    });
    if (!res.ok) return { provider: name, status: "error", reason: `HTTP ${res.status}`, evidence: [] };
    const data = (await res.json()) as {
      valid?: boolean;
      GSTIN?: string;
      legal_name_of_business?: string;
      gst_status?: string;
    };
    return {
      provider: name,
      status: "ran",
      evidence: gstinToEvidence({
        gstin,
        valid: data.valid === true,
        active: data.gst_status ? data.gst_status.toLowerCase() === "active" : undefined,
        legalName: data.legal_name_of_business,
        claimedName: claimedEntity,
        citation: "Cashfree GST verification",
      }),
    };
  } catch (e) {
    return { provider: name, status: "error", reason: errMsg(e), evidence: [] };
  }
}

// ── Orchestration ────────────────────────────────────────────────────────────

/**
 * Run paid identity/payment verifications for the extracted identifiers.
 *
 * Cost-gated: returns immediately (no API calls) unless `tier === "paid"`. Then
 * runs each applicable check in parallel with graceful degradation.
 */
export async function runPaymentChecks(input: PaymentCheckInput): Promise<PaymentCheckOutcome> {
  const { identifiers, claimedEntity, tier } = input;
  const empty: PaymentCheckOutcome = {
    evidence: [],
    providersRun: [],
    providersSkipped: [],
    costGated: false,
  };

  if (!hasVerifiableIdentifier(identifiers)) return empty;

  // HARD COST GATE: never run paid APIs on the free/unbounded path.
  if (tier !== "paid") {
    console.info("[payment] skipped — cost-gated to paid tier");
    return { ...empty, costGated: true };
  }
  if (!rateLimitOk()) {
    console.info("[payment] skipped — process rate limit reached");
    return {
      ...empty,
      providersSkipped: [{ provider: "payment", reason: "rate limit reached" }],
    };
  }

  const jobs: Promise<ProviderResult>[] = [];
  for (const vpa of identifiers.upiIds) jobs.push(verifyUpi(vpa, claimedEntity));
  for (const gstin of identifiers.gstins) jobs.push(verifyGstin(gstin, claimedEntity));
  // Pair the first IFSC with the first account number (best-effort).
  if (identifiers.ifscCodes[0] && identifiers.accountNumbers[0]) {
    jobs.push(verifyBank(identifiers.accountNumbers[0], identifiers.ifscCodes[0], claimedEntity));
  }

  const settled = await Promise.allSettled(jobs);
  const results: ProviderResult[] = settled.map((s, i) =>
    s.status === "fulfilled"
      ? s.value
      : { provider: `payment_${i}`, status: "error", reason: errMsg(s.reason), evidence: [] },
  );

  const evidence = results.flatMap((r) => r.evidence);
  const providersRun = results.filter((r) => r.status === "ran").map((r) => r.provider);
  const providersSkipped = results
    .filter((r) => r.status !== "ran")
    .map((r) => ({ provider: r.provider, reason: r.reason ?? r.status }));

  console.info(
    `[payment] ran: [${providersRun.join(", ")}]; skipped: [${providersSkipped
      .map((p) => `${p.provider}:${p.reason}`)
      .join(", ")}]`,
  );

  return { evidence, providersRun, providersSkipped, costGated: false };
}
