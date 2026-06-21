# ARCHITECTURE.md — System design

## High-level shape

```
                         ┌──────────────────────────┐
   User input ─────────▶ │      Check Engine        │  (single Next.js API route)
 (text/img/link/        │      = Orchestrator       │
  number/UPI/GSTIN)     └────────────┬──────────────┘
                                     │ runs the relevant modules in parallel
        ┌───────────────┬────────────┼─────────────┬──────────────────┐
        ▼               ▼            ▼             ▼                  ▼
   OCR module     AI analysis   Link/domain    India payment/    Scam-DB
  (screenshots)  (Claude API)    checks         identity verify   match
        │               │            │             │                  │
        └───────────────┴────────────┴─────┬───────┴──────────────────┘
                                            ▼
                                  ┌──────────────────┐
                                  │  Verdict Engine  │  ← implements docs/verdict-rulebook.md
                                  │ evidence→verdict │
                                  └────────┬─────────┘
                                           ▼
                        Verdict + reasons + Response Playbook
                                           │
                          ┌────────────────┴───────────────┐
                          ▼                                 ▼
                 Ephemeral PII store               Anonymized log store
                 (purge fast)                      (retain ≥1yr, feeds Scam DB)
```

## Principles

- **Modular checkers.** Each checker (`ocr`, `ai`, `link`, `payment`, `scamdb`) is an isolated module exposing one function: `run(input) -> Evidence[]`. They never decide the verdict.
- **One Verdict Engine.** The only component that turns `Evidence[]` into a verdict. It is a pure function driven by `docs/verdict-rulebook.md`. This keeps verdict logic testable, consistent, and legally auditable.
- **Evidence is structured.** Every checker emits typed evidence: `{ source, signal, severity, detail, citation }`. The verdict and the user-facing reasons are built only from evidence — never from vibes.
- **Two data stores (DPDP).** PII/screenshots go to an ephemeral store with short TTL. Anonymized signals/logs go to a separate retained store (≥1 year) that powers the scam DB. They are never mixed.
- **Cost discipline.** Cheap checks (AI text, link blocklists) run on the free path. Expensive verification (payment/identity API calls) is gated behind the paid tier / rate limits.

## Suggested folder layout (inside /app)

```
app/
├── src/
│   ├── app/                      # Next.js App Router (routes, pages)
│   │   ├── api/check/route.ts    # the Check Engine entrypoint
│   │   └── (ui)/                 # input + result pages
│   ├── checkers/
│   │   ├── ocr.ts
│   │   ├── ai.ts                 # Claude analysis, India scam taxonomy
│   │   ├── link.ts               # SafeBrowsing/VirusTotal/URLScan/PhishTank/URLhaus/WHOIS
│   │   ├── payment.ts            # Razorpay/Cashfree UPI/bank/GSTIN
│   │   └── scamdb.ts
│   ├── verdict/
│   │   ├── engine.ts             # evidence → verdict (implements the rulebook)
│   │   ├── rules.ts
│   │   └── engine.test.ts
│   ├── playbook/                 # "what to do now" content + pre/post-loss logic
│   ├── db/
│   │   ├── schema.ts             # Drizzle schema
│   │   └── client.ts
│   └── lib/                      # shared types (Evidence, Verdict), config, i18n
└── ...
```

## Data model (initial — Drizzle/Postgres)

- **`checks`** — id, created_at, input_type, locale, verdict, tier (free/paid), result_summary. *(no raw PII here)*
- **`evidence`** — id, check_id, source, signal, severity, detail, citation.
- **`pii_blobs`** — id, check_id, encrypted_payload, expires_at (short TTL; the only place raw screenshots/identifiers live).
- **`scam_reports`** — id, identifier_type (number/upi/url/domain), identifier_hash, report_count, status, first_seen, last_seen, moderation_state.
- **`audit_logs`** — id, created_at, event, anonymized_payload (retained ≥1 year for DPDP/audit; no direct PII).

## Verdict taxonomy (fixed)

`SAFE` · `CAUTION` · `HIGH_RISK` · `COULD_NOT_VERIFY` — never a categorical "scam" label on a named party. Logic in `docs/verdict-rulebook.md`.
