/**
 * Data-principal CORRECTION right: update the correctable profile fields.
 */
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { profiles } from "@/db/schema";
import { getCurrentUserId } from "@/lib/entitlements";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "Sign in first." }, { status: 401 });

  let body: { displayName?: string; preferredLocale?: string };
  try {
    body = (await req.json()) as { displayName?: string; preferredLocale?: string };
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const displayName = body.displayName?.trim().slice(0, 120) ?? null;
  const preferredLocale = body.preferredLocale === "hi" ? "hi" : "en";

  const existing = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  if (existing.length > 0) {
    await db
      .update(profiles)
      .set({ displayName, preferredLocale, updatedAt: new Date() })
      .where(eq(profiles.userId, userId));
  } else {
    await db.insert(profiles).values({ userId, displayName, preferredLocale });
  }

  return Response.json({ ok: true });
}
