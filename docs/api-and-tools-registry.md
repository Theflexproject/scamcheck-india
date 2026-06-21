# API & Tools Registry

Every external service the build depends on. Keep `status` current. Env var names match `.env.example`.

## Core platform
| Tool | Purpose | Tier / cost | Env var | Status |
|---|---|---|---|---|
| Next.js | App framework (App Router, TS) | OSS | — | planned |
| Supabase | Postgres + Auth + Storage | Free tier → paid | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | planned |
| Drizzle ORM | DB schema + migrations | OSS | — | planned |
| Vercel | Hosting | Free → paid | — | planned |

## AI & OCR
| Tool | Purpose | Tier / cost | Env var | Status |
|---|---|---|---|---|
| Anthropic Claude API | Scam-pattern analysis + explanations | Pay per token | `ANTHROPIC_API_KEY` | planned |
| OCR.space | Screenshot → text (primary) | Free tier | `OCRSPACE_API_KEY` | planned |
| Google Cloud Vision | OCR fallback | Pay per call | `GCP_VISION_API_KEY` | optional |

## Link / domain checks (Phase 4)
| Tool | Purpose | Tier / cost | Env var | Status |
|---|---|---|---|---|
| Google Safe Browsing | Known-bad URL lookup (broadest) | Free | `GOOGLE_SAFE_BROWSING_KEY` | planned |
| VirusTotal | 90+ engine URL/domain reputation | Free tier (rate-limited) | `VIRUSTOTAL_API_KEY` | planned |
| URLScan.io | Render + screenshot + redirect chain | Free tier | `URLSCAN_API_KEY` | planned |
| PhishTank | Community phishing DB | Free | `PHISHTANK_API_KEY` (optional) | planned |
| URLhaus / abuse.ch | Malware/phishing feeds | Free | — (public API) | planned |
| WHOIS / RDAP | Domain age & registration | Free/cheap | `WHOIS_API_KEY` (if hosted) | planned |

## India verification — the moat (Phase 5)
| Tool | Purpose | Tier / cost | Env var | Status |
|---|---|---|---|---|
| Razorpay | Payments + UPI VPA / bank account validation (returns registered name + match score) | Per-call | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | planned |
| Cashfree | UPI VPA / bank name-match / GSTIN / PAN / IFSC verification | Per-call (IFSC free) | `CASHFREE_CLIENT_ID`, `CASHFREE_CLIENT_SECRET` | planned |

> ⚠️ Dependency: confirm UPI VPA validation availability under the NPCI UPI-Collect deprecation (28 Feb 2026) before building VPA-dependent flows. Bank-account penny-drop name-match is the more reliable fallback.

## Official data sources (reference / future partnership — not live APIs yet)
| Source | Use | Notes |
|---|---|---|
| NCRP "Suspect Repository" (cybercrime.gov.in) | Check number/email/account/URL vs known cybercriminals | No public API; partnership/manual. Reference only. |
| Sanchar Saathi / Chakshu | Where we route users to report | Reporting destinations, not lookup APIs. |
| RBI CMS (14448) | Where we route post-loss grievances | Reference in playbook. |

## Not yet (post-launch)
Truecaller API (caller reputation), reverse image search, B2B/API distribution.
