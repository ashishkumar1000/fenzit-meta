# XP-9 — Repeat an extra payment every month

> **Feature spec XP-9** (was story 28-9 before the 2026-12-03 merge). Built by story 28-10 (BE), 28-14 (WEB) — see `../epics.md` for the execution order. The Status/Size/Layer rows below describe the whole feature.

| | |
|---|---|
| Status | backlog (added 2026-12-03 by owner decision; replaces 26-12; S1/S2/S4 folded in 2026-12-03) |
| Size | **M** (~2 days) — one column, a batch create, one group cancel, a tab flag |
| Layer | DB → fenzit-be → fenzit-web |
| Depends on | XP-1 (tab, dialog, migration), XP-3 (sign rules and the "more than pay" block), XP-4 (cancel and audit pattern), XP-5 (reminder — must not count future months) |
| Contract | PRD FR-6 (amended), FR-13, FR-15, FR-17, FR-32 (new: repeat every month), FR-30 · owner decisions D1, D7 and the 26-12 decision of 2026-12-03 |

## User story

As the payroll admin, I want to set an amount to repeat every month for a number of months,
so that a loan EMI or an instalment bonus does not have to be typed again each month.

## Decision (owner, 2026-12-03)

- A **"Repeat every month"** option on the add form, with a month count of **2 to 12**
  (the count includes the first month).
- Saving creates that many **separate, independent Staged lines**, one per
  consecutive month, with the same reason, amount and treatment. They share a group id and nothing else.
- From then on each line is a normal line: edit, cancel and the run treat it
  exactly like any other line. Nothing new in the run, tax or payslip.
- **Future months are allowed only for repeated lines** (FR-6 amended). The first
  month is the current salary month (S4, Part A (simple payroll)).
- **"Cancel remaining months"** removes every still-Staged line of the group in one
  action; Applied lines stay. One audit row.
- **Employee leaves midway:** the remaining lines are flagged on the tab for the payroll
  admin to cancel; the run already skips them as orphans (shipped), and a month cannot
  be locked until its orphan is cancelled (S4).

## Layer ownership

| Layer | Owns | Why here |
|---|---|---|
| DB | `payroll_off_cycle_lines.repeat_group_id uuid null` + index `(tenant_id, repeat_group_id) where repeat_group_id is not null` | The group is a fact about the rows; a cancel must find them without the client listing ids. |
| fenzit-be | Batch create in one tx, every rule checked per month, group cancel, the "employee left" flag on the line view | All validation and money rules hold for every caller. |
| fenzit-web | The repeat option, the month-range preview, the group cancel action, the flag | Presentation. |

**Deploy order:** migration → fenzit-be (additive: new optional field, new route) →
fenzit-web.

## API contract (deltas)

- `POST /payroll/off-cycle-lines` gains optional `repeatMonths` (integer 2–12). The response is `{ lines: OffCycleLineView[] }` when `repeatMonths` is
  sent; the single-line response is unchanged otherwise.
- All months are checked in **one transaction**; if any month fails, **nothing** is
  saved and the message names the month:
  - first month not the current salary month → 422 "Extra payments can only be added to {Month}" (S4);
  - duplicate reason → 409 "{Name} already has an extra payment called "{label}" for {Month}.";
  - recovery more than that month's gross (D1, the XP-3 rule run per month) → 422
    `RECOVERY_MORE_THAN_PAY` naming the month and the most allowed;
  - run queued or running for any of the months → 409 `PAYROLL_RUN_IN_PROGRESS`.
- Idempotency (NFR-3): one `x-idempotency-key` covers the whole batch; a replay returns
  the same lines.
- `DELETE /payroll/off-cycle-lines/repeat-groups/:groupId` — deletes the group's Staged
  lines (a locked month never holds one, S4); Applied lines stay. 409 `PAYROLL_RUN_IN_PROGRESS` if any affected month is running. 404 for
  another company's group. Audit `payroll.offcycle_repeat_cancelled` with the group id,
  the cancelled ids, months and total, written in the same tx (XP-4 pattern).
- `OffCycleLineView` gains `repeatGroupId` and `employeeLeftOn` (the exit date when the
  line's month starts after it, else null).
- Register the new route before `:id` routes (as in XP-5).

## Acceptance criteria

1. **Create.** Given Ravi and November 2026 as the salary month, when I add "Loan EMI" −₹2,000 with
   Repeat every month for 6 months, then six Staged lines exist for November 2026 to
   April 2027, each −₹2,000, and the tab shows November's line with
   "Repeats until April 2027".
2. **Preview before save.** The dialog shows "6 lines: November 2026 to April 2027,
   ₹12,000.00 in total" before Save.
3. **Limits.** A count of 1, 13, 0, empty or text is refused with plain copy; 2 and 12
   are accepted.
4. **All or nothing.** If January 2027 already has "Loan EMI" for Ravi,
   then nothing is saved and the message names January 2027.
5. **Each month obeys the money block (D1).** If one month's gross is lower than the
   recovery, nothing is saved and the message names that month and the most allowed.
6. **Future months only through repeat.** A single (non-repeated) line for a future
   month is still refused (XP-1 AC 7, AC 20); a repeated line may reach up to 11 months ahead.
7. **Independent lines.** Editing December's amount changes only December; cancelling
   January cancels only January; the run of each month applies only its own line.
8. **Cancel remaining months.** After November and December are Applied, "Cancel
   remaining months" on any line of the group asks once ("Cancel the 4 remaining Loan
   EMI lines, January to April 2027? Lines already paid stay.") and removes those four;
   the History tab shows one entry.
9. **Employee leaves midway.** Given Ravi's exit date is 15 January 2027, then the
   February to April lines show "Ravi left on 15 Jan 2027" with Cancel offered, and the
   runs skip them as orphans (shipped).
10. **Reminder ignores future months.** The XP-5 Salary Runs notice does not count lines
    in months after the salary month.
11. **Run in progress.** Create or group cancel touching a month with a queued or running
    run is refused 409 and nothing changes.
12. **Isolation and permissions (FR-29, FR-31).** Another company's group id returns
    404; a caller without the payroll permission gets 403.
13. **Exact money.** The preview total and every line use two decimals.

## UX notes

- "Repeat every month" is a checkbox under Month; when ticked, a number field "For how
  many months" (2–12) appears.
- The group cancel is a row action "Cancel remaining months", next to Cancel, only on
  lines that have a group with at least one Staged line.
- **modern-web-guidance IDs:** `forms`, `validate-input-after-interaction`, `dialog`,
  `accessible-error-announcement`.

## Deferred work owned

None. 26-12 is superseded by this story (sprint-status, 2026-12-03).

## Open questions

None.

## Test intent (after owner confirms)

Counts 1/2/12/13; a repeat crossing March → April (FY boundary — each line joins its own
month's FY tax); a duplicate month in the middle (nothing saved); a recovery
over one month's gross; replay with the same key; group cancel with mixed Applied and
Staged lines, during a run, and from another company; leaver flag on the exact exit
month and the month after.

## Risks

- A line 11 months ahead uses today's salary structure for the D1 check; a later
  structure change is not re-checked. The run's net floor (XP-6) is the safety net.
- XP-5's summary SQL must filter `month <= current month` or the reminder nags about
  every future repeat.
