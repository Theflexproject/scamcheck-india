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

export const dynamic = "force-dynamic";

interface ReportRequest {
  type?: string;
  identifier?: string;
  note?: string;
}

function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(req: Request) {
  let body: ReportRequest;
  try {
    body = (await req.json()) as ReportRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const type = body.type as ScamIdentifierType;
  const identifier = (body.identifier ?? "").trim();
  if (!SCAM_IDENTIFIER_TYPES.includes(type) || !identifier) {
    return Response.json(
      { error: "Provide a valid identifier type (number, upi, url, domain) and value." },
      { status: 400 },
    );
  }

  const reporterRef = hashReporterRef(clientIp(req));
  const result = await submitReport({ type, value: identifier, reporterRef, note: body.note });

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
