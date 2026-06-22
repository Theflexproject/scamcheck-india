/**
 * Check Engine entrypoint (orchestrator).
 *
 * Phase 3 pipeline:
 *   input (text | link | screenshot)
 *     -> [screenshot] OCR.space -> text
 *     -> AI analysis (provider-agnostic) -> Evidence[]
 *     -> Verdict Engine -> { verdict, reasons, disclaimers }
 *
 * Link/domain checks (Phase 4) and India verification (Phase 5) plug in here
 * later as additional evidence sources before the engine runs.
 */
import { analyzeText } from "@/checkers/ai";
import { extractTextFromImage } from "@/checkers/ocr";
import { runLinkChecksForInput } from "@/checkers/link";
import { extractIdentifiers } from "@/checkers/identifiers";
import { runPaymentChecks } from "@/checkers/payment";
import { crossCheck, logCheckOutcome } from "@/checkers/scamdb";
import { collectScamIdentifiers } from "@/checkers/scamdb/core";
import { hasVerifiableIdentifier } from "@/checkers/identifiers";
import {
  consumeDeepCheckCredit,
  getCurrentUserId,
  getEntitlement,
  hasActivePass,
  resolveTier,
} from "@/lib/entitlements";
import { decideVerdict } from "@/verdict/engine";
import { db } from "@/db/client";
import { checks, piiBlobs } from "@/db/schema";
import { encryptPii } from "@/lib/crypto-pii";
import { PII_TTL_MINUTES } from "@/lib/consent";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { LIMITS, badRequest, contentLengthExceeded, payloadTooLarge } from "@/lib/abuse";
import { captureError, log } from "@/lib/logger";
import type { InputType, Tier } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface CheckRequest {
  type?: InputType;
  text?: string;
  url?: string;
  /** base64 data URL for screenshots. */
  imageBase64?: string;
}

