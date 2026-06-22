/**
 * "Report a scam" endpoint.
 *
 * Accepts a scammer IDENTIFIER (number / UPI / URL / domain). The value is
 * normalized + hashed server-side; only the hash and a hashed reporter ref are
 * stored. The response is a plain acknowledgement — we never expose counts,
 * moderation state, or any "X is a scammer" claim (gameable + defamation risk).
 * Reports feed the PRIVATE risk engine only.
 */
import { submitReport } from "@/checkers/scamdb";
import { hashReporterRef, SCAM_IDENTIFIER_TYPES, type ScamIdentifierType } from "@/lib/identifier-hash";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { LIMITS, badRequest, contentLengthExceeded, honeypotTripped, payloadTooLarge } from "@/lib/abuse";

export const dynamic = "force-dynamic";

interface ReportRequest {
  type?: string;
  identifier?: string;
  note?: string;
  website?: string; // honeypot
}

export async function POST(req: Request) {
  if (contentLengthExceeded(req, 64_000)) return payloadTooLarge();

  const ip = clientIp(req);
  const burst = rateLimit(`report:ip:${ip}`, 8, 60_000);
  if (!burst.ok) return tooManyRequests(burst.retryAfterSec);

  let body: ReportRequest;
  try {
    body = (await req.json()) as ReportRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Honeypot: pretend success for bots, do nothing.
  if (honeypotTripped(body)) return Response.json({ ok: true, acknowledged: true });

  const type = body.type as ScamIdentifierType;
  const identifier = (body.identifier ?? "").trim();
  if (!SCAM_IDENTIFIER_TYPES.includes(type) || !identifier) {
    return Response.json(
      { error: "Provide a valid identifier type (number, upi, url, domain) and value." },
      { status: 400 },
    );
  }
  if (identifier.length > LIMITS.URL) return badRequest("That value is too long.");
  const note = typeof body.note === "string" ? body.note.slice(0, LIMITS.NOTE) : undefined;

  const reporterRef = hashReporterRef(ip);
  const result = await submitReport({ type, value: identifier, reporterRef, note });

  if (!result.ok) {
    if (result.reason === "rate_limited") {
      return Response.json(
        { error: "Too many reports from your connection. Please try again later." },
        { status: 429 },
      );
    }
    if (result.reason === "invalid_identifier") {
      return Response.json({ error: "That identifier doesn't look valid." }, { status: 400 });
    }
    return Response.json({ error: "Could not record the report right now." }, { status: 502 });
  }

  // Plain acknowledgement only — no counts / no public claim.
  return Response.json({
    ok: true,
    acknowledged: true,
    alreadyReported: result.alreadyReported,
  });
}
