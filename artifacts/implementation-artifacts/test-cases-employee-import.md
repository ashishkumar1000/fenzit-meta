# Employee bulk import — test cases and QA record

Date: 2026-11-30 (overnight run)
Tenant: PayrollQA Works `f40051bd-bc59-0264-bd3b-1afffc625aa1`
Environment: local fenzit-be (`dist`, `SMS_DELIVERY_PROVIDER=mock`, `OTP_DEV_ECHO=true`) on :3000, fenzit-web on :5173, Supabase project `pnlvreaijzslfymlnoti`.
Login: company admin 7700099000, master OTP `1039`.

## Fixtures

Built from the real template (`template.xlsx`, `fenzit-employee-template:v1`) so the
Lists sheet, dropdowns and version cell are the production ones. All fixtures live
in `/private/var/folders/sj/4ks84mc54m78k0q9vzjh5zg80000gn/T/opencode/qa`.

| File | Purpose |
|---|---|
| `edge-cases.xlsx` | 61 rows, one per rule/branch, expected outcome recorded in `edge-cases.manifest.json` |
| `clean-import.xlsx` | 12 importable rows: in-file manager chain, existing manager (mobile and code), Admin, Viewer, re-activation, future joiner, full employment fields, minimal rows |
| `later-import.xlsx` | 2 rows for the Send later path |
| `mixed-import.xlsx` | 2 valid + 1 invalid row, for the skipped count and failed-rows download |
| `empty.xlsx` | template with no data rows → `NO_ROWS` |
| `missing-header.xlsx` | `Mobile number *` renamed → `MISSING_HEADER` |
| `old-template.xlsx` | Lists!Z1 = v0 → `OLD_TEMPLATE` |
| `formula-no-value.xlsx` | formula with no cached value → `FORMULA_NO_VALUE` |
| `long-cell.xlsx` | 1001 characters in one cell → `CELL_TOO_LONG` |
| `over-500.xlsx` | 501 rows → `TOO_MANY_ROWS` |
| `unknown-columns.xlsx` | Remarks / Blood group / Emergency contact → ignored with a notice |
| `valid.csv` | BOM, quoted comma, leading-zero mobile → accepted |
| `notes.txt` | wrong type → client refusal |
| `big.xlsx` | 6 MB → client refusal (not uploadable through the browser harness; the app check is below the harness 5 MiB transfer cap) |

## File-level cases

| File | Expected | Observed | Result |
|---|---|---|---|
| empty.xlsx | 400 `NO_ROWS`, "No employees found in the file." | same, inline alert in the upload card | pass |
| missing-header.xlsx | 400 `MISSING_HEADER`, names the column | "Column 'Mobile number' is missing. Use the downloaded template." | pass |
| old-template.xlsx | 400 `OLD_TEMPLATE` | "This template is out of date. Download it again." | pass |
| formula-no-value.xlsx | 400 `FORMULA_NO_VALUE`, row and column named | "Row 2, Full name: this cell has a formula with no saved value…" | pass |
| long-cell.xlsx | 400 `CELL_TOO_LONG` | "Row 2, Full name: this cell is longer than 1000 characters." | pass |
| over-500.xlsx | 400 `TOO_MANY_ROWS` | "This file has more than 500 employees. Upload at most 500 at a time." | pass |
| notes.txt | client refusal before upload | "Upload the .xlsx template or a .csv file." | pass |
| big.xlsx | client refusal >5 MB | app check present; harness refused the transfer at 5 MiB, so the browser path was not exercised | not exercised |
| valid.csv | 3 ready, quoted comma and leading zero preserved, no ignored columns | 3 ready; `Rao, Sita`, `09876543210` kept | pass |
| unknown-columns.xlsx | 1 ready + the three columns listed as skipped | "We skipped these columns…: Remarks, Blood group, Emergency contact." | pass |

## Row-level cases — 61 rows, every branch

The API-report (`qa/api-report.json`) compares every row's status with the manifest;
`edgeMismatches` is empty. Counts: 61 rows · 11 ready · 8 warnings · 42 errors.

