# CLAUDE.md — Read this FIRST, every session

You are the lead engineer on **ScamCheck India**. This file is your standing brief.
It does not change often. The *live state* of the build lives in **PROGRESS.md** — read that second.

---

## ⛑️ SESSION PROTOCOL (do this every single session — non-negotiable)

1. **Read `PROGRESS.md` in full** before writing any code. It tells you the current phase, what's done, and the exact next action.
2. **Read the relevant phase** in `BUILD_PLAN.md`.
3. Work in **small, committed increments**. Commit after each working unit (git).
4. **When context starts getting long, OR before you stop**, do this in order:
   a. Update `PROGRESS.md`: tick completed items, write the new **Next Action**, log any blockers/decisions.
   b. Commit everything.
   c. Then end.
5. **Never start a new phase** without first marking the previous phase complete in `PROGRESS.md`.

> This protocol is the reason we never lose our place. If the token limit hits mid-task,
> the next session reads `PROGRESS.md` and resumes from the exact same point. Treat
> updating `PROGRESS.md` as part of the task, not an afterthought.

---

## What we are building (one paragraph)

ScamCheck India is a **web-first "Is this legit?" checker for India**. A user pastes a suspicious
message, screenshot, link, phone number, UPI ID, or job/offer. We return a **risk verdict**
(Safe / Caution / High Risk / Could Not Verify), the **reasons**, and a sourced **"what to do now"**
playbook — including the exact post-fraud reporting pipeline (1930, NCRP, RBI, Chakshu). The product
exists to **interrupt irreversible action before money moves**, because in India post-fraud recovery
is ~6%.

## The moat (why this wins)

Not the AI verdict alone. It is the combination of:
1. **India-native scam-pattern detection** (digital arrest, task scams, predatory loan, UPI/QR, KYC, etc.)
2. **Real fact-verification** of Indian identifiers (UPI VPA name-match, bank registered-name match, GSTIN) — *this ships in v1, not deferred.*
3. **A compounding scam database** built from every anonymized check + user report.

## Tech stack (do not substitute without logging a decision in PROGRESS.md)

- **Framework:** Next.js (App Router, TypeScript)
- **DB / Auth / Storage:** Supabase (Postgres + Auth + Storage)
- **ORM:** Drizzle
- **AI:** Anthropic Claude API (analysis + explanations)
- **OCR:** OCR.space (primary) / Google Cloud Vision (fallback)
- **Link/domain checks:** Google Safe Browsing, VirusTotal, URLScan.io, PhishTank, URLhaus (abuse.ch), WHOIS/domain-age
- **India verification:** Razorpay + Cashfree (UPI VPA, bank account name-match, GSTIN, PAN, IFSC)
- **Payments:** Razorpay
- **Hosting:** Vercel
- Full registry with keys, tiers, and status: `docs/api-and-tools-registry.md`

## Architecture rules

- Each checker (link, payment, AI, scam-DB) is an **isolated module** behind a single **orchestrator**.
- The **Verdict Engine** is the only place that converts evidence → verdict, and it follows `docs/verdict-rulebook.md` exactly.
- See `ARCHITECTURE.md` for the full design and data model.

## 🔴 HARD RULES (legal + safety — never violate these in code or copy)

1. **Never label a named real business/person "a scam" as fact.** Only: Safe / Caution / High Risk / Could Not Verify, always with reasons. (Defamation exposure — confirm exact BNS section with lawyer; it is likely BNS §356, not the old IPC §500.)
2. **Never output a false "Safe."** When evidence is insufficient → **"Could Not Verify"**, and always show "absence of a flag is not a guarantee of safety."
3. **Bias to caution.** A false "suspicious" annoys; a false "safe" can cost someone their savings.
4. **Guidance points to official sources** (1930 / cybercrime.gov.in / RBI CMS / Sanchar Saathi), never improvised legal advice. The app is decision-support, not a lawyer.
5. **DPDP data rule (segregated storage):** purge raw PII/screenshots quickly, BUT retain anonymized system logs for **1 year minimum** (DPDP mandate), even after user erasure. Two separate stores. 72-hour breach-reporting capability. Itemized consent + privacy notice. Grievance-officer contact published.
6. **Cost gating:** expensive verification API calls (payment/identity) sit behind the paid tier or rate limits — never run them unbounded on the free path.

## Where things live

- `PROGRESS.md` — live build state (read every session)
- `BUILD_PLAN.md` — the phased roadmap
- `ARCHITECTURE.md` — system design + data model
- `docs/verdict-rulebook.md` — the verdict logic (the Verdict Engine implements this)
- `docs/legal-and-remediation.md` — sourced legal framework + the "what to do now" pipeline
- `docs/api-and-tools-registry.md` — every API/lib/tool, purpose, tier, key var, status
- `docs/product-description.md` — the product spec
- `docs/research/` — the two source research reports (ground truth; cite these)
- `.env.example` — every environment variable, structured
