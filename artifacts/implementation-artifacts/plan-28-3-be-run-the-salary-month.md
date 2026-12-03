---
title: '28-3 — Run the salary month, 1st to last day (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev'
category: 'BE'
repo: 'fenzit-be (code + one migration)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md §Story 28-3'
context:
  - 'epics.md Part A: SR1, SR2, SR2a, SR3, SR6, SR8 (data), SNR1, SNR3 (step 1), "Additional Requirements" (payroll_settings)'
  - 'reviews/review-salary-simplification-2026-12-03.md: decisions D2, D4, D7; findings F7, F8, F10, F11, F12, F16; the change inventory'
  - 'plan-28-1-docs-update-the-payroll-contract.md: SPEC CAP-8 wording (reminder phases, runnableMonth), fixture X1, sprint note T2'
  - 'fenzit-be/project-context.md rule 6 (no new DB functions) — this story adds none'
  - 'Supabase project pnlvreaijzslfymlnoti (Fenzit-Be). Fenzit-dev is stale and is NOT touched.'
---

# Plan — 28-3 Run the salary month, 1st to last day

## What this story does

- **No cut-off any more.** A salary month is the 1st to the last day. The run engine uses only the month's own dates for pay, LOP and day status. The attendance and leave freeze covers every date of a locked month and nothing else.
- **One month at a time.** The company's **salary month** is the oldest unlocked month, counting from its **first salary month**.
  - A run is accepted only for the salary month, and only once that month has ended in company time.
  - Every other month is refused in plain words:
    - "Lock October first";
    - "You can run December from 1 January";
    - "October 2026 was paid outside Fenzit — your first salary month is November 2026".
- **First salary month.** It is the month before the company's first run. The first run saves it, and it never moves.
- **The divisor is one company setting**, kept in the new table `payroll_settings`.
  - `GET /payroll/settings` reads it. `PUT /payroll/settings` saves it, and each change is audited as `payroll.divisor_saved` with the old and new values.
  - The run engine reads it from there.
- **Month status** (`GET /payroll/months/:month`, plus the new alias `GET /payroll/months/current`) adds:
  - `runnableMonth`, `canRun` and `runBlockedReason`;
  - `reminderPhase` (`due`, `awaitingLock`, `overdue` or null);
  - the salary month's `pendingLeaveRequests` and `missingCheckouts`;
  - `lastRunDivisor`.

  `cutoffDay`, `payDate` and `effectiveFrom` are now always `null`.
- **The calendar is gone.** For older consoles, `PUT /payroll/calendar` and `PUT /payroll/state-rules` answer 410. The two GETs answer empty: `[]`, and `{ notified: false }`. The calendar and state-rules services are deleted. Story 28-6 drops the tables and the four routes.
- **Clock seam.** A new `PayrollClock` provider is the one source of "today" for the run gate and month status, so tests can replace it.

This is backend step 1 of SNR3. The console changes in 28-5. Until then, the old console's Calendar tab cannot save (410). Its Runs tab keeps working, but the backend now refuses any month other than the salary month.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. Touch nothing else.
2. Every edit is an exact find-and-replace, a new file with the content given, a whole-file replacement, or a file deletion, exactly as listed. Each **Find** text must occur exactly once in its file. If it does not, **stop and report**. Do not improvise.
3. Copy all replacement text exactly, with the indentation shown.
4. Bun only (`bun run …`). Never npm, yarn or pnpm. Never commit `bun.lock`.
5. Apply the migration only through the Supabase MCP tool `apply_migration`, on project `pnlvreaijzslfymlnoti`. Write the `.sql` file first, then apply exactly its content.
6. **Do not write new tests.** The house rule is: build, the owner confirms it works, then tests. The intended tests are named at the end. The only spec changes allowed are those in Edit group T and the narrow fallout rule in Verification step 3.
7. Do not commit or push. Do not edit `sprint-status.yaml`. The owner commits after `/bmad-code-review`.
8. Ponytail style: the smallest change that does exactly what is listed. No extra refactors or renames.
9. NestJS/Supabase APIs used here are the ones already used in this repo: `GoneException` from `@nestjs/common` 11, which is checked in `node_modules`; the supabase-js query builder; `pg` `tx.query`. There is nothing new to look up.

## Ledger scan (house rule)

