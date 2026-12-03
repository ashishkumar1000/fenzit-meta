# Addendum — Extra Payments

Technical and option-depth notes. The PRD stays capability-level; this file
carries what architecture and the build need.

## Current system (verified 2026-12-03)

**Data** — `public.payroll_off_cycle_lines`:
`tenant_id`, `membership_id`, `month`, `label`, `amount`, `tag` (`wage` |
`bonus`), `status` (`staged` | `applied`), `acknowledged`, timestamps,
`unique (tenant_id, membership_id, month, label)`, amount non-zero and two
decimals, label trimmed 1–80. Composite FK `(membership_id, tenant_id)`.

**API** — all four endpoints exist, payroll-admin-only (`payroll.config`):
`POST /payroll/off-cycle-lines` (idempotency interceptor), `GET` with optional
month, `PATCH /:id`, `DELETE /:id`. Validation: unlocked month, not future,
active employee, effective structure, duplicate
label conflict, applied lines immutable. (The shipped "not future" rule
becomes "current salary month only" under S4.)

**Run engine**
- Positive lines are flat earnings appended to the break-up, never prorated.
- Negative lines join the deduction set; the 50% cap (`capClamp`) scales every
  deduction and rolls the excess into `payroll_recovery_lines` (removed by D1).
- PF base = earned basic + positive **wage**-tagged lines; bonus never joins.
- TDS projection adds the run month's signed lines to the annual estimate only;
  later months forget them (fresh review F-3, fixed by D3).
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
- Replace the unique key with a unique index on
  `(tenant_id, membership_id, month, lower(btrim(label)))` (case-insensitive,
  FR-15), and mirror it in the service duplicate check.
- No `work_date` (S1) and no `source_line_id` / `source_kind` or one-source index
  (S2) — both withdrawn by the owner on 2026-12-03.
- Add `repeat_group_id uuid null` for repeated lines (FR-32, story XP-9).

**Service rules**
- Month rule (S4): `POST` accepts only the current salary month (`runnableMonth`
  from Part A (simple payroll)'s month status); the later months of a repeat group are the only
  exception. `PATCH` cannot change the month.
- The employee must be active with an effective structure. A deactivated member
  is settled before deactivation; there is no post-deactivation pay path in v1.
- Treatment is ignored (and not offered) on a negative amount; recoveries never
  join the PF base. `wage`-tagged extras (the "salary owed from an earlier month"
  tick box, S3) join the PF base in creation order until the ceiling headroom is
  used; the excess still pays.
- Cancel: a staged line may be deleted; applied lines stay immutable. A locked
  month never holds a staged line (S4), so the lock assertion on delete stays.
- An edit re-runs every create rule: amount sign (and the recovery
  acknowledgment), uniqueness, month state, employment.
- No correction path (S2): a mistake on an applied line is fixed by a normal new
  line in the current salary month.
- Recovery limit (D1): a create or edit is refused 422
  `RECOVERY_MORE_THAN_PAY` when the member's recoveries for the month would exceed
  that month's gross (effective structure total + the month's positive extras),
  checked in the write tx under a per member-month lock.
- Repeat (FR-32): `POST` accepts `repeatMonths` (2–12) and creates one month-level
  row per consecutive month in one tx, all or nothing; `DELETE
  /payroll/off-cycle-lines/repeat-groups/:groupId` cancels the group's staged rows.
  Future months are allowed only for these rows.
- `GET` gains optional `membershipId` for the profile card.
- Re-target (`PATCH month`) stays on the API but is **not surfaced** in v1; the
  payroll admin cancels and re-adds. It is not part of the console's contract.

**Run**
- One row is still one flat earning or deduction. The payslip line name is the
  payroll admin's label.
- The engine **does** change (fresh review F-1, F-3, F-4; D1, D3): `capClamp` is
  replaced by a net floor for every deduction — PF and TDS in full first, the
  rest in full in a fixed order until net is zero — and any remainder is raised in
  the shipped `payroll_recovery_lines` ledger, collected once by the next run. The
  TDS annual estimate keeps every applied line of the year's earlier months.
