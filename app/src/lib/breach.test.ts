import { describe, it, expect } from "vitest";
import { buildBreachNotifications } from "./breach";

const detectedAt = new Date("2026-06-22T00:00:00Z");

describe("buildBreachNotifications", () => {
  it("computes hours remaining in the 72h window", () => {
    const now = new Date("2026-06-22T12:00:00Z"); // 12h elapsed
    expect(buildBreachNotifications({ detectedAt, summary: "s", natureOfData: "emails", approxAffected: 5 }, now).hoursRemaining).toBe(60);
  });

  it("never goes negative once the window has passed", () => {
    const now = new Date("2026-06-30T00:00:00Z");
    expect(buildBreachNotifications({ detectedAt, summary: "s", natureOfData: "emails", approxAffected: 5 }, now).hoursRemaining).toBe(0);
  });

  it("includes the key fields in both notifications", () => {
    const n = buildBreachNotifications(
      { detectedAt, summary: "Unauthorized DB access", natureOfData: "email addresses", approxAffected: 42 },
      detectedAt,
    );
    expect(n.dpbi).toContain("Data Protection Board of India");
    expect(n.dpbi).toContain("Unauthorized DB access");
    expect(n.dpbi).toContain("42");
    expect(n.users).toContain("email addresses");
  });

  it("uses a default mitigation line when none is given", () => {
    const n = buildBreachNotifications({ detectedAt, summary: "s", natureOfData: "x", approxAffected: 1 }, detectedAt);
    expect(n.dpbi.toLowerCase()).toContain("investigation");
  });
});
