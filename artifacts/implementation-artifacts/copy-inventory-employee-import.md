# Employee bulk import — copy inventory

> **Status:** the rewritten copy was applied on 2026-11-30. This file records
> the strings before that rewrite and the brief given to the rewrite agent; it
> is not the current UI copy.

Every user-facing English string used by Employees → Bulk import. Placeholders in
`{braces}` are filled at runtime; keep the braces and their names when rewriting.
`{count}`-style phrases marked **plural** have a singular/plural switch in code —
give both forms, or a rewrite that works for 1 and many.

Sections 1–13 are the screen copy. Section 14 is the copy that comes from the
server and is displayed as-is (file errors and row issues). Section 15 is the
downloaded Excel files. Section 16 is the template workbook.

---

## 1. Page frame and steps

- Breadcrumb: **Bulk import**
- Tabs: **All Employees** / **Bulk Import**
- Step strip (aria-label **Import steps**):
  - **Download template**
  - **Upload and fix**
  - **Import**
  - Screen-reader only: **Completed**, **Current step**
- Page title: **Import employees**
- Lede with no file: **Add your team from one Excel sheet. Nothing is saved until you confirm.**
- Lede with a file: **{n} row(s) from {file} · checking…**
- Lede with counts: **{n} row(s) from {file} · {ready} ready · {warning} warning(s) · {error} error(s)**
- Header action: **Upload another file**
- Header action, no file: **Import history** (clock icon)
- Unsaved-work dialog (in-page): title **Upload another file?**; body **The rows you checked here will be lost. Nothing has been saved yet.**; leave button **Discard and upload another**; stay button **Stay and keep editing**
- Unsaved-work dialog (navigation): title **Leave the import?**; body **The rows you checked here will be lost. Nothing has been saved yet.**; leave button **Leave import**; stay button **Stay and keep editing**
- Closing/reloading the tab uses the browser's own unsaved-changes prompt; there is no custom string.

## 2. Upload step

### Step 1 card

- Heading: **Step 1 · Get the template**
- Body: **The sheet already has your roles, offices and skill list in its dropdowns. Required columns are marked with an asterisk.**
- Button: **Download template**; busy: **Downloading…**
- File name under the button: **fenzit-employees-template.xlsx**
- Facts:
  - **20 columns · 2 required: Full name and Mobile number**
  - **Dates as DD/MM/YYYY**
  - **Up to 500 employees per file, 5 MB**

### Step 2 card

- Heading: **Step 2 · Upload the filled sheet**
- Drop zone: **Drop the file here**
- While dragging over: **Drop it here**
- While parsing: **Checking your file…**
- Between the drop text and button: **or**
- Button: **Choose a file**
- Hint: **Excel (.xlsx) or CSV (.csv), up to 5 MB**
- Below the drop zone: **Every row is checked before anything is saved. You can fix a cell, remove a row, or download the rows with errors.**
- Client refusals:
  - **Upload the .xlsx template or a .csv file.**
  - **File is too big. Keep it under 5 MB.**
- Error alert button: **Choose another file**

## 3. Review card header

- Heading: **Rows to import**
- Count while checking: **Checking…**
- Count: **{n} of 500** (500 is the per-file cap; if the file somehow has more, the larger number is shown)
- Filter group aria-label: **Filter rows**
- Filter chips, each with its count: **All {n}**, **Errors {n}**, **Warnings {n}**, **Ready {n}**
- Row removed: **Row {n} removed.** followed by **Undo**
- Row restored: **Row {n} restored.**

## 4. Review table

Column headers, left to right:

**#**, **Full name**, **Mobile**, **Role**, **Reports to**, **Skills**, **Employee code**,
**Designation**, **Department**, **Joining**, **Office**, **Date of birth**,
**Father's name**, **Mother's name**, **Spouse's name**, **PAN**, **UAN**,
**PF account**, **Bank account**, **IFSC**, **Bank name**, **Status**

