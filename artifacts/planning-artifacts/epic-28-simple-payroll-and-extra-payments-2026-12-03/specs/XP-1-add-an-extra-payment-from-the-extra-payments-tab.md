# XP-1 — Add an extra payment from the Extra Payments tab

> **Feature spec XP-1** (was story 28-1 before the 2026-12-03 merge). Built by story 28-7 (BE), 28-13 (WEB) — see `../epics.md` for the execution order. The Status/Size/Layer rows below describe the whole feature.

| | |
|---|---|
| Status | backlog (story enriched 2026-12-03; plan + adversarial plan review before build) |
| Size | **L** (~3–4 days) — one migration, BE copy + gates + read changes, new web tab and dialog |
| Layer | DB → fenzit-be → fenzit-web |
| Depends on | Part A (simple payroll) through 28-5 (current salary month, `runnableMonth`). Supersedes 26-9 (owner decision D7, 2026-12-03). Ships in the same web release as XP-5 (F-6). |
| Contract | PRD FR-1, FR-2, FR-3, FR-6, FR-8, FR-9, FR-11, FR-15, FR-18–21, FR-29, FR-31 · owner simplification S1–S4 (2026-12-03); NFR-2, NFR-3, NFR-4, NFR-5 · addendum "Schema", "Web" · fresh review F-2, F-6, F-8, F-9, F-11, F-18, F-19, F-21, F-22 |

## User story

As the payroll admin, I want to add one extra payment for one employee and the current
salary month from a dedicated tab, so that the money is recorded before the salary run instead of being
added by hand.

## Gap (evidence)

- The BE staging API is live since 23-9 (`src/payroll/payroll-offcycle.controller.ts`,
  POST/GET/PATCH/DELETE `/payroll/off-cycle-lines`, `payroll.config`, idempotent POST).
- The console only lists lines read-only inside Salary Runs
  (`fenzit-web/src/features/admin/components/payroll/OffCycleList.tsx`, rendered at
  `RunsPanel.tsx:141`); there are no write wrappers in `payrollRunApi.ts` (only
  `fetchOffCycleLines`, `:171`) and no intents in `payrollRunAction.ts` (`:24`).
- The 23-11 blocker (no `membershipId` on a members read) is gone: BE
  `src/common/members/company-members.ts:12,130` returns `membershipId`; the web
  `MemberRow` (`companyApi.ts:30-46`) just does not declare it.

## Layer ownership (fix where the fix belongs)

| Layer | Owns | Why here |
|---|---|---|
| DB | All Epic 28 schema (case-insensitive unique index, `repeat_group_id`), in **one** migration (F-11) | The uniqueness rule must hold for every writer, including the run's own inserts; one key swap instead of two. |
| fenzit-be | Plain "extra payment" copy (F-9), run-in-progress refusal (F-2), `membershipId` filter, uncapped month read, richer line view | The web renders BE copy verbatim; the race guard must sit under the advisory key. |
| fenzit-web | Tab, list, Add dialog, filter chip, states, removal of the in-Runs list | Pure presentation over the BE contract. |

**Deploy order:** migration (Supabase MCP, Fenzit-dev then Fenzit-Be; prod holds 0
off-cycle rows, verified 2026-12-03) → fenzit-be → fenzit-web. The BE change is
additive (new optional fields, new optional filter); old web keeps working.

## Touch-points (verified)

- DB: `supabase/migrations/20261118020000_payroll_lock_and_off_cycle.sql` (table,
  `unique (tenant_id, membership_id, month, label)` — the constraint to drop),
  `20261118030000_payroll_lock_hardening.sql` (trimmed-label check; index
  `payroll_off_cycle_lines_tenant_month_status_idx`).
- BE: `payroll-offcycle.service.ts` (599 lines — split per F-19: move
  `validateTarget`/`assertAmount`/`assertLabel`/`tenantToday` into
  `offcycle-validation.ts`; keep the service ≤300 lines), `dto/payroll-offcycle.dto.ts`,
  `payroll-offcycle.controller.ts`, `common/enums/error-code.enum.ts`
  (`PAYROLL_RUN_IN_PROGRESS` :168, `DUPLICATE_RESOURCE` :6),
  `common/interceptors/idempotency.interceptor.ts` (header `x-idempotency-key`, :17).
