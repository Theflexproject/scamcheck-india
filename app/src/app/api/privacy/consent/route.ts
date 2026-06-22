/**
 * Records affirmative, itemized consent (DPDP §6). Anonymous consent is captured
 * client-side; this also persists it server-side once a user is known.
 */
import { db } from "@/db/client";
import { userConsents } from "@/db/schema";
import { getCurrentUserId } from "@/lib/entitlements";
import { CONSENT_VERSION } from "@/lib/consent";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { locale?: string; items?: string[] };
  try {
    body = (await req.json()) as { locale?: string; items?: string[] };
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const userId = await getCurrentUserId();
  await db.insert(userConsents).values({
    userId: userId ?? null,
    consentVersion: CONSENT_VERSION,
    locale: body.locale === "hi" ? "hi" : "en",
    items: Array.isArray(body.items) ? body.items : null,
  });

  return Response.json({ ok: true, version: CONSENT_VERSION });
}
