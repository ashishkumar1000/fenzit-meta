---
stepsCompleted: ["step-01", "step-02", "step-03", "step-04"]
inputDocuments:
  - artifacts/planning-artifacts/prds/prd-Fenzit-2026-12-03/prd.md
  - artifacts/planning-artifacts/prds/prd-Fenzit-2026-12-03/addendum.md
  - artifacts/planning-artifacts/prds/prd-Fenzit-2026-12-03/review-extra-payments-prd.md
---

# Fenzit — Epic Breakdown: Extra Payments

## Overview

This document decomposes the final Extra Payments PRD into one implementable
epic. No separate architecture document exists for this feature; the PRD's
addendum carries the technical decisions and is treated as the architecture
input. The web-profile UX spine (`ux-fenzit-2026-12-02-web-profile`) covers the
profile page shell; the Extras card follows the console's existing cards, so no
new UX contract is required.

## Requirements Inventory

### Functional Requirements

- FR1: The owner can add a line for exactly one employee and one payroll month, with an optional work date.
- FR2: The reason is a free label of 1–80 characters; there is no fixed category list.
- FR3: The amount is a flat rupee value, at most two decimals, never zero; positive earns, negative recovers; the sign is the only direction.
- FR4: A recovery requires a plain-words liability confirmation whenever the saved amount is negative, including after an edit.
- FR5: Treatment is offered on earnings only (Part of salary / Bonus, outside salary); recoveries never join PF; salary extras join PF in work-date order up to the ceiling headroom, the excess still pays.
- FR6: The payroll month must be unlocked, not future, not before the first payroll month; the employee must be active with an effective structure.
- FR7: A work date is a real date, not after today in the company timezone, inside employment, and inside the payroll month's financial year; an earlier date is an arrear.
- FR8: Several dated lines may exist per employee and month; each date is its own line.
- FR9: Add-another carries employee and month, clears label and amount; same date + label is refused; same label on another date asks confirmation.
- FR10: When the month's positive extras would exceed the monthly gross, or one recovery would, saving asks once and shows gross, PF, TDS, net and carry-forward.
- FR11: A saved line is Staged until the month's run.
- FR12: The run applies the line and shows it on the payslip; a re-run recomputes and never pays twice.
- FR13: Staged lines can be edited (all save rules re-run) or cancelled; cancel works in a locked month; applied lines are immutable.
- FR14: An applied line can be corrected by a linked opposite-sign line, once, in the earliest unlocked month at or after the original; a recovery correction is forced to Bonus.
- FR15: A line is unique per employee, payroll month, work date and label, case-insensitively; a month-level line is unique per employee, month and label; clash remedies are plain.
- FR16: A line whose employee is deactivated or removed after staging is skipped, reported as an orphan and left staged for the owner to cancel.
- FR17: Recovery deduction is capped at 50% of the month's gross; net is floored at zero; the remainder becomes a linked Carried forward line next month, outside the duplicate check.
- FR18: A new Extra Payments tab sits after Salary Runs; the old read-only list in Salary Runs is removed.
- FR19: The tab has a month picker (newest run month, else current), lists date/reason/amount/status, shows recovered vs carried forward, totals the shown lines and marks arrears; all months stay visible.
- FR20: The list filters to one employee with a chip and clear action; Add opens with that employee selected.
- FR21: The list has loading, empty, error and locked states; locked disables Add and explains, but a stranded staged line can still be cancelled.
- FR22: Salary Runs shows "{count} staged for {month}" and, when needed, "{n} stranded in locked months", each linking to the list.
- FR23: Payslip shows positive lines with label and date, arrears labelled, negative lines under the cap, and states recovered vs carried forward.
- FR24: The employee sees the lines only after the month is locked.
- FR25: Every line joins the payroll month's financial-year TDS estimate; a work date outside that year is refused.
- FR26: The profile Payroll tab shows an Extras card with a month picker, using the same rows, totals and state rules as the tab, including cancel for a stranded staged line.
- FR27: The card links to the tab with month and employee selected.
- FR28: An invalid employee or month link shows not-found or locked and never prefills Add with an unusable employee.
- FR29: Only the owner (payroll configuration permission) can add, edit, cancel or correct; employees see only their own payslip.
- FR30: Every add, edit, cancel and correction is audited; the run audits skips and carry-forwards and lists them in the summary.
- FR31: Every read and write is scoped to the caller's company.

### NonFunctional Requirements

- NFR1: Money is exact at two decimals with the standard rounding rule; today and month boundaries use the company payroll timezone.
- NFR2: A save during a run joins in full if the run has not read the month's lines, otherwise it is refused; a line never moves month.
- NFR3: A repeated submission of the same add request creates one line.
- NFR4: Errors are plain English and never expose internal identifiers, stack traces or another company's data.
- NFR5: The tab, dialog, card and Salary Runs line meet the console's responsive, keyboard and screen-reader standards, with no horizontal scroll at 360px.

### Additional Requirements

