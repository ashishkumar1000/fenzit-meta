# Addendum — Extra Payments

Technical and option-depth notes. The PRD stays capability-level; this file
carries what architecture and the build need.

## Current system (verified 2026-12-03)

**Data** — `public.payroll_off_cycle_lines`:
`tenant_id`, `membership_id`, `month`, `label`, `amount`, `tag` (`wage` |
`bonus`), `status` (`staged` | `applied`), `acknowledged`, timestamps,
`unique (tenant_id, membership_id, month, label)`, amount non-zero and two
decimals, label trimmed 1–80. Composite FK `(membership_id, tenant_id)`.

**API** — all four endpoints exist, owner-only `payroll.config`:
`POST /payroll/off-cycle-lines` (idempotency interceptor), `GET` with optional
month, `PATCH /:id`, `DELETE /:id`. Validation: unlocked month, not future, not
before first payroll month, active employee, effective structure, duplicate
label conflict, applied lines immutable.

**Run engine**
- Positive lines are flat earnings appended to the break-up, never prorated.
- Negative lines join the deduction set; the 50% cap may roll excess forward.
- PF base = earned basic + positive **wage**-tagged lines; bonus never joins.
- TDS projection adds every signed line to the annual estimate.
- Status flips staged → applied inside the run's write transaction.
- A re-run recomputes the month from all its lines; the month's payslips are
  replaced, so a line is not paid twice.

**Web console**
- `OffCycleList` renders the month's lines read-only inside the Runs tab.
- `payrollRunApi.ts` has only `fetchOffCycleLines`; no write wrappers.
- `OffCycleDialog`/tab/action do not exist.
- `GET /api/v1/members` already returns `membershipId` (BE `CompanyMember`);
  the web `MemberRow` type omits it.
- The profile's `ProfilePayrollPanel` already has two cards (structure,
  payslips); the Extras card joins them.

## v1 changes to build

**Schema**
- Add `work_date date null`.
- Replace the unique key with
  `(tenant_id, membership_id, month, work_date, lower(btrim(label)))`.
  Null dates need `unique nulls not distinct` (PG15+) or a partial unique index
  `where work_date is null` for month-level lines; pick one in the migration and
  mirror it in the service duplicate check.
- Add `source_line_id uuid null` and `source_kind text null` (`correction` |
  `carry_forward`), with the source line FK `on delete set null`. A unique index
  on `(source_line_id, source_kind)` prevents two corrections of one line and
  two carry-forwards of one recovery. The system-created carry-forward row is
  outside the owner duplicate check.

**Service rules**
- `POST`/`PATCH` accept `workDate?: string` (`YYYY-MM-DD`): real date, `<= today`
  in the company payroll timezone, inside employment, and inside the payroll
  month's financial year. A date before the payroll month is an arrear.
- The employee must be active with an effective structure. A deactivated member
  is settled before deactivation; there is no post-deactivation pay path in v1.
- Treatment is ignored (and not offered) on a negative amount; recoveries never
  join the PF base. Salary extras join the PF base in work-date order, then
  creation order, until the ceiling headroom is used; the excess still pays.
- Cancel: a staged line may be deleted even when its month is locked (it was
  never paid). Remove the lock assertion for staged-only deletes; applied lines
  stay immutable.
- An edit re-runs every create rule: amount sign (and the recovery
  acknowledgment), work date, uniqueness, month state, employment.
- Correction: `POST` accepts `sourceLineId`; it must point to an applied line of
  the same employee, the sign must be opposite, and the target is the earliest
  unlocked month at or after the original's. A correction of a recovery is
  forced to `bonus` and the treatment is not offered. One correction per line.
- Carry-forward: when the 50% cap leaves a recovery remainder, the run writes a
  `staged` recovery row for the next unlocked month with
  `source_kind = carry_forward`, linked to the original. It is outside the owner
  duplicate check and the tab shows it as **Carried forward**.
- `GET` gains optional `membershipId` for the profile card.
- Re-target (`PATCH month`) stays on the API but is **not surfaced** in v1; the
  owner cancels and re-adds. It is not part of the console's contract.

