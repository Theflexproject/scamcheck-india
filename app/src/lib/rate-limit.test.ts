import { describe, it, expect } from "vitest";
import { rateLimit, rateLimitAll, clientIp } from "./rate-limit";

const k = () => `test:${Math.random().toString(36).slice(2)}`;

describe("rateLimit", () => {
  it("allows up to the limit, then blocks with a retry-after", () => {
    const key = k();
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    expect(rateLimit(key, 2, 60_000).ok).toBe(true);
    const third = rateLimit(key, 2, 60_000);
    expect(third.ok).toBe(false);
    expect(third.retryAfterSec).toBeGreaterThan(0);
  });

  it("tracks keys independently", () => {
    expect(rateLimit(k(), 1, 60_000).ok).toBe(true);
    expect(rateLimit(k(), 1, 60_000).ok).toBe(true);
  });
});

describe("rateLimitAll", () => {
  it("fails if any limit is tripped", () => {
    const key = k();
    rateLimit(key, 1, 60_000); // exhaust
    const r = rateLimitAll([
      { key, limit: 1, windowMs: 60_000 },
      { key: k(), limit: 9, windowMs: 60_000 },
    ]);
    expect(r.ok).toBe(false);
  });

  it("passes when all limits have room", () => {
    expect(rateLimitAll([{ key: k(), limit: 5, windowMs: 60_000 }]).ok).toBe(true);
  });
});

describe("clientIp", () => {
  it("takes the first x-forwarded-for entry", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } });
    expect(clientIp(req)).toBe("1.2.3.4");
  });
  it("falls back to x-real-ip then 'unknown'", () => {
    expect(clientIp(new Request("http://x", { headers: { "x-real-ip": "9.9.9.9" } }))).toBe("9.9.9.9");
    expect(clientIp(new Request("http://x"))).toBe("unknown");
  });
});