| Ledger item | Decision |
|---|---|
| `deferred-work.md` line 1290 (RESOLVED, the leave-write gate) | 28-1 appends "Superseded in part … the gate code and the journey's post-cut-off leg are rewritten in story 28-3". **The gate code is rewritten here** (group G). The journey leg is a test, so it goes in the intended tests (T2 of 28-1). |
| Line 1293 (RESOLVED, journey leg "post-cut-off → 200") | The same: it is rewritten with the journey tests after the owner confirms. |
| Line 738 (the reminder RPC's `notCheckedInCount`) | Not payroll. Its "cutoff" is the attendance late cut-off. Not touched. |
| No other open entry names 28-3, the cut-off, the payroll calendar, the first payroll month or the divisor. | — |

## Decisions (with reasons)

| # | Decision | Reason |
|---|---|---|
| D1 | The first salary month is stored in `payroll_settings.first_salary_month` and saved at **enqueue** of the company's first run, after every gate has passed. It is written with `insert … on conflict do update set first_salary_month = coalesce(existing, new)`, so it can never move. | SR2a: "saved on that first run and never moves". Deriving it from `payroll_runs` would move it whenever a failed run's row went away. Using coalesce makes two concurrent first runs safe. If a first run fails, the month stays saved, which matches "never moves". |
| D2 | **Backfill** (data is dummy): one row per company that has a calendar row or a completed run. The divisor is taken from the calendar row that governs the current month, falling back to fixed-26. The first salary month is the earliest completed run's month, or null. A company with no row reads as the defaults (fixed-26, never run). | Review F12 and the memory `db-data-is-dummy`. On 2026-12-03 this gives 3 rows (see V2). |
| D3 | The salary month = the first salary month, stepped forward past every locked month. With no first salary month, it is the month before today's month. | SR2 / CAP-8. Locks already in the DB are honoured as they are. |
| D4 | Run gate order: **locked** (existing 409 `PAYROLL_MONTH_LOCKED`) → **before the salary month** ("… was paid outside Fenzit") → **not ended** ("You can run {M} from 1 {M+1}") → **after the salary month** ("Lock {salary month} first"). The last three are 409 with the new codes `PAYROLL_NOT_SALARY_MONTH` / `PAYROLL_MONTH_NOT_ENDED`. 28-4 reuses both. | The AC copy is exact. A month before the salary month that is not locked can only be one before the first salary month, so one message covers it. These are state conflicts, not input errors, so 409 instead of the old 422. |
| D5 | Gate copy uses the month name without the year ("Lock October first", "You can run December from 1 January"), as the AC says. The "paid outside Fenzit" copy and the date-gate copy include the year ("October 2026"). | AC wording. Where a year could be ambiguous, the copy names it. |
| D6 | The month-status fields `firstPayrollMonth` and `notRunnableReason` **stay**, with a new meaning: `firstPayrollMonth` = the first salary month (null = never run). `notRunnableReason` says why the month has no Fenzit payroll history: never run, or before the first salary month. The run gate's reason is the new `runBlockedReason`. | The payslip `/me` read (`payroll-payslips.service.ts:279`) and off-cycle staging (`payroll-offcycle.service.ts:461`) use these two fields as a "this month has no history" bound. Keeping the names keeps both services and their specs unchanged. The old console only displays `firstPayrollMonth`. |
| D7 | `GET /payroll/months/current` resolves to the salary month. | F10: the console must never use its own clock. Without this alias it could not know which month to ask for. |
| D8 | `reminderPhase` is about the **salary month**, whichever month was asked for: null before the salary month has ended; `overdue` from the 8th of the following month (and in any later month); otherwise `awaitingLock` if the salary month has a completed run, else `due`. | 28-1's CAP-8 text: overdue wins, and there is no reminder before month end. |
| D9 | `missingCheckouts` = the salary month's past dates (before today) where the effective check-in exists, the effective check-out is missing, and there is no status correction. Effective = the live day override (`deleted_at is null`) over the GPS record. It is one SQL count. | It matches the day-status engine's `checkout_missing` (`day-status.model.ts` rules 1 and 8 and `effectiveInstants`). It counts only active employees (`memberships.role = 'employee'`, `status = 'active'`, the run engine's own population), so deactivated people and admins never inflate the reminder. It does not try to tell apart days that are "not tracked". Those are rare, and the count is a reminder, not money. Running the full day-status grid on every page load would be too heavy (the engine caps it at 20,000 cells). |
| D10 | `pendingLeaveRequests` = the distinct leave requests with at least one `pending` day inside the salary month. | "Pending leave requests … with counts" (SR8). The partial index `leave_request_days_tenant_pending_idx` covers it. |
| D11 | `lastRunDivisor` = `summary.divisor` of the month's latest completed run (by `finished_at`). It is null when there is none, or when the value is not a known divisor. | The engine already writes `summary.divisor`. Old runs have it too. |
| D12 | The two calendar services, their specs and `dto/payroll-calendar.dto.ts` are **deleted now**. The four legacy routes stay in the controller as thin 410/empty handlers. **28-6 shrinks** to: drop the two tables and the four routes. | Once the PUTs answer 410, nothing reads the services, so they would be dead code. The orchestrator notes the smaller 28-6 scope on its sprint line. |
| D13 | The date gate: a date is frozen when **its own month** is locked. The shared advisory lock is taken on each date's own month. | SR1 and 28-1's CAP-9 text: "the lock freezes every date of the month (1st to last day)". |
| D14 | The engine's LOP window = the month's employment dates, uncapped (the same set as the payable window before the divisor cap). Payslip rows get `cutoff_day` and `pay_date` = null. New run summaries drop the `cutoff_day` and `pay_date` keys. | SR1. SNR3 keeps the columns, and old summaries keep their keys (review: accepted). |
| D15 | `PayrollClock.today(tenantId)` = `(now() at time zone tenants.timezone)::date`. It is a plain SQL read, not a DB function. | The same expression the run service uses today. `timezone` is `not null`. |
| D16 | Month status now also runs the two loose-end counts on every call, including the payslip and off-cycle reads. | Two small indexed counts. One method keeps the three readers consistent. |
| D17 | Off-cycle staging (`validateTarget`) is not changed. Its bound is now the first salary month (D6), with no bound while the company has never run. | Extra Payments (28-7) replaces this surface with "salary month only". |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
ls supabase/migrations | tail -3
```

Paste all outputs in the hand-back under "Before". Write no files outside the repo. Step 5 compares against them. If `supabase/migrations/20261203000002_payroll_settings.sql` already exists, **stop and report**.

Then run this **read-only** pre-check with `execute_sql` on `pnlvreaijzslfymlnoti`, and paste the result:

```sql
select
  to_regclass('public.payroll_settings')::text as settings_table,
  (select count(*) from public.payroll_calendar) as calendar_rows,
  (select count(distinct tenant_id) from public.payroll_runs where status = 'completed') as companies_with_completed_runs;
```

Expected: `settings_table` is null. If it is not null, **stop and report**. On 2026-12-03 the other two values were 6 and 2.

## Edits

### Group M — migration (fenzit-be)

**M1. Create** `supabase/migrations/20261203000002_payroll_settings.sql` with exactly:

```sql
-- Story 28-3 (Epic 28, SPEC CAP-4 / CAP-8): one payroll settings row per
-- company.
--
-- divisor_convention: how a day's pay is worked out — one company setting
-- with no history (fixed-26 default, fixed-30, or calendar days). A change is
-- used by the next run of the unlocked salary month; locked payslips keep
-- their snapshot. Every change is audited by the API (payroll.divisor_saved).
--
-- first_salary_month: the month before the company's first run, saved by the
-- API on that first run and never moved (the API writes it with coalesce).
-- Earlier months were paid outside Fenzit and are never run. Null until the
-- first run.
--
-- An absent row reads as the defaults (fixed-26, never run). Zero new
-- functions: every read and write goes through the NestJS service with an
-- explicit tenant filter. payroll_calendar and payroll_state_rules stay until
-- story 28-6 drops them.

create table public.payroll_settings (
  tenant_id          uuid primary key references public.tenants (id) on delete cascade,
  divisor_convention text not null default 'fixed-26',
  first_salary_month text,
  updated_at         timestamptz not null default now(),
  updated_by         uuid references public.users (id) on delete set null,

  constraint payroll_settings_divisor_check
    check (divisor_convention in ('calendar', 'fixed-30', 'fixed-26')),
  constraint payroll_settings_first_month_check
    check (first_salary_month is null
           or first_salary_month ~ '^\d{4}-(0[1-9]|1[0-2])$')
);

comment on table public.payroll_settings is
  'One row per company (28-3): the wage divisor setting and the first salary month. Absent row = fixed-26, never run.';
comment on column public.payroll_settings.first_salary_month is
  'YYYY-MM. The month before the company''s first run; saved on that run and never moved. Earlier months are never run in Fenzit.';

-- Backfill (all rows are dummy data, 2026-12-03): companies with a calendar
-- row or a completed run. Divisor = the calendar row governing the current
-- month (tenant time), else fixed-26. First salary month = the earliest
-- completed run's month.
insert into public.payroll_settings (tenant_id, divisor_convention, first_salary_month)
select t.id,
       coalesce(
         (select c.divisor_convention
            from public.payroll_calendar c
           where c.tenant_id = t.id
             and c.effective_from <= date_trunc('month', now() at time zone t.timezone)::date
           order by c.effective_from desc
           limit 1),
         'fixed-26'),
       (select min(r.month)
          from public.payroll_runs r
         where r.tenant_id = t.id and r.status = 'completed')
  from public.tenants t
 where exists (select 1 from public.payroll_calendar c where c.tenant_id = t.id)
    or exists (select 1 from public.payroll_runs r
                where r.tenant_id = t.id and r.status = 'completed');

-- Deny-by-default (house pattern): RLS on with no policies, every grant
-- cleared, service_role only.
alter table public.payroll_settings enable row level security;
revoke all on public.payroll_settings from public, anon, authenticated;
grant select, insert, update, delete on public.payroll_settings to service_role;
```

**M2. Apply** it with `apply_migration` on project `pnlvreaijzslfymlnoti`, name `payroll_settings`, query = the file's full content. If it fails, **stop and report the error**. Do not edit the SQL to make it pass.

### Group C — shared pieces (fenzit-be)

**C1. Create** `src/common/month-label.ts`:

```ts
/**
 * Plain month names for user-facing copy ("November", "November 2026").
 * Static English names, so the copy never depends on the server locale.
 * In common/ because payroll and the attendance date gate both use it.
 */
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** "November" for "2026-11". */
export function monthName(month: string): string {
  return MONTH_NAMES[Number(month.slice(5, 7)) - 1];
}

/** "November 2026" for "2026-11". */
export function monthLabel(month: string): string {
  return `${monthName(month)} ${month.slice(0, 4)}`;
}
```

**C2.** `src/common/enums/error-code.enum.ts`. Find:
```
  /** The payroll month is permanently locked (409): re-running it, editing
   *  its payslips, staging off-cycle lines against it, or correcting its
   *  pre-cut-off attendance dates is refused. A lock has no unlock in v1. */
```
Replace with:
```
  /** The payroll month is permanently locked (409): re-running it, editing
   *  its payslips, staging off-cycle lines against it, or changing any of
   *  its attendance or leave dates is refused. A lock has no unlock in v1. */
```

**C3.** `src/common/enums/error-code.enum.ts`. Find:
```
  PAYROLL_RUN_IN_PROGRESS = 'PAYROLL_RUN_IN_PROGRESS',
```
Replace with:
```
  PAYROLL_RUN_IN_PROGRESS = 'PAYROLL_RUN_IN_PROGRESS',
  /** The month is not the company's salary month (409). Either an earlier
   *  month is still open ("Lock October first"), or the month was paid
   *  outside Fenzit, before the first salary month. One month at a time
   *  (28-3). */
  PAYROLL_NOT_SALARY_MONTH = 'PAYROLL_NOT_SALARY_MONTH',
  /** The month has not ended yet in company time (409): "You can run
   *  December from 1 January" (28-3). */
  PAYROLL_MONTH_NOT_ENDED = 'PAYROLL_MONTH_NOT_ENDED',
  /** A removed payroll setting (410): the salary calendar and the
   *  state-rules flag (28-3). The routes go in 28-6. */
  PAYROLL_ENDPOINT_REMOVED = 'PAYROLL_ENDPOINT_REMOVED',
```

### Group N — new payroll files (fenzit-be)

**N1. Create** `src/payroll/dto/payroll-settings.dto.ts`:

```ts
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString } from 'class-validator';

/**
 * Payroll settings and month-status DTOs (28-3). The divisor is one company
 * setting with no history; the service validates the value so the refusal
 * can list the choices in plain words.
 */
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export const DIVISOR_CONVENTIONS = [
  'calendar',
  'fixed-30',
  'fixed-26',
] as const;
export type DivisorConvention = (typeof DIVISOR_CONVENTIONS)[number];

export const REMINDER_PHASES = ['due', 'awaitingLock', 'overdue'] as const;
export type ReminderPhase = (typeof REMINDER_PHASES)[number];

export class PutPayrollSettingsDto {
  @ApiProperty({
    enum: DIVISOR_CONVENTIONS,
    example: 'fixed-26',
    description:
      "How a day's pay is worked out: fixed-26 (the default), fixed-30, or calendar (the real days in the month). Used by the next run of the salary month; locked payslips keep their snapshot.",
  })
  @Transform(trim)
  @IsString({ message: 'divisorConvention must be text' })
  divisorConvention!: string;
}

export class PayrollSettingsView {
  @ApiProperty({ enum: DIVISOR_CONVENTIONS, example: 'fixed-26' })
  divisorConvention: DivisorConvention;

  @ApiProperty({
    example: '2026-11',
    nullable: true,
    description:
      "The company's first salary month — the month before its first run. Null until the first run.",
  })
  firstSalaryMonth: string | null;

  @ApiProperty({
    example: '2026-12-03T10:00:00.000Z',
    nullable: true,
    description: 'When the settings last changed. Null when never saved.',
  })
  updatedAt: string | null;
}

/** What one month looks like for payroll, as the month-status API answers. */
export class PayrollMonthStatusView {
  @ApiProperty({ example: '2026-11' })
  month: string;

  @ApiProperty({
    example: '2026-11',
    description:
      'The salary month: the oldest unlocked month from the first salary month (the month before today for a company that has never run). Always set, even before the month has ended.',
  })
  runnableMonth: string;

  @ApiProperty({
    example: true,
    description: 'Whether this month can be run today.',
  })
  canRun: boolean;

  @ApiProperty({
    example: 'You can run December from 1 January',
    nullable: true,
    description:
      'Why this month cannot be run today, in plain words. Null when it can.',
  })
  runBlockedReason: string | null;

  @ApiProperty({
    enum: REMINDER_PHASES,
    nullable: true,
    description:
      'The salary month reminder: due (1st-7th, not run), awaitingLock (1st-7th, run, not locked), overdue (from the 8th, not locked). Null before the salary month has ended.',
  })
  reminderPhase: ReminderPhase | null;

  @ApiProperty({
    example: 2,
    description:
      'Leave requests with a pending day in the salary month.',
  })
  pendingLeaveRequests: number;

  @ApiProperty({
    example: 1,
    description:
      'Past days in the salary month with a check-in and no check-out (and no status correction).',
  })
  missingCheckouts: number;

  @ApiProperty({ enum: DIVISOR_CONVENTIONS, example: 'fixed-26' })
  divisorConvention: DivisorConvention;

  @ApiProperty({
    enum: DIVISOR_CONVENTIONS,
    nullable: true,
    description:
      "The divisor this month's latest completed run used. Null when it has none.",
  })
  lastRunDivisor: DivisorConvention | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: null,
    description: 'Always null — there is no cut-off (kept for older consoles).',
  })
  cutoffDay: null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: null,
    description: 'Always null — there is no pay date (kept for older consoles).',
  })
  payDate: null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Always null — there is no dated calendar (kept for older consoles).',
  })
  effectiveFrom: null;

  @ApiProperty({ example: false, description: 'True once the month is locked.' })
  locked: boolean;

  @ApiProperty({
    example: '2026-10',
    nullable: true,
    description:
      "The company's first salary month. Null when salary has never been run.",
  })
  firstPayrollMonth: string | null;

  @ApiProperty({
    example:
      'September 2026 was paid outside Fenzit — the first salary month is October 2026',
    nullable: true,
    description:
      'Why this month has no Fenzit payroll history (never run, or before the first salary month). Null otherwise.',
  })
  notRunnableReason: string | null;
}
```

**N2. Create** `src/payroll/salary-month.ts`:

```ts
/**
 * The salary month (28-3, SPEC CAP-8) — pure, no I/O.
 *
 * One month at a time: the salary month is the oldest month that is not
 * locked, counting from the company's first salary month. A company that has
 * never run salary has no first salary month yet; its salary month is the
 * month before today's, and its first run saves it. Only the salary month can
 * be run, and only once it has ended (company time).
 */
import { ErrorCode } from '../common/enums/error-code.enum';
import { monthLabel, monthName } from '../common/month-label';
import type { ReminderPhase } from './dto/payroll-settings.dto';
import { nextMonth, prevMonth } from './run-window';

export function salaryMonthOf(
  firstSalaryMonth: string | null,
  lockedMonths: ReadonlySet<string>,
  today: string,
): string {
  if (firstSalaryMonth === null) return prevMonth(today.slice(0, 7));
  let month = firstSalaryMonth;
  while (lockedMonths.has(month)) month = nextMonth(month);
  return month;
}

export interface RunRefusal {
  code: ErrorCode;
  message: string;
}

/** The run refusal for a locked month (409 PAYROLL_MONTH_LOCKED). */
export function lockedRunMessage(month: string): string {
  return `${monthLabel(month)} is locked — its payslips are final and cannot be re-run`;
}

/**
 * Why `month` cannot be run today, or null when it can. The caller checks
 * the lock first (its own 409 code). Below the salary month, an unlocked
 * month can only be one before the first salary month.
 */
export function runRefusal(
  month: string,
  firstSalaryMonth: string | null,
  salaryMonth: string,
  today: string,
): RunRefusal | null {
  if (month < salaryMonth) {
    return {
      code: ErrorCode.PAYROLL_NOT_SALARY_MONTH,
      message: `${monthLabel(month)} was paid outside Fenzit — your first salary month is ${monthLabel(firstSalaryMonth ?? salaryMonth)}`,
    };
  }
  const following = nextMonth(month);
  if (today < `${following}-01`) {
    return {
      code: ErrorCode.PAYROLL_MONTH_NOT_ENDED,
      message: `You can run ${monthName(month)} from 1 ${monthName(following)}`,
    };
  }
  if (month > salaryMonth) {
    return {
      code: ErrorCode.PAYROLL_NOT_SALARY_MONTH,
      message: `Lock ${monthName(salaryMonth)} first`,
    };
  }
  return null;
}

