/**
 * DPDP grievance intake. Anyone may file; resolved within the published window.
 */
import { db } from "@/db/client";
import { auditLogs, grievances } from "@/db/schema";
import { getCurrentUserId } from "@/lib/entitlements";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { contentLengthExceeded, honeypotTripped, payloadTooLarge } from "@/lib/abuse";

export const dynamic = "force-dynamic";

interface GrievanceBody {
  name?: string;
  email?: string;
  category?: string;
  message?: string;
  website?: string; // honeypot
}

export async function POST(req: Request) {
  if (contentLengthExceeded(req, 32_000)) return payloadTooLarge();
  const burst = rateLimit(`grievance:ip:${clientIp(req)}`, 5, 600_000); // 5 / 10 min
  if (!burst.ok) return tooManyRequests(burst.retryAfterSec);

  let body: GrievanceBody;
  try {
    body = (await req.json()) as GrievanceBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (honeypotTripped(body)) return Response.json({ ok: true, reference: "ok" });

  const name = (body.name ?? "").trim().slice(0, 120);
  const email = (body.email ?? "").trim().slice(0, 200);
  const message = (body.message ?? "").trim().slice(0, 4000);
  if (!name || !email || !message) {
    return Response.json({ error: "Name, email, and message are required." }, { status: 400 });
  }

  const userId = await getCurrentUserId();
  const [row] = await db
    .insert(grievances)
    .values({
      userId: userId ?? null,
      name,
      email,
      category: (body.category ?? "general").slice(0, 60),
      message,
    })
    .returning({ id: grievances.id });

  await db.insert(auditLogs).values({
    event: "grievance_received",
    anonymizedPayload: { id: row?.id, at: new Date().toISOString() },
  });

  return Response.json({ ok: true, reference: row?.id });
}
