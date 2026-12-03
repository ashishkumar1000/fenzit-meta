---
title: '28-4 — Only the owner locks the salary month (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev'
category: 'BE'
repo: 'fenzit-be (code + one migration)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md §Story 28-4'
context:
  - 'epics.md Part A: SR5, SR7, SR10 (data), SNR2'
  - 'reviews/review-salary-simplification-2026-12-03.md: decisions D3, D5, D7; findings F3, F5, F7, F11, F13, F15'
  - 'plan-28-1-docs-update-the-payroll-contract.md: S4 (date of issue is saved on each payslip row at lock; the pre-lock preview prints "Not issued yet") and the owner answer on row 11'
  - 'plan-28-2-be-one-owner-per-company.md: `memberships.is_owner`, and D1 (a disabled or missing owner blocks locking — handed to this story)'
  - 'plan-28-3-be-run-the-salary-month.md: `PayrollClock`, `payroll_settings`, `salary-month.ts`, `PAYROLL_NOT_SALARY_MONTH`, `PAYROLL_MONTH_NOT_ENDED`, `lastRunDivisor`, the month-status file (N5)'
  - 'Supabase project pnlvreaijzslfymlnoti (Fenzit-Be). Fenzit-dev is stale and is NOT touched.'
---

# Plan — 28-4 Only the owner locks the salary month

## What this story does

- **Only the owner locks.** A non-owner admin who calls the lock gets a 403 "Only {owner name} can lock salary". The check runs inside the lock transaction, under the month's payroll advisory lock (SNR2). Hiding the button in the console is never the guard.
- **Only the salary month, only after it ends.** The owner is refused, with a plain reason, when the month:
  - is not the salary month ("Lock October first", or "… was paid outside Fenzit");
  - has not ended in company time ("You can lock December from 1 January");
  - was last run with a different divisor from today's setting ("run again, then lock").

  The existing refusals stay: already locked, a run in progress, no completed run.
- **One gate, two readers.** A new pure function `lockRefusal()` holds every rule and every sentence. The lock service calls it with facts read inside its transaction. Month status calls it with facts read outside, and returns the answer as `canLock` and `lockBlockedReason`. The button state and the real refusal can never disagree.
- **Month status adds three fields:** `canLock` (for the caller), `lockBlockedReason` (plain text, null when `canLock`) and `ownerName` (null when the company has no owner).
- **Date of issue = the lock date.** The lock transaction writes the company-local lock date onto every payslip row of the month (new column `payroll_payslips.issued_on`). The payslip PDF prints "Date of issue: {date}" from it, or "Not issued yet" before the lock. The "Payment date" and "Attendance cut-off day" rows are gone. "Wage divisor" stays.
- **A disabled or missing owner** blocks locking for everyone, with its own copy, so nobody is told "only X can lock" when X cannot log in (28-2 D1).

This is backend step 1 of SNR3 for the lock. The console changes in 28-5. Until then the old console's Lock button still shows for every admin, and a non-owner who clicks it sees the 403 text.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. Touch nothing else.
2. Every edit is an exact find-and-replace, a new file with the content given, a whole-file replacement, or a file deletion, exactly as listed. Each **Find** text must occur exactly once in its file. If it does not, **stop and report**. Do not improvise.
3. Copy all replacement text exactly, with the indentation shown.
4. Bun only (`bun run …`). Never npm, yarn or pnpm. Never commit `bun.lock`.
5. Apply the migration only through the Supabase MCP tool `apply_migration`, on project `pnlvreaijzslfymlnoti`. Write the `.sql` file first, then apply exactly its content.
6. **Do not write new tests.** The house rule is: build, the owner confirms it works, then tests. The intended tests are named at the end. The only spec changes allowed are those in Group T and the narrow fallout rule in Verification step 3.
7. Do not commit or push. Do not edit `sprint-status.yaml`. The owner commits after `/bmad-code-review`.
8. Ponytail style: the smallest change that does exactly what is listed. No extra refactors or renames.
9. Several Finds below quote files that stories **28-2 and 28-3 create or rewrite** (marked "28-3 text"). They are copied from the 28-3 plan, not from the repo today. Step 0 checks the symbols exist; if a Find does not match, **stop and report**. The orchestrator re-quotes it from the built file.
10. NestJS/pg APIs used here are the ones already used in this repo (`HttpException` from `@nestjs/common`, `tx.query` on the pg `PoolClient`). There is nothing new to look up.

## Ledger scan (house rule)

| Ledger item | Decision |
|---|---|
| `deferred-work.md` 23-7 block (line 1280 on) | Nothing there names 28-4. The leave-gate items are 28-3's and already RESOLVED. |
| `plan-28-2` D1 and review row 10 (a disabled or missing owner blocks locking) | **Owned and built here:** `lockRefusal` cases 1 and 2, `ownerName: null` when no owner. |
| `plan-28-3` review row 5 (the zero-employee summary has no divisor) | Patched in 28-3 E8b. This story relies on it (Step 0 checks). |
| `plan-28-3` review row 10 (new PDFs show "Date of issue: 01 {next month}" until 28-4) | **Closed here:** group F. |
| No other open entry names 28-4, the lock, the date of issue or the divisor check. | — |

## Decisions (with reasons)

