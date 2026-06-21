import { describe, it, expect } from "vitest";
import {
  compareNames,
  gstinToEvidence,
  normalizeName,
  upiNameToEvidence,
} from "./core";
import { decideVerdict } from "@/verdict/engine";

describe("normalizeName", () => {
  it("strips company/legal suffixes and punctuation", () => {
    expect(normalizeName("Acme Corp. Private Limited")).toBe("acme");
    expect(normalizeName("M/s Flipkart Internet Pvt. Ltd.")).toBe("flipkart internet");
  });
});

describe("compareNames", () => {
  it("matches when only legal suffixes differ", () => {
    expect(compareNames("Acme Corporation", "Acme Corp Pvt Ltd").match).toBe(true);
  });
  it("matches on containment", () => {
    expect(compareNames("Flipkart", "Flipkart Internet Private Limited").match).toBe(true);
  });
  it("does NOT match an individual vs a company", () => {
    expect(compareNames("Acme Corp", "Rajesh Kumar").match).toBe(false);
  });
  it("flags missing names as indeterminate (not a false match)", () => {
    const r = compareNames("", "Someone");
    expect(r.indeterminate).toBe(true);
    expect(r.match).toBe(false);
  });
});

describe("upiNameToEvidence", () => {
  it("mismatch -> critical risk with BOTH names shown", () => {
    const ev = upiNameToEvidence({
      identifier: "rajesh123@oksbi",
      registeredName: "Rajesh Kumar",
      claimedName: "Acme Corp",
      citation: "Razorpay VPA validation",
    });
    expect(ev).toHaveLength(1);
    expect(ev[0].signal).toBe("upi_name_mismatch");
    expect(ev[0].severity).toBe("critical");
    expect(ev[0].polarity).toBe("risk");
    expect(ev[0].detail).toContain("Rajesh Kumar");
    expect(ev[0].detail).toContain("Acme Corp");
  });

  it("clean match -> positive evidence", () => {
    const ev = upiNameToEvidence({
      identifier: "acme@okhdfcbank",
      registeredName: "Acme Corporation Pvt Ltd",
      claimedName: "Acme Corp",
      citation: "Razorpay VPA validation",
    });
    expect(ev[0].signal).toBe("upi_name_match");
    expect(ev[0].polarity).toBe("positive");
  });

  it("no claimed name -> low informational note, not a mismatch", () => {
    const ev = upiNameToEvidence({
      identifier: "x@ybl",
      registeredName: "Someone",
      citation: "Razorpay VPA validation",
    });
    expect(ev[0].signal).toBe("registered_name_unconfirmed");
    expect(ev[0].severity).toBe("low");
  });
});

describe("gstinToEvidence", () => {
  it("invalid GSTIN -> medium risk", () => {
    const ev = gstinToEvidence({ gstin: "29ABCDE1234F1Z5", valid: false, citation: "Cashfree" });
    expect(ev[0].signal).toBe("gstin_unverifiable");
    expect(ev[0].severity).toBe("medium");
  });
  it("valid+active+name match -> positive", () => {
    const ev = gstinToEvidence({
      gstin: "29ABCDE1234F1Z5",
      valid: true,
      active: true,
      legalName: "Acme Corporation",
      claimedName: "Acme Corp",
      citation: "Cashfree",
    });
    expect(ev[0].signal).toBe("gstin_verified_match");
    expect(ev[0].polarity).toBe("positive");
  });
  it("valid but name mismatch -> high risk", () => {
    const ev = gstinToEvidence({
      gstin: "29ABCDE1234F1Z5",
      valid: true,
      active: true,
      legalName: "Beta Traders",
      claimedName: "Acme Corp",
      citation: "Cashfree",
    });
    expect(ev[0].signal).toBe("gstin_name_mismatch");
    expect(ev[0].polarity).toBe("risk");
  });
});

// The headline acceptance criterion, proven through the real Verdict Engine.
describe("UPI name mismatch -> Verdict Engine (acceptance criteria)", () => {
  it("registered name != claimed company -> HIGH_RISK with both names in the reason", () => {
    const evidence = upiNameToEvidence({
      identifier: "rajesh123@oksbi",
      registeredName: "Rajesh Kumar",
      claimedName: "Acme Corp",
      citation: "Razorpay VPA validation",
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("HIGH_RISK");
    const reason = result.reasons.join(" ");
    expect(reason).toContain("Rajesh Kumar");
    expect(reason).toContain("Acme Corp");
  });
});
