import { describe, it, expect, vi, beforeEach } from "vitest";
import { runPaymentChecks } from "./payment";
import { extractIdentifiers } from "./identifiers";
import { decideVerdict } from "@/verdict/engine";

function jsonResponse(body: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.stubEnv("RAZORPAY_KEY_ID", "rzp_test_x");
  vi.stubEnv("RAZORPAY_KEY_SECRET", "secret");
});

describe("runPaymentChecks — cost gating (CLAUDE.md #6)", () => {
  it("does NOT call any paid API on the free tier", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const out = await runPaymentChecks({
      identifiers: extractIdentifiers("pay to acme@oksbi"),
      claimedEntity: "Acme Corp",
      tier: "free",
    });
    expect(out.costGated).toBe(true);
    expect(out.evidence).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does nothing (no gating flag) when there are no verifiable identifiers", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const out = await runPaymentChecks({
      identifiers: extractIdentifiers("just a normal message"),
      claimedEntity: "Acme Corp",
      tier: "paid",
    });
    expect(out.costGated).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("runPaymentChecks — paid tier UPI verification", () => {
  it("registered name != claimed company -> critical mismatch -> HIGH_RISK (both names shown)", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ success: true, customer_name: "Rajesh Kumar" }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const out = await runPaymentChecks({
      identifiers: extractIdentifiers("Send your payment to Acme Corp at rajesh123@oksbi"),
      claimedEntity: "Acme Corp",
      tier: "paid",
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const mismatch = out.evidence.find((e) => e.signal === "upi_name_mismatch");
    expect(mismatch?.severity).toBe("critical");
    expect(mismatch?.detail).toContain("Rajesh Kumar");
    expect(mismatch?.detail).toContain("Acme Corp");
    expect(out.providersRun).toHaveLength(1);

    // Through the real engine -> HIGH_RISK.
    expect(decideVerdict(out.evidence).verdict).toBe("HIGH_RISK");
  });

  it("graceful degradation: API error -> provider skipped, no evidence, no throw", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ error: "nope" }, false, 400));
    vi.stubGlobal("fetch", fetchMock);

    const out = await runPaymentChecks({
      identifiers: extractIdentifiers("pay acme@oksbi"),
      claimedEntity: "Acme Corp",
      tier: "paid",
    });
    expect(out.evidence).toEqual([]);
    expect(out.providersSkipped.length).toBeGreaterThan(0);
    expect(out.costGated).toBe(false);
  });
});