/**
 * The salary month reminder (D4): null before the month has ended; overdue
 * from the 8th of the following month on; otherwise awaitingLock once the
 * month has a completed run, else due.
 */
export function reminderPhase(
  salaryMonth: string,
  today: string,
  hasCompletedRun: boolean,
): ReminderPhase | null {
  const following = nextMonth(salaryMonth);
  if (today < `${following}-01`) return null;
  if (today > `${following}-07`) return 'overdue';
  return hasCompletedRun ? 'awaitingLock' : 'due';
}
```

**N3. Create** `src/payroll/payroll-clock.service.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { PgPoolFactory } from '../common/pg/pg-pool.factory';
import { internalError } from './payroll.helpers';

/**
 * "Today" for payroll (SNR1): the company's local date in its timezone
 * (tenants.timezone), from the database clock. The run gate and month
 * status read it here and nowhere else, so tests replace this one provider
 * instead of depending on the real date.
 */
@Injectable()
export class PayrollClock {
  constructor(private readonly pg: PgPoolFactory) {}

  async today(tenantId: string): Promise<string> {
    const res = await this.pg.withTransaction((tx) =>
      tx.query<{ today: string }>(
        `select (now() at time zone t.timezone)::date::text as today
           from public.tenants t
          where t.id = $1::uuid`,
        [tenantId],
      ),
    );
    const today = res.rows[0]?.today;
    if (!today || !/^\d{4}-\d{2}-\d{2}$/.test(today)) {
      throw internalError('Failed to resolve the company date');
    }
    return today;
  }
}
```

**N4. Create** `src/payroll/payroll-settings.service.ts`:

```ts
import { Injectable, Logger } from '@nestjs/common';
import { SupabaseClientFactory } from '../common/factories/supabase-client.factory';
import { PgPoolFactory } from '../common/pg/pg-pool.factory';
import type { RequestUser } from '../common/interfaces/request-user.interface';
import {
  internalError,
  requireTenant,
  validationError,
  writeAuditRow,
} from './payroll.helpers';
import {
  DIVISOR_CONVENTIONS,
  DivisorConvention,
  PayrollSettingsView,
} from './dto/payroll-settings.dto';

export const DEFAULT_DIVISOR: DivisorConvention = 'fixed-26';

interface SettingsRow {
  divisor_convention: string;
  first_salary_month: string | null;
  updated_at: string;
}

/**
 * The company's payroll settings (28-3): the wage divisor (one setting, no
 * history, every change audited with old and new values) and the first
 * salary month (saved by the first run, never moved). An absent row reads as
 * the defaults. Plain table reads and writes, zero database functions.
 */
@Injectable()
export class PayrollSettingsService {
  private readonly logger = new Logger(PayrollSettingsService.name);

  constructor(
    private readonly supabaseFactory: SupabaseClientFactory,
    private readonly pg: PgPoolFactory,
  ) {}

  /** The settings for one company; an absent row reads as the defaults. */
  async read(tenantId: string): Promise<PayrollSettingsView> {
    const { data, error } = await this.supabaseFactory
      .createAdmin()
      .from('payroll_settings')
      .select('divisor_convention, first_salary_month, updated_at')
      .eq('tenant_id', tenantId)
      .maybeSingle<SettingsRow>();
    if (error) {
      this.logger.error('Failed to read the payroll settings:', { error });
      throw internalError('Failed to load the payroll settings');
    }
    return {
      divisorConvention: (data?.divisor_convention ??
        DEFAULT_DIVISOR) as DivisorConvention,
      firstSalaryMonth: data?.first_salary_month ?? null,
      updatedAt: data?.updated_at ?? null,
    };
  }

  get(user: RequestUser): Promise<PayrollSettingsView> {
    return this.read(requireTenant(user));
  }

  /** Save the divisor. Saving the current value writes and audits nothing. */
  async saveDivisor(
    user: RequestUser,
    divisorConvention: string,
  ): Promise<PayrollSettingsView> {
    const tenantId = requireTenant(user);
    if (
      !DIVISOR_CONVENTIONS.includes(divisorConvention as DivisorConvention)
    ) {
      throw validationError(
        `divisorConvention must be one of ${DIVISOR_CONVENTIONS.join(', ')}`,
      );
    }

    // The row lock makes the audited "old" value exact under concurrent
    // saves: the second save reads the first save's value.
    let previous: string;
    try {
      previous = await this.pg.withTransaction(async (tx) => {
        await tx.query(
          `insert into public.payroll_settings (tenant_id)
           values ($1::uuid)
           on conflict (tenant_id) do nothing`,
          [tenantId],
        );
        const current = await tx.query<{ divisor_convention: string }>(
          `select divisor_convention from public.payroll_settings
            where tenant_id = $1::uuid
            for update`,
          [tenantId],
        );
        const old = current.rows[0]?.divisor_convention ?? DEFAULT_DIVISOR;
        if (old !== divisorConvention) {
          await tx.query(
            `update public.payroll_settings
                set divisor_convention = $2, updated_at = now(),
                    updated_by = $3::uuid
              where tenant_id = $1::uuid`,
            [tenantId, divisorConvention, user.userId],
          );
        }
        return old;
      });
    } catch (error) {
      this.logger.error('Failed to save the payroll settings:', { error });
      throw internalError('Failed to save the payroll settings');
    }

    if (previous !== divisorConvention) {
      await writeAuditRow(
        this.supabaseFactory.createAdmin(),
        this.logger,
        'divisor',
        {
          actorId: user.userId,
          tenantId,
          action: 'payroll.divisor_saved',
          targetUser: null,
          details: { old: previous, new: divisorConvention },
        },
      );
    }
    return this.read(tenantId);
  }

  /**
   * Save the first salary month unless one is already saved; it never
   * moves. Returns the stored value (the earlier one if a concurrent first
   * run won).
   */
  async claimFirstSalaryMonth(
    tenantId: string,
    month: string,
  ): Promise<string> {
    try {
      const res = await this.pg.withTransaction((tx) =>
        tx.query<{ first_salary_month: string }>(
          `insert into public.payroll_settings (tenant_id, first_salary_month)
           values ($1::uuid, $2)
           on conflict (tenant_id) do update
             set first_salary_month = coalesce(
               public.payroll_settings.first_salary_month,
               excluded.first_salary_month)
           returning first_salary_month`,
          [tenantId, month],
        ),
      );
      return res.rows[0].first_salary_month;
    } catch (error) {
      this.logger.error('Failed to save the first salary month:', { error });
      throw internalError('Failed to start the payroll run');
    }
  }
}
```

**N5. Replace the whole file** `src/payroll/payroll-month-status.service.ts` with:

```ts
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { SupabaseClientFactory } from '../common/factories/supabase-client.factory';
import { PgPoolFactory } from '../common/pg/pg-pool.factory';
import { ErrorCode } from '../common/enums/error-code.enum';
import type { RequestUser } from '../common/interfaces/request-user.interface';
import { monthLabel } from '../common/month-label';
import { internalError, requireTenant } from './payroll.helpers';
import { isMonthKey } from './effective-dating';
import {
  DIVISOR_CONVENTIONS,
  DivisorConvention,
  PayrollMonthStatusView,
} from './dto/payroll-settings.dto';
import { PayrollClock } from './payroll-clock.service';
import { PayrollSettingsService } from './payroll-settings.service';
import { monthEnd } from './run-window';
import {
  lockedRunMessage,
  reminderPhase,
  runRefusal,
  salaryMonthOf,
} from './salary-month';

/** Everything a salary-month decision reads, read once (28-3). */
export interface SalaryMonthFacts {
  /** Company-local today, YYYY-MM-DD (PayrollClock). */
  today: string;
  firstSalaryMonth: string | null;
  lockedMonths: Set<string>;
  salaryMonth: string;
  divisorConvention: DivisorConvention;
}

interface CompletedRunRow {
  month: string;
  summary: Record<string, unknown> | null;
}

/**
 * What one month looks like for payroll (28-3, SPEC CAP-8): the salary month
 * the company is on (`runnableMonth`), whether the asked month can be run
 * today and why not, the reminder phase, the salary month's loose ends, the
 * divisor setting and the divisor of the month's last completed run.
 * `cutoffDay`, `payDate` and `effectiveFrom` stay on the wire as null for
 * older consoles (SNR3). `firstPayrollMonth` carries the first salary month
 * and `notRunnableReason` says why a month has no Fenzit payroll history —
 * the payslip and off-cycle reads keep using both. Zero database functions;
 * explicit tenant filters.
 */
@Injectable()
export class PayrollMonthStatusService {
  private readonly logger = new Logger(PayrollMonthStatusService.name);

  constructor(
    private readonly supabaseFactory: SupabaseClientFactory,
    private readonly pg: PgPoolFactory,
    private readonly clock: PayrollClock,
    private readonly settings: PayrollSettingsService,
  ) {}

  /** The salary-month facts the run gate and month status share. */
  async facts(tenantId: string): Promise<SalaryMonthFacts> {
    const [today, settings, locksRead] = await Promise.all([
      this.clock.today(tenantId),
      this.settings.read(tenantId),
      this.supabaseFactory
        .createAdmin()
        .from('payroll_month_locks')
        .select('month')
        .eq('tenant_id', tenantId),
    ]);
    if (locksRead.error) {
      this.logger.error('Failed to read the month locks:', {
        error: locksRead.error,
      });
      throw internalError('Failed to load the payroll month status');
    }
    const lockedMonths = new Set(
      ((locksRead.data ?? []) as Array<{ month: string }>).map((r) => r.month),
    );
    return {
      today,
      firstSalaryMonth: settings.firstSalaryMonth,
      lockedMonths,
      salaryMonth: salaryMonthOf(
        settings.firstSalaryMonth,
        lockedMonths,
        today,
      ),
      divisorConvention: settings.divisorConvention,
    };
  }

