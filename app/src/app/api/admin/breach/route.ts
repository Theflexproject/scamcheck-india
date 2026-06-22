/**
 * Breach-reporting capability. Records a personal-data breach and returns the
 * ready-to-send DPBI + affected-user notifications (72-hour DPDP window).
 *
 * Protected by ADMIN_SECRET (fail closed). This is the mechanism — sending the
 * notifications (email/portal) is an operational step performed by the officer.
 */
import { db } from "@/db/client";
import { breachEvents } from "@/db/schema";
import { buildBreachNotifications } from "@/lib/breach";

export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return false;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

interface BreachBody {
  detectedAt?: string;
  summary?: string;
  natureOfData?: string;
  approxAffected?: number;
  mitigation?: string;
}

export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ error: "Unauthorized." }, { status: 401 });

  let body: BreachBody;
  try {
    body = (await req.json()) as BreachBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const detectedAt = body.detectedAt ? new Date(body.detectedAt) : new Date();
  if (Number.isNaN(detectedAt.getTime()) || !body.summary || !body.natureOfData) {
    return Response.json(
      { error: "detectedAt, summary, and natureOfData are required." },
      { status: 400 },
    );
  }

  const [row] = await db
    .insert(breachEvents)
    .values({
      detectedAt,
      summary: body.summary,
      natureOfData: body.natureOfData,
      approxAffected: body.approxAffected ?? 0,
      mitigation: body.mitigation ?? null,
    })
    .returning({ id: breachEvents.id });

  const notifications = buildBreachNotifications({
    detectedAt,
    summary: body.summary,
    natureOfData: body.natureOfData,
    approxAffected: body.approxAffected ?? 0,
    mitigation: body.mitigation,
  });

  return Response.json({ ok: true, id: row?.id, ...notifications });
}
