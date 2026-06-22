/**
 * Shared fixed-window rate limiter.
 *
 * In-memory per process — fine for a single instance / Vercel function warm
 * pool. For multi-instance production, swap the `store` for Upstash Redis or
 * Vercel KV (same interface). Used to throttle all public + cost-gated endpoints.
 */
export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

interface Window {
  count: number;
  resetAt: number;
}

const store = new Map<string, Window>();

/** Allow `limit` requests per `windowMs` for `key`. */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const w = store.get(key);
  if (!w || now >= w.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSec: 0 };
  }
  if (w.count >= limit) {
    return { ok: false, remaining: 0, retryAfterSec: Math.ceil((w.resetAt - now) / 1000) };
  }
  w.count += 1;
  return { ok: true, remaining: limit - w.count, retryAfterSec: 0 };
}

/** Apply several limits; the first to trip wins. */
export function rateLimitAll(
  checks: { key: string; limit: number; windowMs: number }[],
): RateLimitResult {
  for (const c of checks) {
    const r = rateLimit(c.key, c.limit, c.windowMs);
    if (!r.ok) return r;
  }
  return { ok: true, remaining: Infinity, retryAfterSec: 0 };
}

/** Best-effort client IP from proxy headers. */
export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Standard 429 response with a Retry-After header. */
export function tooManyRequests(retryAfterSec: number): Response {
  return Response.json(
    { error: "Too many requests. Please slow down and try again shortly." },
    { status: 429, headers: { "Retry-After": String(Math.max(1, retryAfterSec)) } },
  );
}

// Periodically evict stale windows so the map doesn't grow unbounded.
const SWEEP_MS = 5 * 60_000;
setInterval(() => {
  const now = Date.now();
  for (const [k, w] of store) if (now >= w.resetAt) store.delete(k);
}, SWEEP_MS).unref?.();
