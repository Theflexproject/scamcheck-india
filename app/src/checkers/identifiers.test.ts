import { describe, it, expect } from "vitest";
import { extractIdentifiers, hasVerifiableIdentifier } from "./identifiers";

describe("extractIdentifiers — UPI", () => {
  it("extracts UPI VPAs", () => {
    expect(extractIdentifiers("pay to acme@oksbi today").upiIds).toContain("acme@oksbi");
    expect(extractIdentifiers("send to 9999888877@paytm").upiIds).toContain("9999888877@paytm");
  });
  it("does NOT treat emails as UPI IDs", () => {
    expect(extractIdentifiers("email me at john.doe@gmail.com").upiIds).toEqual([]);
  });
});

describe("extractIdentifiers — GSTIN / IFSC / account", () => {
  it("extracts a valid-format GSTIN (uppercased)", () => {
    expect(extractIdentifiers("our gst is 29abcde1234f1z5 ok").gstins).toContain("29ABCDE1234F1Z5");
  });
  it("extracts an IFSC", () => {
    expect(extractIdentifiers("transfer via HDFC0001234").ifscCodes).toContain("HDFC0001234");
  });
  it("extracts a bank account number", () => {
    expect(extractIdentifiers("a/c 123456789012 ifsc HDFC0001234").accountNumbers).toContain(
      "123456789012",
    );
  });
});

describe("hasVerifiableIdentifier", () => {
  it("true when a UPI is present", () => {
    expect(hasVerifiableIdentifier(extractIdentifiers("acme@oksbi"))).toBe(true);
  });
  it("true only when BOTH account and IFSC are present (account alone is ambiguous)", () => {
    expect(hasVerifiableIdentifier(extractIdentifiers("call 9876543210"))).toBe(false);
    expect(hasVerifiableIdentifier(extractIdentifiers("a/c 123456789012 HDFC0001234"))).toBe(true);
  });
  it("false for plain text with no identifiers", () => {
    expect(hasVerifiableIdentifier(extractIdentifiers("hello there"))).toBe(false);
  });
});