  /** `monthParam` is YYYY-MM, or `current` for the salary month. */
  async monthStatus(
    user: RequestUser,
    monthParam: string,
  ): Promise<PayrollMonthStatusView> {
    const tenantId = requireTenant(user);
    if (monthParam !== 'current' && !isMonthKey(monthParam)) {
      throw new BadRequestException({
        error_code: ErrorCode.VALIDATION_ERROR,
        message: 'month must be a real month written as YYYY-MM, or current',
      });
    }
    const facts = await this.facts(tenantId);
    const month = monthParam === 'current' ? facts.salaryMonth : monthParam;

    const [runsRead, looseEnds] = await Promise.all([
      this.supabaseFactory
        .createAdmin()
        .from('payroll_runs')
        .select('month, summary')
        .eq('tenant_id', tenantId)
        .in('month', [...new Set([month, facts.salaryMonth])])
        .eq('status', 'completed')
        .order('finished_at', { ascending: false }),
      this.looseEnds(tenantId, facts.salaryMonth, facts.today),
    ]);
    if (runsRead.error) {
      this.logger.error('Failed to read the completed runs:', {
        error: runsRead.error,
      });
      throw internalError('Failed to load the payroll month status');
    }
    const completed = (runsRead.data ?? []) as unknown as CompletedRunRow[];
    const lastDivisor = completed.find((r) => r.month === month)?.summary?.[
      'divisor'
    ];
    const locked = facts.lockedMonths.has(month);
    const runBlockedReason = locked
      ? lockedRunMessage(month)
      : (runRefusal(
          month,
          facts.firstSalaryMonth,
          facts.salaryMonth,
          facts.today,
        )?.message ?? null);
    const first = facts.firstSalaryMonth;

    return {
      month,
      runnableMonth: facts.salaryMonth,
      canRun: runBlockedReason === null,
      runBlockedReason,
      reminderPhase: reminderPhase(
        facts.salaryMonth,
        facts.today,
        completed.some((r) => r.month === facts.salaryMonth),
      ),
      pendingLeaveRequests: looseEnds.pendingLeaveRequests,
      missingCheckouts: looseEnds.missingCheckouts,
      divisorConvention: facts.divisorConvention,
      lastRunDivisor: DIVISOR_CONVENTIONS.includes(
        lastDivisor as DivisorConvention,
      )
        ? (lastDivisor as DivisorConvention)
        : null,
      cutoffDay: null,
      payDate: null,
      effectiveFrom: null,
      locked,
      firstPayrollMonth: first,
      notRunnableReason:
        first === null
          ? 'No salary has been run in Fenzit yet'
          : month < first
            ? `${monthLabel(month)} was paid outside Fenzit — the first salary month is ${monthLabel(first)}`
            : null,
    };
  }

  /**
   * The salary month's loose ends (SR8): leave requests with a pending day
   * in the month, and past days with a check-in but no check-out. Effective
   * instants follow the day-status engine: a live day override's manual
   * time wins over the GPS record, and a status correction settles the day.
   */
  private async looseEnds(
    tenantId: string,
    salaryMonth: string,
    today: string,
  ): Promise<{ pendingLeaveRequests: number; missingCheckouts: number }> {
    const from = `${salaryMonth}-01`;
    const to = monthEnd(salaryMonth);
    try {
      return await this.pg.withTransaction(async (tx) => {
        const pending = await tx.query<{ n: number }>(
          `select count(distinct d.leave_request_id)::int as n
             from public.leave_request_days d
            where d.tenant_id = $1::uuid
              and d.state = 'pending'
              and d.leave_date between $2::date and $3::date`,
          [tenantId, from, to],
        );
        const missing = await tx.query<{ n: number }>(
          `select count(*)::int as n
             from public.attendance_records r
             join public.memberships m
               on m.user_id = r.employee_id
              and m.tenant_id = r.tenant_id
              and m.role = 'employee'
              and m.status = 'active'
             left join public.attendance_day_overrides o
               on o.tenant_id = r.tenant_id
              and o.employee_id = r.employee_id
              and o.work_date = r.work_date
              and o.deleted_at is null
            where r.tenant_id = $1::uuid
              and r.work_date between $2::date and $3::date
              and r.work_date < $4::date
              and o.status is null
              and coalesce(o.manual_checkout_at, r.checkout_at) is null`,
          [tenantId, from, to, today],
        );
        return {
          pendingLeaveRequests: pending.rows[0]?.n ?? 0,
          missingCheckouts: missing.rows[0]?.n ?? 0,
        };
      });
    } catch (error) {
      this.logger.error('Failed to count the salary month loose ends:', {
        error,
      });
      throw internalError('Failed to load the payroll month status');
    }
  }
}
```

**N6. Replace the whole file** `src/payroll/payroll-config.controller.ts` with:

```ts
import {
  Body,
  Controller,
  Get,
  GoneException,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Can } from '../common/decorators/can.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ErrorCode } from '../common/enums/error-code.enum';
import type { RequestUser } from '../common/interfaces/request-user.interface';
import {
  PayrollMonthStatusView,
  PayrollSettingsView,
  PutPayrollSettingsDto,
} from './dto/payroll-settings.dto';
import { AuditEntryView, LockView } from './dto/payroll-lock.dto';
import { PayrollAuditService } from './payroll-audit.service';
import { PayrollLockService } from './payroll-lock.service';
import { PayrollMonthStatusService } from './payroll-month-status.service';
import { PayrollSettingsService } from './payroll-settings.service';

/** 28-3: the salary calendar and the state-rules flag are gone. Older
 *  consoles call the four legacy routes until 28-5 ships; 28-6 deletes
 *  them. */
function removed(message: string): GoneException {
  return new GoneException({
    error_code: ErrorCode.PAYROLL_ENDPOINT_REMOVED,
    message,
  });
}

/**
 * The payroll settings surface (28-3: the wage divisor), the month-status
 * read the console and the run gate consume, the permanent month lock
 * (CAP-9) and the audit-trail read (CAP-11). Company-admin only
 * (`payroll.config`, outside ADMIN_PERMISSIONS). One audit entry per real
 * change.
 */
@ApiTags('Payroll')
@ApiBearerAuth()
@Controller('payroll')
export class PayrollConfigController {
  constructor(
    private readonly settingsService: PayrollSettingsService,
    private readonly monthStatusService: PayrollMonthStatusService,
    private readonly lockService: PayrollLockService,
    private readonly auditService: PayrollAuditService,
  ) {}

  @Get('settings')
  @Can('payroll.config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      "The company's payroll settings: how a day's pay is worked out (the divisor, fixed-26 by default) and the first salary month (null until the first run)",
  })
  @ApiOkResponse({ type: PayrollSettingsView })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  getSettings(@CurrentUser() user: RequestUser) {
    return this.settingsService.get(user);
  }

  @Put('settings')
  @Can('payroll.config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      "Set how a day's pay is worked out (fixed-26, fixed-30 or calendar). Used by the next run of the salary month; locked payslips keep their snapshot. Each change is audited with its old and new values; saving the current value changes nothing.",
  })
  @ApiOkResponse({ type: PayrollSettingsView })
  @ApiResponse({ status: 422, description: 'Not one of the three divisors' })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  saveSettings(
    @CurrentUser() user: RequestUser,
    @Body() dto: PutPayrollSettingsDto,
  ) {
    return this.settingsService.saveDivisor(user, dto.divisorConvention);
  }

  @Get('months/:month')
  @Can('payroll.config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'One month for payroll: the salary month (runnableMonth), whether this month can be run today and why not, the reminder phase, the salary month loose ends, the divisor and the last run divisor, the lock flag. Pass `current` for the salary month.',
  })
  @ApiOkResponse({
    type: PayrollMonthStatusView,
    description: 'The month status',
  })
  @ApiResponse({ status: 400, description: 'month must be YYYY-MM or current' })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  monthStatus(@CurrentUser() user: RequestUser, @Param('month') month: string) {
    return this.monthStatusService.monthStatus(user, month);
  }

  @Post('months/:month/lock')
  @Can('payroll.config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Permanently lock a completed month — its payslips, deductions and every attendance and leave date of the month become final. Refused while a run is still in progress, or before the month has any completed run. There is no unlock: missed pay goes through an off-cycle payout instead.',
  })
  @ApiOkResponse({
    type: LockView,
    description:
      'The lock, with the confirmation copy the admin accepted (permanence, the off-cycle remedy, staged off-cycle lines)',
  })
  @ApiResponse({
    status: 409,
    description:
      'Already locked, a run still in progress, or no completed run yet ("run payroll first")',
  })
  @ApiResponse({ status: 422, description: 'month must be YYYY-MM' })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  lock(@CurrentUser() user: RequestUser, @Param('month') month: string) {
    return this.lockService.lock(user, month);
  }

  @Get('months/:month/lock')
  @Can('payroll.config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      "One month's lock — who locked it, when, and the confirmation copy. 404 while the month is unlocked (the month-status read carries the plain flag).",
  })
  @ApiOkResponse({ type: LockView })
  @ApiResponse({ status: 404, description: 'The month is not locked' })
  @ApiResponse({ status: 422, description: 'month must be YYYY-MM' })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  getLock(@CurrentUser() user: RequestUser, @Param('month') month: string) {
    return this.lockService.get(user, month);
  }

  @Get('audit')
  @Can('payroll.config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'The payroll audit trail: one entry per real payroll change (components, structures, heads, divisor, PF config, run overrides, runs, locks; older calendar and state-rules entries stay), newest first, up to 100.',
  })
  @ApiOkResponse({ type: [AuditEntryView] })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  audit(@CurrentUser() user: RequestUser) {
    return this.auditService.list(user);
  }

  // -- legacy routes (28-3: answered for older consoles; 28-6 deletes) -----

  @Get('calendar')
  @Can('payroll.config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Removed (28-3): always an empty list. The divisor now lives in GET /payroll/settings.',
  })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  listCalendar(): [] {
    return [];
  }

  @Put('calendar')
  @Can('payroll.config')
  @ApiOperation({
    summary:
      'Removed (28-3): always 410. Set the divisor with PUT /payroll/settings.',
  })
  @ApiResponse({ status: 410, description: 'The salary calendar is removed' })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  saveCalendar(): never {
    throw removed(
      "The salary calendar has been removed. Set how a day's pay is worked out on Salary Structure.",
    );
  }

  @Get('state-rules')
  @Can('payroll.config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Removed (28-3): always { notified: false }.',
  })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  readStateRules(): { notified: false; updatedAt: string } {
    return { notified: false, updatedAt: new Date(0).toISOString() };
  }

  @Put('state-rules')
  @Can('payroll.config')
  @ApiOperation({ summary: 'Removed (28-3): always 410.' })
  @ApiResponse({ status: 410, description: 'The state-rules flag is removed' })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  saveStateRules(): never {
    throw removed('State rules are no longer set in Fenzit.');
  }
}
```

**N7. Replace the whole file** `src/attendance/payroll-date-gate.ts` with:

```ts
import { HttpException, HttpStatus } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { ErrorCode } from '../common/enums/error-code.enum';
import { payrollRunAdvisoryKey } from '../common/pg/advisory-keys';
import { monthLabel } from '../common/month-label';

/**
 * The payroll-lock date gate (23-7; 28-3 removed the cut-off), attendance-
 * local: once a salary month is locked, every attendance and leave date in
 * it (the 1st to the last day) is final, and an edit of one is refused with
 * 409 PAYROLL_MONTH_LOCKED. Dates in unlocked months stay editable.
 *
 * Plain table reads only — no import from payroll/ internals (the same seam
 * every other module keeps).
 *
 * The range form (assertPayrollDatesEditable) serves the multi-date leave
 * writes: a request whose dates span months is refused WHOLE when any one of
 * its dates is frozen. The probe form (hasFrozenPayrollDate) serves the one
 * path that must never throw: the check-in's leave auto-cancel runs inside
 * the check-in transaction, so on a frozen date it skips the cancel instead
 * of failing the check-in. The subset form (frozenPayrollDates) serves the
 * disable sweep, which carves frozen dates out.
 */

function lockedError(message: string): HttpException {
  return new HttpException(
    { error_code: ErrorCode.PAYROLL_MONTH_LOCKED, message },
    HttpStatus.CONFLICT,
  );
}

/**
 * The one resolution body behind all three surfaces: which of `dates` sit in
 * a locked month. Answers date → its month for every frozen date.
 *
 * Serialization: the gate takes a shared xact advisory lock on each date's
 * month payroll-run key BEFORE reading the lock rows — the lock service and
 * the run engine take the same key exclusively, so no lock insert nor run
 * write can land between this read and the caller's commit (the shared lock
 * holds to COMMIT). Shared locks never conflict with each other, so no
 * cross-caller cycle is possible.
 *
 * Runs inside the caller's transaction. Empty input resolves to an empty map.
 */