**Run**
- The engine needs no math change for a normal line: one row is still one flat
  earning or deduction. The payslip line name carries the work date when present
  and the arrear marker when the date precedes the payroll month.
- The cap: deduction is capped at 50% of the month's gross; net is floored at
  zero. The remainder is inserted as the next-unlocked-month carry-forward row
  inside the run's write transaction, so one month's cap never hides money.
- A line whose member is inactive/removed at run time is skipped and listed as
  an orphan in the run summary; it stays staged, and the reminder keeps counting
  it so it cannot disappear. The run audit records the skip.
- Orphaned staged lines in a locked month are counted by the reminder and can be
  cancelled from the tab or the profile card.

**Web**
- Tab mechanics: `TAB_LIST`, the `PayrollTab` union/set, one loader branch, one
  render line; the runs loader already fetches members, month status, lock and
  off-cycle lines.
- One shared row renderer, totals function and state rule feed the tab and the
  profile card, so the two cannot drift.
- Remove the read-only `OffCycleList` from `RunsPanel`; Salary Runs carries only
  the reminder line.
- Deep link:
  `/admin/company/payroll?tab=extras&month=YYYY-MM&employee=<userId>`.
  `employee` is the `userId`, matching the Structures tab's `?employee=`
  convention; the tab resolves it to `membershipId` from the members list it
  already loads, shows a filter chip and pre-fills Add.
- `MemberRow` gains the `membershipId` the BE already sends.
- Lock state for the card comes from the existing month-status read.

**Audit**
- Add, edit, cancel and correction write the existing audit rows; skip and
  carry-forward write run-side entries. Cancel is a hard delete of a staged row;
  the audit row is the surviving record.

## Options considered

| Decision | Chosen | Reason |
|---|---|---|
| Where the UI lives | New tab after Salary Runs, plus a staged-count reminder on Runs | Management surface for a per-month list; the reminder closes the "ran without noticing" risk. |
| Amount basis | Flat amount, optionally dated | Owner wants per-day occurrences (10th and 15th as separate lines) and a month-end lump; no quantity × rate. |
| Reason model | Free label only, no category | The review showed no requirement read a category; the sign carries earning vs recovery. |
| Treatment | Existing `wage` / `bonus` tags, shown only on earnings | Wires into the shipped PF and TDS math; recoveries must not touch PF. |
| Payees | Monthly-salaried employees, settled before deactivation | Per-task / piece-rate pay is a different capability; post-deactivation pay is deferred. |
| Lifecycle | Staged → applied, staged-only edits; correction line instead of reversal | Money on a payslip is immutable; a linked opposite line is the auditable fix. |
| Re-target | API only, not in the console | Cancel + add covers the same need with fewer controls and no unaudited month move. |
| Profile card | Kept, thin, sharing the tab's renderer and lock rule | Owner asked for it; sharing removes the duplication the review flagged. |

## Deferred with triggers

- **Quantity × rate** — trigger: first real tenant paying per hour, per day, per
  job, per survey or per lecture. Add `quantity` + `rate` + `unit label` to the
  same line; no new table.
- **Recurring over N months** — trigger: first retention bonus or loan EMI
  request.
- **Bulk entry** — trigger: first owner adding more than ~10 lines a month.
- **Non-taxable reimbursement** — needs a tax-treatment field and proof handling;
  separate design.
- **Statutory bonus calculator** — compliance feature, separate from ad-hoc pay.
- **Advance request/approval** — separate epic; negative lines already cover the
  recovery side.
- **Employee pre-lock visibility** — trigger: a tenant asking to preview a bonus
  before payday.
- **Post-deactivation settlement** — trigger: first request to pay a person after
  their membership is deactivated (final settlement, notice pay, leaver arrear).
- **Prior-FY TDS recomputation** — trigger: first arrear dated in a previous
  financial year.

## Rejected

- **Vertical-specific reason catalogues** — they age badly and still miss the
  next industry.
- **Zero/token salary structure to pay per-task workers through extras** — hides
  a workforce-type gap and breaks statutory math.
- **A month-move (re-target) control in the console** — cancel + add does the
  same job with one less audited path.
- **Deducting a recovery from PF wages** — a recovery is not wages; PF stays on
  basic plus salary extras, capped at the ceiling.