| # | Decision | Reason |
|---|---|---|
| D1 | **Gate order:** (1) no owner → (2) owner disabled and caller is not the owner → (3) caller is not the owner → (4) month already locked → (5) month before the salary month → (6) month not ended → (7) month after the salary month → (8) run in progress → (9) no completed run → (10) divisor changed. The first that applies wins. | The AC: a non-owner gets the 403 whatever the month. Month rules (5–7) come before run state (8–9) so a future month says "from 1 January", not "run payroll first". The order of 5–7 is 28-3's run gate order (its D4), so the run and lock copy agree. |
| D2 | **Owner = the row with `memberships.is_owner`, compared to the caller's `userId`.** The service does not read `RequestUser.isOwner`. | One source (the DB row) read inside the transaction, so SNR2 holds even if support moves the owner by hand mid-request. It also removes a dependency on the optional request-user field (28-2 D4). |
| D3 | **403 for who-may-lock, 409 for the month's state.** One new code `PAYROLL_OWNER_ONLY` (403). One new code `PAYROLL_DIVISOR_CHANGED` (409). The month gates reuse 28-3's `PAYROLL_NOT_SALARY_MONTH` and `PAYROLL_MONTH_NOT_ENDED`. The existing three codes are unchanged. | The AC says 403 for the non-owner. The rest are state conflicts (28-3 D4). A new divisor code lets the console show "Run again" without parsing text (28-5). |
| D4 | **One sentence for the non-owner, in the 403 and in `lockBlockedReason`:** "Only {owner name} can lock salary". 28-5 builds the SR10 line "Only {owner name} can lock this month" from `ownerName` and `canLock`. | One string means one place to change. The status call already hands the console `ownerName`. |
| D5 | **Existing refusal sentences are reworded to name the month in words** ("November 2026", not "2026-11") and are now built in `lock-gate.ts`. They keep the substrings the old spec asserts: "run payroll first", "cannot be undone", "re-running the month reclaims it". The one exception is the confirmation `statement`, which now names the month in words ("October 2026") instead of "2026-10". | SNR4 (plain Indian English, no internal ids) and `lockBlockedReason` is shown to admins as-is. |
| D6 | **"Today" for the ended check and for the date of issue is `PayrollClock.today(tenantId)`, read before the transaction opens.** The same value is used for both. | SNR1: the one clock seam, so tests fix the date. Reading it before the transaction means no lock is held while a second pooled connection is used. A clock tick across midnight between the read and the commit is harmless: the month is already ended, and the date of issue is the day the owner pressed the button. |
| D7 | **`issued_on date` on `payroll_payslips`**, null until lock. The lock transaction runs one `update … where tenant_id and salary_period` after the lock row is inserted. | Plan-28-1 S4 and the owner's answer (row 11): "saved on each payslip row at lock", so the PDF renders from the snapshot. Same transaction, so a lock without dates, or dates without a lock, cannot exist. A re-run replaces rows only for an unlocked month, so a locked month's dates never move. |
| D8 | **PDF date format stays the template's house format: "03 December 2026".** The AC's "3 Dec 2026" is read as an example, not a format. A null date prints "Not issued yet". | The template already prints every date as `dd Month yyyy`. A second format on one slip would be a regression. |
| D9 | **`payroll_payslips.pay_date`, `cutoff_day` and the API fields `payDate` / `cutoffDay` stay.** Only the PDF stops showing them. | SNR3: the payslip API keeps both `null` until old app builds age out. The columns are harmless on old rows. |
| D10 | **No backfill** of `issued_on` for the one month already locked (October 2026, dummy test company). Its PDF prints "Not issued yet". | Owner, 2026-12-03: all data in the DB is dummy. Memory `db-data-is-dummy`. |
| D11 | **`lastRunDivisor` null (not recorded, or an unknown value) counts as "different".** The refusal asks for a re-run. | A lock must never freeze a month whose divisor cannot be proven. 28-3 E8b makes the case rare: every completed run records its divisor. |
| D12 | **A divisor changed between the lock's read and its commit is accepted.** | `PUT /payroll/settings` does not take the month advisory key. The lock still freezes payslips that match the divisor they were computed with, and the new value only affects the next unlocked month (SR6). |
| D13 | **Months lock in order with no extra check.** The salary month is the oldest unlocked month, and only it passes gates 5–7. Two locks of different months can never both pass: the later month always sees the earlier one unlocked (or the earlier one's lock row), and two locks of the same month serialise on its advisory key. | SR5, D5/D7 of the review. |
| D14 | **A seam for 28-11:** `LockGateInput` is a plain object. 28-11 adds one field (the staged-extras count) and one refusal (`PAYROLL_EXTRAS_NOT_IN_RUN`) after gate 10. Nothing in this story reads extra payments. | Epic 28-11 "extends 28-4". |
| D16 | **Employees only ever see a PDF made after the lock (owner, 2026-12-03: "employee should only see payslip once it's locked").** Employee reads already hide unlocked payslips; `withPdf` now also ignores any PDF request created before the month's `locked_at`, so a PDF an admin made earlier ("Not issued yet") is never served. The employee's next request builds a fresh one. | Read-side only, no data rewrite, no change to `report_requests`. A request still generating at the instant of the lock is hidden the same way, and the employee's re-request replaces it once it finishes. |
| D15 | **The audit row `payroll.month_locked` gets `issuedOn` in its details.** The actor is already the owner. | F11 (the lock audit names the owner). |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
ls supabase/migrations | tail -4
test -f src/payroll/salary-month.ts && echo salary-month-ok
test -f src/payroll/payroll-clock.service.ts && echo clock-ok
test -f src/payroll/payroll-settings.service.ts && echo settings-ok
grep -c "PAYROLL_NOT_SALARY_MONTH\|PAYROLL_MONTH_NOT_ENDED" src/common/enums/error-code.enum.ts
grep -c "export function monthLabel\|export function monthName" src/common/month-label.ts
grep -c "DEFAULT_DIVISOR" src/payroll/payroll-settings.service.ts
grep -c "'divisor'" src/payroll/payroll-run-engine.service.ts
grep -rn "is_owner" supabase/migrations | head -3
```

Paste all outputs in the hand-back under "Before". Expected: the three `-ok` lines, `2`, `2`, a count of at least `1` for `DEFAULT_DIVISOR`, at least `1` for `'divisor'`, and the `is_owner` migration from 28-2. **If any is missing, stop and report:** 28-2 and 28-3 must be built first. If `supabase/migrations/20261203000003_payslip_date_of_issue.sql` already exists, stop and report.

Then run this **read-only** pre-check with `execute_sql` on `pnlvreaijzslfymlnoti`, and paste the result:

```sql
select
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'payroll_payslips' and column_name = 'issued_on') as issued_on_exists,
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'memberships' and column_name = 'is_owner') as is_owner_exists,
  (select count(*) from public.payroll_month_locks) as locked_months;
