/**
 * Supabase ADMIN client (service-role key). SERVER-ONLY — never import into a
 * client component. Used for privileged ops like deleting an auth user on erasure.
 */
import { createClient } from "@supabase/supabase-js";

export function createSupabaseAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
