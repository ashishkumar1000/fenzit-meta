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

- **The payroll admin** — any company admin who runs payroll (the payroll
  configuration permission, `payroll.config`). One operator; no payroll department
  assumed. The company **owner** is the one super admin who alone locks a month
  (Epic 28 Part A, SR4–SR5); the owner is also a payroll admin.
- **The employee** — sees the line on the payslip after the month is locked.

## 3. Goals

- **G1** — The payroll admin records one extra payment or recovery for one employee and
  one month in under a minute, and can add several entries in a row
  without re-entering the employee and month.
- **G2** — The money lands correctly on the payslip, with the PF and tax
  treatment the payroll admin chose — and understands.
- **G3** — The payroll admin never runs, and the owner never locks, a month without noticing staged extra
  payments; a month cannot be locked while it still has a Staged line (S4).
- **G4** — One model fits every kind of business; each company names its own
  reasons, and the product carries no industry list.

## 4. Non-goals for this version

- Quantity × rate: an amount multiplied by hours, days, jobs, surveys or
  lectures. A flat amount per line is in scope; a rate per unit is not.
- Bulk entry, CSV import. (Recurring lines moved into scope as FR-32 by the owner
  on 2026-12-03.)
- Bill attachments or approval workflows.
- EMI plans with interest or a running loan balance. A plain repeated monthly
  amount is covered by FR-32.
- Non-taxable reimbursements, Employee State Insurance (ESI), professional tax
  (PT), labour welfare fund (LWF).
- The statutory-bonus calculator and statutory returns.
- Automatic overtime from attendance.
- Employee-initiated claims.
- Paying a person after their membership is deactivated: the final month is
  settled before deactivation. A line whose employee leaves after staging is
  reported as an orphan for the payroll admin to cancel, never paid automatically.
- A work date on a line (S1); a linked correction of an applied line — a mistake
  is fixed by a normal new line in the current salary month (S2); re-targeting a
  line to another month; adding a line to any month other than the current
  salary month, except the later months of a repeated line (S4).

## 5. The model

One **extra payment line** is:

> one employee + one payroll month + one reason label + one signed amount +
> one PF treatment + one status.

| Part | Meaning |
|---|---|
| Employee | Exactly one person from the company's team. |
| Payroll month | The month the money is paid with, written `YYYY-MM`. Always the current salary month (Part A (simple payroll)), except the later months of a repeated line. |
| Reason label | Free text, in the company's own words. |
| Amount | A flat rupee amount. Positive pays the employee; negative recovers from them. The sign is the only direction. |
| PF treatment | For an earning only: one tick box, off by default — "This is salary owed from an earlier month (PF applies)". Ticked is the `wage` tag (joins PF wages); unticked is the `bonus` tag (does not). A recovery never joins PF. |
| Status | **Staged** until the month's salary runs; then **Applied**. |

There is no work date (S1). Two occurrences in one month are either two lines
with different reasons ("Overtime 10 Nov", "Overtime 15 Nov") or one line
("Overtime 10 and 15 Nov"). Money owed from an earlier month is a normal line
with a reason such as "Arrear for October".

A school writes "Invigilation duty — 12 periods". A factory writes "Diwali
bonus". A survey company writes "Extra field days". The product stores the same
fields for all of them.

## 6. Functional requirements

### 6.1 Recording a line

- **FR-1** The payroll admin can add a line for exactly one employee and the current
  salary month (S4).
- **FR-2** The reason is a free label of 1–80 characters. The product keeps no
  fixed category list, so every company uses its own words.
- **FR-3** The amount is a flat rupee value with at most two decimals and is
  never zero. A positive amount is an earning; a negative amount is a recovery.
  The sign is the only direction; the form never asks for one separately.
- **FR-4** Before a recovery can be saved, the payroll admin must confirm in plain words
  that the deduction is the company's responsibility. The confirmation applies
  whenever the saved amount is negative, including after an edit.
- **FR-5** The treatment is offered on an earning only, as one tick box, off by
  default: "This is salary owed from an earlier month (PF applies)". Ticked joins
  PF wages (`wage`); unticked does not (`bonus`). A recovery never changes PF
  wages and the tick box is not offered. When ticked extras exceed the PF ceiling
  headroom, they join in creation order until the headroom is used; the rest
  still pays but does not join PF. (S3, owner 2026-12-03)
- **FR-6** The payroll month is the current salary month — the oldest unlocked
  month, counting from the first salary month (Part A (simple payroll)) — except the later months of a repeated line (FR-32). The
  employee must be active and have an effective salary structure for that month.