```

Expected: `issued_on_exists` 0 and `is_owner_exists` 1. If not, **stop and report**. On 2026-12-03 `locked_months` was 1.

## Edits

### Group M — migration (fenzit-be)

**M1. Create** `supabase/migrations/20261203000003_payslip_date_of_issue.sql` with exactly:

```sql
-- Story 28-4: the payslip's date of issue is the day the owner locked the
-- month, company-local (SR7, review D3). The lock transaction saves it on
-- every payslip row of the month, so the PDF renders it from the snapshot.
-- Null until the month is locked (the pre-lock preview prints "Not issued
-- yet"). Existing locked rows are not backfilled: the data is dummy.

alter table public.payroll_payslips
  add column issued_on date;

comment on column public.payroll_payslips.issued_on is
  'Date of issue (story 28-4): the company-local date the owner locked the month, written by the lock transaction. Null until the month is locked.';
```

**M2. Apply** it with `apply_migration` on project `pnlvreaijzslfymlnoti`, name `payslip_date_of_issue`, query = the file's full content. If it fails, **stop and report the error**. Do not edit the SQL to make it pass.

### Group C — error codes (fenzit-be)

**C1.** `src/common/enums/error-code.enum.ts` (28-3 text). Find:
```
  PAYROLL_ENDPOINT_REMOVED = 'PAYROLL_ENDPOINT_REMOVED',
```
Replace with:
```
  PAYROLL_ENDPOINT_REMOVED = 'PAYROLL_ENDPOINT_REMOVED',
  /** Only the company owner can lock salary (403, story 28-4). Also used
   *  when the company has no owner, or its owner's account is disabled:
   *  nobody can lock until Fenzit support sorts it out. */
  PAYROLL_OWNER_ONLY = 'PAYROLL_OWNER_ONLY',
  /** The wage divisor was changed after the month's last run (409): run
   *  the month again, then lock (story 28-4). */
  PAYROLL_DIVISOR_CHANGED = 'PAYROLL_DIVISOR_CHANGED',
```

### Group N — new payroll files (fenzit-be)

**N1. Create** `src/payroll/lock-gate.ts`:

```ts
/**
 * The one rule book for locking a month (story 28-4, SR5, SR10). Pure: it
 * takes facts and returns the first refusal, or null when the month can be
 * locked. The lock service feeds it facts read inside its transaction; the
 * month-status read feeds it facts read outside, so `canLock` and the real
 * refusal always agree. Every sentence a user sees about locking lives here.
 */
import { ErrorCode } from '../common/enums/error-code.enum';
import { monthLabel, monthName } from '../common/month-label';
import type { DivisorConvention } from './dto/payroll-settings.dto';
import { nextMonth } from './run-window';

export interface OwnerInfo {
  userId: string;
  name: string | null;
  disabled: boolean;
}

export interface LockGateInput {
  month: string;
  /** Company-local today, YYYY-MM-DD (PayrollClock). */
  today: string;
  firstSalaryMonth: string | null;
  salaryMonth: string;
  /** The person asking. */
  callerId: string;
  /** The company's owner, or null when it has none. */
  owner: OwnerInfo | null;
  locked: boolean;
  /** A run for this month is queued or running. */
  runInFlight: boolean;
  /** The month has a completed run. */
  hasCompletedRun: boolean;
  /** The divisor of the month's latest completed run; null when unknown. */
  lastRunDivisor: DivisorConvention | null;
  /** The company's divisor setting now. */
  divisor: DivisorConvention;
}

export interface LockRefusal {
  code: ErrorCode;
  /** 403 for who may lock, 409 for the state of the month. */
  httpStatus: 403 | 409;
  message: string;
}

export function lockRefusal(input: LockGateInput): LockRefusal | null {
  const { month, owner } = input;
  const forbidden = (message: string): LockRefusal => ({
    code: ErrorCode.PAYROLL_OWNER_ONLY,
    httpStatus: 403,
    message,
  });
  const conflict = (code: ErrorCode, message: string): LockRefusal => ({
    code,
    httpStatus: 409,
    message,
  });

  if (owner === null) {
    return forbidden(
      'This company has no owner set — ask Fenzit support to set one before salary can be locked',
    );
  }
  const who = owner.name?.trim() || 'the company owner';
  const isOwner = owner.userId === input.callerId;
  if (!isOwner && owner.disabled) {
    return forbidden(
      `${who}'s account is disabled — ask Fenzit support to enable it or to change the owner`,
    );
  }
  if (!isOwner) return forbidden(`Only ${who} can lock salary`);

  if (input.locked) {
    return conflict(
      ErrorCode.PAYROLL_MONTH_LOCKED,
      `${monthLabel(month)} is already locked — a lock is permanent and cannot be undone`,
    );
  }
  // An unlocked month below the salary month can only be one before the
  // first salary month (28-3 D4).
  if (month < input.salaryMonth) {
    return conflict(
      ErrorCode.PAYROLL_NOT_SALARY_MONTH,
      `${monthLabel(month)} was paid outside Fenzit — your first salary month is ${monthLabel(input.firstSalaryMonth ?? input.salaryMonth)}`,
    );
  }
  const following = nextMonth(month);
  if (input.today < `${following}-01`) {
    return conflict(
      ErrorCode.PAYROLL_MONTH_NOT_ENDED,
      `You can lock ${monthName(month)} from 1 ${monthName(following)}`,
    );
  }
  if (month > input.salaryMonth) {
    return conflict(
      ErrorCode.PAYROLL_NOT_SALARY_MONTH,
      `Lock ${monthName(input.salaryMonth)} first`,
    );
  }
  if (input.runInFlight) {
    return conflict(
      ErrorCode.PAYROLL_RUN_IN_PROGRESS,
      `The ${monthLabel(month)} run is still in progress — wait for it to finish, then lock; if it seems stuck, re-running the month reclaims it`,
    );
  }
  if (!input.hasCompletedRun) {
    return conflict(
      ErrorCode.PAYROLL_MONTH_NOT_RUN,
      `${monthLabel(month)} has no completed payroll run yet — run payroll first, then lock`,
    );
  }
  if (input.lastRunDivisor !== input.divisor) {
    return conflict(
      ErrorCode.PAYROLL_DIVISOR_CHANGED,
      `The wage divisor was changed after the last ${monthName(month)} run — run ${monthName(month)} again, then lock`,
    );
  }
  return null;
}
```

**N2. Create** `src/payroll/payroll-owner.ts`:

```ts
import type { PoolClient } from 'pg';
import type { OwnerInfo } from './lock-gate';

/**
 * The company's owner (28-2: `memberships.is_owner`, at most one per
 * company), or null when it has none. Plain SQL, tenant-filtered; the lock
 * service passes its transaction, month status passes a short one.
 */
export async function readOwner(
  tx: Pick<PoolClient, 'query'>,
  tenantId: string,
): Promise<OwnerInfo | null> {
  const res = await tx.query<{
    user_id: string;
    name: string | null;
    disabled: boolean;
  }>(
    `select m.user_id::text as user_id, u.name, u.disabled
       from public.memberships m
       join public.users u on u.id = m.user_id
      where m.tenant_id = $1::uuid and m.is_owner`,
    [tenantId],
  );
  const row = res.rows[0];
  return row
    ? { userId: row.user_id, name: row.name, disabled: row.disabled }
    : null;
}
```

### Group L — the lock service (fenzit-be)

**L1. Replace the whole file** `src/payroll/payroll-lock.service.ts` with:

```ts
import {
  ConflictException,
  HttpException,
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
import { isMonthKey } from './effective-dating';
import {
  internalError,
  requireTenant,
  validationError,
  writeAuditRow,
} from './payroll.helpers';
import { DIVISOR_CONVENTIONS, DivisorConvention } from './dto/payroll-settings.dto';
import { LockView } from './dto/payroll-lock.dto';
import { lockRefusal } from './lock-gate';
import { PayrollClock } from './payroll-clock.service';
import { readOwner } from './payroll-owner';
import { DEFAULT_DIVISOR } from './payroll-settings.service';
import { salaryMonthOf } from './salary-month';

interface LockRow {
  month: string;
  locked_by: string;
  locked_at: string;
  confirmation: Record<string, unknown>;
}

const asDivisor = (value: unknown): DivisorConvention | null =>
  DIVISOR_CONVENTIONS.includes(value as DivisorConvention)
    ? (value as DivisorConvention)
    : null;

/**
 * The permanent month lock (CAP-9; owner-only since 28-4). Only the company
 * owner can lock, only the salary month, and only once it has ended; the
 * rules and their sentences live in `lockRefusal` (lock-gate.ts), shared
 * with the month-status read. A month that never completed a run cannot be
 * locked, nor one with a run still queued or running, nor one whose last
 * run used a different divisor from today's setting. The lock saves the
 * company-local lock date on every payslip row of the month as its date of
 * issue. The confirmation echoes the permanence copy, the off-cycle remedy,
 * and the staged off-cycle lines the month still carries (23-9 lists them —
 * by lock time each is an orphan the admin can re-target to an unlocked
 * month). Zero database functions.
 */
@Injectable()
export class PayrollLockService {
  private readonly logger = new Logger(PayrollLockService.name);

  constructor(
    private readonly supabaseFactory: SupabaseClientFactory,
    private readonly pg: PgPoolFactory,
    private readonly clock: PayrollClock,
  ) {}

  /** The gate the other payroll services consult (enqueue, month status). */
  async isLocked(tenantId: string, month: string): Promise<boolean> {
    const { data, error } = await this.supabaseFactory
      .createAdmin()
      .from('payroll_month_locks')
      .select('month')
      .eq('tenant_id', tenantId)
      .eq('month', month)
      .maybeSingle<LockRow>();
    if (error) {
      this.logger.error('Failed to read the month lock:', { error });
      throw internalError('Failed to read the payroll lock state');
    }
    return data !== null;
  }

  async lock(user: RequestUser, month: string): Promise<LockView> {
    const tenantId = requireTenant(user);
    if (!isMonthKey(month)) {
      throw validationError('month must be a real month written as YYYY-MM');
    }
    // Company-local today: the ended check and the date of issue (28-4 D6).
    // Read before the transaction so no lock is held while it runs.
    const today = await this.clock.today(tenantId);

    // The decide+insert runs as ONE transaction holding the month's
    // payroll-run advisory key EXCLUSIVELY — the same key the run engine's
    // payslip-write transaction takes and the attendance date gate holds
    // shared. That order makes every interleaving safe: no run can enqueue
    // past the run read below and execute against a locked month (the engine
    // re-probes the lock inside its write tx), and no correction can commit
    // between this decision and the lock insert. The owner check, the month
    // rules and the divisor check all read inside it (SNR2).
    const row = await this.pg.withTransaction(async (tx) => {
      await tx.query(
        `select pg_advisory_xact_lock(hashtextextended($1::text, 0))`,
        [payrollRunAdvisoryKey(tenantId, month)],
      );

      const owner = await readOwner(tx, tenantId);
      const settings = await tx.query<{
        divisor_convention: string;
        first_salary_month: string | null;
      }>(
        `select divisor_convention, first_salary_month
           from public.payroll_settings
          where tenant_id = $1::uuid`,
        [tenantId],
      );
      const locks = await tx.query<{ month: string }>(
        `select month from public.payroll_month_locks
          where tenant_id = $1::uuid`,
        [tenantId],
      );
      // Latest finished run first; queued/running rows have no finish time.
      const runs = await tx.query<{ status: string; divisor: string | null }>(
        `select status, summary->>'divisor' as divisor
           from public.payroll_runs
          where tenant_id = $1::uuid and month = $2
          order by finished_at desc nulls last`,
        [tenantId, month],
      );

      const lockedMonths = new Set(locks.rows.map((r) => r.month));
      const firstSalaryMonth = settings.rows[0]?.first_salary_month ?? null;
      const latestCompleted = runs.rows.find((r) => r.status === 'completed');
      const refusal = lockRefusal({
        month,
        today,
        firstSalaryMonth,
        salaryMonth: salaryMonthOf(firstSalaryMonth, lockedMonths, today),
        callerId: user.userId,
        owner,
        locked: lockedMonths.has(month),
        runInFlight: runs.rows.some(
          (r) => r.status === 'queued' || r.status === 'running',
        ),
        hasCompletedRun: latestCompleted !== undefined,
        lastRunDivisor: asDivisor(latestCompleted?.divisor),
        divisor:
          asDivisor(settings.rows[0]?.divisor_convention) ?? DEFAULT_DIVISOR,
      });
      if (refusal) {
        throw new HttpException(
          { error_code: refusal.code, message: refusal.message },
          refusal.httpStatus,
        );
      }

      // The remedy line LISTS what the month already owes off-cycle (23-9):
      // every staged line by lock time is one the completed run did not
      // consume — orphaned, and re-targetable to an unlocked month.
      const stagedRes = await tx.query<{
        label: string;
        amount: string;
        tag: string;
        employee_name: string | null;
      }>(
        `select l.label, l.amount::text as amount, l.tag, u.name as employee_name
           from public.payroll_off_cycle_lines l
           join public.memberships m on m.id = l.membership_id
           join public.users u on u.id = m.user_id
          where l.tenant_id = $1::uuid and l.month = $2 and l.status = 'staged'
          order by l.created_at asc, l.id asc`,
        [tenantId, month],
      );
      const stagedLines = stagedRes.rows.map((r) => ({
        employee: r.employee_name ?? 'unknown employee',
        label: r.label,
        amount: r.amount,
        tag: r.tag,
      }));

      const confirmation = {
        statement: `${monthLabel(month)}'s payroll is now final — its payslips, deductions and attendance can no longer change`,
        permanence:
          'A lock cannot be undone — there is no unlock. Re-running the month and editing its payslips are refused from now on.',
        remedy:
          'If something is missing after the lock, stage it as an off-cycle line on the NEXT open month — a locked month cannot take new lines, but the next run can carry the money.',
        stagedOffCycleLines: stagedLines,
      };
      const inserted = await tx.query<LockRow>(
        `insert into public.payroll_month_locks
           (tenant_id, month, locked_by, confirmation)
         values ($1::uuid, $2, $3::uuid, $4::jsonb)
         on conflict (tenant_id, month) do nothing
         returning month, locked_by, locked_at, confirmation`,
        [tenantId, month, user.userId, JSON.stringify(confirmation)],
      );
      if (inserted.rows.length === 0) {
        // A concurrent lock won the (tenant_id, month) PK: answer the
        // winner's state instead of failing.
        throw new ConflictException({
          error_code: ErrorCode.PAYROLL_MONTH_LOCKED,
          message: `${monthLabel(month)} is already locked — a lock is permanent and cannot be undone`,
        });
      }
      // The date of issue (28-4 D7): same transaction as the lock row.
      await tx.query(
        `update public.payroll_payslips
            set issued_on = $3::date
          where tenant_id = $1::uuid and salary_period = $2`,
        [tenantId, month, today],
      );
      return inserted.rows[0];
    });

    // Best-effort, post-commit: an audit failure never undoes the lock.
    await writeAuditRow(
      this.supabaseFactory.createAdmin(),
      this.logger,
      'month lock',
      {
        actorId: user.userId,
        tenantId,
        action: 'payroll.month_locked',
        targetUser: null,
        details: { month, issuedOn: today },
      },
    );
    return this.toView(row);
  }

  /** The one month's lock — 404 while unlocked (month-status carries the
   *  boolean for the UI). */
  async get(user: RequestUser, month: string): Promise<LockView> {
    const tenantId = requireTenant(user);
    if (!isMonthKey(month)) {
      throw validationError('month must be a real month written as YYYY-MM');
    }
    const { data, error } = await this.supabaseFactory
      .createAdmin()
      .from('payroll_month_locks')
      .select('month, locked_by, locked_at, confirmation')
      .eq('tenant_id', tenantId)
      .eq('month', month)
      .maybeSingle<LockRow>();
    if (error) {
      this.logger.error('Failed to read the month lock:', { error });
      throw internalError('Failed to load the payroll lock');
    }
    if (!data) {
      throw new NotFoundException({
        error_code: ErrorCode.RESOURCE_NOT_FOUND,
        message: `${monthLabel(month)} is not locked`,
      });
    }
    return this.toView(data);
  }

  private toView(row: LockRow): LockView {
    return {
      month: row.month,
      lockedAt: row.locked_at,
      lockedBy: row.locked_by,
      confirmation: row.confirmation ?? {},
    };
  }
}
```

### Group S — month status (fenzit-be, `src/payroll/payroll-month-status.service.ts`, 28-3 text N5)

**S1.** Find:
```
import { PayrollSettingsService } from './payroll-settings.service';
```
Replace with:
```
import { PayrollSettingsService } from './payroll-settings.service';
import { lockRefusal } from './lock-gate';
import { readOwner } from './payroll-owner';
```

**S2.** Find:
```
interface CompletedRunRow {
  month: string;
  summary: Record<string, unknown> | null;
}
```
Replace with:
```
interface CompletedRunRow {
  month: string;
  status: string;
  summary: Record<string, unknown> | null;
}
```

**S3.** Find:
```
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
```
Replace with:
```
    const [runsRead, looseEnds, owner] = await Promise.all([
      this.supabaseFactory
        .createAdmin()
        .from('payroll_runs')
        .select('month, status, summary')
        .eq('tenant_id', tenantId)
        .in('month', [...new Set([month, facts.salaryMonth])])
        .in('status', ['completed', 'queued', 'running'])
        .order('finished_at', { ascending: false }),
      this.looseEnds(tenantId, facts.salaryMonth, facts.today),
      this.pg.withTransaction((tx) => readOwner(tx, tenantId)),
    ]);
```

**S4.** Find:
```
    const completed = (runsRead.data ?? []) as unknown as CompletedRunRow[];
```
Replace with:
```
    const runRows = (runsRead.data ?? []) as unknown as CompletedRunRow[];
    const completed = runRows.filter((r) => r.status === 'completed');
    const runInFlight = runRows.some(
      (r) => r.month === month && r.status !== 'completed',
    );
```

**S5.** Find:
```
    const first = facts.firstSalaryMonth;

    return {
      month,
```
Replace with:
```
    const first = facts.firstSalaryMonth;
    const lastRunDivisor = DIVISOR_CONVENTIONS.includes(
      lastDivisor as DivisorConvention,
    )
      ? (lastDivisor as DivisorConvention)
      : null;
    // The same rule book the lock itself uses (28-4): the button state and
    // the real refusal cannot disagree.
    const refusal = lockRefusal({
      month,
      today: facts.today,
      firstSalaryMonth: first,
      salaryMonth: facts.salaryMonth,
      callerId: user.userId,
      owner,
      locked,
      runInFlight,
      hasCompletedRun: completed.some((r) => r.month === month),
      lastRunDivisor,
      divisor: facts.divisorConvention,
    });

    return {
      month,
```

**S6.** Find:
```
      lastRunDivisor: DIVISOR_CONVENTIONS.includes(
        lastDivisor as DivisorConvention,
      )
        ? (lastDivisor as DivisorConvention)
        : null,
```
Replace with:
```
      lastRunDivisor,
      canLock: refusal === null,
      lockBlockedReason: refusal?.message ?? null,
      ownerName: owner ? owner.name?.trim() || null : null,
```

**S7.** `src/payroll/dto/payroll-settings.dto.ts` (28-3 text N1). Find:
```
  lastRunDivisor: DivisorConvention | null;
```
Replace with:
```
  lastRunDivisor: DivisorConvention | null;

  @ApiProperty({
    description:
      'Whether the person asking can lock this month right now. Only the company owner can, and only for the salary month once it has ended with a completed run on the current divisor.',
  })
  canLock: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Plain text: why this month cannot be locked right now (including "Only {owner} can lock salary"). Null when canLock.',
  })
  lockBlockedReason: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "The company owner's name, the only person who can lock. Null when the company has no owner.",
  })
  ownerName: string | null;