async function frozenFacts(
  tx: PoolClient,
  tenantId: string,
  dates: string[],
): Promise<Map<string, string>> {
  const frozen = new Map<string, string>();
  if (dates.length === 0) return frozen;

  const months = [...new Set(dates.map((d) => d.slice(0, 7)))].sort();
  for (const month of months) {
    await tx.query(
      `select pg_advisory_xact_lock_shared(hashtextextended($1::text, 0))`,
      [payrollRunAdvisoryKey(tenantId, month)],
    );
  }
  const lockRes = await tx.query<{ month: string }>(
    `select month from public.payroll_month_locks
     where tenant_id = $1::uuid and month = any($2::text[])`,
    [tenantId, months],
  );
  if (lockRes.rows.length === 0) return frozen;
  const locked = new Set(lockRes.rows.map((r) => r.month));

  for (const d of dates) {
    const month = d.slice(0, 7);
    if (locked.has(month)) frozen.set(d, month);
  }
  return frozen;
}

/**
 * 409 when `workDate` sits in a locked payroll month; otherwise resolve.
 * The corrections surface (put + delete) calls this single-date form.
 */
export function assertPayrollDateEditable(
  tx: PoolClient,
  tenantId: string,
  workDate: string,
): Promise<void> {
  return assertPayrollDatesEditable(tx, tenantId, [workDate], 'corrected');
}

/**
 * 409 when ANY date in `dates` sits in a locked payroll month. The leave
 * write paths call this range form — a request is applied/approved whole or
 * not at all. The refusal names the EARLIEST frozen date.
 */
export function assertPayrollDatesEditable(
  tx: PoolClient,
  tenantId: string,
  dates: string[],
  noun = 'changed',
): Promise<void> {
  return (async () => {
    const frozen = await frozenFacts(tx, tenantId, dates);
    if (frozen.size === 0) return;
    const earliest = [...frozen.keys()].sort()[0];
    const month = frozen.get(earliest)!;
    throw lockedError(
      `${monthLabel(month)} is locked for payroll — ${earliest} can no longer be ${noun}`,
    );
  })();
}

/**
 * Non-throwing probe: does ANY of `dates` sit in a locked payroll month?
 * It never answers the business 409 — the check-in's leave auto-cancel
 * skips the cancel on a frozen date instead of failing the check-in. (Real
 * DB failures still reject; the caller fails loud on those, as it should.)
 */
export function hasFrozenPayrollDate(
  tx: PoolClient,
  tenantId: string,
  dates: string[],
): Promise<boolean> {
  return frozenFacts(tx, tenantId, dates).then((f) => f.size > 0);
}

/**
 * The FULL frozen subset of `dates` — for callers that must carve a write
 * around the lock rather than refuse it wholesale: the disable sweep
 * cancels an employee's approved days from today onward, and a frozen date
 * among them is SKIPPED (logged) while the rest still cancel. Same
 * non-throwing contract as the probe.
 */
export function frozenPayrollDates(
  tx: PoolClient,
  tenantId: string,
  dates: string[],
): Promise<Set<string>> {
  return frozenFacts(tx, tenantId, dates).then((f) => new Set(f.keys()));
}
```

### Group R — the run service (fenzit-be)

**R1.** `src/payroll/payroll-run.service.ts`. Find:
```
import { SupabaseClientFactory } from '../common/factories/supabase-client.factory';
import { PgPoolFactory } from '../common/pg/pg-pool.factory';
import type { RequestUser } from '../common/interfaces/request-user.interface';
import { ErrorCode } from '../common/enums/error-code.enum';
import { isMonthKey } from './effective-dating';
import {
  CALENDAR_DEFAULTS,
  PayrollMonthStatusService,
} from './payroll-month-status.service';
import {
  internalError,
  requireTenant,
  validationError,
} from './payroll.helpers';
import { PostPayrollRunDto, PayrollRunView } from './dto/payroll-run.dto';
import { PayrollRunEngineService } from './payroll-run-engine.service';
import { PayrollLockService } from './payroll-lock.service';
```
Replace with:
```
import { SupabaseClientFactory } from '../common/factories/supabase-client.factory';
import type { RequestUser } from '../common/interfaces/request-user.interface';
import { ErrorCode } from '../common/enums/error-code.enum';
import { isMonthKey } from './effective-dating';
import { PayrollMonthStatusService } from './payroll-month-status.service';
import { PayrollSettingsService } from './payroll-settings.service';
import {
  internalError,
  requireTenant,
  validationError,
} from './payroll.helpers';
import { PostPayrollRunDto, PayrollRunView } from './dto/payroll-run.dto';
import { PayrollRunEngineService } from './payroll-run-engine.service';
import { lockedRunMessage, runRefusal, salaryMonthOf } from './salary-month';
```

**R2.** `src/payroll/payroll-run.service.ts`. Find:
```
 * The run lifecycle (CAP-3): the owner enqueues a month, the engine executes
 * it in-process, the status polls. Acceptance gates — the first-payroll-month
 * bound, the future, the cut-off day (tenant time), and the permanent month
 * lock (23-7) — each refuse in plain English with zero payslips written. A
 * queued or running run for the month
```
Replace with:
```
 * The run lifecycle (CAP-3): any company admin enqueues the salary month, the
 * engine executes it in-process, the status polls. One month at a time
 * (28-3, CAP-8): the permanent month lock (23-7), a month before the first
 * salary month, a month that has not ended (tenant time) and a month after
 * the salary month each refuse in plain English with zero payslips written.
 * The company's first run saves its first salary month. A
 * queued or running run for the month
```

**R3.** `src/payroll/payroll-run.service.ts`. Find:
```
    private readonly supabaseFactory: SupabaseClientFactory,
    private readonly pg: PgPoolFactory,
    private readonly engine: PayrollRunEngineService,
    private readonly monthStatus: PayrollMonthStatusService,
    private readonly lockService: PayrollLockService,
  ) {}
```
Replace with:
```
    private readonly supabaseFactory: SupabaseClientFactory,
    private readonly engine: PayrollRunEngineService,
    private readonly monthStatus: PayrollMonthStatusService,
    private readonly settings: PayrollSettingsService,
  ) {}
```

**R4.** `src/payroll/payroll-run.service.ts`. Find:
```
    // The bound: refuse only a month BEFORE the first payroll month. A
    // company with no join dates yet has no bound — the run itself answers
    // the no_employees completion (the fixture's zero-employee company).
    const status = await this.monthStatus.monthStatus(user, dto.month);
    if (
      status.firstPayrollMonth !== null &&
      dto.month < status.firstPayrollMonth
    ) {
      throw validationError(status.notRunnableReason ?? '');
    }

    // The cut-off day gate (tenant time): the run opens on the month's
    // resolved cut-off day, never before.
    const today = await this.tenantToday(tenantId);
    if (today < `${dto.month}-01`) {
      throw validationError(
        `${dto.month} has not started yet — runs open once the month has begun`,
      );
    }
    if (today.slice(0, 7) === dto.month) {
      const dayOfMonth = Number(today.slice(8, 10));
      const cutoff =
        (await this.resolvedCutoff(tenantId, dto.month)) ??
        CALENDAR_DEFAULTS.cutoffDay;
      if (dayOfMonth < cutoff) {
        throw validationError(
          `the ${dto.month} run opens on day ${cutoff} of the month (the attendance cut-off) — today is day ${dayOfMonth}`,
        );
      }
    }

    // The permanent lock (23-7): a locked month's payslips are final — no
    // re-run, ever (the override's "survives unlocked re-runs" story stops
    // here too).
    if (await this.lockService.isLocked(tenantId, dto.month)) {
      throw new ConflictException({
        error_code: ErrorCode.PAYROLL_MONTH_LOCKED,
        message: `${dto.month} is locked for payroll — its payslips are final and cannot be re-run`,
      });
    }
```
Replace with:
```
    // One month at a time (28-3, CAP-8). The permanent lock (23-7) first: a
    // locked month's payslips are final — no re-run, ever.
    const facts = await this.monthStatus.facts(tenantId);
    if (facts.lockedMonths.has(dto.month)) {
      throw new ConflictException({
        error_code: ErrorCode.PAYROLL_MONTH_LOCKED,
        message: lockedRunMessage(dto.month),
      });
    }
    // Only the salary month, and only once it has ended (tenant time).
    const refusal = runRefusal(
      dto.month,
      facts.firstSalaryMonth,
      facts.salaryMonth,
      facts.today,
    );
    if (refusal) {
      throw new ConflictException({
        error_code: refusal.code,
        message: refusal.message,
      });
    }
    // The company's first run saves its first salary month; it never moves.
    // If a concurrent first run saved a different month, re-check against
    // the stored one.
    if (facts.firstSalaryMonth === null) {
      const first = await this.settings.claimFirstSalaryMonth(
        tenantId,
        dto.month,
      );
      const again = runRefusal(
        dto.month,
        first,
        salaryMonthOf(first, facts.lockedMonths, facts.today),
        facts.today,
      );
      if (again) {
        throw new ConflictException({
          error_code: again.code,
          message: again.message,
        });
      }
    }
```

**R5.** `src/payroll/payroll-run.service.ts`. Find:
```

  private async tenantToday(tenantId: string): Promise<string> {
    return this.pg.withTransaction(async (tx) => {
      const res = await tx.query<{ today: string }>(
        `select (now() at time zone (select timezone from public.tenants where id = $1::uuid))::date::text as today`,
        [tenantId],
      );
      return res.rows[0]?.today ?? '';
    });
  }

  private async resolvedCutoff(
    tenantId: string,
    month: string,
  ): Promise<number | null> {
    const { data, error } = await this.supabaseFactory
      .createAdmin()
      .from('payroll_calendar')
      .select('effective_from, cutoff_day')
      .eq('tenant_id', tenantId)
      .lte('effective_from', `${month}-01`)
      .order('effective_from', { ascending: true });
    if (error) {
      this.logger.error('Failed to read the calendar for the cut-off gate:', {
        error,
      });
      throw internalError('Failed to start the payroll run');
    }
    const row = (
      (data ?? []) as Array<{ effective_from: string; cutoff_day: number }>
    ).at(-1);
    return row?.cutoff_day ?? null;
  }
}
```
Replace with:
```
}
```

**R6.** `src/payroll/dto/payroll-run.dto.ts`. Find:
```
      "The month to run, YYYY-MM. Accepted only for months on/after the company's first payroll month, not in the future, and on/after the month's cut-off day (tenant time) — each refusal carries its plain-English reason.",
```
Replace with:
```
      "The month to run, YYYY-MM. Accepted only for the company's salary month (the oldest unlocked month from its first salary month), and only once that month has ended (tenant time) — each refusal carries its plain-English reason.",
```

**R7.** `src/payroll/payroll-run.controller.ts`. Find:
```
      "Enqueue the monthly run for one month — accepted only on/after the company's first payroll month, not in the future, and on/after the month's cut-off day (tenant time). Async: poll GET /payroll/runs/:id.",
```
Replace with:
```
      "Enqueue the run for the company's salary month — accepted only for that month and only once it has ended (tenant time). The company's first run saves its first salary month. Async: poll GET /payroll/runs/:id.",