- Web: `src/pages/AdminPayrollPage.tsx` (`TAB_LIST` :23-31, render switch :88-127),
  `src/features/admin/payrollLoaders.ts` (`PayrollTab` :46-58, dispatch :118),
  `payrollRunLoaders.ts` (`loadRunsTab` — month default idiom :74-76),
  `payrollRunApi.ts` (`OffCycleLineView` :158), `payrollRunAction.ts` (`RUN_INTENTS`),
  `payrollAction.ts` (`withPayrollError`), `companyApi.ts` (`MemberRow`),
  `meCreateJobLoaders.ts:40-63` (idempotency-key lifecycle to mirror),
  `components/payroll/RunsPanel.tsx` (:95 slice gate, :141 list, :464/:565 lock dialog).

## Migration sketch (one file, all of Epic 28)

```sql
alter table public.payroll_off_cycle_lines
  add column repeat_group_id uuid null;     -- XP-9
alter table public.payroll_off_cycle_lines
  drop constraint payroll_off_cycle_lines_tenant_id_membership_id_month_label_key; -- name UNVERIFIED, read pg_constraint first
create unique index payroll_off_cycle_lines_business_key
  on public.payroll_off_cycle_lines (tenant_id, membership_id, month, lower(label));
```

No `work_date` (S1) and no `source_line_id` / `source_kind` / one-correction index (S2)
— withdrawn by the owner on 2026-12-03.

## API contract (deltas only)

- `POST /payroll/off-cycle-lines` — body unchanged. New month rule (S4): only the
  current salary month (Part A (simple payroll) `runnableMonth`) is accepted; any other month is
  422 "Extra payments can only be added to {Month}" (XP-9 repeat rows excepted).
  New refusal: **409 `PAYROLL_RUN_IN_PROGRESS`** "Payroll is
  running for {Month YYYY} — try again in a moment" when a run for the month is
  `queued` or `running`, checked inside the advisory-keyed tx (F-2). Same check added
  to the shipped PATCH and DELETE.
- `GET /payroll/off-cycle-lines?month=YYYY-MM&membershipId=<uuid>` — `membershipId`
  optional, tenant-scoped; with `month` the read has **no 200-row cap** (F-8).
- `OffCycleLineView` gains `employeeUserId` (for the deep link/filter),
  `acknowledged`, `updatedAt`.
- Copy rewrite (F-9), all in the service: "off-cycle line" → "extra payment";
  duplicate → "{Name} already has an extra payment called "{label}" for {Month}";
  locked → "{Month} is locked."; no structure → "{Name} has no
  salary set up for {Month}. Set up their salary first."; inactive → "{Name} is not an
  active employee."

## Acceptance criteria

1. **Tab placement.** Given I am the payroll admin on Payroll, when the page loads, then the
   tab strip reads … Salary Runs, **Extra Payments**, History, and `?tab=extras` opens it.
2. **Old list gone, lock warning kept (F-6).** Given the Salary Runs tab, then the
   read-only extra payments table is gone, a single line links to Extra Payments for
   that month, and the lock dialog still lists the month's staged lines.
3. **Month default (F-18, S4).** Given no `?month=`, then the tab opens on the current
   salary month from the backend's month status (`runnableMonth`); the web never uses
   its own clock.
4. **List.** Given a month with lines, then each row shows employee, reason, amount (₹, two decimals, minus sign for a recovery) and
   status (Staged / Applied); totals (earnings, recoveries, net) reflect the rows shown.
5. **Add — happy path.** Given an active employee with an effective structure and the
   current salary month (named in the dialog, not chosen), when I add "Diwali bonus"
   ₹5,000 with the PF tick box left off, then one Staged line appears without a page reload and the totals move by ₹5,000.
6. **Idempotent add (NFR-3, F-21).** When the same submission is sent twice (double
   click, or a retry after a timeout), then exactly one line exists; a new key is
   minted only after a success.
7. **Month refusals (S4).** Given the tab shows any month other than the current
   salary month, then Add is not offered and the screen says "Extra payments can only
   be added to {salary month}"; a forged request for another month is refused 409
   `PAYROLL_MONTH_LOCKED` / 422 with plain copy.
8. **Employee refusals.** Given an invited, removed, company-admin or viewer member,
   then they are not offered in the picker; a forged `membershipId` (other company or
   inactive) is refused 422 "not an active employee" — never 404-leaking another
   company's row (FR-31).
