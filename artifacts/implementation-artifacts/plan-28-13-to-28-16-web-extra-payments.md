---
title: '28-13..28-16 — Extra payments in the web console (one plan, one release)'
type: 'frontend (+ one small additive backend change)'
created: '2026-12-04'
status: 'built 2026-12-04 — awaiting owner browser check (then tests, /bmad-code-review, commits)'
category: 'WEB (+ BE pre-step owned by 28-14)'
repos: 'fenzit-be (pre-step, deploys first), fenzit-web (console)'
stories:
  - '28-13 Extra Payments tab: add, recover, edit, cancel (XP-1, XP-3, XP-4 web slices)'
  - '28-14 Extra Payments tab: repeat every month (XP-9 web slice)'
  - '28-15 Salary Runs and payslip show extra payments (XP-5, XP-6 web slices)'
  - '28-16 Extras card on the employee profile (XP-7)'
context:
  - 'epics.md §Stories 28-13..28-16, Part B FR1–FR32, NFR1–NFR5'
  - 'specs/XP-1, XP-3, XP-4, XP-5, XP-6, XP-7, XP-9'
  - 'BE contracts as shipped: plan-28-7..plan-28-12 (fenzit-be 6033223..9154c5e)'
  - 'modern-web-guidance guides retrieved 2026-12-04: dialog, prevent-page-scroll-under-modal-dialog, menu, validate-input-after-interaction, accessible-error-announcement, responsive-table, declarative-dialog-popover-control'
---

# Plan — extra payments in the web console (28-13..28-16)

## Owner decisions for this session (2026-12-04)

| # | Decision |
|---|---|
| O1 | **One plan, one review, one release.** 28-13..28-16 are planned, reviewed, built and shipped as one fenzit-web change. 28-13 and 28-15 had to ship together anyway (F-6). Process: plan review, build, owner checks in the browser, tests, one `/bmad-code-review`, then one commit (with consent). |
| O2 | **Web payslip = rows only.** No new payslip screen. An Applied recovery row (tab and profile card) shows what was recovered and what carried, from `recoveredAmount`. The PDF and the app already carry the payslip lines (28-12, 28-17). |
| O3 | **Leaver flag: fix the backend first.** `employeeLeftOn` only looks at the exit date. A small additive BE change adds a plain sentence for the membership-level reasons the run skips a line: inactive or not an employee, left before the month, no joining date, joins after the month (see §BE for what is not covered). It deploys before the web. |
| O4 | **First salary month on the divisor card.** One quiet line, hidden while the value is null. |

## Scope and layer decisions

| Concern | Layer | Why |
|---|---|---|
| Why a staged line will be skipped (left, inactive, no joining date, joins later) | **BE** (`offcycle-rows.ts`, `offcycle-validation.ts`) | The run decides who it skips; the reason must come from the same facts, not a web guess. Additive field. |
| Every money rule (sign, acknowledgment, recovery more than pay, duplicates, salary-month-only, run in progress, lock) | BE (shipped 28-7..28-12) | The web shows BE copy verbatim; it never re-implements a refusal. |
| The "extras more than monthly salary" warning (FR10, D4) | WEB action | Advisory only, decided web-side in 28-8. Computed in the route action (not in render, no `useEffect`). |
| Tab, dialogs, row actions, notice, card, history labels | WEB | Presentation. |

## Ledger pickup (`deferred-work.md`)

| Line | Item | Decision |
|---|---|---|
| 1302 | Off-cycle writes not in the console; `MemberRow.membershipId` | **Fix now** (28-13). Closes. |
| 1304 | `Dropdown` Escape closes the parent `<dialog>` | **Fix now** (28-13): `event.preventDefault()` in the Escape branch. Closes. |
| 1803 | History labels for `offcycle_repeat_staged` / `offcycle_repeat_cancelled` | **Fix now** (28-14), plus `offcycle_skipped` and `recovery_carried` from 28-12, which also have no label. Closes. |
| 1804 | Leaver flag only checks `exit_date` | **Fix now** in BE (O3) for the four membership reasons. Closes; the run-level reasons left out are accepted below (§BE). |
| 1805 | Stop reading `confirmation.stagedOffCycleLines` | **Fix now** (28-15). Field made optional in the web type and never rendered. Closes; a later BE change may drop the key. |
| 1809 | `RunsPanel.tsx` is 574 lines | **Fix now** (28-13): extract `RunsMonthCard.tsx` (`MonthCard`, `InFlightLine`, `RunCard`, `LooseEnds`, ~225 lines), `RunsSummaryCard.tsx` (~100), `RunsHistoryCard.tsx` (~80); remove `OffCycleList`. `RunsPanel.tsx` ends at ~180 lines. Closes. |
| 1810 | `firstSalaryMonth` never shown | **Fix now** (O4). Closes. |
| 28-9 defer | Removal refusal drops the maximum | **Accept:** a wording change in the BE; the web shows it verbatim. |
| 28-10 defer | Group patched across employees writes one audit row per employee | **Accept:** History shows each row correctly; rare edge. |
| 28-10 defer | 12-month batch takes 1–2.4 s | **Accept:** the dialog shows "Saving…" and holds its dismissals while busy; `apiFetch`'s 30 s timeout covers it. |
| 28-11 defer | No web copy for `PAYROLL_EXTRAS_NOT_IN_RUN`; blocking lines not listed | **Fix now** (28-15): catalog entry; the notice links to the tab filtered to the month, which lists them. |
| 28-12 defer | `extrasNote` always an object; carried extra labelled "Recovery (month)" | **Accept** for the web: O2 means the web reads `recoveredAmount` only. 28-17 owns the app side. |

