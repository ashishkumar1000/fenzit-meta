# XP-5 — See what is staged before the salary run and lock

> **Feature spec XP-5** (was story 28-5 before the 2026-12-03 merge). Built by story 28-11 (BE), 28-15 (WEB) — see `../epics.md` for the execution order. The Status/Size/Layer rows below describe the whole feature.

*(Title extended by owner simplification S4, 2026-12-03; the sprint key keeps the old slug.)*

| | |
|---|---|
| Status | backlog (story enriched 2026-12-03; reshaped by S4 2026-12-03) |
| Size | **S–M** (~1.5 days) |
| Layer | fenzit-be → fenzit-web |
| Depends on | XP-1; Part A (simple payroll) stories 28-3 (month status) and 28-4 (lock gate). **Ships in the same web release as XP-1** (F-6). |
| Contract | PRD FR-16 (lock part), FR-21, FR-22; G3 · owner simplification S4 · fresh review F-6, F-7, F-8 |

## User story

As the payroll admin, I want a clear warning on Salary Runs about staged extra payments,
and the lock to wait for them, so that no month is run or locked without the money that
belongs to it.

## Owner simplification S4 (2026-12-03)

Part A (simple payroll) makes payroll one month at a time, and XP-1 only accepts lines for the current
salary month (XP-9 repeat rows excepted). So only one month ever needs a reminder.
**Lock is refused while the salary month has any Staged line.** After a completed run
every captured line is Applied, so a Staged line at lock time is either one added or
edited after the last run, or an orphan the run skipped (FR-16). A locked month
therefore never holds a Staged line: there is no "stranded" state, no stranded count,
and no cancel in a locked month. This extends Part A (simple payroll)'s lock gate (story 28-4).

## Gap (evidence)

- A line staged into a month that already ran stays Staged until a re-run — the
  engine flips only the ids it captured (`payroll-run-engine.service.ts:341-349`) (F-7).
- The lock dialog lists the month's staged lines and says they will not be included
  (`RunsPanel.tsx:464`, `:565-586`); S4 replaces that with a refusal.
- `payroll-lock.service.ts:66-140` has no staged-line check.

## Layer ownership

| Layer | Owns | Why here |
|---|---|---|
| fenzit-be | Staged counts on the month-status read; the lock refusal inside the lock tx | One tenant-scoped count; the lock guard must hold under the payroll advisory key, never as a client hide. |
| fenzit-web | The reminder line on Salary Runs, the lock refusal copy | Presentation. |

**Deploy order:** fenzit-be (additive fields + new lock refusal) → fenzit-web.

## API contract

- Month status (Part A (simple payroll)'s read, 28-3) gains, for the salary month:
  `stagedExtras: { count: number, notInLastRun: number }`. `notInLastRun` = Staged
  lines when the month has a completed run (all of them — the run applies the rest);
  `0` before the first run. One count over `payroll_off_cycle_lines` (index
  `payroll_off_cycle_lines_tenant_month_status_idx`). No separate summary endpoint.
- `POST /payroll/months/:month/lock` — new refusal **409 `PAYROLL_EXTRAS_NOT_IN_RUN`**:
  "{n} extra payment(s) for {Month} are not in the last run — run again, or cancel any
  for Employees who have left." Checked inside the lock tx, after Part A (simple payroll)'s owner and
  salary-month checks.

## Touch-points (verified)

- BE: `payroll-month-status.service.ts` (the 28-3 shape), `payroll-lock.service.ts`
  (`:66-140`), `common/enums/error-code.enum.ts`.
- Web: `payrollRunLoaders.ts` `loadRunsTab` (`:68-104`); new `StagedExtrasNotice.tsx`
  (not inside the 693-line RunsPanel); RunsPanel lock dialog staged list
  (`:464`, `:565-586`) replaced by the refusal state.

## Acceptance criteria

1. **Staged before the run.** Given 3 staged lines for November (the salary month, not
   yet run), Salary Runs shows "3 extra payments staged for November 2026 — they will be
   included when you run November." linking to `?tab=extras&month=2026-11`.
2. **Added after the run (F-7).** Given November already ran and a line was added after,
   the line reads "1 extra payment added after November was calculated. Run November
   again to include it." with the same link.
3. **Lock waits.** Given that state, when the owner locks November, the lock is refused
   409 with the plain copy above and nothing locks; Lock in the console shows the same
   reason before the click.
4. **Orphan blocks the lock.** Given a staged line whose Employee left (the run skipped
   it), the lock is refused with the same copy; after the line is cancelled the lock
   succeeds.
5. **Clean lock.** After a re-run that applies every line, the lock succeeds and no
   Staged line exists in the locked month.
6. **Absent when clean.** No staged lines → no notice at all (no empty box).
7. **Counts match the tab.** The notice's count equals the Staged rows the Extra
   Payments tab shows unfiltered for that month.
8. **Failure is quiet.** If the month-status read fails, Salary Runs shows its existing
   error state; the notice never hides the run controls.
9. **Singular/plural.** "1 extra payment", "2 extra payments"; months as "November 2026".

## UX notes

- Render as a status block above the run card, `role="status"` (not `alert`). Icons are
  decorative (`aria-hidden`).
- Links are real `<a>` links (router `Link`), keyboard reachable, visible focus.
- **modern-web-guidance IDs:** `accessibility`, `html`, `single-line-overflow`.

## Deferred work owned

None.

## Open questions

None.

## Test intent (after owner confirms)

Zero / one / many staged; a ran month gaining a line after its run (lock refused) and
one that gained it before (lock allowed); an orphan blocking the lock until cancelled;
a forged lock call is refused by the BE; two companies' counts never mix.

## Risks

- The lock check must count inside the lock tx under the payroll advisory key, or a
  line added between the check and the lock slips into a locked month.
