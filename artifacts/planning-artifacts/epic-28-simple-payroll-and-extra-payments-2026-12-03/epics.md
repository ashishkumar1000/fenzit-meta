---
merged: 2026-12-03  # from Epic 29 (salary simplification) + the old Epic 28 (extra payments)
inputDocuments:
  - artifacts/planning-artifacts/prds/prd-Fenzit-2026-12-03/prd.md
  - artifacts/planning-artifacts/prds/prd-Fenzit-2026-12-03/addendum.md
  - reviews/review-salary-simplification-2026-12-03.md
  - reviews/review-extra-payments-fresh-2026-12-03.md
  - artifacts/specs/spec-payroll/SPEC.md
---

# Epic 28: Simple Payroll and Extra Payments

One epic, two parts, built in the order below (owner, 2026-12-03). Fenzit is for
small businesses (under 500 employees, unorganised sector: factories, small
colleges, establishments), so every rule here prefers the simple path.

- **Part A — Simple payroll.** No salary calendar, cut-off, pay date or state
  rules. One salary month at a time: any admin runs and re-runs it, the one owner
  locks it, the next month opens. Decisions D1–D7: `reviews/review-salary-simplification-2026-12-03.md`.
- **Part B — Extra payments.** One-off pay or recovery for one employee in the
  salary month: reason + amount, a PF tick box only for salary owed from an
  earlier month, edit/cancel while staged, repeat every month. Owner
  simplifications S1–S4 are in the PRD. The detailed feature specs are
  `specs/XP-1..XP-9` (XP-2 withdrawn); each story below names the spec and the
  layer slice it builds.

**Categories:** DOCS · BE (fenzit-be, incl. DB migrations) · WEB (fenzit-web) ·
APP (fenzit-app) · TEST. A story has exactly one category. BE always deploys
before the WEB/APP story that uses it.

## Stories in execution order

| # | Story | Cat | Builds | Spec / source | Depends on | Size |
|---|---|---|---|---|---|---|
| 28-1 | Update the payroll contract | DOCS | SPEC CAP-3/4/8/9, canonical fixture, Epic 26 story text, ledger line 1290, the PRD "owner" → "payroll admin" sweep | Part A §28-1 | — | S |
| 28-2 | One owner per company | BE | `memberships.is_owner`, backfill, setup sets owner, remove/deactivate/role guards, `/me.isOwner` | Part A §28-2 | 28-1 | M |
| 28-3 | Run the salary month, 1st to last day | BE | `payroll_settings` divisor, engine and date gate without cut-off, one-month-at-a-time run gate, first salary month, month-status fields, `PUT calendar/state-rules` → 410, clock seam | Part A §28-3 | 28-2 | L |
| 28-4 | Only the owner locks the salary month | BE | owner-only / salary-month / month-ended / divisor-unchanged lock gate, PDF "Date of issue" = lock date, `canLock` fields | Part A §28-4 | 28-3 | M |
| 28-5 | Salary screens without the calendar | WEB | remove Calendar tab, divisor card on Salary Structure, "Run salary for {month}" reminder + loose ends + overdue, owner-only lock message, legacy audit labels, "owner can't be removed" copy on Members | Part A §28-5 | 28-2..28-4 deployed | M–L |
| 28-6 | Remove the old calendar from the backend | BE | drop `payroll_calendar`, `payroll_state_rules`, their endpoints/services/DTOs | Part A §28-6 | 28-5 live | S |
| 28-7 | Extra payments: table change and add API | BE | XP-1 BE slice: migration (unique key, `repeat_group_id` lands in 28-10), add/list gates (salary month only), `membershipId` on members read and list filter (also closes the ledger 26-9 entry, BE half) | XP-1, XP-7 (filter) | 28-3 | M |
| 28-8 | Extra payments: recovery rules | BE | XP-3 BE slice: liability acknowledgment, PF tick box rule, "more than pay" block, over-salary warning is web-side (no BE data endpoint; decided 2026-12-03) | XP-3 | 28-7 | S–M |
| 28-9 | Extra payments: edit and cancel | BE | XP-4 BE slice: edit re-validates every rule, cancel, audit, run-in-progress refusal, re-target only to the salary month | XP-4 | 28-8 | S |
| 28-10 | Extra payments: repeat every month | BE | XP-9 BE slice: `repeat_group_id`, batch create (all or nothing, `repeatMonths` 2–12), `repeatSummary` on each line, cancel remaining months (group cancel: 404 unknown or empty, 422 all applied) | XP-9 | 28-9 | S–M |
| 28-11 | Extra payments: month status and lock gate | BE | XP-5 BE slice: `stagedExtras` in month status, lock refused while the month has a Staged line (`PAYROLL_EXTRAS_NOT_IN_RUN`, extends 28-4) | XP-5 | 28-4, 28-7 | S |
| 28-12 | Extra payments in the salary run and payslip | BE | XP-6 BE slice: remove the 50% cap, net floor (PF, TDS, then the rest), carry-forward ledger, TDS all year, orphan skip, payslip snapshot and PDF rows | XP-6 | 28-3, 28-8 | L |
| 28-13 | Extra Payments tab: add, recover, edit, cancel | WEB | XP-1/XP-3/XP-4 WEB slices: tab, dialog (Add another), recovery confirmation, PF tick box, warnings, edit/cancel; ledger: membershipId wiring (26-9 entry, WEB half) and the `Dropdown` Escape fix | XP-1, XP-3, XP-4 | 28-7..28-9 deployed, 28-5 | L |
| 28-14 | Extra Payments tab: repeat every month | WEB | XP-9 WEB slice: repeat option in the dialog, group badge, cancel remaining months | XP-9 | 28-10 deployed, 28-13 | S–M |
| 28-15 | Salary Runs and payslip show extra payments | WEB | XP-5 WEB slice (staged count line, lock refusal copy) and XP-6 WEB slice (payslip extra rows, recovered vs carried forward). **Ships in the same web release as 28-13** (F-6). | XP-5, XP-6 | 28-11, 28-12 deployed, 28-13 | M |
| 28-16 | Extras card on the employee profile | WEB | XP-7 | XP-7 | 28-13, 28-15 | S–M |
| 28-17 | Extra payments on the employee's payslip in the app | APP | XP-6 APP slice: payslip labels for extra lines | XP-6 | 28-12 deployed | S |
| 28-18 | Prove the money rules | TEST | XP-8: BE real-DB journey + unit specs, WEB component/loader specs, APP payslip model spec — after the owner confirms 28-2..28-17 work | XP-8 | all above | M |

