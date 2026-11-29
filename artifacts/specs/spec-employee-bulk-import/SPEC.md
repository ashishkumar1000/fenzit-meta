---
id: SPEC-employee-bulk-import
companions:
  - scenarios.md
sources: []
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

# Employee bulk import (web admin)

## Why

Pain to solve. A company admin onboarding a team today adds employees one at a time (name + mobile), then fills employment, payroll and office details per person on separate screens. For a business with 30–300 field staff this is hours of repeat work and a reason to stall during onboarding. Bulk import lets the admin fill one Excel file, see every problem before anything is saved, and add the whole team in one go. The existing customer import is not a base: the owner wants this written fresh.

## Capabilities

- **CAP-1**
  - **intent:** Company admin can download an Excel template made for their company, with an instructions sheet that says for every column whether it is required, its format, an example, and where Fenzit uses it.
  - **success:** Downloaded file opens in Excel/Google Sheets; it has Instructions, Employees and hidden Lists sheets; Role and Office dropdowns list this company's values; Mobile and other number-like columns keep leading zeros; each column in `scenarios.md` §3 appears with its rule and purpose.
- **CAP-2**
  - **intent:** Admin can upload the filled template (.xlsx or .csv); problems with the file as a whole reject it with a specific message.
  - **success:** Each file-level case in `scenarios.md` §5 (wrong type, too big, empty, over 500 rows, missing required column, old template version) produces its own message and no rows are processed; unknown columns are ignored and listed.
- **CAP-3**
  - **intent:** System checks every row against field rules, the rest of the file, and existing data, and marks each problem as an error (blocks the row) or a warning (does not).
  - **success:** Every row-level case in `scenarios.md` §6 is detected with a message that names the column and the fix; Excel-mangled mobiles (number type, `+91`, leading 0, spaces) are cleaned before checking.
- **CAP-4**
  - **intent:** Admin can review all rows before saving: see counts, filter to errors or warnings, fix a cell in place, or remove a row.
  - **success:** Summary shows total/ready/warning/error counts; a fixed cell is re-checked (including file-wide and existing-data checks) and counts update; removed rows are not imported.
- **CAP-5**
  - **intent:** Admin can download the rows that still have errors as an Excel file to fix offline and upload again.
  - **success:** File holds only error rows, same columns as the template plus an Issue column, and uploads back without edits to its structure.
- **CAP-6**
  - **intent:** Admin can confirm, and the system saves every valid row, skipping rows with errors.
  - **success:** Server re-checks every row at commit; each row is saved fully or not at all; a retried or double-clicked confirm creates no duplicates; a manager row in the same file is created before rows that report to it; progress is shown and the import finishes even if the admin leaves the page.
- **CAP-7**
  - **intent:** Admin chooses at confirm whether invite SMS go out now (default) or later.
  - **success:** With "Now", each new employee gets the existing invite SMS and their SMS status shows on the Employees page; with "Later", no SMS is sent and the existing resend action sends it.
- **CAP-8**
  - **intent:** Admin sees a result summary after import and a history of past imports.
  - **success:** Result shows added and failed counts; history lists each import with who ran it, when, file name and counts.
- **CAP-9**
  - **intent:** Admin can undo an import while none of its employees has started using Fenzit.
  - **success:** Undo marks every employee of the batch as removed (same as the existing remove action, including members it had re-activated) when none of them has logged in, been assigned a job or marked attendance, even if invite SMS went out; otherwise the whole undo is refused and names the blocking employees.
- **CAP-10**
  - **intent:** UAN, bank account and date-of-birth rules are the same in import and in the single profile edit.
  - **success:** UAN not exactly 12 digits, bank account outside 9–18 digits, or age under 14 is rejected by both the import and `PATCH /members/:id/employment`; the UAN and bank rules also hold as database constraints.

## Constraints

- Only an active company admin of the company can use the import; platform staff and viewers are refused. Web admin only; no mobile app surface.
- Fresh build: no code from `fenzit-web/src/features/admin/bulkImport/` or `fenzit-be/src/customers/import/` is imported or copied.
- Every rule of the single invite applies to each row: one live membership per phone across companies, a removed member of this company re-activates with their old employee code, platform staff and disabled users refused, manager rules (same company, not self, no loops, none for admins).
- Create-only: a mobile already a member of this company is a row error; the import never updates an existing employee.
- Mobile is India only, 10 digits starting 6–9; no country code column.
- The server never trusts the browser's validation; commit re-validates.
- Never reveal which other company holds a mobile number.
- PAN, bank account, UAN and PF values never appear in logs or audit text.
- Exported Excel cells starting with `=`, `+`, `-` or `@` are escaped.
- An expired subscription blocks import writes (existing global `SubscriptionExpiryGuard`).

## Non-goals

- Updating existing employees from Excel (bulk edit).
- Salary structure, exit date, job settings, photo, Aadhaar and emergency contact columns.
- Mobile app import, CSV/Excel column mapping UI, non-Indian mobiles.
- Moving the customer import onto the new code.
- A seat or employee-count limit.

## Success signal

- An admin downloads the template, fills 100 employees including a few deliberate mistakes, uploads, fixes the mistakes on the review screen, confirms, and sees 100 employees in the Employees list as Invited with SMS sent — with no duplicate created on a repeat click, and the batch undoable until someone logs in.

## Decided defaults

- At most 500 rows and 5 MB per file.
- Dates are DD/MM/YYYY text or Excel date values, never MM/DD.
- Joining date more than one year ahead is an error; a future date within a year is a warning.
- Manager column takes an existing member's mobile or employee code, or a row in the same file.
- Warnings never block and need no acknowledgement.
- Undo never hard-deletes; it is all-or-nothing per batch.
- Age 14+ is checked in the API only (a database CHECK cannot use today's date).
