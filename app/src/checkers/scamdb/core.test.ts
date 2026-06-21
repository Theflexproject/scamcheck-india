import { describe, it, expect } from "vitest";
import {
  collectScamIdentifiers,
  reportToEvidence,
  severityForReport,
  type ReportRollup,
} from "./core";
import { decideVerdict } from "@/verdict/engine";
import type { ScamIdentifier } from "@/lib/identifier-hash";

const upi: ScamIdentifier = { type: "upi", value: "rajesh123@oksbi" };

function rollup(over: Partial<ReportRollup>): ReportRollup {
  return { reportCount: 1, moderationState: "pending", status: "active", ...over };
}

describe("severityForReport — corroboration ladder", () => {
  it("1 report -> low", () => expect(severityForReport(rollup({ reportCount: 1 }))).toBe("low"));
  it("2 reports -> medium", () => expect(severityForReport(rollup({ reportCount: 2 }))).toBe("medium"));
  it(">=3 reports -> high", () => expect(severityForReport(rollup({ reportCount: 7 }))).toBe("high"));
  it("corroborated -> critical", () =>
    expect(severityForReport(rollup({ moderationState: "corroborated" }))).toBe("critical"));
  it("disputed -> low (down-weighted)", () =>
    expect(severityForReport(rollup({ reportCount: 50, status: "disputed" }))).toBe("low"));
  it("rejected / removed -> excluded", () => {
    expect(severityForReport(rollup({ moderationState: "rejected" }))).toBeNull();
    expect(severityForReport(rollup({ status: "removed", reportCount: 99 }))).toBeNull();
  });
});

describe("reportToEvidence", () => {
  it("produces scamdb risk evidence with the identifier shown", () => {
    const ev = reportToEvidence(upi, rollup({ reportCount: 4 }));
    expect(ev?.source).toBe("scamdb");
    expect(ev?.polarity).toBe("risk");
    expect(ev?.severity).toBe("high");
    expect(ev?.detail).toContain("rajesh123@oksbi");
  });
  it("excluded entries produce null", () => {
    expect(reportToEvidence(upi, rollup({ moderationState: "rejected" }))).toBeNull();
  });
});

describe("anti-defamation invariant via the real engine", () => {
  it("a SINGLE unverified report cannot by itself flip the verdict to HIGH_RISK", () => {
    const ev = reportToEvidence(upi, rollup({ reportCount: 1 }))!;
    expect(decideVerdict([ev]).verdict).not.toBe("HIGH_RISK");
  });
  it("even many unverified reports on ONE identifier stay below HIGH_RISK (single high -> CAUTION)", () => {
    const ev = reportToEvidence(upi, rollup({ reportCount: 25 }))!;
    expect(decideVerdict([ev]).verdict).toBe("CAUTION");
  });
  it("only a corroborated entry (critical) reaches HIGH_RISK", () => {
    const ev = reportToEvidence(upi, rollup({ moderationState: "corroborated", reportCount: 6 }))!;
    expect(decideVerdict([ev]).verdict).toBe("HIGH_RISK");
  });
});

describe("collectScamIdentifiers", () => {
  it("pulls phone, UPI, and domain identifiers from text", () => {
    const ids = collectScamIdentifiers(
      "Call 9876543210 or pay scam@oksbi via https://paytm-rewards.xyz/claim",
    );
    const types = ids.map((i) => i.type);
    expect(types).toContain("number");
    expect(types).toContain("upi");
    expect(types).toContain("domain");
    expect(ids.find((i) => i.type === "number")?.value).toBe("9876543210");
  });
  it("returns nothing for plain text", () => {
    expect(collectScamIdentifiers("hello, how are you")).toEqual([]);
  });
});
