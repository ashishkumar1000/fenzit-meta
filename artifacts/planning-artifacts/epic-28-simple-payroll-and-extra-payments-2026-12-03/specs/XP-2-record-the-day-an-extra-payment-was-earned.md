# XP-2 — Record the day an extra payment was earned — WITHDRAWN (S1)

> **Feature spec XP-2** (was story 28-2 before the 2026-12-03 merge). Built by story — (withdrawn, S1) — see `../epics.md` for the execution order. The Status/Size/Layer rows below describe the whole feature.

| | |
|---|---|
| Status | **withdrawn (S1)** — owner simplification 2026-12-03: no work date. Not built. Add another (FR-9) moved to XP-1 AC 19. Kept for history only. |
| Size | **M** (~2 days) |
| Layer | fenzit-be → fenzit-web (the column lands in XP-1's migration) |
| Depends on | XP-1 (migration, tab, dialog) |
| Contract | PRD FR-7, FR-8, FR-9, FR-15, FR-19 (arrear marker); NFR-1 · addendum "Service rules" · fresh review F-10, F-11 |

## User story

As the owner, I want to date each extra payment to the day the work happened, so that
two occurrences in one month are recorded separately instead of being guessed at
month end.

## Layer ownership

| Layer | Owns | Why here |
|---|---|---|
| fenzit-be | `workDate` validation (real date, ≤ today in the company timezone, inside employment, inside the payroll month's financial year) and the uniqueness clash message | Rules that protect money and TDS must hold for every client. |
| fenzit-web | Date field, Add another, the same-label confirmation, Arrear marker | Speed of entry (G1) is a UX concern; the confirmation is advisory, not an invariant. |

**Deploy order:** fenzit-be first (optional field — old web ignores it), then fenzit-web.

## Touch-points (verified)

- `src/payroll/dto/payroll-offcycle.dto.ts` — add `workDate?: string` to Create and
  Update DTOs (`@Matches(/^\d{4}-\d{2}-\d{2}$/)`; the real-date check is in the
  service — `2026-02-30` passes the regex).
- Validation module split out in XP-1 (`offcycle-validation.ts`): `tenantToday`
  (currently `payroll-offcycle.service.ts:564-576`) is the "today" source.
- Employment window: `memberships.join_date` / `exit_date` (read by the engine,
  `payroll-run-engine.service.ts:596-605`; the service's membership probe at
  `payroll-offcycle.service.ts:466-478` must add both columns).
- FY: Indian April–March computed from the payroll month (`month >= 'YYYY-04'` → FY
  starts that year). Do **not** reuse `monthsEmployedInFy`'s hardcoded 2026-27 window
  (`run-math.ts:123-139`, owned by 26-1).
- Web: the Add dialog from XP-1; list row renderer (shared with XP-7).

## API contract (deltas)

- `POST`/`PATCH` accept `workDate: "YYYY-MM-DD" | null` (PATCH `null` clears it).
- 422 copy (plain, no ids):
  - "{date} is not a real date."
  - "{date} is in the future. Choose today or an earlier day."
  - "{date} is before {Name} joined on {join date}." / "… after {Name} left on {exit date}."
  - "{date} is outside the {2026-27} financial year of {Month}. This version cannot
    pay work from another financial year."
- 409 `DUPLICATE_RESOURCE` now names the date: "{Name} already has "{label}" on
  {d MMM} for {Month}" (month-level: "… for {Month} with no date").
- `OffCycleLineView` gains `workDate: string | null` and `isArrear: boolean`
  (`workDate < month-01`, computed by the BE so the tab, card and payslip agree).

## Acceptance criteria

1. **Two occurrences.** Given an employee who worked extra on 10 and 15 November, when
   I add ₹10,000 dated 10 Nov and ₹10,000 dated 15 Nov with the same reason, then two
   Staged lines exist and the month total is ₹20,000 — nothing is summed.
2. **Month-level and dated coexist.** A month-level "Extra field days" and a dated
   "Extra field days" on 10 Nov are both accepted (different keys).
3. **Add another (FR-9).** After a save, "Save and add another" keeps employee and
   month, clears reason, amount and date, focuses Reason, and mints a fresh
   idempotency key. Ten lines take ten saves without re-picking the employee or month.
4. **Same date + label refused.** Given "OT" on 10 Nov exists, adding " ot " on 10 Nov
   is refused 409 with the dated message; the form offers to open the line if Staged.
5. **Same label, other date asks once.** Given "OT" on 10 Nov for ₹1,000, when I add
   "OT" on 15 Nov for ₹1,500, then one confirmation shows both amounts and the month
   total (₹2,500) before saving; declining saves nothing.
6. **Date boundaries.** Refused with plain copy: `2026-02-30`; tomorrow in the company
   timezone (test at 23:30 and 00:30 IST around midnight); the day before joining; the
   day after exit; a date in the previous FY (e.g. payroll month 2026-04, date
   2026-03-31). Accepted: today; the joining day; the exit day; 2026-04-01 for 2026-04.
7. **Arrear.** Given payroll month November and a work date of 20 October (same FY),
   then the line is accepted and the row shows an "Arrear" marker; a November date
   shows none.
8. **Edit re-validates.** Editing a Staged line's date or employee re-runs every rule
   above (new employee's employment window included).
9. **Payslip naming hand-off (F-10).** The line name the run will print is
   "{label} ({d MMM})" for a dated line and "{label} (arrear, {d MMM YYYY})" for an
   arrear — built in XP-6; this story only stores the date.

## UX notes

- Date field: native `<input type="date">` with `max` = company today and `min` = the
  later of joining day and FY start; the BE stays the gate. Label "Work date
  (optional)" with hint "Leave empty for a month-level amount."
- Arrear marker: a text pill "Arrear", not colour alone.
- The confirmation in AC 5 is an inline step inside the same dialog (not a second
  stacked dialog) — "You already have "OT" on 10 Nov (₹1,000). Add ₹1,500 on 15 Nov?
  Month total for OT: ₹2,500."
- **modern-web-guidance IDs:** `forms`, `validate-input-after-interaction`,
  `required-field-feedback`, `accessible-error-announcement`, `dialog`.

## Deferred work owned

None in the ledger. Record "prior-FY TDS recomputation" stays an addendum trigger.

## Open questions

None new. (Correction lines carry no work date — see XP-4, F-12.)

## Test intent (after owner confirms)

Midnight boundary in the company timezone; leap day 2028-02-29 accepted and
2027-02-29 refused; the FY edge in both directions; duplicate detection with mixed
case, extra spaces and null vs non-null dates; editing an employee to one who joined
after the work date is refused.

## Risks

- The unique index treats NULL dates as equal (`nulls not distinct`); the service
  pre-check must use the same rule or the user gets a raw 23505 path. Keep the 23505
  catch as the backstop (`payroll-offcycle.service.ts:110-119` idiom).
