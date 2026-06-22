/**
 * Data-principal ERASURE right.
 *
 * Deletes the user's primary PII (profile, entitlements) and the Supabase auth
 * user (email). MUST NOT delete the anonymized `audit_logs` — those carry no raw
 * PII and are retained ≥1 year by DPDP mandate. Payment rows are kept as
 * financial records, now de-linked (the auth user no longer exists).
 */
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { auditLogs, entitlements, profiles } from "@/db/schema";
import { getCurrentUserId } from "@/lib/entitlements";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST() {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "Sign in first." }, { status: 401 });

  // Primary PII / profile.
  await db.delete(profiles).where(eq(profiles.userId, userId));
  await db.delete(entitlements).where(eq(entitlements.userId, userId));

  // Delete the auth user (removes the email). Requires the service-role key.
  try {
    const admin = createSupabaseAdminClient();
    await admin.auth.admin.deleteUser(userId);
  } catch (e) {
    console.error("[erase] admin deleteUser failed:", e);
    return Response.json({ error: "Could not complete erasure. Please contact us." }, { status: 502 });
  }

  // Audit the erasure itself WITHOUT storing PII; anonymized logs are preserved.
  await db.insert(auditLogs).values({
    event: "account_erased",
    anonymizedPayload: { at: new Date().toISOString() },
  });

  return Response.json({
    ok: true,
    note: "Your account and personal data were erased. Anonymized fraud-prevention logs are retained for the legally required period.",
  });
}
