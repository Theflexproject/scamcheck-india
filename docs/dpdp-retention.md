# DPDP — Segregated storage & retention runbook

Two stores, never mixed (CLAUDE.md #5):

| Store | Table | Contains | Rule |
|---|---|---|---|
| **Ephemeral PII** | `pii_blobs` | raw input (screenshot / text), **AES-256-GCM encrypted** | purge at `expires_at` (TTL = `PII_TTL_MINUTES`, 60 min) |
| **Retained logs** | `audit_logs` (+ anonymized `checks`) | hashed identifiers + verdict only, **no raw PII** | keep **≥ 1 year** (`LOG_RETENTION_DAYS`) even after account erasure, then purge |

Erasure (`/api/privacy/erase`) deletes the user's profile/account PII but **must not**
touch `audit_logs` — the 1-year retention is a DPDP mandate.

## Scheduling the purge

### Option A — Vercel Cron (configured)
`app/vercel.json` runs `GET /api/cron/purge` **daily at 03:00 UTC** (`0 3 * * *`) — works on
every Vercel plan (Hobby allows only daily crons). The endpoint is protected by `CRON_SECRET`
(Vercel sends `Authorization: Bearer <CRON_SECRET>`). On **Pro** you can raise the frequency
(e.g. hourly `0 * * * *`). Because the ephemeral PII TTL is 60 min, prefer **Option B** for the
frequent PII purge and let the Vercel cron be the daily 1-year-floor backstop.

### Option B — Supabase pg_cron (recommended for the ephemeral PII purge)
Run the fast PII purge every 15 minutes directly in Postgres:

```sql
-- one-time
create extension if not exists pg_cron;

-- purge expired ephemeral PII every 15 minutes
select cron.schedule(
  'purge-expired-pii',
  '*/15 * * * *',
  $$ delete from public.pii_blobs where expires_at < now() $$
);

-- enforce the 1-year floor on anonymized logs, daily at 03:00
select cron.schedule(
  'purge-old-audit-logs',
  '0 3 * * *',
  $$ delete from public.audit_logs where created_at < now() - interval '365 days';
     delete from public.checks     where created_at < now() - interval '365 days'; $$
);
```

The application endpoint (`/api/cron/purge`) and pg_cron do the same thing; pick one
authoritative scheduler per environment to avoid duplicate work. `GET /api/cron/purge?dry=1`
previews counts without deleting.