From the addendum:
- `payroll_off_cycle_lines` gains `work_date date null`, `source_line_id uuid null`, `source_kind text null` (`correction` | `carry_forward`), with the null-safe unique key and the one-source-per-kind index.
- The service accepts `workDate`, re-validates every create rule on edit, refuses cross-FY dates, and enforces the recovery/correction/carry-forward rules.
- `GET /payroll/off-cycle-lines` gains an optional `membershipId` filter.
- The run inserts the carry-forward row inside its write transaction, audits skips/carry-forwards, and keeps orphaned staged lines visible.
- The console removes the read-only list from RunsPanel; one shared row renderer, totals function and state rule feed the tab and profile card.
- `MemberRow` gains `membershipId`; the deep link uses `employee=<userId>` and the tab resolves it.
- No schema change is needed for the label/treatment rules; categories and direction never existed in the table.

### UX Design Requirements

None new. The feature reuses the console's existing tab, card, dialog, table and
empty/error/loading patterns, as required by NFR5.

### FR Coverage Map

| Story | FRs |
|---|---|
| 28.1 | FR1, FR2, FR3, FR6, FR11, FR15, FR18, FR19, FR20, FR21, FR29, FR31 |
| 28.2 | FR7, FR8, FR9, FR15, FR19 |
| 28.3 | FR3, FR4, FR5, FR10 |
| 28.4 | FR13, FR14, FR15, FR30 |
| 28.5 | FR21, FR22 |
| 28.6 | FR5, FR12, FR16, FR17, FR23, FR24, FR25, FR30 |
| 28.7 | FR26, FR27, FR28 |
| 28.8 | NFR1–NFR5 and cross-story verification |

## Epic List

### Epic 28: Extra Payments

The owner can record, correct and audit one-off pay or recovery for one
employee and one month — dated or as a month-end lump — from a dedicated tab,
with a reminder on Salary Runs and an Extras card on the employee profile, and
the money lands correctly through PF, TDS, the 50% cap and the payslip.

**FRs covered:** FR1–FR31, NFR1–NFR5.

## Epic 28: Extra Payments

**Goal:** The owner replaces month-end guesswork with an accurate per-person,
per-month record of extra pay and recovery. Every line is visible before the
run, lands on the right payslip with the right PF and TDS treatment, can be
fixed through an audited path, and never leaves the company short or an
employee unpaid.

### Story 28.1: Add an extra payment from the Extra Payments tab

**FRs:** FR1, FR2, FR3, FR6, FR11, FR15, FR18, FR19, FR20, FR21, FR29, FR31

As the owner,
I want to add one extra payment for one employee and one month from a dedicated tab,
So that the money is recorded before the salary run instead of being added by hand.

**Acceptance Criteria:**

**Given** I am the owner on Payroll
**When** I open the new Extra Payments tab
**Then** it sits after Salary Runs, defaults to the newest run's month, and shows the month's lines with employee, reason, amount and status
**And** the old read-only list is no longer shown inside Salary Runs

**Given** I choose Add extra payment
**When** I pick an active employee with an effective structure, an unlocked month, a label of 1–80 characters, a positive flat amount and a treatment
**Then** the line is saved as Staged and appears in the list and the month total
**And** a repeated submission of the same add creates one line only

**Given** a month that is locked, in the future, or before the first payroll month
**When** I try to add a line for it
**Then** saving is refused and the screen says why in plain words

**Given** a label that already exists for the same employee, month and date
**When** I save
**Then** the clash is explained and I am offered the existing line when it is still editable

### Story 28.2: Record the day an extra payment was earned

**FRs:** FR7, FR8, FR9, FR15, FR19

As the owner,
I want to date each extra payment to the day the work happened,
So that two occurrences in one month are recorded separately instead of being guessed at month end.

**Acceptance Criteria:**

**Given** an employee who worked extra on the 10th and again on the 15th
**When** I add ₹10,000 dated 10 November and ₹10,000 dated 15 November
**Then** two Staged lines exist and the month total is ₹20,000

**Given** a saved line
**When** I choose Add another
**Then** the employee and month are carried over, the label and amount are cleared, and the date starts empty

**Given** a work date after today in the company timezone, before joining, after exit, or outside the payroll month's financial year
**When** I save
**Then** the line is refused with a plain reason

**Given** a work date earlier than the payroll month
**When** the line is listed
**Then** it carries an Arrear marker and the payslip will label it as an arrear

**Given** a month-level line with a label
**When** I add the same label on a different date
**Then** I am asked once, with both amounts and the month total shown

### Story 28.3: Recover money from an employee

**FRs:** FR3, FR4, FR5, FR10

As the owner,
I want to record a recovery with a clear liability confirmation,
So that money taken back from an employee is deliberate, visible and never hidden in a payroll total.

**Acceptance Criteria:**

**Given** a negative amount
**When** I save the line
**Then** I must confirm in plain words that the deduction is the company's responsibility
**And** the PF treatment is not offered, because a recovery never joins PF

**Given** a staged positive line
**When** I edit it to a negative amount
**Then** the confirmation is required again before the edit saves

**Given** the month's positive extras would exceed the employee's monthly gross, or one recovery would
**When** I save
**Then** one confirmation shows the resulting gross, PF, TDS, net and any amount that will carry forward

