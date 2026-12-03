# XP-7 — See one employee's extras on their profile

> **Feature spec XP-7** (was story 28-7 before the 2026-12-03 merge). Built by story 28-7 (BE filter), 28-16 (WEB) — see `../epics.md` for the execution order. The Status/Size/Layer rows below describe the whole feature.

| | |
|---|---|
| Status | backlog (story enriched 2026-12-03) |
| Size | **S–M** (~1.5 days) |
| Layer | fenzit-web only (BE filter ships in XP-1) |
| Depends on | XP-1 (`membershipId` filter, `employeeUserId`, shared row renderer), XP-4 (cancel), XP-6 (recovered/carried figures) |
| Contract | PRD FR-26, FR-27, FR-28 · addendum "Web" deep link · fresh review F-18 |

## User story

As the payroll admin, I want an Extras card on the employee's Payroll tab, so that I can check
one person's extra pay and jump straight to the right line.

## Layer ownership

| Layer | Owns | Why here |
|---|---|---|
| fenzit-web | Card, month picker, link, deep-link resolution and its not-found state | Pure presentation over shipped reads; no new BE. |

**Deploy order:** after XP-1's BE is live; ships with or after the tab.

## Touch-points (verified)

- `src/features/admin/components/employee/ProfilePayrollPanel.tsx` (176 lines; two
  cards — structure, payslips; add the third as its own `ProfileExtrasCard.tsx`).
- `src/features/admin/employeeProfileLoaders.ts` payroll branch (`:117-119` type,
  `:240-262` loader) — add `extras: Slice<OffCycleLineView[]>` and `monthStatus`, each
  settled on its own (a failure never blanks the panel).
- Month status read: `fetchMonthStatus` in `payrollApi.ts` (used by
  `payrollRunLoaders.ts:85`) gives `locked`.
- The card needs the member's `membershipId`. The profile reads
  `GET /api/v1/members/:userId` through `fetchMember` (`employeeProfileApi.ts:29-38`,
  called at `employeeProfileLoaders.ts:147`); declare `membershipId` on
  `EmployeeProfile` (`employeeProfileApi.ts:13`). The BE list shape
  (`company-members.ts:12,130`) carries it; that the single-member route maps the same
  field is UNVERIFIED — check in the plan, and add it BE-side if missing.
- Shared with the tab (one renderer, one totals function, one state rule — addendum):
  `extrasRows.tsx`, `extrasTotals.ts`, `extrasState.ts` created in XP-1.
- Existing link idiom: `?tab=structures&employee=<userId>` at `ProfilePayrollPanel.tsx:51-55`.

## Acceptance criteria

1. **Card.** Given an employee profile's Payroll tab, then an "Extra payments" card
   shows a month picker (default per F-18 rule), that employee's lines for the month
   with the same columns, totals and markers as the tab, and the recovered/carried note
   on Applied recoveries.
2. **Totals match.** For the same month, the card's totals equal the tab's totals when
   the tab is filtered to this employee — in Staged, Applied and locked states.
3. **Read-only except cancel.** The card offers no Add or Edit; a Staged line in a
   locked month offers Cancel with the same confirm dialog as the tab; nothing else.
4. **Link.** "Manage extra payments" opens
   `/admin/company/payroll?tab=extras&month=YYYY-MM&employee=<userId>`; the tab shows
   the filter chip and Add opens with the employee chosen.
5. **Bad link (FR-28).** Given `employee=` that is unknown, from another company, removed
   or not an employee, then the tab shows "We could not find that employee. Showing all
   employees." and Add is **not** prefilled; given a malformed `month=`, the tab falls
   back to its default month with no error; given a locked month, the tab shows the
   locked state.
6. **States.** Loading shows a card skeleton; empty reads "No extra payments for
   {Name} in {Month}."; failure shows the shared `LoadFailed` retry for the card only.
7. **Inactive employee.** A removed employee's profile (if reachable) still lists their
   lines read-only, with Cancel on a Staged line in the salary month (an orphan must be
   cancelled before the month can be locked, S4). A locked month never holds a Staged
   line, so there is nothing stranded to clear.
8. **360px.** The card stacks without horizontal scroll; the month picker and link stay
   reachable by keyboard.

## UX notes

- Card title "Extra payments", subtitle "One-off pay or recovery outside the salary
  structure." Copy says "employee", never "technician".
- Month picker: reuse the console's existing month control
  (`CalendarPanel.tsx:132`, `type="month"`). `type="month"` is not Baseline Widely
  available (no Firefox/Safari desktop picker), so per the browser policy keep a text
  fallback that accepts `YYYY-MM` and add nothing beyond it.
- **modern-web-guidance IDs:** `responsive-table`, `single-line-overflow`, `dialog`,
  `accessibility`.

## Deferred work owned

- `deferred-work.md:1343` (payslip months all-or-nothing read on this tab) — not owned;
  the extras card must not copy that pattern (settle independently).

## Open questions

None.

## Test intent (after owner confirms)

Card vs filtered tab totals in three states; deep link with valid, unknown,
other-company and malformed values; cancel from the card in a locked month; card
failure does not hide the structure card.

## Risks

- Two months pickers (card and tab) must use the same default rule or the "totals
  match" check compares different months.
