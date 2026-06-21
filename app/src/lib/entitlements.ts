/**
 * Entitlements — the SERVER-SIDE source of truth for paid status.
 *
 * Tier is always derived from the database + the authenticated Supabase user,
 * never from the client (CLAUDE.md #6). `resolveTier` is pure and unit-tested.
 */
import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { entitlements, type Entitlement } from "@/db/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MONTHLY_PASS_DAYS, type PaymentProduct } from "@/lib/razorpay";
import type { Tier } from "@/lib/types";

export interface EntitlementView {
  monthlyPassUntil: Date | null;
  deepCheckCredits: number;
}

/** Pure: a user is `paid` if they have an active pass OR remaining credits. */
export function resolveTier(ent: EntitlementView | null, now: Date = new Date()): Tier {
  if (!ent) return "free";
  if (ent.monthlyPassUntil && ent.monthlyPassUntil.getTime() > now.getTime()) return "paid";
  if (ent.deepCheckCredits > 0) return "paid";
  return "free";
}

/** True when the user has an active monthly pass (unlimited deep checks). */
export function hasActivePass(ent: EntitlementView | null, now: Date = new Date()): boolean {
  return !!ent?.monthlyPassUntil && ent.monthlyPassUntil.getTime() > now.getTime();
}

/** Current authenticated user id (or null). */
export async function getCurrentUserId(): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}

export async function getEntitlement(userId: string): Promise<Entitlement | null> {
  const rows = await db.select().from(entitlements).where(eq(entitlements.userId, userId)).limit(1);
  return rows[0] ?? null;
}

/** Grant entitlement after a VERIFIED payment (idempotency handled by caller). */
export async function grantEntitlement(userId: string, product: PaymentProduct): Promise<void> {
  const existing = await getEntitlement(userId);
  const now = new Date();

  if (product === "monthly_pass") {
    const base =
      existing?.monthlyPassUntil && existing.monthlyPassUntil.getTime() > now.getTime()
        ? existing.monthlyPassUntil
        : now;
    const until = new Date(base.getTime() + MONTHLY_PASS_DAYS * 86_400_000);
    if (existing) {
      await db
        .update(entitlements)
        .set({ monthlyPassUntil: until, updatedAt: now })
        .where(eq(entitlements.userId, userId));
    } else {
      await db.insert(entitlements).values({ userId, monthlyPassUntil: until });
    }
    return;
  }

  // deep_check: +1 credit
  if (existing) {
    await db
      .update(entitlements)
      .set({ deepCheckCredits: existing.deepCheckCredits + 1, updatedAt: now })
      .where(eq(entitlements.userId, userId));
  } else {
    await db.insert(entitlements).values({ userId, deepCheckCredits: 1 });
  }
}

/**
 * Consume one deep-check credit (only when there is no active pass). Atomic via
 * a conditional UPDATE; returns true if a credit was consumed.
 */
export async function consumeDeepCheckCredit(userId: string): Promise<boolean> {
  const now = new Date();
  const res = await db
    .update(entitlements)
    .set({ deepCheckCredits: sql`${entitlements.deepCheckCredits} - 1`, updatedAt: now })
    .where(
      and(
        eq(entitlements.userId, userId),
        gt(entitlements.deepCheckCredits, 0),
        or(isNull(entitlements.monthlyPassUntil), sql`${entitlements.monthlyPassUntil} <= now()`),
      ),
    )
    .returning({ credits: entitlements.deepCheckCredits });
  return res.length > 0;
}
