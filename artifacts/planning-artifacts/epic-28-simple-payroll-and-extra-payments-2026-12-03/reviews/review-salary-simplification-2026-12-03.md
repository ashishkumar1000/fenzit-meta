> History note (2026-12-03): Epic 29 and Epic 28 were merged into Epic 28 "Simple Payroll and Extra Payments". Story numbers in this review are the ORIGINAL ones: 29-1..29-6 → now 28-1..28-6; old 28-1..28-9 → now specs XP-1..XP-9. See `../epics.md`.

# Salary simplification — plan review and owner decisions (2026-12-03)

Fresh-context adversarial review of the plan "remove the salary calendar; the owner
or an admin runs last month's salary; only the owner locks". The reviewer read
fenzit-be, fenzit-web, fenzit-app, the payroll SPEC and the Epic 26/28 stories.
It made no edits. Findings were triaged as patch, ask-owner or accept-with-reason.
The owner answered every ask-owner item on 2026-12-03.

## The plan as approved before the review

- Remove the attendance cut-off. A payroll month runs from the 1st to the last day.
- A month can be run from the 1st of the following month. Any earlier unlocked
  month can be run as well.
- The owner or an admin runs and re-runs. Only the owner locks.
- Remove `pay_date` everywhere, including the PDF. The API keeps `payDate: null`
  for older app builds.
- Remove `payroll_state_rules`.
- The divisor becomes one company setting with no history: fixed-26 (default),
  fixed-30 or calendar days. A change applies to the next run of an unlocked month.
  Locked months keep their snapshot.
- Web: remove the Salary Calendar tab, show "Run salary for {last month}" with a
  reminder, show Lock only to the owner. App: no visible change.

## Owner decisions

| # | Question | Decision |
|---|---|---|
| D1 | How does Fenzit know who the owner is? (F1) | **Super admin.** There is exactly one owner per company. Nobody can remove the owner, deactivate them, demote them or take away their rights. The owner does everything an admin does, and only the owner locks. Existing companies: the owner is the creator (`tenants.created_by`). There is no hand-over button; if a business is sold, Fenzit support changes the owner by hand. |
| D2 | What about the 26th–31st of the last month locked under the old rule? (F4) | **Accept.** Any month that is not locked is run after it ends and covers its own last days. The one locked month (Oct 2026, one test company) is dummy data. |
| D3 | The "Date of issue" on the payslip PDF (F5) | **The date the owner locked the month** (`payroll_month_locks.locked_at`, tenant time). The "Payment date" and "Attendance cut-off day" rows are removed. "Wage divisor" stays. |
| D4 | The reminder window (F6) | **Stays until the month is locked.** 1st–7th: "Run salary for {month} — pay employees by 7 {next month}". Run but not locked: "{Owner} needs to review and lock {month}". From the 8th, if not locked: red "{month} salary is overdue — wages must be paid by the 7th". Before Run, it lists that month's loose ends: pending leave requests and missing check-outs. |
| D5 | Lock months in order? (F13) | **Yes.** Month M cannot be locked while an earlier month has a completed but unlocked run: "Lock {earlier month} first". Running and viewing any month is still allowed. |
| D6 | Where does the divisor setting live? (F17) | **A card at the top of Salary Structure**: "How a day's pay is worked out", with three choices: 26 days (default), 30 days, actual days in the month. |
| D7 | Further simplification, asked by the owner after the review | **One month at a time.** This supersedes D5's "running any month is allowed". Fenzit works only on the oldest unlocked month. Run, re-run and lock apply to that month alone, and locking it opens the next. A new company's first salary month is the month before its first run; earlier months are never run in Fenzit. This makes D5 automatic and removes the month picker, the out-of-order TDS drift and the historic-months problem (F13). |
| — | Existing data (F4, F12) | All database rows are dummy data. The divisor backfill takes the calendar row governing the current month, falling back to fixed-26. No other transition work is needed. |

## Findings and triage

