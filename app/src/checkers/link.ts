/**
 * Link & domain checker (Phase 4).
 *
 * Given a URL (or free text containing URLs), runs multiple reputation/age
 * providers IN PARALLEL and normalizes each into `Evidence` (source: "link").
 *
 * GRACEFUL DEGRADATION is the contract: a missing key or a failing provider is
 * SKIPPED, never fatal. The whole check survives any single provider's failure,
 * and we report which providers ran / were skipped (and why).
 */
import type { Evidence } from "@/lib/types";
import {
  cleanDomainPositiveEvidence,
  detectBrandLookalike,
  domainAgeToEvidence,
  extractUrls,
  hostnameOf,
  registrableDomain,
  safeBrowsingMatchesToEvidence,
  urlhausToEvidence,
  urlscanVerdictToEvidence,
  virusTotalStatsToEvidence,
  type VtStats,
} from "./link/core";

type ProviderStatus = "ran" | "skipped" | "error";

interface ProviderResult {
  provider: string;
  status: ProviderStatus;
  reason?: string;
  evidence: Evidence[];
  /** Domain age in days (RDAP provider only). */
  ageDays?: number;
  /** Set by a reputation provider that AFFIRMATIVELY cleared the URL. */
  cleanSource?: string;
}

export interface LinkCheckOutcome {
  evidence: Evidence[];
  urlsChecked: string[];
  providersRun: string[];
  providersSkipped: { provider: string; reason: string }[];
}

const DEFAULT_TIMEOUT_MS = 8000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(t);
  }
}

// ── Individual providers (each is self-contained and never throws) ──────────

async function virusTotal(url: string): Promise<ProviderResult> {
  const name = "virustotal";
  const apiKey = process.env.VIRUSTOTAL_API_KEY;
  if (!apiKey) return { provider: name, status: "skipped", reason: "no VIRUSTOTAL_API_KEY", evidence: [] };
  try {
    const id = Buffer.from(url).toString("base64url");
    const res = await fetchWithTimeout(`https://www.virustotal.com/api/v3/urls/${id}`, {
      headers: { "x-apikey": apiKey },
    });
    if (res.status === 404) {
      return { provider: name, status: "ran", reason: "no existing report", evidence: [] };
    }
    if (!res.ok) return { provider: name, status: "error", reason: `HTTP ${res.status}`, evidence: [] };
    const data = (await res.json()) as {
      data?: { attributes?: { last_analysis_stats?: VtStats } };
    };
    const stats = data.data?.attributes?.last_analysis_stats ?? {};
    const evidence = virusTotalStatsToEvidence(stats);
    const total =
      (stats.malicious ?? 0) + (stats.suspicious ?? 0) + (stats.harmless ?? 0) + (stats.undetected ?? 0);
    // A real, clean report (engines scanned it and none flagged it) is affirmative.
    const cleanSource = evidence.length === 0 && total > 0 ? "VirusTotal" : undefined;
    return { provider: name, status: "ran", evidence, cleanSource };
  } catch (e) {
    return { provider: name, status: "error", reason: errMsg(e), evidence: [] };
  }
}

async function googleSafeBrowsing(url: string): Promise<ProviderResult> {
  const name = "google_safe_browsing";
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_KEY;
  if (!apiKey) return { provider: name, status: "skipped", reason: "no GOOGLE_SAFE_BROWSING_KEY", evidence: [] };
  try {
    const res = await fetchWithTimeout(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: { clientId: "scamcheck-india", clientVersion: "1.0" },
          threatInfo: {
            threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url }],
          },
        }),
      },
    );
    if (!res.ok) return { provider: name, status: "error", reason: `HTTP ${res.status}`, evidence: [] };
    const data = (await res.json()) as { matches?: { threatType?: string }[] };
    const evidence = safeBrowsingMatchesToEvidence(data.matches ?? []);
    // No match = affirmatively not on Google's blocklist.
    const cleanSource = evidence.length === 0 ? "Google Safe Browsing" : undefined;
    return { provider: name, status: "ran", evidence, cleanSource };
  } catch (e) {
    return { provider: name, status: "error", reason: errMsg(e), evidence: [] };
  }
}

