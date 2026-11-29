# Plan — Story 2: migration for import batches and batch rows

| | |
|---|---|
| Status | built 2026-11-29 (fenzit-be) — tests owed after the owner confirms the feature |
| Layer | DB (fenzit-be migration via Supabase MCP) |
| Covers | supports CAP-6, CAP-8, CAP-9 |
| Depends on | none |
| Checkpoint | spec_checkpoint — owner reviews the table shape before apply |
| Plan review | done 2026-11-29 — patches folded in below ("Plan review patches" override Scope/ACs where they differ); owner questions answered 2026-11-29 (see "Owner answers") |

## Why this layer
Commit progress must survive the browser leaving, history must list past imports, and undo must know exactly which memberships a batch touched. That is durable state, so it is DB.

## Scope
Migration `supabase/migrations/2026113000000x_employee_import_batches.sql`:

**`public.employee_import_batches`**
| column | type | note |
|---|---|---|
| id | uuid pk default gen_random_uuid() | |
| tenant_id | uuid not null → tenants(id) | |
| created_by | uuid not null → users(id) | |
| file_name | text not null, check length ≤ 255 | |
| invite_mode | text not null check in ('now','later') | |
| status | text not null check in ('running','done','interrupted','undone') | |
| total_rows / created_count / failed_count / skipped_count | int not null default 0, check ≥ 0 | |
| idempotency_key | uuid not null | |
| created_at / finished_at / undone_at | timestamptz | |
| undone_by | uuid → users(id) null | |
Unique `(tenant_id, idempotency_key)`. Index `(tenant_id, created_at desc)` for history.

**`public.employee_import_rows`**
| column | type | note |
|---|---|---|
| id | uuid pk | |
| batch_id | uuid not null → employee_import_batches(id) on delete cascade | |
| tenant_id | uuid not null | composite FK `(batch_id, tenant_id)` → batches `(id, tenant_id)` so a row can never point at another company's batch |
| row_number | int not null check > 0 | sheet row |
| status | text not null check in ('pending','created','failed') | |
| membership_user_id | uuid null → users(id) | set when created |
| was_reactivated | boolean not null default false | undo needs it for the audit text |
| employee_name | text null | for result/error display only |
| issue | text null, check length ≤ 500 | plain message; never a PAN/bank/UAN value |
| sms_status | text null | outcome of invite SMS when mode = now |
Unique `(batch_id, row_number)`. Index `(batch_id, status)`.

**Security**: RLS enabled on both, **no policies** (deny-by-default); only the service admin client/pg pool touches them — same as `invite_sms_audit`. Revoke all from anon/authenticated.

## Out of scope
Storing the uploaded file or raw row values (privacy: PAN/bank stay only in memberships).

## Acceptance criteria
1. Migration applies cleanly on Fenzit-Be via MCP; `get_advisors security` shows no new warning beyond the accepted "RLS enabled, no policy" pattern.
2. Insert with a row whose tenant_id differs from its batch's fails (composite FK).
3. Duplicate `(tenant_id, idempotency_key)` fails.
4. anon/authenticated select returns nothing / permission denied.

## Tests (after owner confirms)
Real-DB leg: constraints above; migration-file replay leg as in 23-1.

## Plan review patches (2026-11-29)
- **P1 (high).** Batches: `constraint employee_import_batches_id_tenant_id_key unique (id, tenant_id)` — the rows' composite FK needs it (house pattern `leave_types_id_tenant_id_key`).
- **P2 (high).** Rows: `membership_user_id` FK is composite `(membership_user_id, tenant_id) references memberships(user_id, tenant_id) on delete restrict` (as `invite_sms_audit`) — a row can never point at another company's member; undo only reaches this company.
- **P3.** `created_at timestamptz not null default now()`; CHECKs: `status not in ('done','interrupted','undone') or finished_at is not null`; `(status = 'undone') = (undone_at is not null and undone_by is not null)`; `created_count + failed_count + skipped_count <= total_rows`.
- **P4.** Add `heartbeat_at timestamptz not null default now()` (plan 6 restart sweep) and partial unique index `(tenant_id) where status = 'running'` (one running import per company). Partial index `(heartbeat_at) where status = 'running'` for the sweep.
- **P5.** `sms_status` CHECK: null or one of `pending, sent, failed, not_configured, refused_cap, skipped_active, not_sent` (`pending`/`not_sent` added for plan 6 crash safety).
- **P6.** FKs: tenant `on delete cascade`; `created_by`/`undone_by` → users `on delete restrict`.
- **P7.** Rows carry `row_number int not null` (original sheet row) — the stable row id across parse/validate/commit/result. Unique `(batch_id, row_number)`.
- **P8.** `skipped_count`: see Q-2.
- **P9.** Migration name `20261130000002_employee_import_batches.sql`.
- New ACs: a row whose `membership_user_id` belongs to another tenant is refused by the FK; a second `running` batch for the same tenant is refused by the index; no `issue` text contains a PAN/UAN/bank/mobile value.

**Owner question Q-2:** rows rejected at validation — count them as "skipped" (separate from "failed during import"), or one "failed" number?

## Owner answers (2026-11-29)
- **Q-2:** separate "skipped". Rows status CHECK `in ('pending','created','failed','skipped')`; `skipped_count` stays. Skipped = rejected at validation; failed = failed during the save.