- **FR-7** *Withdrawn (S1, owner 2026-12-03).* There is no work date.
- **FR-8** One employee and payroll month can carry several lines, each with its
  own reason and amount. Nothing is summed silently.
- **FR-9** After saving, the payroll admin can add another line in one step with the
  employee and payroll month carried over and the label and amount cleared. A
  second line with the same label is refused as in FR-15. (Date parts withdrawn,
  S1.)
- **FR-10** When the month's positive extras would exceed the employee's monthly
  salary, saving asks once in plain words: "Extras this month (₹X) are more than
  {name}'s monthly salary (₹Y). Save anyway?" with Save and Go back. No PF, TDS or
  net figures are shown. A recovery is not confirmed but limited, by FR-17.

### 6.2 Lifecycle

- **FR-11** A saved line is **Staged** — it waits for its month's salary run.
- **FR-12** When the month runs, the line becomes **Applied** and appears on the
  employee's payslip. A re-run of the month recomputes from all its lines and
  never pays a line twice.
- **FR-13** The payroll admin can edit or cancel a **Staged** line. An edit is validated
  by every rule that governs a save. An **Applied** line cannot be edited or
  cancelled. A locked month never holds a Staged line (S4), so there is no
  cancel in a locked month.
- **FR-14** *Withdrawn (S2, owner 2026-12-03).* There is no linked correction. A
  mistake on an Applied line is fixed by adding a normal line — positive or
  negative — in the current salary month with a plain reason (for example
  "Overtime paid twice in October"); the audit trail is the link.
- **FR-15** A line is unique per employee, payroll month and label, compared
  case-insensitively after trimming. When the clashing line is still editable,
  the form offers to open it; when it is Applied, the form offers a
  distinguishing label instead.
- **FR-16** If the employee is deactivated or removed after a line is staged, the
  run skips the line, reports it as an orphan, and leaves it staged. The payroll admin
  cancels it before the month can be locked (S4); it is never paid automatically.
