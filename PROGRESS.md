# PROGRESS.md — Live build state (READ FIRST, UPDATE LAST)

> This is the single source of truth for "where are we." Claude Code reads this at the
> start of every session and updates it before stopping. If you only read one file to
> resume, read this one.

---

## 🎯 CURRENT STATUS

- **Project:** ScamCheck India
- **Current phase:** Phase 1 — Foundations (code-complete; one pause point: needs a real Supabase project to *apply* migrations)
- **Overall progress:** App scaffolded and running locally; DB schema + migration generated and validated; Supabase clients + health route in place.
- **Last updated:** 2026-06-21 — Phase 1 built (Next.js 16 + Drizzle schema + Supabase wiring + /api/health). Blocked only on real Supabase creds to run migrations.

## ▶️ NEXT ACTION (start here)

**⏸️ FOUNDER ACTION REQUIRED before Phase 1 can be marked fully done:** create the Supabase
project so we can apply migrations. See "BLOCKERS" for the exact steps. Once creds are in
`app/.env`, run `npm run db:migrate` (or `db:push`) from `/app` and confirm the 5 tables exist.

**Then begin Phase 2 — The Verdict Engine:**
1. Implement the evidence model + Verdict Engine in `app/src/verdict/` per `docs/verdict-rulebook.md`.
2. Pure function `Evidence[] -> { verdict, reasons }`, deterministic + abstention-aware, with the hard overrides.
3. Unit tests (Vitest) for every ordered rule, every hard override, every abstention path, and the
   "no categorical 'scam' about a named party" guarantee.

## ✅ COMPLETED

- [x] Phase 0: repo structure, CLAUDE.md, BUILD_PLAN.md, ARCHITECTURE.md, verdict rulebook (v1 draft), legal+remediation doc, API/tools registry, .env.example, research imported.
- [x] Phase 1 (code): git initialized; Next.js 16 (App Router, TS, Tailwind, ESLint) scaffolded in `/app`.
- [x] Phase 1 (code): Drizzle ORM + postgres.js + drizzle-kit; schema for all 5 tables (checks, evidence, pii_blobs, scam_reports, audit_logs); migration `0000_thin_warbird.sql` generated + validated.
- [x] Phase 1 (code): shared domain types (`src/lib/types.ts`: Verdict, Evidence w/ polarity, etc.).
- [x] Phase 1 (code): Supabase browser + server (`@supabase/ssr`) clients; `.env` wired from `.env.example` (placeholders).
- [x] Phase 1 (code): `GET /api/health` → `{status:"ok"}`; verified `200` locally; `npm run build` + `tsc --noEmit` clean.

## 🚧 IN PROGRESS

- [ ] Phase 1 (final step): **apply** migrations to a real Supabase DB → then mark Phase 1 fully complete and start Phase 2. (Blocked on founder creating the Supabase project — see below.)

## ⛔ BLOCKERS / OPEN DEPENDENCIES

- **🔴 Supabase project not yet created (blocks applying DB migrations).** Founder to do:
  1. Create a project at https://supabase.com (region: Mumbai `ap-south-1` for India latency).
  2. From **Settings → API**: copy Project URL → `NEXT_PUBLIC_SUPABASE_URL`; `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`; `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`.
  3. From **Settings → Database → Connection string → "Transaction" pooler (port 6543)**: copy into `DATABASE_URL` in `app/.env` (replace the password).
  4. Tell me when done — I'll run `npm run db:migrate` and confirm the 5 tables + enums exist. (Code already works; only the live connection is missing.)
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

- Session 1 (2026-06-21): Phase 1 built — Next.js 16 app in `/app`, Drizzle schema+migration (5 tables), Supabase clients, `/api/health` (verified 200), build+typecheck clean. Paused on founder creating Supabase project to apply migrations. Next: apply migrations → Phase 2 Verdict Engine.
- Session 0: Scaffold + control system created. Next: Phase 1 foundations.
