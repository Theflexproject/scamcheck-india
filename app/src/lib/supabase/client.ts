/**
 * Supabase client for the BROWSER (client components).
 *
 * Uses the public anon key only — never the service-role key. Safe to ship to
 * the client because RLS governs access.
 */
import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
