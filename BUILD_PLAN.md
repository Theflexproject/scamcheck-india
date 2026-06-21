# BUILD_PLAN.md — Phased roadmap

Phases are ordered **risk-first** (per the validation report) and each is sized to fit
comfortably in one Claude Code session. Finish a phase, update `PROGRESS.md`, commit, then stop —
that way a token-limit cutoff never lands mid-phase. Don't jump ahead.

---

## Phase 0 — Setup & control system ✅
Repo structure, CLAUDE.md, PROGRESS.md, this plan, ARCHITECTURE.md, verdict rulebook, legal/remediation doc, API registry, .env.example, research imported.

## Phase 1 — Foundations
- Next.js (App Router, TS) initialized in `/app`.
- Supabase project + Drizzle + initial schema (checks, verdicts, scam_reports, anonymized_logs — see ARCHITECTURE.md).
- `.env` wired from `.env.example` (placeholders OK).
- Health-check route works locally.
**Done when:** app runs locally and DB migrations apply cleanly.

## Phase 2 — The Verdict Engine (core, no external APIs yet)
- Implement the evidence model + the Verdict Engine that maps evidence → verdict per `docs/verdict-rulebook.md`.
- Unit tests for the rulebook (every rule, every abstention case, defamation-safe wording).
**Done when:** given mock evidence, the engine returns correct verdicts + reasons, with tests passing.

## Phase 3 — Input + AI analysis (text & screenshot)
- Single input box (text / screenshot / link).
- OCR module (OCR.space) for screenshots.
- Claude analysis module: India scam-taxonomy prompt (use `docs/research/` patterns) → structured red-flags output (JSON).
- Feed AI output into the Verdict Engine.
**Done when:** pasting a known scam message returns a sensible verdict + reasons in English.

## Phase 4 — Link & domain checks
- Link checker module: Google Safe Browsing + VirusTotal + URLScan.io + PhishTank + URLhaus + WHOIS/domain-age, run in parallel, normalized into evidence.
**Done when:** a known phishing URL is flagged High Risk with sourced reasons; a fresh-domain brand-lookalike is flagged Caution.

## Phase 5 — India verification layer (the moat)
- Payment/identity verifier: UPI VPA name-match + bank registered-name match + GSTIN (Razorpay/Cashfree).
- **Cost-gate this** behind paid tier / rate limits.
- Resolve the NPCI VPA-validation dependency first (see PROGRESS blockers).
**Done when:** a UPI ID whose registered name ≠ claimed company name is flagged, with the mismatch shown.

## Phase 6 — Verdict UI + "What to do now" playbook
- Result UI (verdict, reasons, disclaimers).
- Response playbook from `docs/legal-and-remediation.md` (pre-loss vs post-loss branch; 1930 golden hour; NCRP; RBI; Chakshu).
- English + Hindi.
- **Before building UI, read `/mnt/skills/public/frontend-design/SKILL.md` (or the project's design skill).**
**Done when:** a full check produces a clear result page + correct, sourced next-steps.

## Phase 7 — Scam database + user reports
- Log every check (anonymized) → scam DB; cross-check new inputs against it.
- "Report a scam" flow + a basic moderation/provenance pipeline (no unverified accusations against named parties; takedown path).
**Done when:** a previously-reported number/UPI/link raises the risk on a new check.

## Phase 8 — Compliance & accounts
- Auth (Supabase). Free vs paid tiers. Razorpay payments for deep checks.
- DPDP: itemized consent, privacy notice, segregated storage + retention jobs, grievance-officer contact, 72-hr breach-report capability.
**Done when:** consent + retention + payments work; data flows match the DPDP rules in CLAUDE.md.

## Phase 9 — Hardening & launch prep
- Rate limiting, error states, abuse handling, logging/monitoring.
- Lawyer review of verdict copy, disclaimers, data policy.
- Deploy to Vercel.
**Done when:** stable, reviewed, deployed.

---

### Out of scope until post-launch
Native app, Truecaller/NCRP Suspect-Repository partnerships, reverse image search, B2B/API product, regional languages beyond Hindi.