- Hidden header, screen-reader only: **Severity**, **Remove**
- Empty required cell: **Missing**
- Empty optional cell: **—**
- Each cell button aria-label: **{column label}, row {row number}**; when it has a problem, **{column label}, row {row number}, error** or **…, warning**
- Status button aria-label: **{status word}, row {row number}**
- Remove button aria-label and title: **Remove row {row number}**

Status words (the short chip uses the column name; the full word is in the tooltip and aria-label):

- Ready: **Ready**
- One error: **{column} error**; one warning: **{column} warning**
- Several errors only: **{n} error(s)**
- Several warnings only: **{n} warning(s)**
- Both: **{n} errors, {m} warnings**
- Column names used in the words: **Full name**, **Mobile**, **Role**, **Reports to**, **Skills**, **Employee code**, **Designation**, **Department**, **Date of joining**, **Office**, **Date of birth**, **Father's name**, **Mother's name**, **Spouse's name**, **PAN**, **UAN**, **PF account**, **Bank account**, **IFSC**, **Bank name**

Pager:

- **Showing rows {from}–{to} of {total}**
- **{n} more row(s)** (shown only when more rows follow; singular/plural)
- Buttons: aria-label **Previous page**, **Next page**; group aria-label **Rows pages**

Empty filter: **No rows match this filter.**

Re-check failed: **{server message} The counts may be out of date. Try again** — button **Try again**

Unknown columns: **We skipped these columns because they are not in the template: {comma-separated list}.**

## 5. Cell editor and row messages

- Text editor aria-label: **{column label}, row {row number}**
- Role select placeholder: **Choose a role**
- Office select placeholder: **No office**
- Help lines under the editor:
  - Mobile: **10 digits, starting with 6, 7, 8 or 9.**
  - Joining: **DD/MM/YYYY, for example 15/03/2026.**
  - Date of birth: **DD/MM/YYYY, at least 14 years ago.**
  - Skills: **Separate skills with commas.**
  - PAN: **Five letters, four digits, one letter.**
  - UAN: **12 digits.**
  - Bank account: **9 to 18 digits.**
  - IFSC: **ABCD0XXXXXX.**
- Message strip under the row lists each issue as **{column}: {message}** and ends with **Done**

Phone cards:

- Missing name: **Missing name**
- Missing mobile: **No mobile**
- Row label: **Row {n}**
- Screen-reader metadata labels: **Mobile:**, **Role:**, **Office:**
- Problem action: **Fix**
- Multiple problems: **All {n} problems** / **Hide the list**
- In-place editor actions: **Cancel**, **Save**
- Remove: **Remove row**

## 6. Sticky action bar

- While checking: **Checking every row…**
- Nothing importable: **No rows are ready to import. Fix at least one row first.**
- Consequence: **{n} employee(s) will be added.**
- Skip sentence appended when errors exist: **{n} row(s) with errors will be skipped.**
- Download button: **Download rows with errors (.xlsx)**; busy: **Preparing…**
- Primary, no importable rows: **Import employees**
- Primary: **Import {n} employee(s)**

## 7. Confirm dialog

- Title: **Import {n} employee(s)**
- Body when rows will be skipped: **{n} row(s) has/have errors and will be skipped. You can fix them and import again later.**
- Body when none will be skipped: **Every row will be imported.**
- Section label: **Invite SMS**
- Option 1: **Send now**; badge **Recommended**; body **Each employee gets the invite SMS as soon as their row is saved.**
- Option 2: **Send later**; body **No SMS now. Send invites from the Employees list when you are ready.**
- Hint: **Every row is checked again before it is saved. A second click will not create duplicates.**
- Buttons: **Cancel**; **Starting import…** while busy; **Import {n} employee(s)**

## 8. Progress screen

