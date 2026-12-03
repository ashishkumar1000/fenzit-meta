---
title: "Extra Payments — pay or recover money outside the salary structure"
status: final
created: 2026-12-03
updated: 2026-12-03
---

# Extra Payments

## 1. Problem

Every business that runs payroll eventually owes an employee money that is not
part of the monthly salary structure — or needs money back. The product can
already hold such a line, but the console has no screen to add one: it lists
existing entries only, and that list sits inside the Salary Runs tab.

The product serves very different businesses — schools, colleges, factories,
survey companies and field-management companies. So one small model has to fit
every kind of business, with each company naming things in its own words,
rather than a different form per industry. All current database tenants are test
tenants; a few have provident fund (PF) obligations, so the PF path is real even
though usage evidence is not.

## 2. Users

- **The owner** — the company admin who runs payroll. One operator; no payroll
  department assumed.
- **The employee** — sees the line on the payslip after the month is locked.

## 3. Goals

- **G1** — The owner records one extra payment or recovery for one employee and
  one month in under a minute, and can add several dated entries in a row
  without re-entering the employee and month.
- **G2** — The money lands correctly on the payslip, with the PF and tax
  treatment the owner chose — and understands.
- **G3** — The owner never runs a month without noticing staged extra payments,
  including a line left stranded in a locked month.
- **G4** — One model fits every kind of business; each company names its own
  reasons, and the product carries no industry list.

## 4. Non-goals for this version

- Quantity × rate: an amount multiplied by hours, days, jobs, surveys or
  lectures. A flat amount per date is in scope; a rate per unit is not.
- Recurring lines over several months, bulk entry, CSV import.
- Bill attachments or approval workflows.
- Salary advances and EMI schedules.
- Non-taxable reimbursements, Employee State Insurance (ESI), professional tax
  (PT), labour welfare fund (LWF).
- The statutory-bonus calculator and statutory returns.
- Automatic overtime from attendance.
- Employee-initiated claims.
- Paying a person after their membership is deactivated: the final month is
  settled before deactivation. A line whose employee leaves after staging is
  reported as an orphan for the owner to cancel, never paid automatically.
- Same-month reversal of an applied line; re-targeting a line to another month;
  a work date outside the payroll month's financial year.

## 5. The model

One **extra payment line** is:

> one employee + one payroll month + an optional work date + one reason label +
> one signed amount + one PF treatment + one status.

| Part | Meaning |
|---|---|
| Employee | Exactly one person from the company's team. |
| Payroll month | The month the money is paid with, written `YYYY-MM`. |
| Work date | Optional. The day the extra work or the event happened. Empty means a month-level line. |
| Reason label | Free text, in the company's own words. |
| Amount | A flat rupee amount. Positive pays the employee; negative recovers from them. The sign is the only direction. |
| PF treatment | For an earning only: **Part of salary** (joins PF wages) or **Bonus, outside salary** (does not). A recovery never joins PF. |
| Status | **Staged** until the month's salary runs; then **Applied**. |

Two shapes are valid and equal:

- **Dated, per occurrence** — ₹10,000 for 10 November, ₹10,000 for 15 November.
- **Month-end lump** — ₹20,000 for November, no date.

A school writes "Invigilation duty — 12 periods". A factory writes "Diwali
bonus". A survey company writes "Extra field days". The product stores the same
fields for all of them.

## 6. Functional requirements

### 6.1 Recording a line

- **FR-1** The owner can add a line for exactly one employee and one payroll
  month, with an optional work date.
- **FR-2** The reason is a free label of 1–80 characters. The product keeps no
  fixed category list, so every company uses its own words.
- **FR-3** The amount is a flat rupee value with at most two decimals and is
  never zero. A positive amount is an earning; a negative amount is a recovery.
  The sign is the only direction; the form never asks for one separately.
- **FR-4** Before a recovery can be saved, the owner must confirm in plain words
  that the deduction is the company's responsibility. The confirmation applies
  whenever the saved amount is negative, including after an edit.
- **FR-5** The treatment is offered on an earning only — **Part of salary**
  (joins PF wages) or **Bonus, outside salary** (does not) — with one line of
  plain explanation under it. A recovery never changes PF wages. When salary
  extras exceed the PF ceiling headroom, they join in work-date order (then
  creation order) until the headroom is used; the rest still pays but does not
  join PF.
- **FR-6** The payroll month must be unlocked, not in the future, and not before
  the company's first payroll month. The employee must be active and have an
  effective salary structure for that month.
- **FR-7** When a work date is given, it must be a real calendar date, on or
  before today in the company's payroll timezone, within the employee's
  employment, and inside the payroll month's financial year. A date earlier than
  the payroll month is allowed and is labelled as an arrear.
- **FR-8** One employee and payroll month can carry several dated lines; each
  date is its own line with its own amount. Nothing is summed silently.
- **FR-9** After saving, the owner can add another line in one step with the
  employee and payroll month carried over and the label and amount cleared. A
  second line with the same date and label is refused as in FR-15. The same
  label on a different date asks one confirmation that shows both amounts and
  the month total.
- **FR-10** When the month's positive extras would exceed the employee's monthly
  gross, or one recovery would, saving asks once and shows the resulting gross,
  PF, TDS and net, plus any amount that will carry forward. There is no hard cap.

### 6.2 Lifecycle

- **FR-11** A saved line is **Staged** — it waits for its month's salary run.
- **FR-12** When the month runs, the line becomes **Applied** and appears on the
  employee's payslip. A re-run of the month recomputes from all its lines and
  never pays a line twice.
