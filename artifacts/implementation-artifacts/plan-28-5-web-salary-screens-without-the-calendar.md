---
title: '28-5 — Salary screens without the calendar (WEB)'
type: 'frontend'
created: '2026-12-03'
status: 'ready-for-dev'
category: 'WEB'
repo: 'fenzit-web (console)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md §Story 28-5'
context:
  - 'epics.md Part A: SR8, SR9, SR10, SR11 (UI), SNR1, SNR3 step 2'
  - 'plan-28-2-be-one-owner-per-company.md: `isOwner` on `/users/me` and on each member row; `OWNER_PROTECTED` (409)'
  - 'plan-28-3-be-run-the-salary-month.md: `GET/PUT /payroll/settings`, `GET /payroll/months/current`, month-status fields, `payroll.divisor_saved` audit'
  - 'plan-28-4-be-only-the-owner-locks-the-salary-month.md: `canLock`, `lockBlockedReason`, `ownerName`, `PAYROLL_OWNER_ONLY` (403), `PAYROLL_DIVISOR_CHANGED` (409)'
  - 'modern-web-guidance guides retrieved at plan time: `forms`, `accessibility`, `dialog`'
---

# Plan — 28-5 Salary screens without the calendar

## What this story does

The Salary page in the web console stops talking about a calendar and starts following the backend's one salary month.

- The **Salary Calendar tab is deleted**. Its divisor choice moves to a card at the top of **Salary Structure**: "How a day's pay is worked out" (26 days, 30 days, actual days), saved through `PUT /payroll/settings`.
- **Salary Runs opens on the backend's salary month** (`runnableMonth`). No month picker. A past month still opens from Salary History, read-only, with a "Back to {month}" link.
- Salary Runs shows the **reminder** for the salary month, the **loose ends** (pending leave requests, missing check-outs) before the run, and the **overdue** red notice.
- A **non-owner admin** sees "Only {owner name} can lock this month" in place of the Lock button. The owner sees the Lock button. The page asks the backend (`canLock`), never compares names.
- **History** keeps readable labels for the old calendar rows and shows divisor changes as old → new.
- The **"Owner" label** now means the real owner: every other company admin reads "Admin". It changes everywhere the console shows it (D10): all page heading pills, the Members table, the employee profile badge, the Employees filter chip and reports-to lines.

