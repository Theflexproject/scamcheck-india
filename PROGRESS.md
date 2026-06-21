# PROGRESS.md — Live build state (READ FIRST, UPDATE LAST)

> This is the single source of truth for "where are we." Claude Code reads this at the
> start of every session and updates it before stopping. If you only read one file to
> resume, read this one.

---

## 🎯 CURRENT STATUS

- **Project:** ScamCheck India
- **Current phase:** ✅ Phase 1, ✅ Phase 2, ✅ Phase 3 all **COMPLETE**. ▶️ Next: Phase 4 — Link & domain checks (NOT STARTED).
- **Overall progress:** Full text/screenshot → AI evidence → Verdict Engine → result pipeline works end-to-end against live OpenAI + OCR.space. Verdict Engine has 26 passing tests. UI input box + result page live.
- **Last updated:** 2026-06-21 (session 3) — Built Phase 2 (Verdict Engine + 26 tests) and Phase 3 (provider-agnostic AI, OCR, /api/check orchestrator, UI). E2E-tested digital-arrest/fake-job/UPI (text) + a KYC/AnyDesk screenshot → all HIGH_RISK with sourced reasons; benign msg → COULD_NOT_VERIFY (no false Safe).

## ▶️ NEXT ACTION (start here)

**Begin Phase 4 — Link & domain checks** (see BUILD_PLAN.md). Build `app/src/checkers/link.ts`:
1. Google Safe Browsing + VirusTotal + URLScan.io + PhishTank + URLhaus + WHOIS/domain-age, run in parallel.
2. Normalize each into `Evidence[]` (source `link`; Safe Browsing/active-phish hit = `critical`; domain <30d impersonating a brand = `high`/`caution`).
3. Wire link evidence into the orchestrator (`/api/check`) alongside AI evidence before `decideVerdict`.
4. API keys needed (founder): GOOGLE_SAFE_BROWSING_KEY, VIRUSTOTAL_API_KEY, URLSCAN_API_KEY (PhishTank/WHOIS optional). Pause for these when you reach them.
**Done when:** a known phishing URL → HIGH_RISK with sourced reasons; a fresh-domain brand-lookalike → CAUTION.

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

## 🚧 IN PROGRESS

- (nothing — Phases 1–3 complete; Phase 4 not yet started)

## ⛔ BLOCKERS / OPEN DEPENDENCIES

- **✅ RESOLVED (2026-06-21): Supabase project created + migrations applied.** Project ref `wtqyhsmoiugwkoplwlhp`, region `ap-south-1`. Note for future sessions: the working `DATABASE_URL` is the **transaction pooler** — host `aws-1-ap-south-1.pooler.supabase.com:6543`, user `postgres.<project-ref>` (NOT bare `postgres`), `prepare:false`. The legacy `db.<ref>.supabase.co` host does **not** resolve on IPv4 (`ENOTFOUND`).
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
- 2024: Verification layer (UPI/bank name-match) **pulled into v1** (was v1.1) — it's the moat, shouldn't wait.
- 2024: DPDP handled via **segregated storage** — ephemeral PII store + 1-year anonymized log store.
- 2024: Verdict taxonomy fixed at **Safe / Caution / High Risk / Could Not Verify** (never "scam" about named parties).
- 2024: Stack locked — Next.js + Supabase + Drizzle + Claude API; Razorpay/Cashfree for verification.

## 📌 SESSION LOG (newest first — one line each)

- Session 3 (2026-06-21): Built Phase 2 (Verdict Engine, 26 passing tests) + Phase 3 (provider-agnostic AI [OpenAI now], OCR.space, /api/check orchestrator, input UI). E2E-tested text + screenshot scams → correct HIGH_RISK + sourced reasons; benign → COULD_NOT_VERIFY. tsc + eslint clean. Next: Phase 4 link/domain checks.
- Session 2 (2026-06-21): Closed Phase 1 — fixed DATABASE_URL to the transaction pooler (host/user were wrong), applied migrations to live Supabase, verified 5 tables + 8 enums. Confirmed Phase 2 (Verdict Engine) NOT yet started. Next: build Phase 2.
- Session 1 (2026-06-21): Phase 1 built — Next.js 16 app in `/app`, Drizzle schema+migration (5 tables), Supabase clients, `/api/health` (verified 200), build+typecheck clean. Paused on founder creating Supabase project to apply migrations. Next: apply migrations → Phase 2 Verdict Engine.
- Session 0: Scaffold + control system created. Next: Phase 1 foundations.