```

**R8.** `src/payroll/payroll-run.controller.ts`. Find:
```
  @ApiResponse({
    status: 422,
    description:
      'The plain-English refusal: before the bound, a future month, or before the cut-off day',
  })
```
Replace with:
```
  @ApiResponse({
    status: 409,
    description:
      'The plain-English refusal: the month is locked, was paid outside Fenzit, has not ended yet, or an earlier month is not locked yet',
  })
  @ApiResponse({ status: 422, description: 'month must be YYYY-MM' })
```

### Group E — the run engine (fenzit-be, `src/payroll/payroll-run-engine.service.ts`)

**E1.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
import { CALENDAR_DEFAULTS } from './payroll-month-status.service';
```
Replace with:
```
import { PayrollSettingsService } from './payroll-settings.service';
```

**E2.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
import { isMonthKey } from './effective-dating';
import { capPayable, lopWindow, payableWindow } from './run-window';
```
Replace with:
```
import { capPayable, payableWindow } from './run-window';
```

**E3.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
interface CalendarRow {
  effective_from: string;
  divisor_convention: string;
  cutoff_day: number;
  pay_date: number;
}

interface RecoveryRow {
```
Replace with:
```
interface RecoveryRow {
```

**E4.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
  divisorConvention: string;
  cutoffDay: number;
  payDate: number;
}

const FY_START = '2026-04';
```
Replace with:
```
  divisorConvention: string;
}

const FY_START = '2026-04';
```

**E5.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
    private readonly storageService: StorageService,
  ) {}
```
Replace with:
```
    private readonly storageService: StorageService,
    private readonly settings: PayrollSettingsService,
  ) {}
```

**E6.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
              computed.divisorConvention,
              computed.cutoffDay,
              computed.payDate,
```
Replace with:
```
              computed.divisorConvention,
              // 28-3: no cut-off or pay date any more; the nullable columns
              // stay for older app builds (SNR3).
              null,
              null,
```

**E7.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
    // -- the config snapshot (month-start resolution, read once) -----------
    const calendarRes = await admin
      .from('payroll_calendar')
      .select('effective_from, divisor_convention, cutoff_day, pay_date')
      .eq('tenant_id', tenantId)
      .order('effective_from', { ascending: true });
    if (calendarRes.error) throw new Error('the calendar could not be loaded');
    const calendarRows = (
      (calendarRes.data ?? []) as unknown as CalendarRow[]
    ).map((r) => ({
      effectiveFrom: r.effective_from,
      divisorConvention: r.divisor_convention,
      cutoffDay: r.cutoff_day,
      payDate: r.pay_date,
    }));
    const resolvedFor = (m: string) =>
      calendarRows
        .filter((r) => r.effectiveFrom <= `${m}-01`)
        .sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : 1))
        .at(-1);
    const cutoffOf = (m: string): number =>
      isMonthKey(m)
        ? (resolvedFor(m)?.cutoffDay ?? CALENDAR_DEFAULTS.cutoffDay)
        : CALENDAR_DEFAULTS.cutoffDay;
    const resolved = resolvedFor(month);
    const divisorConvention =
      resolved?.divisorConvention ?? CALENDAR_DEFAULTS.divisorConvention;
    const cutoffDay = resolved?.cutoffDay ?? CALENDAR_DEFAULTS.cutoffDay;
    const payDate = resolved?.payDate ?? CALENDAR_DEFAULTS.payDate;
    const divisor =
```
Replace with:
```
    // -- the config snapshot (read once) -----------------------------------
    // 28-3: the divisor is one company setting with no history; a re-run of
    // the unlocked salary month uses the current value.
    const { divisorConvention } = await this.settings.read(tenantId);
    const divisor =
```

**E8.** `src/payroll/payroll-run-engine.service.ts` (the early return for a company with nobody to pay; 8-space indent). Find:
```
        wagePeriodEnd: monthEndOf(month),
        divisorConvention,
        cutoffDay,
        payDate,
      };
```
Replace with:
```
        wagePeriodEnd: monthEndOf(month),
        divisorConvention,
      };
```

**E8b.** `src/payroll/payroll-run-engine.service.ts` (the early-return summary for a company with nobody to pay, so `lastRunDivisor` is never null after a completed run and 28-4's divisor check works for it). Find:
```
          month,
          status: 'no_employees',
```
Replace with:
```
          month,
          status: 'no_employees',
          divisor: divisorConvention,
```

**E9.** `src/payroll/payroll-run-engine.service.ts` (the final return; 6-space indent). Find:
```
      wagePeriodEnd: monthEndOf(month),
      divisorConvention,
      cutoffDay,
      payDate,
    };
```
Replace with:
```
      wagePeriodEnd: monthEndOf(month),
      divisorConvention,
    };
```

**E10.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
        divisor: divisorConvention,
        cutoff_day: cutoffDay,
        pay_date: payDate,
```
Replace with:
```
        divisor: divisorConvention,
```

**E11.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
    // payable = month-only employment days; the LOP window is the OWNED
    // date set (month dates ≤ cut-off + prior month's post-cut-off dates)
    // and can reach outside the payable month (the November row's Oct-27
    // prior-period leave).
```
Replace with:
```
    // payable = month-only employment days. 28-3: there is no cut-off, so
    // the LOP window is the same month-only set, uncapped.
```

**E12.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
      lopByUser.set(member.user_id, lopWindow(employment, month, cutoffOf));
```
Replace with:
```
      lopByUser.set(member.user_id, payableWindow(employment, month));
```

**E13.** `src/payroll/payroll-run-engine.service.ts`. Find:
```
      // LOP attribution is by OWNERSHIP over the uncapped owned-date set —
      // the November row's Oct-27 prior-period leave LOPs even though the
      // date is not payable in November.
```
Replace with:
```
      // LOP reads the month's own employment dates, uncapped (28-3).
```

### Group W — window and doc comments (fenzit-be)

**W1.** `src/payroll/run-window.ts`. Find:
```
 * The canonical fixture's asserted day-counts pin this shape (verified
 * against every row; see plan-23-6 §The window decision):
 *  - PAYABLE days = the employment window ∩ the run month itself, capped at
 *    the divisor keeping the EARLIEST dates (C: Oct 20–31 = 12; C2: Oct 1–10
 *    = 10; base A: 31 → 26; calendar: 31; November: 30 → 26).
 *  - LOP attribution follows date OWNERSHIP (fixed by the OWNING month's
 *    resolved cut-off, never the consuming run's): month M's run owns M's
 *    dates ≤ cutoff(M) plus M−1's post-cut-off dates. The November row's
 *    Oct-27 prior-period leave LOPs in November (1.0) even though the date
 *    is not payable there — attribution is by ownership, not by the payable
 *    set. The one fixture row this rule answers differently is September's
 *    "payable 25" text (the rule gives 26); the row's asserted number (PF
 *    1,800.00, ceiling binding) is identical either way.
 */
```
Replace with:
```
 * The canonical fixture's asserted day-counts pin this shape:
 *  - PAYABLE days = the employment window ∩ the run month itself, capped at
 *    the divisor keeping the EARLIEST dates (C: Oct 20–31 = 12; C2: Oct 1–10
 *    = 10; base A: 31 → 26; calendar: 31; November: 30 → 26).
 *  - LOP reads the same month-only employment dates, uncapped. 28-3 removed
 *    the cut-off: a date belongs to its own month's run only (the Oct-27
 *    leave LOPs in October).
 */
```

**W2.** `src/payroll/run-window.ts`. Find:
```
const monthStartOf = (date: string): string => date.slice(0, 7);

/**
 * A date belongs to month M's run for LOP attribution (as a prior-period day)
 * when it falls in M−1 and is after M−1's resolved cut-off; it belongs to its
 * own month's run when it is on/before that month's cut-off.
 */
export function ownedByRun(
  date: string,
  month: string,
  cutoffOf: (m: string) => number,
): boolean {
  const own = monthStartOf(date);
  if (own === month) return Number(date.slice(8, 10)) <= cutoffOf(month);
  if (own === prevMonth(month)) {
    return Number(date.slice(8, 10)) > cutoffOf(prevMonth(month));
  }
  return false;
}

/** The payable window for month M
```
Replace with:
```
/** The payable window for month M
```

**W3.** `src/payroll/run-window.ts`. Find:
```
/**
 * The dates month M's run OWNS for LOP/day-status attribution: month M's
 * dates up to its resolved cut-off, plus M−1's post-cut-off dates — always
 * intersected with the employment window, never capped (the November row's
 * Oct-27 prior-period leave LOPs here).
 */
export function lopWindow(
  employment: EmploymentDates,
  month: string,
  cutoffOf: (m: string) => number,
): string[] {
  if (!employment.joinDate) return [];
  const monthStart = `${month}-01`;
  // The span reaches back into the prior month so its post-cut-off dates
  // (owned by this run) are inside it; ownedByRun drops the rest.
  const join = employment.joinDate;
  if (!join) return [];
  const spanStart = join < monthStart ? join : monthStart;
  const end = employment.exitDate
    ? employment.exitDate < monthEnd(month)
      ? employment.exitDate
      : monthEnd(month)
    : monthEnd(month);
  if (spanStart > end) return [];
  // The employment bounds filter the owned set: a pre-join (or post-exit)
  // date is never this employee's LOP, even when the month owns it.
  return datesIn(spanStart, end).filter(
    (d) =>
      d >= join &&
      (!employment.exitDate || d <= employment.exitDate) &&
      ownedByRun(d, month, cutoffOf),
  );
}

/** The divisor cap
```
Replace with:
```
/** The divisor cap
```

**W4.** `src/payroll/run-lop.ts`. Find:
```
 * leave > day-status `absent`. Paid-typed leaves contribute zero. Days
 * The run feeds the OWNED date set (month dates ≤ cut-off + the prior
 * month's post-cut-off dates — uncapped, intersected with employment): the
 * November row's Oct-27 prior-period leave LOPs on a date that is not
 * payable in November. checkout_missing and attendance-data gaps inside a
```
Replace with:
```
 * leave > day-status `absent`. Paid-typed leaves contribute zero. The run
 * feeds the month's own employment dates, uncapped (28-3 removed the
 * cut-off). checkout_missing and attendance-data gaps inside a
```

**W5.** `src/payroll/offcycle-math.ts`. Find:
```
/**
 * The leaver's final run: the LAST run whose owned dates reach the
 * employment window — the run month OWNS the exit date (its month when the
 * day is on or before that month's cut-off, else the successor's). Exit
 * exactly on the cut-off → the own month's final run.
 */
/**
 * The final-run owner rule (CAP-6/10): the leaver's LAST slip — the run of
 * the month the exit date falls in — is the final run. The day-based
 * cut-off ownership (exit ≤ cut-off → own month, else successor) governs
 * only LEAVE dates (lopWindow/ownedByRun): a successor-month run SKIPS a
 * leaver whose employment ended the month before (empty payable window),
 * so handing finality to it would leave the leaver's TDS spread over
 * months they never work and their recoveries unsettled forever.
 */
```
Replace with:
```
/**
 * The final-run owner rule (CAP-6/10): the leaver's LAST slip — the run of
 * the month the exit date falls in — is the final run.
 */
