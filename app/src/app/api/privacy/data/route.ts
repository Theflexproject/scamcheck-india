/**
 * Data-principal ACCESS right: a summary of the personal data we hold for the
 * signed-in user.
 */
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { entitlements, payments, profiles, userConsents } from "@/db/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
  const [ent] = await db.select().from(entitlements).where(eq(entitlements.userId, user.id)).limit(1);
  const pays = await db
    .select({ product: payments.product, amount: payments.amount, status: payments.status, createdAt: payments.createdAt })
    .from(payments)
    .where(eq(payments.userId, user.id));
  const consents = await db.select().from(userConsents).where(eq(userConsents.userId, user.id));

  return Response.json({
    account: { email: user.email, createdAt: user.created_at },
    profile: profile ?? null,
    entitlements: ent
      ? { deepCheckCredits: ent.deepCheckCredits, monthlyPassUntil: ent.monthlyPassUntil }
      : null,
    payments: pays,
    consents: consents.map((c) => ({ version: c.consentVersion, grantedAt: c.grantedAt })),
    note:
      "We also keep anonymized, hashed fraud signals (no raw personal data) for at least 1 year; these are not linked to your account and are retained even after erasure.",
  });
}