| Sheet row | Case | Expected | Observed | Result |
|---|---|---|---|---|
| 3 | minimal row | ready | ready | pass |
| 4 | every field valid | ready | ready | pass |
| 5 | full name required | error | error | pass |
| 6 | one-letter name | warning | warning | pass |
| 7 | digits-only name | warning | warning | pass |
| 8 | name over 80 characters | error | error | pass |
| 9 | mobile required | error | error | pass |
| 10 | 9-digit mobile | error | error | pass |
| 11 | mobile starts with 5 | error | error | pass |
| 12 | +91 and spaces | ready | ready | pass |
| 13 | dashes in mobile | ready | ready | pass |
| 14 | duplicate mobile (first) | error | error | pass |
| 15 | duplicate mobile (second) | error | error | pass |
| 16 | already in this company | error | error | pass |
| 17 | live in another company | error | error | pass |
| 18 | reactivation + old code kept | warning | warning | pass |
| 19 | invalid role | error | error | pass |
| 20 | admin with office | error | error | pass |
| 21 | admin with manager | error | error | pass |
| 22 | viewer | ready | ready | pass |
| 23 | office not in list (with suggestion) | error | error | pass |
| 24 | skill not in list (with suggestion) | error | error | pass |
| 25 | more than 20 skills | error | error | pass |
| 26 | three skills | ready | ready | pass |
| 27 | duplicate code (first) | error | error | pass |
| 28 | duplicate code (second) | error | error | pass |
| 29 | code already used | error | error | pass |
| 30 | code over 50 characters | error | error | pass |
| 31 | manager not found | error | error | pass |
| 32 | reports to self | error | error | pass |
| 33 | manager loop (first) | error | error | pass |
| 34 | manager loop (second) | error | error | pass |
| 35 | manager row appears later | ready | ready | pass |
| 36 | later manager row | ready | ready | pass |
| 37 | manager row has an error | error | error | pass |
| 38 | reports to existing code | ready | ready | pass |
| 39 | impossible joining date | error | error | pass |
| 40 | two-digit joining year | error | error | pass |
| 41 | joining in the future | warning | warning | pass |
| 42 | joining over a year away | error | error | pass |
| 43 | joining before birth | error | error | pass |
| 44 | birth date in the future | error | error | pass |
| 45 | employee under 14 | error | error | pass |
| 46 | two-digit birth year | error | error | pass |
| 47 | PAN shape | error | error | pass |
| 48 | lowercase PAN is capitalised | ready | ready | pass |
| 49 | UAN 11 digits | error | error | pass |
| 50 | UAN typed as a number | error | error | pass |
| 51 | bank account 8 digits | error | error | pass |
| 52 | bank account typed as a number | error | error | pass |
| 53 | IFSC shape | error | error | pass |
| 54 | formula in a text cell | error | error | pass |
| 55 | same name, different number (first) | warning | warning | pass |
| 56 | same name, different number (second) | warning | warning | pass |
| 57 | shared bank (first) | warning | warning | pass |
| 58 | shared bank (second) | warning | warning | pass |
| 59 | designation over 100 | error | error | pass |
| 60 | PF account over 50 | error | error | pass |
| 61 | mobile as exponent text | error | error | pass |
| 62 | minimal row, trailing spaces | ready | ready | pass |
| 63 | employee code typed as a number | error | error | pass |

Spot checks of the message text (from the same report): the office error suggests
"Mysuru Branch", the skill error suggests the near match, the re-activation row says
"removed from the company earlier" **and** "Old code EMP-205 is kept", a row whose
manager row has an error says "Manager's row has an error…", the Admin with an
office is refused, and the Admin with a manager is refused.

## Flow cases

