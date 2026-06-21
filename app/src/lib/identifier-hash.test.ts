import { describe, it, expect, beforeEach, vi } from "vitest";
import { hashIdentifier, normalizeIdentifier } from "./identifier-hash";

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.stubEnv("SCAMDB_HASH_SECRET", "test-pepper");
});

describe("normalizeIdentifier", () => {
  it("phone: keeps last 10 digits, drops +91 / 0 prefixes", () => {
    expect(normalizeIdentifier("number", "+91 98765 43210")).toBe("9876543210");
    expect(normalizeIdentifier("number", "098765-43210")).toBe("9876543210");
  });
  it("phone: rejects non-mobile / malformed", () => {
    expect(normalizeIdentifier("number", "12345")).toBeNull();
    expect(normalizeIdentifier("number", "1234567890")).toBeNull(); // not 6-9 start
  });
  it("upi: lowercases; rejects emails", () => {
    expect(normalizeIdentifier("upi", "Acme@OKSBI")).toBe("acme@oksbi");
    expect(normalizeIdentifier("upi", "john@gmail.com")).toBeNull();
  });
  it("domain/url: reduces to registrable domain", () => {
    expect(normalizeIdentifier("domain", "https://Login.SBI-Verify.com/x")).toBe("sbi-verify.com");
    expect(normalizeIdentifier("url", "paytm-rewards.xyz/claim")).toBe("paytm-rewards.xyz");
  });
});

describe("hashIdentifier", () => {
  it("is deterministic and collides for equivalent inputs", () => {
    const a = hashIdentifier("number", "+91 98765 43210");
    const b = hashIdentifier("number", "9876543210");
    expect(a).toBe(b);
    expect(a).toMatch(/^[a-f0-9]{64}$/);
  });
  it("differs by type and by value", () => {
    expect(hashIdentifier("upi", "acme@oksbi")).not.toBe(hashIdentifier("upi", "other@oksbi"));
    expect(hashIdentifier("number", "9876543210")).not.toBe(hashIdentifier("upi", "9876543210@x"));
  });
  it("returns null for un-normalizable input", () => {
    expect(hashIdentifier("number", "nope")).toBeNull();
  });
});
