# Plan — Story 3: column catalogue and per-company template download

| | |
|---|---|
| Status | built 2026-11-29 (fenzit-be) — tests owed after the owner confirms the feature |
| Layer | BE (fenzit-be) |
| Covers | CAP-1 |
| Depends on | Story 1 (rule constants) |
| Plan review | done 2026-11-29 — patches folded in below ("Plan review patches" override Scope/ACs where they differ); owner questions answered 2026-11-29 (see "Owner answers") |

## Why this layer
The parser (story 4) and the template must never drift; the holidays bulk feature already proved the pattern of BE-generated xlsx with exceljs. The company's offices, roles and skills are server data.

## Scope
New folder `src/members/import/` (fresh code; nothing from `src/customers/import`):

1. `employee-import.columns.ts` — the single column catalogue: for each of the 20 columns in scenarios §3: `key`, `header` (exact Excel text, required ones end with ` *`), `required`, `rule` (plain text), `example`, `purpose`, `kind` (`text` | `date` | `list`), `max`. Also `TEMPLATE_VERSION = 1`, `MAX_ROWS = 500`, `MAX_BYTES = 5 * 1024 * 1024`, sheet names.
2. `employee-import.template.ts` — `buildEmployeeTemplate({ offices, skills })` with exceljs:
   - **Instructions** sheet: 4 steps + one table row per column (Required, Format, Example, Why we ask).
   - **Employees** sheet: frozen header, required headers coloured, a cell note per header with the rule, every column `numFmt '@'` (text) so phones/UAN/account keep leading zeros, date headers carry `(DD/MM/YYYY)`, one grey example row whose Full name starts `EXAMPLE – delete me`.
   - Data validation dropdowns: Role (Employee / Admin / Viewer) and Office (active offices only) pointing at the Lists sheet ranges, rows 2–501.
   - **Lists** sheet: hidden (`veryHidden`) and protected; offices, roles, active skill names; the version cell (e.g. `Lists!Z1 = fenzit-employee-template:v1`).
3. `employee-import.controller.ts` — `GET /members/import/template`, `@Can('member.employment')` (company admin only; staff and viewers refused — this permission already excludes platform admins). Streams the buffer with xlsx MIME and `fenzit-employees-template.xlsx` filename (holidays controller pattern).
4. `employee-import.service.ts` — loads active offices (tenant) and active skills, calls the builder.
5. Register in `members.module.ts`.

## Out of scope
CSV template download (CSV upload is still accepted in story 4). Pre-filling existing employees.

## Acceptance criteria
1. Company admin downloads a file that opens in Excel / Google Sheets with 3 sheets, Lists hidden.
2. Role and Office cells show dropdowns with this company's office names; an archived office is absent.
3. Typing `0987654321` in Mobile keeps the leading zero; a 12-digit UAN does not become `1.23E+11`.
4. Every column of scenarios §3 appears in Instructions with rule + purpose.
5. Employee, viewer and platform staff get 403.

## Tests (after owner confirms)
Builder unit test reads the buffer back with exceljs: sheet names, header texts equal the catalogue, validation ranges, version cell, Lists hidden. Controller permission test.

## Plan review patches (2026-11-29)
- **P1.** Office list formula uses a quoted absolute range `'Lists'!$A$2:$A$N`; skip the Office dropdown when the company has no offices (an empty range is an invalid validation). Protect the Lists sheet with a low `spinCount` (default 100000 costs ~600 ms per download).
- **P2.** The workbook builder is a reusable function (`buildImportWorkbook(catalogue, lists, rows?)`) — story 7's error-rows file calls it so it carries the Lists sheet and version cell and uploads back unchanged (CAP-5).
- **P3.** Bank account, UAN, PF and Mobile columns are formatted as Text (`numFmt '@'`).
- **P4.** Files stay under ~300 lines: `employee-import.columns.ts`, `template.ts` (builder), controller method in the members import controller.
- New ACs: version cell present; archived skill absent from the list; example row present; a company with zero offices still builds and opens.
