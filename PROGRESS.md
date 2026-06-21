# PROGRESS.md — Live build state (READ FIRST, UPDATE LAST)

> This is the single source of truth for "where are we." Claude Code reads this at the
> start of every session and updates it before stopping. If you only read one file to
> resume, read this one.

---

## 🎯 CURRENT STATUS

- **Project:** ScamCheck India
- **Current phase:** ✅ Phase 1 — Foundations **COMPLETE**. ▶️ Phase 2 — The Verdict Engine: **NOT STARTED**.
- **Overall progress:** App scaffolded and running locally; DB schema migrated to live Supabase (5 tables + 8 enums verified); Supabase clients + health route in place. Verdict Engine not yet written.
- **Last updated:** 2026-06-21 (session 2) — Fixed DATABASE_URL (pooler host/user), applied migrations to Supabase, verified all 5 tables + 8 enums. Phase 1 closed. Phase 2 not begun.

## ▶️ NEXT ACTION (start here)

**Begin Phase 2 — The Verdict Engine** (nothing built yet — no `app/src/verdict/`, no tests, no test runner):
1. Add a test runner (Vitest) to `/app`.
2. Implement the evidence model + Verdict Engine in `app/src/verdict/` (`engine.ts`, `rules.ts`) per `docs/verdict-rulebook.md`.
3. Pure function `Evidence[] -> { verdict, reasons }`, deterministic + abstention-aware, with the hard overrides.
4. Unit tests for every ordered rule, every hard override, every abstention path, and the
   "no categorical 'scam' about a named party" guarantee.
**Done when:** given mock evidence, the engine returns correct verdicts + reasons, with tests passing.

## ✅ COMPLETED

- [x] Phase 0: repo structure, CLAUDE.md, BUILD_PLAN.md, ARCHITECTURE.md, verdict rulebook (v1 draft), legal+remediation doc, API/tools registry, .env.example, research imported.
- [x] Phase 1 (code): git initialized; Next.js 16 (App Router, TS, Tailwind, ESLint) scaffolded in `/app`.
- [x] Phase 1 (code): Drizzle ORM + postgres.js + drizzle-kit; schema for all 5 tables (checks, evidence, pii_blobs, scam_reports, audit_logs); migration `0000_thin_warbird.sql` generated + validated.
- [x] Phase 1 (code): shared domain types (`src/lib/types.ts`: Verdict, Evidence w/ polarity, etc.).
- [x] Phase 1 (code): Supabase browser + server (`@supabase/ssr`) clients; `.env` wired from `.env.example` (placeholders).
- [x] Phase 1 (code): `GET /api/health` → `{status:"ok"}`; verified `200` locally; `npm run build` + `tsc --noEmit` clean.
- [x] **Phase 1 COMPLETE:** migrations applied to live Supabase; verified 5 tables (checks, evidence, pii_blobs, scam_reports, audit_logs) + 8 enums (verdict, severity, evidence_polarity, evidence_source, input_type, tier, identifier_type, moderation_state) exist.

## 🚧 IN PROGRESS

- (nothing — Phase 1 done, Phase 2 not yet started)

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
- 2024: Verification layer (UPI/bank name-match) **pulled into v1** (was v1.1) — it's the moat, shouldn't wait.
- 2024: DPDP handled via **segregated storage** — ephemeral PII store + 1-year anonymized log store.
- 2024: Verdict taxonomy fixed at **Safe / Caution / High Risk / Could Not Verify** (never "scam" about named parties).
- 2024: Stack locked — Next.js + Supabase + Drizzle + Claude API; Razorpay/Cashfree for verification.

## 📌 SESSION LOG (newest first — one line each)

- Session 2 (2026-06-21): Closed Phase 1 — fixed DATABASE_URL to the transaction pooler (host/user were wrong), applied migrations to live Supabase, verified 5 tables + 8 enums. Confirmed Phase 2 (Verdict Engine) NOT yet started. Next: build Phase 2.
- Session 1 (2026-06-21): Phase 1 built — Next.js 16 app in `/app`, Drizzle schema+migration (5 tables), Supabase clients, `/api/health` (verified 200), build+typecheck clean. Paused on founder creating Supabase project to apply migrations. Next: apply migrations → Phase 2 Verdict Engine.
- Session 0: Scaffold + control system created. Next: Phase 1 foundations.