```

### Group P — module wiring and deletions (fenzit-be)

**P1.** `src/payroll/payroll.module.ts`. Find:
```
import { PayrollConfigController } from './payroll-config.controller';
import { PayrollCalendarService } from './payroll-calendar.service';
import { PayrollHeadsController } from './payroll-heads.controller';
```
Replace with:
```
import { PayrollConfigController } from './payroll-config.controller';
import { PayrollClock } from './payroll-clock.service';
import { PayrollHeadsController } from './payroll-heads.controller';
```

**P2.** `src/payroll/payroll.module.ts`. Find:
```
import { PayrollStateRulesService } from './payroll-state-rules.service';
```
Replace with:
```
import { PayrollSettingsService } from './payroll-settings.service';
```

**P3.** `src/payroll/payroll.module.ts`. Find:
```
    PayrollCalendarService,
    PayrollMonthStatusService,
    PayrollStateRulesService,
```
Replace with:
```
    PayrollClock,
    PayrollSettingsService,
    PayrollMonthStatusService,
```

**P4.** `src/payroll/payroll.module.ts`. Find:
```
 * structures (23-3), the calendar/policy config + month-status read (23-4),
```
Replace with:
```
 * structures (23-3), the payroll settings + month-status read (23-4; 28-3
 * replaced the calendar with one divisor setting and the salary month),
```

**P5. Delete** these files (`git rm` is not needed; plain delete):
- `src/payroll/payroll-calendar.service.ts`
- `src/payroll/payroll-calendar.service.spec.ts`
- `src/payroll/payroll-state-rules.service.ts`
- `src/payroll/payroll-state-rules.service.spec.ts`
- `src/payroll/dto/payroll-calendar.dto.ts`

### Group T — specs whose subject was rewritten (fenzit-be)

The requirement changed (no cut-off, a new month-status shape), so these tests are wrong about the new requirement. Their replacements are in "Intended tests".

**T1. Delete** `src/payroll/payroll-month-status.service.spec.ts` (it tests the calendar resolution and the join-date bound, which are both gone).

**T2. Delete** `src/attendance/payroll-date-gate.spec.ts` (it tests cut-off ownership, which is gone).

**T3.** `src/payroll/run-math.spec.ts`. Find:
```
import { capPayable, lopWindow, payableWindow } from './run-window';
```
Replace with:
```
import { capPayable, payableWindow } from './run-window';
```

**T4.** `src/payroll/run-math.spec.ts`. Find:
```
  const cutoff = () => 25; // the fixture default
  const fullEmployment
```
Replace with:
```
  const fullEmployment
```

**T5.** `src/payroll/run-math.spec.ts`. Find:
```
  it('the LOP window reaches into the prior month post-cut-off (November owns Oct 26–31)', () => {
    const lop = lopWindow(fullEmployment, '2026-11', cutoff);
    expect(lop[0]).toBe('2026-10-26');
    // November's own post-cut-off days (26–30) are December's run's.
    expect(lop.at(-1)).toBe('2026-11-25');
    expect(lop).toHaveLength(31);
  });