Withdrawn: **XP-2** (work date, S1). Part A tests follow the same house rule:
each story's tests are written after the owner confirms it works; 28-18 covers
the cross-story money journey.

**Release order:** BE 28-2→28-4 · WEB 28-5 · BE 28-6 · BE 28-7→28-12 · WEB 28-13+28-15 (one release) → 28-14 → 28-16 · APP 28-17 · TEST 28-18. No app release is needed for Part A.

**Number map (old → new):** Epic 29 stories 29-1..29-6 → 28-1..28-6. Old Epic 28 stories 28-1..28-9 → specs XP-1..XP-9 (built by 28-7..28-18 as above). Review files keep their original numbers as history.

## Part A — Simple payroll

### Requirements

#### Functional Requirements

- **SR1** — A salary month is the 1st to the last calendar day. Payable days, LOP and the attendance freeze all use that month only. There is no cut-off anywhere.
- **SR2** — One month at a time (D7). Fenzit works on a single **salary month**: the oldest month that isn't locked, counting from the company's first salary month.
  - Only that month can be run, re-run or locked, and only once it has ended (company time).
  - Any other month is refused in plain words: "Lock October first", or "You can run December from 1 January".
- **SR2a** — The first salary month is the month before the company's first run. It is saved on that first run and never moves. Earlier months were paid outside Fenzit and are never run. This replaces the old "earliest joiner" bound.
- **SR3** — Any company admin can run and re-run the salary month.
- **SR4** — Each company has exactly one **owner**, a super admin. The owner cannot be removed, deactivated or demoted, and their admin rights cannot be taken away (D1).
  - New companies: the creator becomes the owner.
  - Existing companies: the owner is `tenants.created_by`, or the earliest active admin if the creator is no longer an active admin.
  - There is no hand-over in the product. Fenzit support changes the owner by hand.
- **SR5** — Only the owner can lock, the backend enforces it, and only the salary month can be locked. Months therefore lock in order on their own (D5, D7). Lock is refused when:
  - the month is not the salary month;
  - the month has not ended;
  - the divisor setting differs from the divisor of the month's last run ("Run again before locking", F7).
  
  The existing refusals stay: a run in progress, no completed run, already locked.