- Page title: **Importing employees**
- Subtitle: **{file} · keeps running if you leave the page**
- Header action: **Import history**
- Progress card: **{done} of {total} rows**; **{x}% complete**
- Progress bar aria-label: **Import progress**
- Progress bar aria-valuetext: **{created} added, {failed} failed, {skipped} skipped**
- Live-region milestone: **{25|50|75} percent done**
- Counter labels: **added**, **skipped**, **failed**
- Footer sentence: **This keeps running if you leave the page. You can come back to it from Import history.**
- Footer action: **Go to Employees**
- Added-so-far card: **Added so far**; unnamed row **Unnamed row**; row label **Row {n}**; footer **Showing {shown} of {added} added**
- SMS note: **The invite SMS is sent after the last row is saved.** or **Invites are set to send later. Send them from the Employees list.**

## 9. Result screen

- Page title: **Import finished** (or **Import undone** when the batch was undone)
- Subtitle: **{file} · finished at {time}**
- Header action: **Import history**
- Headline: **{n} employee(s) added**; interrupted: **The import stopped**; undone: **{n} employee(s) was/were added**
- Normal lede: **They are in the Employees list as Invited, with their employee codes assigned.**
- Interrupted lede: **The import stopped. {n} employee(s) was/were added. Fix the remaining rows in your original file and upload just those.**
- Counter labels: **added**, **skipped**, **failed**
- Skipped/failed note: **{n} row(s) had errors while you were checking and was/were not imported.** and **{n} row(s) failed while saving and can be downloaded.** (each half appears only when its count is above zero)
- Actions: **View {n} employee(s)**; **Download failed rows (.xlsx)**; busy **Preparing…**; **Import another file**
- Failed rows list aria-label: **Rows that did not import**
- Failed row line: **Row {n}, {name}**; fallback reason **Not imported**
- SMS status words used in that list: **Waiting to send**, **Sent**, **Not sent (SMS failed)**, **Not sent**, **Not sent (SMS is not set up)**, **Not sent (daily limit reached)**, **Not sent (already active)**

### Invite SMS card

- Heading: **Invite SMS**
- When invites are set to later: **Invites were not sent. Send them from the Employees list when you are ready.**
- When sent now, all sent: **Sent to all {n} employee(s). Each employee's status is on their row in the Employees list.**
- When sent now, some not sent: **Each employee's status is on their row in the Employees list.**
- Rows: **{n} sent**, **{n} not delivered**, **{n} waiting**

### Undo section

- Heading: **Undo this import**
- Body: **Removes every employee this import added. It is refused if any of them has logged in, been given a job, or marked attendance.**
- Button: **Undo import**
- Availability: **Available while none of them has used Fenzit.**
- After undoing: **This import was undone. The employees added by it were removed.**
- Confirm panel aria-label: **Confirm undo**
- Confirm title: **Undo this import?**
- Confirm body: **All {n} employee(s) added by this import will be removed from your company. Invite SMS already sent cannot be taken back. You can import them again later.**
- Confirm buttons: **Keep employees**; **Undoing…** while busy; **Undo import**
- Refusal: **These people are already in use, so the import cannot be undone. Nothing was changed.**
- Blocked list: **Blocked by: {names}**; the list is names separated by commas with **, and {n} more** after the first ten.

## 10. Import history