- **FR-13** The owner can edit or cancel a **Staged** line. An edit is validated
  by every rule that governs a save. Cancelling is allowed even when its month is
  locked, because the line was never paid. An **Applied** line cannot be edited
  or cancelled.
- **FR-14** From an **Applied** line, the owner can choose **Correct this line**.
  The dialog opens with the same employee, the opposite sign, the label
  "Correction: {original label} ({work date})", and the earliest unlocked month
  at or after the original's month, and names that month before saving. A
  correction of a recovery is always **Bonus, outside salary**; the treatment is
  not offered. A line can be corrected once.
- **FR-15** A line is unique per employee, payroll month, work date and label,
  compared case-insensitively after trimming. A month-level line (no work date)
  is unique per employee, month and label. When the clashing line is still
  editable, the form offers to open it; when it is Applied, the form offers a
  distinguishing label instead.
- **FR-16** If the employee is deactivated or removed after a line is staged, the
  run skips the line, reports it as an orphan, and leaves it staged. The owner
  can cancel it; it is never paid automatically.
- **FR-17** A recovery is capped at 50% of the month's gross earnings, and net
  pay never falls below zero. Any part that cannot be deducted becomes a
  system-created recovery line in the next unlocked month, linked to the
  original and marked **Carried forward**. It is outside the duplicate check and
  is visible wherever the original is shown.

### 6.3 The Extra Payments tab

- **FR-18** A new **Extra Payments** tab sits immediately after **Salary Runs**
  in the Payroll page. The read-only list currently inside Salary Runs is
  removed; this tab is the only list, and Salary Runs carries the reminder.
- **FR-19** The tab has its own month picker, defaulting to the newest payroll
  run's month, or the current month when the company has never run payroll. It
  lists that month's lines with employee, work date (blank for a month-level
  line), reason, amount and status, and shows what was recovered versus carried
  forward. Totals reflect the lines currently shown, including under a filter. A
  line dated before its payroll month carries an **Arrear** marker. Every
  month's lines stay visible when that month is selected; there is no rolling
  window.
- **FR-20** The list can be filtered to one employee, with a chip and a clear
  action. Add opens with that employee already selected.
- **FR-21** The list shows loading, empty, error and locked-month states. When
  the month is locked, Add is disabled and the screen says why; a staged line
  left behind can still be cancelled.
- **FR-22** The Salary Runs tab carries one line — "{count} extra payments
  staged for {month}" — with a link to the tab. It appears when the coming run's
  month has staged lines, or when an older locked month holds a stranded staged
  line; in that case a second line reads "{n} stranded in locked months" and
  links to the list where they can be cancelled.

### 6.4 Payslip and employee view

- **FR-23** Each positive line appears in the payslip's earnings break-up with
  the owner's label and, when present, its work date. An arrear reads
  "{label} (arrear, {date})". Each negative line appears among the deductions
  under the cap in FR-17, and the payslip states in plain words how much was
  recovered this month and how much will be recovered next month.
- **FR-24** The employee sees the lines only after the month is locked, matching
  the existing payslip rule; nothing is shown before the run.
- **FR-25** Every line joins the payroll month's financial-year TDS estimate. A
  work date outside that year is refused at entry, because this version cannot
  correct an earlier year's TDS.

### 6.5 The Extras card on the employee profile

- **FR-26** The employee profile's **Payroll** tab shows an **Extras** card with
  a month picker. It lists that employee's lines for the month using the same
  row fields, totals and state rules as the tab, including the cancel action for
  a stranded staged line.
- **FR-27** The card links to the Extra Payments tab with that month and
  employee already selected, so the owner can edit there.
- **FR-28** If the linked employee or month is invalid, the tab shows a
  not-found or locked state and drops the prefill; Add is never prefilled with
  an unusable employee.

### 6.6 Permissions and audit

- **FR-29** Only the owner — anyone with the payroll configuration permission —
  can add, edit, cancel or correct a line. Employees see only their own payslip.
- **FR-30** Every add, edit, cancel and correction writes an audit entry with
  actor, employee, payroll month, work date, label, amount and treatment. The
  run writes an audit entry for every line it skips and every amount it carries
  forward, and the run summary lists both.
- **FR-31** Every read and write is scoped to the caller's company; a line
  belonging to another company is never readable or writable.

## 7. Non-functional requirements

- **NFR-1** Money is exact: every amount is stored and shown to two decimals
  with the product's standard rounding rule, and rounding never adds or loses a
  paisa. "Today" and month boundaries use the company's payroll timezone.
- **NFR-2** If the owner saves or edits a line while that month's salary run is
  in progress, the line joins the run in full if the run has not yet read its
  month's lines; otherwise the save is refused with "Payroll is running, try
  again in a moment". A line never moves to another month.
- **NFR-3** A repeated submission of the same add request creates one line only.
- **NFR-4** Errors are plain English and never expose internal identifiers,
  stack traces or another company's data.
- **NFR-5** The tab, its Add dialog, the profile card and the Salary Runs line
  follow the console's existing responsive, keyboard and screen-reader
  standards, with no horizontal scroll at 360px.

## 8. Success measures

- Ten dated lines are recorded in ten interactions, without re-entering the
  employee or the month.
- Every owner-entered staged line is applied exactly once, to its own employee
  and payroll month; the only line that may reach a later month is the
  system-created **Carried forward** recovery, and it is always linked.
- No payslip shows an extra payment that the owner did not stage.
- With the tab filtered to the same employee as the card, the two totals match
  in staged, applied and locked states; unfiltered, the tab shows the month's
  company total.
- Counter-metric: the share of applied lines that later need a correction. A
  high share means the form or its copy is failing.
