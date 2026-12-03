---
title: '28-10 — Extra payments: repeat every month (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev (plan review 2026-12-03, no blockers; patches folded in)'
category: 'BE'
repo: 'fenzit-be (one migration + code)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md (story table, row 28-10)'
context:
  - 'specs/XP-9-repeat-an-extra-payment-every-month.md (BE slice): AC 1, 3-7, 8, 9, 11, 12; API contract deltas; Risks'
  - 'specs/XP-3-recover-money-from-an-employee.md: the "more than pay" block, run per month'
  - 'specs/XP-4-edit-cancel-or-correct-a-line.md: the cancel and audit pattern'
  - 'plan-28-7-be-extra-payments-table-change-and-add.md: D1 (`repeat_group_id` lands here), D3 (409 `PAYROLL_NOT_SALARY_MONTH`), D4 (`assertNoRunInProgress`), D6 (copy), D7/D8 (view fields, `offcycle-validation.ts`, `offcycle-rows.ts`)'
  - 'plan-28-8-be-extra-payments-recovery-rules.md: D3/D10 (`assertRecoveryFits` contract, `null` return), D1 (`storedTag`), D5 (sorted keys)'
  - 'plan-28-9-be-extra-payments-edit-and-cancel.md: D5/D7 (cancel recovery copy, `insertAuditRows`, in-tx `for update` re-read), D1 (the services split)'
  - 'Supabase project pnlvreaijzslfymlnoti (Fenzit-Be). Fenzit-dev is stale (no `payroll_off_cycle_lines` table) and is NOT touched.'
---

# Plan — 28-10 Extra payments: repeat every month

Status: drafted and **reviewed 2026-12-03** (fresh-context adversarial review: no blockers, 5 majors, 12 minors; patches folded in, see Plan review). Build only after 28-7, 28-8 and 28-9 are built and the owner says go.
Size: S-M (one column, one batch create, one group cancel, three view fields). BE only; the web half is 28-14.

## What this story does

