import { describe, it, expect } from "vitest";
import { LIMITS, contentLengthExceeded, honeypotTripped } from "./abuse";

describe("contentLengthExceeded", () => {
  it("is true when Content-Length exceeds the cap", () => {
    const req = new Request("http://x", { method: "POST", headers: { "content-length": "9000000" } });
    expect(contentLengthExceeded(req, LIMITS.JSON_BYTES)).toBe(true);
  });
  it("is false within the cap or when unset", () => {
    const small = new Request("http://x", { method: "POST", headers: { "content-length": "100" } });
    expect(contentLengthExceeded(small, LIMITS.JSON_BYTES)).toBe(false);
    expect(contentLengthExceeded(new Request("http://x"), LIMITS.JSON_BYTES)).toBe(false);
  });
});

describe("honeypotTripped", () => {
  it("trips when the hidden field is filled", () => {
    expect(honeypotTripped({ website: "http://spam" })).toBe(true);
  });
  it("does not trip for a normal submission", () => {
    expect(honeypotTripped({ website: "" })).toBe(false);
    expect(honeypotTripped({})).toBe(false);
  });
});
