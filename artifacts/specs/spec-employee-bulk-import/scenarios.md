# Employee bulk import: scenarios, fields and edge cases

Companion of SPEC.md. Holds the field catalogue, template layout, error catalogue, screen behaviour and QA edge cases.
This is a **fresh build**. It does not reuse the customer import code (`fenzit-web/src/features/admin/bulkImport/`, `fenzit-be/src/customers/import/`).

## 0. Owner decisions (2026-11-29)

| # | Decision |
|---|---|
| D1 | **Who and where:** company admin, on the **web admin** Employees page only. No mobile app version, and not a staff tool. |
| D2 | **Rows with errors:** import the valid rows and skip the rows with errors ("Import 117, 3 skipped"). |
| D3 | **Invite SMS:** the admin chooses on the confirm step. The default is **Send now**; the other option is Later. |
| D4 | **Mobile already in this company:** the row is an error and is skipped. The import only creates employees, it never updates them. |
| D5 | **Fields:** all columns in §3. Only Name and Mobile are required. |
| D6 | **Phone:** India only, 10 digits. There is no country code column (row 3 of the table is dropped). |
| D7 | **v1 extras:** download error rows, import history, undo an import, fix cells on the review screen. All four are in v1. |
| D8 | **Stricter checks:** UAN must be exactly 12 digits, bank account 9–18 digits, age at least 14. They go into the **backend**, so the import and the profile edit form follow the same rules. |

## 1. Goal

A company admin can add many employees in one go:

1. Download an Excel template.
2. Fill it in.
3. Upload it.
4. See a review screen. Fix any problems there.
5. Confirm.

The template itself explains every column: whether it is required, what it is for, and where Fenzit uses it.

## 2. How an employee is created today (facts from the code and the DB)

- **Login and invite:** login is **phone + OTP**. There is no password and no email at sign-up. One endpoint creates the employee: `POST /auth/invite` (name, phone, role, skills, manager). It sends an invite SMS (MSG91), with a limit of 5 SMS per phone per hour and no per-company limit.
- **Status:** a new employee is `invited`. They become `active` on their first OTP login.
- **Employment and payroll fields** (PAN, bank, PF, dates and so on) are saved by a second call, `PATCH /members/:id/employment`.
- **Office** is saved by a third call, `PUT /attendance/enrolments/:id`.
- **Phone rules:**
  - A phone is unique across the whole platform.
  - A person can be live in **only one company at a time**.
  - A phone that was earlier **removed** from this company is re-activated with its old employee code.
- **Employee code:** auto-generated as `EMP-001` and so on, and unique within a company. It can also be set by hand.
- **No seat limit.** There is no limit on employee count anywhere today.
- **Who can invite:** `company_admin` and platform staff. Staff **cannot** set the employment fields.
- **Phone length differs by surface:** the app allows only +91 with 10 digits. The web and the backend allow any listed country code with 6–15 digits.

## 3. Template columns

Legend: **R** = required, O = optional, A = auto-filled if left blank.

