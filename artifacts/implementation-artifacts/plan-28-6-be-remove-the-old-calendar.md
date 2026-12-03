---
title: '28-6 — Remove the old calendar from the backend (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev'
category: 'BE'
repo: 'fenzit-be (code + one migration)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md §Story 28-6'
context:
  - 'epics.md Part A: SR9 (the calendar is gone), SNR3 step 3'
  - 'plan-28-3-be-run-the-salary-month.md: D12 (scope shrank to the two tables and the four legacy routes), `payroll_settings` backfill of the divisor, the four routes kept as legacy until 28-5, `removed()` and `PAYROLL_ENDPOINT_REMOVED`'
  - 'plan-28-5-web-salary-screens-without-the-calendar.md: D8 (the web no longer calls the four routes)'
  - 'plan-28-7-be-extra-payments-table-change-and-add.md: its migration `20261204000002_…` sorts after the `20261204000001_…` migration of this story (not built yet; behaviour only)'
  - 'Supabase project pnlvreaijzslfymlnoti (Fenzit-Be). Fenzit-dev is stale and is NOT touched (see Plan review row 14).'
---

# Plan — 28-6 Remove the old calendar

> **Status:** drafted 2026-12-03, **reviewed 2026-12-03** (fresh-context adversarial review; patches folded in; ready-for-dev on the owner's go-ahead).
> **Open for the owner (not blocking the code edits):** confirm "28-5 is live" means the web release is deployed, not only built. D3 and D5 rely on it. The live drop (M2) also waits for the owner's consent after the code deploy. Plan review row 14 asks whether the drop should also be applied to Fenzit-dev.

## What this story does

Nothing visible. The old salary calendar and state-rules leftovers are gone from the database and the API, so no one can build on them again.

- **Drop two tables** with a new migration: `payroll_state_rules` and `payroll_calendar`. Live today (checked 2026-12-03): 6 calendar rows, 0 state-rules rows, no foreign key points at either table, and no view, function or trigger uses them. Their own two foreign keys point outwards.
- **Delete the four legacy routes** `GET/PUT /payroll/calendar` and `GET/PUT /payroll/state-rules`, the `removed()` helper, and the error code `PAYROLL_ENDPOINT_REMOVED`. They answered "empty" or 410 only for the gap between the 28-3 and 28-5 deploys. After this, they answer a plain 404.
- **Reword one comment** that still names the deleted things.

**What stays on purpose** (SNR3, epic AC "an older app build still reads `cutoffDay` and `payDate` as null"):

- `payroll_payslips.cutoff_day` and `pay_date` columns and the payslip API fields `cutoffDay`, `payDate`. Returned as `null` for new payslips until old app builds age out. Removing them is a later change.
- Month-status fields `cutoffDay`, `payDate`, `effectiveFrom` as `null` (`src/payroll/payroll-month-status.service.ts` lines 48 and 199-201; `src/payroll/dto/payroll-settings.dto.ts` lines 141, 150, 159).
- Old audit rows `payroll.calendar_saved` (5 live) and `payroll.state_rules_updated` (0 live). They are history. The audit panel keeps its readable labels for them (epic AC: "old rows still show readable labels"). Do not delete or rewrite them.
- Applied migrations: `20261117200000_payroll_calendar_and_state_rules.sql` and `20261203000002_payroll_settings.sql` stay as written (its header at line 16 says the tables "stay until" this story).
- The services, DTO file and specs for the calendar and state rules were already deleted in 28-3 (D12). Nothing to do there.

Release order: this is the last step after the web release (28-5). Deploy fenzit-be first, then drop the tables.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. Touch nothing else (the one `deferred-work.md` line is the orchestrator's, see Hand-back).
2. Every edit is an exact find-and-replace, a new file with the content given, or a line deletion exactly as listed. Each **Find** text must occur exactly once in its file. If a Find text or a named symbol is not where this plan says, **stop and report**. Do not improvise.
3. Bun only (`bun run …`). Never npm, yarn or pnpm. Never commit `bun.lock` (fenzit-be has none tracked).
4. **Do not write new tests** until the owner confirms it works. The intended tests are named at the end. The only spec change allowed is a narrow fallout edit (Verification step 3); none is expected.
5. Do not commit or push. Do not edit `sprint-status.yaml`. The owner commits after `/bmad-code-review`.
6. Ponytail style: the smallest change that does exactly what is listed. No renames, no extra clean-ups.
7. Keep files under about 300 lines. All edited files are well under (controller 211, enum 214, audit service 63); this story only shrinks them.
8. Context7 for any library API. This story uses none (it only deletes NestJS decorators and handlers already used in the repo), so no lookup is needed. If one becomes needed, pull docs first.
9. User-facing copy says "Employee", never "Technician". No new user-facing copy is added here.
10. Apply the migration only through the Supabase MCP tool `apply_migration`, on project `pnlvreaijzslfymlnoti`, and **only after the code deploy is merged and the owner says go** (D5). Write the `.sql` file first, then apply exactly its content.
11. Sibling plans 28-7, 28-8 and 28-9 are not built yet. This plan does not depend on their code. Step 0 re-checks at build time that they have not touched the files edited here.

## Ledger scan (house rule)

Scanned `artifacts/implementation-artifacts/deferred-work.md` (1808 lines) for 28-6, `payroll_calendar`, `payroll_state_rules`, "state-rules", the four legacy routes and `PAYROLL_ENDPOINT_REMOVED`.

| Ledger item | Decision |
|---|---|
| Line 1797, "`test/payroll-journey.e2e-spec.ts` still pins the OLD contract" (owner: story 28-18) | **Owned by 28-18, conscious accept here (D4).** This story only adds one sentence to that entry (see Hand-back): "the tables `payroll_calendar` and `payroll_state_rules` and the four routes are gone (28-6)". |
| Line 1799, "The mocked e2e suite is red on `main`, independent of Epic 28" | Separate entry, not about this story. Untouched. |
| No other open entry names 28-6, the two tables, the four routes or the error code. | — |

Step 0 repeats the scan. If a new entry names 28-6, stop and report.

## Decisions (with reasons)

| # | Decision | Why |
|---|---|---|
| D1 | One new migration `20261204000001_drop_payroll_calendar.sql` (sorts after the latest `20261203000003`): `drop table if exists public.payroll_state_rules; drop table if exists public.payroll_calendar;`. **No `cascade`.** | Nothing depends on them, so a plain drop is a free safety check: if something does, the migration fails instead of silently taking it with it. |
| D2 | No data copy. | The divisor was already copied into `payroll_settings` by the 28-3 backfill. State-rules has 0 rows. All data is dummy (memory: db-data-is-dummy). |
| D3 | Old consoles that still call the four routes now get a plain 404, not 410. Accepted. | Pre-launch, and the live web (28-5) no longer calls them (see Step 0 for the grep; the only web hits are audit-label strings and one test asserting the route is not called). The 410 existed only for the gap between the 28-3 and 28-5 deploys. |
| D4 | The e2e suite `test/payroll-journey.e2e-spec.ts` is **not touched here**. Consciously accepted. | It is already red on main against the old contract and already owned by 28-18 (ledger line 1797 only; line 1799 is the separate mocked-e2e entry). It runs SQL straight on both tables (lines 1905 and 1926) and calls the routes on 24 lines (1983 to 2357, then 3075, 3941, 4070, 4100), so 28-18 must fix the tables as well as the routes. It only runs against a real database, so the unit run does not catch it. This story only adds one line to the 1797 entry. |
| D5 | Apply the migration to live through the Supabase MCP `apply_migration` (it registers its own timestamp, so the live version will not match the file name; the usual drift, accepted), **after** the code deploy is merged, with the owner's consent. | Deploy order: code first (nothing reads the tables since 28-3), then drop. Dropping first would not break anything either, but code-first keeps the rollback simple. |
| D6 | Keep the `audit` `@ApiOperation` summary as it is ("older calendar and state-rules entries stay"). | It is still true. |
| D7 | Leave the "state-rules lesson" comment in `src/payroll/pf-exclusion.service.spec.ts` line 10 alone. | Accepted as polish: it names a past lesson, not the deleted table or route. |
| D8 | Only `payroll-audit.service.ts` line 20 is reworded. | It lists "calendar, state rules" as actions written now. They are historic. |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
ls supabase/migrations | tail -6
test ! -f supabase/migrations/20261204000001_drop_payroll_calendar.sql && echo no-clash
wc -l src/payroll/payroll-config.controller.ts src/common/enums/error-code.enum.ts src/payroll/payroll-audit.service.ts
grep -rn "payroll_calendar\|payroll_state_rules\|PAYROLL_ENDPOINT_REMOVED" src
grep -n "GoneException\|ErrorCode\|removed(" src/payroll/payroll-config.controller.ts
grep -n "GoneException" src/reports/reports.service.ts
grep -rn "listCalendar\|saveCalendar\|readStateRules\|saveStateRules" src test | grep -v "src/payroll/payroll-config.controller.ts"
grep -rln "payroll/calendar\|payroll/state-rules" ../../frontend/fenzit-web/src ../../frontend/fenzit-app/src
grep -n "calendar_saved\|state_rules_updated" ../../frontend/fenzit-web/src/features/admin/components/payroll/AuditPanel.tsx
grep -n "28-6\|payroll_calendar\|state-rules" /Users/admin/workspace/fenzit-meta/artifacts/implementation-artifacts/deferred-work.md
```

Paste all outputs in the hand-back under "Before". Expected on 2026-12-03, and **stop and report** on any difference:

- Both `git status --short` outputs: nothing to do with these files (28-2 to 28-4 are committed, BE `ef442b1` on top). Any change in the files listed under Edits: stop.
- Migrations tail ends at `20261203000003_payslip_date_of_issue.sql`, then `no-clash`. (If 28-7 has been built first, `20261204000002_…` may also be there: fine, ours is `…000001` and still sorts first; MCP stamps its own version anyway.)
- `wc -l`: controller 211, enum 214, audit service 63. If 28-7, 28-8 or 28-9 has been built and has added lines or members, the **symbols** below still decide, not the line numbers; only stop if a Find text no longer matches exactly once.
- `grep payroll_calendar|payroll_state_rules|PAYROLL_ENDPOINT_REMOVED src`: only `error-code.enum.ts:182` and `payroll-config.controller.ts:39` (and the handler text). **No hit** for either table name in `src`.
- `GoneException`/`ErrorCode`/`removed(` in the controller: `GoneException` at lines 5 and 37, `ErrorCode` at lines 21 and 39 only, `removed(` at 37, 187 and 209. `ErrorCode` must have no other use there. `reports.service.ts` has its own `GoneException` (lines 9 and 381): leave it.
- The four handler names appear in no file other than the controller (no spec, no e2e).
- Web and app grep: the only hit is `fenzit-web/src/pages/AdminPayrollPage.tabs.test.tsx` (a test asserting `/payroll/calendar` is **not** requested). Any other hit (a real call): stop and ask the owner. The AuditPanel labels for `calendar_saved` and `state_rules_updated` stay.
- Ledger grep: only the line 1797 and 1799 entries described above. A new entry naming 28-6: stop.

Then run this **read-only** pre-check with `execute_sql` on `pnlvreaijzslfymlnoti`, and paste the result:

```sql
select
  (select count(*) from public.payroll_calendar) as calendar_rows,
  (select count(*) from public.payroll_state_rules) as state_rules_rows,
  (select count(*) from public.audit_log where action = 'payroll.calendar_saved') as calendar_audit_rows,
  (select count(*) from public.audit_log where action = 'payroll.state_rules_updated') as state_rules_audit_rows,
  (select count(*) from pg_constraint c join pg_class t on t.oid = c.confrelid
    where t.relname in ('payroll_calendar', 'payroll_state_rules')) as fks_pointing_in,
  (select count(*) from pg_depend d join pg_rewrite r on r.oid = d.objid join pg_class t on t.oid = d.refobjid
    where t.relname in ('payroll_calendar', 'payroll_state_rules')) as views_using_them,
  (select count(*) from pg_proc
    where prosrc ilike '%payroll_calendar%' or prosrc ilike '%payroll_state_rules%') as functions_using_them;
```

Expected on 2026-12-03: `6, 0, 5, 0, 0, 0, 0`. **Stop and report** if `fks_pointing_in`, `views_using_them` or `functions_using_them` is above 0 (D1 would fail loudly). Different row counts are fine (dummy data); report them.

Finally, ask the owner to confirm that 28-5 (the web) is deployed. The sprint file says built and tested, not deployed. Do not apply the migration (M2) until the owner says so.

## Edits

### Group M — migration (fenzit-be)

**M1. Create** `supabase/migrations/20261204000001_drop_payroll_calendar.sql` with exactly:

```sql
-- Story 28-6: drop the old salary calendar and the state-rules flag (SR9,
-- SNR3 step 3). Since 28-3 nothing reads them: the wage divisor now lives
-- in payroll_settings (copied there by that story's backfill) and the run
-- follows the salary month. payroll_state_rules had 0 rows. All data is
-- dummy, so there is no copy.
--
-- No cascade, on purpose: if anything still depends on these tables, this
-- migration fails instead of silently taking it along. Old audit rows
-- (payroll.calendar_saved, payroll.state_rules_updated) live in audit_log
-- and are not touched.

drop table if exists public.payroll_state_rules;
drop table if exists public.payroll_calendar;
```

**M2. Apply** it with `apply_migration` on project `pnlvreaijzslfymlnoti`, name `drop_payroll_calendar`, query = the file's full content. **Only after the code deploy is merged and the owner says go (D5).** If it fails, **stop and report the error**. Do not add `cascade` and do not edit the SQL to make it pass.

### Group C — the controller (fenzit-be, `src/payroll/payroll-config.controller.ts`)

Keep every other route untouched. `Put` and `ApiResponse` stay (used by `PUT settings` and the other routes).

**C1.** Find (once):
```
  Get,
  GoneException,
  HttpCode,
```
Replace with:
```
  Get,
  HttpCode,
```

**C2.** Find (once):
```
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ErrorCode } from '../common/enums/error-code.enum';
import type { RequestUser } from '../common/interfaces/request-user.interface';
```
Replace with:
```
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { RequestUser } from '../common/interfaces/request-user.interface';
```

**C3.** Delete the `removed()` helper and its doc comment (lines 34 to 42 today, including the one blank line after it). Find (once):
```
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
 * The payroll settings surface
```
Replace with:
```
/**
 * The payroll settings surface
```

**C4.** Delete the four legacy handlers and their section comment: the blank line plus everything from `// -- legacy routes` to the end of `saveStateRules`, leaving the class closing `}` (today lines 163 to 210; the closing `}` is line 211). Find (once, the whole block as it stands):
```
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
Replace with:
```
  }
}
```

(The `audit` route above it keeps its summary, D6.)

### Group E — the error code (fenzit-be, `src/common/enums/error-code.enum.ts`)

**E1.** Delete the whole comment and the member (today lines 180 to 182). Re-grep first: `grep -rn "PAYROLL_ENDPOINT_REMOVED" src` must show only this member and the controller block already deleted in C3. Find (once):
```
  /** A removed payroll setting (410): the salary calendar and the
   *  state-rules flag (28-3). The routes go in 28-6. */
  PAYROLL_ENDPOINT_REMOVED = 'PAYROLL_ENDPOINT_REMOVED',
```
Replace with nothing (the preceding `PAYROLL_MONTH_NOT_ENDED = …,` line is followed directly by the `/** Only the company owner can lock salary … */` comment of `PAYROLL_OWNER_ONLY`). Remove the three lines, not the neighbours.

### Group A — one comment (fenzit-be, `src/payroll/payroll-audit.service.ts`)

**A1.** Find (once; lines 19 to 22):
```
 * through the shared writeAuditRow helper since 23-3 (components, structures,
 * heads, calendar, state rules, PF config/exclusions, run overrides, runs,
 * locks), so no domain table duplicates the trail. Newest first, capped at
 * 100; the (tenant_id, created_at desc) index serves the order. Zero database
 * functions.
```
Replace with:
```
 * through the shared writeAuditRow helper since 23-3 (components, structures,
 * heads, divisor, PF config/exclusions, run overrides, runs, locks), so no
 * domain table duplicates the trail. The older `payroll.calendar_saved` and
 * `payroll.state_rules_updated` actions are historic: nothing writes them
 * any more (28-6) and the old rows stay. Newest first, capped at 100; the
 * (tenant_id, created_at desc) index serves the order. Zero database
 * functions.
```

No other source file changes. In particular: leave `pf-exclusion.service.spec.ts:10` (D7), the null-field comments in `payroll-month-status.service.ts` and `payroll-settings.dto.ts`, and `payroll-payslip.dto.ts`.

## Verification (the build agent runs these and pastes the output)

1. **Greps** (paste outputs).
   - `grep -rn "payroll_calendar\|payroll_state_rules\|PAYROLL_ENDPOINT_REMOVED" src` returns nothing (migrations are outside `src`).
   - `grep -rn "listCalendar\|saveCalendar\|readStateRules\|saveStateRules\|removed(" src/payroll/payroll-config.controller.ts` returns nothing.
   - `grep -n "GoneException\|ErrorCode" src/payroll/payroll-config.controller.ts` returns nothing, and `grep -n "GoneException" src/reports/reports.service.ts` still shows lines 9 and 381.
   - `grep -rn "state-rules\|payroll/calendar" src --include='*.ts'` leaves only the `audit` summary string in the controller and the `pf-exclusion.service.spec.ts:10` comment. (The plain word "calendar" still appears legitimately in the divisor convention `calendar`, `PayrollCalendarDateConstraint`, and the dto null-field texts; do not grep for it broadly.)
   - `wc -l src/payroll/payroll-config.controller.ts` is about 152 lines (211 minus about 59).
2. **Typecheck, lint, format.** `bun run build`, `bun run lint`, `bun run format`. All clean. (`lint` and `format` auto-fix: run `git status --short` afterwards and report any file outside the four listed under Edits.) Paste the tails.
3. **Unit suites.** `bun run test -- src/payroll src/reports`. All pass. No controller spec exists for these routes, so none should change. Any failure: stop and report; any narrow fallout edit is reported with `file:line` and never weakens an assertion.
4. **Migration after-check** (only once M2 is applied with the owner's consent; `execute_sql` on `pnlvreaijzslfymlnoti`). Paste the result.

```sql
-- V1: both tables are gone. Expect: 0, 0.
select (select count(*) from information_schema.tables
         where table_schema = 'public' and table_name = 'payroll_calendar') as calendar_left,
       (select count(*) from information_schema.tables
         where table_schema = 'public' and table_name = 'payroll_state_rules') as state_rules_left;
-- V2: the old audit rows are untouched. Expect: 5 (or whatever the pre-check showed), 0.
select (select count(*) from public.audit_log where action = 'payroll.calendar_saved') as calendar_audit_rows,
       (select count(*) from public.audit_log where action = 'payroll.state_rules_updated') as state_rules_audit_rows;
```

5. **Live smoke** (after the code deploy and M2; with an admin token): `GET /payroll/settings`, `GET /payroll/months/current` and `GET /payroll/audit` answer 200, and the audit still lists the old `payroll.calendar_saved` rows. `GET` and `PUT` on `/payroll/calendar` and `/payroll/state-rules` answer 404 (an unknown route answers 404 before any login check; if a 401 comes back instead, send the token). A payslip made after 28-3 returns `cutoffDay: null` and `payDate: null` (old dummy rows may carry a stored value).
6. **Find-check.** Confirm in the hand-back that every Find matched exactly once.

## The owner's manual check (after the build, before tests are written)

Use the deployed console and Swagger at `/api/docs` with an admin login.

1. Open the Salary page in the console, then Salary Structure, Salary Runs and History. Everything loads as before. There is no Salary Calendar tab.
2. In History, the old "Salary settings updated" rows (from the calendar) are still listed with readable text.
3. In Swagger, open the Payroll group. The four routes (`GET/PUT /payroll/calendar`, `GET/PUT /payroll/state-rules`) are no longer listed. The settings, month, lock and audit routes are all still there.
4. Try `GET /payroll/calendar` and `GET /payroll/state-rules` (browser address bar or curl). Each answers 404, not 410 and not an empty list.
5. In the Supabase table list for the Fenzit-Be project: `payroll_calendar` and `payroll_state_rules` are gone; `payroll_settings` is still there with the company's divisor.
6. Open a payslip PDF and the payslip list. They show as before (no cut-off or pay-date rows on the PDF since 28-4); nothing errors.
7. Change nothing else. If the console shows an error after the drop, note which screen and call the build agent.

## Intended tests (written only after the owner confirms; named here, not built)

Test-writing mindset: requirement behaviour, boundaries, failure paths. Fix the code, never weaken an assertion.

- **Route check:** a request to each of the four removed routes answers 404, for GET and PUT, with and without a valid admin token (no controller spec exists, so this is a new small test, or a live smoke check, chosen after the owner confirms the build works).
- **Audit history:** the audit read still returns an old `payroll.calendar_saved` row, and a `payroll.state_rules_updated` row, unchanged (the action string is not filtered or rewritten).
- **Surviving routes:** `GET/PUT /payroll/settings`, `GET /payroll/months/:month`, `POST/GET /payroll/months/:month/lock` and `GET /payroll/audit` are still registered (guards against deleting a neighbour by mistake).
- **Contract:** a new payslip still returns `cutoffDay: null` and `payDate: null`; month status still returns `cutoffDay`, `payDate`, `effectiveFrom` as `null`.
- **No new e2e:** 28-18 owns the journey rewrite (D4).

## Hand-back from the build agent

- Step 0 output ("Before": both `git status` outputs, the migrations tail, the greps, the web grep, the ledger grep, the pre-check SQL result, and the owner's answer on "28-5 is live").
- M1 created; M2 applied or "waiting for the owner's go" (paste the MCP result when applied).
- Each edit, C1 to C4, E1, A1, marked "done" or "stopped: <why>".
- Verification 1 to 6 output, and any fallout specs (`file:line`, with the kind).
- Anything surprising.
- **For the orchestrator:** add this one sentence to the end of the 28-18 entry at `artifacts/implementation-artifacts/deferred-work.md` line 1797: "The tables `payroll_calendar` and `payroll_state_rules` and the four routes `/payroll/calendar` and `/payroll/state-rules` are gone (28-6), so the journey must stop touching both." The build agent does not edit that file.

## Done when

- All edits are in, the migration file exists, and verification 1 to 3 and 6 are clean.
- After the owner's go: the migration is applied and verification 4 and 5 are clean.
- The owner has run the manual check and confirms it works.
- Then come the intended tests, `/bmad-code-review`, and a commit in fenzit-be, each only with the owner's consent. The `deferred-work.md` line is added in fenzit-meta.

## Release note

Backend step 3 of SNR3 (the last). Deploy fenzit-be, then apply the migration.

**Order:**
- **Needs 28-5 live** (the web no longer calls the four routes; D3 and D5).
- **Code first, then the drop.** Nothing reads the tables since 28-3, so either order works; code-first keeps the rollback simple.
- **Migration number:** `20261204000001` sorts before 28-7's `20261204000002`. MCP stamps its own live version, so the live list will not match the file names (usual drift).
- **Rollback:** the old migration file `20261117200000_payroll_calendar_and_state_rules.sql` recreates the empty structure. No data worth keeping (D2).
- **Old consoles and tabs:** a stale tab that calls a removed route sees an error until it reloads (D3).
- **No app release is needed.**

## Plan review

Fresh-context adversarial review, 2026-12-03 (patches folded in), then a build-ready rewrite on the same day that re-verified every path, line and count against the code and the live database. Dispositions: fix now, ask owner, accept with reason, ledger with owner.

| # | Finding | Disposition |
|---|---|---|
| 1 | The first draft left unused imports `GoneException` (line 5) and `ErrorCode` (line 21) in the controller after deleting the handlers. | **Fix now:** C1 and C2. `ErrorCode` has no other use there (grep, Step 0). |
| 2 | The doc comment above `removed()` (lines 34 to 36) would be left orphaned. | **Fix now:** C3 deletes it with the helper. |
| 3 | The `PAYROLL_ENDPOINT_REMOVED` comment spans more than one line. | **Fix now:** E1 deletes comment and member together. Correction: the comment is lines 180 to 181, the member is line 182 (the old text said "~179"). |
| 4 | A hidden user of the error code or `GoneException`. | **Fix now:** Step 0 and E1 re-grep. `reports.service.ts` uses `GoneException` for something else (lines 9 and 381); not touched. |
| 5 | T5 (a controller unit spec to delete) was dropped: no such spec exists. | **Accept with reason:** only the e2e suite touches the routes (D4). Step 0 greps the four handler names in `src` and `test`. |
| 6 | The `audit` `@ApiOperation` summary mentions "older calendar and state-rules entries stay". | **Accept with reason:** still true (D6). |
| 7 | The "state-rules lesson" comment in `pf-exclusion.service.spec.ts:10`. | **Accept with reason:** polish, not a pointer to a deleted thing (D7). |
| 8 | The audit service comment (line 20) lists "calendar, state rules" as current actions. | **Fix now:** A1. |
| 9 | Ledger line precision: the e2e entry is line 1797, not 1799 (1799 is the separate mocked-e2e entry). | **Fix now:** D4 and the ledger scan name 1797 only; the one added sentence goes to 1797. |
| 10 | The e2e suite touches both tables by SQL (1905, 1926) as well as the routes. | **Accept with reason:** owned by 28-18 (ledger 1797); D4 and the added sentence make that explicit. |
| 11 | Old consoles calling the four routes now get 404, not 410. | **Accept with reason:** D3, pre-launch, and the web stopped calling them in 28-5. |
| 12 | "28-5 is live" must mean deployed, not only built. | **Owner confirmed 2026-12-03: 28-5 is deployed.** Live drop still needs the owner's go (D5). (Was: ask owner: confirm at build time. The sprint file says built and tested. Code edits can proceed; the live drop (M2) waits for the answer and the owner's go (D5).) |
| 13 | Irreversible drop; a hidden reader of the tables. | **Accept with reason:** the pre-check finds no incoming foreign keys, views, functions or triggers; no `cascade` means a hidden dependency fails loudly (D1); no data worth keeping (D2). |
| 14 | Plan 28-7 (D1, T1) applies its migration to both Fenzit-dev and Fenzit-Be, while 28-4 and this plan treat Fenzit-dev as stale and not touched. This plan only names Fenzit-Be. | **Decided 2026-12-03 (owner: best decision):** Fenzit-dev stays untouched; Fenzit-Be only. |
| 15 | **Correction:** the old text said "No foreign keys". Live check 2026-12-03: no foreign key **points at** the tables, but they have 2 outgoing foreign keys of their own (they go away with the tables). No view, function or trigger uses them. | **Fix now:** wording corrected in What this story does and the Step 0 pre-check (it counts incoming keys only). |
| 16 | **Correction:** the old text put the four handlers at "~lines 170 to 215". Actual: the section comment is line 164, the handlers run to line 210, the class closes at line 211 (file is 211 lines). | **Fix now:** C4 gives the exact block; Step 0 checks `wc -l`. |
| 17 | **Correction:** the old text said the web grep finds "only audit-label strings". It also finds one test, `fenzit-web/src/pages/AdminPayrollPage.tabs.test.tsx:84`, asserting `/payroll/calendar` is not requested. | **Fix now:** D3 and Step 0 describe both; the labels in `AuditPanel.tsx` (lines 34, 36, 106, 117) stay. |
| 18 | **Correction:** the old T7 check "`grep calendar\|state-rules src/payroll` leaves only the audit-summary string, the historic-action comment and the null-field comments" is wrong: the word "calendar" legitimately appears in the divisor convention, `PayrollCalendarDateConstraint` and several spec and run-math comments. | **Fix now:** Verification 1 uses the narrow greps (`state-rules`, `payroll/calendar`) instead. |
| 19 | **Correction:** the old text said the e2e suite calls the routes "in ~25 places". Actual: 24 lines (1983 to 2357 has 20, plus 3075, 3941, 4070, 4100). The two SQL lines (1905, 1926) are on top. | **Fix now:** D4 corrected. |
| 20 | Dependence on the unbuilt plans 28-7 to 28-9: none in code, only the migration number order (`20261204000002` after our `…000001`), and the shared files `payroll-config.controller.ts` and `error-code.enum.ts`, which those plans do not edit today. | **Fix now:** Step 0 re-checks at build time (migration list, `wc -l`, symbol Finds); the edits anchor on symbols, not line numbers. |
| 21 | Plan 28-7 quotes `error-code.enum.ts:174`; E1 deletes lines 180 to 182, below it, so that line does not move. | **Accept with reason:** no shift for 28-7's anchor. |

## Code Review

### 2026-12-04
Code review complete: 0 decision-needed, 12 patch (all applied), 1 defer (owned by 28-18), 5 rejected.

- [x] [Review][Patch] The drop migration had no post-drop guard, so a half-applied or wrongly-targeted run could "succeed" while a table survived; added the `information_schema` guard the repo's other drop migration uses. [supabase/migrations/20261204000001_drop_payroll_calendar.sql:30]
- [x] [Review][Patch] The "no cascade" comment overstated Postgres: it does not inspect plpgsql bodies. The comment now states what is and is not protected, and the `pg_proc` check that was actually run. [supabase/migrations/20261204000001_drop_payroll_calendar.sql:15]
- [x] [Review][Patch] The migration carried no deploy-order or rollback note, unlike `20261201000003`; added both. [supabase/migrations/20261204000001_drop_payroll_calendar.sql:5]
- [x] [Review][Patch] "The divisor now lives in `payroll_settings`" was too broad: the 28-3 backfill copied only the row governing the then-current month. The comment now says exactly what is discarded (older revision rows; their cut-off and pay dates). [supabase/migrations/20261204000001_drop_payroll_calendar.sql:9]
- [x] [Review][Patch] "Since 28-3 nothing reads them" was false inside the repo — the real-DB journey still queries both tables and calls the routes. Reworded to `src` and named the 28-18 rewrite. [supabase/migrations/20261204000001_drop_payroll_calendar.sql:21]
- [x] [Review][Patch] The route test enumerated only `PayrollConfigController`, while five controllers share `@Controller('payroll')`; it now scans all five for `calendar`/`state-rules`. [src/payroll/payroll-config.controller.spec.ts:70]
- [x] [Review][Patch] The surviving routes' authorization was unpinned; added `@Can('payroll.config')` and `@HttpCode(200)` assertions for all six handlers. [src/payroll/payroll-config.controller.spec.ts:113]
- [x] [Review][Patch] The delegation test asserted only the two lock calls and passed `{} as never`; it now asserts every service call with the user and month. [src/payroll/payroll-config.controller.spec.ts:131]
- [x] [Review][Patch] The new spec's comment claimed the metadata keys were "imported values" and cited a file with no reflection; corrected to the real precedent (`me-attendance.controller.spec.ts`). [src/payroll/payroll-config.controller.spec.ts:16]
- [x] [Review][Patch] The audit test claimed "no action is excluded by name" without asserting it and fed only historic rows; it now mixes a current action between the two historic rows and asserts all three return unchanged. [src/payroll/payroll-audit.service.spec.ts:123]
- [x] [Review][Patch] The new spec was not format-clean; `bun fmt` applied. [src/payroll/payroll-config.controller.spec.ts:1]
- [x] [Review][Defer] No automated HTTP-level check that the four paths answer 404, nor a tables-absent assertion; the only request-level/row-level suite is `test/payroll-journey.e2e-spec.ts`, which 28-18 rewrites (plan D4, ledger line 1797). Verified live instead (Verification 5). [test/payroll-journey.e2e-spec.ts:1]

**Rejected**

- `false` — "Update the controller's class comment to say the routes were deleted": the comment describes the surfaces that exist; it is accurate, and the audit-service comment now records the history.
- `false` — "'kept for older consoles' is stale": still true — an older console build still open in a tab reads these null fields; 28-6 changes no wire shape.
- `false` — "The 410 → 404 downgrade is undocumented": plan D3 accepts it; the routes no longer exist, so there is nothing in code to document, and Swagger drops them.
- `false` — "A future-dated calendar divisor is lost silently": live check 2026-12-04 shows the only divergent row (tenant 4978055c, 2026-11-25, fixed-26) is a pre-28-3 leftover; `payroll_settings` has been the single truth since 28-3 and no writer can create calendar rows any more.
- `false` — "The build claims the contract tests pass": the hand-back names the unit suites only; the real-DB journey is named as red and owned by 28-18.
