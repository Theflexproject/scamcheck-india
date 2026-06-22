import { describe, it, expect } from "vitest";
import {
  cleanDomainPositiveEvidence,
  detectBrandLookalike,
  domainAgeToEvidence,
  extractUrls,
  registrableDomain,
  safeBrowsingMatchesToEvidence,
  urlhausToEvidence,
  urlscanVerdictToEvidence,
  virusTotalStatsToEvidence,
} from "./core";
import { decideVerdict } from "@/verdict/engine";

describe("extractUrls", () => {
  it("extracts http(s) and www URLs", () => {
    const urls = extractUrls("visit https://a.com/x and www.b.in now");
    expect(urls).toContain("https://a.com/x");
    expect(urls).toContain("https://www.b.in");
  });

  it("extracts bare brand-lookalike domains without a scheme", () => {
    const urls = extractUrls("login at sbi-secure-verify.com today");
    expect(urls).toContain("https://sbi-secure-verify.com");
  });

  it("does not match decimals / non-URL dotted tokens", () => {
    expect(extractUrls("pay Rs.5000 to me")).toEqual([]);
  });

  it("dedupes and respects the limit", () => {
    const urls = extractUrls("https://a.com https://a.com https://b.com https://c.com https://d.com", 3);
    expect(urls).toHaveLength(3);
  });

  it("strips trailing punctuation", () => {
    expect(extractUrls("see https://a.com/path.")).toContain("https://a.com/path");
  });
});

describe("registrableDomain", () => {
  it("handles plain .com", () => {
    expect(registrableDomain("login.amazon.com")).toBe("amazon.com");
  });
  it("handles multi-part .co.in", () => {
    expect(registrableDomain("net.sbi.co.in")).toBe("sbi.co.in");
  });
  it("handles bare domain", () => {
    expect(registrableDomain("paytm.in")).toBe("paytm.in");
  });
});

describe("detectBrandLookalike", () => {
  it("flags brand token in a non-brand SLD", () => {
    expect(detectBrandLookalike("sbi-secure-verify.com")).toEqual({ isLookalike: true, brand: "sbi" });
  });
  it("flags brand in a subdomain trick", () => {
    expect(detectBrandLookalike("paytm.rewards-claim.xyz").isLookalike).toBe(true);
  });
  it("does NOT flag the bare brand SLD (assumed legit owner)", () => {
    expect(detectBrandLookalike("amazon.in").isLookalike).toBe(false);
    expect(detectBrandLookalike("sbi.co.in").isLookalike).toBe(false);
  });
  it("does not flag unrelated domains", () => {
    expect(detectBrandLookalike("example.com").isLookalike).toBe(false);
  });
});

describe("virusTotalStatsToEvidence", () => {
  it(">=3 malicious -> critical", () => {
    const ev = virusTotalStatsToEvidence({ malicious: 7, harmless: 60 });
    expect(ev[0].severity).toBe("critical");
    expect(ev[0].source).toBe("link");
    expect(ev[0].polarity).toBe("risk");
  });
  it("1-2 malicious -> high", () => {
    expect(virusTotalStatsToEvidence({ malicious: 1 })[0].severity).toBe("high");
  });
  it("clean -> no evidence (absence is not 'safe')", () => {
    expect(virusTotalStatsToEvidence({ malicious: 0, harmless: 80 })).toEqual([]);
  });
});

describe("other normalizers", () => {
  it("safe browsing match -> critical", () => {
    expect(safeBrowsingMatchesToEvidence([{ threatType: "SOCIAL_ENGINEERING" }])[0].severity).toBe(
      "critical",
    );
  });
  it("safe browsing no match -> none", () => {
    expect(safeBrowsingMatchesToEvidence([])).toEqual([]);
  });
  it("urlhaus ok -> critical; not ok -> none", () => {
    expect(urlhausToEvidence({ query_status: "ok", threat: "malware_download", url_status: "online" })[0].severity).toBe("critical");
    expect(urlhausToEvidence({ query_status: "no_results" })).toEqual([]);
  });
  it("urlscan malicious score -> critical; offsite redirect -> low", () => {
    const ev = urlscanVerdictToEvidence({
      score: 85,
      submittedUrl: "https://a.com",
      finalUrl: "https://evil.ru/x",
    });
    expect(ev.find((e) => e.signal === "urlscan_malicious")?.severity).toBe("critical");
    expect(ev.find((e) => e.signal === "url_redirects_offsite")?.severity).toBe("low");
  });
});