| ID | Finding | Triage | Lands in |
|---|---|---|---|
| F1 | There is no owner in the system. `tenants.owner_id` became `created_by` ("history only", roles decisions 33 and 40). Every admin shows as "owner" in the web (`adminLoader.ts:98`). | ask-owner → D1 | 29-2 |
| F2 | "Owner" means "any payroll admin" in the Epic 28 PRD and stories (FR-29, 28-5, 28-9). | patch: Epic 28 says **"payroll admin"** (anyone with `payroll.config`). "Owner" means only the one owner. | 29-1 |
| F3 | Lock has no date gate (`payroll-lock.service.ts:66-140`). A current-month run could be locked mid-month, and the days after it would never be charged. | patch: lock refuses any month that has not ended (tenant time). | 29-4 |
| F4 | Transition: the post-cut-off LOP of the last month locked under the old rule is never charged. | ask-owner → D2 (accept) | — |
| F5 | The PDF "Date of issue" comes from `pay_date` (`payslip.template.ts:87-95,256`). It also prints "Attendance cut-off day" (`:305-308`). | ask-owner → D3, plus patch the rows | 29-4 |
| F6 | Section 17 timing: run, review, lock and pay all happen in the 1st–7th window. The reminder would vanish on the 8th. | ask-owner → D4 | 29-3 (data), 29-5 (UI) |
| F7 | A divisor change after a run is not shown, and lock freezes the old figure. | patch: month status returns `divisorConvention` and `lastRunDivisor`. Runs shows "Divisor changed — run again before locking". Lock is refused while they differ. | 29-3, 29-4, 29-5 |
| F8 | Every reader of calendar, cut-off, pay date and state rules (inventory below). Month status is also read by off-cycle, run enqueue and employee payslips. | patch: the inventory is the touch-point list | 29-3, 29-6 |
| F9 | Breaking-change order: dropping tables before the code changes would cause 500s across payroll. | patch: three steps. BE additive (29-2..29-4), then WEB (29-5), then BE drop (29-6). | all |
| F10 | The Runs default month uses the browser's IST clock (`payrollRunLoaders.ts:72-77`). | patch: the backend returns `runnableMonth`; the web never uses its own clock. | 29-3, 29-5 |
| F11 | Audit: the old actions must still render, and the divisor needs a history. | patch: keep the legacy labels, add `payroll.divisor_saved` (old→new), and the lock audit names the owner. | 29-3, 29-4, 29-5 |
| F12 | Which calendar row the divisor backfill uses. | accept (dummy data): the row governing the current month, else fixed-26 | 29-3 |
| F13 | Out-of-order locks break the year's TDS and recovery chain. | ask-owner → D5 | 29-4 |
| F14 | The SPEC (CAP-3/4/8/9), the canonical fixture, Epic 26 stories 26-2/3/5/13 and Epic 28 stories 28-5/28-9 all assume the cut-off. Ledger line 1290 becomes obsolete. | patch: amend the contract first | 29-1 |
| F15 | The web cannot tell who the owner is. | patch: `/me` returns `isOwner`. Month status returns `canLock`, `lockBlockedReason` and `ownerName`. A non-owner sees "Only {owner} can lock this month". | 29-2, 29-4, 29-5 |
| F16 | Leave and attendance freeze: a date freezes when its own month is locked, and today is never frozen. | accept: narrower and consistent. Only the copy and the advisory key change. | 29-3 |
| F17 | Where the divisor setting lives. | ask-owner → D6 | 29-5 |

Accepted with reason:
- **App:** `payDate`/`cutoffDay` are typed `number \| null` and never rendered (`fenzit-app/src/services/resources/payrollPayslips.ts:105-107`). No app release is needed.
- **Old run summaries** keep their `cutoff_day`/`pay_date` keys. The web never reads them.
- **Day status:** a run after month end sees only final days. This is an improvement.
- **Account deletion:** an owner's deletion request is already a support-reviewed queue (`account-deletion.service.ts:24`). Support reassigns the owner by hand before acting (D1).

