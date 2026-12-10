# Payroll UI review — scope and status

Every surface below is in `workspace/core/frontend/fenzit-web/src/features/admin/components/payroll/`
unless noted. `[x]` = reviewed by Sally (UX) and John (PM); `[ ]` = not yet reviewed.

## 0. Cross-cutting

- [x] Colours: Override dialog (Modify deductions) — reviewed, fixes applied
- [x] Colours: Runs tab action row, KPIs, strips, locked state — reviewed, fixes applied
- [ ] Typography system: family, scale, weights, line heights, tabular numbers, letter spacing
- [ ] Spacing / radius / elevation consistency across the seven tabs
- [ ] Focus, hover, disabled and loading states
- [ ] Empty, error, locked, read-only and overdue states
- [ ] Copy: plain English, sentence case, verbs (calculate / payslip / left out)

## 1. Page shell

- [ ] Page head: title, owner badge, lede (`pages/AdminPayrollPage.tsx`, `pages/AdminPayrollPage.module.css`)
- [ ] Tab strip: Components · Structure · Revisions · Deductions · Runs · Extra Payments · History
- [ ] Skeleton loading slot, retry/failure card, unsaved-changes guard

## 2. Components tab

- [ ] Component list/table + status chips
- [ ] Create component dialog
- [ ] Edit component dialog
- [ ] Archive / delete confirmation
- [ ] Empty state

## 3. Structure tab

- [ ] Structure list and employee picker/search
- [ ] Structure editor: component rows, amounts, save/disable
- [ ] Add-component picker dialog
- [ ] Employment details dialog(s)
- [ ] Wage-limit / statutory chip and empty states

## 4. Revisions tab

- [ ] Revision timetable and month navigation
- [ ] Revision rows, effective dates, chips
- [ ] No-revisions empty state
- [ ] Any revision detail/diff popup

## 5. Deductions tab

- [ ] PF rules and coverage panel (toggle, effective dates, roster note)
- [ ] ESI rules and coverage panel (toggle, ceiling, basis, rounding)
- [ ] ESI rules form (dates, validation, save)
- [ ] PF exclusions dialog (who pays PF)
- [ ] ESI exclusions dialog (who pays ESI, roster filter, locked rows)
- [ ] Custom deduction heads: list, add, edit, stop, delete dialogs
- [ ] Override card trigger (dialog itself colour-reviewed; typography still open)
- [ ] "Nothing changed this month" / rule-version notices

## 6. Runs tab — states and strips

- [ ] Month card: title, status pill, day-basis line + Change, started/finished
- [ ] Locked chip + ⓘ tooltip
- [ ] Action row (colour reviewed; typography and states open)
- [ ] KPI tiles (colour reviewed; typography open)
- [ ] Divisor-changed notice
- [ ] Before-you-calculate / failed / in-flight states, progress bar
- [ ] Overdue reminder strip
- [ ] ESI monthly return card, result notice, error lines
- [ ] "Employees left out" strip + dialog + fix-date control
- [ ] "Important messages" strip + dialog + tags
- [ ] Approval card + confirm dialog, approved state
- [ ] History card: table, Latest chip, locked chip, folded earlier runs, statuses, empty
- [ ] Lock button + confirm + receipt dialog
- [ ] Re-run confirm dialog
- [ ] Staged extras notice
- [ ] Download Excel button + failure line (colour reviewed)
- [ ] Toast layer and progress overlay

## 7. Extra Payments tab

- [ ] Extras table, month navigation, totals
- [ ] Add extra payment dialog
- [ ] Edit extra payment dialog
- [ ] Cancel extra payment dialog
- [ ] Status chips, links back to the run
- [ ] Empty state

## 8. History (Audit) tab

- [ ] Audit list, action labels, actor/time
- [ ] Detail expansion
- [ ] Empty state

## 9. Shared primitives used across the tab

- [ ] Floating Dropdown (label notch, search, empty, disabled)
- [ ] TextInput (label, prefix, hint, invalid, disabled)
- [ ] InfoTip popover (table, art, captions)
- [ ] Modal shell (title, hint, actions, error, saved mark, backdrop)
- [ ] Buttons: primary, secondary, quiet, danger
- [ ] Status pills and count chips
- [ ] Toasts (success/error), spinners, skeletons

## 10. Typography inventory (measured live, Runs tab)

| Element | Size | Weight | Notes |
|---|---|---|---|
| Page title | 28px | 700 | |
| Page lede | 14px | 400 | |
| Tab label | 14px | 600 | active vs idle not differentiated by weight |
| Month / panel title | 28px | 600 | same size as page title, one weight lighter |
| Section heading (History) | 22px | 600 | |
| KPI value | 28px | 600 | tabular figures |
| KPI label | 12px | 500 | |
| Meta line | 14px | 400 | |
| Action button | 12px | 500 | 36px tall |
| Strip title | 14px | 600 | |
| Helper text | 12px | 400 | |
| Overdue banner | 12px | 500 | |
| Table header | 11px | 600 | 0.06em tracking, uppercase |
| Table cell | 14px | 400 | |
| Status pill | 11px | 500 | |
| Dialog title | 15px?(token missing) | 700 | `--font-size-md` is **not defined** |
| Dialog hint | 14px | 400 | |

Known smells:

- `--font-size-md` does not exist in `tokens.css` but is used in 8 places (2 in payroll: override card title, confirm title) — they silently inherit.
- 9px raw size for the override avatar initials (below the 11px floor).
- Page title 28/700 and month title 28/600 compete at the same size.
- Five sizes under 16px (11, 12, 14, 15?, 16) plus 18/22/28.
- Tab labels never change weight between active and idle.
- Buttons are 12/500 while table cells and hints are 14/400.
- `font-variant-numeric: tabular-nums` is applied to KPI values and money, not consistently to all money columns.