- **Repeat on add.** `POST /payroll/off-cycle-lines` accepts an optional `repeatMonths` (whole number, 2 to 12, counting the first month). Saving creates that many **separate, independent Staged lines**, one per consecutive month starting at the current salary month, with the same reason, amount and tag. They share a group id and nothing else. The response is `{ lines: [...] }`; without `repeatMonths` the single-line response is unchanged.
- **All or nothing, month named.** All months are checked and written in **one transaction**. If any month fails, nothing is saved and the message names the month: a locked or run-in-progress month, a reason that already exists, or a recovery that is more than that month's pay.
- **Cancel remaining months.** `DELETE /payroll/off-cycle-lines/repeat-groups/:groupId` removes every still-Staged line of the group in one transaction. Applied lines stay. One audit row, written in the same transaction.
- **Three new fields on every line view:** `repeatGroupId`, `repeatSummary` (last month, how many Staged lines are left, the next Staged month) and `employeeLeftOn` (the exit date, when a Staged line's month starts after it).
- **One migration:** `repeat_group_id uuid null` and an index on it. Applied to Fenzit-Be before the code deploys.

Nothing is visible to the owner yet (28-14 is the dialog and the tab). Release order: BE 28-7 -> 28-8 -> 28-9 -> **BE 28-10** -> 28-11 -> 28-12. Additive: a new optional field, a new route, new response fields.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. Touch nothing else, including every file under `artifacts/`.
2. Bun only (`bun run ...`). Never npm, yarn or pnpm. Never commit `bun.lock`.
3. **Do not write new tests.** House rule: build, the owner confirms it works, then tests. The only spec edits allowed are the changed expectations listed in Verification 2.
4. Do not commit or push. Do not edit `sprint-status.yaml`. The owner commits after `/bmad-code-review`.
5. Ponytail style: the smallest change that does exactly what is listed. No extra refactors or renames.
6. Keep every file under about 300 lines.
7. NestJS and pg APIs: use only what the repo already uses (`HttpException`/`ConflictException`/`NotFoundException`/`UnprocessableEntityException` from `@nestjs/common`, `tx.query` on the pg `PoolClient`, class-validator decorators already used in `payroll-offcycle.dto.ts`). If anything new is needed, look it up in Context7 first and say so. No new libraries.
8. User-facing copy says "Employee", never "Technician". Internal ids (`technician`, `technicianApp`) stay.
9. Raw `tx.query` returns pg `date` columns as JS `Date` objects. Cast every date you read through `tx.query` with `::text`. (The supabase-js reads already return strings.)
10. If a Find text, line anchor or named symbol is not where this plan says, **stop and report**. Do not improvise. 28-7, 28-8 and 28-9 are not built when this plan is written, so their names are taken from their plans; Step 0 checks them.

## Ledger scan (house rule)

`deferred-work.md` was scanned on 2026-12-03 for 28-10, 28-14, "repeat", "recurring", `repeat_group_id` and `off-cycle-lines`.

| Ledger item | Decision |
|---|---|
| Line ~1797 (Epic 28 payroll backend): `test/payroll-journey.e2e-spec.ts` pins the old contract. **Owner: 28-18.** | Not fixed here. The orchestrator adds one line to the 28-18 entry: the journey must also cover repeat create, group cancel and the leaver flag (Done when). The suite skips without a real DB. |
| Line ~1302 (off-cycle writes not in the console). BE half done by 28-7; web half is 28-13. | Nothing owed here. |
| Sprint line 26-12 (recurring off-cycle amounts) | Superseded by XP-9 (owner decision, 2026-12-03). This story is its BE half. Nothing to carry. |
| No other entry names 28-10 or repeat. | None owned here. |

New ledger lines this story creates (the orchestrator writes them, see Done when): the web needs History-tab labels for the two new audit actions (**owner 28-14**); and `employeeLeftOn` flags only an exit date, while the run also skips an Employee who is not active, has no joining date or joins after the month, with no visible reason (**owner 28-14**: add a reason or surface it).

## Decisions (with reasons)

| # | Decision | Reason |
|---|---|---|
| D1 | **One small migration** `20261204000003_extra_payments_repeat_group.sql` (sorts after 28-7's `20261204000002`): `add column repeat_group_id uuid null` and `create index payroll_off_cycle_lines_repeat_group_idx on (tenant_id, repeat_group_id) where repeat_group_id is not null`. No foreign key: a group id is only a shared label, there is no group table. Applied through the Supabase MCP to **Fenzit-Be only**, before the BE deploy, with the owner's consent. (XP-1 F-11 asked for one migration for all Epic 28 schema; 28-7 D1 already split the column out, as the epic table says. Accepted.) | The group is a fact about the rows, so a cancel finds them without the client listing ids (XP-9 layer table). The live table has 0 rows (checked 2026-12-03), so the add is instant. |
| D2 | **New files `offcycle-repeat.service.ts`** (`PayrollOffCycleRepeatService`, `create(user, dto)`, the batch, about 150 lines) **and `offcycle-repeat-cancel.service.ts`** (`PayrollOffCycleRepeatCancelService`, `cancelGroup(user, groupId)`, about 140 lines), so neither nears 300 (stop and split further if `wc -l` passes 280). Constructor takes `SupabaseClientFactory`, `PgPoolFactory`, `PayrollMonthStatusService` (the shape 28-9 gave the other two services). The controller injects both and **branches in `create`**: `dto.repeatMonths === undefined` -> the existing `PayrollOffCycleService.create`, otherwise the repeat service. `payroll.module.ts` gains two providers. Pure helpers go in a new `offcycle-repeat.ts`. | The ~300-line rule; the single-line path stays untouched. |
| D3 | **Months.** `repeatMonths(first, count)` returns `count` consecutive months starting at `first`, using `nextMonth` from `run-window.ts`. `first` is `dto.month`. The first month must be the current salary month, through 28-7's `assertAddableMonth(facts, first)` (locked -> 409 `PAYROLL_MONTH_LOCKED`; not the salary month -> 409 `PAYROLL_NOT_SALARY_MONTH`, as 28-7 D3 decided; XP-9 still says 422, 28-7's decision wins). **Months after the first are not checked against the salary month** (that is the one place a future month is allowed, FR-6 amended). A single, non-repeated line for a future month is still refused by 28-7. | XP-9 decision and AC 6. |
| D4 | **Count rule.** The DTO field is `@IsOptional() @IsInt() @Min(2) @Max(12)` with one message: "Repeat for 2 to 12 months. To add it for one month only, leave Repeat off." The global pipe answers 422. `repeatMonths: null` is treated as absent. 0, 1, 13, 2.5, "abc" and "" all fail (XP-9 AC 3). | Plain copy; the pipe already returns 422. |
| D5 | **Check order, in full (create):** 1 `requireTenant`; 2 `assertAmount`, `assertLabel`, `assertMonthShape` (28-7/28-8 functions; the forced-`bonus` tag via 28-8's `storedTag`); 3 `assertAddableMonth(facts, first)`; 4 `loadActiveEmployee(..., first)` (not an active employee 422; no salary set up for the first month 422); 5 in the tx: sorted advisory keys for **all** months (ascending, the one global order every multi-key taker uses), one lock query for **all** months (`select month from payroll_month_locks where tenant_id = $1::uuid and month = any($2::text[]) order by month limit 1`; found -> 409 `PAYROLL_MONTH_LOCKED`, "{Month} is locked.", naming it; pre-28-4 data can leave a later month locked), `assertNoRunInProgressIn(tx, tenantId, months)` (one query, `month = any(...)`, the 28-7 sentence naming the first month found), the duplicate pre-check (D6), `assertRecoveryFits(tx, tenantId, membershipId, month, { add: [{ amount }] })` for **each** month (the helper returns `null` when no negative line is in play, 28-8 D10), then the insert; 6 post-commit audit. Effective-dated salary structures only move forward, so a structure that exists for the first month exists for every later one; the structure is checked once, at the first month, by step 4, and the per-month recovery check reads each month's own structure (a conscious improvement on XP-9 Risks, which said "today's structure"; accepted). | XP-9 "all months checked in one transaction"; 28-8 D5 (sorted keys). |
| D6 | **Duplicate pre-check, month named.** Inside the keyed tx, one query: `select month from payroll_off_cycle_lines where tenant_id = $1 and membership_id = $2 and month = any($3::text[]) and lower(label) = lower(btrim($4)) order by month limit 1`. Found -> 409 `DUPLICATE_RESOURCE`, `{Name} already has an extra payment called "{label}" for {Month}` (28-7 D6 wording, Month from `monthLabel`). The 28-7 unique index stays the backstop: a `23505` that gets past the pre-check answers the same 409 with "in one of these months" in place of the month. The pre-check is race-free because every writer of these months (create, edit, cancel, this) holds the month's advisory key. | AC 4: the message names the month. A 23505 does not say which month in a portable way. |
| D7 | **One insert, one group id.** `with g as (select gen_random_uuid() as id) insert into payroll_off_cycle_lines (tenant_id, membership_id, month, label, amount, tag, acknowledged, created_by, repeat_group_id) select $1::uuid, $2::uuid, m.month, btrim($4), $5::numeric, $6, $7::boolean, $8::uuid, g.id from g, unnest($3::text[]) as m(month) returning ${LINE_COLUMNS}` (28-7's column list, plus `repeat_group_id`; every parameter is cast). `acknowledged = amount < 0` and `tag = storedTag(amount, dto.tag)`, as for a single line. `RETURNING` order is not guaranteed, so the rows are sorted by month in code. | One statement keeps the group whole; no library needed for the id. |
| D8 | **Idempotency (NFR-3)** is already on the route (`IdempotencyInterceptor`): the same key and body replays the stored `{ lines }`; the same key with a different body is 422. No new code. **A replay returns the stored body as it was**, so after a partial cancel a retry of the original POST within 24 hours returns lines that no longer exist, with the old `repeatSummary` (accepted, as for every idempotent route; 28-14 refetches after a save). A concurrent double submit under one key runs twice, and the loser gets the duplicate 409. | XP-9 "one key covers the whole batch". |
| D9 | **View fields (additive).** `OffCycleLineView` gains `repeatGroupId: string \| null`, `repeatSummary: { lastMonth: string; stagedLeft: number; nextStagedMonth: string \| null } \| null` and `employeeLeftOn: string \| null`. **Beyond the spec's two fields:** XP-9 AC 1 ("Repeats until April 2027") and AC 8 ("Cancel the 4 remaining ... January to April 2027?") need `repeatSummary`, and a one-month tab list cannot derive it. The summary comes from one aggregate read, `repeatSummaries(pg, tenantId, groupIds)` in `offcycle-repeat.ts` (grouped by `repeat_group_id`, `max(month)`, a staged count, `min(month) filter (where status = 'staged')`), called by `list`, by the batch create (computed in memory from its own rows, no read), and by `update` (28-9's service, one line). `repeatSummary` is `null` for a line with no group. `employeeLeftOn` is set only when the line is `staged`, the employee has an `exit_date`, and `{month}-01` is after it (the run skips that line as an orphan); otherwise null. It needs `memberships.exit_date` (as text) in the name lookup 28-7 already does. | XP-9 API contract and AC 1, 8, 9; self-consistent writes and reads (house rule). |
| D10 | **Group cancel rules.** Pre-tx: read the group's lines (admin client, tenant-scoped): none -> 404 `RESOURCE_NOT_FOUND`, "No repeating extra payment with that id in your company" (same for another company's id, no leak); none Staged but some exist -> 422 "Nothing is left to cancel: every month of this repeat is already on a payslip."; a repeated DELETE after success, or a group emptied between the read and the tx, answers 404 (accepted: the web treats 404 on this route as already cancelled) In the tx: advisory keys for the Staged months, sorted; fresh `select ... for update of l` of the group's Staged lines joined to `memberships` and `users` (zero rows -> 404, as above; **every fresh month must be in the keyed set**, else 409 `OFFCYCLE_LINE_CHANGED` "This repeat was changed while you were cancelling it. Reload and try again.", because a PATCH can re-target a line to a month whose key is not held, and no key is taken out of order); a Staged line in a **locked** month -> 409 `PAYROLL_MONTH_LOCKED` "{Month} is locked." (until 28-11 a stray can exist; after it, no); `assertNoRunInProgressIn` for the months; **recovery re-check** for each **positive** line with `assertRecoveryFits(..., { excludeLineId })`, refused with 28-9's removal copy naming the month (an earning cancelled out from under existing recoveries, 28-9 D5; **a conscious addition to XP-9's DELETE contract**, which lists no 422, kept for consistency with single cancel, and 28-14 shows the BE copy verbatim and cancels the recoveries first; the helper takes one `excludeLineId`, so two group lines of the same employee and month, which the unique key allows only with different labels after a PATCH, are an accepted edge); `delete ... where id = any(...) and status = 'staged' returning ...`; then `insertAuditRows(tx, logger, { action: 'payroll.offcycle_repeat_cancelled', targetUserIds: [distinct employee user ids], details: { groupId, label, cancelledIds, months, total, employeeIds } })` (`insertAuditRows` writes **one row per target user**: one row for the usual single-employee group; a group whose lines were moved to another Employee by a PATCH writes one per Employee, accepted; it writes nothing for an empty target list, which cannot happen here because a 404 or 422 came first) in the same tx, so a failed audit rolls the cancel back (28-9 D7). `total` is the sum of the cancelled amounts (rupees, two decimals). Response 204. The removal copy comes from 28-9's `rethrowRemovalRefusal(error, name, month)` in `offcycle-rows.ts` (28-9 B5 builds it there; this story only imports it and never edits 28-9's files for it). | XP-9 AC 8, 11, 12; XP-4 audit pattern; XP-3 "removing an earning ... refused the same way". |
| D11 | **Audit on create.** A batch writes **one** audit row, `payroll.offcycle_repeat_staged`, post-commit and best-effort (`writeAuditRow`, as single create does), target the employee, details `{ groupId, label, amount, tag, acknowledged, firstMonth, lastMonth, count, total }`, where `tag` is the **stored** tag (`storedTag(...)`, the mistake 28-8 C3 corrected). A single line keeps `payroll.offcycle_staged`. Twelve History rows for one action would be noise. The web needs labels for both new actions (**owner 28-14**). | XP-9 AC 8 shows "one entry" for cancel; the same logic for create. |
| D12 | **A repeat that runs past the employee's exit date is allowed.** The leaver flag (`employeeLeftOn`) shows on those lines and the lock waits for them (28-11). Not refused at create. | XP-9 AC 9 builds the flag for exactly this; refusing would also block a legitimate "pay until the notice ends" case. Accepted. |
| D13 | **Group members are ordinary lines.** Edit, cancel and the run treat each exactly like any other line (XP-9 AC 7). 28-9's PATCH may re-target one line to the salary month or change its employee; a re-target that collides with the group's own reason is a duplicate 409, and a mixed-employee group is handled because group cancel works per line. No group rule is added to PATCH. Accepted. | Smallest change; the group is only a handle for "cancel the rest". |
| D14 | No new response code; the new 422 and 409 reuse existing codes. `PAYROLL_RUN_IN_PROGRESS` doc comment already covers edit and cancel (28-9). | Smallest complete change. |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
ls supabase/migrations | tail -3
ls src/payroll | grep -E "offcycle-(validation|rows|gross|update|cancel)"
grep -n "export.*\(assertAddableMonth\|assertMonthUnlocked\|assertNoRunInProgress\|loadActiveEmployee\|assertRecoveryFits\|storedTag\|assertMonthShape\)" src/payroll/offcycle-validation.ts
grep -n "export" src/payroll/offcycle-rows.ts
grep -n "LINE_COLUMNS" -r src/payroll | head -5
grep -n "export function nextMonth" src/payroll/run-window.ts
grep -n "Idempotency\|@Post\|@Delete\|@Patch" src/payroll/payroll-offcycle.controller.ts
grep -n "PayrollOffCycle" src/payroll/payroll.module.ts
grep -n "RECOVERY_MORE_THAN_PAY\|rethrow\|RECOVERY" src/payroll/offcycle-cancel.service.ts
grep -n "export async function insertAuditRows" src/common/members/audit-rows.ts
wc -l src/payroll/payroll-offcycle.service.ts src/payroll/offcycle-validation.ts src/payroll/offcycle-rows.ts src/payroll/payroll-offcycle.controller.ts src/payroll/payroll.module.ts
```

And, read-only through the Supabase MCP on **Fenzit-Be** (`pnlvreaijzslfymlnoti`): the column list of `public.payroll_off_cycle_lines`, its indexes, and its row count.

Paste all output in the hand-back under "Before". Expected:

- The newest migration file is `20261204000002_...` (28-7). If 28-7 is not built, **STOP**.
- `offcycle-validation.ts`, `offcycle-rows.ts`, `offcycle-gross.ts`, `offcycle-update.service.ts`, `offcycle-cancel.service.ts` exist (28-7, 28-8, 28-9 built), and every named function is exported. **If any is missing, STOP and report:** those stories come first.
- `repeat_group_id` is **not** in the live column list. The live table has the 28-7 unique index `payroll_off_cycle_lines_business_key` and `payroll_off_cycle_lines_tenant_month_status_idx`. Row count is small (dummy data).
- `rethrowRemovalRefusal` must be exported from `offcycle-rows.ts` (**if it is missing, STOP**: 28-9 owns it). Report (do not decide) the exact signature of `loadActiveEmployee` and `toView` as built (D9 extends both).
- Reference counts on today's code (before 28-7/28-8/28-9): controller 138 lines, module 74. Report the new numbers and carry on if the symbols are present.

Stop conditions: any symbol above is absent; `repeat_group_id` already exists; either `payroll_off_cycle_lines_business_key` is missing live (28-7's migration not applied); a new file would pass ~300 lines.

## Edits

All paths are under `src/payroll/` unless stated. Symbols and shapes, not pasted blocks, because 28-7/28-8/28-9 change the surrounding text. Anchor on the symbol.

### Group M — migration

**M1. Create** `supabase/migrations/20261204000003_extra_payments_repeat_group.sql` with exactly:

```sql
-- Story 28-10: a repeated extra payment is one line per month; the lines of
-- one repeat share a group id so "Cancel remaining months" can find them.
-- The group id is only a shared label (no group table, no foreign key).
-- The live table is tiny, so adding a nullable column is instant.

alter table public.payroll_off_cycle_lines
  add column repeat_group_id uuid null;

create index payroll_off_cycle_lines_repeat_group_idx
  on public.payroll_off_cycle_lines (tenant_id, repeat_group_id)
  where repeat_group_id is not null;
```

**M2. Apply** with `apply_migration` (name `extra_payments_repeat_group`, query = the file's full content) to Fenzit-Be, **only after the owner's consent**, and **before the BE deploy**. Fenzit-dev has no such table; do not touch it. If it fails, **stop and report the error**; do not edit the SQL to make it pass. MCP registers its own timestamp (drift accepted, as in 28-6 D5).

### Group P — new file `offcycle-repeat.ts` (pure helpers, plus the one summary read)

**P1.** Exports:

```ts
export const MIN_REPEAT_MONTHS = 2;
export const MAX_REPEAT_MONTHS = 12;

/** `count` consecutive months starting at `first` (YYYY-MM). */
export function repeatMonths(first: string, count: number): string[]

/** The exit date when a STAGED line's month starts after it (the run skips
 *  that line as an orphan), else null. `exitDate` is YYYY-MM-DD or null. */
export function employeeLeftOn(
  exitDate: string | null,
  month: string,
  status: string,
): string | null

export interface RepeatSummary {
  lastMonth: string;
  stagedLeft: number;
  nextStagedMonth: string | null;
}

/** One grouped read: group id -> summary. Tenant-scoped, SQL aggregates (no
 *  row cap). Empty input returns an empty map without a query. */
export async function repeatSummaries(
  pg: PgPoolFactory,
  tenantId: string,
  groupIds: string[],
): Promise<Map<string, RepeatSummary>>

/** One query: refuse 409 PAYROLL_RUN_IN_PROGRESS if any of the months has a queued or running run (the 28-7 sentence, naming the first). */
export async function assertNoRunInProgressIn(
  tx: PoolClient,
  tenantId: string,
  months: string[],
): Promise<void>

/** The same summary computed from rows already in hand (the batch create). */
export function summaryOf(
  rows: { month: string; status: string }[],
): RepeatSummary
```

`repeatMonths` uses `nextMonth`. `repeatSummaries` runs, inside `pg.withTransaction`:

```sql
select repeat_group_id::text as group_id,
       max(month) as last_month,
       (count(*) filter (where status = 'staged'))::int as staged_left,
       min(month) filter (where status = 'staged') as next_staged_month
  from public.payroll_off_cycle_lines
 where tenant_id = $1::uuid and repeat_group_id = any($2::uuid[])
 group by repeat_group_id
```

Wrap a failure in the house 500 (`internalError`). Keep the file under ~90 lines.

### Group V — view and row mapping (`offcycle-rows.ts`, `dto/payroll-offcycle.dto.ts`)

**V1.** Add `repeat_group_id` to `LINE_COLUMNS` and to `LineRow` (nullable string), so every select and `returning` list that uses `LINE_COLUMNS` carries it. If a list still spells its columns out (the `list` select), add it there.

**V2.** The employee lookup that feeds `toView` (28-7's `employeeNames` and `loadActiveEmployee` result) also returns `exitDate`: select `memberships.exit_date` (cast to text on a `tx.query` read; supabase-js already returns a string). `toView(row, employee, summaries)` (the third argument is **required**: a `Map`, empty when no line has a group; callers are `list`, the batch create and 28-9's `update`, and a grouped row with no entry in the map throws the house 500 instead of answering `null`) fills `repeatGroupId: row.repeat_group_id`, `repeatSummary: row.repeat_group_id ? mustGet(summaries, row.repeat_group_id) : null`, and `employeeLeftOn: employeeLeftOn(employee.exitDate ?? null, row.month, row.status)`.

**V3.** `OffCycleLineView` (DTO) gains, with `@ApiProperty` and plain descriptions:

- `repeatGroupId!: string | null` (`format: 'uuid'`, nullable): "Shared by every month of one repeating extra payment. Null for a one-month payment."
- `repeatSummary!: RepeatSummaryView | null` with a new documented `RepeatSummaryView` class (`lastMonth`, `stagedLeft`, `nextStagedMonth` nullable).
- `employeeLeftOn!: string | null` (nullable date text): "Set when the Employee left before this month starts: the run skips this payment and the month cannot be locked until it is cancelled."

`CreateOffCycleLineDto` gains:

```ts
  @ApiProperty({
    required: false,
    minimum: 2,
    maximum: 12,
    description:
      'Repeat every month: how many months, 2 to 12, counting the first. The first month must be the current salary month. Creates one separate line per month; the response is { lines }.',
  })
  @IsOptional()
  @IsInt({ message: REPEAT_COUNT_MESSAGE })
  @Min(2, { message: REPEAT_COUNT_MESSAGE })
  @Max(12, { message: REPEAT_COUNT_MESSAGE })
  repeatMonths?: number;
```

with `REPEAT_COUNT_MESSAGE = 'Repeat for 2 to 12 months. To add it for one month only, leave Repeat off.'` (add `IsInt`, `Min`, `Max` to the class-validator import). Add a small `RepeatedOffCycleLinesView` class (`lines!: OffCycleLineView[]`) for the response.

### Group S — `offcycle-repeat.service.ts` and `offcycle-repeat-cancel.service.ts` (new)

**S1.** `@Injectable() export class PayrollOffCycleRepeatService`, `Logger(PayrollOffCycleRepeatService.name)`, constructor as in D2.

**S2. `create(user, dto): Promise<RepeatedOffCycleLinesView>`** (D3-D8, D11), in the D5 order. Skeleton:

```ts
const tenantId = requireTenant(user);
assertAmount(dto.amount, dto.acknowledged === true);
assertLabel(dto.label);
assertMonthShape(dto.month);
const count = dto.repeatMonths as number;        // the controller only calls this when it is set
const months = repeatMonths(dto.month, count);
assertAddableMonth(await this.monthStatus.facts(tenantId), dto.month);
const admin = this.supabaseFactory.createAdmin();
const employee = await loadActiveEmployee(admin, this.logger, tenantId, dto.membershipId, dto.month);
const tag = storedTag(dto.amount, dto.tag);
const rows = await this.pg.withTransaction(async (tx) => {
  for (const m of months) await tx.query(`select pg_advisory_xact_lock(hashtextextended($1::text, 0))`, [payrollRunAdvisoryKey(tenantId, m)]);   // months are ascending
  await assertMonthUnlocked(tx, tenantId, months[0]);
  for (const m of months) await assertNoRunInProgress(tx, tenantId, m);
  await this.assertNoTwin(tx, tenantId, dto, months, employee);      // D6
  for (const m of months)
    await assertRecoveryFits(tx, tenantId, dto.membershipId, m, { add: [{ amount: dto.amount }] });
  // D7 insert
});
```

A `catch` after the transaction maps `isUniqueViolation(e)` to the D6 fallback 409 (Name from `employee.name ?? 'This employee'`). After commit, the D11 audit via `writeAuditRow` (best-effort). Return `{ lines: rows.map((r) => toView(r, employee, new Map([[groupId, summaryOf(rows)]]))) }`.

**S3. `PayrollOffCycleRepeatCancelService.cancelGroup(user, groupId): Promise<void>`** (own file, same constructor shape) (D10), in the order given there, with `insertAuditRows` inside the `withTransaction` callback and the removal copy from 28-9 for a refused positive line. Message strings:

- 404: "No repeating extra payment with that id in your company"
- 422 (nothing staged): "Nothing is left to cancel: every month of this repeat is already on a payslip."
- locked: "{Month} is locked."
- run in progress: the 28-7 sentence via `assertNoRunInProgress`.

Name every `{Month}` through `monthLabel` from `src/common/month-label.ts` ("November 2026").

### Group L — list, update, controller, module

**L1. `payroll-offcycle.service.ts` `list`:** after the rows are read, collect the distinct `repeat_group_id` values, call `repeatSummaries(this.pg, tenantId, ids)`, and pass the map to `toView`. `PgPoolFactory` is already injected.

**L2. `offcycle-update.service.ts` (28-9)** `update`: after the commit, one `repeatSummaries` call for the updated line's group when it has one, passed to `toView`. (28-9's service already holds `pg`.)

**L3. `payroll-offcycle.controller.ts`:**

- Inject `PayrollOffCycleRepeatService` and `PayrollOffCycleRepeatCancelService` beside the other services (`cancelRepeatGroup` calls the second).
- `create(...)` returns `Promise<OffCycleLineView | RepeatedOffCycleLinesView>` and branches on `dto.repeatMonths === undefined || dto.repeatMonths === null`. Swagger: `@ApiExtraModels(OffCycleLineView, RepeatedOffCycleLinesView)` and a 201 `oneOf` response with `getSchemaPath` from `@nestjs/swagger` (not used in this controller today: **look it up in Context7 first and say so**, rule 7); add 409 `DUPLICATE_RESOURCE` (names the month), 409 `PAYROLL_RUN_IN_PROGRESS`, and a 422 line for the recovery block "naming the month".
- New route **declared before** the `:id` routes:

```ts
  @Delete('off-cycle-lines/repeat-groups/:groupId')
  @Can('payroll.config')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cancel the remaining months of a repeating extra payment — every month still Staged; months already paid stay' })
  // 204 / 404 / 403 / 409 / 422 ApiResponses as in D10; the 422 documents both the nothing-left case and RECOVERY_MORE_THAN_PAY (a cancel that would leave a recovery above pay)
  cancelRepeatGroup(@CurrentUser() user: RequestUser, @Param('groupId', ParseUUIDPipe) groupId: string): Promise<void> {
    return this.repeatCancelService.cancelGroup(user, groupId);
  }
```

- Update the class comment: POST can repeat; the group cancel route. A malformed `groupId` answers Nest's default 400 from `ParseUUIDPipe` (accepted, as 28-7 accepted for `membershipId`).

**L4. `payroll.module.ts`:** import both repeat services and add them to `providers` after the other off-cycle services.

## Verification (the build agent runs these and pastes the output)

1. **Build, lint, format.** `bun run build`, `bun run lint`, `bun run format:check`. All clean; paste the tails. `wc -l` the new service, `offcycle-repeat.ts`, the controller, `offcycle-rows.ts`: all under about 300.
2. **Specs.** `bun run test -- src/payroll`. Paste the summary. Allowed changes, nothing else: the shared test builder / `toView` fixtures gain the three new view fields and `repeat_group_id` in row stand-ins; the list stand-ins answer the one summary query. Never remove or weaken an assertion; report each edit with `file:line`.
3. **Grep checks (paste counts).** `grep -rn "repeat_group_id" src | grep -v spec` shows the migration-backed uses only (rows, view, repeat files). `grep -rn "gen_random_uuid" src/payroll | grep -v spec` -> the one insert. `grep -n "write_audit_row" src/payroll/offcycle-repeat.service.ts` -> no output.
4. **Module wiring.** `grep -n "PayrollOffCycle" src/payroll/payroll.module.ts` shows the services. Boot once (`bun run start` for a few seconds) and paste the "Nest application successfully started" line.
5. **Live smoke** (dummy data; needs the migration applied and 28-7/28-8/28-9 **deployed**; token from `bun run super token`). Only with the owner's go. Use an employee with a salary set up. Prerequisites to ask for up front: a second company with its own admin (the 404 leg), the owner's leave to insert and delete one dummy `payroll_runs` row and to set one dummy `exit_date` and mark one line applied through the Supabase MCP (remove or restore them afterwards); skip the leg and say so if not allowed.
   - repeat 6 months, ₹2,000 reason "Loan EMI", negative with `acknowledged` -> 201, six lines, consecutive months from the salary month, one `repeatGroupId`, `repeatSummary.lastMonth` = month 6;
   - the same call with the same `x-idempotency-key` -> the same body; a different amount with that key -> 422;
   - repeat 1, 13, 0, 2.5, "abc" -> 422 with the plain copy; 2 and 12 -> 201;
   - a twin reason in month 3 (a single add cannot reach a future month, so seed it: repeat 6 months, then cancel the month-1 and month-2 lines by id, then repeat the same reason again) -> 409 naming month 3; **nothing** was saved (list shows no new rows);
   - a recovery larger than the gross -> 422 naming the month;
   - a month after the salary month as a **single** add -> still refused (28-7);
   - group cancel with all lines Staged -> 204; with mixed Applied and Staged (mark one applied only if the owner allows writes) -> Staged gone, Applied stays; another company's group id -> 404; a made-up group id -> 404; a `queued` dummy run row -> 409 and nothing changed (remove the dummy row afterwards);
   - the audit shows one `payroll.offcycle_repeat_staged` and one `payroll.offcycle_repeat_cancelled` row;
   - time a 12-month recovery batch; report the elapsed time (expect well under 2 s).
6. **Find-check.** Confirm in the hand-back that every symbol anchor above matched.

## The owner's manual check (after the build, before tests are written)

Run the backend locally against Fenzit-Be (or deploy it) and use Swagger at `/api/docs` as a company admin. You need an employee with a salary set up, and the current salary month open.

1. **Repeat an EMI.** `POST /payroll/off-cycle-lines` with the salary month, reason "Loan EMI", amount -2000, `acknowledged: true`, `repeatMonths: 6` -> 201 with six lines, each -2000, in six consecutive months, all with the same `repeatGroupId`.
2. **Each month is its own line.** `PATCH` one of the later months to -2500 with `acknowledged: true` -> only that line changes. Cancel another single month -> only that one goes.
3. **Limits.** `repeatMonths` 1, 13, 0 -> refused with "Repeat for 2 to 12 months ...". 2 and 12 work.
4. **All or nothing.** Repeat the same reason again over months that overlap -> 409 naming the first month that already has it; the list shows no new lines.
5. **Too much to recover.** Repeat a recovery bigger than the employee's monthly pay -> 422 naming the month and the most allowed.
6. **Future months only through repeat.** A single add for next month is refused; the repeat reached it.
7. **Cancel remaining months.** `DELETE /payroll/off-cycle-lines/repeat-groups/{groupId}` -> 204; every Staged line of the group is gone; History shows one "repeat cancelled" entry (raw action name until 28-14 adds the label).
8. **Leaver flag.** (Needs a dummy `exit_date` write through the Supabase MCP, with the owner's leave; restore it afterwards.) Set an employee's exit date inside the repeat's span (dummy data) and read the lines: only Staged lines in months that start after the exit date carry `employeeLeftOn`.
9. **Someone else's company.** A group id from another company -> 404, the same as a made-up id.

## Intended tests (named only; written after the owner confirms it works)

Test-writing mindset: requirement behaviour, boundaries, failure paths, races, permissions. Fix the code, never weaken an assertion.

- **Counts:** 0, 1, 2, 12, 13, 2.5, text, null (single path), missing (single path).
- **Months:** a repeat crossing December to January and March to April (each line keeps its own month); a first month that is not the salary month (409); a locked first month (409 locked first).
- **All or nothing:** a twin in the first, middle and last month (message names that month, no rows); a recovery over one month's gross (names that month); a run `queued` or `running` in any month (409, no rows); the unique index backstop (23505) answers the fallback 409.
- **Independence:** edit one month, cancel one month, run one month: the others unchanged.
- **Idempotency:** replay with the same key returns the same lines; a changed body with the same key is 422.
- **Group cancel:** all Staged; mixed Applied and Staged (Applied stay, one audit row, `cancelledIds` and `total` right); nothing Staged (422); another company's group (404); a Staged line in a locked month (409); a run in progress (409); a positive line whose cancel strands a recovery (refused, the month named, nothing deleted); audit failure rolls the delete back.
- **Concurrency:** two creates of the same reason racing; a create racing a lock of the salary month; a group cancel racing an edit of one of its lines.
- **Leaver flag:** exit date on the first of the month, the last day of the previous month, the day before the month, never set; Applied lines never flagged.
- **View:** `repeatSummary` is null for a one-month line and right after a partial cancel; list over a month with many groups.
- **Permissions and isolation:** no `payroll.config` -> 403 on both routes; another company's employee id on create -> 422, never a leak.

## Hand-back from the build agent

- Step 0 output ("Before": both `git status` outputs, symbol greps, `wc -l`, the live column/index read, the two reported facts).
- Each of M1-M2, P1, V1-V3, S1-S3, L1-L4 marked "done" or "stopped: <why>".
- Verification 1-6 output, and every changed spec expectation (`file:line`, with the kind).
- Anything surprising, including every place where 28-7, 28-8 or 28-9 differed from their plans.

## Done when

- All edits are in and verification 1-6 is clean; the migration is applied to Fenzit-Be with the owner's consent.
- The owner has run the manual check and confirms it works.
- Orchestrator, not the build agent: sprint-status updated; the 28-18 entry (ledger ~1797) gets a note that the journey must cover repeat create, group cancel and the leaver flag; a ledger line **owner 28-14**: History-tab labels for `payroll.offcycle_repeat_staged` and `payroll.offcycle_repeat_cancelled`, and the dialog/tab use of `repeatSummary` and `employeeLeftOn`.
- Then the intended tests, `/bmad-code-review`, and a commit in fenzit-be, each only with the owner's consent.

## Release note

Backend plus one migration; no app release. **Deploy order:** BE 28-7 (its migration first, then code) -> 28-8 -> 28-9 -> **28-10 migration** (`20261204000003`) -> 28-10 code -> 28-11 -> 28-12 -> web. The migration must be live before this code ships (the insert and every select name `repeat_group_id`). Contract: additive only (one optional request field, one new route, three new view fields; `POST` answers `{ lines }` only when `repeatMonths` is sent). Until 28-14 ships there is no console that calls the repeat routes. A repeated line sitting in a month after the salary month is not counted by the 28-11 staged count (it counts one month), so it never nags and never blocks a lock until it becomes the salary month.

For the orchestrator: 28-14 renders "Repeats until {lastMonth}" from `repeatSummary.lastMonth`, builds the cancel sentence from `repeatSummary.stagedLeft` and `nextStagedMonth`, and shows "{Name} left on {date}" from `employeeLeftOn`.

## Plan review

Fresh-context adversarial review, 2026-12-03: no blockers, 5 majors, 12 minors. The reviewer confirmed the advisory-lock ordering (one global sorted order), the create-versus-lock race, the helper contracts against 28-7/28-8/28-9, the money rules, pg date handling, tenant isolation and the migration as correct. Every disposition is one of the four house options.

| # | Finding | Disposition |
|---|---|---|
| 1 | MAJOR: group cancel could delete a line in a month whose key was not held (a PATCH re-target between the read and the tx). | **Fix now** (D10): every fresh month must be in the keyed set, else 409 `OFFCYCLE_LINE_CHANGED`; no key is taken out of order. |
| 2 | MAJOR: only the first month was checked for a lock; a later locked month could receive a Staged line. | **Fix now** (D5): one lock query for all months, naming the month. |
| 3 | MAJOR: D10 asked 28-10 to refactor 28-9's file. | **Fix now:** `rethrowRemovalRefusal` is built once in 28-9 (B5, edited in the same pass); 28-10 only imports it, and Step 0 stops if it is missing. |
| 4 | MAJOR: an idempotency replay returns stale lines and `repeatSummary`. | **Accept with reason** (D8): standard for idempotent routes; stated; 28-14 refetches. |
| 5 | MAJOR: `insertAuditRows` writes one row per target user, so a mixed-employee group writes several rows. | **Accept with reason** (D10): usual group is one Employee; `employeeIds` in details; no PATCH change (D13). |
| 6 | The leaver flag misses an Employee who is not active, has no joining date or joins after the month. | **Ledger, owner 28-14** (Ledger scan): the flag matches XP-9, which names only the exit date. |
| 7 | Group DELETE is not idempotent; the "already on a payslip" 422 could be returned for a group emptied concurrently. | **Fix now** (D10): in-tx zero rows is 404; a retry's 404 is **accepted** (the web treats it as already cancelled). |
| 8 | The recovery re-check on group cancel is not in XP-9's DELETE contract; one `excludeLineId` per call. | **Accept with reason** (D10): consistent with single cancel (28-9 D5); Swagger documents the 422; the two-lines edge is accepted. |
| 9 | Duplicate pre-check wording and `btrim`. | No action: matches 28-7 D6; `lower(btrim($4))` matches the index. |
| 10 | Untyped parameters in the INSERT..SELECT; `RETURNING` order. | **Fix now** (D7): every parameter cast, rows sorted in code. |
| 11 | Skeleton used an undefined `admin`; the create audit must carry the stored tag. | **Fix now** (S2, D11). |
| 12 | `oneOf` Swagger needs helpers not used in the repo; malformed `groupId` gives 400. | **Fix now:** the Context7 lookup is named (L3); the 400 is **accepted** (as in 28-7). |
| 13 | `toView`'s optional summaries argument could silently give `null`. | **Fix now** (V2): required argument, callers listed, a missing entry throws. |
| 14 | One service would land near 300 lines. | **Fix now** (D2): `cancelGroup` is its own file; stop at 280. |
| 15 | N run-check queries inside a tx holding up to 12 locks; per-month structure differs from XP-9 Risks wording. | **Fix now** (D5): one `assertNoRunInProgressIn` query. **Accept with reason:** the per-month structure read is more accurate and is named as such. |
| 16 | Manual check 2 lacked `acknowledged`; smoke prerequisites unstated. | **Fix now** (Verification 5, manual checks 2 and 8). |
| 17 | Spec deviations already flagged (409 vs 422, `repeatSummary`, 28-14 labels). | **Accept** (D3, D9, Done when). |

The reviewer could not find a "26-12" line in `sprint-status.yaml` by grep; the key there is `26-12-backend-and-web-recurring-off-cycle-amounts` (line ~569), so the Ledger scan row is right.

## Code Review

### 2026-12-04
Code review complete: 0 decision-needed, 7 patch (all applied), 4 defer/reject-with-reason, 5 rejected.

- [x] [Review][Patch] The service trusted `dto.repeatMonths as number`; a caller bypassing the DTO could insert an unbounded batch or crash on `rows[0]`. It now validates 2..12 itself with the shared copy and constants. [src/payroll/offcycle-repeat.service.ts:58]
- [x] [Review][Patch] `employeeLeftOn`'s description claimed the month cannot be locked until the line is cancelled — true only from 28-11, not in this release; reworded to what the code does now. [src/payroll/dto/payroll-offcycle.dto.ts:228]
- [x] [Review][Patch] A group cancelled between the list rows read and the summary read made the whole list answer 500; a missing summary now reads as null (a stale null beats failing the page). [src/payroll/offcycle-rows.ts:68]
- [x] [Review][Patch] Group cancel answered "no such repeat" (404) when a run consumed the last staged lines between the read and the tx; it now re-checks and answers the correct "nothing is left to cancel". [src/payroll/offcycle-repeat-cancel.service.ts:104]
- [x] [Review][Patch] The controller docs still described a single add only; they now cover repeats, the month-named duplicate/recovery copy, the group route's 500/audit rollback and its retry-404. [src/payroll/payroll-offcycle.controller.ts:44]
- [x] [Review][Patch] The cancel pre-read selected six columns to use two; narrowed to `month, status`. [src/payroll/offcycle-repeat-cancel.service.ts:50]
- [x] [Review][Patch] Tests added: a list line with a group and its summary, the list's leaver flag, an edit that keeps/refreshes the group summary, a group cancel refused for stranding recoveries, `repeatSummaries` (map + empty short-circuit), `assertNoRunInProgressIn` (message + pass), the DTO 2..12 bounds, and the controller's single-vs-repeat dispatch and group route. [src/payroll/offcycle-repeat.service.spec.ts:380]
- [x] [Review][Defer] A group whose lines were PATCHed across employees writes one audit row per employee, not one; the helper contract is 28-9's. **Owner: 28-14** (it renders the history). [src/payroll/offcycle-repeat-cancel.service.ts:158]
- [x] [Review][Defer] Two positive lines for one employee and month (reachable only after a PATCH renames one) are checked one at a time; the helper takes one `excludeLineId`. Plan D10 accepted this edge. **Owner: 28-14/28-18.** [src/payroll/offcycle-repeat-cancel.service.ts:129]
- [x] [Review][Defer] A 12-month batch issues its checks one month at a time (~30 round trips); measured 1.1–2.4 s live. Accept for now; revisit if 28-14 shows the dialog waiting. **Owner: 28-14.** [src/payroll/offcycle-repeat.service.ts:73]
- [x] [Review][Defer] The unique-index race fallback says "in one of these months" rather than naming one; plan D6 chose this because a 23505 is not month-portable. **Accepted with reason.** [src/payroll/offcycle-repeat.service.ts:143]

**Rejected**

- `false` — "The single-line path must also be wrapped in `{ lines }`": the intent and the deployed console require the unchanged bare shape.
- `false` — "Group cancel must succeed even when a staged month is locked": parity with 28-9's single cancel; a locked month is final.
- `false` — "A pre-migration code deploy should degrade instead of failing": migration-before-deploy is the documented release order; the whole add surface uses the shared column list.
- `false` — "Names-read failure should fail the list": it already degrades to null names; the summary path no longer turns it into a 500.
- `false` — "`repeatGroups` should read summaries in the same statement as the rows": the read-after-write null is accepted; the lock/index are the correctness boundary.