| # | Column header in Excel | Req | Rule | Where we use it / why we ask |
|---|---|---|---|---|
| 1 | Full name | **R** | 1–80 characters | Shown everywhere (jobs, attendance, payslips) and in the invite SMS |
| 2 | Mobile number | **R** | 10 digits, starts with 6–9 (+91 default) | It is their **login**. The invite SMS and OTP go here. Must be unique. |
| 4 | Role | O | Employee / Admin / Viewer. Default Employee. Dropdown. | Decides what they can see and do in the app |
| 5 | Reports to (manager's mobile or employee code) | O | Must be an existing member, or a row in the same file. Not themselves, no loops. Not allowed for an Admin. | Leave approvals, team views. Default: company owner. |
| 6 | Skills | O | Names from Fenzit's skill list, comma-separated, max 20 | Job assignment: matching employees to jobs |
| 7 | Employee code | A | Max 50 characters, unique in the company. Blank → `EMP-NNN`. | Company's own ID. Shown on payslips and reports. |
| 8 | Designation | O | Max 100 characters | Payslip, profile |
| 9 | Department | O | Max 100 characters | Payslip, reports, filters |
| 10 | Date of joining (DD/MM/YYYY) | O | Valid date | Payroll proration, leave eligibility, attendance start |
| 11 | Office | O | Office name from a dropdown (this company's offices) | Attendance geofence: where they mark attendance |
| 12 | Date of birth (DD/MM/YYYY) | O | Valid date, in the past, age at least 14* | PF/ESI forms, records |
| 13 | Father's name | O | Max 100 characters | PF forms (statutory) |
| 14 | Mother's name | O | Max 100 characters | Records |
| 15 | Spouse's name | O | Max 100 characters | PF nominee forms |
| 16 | PAN | O | `ABCDE1234F`, converted to capitals | TDS on salary, Form 16 |
| 17 | UAN | O | 12 digits* | PF contribution |
| 18 | PF account number | O | Max 50 characters | PF contribution |
| 19 | Bank account number | O | 9–18 digits*, kept as text | Salary payout |
| 20 | IFSC | O | `ABCD0XXXXXX`, converted to capitals | Salary payout |
| 21 | Bank name | O | Max 100 characters | Salary payout |

\* Stricter than the DB today; owner decision D8 makes them backend rules shared with profile edit.

**Not in v1:**
- Salary structure: nested pay components. These are set per employee later.
- Exit date: it makes no sense for a new joiner.
- Job settings (can create jobs / job approval needed). These use the defaults.
- Photo: the employee sets their own photo.
- Aadhaar, emergency contact: these are not in the schema yet.

## 4. Template design

- **Sheet 1 "Instructions":** what to do in 4 steps, plus a table of every column: required or not, the format, an example, and why we need it (the last column of the table above).
- **Sheet 2 "Employees":**
  - The header row is frozen. Required headers end with ` *` and are coloured. Each header has a cell note with its rule.
  - Phone, account number, UAN and PIN-like columns are set as **Text**, so Excel does not drop leading zeros or show the number as `9.87E+09`.
  - Date columns carry the format in the header text.
  - One greyed example row, marked `EXAMPLE – delete me`. The parser also skips it if the user leaves it in.
  - Dropdowns for Role and Office. Skills cannot be a dropdown because one cell may hold several skills, so the list goes on the Lists sheet.
- **Sheet 3 "Lists":** hidden and protected. It holds this company's offices, the role names, the skill names and the dial codes. The template is **generated per company** at download time.
- **Template version:** a hidden version cell. An old or foreign template is rejected with "Please download the latest template".
- **CSV:** also accepted. It must have the same headers.

## 5. Upload: file-level checks (the whole file is rejected, with a clear message)

| Scenario | Message (draft) |
|---|---|
| Not .xlsx/.csv, or corrupt/password-protected | "We could not read this file. Upload the .xlsx template or a .csv." |
| File too big (> 5 MB) or a zip bomb | "File is too big. Keep it under 5 MB." |
| No data rows (only header/example) | "No employees found in the file." |
| More than 500 rows | "This file has 812 employees. Upload at most 500 at a time." |
| A required column header is missing or renamed | "Column 'Mobile number' is missing. Use the downloaded template." |
| Old template version | "This template is out of date. Download it again." |
| Extra unknown columns | Ignored, and listed as an info note: "These columns were ignored: …" |
| Several sheets | Read only the "Employees" sheet. If it is missing, use the first sheet that has a matching header. |
| Fully empty rows in the middle | Skipped silently |
| Company subscription expired | Blocked: the global subscription guard refuses all writes with "Your company subscription has ended…" |

## 6. Row-level checks (shown on the review screen)

**Errors: the row cannot be imported until it is fixed**

- Name or mobile is blank.
- Mobile is not 10 digits after cleaning, or is a non-Indian number with no country code.
- Cleaning rules: remove spaces, `-`, `(`, `)`. Remove a leading `+91`, `91` (when 12 digits) or `0`. Accept the value even if Excel turned it into a number.
- The same mobile appears twice **in the file** (both rows are flagged).
- Mobile is **already in this company** (invited, active or deactivated).
- Mobile is **live in another company**. We can't show which company (privacy), so the message is "This number is already registered with another company."
- Mobile belongs to Fenzit staff, or to a disabled account.
- Role / Office / Skill value is not in the list. Suggest the closest match (for example "Tecnician" → did you mean …).
- More than 20 skills.
- Manager not found, manager is themselves, the managers form a loop (A→B→A), or the employee is an Admin who has a manager.
- Employee code is already used in the company, or twice in the file.
- Bad date (31/02/2026), DOB in the future, or joining date more than one year in the future.
- PAN / IFSC / UAN in the wrong format. Text too long.
- A cell starts with `=`, `+`, `-` or `@` and is not a valid phone number (formula-injection safety). Blocked in text fields.

**Warnings: can be imported, but worth a look**

- Mobile was **removed from this company earlier**. The person is re-added with their old employee code.
- Name looks odd: all digits, or only 1 character.
- Joining date is in the future. This is fine for planned joiners.
- Two rows have the same name but different numbers.
- Two employees share the same bank account number.

## 7. Review screen

- **Top summary:** "120 rows · 112 ready · 5 warnings · 3 errors", with a filter: All / Errors / Warnings.
- **Table:** one row per employee. Bad cells are red, warning cells are amber. Tap a cell to see the exact message and fix it in place. Each fix is re-checked at once.
- **Row actions:** edit, or remove the row from this import.
- **Main button:** "Import 117 employees". When some rows still have errors: "3 rows with errors will be skipped".
- **"Download rows with errors (.xlsx)":** only the failed rows, the same columns plus an "Issue" column. The user fixes it offline and uploads again.
- **Leaving the page:** a "Your changes will be lost" warning.
- **Before confirming:** a choice of **Send invite SMS now** (default) or **Later**. If they pick Later, they send invites from the Employees page.

## 8. Commit (the final save)

- The server **checks every row again**. It never trusts the review screen, because data may have changed since then (for example, someone added the same phone from the app).
- **Order of creation:** managers first (rows that others report to), then the rest.
- **Per row:** create the user + membership + skills, then the employment fields, then the office, in **one transaction per row**. A failure in row 40 does not undo rows 1–39, and does not leave row 40 half-made.
- **Idempotency key:** a double-click, a network retry or a refresh must not create duplicates. A replay returns the first result.
- **Two admins** importing at the same time are kept safe by the existing per-phone and per-company locks.
- **Progress:** "Importing 45 of 117…". The user can leave the page, and the import keeps running on the server.
- A batch record is kept: who ran it, when, the file name, and the created / failed counts.

## 9. After import

- **Result screen:** "114 employees added · 3 failed". The 3 failed rows (rare at this stage, for example a race with another admin) can be downloaded as a report.
- **Invite SMS:**
  - Sent one by one after the commit. Each employee's SMS status shows on the Employees page (sent / failed). The existing "Resend invite" works for those.
- **Employees list:** the new employees appear with the `Invited` status.
- **Import history:** a list of past imports with their counts.
- **Undo a batch:** "Undo this import" marks all its employees as removed (never a hard delete; re-activated members go back to removed). Allowed even after invite SMS, but refused for the whole batch if any of its employees has logged in, been given a job or marked attendance; the message names them.

## 10. Edge cases list (QA checklist seed)

- Phone column stored as a number: leading zero lost, scientific notation, `+91 98765 43210`, `098765-43210`.
- Dates as Excel serial numbers, as text `05/01/2026` (always read as 5 Jan, never 1 May), or as `2026-01-05`.
- Leading/trailing spaces, non-breaking spaces, emoji, Hindi/Tamil names (must be allowed).
- A row with only an employee code and nothing else is treated as an error, not as an empty row.
- The same person appears twice, with a +91 and a non-+91 version of the number.
- The manager is a row further down the file, the manager's own row has an error, or a loop runs across 3 rows.
- An office is archived between download and upload.
- A skill is deactivated in the catalogue between download and upload.
- A user uploads the customer template by mistake.
- 500 rows on a slow 3G connection.
- The browser tab is closed mid-import.
- A platform staff member or viewer calls the import endpoints: refused (D1, company admin only).
