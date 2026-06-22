# PROGRESS.md — Live build state (READ FIRST, UPDATE LAST)

> This is the single source of truth for "where are we." Claude Code reads this at the
> start of every session and updates it before stopping. If you only read one file to
> resume, read this one.

---

## 🎯 CURRENT STATUS

- **Project:** ScamCheck India
- **Current phase:** ✅ Phases 1–9 (hardening) COMPLETE + **pushed to GitHub**. ▶️ Next: **STAGING deploy to Vercel** (private, test keys).
- **Overall progress:** Full hardened product, pushed to private GitHub. Verdict-engine correctness fixes applied. **130 passing tests.**
- **Last updated:** 2026-06-22 (session 13) — Verdict-engine correctness fixes: (BUG 1) link checkers now emit POSITIVE evidence for clean, established domains (cleared by Safe Browsing/VirusTotal + >1yr old) → reputable URLs reach SAFE instead of COULD_NOT_VERIFY; (BUG 2) AI no longer emits link/URL risk (prompt + hard filter) — URL risk comes only from the link checkers. Verified live: apple.com/in & google.com → SAFE, testsafebrowsing phishing → HIGH_RISK, plain text → COULD_NOT_VERIFY.

## ▶️ NEXT ACTION (start here)

**STAGING deploy to Vercel** (private, test keys). Founder steps (see DEPLOY CHECKLIST below):
1. In Vercel: New Project → import `Theflexproject/scamcheck-india` → **set Root Directory = `app`**.
2. Add the environment variables (names in the checklist) — TEST keys for staging.
3. Deploy. Verify `/api/health`, run a check, confirm the daily purge cron is registered.
4. Keep the project **private / password-protected** until KYC + lawyer review clear it for public launch.
**Then (before PUBLIC launch):** swap TEST→LIVE keys (Razorpay live + KYC, Validate-VPA activation, Cashfree), set real production secrets, appoint the Grievance Officer, and complete the **lawyer review** (standing blocker).

### 🚀 DEPLOY CHECKLIST (staging)
**Vercel project:** Root Directory = `app` · Framework = Next.js (auto) · Build `next build` (auto) · Node 20+.

**Environment variables to set in Vercel (names from `.env.example`):**
- Core: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` (transaction pooler).
- AI: `LLM_PROVIDER=openai`, `LLM_MODEL=gpt-4o-mini`, `OPENAI_API_KEY` (`ANTHROPIC_API_KEY` only if switching).
- OCR: `OCRSPACE_API_KEY`.
- Link checks: `VIRUSTOTAL_API_KEY`, `GOOGLE_SAFE_BROWSING_KEY`, `URLSCAN_API_KEY` (opt: `ABUSECH_AUTH_KEY`, `PHISHTANK_API_KEY`).
- Payments/India verify: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAYX_LIVE` (leave blank for staging), `CASHFREE_CLIENT_ID`, `CASHFREE_CLIENT_SECRET`.
- Scam DB / DPDP / security: `SCAMDB_HASH_SECRET`, `PII_ENCRYPTION_KEY` (32 bytes hex-64/base64), `CRON_SECRET`, `ADMIN_SECRET`.
- Monitoring (optional): `SENTRY_DSN`.
- App: `APP_BASE_URL` (the Vercel URL), `NODE_ENV=production`.

**Cron:** `app/vercel.json` registers `GET /api/cron/purge` daily 03:00 UTC (Bearer `CRON_SECRET`). For the frequent 60-min PII purge, prefer Supabase **pg_cron** (`docs/dpdp-retention.md`).

**TEST now vs LIVE before public launch:**
- TEST now (fine for staging): `RAZORPAY_KEY_ID/SECRET` (`rzp_test_*`), `NEXT_PUBLIC_RAZORPAY_KEY_ID`, OpenAI/OCR/link keys.
- Must be LIVE before public launch: Razorpay **live KYC-activated** keys + `RAZORPAY_WEBHOOK_SECRET` + dashboard webhook; Razorpay **Validate-VPA** activation; `CASHFREE_*` for GSTIN; `RAZORPAYX_LIVE=true` after RazorpayX KYC (bank penny-drop); rotate `SCAMDB_HASH_SECRET`/`PII_ENCRYPTION_KEY`/`CRON_SECRET`/`ADMIN_SECRET` to strong production values; Supabase **SMTP** for magic-link email; appoint the real **Grievance Officer**; **lawyer review** sign-off.

> ⚠️ Pre-launch manual/founder steps accumulated (NOT blockers for code):
> - Supabase **email/SMTP** for magic-link delivery (8a); Razorpay **Checkout** browser E2E + `RAZORPAY_WEBHOOK_SECRET` + live KYC keys (8a); Razorpay **Validate-VPA** activation + Cashfree keys + `RAZORPAYX_LIVE` (5).
> - Production secrets: `SCAMDB_HASH_SECRET` (7), `PII_ENCRYPTION_KEY`, `CRON_SECRET`, `ADMIN_SECRET` (8b).
> - Appoint a real **Grievance Officer** (placeholder in `lib/consent.ts`); choose one retention scheduler (Vercel Cron hourly needs Pro, OR Supabase pg_cron — see `docs/dpdp-retention.md`).
> - **Lawyer review** of all user-facing legal copy + the privacy notice draft (`docs/privacy-policy-draft.md`).

