# Personal Data Breach — 72-hour response runbook + templates

DPDP requires notifying the **Data Protection Board of India (DPBI)** and **affected data
principals** with a forensic report **within 72 hours** of becoming aware of a breach.

The capability is built: `POST /api/admin/breach` (Bearer `ADMIN_SECRET`) records the breach in
`breach_events` and returns the filled notifications below (`buildBreachNotifications` in
`app/src/lib/breach.ts`).

## Runbook (T+0 → T+72h)
1. **Contain** — revoke/rotate exposed credentials, keys (`PII_ENCRYPTION_KEY`, service-role key,
   API keys), and sessions. Snapshot evidence.
2. **Record** — `POST /api/admin/breach` with `detectedAt`, `summary`, `natureOfData`,
   `approxAffected`, `mitigation`. Note the returned `hoursRemaining`.
3. **Notify DPBI** — send the `dpbi` notification; attach the forensic report.
4. **Notify affected users** — send the `users` notification.
5. **Close** — update `breach_events.status` (`reported_dpbi` → `users_notified` → `closed`).

## Template — DPBI notification (filled by the endpoint)
```
To: Data Protection Board of India (DPBI)
Subject: Personal Data Breach Notification — ScamCheck India

Date/time of detection: <detectedAt>
Nature of the breach: <summary>
Categories of personal data involved: <natureOfData>
Approximate number of data principals affected: <approxAffected>
Mitigation measures taken: <mitigation>

A full forensic report (root cause, scope, remediation, prevention) is attached / will follow
within the 72-hour window.
Grievance Officer: <name> <email>
```

## Template — affected-user notification (filled by the endpoint)
```
Subject: Important security notice about your ScamCheck India data

What happened: <summary>
What data was involved: <natureOfData>
What we are doing: <mitigation>
What you can do: stay alert to suspicious messages; if you reused your email password
elsewhere, change it.
Questions: contact our Grievance Officer at <email>.
```

## Forensic report — required sections
Root cause · timeline · systems/data in scope · number affected · containment + remediation ·
preventive measures · residual risk.
