# Verdict Rulebook (v1 draft)

The Verdict Engine implements this document. It is the legally load-bearing part of the product.
Verdicts are built **only** from structured `Evidence[]`. Update this doc → update the engine + tests.

## The four verdicts (the only allowed outputs)

| Verdict | Meaning | User-facing framing |
|---|---|---|
| `SAFE` | Strong positive verification AND no risk signals | "No risk signals found. This does **not** guarantee safety — stay alert." |
| `CAUTION` | Some risk signals, or normal-but-unverified | "Some warning signs. Verify independently before acting." |
| `HIGH_RISK` | Multiple/strong risk signals consistent with known scam patterns | "Strong warning signs. We recommend you do **not** pay or share details." |
| `COULD_NOT_VERIFY` | Insufficient evidence either way | "We couldn't verify this. Absence of a flag is **not** proof it's safe." |

**Never** emit a categorical "this is a scam / this business is fraudulent" statement about a named party.

## Evidence model

Each checker emits items: `{ source, signal, severity: low|medium|high|critical, detail, citation }`.

Severity guide:
- `critical` — e.g. URL on Google Safe Browsing/active phishing feed; UPI registered-name ≠ claimed entity; loan app permissions + known predatory pattern.
- `high` — domain <30 days old impersonating a brand; digital-arrest script markers; "pay to receive"/QR-collect-to-receive request; remote-access app (AnyDesk/TeamViewer) install request; OTP/PIN solicitation.
- `medium` — urgency + authority pressure; payment to personal account for a "company"; unverifiable GSTIN; task-reward "deposit to withdraw."
- `low` — minor stylistic red flags; unverified but plausible.

Positive (safety) evidence also counts: GSTIN verified + matches; UPI/bank registered-name matches claimed entity; established domain with clean reputation.

## Scoring → verdict (deterministic, abstention-aware)

Apply in order; first match wins:

1. **Any `critical` risk evidence → `HIGH_RISK`.**
2. **≥2 `high` risk signals → `HIGH_RISK`.**
3. **1 `high`, or ≥2 `medium` → `CAUTION`.**
4. **Strong positive verification present AND zero risk signals ≥ medium → `SAFE`.**
5. **Only `low` signals and no verification → `CAUTION`** (bias to caution).
6. **Not enough evidence to satisfy any of the above → `COULD_NOT_VERIFY`.**

Tie / ambiguity → always the **more cautious** verdict.

## Hard overrides (always win, regardless of score)

- Message solicits **UPI PIN/OTP/password**, or asks to **install a remote-access/screen-share app** → at least `HIGH_RISK`. (Entering a UPI PIN never *receives* money — it only authorizes a debit.)
- "**Digital arrest**" / threat of arrest over video by "police/CBI/customs" → `HIGH_RISK`. (No such legal power exists in India.)
- "**Pay a fee/tax/deposit to release your earnings/parcel/loan/prize**" → at least `HIGH_RISK`.
- Named real party + **no confirming evidence** → never `HIGH_RISK` *as a factual accusation*; cap at `CAUTION`/`COULD_NOT_VERIFY` and phrase as signals, not a verdict on the party's character.

## Reasons (what we show the user)

- List the actual evidence items in plain language, each with its source ("Google Safe Browsing flagged this link", "This domain was registered 4 days ago", "This UPI ID is registered to a different name than the company claims").
- Always include the standing disclaimer line for the verdict.
- Never invent a reason that isn't backed by an evidence item.

## Disclaimers (always attached)

- Every result: *"This is decision-support, not a guarantee. We are not a law firm. When in doubt, do not pay or share personal/financial details."*
- `SAFE` and `COULD_NOT_VERIFY` additionally: *"No warning sign ≠ safe."*

## Test obligations (Phase 2)

Unit-test: each ordered rule, each hard override, each abstention path, and that no codepath can produce a categorical "scam" string about a named party.
