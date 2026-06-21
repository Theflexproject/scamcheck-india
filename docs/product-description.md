# ScamCheck India — Product Description (v0.1)

> Working title only — naming is an open decision. This is the foundation doc: what we're building, how it works, and the rules that keep us safe. Pair this with the research doc you're producing.

---

## 1. The problem (one line)

Indians lose tens of thousands of crores a year to scams, recovery after the fact is near-zero (~6%), so the only thing that actually protects people is **checking *before* they act**. No tool today does this well for India.

## 2. What we're making

A **web-based "Is this legit?" checker for India.** A user pastes a suspicious message, screenshot, link, phone number, UPI ID, or job/offer details. We instantly return:

1. A **risk verdict** (Safe / Caution / High Risk / Could Not Verify) — never a false guarantee.
2. **The reasons** behind the verdict, in plain language, in the user's language (English/Hindi first).
3. **What to do next** — concrete steps, including how to act if they've already been scammed.

We combine three things no single competitor combines:
- **India-native scam intelligence** (understands UPI fraud, digital arrest, fake job/loan apps, KYC scams, vernacular messages).
- **Real fact-verification** (validate the UPI ID, check if the bank account name matches the claimed company, confirm a GST number exists, check domain age) — this is our moat.
- **A compounding scam database** built from every check and user report.

## 3. How it works (the pipeline)

```
User input (text / screenshot / link / number / UPI / offer)
        │
        ├─ If image → OCR → extract text
        │
        ├─ AI analysis (Claude): detect Indian scam patterns, tone, red flags
        │
        ├─ If a LINK is present → URL/domain checks
        │     (Google Safe Browsing, VirusTotal, domain age/WHOIS, phishing feeds)
        │
        ├─ If a UPI ID / bank acct / GST / company is present → verification
        │     (Razorpay/Cashfree: UPI name, bank name-match, GSTIN, IFSC)
        │
        ├─ Cross-check against our own scam database + reported numbers
        │
        ▼
   Verdict + reasons + "what to do now" + report option
        │
        ▼
   Log the check (anonymized) → grows the scam database
```

## 4. Core features

**a. The Check Engine** — the single input box; accepts text, screenshot, link, number, UPI ID, or pasted offer.

**b. The Verification Layer (our differentiator)** — turns "this sounds suspicious" into "this UPI ID is registered to a different name than the company claims." India-specific, fact-based.

**c. The Verdict System** — conservative by design (see Section 5). Always explains *why*.

**d. The Response Playbook ("what to do now")** — the part you flagged as critical. Based on the scam type and whether money was lost, we surface the right official, accurate next steps:
- Not yet paid → how to verify/avoid, who to report the number/link to.
- Already paid (the "golden hour") → call **1930** immediately, report on **cybercrime.gov.in (NCRP)**, contact the bank to freeze/reverse, file the right complaint.
- Report the fraud number/SMS/link via **Sanchar Saathi / Chakshu**.
- This module is **curated, sourced, and dated** — it points to official government/RBI/bank channels, not our own opinion. (See research-doc spec, Section 10.)

**e. The Scam Database** — every check + user report feeds it. Over time this becomes the asset competitors can't copy.

**f. Multilingual** — English + Hindi at launch; regional languages next. Most victims are not English-first.

## 5. Verdict philosophy (legal-critical — read twice)

Because a wrong verdict on a **paid** product creates real legal exposure (and you are personally accountable), the verdict system is built defensively:

- **Never declare a named real business or person "a scam" as fact.** Use risk language: "High Risk," "We could not verify," "Multiple warning signs," always with reasons.
- **Never output a false "Safe."** When unsure, say "Could Not Verify" — absence of evidence is not proof of safety. This is stated to the user every time.
- **Verdicts are decision-support, not a guarantee.** Every result carries a short, clear disclaimer.
- **The "what to do now" guidance points to official sources**, so we're relaying authoritative info, not inventing legal advice. We are not a law firm and say so.
- Bias the whole system toward **caution over confidence** — a false "suspicious" annoys; a false "safe" can cost someone their savings.

## 6. Monetization

- **Free tier:** instant basic check (AI verdict + reasons + what-to-do). Drives virality and the data flywheel.
- **Paid (₹ per deep-check or a cheap monthly pass):** the verification layer (UPI/bank name-match, GST/company check, domain forensics, optional human-reviewed verdict). People pay at the moment of a real money decision; this also covers per-call API costs.
- **Later — B2B/API:** banks, NBFCs, marketplaces, rental/matrimony platforms paying for our checks + scam DB. The real long-term revenue.

## 7. Tech stack (all tools you already use)