```

### Group K — controller docs (fenzit-be, `src/payroll/payroll-config.controller.ts`, 28-3 text N6)

**K1.** Find:
```
      'Permanently lock a completed month — its payslips, deductions and every attendance and leave date of the month become final. Refused while a run is still in progress, or before the month has any completed run. There is no unlock: missed pay goes through an off-cycle payout instead.',
```
Replace with:
```
      "Permanently lock the salary month — its payslips, deductions and every attendance and leave date of the month become final. Only the company owner can lock, only once the month has ended, with a completed run on the current divisor, and not while a run is in progress. The lock date is each payslip's date of issue. There is no unlock: missed pay goes through an off-cycle payout instead.",
```

**K2.** Find:
```
      'Already locked, a run still in progress, or no completed run yet ("run payroll first")',
  })
  @ApiResponse({ status: 422, description: 'month must be YYYY-MM' })
  @ApiResponse({ status: 403, description: 'Not a company admin' })
  lock(
```
If this exact text is not found because the decorators in the built file differ in line wrapping, **stop and report**. Replace with:
```
      'Already locked, not the salary month, not ended yet, a run still in progress, no completed run yet ("run payroll first"), or the divisor changed after the last run ("run again")',
  })
  @ApiResponse({ status: 422, description: 'month must be YYYY-MM' })
  @ApiResponse({
    status: 403,
    description:
      'Not a company admin, or not the company owner ("Only {owner name} can lock salary"), or the company has no active owner',
  })
  lock(
```

### Group F — the payslip PDF (fenzit-be)

**F1.** `src/reports/registry/payslip.data.ts`. Find:
```
  pay_date: number | null;
  payable_days: number;
```
Replace with:
```
  pay_date: number | null;
  /** The date the month was locked, company-local (28-4); null before. */
  issued_on: string | null;
  payable_days: number;
```

**F2.** `src/reports/registry/payslip.data.ts`. Find:
```
  'pay_date',
  'payable_days',
```
Replace with:
```
  'pay_date',
  'issued_on',
  'payable_days',
```

**F3.** `src/reports/registry/payslip.template.ts`. Find:
```
 *  - Date of issue = the resolved pay date (house reading, recorded): the
 *    month AFTER salary_period, day = the stored pay_date int (1-7) — the
 *    slip is deemed issued with the wage payment (electronic issuance);
 *    December→January rollover. The payment date renders the same value.
```
Replace with:
```
 *  - Date of issue = the date the owner locked the month (28-4), saved on
 *    the row as issued_on; "Not issued yet" before the lock. There is no
 *    payment date and no attendance cut-off row any more.
```

**F4.** `src/reports/registry/payslip.template.ts`. Find:
```
/** "01 November 2026" — the resolved pay date off the snapshot (salary
 *  period + stored pay day), with the December→January rollover. */
export function resolvedPayDate(
  salaryPeriod: string,
  payDate: number | null,
): string {
  const [year, month] = salaryPeriod.split('-').map(Number);
  const day = payDate ?? 1;
  // month is 1-based here: Date.UTC's month index takes it as-is, so 12
  // (December) rolls into January of the next year.
  const resolved = new Date(Date.UTC(year, month, day));
  return `${String(resolved.getUTCDate()).padStart(2, '0')} ${MONTHS[resolved.getUTCMonth()]} ${resolved.getUTCFullYear()}`;
}
```
Replace with:
```
/** "03 December 2026" for "2026-12-03" — the lock date off the snapshot;
 *  "Not issued yet" before the month is locked (or for a malformed value). */
export function issuedOnLabel(issuedOn: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(issuedOn ?? '');
  if (!match) return 'Not issued yet';
  const monthName = MONTHS[Number(match[2]) - 1];
  return monthName ? `${match[3]} ${monthName} ${match[1]}` : 'Not issued yet';
}
```

**F5.** `src/reports/registry/payslip.template.ts`. Find:
```
  const payDate = resolvedPayDate(slip.salary_period, slip.pay_date);
```
Replace with:
```
  const issuedOn = issuedOnLabel(slip.issued_on);
```

**F6.** `src/reports/registry/payslip.template.ts`. Find:
```
              text: `Date of issue: ${payDate}`,
```
Replace with:
```
              text: `Date of issue: ${issuedOn}`,
```

**F7.** `src/reports/registry/payslip.template.ts`. Find:
```
      ['Payment date', payDate],
      ['Wage divisor', dash(slip.divisor_convention)],
      [
        'Attendance cut-off day',
        slip.cutoff_day == null ? '—' : String(slip.cutoff_day),
      ],
    ]),