async function urlhaus(url: string): Promise<ProviderResult> {
  const name = "urlhaus";
  try {
    const body = new URLSearchParams({ url });
    const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
    // abuse.ch now supports an optional Auth-Key; send it if present.
    if (process.env.ABUSECH_AUTH_KEY) headers["Auth-Key"] = process.env.ABUSECH_AUTH_KEY;
    const res = await fetchWithTimeout("https://urlhaus-api.abuse.ch/v1/url/", {
      method: "POST",
      headers,
      body: body.toString(),
    });
    if (res.status === 401) return { provider: name, status: "skipped", reason: "auth required (set ABUSECH_AUTH_KEY)", evidence: [] };
    if (!res.ok) return { provider: name, status: "error", reason: `HTTP ${res.status}`, evidence: [] };
    const data = (await res.json()) as { query_status?: string; url_status?: string; threat?: string };
    if (data.query_status && data.query_status !== "ok" && data.query_status !== "no_results") {
      return { provider: name, status: "skipped", reason: data.query_status, evidence: [] };
    }
    return { provider: name, status: "ran", evidence: urlhausToEvidence(data) };
  } catch (e) {
    return { provider: name, status: "error", reason: errMsg(e), evidence: [] };
  }
}

async function urlscan(url: string): Promise<ProviderResult> {
  const name = "urlscan";
  const apiKey = process.env.URLSCAN_API_KEY;
  if (!apiKey) return { provider: name, status: "skipped", reason: "no URLSCAN_API_KEY", evidence: [] };
  try {
    const submit = await fetchWithTimeout("https://urlscan.io/api/v1/scan/", {
      method: "POST",
      headers: { "Content-Type": "application/json", "API-Key": apiKey },
      body: JSON.stringify({ url, visibility: "unlisted" }),
    });
    if (!submit.ok) return { provider: name, status: "error", reason: `submit HTTP ${submit.status}`, evidence: [] };
    const { api: resultApi } = (await submit.json()) as { api?: string };
    if (!resultApi) return { provider: name, status: "error", reason: "no result api url", evidence: [] };

    // Scan is async; poll briefly (bounded) for the verdict.
    for (let i = 0; i < 5; i++) {
      await sleep(3000);
      const r = await fetchWithTimeout(resultApi, { headers: { "API-Key": apiKey } });
      if (r.status === 404) continue; // not ready yet
      if (!r.ok) break;
      const data = (await r.json()) as {
        verdicts?: { overall?: { malicious?: boolean; score?: number } };
        page?: { url?: string };
        task?: { url?: string };
      };
      return {
        provider: name,
        status: "ran",
        evidence: urlscanVerdictToEvidence({
          malicious: data.verdicts?.overall?.malicious,
          score: data.verdicts?.overall?.score,
          finalUrl: data.page?.url,
          submittedUrl: data.task?.url ?? url,
        }),
      };
    }
    return { provider: name, status: "ran", reason: "result not ready in time", evidence: [] };
  } catch (e) {
    return { provider: name, status: "error", reason: errMsg(e), evidence: [] };
  }
}

async function phishTank(url: string): Promise<ProviderResult> {
  const name = "phishtank";
  const apiKey = process.env.PHISHTANK_API_KEY;
  if (!apiKey) return { provider: name, status: "skipped", reason: "no PHISHTANK_API_KEY", evidence: [] };
  try {
    const body = new URLSearchParams({ url, format: "json", app_key: apiKey });
    const res = await fetchWithTimeout("https://checkurl.phishtank.com/checkurl/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "phishtank/scamcheck-india" },
      body: body.toString(),
    });
    if (!res.ok) return { provider: name, status: "error", reason: `HTTP ${res.status}`, evidence: [] };
    const data = (await res.json()) as {
      results?: { in_database?: boolean; valid?: boolean; verified?: boolean };
    };
    const r = data.results;
    if (r?.in_database && r.valid) {
      return {
        provider: name,
        status: "ran",
        evidence: [
          {
            source: "link",
            signal: "phishtank_listed",
            severity: "critical",
            polarity: "risk",
            detail: "PhishTank has this link in its verified phishing database.",
            citation: "PhishTank",
          },
        ],
      };
    }
    return { provider: name, status: "ran", evidence: [] };
  } catch (e) {
    return { provider: name, status: "error", reason: errMsg(e), evidence: [] };
  }
}