- **FR-17** There is no percentage cap on any deduction; the payroll admin may recover
  any amount. At entry, a recovery (or an edit) is refused when
  the employee's recoveries for that month would be more than that month's gross
  pay (salary structure plus the month's positive extras); the message names the
  most that can be entered and suggests adding the rest next month. At the
  run, PF and TDS deduct in full first, the rest deduct in full, and net pay
  never falls below zero. Any part the run cannot deduct is carried by the
  existing recovery ledger and collected once by the next run; no new line is
  created. A leaver's final run carries nothing.
- **FR-32** The payroll admin can tick **Repeat every month** and choose 2 to 12 months.
  Saving creates that many separate, month-level Staged lines, one per
  consecutive month, with the same label, amount and treatment; every month is
  checked by every save rule, and if any month fails nothing is saved. Each line
  then behaves as a normal line. **Cancel remaining months** cancels every
  still-Staged line of the group in one action; Applied lines stay. When the
  employee leaves, the remaining lines are flagged on the tab for cancelling.

### 6.3 The Extra Payments tab

- **FR-18** A new **Extra Payments** tab sits immediately after **Salary Runs**
  in the Payroll page. The read-only list currently inside Salary Runs is
  removed; this tab is the only list, and Salary Runs carries the reminder.
- **FR-19** The tab has its own month picker, defaulting to the current salary
  month. It lists that month's lines with employee, reason, amount and status,
  and shows what was recovered versus carried forward. Totals reflect the lines
  currently shown, including under a filter. Every month's lines stay visible
  when that month is selected; there is no rolling window. Add is offered only
  on the current salary month; any other month is read-only and says "Extra
  payments can only be added to {salary month}".
- **FR-20** The list can be filtered to one employee, with a chip and a clear
  action. Add opens with that employee already selected.
- **FR-21** The list shows loading, empty, error and locked-month states. When
  the month is locked, Add is disabled and the screen says why.
- **FR-22** The Salary Runs tab carries one line — "{count} extra payments
  staged for {month}" — with a link to the tab, when the salary month has staged
  lines. Lock is refused while the salary month still has a Staged line — added
  or edited after the last run, or an orphan (FR-16): "{n} extra payment(s) are
  not in the last run — run again, or cancel any for employees who have left"
  (S4; extends Part A (simple payroll)'s lock gate, story 28-4). There is no stranded state.

### 6.4 Payslip and employee view

- **FR-23** Each positive line appears in the payslip's earnings break-up with
  the payroll admin's label. Each negative line appears among the deductions
  under the rules in FR-17, and when part of it carries, the payslip states in
  plain words how much was recovered this month and how much will be recovered
  next month. The employee app shows the same labels as the web and PDF.
- **FR-24** The employee sees the lines only after the month is locked, matching
  the existing payslip rule; nothing is shown before the run.
- **FR-25** Every line joins the payroll month's financial-year TDS estimate and
  stays in it for every later month of that year; the extra tax is spread over
  the remaining months of the year.

### 6.5 The Extras card on the employee profile

- **FR-26** The employee profile's **Payroll** tab shows an **Extras** card with
  a month picker. It lists that employee's lines for the month using the same
  row fields, totals and state rules as the tab.
- **FR-27** The card links to the Extra Payments tab with that month and
  employee already selected, so the payroll admin can edit there.
- **FR-28** If the linked employee or month is invalid, the tab shows a
  not-found or locked state and drops the prefill; Add is never prefilled with
  an unusable employee.

### 6.6 Permissions and audit

- **FR-29** Only the payroll admin — anyone with the payroll configuration
  permission — can add, edit or cancel a line. Employees see only their own
  payslip.
- **FR-30** Every add, edit and cancel writes an audit entry with actor,
  employee, payroll month, label, amount and treatment. The
  run writes an audit entry for every line it skips and every amount it carries
  forward, and the run summary lists both.
- **FR-31** Every read and write is scoped to the caller's company; a line
  belonging to another company is never readable or writable.

## 7. Non-functional requirements

- **NFR-1** Money is exact: every amount is stored and shown to two decimals
  with the product's standard rounding rule, and rounding never adds or loses a
  paisa. "Today" and month boundaries use the company's payroll timezone.
- **NFR-2** If the payroll admin saves or edits a line while that month's salary run is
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

- Ten lines are recorded in ten interactions, without re-entering the employee
  or the month.
- Every staged line a payroll admin entered is applied exactly once, to its own employee
  and payroll month; the only money that may reach a later month is a recovery
  remainder the run could not deduct, carried by the recovery ledger and collected
  once.
- No payslip shows an extra payment that a payroll admin did not stage.
- With the tab filtered to the same employee as the card, the two totals match
  in staged, applied and locked states; unfiltered, the tab shows the month's
  company total.
- Counter-metric: the share of applied lines that later need a fixing line. A
  high share means the form or its copy is failing.

## Owner decisions 2026-12-03

Taken after the fresh review (`epic-28-simple-payroll-and-extra-payments-2026-12-03/reviews/review-extra-payments-fresh-2026-12-03.md`).

- **D1** The 50% cap is removed everywhere, including the shipped salary-run cap
  on every deduction. A recovery above the month's gross pay is blocked at entry.
  The run deducts PF and TDS first, floors net at zero and carries any remainder
  through the existing recovery ledger (FR-17). Replaces the PRD's linked
  **Carried forward** line.
- **D3** Tax on an extra payment stays spread over the rest of the year and is no
  longer forgotten after its month (FR-25).
- **D4** The big-extras confirmation is a plain warning, with no tax or net
  figures (FR-10).
- **D5** The employee app is fixed in this epic (labels, same-reason lines, the
  recovered/carried sentence).
- **D6** ~~A correction prefills the original amount, editable, with a PF note
  (FR-14).~~ Superseded by S2.
- **D7** Story 26-9 is superseded by this epic; 26-12 (recurring amounts) is
  replaced by FR-32 and story XP-9.

## Owner simplification 2026-12-03

Taken after Part A (simple payroll) (Salary Simplification) made payroll one month at a time.
Small businesses (under 500 employees, unorganised sector) think month by month.

- **S1** No work date (owner, 2026-12-03). A line is employee + payroll month +
  reason + amount + treatment. FR-7 withdrawn; FR-8, FR-9, FR-15, FR-19, FR-23,
  FR-25, FR-30 lose their date parts. An arrear is a normal line with a reason
  such as "Arrear for October". Story XP-2 is withdrawn.
- **S2** No linked corrections (owner, 2026-12-03). FR-14 withdrawn; D6
  superseded. A mistake is fixed by a normal new line in the current salary
  month; the audit trail is the link.
- **S3** The treatment stays, as one plain tick box, off by default: "This is
  salary owed from an earlier month (PF applies)" (owner, 2026-12-03). PF
  headroom fills in creation order (FR-5).
- **S4** No stranded lines (owner, 2026-12-03). Lines go only into the current
  salary month, except the later months of a repeated line. Lock is refused
  while the month has a Staged line (FR-22). The stranded count and the cancel
  in a locked month are removed (FR-13, FR-21, FR-22, FR-26).
