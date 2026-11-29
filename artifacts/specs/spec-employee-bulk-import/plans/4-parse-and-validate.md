# Plan — Story 4: parse upload and validate rows (stateless)

| | |
|---|---|
| Status | built 2026-11-29 (fenzit-be) — tests owed after the owner confirms the feature |
| Layer | BE (fenzit-be) |
| Covers | CAP-2, CAP-3 |
| Depends on | Stories 1, 3 |
| Plan review | done 2026-11-29 — patches folded in below ("Plan review patches" override Scope/ACs where they differ); owner questions answered 2026-11-29 (see "Owner answers") |

## Why this layer
The server is the only validator (constraint: never trust the browser). Existing-data checks (phone in another company, codes, managers) need the DB. The browser only shows results.

## Scope
1. **Parse** — `employee-import.parse.ts`, `parseEmployeeFile(buffer, contentType)`:
   - xlsx via exceljs; CSV via exceljs `csv.read` (no new dependency).
   - File-level rejections, one error code each (scenarios §5): unreadable/password-protected, > 5 MB, no data rows, > 500 rows (message names the count), missing required header (names it), old/missing version cell (xlsx only), customer template uploaded (missing required headers covers it).
   - Sheet pick: "Employees", else the first sheet whose header row matches.
   - Skip fully empty rows and the `EXAMPLE – delete me` row. Unknown columns ignored and listed.
   - Cell reading: rich text joined, numbers as plain digit strings (no exponent), dates from Excel serial or `DD/MM/YYYY` text or `YYYY-MM-DD`; never MM/DD. Trim, replace non-breaking spaces.
2. **Validate** — `employee-import.validate.ts`, pure function `validateRows(rows, snapshot, today)`:
   - Mobile cleaning per §6 (spaces, `-`, `()`, leading `+91`, `91` when 12 digits, `0`; numeric cell). Then `^[6-9]\d{9}$`.
   - All §6 errors and warnings, each `{ row, column, level: 'error'|'warning', message }`, message naming the column and the fix.
   - In-file checks: duplicate mobile (both rows), duplicate employee code, same name different number (warning), shared bank account (warning), manager loops across rows (graph walk), manager row that itself has an error → error "Manager's row has an error".
   - Closest-match suggestion for Role/Office/Skill (simple edit distance over the small list).
   - Formula-injection: a text cell starting with `= + - @` is an error.
   - Uses story 1 constants for UAN, bank account and age.
3. **Snapshot** — `employee-import.snapshot.ts`, `loadSnapshot(tenantId, phones)`: one query each for this company's members (phone, status, role, code), offices (active), skills (active), and a phone lookup across users for the file's phones returning only `{ phone, in_this_company_status, live_elsewhere: boolean, platform_admin, disabled }` — never the other company id/name.
4. **Endpoints** (controller from story 3, `@Can('member.employment')`):
   - `POST /members/import/parse` — raw xlsx body (existing `acceptXlsxBody`) or `text/csv` body (add a csv parser next to it, same 10 MB cap; the 5 MB rule is checked in code). Returns `{ rows, ignoredColumns, results }` (parse + validate in one call).
   - `POST /members/import/validate` — JSON `{ rows }` (≤ 500, class-validator DTO: each cell string ≤ 200 chars). Returns `{ results, counts: { total, ready, warning, error } }`.

## Out of scope
Saving anything. Column mapping UI.

## Acceptance criteria
Every row in scenarios §5 and §6 and the §10 QA seeds produce the expected result, e.g.:
1. `+91 98765 43210` and `098765-43210` clean to `9876543210`; exponent text like `9.87654321E+09` is an error "Format this column as Text" (P3, owner decision D2, corrected 2026-11-29).
2. `05/01/2026` reads as 5 Jan 2026; `31/02/2026` is an error.
3. Mobile live in another company → "This number is already registered with another company." (no company name anywhere in the response).
4. Removed-from-this-company → warning, not error.
5. Loop A→B→C→A across 3 rows → error on all three.
6. 501 rows → file-level reject naming 501.
7. Viewer / staff → 403.

