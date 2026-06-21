/**
 * drizzle-kit config — generates and applies SQL migrations from src/db/schema.ts.
 *
 * Usage:
 *   npm run db:generate   # create SQL migration files from the schema
 *   npm run db:migrate    # apply migrations to DATABASE_URL
 *   npm run db:push       # push schema directly (dev convenience)
 */
import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";

// Load env from .env (and .env.local if present) for CLI usage.
config({ path: ".env" });
config({ path: ".env.local", override: true });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  strict: true,
  verbose: true,
});