- A line whose member is inactive/removed at run time is skipped and listed as
  an orphan in the run summary; it stays staged and the run audit records the
  skip.
- Lock gate (S4, extends Part A (simple payroll) story 28-4): lock is refused while the month has
  any staged line — one added or edited after the last completed run, or an
  orphan. The payroll admin re-runs or cancels first. So no staged line is ever left in a
  locked month.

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
- Add, edit, cancel and repeat-group cancel write audit rows; an
  orphan skip writes a run-side entry. Cancel is a hard delete of a staged row;
  the audit row is the surviving record.

## Options considered

| Decision | Chosen | Reason |
|---|---|---|
| Where the UI lives | New tab after Salary Runs, plus a staged-count reminder on Runs | Management surface for a per-month list; the reminder closes the "ran without noticing" risk. |
| Amount basis | Flat amount, no date (S1) | Small owners think month by month; two occurrences are two lines or one line naming both days; no quantity × rate. |
| Reason model | Free label only, no category | The review showed no requirement read a category; the sign carries earning vs recovery. |
| Treatment | Existing `wage` / `bonus` tags, shown only on earnings as one tick box, off by default (S3) | Wires into the shipped PF and TDS math; recoveries must not touch PF; the plain tick box avoids a wrong PF pick. |
| Payees | Monthly-salaried employees, settled before deactivation | Per-task / piece-rate pay is a different capability; post-deactivation pay is deferred. |
| Lifecycle | Staged → applied, staged-only edits; a mistake is fixed by a normal new line (S2) | Money on a payslip is immutable; the audit trail links the fix without a separate correction path. |
| Re-target | API only, not in the console | Cancel + add covers the same need with fewer controls and no unaudited month move. |
| Profile card | Kept, thin, sharing the tab's renderer and lock rule | Owner asked for it; sharing removes the duplication the review flagged. |

## Deferred with triggers

- **Quantity × rate** — trigger: first real tenant paying per hour, per day, per
  job, per survey or per lecture. Add `quantity` + `rate` + `unit label` to the
  same line; no new table.
- **Bulk entry** — trigger: first company adding more than ~10 lines a month.
- **Non-taxable reimbursement** — needs a tax-treatment field and proof handling;
  separate design.
- **Statutory bonus calculator** — compliance feature, separate from ad-hoc pay.
- **Advance request/approval** — separate epic; negative lines already cover the
  recovery side.
- **Employee pre-lock visibility** — trigger: a tenant asking to preview a bonus
  before payday.
- **Post-deactivation settlement** — trigger: first request to pay a person after
  their membership is deactivated (final settlement, notice pay, leaver arrear).
- **Prior-FY TDS recomputation** — trigger: first company needing an arrear taxed
  in a previous financial year.

## Rejected

- **Vertical-specific reason catalogues** — they age badly and still miss the
  next industry.
- **Zero/token salary structure to pay per-task workers through extras** — hides
  a workforce-type gap and breaks statutory math.
- **A month-move (re-target) control in the console** — cancel + add does the
  same job with one less audited path.
- **Deducting a recovery from PF wages** — a recovery is not wages; PF stays on
  basic plus salary extras, capped at the ceiling.

## Owner decisions 2026-12-03

D1 (no cap; block recoveries above gross; net floor; existing ledger carries the
rest), D3 (tax spread, remembered all year), D4 (plain warning), D5 (app fixed in
this epic), D6 (superseded by S2), D7 (26-9 superseded; recurring moved into
scope as FR-32 / story XP-9). Full wording in the PRD's "Owner decisions
2026-12-03" section.

## Owner simplification 2026-12-03

S1 no work date; S2 no linked corrections; S3 treatment as one plain tick box,
PF headroom in creation order; S4 lines only in the current salary month (repeats
excepted) and lock refused while the month has a staged line, so no stranded
lines. Full wording in the PRD's "Owner simplification 2026-12-03" section.
