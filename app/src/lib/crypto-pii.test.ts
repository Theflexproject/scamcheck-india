import { describe, it, expect, beforeEach, vi } from "vitest";
import { encryptPii, decryptPii } from "./crypto-pii";

beforeEach(() => {
  vi.unstubAllEnvs();
  // 32-byte hex key for deterministic test crypto.
  vi.stubEnv("PII_ENCRYPTION_KEY", "f".repeat(64));
});

describe("PII encryption", () => {
  it("round-trips a string", () => {
    const secret = "screenshot text: pay 9876543210@oksbi now";
    expect(decryptPii(encryptPii(secret))).toBe(secret);
  });

  it("produces different ciphertext each time (random IV)", () => {
    expect(encryptPii("same")).not.toBe(encryptPii("same"));
  });

  it("fails to decrypt tampered ciphertext (GCM auth)", () => {
    const enc = encryptPii("sensitive");
    const tampered = enc.slice(0, -4) + (enc.slice(-4) === "AAAA" ? "BBBB" : "AAAA");
    expect(() => decryptPii(tampered)).toThrow();
  });

  it("rejects a wrong-length key", () => {
    vi.stubEnv("PII_ENCRYPTION_KEY", "short");
    expect(() => encryptPii("x")).toThrow();
  });
});
