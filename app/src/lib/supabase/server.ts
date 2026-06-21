/**
 * Supabase client for the SERVER (Server Components, Route Handlers, Actions).
 *
 * Cookie-backed so auth sessions persist. In Next 16 `cookies()` is async, so
 * this factory is async. Writing cookies from a Server Component throws — the
 * try/catch makes that a no-op (middleware refreshes the session instead).
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component — safe to ignore when middleware
            // is responsible for refreshing sessions.
          }
        },
      },
    },
  );
}