| # | Flow | Expected | Observed | Result |
|---|---|---|---|---|
| 1 | Upload step | Two full-width cards, template first with the 20-column facts, drop zone, drag-over state | matches the supplied design; drag-and-drop of the 61-row file parsed | pass |
| 2 | Breadcrumb | Console › Employees › Bulk import on both import screens | present, links to /admin and the Employees list | pass |
| 3 | Review header | Counts in the page line; chips with counts in the card header | "61 rows from edge-cases.xlsx · 11 ready · 8 warnings · 42 errors"; chips All 61 / Errors 42 / Warnings 8 / Ready 11 | pass |
| 4 | Table fit | No page scroll; row number, name, status and remove pinned; middle scrolls in the card | table 1086 px in a 1086 px card at 1268 viewport; doc scrollWidth = viewport | pass |
| 5 | Status word | Column name + severity, counted when several, never the word "Error" alone | "Mobile", "Bank account", "Full name", "2 warnings", "2 errors", "Ready" | pass |
| 6 | Hidden-column issue | A row whose only issue is on a hidden column still exposes it | status cell opens a strip listing "Bank account: …" / "Employee code: Old code EMP-205 is kept." | pass |
| 7 | Cell edit | Click opens the editor with the value and a rule hint; Enter saves, closes and does not re-open; focus returns | value selected, Enter closed it, active element = the cell button, no editor after 600 ms; Escape cancels | pass |
| 8 | One open cell | Opening another cell closes the first | pass | pass |
| 9 | Remove / Undo | Row removed, counts update, inline Undo restores it and its place | 61 → 60 rows, "Row 3 removed. Undo", restored to 61 | pass |
| 10 | Filters | Each chip filters, carries its count, resets to page 1 | Errors 42 → 2 pages, page 2 = 17 rows; Warnings 8; Ready 11 | pass |
| 11 | Pagination | 25 rows per page, sheet row numbers, clamped | "Showing rows 1–25 of 61 · Page 1 of 3", page 2 26–42 | pass |
| 12 | Sticky bar | Consequence sentence, counted primary, ghost download | "19 employees will be added. 42 rows with errors will be skipped." · Import 19 employees | pass |
| 13 | Error download (review) | 42 error rows with an Issue column, re-uploadable | 42 rows, template + Issue, blank-name row included | pass |
| 14 | Confirm dialog | Count, skip sentence, Send now (recommended) / Send later, re-check line | all present; Send later selectable; Escape cancels | pass |
| 15 | Progress | Count, bar, percentage, counters, Go to Employees, added-so-far | 0→12 progress, "0.0% complete" then 100%, last four named with sheet rows | pass after fix (see report) |
| 16 | Result (now) | One number, split, amber note, View / Download / Import another | 12 added · 0 skipped · 0 failed; SMS 2 sent in the later run, 12 not delivered in the pre-key run | pass |
| 17 | Result (skipped) | Skipped rows counted and downloadable | 2 added · 1 skipped · 0 failed; amber note; failed-rows file has Row/Name/Issue | pass |
| 18 | Undo | Quiet panel, count, refusal copy, 12 removed, DB check | memberships removed, batch `undone`, audit `member.import_undo` | pass |
| 19 | History | Statement rows, honest filters, per-row action | 6 rows, All 6 / Running 0 / Done 0 / Stopped 0 / Undone 6; done filter; inline undo; failed-rows download | pass |
| 20 | Mobile 390 | Table becomes cards, one problem line with Fix, chips scroll, full-width primary | rendered in a 390 px frame; no page-level horizontal scroll | pass |
| 21 | Bank/office/skill/manager writes | DB matches the sheet | managers (existing and in-file), skills, office enrolments (future joiner starts 2027-06-15), roles, codes, PAN/IFSC capitalised | pass |

## Database verification

Read-only SQL against `pnlreaijzslfymlnoti` after the 12-row import
(batch `9ce557a4-dceb-4ef4-8071-8062a4e580bf`):

- 12 rows in `employee_import_batches`-linked `employee_import_rows`, all `created`; `was_reactivated` true only for the removed member.
- `memberships`: 11 new + 1 re-activated (status `invited`), roles employee/company_admin/viewer as in the sheet, provided codes kept, blanks generated `EMP-210`…`EMP-214`, join dates stored as IST midnight, employment fields written.
- `user_skills`: Kiran 2, Meera 1, Sanjay 1, Deepa 2, Farid 1, Gauri 1, Harish 1, Sunita 1, others 0.
- `attendance_office_assignments`: 7 rows with the right offices; the future joiner's enrolment starts 2027-06-15.
- `manager_id`: existing member by mobile and by code, in-file manager chain, default owner for the rest, none for the Admin.
- `audit_log`: `member.invite` per row, `member.employment_update` where fields were written, one `member.import` summary, `member.import_undo` on undo.
- `invite_sms_audit`: `sent` for the 2-row Send now batch after the local hash key was set.
- After every undo the active membership count returned to 202, the pre-run value.

## Commands

```
fenzit-web: bun run typecheck · bun run lint (4 pre-existing warnings) · bun run check:styles · bun run check:design-system · bun run test  → 1540 pass, 0 fail (32 new import tests)
fenzit-be:  bun run typecheck · bunx jest  → 212 suites, 3993 tests pass (3 new)
```