> Phase-5 live-API follow-up (founder, optional): request Razorpay "Validate VPA" activation; add `CASHFREE_CLIENT_ID/SECRET`; set `RAZORPAYX_LIVE=true` after RazorpayX KYC.
> Phase-7 prod note: set a real `SCAMDB_HASH_SECRET` (the identifier-hash pepper) before production — dev uses an insecure fallback.

## ✅ COMPLETED

- [x] Phase 0: repo structure, CLAUDE.md, BUILD_PLAN.md, ARCHITECTURE.md, verdict rulebook (v1 draft), legal+remediation doc, API/tools registry, .env.example, research imported.
- [x] Phase 1 (code): git initialized; Next.js 16 (App Router, TS, Tailwind, ESLint) scaffolded in `/app`.
- [x] Phase 1 (code): Drizzle ORM + postgres.js + drizzle-kit; schema for all 5 tables (checks, evidence, pii_blobs, scam_reports, audit_logs); migration `0000_thin_warbird.sql` generated + validated.
- [x] Phase 1 (code): shared domain types (`src/lib/types.ts`: Verdict, Evidence w/ polarity, etc.).
- [x] Phase 1 (code): Supabase browser + server (`@supabase/ssr`) clients; `.env` wired from `.env.example` (placeholders).
- [x] Phase 1 (code): `GET /api/health` → `{status:"ok"}`; verified `200` locally; `npm run build` + `tsc --noEmit` clean.
- [x] **Phase 1 COMPLETE:** migrations applied to live Supabase; verified 5 tables (checks, evidence, pii_blobs, scam_reports, audit_logs) + 8 enums (verdict, severity, evidence_polarity, evidence_source, input_type, tier, identifier_type, moderation_state) exist.
- [x] **Phase 2 COMPLETE — Verdict Engine.** `app/src/verdict/{engine.ts,rules.ts}` implements `docs/verdict-rulebook.md`: ordered scoring, all 4 hard overrides, named-party defamation cap, bias-to-caution tiebreak, SAFE-requires-strong-positive (no false Safe). **26 Vitest tests pass** (every rule, override, abstention path, legal invariants). `npm test`.
- [x] **Phase 3 COMPLETE — Input + AI analysis.**
  - Provider-agnostic LLM layer `app/src/lib/llm/` (interface + `openai`/`anthropic` adapters, `getLLMClient()` from env). Running OpenAI; switch to Claude = one env change.
  - OCR `app/src/checkers/ocr.ts` (OCR.space, engine 2).
  - AI `app/src/checkers/ai.ts` — India scam-taxonomy system prompt (from docs/research/) → **structured Evidence JSON only** (validated/normalized; source forced to `ai`); emits canonical override signal keys.
  - Orchestrator `app/src/app/api/check/route.ts`: input → (OCR for screenshots) → AI → Verdict Engine → result.
  - UI `app/src/app/page.tsx`: single input box (text/link/screenshot upload) + verdict/reasons/disclaimers render.
  - **E2E verified** against live APIs: digital-arrest, fake-job/task, UPI-collect-to-receive (text) and a KYC+AnyDesk+OTP **screenshot** (OCR→pipeline) all → HIGH_RISK with sourced reasons; benign msg → COULD_NOT_VERIFY.
- [x] **Phase 4 COMPLETE — Link & domain checks.**
  - `app/src/checkers/link.ts` + pure core `app/src/checkers/link/core.ts`. Six providers run in **parallel** (`Promise.allSettled`): VirusTotal, Google Safe Browsing, URLScan.io (submit+bounded poll), URLhaus (abuse.ch), PhishTank, RDAP domain-age. Each normalized to `Evidence` (source `link`, polarity `risk`).
  - **Graceful degradation** is the contract: missing key / error / timeout → that provider is SKIPPED, never fatal. Orchestrator reports `linkProvidersRun` / `linkProvidersSkipped` and logs which ran.
  - URL extraction from any input (text/screenshot/link), eTLD+1 parsing, brand-lookalike detection (watched Indian + global brands), domain-age (<30d lookalike = `high`; <30d plain = `medium`).
  - Wired into `/api/check`: AI + link run in parallel; combined evidence → Verdict Engine.
  - **24 new unit tests (50 total, all pass)** incl. acceptance criteria through the real engine: VirusTotal-critical → HIGH_RISK; fresh brand-lookalike (single high) → CAUTION.
  - **Live-verified (session 5, keys now added):** known phishing URL `testsafebrowsing.appspot.com/s/phishing.html` → **HIGH_RISK** with sourced reasons — VirusTotal (12/92 malicious → critical) + Google Safe Browsing (social_engineering → critical); providers that ran live: virustotal, google_safe_browsing, urlscan, rdap_domain_age; urlhaus/phishtank skipped gracefully. Fresh brand-lookalike → CAUTION proven by deterministic unit test (RDAP live path confirmed running).
