/**
 * Drizzle database client (postgres.js driver → Supabase Postgres).
 *
 * The connection is created lazily and cached on `globalThis` so Next.js HMR
 * in development doesn't open a new pool on every reload. Server-only — never
 * import this into a client component.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

declare global {
  // eslint-disable-next-line no-var
  var __scamcheck_pg__: ReturnType<typeof postgres> | undefined;
}

function createClient() {
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to app/.env (Supabase → Project Settings → Database → Connection string).",
    );
  }
  // `prepare: false` is required for Supabase's transaction-mode pooler (pgBouncer).
  return postgres(connectionString, { prepare: false });
}

const queryClient = global.__scamcheck_pg__ ?? createClient();
if (process.env.NODE_ENV !== "production") {
  global.__scamcheck_pg__ = queryClient;
}

export const db = drizzle(queryClient, { schema });
export { schema };