## Tests (after owner confirms)
Table-driven validate tests per §6 line (boundaries: 0/1/many skills, 20 vs 21 skills, 80 vs 81 name chars); parse tests with real exceljs-built buffers; snapshot tenant isolation leg.

## Performance note
500 rows → constant number of queries (no per-row query). Phone lookup uses `in (...)` on the users phone index.

## Plan review patches (2026-11-29)
**Parsing safety**
- **P1 (high).** xlsx read with `ExcelJS.stream.xlsx.WorkbookReader`: stop at row 502 or column 40, reject any cell over 1,000 chars → "File is too big". Never `workbook.xlsx.load` (a 5 MB zip can inflate to GBs). AC: a crafted 1M-row / inflated file is rejected fast.
- **P2 (high).** CSV via `workbook.csv.read(stream, { map: v => v, dateFormats: [] })` so every cell stays a raw string (default turns `0987…` into a number and parses MM-DD-YYYY). Check `acceptXlsxBody` also takes `text/csv`; extend it if not. Web sends the content type from the file extension.
- **P3 (high).** A numeric xlsx cell in Bank account, UAN or PF account → error "Format this column as Text and type the number again" (leading zeros / digits past 15 are already lost). Mobile may be numeric (10 digits). Exponent text like `9.87654E+09` → error, never padded.
- **P4 (high).** Formula-prefix rule (`= + - @`, tab, CR, LF) applies after cleaning, and not to Mobile (so `+91 98765 43210` passes). A formula cell reads its cached result; no cached result → error. Parse strips one leading `'` (written by the error-rows file's escape).
- **P5.** Reuse holidays' `readDateCell`/`dateCellToIso` by moving them to a common helper — no third date reader.

**Rules**
- **P6 (high).** Office on a row whose Role is Admin or Viewer → error "Office is only for the Employee role" (enrolment accepts role `employee` only).
- **P7 (high).** Existing manager must be `active` and not disabled (house rule `assertManagerAssignable`); hierarchy depth ≤ `MAX_HIERARCHY_DEPTH`; cycles in the file → error. Same-file manager: see Q-3.
- **P8.** Employee-code duplicate check loads codes of all statuses (the unique index covers removed members too). A code on a row that re-activates a removed member: see Q-6.
- **P9.** Role / Office / Skill matched case-insensitively after trim. Phone lookup filters `country_code = '+91'`. The in-file duplicate check compares cleaned mobiles.
- **P10.** Disabled account message: see Q-5.

**Contract**
- **P11.** `ImportRowDto`: `rowNumber @IsInt` (original sheet row, the stable id used by validate, error-rows, commit and the web) plus the catalogue keys as optional `@IsString() @MaxLength(200)`; `rows @ArrayMaxSize(500) @ValidateNested`. Parse returns `rowNumber` per row; results are keyed by `rowNumber`. Dates are returned as display text DD/MM/YYYY.
- **P12.** Route `bodyLimit` ≈ 3 MB on validate (500 rows × 20 cells × 200 chars ≈ 2 MB > Fastify's 1 MiB default).
- **P13.** No row values (PAN, bank, UAN, PF, mobile) in logger calls, exception context or issue messages.
- **P14.** Split files: `parse.ts`, `validate-fields.ts`, `validate-file.ts` (cross-row checks), `suggest.ts`, `snapshot.ts` — each ≤ ~300 lines.
- **P15.** Rate limit: see Q-4.
- Accepted: bodies over 10 MB get Fastify's generic 413 — the web checks size before upload.
- New ACs: CSV keeps leading zeros; formula cell; unknown columns listed; example row skipped; a row with only an employee code is an error; customer template rejected; old version rejected; Office on an Admin row is an error.

## Owner answers (2026-11-29)
- **Q-3:** a manager may be an existing *invited* member or a same-file row (import only). Existing manager must be `invited` or `active`, not disabled, not removed/deactivated.
- **Q-4:** per-company rate limit on parse + validate, about 30 a minute → 429 with plain copy. No throttler exists in fenzit-be yet: use the smallest option (check `@nestjs/throttler` via Context7 at build, keyed by tenant; or a small in-memory counter with a `shortcut:` comment if single-instance only).
- **Q-5:** a disabled account shows "This number cannot be added" (same as single invite; no `disabled` flag leaves the API).
- **Q-6:** a removed member being re-added keeps their old employee code; a different code in the file → warning "Old code X is kept".
- **Q-12:** parse, validate (and error-rows in plan 7) are allowed for an expired subscription — use the subscription guard's existing exemption mechanism (check how `SubscriptionExpiryGuard` opts routes out at build time).

## Review Findings (code review 2026-11-29, group 2: stories 2, 3 and 4)

Four layers (blind, edge case, verification gap, acceptance) over the group 2 diff. Every item below was checked against the code or the live DB before rating.

### Decision needed
- [x] **D1. Body limit on validate (and commit).** Plan P12 asked for a route `bodyLimit` of about 3 MB; nothing sets one, so a full 500-row re-check can get a 413 at Fastify's 1 MiB default. Recommend: a route-level 3 MB limit on validate, error-rows and commit only (not a global raise).
- [x] **D2. Exponent mobiles.** AC 1 said `9.87654321E+09` cleans to `9876543210`; patch P3 says exponent text is an error. Code follows P3. Recommend: keep the error, fix AC 1 in this plan.
- [x] **D3. Two-digit years.** `20/03/95` reads as 2095 (shared `cell-read.ts`), so a date of birth fails as "must be in the past". Recommend: the import rejects a 2-digit year with "Use a 4-digit year"; holidays keep 20YY.

### Patch
- [x] **P1 (high).** xlsx is loaded whole with `workbook.xlsx.load` (`parse.ts:80`); plan P1 required the streaming reader that stops at row 502 / column 40. Also fixes the early row count that includes styled blank rows and the example row.
- [x] **P2 (high).** A person removed from this company but live in another passes as a re-activation (`row-rules.ts:241` returns before the `liveElsewhere` check); commit then hits `memberships_one_live_per_user`.
- [x] **P3 (high).** "Manager's row has an error" is missing (plan scope 2, scenarios §10; the `managers()` comment promises it). Needs a second pass in `validate.ts` after the file rules.
- [x] **P4.** A "Reports to" of `+91 98765 43210` fails the formula rule; skip the check when the value cleans to a mobile.
- [x] **P5.** A future joining date within a year has no warning (SPEC decided defaults, scenarios §6).
- [x] **P6.** A joining date before the date of birth is accepted; make it an error.
- [x] **P7.** A numeric cell in PF account or employee code is not an error (plan P3); `007` imports as `7`. Drop the dead `numericColumns.includes('mobile')` check.
- [x] **P8.** A formula cell with no cached result reads as blank instead of an error (plan P4).
- [x] **P9.** Fallback sheet pick takes the first non-Lists sheet (the Instructions sheet); pick the first sheet whose header matches (scenarios §5).
- [x] **P10.** A UTF-8 BOM ("CSV UTF-8" from Excel) breaks the first header match; strip it in `normaliseHeader`.
- [x] **P11.** Cell length cap checks plain strings only and says "File is too big"; check the read text, with its own message. Align the DTO cell `@MaxLength` with the parse cap so a long cell is a row error on re-check, not a whole-request 400.
- [x] **P12.** Duplicate `rowNumber` in the validate/error-rows body is not rejected; results get mixed. Reject at the DTO/service.
- [x] **P13.** The same skill twice in one row pushes the id twice; dedupe.
- [x] **P14.** Snapshot members query has no `country_code = '+91'` filter, unlike the phone lookup; a "Reports to" mobile can match the wrong person.
- [x] **P15.** `errorRows` does not spend the rate limit, though it runs the full snapshot.
- [x] **P16.** Loop error also lands on rows that only lead into a loop, and a self-report gets two errors.
- [x] **P17.** A "Reports to" that cleans to a mobile never falls back to an employee code (a 10-digit code can never match).
- [x] **P18.** "Same name, different number" warning counts rows whose mobile is invalid.
- [x] **P19.** The error-rows file's "Issue" column comes back in `ignoredColumns` on re-upload; treat it as known.
- [x] **P20.** Rate limiter map never drops expired companies; sweep on consume.
- [x] **P21.** New import tables are missing from `scripts/super/purge.ts` `EXPECTED_EDGES` and its delete steps, so the super purge tool aborts (found while checking the FK finding).
- [x] **P22.** No index on `employee_import_rows (membership_user_id, tenant_id)`: every membership delete scans the table. New migration (the table is already live). Also drop the stale "NOT APPLIED" header line.
- [x] **P23.** Tidy: delete `isLossyNumber` and the no-op ternary in `validate.ts`; move `ROLE_OPTIONS` to `columns.ts` (the validator now pulls in ExcelJS through the template); use the `Role` enum, not string literals; stray blank lines.
- [x] **P24.** `row-rules.ts` is 377 lines; split (for example the date and skill fields into their own file).

**Owner decisions (2026-11-29):** D1 — 3 MB route limit on validate, error-rows and commit (`src/common/route-body-limits.ts`, an onRoute hook); D2 — exponent mobiles stay an error, AC 1 corrected below; D3 — a 2-digit year in an import date is an error "Use a 4-digit year" (holidays unchanged).

**Applied 2026-11-29:** all of P1–P24. Notes:
- P1: instead of rewriting to the streaming reader, `src/common/spreadsheet/zip-guard.ts` inflates every zip entry with a byte cap (20 MB) before `xlsx.load`, counting real output, not declared sizes; the row loop stops at 501 kept rows, so styled blank rows are never counted.
- P3: `managerRowErrors` runs in `validate.ts` after the file rules and repeats until stable, so a whole chain under a bad row is flagged.
- P16/P17: one `resolveManager` (mobile first, then code, codes case-insensitive) used by the validator and the commit plan, so they cannot disagree.
- P22: index applied on live (`employee_import_rows_membership_idx`) and saved as migration `20261130000003`.
- P24: `row-rules.ts` split into `row-rules.ts` + `row-fields.ts`; manager rules moved to `manager-rules.ts` (all under 300 lines).
- Checks run: tsc clean in src (non-spec), eslint clean on group 2 files, jest 44 suites pass, purge tests pass, and a throwaway script confirmed the zip bomb, BOM CSV, +91 Reports to, future-join warning, case-insensitive code, removed-but-live-elsewhere, 2-digit year, single self-report error and manager-chain cases.

### Deferred (ledgered)
- Request-level tests: a `text/csv; charset=utf-8` upload through Fastify, and the rest of the plan's test list. Owner: the test phase after the owner confirms.
- Windows browsers may send `.csv` as `application/vnd.ms-excel` or empty. Owner: story 8 (the web upload sets `text/csv` from the file extension).

### Accepted (with reason)
- Existing-manager depth is not checked at validate: `assertManagerAssignable` re-checks at save and the row fails with a clear issue.
- A Viewer as manager: the single invite and PATCH allow it too (no role check in `assertManagerAssignable`); same house rule.
- Upload accepts more date forms than the review screen: parse shows DD/MM/YYYY back, and other typed forms get a clear error.
- `cell-read.ts` local-time fallback: moved word for word from holidays, and ExcelJS dates are normally UTC midnight (not verified on the Render TZ setting).
- Example-row marker could be lost in a re-typed file: rare, and the row is still shown on the review screen before any import.
- Snapshot queries in read committed: the commit re-checks everything per row.
- Batch counts may sum below total while running: the runner sets the final counts; `total_rows` is always set at insert.
- FKs to users `on delete restrict`: plan 2 P6, house pattern; purge handled by P21.
- Duplicate office names, short-name typo suggestions, the shorter "Reports to" header, formula-escape covering tab/CR: inert or polish.
- Rate limit spent before parse fails: intended (it limits the work, not the success).