```
Replace with an empty line, so the next `it(` keeps one blank line above it:
```

```

**T6.** `src/payroll/run-math.spec.ts`. Find:
```
  it('cut-off 20 re-scopes the ownership boundary (the Oct-22 leave lands in November)', () => {
    const cutoff20 = () => 20;
    const owned = lopWindow(fullEmployment, '2026-10', cutoff20);
    expect(owned).not.toContain('2026-10-22');
    expect(owned).toContain('2026-10-20');
    // The payable month is untouched by the cut-off: still 31 → capped 26.
    expect(payableWindow(fullEmployment, '2026-10')).toHaveLength(31);
  });

```
Replace with:
```

```

(For T5 and T6, if the result leaves two blank lines in a row, `bun fmt` in Verification step 2 fixes it.)

**T7.** `src/attendance/check-in-out.service.spec.ts` (the auto-cancel skip still exists; only the owning month changes). Find:
```
    // The frozen-today backstop, successor-owned variant: day 28 sits past
    // the day-25 cut-off, so OCTOBER owns 2026-09-28 and its lock freezes
    // it. (The end-to-end-realistic shape is the own month locked on its
    // cutoff day; the probe is owner-agnostic either way — this pins the
    // skip wiring, not the ownership arithmetic, which the gate spec owns.)
    const tx = fakeTx(
      happyRouter({
        leave: FULL_DAY_LEAVE,
        preRecord: null,
        record: RECORD,
        lockRows: [{ month: '2026-10' }],
```
Replace with:
```
    // The frozen-today backstop: 2026-09-28 belongs to its own month,
    // September, and September's lock freezes it. This pins the skip
    // wiring, not the month arithmetic.
    const tx = fakeTx(
      happyRouter({
        leave: FULL_DAY_LEAVE,
        preRecord: null,
        record: RECORD,
        lockRows: [{ month: '2026-09' }],
```

**T8.** `src/attendance/check-in-out.service.spec.ts` (dead mock branch; nothing issues that SQL any more). Find:
```
    if (sql.includes('payroll_calendar')) return { rows: [], rowCount: 0 };
```
Replace with: (nothing — delete the line)
```
```

**T9.** `src/attendance/leave.service.spec.ts` (dead mock branch). Find:
```
    if (sql.includes('payroll_calendar')) return { rows: [] };
```
Replace with: (nothing — delete the line)
```
```

**T10.** `src/attendance/leave.service.spec.ts` (new copy; comment loses the cut-off). Find:
```
      // 2026-10-01..03 all sit on or before October's day-25 cut-off. The
      // pin is placement: the gate answers before the eligibility facts are
      // gathered at all, so the lock's 409 outranks every later rejection.
      service.applyForSelf(user(EMPLOYEE), dto(), KEY),
    );
    expect(status).toBe(409);
    expect(body['error_code']).toBe(ErrorCode.PAYROLL_MONTH_LOCKED);
    expect(String(body['message'])).toContain('2026-10 is locked');
```
Replace with:
```
      // 2026-10-01..03 all belong to October. The pin is placement: the
      // gate answers before the eligibility facts are gathered at all, so
      // the lock's 409 outranks every later rejection.
      service.applyForSelf(user(EMPLOYEE), dto(), KEY),
    );
    expect(status).toBe(409);
    expect(body['error_code']).toBe(ErrorCode.PAYROLL_MONTH_LOCKED);
    expect(String(body['message'])).toContain(
      'October 2026 is locked for payroll',
    );
```

**T11.** `src/attendance/leave.service.spec.ts` (the approve-path copy; apply after T10, which makes this Find unique). Find:
```
    expect(String(body['message'])).toContain('2026-10 is locked');
    expect(
```
Replace with:
```
    expect(String(body['message'])).toContain(
      'October 2026 is locked for payroll',
    );
    expect(
```

**T12.** `src/attendance/leave.service.spec.ts` (the gate now makes one read, the lock read; keep the count exact, never drop it). Find:
```
    const gateReads = queries.filter(
      (q) =>
        q.sql.includes('payroll_calendar') ||
        q.sql.includes('payroll_month_locks'),
    );
    expect(gateReads).toHaveLength(2); // one calendar read + one lock read
```
Replace with:
```
    const gateReads = queries.filter((q) =>
      q.sql.includes('payroll_month_locks'),
    );
    expect(gateReads).toHaveLength(1); // one lock read
```

**T13.** `src/attendance/leave-types.service.spec.ts` (dead mock condition). Find:
```
      // The payroll-date gate's reads: no calendar rows (default cutoff 25),
      // and locks only when the test stages a frozen month.
      if (
        sql.includes('payroll_calendar') ||
        sql.includes('payroll_month_locks') ||
```
Replace with:
```
      // The payroll-date gate's reads: locks only when the test stages a
      // frozen month.
      if (
        sql.includes('payroll_month_locks') ||
```

## Verification (the build agent runs these and pastes the output)

1. **Database after-checks** (`execute_sql`, project `pnlvreaijzslfymlnoti`). Paste each result.

```sql
-- V1: RLS on, no policies, only service_role holds grants. Expect: true, 0, 'service_role' only.
select (select relrowsecurity from pg_class where oid = 'public.payroll_settings'::regclass) as rls_on,
       (select count(*) from pg_policies where tablename = 'payroll_settings') as policies,
       (select string_agg(distinct grantee, ',') from information_schema.role_table_grants
         where table_schema = 'public' and table_name = 'payroll_settings'
           and grantee in ('anon', 'authenticated', 'public', 'service_role')) as grantees;

-- V2: the backfill. On 2026-12-03 expect 3 rows:
--   4978055c-… fixed-26 2026-10 · f40051bd-… fixed-26 2026-10 · 3754684c-… fixed-30 null
-- If the live data changed since, report the rows; do not stop.
select tenant_id, divisor_convention, first_salary_month from public.payroll_settings order by tenant_id;
```

V3: the checks refuse bad values. Each block must end with **no error**. If one raises `NOT BLOCKED` or `WRONG CHECK`, **stop and report**.

```sql
do $$
begin
  update public.payroll_settings set divisor_convention = 'fixed-27'
   where tenant_id = (select tenant_id from public.payroll_settings limit 1);
  raise exception 'NOT BLOCKED (divisor)';
exception when check_violation then
  declare c text;
  begin
    get stacked diagnostics c = constraint_name;
    if c <> 'payroll_settings_divisor_check' then
      raise exception 'WRONG CHECK: %', c;
    end if;
  end;
end $$;

do $$
begin
  update public.payroll_settings set first_salary_month = '2026-13'
   where tenant_id = (select tenant_id from public.payroll_settings limit 1);
  raise exception 'NOT BLOCKED (month)';
exception when check_violation then
  declare c text;
  begin
    get stacked diagnostics c = constraint_name;
    if c <> 'payroll_settings_first_month_check' then
      raise exception 'WRONG CHECK: %', c;
    end if;
  end;
end $$;
```

V4: the loose-end SQL runs on live data. Expect one row of two integers, with no error:

```sql
select
  (select count(distinct d.leave_request_id)::int from public.leave_request_days d
    where d.state = 'pending' and d.leave_date between '2026-11-01' and '2026-11-30') as pending,
  (select count(*)::int from public.attendance_records r
     left join public.attendance_day_overrides o
       on o.tenant_id = r.tenant_id and o.employee_id = r.employee_id
      and o.work_date = r.work_date and o.deleted_at is null
    where r.work_date between '2026-11-01' and '2026-11-30'
      and o.status is null
      and coalesce(o.manual_checkout_at, r.checkout_at) is null) as missing;
```

2. **Type check and format** (fenzit-be):

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
bun run typecheck
bun run format:check
```

Both must pass. If `format:check` fails only on files this plan touched, run `bun fmt <those files>`, rerun, and list them in the hand-back.

3. **Existing tests** (fenzit-be). Run both:

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
bun run test
bun --no-env-file run test:e2e
```

Keep `--no-env-file`: plain `bun run` loads `.env`, which points at the live project, and the real-database specs (including `payroll-journey.e2e-spec.ts`) would run instead of skipping on the stub URL. Never run `test:e2e:real` for this story.

All must pass. **Fallout rule (both commands).** Only these attendance specs may fail, and only in these ways:
- **Files:** `leave.service.spec.ts`, `leave-read.service.spec.ts`, `check-in-out.service.spec.ts`, `leave-types.service.spec.ts`, `corrections.service.spec.ts`.
- **Allowed causes:**
  - the date-gate copy changed;
  - the date gate's ownership changed (a date now belongs to its own month only);
  - the gate no longer reads `payroll_calendar`.

Fix each one like this:
- **An assertion on the old copy** (`… falls on or before its day-25 cut-off …` or `… owns … (after …'s day-… cut-off) …`): change only the expected string to the new copy, `{Month YYYY} is locked for payroll — {date} can no longer be {noun}`. Keep the same month, date and noun the test already uses.
- **A test case whose subject is the cut-off ownership** (its name or comment says cut-off, post-cut-off or successor month): delete that one `it(...)`. List it as a dropped test.
- **A query-count or query-order assertion that expected the `payroll_calendar` read:** change the expected count or order to the new reads. Never remove the assertion.

T7–T13 already cover every failure the plan review found, so after them the fallout should be empty.

Then:
- List every change as `file:line` in the hand-back, marked "copy", "dropped" or "calendar read".
- Any other failure, in any file: **stop and report** with the output. Do not change any other assertion.

4. **Find checks:**

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
grep -rn "payroll_calendar\|payroll_state_rules" src                 # expect: no output
grep -rn "CALENDAR_DEFAULTS\|lopWindow\|ownedByRun\|cutoffOf" src    # expect: no output
grep -rn "payroll-calendar\|PayrollStateRules" src                   # expect: no output
grep -rn "PAYROLL_NOT_SALARY_MONTH\|PAYROLL_MONTH_NOT_ENDED" src | wc -l   # expect: 5 (2 enum + 3 salary-month.ts)
```

5. **Changed files.** Run the same commands as Step 0 and compare. Lines that were already there do not count.

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
```

**Expected in fenzit-be:**
- **New:**
  - the migration;
  - `src/common/month-label.ts`;
  - `src/payroll/dto/payroll-settings.dto.ts`;
  - `src/payroll/salary-month.ts`;
  - `src/payroll/payroll-clock.service.ts`;
  - `src/payroll/payroll-settings.service.ts`.
- **Modified:**
  - `error-code.enum.ts`;
  - `payroll-month-status.service.ts`;
  - `payroll-config.controller.ts`;
  - `payroll-date-gate.ts`;
  - `payroll-run.service.ts`;
  - `payroll-run.dto.ts`;
  - `payroll-run.controller.ts`;
  - `payroll-run-engine.service.ts`;
  - `run-window.ts`;
  - `run-lop.ts`;
  - `offcycle-math.ts`;
  - `payroll.module.ts`;
  - `run-math.spec.ts`;
  - plus any fallout specs from step 3.
- **Deleted:** the five files of P5, and the two specs of T1 and T2.

**Expected in fenzit-meta:** no change from the build agent.

Anything else: report it.

## The owner's manual check (after the build, before tests are written)

Run the backend locally against Fenzit-Be, or deploy it. Then call the API as a company admin, for example through Swagger at `/api/docs`:

1. **Divisor.**
   - `GET /payroll/settings` → `fixed-26`, or the backfilled value.
   - `PUT /payroll/settings {"divisorConvention":"fixed-30"}` → saved. `GET /payroll/audit` shows `payroll.divisor_saved` with `old` and `new`.
   - Saving `fixed-30` again → no new audit row.
   - `"fixed-27"` → 422 listing the three choices.
2. **Salary month.** For the company whose October is completed but not locked:
   - `GET /payroll/months/current` → `month` and `runnableMonth` are `2026-10`, `reminderPhase: "overdue"` (it is December), `canRun: true`, and `cutoffDay`, `payDate` and `effectiveFrom` are null.
   - `lastRunDivisor` is the divisor of October's last run.
   - Check the two counts against what you know of October.
3. **Run gate**, for the same company:
   - `POST /payroll/runs {"month":"2026-11"}` → 409 "Lock October first".
   - `{"month":"2026-12"}` → 409 "You can run December from 1 January".
   - `{"month":"2026-10"}` → 202, and the run completes.
   - The October payslips have `cutoffDay` and `payDate` null, and their LOP counts only 1–31 October.
4. **First salary month.** Take a company that has never run salary.
   - `GET /payroll/settings` → `firstSalaryMonth: null`.
   - `POST /payroll/runs {"month":"2026-10"}` → 409 "October 2026 was paid outside Fenzit — your first salary month is November 2026".
   - `{"month":"2026-11"}` → 202. Then `GET /payroll/settings` → `firstSalaryMonth: "2026-11"`.
5. **Legacy routes.**
   - `PUT /payroll/calendar` → 410.
   - `GET /payroll/calendar` → `[]`.
   - `GET /payroll/state-rules` → `notified: false`.
   - `PUT /payroll/state-rules` → 410.
6. **Freeze.** In a company with a locked month (October 2026 is locked in one test company):
   - Correcting attendance on an October date → 409 "October 2026 is locked for payroll — … can no longer be corrected".
   - Correcting attendance on a 1 November date → allowed.

## Intended tests (written only after the owner confirms; named here, not built)

- **Unit, `salary-month.ts`:**
  - `salaryMonthOf`:
    - never run;
    - first month not locked;
    - several months locked in a row;
    - a gap in the locks;
    - the December → January rollover.
  - `runRefusal`:
    - every branch and their order, with the AC copy exactly ("Lock October first", "You can run December from 1 January", the paid-outside copy);
    - the last day of the month → not ended; the 1st of the next month → runnable.
  - `reminderPhase`:
    - the month's last day → null;
    - the 1st and the 7th → due or awaitingLock;
    - the 8th → overdue;
    - two months later → overdue.
- **Unit, `payroll-month-status.service`:**
  - `current` resolves to the salary month; a bad param → 400;
  - `lastRunDivisor` comes from the latest completed run, is null with no completed run, and is null for an unknown value;
  - `canRun` and `runBlockedReason` for a locked month, an earlier month, a future month and the salary month;
  - `notRunnableReason`: never run, before the first month, and null;
  - the two counts are passed through;
  - each read failure → 500.
- **Unit, `payroll-run.service`:**
  - locked → 409 `PAYROLL_MONTH_LOCKED`;
  - each refusal → 409 with its code and copy, and no insert;
  - the first run claims the month;
  - a claim race that stored another month → refused;
  - the idempotent enqueue and the stale reclaim are unchanged.
- **Unit, `payroll-settings.service`:**
  - an absent row reads as the defaults;
  - a bad divisor → 422;
  - the same value → no update and no audit;
  - a change → one audit with `old` and `new`;
  - `claimFirstSalaryMonth` keeps the first saved value.
- **Unit, `payroll-date-gate`:**
  - a locked own month → 409 with the new copy;
  - an unlocked month is editable;
  - a range across a locked and an unlocked month → refused whole, naming the earliest frozen date;
  - the probe and subset forms;
  - one shared advisory lock per distinct own month, sorted, and none for an empty input.
- **Unit, the controller's legacy routes:** 410 with `PAYROLL_ENDPOINT_REMOVED`, and the empty GETs.
- **Unit, `run-math.spec.ts`:** the fixture G Oct-27 unpaid leave counts as LOP in October's run and not in November's.
- **Real-DB, `test/payroll-journey.e2e-spec.ts`** (owned from 28-1 T2):
  - update every assertion derived from the old fixture-G November row (~:3996-4007, :4722-4732, :4884-4900; old PF 2538.46) to the new row: gross 30800.00, PF 2640.00, net 27960.00;
  - add the Oct-27 October row (net 20969.22);
  - rewrite the cut-off legs. The "post-cut-off → 200" leg becomes "a date in the next, unlocked month → 200".
  - **Clock:** override `PayrollClock` in the test module, so the gates see a fixed "today".
  - **Placement:** the journey runs only when `IS_REAL_DB`. Confirm in the run output that it ran and did not skip.

## Hand-back from the build agent

- Step 0 output ("Before": both `git status` outputs, the migrations tail, and the pre-check SQL result).
- M1 created; M2 applied (paste the MCP result).
- Each edit — C1–C3, N1–N7, R1–R8, E1–E13, W1–W5, P1–P5, T1–T6 — marked "done" or "stopped: <why>".
- Verification 1–5 output, and any fallout specs (`file:line`, with the kind).
- Anything surprising.

## Done when

- All edits are in, the migration is applied, and verification 1–5 is clean.
- The owner has run the manual check and confirms it works.
- Then come the intended tests, `/bmad-code-review`, and a commit in fenzit-be, each only with the owner's consent.

## Release note

Backend step 1 of SNR3. Deploy fenzit-be. No app release is needed: the app types `payDate` and `cutoffDay` as `number | null` and never renders them.

**Order:**
- **Migration first.** The migration must be live (V1–V3 green) before any fenzit-be build with this story runs anywhere, local runs included. Month status, the run gate and the engine read `payroll_settings`; without the table, every month-status read and every run fails.
- **The other way round is safe.** The old build ignores the new table.
- **Old console, until 28-5 ships:**
  - the Calendar tab's save gets a 410;
  - the Runs tab still works, but only the salary month runs;
  - the Runs tab shows blank cut-off and pay-date values;
  - new payslip PDFs show "Date of issue: 01 {next month}" (a null `pay_date` falls back to day 1) until 28-4/28-5 settle the date of issue.

  This is accepted pre-launch (SNR3).
- 28-4 builds the owner-only lock on top of `facts()`, `PAYROLL_NOT_SALARY_MONTH` and `PAYROLL_MONTH_NOT_ENDED`.

**For the orchestrator, not the build agent:** 28-6 now only drops `payroll_calendar` and `payroll_state_rules` and the four legacy routes. The services, the DTO file and their specs are already gone (D12). Note this on the 28-6 sprint line when 28-3 is marked ready.

## Plan review

Fresh-context adversarial review, 2026-12-03 (plan, epic Part A, the salary-simplification review, the 28-1 plan, fenzit-be HEAD, the old console, live DB read-only). No high findings.

| # | Sev | Finding | Triage | Where |
|---|-----|---------|--------|-------|
| 1 | Med | Error-code grep expects 4; the real count is 5 (`PAYROLL_NOT_SALARY_MONTH` is used twice in `salary-month.ts`). | Patch | Verification 4 |
| 2 | Med | `payroll_calendar` grep would hit 4 dead mock branches in attendance specs. | Patch: delete the dead branches | T8, T9, T12, T13 |
| 3 | Med | The fallout rule would delete the only test of the check-in auto-cancel skip, which still exists. | Patch: keep the test, lock September instead | T7 |
| 4 | Med | Two leave-spec copy assertions don't match the fallout patterns, and "remove the count expectation" would weaken a test. | Patch: explicit copy edits, count becomes 1; the fallout rule never removes an assertion | T10, T11, T12, Verification 3 |
| 5 | Med | The zero-employee summary has no `divisor`, so `lastRunDivisor` stays null and 28-4's divisor check could block that company's lock. | Patch: record the divisor | E8b |
| 6 | Low | The first salary month is saved before the insert; a later 500 keeps it. | Accept: harmless, since a never-run company's only runnable month is the one it claimed (D1). Covered in the intended tests. | — |
| 7 | Low | `missingCheckouts` counted deactivated people and admins. | Patch: join active employee memberships (the engine's population) | N5, D9 |
| 8 | Low | A company created this month gets `reminderPhase: 'due'` for last month. | Accept: matches the epic (salary month = previous month when never run). 28-5 can word the reminder; noted for the 28-5 plan. | — |
| 9 | Low | T1/T2 delete specs whose range/probe/advisory-lock coverage survives. | Accept: the test-timing rule; the intended tests re-cover them. | — |
| 10 | Low | Between 28-3 and 28-4, new payslip PDFs show "Date of issue: 01 {next month}". | Patch: said in the release note. No crash (the null falls back to day 1). | Release note |

Find-check after patches: 44 Finds, 0 bad.