- Heading: **Recent imports**
- No history: **No imports yet.**
- Filter group aria-label: **Filter imports**
- Chips with counts: **All {n}**, **Running {n}**, **Done {n}**, **Stopped {n}**, **Undone {n}**
- Empty filter: **No imports match this filter in the imports loaded so far.**
- Column headers: **When**, **File**, **By**, **Result**, **Status**, **Action**
- Missing person: **Unknown**
- Date: day and short month, then time, e.g. **30 Nov, 10:46 am**; the year is added only when it is not the current year, e.g. **28 Nov 2025, 6:40 pm**
- Result, running: **{created} of {total} added so far**
- Result, finished: **{n} added**, plus **· {n} skipped** only when above zero, plus **· {n} failed** only when above zero (failed in red)
- Undone row, second line: **undone by {name}**
- Status words: **Running**, **Done**, **Stopped**, **Undone**
- Actions: **View progress**, **Download failed rows**, **Undo**; no action **—**
- Undo panel aria-label: **Confirm undo**
- Undo panel body: **Undo removes the {n} employee(s) this import added. It is refused if any of them has logged in, been given a job, or marked attendance.**
- Undo panel buttons: **Keep employees**; **Undoing…**; **Undo import**
- Paging/loading: **Load more**; **Loading…**; **Try again**
- Loaded-only note: **Filtering the imports loaded so far.**

## 11. Batch page loading and failures

- Loading: **Loading the import…**
- Not found: **This import was not found. It may belong to another company or the link is wrong.**; link **Back to import**
- Load failed: **We could not load this import. Please try again.**; link **Back to import**
- Poll or action error: **{mapped error message}**; button **Try again**
- Notification: **{mapped error message}** (e.g. the failed-rows download failing)

## 12. Error copy from the shared map that can appear on these screens

- **Your session has ended. Please sign in again.**
- **You do not have permission to do this.**
- **Please check the highlighted fields and try again.**
- **We could not find this information. It may have been removed.**
- **This information already exists.**
- **This person is already part of your team.**
- **Too many attempts. Please wait a few minutes and try again.**
- **Your company's plan has ended. Ask Fenzit support to renew it before making changes.**
- **Another import is still running for your company. Wait for it to finish, then try again.**
- **These rows changed since you last tried. Check them and confirm the import again.**
- **Something went wrong. Please try again.**
- **Something went wrong on our side. Please try again in a moment.**
- **Please select a company first. Search for the person and choose the company you want to manage.**
- **The download did not return an Excel sheet.**
- **The server took too long to respond. Try again.**
- **Could not reach the server. Check your connection and try again.**

## 13. Accessibility-only text

- Severity column header: **Severity**; remove column header: **Remove**
- Status cell: **{status word}, row {n}**
- Cell: **{column label}, row {n}** (+ **, error** / **, warning**)
- Remove button: **Remove row {n}**
- Step strip: **Import steps**, **Completed**, **Current step**
- Filters: **Filter rows**, **Filter imports**
- Pager: **Rows pages**, **Previous page**, **Next page**
- Progress: **Import progress**, **{25|50|75} percent done**
- Failed rows: **Rows that did not import**
- Undo panels: **Confirm undo**
- Phone metadata: **Mobile:**, **Role:**, **Office:**
- Tabs navigation: **Page sections**; breadcrumb navigation: **Breadcrumb**

## 14. Server messages displayed in the upload and review

These are sent by the API and shown verbatim (file-level errors in the upload alert,
row issues in the table strip and phone cards). Do not change `{placeholders}`
or column names unless the server is changed too.

### File-level refusals (upload alert)

- **Upload the filled .xlsx or .csv file.**
- **Upload the .xlsx template or a .csv.**
- **We could not read this file. Upload the .xlsx template or a .csv.**
- **File is too big. Keep it under 5 MB.**
- **This file holds too much data. Upload at most 500 employees in the template.**
- **This template is out of date. Download it again.**
- **Column '{column}' is missing. Use the downloaded template.**
- **Row {r}, {column}: this cell has a formula with no saved value. Type the value instead.**
- **Row {r}, {column}: this cell is longer than {max} characters.**
- **No employees found in the file.**
- **This file has more than 500 employees. Upload at most 500 at a time.**
- **You are checking files too quickly. Wait a minute and try again.**
- **This request has no valid request ID. Update the app and try again.**

### Row issues, names and mobile

