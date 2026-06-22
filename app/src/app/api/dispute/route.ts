/**
 * Dispute / takedown endpoint (IT Act §79 intermediary duty — see
 * docs/legal-and-remediation.md §B).
 *
 * An owner or affected party can dispute a scam-DB entry. The matching entry is
 * flagged `disputed` (down-weighted to a low signal until human review), the
 * dispute is logged with provenance, and an audit record is written. Like the
 * report flow, the response is a plain acknowledgement.
 */
import { submitDispute } from "@/checkers/scamdb";
import { SCAM_IDENTIFIER_TYPES, type ScamIdentifierType } from "@/lib/identifier-hash";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { LIMITS, badRequest, contentLengthExceeded, honeypotTripped, payloadTooLarge } from "@/lib/abuse";

export const dynamic = "force-dynamic";

interface DisputeRequest {
  type?: string;
  identifier?: string;
  reason?: string;
  website?: string; // honeypot
}

export async function POST(req: Request) {
  if (contentLengthExceeded(req, 64_000)) return payloadTooLarge();
  const burst = rateLimit(`dispute:ip:${clientIp(req)}`, 6, 60_000);
  if (!burst.ok) return tooManyRequests(burst.retryAfterSec);

  let body: DisputeRequest;
  try {
    body = (await req.json()) as DisputeRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (honeypotTripped(body)) return Response.json({ ok: true, acknowledged: true });

  const type = body.type as ScamIdentifierType;
  const identifier = (body.identifier ?? "").trim();
  const reason = (body.reason ?? "").trim().slice(0, LIMITS.MESSAGE);
  if (!SCAM_IDENTIFIER_TYPES.includes(type) || !identifier || !reason) {
    return Response.json(
      { error: "Provide the identifier (type + value) and a reason for the dispute." },
      { status: 400 },
    );
  }
  if (identifier.length > LIMITS.URL) return badRequest("That value is too long.");

  const result = await submitDispute({ type, value: identifier, reason });
  if (!result.ok) {
    return Response.json({ error: "Could not record the dispute right now." }, { status: 502 });
  }
  return Response.json({
    ok: true,
    acknowledged: true,
    message: "Your dispute has been recorded and will be reviewed.",
  });
}
