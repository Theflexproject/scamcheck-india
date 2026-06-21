# PROGRESS.md — Live build state (READ FIRST, UPDATE LAST)

> This is the single source of truth for "where are we." Claude Code reads this at the
> start of every session and updates it before stopping. If you only read one file to
> resume, read this one.

---

## 🎯 CURRENT STATUS

- **Project:** ScamCheck India
- **Current phase:** ✅ Phases 1–4 all **COMPLETE** (Phase 4 logic done + tested; live reputation providers await API keys — see blocker). ▶️ Next: Phase 5 — India verification layer (the moat).
- **Overall progress:** text/screenshot/link → AI + link/domain evidence → Verdict Engine → result pipeline works E2E. 50 passing tests. Link checker runs 6 providers in parallel with graceful degradation.
- **Last updated:** 2026-06-21 (session 5) — Founder added link reputation keys; **live-verified** Phase-4 acceptance: known phishing URL → HIGH_RISK with VirusTotal + Safe Browsing critical reasons (4 providers ran live). Keys blocker resolved. Next: Phase 5.

## ▶️ NEXT ACTION (start here)

**Begin Phase 5 — India verification layer (the moat)** (see BUILD_PLAN.md). Build `app/src/checkers/payment.ts`:
1. UPI VPA name-match + bank registered-name match + GSTIN (via Razorpay/Cashfree).
2. **COST-GATE behind paid tier / rate limits** (CLAUDE.md #6) — never on the unbounded free path.
3. **Resolve the NPCI VPA-validation dependency FIRST** (see blockers) before building VPA flows.
4. Normalize into `Evidence` (source `payment`): registered-name ≠ claimed entity = `critical`; verified match = strong `positive`.
**Done when:** a UPI ID whose registered name ≠ claimed company name is flagged HIGH_RISK with the mismatch shown.

> Phase-4 link reputation keys are now added and live-verified (VirusTotal + Safe Browsing + URLScan). URLhaus/PhishTank remain optional.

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

## 🚧 IN PROGRESS

- (nothing — Phases 1–4 complete; Phase 5 not yet started)

## ⛔ BLOCKERS / OPEN DEPENDENCIES

- **✅ RESOLVED (2026-06-21): Supabase project created + migrations applied.** Project ref `wtqyhsmoiugwkoplwlhp`, region `ap-south-1`. Note for future sessions: the working `DATABASE_URL` is the **transaction pooler** — host `aws-1-ap-south-1.pooler.supabase.com:6543`, user `postgres.<project-ref>` (NOT bare `postgres`), `prepare:false`. The legacy `db.<ref>.supabase.co` host does **not** resolve on IPv4 (`ENOTFOUND`).
- **✅ RESOLVED (2026-06-21, session 5): Phase-4 link reputation keys added + live-verified.** `VIRUSTOTAL_API_KEY`, `GOOGLE_SAFE_BROWSING_KEY`, `URLSCAN_API_KEY` are set in `app/.env` and confirmed working (known phishing URL → HIGH_RISK live, see Completed). Still optional/unset: `ABUSECH_AUTH_KEY` (URLhaus — free key, keyless now 401) and `PHISHTANK_API_KEY` — both skip gracefully.
- **NPCI UPI-Collect deprecation (28 Feb 2026):** confirm UPI VPA *validation-for-verification* is still available via Razorpay/Cashfree before building VPA-dependent flows. (Owner: founder. Status: open.)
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
- 2024: Verification layer (UPI/bank name-match) **pulled into v1** (was v1.1) — it's the moat, shouldn't wait.
- 2024: DPDP handled via **segregated storage** — ephemeral PII store + 1-year anonymized log store.
- 2024: Verdict taxonomy fixed at **Safe / Caution / High Risk / Could Not Verify** (never "scam" about named parties).
- 2024: Stack locked — Next.js + Supabase + Drizzle + Claude API; Razorpay/Cashfree for verification.

## 📌 SESSION LOG (newest first — one line each)

- Session 5 (2026-06-21): Founder added link reputation keys. Live-verified Phase-4 acceptance: known phishing URL → HIGH_RISK with VirusTotal + Safe Browsing critical reasons (4 providers ran live, urlhaus/phishtank skipped gracefully). Keys blocker resolved. Phase 5 still next.
- Session 4 (2026-06-21): Built Phase 4 link/domain checker (6 providers, parallel, graceful degradation) + wired into orchestrator. 24 new unit tests (50 total pass). Live-verified URL extraction, parallel exec, graceful skips, RDAP. Build/tsc/eslint clean. Reputation providers need keys (blocker). Next: Phase 5 India verification.
- Session 3 (2026-06-21): Built Phase 2 (Verdict Engine, 26 passing tests) + Phase 3 (provider-agnostic AI [OpenAI now], OCR.space, /api/check orchestrator, input UI). E2E-tested text + screenshot scams → correct HIGH_RISK + sourced reasons; benign → COULD_NOT_VERIFY. tsc + eslint clean. Next: Phase 4 link/domain checks.
- Session 2 (2026-06-21): Closed Phase 1 — fixed DATABASE_URL to the transaction pooler (host/user were wrong), applied migrations to live Supabase, verified 5 tables + 8 enums. Confirmed Phase 2 (Verdict Engine) NOT yet started. Next: build Phase 2.
- Session 1 (2026-06-21): Phase 1 built — Next.js 16 app in `/app`, Drizzle schema+migration (5 tables), Supabase clients, `/api/health` (verified 200), build+typecheck clean. Paused on founder creating Supabase project to apply migrations. Next: apply migrations → Phase 2 Verdict Engine.
- Session 0: Scaffold + control system created. Next: Phase 1 foundations.