- **Full name is required.**
- **Full name must be 80 characters or fewer.**
- **This name looks odd. Check it is the full name.** (warning)
- **Mobile number is required.**
- **Format this column as Text and type the number again.**
- **Mobile number must be 10 digits and start with 6, 7, 8 or 9.**
- **This number cannot be added.**
- **This number is already in this company.**
- **This number is already registered with another company.**
- **This mobile number appears more than once in the file.**
- **This person was removed from the company earlier. They are added back with their old employee code.** (warning)

### Role, office and skills

- **Role "{raw}" is not one of the options. Did you mean "{near}"?**
- **Role "{raw}" is not one of the options. Choose Employee, Admin or Viewer.**
- **Office "{office}" is not one of this company's offices. Did you mean "{near}"?**
- **Office "{office}" is not one of this company's offices. Pick one from the list.**
- **Office is only for the Employee role. Leave it blank for an Admin or Viewer.**
- **Skill "{name}" is not in the list. Did you mean "{near}"?**
- **Skill "{name}" is not in the list.**
- **Use at most {n} skills for one employee.**

### Employee code, duplicates and names

- **Employee code must be 50 characters or fewer.**
- **This employee code appears more than once in the file.**
- **This employee code is already used in the company.**
- **Old code {code} is kept.** (warning)
- **Another row has the same name with a different number. Check both are right.** (warning)

### Reports to and hierarchy

- **A person cannot report to themselves.**
- **Manager not found. Use an existing employee’s mobile or code, or a person in this file.**
- **That manager is not an active member of the company.**
- **The managers form a loop. Break the chain so no one reports to themselves through others.**
- **That would make the team more than {n} levels deep.**
- **An Admin cannot have a manager. Leave Reports to blank.**
- **Manager's row has an error**
- **Manager's row has an error. Fix that row first, or leave Reports to blank.**

### Dates

- **Use a 4-digit year (like 05/01/2026).**
- **Date of joining (DD/MM/YYYY) must be a real date as DD/MM/YYYY (like 05/01/2026).**
- **Joining date cannot be more than a year in the future.**
- **Joining date is in the future. This is fine for planned joiners.** (warning)
- **Joining date must be after the date of birth.**
- **Use a 4-digit year (like 20/03/1995).**
- **Date of birth must be a real date as DD/MM/YYYY.**
- **Date of birth must be in the past.**
- **The employee must be at least 14 years old.**

### PAN, UAN, bank and other columns

- **PAN must be 5 letters, 4 digits and 1 letter (like ABCDE1234F).**
- **IFSC must be 4 letters, then 0, then 6 letters or digits (like HDFC0001234).**
- **UAN must be exactly 12 digits.**
- **Bank account number must be 9 to 18 digits.**
- **Format this column as Text and type the value again.**
- **Another employee in this file has the same bank account number.** (warning)
- **{column} must be {n} characters or fewer.**
- **{column} cannot start with =, +, - or @.**

### Import, undo and downloaded-row issues

- **Another import is still running for this company. Wait for it to finish, then try again.**
- **This request key was already used for a different import. Confirm the import again.**
- **This import has already been undone.**
- **This import is still running. Wait for it to finish, then undo it.**
- **This import cannot be undone because these people are already in use. Nothing was changed.**
- **This row was not imported.**
- **Import stopped — upload these rows again**
- **Manager's row was not imported**
- **Assign this person to an office first.**
- **The exit date cannot be before the joining date.**
- **An exit date needs a joining date.**
- **This employee code is already used in your company.**
- **This row clashes with an existing record. Check the mobile number and code.**
- **This row breaks a company rule for its office or dates. Check the row and upload it again.**
- **This row could not be imported. Upload it again.**
- **This number cannot be added.**

## 15. Downloaded Excel files

- Template: **fenzit-employees-template.xlsx**
- Error-rows download: **fenzit-employees-error-rows.xlsx**; sheet **Employees**; extra header **Issue**
- Failed-rows download: **fenzit-employees-failed-rows.xlsx**; sheet **Failed rows**; headers **Row**, **Name**, **Issue**
- Server-side fallbacks in those files: **This row was not imported.**, **Manager's row was not imported**, **Import stopped — upload these rows again**

