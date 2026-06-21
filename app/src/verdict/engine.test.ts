import { describe, it, expect } from "vitest";
import { decideVerdict } from "./engine";
import {
  DISCLAIMER_ALWAYS,
  DISCLAIMER_NO_FLAG_NOT_SAFE,
  NAMES_REAL_PARTY_SIGNAL,
} from "./rules";
import type { Evidence, EvidencePolarity, EvidenceSource, Severity } from "@/lib/types";

// Small builder so each test reads as just the signal that matters.
function ev(
  severity: Severity,
  opts: Partial<Evidence> & { polarity?: EvidencePolarity; source?: EvidenceSource } = {},
): Evidence {
  return {
    source: opts.source ?? "ai",
    signal: opts.signal ?? `sig_${severity}`,
    severity,
    polarity: opts.polarity ?? "risk",
    detail: opts.detail ?? `a ${severity} signal`,
    citation: opts.citation,
  };
}
const positive = (severity: Severity, opts: Partial<Evidence> = {}) =>
  ev(severity, { ...opts, polarity: "positive" });

describe("Verdict Engine — ordered scoring rules", () => {
  it("rule 1a: any critical risk -> HIGH_RISK", () => {
    expect(decideVerdict([ev("critical")]).verdict).toBe("HIGH_RISK");
  });

  it("rule 1b: >=2 high risk -> HIGH_RISK", () => {
    expect(decideVerdict([ev("high"), ev("high")]).verdict).toBe("HIGH_RISK");
  });

  it("rule 2a: exactly 1 high -> CAUTION", () => {
    expect(decideVerdict([ev("high")]).verdict).toBe("CAUTION");
  });

  it("rule 2b: >=2 medium -> CAUTION", () => {
    expect(decideVerdict([ev("medium"), ev("medium")]).verdict).toBe("CAUTION");
  });

  it("rule 3: strong positive verification & no risk >= medium -> SAFE", () => {
    const res = decideVerdict([positive("high", { source: "payment", signal: "upi_name_match" })]);
    expect(res.verdict).toBe("SAFE");
  });

  it("rule 3: strong positive WITH only a low risk signal -> still SAFE (low < medium)", () => {
    const res = decideVerdict([
      positive("high", { source: "payment", signal: "upi_name_match" }),
      ev("low"),
    ]);
    expect(res.verdict).toBe("SAFE");
  });

  it("rule 4: a lone low signal (no verification) -> CAUTION (bias to caution)", () => {
    expect(decideVerdict([ev("low")]).verdict).toBe("CAUTION");
  });

  it("rule 4: a lone medium signal -> CAUTION (bias to caution, not COULD_NOT_VERIFY)", () => {
    expect(decideVerdict([ev("medium")]).verdict).toBe("CAUTION");
  });

  it("rule 5 (abstention): no evidence at all -> COULD_NOT_VERIFY", () => {
    expect(decideVerdict([]).verdict).toBe("COULD_NOT_VERIFY");
  });

  it("rule 5 (abstention): only weak positive (medium) & no risk -> COULD_NOT_VERIFY (no false SAFE)", () => {
    const res = decideVerdict([positive("medium", { source: "ai", signal: "looks_plausible" })]);
    expect(res.verdict).toBe("COULD_NOT_VERIFY");
  });
});

describe("Verdict Engine — hard overrides (always win)", () => {
  it("OTP/PIN solicitation -> HIGH_RISK even if only marked low", () => {
    const res = decideVerdict([ev("low", { signal: "otp_pin_solicitation" })]);
    expect(res.verdict).toBe("HIGH_RISK");
  });

  it("remote-access app request -> HIGH_RISK", () => {
    expect(decideVerdict([ev("medium", { signal: "remote_access_app_request" })]).verdict).toBe(
      "HIGH_RISK",
    );
  });

  it("digital arrest -> HIGH_RISK", () => {
    expect(decideVerdict([ev("medium", { signal: "digital_arrest" })]).verdict).toBe("HIGH_RISK");
  });

  it("advance fee to release earnings/parcel/prize -> HIGH_RISK", () => {
    expect(decideVerdict([ev("low", { signal: "advance_fee_to_release" })]).verdict).toBe(
      "HIGH_RISK",
    );
  });

  it("override beats an otherwise-positive SAFE picture", () => {
    const res = decideVerdict([
      positive("high", { source: "payment", signal: "upi_name_match" }),
      ev("low", { signal: "digital_arrest" }),
    ]);
    expect(res.verdict).toBe("HIGH_RISK");
  });
});

