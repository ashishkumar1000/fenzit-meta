---
title: '28-7 — Extra payments: table change and add API (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev (plan reviewed 2026-12-03; owner decisions closed 2026-12-03: D3 = 409, migration to Fenzit-Be only)'
category: 'BE'
repo: 'fenzit-be (code + one migration)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md §Story 28-7'
context:
  - 'specs/XP-1-add-an-extra-payment-from-the-extra-payments-tab.md (BE slice: migration, add gates, copy, list read) and specs/XP-7-see-one-employee-s-extras-on-their-profile.md (the `membershipId` filter)'
  - 'epics.md Part B: row 28-7; release order BE 28-2..28-4 -> WEB 28-5 -> BE 28-6 -> BE 28-7..28-12'
  - 'plan-28-3-be-run-the-salary-month.md: `PayrollMonthStatusService.facts`, `salaryMonthOf`, `PAYROLL_NOT_SALARY_MONTH` (built; commits f287472, ef442b1)'
  - 'plan-28-4-be-only-the-owner-locks-the-salary-month.md: `lock-gate.ts` copy style, `monthLabel` use (built)'
  - 'plan-28-6-be-remove-the-old-calendar.md: sorts before this migration (`20261204000001`)'
  - 'plan-28-8-be-extra-payments-recovery-rules.md and plan-28-9-be-extra-payments-edit-and-cancel.md: both call the helpers extracted here (`assertNoRunInProgress`, `assertEditableMonth`, `offcycle-validation.ts`, `offcycle-rows.ts`)'
  - 'Supabase: Fenzit-Be `pnlvreaijzslfymlnoti` (live truth). Fenzit-dev `yufrzvqpucjrvljmcnls` is stale: see D2 and Plan review row 13.'
---

# Plan — 28-7 Extra payments: table change and add API