```
Replace with:
```
      ['Wage divisor', dash(slip.divisor_convention)],
    ]),
```

### Group Q — stale pre-lock PDFs (fenzit-be, `src/payroll/payroll-payslips.service.ts`)

**Q1.** Find:
```
      for (const row of (data ?? []) as unknown as PayslipRequestRow[]) {
        const payslipId = row.params?.payslipId;
        if (payslipId && !byPayslip.has(payslipId)) {
          byPayslip.set(payslipId, row);
        }
      }
```
Replace with:
```
      // 28-4 D16: a PDF requested before its month was locked printed "Not
      // issued yet". Once the month is locked it is never the answer.
      const locksRead = await admin
        .from('payroll_month_locks')
        .select('month, locked_at')
        .eq('tenant_id', tenantId)
        .in('month', [...new Set(rows.map((row) => row.salary_period))]);
      if (locksRead.error) {
        this.logger.error('Failed to read the month locks:', {
          error: locksRead.error,
        });
        throw internalError('Failed to load the payslips');
      }
      const lockedAt = new Map(
        ((locksRead.data ?? []) as Array<{ month: string; locked_at: string }>).map(
          (l) => [l.month, Date.parse(l.locked_at)] as const,
        ),
      );
      const monthOf = new Map(rows.map((row) => [row.id, row.salary_period]));
      for (const row of (data ?? []) as unknown as PayslipRequestRow[]) {
        const payslipId = row.params?.payslipId;
        if (!payslipId || byPayslip.has(payslipId)) continue;
        const lockTime = lockedAt.get(monthOf.get(payslipId) ?? '');
        if (lockTime !== undefined && Date.parse(row.created_at) < lockTime) {
          continue;
        }
        byPayslip.set(payslipId, row);
      }
