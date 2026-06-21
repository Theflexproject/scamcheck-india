# Legal Framework & Remediation Playbook

Source of truth: `docs/research/`. This doc distills it into what the product needs. Some exact
figures were lost in document extraction — **verify exact numbers against the original before
hard-coding into user-facing copy.** Confirm all legal specifics with a qualified Indian lawyer
before launch. The app relays official guidance; it does not give legal advice.

---

## A. The "What to do now" pipeline (the response playbook)

The result page branches on **"Have you already paid / lost money?"**

### Branch 1 — NOT yet paid (prevention)
- Do not pay, do not share OTP/PIN/passwords, do not install screen-share apps.
- Report the suspicious **call / SMS / WhatsApp / link** on **Sanchar Saathi → Chakshu** (it's the pre-loss channel for *suspected* fraud communications). Report within 30 days; ≤ a few days gets priority.
- Independently verify any "official" claim via the entity's real, published contact.

### Branch 2 — ALREADY paid (the golden hour)
Speed determines recovery. Surface, in order:
1. **Call 1930 immediately** (National Cyber Crime Helpline). The earlier within the "golden hour," the better — the operator pushes transaction details (UTR, beneficiary account/VPA) into CFCFRMS, which routes a lien request to the beneficiary bank to freeze the funds before they're layered into mule accounts.
2. **File on cybercrime.gov.in (NCRP)** to get an **NCRP Acknowledgement Number** (legally useful for banks). **Note:** this acknowledgement is **not an FIR**. Complaints are routed to law enforcement by the **complainant's address**.
3. **Notify your bank** to dispute the unauthorized transaction (see RBI liability rules below — reporting speed caps your liability).
4. **Chakshu is NOT for post-loss cases** — once money is lost, use 1930/NCRP, not Chakshu.
5. If unresolved with the bank/regulated entity → **RBI complaint (CMS)** under the **Reserve Bank – Integrated Ombudsman Scheme, 2021**. RBI CMS contact center: **14448**.
6. For a police FIR: under **BNSS §173**, any police station must register a **Zero FIR** for a cognizable cyber offence regardless of jurisdiction; if refused, escalate to the SP or a Magistrate under **BNSS §175**.

### RBI customer-liability rules (drives the urgency messaging)
- **Zero liability** if a third-party breach is reported within ~**3 working days** of the alert (or if the fault is the bank's).
- **Limited (capped) liability** if reported within ~**4–7 working days** (cap varies by account type — verify exact figures).
- **Full liability** if reported after ~**7 working days**, or for losses before reporting where the customer shared PIN/OTP.
- **Shadow reversal:** on notice of an unauthorized transaction, the bank must credit the disputed amount back within ~**10 working days**, value-dated to the debit.

---

## B. Legal grounding (for accurate guidance + our own compliance)

### Criminal provisions (Bharatiya Nyaya Sanhita / IT Act)
- **BNS §318** — cheating (covers fraudulent inducement, fake payment links).
- **BNS §319** — cheating by personation (fake profiles, phishing sites, VoIP spoofing).
- **BNS §111** — organised crime (syndicate cyber-fraud above a loss threshold).
- **BNS §335/336/338** — electronic forgery (fake bank PDFs, forged warrants/screenshots).
- **IT Act §66C** (identity theft), **§66D** (cheating by personation via computer), **§66E** (privacy — relevant to predatory-loan image abuse), **§43** (civil compensation).
- **Defamation:** ⚠️ research doc cites "BNS §500" — under the BNS 2023 defamation is **§356** (§499/500 were the *IPC*). Confirm with lawyer; this governs our "never call a named party a scam" rule.

### Evidence (if we ever support evidence export)
- **Bharatiya Sakshya Adhiniyam §63 certificate** is required to admit electronic records (screenshots, logs): Part 1 custodian declaration + Part 2 forensic hash (SHA-256/MD5) + chain of custody.

### Intermediary liability (governs our user-reports feature)
- **IT Act §79** safe harbor protects passive intermediaries *if* they stay neutral and act on valid takedown notices. *Shreya Singhal v. Union of India*: "actual knowledge" for takedown is triggered by a court order or authorized govt directive.
- **SGI / deepfake rules (IT Rules amendments):** heavy labeling/metadata duties apply to **Significant Social Media Intermediaries (>50 lakh users)** — not us at launch — but the **grievance + takedown duties apply now**. Severe content (CSEAM / NCII) must be actioned within a strict accelerated window. Build a grievance + takedown path from day one.

---

## C. DPDP compliance (our obligations)

DPDP Rules notified **14 Nov 2025**; phased (Consent Manager framework ~Nov 2026; full compliance ~May 2027). As a small non-SDF fiduciary we are exempt from DPO/audit/DPIA, **but must** still:
- Show an **itemized, plain-language consent notice** (what data, why, rights, how to complain to DPBI), in English + the user's language.
- Fulfil **data-principal rights** (access, correction, erasure, grievance) within the resolution window; publish a **grievance-officer contact**.
- **Retention:** keep raw processing/traffic logs **≥1 year** even after erasure → drives our **segregated storage** design (ephemeral PII store vs retained anonymized log store).
- **Breach reporting:** capability to notify DPBI + affected users, with a forensic report within **72 hours**.
- **Children's data** (<18): if ever in scope, needs verifiable parental consent + no profiling — currently out of scope; keep it that way for v1.

---

## D. Content register (build this as a maintained table)

Every remediation step shown to users must have: the official source URL, a **last-verified date**, an owner, and a review cadence. Procedures and contact numbers change — stale guidance is a liability. Do not let the model generate these freehand; serve from the maintained register.