## 16. Template workbook

Sheet names: **Instructions**, **Employees**, **Lists** (hidden).

Instructions sheet:

- Title: **How to fill in the employee sheet**
- Steps (the numbers are part of the string):
  - **1. Open the "Employees" sheet. Keep the header row as it is.**
  - **2. Fill one employee per row. Only Full name and Mobile number are required.**
  - **3. Delete the grey example row, or leave it. The upload skips it.**
  - **4. Save the file and upload it on the Employees page.**
- Table headers: **Column**, **Required**, **Format**, **Example**, **Why we ask**
- Required column cells: **Yes** / **No**
- Limits row: **Limits** … **Up to 500 employees per file. Files up to 5 MB.**
- Example row marker: **EXAMPLE – delete me**
- Role dropdown hint: **Choose Employee, Admin or Viewer from the list.**
- Office dropdown hint: **Choose an office from the list.**

Column catalogue (header / format rule / example / why we ask):

| Header | Format rule | Example | Why we ask |
|---|---|---|---|
| **Full name \*** | 1 to 80 characters | Amit Sharma | Shown everywhere (jobs, attendance, payslips) and in the invite SMS |
| **Mobile number \*** | 10 digits, starts with 6 to 9 (+91 is assumed) | 9876543210 | It is their login. The invite SMS and OTP go here. Must be unique. |
| **Role** | Employee, Admin or Viewer. Default Employee. | Employee | Decides what they can see and do in the app |
| **Reports to** | Manager's mobile number or employee code. Must be an existing member or a row in this file. Not allowed for an Admin. | 9123456780 | Leave approvals and team views. Default: the company owner. |
| **Skills** | Skill names from the list, comma-separated, max 20 | AC Service, Electrician | Job assignment: matching employees to jobs |
| **Employee code** | Max 50 characters, unique in the company. Blank gives EMP-NNN. | EMP-101 | Company's own ID. Shown on payslips and reports. |
| **Designation** | Max 100 characters | Senior Technician | Payslip and profile |
| **Department** | Max 100 characters | Field Service | Payslip, reports and filters |
| **Date of joining (DD/MM/YYYY)** | A valid date, DD/MM/YYYY | 05/01/2026 | Payroll proration, leave eligibility and attendance start |
| **Office** | Office name from the dropdown (this company's offices). Employee role only. | Head Office | Attendance geofence: where they mark attendance |
| **Date of birth (DD/MM/YYYY)** | A valid date in the past, giving an age of at least 14 | 20/03/1995 | PF and ESI forms, records |
| **Father's name** | Max 100 characters | Rakesh Sharma | PF forms (statutory) |
| **Mother's name** | Max 100 characters | Sunita Sharma | Records |
| **Spouse's name** | Max 100 characters | *(blank)* | PF nominee forms |
| **PAN** | Format ABCDE1234F. Converted to capitals. | ABCDE1234F | TDS on salary, Form 16 |
| **UAN** | Exactly 12 digits | 100123456789 | PF contribution |
| **PF account number** | Max 50 characters | GJ/AHM/12345/000/0001 | PF contribution |
| **Bank account number** | 9 to 18 digits, kept as text | 001234567890 | Salary payout |
| **IFSC** | Format ABCD0XXXXXX. Converted to capitals. | HDFC0001234 | Salary payout |
| **Bank name** | Max 100 characters | HDFC Bank | Salary payout |

---

### Not implemented (do not rewrite as if present)

- **Resend an invite** appears in the design but has no endpoint and is not shown.
- "By Ashok Rao" in the result subtitle is not available from the batch status API; only the finished time is shown.
- There is no separate full "View all" history page; the history section filters the loaded rows instead.
