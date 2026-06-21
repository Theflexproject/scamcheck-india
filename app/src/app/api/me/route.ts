/**
 * Current user + entitlement summary for the account UI. Tier is server-derived.
 */
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getEntitlement, resolveTier } from "@/lib/entitlements";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return Response.json({ signedIn: false });

  const ent = await getEntitlement(user.id);
  return Response.json({
    signedIn: true,
    email: user.email,
    tier: resolveTier(ent),
    deepCheckCredits: ent?.deepCheckCredits ?? 0,
    monthlyPassUntil: ent?.monthlyPassUntil ?? null,
  });
}