- **Frontend/Backend:** Next.js + Supabase (Postgres scam DB, auth, screenshot storage) + Drizzle
- **AI:** Claude API (analysis + explanations) + OCR (OCR.space / Google Vision)
- **Link checks:** Google Safe Browsing, VirusTotal, URLScan.io, PhishTank/URLhaus, WHOIS/domain-age
- **India verification:** Razorpay / Cashfree (UPI VPA, bank name-match, GSTIN, PAN, IFSC)
- **Payments:** Razorpay
- **Hosting:** Vercel
- Web-first (any phone browser, zero install). Native app later.

## 8. Legal & compliance design principles (build these in from day one)

- **Conservative framing** everywhere (Section 5).
- **DPDP Act 2023** (final rules notified Nov 2025): collect only what's needed, explicit consent, clear privacy policy, don't retain raw screenshots/personal data longer than necessary, secure storage. Build a grievance/redressal contact.
- **Defamation safety:** no published unverified accusations against named parties as fact; a takedown path for user-reported content.
- **Disclaimers:** "decision-support, not a guarantee" + "not legal advice" shown at point of use.
- **Action item before public launch:** one paid consult with a cyber/tech lawyer to review verdict language, disclaimers, data policy, and the reporting/guidance module.

## 9. MVP scope (ship this — nothing more)

1. Single input box: text **or** screenshot **or** link (add UPI/payment verification in v1.1).
2. Pipeline: OCR → Claude scam-pattern analysis → link checks (if link) → verdict.
3. Output: risk level + plain-language reasons + "what to do now" + report-to-1930/NCRP links.
4. English + Hindi.
5. Every check logged (anonymized) to seed the scam DB. Simple "report a scam" button.

**v1.1 (fast follow):** the payment/identity verification layer — this is what makes us un-copyable, but it carries the most API + compliance setup, so it ships right after a stable v1.

**Out of scope for v1:** native app, phone-number reputation API partnerships (Truecaller/NCRP), reverse image search, B2B API, regional languages beyond Hindi.

## 10. What your research doc should cover (so it plugs straight in)

To make the product accurate and the guidance legally sound, target your research at these, **with sources and dates** for everything:

**Scam taxonomy (for the AI's detection):**
- The full list of active Indian scam types + the exact scripts/red-flag phrases each uses (investment/"guaranteed returns," digital arrest, fake job, loan app, UPI/QR, KYC-update, fake delivery, electricity-bill, matrimony, rental/PG, fake e-commerce, lottery, sextortion, etc.).
- Real example messages for each (anonymized) — gold for prompting the AI.

**The "what to do now" knowledge base (must be accurate & sourced):**
- The **1930** helpline + **cybercrime.gov.in (NCRP)** reporting process, step by step.
- **Bank transaction freeze / reversal** process and the time-window ("golden hour") rules.
- **RBI** complaint + ombudsman mechanisms for payment fraud.
- **Sanchar Saathi / Chakshu** reporting steps for fraud calls/SMS/links/numbers.
- How to file a **cyber FIR**.
- The relevant **laws** in plain terms (e.g. IT Act provisions, BNS sections on cheating/fraud/impersonation, RBI customer-liability rules on unauthorized transactions) — so guidance is grounded, not guessed.

**Data sources to verify against:**
- Official scam/fraud advisories (I4C, RBI, DoT, bank advisories) we can cite.
- Confirm current status of **UPI VPA validation** under the Feb 2026 NPCI UPI-Collect deprecation.

**Compliance:**
- DPDP Act obligations specifically for a small platform handling this kind of data.
- Whether labeling/risk-scoring third parties needs any specific disclaimers under Indian law.

---

## Open decisions (next)

1. **Name** (working title is ScamCheck India).
2. **v1 input scope** — confirm text + screenshot + link for v1, payment verification v1.1.
3. After your research doc lands → lock the scam taxonomy and the verdict-rules, then build.

*This doc is decision-support for building the product; it is not legal advice. Confirm all legal/procedural details with a qualified Indian lawyer before launch.*

---

## v0.2 deltas (after research validation — authoritative changes)

1. **Moat pulled into v1:** UPI VPA + bank registered-name match now ships in v1 (was v1.1).
2. **DPDP retention:** segregated storage — ephemeral PII store (purge fast) + anonymized log store (retain ≥1 year, per DPDP). See ARCHITECTURE.md.
3. **Verdict logic formalized** in `verdict-rulebook.md` (the Verdict Engine implements it).
4. **Remediation playbook is now sourced** (1930 golden hour, NCRP≠FIR, RBI liability windows + CMS 14448, Chakshu pre-loss only, BNSS Zero-FIR). See `legal-and-remediation.md`.
5. **Defamation anchor:** confirm BNS §356 (not IPC §500) with lawyer.
6. **Confirmed facts:** ₹22,495 cr lost in 2025; ~6% recovery; Razorpay/Cashfree return registered-name match. Open: NPCI UPI-Collect/VPA status.
