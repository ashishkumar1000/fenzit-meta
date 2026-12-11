# DB performance review — 2026-12-11 (Fenzit-Be)

Scope: a read-only performance review of the Supabase projects `Fenzit-Be`
(`pnlvreaijzslfymlnoti`, ap-south-1, PostgreSQL 17.6) and `Fenzit-dev`
(`yufrzvqpucjrvljmcnls`, ap-northeast-1, PostgreSQL 17.11), followed by two
index migrations. This file records the **decisions to accept** that came out
of it. `artifacts/implementation-artifacts/deferred-work.md` holds only the
entries that still have an owner, per the ledger policy.

## What changed, and where each project ended up

Two migrations, applied out of band via `apply_migration`. Nothing in the jest
path runs migrations, so probe 35 in
`test/integration/attendance-leave.integration.spec.ts` is the enforced half of
that pairing; it needs `test:e2e:real` and a `.env` to run.


- `20261211000002_notifications_tenant_idx_and_dupe_index_drop.sql` — added
  `notifications (tenant_id)`, dropped the duplicate
  `leave_types_tenant_name_idx`.
- `20261211000003_notifications_index_reshape.sql` — dropped that tenant index
  and created `idx_notifications_tenant_user_created`
  `(tenant_id, user_id, created_at desc, id desc)`.

End state, verified object by object:

| Object | Fenzit-Be | Fenzit-dev |
|---|---|---|
| `idx_notifications_tenant_user_created` | present | present |
| `idx_notifications_tenant_id` | dropped | dropped |
| `idx_notifications_user_created_at` | kept | kept |
| `leave_types_tenant_name_idx` | dropped | not applicable — `public.leave_types` does not exist there |
| `leave_types_tenant_name_uq` | kept | not applicable |

The divergence is why the re-run instruction exists: dev must re-run
`20261211000002` once `20261117110000` lands, then re-run
`20261211000003`.

## Measured benefit

The tenant-only delete shapes that the index serves (`tenant_id = any($1)`
544 calls at 25.15 ms, `tenant_id = $1` 25 calls, mixed 57 calls) total
~13.7 s of CPU over the ~213-day `pg_stat_statements` window. That is small in
absolute terms and is stated plainly here so nobody quotes it as a larger win
than it is. The read path is the part that matters at scale: the first page
now plans as an ordered `Index Scan` with no Sort instead of a BitmapAnd over
`(user_id, created_at)` plus Sort.

## Rollback

```sql
create index if not exists idx_notifications_tenant_id
  on public.notifications (tenant_id);
drop index if exists public.idx_notifications_tenant_user_created;
```

That restores the state between the two migrations — the single-column tenant
index and no composite — which puts the first-page inbox read back on
BitmapAnd + Sort. The `leave_types_tenant_name_idx` drop needs
`create index leave_types_tenant_name_idx on public.leave_types (tenant_id, name);`
if it ever has to be undone, which is the definition `20261117110000` created.

## Why not `create index concurrently`

The migrations run through `apply_migration`, which wraps the file in a single
transaction, and `create index concurrently` cannot run inside one. Both builds
are on a 7.5k-row table, where the plain build holds SHARE for well under a
second. That is the same reason the repo's other index migrations are plain.

## Accepted, with reasons

### RLS policy warnings stay as they are

Six `auth_rls_initplan` warnings on `notifications`, `tenant_business_types`,
`user_skills`, `users` (two policies) and `realtime.messages`, plus a stacked
permissive-policy warning on `user_skills`. Production traffic is 117,809
`service_role` requests against 3 `authenticated` requests in the 24 h to
2026-12-11: `auth.users` is empty, the backend connects as `service_role`, so
RLS is dormant. Rewriting policy roles (`notifications_read_own` currently runs
as `public`) would change behaviour for those 3 callers and gain nothing
measurable.

Revisit when a browser or client talks to PostgREST with a real JWT — that is
the trigger, not a date.

### The ~40 unindexed foreign keys stay unindexed

Re-enumerate them with:

```sql
select c.conrelid::regclass::text as tbl, a.attname as col,
       pg_total_relation_size(c.conrelid) as bytes
from pg_constraint c
join unnest(c.conkey) k(attnum) on true
join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
where c.contype = 'f'
  and not exists (select 1 from pg_index i
                  where i.indrelid = c.conrelid and i.indkey[0] = k.attnum)
order by bytes desc;
```

Most sit on tables of 41–312 rows, where one seq scan is a single page. The
rest are served for the app's tenant-scoped read pattern by a composite index
whose **leading** column matches. Limit of that coverage, stated so a later
reader does not over-trust it: a composite such as
`memberships (tenant_id, manager_id)` cannot serve the child-column probe a
foreign-key check makes (`where manager_id = $1` when a `users` row is
deleted). Those probes are accepted as-is because the child tables are small
and the deletes are rare and operator-driven.

Revisit per table when one of them passes ~50k rows.

### `notifications.job_id` stays unindexed

Its `ON DELETE CASCADE` from `jobs` is a real unindexed path, but `jobs` holds
101 rows, so one job delete seq-scans `notifications` once. Revisit when `jobs`
passes ~10k rows.

### The hourly notifications cleanup keeps seq-scanning

`cron.job` 3 (job ids are not names — re-read `select jobid, command from
cron.job` if the schedule changes) deletes on
`created_at < now() - 30 days AND (pushed_at IS NOT NULL OR created_at < now() - 90 days)`.
The `OR` defeats `idx_notifications_pending_push`, which is partial on
`pushed_at IS NULL`. Measured: 2,236 runs at 8.32 ms, ~18.8 s cumulative.
Accepted at that size.

Revisit when `notifications` passes ~50k rows — then split the delete into two
statements or add a plain `created_at` index.

### Realtime WAL decoding is not a bottleneck

85.3% of cumulative statement time (7.8M decodes at 4.89 ms) sounds alarming
and is ~38,100 s of CPU across 7 months, roughly 0.2% of one core. The platform
charges it per WAL record and it cannot be switched off per project; the only
lever is writing fewer rows. Do not re-chase this figure.

### `leave_requests_reason_trgm_idx` stays despite zero scans

56 kB, built for the leave-search feature. Dropping and recreating it later
costs more than holding it.

### No `lock_timeout` guard on the index migrations

`create index` takes SHARE briefly on a 7.5k-row table. `set local lock_timeout`
would guard a contention state that was never demonstrated. Revisit if a table
large enough to hold the lock stops being small.

## Evidence and how to reproduce it

Instruments: `pg_stat_statements`, `pg_stat_user_tables`, `pg_stat_user_indexes`,
`pg_indexes`, `cron.job`, and the Supabase edge logs. Row counts and timings are
as of 2026-12-11 and decay.

```sql
-- statement costs, cumulative since the last stats reset
select calls, round(mean_exec_time::numeric, 2) as avg_ms,
       round(total_exec_time::numeric, 0) as total_ms,
       left(regexp_replace(query, '\s+', ' ', 'g'), 120) as q
from pg_stat_statements
order by total_exec_time desc
limit 20;

-- seq scans on the table the review could not attribute
select relname, seq_scan, idx_scan, n_live_tup from pg_stat_user_tables
where relname = 'attendance_attempts';

-- plan for the read and both delete shapes (no ANALYZE; read-only)
explain select id from public.notifications
where tenant_id = (select id from public.tenants limit 1)
  and user_id = (select id from public.users limit 1)
order by created_at desc, id desc limit 21;
```