- **SR6** — The divisor is one company setting with no history: fixed-26 (default), fixed-30 or calendar days.
  - A change applies to the next run of an unlocked month.
  - Locked payslips keep their snapshot.
  - Every change is audited with its old and new values.
- **SR7** — There is no pay date anywhere. The payslip PDF prints "Date of issue" as the date the month was locked (D3). It drops the "Payment date" and "Attendance cut-off day" rows and keeps "Wage divisor".
- **SR8** — Salary Runs shows only the salary month, with no month picker, and a reminder for it once it has ended (D4):
  - **1st–7th:** "Run salary for {month} — pay employees by 7 {next month}".
  - **After a run that is not locked:** "{Owner name} needs to review and lock {month}".
  - **From the 8th while not locked:** a red "overdue" notice that names the 7th-day rule.
  - **Before Run,** the month's pending leave requests and missing check-outs are listed with counts.
- **SR9** — The console has no Salary Calendar tab. The divisor is set on a card at the top of Salary Structure, "How a day's pay is worked out" (D6).
- **SR10** — A non-owner admin sees "Only {owner name} can lock this month" in place of the Lock button.
- **SR11** — The old audit rows `payroll.calendar_saved` and `payroll.state_rules_updated` still render in History.

#### NonFunctional Requirements

- **SNR1** — "Today" and month boundaries use the company payroll timezone, computed by the backend. The web never uses its own clock for run or lock decisions (F10). The run and lock gates take an injectable "today" so tests do not depend on the real date.
- **SNR2** — Owner-only and in-order checks run inside the lock transaction, under the existing payroll advisory lock. A client-side hide is never the guard.
- **SNR3** — Breaking-change order: backend adds and switches behaviour first (28-2 to 28-4), then the web console (28-5), then the backend drops the old tables and endpoints (28-6). The payslip API keeps `cutoffDay: null` and `payDate: null` until old app builds age out. No app release is needed.
- **SNR4** — Errors are plain Indian English and never expose internal ids.

#### Additional Requirements

- The owner marker is `memberships.is_owner boolean not null default false`, with:
  - a partial unique index on `(tenant_id) where is_owner`;
  - `check (not is_owner or (role = 'company_admin' and status = 'active'))`, so the database itself refuses demoting or deactivating the owner.
  
  The service guards return plain 409s before the constraint fires.
- New table `payroll_settings` (`tenant_id` PK and FK, `divisor_convention` with a check constraint, `updated_at`, `updated_by`). Deny-by-default RLS, written only through the API.

#### UX Design Requirements

None new. The card, reminder and lock message reuse the console's existing card, banner and button patterns. `modern-web-guidance` is retrieved at plan time for 28-5.

#### FR Coverage Map

| Story | Requirements |
|---|---|
| 28-1 | Contract text for SR1–SR11 (SPEC, fixture, Epic 26/28 stories, ledger) |
| 28-2 | SR4, SR10 (data), SNR2, SNR4 |
| 28-3 | SR1, SR2, SR2a, SR3, SR6, SR8 (data), SNR1, SNR3 (step 1) |
| 28-4 | SR5, SR7, SR10 (data), SNR2 |
| 28-5 | SR8, SR9, SR10, SR11 (UI), SNR1, SNR3 (step 2) |
| 28-6 | SNR3 (step 3) |

### Stories

#### Story 28-1: Update the payroll contract

As the team, I want the SPEC, the canonical fixture and the open stories to describe the new rules, so that no one builds against the old cut-off.

**Acceptance Criteria**

**Given** SPEC CAP-3/4/8/9 and `canonical-fixture.md`
**When** this story is done
**Then** the cut-off, pay date and state rules are gone from them, and the fixture's prior-period rows are re-derived under "1st to last day" — the Oct 27 leave now sits in October's own row, and the old Sep 26–30 prior-period days are gone with no fixture row to change