Backend steps 28-2 to 28-4 must be deployed first (SNR3). No app release is needed.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/frontend/fenzit-web`. Touch nothing else.
2. Bun only (`bun run …`). Exact pins. No new package.
3. **Do not write new tests.** House rule: build, the owner confirms, then tests. The only test edits allowed are the deletions and the narrow fallout edits listed in Verification.
4. Do not commit or push. Do not edit `sprint-status.yaml`. The owner commits after `/bmad-code-review`.
5. Ponytail style: the smallest change that does exactly what is listed.
6. CSS Modules only, tokens only (no raw hex, spacing or radius). Every new component file has a paired `.module.css`. Keep new files under about 300 lines. `bun run check:styles` must pass.
7. No `useEffect` for reads. No `any`. Branch on `error_code`, never on `message` text. Copy is sentence-style plain Indian English; "Employee", never "Technician".
8. Web platform patterns follow the retrieved `modern-web-guidance` guides (`forms`, `accessibility`, `dialog`). Subagent dispatch must name the skill.
9. If a **Find** text or a named symbol is not where this plan says, **stop and report**. Do not improvise.

## Ledger scan (house rule)

Scan `deferred-work.md` for items naming 28-5, "Salary Calendar", `CalendarPanel`, `calendar_saved`, the "Owner" pill, or the `Dropdown`/Members surface. At plan time the scan found nothing owned by 28-5 (the XP-3 `Dropdown` Escape fix and the `membershipId` wiring are owned by 28-13). **Step 0 repeats the scan; if an entry names 28-5, stop and report.**

## Decisions (with reasons)

| # | Decision | Reason |
|---|---|---|
| D1 | The Runs tab asks for `GET /payroll/months/current` first. `runnableMonth` from the answer is the page's month. `?month=` is honoured only to open a **past** month from History. | SR8, SNR1: the web never decides the month or reads its own clock. The old rule "newest run's month, else today's month" is deleted, along with `istToday` in this loader. |
| D2 | A month in `?month=` that is not `runnableMonth` is a **read-only view**: no Run, Calculate Again, Override or Lock, and a "Back to {salary month}" link. The reminder and loose ends show only for the salary month. | Owner answer (2026-12-03). The backend refuses those months anyway ("Lock October first"); hiding the buttons avoids dead clicks. `reminderPhase` and the counts are about the salary month, not the viewed month. |
| D3 | Run, Calculate Again and Lock are gated by the backend's `canRun` and `canLock`. When `canRun` is false the `runBlockedReason` shows as a hint in place of the button. When `canLock` is false and a run is completed and not locked, `lockBlockedReason` shows in place of the Lock button. | SR10, SNR2. Month status is the one source; the web adds no rule of its own. For an **owner**, `lockBlockedReason` shows verbatim ("not ended", "divisor changed", "run in progress"). For a **non-owner** with an `ownerName`, the web composes "Only {ownerName} can lock this month" (the 28-4 string reads "...can lock salary", so the web does not show it verbatim); with no `ownerName`, the backend reason shows. The choice is made on `me.isOwner`, never a name compare. Render order in the lock card: receipt if `lock !== null`; else the Lock button if `canLock`; else the reason. The success-dialog guard (`offerable || saved`) never looks at `canLock` for `saved`. **Accepted:** the web string and 28-4's differ in the suffix; the 403 message in a stale-page case shows the backend's own words. |
| D4 | The reminder banner text is chosen by `reminderPhase` and `isOwner`: **due** → "Run salary for {Month} — pay employees by 7 {Next month}". **awaitingLock**, owner (`isOwner`) → "Review and lock {Month} — pay employees by 7 {Next month}"; non-owner → "{ownerName} needs to review and lock {Month}". **overdue** → red notice "{Month} salary is overdue. Wages must be paid by the 7th of the month after." | Epic SR8, owner answer on the owner's own wording. The owner/non-owner choice is `isOwner`, **not** `canLock` (the owner's `canLock` is false while a state gate fails, and they must never read their own name as the one who needs to lock). If `ownerName` is empty, the non-owner line says "The company owner needs to review and lock {Month}". |
| D5 | "Divisor changed since this month was run — run again before locking" shows on the salary month's Runs card when the month has a completed run, is not locked, and `lastRunDivisor` differs from `divisorConvention` (a null `lastRunDivisor` counts as different, matching the backend's lock rule). | Epic AC. Two backend facts compared; no rule beyond the backend's own. |
| D6 | The divisor card is a `<form method="post">` with a `<fieldset>`/`<legend>`, three radios and a **Save** button. It does **not** save on change. After a save it says the new setting applies to the next run of the unlocked month. It lives at the top of the Structures panel and loads from `GET /payroll/settings`. | Owner answer. `forms` guide: 2–5 exclusive options are radios; never auto-submit on radio change. A money setting must not change on a stray click. |
| D7 | New action intent `divisor-save` posts `PUT /payroll/settings`. Saving the current value is a no-op on the backend (no audit), so the web just shows "Saved". | 28-3 contract. |
| D8 | `CalendarPanel.tsx`, the calendar and state-rules API functions, types, intents and tests are **deleted**. The loader's `calendar` tab is removed, and a stale `?tab=calendar` falls back to the first tab. | SR9. Nothing else imports them (Step 0 verifies). The BE keeps the old routes until 28-6 (410 / empty), so no ordering risk. |
| D9 | `withPayrollError` must **not** treat a 403 that carries `errorCode` `PAYROLL_OWNER_ONLY` as a dead session. It returns the error result with the backend's own message (verbatim, which names the owner). `errorMessages.ts` gets a fallback line for the code. | **Found at plan time.** Today `isAuthError` treats every 403 as session loss: `clearSession()` and a redirect to `/login`. Without this, a non-owner on a stale page who presses Lock is signed out instead of told who can lock. Fix owns at the web boundary because the backend 403 is the AC. |
| D10 | The Salary heading pill and the Members role pill read **Owner** (crown) only when `isOwner` is true, otherwise **Admin**. **Owner answer 2026-12-03: fix everywhere.** One shared `RolePill` (in `features/admin/components/`) takes `isOwner` and replaces the heading pills on Employees, Attendance, Customers, Jobs, Leave, Company and Salary, the Members table, the employee profile badge, the Employees filter chip (`AdminEmployeesPage.tsx:150`, `employeesLabels.ts:4`) and reports-to lines (`memberHierarchy.ts` `roleWord`). Pages read `isOwner` from the cached `/users/me` (`readCurrentUserCached` or the loader's `me`); members from each row. Existing tests that assert the "Owner" pill (`AdminAttendancePage.test.tsx`, `AdminJobsPage.test.tsx`, `AdminCompanyPage.test.tsx`, `AdminPage.test.tsx`) get `isOwner: true` in their `/users/me` fixtures, and `payrollStandard` `/users/me` too. Step 0 greps `"Owner"` in `src` to list every site. The internal console role value `"owner"` is **not** renamed. | Owner answer. CLAUDE.md terminology rule: internal identifiers stay; only copy changes. |
| D11 | The employee profile keeps its Deactivate button as it is (`AdminEmployeesProfilePage`: `pages/AdminEmployeeProfilePage.tsx:226-259`). **Owner answer 2026-12-03: leave it.** If an admin presses it on the owner, the backend's 409 `OWNER_PROTECTED` message shows verbatim (the profile action already does this). 28-5 maps `OWNER_PROTECTED` in `errorMessages.ts` as a fallback. The Members table has no remove control. The review's claim that no control exists was wrong; corrected here. | Honest scope. The epic line assumed a control that does not exist. See the review table. |
| D12 | `LockCard` and `isRunResult` move out of `RunsPanel.tsx` into new `RunsLockCard.tsx` (+ css). `RunsPanel.tsx` stays over the 300-line guide after the move (about 500). | The lock card changes in this story, so it moves with its change. The rest is pre-existing and accepted with this reason; **ledger owner: 28-13** (it touches the file again and splits it then). Other files already over 300 (`payrollAction.ts` 338, `payrollApi.ts` 312, `payrollLoaders.ts` 315) should shrink after the calendar deletions; the build reports if not. |
| D13 | The lock dialog's Cancel button gets focus when the dialog opens (safe action in a destructive confirmation). React's `autoFocus` does nothing on a dialog mounted closed, so call `cancelRef.current?.focus()` right after `showModal()` in the open handler (or set the attribute via a ref callback), and the title reads "Lock {November 2026}?" instead of "Lock 2026-11?". | `dialog` guide. The month label uses the existing `fmtMonthHead`. |
| D14 | Audit labels: keep `calendar_saved` ("Salary settings updated") and `state_rules_updated` as they are (SR11, they still render). Add `divisor_saved`: label "How a day's pay is worked out changed", line "From 26 days to 30 days". Unknown divisor values render as given. `month_locked` adds "Payslips issued {date}" when `details.issuedOn` is a `YYYY-MM-DD` date (rendered with `fmtDay`; it is the backend's company-local date). | SR11 and the epic AC "new divisor changes show old → new". |
| D15 | After a successful `lock-month`, the action returns `redirect("/admin/company/payroll?tab=runs&month=<locked month>")`. The locked month opens as a read-only view with the receipt and "Back to {salary month}". | Review H1: once November locks, `runnableMonth` becomes December, so without this the owner lands on an empty December page and never sees the receipt or success dialog. |
| D16 | The loose-ends block shows only when `canRun` is true, the month is the salary month, not locked, and no run completed. When `canRun` is false nothing shows; `runBlockedReason` already explains. | Review M4. |
| D17 | The page's non-salary-month flag is `viewingOther` (not "past"): any `?month=` that is not `runnableMonth`. The link reads "Back to {salary month}". A malformed `?month=` falls back to the salary month. | Review L1: a future month must not be called past. |

## Step 0 — before the first edit

1. Confirm the BE is deployed with 28-2 to 28-4: `curl` the staging or local BE `GET /payroll/months/current` and `GET /payroll/settings` (a 404 means **stop**), and `GET /users/me` carries `isOwner`. If not deployed, stop: the web must not ship first.
2. Symbol checks (each must hold, else stop):
   - `grep -rn "CalendarPanel\|fetchCalendar\|saveCalendar\|fetchStateRules\|saveStateRules\|PayrollCalendarView\|PayrollStateRulesView" src` lists only the files this plan edits or deletes.
   - `requireConsoleRole` returns `{ token, me }` or at least gives the loader the caller's `isOwner` (if not, add `isOwner` to `CurrentUser` and read it in the loader; see C3).
   - `CurrentUser` and `MemberRow` do not yet have `isOwner` (add them, optional, per 28-2 D4 style).
3. Ledger scan (see above). Also `grep -rn '"Owner"' src` and list every site D10 will change; confirm `GET /payroll/months/current` and `GET /payroll/settings` answer **200 for any company admin** (a 403 on a GET would sign the second admin out; state this as a backend contract).
4. Record `wc -l` of every file in the edit list; the build agent reports any file crossing 300 lines that was under it before.

## Edits

Paths are relative to `src/`. "Panel" means `features/admin/components/payroll/`.

### A. Types, API clients, errors (no UI yet)

- **A1 `features/admin/payrollViews.ts`**
  - Delete `PayrollCalendarView` and `PayrollStateRulesView`.
  - Replace `PayrollMonthStatusView` with: `month`, `runnableMonth`, `canRun`, `runBlockedReason: string | null`, `reminderPhase: "due" | "awaitingLock" | "overdue" | null`, `pendingLeaveRequests`, `missingCheckouts`, `divisorConvention: DivisorConvention`, `lastRunDivisor: DivisorConvention | null`, `locked`, `canLock`, `lockBlockedReason: string | null`, `ownerName: string | null`. (`cutoffDay`, `payDate`, `effectiveFrom`, `firstPayrollMonth`, `notRunnableReason` are removed from the web's view; the backend still sends the first three as null.)
  - Add `export type DivisorConvention = "fixed-26" | "fixed-30" | "calendar"` and `PayrollSettingsView { divisorConvention; firstSalaryMonth: string | null; updatedAt: string | null }`.
- **A2 `features/admin/payrollApi.ts`**: remove `fetchCalendar`, `saveCalendar`, `fetchStateRules`, `saveStateRules`. Add `fetchSettings(token, signal)`, `saveSettings(token, divisorConvention, signal)` (`PUT /api/v1/payroll/settings`, JSON body, with the file's existing timeout idiom), and `fetchCurrentMonthStatus(token, signal)` (`GET /api/v1/payroll/months/current`). Keep `fetchMonthStatus(token, month, signal)` for a past month.
- **A3 `features/admin/payrollFormat.ts`**: add `DIVISOR_WORDS` (one map: "26 days" / "30 days" / "Actual days in the month", plus the long forms used on the card) and `fmtNextMonth(month)` ("December 2026" for "2026-11") for the reminder copy. `DIVISOR_WORDS` replaces the two copies in `RunsPanel.tsx` and `CalendarPanel.tsx`.
- **A4 `features/admin/adminApi.ts`**: add `isOwner?: boolean` to `CurrentUser`. **`features/admin/companyApi.ts`**: add `isOwner?: boolean` to `MemberRow`.
- **A5 `utils/errorMessages.ts`**: map `PAYROLL_OWNER_ONLY` → "Only the company owner can lock salary.", `PAYROLL_DIVISOR_CHANGED` → "The wage divisor changed since this month was run. Run it again before locking.", `OWNER_PROTECTED` → "The owner can't be removed or changed. Contact Fenzit support to change the owner.", `PAYROLL_NOT_SALARY_MONTH` and `PAYROLL_MONTH_NOT_ENDED` → short fallbacks. (The backend's own 4xx message still wins in payroll actions.)
- **A6 `features/admin/payrollAction.ts`** (`withPayrollError`, D9): before the `isAuthError` branch, if the error is an `ApiError` with `status === 403` and `errorCode === "PAYROLL_OWNER_ONLY"`, build the error result from the body's `message` (else `messageForError`). `beActionError` today skips the body for any 403; add the same exception there. Delete the `calendar-save` and `state-rules-save` intents, their result kinds and the `errorResult` cases; add `divisor-save` (D7): read `divisorConvention` (one of the three values, else the error "Pick one of the three options."), call `saveSettings`, return `{ kind: "divisor-save", state: "done" }` or the error result.

### B. Loaders

- **B1 `features/admin/payrollLoaders.ts`**
  - `PayrollTab` and the `TABS` set lose `calendar`. A stale `?tab=calendar` falls to the default (`components`) by the existing `readPayrollTab` rule.
  - Delete the `calendar` branch and its data type, the `MONTH_SHAPE` constant and the calendar imports.
  - The `structures` branch also fetches `GET /payroll/settings` (`settle`) and returns it as `settings: Slice<PayrollSettingsView>`.
  - `isOwner` reaches the page by one route: `adminPayrollLoader` reads `me.isOwner` and adds it to every `ok` result in a wrapper (`loadRunsTab` and `loadAuditTab` signatures stay unchanged). The `failed` state needs no `isOwner` (no heading shown).
- **B2 `features/admin/payrollRunLoaders.ts`** (`loadRunsTab`)
  - Fetch `fetchCurrentMonthStatus` and `fetchRuns` in parallel. `salaryMonth = current.runnableMonth`.
  - `requested` is a valid `?month=`; `month = requested` when it is valid, else `salaryMonth`. `viewingOther = month !== salaryMonth` (D17).
  - Month status: reuse `current` when `month === salaryMonth`; else `fetchMonthStatus(month)`. Run, lock, off-cycle lines and members load as today for `month`.
  - Return `salaryMonth` and `viewingOther` with the data. Delete the `istToday` import. Keep the stale-run clock read as is (`STALE_RUNNING_MS` is about a run's age, not a payroll decision; it is already loader-side).
  - A failed current-status read makes `monthStatus` a failed slice and `month` unknown: return the tab's `failed` state (the existing retry line), never a guessed month.

### C. Components

- **C1 `Panel/RunsReminder.tsx` + `.module.css` (new)**: props `status`, `ownerName`, `isOwner`, `month`. Renders per D4. `due` and `awaitingLock` use a calm card with `role="status"`; `overdue` is a red notice with `role="alert"` and an icon from `lucide-react` (not colour alone). Next-month label via `fmtNextMonth`. Renders nothing when `reminderPhase` is null or when `viewingOther`.
- **C2 `Panel/RunsPanel.tsx`** (edit; D1–D3, D5, D12)
  - New props `salaryMonth`, `viewingOther`, `isOwner`. Drop the "View Salary Calendar" link.
  - `MonthCard`: heading `fmtMonthHead(month)`. Facts: "Daily Salary Calculation" (`DIVISOR_WORDS`, linking to the Salary Structure tab's card with the text "Change"), "Is This Month Locked?" (Title Case, matching the surrounding card labels). **Remove** the cut-off, payment date, salary rule, and first-month rows.
  - Above the card, in the salary month only: `RunsReminder`, then the loose-ends block "Before you run" listing "{n} pending leave requests" and "{n} days with a missing check-out" (singular/plural handled; a zero count says "No pending leave requests"). Gated per D16.
  - Run area (D3): when `viewingOther` → no buttons and a "Back to {salary month}" link (to `?tab=runs`). When `!canRun` and no run in flight → hint with `runBlockedReason`. The existing Calculate and Calculate Again flow stays unchanged otherwise.
  - D5 notice in `MonthCard` below the facts.
  - Move `LockCard` and `isRunResult` out (C4); `RunsPanel` imports both. History links keep `?tab=runs&month=…`; the **salary month's own row** links to plain `?tab=runs`.
  - Wording: month labels in the History table use `fmtMonthHead`.
- **C3 `pages/AdminPayrollPage.tsx`**
  - Delete the `calendar` tab entry and its `CalendarPanel` render; the tab list is six tabs. Update the file's doc comment and the lede (it still says "attendance and payment dates").
  - Heading pill: the shared `RolePill` (D10) with `data.isOwner`. Pass `settings` into `StructuresPanel`, and the new `RunsPanel` props.
- **C4 `Panel/RunsLockCard.tsx` + `.module.css` (new, moved from `RunsPanel.tsx`)** (D3, D13)
  - Shown when a lock confirmation exists, or the run is completed and the month is not locked.
  - Render order and the non-owner line follow D3. Dialog title via `fmtMonthHead`. Cancel focus per D13.
  - No "Date of issue" row on the receipt: `lockedAt` is a timestamp and the web must not derive the company-local date (review H4, SNR1). The existing `Locked at` line stays. The issue date shows in History from `details.issuedOn` (D14).
- **C5 `Panel/DivisorCard.tsx` + `.module.css` (new)** (D6, D7)
  - Title "How a day's pay is worked out", lede "This decides how much one day of salary is worth when pay is cut for leave without pay or a part month."
  - `<form method="post">` → `<input type="hidden" name="intent" value="divisor-save">`, `<fieldset>` with a `<legend>`, three radios named `divisorConvention`: "26 days (default)", "30 days", "Actual days in the month". The current setting is the default checked value (`defaultChecked`, server data not copied into state).
  - Save button "Save", `aria-busy` and a spinner while the action runs (disabled only while busy, per the `forms` guide). Below: after a save, `role="status"` text "Saved. The next salary run for the open month uses this." Errors in `role="alert"`.
  - Failed settings slice → the shared `LoadFailed` line, and the rest of Structures still works.
  - Radios use the design-system tokens and the `brand-consistent-forms` approach (native input, `accent-color` token). Tap targets at least 48px, 16px text.
- **C6 `Panel/StructuresPanel.tsx`**: render `<DivisorCard settings={…} />` as the first card inside the existing stack.
- **C7 `Panel/AuditPanel.tsx`** (D14): add `divisor_saved` to `ACTION_LABELS` and `detailsLine`; extend `month_locked` with the issue date. Keep both legacy cases untouched.
- **C8 `RolePill` and the other Owner sites** (D10): new `features/admin/components/RolePill.tsx` (+ css if needed): `company_admin` and `isOwner` → "Owner" with the crown; `company_admin` otherwise → "Admin" (neutral tone, `UserIcon`). Apply it in `MembersTable.tsx` (`row.isOwner`), the six other heading pills, the profile badge, the filter chip and `roleWord`. Employee and viewer pills unchanged.
- **C9 `adminPayrollRunAction`** (D15): on `lock-month` success return the redirect to the locked month.
- **C10 DivisorCard**: put `key={settings.divisorConvention}` on the `<fieldset>` so the checked radio follows the saved value (review L3).

### D. Deletions

- `Panel/CalendarPanel.tsx` and `.module.css` (507 lines, the divisor words and the state-rules block go with it).
- `pages/AdminPayrollPage.calendar.test.tsx`.
- In `testing/payrollPageKit.tsx` the calendar and state-rules fixture keys and routes (the `/payroll/calendar` and `/payroll/state-rules` handlers), plus the month-status default moves to the new shape. This is a fixture edit, not a new test.

## Verification (the build agent runs these and pastes the output)

1. `bun run typecheck`.
2. `bun run check:styles`, `bun lint`, `bun fmt --check`.
3. `bun run test`. Known fallout the build must handle: `testing/payrollPageKit.tsx:248` matches only `/payroll/months/[\d-]+$`, so add fake handlers for `GET /payroll/months/current` and `GET/PUT /payroll/settings`, and add `isOwner: true` to the `/users/me` fixture (`:279`); `AdminPayrollPage.runs.test.tsx:40-70` assert removed rows ("Salary Rule Used", the joining-date line) and the `istToday()` fallback (that test is **deleted** by D1, not narrowed); `tabs.test.tsx:71-81` and `audit.test.tsx:68` touch the calendar; the Owner-pill tests listed in D10. Failures from the deletions or the new month-status shape get the **narrowest** edit that reflects the new contract (for example `AdminPayrollPage.runs.test.tsx` expectations of removed rows, `tabs.test.tsx` expecting the calendar tab). Report each edit. Never weaken an assertion; if a test fails for a reason this plan did not predict, stop and report.
4. `grep -rn "Salary Calendar\|calendar-save\|state-rules-save\|cutoffDay\|payDate" src` shows no live use (the types the old BE still sends may stay only if a mock needs them; report any hit).
5. `wc -l` on every edited file; report any file that crossed 300 lines and was under it before.
6. Run the console locally against the deployed BE and check at 360, 390, 768 and 1280 px: no horizontal scroll on Salary Structure and Salary Runs.

## The owner's manual check (after the build, before tests are written)

1. Open Salary. There is no Salary Calendar tab. Salary Structure starts with the divisor card. Pick "30 days", press Save, see "Saved".
2. Open History: a new line "How a day's pay is worked out changed — From 26 days to 30 days". Older calendar rows, if any, still show readable lines.
3. Open Salary Runs on 2 December with November not run: "Run salary for November — pay employees by 7 December", the pending-leave and missing-check-out counts, no month picker, a Calculate button for November.
4. Run November, then sign in as a **non-owner admin**: the banner reads "{Owner name} needs to review and lock November" and, in place of Lock, "Only {Owner name} can lock this month".
5. As the owner (even when the Lock button is hidden): the banner always reads "Review and lock November — …" and the Lock button works, and after locking you land on the locked month's receipt with the success dialog. Change the divisor and reopen Runs: "Divisor changed since this month was run — run again before locking", and no Lock button until you run again.
6. After 7 December with November unlocked: the red overdue notice shows for everyone.
7. On a stale page as the non-owner, press Lock (use two tabs): you see the owner's name in the dialog and you stay signed in.
8. Open a past month from History: read-only, "Back to {month}" works, no Run or Lock buttons.
9. Members, Employees, Attendance, Customers, Jobs, Leave, Company and the owner's profile: the real owner reads Owner (crown); a second admin reads Admin everywhere, including the filter chip and reports-to lines.
10. The second admin opens the owner's profile and presses Deactivate: the backend's message shows and they stay signed in.

## Intended tests (named here, not written)

- Reminder: each phase × owner/non-owner × empty `ownerName`; null phase renders nothing; past month renders nothing.
- Run/lock gating: `canRun` false shows the reason and no button; `canLock` false shows the reason and no button; past month is read-only; the divisor-changed notice appears only when the run exists, the month is unlocked and the two divisors differ.
- Loader: `runnableMonth` wins over the newest run and over today; `?month=` for a past month fetches its own status; a failed current-status read gives the failed state.
- Divisor card: three radios, current one checked, Save posts `PUT /payroll/settings`, no save on change, error and saved states, `LoadFailed` on a failed slice.
- Action boundary: a 403 `PAYROLL_OWNER_ONLY` stays on the page with the BE's message and does **not** clear the session; a bare 403 still does.
- Tabs: `?tab=calendar` falls back to the first tab.
- Audit: `divisor_saved` old → new, `calendar_saved` and `state_rules_updated` still render, `month_locked` with and without `issuedOn`.
- Members: Owner vs Admin pill, `isOwner` missing reads as Admin.
- QA hunt list: unknown `reminderPhase` value, a month sent in `?month=` that is malformed or in the future, a double click on Save and on Lock, a run in flight while the divisor changes.

## Hand-back from the build agent

Report: files changed and line counts, test fallout edits (with the reason for each), anything that crossed 300 lines, the Step 0 results, and any place the plan and the code disagreed.

## Done when

- No Salary Calendar tab, route code, API call, intent or test remains.
- The divisor card saves and shows in History as old → new.
- Salary Runs follows `runnableMonth`; the reminder, loose ends, overdue notice, divisor-changed notice and owner-only line all come from backend fields.
- A non-owner pressing Lock on a stale page is told who can lock, and stays signed in.
- The Owner pill is shown for the real owner only.
- Typecheck, styles, lint, format and the test run are clean, and the owner's manual check passes.

## Release note

Console-only change. **Deploy order:** BE 28-2, 28-3, 28-4 are live first, then this console release. Then BE 28-6 can drop the old calendar. No app release.

## Plan review

| # | Finding | Disposition |
|---|---|---|
| H1 | After lock, page jumps to next month; receipt never shows | **Patched** (D15, C9) |
| H2 | Non-owner line differs from the 28-4 string | **Patched** in D3 (web composes the line for non-owners); suffix difference consciously accepted |
| H3 | Reminder tells the owner to wait for themselves | **Patched** (D4 uses `isOwner`) |
| H4 | "Date of issue" from `lockedAt` is wrong | **Patched** (row dropped; C4) |
| M1 | Deactivate control exists on the profile | **Patched** D11 (claim struck). Owner chose: leave the button, show the BE message |
| M2 | Owner label appears on many more screens | **Asked owner, patched**: fix everywhere (D10, C8) |
| M3 | Test fixture fallout understated | **Patched** (Verification 3) |
| M4 | Loose ends show when the month cannot run | **Patched** (D16) |
| M5 | `autofocus` ineffective on a dialog | **Patched** (D13) |
| M6 | Lock card branch order unspecified | **Patched** (D3) |
| L1 | Future month called past | **Patched** (D17) |
| L2 | Null `lastRunDivisor` hides notice | **Patched** (D5) |
| L3 | Stale radio default | **Patched** (C10) |
| L4 | File sizes | **Accepted** with ledger owner 28-13 (D12) |
| L5 | Copy case | **Patched** (C2, A5) |
| L6 | `isOwner` threading | **Patched** (B1 wrapper) |
| — | 403 session-loss trap, field names, symbols, legacy audit rows, `useEffect` | Checked by the reviewer, no issue. GET-for-any-admin contract added to Step 0 |

Reviewer: fresh-context subagent, 2026-12-03. Plan is `ready-for-dev`, to be built only after backend 28-2 to 28-4 are deployed.

## Code Review

### 2026-12-03
Code review complete: 0 decision-needed, 12 patch (all applied), 5 defer, 8 rejected.

- [x] [Review][Patch] The "Keep this month's slips" button had no style — `.quietButton` was referenced but absent from `RunsPanel.module.css`; added it. [src/features/admin/components/payroll/RunsPanel.module.css:139]
- [x] [Review][Patch] New CSS used raw spacing — `RolePill` 3px/10px and `DivisorCard` 48px; switched to `--space-*` and `--touch-comfort`. [src/features/admin/components/RolePill.module.css:8]
- [x] [Review][Patch] The lock card's doc comment said `isOwner` gates the button while the code gates on `canLock` (the BE answers true only for the owner); corrected the comment. [src/features/admin/components/payroll/RunsLockCard.tsx:12]
- [x] [Review][Patch] `roleWord`'s docstring still promised "Owner" while the map now returns "Admin"; corrected. [src/features/admin/memberHierarchy.ts:75]
- [x] [Review][Patch] A malformed `runnableMonth` from `GET /payroll/months/current` became the page's month; the loader now fails the tab and a test pins it. [src/features/admin/payrollRunLoaders.ts:84]
- [x] [Review][Patch] `fmtMonthHead`/`fmtNextMonth` rolled a malformed month (`2026-13`, `2026-99`) into a distant date instead of passing it through; added `parseMonth` and `payrollFormat.test.ts`. [src/features/admin/payrollFormat.ts:52]
- [x] [Review][Patch] The payroll loader's fallthrough rendered statutory data for an unknown tab; `statutory` is now explicit and the default is an honest failed tab. [src/features/admin/payrollLoaders.ts:161]
- [x] [Review][Patch] The `(Owner)` chain mark was never tested for a company admin who is not the owner (flag false or absent); added both cases. [src/features/admin/memberHierarchy.test.ts:71]
- [x] [Review][Patch] The shell's `isOwner` was only ever asserted true; added a second-admin case on the Company heading. [src/pages/AdminCompanyPage.test.tsx:279]
- [x] [Review][Patch] The past month's lock and off-cycle reads were not tied to the viewed month by any test; the loader test now asserts both carry `2026-10`. [src/features/admin/payrollRunLoaders.test.ts:131]
- [x] [Review][Patch] The roles test's comment claimed to cover an absent `isOwner` while the fixture always sends false; added a direct `RolePill` absent-flag test. [src/pages/AdminEmployeesPage.roles.test.tsx:16]
- [x] [Review][Patch] Three D10 sites had no test: the profile badge, the Employees filter chip and the overdue notice on the page; added one each. [src/pages/AdminEmployeeProfilePage.test.tsx:47]
- [x] [Review][Defer] `RunsPanel.tsx` is 574 lines against the ~300 guide — deferred: pre-existing split, ledger owner 28-13. [src/features/admin/components/payroll/RunsPanel.tsx:1]
- [x] [Review][Defer] `firstSalaryMonth` is loaded from settings but shown nowhere now that the calendar is gone — deferred: the fact needs an owner-chosen home; no plan line names one. [src/features/admin/components/payroll/DivisorCard.tsx:46]
- [x] [Review][Defer] The locked receipt never shows `lockedBy` — deferred: pre-existing omission, not introduced here. [src/features/admin/components/payroll/RunsLockCard.tsx:81]
- [x] [Review][Defer] After a lock redirect, a failed receipt read shows the retry line and not the confirmation — deferred: plan D15's redirect design; a flash would need its own decision. [src/features/admin/payrollRunAction.ts:71]
- [x] [Review][Defer] The reminder says "Run salary" while `canRun` is false and "Review and lock" for an owner whose `canLock` is false — deferred: plan D4 fixes the copy and the lock card states the reason; changing it is an owner wording call. [src/features/admin/components/payroll/RunsReminder.tsx:42]
- [x] [Review][Defer] The divisor card lost the old calendar's worked example, and the statutory "7" is a literal in three lines — deferred: plan C5 copy; an example or a BE-owned deadline is a product decision. [src/features/admin/components/payroll/DivisorCard.tsx:49]

**Rejected**

- `false` — "`RunsPanel` drops `lock.ok`": the panel returns `LoadFailed` at line 99 when `lock.ok` is false, before `RunsLockCard` renders.
- `false` — "The owner is told to lock when `canLock` is false": plan D4 requires the owner line unconditionally so the owner never sees their own name; the lock card shows the backend's reason below it.
- `false` — "The lock button should gate on `isOwner` too": the 28-4 contract answers `canLock: true` only for the owner; adding a second gate would duplicate the backend rule.
- `false` — "The web still reads its own clock": plan B2 keeps the stale-running clock read; it is about a run's age, not a payroll decision.
- `false` — "The saved line over-promises": plan C5 fixes the sentence; the divisor-changed notice on Runs covers the completed-run case.
- `false` — "A refused save leaves the rejected radio checked": the fieldset keyed on the saved value remounts on success; on refusal keeping the reader's choice is normal form behaviour and needed to retry.
- `false` — "'26 days' should read 'Fixed 26 days'": plan A3 defines the short words exactly.
- `false` — "A locked month is stated four times": the facts row and the receipt serve different readers; pre-existing structure.