```

### Group T — specs whose subject changed (fenzit-be)

**T1. Delete** `src/payroll/payroll-lock.service.spec.ts`. Its stand-in transaction answers by SQL shape and throws on any SQL it does not know; the service now reads the owner, settings, locks and runs, and the constructor takes the clock. The coverage it gave (exclusive advisory key first, the confirmation, an audit failure never undoes the lock, a lost PK race is a 409, `isLocked`, `get`) is re-created in the intended tests below.

**T2.** `src/reports/registry/payslip.data.spec.ts`. Find:
```
  pay_date: 5,
  payable_days: 30,
```
Replace with:
```
  pay_date: 5,
  issued_on: null,
  payable_days: 30,
```

**T3.** `src/reports/registry/payslip.template.spec.ts`. Find:
```
    pay_date: 5,
    payable_days: 30,
```
Replace with:
```
    pay_date: 5,
    issued_on: '2026-11-03',
    payable_days: 30,
```

**T4.** `src/reports/registry/payslip.template.spec.ts`. Find:
```
  deductionLabel,
  resolvedPayDate,
} from './payslip.template';
```
Replace with:
```
  deductionLabel,
  issuedOnLabel,
} from './payslip.template';
```

**T5.** `src/reports/registry/payslip.template.spec.ts`. The old tests assert the requirement that 28-4 **replaces** (the date of issue was the pay date, with a "Payment date" row). The tests are wrong about the new requirement, so they change, and that is said here on purpose. Find:
```
  it('dates of issue and payment = the resolved pay date: the month AFTER salary_period', () => {
    const texts = allTexts(buildPayslipDocument(fixture()));
    // October 2026 wages, pay day 5 → issued 05 November 2026.
    expect(has(texts, 'Date of issue: 05 November 2026')).toBe(true);
    expect(has(texts, 'Payment date')).toBe(true);
    expect(has(texts, '05 November 2026')).toBe(true);
    expect(has(texts, '05 October 2026')).toBe(false);
  });

  it('resolvedPayDate rolls December into January of the next year', () => {
    expect(resolvedPayDate('2026-12', 7)).toBe('07 January 2027');
    expect(resolvedPayDate('2026-10', 5)).toBe('05 November 2026');
    // A null pay day reads as day 1 — never NaN.
    expect(resolvedPayDate('2026-10', null)).toBe('01 November 2026');
  });