async function domainAge(url: string): Promise<ProviderResult> {
  const name = "rdap_domain_age";
  try {
    const host = hostnameOf(url);
    if (!host) return { provider: name, status: "skipped", reason: "no hostname", evidence: [] };
    const domain = registrableDomain(host);
    const res = await fetchWithTimeout(`https://rdap.org/domain/${domain}`, {
      headers: { Accept: "application/rdap+json" },
    });
    if (!res.ok) return { provider: name, status: "error", reason: `HTTP ${res.status}`, evidence: [] };
    const data = (await res.json()) as { events?: { eventAction?: string; eventDate?: string }[] };
    const reg = data.events?.find((e) => e.eventAction === "registration")?.eventDate;
    if (!reg) return { provider: name, status: "ran", reason: "no registration date", evidence: [] };
    const ageDays = (Date.now() - new Date(reg).getTime()) / 86_400_000;
    const evidence = domainAgeToEvidence({ ageDays, domain, lookalike: detectBrandLookalike(host) });
    return { provider: name, status: "ran", evidence, ageDays };
  } catch (e) {
    return { provider: name, status: "error", reason: errMsg(e), evidence: [] };
  }
}

// ── Orchestration ───────────────────────────────────────────────────────────

/** Run every provider for a single URL, in parallel, tolerating failures. */
export async function runLinkChecks(url: string): Promise<ProviderResult[]> {
  const settled = await Promise.allSettled([
    virusTotal(url),
    googleSafeBrowsing(url),
    urlhaus(url),
    urlscan(url),
    phishTank(url),
    domainAge(url),
  ]);
  const results: ProviderResult[] = settled.map((s, i) =>
    s.status === "fulfilled"
      ? s.value
      : { provider: `provider_${i}`, status: "error" as const, reason: errMsg(s.reason), evidence: [] },
  );

  // Synthesize POSITIVE verification for a clean, established domain (no risk
  // signals + affirmatively cleared by a reputation source + > 1 year old).
  const host = hostnameOf(url);
  if (host) {
    const hasRisk = results.some((r) => r.evidence.some((e) => e.polarity === "risk"));
    const cleanSources = results.map((r) => r.cleanSource).filter((s): s is string => !!s);
    const ageDays = results.find((r) => r.provider === "rdap_domain_age")?.ageDays ?? null;
    const positive = cleanDomainPositiveEvidence({
      domain: registrableDomain(host),
      ageDays,
      cleanSources,
      hasRisk,
    });
    if (positive.length > 0) {
      results.push({ provider: "reputation_positive", status: "ran", evidence: positive });
    }
  }

  return results;
}

/**
 * Extract URLs from input (or use an explicit URL), check them all, and merge
 * results into one outcome. No URLs -> empty outcome (engine simply abstains on
 * the link dimension).
 */
export async function runLinkChecksForInput(
  text: string,
  explicitUrl?: string,
): Promise<LinkCheckOutcome> {
  const urls = explicitUrl ? [explicitUrl, ...extractUrls(text)] : extractUrls(text);
  const unique = Array.from(new Set(urls)).slice(0, 3);

  if (unique.length === 0) {
    return { evidence: [], urlsChecked: [], providersRun: [], providersSkipped: [] };
  }

  const perUrl = await Promise.all(unique.map((u) => runLinkChecks(u)));
  const all = perUrl.flat();

  const evidence = all.flatMap((r) => r.evidence);
  const providersRun = Array.from(
    new Set(all.filter((r) => r.status === "ran").map((r) => r.provider)),
  );
  const skippedMap = new Map<string, string>();
  for (const r of all) {
    if (r.status !== "ran") skippedMap.set(r.provider, r.reason ?? r.status);
  }
  const providersSkipped = [...skippedMap].map(([provider, reason]) => ({ provider, reason }));

  // Visibility into what actually ran (HARD requirement: log which providers ran).
  console.info(
    `[link] checked ${unique.length} url(s); ran: [${providersRun.join(", ")}]; ` +
      `skipped: [${providersSkipped.map((p) => `${p.provider}:${p.reason}`).join(", ")}]`,
  );

  return { evidence, urlsChecked: unique, providersRun, providersSkipped };
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
