# Story ESI-7 (WEB) — "Download ESIC file" button on the Payroll page

Repo: `fenzit-web` (commit there, main only; bun only). Parent plan: `plan-esi-configurable-statutory-deduction.md` (see "ESI-6 build and review triage"). Size: S. **The BE is already built and pushed** (fenzit-be `845694e`), so this is web-only and nothing deploys before it.

## Why
The BE can build the ESIC monthly-contribution (MC) `.xls` for a payroll month, but nothing in the web calls it, so the owner cannot use or check the feature. This story adds the button and shows the warnings the BE sends.

## The BE contract (do not change the BE)
`GET /api/v1/payroll/esi/mc-export?month=YYYY-MM` (confirm the exact prefix against `payrollApi.ts` / `getApiBaseUrl()` usage; the BE controller is `fenzit-be/src/payroll/payroll-esi.controller.ts`). Needs `payroll.config`.
- 200: body is the `.xls` bytes. Content type `application/vnd.ms-excel`; `content-disposition` carries `esic-mc-<month>.xls`.
- Response headers (already exposed to the browser through CORS):
  - `x-esi-mc-rows`: number of people in the file.
  - `x-esi-mc-warnings`: URI-encoded JSON array of strings. Decode with `decodeURIComponent` then `JSON.parse`. It can be empty or missing.
- 404: that month has no payslips (the run has not been done).
- 422: invalid month, or nobody in that month is ESI-insured.
- 401/403: session or permission. Existing error handling covers it.
- The file lists only people paid 1+ days with a valid 10-digit IP number. Others are left out and named in the warnings. The web must show the BE's words, never recompute.

## Changes
1. Data layer (`src/features/admin/payrollApi.ts` or a new small file such as `esiMcExportApi.ts`, keep each file near 300 lines or fewer):
   - `downloadEsiMcExport(month, signal?)` returns `{ blob, filename, rows, warnings }`.
   - Follow the existing binary-download pattern in `companyApi.ts` (`bulk-template`, ~:670-700): bearer token, `AbortSignal.timeout(FILE_TIMEOUT_MS)` combined with the caller's signal, JSON `error_code` read on failure, `ApiError` thrown.
   - Check the content type contains `ms-excel`. A 200 that is not an Excel file (proxy page) must become an error, not a saved junk file.
   - Parse the warnings header defensively: missing, empty or malformed JSON gives `[]`, never a crash.
   - Filename: read it from `content-disposition` if present, else `esic-mc-<month>.xls`.
2. UI on the Payroll page, in the place a payroll owner looks after a run (suggest the run/month view or the Deductions tab's ESI card; pick the one that fits the page and say which in the PR note):
   - A button "Download ESIC file" for the selected payroll month. Disabled with a short reason when the month has no completed run.
   - Working state ("Preparing…"), no double-click.
   - Save through the browser download: blob, `URL.createObjectURL`, temporary anchor, revoke after 1 second (same as `ReportExportCard.downloadLocally`).
   - After success, show a quiet result: "ESIC file saved: N employees." If the warnings list is not empty, show each warning as a line under it in plain English, in a notice that stays until dismissed or the next export (not a toast that disappears; the owner must read who was left out).
   - Errors in plain English by status: 404 "Run payroll for this month first."; 422 "No employee is covered by ESI this month, or the month is invalid."; otherwise the existing `messageForError`.
   - Hide the button entirely for users without `payroll.config`.
3. Copy: "Employee", never "Technician". No new library.

## Tests (tester mindset: requirement behaviour, not the implementation)
- API function: parses rows and warnings; missing or empty warnings header gives `[]`; malformed warnings JSON gives `[]` and does not throw; non-Excel 200 throws; 404, 422 and 403 surface as `ApiError` with their codes; filename taken from the header, with a fallback.
- Page: the button shows only with the permission; disabled with no run; click calls the API with the selected month; the success line shows the row count; every warning is shown; a second click while working does nothing; a 404 and a 422 show their messages; no object URL is left un-revoked.
- Do not weaken any existing payroll page test. `AdminPayrollPage.esi.test.tsx` shows the local test pattern.

## Real check (needed before this is called done)
Run the web locally against a BE that has an ESI payroll run (the prod DB Nov 2026 run was used for the app device check). Download the file for one month. Open it in Excel and confirm six columns (IP Number, IP Name, days, wages, reason code `0`, last working day blank), IP numbers keep their leading zeros, and the warnings list names anyone left out. Report what you saw.

## Done when
- Typecheck, lint, format, styles check and full tests green (use the repo's own scripts; run format before review).
- `/bmad-code-review` run before commit. Ask the owner for consent to commit and push. Commit only your own files: the web repo already has other uncommitted changes (`AdminPayrollPage.tsx` and others) that are not part of this story; check `git status` and do not sweep them in.
- Plan doc: add ESI-7 and tick it; update `sprint-status.yaml` (also tick `esi-3` and `esi-6` if still stale).
- Not in scope: changing the BE, the file layout, or the 500-rows rule. The layout still needs checking against the ESIC portal's own sample template before the first real filing. That is the owner's job, not this story's.