```
Replace with:
```
  it('date of issue = the lock date off the snapshot, with no payment-date or cut-off rows', () => {
    const texts = allTexts(buildPayslipDocument(fixture()));
    // Locked on 3 November 2026 → issued_on '2026-11-03'.
    expect(has(texts, 'Date of issue: 03 November 2026')).toBe(true);
    expect(has(texts, 'Payment date')).toBe(false);
    expect(has(texts, 'Attendance cut-off day')).toBe(false);
    expect(has(texts, 'Wage divisor')).toBe(true);
  });

  it('issuedOnLabel prints the date, and "Not issued yet" when there is none', () => {
    expect(issuedOnLabel('2026-12-03')).toBe('03 December 2026');
    expect(issuedOnLabel(null)).toBe('Not issued yet');
    expect(issuedOnLabel(undefined)).toBe('Not issued yet');
    // A malformed value never prints NaN or a wrong month.
    expect(issuedOnLabel('2026-13-03')).toBe('Not issued yet');
    expect(issuedOnLabel('soon')).toBe('Not issued yet');
  });
```

## Verification (the build agent runs these and pastes the output)

1. **Database after-check** (`execute_sql`, project `pnlvreaijzslfymlnoti`). Paste the result.

```sql
-- V1: the column exists, is nullable, and no row has a date yet. Expect: 1, YES, date, 0.
select (select count(*) from information_schema.columns
         where table_schema = 'public' and table_name = 'payroll_payslips' and column_name = 'issued_on') as col,
       (select is_nullable from information_schema.columns
         where table_schema = 'public' and table_name = 'payroll_payslips' and column_name = 'issued_on') as nullable,
       (select data_type from information_schema.columns
         where table_schema = 'public' and table_name = 'payroll_payslips' and column_name = 'issued_on') as type,
       (select count(*) from public.payroll_payslips where issued_on is not null) as rows_with_date;
