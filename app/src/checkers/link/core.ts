/**
 * Pure, side-effect-free helpers for the link/domain checker.
 *
 * Everything here is deterministic and unit-tested (core.test.ts): URL
 * extraction, registrable-domain parsing, brand-lookalike detection, and the
 * functions that turn each provider's raw response into normalized `Evidence`.
 * The network wrappers in `../link.ts` call these.
 */
import type { Evidence } from "@/lib/types";

// ── URL extraction ─────────────────────────────────────────────────────────

// TLDs we accept for *bare* (scheme-less) domains, to avoid matching things
// like "Rs.5000" or "file.txt". Scheme/www URLs are matched regardless.
const BARE_TLDS = [
  "com", "in", "net", "org", "co", "xyz", "top", "info", "live", "online",
  "site", "app", "shop", "club", "vip", "icu", "fun", "cc", "pro", "biz",
];

const URL_RE = new RegExp(
  String.raw`(?:https?:\/\/|www\.)[^\s<>"')\]]+|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:${BARE_TLDS.join(
    "|",
  )})\b(?:\/[^\s<>"')\]]*)?`,
  "gi",
);

/** Extract up to `limit` unique, normalized (https-prefixed) URLs from text. */
export function extractUrls(text: string, limit = 3): string[] {
  const found = text.match(URL_RE) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of found) {
    let u = raw.trim().replace(/[.,);:]+$/, ""); // trailing punctuation
    if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
    let key: string;
    try {
      const parsed = new URL(u);
      key = parsed.hostname.toLowerCase() + parsed.pathname;
    } catch {
      continue;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(u);
    if (out.length >= limit) break;
  }
  return out;
}

export function hostnameOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

// ── Registrable domain (eTLD+1) ────────────────────────────────────────────

// Minimal public-suffix list covering common multi-label TLDs (esp. India).
// Not exhaustive — a full PSL is a Phase 9 hardening item.
const MULTI_PART_SUFFIXES = new Set([
  "co.in", "net.in", "org.in", "gen.in", "firm.in", "ind.in", "gov.in",
  "ac.in", "edu.in", "res.in", "nic.in",
  "co.uk", "org.uk", "gov.uk", "ac.uk",
  "com.au", "co.jp", "com.sg", "com.br",
]);

/** Best-effort registrable domain (eTLD+1) from a hostname. */
export function registrableDomain(hostname: string): string {
  const labels = hostname.toLowerCase().replace(/\.$/, "").split(".");
  if (labels.length <= 2) return labels.join(".");
  const lastTwo = labels.slice(-2).join(".");
  if (MULTI_PART_SUFFIXES.has(lastTwo)) return labels.slice(-3).join(".");
  return labels.slice(-2).join(".");
}

// ── Brand-lookalike detection ──────────────────────────────────────────────

// Brands frequently impersonated in Indian scams.
export const WATCHED_BRANDS = [
  "sbi", "hdfc", "icici", "axis", "kotak", "pnb", "bob", "canarabank",
  "paytm", "phonepe", "gpay", "googlepay", "bharatpe", "mobikwik",
  "amazon", "flipkart", "myntra", "meesho", "ajio",
  "irctc", "epfo", "uidai", "aadhaar", "incometax", "rbi", "npci",
  "indiapost", "bsnl", "jio", "airtel", "vodafone", "tatapower", "bses",
  "dhl", "fedex", "bluedart",
  "netflix", "whatsapp", "instagram", "facebook", "google", "microsoft",
  "apple", "paypal", "netflox",
];

export interface LookalikeResult {
  isLookalike: boolean;
  brand?: string;
}

/**
 * A hostname is a brand-lookalike when a watched brand token appears in it but
 * the registrable domain's second-level label is NOT exactly that brand.
 * e.g. "sbi-secure-verify.com" / "login.paytm-rewards.xyz" -> lookalike;
 *      "amazon.in" / "sbi.co.in" -> not (bare brand SLD = assumed legit owner).
 */
export function detectBrandLookalike(hostname: string): LookalikeResult {
  const host = hostname.toLowerCase();
  const sld = registrableDomain(host).split(".")[0];
  for (const brand of WATCHED_BRANDS) {
    if (host.includes(brand) && sld !== brand) {
      return { isLookalike: true, brand };
    }
  }
  return { isLookalike: false };
}

// ── Provider response → Evidence (pure normalizers) ────────────────────────

function risk(
  signal: string,
  severity: Evidence["severity"],
  detail: string,
  citation: string,
): Evidence {
  return { source: "link", signal, severity, polarity: "risk", detail, citation };
}

export interface VtStats {
  malicious?: number;
  suspicious?: number;
  harmless?: number;
  undetected?: number;
}