export async function POST(request: Request) {
  // Abuse: reject oversized payloads before reading the body.
  if (contentLengthExceeded(request, LIMITS.JSON_BYTES)) return payloadTooLarge();

  // Rate limit per IP (cheap, before any work).
  const ip = clientIp(request);
  const ipLimit = rateLimit(`check:ip:${ip}`, 20, 60_000);
  if (!ipLimit.ok) return tooManyRequests(ipLimit.retryAfterSec);

  let body: CheckRequest;
  try {
    body = (await request.json()) as CheckRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Abuse: input size + shape limits.
  if (typeof body.text === "string" && body.text.length > LIMITS.TEXT)
    return badRequest("Your message is too long. Please shorten it.");
  if (typeof body.url === "string" && body.url.length > LIMITS.URL)
    return badRequest("That link is too long.");
  if (typeof body.imageBase64 === "string" && body.imageBase64.length > LIMITS.IMAGE_BASE64)
    return payloadTooLarge();

  const type: InputType = body.type ?? (body.imageBase64 ? "screenshot" : body.url ? "link" : "text");

  try {
    // 1) Resolve the text to analyze.
    let analyzedText = "";
    let extractedText: string | undefined;

    if (type === "screenshot") {
      if (!body.imageBase64) {
        return Response.json({ error: "imageBase64 is required for screenshots." }, { status: 400 });
      }
      const ocr = await extractTextFromImage(body.imageBase64);
      extractedText = ocr.text;
      analyzedText = ocr.text;
    } else {
      analyzedText = (body.text ?? body.url ?? "").trim();
    }

    if (!analyzedText) {
      // Nothing to analyze -> engine abstains rather than guessing.
      const result = decideVerdict([]);
      return Response.json({
        ...result,
        meta: { inputType: type, extractedText, note: "No text could be extracted from the input." },
      });
    }

    // 2) Run free-path checkers in parallel: AI (scam-taxonomy) + link/domain.
    //    Each is independently fault-tolerant (allSettled), so one failing does
    //    not sink the other.
    // Tier is resolved SERVER-SIDE from the authenticated user's entitlement —
    // never trusted from the client (CLAUDE.md #6).
    const userId = await getCurrentUserId();
    if (userId) {
      const userLimit = rateLimit(`check:user:${userId}`, 60, 60_000);
      if (!userLimit.ok) return tooManyRequests(userLimit.retryAfterSec);
    }
    const entitlement = userId ? await getEntitlement(userId) : null;
    const tier: Tier = resolveTier(entitlement);

    const scamIdentifiers = collectScamIdentifiers(analyzedText);
    const [aiSettled, linkSettled, scamSettled] = await Promise.allSettled([
      analyzeText(analyzedText),
      runLinkChecksForInput(analyzedText, type === "link" ? body.url : undefined),
      crossCheck(scamIdentifiers),
    ]);

    const ai = aiSettled.status === "fulfilled" ? aiSettled.value : null;
    const aiEvidence = ai?.evidence ?? [];
    const link = linkSettled.status === "fulfilled" ? linkSettled.value : null;
    const linkEvidence = link?.evidence ?? [];
    const scamEvidence = scamSettled.status === "fulfilled" ? scamSettled.value.evidence : [];

    // If BOTH checkers failed outright, surface an error rather than a hollow verdict.
    if (aiSettled.status === "rejected" && linkSettled.status === "rejected") {
      const reason = aiSettled.reason instanceof Error ? aiSettled.reason.message : "analysis failed";
      return Response.json({ error: `Check failed: ${reason}` }, { status: 502 });
    }

    // 3) India verification (paid, cost-gated). Identifier extraction is free;
    //    the paid API calls happen only inside runPaymentChecks on the paid tier.
    //    Protect these PAID calls hardest with a tight per-user limit.
    const identifiers = extractIdentifiers(analyzedText);
    if (tier === "paid" && userId && hasVerifiableIdentifier(identifiers)) {
      const verifyLimit = rateLimit(`verify:user:${userId}`, 10, 60_000);
      if (!verifyLimit.ok) return tooManyRequests(verifyLimit.retryAfterSec);
    }
    const payment = await runPaymentChecks({
      identifiers,
      claimedEntity: ai?.claimedEntity,
      tier,
    });

    // Consume one deep-check credit when a paid verification actually ran and the
    // user is on credits (not an active monthly pass). Best-effort.
    let creditConsumed = false;
    if (
      userId &&
      tier === "paid" &&
      !hasActivePass(entitlement) &&
      hasVerifiableIdentifier(identifiers) &&
      payment.providersRun.length > 0
    ) {
      creditConsumed = await consumeDeepCheckCredit(userId);
    }

    // 4) Verdict Engine decides on the combined evidence.
    const result = decideVerdict([
      ...aiEvidence,
      ...linkEvidence,
      ...payment.evidence,
      ...scamEvidence,
    ]);

    // 5) Compound the scam DB: log anonymized signals (hashed identifiers only).
    //    Awaited but fault-tolerant — never blocks/breaks the response.
    await logCheckOutcome({ verdict: result.verdict, inputType: type, identifiers: scamIdentifiers });

    // 6) Segregated storage (DPDP): an anonymized `checks` row (no PII) + the raw
    //    input in the EPHEMERAL, encrypted `pii_blobs` store with a short TTL.
    //    The retention job purges expired blobs. Best-effort — never fatal.
    try {
      const [chk] = await db
        .insert(checks)
        .values({
          inputType: type,
          tier,
          verdict: result.verdict,
          resultSummary: `${result.verdict}: ${result.reasons.length} reason(s)`,
        })
        .returning({ id: checks.id });
      const raw = type === "screenshot" ? body.imageBase64 ?? "" : analyzedText;
      if (chk && raw) {
        await db.insert(piiBlobs).values({
          checkId: chk.id,
          encryptedPayload: encryptPii(raw),
          expiresAt: new Date(Date.now() + PII_TTL_MINUTES * 60_000),
        });
      }
    } catch (e) {
      await captureError(e, { route: "/api/check", event: "pii_store_failed" });
    }

    log.info("check_completed", { route: "/api/check", verdict: result.verdict, tier, signedIn: !!userId });

    return Response.json({
      ...result,
      meta: {
        inputType: type,
        tier,
        extractedText,
        claimedEntity: ai?.claimedEntity,
        urlsChecked: link?.urlsChecked ?? [],
        linkProvidersRun: link?.providersRun ?? [],
        linkProvidersSkipped: link?.providersSkipped ?? [],
        identifiersFound: {
          upi: identifiers.upiIds.length,
          gstin: identifiers.gstins.length,
          ifsc: identifiers.ifscCodes.length,
          account: identifiers.accountNumbers.length,
        },
        signedIn: !!userId,
        paymentCostGated: payment.costGated || undefined,
        paymentProvidersRun: payment.providersRun,
        paymentProvidersSkipped: payment.providersSkipped,
        deepCheckCreditConsumed: creditConsumed || undefined,
        scamDbMatches: scamEvidence.length,
        aiAnalysisFailed: aiSettled.status === "rejected" || undefined,
      },
    });
  } catch (err) {
    await captureError(err, { route: "/api/check", event: "check_failed" });
    return Response.json(
      { error: "We couldn't complete the check right now. Please try again." },
      { status: 502 },
    );
  }
}