- [x] **Phase 5 COMPLETE — India verification layer (the moat).**
  - `app/src/checkers/identifiers.ts` — deterministic regex extraction of UPI VPA / GSTIN / IFSC / bank account (emails are NOT mistaken for UPI). AI module extended to also return `claimed_entity`.
  - Pure core `app/src/checkers/payment/core.ts` — `normalizeName` (strips legal suffixes/honorifics), `compareNames` (fuzzy, bias-to-caution: needs ≥0.7 to call a match so we never falsely reassure), and evidence normalizers (UPI/bank mismatch = `critical` risk with BOTH names shown; clean match = strong `positive`; GSTIN invalid = `medium`, mismatch = `high`, verified match = `positive`).
  - `app/src/checkers/payment.ts` — Razorpay UPI VPA validation, RazorpayX bank penny-drop (gated on `RAZORPAYX_LIVE`), Cashfree GSTIN. **COST-GATED**: zero paid calls unless `tier==="paid"`; plus a process-level rate limit (20/min). **Graceful degradation**: missing key / error / timeout → provider skipped, never fatal.
  - Wired into `/api/check`: identifier extraction (free) + cost-gated `runPaymentChecks`; combined with AI+link evidence → Verdict Engine. Meta reports `identifiersFound`, `paymentCostGated`, `paymentProvidersRun/Skipped`, `claimedEntity`.
  - **24 new tests (74 total, all pass)** incl. the acceptance criterion through the real engine (UPI registered-name ≠ claimed company → critical mismatch with both names → HIGH_RISK), a mocked-fetch integration test of the network wrapper, and cost-gate tests (free tier makes NO API call).
  - **Live-verified:** free tier → `paymentCostGated:true`, zero providers ran (no paid call); paid tier → UPI validation attempted, Razorpay returned HTTP 400 (Validate-VPA feature not activated on the test account) → skipped gracefully, no crash. `claimedEntity` + UPI identifier extracted both times.

