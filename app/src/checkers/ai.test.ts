import { describe, it, expect } from "vitest";
import { isUnsupportedAiSignal } from "./ai";

describe("isUnsupportedAiSignal — AI must not own link/URL risk (BUG 2)", () => {
  it("flags link/URL/domain/phishing/lookalike signals the AI must not emit", () => {
    for (const s of [
      "suspicious_link",
      "lookalike_or_misspelled_brand",
      "phishing_url",
      "malicious_website",
      "fake_domain",
      "url_analysis",
    ]) {
      expect(isUnsupportedAiSignal(s)).toBe(true);
    }
  });

  it("does NOT flag legitimate text-scam signals", () => {
    for (const s of [
      "digital_arrest",
      "otp_pin_solicitation",
      "advance_fee_to_release",
      "authority_impersonation",
      "account_or_kyc_suspension_threat",
      "payment_to_personal_account_for_company",
      "upi_collect_to_receive",
      "names_real_party",
      "unrealistic_returns",
    ]) {
      expect(isUnsupportedAiSignal(s)).toBe(false);
    }
  });
});
