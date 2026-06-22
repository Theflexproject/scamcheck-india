# Privacy Notice — ScamCheck India (DRAFT)

> ⚠️ **LAWYER REVIEW REQUIRED before launch.** This is an engineering draft distilled from
> `docs/legal-and-remediation.md` §C and the DPDP Act/Rules. It is not legal advice. Confirm
> wording, the grievance-officer appointment, and DPBI escalation details with a qualified
> Indian lawyer. The user-facing version lives at `/privacy` (bilingual) and is generated from
> `app/src/lib/consent.ts`.

## Who we are
ScamCheck India is a decision-support tool that helps people in India judge whether a message,
link, UPI ID, or screenshot is likely a scam. As a small, non-Significant Data Fiduciary we are
exempt from DPO / annual audit / DPIA obligations, but we honour all data-principal rights below.

## What we collect, why, and how long we keep it
| Data | Purpose | Retention |
|---|---|---|
| The message / link / UPI ID / screenshot you submit | To analyse scam risk | **Encrypted, ≤ 60 minutes**, then auto-purged (`pii_blobs`) |
| Hashed identifiers + the verdict (no raw PII) | Fraud prevention + legal duties | **≥ 1 year** (`audit_logs`), retained even after erasure |
| Your email (if you sign in) | Account management | Until you erase your account |
| Payment records | Financial record-keeping | Retained per financial/tax norms; de-linked on erasure |

We use **segregated storage**: raw PII lives only in the short-TTL encrypted store; the retained
logs are anonymized and never mixed with PII.

## Your rights (DPDP)
- **Access** — a summary of the data we hold (`/api/privacy/data`).
- **Correction** — fix your profile details (`/api/privacy/correct`).
- **Erasure** — delete your account + personal data (`/api/privacy/erase`). Anonymized 1-year
  logs are preserved as legally mandated.
- **Grievance redressal** — contact our Grievance Officer (`/grievance`).

## Consent
We ask for itemized, plain-language consent at the point of collection, with an explicit
affirmative action (no pre-ticked boxes). Consent version + items are recorded.

## Grievance Officer
- **Name/Email:** see `app/src/lib/consent.ts` (`GRIEVANCE_OFFICER`) — *placeholder, confirm before launch.*
- **Response window:** 30 days (target).

## Escalation
If unresolved, you may complain to the **Data Protection Board of India (DPBI)**.

## Breach handling
On a personal-data breach we notify the DPBI and affected users with a forensic report within
**72 hours** (capability in `app/src/lib/breach.ts` + `/api/admin/breach`; template in
`docs/dpbi-breach-notification-template.md`).