- [x] **Phase 6 COMPLETE — Verdict UI + "What to do now" playbook.**
  - Accessible **verdict badge** (`components/VerdictBadge.tsx`): distinct icon (shield/triangle/octagon/question) + bold text label + framing — never colour alone (WCAG 1.4.1); distinct shapes read in greyscale. `role="status"`.
  - **Result view** (`components/ResultView.tsx`): verdict, reasons each with their source/citation, screenshot-text disclosure, and the standing disclaimers (always the "decision-support / not a law firm" line; SAFE & COULD_NOT_VERIFY also get "no warning sign ≠ safe") — rendered bilingually from i18n so they're always correct.
  - **Response Playbook** (`components/Playbook.tsx`) served from a **maintained content register** (`playbook/register.ts`) — structured bilingual text + official source URL + last-verified date + owner; never model-generated at runtime. Branches on "already paid?": NOT-paid → prevention + Chakshu report; ALREADY-paid → golden-hour banner + 1930 (tappable `tel:`) → NCRP (not an FIR) → notify bank (RBI windows) → RBI CMS 14448 → Zero-FIR (BNSS §173/175). Each step carries source link + last-verified date.
  - **Bilingual EN/HI** toggle (`lib/i18n.ts`); mobile-first (≥44px tap targets, `tel:` links, base-16 inputs); layout metadata/title/viewport fixed.
  - Verified: `tsc` + `eslint` + `next build` clean; homepage SSRs with bilingual toggle; `/api/check` data contract intact. (Note: dynamic AI *reason* text stays in the AI's output language — English now; chrome/labels/disclaimers/playbook are fully bilingual.)

- [x] **Phase 7 COMPLETE — Scam database + user reports.**
  - **Hashing** (`lib/identifier-hash.ts`): normalize + HMAC-SHA256 (peppered `SCAMDB_HASH_SECRET`) for number/UPI/url/domain; reporter refs hashed too. **No raw PII in the scam store** (segregated-storage rule).
  - **Schema:** new `scam_report_events` provenance table (hashed identifier + source + hashed reporter ref + note + ts); `moderation_state` enum → pending/**corroborated**/rejected; `report_source` enum (user / auto_high_risk_check / dispute). Migration `0001_*` generated + **applied to live Supabase**.
  - **Pure core** (`checkers/scamdb/core.ts`): `collectScamIdentifiers` (phone/UPI/domain from text) + corroboration-scaled severity — 1=low, 2=medium, ≥3=high, **corroborated=critical**, disputed=low, rejected/removed=excluded. A single (or many) unverified report(s) on one identifier max out at `high` → CAUTION; only a `corroborated` entry reaches `critical` → HIGH_RISK.
  - **Service** (`checkers/scamdb.ts`): `crossCheck` (emits `scamdb` evidence), `logCheckOutcome` (anonymized audit_logs always; HIGH_RISK auto-sightings as provenance-only — never move a verdict, no feedback loop), `submitReport` (per-reporter dedup, distinct-reporter corroboration, auto-corroborate at 5, 10/hr rate limit), `submitDispute` (takedown → status `disputed`, down-weighted pending review).
  - **Routes:** `POST /api/report` + `POST /api/dispute` (acknowledge only — never expose counts or a public "X is a scammer" claim); cross-check + logging wired into `/api/check`. UI: bilingual `ReportForm` (report + dispute) on the page.
  - **94 tests (20 new)** incl. anti-defamation invariant through the real engine. **Live-verified on Supabase:** 1 report→CAUTION; 5 distinct reporters→corroborated→HIGH_RISK (sourced reason); dispute→CAUTION; same-reporter dedup (`alreadyReported`).

- [x] **Phase 8a COMPLETE — Auth + tiers + payments.**
  - **Auth:** Supabase magic-link / OTP sign-in (`AccountPanel` + browser client); `/auth/callback` handles PKCE code + token-hash; `src/middleware.ts` refreshes the session cookies on each request.
  - **Tiers (server-enforced):** `entitlements` table (monthly pass + deep-check credits). `lib/entitlements.ts` `resolveTier` is pure + unit-tested; `/api/check` now derives tier from the authenticated user — the client `tier` flag was **removed** (can't self-upgrade). Free = AI + link + scam-DB; Paid = unlocks Phase-5 verification. One credit consumed per deep check when on credits (not on a pass).
  - **Payments (Razorpay):** `lib/razorpay.ts` (orders + HMAC signature verify, fail-closed). `/api/payment/order` (auth, server-side amounts), `/api/payment/verify` (signature-verified → grant entitlement, idempotent, ownership-checked), `/api/payment/webhook` (X-Razorpay-Signature verified). `/api/me` for the account UI. Products: deep check ₹49, monthly pass ₹199.
  - **104 tests (10 new):** Razorpay signature verify (valid/tampered/missing-secret, webhook), `resolveTier`/`hasActivePass`. **Live-verified:** Razorpay order created with test keys; `/api/payment/*` → 401 unauthenticated; `/api/check` signed-out → tier free + cost-gated; homepage SSRs the account panel.

- [x] **Phase 8b COMPLETE — DPDP compliance.**
  - **Consent:** itemized, plain-language, bilingual `ConsentBanner` at the point of collection with explicit affirmative action (no pre-tick); itemized purposes in `lib/consent.ts` (versioned); recorded in `user_consents` via `/api/privacy/consent`. Privacy notice page `/privacy` (draft + LAWYER-REVIEW banner) + `docs/privacy-policy-draft.md`.
  - **Segregated storage:** `/api/check` now writes an anonymized `checks` row + the raw input to the EPHEMERAL `pii_blobs` store, **AES-256-GCM encrypted** (`lib/crypto-pii.ts`), TTL 60 min. Anonymized `audit_logs` retained ≥1 year (unchanged).
  - **Retention jobs:** `lib/retention.ts` + `GET/POST /api/cron/purge` (Bearer `CRON_SECRET`, fail-closed) purges expired `pii_blobs` and enforces the 1-year floor on `audit_logs`/`checks`. `app/vercel.json` cron (hourly) + Supabase pg_cron alternative in `docs/dpdp-retention.md`.
  - **Rights:** `/api/privacy/{data,correct,erase}` + `PrivacyControls` UI. **Erasure deletes profile/entitlements + the auth user (email) but PRESERVES the anonymized 1-year logs.**
  - **Grievance:** `grievances` table + `/api/privacy/grievance` intake + `/grievance` page; published Grievance Officer (placeholder) + DPBI escalation.
  - **Breach:** `breach_events` table + `lib/breach.ts` (pure, tested) + `/api/admin/breach` (Bearer `ADMIN_SECRET`) returns filled DPBI + user notifications with `hoursRemaining`; runbook `docs/dpbi-breach-notification-template.md`.
  - Migration `0003` applied to live Supabase. **112 tests (8 new):** PII encryption round-trip/tamper, breach template/window. **Live-verified:** PII stored encrypted (no plaintext), purge deletes expired blobs, 401 on cron/breach/rights without secret/auth, grievance + consent recorded.

- [x] **Phase 9 — HARDENING COMPLETE** (deploy/lawyer-review remain).
  - **Rate limiting** (`lib/rate-limit.ts`, shared fixed-window, in-memory w/ swap-in note for Upstash/KV): `/api/check` 20/min per IP + 60/min per user + **10/min per user on the cost-gated verification (hardest)**; `/api/report` 8/min; `/api/dispute` 6/min; `/api/payment/order` 10/IP + 6/user; `/api/payment/verify` 10/IP + 10/user; `/api/privacy/grievance` 5/10min. 429 + Retry-After.
  - **Abuse** (`lib/abuse.ts`): input size caps (text 10k, url 2k, image ~5MB) → 400/413; Content-Length guard; **honeypot** field on public forms (report/dispute/grievance) silently drops bots; malformed/invalid input rejected.
  - **Error states:** `app/error.tsx` (bilingual error boundary + retry) + `app/not-found.tsx`; API errors are friendly + non-leaky; client forms handle 429/413; existing loading/empty states retained.
  - **Logging + monitoring** (`lib/logger.ts`): structured single-line JSON logs with a **PII redaction** allowlist (never logs raw input/email/identifiers); central `captureError` forwards to **Sentry when `SENTRY_DSN` + `@sentry/nextjs` present** (optional, no-op otherwise — build doesn't depend on it). Routes use `log`/`captureError`.
  - **122 tests (10 new):** rate-limit window/independence/`clientIp`, abuse caps + honeypot. **Live-verified:** 20×200 then 429 on check; report 8 then 429; oversized text → 400; honeypot → silently acknowledged; no raw input in logs.

## 🚧 IN PROGRESS

- [ ] **Phase 9 — Launch prep** (hardening done): Vercel deploy + production secrets + scheduler choice; **lawyer review** (standing blocker).

## ⛔ BLOCKERS / OPEN DEPENDENCIES

- **✅ RESOLVED (2026-06-21): Supabase project created + migrations applied.** Project ref `wtqyhsmoiugwkoplwlhp`, region `ap-south-1`. Note for future sessions: the working `DATABASE_URL` is the **transaction pooler** — host `aws-1-ap-south-1.pooler.supabase.com:6543`, user `postgres.<project-ref>` (NOT bare `postgres`), `prepare:false`. The legacy `db.<ref>.supabase.co` host does **not** resolve on IPv4 (`ENOTFOUND`).
- **✅ RESOLVED (2026-06-21, session 5): Phase-4 link reputation keys added + live-verified.** `VIRUSTOTAL_API_KEY`, `GOOGLE_SAFE_BROWSING_KEY`, `URLSCAN_API_KEY` are set in `app/.env` and confirmed working (known phishing URL → HIGH_RISK live, see Completed). Still optional/unset: `ABUSECH_AUTH_KEY` (URLhaus — free key, keyless now 401) and `PHISHTANK_API_KEY` — both skip gracefully.
- **✅ RESOLVED (2026-06-21, session 6): NPCI UPI-Collect deprecation (28 Feb 2026).** Confirmed by founder: UPI VPA validation/resolution (which returns the registered name) remains available post-deprecation via Razorpay/Cashfree — it is independent of the deprecated P2M Collect flow. VPA-dependent verification built in Phase 5. (Operational note: Razorpay's "Validate VPA" API still needs per-account feature activation — test keys returned HTTP 400 until enabled.)
- **Exact legal figures:** the source .docx lost some specific numbers in text extraction (RBI liability caps, BNS punishment terms). Pull exact values from the original before hard-coding them into the remediation copy.
- **Lawyer consult:** one paid review of verdict wording, disclaimers, data/retention policy, and the remediation module — required before public launch.

## 🧾 DECISIONS LOG (append-only)

- 2026-06-21: Next.js pinned at **16.2.9** (App Router, `src/` dir, Tailwind v4, ESLint). Note: Next 16 has breaking changes vs older docs — consult `app/node_modules/next/dist/docs/` when in doubt.
- 2026-06-21: Drizzle uses the **postgres.js** driver with `prepare: false` (required for Supabase's transaction-mode pooler/pgBouncer). Migrations live in `app/drizzle/`.
- 2026-06-21: `Evidence` gained a **`polarity: risk|positive`** field (beyond the rulebook's `{source,signal,severity,detail,citation}`) so the engine can count risk signals vs positive verification cleanly. Enum vocab is shared between `src/lib/types.ts` and the Drizzle schema.
- 2026-06-21: Schema imports types via **relative path** (not the `@/*` alias) because drizzle-kit's esbuild bundler doesn't resolve tsconfig path aliases.
- 2026-06-21 (Phase 2): **Rulebook interpretation — bias to caution generalized.** A lone `medium` (or lone `low`) risk signal → **CAUTION** (not COULD_NOT_VERIFY). The literal rulebook ordering only names "≥2 medium" and "only low + no verification"; I subsumed the leftover cases under the rulebook's "ambiguity → more cautious" clause so any real risk signal warns the user. COULD_NOT_VERIFY is reserved for *no* risk signals and no strong positive. ⚠️ Flag for the rulebook owner / lawyer review to confirm.
- 2026-06-21 (Phase 2): **`SAFE` requires a *strong* positive signal** (positive evidence of severity high/critical, e.g. UPI name-match), to honor hard rule #2 (never a false Safe). A merely "plausible" positive → COULD_NOT_VERIFY.
- 2026-06-21 (Phase 2): Engine recognizes **canonical override signal keys** (`otp_pin_solicitation`, `remote_access_app_request`, `digital_arrest`, `advance_fee_to_release`) and a `names_real_party` marker — defined in `src/verdict/rules.ts`; checkers must emit these exact keys.
- 2026-06-21 (Phase 3): **AI module is provider-agnostic.** `LLM_PROVIDER` + `LLM_MODEL` + `OPENAI_API_KEY`/`ANTHROPIC_API_KEY` select an adapter at runtime (`src/lib/llm/`). Adapters call vendor HTTP APIs via `fetch` (no SDK dependency). **Currently OpenAI** (`gpt-4o-mini`); switching to Claude later is a one-line env change (`LLM_PROVIDER=anthropic`, `LLM_MODEL=claude-opus-4-8`). The app never imports a vendor SDK directly.
- 2026-06-21 (Phase 3): **AI returns evidence, never a verdict.** The model emits structured `{signal,severity,polarity,detail,citation}` JSON only; the deterministic Verdict Engine decides. Malformed AI output → empty evidence → engine abstains (no crash, no guess).
- 2026-06-21 (Phase 4): **Link checker = pure core + thin network wrappers.** Response→Evidence normalizers (`link/core.ts`) are pure and unit-tested; the `fetch` wrappers (`link.ts`) just call them. Lets us prove acceptance criteria deterministically without live keys.
- 2026-06-21 (Phase 4): **No external dependencies for link checks** — all providers + a minimal public-suffix list + brand-lookalike heuristic are hand-rolled over `fetch`. A full PSL (e.g. `tldts`) and a smarter lookalike (homoglyph/Levenshtein) are Phase-9 hardening items. The current lookalike heuristic assumes a bare `brand.tld` SLD is the legit owner (imperfect; biases toward not over-flagging legit brand domains).
- 2026-06-21 (Phase 4): **URLhaus/abuse.ch now requires a free Auth-Key** (keyless = HTTP 401). Added `ABUSECH_AUTH_KEY` support; skips cleanly when absent. URLScan is async → submit + bounded poll (≤5×3s); if not ready, emits nothing rather than blocking.
- 2026-06-21 (Phase 4): **Checkers run in parallel and independently fault-tolerant.** Orchestrator uses `Promise.allSettled` for AI + link; if one checker fails the other still yields a verdict; only if BOTH fail do we return an error.
- 2026-06-21 (Phase 5): **Identifiers extracted by regex, claimed entity by AI.** Strict formats (UPI/GSTIN/IFSC/account) are deterministic regex (`identifiers.ts`); the semantic "claimed entity" comes from the AI module (new `claimed_entity` field). Account numbers are only used when an IFSC is also present (avoids phone/amount false positives).
- 2026-06-21 (Phase 5): **Name matching biases to caution.** `compareNames` requires similarity ≥ 0.7 to declare a match, because a false "match" would falsely reassure a victim (hard rule #2). Legal suffixes + honorifics (pvt/ltd/llp/corp/m-slash-s/etc.) are stripped before comparison.
- 2026-06-21 (Phase 5): **India verification is hard cost-gated.** `runPaymentChecks` makes ZERO paid API calls unless `tier==="paid"` (plus a 20/min process rate limit) — CLAUDE.md #6. The `tier` flag on `/api/check` is provisional until Phase 8 wires real auth + rate limits.
- 2026-06-21 (Phase 5): **Razorpay "Validate VPA" needs per-account activation** (test keys → HTTP 400 "URL not found" until enabled); **bank penny-drop** needs live KYC-activated RazorpayX (gated behind `RAZORPAYX_LIVE=true`); **GSTIN** via Cashfree. All degrade gracefully when unavailable.
- 2026-06-21 (Phase 6): **Remediation guidance served from a maintained content register** (`playbook/register.ts`), never model-generated at runtime — each step has official URL + last-verified date + owner (per legal-and-remediation §D). **last-verified dates are provisional (2026-06-21) pending the lawyer consult** (see blocker); re-verify on a 90-day cadence.
- 2026-06-21 (Phase 6): **Accessibility — verdict never communicated by colour alone**: icon + distinct shape + text label (WCAG 1.4.1). Mobile-first tap targets ≥44px, `tel:` links for 1930/14448.
- 2026-06-21 (Phase 6): **Bilingual scope** — UI chrome, verdict labels/framings, the fixed rulebook disclaimers, and the entire playbook are EN/HI. Dynamic AI *reason* text remains in the language the model produced (English now); translating dynamic reasons would mean prompting the AI per-locale (future).
- 2026-06-21 (Phase 7): **Scam DB stores HASHED identifiers + hashed reporter refs only** (HMAC-SHA256 with `SCAMDB_HASH_SECRET` pepper) — no raw phone/UPI/URL/IP, satisfying segregated-storage/DPDP. Normalization centralized so equivalent values collide.
- 2026-06-21 (Phase 7): **Verdict-moving risk comes only from human reports + corroboration, never from a single report and never from auto sightings.** Severity ladder caps a lone identifier at `high` (→ CAUTION); only `corroborated` (≥5 distinct human reporters, or admin) reaches `critical` (→ HIGH_RISK). Defends against brigading + defamation; a single unverified report can never flip HIGH_RISK (unit-tested via the real engine).
- 2026-06-21 (Phase 7): **Auto sightings from HIGH_RISK checks are provenance-only** (logged to `scam_report_events`, never to the `scam_reports` rollup) so the system can't bootstrap its own HIGH_RISK verdicts (no feedback loop). Every check also writes an anonymized `audit_logs` row (retained ≥1yr).
- 2026-06-21 (Phase 7): **No public shaming wall.** `/api/report` + `/api/dispute` acknowledge only — never return counts/state or expose a "named party is a scammer" claim. Reports feed the private engine; dispute = takedown path (status `disputed`, down-weighted) per IT Act §79.
- 2026-06-22 (Phase 8a): **Tier is server-derived, never client-supplied.** Removed the `tier` body flag from `/api/check`; tier comes from the authenticated user's `entitlements` row (`resolveTier`). Cost-gated Phase-5 verification runs only for verified paid users (CLAUDE.md #6).
- 2026-06-22 (Phase 8a): **Entitlement granted only after server-side payment verification.** Razorpay Checkout signature (`order|payment` HMAC) is verified in `/api/payment/verify` (ownership-checked, idempotent) and via a signature-verified webhook; never on the client's word. Both fail closed without the secret.
- 2026-06-22 (Phase 8a): **Auth = Supabase magic link** (passwordless). Session refreshed in `src/middleware.ts`. NOTE: magic-link email delivery depends on Supabase SMTP config (manual/founder step); Razorpay Checkout E2E needs a browser. Server pieces (order create, signature verify, grant, 401 enforcement) are built + verified.
- 2026-06-22 (Phase 8b): **Segregated storage actually implemented.** `/api/check` creates an anonymized `checks` row (no PII) + writes raw input to the encrypted ephemeral `pii_blobs` (AES-256-GCM, 60-min TTL). Retention job purges expired PII + enforces the ≥1-year floor on anonymized logs. Two stores, never mixed.
- 2026-06-22 (Phase 8b): **Erasure preserves the mandated logs.** `/api/privacy/erase` deletes profile + entitlements + the Supabase auth user (email), but NEVER `audit_logs` (anonymized, retained ≥1yr by DPDP). Payments kept as financial records, de-linked.
- 2026-06-22 (Phase 8b): **Remediation/legal/privacy copy is human-maintained, not model-generated**, and the privacy notice + grievance-officer appointment are flagged for lawyer review. Grievance Officer + DPBI escalation published; 72-hr breach capability built (not just a doc).
- 2026-06-22 (Phase 9): **Rate limiting is in-memory per-process** (`lib/rate-limit.ts`) — correct for a single instance / warm Vercel function pool; for multi-instance prod, swap the store for Upstash Redis / Vercel KV (same interface). Verification (paid) calls are throttled hardest.
- 2026-06-22 (Phase 9): **Logs never contain raw PII.** `lib/logger.ts` redacts an allowlist of PII keys and only logs metadata/verdicts/hashes. **Sentry is optional + env-gated** via a dynamic import so the build never depends on it (enable: `npm i @sentry/nextjs` + set `SENTRY_DSN`).
- 2026-06-22 (Phase 9): **Bot protection = honeypot + rate limits** (no CAPTCHA/third-party). Public forms carry a hidden `website` field; a filled value is treated as a bot and silently dropped.
- 2026-06-22 (fix): **Link checkers emit POSITIVE evidence for clean, established domains.** `cleanDomainPositiveEvidence` (in `link/core.ts`) emits a `high` positive when: zero risk signals + an affirmative clean source (Safe Browsing no-match or a clean VirusTotal report) + domain age > 365 days. Lets a reputable URL reach SAFE per the rulebook. Still conservative: absence of flags alone (e.g. unknown age) never qualifies → COULD_NOT_VERIFY, never a false SAFE.
- 2026-06-22 (fix): **The AI module must NOT assess links/URLs/domains** (BUG 2). URL risk comes only from the dedicated link checkers. Enforced by (a) prompt instruction + removing `suspicious_link`/`lookalike_or_misspelled_brand` from the AI signal list, and (b) a hard filter `isUnsupportedAiSignal` that drops any AI signal matching url/link/phish/lookalike/domain/website.
- 2024: Verification layer (UPI/bank name-match) **pulled into v1** (was v1.1) — it's the moat, shouldn't wait.
- 2024: DPDP handled via **segregated storage** — ephemeral PII store + 1-year anonymized log store.
- 2024: Verdict taxonomy fixed at **Safe / Caution / High Risk / Could Not Verify** (never "scam" about named parties).
- 2024: Stack locked — Next.js + Supabase + Drizzle + Claude API; Razorpay/Cashfree for verification.

## 📌 SESSION LOG (newest first — one line each)

- Session 13 (2026-06-22): Verdict-engine correctness fixes — BUG 1: link checkers emit positive evidence for clean established domains (reputable URLs now SAFE, not COULD_NOT_VERIFY); BUG 2: AI no longer emits link/URL risk (prompt + hard filter). 8 new tests (130 total). Live-verified apple/google → SAFE, phishing → HIGH_RISK, plain text → COULD_NOT_VERIFY. Investigation confirmed all link providers ran for apple.com but emitted nothing on clean/old domains (root cause). UI untouched.
- Session 12 (2026-06-22): Staging deploy prep — verified no secrets tracked (only .env.example; app/.env gitignored), set retention cron to plan-safe daily, pushed all commits to private GitHub remote (Theflexproject/scamcheck-india, branch main). Produced deploy checklist (env var names, cron, TEST-vs-LIVE). Next: founder connects Vercel (Root Directory = app) for staging deploy.
- Session 11 (2026-06-22): Built Phase 9 hardening — shared rate limiter (per-IP + per-user; verification hardest) across check/report/dispute/payment/grievance; input size caps + honeypot bot protection; error.tsx/not-found.tsx + friendlier errors; structured PII-free logger + Sentry-ready captureError. 10 new tests (122 total). Live-verified 429s, 400/413 size rejects, honeypot drop, no PII in logs. Deploy + lawyer review remain. Next: Phase 9 launch prep (deploy).
- Session 10 (2026-06-22): Built Phase 8b (DPDP) — bilingual consent banner + privacy/grievance pages, encrypted ephemeral pii_blobs (60-min TTL) wired into /api/check, retention purge cron (≥1yr log floor), data-principal rights (access/correct/erase) + UI, grievance intake, 72-hr breach capability + DPBI/user templates. Migration 0003 applied. 8 new tests (112 total). Live-verified encryption (no plaintext), purge, and auth/secret gating. Phase 8 fully complete. Next: Phase 9 hardening & launch.
- Session 9 (2026-06-22): Built Phase 8a — Supabase magic-link auth + middleware, free/paid tiers enforced server-side (entitlements table; client tier flag removed), Razorpay orders + signature-verified payments + webhook + /api/me. 10 new tests (104 total). Live-verified order creation (test keys), 401 enforcement, signed-out tier=free/cost-gated. Phase 8b (DPDP) remains. Next: Phase 8b.
- Session 8 (2026-06-21): Built Phase 7 — scam DB cross-check + report/dispute flows (hashed identifiers, corroboration-scaled severity, provenance, dedup, rate-limit, takedown). New provenance table + moderation enum migrated to live Supabase. 20 new tests (94 total). Live-verified escalation (1→CAUTION, 5→HIGH_RISK), dispute down-weighting, dedup. Next: Phase 8 compliance & accounts.
- Session 7 (2026-06-21): Built Phase 6 — accessible bilingual (EN/HI) result UI (icon+text verdict badge, reasons w/ citations, bilingual disclaimers) + "what to do now" playbook from a maintained content register (pre-loss vs golden-hour branch; 1930/NCRP/bank/RBI CMS/Zero-FIR, each with source + last-verified date). tsc+eslint+build clean; SSR + API contract verified. Next: Phase 7 scam DB + reports.
- Session 6 (2026-06-21): Built Phase 5 India verification (the moat) — identifier extraction + UPI/bank/GSTIN verifiers via Razorpay/Cashfree, cost-gated to paid tier, graceful degradation. 24 new tests (74 total). Live-verified cost-gating (free → no API call) + graceful skip (paid → Razorpay VPA feature not activated). NPCI blocker resolved. Next: Phase 6 UI + playbook.
- Session 5 (2026-06-21): Founder added link reputation keys. Live-verified Phase-4 acceptance: known phishing URL → HIGH_RISK with VirusTotal + Safe Browsing critical reasons (4 providers ran live, urlhaus/phishtank skipped gracefully). Keys blocker resolved. Phase 5 still next.
- Session 4 (2026-06-21): Built Phase 4 link/domain checker (6 providers, parallel, graceful degradation) + wired into orchestrator. 24 new unit tests (50 total pass). Live-verified URL extraction, parallel exec, graceful skips, RDAP. Build/tsc/eslint clean. Reputation providers need keys (blocker). Next: Phase 5 India verification.
- Session 3 (2026-06-21): Built Phase 2 (Verdict Engine, 26 passing tests) + Phase 3 (provider-agnostic AI [OpenAI now], OCR.space, /api/check orchestrator, input UI). E2E-tested text + screenshot scams → correct HIGH_RISK + sourced reasons; benign → COULD_NOT_VERIFY. tsc + eslint clean. Next: Phase 4 link/domain checks.
- Session 2 (2026-06-21): Closed Phase 1 — fixed DATABASE_URL to the transaction pooler (host/user were wrong), applied migrations to live Supabase, verified 5 tables + 8 enums. Confirmed Phase 2 (Verdict Engine) NOT yet started. Next: build Phase 2.
- Session 1 (2026-06-21): Phase 1 built — Next.js 16 app in `/app`, Drizzle schema+migration (5 tables), Supabase clients, `/api/health` (verified 200), build+typecheck clean. Paused on founder creating Supabase project to apply migrations. Next: apply migrations → Phase 2 Verdict Engine.
- Session 0: Scaffold + control system created. Next: Phase 1 foundations.