9. **Amount boundaries.** `0`, `0.001`, `1e999`, `NaN`, empty, and text are refused
   with plain copy; `0.01` and `-0.01` (with acknowledgment) are accepted; amounts are
   shown with two decimals.
10. **Label boundaries.** Empty, spaces-only and 81 characters are refused; 1 and 80
    characters are accepted; leading/trailing spaces are trimmed before save.
11. **Duplicate (FR-15).** Given "Diwali Bonus" exists for the same employee and month,
    when I add " diwali bonus ", then the save is refused 409 and the dialog
    offers "Open the existing line" when it is Staged, or asks for a different label
    when it is Applied.
12. **Run in progress (NFR-2, F-2).** Given a run for the month is queued or running,
    when I add, edit or cancel a line for that month, then the save is refused 409 with
    "Payroll is running for {Month} — try again in a moment" and nothing changes.
13. **Filter (FR-20).** Given `?employee=<userId>`, then a chip "Showing {Name}" with a
    clear action filters the rows and totals, and Add opens with that employee chosen.
14. **States (FR-21).** Loading shows the table skeleton; an empty month shows "No extra
    payments for {Month}" with Add; a failed read shows the shared `LoadFailed` retry; a
    locked month disables Add and says "{Month} is locked."
15. **Permissions (FR-29).** Someone without the payroll permission gets the console's role gate; a direct API call
    without `payroll.config` gets 403.
16. **Errors (NFR-4).** No response or screen shows a uuid, SQL text or stack trace.
17. **Responsive (NFR-5).** At 360px no horizontal page scroll; the table stacks.
18. **Every refusal has its own copy (from 26-9).** Every 422/409 code the extra
    payment routes can return has a matching inline message in the dialog, pinned by a
    contract list shared with the BE DTO docs; an unknown code falls back to the BE
    message, never a raw code.
19. **Add another (FR-9, moved from XP-2 by S1).** After a save, "Add another" keeps
    the employee and month, clears the reason and amount, and focuses Reason.
20. **Not the salary month (from 26-9, reshaped by S4).** The month picker still shows
    every month for viewing; Add appears only on the current salary month. XP-9 lets
    a repeat fill the following months.

## UX notes

- Copy: tab "Extra Payments"; button "Add extra payment"; dialog title "Add extra
  payment"; fields "Employee", "Month" (shown, not editable), "Reason", "Amount (₹)", and for
  a positive amount one tick box, off by default, "This is salary owed from an earlier
  month (PF applies)" (S3). Plain
  Indian English, "Employee" never "Technician".
- Native `<dialog>` via `showModal()`; return focus to the Add button; Escape in the
  open employee picker closes only the picker (F-22, ledgered fix in `Dropdown.tsx`).
- Errors inline next to the field, announced after interaction; the BE message in a
  `role="alert"` region inside the dialog, never a toast.
- Offline / timeout: the dialog keeps the typed values and shows "Could not save —
  check your connection and try again"; the retry reuses the same idempotency key.
- **modern-web-guidance IDs:** `dialog`, `prevent-page-scroll-under-modal-dialog`,
  `forms`, `validate-input-after-interaction`, `accessible-error-announcement`,
  `responsive-table`, `accessibility`.

## Deferred work owned

- `deferred-work.md:1302` — off-cycle staging writes not in the console (23-11). Moved here
  from 26-9 when 26-9 was superseded (D7). Closes here.
- `deferred-work.md:1304` — Dropdown Escape inside a nested dialog. Closes here (F-22).

## Open questions

None. Q1 and Q7 answered 2026-12-03 (D1: no `carry_forward` kind; D7: 26-9 superseded,
its two still-valid ACs are AC 18 and AC 19 here).

## Test intent (after owner confirms the feature works)

Requirement behaviour, not implementation: the boundaries in AC 9–10; duplicate after
trimming and case-folding; an add for a month other than the salary month refused; two companies never see or write
each other's lines; a caller without the payroll permission is refused; add during a queued run is refused and
leaves no row; a double submit yields one row; the lock dialog still lists staged lines
after the old table is removed.

## Risks

- Dropping the old unique constraint by a guessed name fails the migration — read
  `pg_constraint` first.
- `RunsPanel.tsx` is 693 lines; the link line goes in a small new component, not inline.