describe("Verdict Engine — named-party defamation cap (hard rule #1)", () => {
  it("AI-only critical suspicion about a NAMED party with no confirmation -> capped at CAUTION", () => {
    const res = decideVerdict([
      ev("low", { signal: NAMES_REAL_PARTY_SIGNAL, detail: "Mentions a named business" }),
      ev("critical", { source: "ai", signal: "ai_thinks_fraud" }),
    ]);
    expect(res.verdict).toBe("CAUTION");
  });

  it("named party BUT confirmed by a verification source (payment) -> stays HIGH_RISK", () => {
    const res = decideVerdict([
      ev("low", { signal: NAMES_REAL_PARTY_SIGNAL }),
      ev("critical", { source: "payment", signal: "upi_name_mismatch" }),
    ]);
    expect(res.verdict).toBe("HIGH_RISK");
  });

  it("named party + override script -> override wins, stays HIGH_RISK (script is not an accusation)", () => {
    const res = decideVerdict([
      ev("low", { signal: NAMES_REAL_PARTY_SIGNAL }),
      ev("high", { source: "ai", signal: "digital_arrest" }),
    ]);
    expect(res.verdict).toBe("HIGH_RISK");
  });

  it("no named party -> AI critical is NOT capped (HIGH_RISK)", () => {
    expect(decideVerdict([ev("critical", { source: "ai" })]).verdict).toBe("HIGH_RISK");
  });
});

describe("Verdict Engine — reasons & disclaimers", () => {
  it("reasons are derived only from evidence details (with citations)", () => {
    const res = decideVerdict([
      ev("critical", { detail: "URL on Google Safe Browsing", citation: "Google Safe Browsing", source: "link" }),
    ]);
    expect(res.reasons).toContain("URL on Google Safe Browsing (Google Safe Browsing)");
    expect(res.reasons).toHaveLength(1);
  });

  it("risk reasons are ordered strongest-first", () => {
    const res = decideVerdict([
      ev("low", { detail: "low one" }),
      ev("critical", { detail: "critical one" }),
      ev("medium", { detail: "medium one" }),
    ]);
    expect(res.reasons[0]).toBe("critical one");
  });

  it("every result carries the standing disclaimer", () => {
    expect(decideVerdict([ev("critical")]).disclaimers).toContain(DISCLAIMER_ALWAYS);
  });

  it("SAFE and COULD_NOT_VERIFY also carry 'no flag != safe'", () => {
    expect(decideVerdict([]).disclaimers).toContain(DISCLAIMER_NO_FLAG_NOT_SAFE);
    const safe = decideVerdict([positive("high", { source: "payment" })]);
    expect(safe.disclaimers).toContain(DISCLAIMER_NO_FLAG_NOT_SAFE);
  });

  it("HIGH_RISK / CAUTION do NOT carry the 'no flag != safe' line", () => {
    expect(decideVerdict([ev("critical")]).disclaimers).not.toContain(DISCLAIMER_NO_FLAG_NOT_SAFE);
  });
});

describe("Verdict Engine — invariants (legal safety)", () => {
  const ALLOWED = new Set(["SAFE", "CAUTION", "HIGH_RISK", "COULD_NOT_VERIFY"]);

  it("only ever emits one of the four allowed verdicts", () => {
    const samples: Evidence[][] = [
      [],
      [ev("low")],
      [ev("medium")],
      [ev("high")],
      [ev("critical")],
      [ev("high"), ev("high")],
      [positive("high", { source: "payment" })],
      [ev("low", { signal: "digital_arrest" })],
    ];
    for (const s of samples) expect(ALLOWED.has(decideVerdict(s).verdict)).toBe(true);
  });

  it("never produces a categorical 'scam'/'fraudster' string about a named party", () => {
    // Even when evidence detail is inflammatory, the engine only echoes the
    // verdict enum + the supplied details; it must not synthesize accusations.
    const res = decideVerdict([
      ev("low", { signal: NAMES_REAL_PARTY_SIGNAL }),
      ev("critical", { source: "ai", detail: "looks suspicious" }),
    ]);
    expect(res.verdict).not.toBe("HIGH_RISK"); // capped
    expect(ALLOWED.has(res.verdict)).toBe(true);
    // The engine itself injects no free-form accusatory text.
    const engineText = res.disclaimers.join(" ");
    expect(engineText.toLowerCase()).not.toContain("is a scam");
    expect(engineText.toLowerCase()).not.toContain("fraudster");
  });
});
