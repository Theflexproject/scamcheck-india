import { describe, it, expect } from "vitest";
import { resolveTier, hasActivePass } from "./entitlements";

const now = new Date("2026-06-21T00:00:00Z");
const future = new Date("2026-07-21T00:00:00Z");
const past = new Date("2026-05-21T00:00:00Z");

describe("resolveTier (server-side, never trusts the client)", () => {
  it("no entitlement -> free", () => {
    expect(resolveTier(null, now)).toBe("free");
  });
  it("active monthly pass -> paid", () => {
    expect(resolveTier({ monthlyPassUntil: future, deepCheckCredits: 0 }, now)).toBe("paid");
  });
  it("expired pass + no credits -> free", () => {
    expect(resolveTier({ monthlyPassUntil: past, deepCheckCredits: 0 }, now)).toBe("free");
  });
  it("credits remaining -> paid", () => {
    expect(resolveTier({ monthlyPassUntil: null, deepCheckCredits: 2 }, now)).toBe("paid");
  });
  it("expired pass but has credits -> paid", () => {
    expect(resolveTier({ monthlyPassUntil: past, deepCheckCredits: 1 }, now)).toBe("paid");
  });
});

describe("hasActivePass", () => {
  it("true only for a future pass date", () => {
    expect(hasActivePass({ monthlyPassUntil: future, deepCheckCredits: 0 }, now)).toBe(true);
    expect(hasActivePass({ monthlyPassUntil: past, deepCheckCredits: 9 }, now)).toBe(false);
    expect(hasActivePass(null, now)).toBe(false);
  });
});