### Story 28.4: Edit, cancel or correct a line

**FRs:** FR13, FR14, FR15, FR30

As the owner,
I want a safe way to fix a line at every stage,
So that a mistake never becomes an untraceable payroll adjustment.

**Acceptance Criteria:**

**Given** a Staged line
**When** I edit its label, amount, date or employee
**Then** every save rule re-runs (sign and acknowledgment, date, uniqueness, month state, employment)

**Given** a Staged line, including one in a month that is now locked
**When** I cancel it
**Then** it is removed from the run, the reminder count drops, and the cancel is audited

**Given** an Applied line
**When** I try to edit or cancel it
**Then** the screen refuses and offers Correct this line

**Given** I choose Correct this line
**When** the dialog opens
**Then** it carries the same employee, the opposite sign, the label "Correction: {original} ({date})", and names the earliest unlocked month at or after the original
**And** a correction of a recovery is forced to Bonus with no treatment choice
**And** the same line cannot be corrected twice

### Story 28.5: See what is staged before the salary run

**FRs:** FR21, FR22

As the owner,
I want a clear warning on Salary Runs about staged and stranded extra payments,
So that I never run a month without noticing money that belongs to it.

**Acceptance Criteria:**

**Given** staged lines in the coming run's month
**When** I open Salary Runs
**Then** one line reads "{count} extra payments staged for {month}" and links to the filtered list

**Given** a staged line stranded in an older locked month
**When** I open Salary Runs
**Then** a second line reads "{n} stranded in locked months", links to the list, and the line can be cancelled there

**Given** no staged lines and no stranded lines
**When** I open Salary Runs
**Then** the warning is absent

**Given** the count
**When** I compare it with the tab
**Then** it counts only the exact month the next run processes, plus the separate stranded count

### Story 28.6: Apply extra payments to the payslip

**FRs:** FR5, FR12, FR16, FR17, FR23, FR24, FR25, FR30

As the owner,
I want the run to pay each line once, with the right PF and TDS treatment,
So that the payslip matches what I entered and the employee can see why.

**Acceptance Criteria:**

**Given** a Staged salary line
**When** the month runs
**Then** it becomes Applied, joins gross as a flat earning, and joins the PF base in work-date order up to the ceiling headroom
**And** the part above the ceiling still pays but does not join PF
**And** a Bonus line never joins PF
**And** every line joins the payroll month's financial-year TDS estimate

**Given** an Applied recovery
**When** the payslip renders
**Then** it appears among the deductions under the 50% cap and states how much was recovered this month and how much will be recovered next month

**Given** a recovery larger than 50% of the month's gross
**When** the run applies it
**Then** net pay is floored at zero and the remainder becomes a linked Carried forward line in the next unlocked month

**Given** an arrear line
**When** the payslip renders
**Then** it reads "{label} (arrear, {date})" without replacing the owner's label

**Given** a completed month
**When** I run the same month again
**Then** the month is recomputed and no line is paid twice

**Given** a line whose employee was deactivated or removed after staging
**When** the run reaches it
**Then** the line is skipped, reported as an orphan, left Staged, and the skip is audited without stopping the run

**Given** an employee opening the app
**When** the month is not locked
**Then** no extra payment is visible; after the lock, the payslip shows it

### Story 28.7: See one employee's extras on their profile

**FRs:** FR26, FR27, FR28

As the owner,
I want an Extras card on the employee's Payroll tab,
So that I can check one person's extra pay and jump straight to the right line.

**Acceptance Criteria:**

**Given** an employee profile
**When** I open the Payroll tab
**Then** an Extras card shows a month picker, that employee's lines with the same rows, totals and state rules as the tab, and the recovered-versus-carried note

**Given** a staged line in a locked month
**When** I view the card
**Then** the card is read-only except the same cancel action the tab offers

**Given** I choose the card's link
**When** the Extra Payments tab opens
**Then** the month and employee are already selected, a filter chip is shown, and Add is prefilled with that employee

**Given** an invalid employee or month in the link
**When** the tab opens
**Then** it shows not-found or locked and never prefills Add with an unusable employee

### Story 28.8: Prove the money rules

**FRs:** NFR1, NFR2, NFR3, NFR4, NFR5, plus cross-story verification

As the owner,
I want the money rules tested against real month scenarios,
So that I can trust the numbers before a real payroll leaves the building.

**Acceptance Criteria:**

**Given** the fixture set
**When** the verification runs
**Then** it covers: a month-level bonus, two dated lines, a wage line crossing the PF ceiling, a recovery under and over the 50% cap, a carry-forward into the next month, a re-run, an orphaned line, a cross-FY date refusal, a timezone-boundary date, and a case-insensitive duplicate label
**And** every amount is exact to two decimals and net never falls below zero

**Given** a tab filtered to one employee
**When** its totals are compared with that employee's profile card
**Then** the totals match in staged, applied and locked states, and the unfiltered tab shows the company month total

**Given** two companies
**When** either one reads or writes a line
**Then** the other company's lines are never visible and never writable

**Given** a non-owner
**When** they attempt any write
**Then** it is refused, and an employee sees only their own locked payslip