export function virusTotalStatsToEvidence(stats: VtStats): Evidence[] {
  const malicious = stats.malicious ?? 0;
  const suspicious = stats.suspicious ?? 0;
  const total = malicious + suspicious + (stats.harmless ?? 0) + (stats.undetected ?? 0);
  if (malicious >= 3) {
    return [
      risk(
        "virustotal_malicious",
        "critical",
        `VirusTotal: ${malicious} of ${total} security engines flag this link as malicious.`,
        "VirusTotal",
      ),
    ];
  }
  if (malicious >= 1 || suspicious >= 2) {
    const n = malicious + suspicious;
    return [
      risk(
        "virustotal_suspicious",
        "high",
        `VirusTotal: ${n} of ${total} security engines flag this link as malicious or suspicious.`,
        "VirusTotal",
      ),
    ];
  }
  return [];
}

export function safeBrowsingMatchesToEvidence(matches: { threatType?: string }[]): Evidence[] {
  if (!matches || matches.length === 0) return [];
  const types = matches.map((m) => m.threatType).filter(Boolean).join(", ") || "a known threat";
  return [
    risk(
      "google_safe_browsing_hit",
      "critical",
      `Google Safe Browsing lists this link as ${types.toLowerCase()}.`,
      "Google Safe Browsing",
    ),
  ];
}

export function urlhausToEvidence(data: {
  query_status?: string;
  url_status?: string;
  threat?: string;
}): Evidence[] {
  if (data.query_status !== "ok") return [];
  const threat = (data.threat ?? "malware").replace(/_/g, " ");
  const active = data.url_status === "online" ? " (currently active)" : "";
  return [
    risk(
      "urlhaus_listed",
      "critical",
      `URLhaus (abuse.ch) lists this link for ${threat}${active}.`,
      "URLhaus / abuse.ch",
    ),
  ];
}

export function urlscanVerdictToEvidence(opts: {
  malicious?: boolean;
  score?: number;
  finalUrl?: string;
  submittedUrl?: string;
}): Evidence[] {
  const out: Evidence[] = [];
  const score = opts.score ?? 0;
  if (opts.malicious || score >= 70) {
    out.push(
      risk(
        "urlscan_malicious",
        score >= 70 ? "critical" : "high",
        `URLScan.io rendered this link and rated it malicious (score ${score}/100).`,
        "URLScan.io",
      ),
    );
  }
  // Off-site redirect is a soft signal worth surfacing.
  if (opts.finalUrl && opts.submittedUrl) {
    const a = hostnameOf(opts.submittedUrl);
    const b = hostnameOf(opts.finalUrl);
    if (a && b && registrableDomain(a) !== registrableDomain(b)) {
      out.push(
        risk(
          "url_redirects_offsite",
          "low",
          `This link redirects to a different domain (${b}).`,
          "URLScan.io",
        ),
      );
    }
  }
  return out;
}

export interface DomainAgeInput {
  ageDays: number;
  domain: string;
  lookalike: LookalikeResult;
}

export function domainAgeToEvidence({ ageDays, domain, lookalike }: DomainAgeInput): Evidence[] {
  if (ageDays >= 30) return [];
  const age = Math.max(0, Math.round(ageDays));
  if (lookalike.isLookalike) {
    return [
      risk(
        "fresh_domain_brand_lookalike",
        "high",
        `The domain ${domain} was registered ${age} day(s) ago and resembles the brand "${lookalike.brand}" — a common impersonation pattern.`,
        "RDAP registration date",
      ),
    ];
  }
  return [
    risk(
      "freshly_registered_domain",
      "medium",
      `The domain ${domain} was registered only ${age} day(s) ago.`,
      "RDAP registration date",
    ),
  ];
}

/** Established domain age (in days) above which a clean domain is "established". */
export const ESTABLISHED_DOMAIN_DAYS = 365;

export interface CleanDomainInput {
  /** Registrable domain. */
  domain: string;
  /** Domain age in days from RDAP, or null if unknown. */
  ageDays: number | null;
  /** Reputation sources that AFFIRMATIVELY cleared the URL (e.g. Safe Browsing no-match). */
  cleanSources: string[];
  /** Whether any risk evidence was produced for this URL. */
  hasRisk: boolean;
}

/**
 * POSITIVE verification for a clean, established domain: NOT on any blocklist AND
 * registered > 1 year ago AND no risk signals at all. Emitted at `high` severity
 * so the Verdict Engine can reach SAFE (rulebook: "established domain with clean
 * reputation"). Conservative: requires both an affirmative clean source and an
 * established age — absence of flags alone never qualifies.
 */
export function cleanDomainPositiveEvidence(input: CleanDomainInput): Evidence[] {
  if (input.hasRisk) return [];
  if (input.cleanSources.length === 0) return [];
  if (input.ageDays === null || input.ageDays <= ESTABLISHED_DOMAIN_DAYS) return [];

  const years = Math.max(1, Math.floor(input.ageDays / 365));
  return [
    {
      source: "link",
      signal: "domain_clean_established",
      severity: "high",
      polarity: "positive",
      detail: `The domain ${input.domain} is an established website (registered about ${years} year(s) ago) and is not flagged by ${input.cleanSources.join(" or ")}.`,
      citation: "Domain age + reputation",
    },
  ];
}
