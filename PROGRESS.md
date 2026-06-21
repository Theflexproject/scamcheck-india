# PROGRESS.md — Live build state (READ FIRST, UPDATE LAST)

> This is the single source of truth for "where are we." Claude Code reads this at the
> start of every session and updates it before stopping. If you only read one file to
> resume, read this one.

---

## 🎯 CURRENT STATUS

- **Project:** ScamCheck India
- **Current phase:** Phase 0 — Project setup & control system
- **Overall progress:** Scaffold + control docs created. No app code written yet.
- **Last updated:** (set this each session — date + one line)

## ▶️ NEXT ACTION (start here)

**Begin Phase 1 — Foundations.** Specifically:
1. Initialize the Next.js + TypeScript app inside `/app` (App Router).
2. Set up Supabase project, add Drizzle, create the initial DB schema (see ARCHITECTURE.md → Data Model).
3. Wire `.env` from `.env.example` (keys can be placeholders until each API is needed).
4. Commit. Then update this file and move to Phase 2.

## ✅ COMPLETED

- [x] Phase 0: repo structure, CLAUDE.md, BUILD_PLAN.md, ARCHITECTURE.md, verdict rulebook (v1 draft), legal+remediation doc, API/tools registry, .env.example, research imported.

## 🚧 IN PROGRESS

- (nothing yet)

## ⛔ BLOCKERS / OPEN DEPENDENCIES

- **NPCI UPI-Collect deprecation (28 Feb 2026):** confirm UPI VPA *validation-for-verification* is still available via Razorpay/Cashfree before building VPA-dependent flows. (Owner: founder. Status: open.)
- **Exact legal figures:** the source .docx lost some specific numbers in text extraction (RBI liability caps, BNS punishment terms). Pull exact values from the original before hard-coding them into the remediation copy.
- **Lawyer consult:** one paid review of verdict wording, disclaimers, data/retention policy, and the remediation module — required before public launch.

## 🧾 DECISIONS LOG (append-only)

- 2024: Verification layer (UPI/bank name-match) **pulled into v1** (was v1.1) — it's the moat, shouldn't wait.
- 2024: DPDP handled via **segregated storage** — ephemeral PII store + 1-year anonymized log store.
- 2024: Verdict taxonomy fixed at **Safe / Caution / High Risk / Could Not Verify** (never "scam" about named parties).
- 2024: Stack locked — Next.js + Supabase + Drizzle + Claude API; Razorpay/Cashfree for verification.

## 📌 SESSION LOG (newest first — one line each)

- Session 0: Scaffold + control system created. Next: Phase 1 foundations.