## BE pre-step (fenzit-be) — `runSkipReason` on the line view

Deploys **before** the web. Additive, no migration.

- `OffCycleLineView` gains `runSkipReason: string | null`. It is set only on a **Staged** line, in this order, using the line's month:
  1. membership `role !== 'employee'` or `status !== 'active'` → "{Name} is no longer an active employee."
  2. `exit_date` before the 1st of the month → "{Name} left on {d Mon yyyy}." (same condition as today's `employeeLeftOn`)
  3. `join_date` null → "{Name} has no joining date. Add it on their profile."
  4. `join_date` after the last day of the month → "{Name}'s joining date is {d Mon yyyy}, after {Month yyyy}." (copy changed in BE review)
  5. otherwise `null`.
  `{Name}` falls back to "This employee" when the name is null. **When the employee ref itself is missing (the names read failed), the result is `null`** — never a guessed reason. Use the BE's existing day/month label helpers (`monthLabel`; reuse the day formatter the PDF or lock copy uses).
  Order note: the run checks inactive → join date → structure → window; the DB check `exit_date is null or join_date is not null` makes the plan's order give the same answer.
- `EmployeeRef` gains **required** `role`, `status`, `joinDate`, so tsc finds every caller:
  - `employeeNames` (`offcycle-rows.ts`) also selects `role, status, join_date` (same single tenant-scoped read).
  - `loadActiveEmployee` (`offcycle-validation.ts`) also selects `join_date` and returns `role`, `status`, `joinDate` — it feeds `toView` on create, update and repeat create (`payroll-offcycle.service.ts:149`, `offcycle-update.service.ts:284`, `offcycle-repeat.service.ts:187`). Without this, a just-created line would read "has no joining date".
- `employeeLeftOn` stays unchanged (older consoles, the shipped specs).
- New pure function `runSkipReason(...)` next to `employeeLeftOn` in `offcycle-repeat.ts`, so `toView` stays small.
- **Not covered, accepted with reason** (review #2):
  - `not_configured` (no structure for the month): create/edit refuses a line with no structure, so it appears only if a structure is deleted later.
  - `never_enrolled` (no attendance enrolment covers the month) and `empty_window`: both need month-level attendance reads per list. The run summary already names these per employee after a run (orphan copy, §28-15), and the lock refusal names the lines. Not worth a heavy list read.
  - The run keeps one membership per `user_id`: inert while an employee has one membership per tenant.
- DTO doc updated. Tests (later): each of the four reasons, an Applied line (null), a missing ref (null), the boundary dates (exit on the last day of the previous month, join on the last day of the month), and a create response for an active employee with a join date carries `runSkipReason: null`.

## Web — files

New files stay under ~300 lines, each component with its own `.module.css`.

| File | Change |
|---|---|
| `features/admin/extrasApi.ts` (new) | `OffCycleLineView` (moved from `payrollRunApi.ts`, full BE shape: `employeeUserId`, `acknowledged`, `updatedAt`, `repeatGroupId`, `repeatSummary`, `employeeLeftOn`, `runSkipReason`, `recoveredAmount`), `fetchExtras(token, month, membershipId?)`, `createExtra(token, body, idempotencyKey)` → `OffCycleLineView \| { lines }`, `updateExtra`, `cancelExtra` (`apiFetch<void>`), `cancelRepeatGroup` (`apiFetch<void>`). |
| `features/admin/extrasMath.ts` (new) | Pure: `parseSignedMoney(text)` (accepts "-" and "−" U+2212, strips commas like `normalizeMoney`, ≤ 2 decimals, non-zero → number); `extrasTotals(lines)` → earnings, recoveries, net, carried (integer paise); `recoveryNote(line)` (see 28-15); `rowState(...)`; `structureMonthlyTotal(structures, month)` = pick the revision effective for the month, then `totalMonthly(lines)` (moved out of `ProfilePayrollPanel`, which keeps its own "latest revision" choice and imports only `totalMonthly`); `repeatPreview(firstMonth, count, amount)`. |
| `features/admin/extrasLoaders.ts` (new) | `loadExtrasTab` (see Loader). |
| `features/admin/extrasAction.ts` (new) | Intents `extra-add`, `extra-edit`, `extra-cancel`, `extra-cancel-group` and the `ExtrasActionResult` type. `payrollAction.ts` gains only a one-line delegate (`isExtrasIntent`), like `isRunIntent`. |
| `features/admin/extrasErrors.ts` (new, small) | The dialog's own fallback copy map for every code the four routes return (see Refusals). Never falls through to the shared run-oriented copy. |
| `components/payroll/ExtrasPanel.tsx` (new) | The tab. |
| `components/payroll/ExtrasTable.tsx` (new) | The shared row renderer and totals (tab and profile card). |
| `components/payroll/ExtraDialog.tsx` + `ExtraForm.tsx` (new) | Dialog shell and the keyed form (the form owns its `useFetcher`, see Dialog). |
| `components/payroll/ExtraCancelDialog.tsx` (new) | Cancel one line / cancel remaining months. |
| `components/payroll/StagedExtrasNotice.tsx` (new) | 28-15 notice on Salary Runs. |
| `components/payroll/RunsMonthCard.tsx`, `RunsSummaryCard.tsx`, `RunsHistoryCard.tsx` (new) | Moved out of `RunsPanel.tsx` unchanged, except the orphan and stale copy (28-15). |
| `components/payroll/OffCycleList.tsx` + css | **Deleted.** |
| `components/employee/ProfileExtrasCard.tsx` (new) | 28-16. |
| `features/admin/employeeProfilePayrollLoader.ts` (new) | The profile's payroll-tab branch moved out of `employeeProfileLoaders.ts` (422 lines today), plus the `extras` slices. |
| `pages/AdminPayrollPage.tsx`, `payrollLoaders.ts` | Tab `{ value: "extras", label: "Extra Payments" }` after Salary Runs; `PayrollTab` + a one-line dispatch to `loadExtrasTab` (no new logic in `payrollLoaders.ts`, 326 lines). |
| `pages/AdminEmployeeProfilePage.tsx` (396 lines) | Only the card mount (≤ 5 lines); no new logic there. |
| `payrollRunLoaders.ts`, `RunsPanel.tsx`, `RunsLockCard.tsx` | Drop `offCycleLines` (read, prop, staged list in the lock dialog and receipt); render `StagedExtrasNotice`. |
| `payrollRunApi.ts` | `LockView.confirmation.stagedOffCycleLines` becomes optional and unread; the off-cycle section moves to `extrasApi.ts`. |
| `payrollViews.ts` | `PayrollMonthStatusView.stagedExtras?: { count: number; notInLastRun: number }` (optional: an older BE sends none → no notice). |
| `companyApi.ts` | `MemberRow.membershipId: string`. |
| `employeeProfileApi.ts` | `EmployeeProfile.membershipId: string` (verified: `getMember` spreads `CompanyMember`, `members.service.ts:346-369`). |
| `components/Dropdown.tsx` | Escape: `event.preventDefault()` before closing (ledger 1304). |
| `components/payroll/AuditPanel.tsx` | Labels for `offcycle_repeat_staged` ("Repeating extra payment added"), `offcycle_repeat_cancelled` ("Repeating extra payment cancelled"; detail from `months`, `total`, `label`), `offcycle_skipped` ("Extra payment skipped by the salary run"), `recovery_carried` ("Recovery carried to the next salary"). Both run rows have `targetUser: null`: the detail line names the employee by looking up `details.membershipId` in members (now on `MemberRow`), else "An employee"; skip `reason` codes map through the same labels as `RunsPanel`'s `SKIP_LABELS` (shared, not copied). Rename `offcycle_staged` from "Extra payment waiting" to "Extra payment added". If AuditPanel's loader has no members, add the members read to it as its own slice. |
| `components/payroll/DivisorCard.tsx` | "Salary in Fenzit starts from {Month yyyy}." when `firstSalaryMonth` is set (O4). |

## 28-13 — the Extra Payments tab

### Loader (`loadExtrasTab`)

- Reads in parallel: `fetchCurrentMonthStatus` (salary month, `runnableMonth`), `fetchMembers` (a `Slice`). A failed or malformed salary-month read fails the tab (the Runs tab rule; the web never uses its own clock).
- Month = `?month=` when it matches `YYYY-MM`, else the salary month (XP-7 AC5: malformed falls back silently).
- Then in parallel: `fetchExtras(month)` (the whole company's month; the filter is client-side so the unfiltered and filtered totals come from one read) and, when month ≠ salary month, `fetchMonthStatus(month)` for `locked`. Each is a `Slice` settled on its own.
- `?employee=<userId>` resolves against members: a member with `role === "employee"` and status `active` or `deactivated` is the filter; anything else (unknown, other company, removed, invited, an admin) gives `employeeNotFound: true` and no filter.
- **Members read failed:** the list still renders from the line view (`employeeName`; null → "Unknown employee"); Add is disabled with "Could not load the employee list. Reload the page to add an extra payment."; `employee=` reads as not found.
- Rows are filtered on `line.membershipId === filter.membershipId` (never `employeeUserId`, which is null when the BE names read fails).
- Returns `{ tab: "extras", month, salaryMonth, monthLocked, lines, members, filter: MemberRow | null, employeeNotFound, isOwner }`.

### Panel

- Lede: "One-off pay or recovery for one employee in the salary month."
- **Month nav:** "‹ Previous" / month heading / "Next ›" links (the profile Attendance tab idiom). When not on the salary month, a "Back to {salary month}" link. The links keep `employee=`.
- **Filter chip:** "Showing {Name}" with a "Show everyone" link (clears `employee=`). `employeeNotFound` → status line "We could not find that employee. Showing all employees."
- **Add (XP-1 AC14):** the "Add extra payment" button is always shown and is **disabled** (not hidden) when month ≠ salary month, the month is locked, or members failed; the reason sits next to it and is linked with `aria-describedby`: locked → "{Month yyyy} is locked."; other month → "Extra payments can only be added to {salary month}." With a filter, Add opens with that employee chosen only if they are active.
- **States:** loading = the page's `RegionTableSkeleton`; failed read = `LoadFailed`; empty = "No extra payments for {Month yyyy}." (with the filter: "No extra payments for {Name} in {Month yyyy}.").
- **Table (`ExtrasTable`)** — semantic `<table>` with `<th scope="col">`, stacked at 360 px with the label-per-cell pattern from `responsive-table`. Columns: Employee, Reason, Amount, Status, Actions.
  - Amount: `fmtMoney` with a minus for a recovery, plus a "Recovery" / "Earning" word (not colour only). A ticked wage line shows "PF applies".
  - Status: "Staged" / "Applied".
  - Under the reason: repeat badge "Repeats until {lastMonth}" (28-14); `runSkipReason` (28-14); recovery note (28-15).
  - Actions (inline buttons, see Accepted deviations), from `rowState`:
    - Staged in an unlocked month: **Edit**, **Cancel**.
    - `repeatSummary.stagedLeft > 0`: **Cancel remaining months**.
    - Applied (any month): **Fix with a new line** whenever the salary month is unlocked, members loaded and the employee is an active member. It opens Add on the **salary month** with that employee chosen; the dialog's Month text shows the salary month, not the viewed month. Otherwise the XP-4 AC3 hint sentence without a button.
    - Each button's accessible name carries the row: "Edit Diwali bonus for Ravi Kumar" (visible text stays "Edit"; `aria-label` built from label + name).
- **After a cancel**, focus goes to the table's heading (`tabIndex={-1}`), and a polite status region says "Cancelled {reason} for {Name}." / "Cancelled {n} remaining months of {reason}."
- **Totals** under the table for the rows shown: Earnings, Recoveries, Net (signed), and "Carried to the next salary" when non-zero. The same function feeds the profile card.

### Add / edit dialog (`ExtraDialog` + `ExtraForm`)

Native `<dialog>` with `showModal()`; the guide's scroll lock (`html:has(dialog[open]:modal) { overflow: hidden }`, only if the existing dialogs do not already have it; check `JobSettingsDialog.module.css` first). Focus returns to the opener on close. Esc and backdrop are held while a save is busy (the `OverrideDialog` idiom).

- **Fetcher scope (review #8):** `ExtraForm` is keyed (`key={openCount}`; "Add another" bumps it) and calls `useFetcher()` **inside** itself, so a reopened dialog never shows the last result. Same for the cancel dialog's form. Save is disabled while `fetcher.state !== "idle"` (no double submit).
- Fields: **Employee** (`Dropdown`, roster = role employee + status active; in edit, the current employee is added if not in the roster), **Month** (shown text, not a field), **Reason** (`TextInput`, `maxLength=80`, trimmed), **Amount (₹)** — `type="text"` with `inputMode="text"` (iOS's decimal keypad has no minus key, review #7), parsed by `parseSignedMoney` (leading "-" or "−", commas stripped, ≤ 2 decimals). The sign word "Earning"/"Recovery" next to it is linked with `aria-describedby`. The action posts a JSON number.
- Hidden fields: `membershipId`, `employeeUserId` (advisory, for the over-salary read only), `idempotencyKey`, `month`, and in edit `lineId` and the saved amount.
- Positive amount: checkbox "This is salary owed from an earlier month (PF applies)", off by default, hint "Leave this off for a bonus, incentive or overtime." Hidden for a negative amount.
- Negative amount: checkbox "I confirm the company is responsible for this deduction." Save is disabled until it is ticked. In edit, required only when the amount is negative **and** differs from the saved amount (the BE re-asks only then, `offcycle-update.service.ts:84-88`).
- Validation after interaction (`validate-input-after-interaction`, `accessible-error-announcement`): field messages appear after blur or the first Save, `aria-invalid` set only then. Copy: reason empty → "Enter a reason."; amount empty/zero/not a number/more than 2 decimals → "Enter an amount, like 5000 or -500. It cannot be zero."
- **Repeat (28-14, add only):** checkbox "Repeat every month" under Month; when ticked, number field "For how many months" (2–12, `inputMode="numeric"`), error "Choose 2 to 12 months." Preview line: "6 lines: November 2026 to April 2027, ₹12,000.00 in total." (signed total, minus for a recovery — deviation 6).
- **Idempotency (NFR3, AC6):** a key is minted with `crypto.randomUUID()` when the form mounts; a retry after an error or timeout reuses it; "Add another" remounts the form, which mints a new key. The action sends it as `x-idempotency-key` on POST only. **On `IDEMPOTENCY_KEY_REUSED` (422)** — a timed-out save that did commit, then retried with changed values — the form mints a new key, keeps the typed values, and says "This may already be saved. Check the list before saving again."; the list revalidates.
- **Over-salary warning (FR10, XP-3 AC6–7):** in the action. On `extra-add`/`extra-edit` with a positive amount and no `confirmOver=true`: read `fetchStructures(token, employeeUserId)` and `fetchExtras(month, membershipId)`, sum the positive amounts (excluding the line being edited) plus the new amount, compare with `structureMonthlyTotal(structures, month)`. If more, return `{ state: "confirm", message: "Extras this month (₹X) are more than {name}'s monthly salary (₹Y). Save anyway?" }` without saving. The dialog shows **Save** (re-posts with `confirmOver=true`, same key) and **Go back**. If a read fails, `employeeUserId` is missing, or there is no usable total, skip the warning and save. For a repeat, check the first month only.
- **Refusals:** shown in a `role="alert"` region inside the dialog. The BE message is shown verbatim when present; otherwise the dialog's own map (`extrasErrors.ts`) covers every code the four routes return: `VALIDATION_ERROR`, `RESOURCE_NOT_FOUND` ("This extra payment no longer exists. The list has been refreshed."), `DUPLICATE_RESOURCE`, `PAYROLL_MONTH_LOCKED`, `PAYROLL_NOT_SALARY_MONTH` ("Extra payments can only be added to the salary month."), `PAYROLL_RUN_IN_PROGRESS`, `OFFCYCLE_LINE_CHANGED`, `RECOVERY_MORE_THAN_PAY`, `IDEMPOTENCY_KEY_REUSED`. `PAYROLL_EXTRAS_NOT_IN_RUN` goes in the shared `errorMessages.ts` (lock refusal).
  - `DUPLICATE_RESOURCE`, **single add and edit only:** the action looks up the clashing line in the month's lines (same membership, case-insensitive trimmed label, excluding the line being edited); if Staged, the result carries `existingLineId` and the dialog offers **Open the existing line**; if Applied or not found, the BE copy stands and Reason gets focus. For a **repeat**, the BE copy is shown as is and Reason gets focus (the clash may be in any month).
  - **Network failure or timeout** = `error instanceof ApiError && error.status === 0` (`services/api.ts:150`): "Could not save. Check your connection and try again." The typed values and the key are kept.
- **Success (add):** "Saved. {Name}'s {reason} is staged for {Month}." (repeat: "Saved {n} months, {first} to {last}.") with **Add another** (keeps employee, clears reason and amount, focuses Reason) and **Close**. The list refreshes through revalidation. **Success (edit):** the dialog closes.

### Cancel dialog (`ExtraCancelDialog`)

Modal `<dialog>`; the safe button ("Keep it") has focus first. One line: "Cancel {Name}'s {reason} ({amount}) for {Month}?" Group: "Cancel the {stagedLeft} remaining {reason} lines, from {nextStagedMonth}? Lines already paid stay." (`stagedLeft = 1`: "Cancel the remaining {reason} line for {nextStagedMonth}?"). Never names `lastMonth` here (it can be an Applied month, review #10). A 404 on **either** cancel (single or group) is treated as already cancelled: the dialog closes and the list refreshes. Other errors verbatim in the dialog.

### Action (`extrasAction.ts`)

`requireConsoleRole(request, ["owner"])` (same as runs). Parse and re-check the shapes the web sends (uuid ids, `YYYY-MM`, amount via `parseSignedMoney`, label 1–80 after trimming, repeat 2–12) and return the plain copy above if malformed; the BE stays the guard. Results are `{ kind, state: "done" | "error" | "confirm", message?, code?, existingLineId?, saved? }`.

## 28-14 — repeat every month

Covered above: the repeat option and preview, the "Repeats until" badge, "Cancel remaining months", the `runSkipReason` line with Cancel offered (a Staged future line in an unlocked month is cancellable), the BE pre-step, and History labels. Later repeat months are visible by moving the month nav forward.

## 28-15 — Salary Runs and payslip figures

- **`StagedExtrasNotice`** above the month card, salary month only, from the salary month's own status (`current`). `role="status"`, decorative icon `aria-hidden`, a router `Link` to `?tab=extras&month={salaryMonth}`. Nothing when `count` is 0 or `stagedExtras` is absent.
  - `notInLastRun === 0`: "{n} extra payment(s) staged for {Month yyyy}. They will be included when you run {Month}."
  - `notInLastRun > 0`: "{n} extra payment(s) added after {Month yyyy} was calculated. Run {Month} again to include it/them, or cancel any for employees who have left." (`n` = `notInLastRun`).
  - Singular/plural exact (AC9).
- **Lock card:** the dialog's and the receipt's staged lists are removed; the lock refusal shows through `lockBlockedReason` as today.
- **Run summary orphans** (`RunsSummaryCard`), copy by the orphan's skip reason:
  - inactive, left, or empty window → "{Name} — "{label}" {amount}. The salary run skipped this employee. Cancel this extra payment before locking the month."
  - missing join date, not enrolled, no structure → "{Name} — "{label}" {amount}. The salary run skipped this employee ({reason label}). Fix their record and run again, or cancel this extra payment."
  - Each with a link to the Extra Payments tab. The stale "waiting for the next salary calculation" line (`RunsPanel.tsx:441-443`) is rechecked against S4 and reworded or removed.
- **Recovery note (O2, review #4)** — `recoveredAmount` is a positive total while a recovery's `amount` is negative. In paise, with `owed = |amount|`, on an Applied recovery:
  - `recoveredAmount === null` → nothing.
  - `recoveredAmount >= owed` → "Recovered in full."
  - `recoveredAmount === 0` → "Nothing recovered this month. ₹{owed} will be recovered from the next salary."
  - otherwise → "₹{recovered} recovered. ₹{owed − recovered} will be recovered from the next salary."
  Totals gain "Carried to the next salary" (sum of the carried parts).

## 28-16 — Extras card on the employee profile

- Loader (`employeeProfilePayrollLoader.ts`): month = profile `?month=` if valid, else the salary month from `fetchCurrentMonthStatus`. Slices settled independently: `extras = fetchExtras(month, member.membershipId)`, `extrasMonth = { salaryMonth, locked }` (`fetchMonthStatus` only when month ≠ salary month). A failure blanks the card only.
- `ProfileExtrasCard` (`SectionCard` "Extra payments", subtitle "One-off pay or recovery outside the salary structure."): month nav links (`?tab=payroll&month=`), `ExtrasTable` in **card mode** (no Edit, no Add, no Fix; **Cancel** and **Cancel remaining months** on Staged lines of an unlocked month), totals, and a "Manage extra payments" link to `/admin/company/payroll?tab=extras&month={month}&employee={userId}`.
- Reach: active and deactivated employees. A **removed** employee's profile does not load (`GET /members/:userId` leaves removed members out), so their orphan is cancelled from the tab, where the line still carries `employeeName` (XP-7 AC7, review #9).
- Cancel posts with a `useFetcher` form, `action="/admin/company/payroll"` (the payroll route action owns the intents); the profile route's `shouldRevalidate` refreshes on any `formMethod` (`routes.tsx:315-326`).
- States: loading = a **card skeleton** (XP-7 AC6; the existing `SectionCard` skeleton pattern) while the payroll tab loads; empty "No extra payments for {Name} in {Month yyyy}."; failed `LoadFailed` for the card only.

## Accepted deviations from the specs (with reasons)

1. **XP-1 AC2 "the lock dialog still lists staged lines"** — superseded by S4/XP-5: the lock is refused while a staged line exists, so the list cannot appear; the notice replaces it.
2. **XP-7 AC3 "a Staged line in a locked month offers Cancel"** — S4: a locked month never holds a Staged line. Cancel is offered on Staged lines of unlocked months.
3. **XP-4 row actions as a `popover` menu** — inline buttons instead. The console has no popover menu yet, the `menu` guide needs `focusgroup` and `commandfor` (not Baseline Widely), and a row has at most three actions. Buttons wrap in the stacked 360 px layout.
4. **XP-7 month picker `type="month"`** — Previous/Next links (existing console idiom) instead; Baseline-safe.
5. **XP-5 AC1 copy** extended for `notInLastRun` with the cancel hint, matching the BE lock refusal sentence.
7. **XP-7 AC6 "card skeleton"** (reverts the review-#16 patch) — a month change on the profile re-runs the whole payroll tab's loader, so the existing tab skeleton is the honest loading state; a card-only skeleton would show stale structure and payslip cards as fresh.
6. **XP-9 AC2 preview total unsigned** — the plan shows a signed total ("−₹12,000.00 in total" for a recovery). An unsigned total would read a recovery as pay.

## Review triage (2026-12-04, fresh-context adversarial review)

| # | Finding | Decision |
|---|---|---|
| 1 | Write responses lack role/status/join date → false "no joining date" | Patch (§BE: `loadActiveEmployee`, required fields, null ref → null) |
| 2 | `never_enrolled` (and others) not covered | Accept with reason (§BE); O3 and ledger 1804 reworded |
| 3 | Two extractions leave `RunsPanel` ~395 lines | Patch (also `RunsMonthCard`) |
| 4 | Recovered/carried sign error | Patch (§28-15 recovery note) |
| 5 | Network error is `ApiError(0)` | Patch |
| 6 | `IDEMPOTENCY_KEY_REUSED` and double submit | Patch |
| 7 | No minus key on iOS decimal keypad | Patch (`inputMode="text"`, U+2212, commas) |
| 8 | Fetcher result leaks across opens | Patch (fetcher inside the keyed form) |
| 9 | Removed employee's profile cannot load | Patch (cancel from the tab) |
| 10 | Group copy may name an Applied month | Patch (copy from `nextStagedMonth` only) |
| 11 | Retried single cancel 404 | Patch |
| 12 | Over-salary read needs userId; structure total by month | Patch |
| 13 | Duplicate lookup wrong for repeat | Patch |
| 14 | Error catalog gaps / wrong fallbacks | Patch (`extrasErrors.ts`) |
| 15 | Existing files over ~300 lines | Patch (profile payroll loader split; one-line delegates) |
| 16 | Undeclared copy deviations | Patch: Add disabled (spec), card skeleton (spec); signed total accepted (deviation 6) |
| 17 | "Fix with a new line" never shown on past months | Patch |
| 18 | History names for run-written rows | Patch |
| 19 | Members read failure; filter field | Patch |
| 20 | Accessible names, focus after cancel, status | Patch |
| 21 | Orphan copy always "Cancel" | Patch (copy by reason) |

## Build notes (2026-12-04)

- **fenzit-be** (uncommitted): `runSkipReason` in `offcycle-repeat.ts`, `EmployeeRef` required `role/status/joinDate` (`offcycle-rows.ts`, `offcycle-validation.ts`), `dayLabel` in `common/month-label.ts`, DTO doc. Typecheck clean; 555 payroll tests pass.
- **fenzit-web** (uncommitted): as §Web — files, plus `ExtraFormParts.tsx` (form foot, to keep `ExtraForm.tsx` at 270 lines) and `ExtrasMonthNav.tsx` (shared by tab and card). `RunsPanel.tsx` 574 → 158 lines; `RunsMonthCard` 244, `RunsSummaryCard` ~120, `RunsHistoryCard` 86, each with its own CSS module split from `RunsPanel.module.css`. `employeeProfileLoaders.ts` 422 → 372 (payroll branch moved out; the rest is untouched tabs — **accept**, next time the file is touched for another tab).
- Scroll lock: `:global(html):has(.dialog[open])` in the two new dialog modules (no existing dialog had one).
- `fetcher.Form` posts carry `action="/admin/company/payroll"` everywhere, so the tab and the profile card share one action.
- Two existing tests changed because 28-15 changed their requirement (the Runs tab no longer reads or lists extra payments): `AdminPayrollPage.runs.test.tsx` ("says staged extra payments wait…") and `payrollRunLoaders.test.ts` (asserts no off-cycle read). The test kit's `offCycleRow` gained the full line shape.
- Gates: `bun run test` 1799 pass, typecheck, lint, `check:styles`, `fmt --check` all clean. A throwaway render smoke test (deleted) covered the tab rows, notes, dialogs, a cancel DELETE and the Runs notice.

## BE code review (2026-12-04, `/bmad-code-review`, before the BE commit)

Four layers (blind, edge-case, verification-gap, acceptance) on the fenzit-be diff only. Triage:

- **Fixed now**
  - Empty or blank name gave copy with no subject → `facts.name?.trim() || 'This employee'` (the `lock-gate.ts` idiom).
  - Check order now matches the run: inactive → no joining date → left before the month → joining date after the month. The DB checks (an exit needs a join; exit ≥ join) make the old order give the same answer, but the doc comment now tells the truth.
  - "joins on …" went stale for a past month → "{Name}'s joining date is {d Mon yyyy}, after {Month yyyy}." (§BE step 4 copy changes to this.)
  - `dayLabel` duplicated the PDF's `humanDate` → `humanDate` now calls `dayLabel` (one day formatter, in `common/`).
- **Accepted (reasons)**
  - `dayLabel` on a malformed date: `join_date`/`exit_date` are DB `date` columns, always `YYYY-MM-DD`. Inert.
  - Hand-coded window instead of `payableWindow(...)`: the copy needs to know which edge failed; the DB checks make the two tests complete. `monthEnd` is shared with the run.
  - "No longer an active employee" for an invited or non-employee membership: a line can only be added for an active employee (`loadActiveEmployee`), so "no longer" is true.
  - `role`/`status` as `string`: matches the existing selects; polish.
  - Duplicate memberships per user, structure and enrolment skips: already accepted in §BE.
  - `employeeLeftOn` kept beside `runSkipReason`: deliberate (§BE, older consoles); removal is a later three-step change if ever wanted.
  - Write paths still accept a line the run will skip: out of scope (the line can become skippable after it is added, so the warning is the contract).
- **Owned by this story's test step** (§Tests): `runSkipReason` table tests incl. boundaries, `dayLabel`, a list-path test with `join_date` on `memberRow` in `offcycle-test-builder.ts` (today's fixture has none, so its staged lines read "no joining date").

## BE code review, round 2 (2026-12-04, `/bmad-code-review`, F-01 count + F-06 wording)

Four layers (Blind, Edge Case, Verification Gap, Acceptance Auditor) on the 10-file uncommitted BE diff. No decision-needed findings. 4 patch, 4 accepted, 11 dismissed after reading the code.

### Review Findings

- [x] [Review][Patch] Swagger text for `stagedExtras.notInLastRun` is stale: it still says "the same count once the month has a completed run". It now means lines added after the last completed run (`count - notInLastRun` were skipped). [`src/payroll/dto/payroll-settings.dto.ts:63`]
- [x] [Review][Patch] Clamp `notInLastRun` to `count` (the two counts are separate reads, so a concurrent insert could make it larger). [`src/payroll/payroll-month-status.service.ts:221`]
- [x] [Review][Patch] `countStagedExtrasNotInLastRun` has no direct test: the month-status spec only mocks it by the text `created_at >`. Add a `staged-extras.spec.ts` case for the SQL and params, a malformed result, and a thrown read. [`src/payroll/staged-extras.spec.ts`]
- [x] [Review][Patch] The error-log line in the new function is over 80 characters (Prettier) and does not say which tenant or month. [`src/payroll/staged-extras.ts:75`]

Accepted, with reasons (deferred-work discipline option 3):

- A line edited after the run keeps its old `created_at`, so it is not counted as "added after". It is still in `count` and still blocks the lock, so no money is wrong; only the reminder wording under-states it.
- "This extra payment no longer exists" is also sent for an id that never existed or belongs to another company. F-06 asked only for non-developer wording, and the web already uses the same sentence for `RESOURCE_NOT_FOUND`.
- The 404 sentence is repeated in several services instead of one constant. Small, one-line strings; a shared constant is not worth a new file.
- The field name `notInLastRun` no longer matches its meaning. Renaming is a breaking API change; the corrected Swagger text covers it for now.

Dismissed (checked in the code): a completed run with a null `finished_at` (the engine always sets it with `now()` when it marks the run completed); a line created while a run is in flight (the run engine's line fingerprint check makes that run fail, so it never completes with such a line); lock gate "disagrees" with the view (it blocks on all staged lines on purpose, 28-11); indexes (one tenant and month at a time); string-matching the SQL in a mock (covered by the new direct test); and the remaining style and process notes.

## Verification (owner, in the browser, before tests)

On Fenzit-dev with the BE pre-step deployed: add a bonus, a ticked wage line, a recovery (acknowledgment), a duplicate in another letter case, a recovery above pay, a 6-month repeat, an over-salary warning (Save and Go back), Add another, edit to negative, cancel, cancel remaining months, a filtered tab via the profile link and a bad `employee=` link, the Runs notice before and after a run, the lock refusal, History labels, the divisor card line, 360 px, a recovery typed on a phone, and keyboard-only on the dialog (Esc in the picker closes only the picker).

## Tests (after the owner confirms; named now, not written)

- `extrasMath.test.ts`: `parseSignedMoney` ("-500", "−500", "1,000.50", "0", "1.234", "--5", ""); totals exact to the paisa, empty/one/many, carried; `recoveryNote` null / 0 / partial / full; `rowState` for staged/applied × salary/other/locked month; repeat preview at 2, 12 and across the year end; structure total for a month with several effective dates.
- `extrasAction.test.ts`: every intent's malformed input; idempotency key reused on retry, sent only on POST, new key after `IDEMPOTENCY_KEY_REUSED`; over-salary at exactly the salary (no warning) and +₹0.01 (warning); structure read failure skips the warning; duplicate staged vs applied vs repeat; `ApiError(0)` copy; single and group 404 treated as done.
- `extrasLoaders.test.ts`: malformed month, `employee=` unknown/removed/invited/admin/other company, salary-month read failure, members failure (list renders, Add disabled), filter by `membershipId` with a null `employeeUserId`.
- Component tests: sign flip hides/shows the PF box and the acknowledgment; edit re-asks only when the negative amount changes; Add disabled with the right sentence on other/locked months; Add another clears, focuses and shows no old result; Save disabled while busy; Escape in the picker leaves the dialog open (`Dropdown.test.tsx`); row button names include the row.
- `StagedExtrasNotice` 0/1/many, before/after a run, absent field; `RunsLockCard` renders no staged list; orphan copy by reason; `ProfileExtrasCard` totals equal the filtered tab totals; card failure leaves the structure card.
- `AuditPanel` new labels and names from `membershipId`; `DivisorCard` first month shown/hidden.
- BE: `runSkipReason` cases listed in §BE.

## Release

1. **fenzit-be** pre-step (additive field), deploy, smoke `GET /payroll/off-cycle-lines?month=` shows `runSkipReason`.
2. **fenzit-web** one commit for 28-13..28-16 (consent first; push deploys).
No app release; no migration.

## Done when

All four stories' ACs pass in the owner's browser check, tests green (`bun run test`, `bun run typecheck`, `bun lint`, `bun run check:styles`), `/bmad-code-review` triaged, ledger lines 1302, 1304, 1803, 1804, 1805, 1809, 1810 marked resolved, sprint-status rows 28-13..28-16 updated, and the BE commit pushed before the web one.

## Web code review (2026-12-04, four layers on the web diff) — triage

**Patched (code, tests follow the requirement):** group-cancel question now reads "from {nextStagedMonth}" and never names the last month, which can be a paid month (two tests had the old wording; they were wrong about the plan and were corrected); an over-salary confirm is withdrawn when amount, employee, repeat or wage changes, so "Save anyway" never confirms unwarned values; the profile loader refuses an empty `membershipId` and also filters lines by it; `parseSignedMoney` refuses odd comma grouping ("5,0" no longer saves as 50); framework copy for 401/413/429 no longer shows verbatim; `.actions` is a real table cell on wide layouts; divisor line guards `undefined`. Added tests: profile payroll loader, History labels for the new actions, shared error codes, money grouping, error copy, confirm withdrawal.

**Accepted with reason:** backdrop click on padding (the form owns the padding, so only the true backdrop is the dialog target); `Dropdown` Escape (the handler lives on the search box, which exists only while the list is open); `role="tooltip"` and no `aria-expanded` on the new InfoTip (same house idiom as `components/ui/InfoTip`; native popover needs no polyfill under the Baseline policy); `popover="auto"` not `hint` (hint is not Baseline); per-row Staged tip (one tip per row keeps the explanation next to the badge); profile month-status failure blanks the card (the BE refuses writes on a locked month); Fix offered from a past month (the BE refuses a locked salary month and says why); dialog `aria-label` static; focus after "saved" view, announcement wording, month-nav bounds (polish); duplicated `.srOnly` and card CSS (CSS Modules house rule); over-salary check stays web-side (advisory, as the plan decided); success copy from form values (it is advisory text only); idempotency key kept after a non-REUSED error (BE does not cache failures per key); `structureMonthlyTotal` uses the revision effective on the 1st (advisory warning); Repeats-until badge hidden on the last line (it would repeat the row's own month); Staged notice wording after a completed run follows the BE round-2 meaning (plan text superseded); extra error-map codes (low risk).

**Ledgered with an owner:** (1) Extras write buttons are not hidden for a non-owner admin, and the extras action requires the owner — owner: the approval story (decides who may act). (2) Orphan advice matches the skip by display name and its link drops the month — owner: next time `RunsSummaryCard` is touched (needs the BE to send a membership id). (3) Stale `payroll-journey.e2e-spec.ts` (44 of 81 legs on the old 23-x flow) — owner: next time the payroll e2e is touched.

**Known, not tested in a browser:** F-11/F-12 retest; real `:popover-open`, light-dismiss and Esc (not testable in happy-dom); `AmountTip` inside a `<label>`; R10 blocked cases and §8 AO01–AO17 not run. `ExtraForm.tsx` is slightly over the 300-line guide; `extrasMath.test.ts` and `extrasLoaders.test.ts` exceed it.