**Given** the Extra Payments PRD and specs XP-1..XP-9
**When** they say "owner" for adding or editing lines
**Then** they say "payroll admin" (anyone with `payroll.config`), and XP-5 matches S4 (Salary Runs counts the salary month's Staged lines, and lock is refused while that month has one; later months may hold Staged repeat lines from XP-9)

**Given** Epic 26 stories 26-2, 26-3, 26-5 and 26-13, and ledger line 1290
**When** they mention the cut-off or state rules
**Then** the text is amended, or the ledger line is closed with a reason

#### Story 28-2: One owner per company

As the owner of a small business, I want to be the one super admin who can never be removed, so that the company always has someone who can lock salary.

**Acceptance Criteria**

**Given** an existing company
**When** the migration runs
**Then** exactly one active admin is marked owner: the creator if they are still an active admin, otherwise the earliest active admin

**Given** someone creates a new company
**When** setup completes
**Then** its creator is the owner

**Given** any admin, the owner included
**When** they try to remove, deactivate or change the role of the owner
**Then** it is refused with "The owner can't be removed or changed. Contact Fenzit support to change the owner." and nothing changes

**Given** a signed-in user
**When** the app or console reads `/me`
**Then** it gets `isOwner` for the current company

#### Story 28-3: Run the salary month, 1st to last day

As an admin, I want to run the salary month, once it has ended, for exactly that month's days, so that I never have to think about cut-offs or calendars.

**Acceptance Criteria**

**Given** today is 3 December (company time)
**When** an admin runs November
**Then** the run covers 1–30 November for pay, LOP and attendance
**And** running December is refused with "You can run December from 1 January"

**Given** a company that has never run salary, on 3 December
**When** an admin runs salary
**Then** November becomes its first salary month and is saved. October and earlier months can never be run.

**Given** October is the salary month and is not locked
**When** an admin tries to run November
**Then** it is refused with "Lock October first"

**Given** the divisor setting
**When** an admin reads or saves it
**Then** it is one of 26 days, 30 days or actual days, the default is 26, and each save is audited with old and new values

**Given** month status for a month
**When** it is read
**Then** it returns:
- `runnableMonth`
- the reminder phase (`due`, `awaitingLock` or `overdue`)
- pending-leave and missing-check-out counts
- `divisorConvention` and `lastRunDivisor`
- `cutoffDay`, `payDate` and `effectiveFrom` as `null`

**Given** an older web console
**When** it calls `PUT /payroll/calendar` or `PUT /payroll/state-rules`
**Then** it gets a plain 410, and the GET calls return empty

**Given** a leave request or correction on a date
**When** that date's own month is locked
**Then** it is refused. Dates in unlocked months stay editable.

#### Story 28-4: Only the owner locks the salary month, after month end

As the owner, I want to be the only person who can lock salary, and only once it is safe, so that employees get final payslips that are correct.

**Acceptance Criteria**

**Given** a completed November run
**When** a non-owner admin locks November
**Then** the request gets a 403 "Only {owner name} can lock salary"

**Given** the owner
**When** they lock a month that is not the salary month, or a month that has not ended, or a month whose last run used a different divisor from the current setting
**Then** each is refused with its plain reason, and nothing locks

**Given** the owner locks November
**When** Salary Runs reloads
**Then** December is the salary month, and it can be run from 1 January

**Given** the owner locks November on 3 December
**When** an employee downloads the November payslip PDF
**Then** "Date of issue" reads 3 Dec 2026, and there is no "Payment date" or "Attendance cut-off day" row

**Given** month status
**When** it is read
**Then** it returns `canLock`, `lockBlockedReason` (plain text) and `ownerName`

#### Story 28-5: Salary console without the calendar

As an admin, I want the salary screens to show only what I need, so that running salary each month is obvious.

**Acceptance Criteria**

**Given** the Salary page
**When** it opens
**Then** there is no Salary Calendar tab, and Salary Structure starts with the "How a day's pay is worked out" card (26 days default, 30 days, actual days)

**Given** 2 December and November is not run
**When** Salary Runs opens
**Then** it shows "Run salary for November — pay employees by 7 December", the November loose ends with counts, and a Run button for November taken from the backend's `runnableMonth`. There is no month picker. Past locked months stay viewable as they are today.

**Given** November is run but not locked
**When** a non-owner opens Salary Runs
**Then** they see "{Owner name} needs to review and lock November" and "Only {owner name} can lock this month" in place of the Lock button

**Given** 9 December and November is not locked
**When** anyone opens Salary Runs
**Then** a red notice says November salary is overdue and wages must be paid by the 7th

**Given** the divisor changed after November was run
**When** the Runs card shows November
**Then** it says "Divisor changed since this month was run — run again before locking"

**Given** History
**When** old `calendar_saved` or `state_rules_updated` rows exist
**Then** they still show readable labels, and new divisor changes show old → new

#### Story 28-6: Remove the old calendar from the backend

As the team, I want the dead calendar code and tables gone once nothing uses them, so that no one builds on them again.

**Acceptance Criteria**

**Given** 28-5 is live
**When** this story ships
**Then** `payroll_calendar` and `payroll_state_rules` are dropped by a new migration, and their services, DTOs, endpoints and tests are deleted

**Given** the payslip API
**When** an older app build reads a payslip
**Then** `cutoffDay` and `payDate` are still present as `null`. Removing them is a later change, once old builds age out.

## Part B — Extra payments

### Requirements

#### Functional Requirements

- FR1: The payroll admin can add a line for exactly one employee and the current salary month (S4).
- FR2: The reason is a free label of 1–80 characters; there is no fixed category list.
- FR3: The amount is a flat rupee value, at most two decimals, never zero; positive earns, negative recovers; the sign is the only direction.
- FR4: A recovery requires a plain-words liability confirmation whenever the saved amount is negative, including after an edit.
- FR5: Treatment is offered on earnings only, as one tick box, off by default, "This is salary owed from an earlier month (PF applies)" (`wage`; unticked = `bonus`); ticked extras join PF in creation order up to the ceiling headroom, the excess still pays ; recoveries never join PF (S3).
- FR6: The payroll month is the current salary month — the oldest unlocked month, counting from the first salary month (Part A) — except the later months of a repeated line (FR32); the employee must be active with an effective structure (S4).
- FR7: Withdrawn (S1, owner 2026-12-03) — there is no work date.
- FR8: Several lines may exist per employee and month, each with its own reason and amount.
- FR9: Add-another carries employee and month, clears label and amount; the same label is refused (FR15). Date parts withdrawn (S1).
- FR10: When the month's positive extras would exceed the monthly salary, saving asks once with a plain warning (no PF, TDS or net figures). Recoveries are limited by FR17, not confirmed. (D4)
- FR11: A saved line is Staged until the month's run.
- FR12: The run applies the line and shows it on the payslip; a re-run recomputes and never pays twice.
- FR13: Staged lines can be edited (all save rules re-run) or cancelled; applied lines are immutable. A locked month never holds a staged line (S4).
- FR14: Withdrawn (S2, owner 2026-12-03) — no linked correction; a mistake is fixed by a normal new line in the current salary month, the audit trail is the link.
- FR15: A line is unique per employee, payroll month and label, case-insensitively; clash remedies are plain.
- FR16: A line whose employee is deactivated or removed after staging is skipped, reported as an orphan and left staged; the payroll admin cancels it before the month can be locked.
- FR17: No percentage cap on any deduction (D1). A recovery (create or edit) above the month's gross pay is refused at entry. The run deducts PF and TDS first, the rest in full, floors net at zero, and carries any remainder through the existing recovery ledger; no new line is created.
- FR18: A new Extra Payments tab sits after Salary Runs; the old read-only list in Salary Runs is removed.
- FR19: The tab has a month picker (default: the current salary month), lists employee/reason/amount/status, shows recovered vs carried forward and totals the shown lines; all months stay visible; Add only on the current salary month, other months read-only.
- FR20: The list filters to one employee with a chip and clear action; Add opens with that employee selected.
- FR21: The list has loading, empty, error and locked states; locked disables Add and explains.
- FR22: Salary Runs shows "{count} staged for {month}" for the salary month, linking to the list. Lock is refused while the salary month has a Staged line (added or edited after the last run, or an orphan): "{n} extra payment(s) are not in the last run — run again, or cancel any for employees who have left" (S4; extends Part A's 28-4 lock gate). No stranded state.
- FR23: Payslip shows positive lines with the payroll admin's label, negative lines under FR17, and, when part carries, states recovered vs carried forward; the employee app shows the same labels (D5).
- FR24: The employee sees the lines only after the month is locked.
- FR25: Every line joins the payroll month's financial-year TDS estimate and stays in it for the rest of that year, spread over the remaining months (D3).
- FR26: The profile Payroll tab shows an Extras card with a month picker, using the same rows, totals and state rules as the tab.
- FR27: The card links to the tab with month and employee selected.
- FR28: An invalid employee or month link shows not-found or locked and never prefills Add with an unusable employee.
- FR29: Only the payroll admin (payroll configuration permission) can add, edit or cancel; employees see only their own payslip.
- FR30: Every add, edit and cancel is audited; repeat-group cancel is audited; the run audits skips and lists them in the summary.
- FR32: Repeat every month for 2–12 months creates one independent Staged month-level line per month, all or nothing; Cancel remaining months cancels the group's Staged lines; leavers' remaining lines are flagged. (Owner, 2026-12-03, replaces 26-12.)
- FR31: Every read and write is scoped to the caller's company.

#### NonFunctional Requirements

- NFR1: Money is exact at two decimals with the standard rounding rule; today and month boundaries use the company payroll timezone.
- NFR2: A save during a run joins in full if the run has not read the month's lines, otherwise it is refused; a line never moves month.
- NFR3: A repeated submission of the same add request creates one line.
- NFR4: Errors are plain English and never expose internal identifiers, stack traces or another company's data.
- NFR5: The tab, dialog, card and Salary Runs line meet the console's responsive, keyboard and screen-reader standards, with no horizontal scroll at 360px.

#### Additional Requirements

From the addendum:
- `payroll_off_cycle_lines` gets a case-insensitive unique key `(tenant_id, membership_id, month, lower(btrim(label)))` and `repeat_group_id uuid null` (XP-9). No `work_date` (S1), no `source_line_id`/`source_kind` (S2).
- The service accepts only the current salary month (repeat groups excepted, S4), re-validates every create rule on edit, and enforces the recovery limit (D1).
- The lock gate (Part A, story 28-4) also refuses while the month has a staged line (S4).
- `GET /payroll/off-cycle-lines` gains an optional `membershipId` filter.
- The run replaces the 50% cap with a net floor for every deduction (PF and TDS first), carries any remainder through the shipped `payroll_recovery_lines` ledger, keeps applied lines in the TDS estimate all year, audits skips, and leaves orphaned lines staged for the payroll admin to cancel before lock.
- The console removes the read-only list from RunsPanel; one shared row renderer, totals function and state rule feed the tab and profile card.
- `MemberRow` gains `membershipId`; the deep link uses `employee=<userId>` and the tab resolves it.
- No schema change is needed for the label/treatment rules; categories and direction never existed in the table.

#### UX Design Requirements

None new. The feature reuses the console's existing tab, card, dialog, table and
empty/error/loading patterns, as required by NFR5.

#### FR Coverage Map

| Story | FRs |
|---|---|
| XP-1 | FR1, FR2, FR3, FR6, FR8, FR9, FR11, FR15, FR18, FR19, FR20, FR21, FR29, FR31 |
| XP-2 | Withdrawn (S1) — FR7 withdrawn; FR8, FR9 moved to XP-1 |
| XP-3 | FR3, FR4, FR5, FR10, FR17 (entry limit) |
| XP-4 | FR13, FR15, FR30 (FR14 withdrawn, S2) |
| XP-5 | FR16 (lock part), FR21, FR22 |
| XP-6 | FR5, FR12, FR16, FR17, FR23, FR24, FR25, FR30 |
| XP-7 | FR26, FR27, FR28 |
| XP-8 | NFR1–NFR5 and cross-story verification |
| XP-9 | FR6 (amended), FR32 |

### Feature acceptance criteria (specs XP-1..XP-9)

Each WEB/APP story above must meet the ACs of the specs it builds; each BE story
enforces the server side of the same ACs.

#### XP-1: Add an extra payment from the Extra Payments tab

**FRs:** FR1, FR2, FR3, FR6, FR8, FR9, FR11, FR15, FR18, FR19, FR20, FR21, FR29, FR31

As the payroll admin,
I want to add one extra payment for one employee and one month from a dedicated tab,
So that the money is recorded before the salary run instead of being added by hand.

**Acceptance Criteria:**

**Given** I am the payroll admin on Payroll
**When** I open the new Extra Payments tab
**Then** it sits after Salary Runs, defaults to the current salary month, and shows the month's lines with employee, reason, amount and status
**And** the old read-only list is no longer shown inside Salary Runs

**Given** I choose Add extra payment
**When** I pick an active employee with an effective structure, a label of 1–80 characters and a positive flat amount (the month is the current salary month, named in the dialog)
**Then** the line is saved as Staged and appears in the list and the month total
**And** a repeated submission of the same add creates one line only

**Given** the tab shows any month other than the current salary month
**When** I look for Add
**Then** it is not offered, and the screen says "Extra payments can only be added to {salary month}"

**Given** a saved line
**When** I choose Add another
**Then** the employee and month are carried over and the label and amount are cleared

**Given** a label that already exists for the same employee and month (any letter case)
**When** I save
**Then** the clash is explained and I am offered the existing line when it is still editable, or a different label when it is Applied

#### XP-2: Record the day an extra payment was earned — withdrawn

**Withdrawn (S1, owner 2026-12-03).** There is no work date. Two occurrences in a
month are two lines with different reasons, or one line naming both days; an
arrear is a normal line ("Arrear for October"). Add another moved to XP-1.

#### XP-3: Recover money from an employee

**FRs:** FR3, FR4, FR5, FR10

As the payroll admin,
I want to record a recovery with a clear liability confirmation,
So that money taken back from an employee is deliberate, visible and never hidden in a payroll total.

**Acceptance Criteria:**

**Given** a negative amount
**When** I save the line
**Then** I must confirm in plain words that the deduction is the company's responsibility
**And** the PF treatment is not offered, because a recovery never joins PF

**Given** a positive amount
**When** the form shows the treatment
**Then** it is one tick box, off by default: "This is salary owed from an earlier month (PF applies)" (S3)

**Given** a staged positive line
**When** I edit it to a negative amount
**Then** the confirmation is required again before the edit saves

**Given** the month's positive extras would exceed the employee's monthly salary
**When** I save
**Then** one plain warning reads "Extras this month (₹X) are more than {name}'s monthly salary (₹Y). Save anyway?" with Save and Go back

**Given** the employee's recoveries for the month would be more than that month's gross pay
**When** I save or edit
**Then** the save is refused with the most that can be entered and a suggestion to add the rest next month

#### XP-4: Edit or cancel a staged line

*(Renamed from "Edit, cancel or correct a line" — S2, owner 2026-12-03; the sprint key keeps the old slug.)*

**FRs:** FR13, FR15, FR30 (FR14 withdrawn, S2)

As the payroll admin,
I want to fix a staged line, and fix a paid one with a plain new line,
So that a mistake never becomes an untraceable payroll adjustment.

**Acceptance Criteria:**

**Given** a Staged line
**When** I edit its label, amount, treatment or employee
**Then** every save rule re-runs (sign and acknowledgment, uniqueness, month state, employment)

**Given** a Staged line
**When** I cancel it
**Then** it is removed from the run, the reminder count drops, and the cancel is audited

**Given** an Applied line
**When** I try to edit or cancel it
**Then** the screen refuses and says: "This was paid in {month}. To fix it, add a new line in {salary month} — for example −₹500 'Overtime paid twice in {month}'."

#### XP-5: See what is staged before the salary run and lock

**FRs:** FR16 (lock part), FR21, FR22

As the payroll admin,
I want a clear warning on Salary Runs about staged extra payments, and the lock to wait for them,
So that I never run or lock a month without the money that belongs to it.

**Acceptance Criteria:**

**Given** staged lines in the current salary month
**When** I open Salary Runs
**Then** one line reads "{count} extra payments staged for {month}" and links to the filtered list

**Given** no staged lines
**When** I open Salary Runs
**Then** the warning is absent

**Given** a line added or edited after the month's last completed run, or an orphan the run skipped
**When** the owner locks the month
**Then** the lock is refused with "{n} extra payment(s) are not in the last run — run again, or cancel any for employees who have left" (S4; extends Part A's 28-4 lock gate)
**And** after a re-run (or cancelling the orphans) the lock succeeds and no Staged line is ever left in a locked month

#### XP-6: Apply extra payments to the payslip

**FRs:** FR5, FR12, FR16, FR17, FR23, FR24, FR25, FR30

As the payroll admin,
I want the run to pay each line once, with the right PF and TDS treatment,
So that the payslip matches what I entered and the employee can see why.

**Acceptance Criteria:**

**Given** a Staged salary line
**When** the month runs
**Then** it becomes Applied, joins gross as a flat earning, and, when ticked "salary owed from an earlier month", joins the PF base in creation order up to the ceiling headroom
**And** the part above the ceiling still pays but does not join PF
**And** an unticked (bonus) line never joins PF
**And** every line joins the payroll month's financial-year TDS estimate

**Given** an Applied recovery
**When** the payslip renders
**Then** it appears among the deductions in full, with no percentage cap on it or any other deduction

**Given** the run's pay cannot cover every deduction (for example after loss of pay)
**When** the run applies them
**Then** PF and TDS deduct first, net pay is floored at zero, the remainder is carried once through the existing recovery ledger, and the payslip states how much was recovered this month and how much will be recovered next month

**Given** a bonus Applied in an earlier month of the same financial year
**When** a later month runs
**Then** the TDS estimate still includes it

**Given** an employee opening the payslip in the app
**When** it has extra payments
**Then** the labels match the web and PDF, and two recoveries in the same month both appear

**Given** a completed month
**When** I run the same month again
**Then** the month is recomputed and no line is paid twice

**Given** a line whose employee was deactivated or removed after staging
**When** the run reaches it
**Then** the line is skipped, reported as an orphan, left Staged, and the skip is audited without stopping the run

**Given** an employee opening the app
**When** the month is not locked
**Then** no extra payment is visible; after the lock, the payslip shows it

#### XP-7: See one employee's extras on their profile

**FRs:** FR26, FR27, FR28

As the payroll admin,
I want an Extras card on the employee's Payroll tab,
So that I can check one person's extra pay and jump straight to the right line.

**Acceptance Criteria:**

**Given** an employee profile
**When** I open the Payroll tab
**Then** an Extras card shows a month picker, that employee's lines with the same rows, totals and state rules as the tab, and the recovered-versus-carried note

**Given** a locked month
**When** I view the card
**Then** the card is read-only

**Given** I choose the card's link
**When** the Extra Payments tab opens
**Then** the month and employee are already selected, a filter chip is shown, and Add is prefilled with that employee

**Given** an invalid employee or month in the link
**When** the tab opens
**Then** it shows not-found or locked and never prefills Add with an unusable employee

#### XP-8: Prove the money rules

**FRs:** NFR1, NFR2, NFR3, NFR4, NFR5, plus cross-story verification

As the payroll admin,
I want the money rules tested against real month scenarios,
So that I can trust the numbers before a real payroll leaves the building.

**Acceptance Criteria:**

**Given** the fixture set
**When** the verification runs
**Then** it covers: a bonus line, two lines with different reasons in one month, a ticked (wage) line crossing the PF ceiling, a recovery of most of the gross, a recovery above the gross refused at entry, a run whose pay cannot cover the deductions carrying once through the ledger, deduction heads above 50% no longer scaled, a repeated line with Cancel remaining months, a re-run, an orphaned line blocking the lock until cancelled, a line added after the run blocking the lock until re-run, an add to a month other than the salary month refused, a timezone-boundary month, and a case-insensitive duplicate label
**And** every amount is exact to two decimals and net never falls below zero

**Given** a tab filtered to one employee
**When** its totals are compared with that employee's profile card
**Then** the totals match in staged, applied and locked states, and the unfiltered tab shows the company month total

**Given** two companies
**When** either one reads or writes a line
**Then** the other company's lines are never visible and never writable

**Given** someone without the payroll configuration permission
**When** they attempt any write
**Then** it is refused, and an employee sees only their own locked payslip

#### XP-9: Repeat an extra payment every month

**FRs:** FR6 (amended), FR32

As the payroll admin,
I want to set an amount to repeat every month for a number of months,
So that a loan EMI or an instalment bonus does not have to be typed again each month.

**Acceptance Criteria:**

**Given** the add form
**When** I tick Repeat every month and choose 2 to 12 months
**Then** saving creates one independent Staged month-level line per consecutive month with the same reason, amount and treatment, and the dialog previews the months and total first

**Given** any of those months already has the same reason, or would take a recovery above that month's gross
**When** I save
**Then** nothing is saved and the message names the month

**Given** a group with some lines Applied
**When** I choose Cancel remaining months
**Then** every still-Staged line of the group is cancelled in one audited action and the Applied lines stay

**Given** the employee leaves part-way through
**When** I open the Extra Payments tab
**Then** the remaining lines are flagged for cancelling and the run skips them as orphans