```

2. **Typecheck, lint, format.** From the repo: `bun run build` (or the repo's typecheck script — read `package.json`), `bun lint`, `bun fmt`. All clean. Paste the tails.
3. **Specs.** `bun run test -- src/payroll src/reports src/attendance`. Paste the summary.
   - The only expected fallout is the files in Group T.
   - Fallout rule: a spec that fails only because it built a `PayrollLockService` or a payslip row by hand, or matched the old lock SQL, gets the **narrowest** edit (the new constructor argument, the new `issued_on: null` field). **Never** remove or weaken an assertion. Report each such edit with `file:line`.
   - `payroll-payslips.service.spec.ts` may need its supabase mock to answer the new `payroll_month_locks` read in `withPdf` — the narrowest edit only.
   - Any other failure: stop and report.
4. **Grep checks** (paste counts):
   - `grep -c "PAYROLL_OWNER_ONLY\|PAYROLL_DIVISOR_CHANGED" src/common/enums/error-code.enum.ts` → `2`.
   - `grep -rn "resolvedPayDate" src` → no output.
   - `grep -rn "Payment date\|Attendance cut-off day" src --include='*.ts'` → only the new spec assertions in `payslip.template.spec.ts` (`toBe(false)`).
   - `grep -rn "lockRefusal" src --include='*.ts'` → `lock-gate.ts` (definition), `payroll-lock.service.ts`, `payroll-month-status.service.ts`.
5. **Module wiring.** `PayrollLockService` now needs `PayrollClock`. `grep -n "PayrollClock" src/payroll/payroll.module.ts` shows it in `providers` (28-3 P3). If `PayrollLockService` is provided in any other module, **stop and report**. Boot the app once (`bun run start` for a few seconds, or the repo's equivalent) to prove Nest resolves the graph; paste the "Nest application successfully started" line.
6. **Find-check.** Confirm in the hand-back that every Find matched exactly once.

## The owner's manual check (after the build, before tests are written)

Run the backend locally against Fenzit-Be, or deploy it. Call the API through Swagger at `/api/docs`. You need two company admins in one company: the owner (the creator) and another admin. It is December 2026 today, so November is the month in question; use the test company whose October is already locked, or one where November has a completed run.

1. **Non-owner is refused.** As the non-owner admin: `POST /payroll/months/2026-11/lock` → 403, code `PAYROLL_OWNER_ONLY`, "Only {owner name} can lock salary". Nothing locked.
2. **Status for both people.** `GET /payroll/months/2026-11`:
   - as the non-owner: `canLock: false`, `lockBlockedReason: "Only {owner name} can lock salary"`, `ownerName` = the owner;
   - as the owner: `canLock: true` (if the run is complete and the divisor matches), `lockBlockedReason: null`, the same `ownerName`.
3. **Month rules, as the owner:**
   - `POST …/2026-12/lock` → 409 "You can lock December from 1 January".
   - With an earlier unlocked month open: lock the later one → 409 "Lock {earlier month} first".
   - A month with no completed run → 409 "… run payroll first, then lock".
   - Run November, then `PUT /payroll/settings` to a different divisor → `GET` status shows `canLock: false` with "The wage divisor was changed after the last November run — run November again, then lock", and the lock gives 409 `PAYROLL_DIVISOR_CHANGED`. Run November again → `canLock: true`. (Set the divisor back afterwards if you want to.)
4. **The real lock, as the owner:** `POST …/2026-11/lock` → 200.
   - `GET /payroll/months/current` → `runnableMonth: "2026-12"`, and December cannot be run before 1 January.
   - Download an employee's November payslip PDF (the employee app, or the reports endpoint): "Date of issue: 03 December 2026" (today's date), no "Payment date" row, no "Attendance cut-off day" row, "Wage divisor" still there.
   - `GET /payroll/audit`: `payroll.month_locked` carries `issuedOn`.
5. **Lock again** → 409 "November 2026 is already locked — a lock is permanent and cannot be undone".
6. **Stale PDF.** As admin, request the PDF of a run-but-unlocked month (it says "Not issued yet"). Lock the month. As that employee, the payslip list shows pdf status `none`, not the old file. Request it: the new PDF shows the lock date.
6b. **A preview before the lock.** Generate the PDF of a month that is run but not locked (admin side): "Date of issue: Not issued yet".
7. **No owner (the one company with none).** Any admin: lock → 403 "This company has no owner set — ask Fenzit support …". Status: `ownerName: null`, `canLock: false`.

## Intended tests (written only after the owner confirms; named here, not built)

Test-writing mindset: requirement behaviour, boundaries, failure paths, races, permissions. Fix the code, never weaken an assertion.

- **`lock-gate.spec.ts`** (pure, table-driven):
  - Order: every gate alone fires; with two true at once the earlier in D1 wins (non-owner beats locked; locked beats not-ended; not-ended beats "Lock October first"; month rules beat run state).
  - No owner → 403 for everyone. Disabled owner → 403 "account is disabled" for a non-owner. A blank or null owner name → "the company owner".
  - Boundaries: today = the 1st of the next month locks; the last day of the month does not. December rolls into January. A month before the salary month → "paid outside Fenzit". A month more than one ahead → "Lock … first".
  - Divisor: equal passes; different, and `lastRunDivisor` null, both refuse with `PAYROLL_DIVISOR_CHANGED`.
  - The message substrings the old spec relied on survive.
- **`payroll-lock.service.spec.ts`** (rebuilt, stand-in tx with a fixed `PayrollClock`):
  - A non-owner's attempt writes nothing (no insert, no payslip update), and runs no money query.
  - The owner locks: exactly one insert and one `update … set issued_on` with the clock's date, both after the gate; the audit row has `issuedOn`.
  - The advisory key is the first statement and exclusive (re-created from the old spec).
  - A lost PK race (empty insert) → 409 and no payslip update.
  - Run states: queued, running, failed-only, none, completed-with-failed-sibling (re-created).
  - The latest completed run's divisor is the one compared (an older run with another divisor is ignored).
  - An audit failure never undoes the lock. `isLocked` and `get` as before (re-created).
  - A company with no `payroll_settings` row reads the default divisor.
- **`payroll-month-status` (new spec, 28-3's was deleted):** `canLock`, `lockBlockedReason` and `ownerName` for owner, non-owner, no owner, disabled owner; a queued run blocks; the reason equals the lock service's refusal for the same facts (one table, both call sites).
- **`payslip.template.spec.ts`:** already updated in T5. Add: a locked-in-the-next-year case (Dec wages locked on 2 Jan → "02 January 2027").
- **Real-DB journey `test/payroll-journey.e2e-spec.ts` (skipped on a stub URL, so Verification 3 does not catch it):** its lock legs (about lines 5247-5420) break — 2026-07 now answers `PAYROLL_NOT_SALARY_MONTH` instead of `PAYROLL_MONTH_NOT_RUN`, the statement assertion expects "2026-10", and the legs need an owner caller and a clock override. They are rewritten with 28-3's journey rewrite.
- **Journey e2e (clock seam):** run November, non-owner 403, owner locks, `issued_on` set on every row of the month and only that month, December opens, the payslip PDF shows the date.
- **Tenant isolation:** the owner of company A cannot lock company B's month (the tenant comes from the token); the payslip update touches only the caller's tenant.
- **Concurrency:** two simultaneous owner locks of the same month: one 200, one 409, one set of dates.

## Hand-back from the build agent

- Step 0 output ("Before": both `git status` outputs, the migrations tail, the symbol checks, and the pre-check SQL result).
- M1 created; M2 applied (paste the MCP result).
- Each edit — C1, N1–N2, L1, S1–S7, K1–K2, F1–F7, Q1, T1–T5 — marked "done" or "stopped: <why>".
- Verification 1–6 output, and any fallout specs (`file:line`, with the kind).
- Anything surprising.

## Done when

- All edits are in, the migration is applied, and verification 1–6 is clean.
- The owner has run the manual check and confirms it works.
- Then come the intended tests, `/bmad-code-review`, and a commit in fenzit-be, each only with the owner's consent.

## Release note

Backend step 1 of SNR3 for the lock. Deploy fenzit-be.

**Order:**
- **Migration first.** `issued_on` must exist before this build runs anywhere: the lock's `update` and the payslip PDF read both name it. The old build ignores the column, so the other way round is safe.
- **Needs 28-2 and 28-3 live** (`is_owner`, `payroll_settings`, `PayrollClock`).
- **Old console, until 28-5 ships:** the Lock button still shows for every admin. A non-owner who clicks it sees the 403 sentence. The Lock confirmation dialog is unchanged. A refused lock for any new reason (not the salary month, not ended, divisor changed) shows the 409 text.
- **No app release is needed.** The app does not render `issued_on`; employees see the date on the PDF only.

**For the orchestrator, not the build agent:**
- 28-5 composes the SR10 line "Only {ownerName} can lock this month" from `ownerName` and `canLock`; the backend text is "Only {ownerName} can lock salary".
- 28-11 extends `LockGateInput` and `lockRefusal` for staged extra payments (D14).
- `pay_date` and `cutoff_day` columns on `payroll_payslips` stay (D9). No story drops them yet; they are inert. If the owner wants them dropped, it is a separate change after old app builds age out.

## Plan review

Fresh-context adversarial review, 2026-12-03. No High findings; every Find in groups F and T2–T5 matches current code exactly once, and the 28-3-text Finds (C1, S1–S7, K1, K2) match the 28-3 plan exactly once. They cannot be checked against built files until 28-3 is built (Step 0 covers the symbols).

| # | Sev | Finding | Triage |
|---|-----|---------|--------|
| 1 | Med | A PDF an admin requested before the lock stays "ready" and shows "Not issued yet"; the employee's `/me` list returns it. | **Owner answered:** employees only see a payslip once locked. Patched: D16, edit Q1, manual check 6 |
| 2 | Med | The real-DB journey e2e breaks and Group T missed it. | Patch: added to Intended tests; D5 now notes the reworded statement |
| 3 | Low | AC "3 Dec 2026" vs "03 December 2026". | Accept: D8, house format |
| 4 | Low | Divisor copy differs from F7's "Run again before locking". | Accept: the new sentence says the same and names the month |
| 5 | Low | Month status adds one pooled read per call, including employee reads. | Accept: small, indexed, pool is fine at this scale |
| 6 | Low | A non-owner on a locked month sees "Only X can lock" before "already locked". | Accept: D1 order is deliberate. 28-5 must show `locked` before `lockBlockedReason` |
| 7 | Low | `CompletedRunRow` name now misleading; month-status file may pass 300 lines. | Accept: rename would break the exact Find; check `wc -l` in Verification 2 |
| 8 | Low | Blank owner name reads "the company owner's account is disabled". | Accept: cosmetic |
