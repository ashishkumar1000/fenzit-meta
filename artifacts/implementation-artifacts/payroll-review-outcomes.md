# Payroll review — outcomes

Two tracks, both finished, then a second review pass on each repo.

- **UI**: John (product) and Sally (UX), each reviewing two batches of `fenzit-web/src/features/admin/components/payroll/`, with typography as a cross-cutting lens. Scope and checklist: `payroll-ui-review-scope.md`.
- **Code**: BMAD review of the backend diff (salary workbook, override filters, ESI export, DTOs), then a second BMAD + ponytail pass on each repo after the fixes.

## Applied — consensus UI fixes

| Fix | Where |
|---|---|
| `--font-size-md` never existed in `tokens.css` (8 uses); every dialog title silently inherited 16/700. All 8 now `--font-size-lg` (18) at 600. | `JobSettingsDialog`, `PendingJobEditForm`, `LeaveDayModal`, `RejectDialog`, `RunsMessagesCard`, `OverrideDialog`, `AdminSettingsPage` |
| One card title across the tabs (`panelChrome .panelTitle`, 22/600); Components and History gained one. | `panelChrome` + five panels |
| Dialog sheets agree: Override / PF rules / ESI rules / exclusions all 22/600. | `OverrideDialog`, `StatutoryPanel` |
| Override avatar initials 9px → 11px (the floor). | `OverrideDialog` |
| Irreversible consequence is no longer small print: 14/600 in the approve and lock dialogs. | `JobSettingsDialog .dialogConsequence` |
| Gate, deadline and "why you can't lock" promoted 12 → 14. | `RunsApprovalCard`, `RunsReminder`, `RunsLockButton`, `StatutoryPanel` |
| "Employees left out" group heading 11px pill `<h4>` → 14/600 heading; reason notes 11 → 12. | `RunsSkippedCard` |
| The only editable field in that sheet was below the 16px mobile input floor. | `RunsSkippedCard .dateInput` |
| Money lines up: `tabular-nums` on table cells, PF/ESI rate values, ESI rules value. | `Table`, `StatutoryPanel`, `EsiSection` |
| One caps tracking: `--tracking-caps` (0.06em) replaces 0.04/0.06/0.08. | `Table`, `InfoTip`, `OverrideDialog`, `RunsHistoryCard`, `AuditPanel` |
| History outline: card title h2, date bands h3. | `AuditPanel` |
| Exclusion switches say what they mean ("Pays PF" / "Does not pay PF"); the footer count says "excluded after saving". | `StatutoryPanel`, `EsiExclusionSection` |
| Section picker no longer outranks the section it reveals (14/600; rate 12/400). | `DeductionSections` |
| Copy: "the month you pick" (no picker exists), "the totals above already include them" (read as the opposite), "PF or ESI" (the dialog also changes income tax), "Enabled / Disabled" → "Deducting / Not deducting", title case → sentence case, "Click to edit" → "Edit", the false Basic-Salary note. | six payroll files |
| One filled button per card: Lock when lockable, **Approve while an approval is waiting**, else Calculate again. | `RunsMonthCard` |

## Implemented — the five deferred items

1. **Net pay in the approve and lock dialogs.** `summary.totals` (net/gross/deductions, 2-dp strings) is written from the payslips the run persisted. Copy: "Net pay for November 2026 is ₹3,74,914.28." Absent totals print nothing — never ₹0 or `undefined`.
2. **Monthly gross in the structure editor.** New `POST /members/:userId/salary-structures/preview` prices a draft with the same evaluator the save and the revision report use; the editor shows the gross and each line's amount as the owner types (debounced, abortable, stale-proof), and a preview failure never blocks Save.
3. **Unsaved-changes guard.** `structureDraft.ts` fingerprints exactly what the save would send; reload, in-app navigation and the employee picker all ask first. Live-verified — including a real bug the unit test missed: Discard cleared the draft before `proceed()`, so the router dropped the held move and the answer went nowhere.
4. **Attendance dead end.** The console is read-only there (no action, no per-employee param, no offices route), so the row explains the real route ("set up by the Fenzit team, then calculate again") instead of a dead link; `empty_window` now reads as settled, not unresolved.
5. **Owner sees the approval receipt.** Supersedes the earlier 28-19 decision: the owner gets the same quiet "Approved by … on …" line, with no button.

## Backend fixes from review

- `?userId=` reached a `uuid` column → 500 on `abc`; validated first (422).
- Paging advanced by page size instead of rows returned, so a server row cap skipped rows (and failed the export); both exports now advance by what came back, with an `id` tie-break.
- `clear` audited `run_override_cleared` even when nothing was deleted.
- Orphan overrides (membership gone) were listed but could never be cleared.
- An all-skipped month said "run payroll first"; it now points at the run.
- `warnings` stored as JSON text rendered blank in the pay file (second pass caught the reverse regression too).
- A malformed `recovery:` source printed "Recovery of undefined undefined advance".
- ESI export spent an extra empty round trip; `code:` → `error_code:`.
- Second pass also fixed: a `PayslipRow` fixture that described impossible columns, an unwatchable short-read, and typed the new spec mocks.
- Specs added: override filters / locked clear / idempotent clear with one audit row; workbook columns, unknown-value totals, run-facts variants and the three "no rows" messages; draft preview equals the saved revision's gross (rounding fixture where round-once and round-each disagree), percentages, incomplete drafts, cross-tenant components; run totals.

## Frontend fixes from the second pass

- A `not_configured` skip whose employee is no longer on the roster linked to an empty editor → now says "No employee record to open".
- `netPay` guarded before `.trim()` (a null total blanked the whole month card).
- Export button keyed by month (an error line no longer follows the owner to another month).
- `SkipLink` uses the router link instead of a full document reload.
- The salary-workbook client had no tests; now 7.
- The colour invariants have a regression test; hard-coded `aria-labelledby` ids replaced with `useId`; the joining-date field and Save raised to the 44px tap minimum.

## Still open (deliberate)

- Streaming the workbook for very large months, Indian digit grouping, an audit row for the PII export, real date cells.
- A one-paisa difference between the editor's monthly gross and a payslip on fractional percentage lines (the run rounds each line, the report rounds the sum) — documented on the API field; changing run money semantics is the owner's call.
- `@ApiQuery` docs for the new override filters; exposing `issued_on` / `esi_wages` / `esi_exempt` on the payslip preview.
- `PAYSLIP_COLUMNS` lives in the payslip service and is imported by the export.
- `payroll-run-override.service.ts` (354 lines), `StructureEditor.tsx` (693), `OverrideDialog.tsx` (654), `RunsMonthCard.tsx` (449), `RunsSkippedCard.tsx` (410): all over the ~300 guideline.
- Duplicated binary-download clients (`salaryExportApi`, `esiMcExportApi`, `ReportExportCard`) and four `initialsOf` copies with two subtly different outputs.
- `override-clear-all` clears sequentially; a mid-way failure leaves the month half reset.
- One read per skipped employee in the fix queue; RunsPanel blanks when `members`/`lock` fail.
- `totals` vs the workbook Summary compute the same three columns independently.