## Change inventory (F8, verified by the reviewer; re-verify at plan time)

**fenzit-be, live code**
- `payroll-calendar.service.ts`, `payroll-state-rules.service.ts`, `dto/payroll-calendar.dto.ts` (move `PayrollMonthStatusView` out first)
- `payroll-config.controller.ts:54-92` (calendar), `:162-189` (state rules), Swagger text `:99,:116,:154`
- `payroll.module.ts:15,20,58,60`
- `payroll-month-status.service.ts:9-14` (`CALENDAR_DEFAULTS`), `:58-63`, `:103-111`, `:130-134`
- `payroll-run.service.ts:41-49`, `:83-101` (cut-off gate), `:260-281` (`resolvedCutoff`)
- `payroll-run-engine.service.ts:76-81`, `:163-164`, `:227-240`, `:282`, `:315-316`, `:533-570`, `:820-821`, `:1352-1372`
- `run-window.ts:1-17`, `:57-73` (`ownedByRun`), `:94-126` (`lopWindow` collapses to the payable window)
- `run-lop.ts:6-10`, `offcycle-math.ts:95-109` (docs)
- `attendance/payroll-date-gate.ts:6-35`, `:49-166` (`readCutoffs`, `DEFAULT_CUTOFF_DAY`), `:196-203` (copy)
- `error-code.enum.ts:159`, `dto/payroll-run.dto.ts:18`
- Payslip read: `payroll-payslips.service.ts:78-80,461-463`, `dto/payroll-payslip.dto.ts:34-36,94-96`, `reports/registry/payslip.data.ts:40-42,84-86`, `reports/registry/payslip.template.ts:20-27,87-95,175,256,303,305-308`
- `payroll-lock.service.ts:66-140`

**fenzit-be tests:** `payroll-calendar.service.spec.ts`, `payroll-state-rules.service.spec.ts`, `payroll-month-status.service.spec.ts`, `payroll-date-gate.spec.ts`, `run-math.spec.ts`, `payslip.template.spec.ts`, `payslip.data.spec.ts`. These mock `payroll_calendar`: `leave.service.spec.ts`, `leave-types.service.spec.ts`, `check-in-out.service.spec.ts`, `corrections.service.spec.ts`, `leave-read.service.spec.ts`. In `test/payroll-journey.e2e-spec.ts`: `:1892-2080`, `:3336`, `:3898-3990`. The e2e depends on the real clock, so add a tenant-today clock seam.

**DB:** only `20261117200000_payroll_calendar_and_state_rules.sql` creates the two tables. No view, function or seed reads them. `payroll_payslips.cutoff_day`/`pay_date` are nullable and stay.

**fenzit-web:** `AdminPayrollPage.tsx:11,20,28,107-112`, `CalendarPanel.tsx` (the whole file, including `StateRulesCard`), `payrollLoaders.ts`, `payrollApi.ts` (calendar/state-rules calls), `payrollAction.ts`, `payrollViews.ts:49-80`, `RunsPanel.tsx:34-36,171-174,180-188`, `payrollRunApi.ts:40-43`, `payrollRunLoaders.ts:72-77`, `AuditPanel.tsx:33,99-104`, `adminLoader.ts:98`, and the tests `testing/payrollPageKit.tsx`, `AdminPayrollPage.calendar|runs|tabs.test.tsx`.

**fenzit-app:** test fixtures only (`features/payslips/*.test.tsx`).

**Not payroll (leave alone):** attendance `lateCutoffMinutes`, the reminder RPC "cutoff", `PayrollCalendarDateConstraint`.

**Owner model sites (29-2):** `members.service.ts:440-452` (deactivate), `member-remove.ts:290-302` (remove), `members.controller.ts:111,139,301` (active, role, delete), the member RPCs in `20261020000002/05/09` migrations (`LAST_ADMIN` hint), and `setup_tenant_for_owner` (`20261020000003…sql:1095`, the company-creation path).