**DECIDED 2026-12-03 (owner: "take your best decision"): D3 = keep `PAYROLL_NOT_SALARY_MONTH` with 409; the migration goes to Fenzit-Be only (Fenzit-dev has no such table).** Original question follows for the record: what status for "not the salary month"?
Recommended: keep the existing code `PAYROLL_NOT_SALARY_MONTH` with **409** (the web's code-to-copy mapping, XP-1 AC 18, stays unchanged; XP-1 AC 7 allows "409 / 422"). Alternative: **422 with a new code**. The Edits below are written for 409. If the owner picks 422, one line changes: the `throw` at the end of `assertAddableMonth` (edit V3), plus one new enum member (named there). Nothing else moves.

## What this story does

Nothing visible yet (the Extra Payments tab is 28-13). After this story the API:

- refuses to add an extra payment for any month except the current salary month;
- refuses a same-reason twin in any letter case ("Diwali Bonus" then " diwali bonus ");
- refuses while a payroll run for that month is queued or running;
- speaks plain "extra payment" English on every message the add route can return;
- lets the list be filtered to one employee (`?membershipId=`), reads a whole month without the 200-row cap, and returns three more fields per line (`employeeUserId`, `acknowledged`, `updatedAt`).

It also splits the 599-line service, and extracts the helpers that 28-8 and 28-9 call.

PATCH and DELETE keep today's rules here (D5); 28-9 changes them.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. Touch nothing else (no `deferred-work.md`, no epics, no other repo).
2. Bun only (`bun run ...`). Never npm, yarn or pnpm. Never commit `bun.lock`.
3. **Do not write new tests.** House rule: build, the owner confirms it works, then tests. The only spec edits allowed are those in Group T (they update expectations the change makes wrong; they are not new tests). Intended tests are named at the end.
4. Do not commit or push. Do not edit `sprint-status.yaml`. The owner commits after `/bmad-code-review`.
5. Ponytail style: the smallest complete change; plain functions, no new classes, no new abstraction beyond the two files named.
6. Keep every new file under about 300 lines. The service ends near 440 (D8); report the real `wc -l`.
7. Context7 for any library API (here only: NestJS `ParseUUIDPipe` option `optional`, confirmed present in the installed `@nestjs/common` 11 source, still look it up and say so in the hand-back). Subagents carry this rule.
8. Copy is plain Indian English; "Employee", never "Technician".
9. Apply the migration only through the Supabase MCP `apply_migration`, only after the owner's consent, never `bun run` DB scripts.
10. If a **Find** text or a named symbol is not where this plan says, **stop and report**. Do not improvise. Every Find must occur exactly once in its file.
11. The moved helpers are **plain functions with explicit parameters, no `this`**. Names and signatures are fixed below; 28-8 and 28-9 import them by these names.

## Ledger scan (house rule)

Scanned `artifacts/implementation-artifacts/deferred-work.md` on 2026-12-03 for `28-7`, `off-cycle-lines`, `offcycle`, `payroll_off_cycle`, the unique key, `membershipId`.

| Ledger item | Decision |
|---|---|
| Line 1302, "Off-cycle staging WRITES are not in the console", owner already "28-7 (BE: `membershipId` on the members read) and 28-13 (WEB)" | **Stale in its BE half.** `GET /members` and `GET /members/:userId` already return `membershipId` (`src/common/members/company-members.ts:12,133`; the single-member route goes through `findCompanyMember` -> `listCompanyMembers`, same mapper; pinned at `src/members/members.service.spec.ts:528`). So 28-7 adds **nothing** for it. Rewrite to "BE half done, nothing needed; owner stays 28-13 (WEB wiring)". Edit made by the orchestrator, not the build agent (the file is outside the BE repo). New text is in the Release note. |
| Line 1293 (23-9 RESOLVED notes: zero-amount and negative staging) | Nothing owned here. |
| Line 1797, `test/payroll-journey.e2e-spec.ts` pins the old contract | **Owner 28-18**, already named. This story adds one more reason (its lines are staged into 2026-09..11, which the new add rule refuses). Not fixed here (D10). |
| Line 1304 (`Dropdown` Escape) | Not 28-7 (WEB, 28-13). |
| No other entry names 28-7, the off-cycle unique key or the add route. | — |

## Decisions (with reasons)

Every decision from the reviewed memo is kept. Review status in brackets.

| # | Decision | Reason |
|---|---|---|
| D1 | One migration `20261204000002_extra_payments_unique_key.sql` (sorts after 28-6's `20261204000001`): create `unique index payroll_off_cycle_lines_business_key on (tenant_id, membership_id, month, lower(label))`, then drop the old unique constraint by its verified live name. `repeat_group_id` is **not** added here: the epic puts it in 28-10, the story that uses it. | Case-insensitive twin refusal at the DB, so every writer is held to it, not just the add route. A `label = btrim(label)` check already holds (`payroll_lock_hardening.sql:38`), so `lower(label)` is enough. |
| D2 | The migration is applied through the Supabase MCP **before** the BE deploy, with the owner's consent, to **Fenzit-Be** (live truth) and, per XP-1, also **Fenzit-dev**. **Fenzit-dev has no `payroll_off_cycle_lines` table at all** (checked 2026-12-03, SELECT-only), so the migration would fail there. Step 0 re-checks; apply to Fenzit-dev only if the table exists, else skip and say so in the hand-back. See Plan review row 13 (ask owner). | Old code keeps working against the new index: its duplicate catch (`23505`) already maps to `DUPLICATE_RESOURCE`; it only becomes stricter. |
| D3 | The add route accepts only the current salary month (`facts.salaryMonth` from `PayrollMonthStatusService.facts(tenantId)`). **Check order [review #2]:** first a locked month (`facts.lockedMonths`) -> **409 `PAYROLL_MONTH_LOCKED`**, "{Month YYYY} is locked."; then any other non-salary month -> `PAYROLL_NOT_SALARY_MONTH`, "Extra payments can only be added to {salary Month YYYY}". The in-transaction lock check stays as the race guard. **Status/code [review #1, OWNER QUESTION OPEN]:** the existing code is documented and used as 409 (`error-code.enum.ts:174-177`, lock-gate, run service); XP-1 says 422. Recommended: keep the existing code with **409**. Alternative: 422 with a new code. | S4. Replaces the "today / first-month" rules, which the salary month already implies (the salary month is never before the first salary month). |
| D4 | Run in progress: inside the advisory-keyed transaction, a `queued` or `running` run for the month refuses the add with **409 `PAYROLL_RUN_IN_PROGRESS`**, "Payroll is running for {Month YYYY}. Try again once it finishes." Update the enum doc comment (it says locking only). **Extract the check as `assertNoRunInProgress(tx, tenantId, month)` in `offcycle-validation.ts`**: 28-9 calls it from edit and cancel, by that exact name. **Accurate guarantee [review #8]:** it refuses adds that arrive during a run. It cannot stop a run being enqueued just after the add commits (enqueue takes no advisory key); the engine's captured-id status flip already makes that safe, the line just stays staged. A wedged `queued`/`running` run blocks adds until re-run reclaims it (same as month status); accepted, hence no "in a moment". | XP-1 AC 12 / NFR-2. |
| D5 | **PATCH and DELETE are not changed here.** The salary-month rule and the run-in-progress check for them land in 28-9 through the helpers extracted here. Until then PATCH can still re-target a staged line to an older unlocked month and ignores a run in progress. Consciously accepted: pre-launch, no console writes exist yet (28-13). **Owner: 28-9** (XP-1 AC 12 also covers PATCH/DELETE); 28-9's plan already carries it. `update` keeps the old month rule as a separate `assertEditableMonth` (moved unchanged, used only by `update`; 28-9 deletes it), so the split cannot change PATCH behaviour by accident [review #4]. One exception, honest: the in-tx lock check `assertMonthUnlocked` is shared by add, update and cancel, so its reworded message ("{Month YYYY} is locked.") now appears on all three. | Keeps this story to add + read. |
| D6 | Plain "extra payment" copy replaces "off-cycle line" in every message the add path can return (XP-1 F-9): duplicate -> `{Name} already has an extra payment called "{label}" for {Month YYYY}`; no structure -> `{Name} has no salary set up for {Month YYYY}. Set up their salary first.`; inactive -> `{Name} is not an active employee.`; locked -> `{Month YYYY} is locked.`; the add path's internal-error texts say "extra payment" too. Messages on PATCH/DELETE-only paths are reworded in 28-9. **Build detail derived from XP-1 AC 8** (not a new decision): the employee read becomes one tenant-scoped query without the role/status filters, then checks role and status in code, so the refusal can name the person; a membership that is not in this company at all answers "This person is not an active employee." and never 404s, never names anyone. | The web shows BE copy verbatim; NFR-4 plain English, "Employee" never "Technician". |
| D7 | `GET /payroll/off-cycle-lines` gains optional `membershipId` (uuid, malformed -> 400, tenant-scoped). With `month` given the `.limit(200)` is dropped (XP-1 F-8); without `month` it stays. PostgREST's project `max_rows` (default 1000) still applies silently; **accepted** [review #7]: a company would need over 1000 extra payments in one month; revisit if 28-13 needs paging. Malformed `membershipId` -> Nest's default 400 (accepted; differs from the house 422 on `month`). The view gains `employeeUserId` (add `memberships.user_id` to the name lookup), `acknowledged`, `updatedAt`: add `acknowledged` and `updated_at` to `LineRow` and every `select`/`RETURNING` list the add and list paths use. Additive; old web ignores them. | XP-1 API contract and XP-7 (filter). All additive, so the BE deploys before the web. |
| D8 | Split the 599-line service: move the validators to `offcycle-validation.ts`, and the row type, `toView`, `employeeNames`, `isUniqueViolation` to `offcycle-rows.ts`. Validators become plain functions with explicit parameters, not methods. **Honest size [review #3]:** the move removes about 195 lines, leaving about 405; the new gates add about 35, so the service lands near **440**, not 330. Over the 300 rule until 28-9 moves `update`/`remove` out; accepted with that owner (28-9 D1 does it). | House ~300-line rule; XP-1 F-19. |
| D9 | Ledger `deferred-work.md:1302`: rewrite the BE half as done (see Ledger scan). The orchestrator makes the edit. | Record the truth; no silent stale claim. |
| D10 | Existing unit specs that assert the old month rules and copy (`payroll-offcycle.service.spec.ts` :294-310 future-month and first-month tests, :323 no-structure copy, plus the `memberRow` fixture and the monthStatus mock) are updated in the same change, and its pg mock gains a `payroll_runs` handler for the D4 query. `test/payroll-journey.e2e-spec.ts` stages lines into 2026-09..11 and will refuse under the new rule; **handed to 28-18** (already red on main, ledger line 1797), not fixed here. New tests are written after the owner confirms it works. | A red suite would block review; updating changed expectations is not new test writing. |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
git log --oneline -3
ls supabase/migrations | tail -4
wc -l src/payroll/payroll-offcycle.service.ts src/payroll/payroll-offcycle.service.spec.ts src/payroll/payroll-offcycle.controller.ts src/payroll/dto/payroll-offcycle.dto.ts
ls src/payroll/offcycle-validation.ts src/payroll/offcycle-rows.ts 2>&1 | head
grep -n "async facts\|lockedMonths\|salaryMonth" src/payroll/payroll-month-status.service.ts | head -6
grep -n "export function monthLabel" src/common/month-label.ts
grep -n "PAYROLL_NOT_SALARY_MONTH\|PAYROLL_RUN_IN_PROGRESS\|PAYROLL_MONTH_LOCKED" src/common/enums/error-code.enum.ts
grep -n "PayrollMonthStatusService\|PayrollOffCycleService" src/payroll/payroll.module.ts
grep -n "private assertAmount\|private assertLabel\|private async validateTarget\|private async assertMonthUnlocked\|private async employeeNames\|private async tenantToday\|private isUniqueViolation\|private toView" src/payroll/payroll-offcycle.service.ts
```

Expected, and **stop and report** if not:
- Both repos' status shows no unrelated edits in the files this plan touches; the BE HEAD includes 28-3/28-4 (`ef442b1` or later). If the BE tree has uncommitted changes in `src/payroll`, report them before starting.
- The migrations tail ends at `20261203000003_payslip_date_of_issue.sql` (or `20261204000001_drop_payroll_calendar.sql` if 28-6 is built). `20261204000002_extra_payments_unique_key.sql` must **not** exist.
- `payroll-offcycle.service.ts` is **599** lines (if it differs, other work has touched it: stop). `offcycle-validation.ts` and `offcycle-rows.ts` do **not** exist.
- `facts` exists and returns `lockedMonths` and `salaryMonth`; `monthLabel` exists in `src/common/month-label.ts`.
- The seven `private` helpers are found in the service (the symbols this plan moves).

**Live DB checks (SELECT-only, `execute_sql` on `pnlvreaijzslfymlnoti`). Paste the output:**

```sql
select
  (select string_agg(conname || ' : ' || pg_get_constraintdef(oid), ' | ')
     from pg_constraint
    where conrelid = 'public.payroll_off_cycle_lines'::regclass and contype = 'u') as uniques,
  (select count(*) from (
     select 1 from public.payroll_off_cycle_lines
      group by tenant_id, membership_id, month, lower(label) having count(*) > 1) d) as dup_groups,
  (select count(*) from public.payroll_off_cycle_lines) as total_rows,
  (select count(*) from pg_indexes
    where tablename = 'payroll_off_cycle_lines'
      and indexname = 'payroll_off_cycle_lines_business_key') as new_index_exists;
```

Expected (2026-12-03): `uniques` = `payroll_off_cycle_lines_tenant_id_membership_id_month_label_key : UNIQUE (tenant_id, membership_id, month, label)`; `dup_groups` 0; `total_rows` 0; `new_index_exists` 0. **Stop and report** if the constraint name differs (then fix the migration's drop line from the live name, report it), if `dup_groups` is above 0 (the new key would fail: do not delete rows, ask the owner), or if the new index already exists.

Fenzit-dev check (same query shape, project `yufrzvqpucjrvljmcnls`): on 2026-12-03 it fails with `relation "public.payroll_off_cycle_lines" does not exist`. If it still does, skip the migration there and report; do not create the table.

Deploy-state checks (report, do not act):
- Confirm with the owner that no web release depends on the old add rules (28-13 is not built; the old web only reads lines). If a console write exists, stop and ask.
- Confirm the BE on Render has not been deployed with half of this change (migration first, then BE, see Release note).

## Edits

Paths are under `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. "Service" means `src/payroll/payroll-offcycle.service.ts`.

### Group M — migration

**M1. Create** `supabase/migrations/20261204000002_extra_payments_unique_key.sql` with exactly:

```sql
-- Story 28-7: one extra payment per employee, month and reason, whatever the
-- letter case ("Diwali Bonus" and "diwali bonus" are the same reason).
-- Held by the database so every writer is covered, not just the add route.
-- The old key was UNIQUE (tenant_id, membership_id, month, label); its live
-- name, read from pg_constraint on 2026-12-03, is
-- payroll_off_cycle_lines_tenant_id_membership_id_month_label_key.
-- Labels are already stored trimmed (payroll_off_cycle_lines_label_trimmed_check),
-- so lower(label) is enough. The live table had 0 rows and 0 duplicate groups
-- when this was written. The new key is created BEFORE the old one is dropped,
-- in one transaction, so there is never a moment without a key.
-- repeat_group_id is NOT added here: story 28-10 adds it with its first use.

create unique index payroll_off_cycle_lines_business_key
  on public.payroll_off_cycle_lines (tenant_id, membership_id, month, lower(label));

alter table public.payroll_off_cycle_lines
  drop constraint payroll_off_cycle_lines_tenant_id_membership_id_month_label_key;
```

**M2. Apply** with `apply_migration` (name `extra_payments_unique_key`, query = the file's full content) to Fenzit-Be, **only after the owner's consent**, and **before the BE deploy** (see Release note). Then (D2) to Fenzit-dev only if Step 0 found the table there. If it fails, **stop and report the error**; do not edit the SQL to make it pass. MCP registers its own timestamp (drift accepted, as in 28-6 D5).

### Group V — new file `src/payroll/offcycle-validation.ts` (plain functions, no `this`)

Create with these exports. Bodies are the existing code moved unchanged unless marked **new**.

```ts
import { ConflictException, Logger } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { ErrorCode } from '../common/enums/error-code.enum';
import type { SupabaseClientFactory } from '../common/factories/supabase-client.factory';
import type { PgPoolFactory } from '../common/pg/pg-pool.factory';
import type { RequestUser } from '../common/interfaces/request-user.interface';
import { monthLabel } from '../common/month-label';
import { internalError, validationError } from './payroll.helpers';
import type {
  PayrollMonthStatusService,
  SalaryMonthFacts,
} from './payroll-month-status.service';

type AdminClient = ReturnType<SupabaseClientFactory['createAdmin']>;

/** Zero rejected; a negative line needs the employer-liability acknowledgment. (moved from the service's `assertAmount`; the zero-amount and acknowledgment copy is 28-8's, leave it as it is) */
export function assertAmount(amount: number, acknowledged: boolean): void;

/** moved from `assertLabel` */
export function assertLabel(label: string | undefined): void;

/** NEW (the month-shape check that was the first lines of `validateTarget`): throws validationError('month must be a real month written as YYYY-MM') unless /^\d{4}-(0[1-9]|1[0-2])$/ matches. */
export function assertMonthShape(month: string): void;

/** moved from `tenantToday`; same SQL, `pg` is now a parameter. Used only by assertEditableMonth. */
export function tenantToday(pg: PgPoolFactory, tenantId: string): Promise<string>;

/** The OLD month rule, moved unchanged from the month half of `validateTarget` (shape, not after today, not before the first payroll month via monthStatus). Used ONLY by `update`; 28-9 deletes it. */
export function assertEditableMonth(
  pg: PgPoolFactory,
  monthStatus: PayrollMonthStatusService,
  user: RequestUser,
  tenantId: string,
  month: string,
): Promise<void>;

/** NEW. The add rule (D3): see edit V3. */
export function assertAddableMonth(facts: SalaryMonthFacts, month: string): void;

/** The employee half of `validateTarget`, with the D6 copy: see edit V4. */
export function loadActiveEmployee(
  admin: AdminClient,
  logger: Logger,
  tenantId: string,
  membershipId: string,
  month: string,
): Promise<{ userId: string; name: string | null }>;

/** The lock re-check under the advisory key, moved from `assertMonthUnlocked`; message reworded (D6). */
export function assertMonthUnlocked(
  tx: Pick<PoolClient, 'query'>,
  tenantId: string,
  month: string,
): Promise<void>;

/** NEW (D4). Call it inside a transaction that already holds the month's advisory key. */
export function assertNoRunInProgress(
  tx: Pick<PoolClient, 'query'>,
  tenantId: string,
  month: string,
): Promise<void>;
```

**V1. Moved bodies.** Copy `assertAmount` (service lines 419-434), `assertLabel` (436-440), `tenantToday` (564-576), and the month half of `validateTarget` (452-464) as given; drop `this.`, take `pg`/`monthStatus` from the parameters. `assertEditableMonth` runs exactly: `assertMonthShape(month)`; `const today = await tenantToday(pg, tenantId)`; the "has not started yet" refusal; `const status = await monthStatus.monthStatus(user, month)`; the "before first payroll month" refusal. Same messages, same order (D5: no behaviour change).

**V2. `assertMonthUnlocked`** (moved from service 521-537). Same SQL. New message, same code:
```ts
throw new ConflictException({
  error_code: ErrorCode.PAYROLL_MONTH_LOCKED,
  message: `${monthLabel(month)} is locked.`,
});
```

**V3. `assertAddableMonth`** (NEW, recommended 409):
```ts
export function assertAddableMonth(facts: SalaryMonthFacts, month: string): void {
  if (facts.lockedMonths.has(month)) {
    throw new ConflictException({
      error_code: ErrorCode.PAYROLL_MONTH_LOCKED,
      message: `${monthLabel(month)} is locked.`,
    });
  }
  if (month !== facts.salaryMonth) {
    throw new ConflictException({
      error_code: ErrorCode.PAYROLL_NOT_SALARY_MONTH,
      message: `Extra payments can only be added to ${monthLabel(facts.salaryMonth)}`,
    });
  }
}
```
**If the owner picks 422 on D3, change only the second `throw`:** `throw new UnprocessableEntityException({ error_code: ErrorCode.EXTRA_PAYMENT_NOT_SALARY_MONTH, message: ... })`, add the member `EXTRA_PAYMENT_NOT_SALARY_MONTH` to the `ErrorCode` enum next to `PAYROLL_NOT_SALARY_MONTH` (doc comment: 422), and change the status word in the controller's `@ApiResponse` text (edit C1). Everything else stays.

**V4. `loadActiveEmployee`** (D6). One tenant-scoped read, then checks in code:
```ts
const { data, error } = await admin
  .from('memberships')
  .select('id, user_id, role, status, users!memberships_user_id_fkey(name)')
  .eq('id', membershipId)
  .eq('tenant_id', tenantId)
  .maybeSingle<{ id: string; user_id: string; role: string; status: string; users: { name: string | null } | null }>();
if (error) { logger.error('Failed to read the membership:', { error }); throw internalError('Failed to add the extra payment'); }
if (!data) throw validationError('This person is not an active employee.');
const name = data.users?.name ?? null;
const who = name ?? 'This employee';
if (data.role !== 'employee' || data.status !== 'active') {
  throw validationError(`${who} is not an active employee.`);
}
```
then the structure read, moved unchanged from service 490-511 (`salary_structures`, `lte('effective_from', `${month}-01`)`, order desc, limit 1; error -> `internalError('Failed to add the extra payment')`), with the empty-result copy:
```ts
throw validationError(`${who} has no salary set up for ${monthLabel(month)}. Set up their salary first.`);
```
Return `{ userId: data.user_id, name }`. Another company's membership id returns no row (tenant filter) and gets the generic sentence: never 404, never another company's name.

**V5. `assertNoRunInProgress`** (D4):
```ts
const res = await tx.query<{ id: string }>(
  `select id from public.payroll_runs
    where tenant_id = $1::uuid and month = $2 and status in ('queued', 'running')
    limit 1`,
  [tenantId, month],
);
if (res.rows.length > 0) {
  throw new ConflictException({
    error_code: ErrorCode.PAYROLL_RUN_IN_PROGRESS,
    message: `Payroll is running for ${monthLabel(month)}. Try again once it finishes.`,
  });
}
```

### Group R — new file `src/payroll/offcycle-rows.ts` (plain functions, no `this`)

```ts
import type { Logger } from '@nestjs/common';
import type { SupabaseClientFactory } from '../common/factories/supabase-client.factory';
import type { OffCycleLineView } from './dto/payroll-offcycle.dto';

export interface LineRow {            // moved from the service (lines 27-36) + two fields
  id: string;
  membership_id: string;
  month: string;
  label: string;
  amount: string;
  tag: string;
  status: string;
  acknowledged: boolean;              // NEW (D7)
  created_at: string;
  updated_at: string;                 // NEW (D7)
}

export interface EmployeeRef { userId: string; name: string | null }

/** The one column list for add, list and update (select and RETURNING). */
export const LINE_COLUMNS =
  'id, membership_id, month, label, amount, tag, status, acknowledged, created_at, updated_at';

export function isUniqueViolation(e: unknown): boolean;   // moved unchanged (service 578-584)

export function toView(row: LineRow, employee: EmployeeRef | null): OffCycleLineView;
// same fields as the old toView; employeeName = employee?.name ?? null;
// NEW: employeeUserId = employee?.userId ?? null, acknowledged = row.acknowledged, updatedAt = row.updated_at.

export async function employeeNames(
  admin: ReturnType<SupabaseClientFactory['createAdmin']>,
  logger: Logger,
  tenantId: string,
  membershipIds: string[],
): Promise<Map<string, EmployeeRef>>;
// moved from service 539-562; the select becomes 'id, user_id, users!memberships_user_id_fkey(name)'
// and each entry is { userId: row.user_id, name: row.users?.name ?? null }.
```

`remove` keeps its own narrower `select('id, membership_id, month, label, amount, status')`; it never builds a view, so `LineRow` being wider there is only a type cast.

### Group E — enum doc

**E1.** `src/common/enums/error-code.enum.ts`. Find:
```
  /** The payroll month cannot be locked while a run for it is queued or
   *  running (409) — the lock would freeze payslips the run is about to
   *  replace. Wait for the run to finish, then lock. */
```
Replace with:
```
  /** A run for this payroll month is queued or running (409). Locking the
   *  month is refused (it would freeze payslips the run is about to replace),
   *  and so is adding an extra payment to it (story 28-7; edit and cancel
   *  follow in 28-9). Wait for the run to finish, then try again. */
```

### Group S — `src/payroll/payroll-offcycle.service.ts`

**S1. Imports.** Replace the import block (lines 1-36, through the `LineRow` interface) with:
```ts
import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { SupabaseClientFactory } from '../common/factories/supabase-client.factory';
import { PgPoolFactory } from '../common/pg/pg-pool.factory';
import { payrollRunAdvisoryKey } from '../common/pg/advisory-keys';
import { ErrorCode } from '../common/enums/error-code.enum';
import type { RequestUser } from '../common/interfaces/request-user.interface';
import { monthLabel } from '../common/month-label';
import {
  CreateOffCycleLineDto,
  OffCycleLineView,
  UpdateOffCycleLineDto,
} from './dto/payroll-offcycle.dto';
import { PayrollMonthStatusService } from './payroll-month-status.service';
import { PayrollLockService } from './payroll-lock.service';
import {
  assertAddableMonth,
  assertAmount,
  assertEditableMonth,
  assertLabel,
  assertMonthShape,
  assertMonthUnlocked,
  assertNoRunInProgress,
  loadActiveEmployee,
} from './offcycle-validation';
import {
  employeeNames,
  isUniqueViolation,
  LINE_COLUMNS,
  LineRow,
  toView,
} from './offcycle-rows';
import {
  internalError,
  requireTenant,
  validationError,
  writeAuditRow,
} from './payroll.helpers';
```
(The `PoolClient` import goes: nothing left in the service uses it.) Update the class doc comment's first sentence "in an unlocked month" to "in the current salary month".

**S2. Replace `create`** (lines 66-141) with:
```ts
  async create(
    user: RequestUser,
    dto: CreateOffCycleLineDto,
  ): Promise<OffCycleLineView> {
    const tenantId = requireTenant(user);
    // Check order (28-7 D3/D4/D6): shape -> month rule -> employee -> then,
    // inside the advisory-keyed tx: lock re-check -> run in progress -> insert.
    assertAmount(dto.amount, dto.acknowledged === true);
    assertLabel(dto.label);
    assertMonthShape(dto.month);
    assertAddableMonth(await this.monthStatus.facts(tenantId), dto.month);
    const employee = await loadActiveEmployee(
      this.supabaseFactory.createAdmin(),
      this.logger,
      tenantId,
      dto.membershipId,
      dto.month,
    );

    const created = await this.pg
      .withTransaction(async (tx) => {
        await tx.query(
          `select pg_advisory_xact_lock(hashtextextended($1::text, 0))`,
          [payrollRunAdvisoryKey(tenantId, dto.month)],
        );
        await assertMonthUnlocked(tx, tenantId, dto.month);
        await assertNoRunInProgress(tx, tenantId, dto.month);
        const res = await tx.query<LineRow>(
          `insert into public.payroll_off_cycle_lines
           (tenant_id, membership_id, month, label, amount, tag, acknowledged, created_by)
         values ($1::uuid, $2::uuid, $3, btrim($4), $5, $6, $7, $8::uuid)
         returning ${LINE_COLUMNS}`,
          [
            tenantId,
            dto.membershipId,
            dto.month,
            dto.label,
            dto.amount.toFixed(2),
            dto.tag ?? 'bonus',
            dto.amount < 0,
            user.userId,
          ],
        );
        if (res.rows.length === 0) {
          throw internalError('Failed to add the extra payment');
        }
        return res.rows[0];
      })
      .catch((e: unknown) => {
        if (isUniqueViolation(e)) {
          throw new ConflictException({
            error_code: ErrorCode.DUPLICATE_RESOURCE,
            message: `${employee.name ?? 'This employee'} already has an extra payment called "${dto.label.trim()}" for ${monthLabel(dto.month)}`,
          });
        }
        throw e;
      });
    // ... the post-commit writeAuditRow block (lines 121-139) is unchanged ...
    return toView(created, employee);
  }
```
Keep the audit block exactly as it is (action `payroll.offcycle_staged`, `tag: dto.tag ?? 'bonus'`). **Check order in create, in full:** 1 `requireTenant`; 2 `assertAmount` (422); 3 `assertLabel` (422); 4 `assertMonthShape` (422); 5 `assertAddableMonth`: locked (409) then not the salary month (409, D3); 6 `loadActiveEmployee`: not active employee (422), no salary set up (422); 7 in the transaction: advisory key, `assertMonthUnlocked` (409), `assertNoRunInProgress` (409), insert; 8 unique violation -> 409 duplicate; 9 audit (best-effort).

**S3. Replace `list`** (lines 143-172) with:
```ts
  async list(
    user: RequestUser,
    month?: string,
    membershipId?: string,
  ): Promise<OffCycleLineView[]> {
    const tenantId = requireTenant(user);
    const admin = this.supabaseFactory.createAdmin();
    let query = admin
      .from('payroll_off_cycle_lines')
      .select(LINE_COLUMNS)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });
    if (membershipId) query = query.eq('membership_id', membershipId);
    if (month) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
        throw validationError('month must be a real month written as YYYY-MM');
      }
      query = query.eq('month', month); // a month read is uncapped (XP-1 F-8)
    } else {
      query = query.limit(200); // the all-months read keeps its cap
    }
    const { data, error } = await query;
    if (error) {
      this.logger.error('Failed to read the extra payments:', { error });
      throw internalError('Failed to load the extra payments');
    }
    const rows = (data ?? []) as unknown as LineRow[];
    const names = await employeeNames(
      admin,
      this.logger,
      tenantId,
      rows.map((r) => r.membership_id),
    );
    return rows.map((r) => toView(r, names.get(r.membership_id) ?? null));
  }
```
Another company's `membershipId` returns an empty list (the `tenant_id` filter), never a 404 and never their rows.

**S4. `update`: mechanical changes only (no behaviour change, D5).**
- `.select('id, membership_id, month, label, amount, tag, status, created_at')` (line 189-191) -> `.select(LINE_COLUMNS)`; the `returning id, ... created_at` (line 282) -> `returning ${LINE_COLUMNS}`.
- `this.assertAmount(` -> `assertAmount(`; `this.assertLabel(` -> `assertLabel(`.
- Replace the `validateTarget` call (lines 224-229) with:
```ts
    await assertEditableMonth(this.pg, this.monthStatus, user, tenantId, month);
    const employee = await loadActiveEmployee(
      admin,
      this.logger,
      tenantId,
      membershipId,
      month,
    );
```
- `await this.assertMonthUnlocked(tx, tenantId, month)` -> `await assertMonthUnlocked(tx, tenantId, month)`; `this.isUniqueViolation(e)` -> `isUniqueViolation(e)`; `return this.toView(updated, employee.name)` -> `return toView(updated, employee)`.
- The update duplicate message (line 307) and every other PATCH-only message stay as they are (28-9 rewords them).

**S5. `remove`: mechanical only.** `this.assertMonthUnlocked(` -> `assertMonthUnlocked(`. Nothing else.

**S6. Constructor.** Rename nothing. `monthStatus` stays injected (used by `create` through `facts` and by `update` through `assertEditableMonth`); `lockService` stays (unused today; 28-9 D1 drops it).

**S7. Delete** the seven private methods and the `LineRow` interface from the service: `assertAmount`, `assertLabel`, `validateTarget`, `assertMonthUnlocked`, `employeeNames`, `tenantToday`, `isUniqueViolation`, `toView` (service lines 27-36 and 415-598). Build agent reports the resulting `wc -l` (expected about 440).

### Group C — controller and DTO text (`src/payroll/payroll-offcycle.controller.ts`, `src/payroll/dto/payroll-offcycle.dto.ts`)

**C1. Controller create docs.** Find:
```
      'Zero amount, unacknowledged negative, future month, month before the first payroll month, no effective structure, or not an active employee',
  })
  @ApiResponse({
    status: 409,
    description: 'PAYROLL_MONTH_LOCKED or DUPLICATE_RESOURCE (same label)',
  })
```
Replace with:
```
      'Zero amount, unacknowledged negative, malformed month, no salary set up for the month, or not an active employee',
  })
  @ApiResponse({
    status: 409,
    description:
      'PAYROLL_MONTH_LOCKED, PAYROLL_NOT_SALARY_MONTH (only the current salary month takes extra payments), PAYROLL_RUN_IN_PROGRESS (a run for the month is queued or running), or DUPLICATE_RESOURCE (same reason for the same employee and month, in any letter case)',
  })
```
(If the owner picks 422 on D3, move `PAYROLL_NOT_SALARY_MONTH` to the 422 text and use the new code name.)

**C2. Controller list.** Find:
```
  @ApiResponse({ status: 200, description: 'The lines (possibly empty)' })
  list(
    @CurrentUser() user: RequestUser,
    @Query('month') month?: string,
  ): Promise<OffCycleLineView[]> {
    return this.offCycleService.list(user, month);
  }
```
Replace with:
```
  @ApiQuery({ name: 'month', required: false, example: '2026-12' })
  @ApiQuery({ name: 'membershipId', required: false, format: 'uuid' })
  @ApiResponse({
    status: 200,
    description:
      'The lines (possibly empty). With `month` the read is not capped; without it the newest 200. `membershipId` narrows to one employee of this company.',
  })
  @ApiResponse({ status: 400, description: 'membershipId is not a uuid' })
  list(
    @CurrentUser() user: RequestUser,
    @Query('month') month?: string,
    @Query('membershipId', new ParseUUIDPipe({ optional: true }))
    membershipId?: string,
  ): Promise<OffCycleLineView[]> {
    return this.offCycleService.list(user, month, membershipId);
  }
```
and add `ApiQuery` to the `@nestjs/swagger` import (`ParseUUIDPipe` is already imported). Confirm the pipe option shape with Context7 (`optional: true` is present in the installed 11.x source; state it in the hand-back). The pipe's UUID check is Nest's default ("all"); the smoke test below uses a real membership id to prove it accepts the ids this database mints. If it rejects one, stop and report (house trap: never a strict version).

**C3. DTO.** In `OffCycleLineView` add, after `membershipId`:
```ts
  @ApiProperty({
    format: 'uuid',
    nullable: true,
    description: "The employee's user id (for links and filters).",
  })
  employeeUserId!: string | null;
```
and after `status`: `acknowledged!: boolean` (`@ApiProperty({ description: 'True for a recovery whose employer-liability acknowledgment was given.' })`) and after `createdAt`: `updatedAt!: string` (`@ApiProperty({ description: 'When the line was last changed.' })`).

### Group T — specs whose subject changed (`src/payroll/payroll-offcycle.service.spec.ts`)

Narrowest edits only, never weaken an assertion; the tests below are wrong about the new requirement and change on purpose. Report each with `file:line`.
- **T1.** The `build()` monthStatus mock (about :178-190) gains `facts: jest.fn().mockResolvedValue({ today: opts.today ?? '2026-11-18', firstSalaryMonth: '2026-09', lockedMonths: new Set((opts.lockRows ?? []).map((r) => r.month)), salaryMonth: opts.salaryMonth ?? '2026-10', divisorConvention: 'fixed-26' })` (add `salaryMonth?: string` to `Opts`). `monthStatus` itself stays for the update tests.
- **T2.** The tx mock gets a handler **before** the final reject: `if (s.includes('from public.payroll_runs')) return Promise.resolve({ rows: opts.runRows ?? [] });` (add `runRows?: Array<{ id: string }>` to `Opts`).
- **T3.** The `memberRow` fixture gains `role: 'employee', status: 'active'` (the employee read is now one query that checks them in code).
- **T4.** `refuses a future month` (:294) and `refuses a month before the first payroll month` (:304) assert the **old** requirement. Replace them with the new one: a month other than the salary month is refused 409 `PAYROLL_NOT_SALARY_MONTH` with "Extra payments can only be added to October 2026" (and, being create tests, they no longer call `monthStatusFn`). Say so in the hand-back: the old tests are wrong about the new requirement (S4).
- **T5.** `refuses an employee with no effective structure` (:323): the message assertion becomes `toContain('has no salary set up for October 2026')`.
- **T6.** `refuses a locked month ... INSIDE the advisory tx` (:335): the month is the salary month in the test, so keep it asserting the in-tx 409 via `lockRows`; the `facts` mock must not list it as locked there (its `lockedMonths` comes from a separate option), otherwise the pre-check answers first.
- **T7.** Any other create/update test failing only because of the reworded locked message ("is locked.") gets the narrowest string edit.
Any other failure: stop and report.

## Verification (the build agent runs these and pastes the output)

1. `bun run build`, `bun run lint`. Clean. Paste the tails.
2. `bun run test -- src/payroll`. Paste the summary. The only expected fallout is Group T.
3. `wc -l src/payroll/payroll-offcycle.service.ts src/payroll/offcycle-validation.ts src/payroll/offcycle-rows.ts`. Expected about 440, under 300, under 300. Report any new file over 300.
4. Greps (paste):
   - `grep -rn "off-cycle line" src/payroll/payroll-offcycle.service.ts src/payroll/offcycle-validation.ts src/payroll/offcycle-rows.ts` shows only PATCH/DELETE-path messages and logger texts (28-9 owns them): no `create`, `list`, `loadActiveEmployee` or `assertAddableMonth` line.
   - `grep -rn "assertNoRunInProgress" src/payroll` shows the definition and the one call in `create`.
   - `grep -rn "validateTarget\|this.assertAmount\|this.toView" src/payroll` returns nothing.
5. Boot the app once (`bun run start` for a few seconds) to prove Nest resolves the graph. Paste the "Nest application successfully started" line.
6. **Migration (only after the owner says go; Fenzit-Be first, then Fenzit-dev only if the table exists):** apply `M1` with `apply_migration`. Then `execute_sql` on the same project:
```sql
-- Expect: new_index 1, old_constraint 0, indexdef contains lower(label)
select (select count(*) from pg_indexes where indexname = 'payroll_off_cycle_lines_business_key') as new_index,
       (select count(*) from pg_constraint where conname = 'payroll_off_cycle_lines_tenant_id_membership_id_month_label_key') as old_constraint,
       (select indexdef from pg_indexes where indexname = 'payroll_off_cycle_lines_business_key') as indexdef;
```
7. **Live smoke** (after the migration is applied and the BE runs locally against Fenzit-Be; dummy data; owner-approved; clean up what you create). Mint a token with `bun run super token` (see the repo's super-token script for its arguments), then with an admin of a test company that has an employee with a salary structure effective for the salary month `M` (read `M` from `GET /payroll/months/current` -> `runnableMonth`):
   - add for `M` with reason "Diwali Bonus" -> **201**; the view carries `employeeUserId`, `acknowledged`, `updatedAt`.
   - add `" diwali bonus "` for the same employee and `M` -> **409** `DUPLICATE_RESOURCE`, message `{Name} already has an extra payment called "diwali bonus" for {Month YYYY}`.
   - add for another month (the month before `M`, and the month after) -> **409** `PAYROLL_NOT_SALARY_MONTH` (or 422 if the owner picked it); a locked month -> **409** `PAYROLL_MONTH_LOCKED`; `"2026-13"` -> 422 (DTO).
   - insert a dummy `payroll_runs` row for `M` with status `queued` (Supabase MCP `execute_sql`, then delete it afterwards), add -> **409** `PAYROLL_RUN_IN_PROGRESS`, and no row was created; set it `completed`, add succeeds.
   - same idempotency key sent twice -> one row.
   - `GET /payroll/off-cycle-lines?month=M&membershipId=<id>` -> only that employee's lines; the same call with a malformed uuid -> **400**; with a real membership id of this database -> **200** (proves the pipe accepts our ids); with another company's membership id -> **200** and `[]`.
   - add with another company's membership id -> **422** "This person is not an active employee.", never 404, no name.
   - delete every line the smoke created (DELETE route) and any dummy run row.

## The owner's manual check (after the build, before tests are written)

Use Swagger at `/api/docs` against the backend running locally, with the test company's admin token. Today is 3 December 2026; use the salary month the company is on (`GET /payroll/months/current` shows it as `runnableMonth`).

1. **Add works.** `POST /payroll/off-cycle-lines` with an employee's `membershipId`, the salary month, reason "Diwali Bonus", amount 5000. You should get 201 and a line with `employeeUserId`.
2. **A twin in another letter case is refused.** Send the same again with reason " diwali bonus " and a new idempotency key. You should get 409 with the words "already has an extra payment called".
3. **Wrong month is refused.** Send the same with last month, then next month. You should get "Extra payments can only be added to {salary month}". A month that is already locked should say "{Month} is locked."
4. **A run in progress blocks it.** Ask me to create a queued run row for the month (or start a run and add while it is running). The add should say "Payroll is running for {Month}. Try again once it finishes." Nothing is added.
5. **A different employee with the same reason is fine.** Add "Diwali Bonus" for a second employee: 201.
6. **The list and the filter.** `GET /payroll/off-cycle-lines?month={salary month}` shows both employees. Add `&membershipId={first employee}`: only that employee. Put `abc` as the id: 400.
7. **Other company.** With another company's membership id: the add says "This person is not an active employee." and the list is empty. Nothing from the other company ever shows.
8. **Edit still behaves as before.** `PATCH` one staged line's amount: it works as it did (the new month rule for edit comes in 28-9).

## Intended tests (named only; written after the owner confirms it works)

Test-writing mindset: requirement behaviour, boundaries, failure paths, tenant isolation. Fix the code, never weaken an assertion.

- Boundaries on the salary-month rule: the salary month accepted; the month before, the month after, a locked month, a far-future month and a malformed month refused.
- Case-insensitive duplicate: "Diwali Bonus" then " diwali bonus " refused 409; two different employees with the same reason both accepted (also asserted against the real index in the DB test).
- Run in progress (`queued`, `running`) refuses and leaves no row; a `completed` run does not block; the key is taken before the run read.
- Double submit with the same idempotency key creates one row.
- Filter: one employee's lines only; another company's membership id returns an empty list, never another company's rows; month read returns more than 200 rows; without `month` the cap stays.
- Employee refusals: removed, invited, company-admin member each refused "not an active employee"; another company's id gets the generic sentence and no name.
- Tenant isolation and the 403 without `payroll.config` stay covered.
- `assertNoRunInProgress` and `assertAddableMonth` unit tests (28-8 and 28-9 rely on the first).

## Hand-back from the build agent

- Step 0 output (both `git status` outputs, `git log`, migrations tail, `wc -l`, symbol greps, the live SQL result for Fenzit-Be and the Fenzit-dev check).
- M1 created; M2 applied or "not yet, waiting for consent" (paste the MCP result and the Verification 6 query output).
- Each edit — M1, V (V1-V5), R, E1, S1-S7, C1-C3, T1-T7 — marked "done" or "stopped: <why>".
- Verification 1-7 output; the Context7 lookup result for `ParseUUIDPipe` `optional`; any fallout specs (`file:line`, with the kind).
- The real `wc -l` of the three files.
- Anything surprising.

## Done when

- All edits are in, builds and payroll suites are green, and Verification 1-5 are clean.
- The owner has answered D3, applied (or consented to) the migration, run the manual check and confirms it works.
- Then come the intended tests, `/bmad-code-review`, and a commit in fenzit-be, each only with the owner's consent. Migration SQL and code go in the same fenzit-be commit.
- Orchestrator: rewrite ledger line 1302 (D9), add the sprint-status note, and tell 28-8/28-9 that `assertNoRunInProgress`, `assertEditableMonth`, `loadActiveEmployee`, `assertMonthUnlocked` (all in `offcycle-validation.ts`) and `LineRow`, `LINE_COLUMNS`, `toView`, `employeeNames`, `isUniqueViolation` (in `offcycle-rows.ts`) exist with the signatures above.

## Release note

Additive BE change plus one index swap; no breaking shape change. Cross-repo order: this story is `fenzit-be` only; `fenzit-app` and the web are untouched (the web ships later in 28-13).

**Deploy order:**
1. **Migration first** (Supabase MCP `apply_migration`, owner consent): Fenzit-Be, then Fenzit-dev only if its table exists (D2). Old code keeps working on the new index (`23505` already maps to `DUPLICATE_RESOURCE`; it is only stricter).
2. **Then the BE deploy.** New code needs nothing from the migration to boot, but the case-insensitive refusal is only complete with it.
3. Needs 28-3 live (`facts`, salary month). 28-6's calendar-drop migration is independent; the two sort in either order.
4. Old web: only reads lines; unaffected (it ignores the three new fields and never writes).

**For the orchestrator, not the build agent. New text for `deferred-work.md:1302`'s BE half:** "BE half DONE — `GET /members` and `GET /members/:userId` already return `membershipId` (`company-members.ts:12,133`, pinned in `members.service.spec.ts:528`); 28-7 adds no members change. Remaining owner: 28-13 (WEB: declare `membershipId` on `MemberRow`, then the add/edit/cancel intents)."

## Plan review

Fresh-context adversarial review, 2026-12-03: no blockers, 12 findings, patches folded into the Decisions above. The memo marked six findings with `(review #N)`; the other six were folded without a number, so their numbers here are reconstructed (marked `*`). Dispositions use the four house options. Rows 13 onward are found during this rewrite.

| # | Finding | Disposition |
|---|---|---|
| 1 | Status/code for "not the salary month": the existing code is 409 everywhere, XP-1 says 422. | **Ask owner (D3, OPEN).** Recommended 409 with the existing code. Edits are written for 409; the single `throw` in `assertAddableMonth` (V3) changes if 422. |
| 2 | Check order: a locked month must answer "locked", not "wrong month". | **Fix now.** D3 and V3: locked first, then salary month; in-tx lock check kept as the race guard. |
| 3 | The service will not reach 330 lines after the split. | **Accept with reason.** Lands near 440, over the 300 rule until 28-9 moves `update`/`remove` out; owner 28-9 (its D1). |
| 4 | Splitting the month rule could change PATCH behaviour by accident. | **Fix now.** `assertEditableMonth` moved unchanged, used only by `update`, deleted by 28-9 (D5, V1). |
| 5* | The existing spec's tx mock rejects unknown SQL and the monthStatus mock has no `facts`. | **Fix now.** Group T: `payroll_runs` handler, `facts` mock, `memberRow` fixture, rewritten old-rule tests. |
| 6* | PATCH can still re-target to an older unlocked month and ignores a run in progress until 28-9. | **Ledger with owner 28-9** (D5); consciously accepted until then (pre-launch, no console writes). |
| 7 | PostgREST `max_rows` (1000) still caps an uncapped month read silently. | **Accept with reason.** A company would need over 1000 extra payments in a month; revisit if 28-13 needs paging. |
| 8 | The run-in-progress check cannot stop a run enqueued just after the add commits; a wedged run blocks adds. | **Accept with reason.** The engine's captured-id flip keeps the line staged; a re-run reclaims a wedged run; copy says "once it finishes", not "in a moment". |
| 9* | Ledger entry `deferred-work.md:1302` is stale (BE half already done). | **Fix now (D9).** Orchestrator edits the ledger; new text in the Release note. |
| 10* | `test/payroll-journey.e2e-spec.ts` stages lines into 2026-09..11 and goes red. | **Ledger with owner 28-18** (already red on main, ledger line 1797). |
| 11* | Dropping and re-creating the unique key takes a short table lock. | **Accept with reason.** Pre-launch, live table has 0 rows; one migration transaction, new index first, so no moment without a key. |
| 12* | Malformed `membershipId` answers Nest's default 400, not the house 422 used for `month`. | **Accept with reason** (D7): additive filter, the web validates the id before sending. |
| 13 | **Correction / ask owner.** XP-1 and the memo say apply the migration to "BOTH Supabase projects". Fenzit-dev has **no `payroll_off_cycle_lines` table** (SELECT-checked 2026-12-03), so the migration fails there; plan 28-4 also says Fenzit-dev is stale and not touched. | **Decided 2026-12-03 (owner: best decision):** skip Fenzit-dev; Fenzit-Be only. Step 0 still re-checks. |
| 14 | **Correction.** Memo cited `company-members.ts:12` (path was incomplete; the mapper line is 133 too). Real path `src/common/members/company-members.ts:12,133`. | **Fix now** (Ledger scan). |
| 15 | **Correction.** Memo cited `lock-gate.ts:107` for the run-in-progress refusal; it is at `lock-gate.ts:109-112` (the `if (input.runInFlight)` block; the `runInFlight` field is `:31`). | **Fix now.** Not used as an edit anchor. |
| 16 | **Correction.** XP-7 marks "the single-member route maps `membershipId`" as UNVERIFIED. Verified: `getMember` -> `findCompanyMember` -> `listCompanyMembers`, the same mapper (`company-members.ts:162-170`, `:133`). Nothing to add BE-side. | **Fix now** (Ledger scan; XP-7 can drop the caveat). |
| 17 | **Correction.** Memo said the live table had "0 duplicate groups". It also has **0 rows** (2026-12-03), so the new key cannot fail; the plan states both. | **Fix now.** |
| 18 | **Correction.** Memo treated its dependency 28-3 as not yet built; 28-3 and 28-4 are built (HEAD `ef442b1`). `facts()` exists at `payroll-month-status.service.ts:66`. 28-6's migration `20261204000001` does not exist yet; ours sorts after it. | **Fix now.** Step 0 checks the tail either way. |
| 19 | **Found:** D6 asks for `{Name} is not an active employee.` but today's membership read filters on role and status, so a non-employee returns no row and no name. | **Fix now.** `loadActiveEmployee` reads once tenant-scoped, checks role/status in code, generic sentence for an id outside the company (V4). Derived from XP-1 AC 8; no scope change. |
| 20 | **Found:** `assertMonthUnlocked` is shared by add, update and cancel, so its reworded message also appears on PATCH/DELETE. | **Accept with reason.** Same code and status, copy only, and plainer; 28-9 rewords the rest. Recorded in D5. |
| 21 | **Found:** Nest's default `ParseUUIDPipe` check ("all") is stricter than the house `IsUUID('loose')`; a hand-made non-RFC membership id would get 400. | **Accept with reason.** Membership ids are minted by the database (v4); the live smoke proves a real id passes; stop-and-report if not. |
| 22 | **Found:** memo task T6 had the build agent write the ledger and sprint-status note; both are outside the BE repo. | **Fix now.** Moved to the orchestrator (Done when, Release note). |

## Code Review

### 2026-12-04
Code review complete: 0 decision-needed, 11 patch (all applied), 2 defer (28-9, 28-18), 10 rejected.

- [x] [Review][Patch] The create summary and class doc still said "in an unlocked month" while the route now takes only the salary month; updated, with the three month gates named. [src/payroll/payroll-offcycle.controller.ts:32]
- [x] [Review][Patch] `employeeName` is `string | null` but its `@ApiProperty` lacked `nullable: true`, so generated clients typed it as always present. [src/payroll/dto/payroll-offcycle.dto.ts:120]
- [x] [Review][Patch] `acknowledged` claimed to record consent while the column is written from the amount's sign; the description now says exactly what it means. [src/payroll/dto/payroll-offcycle.dto.ts:139]
- [x] [Review][Patch] An amount past `numeric(18,2)` (e.g. 1e17) reached Postgres and became a 500; `assertAmount` now refuses it 422 and a test pins it. [src/payroll/offcycle-validation.ts:29]
- [x] [Review][Patch] The list carried a third copy of the month regex; it now uses `assertMonthShape`, so reads and writes cannot drift. [src/payroll/payroll-offcycle.service.ts:170]
- [x] [Review][Patch] On the now-uncapped month read, `employeeNames` sent every duplicate id in one request; it de-duplicates and reads in chunks of 100. [src/payroll/offcycle-rows.ts:106]
- [x] [Review][Patch] The create audit logged the untrimmed label while the row stores the trimmed one; the audit now matches the row. [src/payroll/payroll-offcycle.service.ts:150]
- [x] [Review][Patch] The rewritten duplicate message was asserted nowhere; the 23505 test now pins the exact name, trimmed label and month. [src/payroll/payroll-offcycle.service.spec.ts:383]
- [x] [Review][Patch] The run-gate tests could not see the status predicate (the mock returned rows for any run query); they now assert the SQL text and params. [src/payroll/payroll-offcycle.service.spec.ts:650]
- [x] [Review][Patch] Replacing the old create month tests removed the only coverage of the PATCH month bounds; added an update-path future-month case that runs until 28-9 replaces the rule. [src/payroll/payroll-offcycle.service.spec.ts:527]
- [x] [Review][Patch] `PAYROLL_NOT_SALARY_MONTH`'s doc still described only the run refusals; it now names the 28-7 add refusal. [src/common/enums/error-code.enum.ts:172]
- [x] [Review][Defer] The case-insensitive twin lives in a unique index no unit test can evaluate; the live smoke proved it and the real-DB journey rewrite owns the permanent check. **Owner: 28-18** (ledger line 1797). [supabase/migrations/20261204000002_extra_payments_unique_key.sql:13]
- [x] [Review][Defer] PATCH still accepts an older unlocked month (and a later month than the salary month) and keeps its own duplicate copy; plan D5 deliberately leaves PATCH/DELETE to 28-9. **Owner: 28-9.** [src/payroll/payroll-offcycle.service.ts:239]

**Rejected**

- `false` — "update/remove need the run-in-progress check now": plan D5 keeps PATCH/DELETE behaviour until 28-9; the enum comment records it.
- `false` — "`tenantToday` duplicates `PayrollClock`": moved unchanged from the old `validateTarget`, used only by `assertEditableMonth`, which 28-9 deletes.
- `false` — "empty `membershipId=` answers 400": no caller sends an empty filter; the console omits the parameter when cleared.
- `false` — "a failed names read should fail the list": pre-existing best-effort display behaviour; names never gate a decision.
- `false` — "the migration needs a duplicate pre-flight / `if exists` / inner-spacing normalisation": the constraint name and 0 rows / 0 duplicate groups were verified live before applying, Fenzit-dev is skipped, and the rule is letter case only.
- `false` — "the zero and acknowledgment copy still say off-cycle": 28-8 D7 rewrites both sentences by design.
- `false` — "PATCH's duplicate copy and 409 text are stale": 28-9 owns them with the rest of the PATCH copy.
- `false` — "`acknowledged` should record who consented": the column has meant the line's sign since 23-9; the DTO now says so.
- `false` — "an active company admin gets 'not an active employee'": plan D6 fixes that exact sentence for role or status.
- `false` — "the add route should take the advisory key at run enqueue": accepted race in D4; the engine's captured-id flip keeps the line staged.