describe("domainAgeToEvidence", () => {
  it("<30d + lookalike -> high", () => {
    const ev = domainAgeToEvidence({
      ageDays: 4,
      domain: "sbi-secure-verify.com",
      lookalike: { isLookalike: true, brand: "sbi" },
    });
    expect(ev[0].severity).toBe("high");
    expect(ev[0].signal).toBe("fresh_domain_brand_lookalike");
  });
  it("<30d + not lookalike -> medium", () => {
    expect(
      domainAgeToEvidence({ ageDays: 10, domain: "new-thing.com", lookalike: { isLookalike: false } })[0]
        .severity,
    ).toBe("medium");
  });
  it(">=30d -> none", () => {
    expect(
      domainAgeToEvidence({ ageDays: 400, domain: "old.com", lookalike: { isLookalike: false } }),
    ).toEqual([]);
  });
});

// End-to-end through the real Verdict Engine — proves the acceptance criteria.
describe("link evidence -> Verdict Engine (acceptance criteria)", () => {
  it("known phishing/malicious URL (VirusTotal critical) -> HIGH_RISK with sourced reason", () => {
    const evidence = virusTotalStatsToEvidence({ malicious: 9, harmless: 50 });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("HIGH_RISK");
    expect(result.reasons.some((r) => r.includes("VirusTotal"))).toBe(true);
  });

  it("freshly registered brand-lookalike domain (single high) -> CAUTION", () => {
    const evidence = domainAgeToEvidence({
      ageDays: 3,
      domain: "paytm-rewards.xyz",
      lookalike: { isLookalike: true, brand: "paytm" },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("CAUTION");
    expect(result.reasons.some((r) => r.toLowerCase().includes("paytm"))).toBe(true);
  });

  it("clean, established domain (cleared + >1yr) -> strong positive -> SAFE", () => {
    const evidence = cleanDomainPositiveEvidence({
      domain: "apple.com",
      ageDays: 14000,
      cleanSources: ["Google Safe Browsing", "VirusTotal"],
      hasRisk: false,
    });
    expect(evidence[0].polarity).toBe("positive");
    expect(evidence[0].severity).toBe("high");
    expect(decideVerdict(evidence).verdict).toBe("SAFE");
  });
});

describe("cleanDomainPositiveEvidence — conservative gating (never false SAFE)", () => {
  const base = { domain: "x.com", ageDays: 5000, cleanSources: ["Google Safe Browsing"], hasRisk: false };

  it("emits a high positive when clean + established", () => {
    expect(cleanDomainPositiveEvidence(base)[0].severity).toBe("high");
  });
  it("emits nothing if any risk is present", () => {
    expect(cleanDomainPositiveEvidence({ ...base, hasRisk: true })).toEqual([]);
  });
  it("emits nothing if no source affirmatively cleared it", () => {
    expect(cleanDomainPositiveEvidence({ ...base, cleanSources: [] })).toEqual([]);
  });
  it("emits nothing for a young or unknown-age domain", () => {
    expect(cleanDomainPositiveEvidence({ ...base, ageDays: 200 })).toEqual([]);
    expect(cleanDomainPositiveEvidence({ ...base, ageDays: null })).toEqual([]);
  });
  it("a clean domain alone (no positive, e.g. unknown age) -> COULD_NOT_VERIFY, never SAFE", () => {
    const ev = cleanDomainPositiveEvidence({ ...base, ageDays: null });
    expect(decideVerdict(ev).verdict).toBe("COULD_NOT_VERIFY");
  });
});
