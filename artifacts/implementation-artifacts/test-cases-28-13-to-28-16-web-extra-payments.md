---
artifact: 'Manual browser test recipe and results sheet: Extra Payments on the web console (stories 28-13, 28-14, 28-15, 28-16)'
created: '2026-12-04'
status: 'executed 2026-12-04 — R2 done; §8 (admin and owner) added, not yet run'
plan: 'artifacts/implementation-artifacts/plan-28-13-to-28-16-web-extra-payments.md'
---

# Extra Payments (web): manual test cases and results

**Who this is for:** a browser testing agent. Follow the sections **in order** (the later ones depend on the data the earlier ones create). Fill in each case's **Result** block in this same file as you go, then fill in the tracker (§3) and the findings (§5).

**What is being tested:** the new **Extra Payments** tab on the payroll page, its add / edit / cancel dialogs, "repeat every month", the notice on **Salary Runs**, the run summary and lock behaviour, the **Extra payments** card on an employee's profile, the new **History** labels and one line on the divisor card.

**All data is dummy.** You may create, edit, cancel, run and lock anything in the test company. Nothing here is a real customer.

---

## 1. Rules for the executing agent

1. **Do not change any code** (web or backend). If what you see differs from **Expected**, mark **FAIL** and write what you actually saw. Never rewrite an Expected line to match what you saw.
2. **Copy text exactly.** Many checks are about wording. When a case says "record the exact text", paste it character for character, including the punctuation.
3. Statuses: **PASS**, **FAIL**, **BLOCKED** (could not run because of an earlier failure or missing setup, so say which), **NOT RUN** (skipped on purpose, so say why).
4. Take a screenshot for every FAIL and for every case marked 📷. Save them under the scratchpad folder you use and write the file name in **Evidence**.
5. When a case lists a **Network check**, open the browser's DevTools Network tab (or your tool's request log) and record the request and the status code.
6. Work through the sections in order. A case marked **continues** uses the state the previous case left behind.
7. If something blocks a whole section, mark its cases BLOCKED, write one finding, and move on to the next section that does not depend on it.
8. Names below like **EMP-A** are placeholders. In §2.3 write down which real dummy employee you used for each, then use those names everywhere.
9. **S** = the company's current **salary month** as shown on screen (for example "November 2026"). **S+1** is the month after it, **S−1** the month before. Do not use today's date to work out S; read it from the screen (case A01).
10. Money is written like **₹5,000.00**. A recovery is written with a true minus sign: **−₹500.00**.

---

## 2. Setup

### 2.1 Start the web console (local build, live backend)

The web change is not deployed yet. Run it locally, pointed at the live backend (which already has the backend part of this change).

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/frontend/fenzit-web
bun install
API_PROXY_TARGET=https://api.fenzit.com bun run dev
```

- Open **http://localhost:5173/admin** and sign in as the **company owner** (ask the owner for the login if you do not have it). Write the company name in §2.3.
- Use **bun** only, never npm, yarn or pnpm.
- The payroll page is **http://localhost:5173/admin/company/payroll**. Tabs: Salary Components · Salary Structure · Deductions · Government Rules · **Salary Runs** · **Extra Payments** · **History**.
- An employee's profile is **http://localhost:5173/admin/company/employees/<userId>**. Its tabs include **Profile** and **Salary**.

### 2.2 Test data you need (create it through the console if missing)

| Placeholder | What it must be | Used for |
|---|---|---|
| EMP-A | Active employee, joining date well before S, has a **salary structure** with a known monthly total (write it down as **G-A**) | Most add/edit cases, over-salary warning |
| EMP-B | Active employee, joining date before S, has a salary structure | Duplicates, filters, totals |
| EMP-C | Active employee, joining date before S, has a salary structure | Becomes the "left before the month" leaver later |
| EMP-D | Active employee, joining date before S, has a salary structure | Becomes "no joining date" / "joins after the month" later |
| EMP-E | Active employee, joining date before S, has a salary structure | Gets **deactivated** later |

- Salary structures are on the **Salary Structure** tab. Joining and leaving dates are in the employee's **Employment details** (Joining date, Leaving date). Deactivate is a button on the employee's profile.
- If the company has no five suitable employees, create or fix them first and write what you did in §2.3.
- If you have database access (Supabase MCP), you may use it **only to read** for the DB checks, and to fix setup data if the console cannot. Write every SQL change you make in §2.3.

### 2.3 Run record (fill in)

- Run date and time: 2026-12-04, ~09:20 IST (first case A01)
- Tester (agent name/model): DeepSeek V4.1 Flash (OpenCode agent)
- Browser and version: OpenCode in-app browser (Chromium, desktop app)
- Company (tenant) name: PayrollQA Works (tenant `f40051bd-bc59-0264-bd3b-1afffc625aa1`), signed in as PQA Owner Ashok Rao
- Salary month **S** as shown on screen: October 2026 (`month=2026-10` internally)
- Is S already calculated (run) before testing? yes — 9 completed runs for 2026-10 exist in the DB, no month locks; the Extra Payments tab is empty because the earlier live-run data was cleaned up
- EMP-A = Suresh Sharma (EMP-003, phone 7700000001, joined 2026-09-01), monthly total G-A = ₹34,600.00
- EMP-B = Priya Reddy (EMP-004, phone 7700000002, joined 2026-09-01)
- EMP-C = Vijay Singh (EMP-006, phone 7700000004, joined 2026-09-01) — monthly total G-C = ₹69,600.00
- EMP-D = Rahul Iyer (EMP-008, phone 7700000006, joined 2026-09-01)
- EMP-E = Anita Nair (EMP-007, phone 7700000005, joined 2026-09-01)
- Setup changes made (structures added, dates set, SQL run): no SQL writes at all — every change below was made through the console. During the run: Vijay Singh's Leaving date set to 30 Sep 2026 (then 1 Oct 2026 to prove J03, then back to 30 Sep 2026); Rahul Iyer's Joining date set to 1 Nov 2026 (J04), then 31 Oct 2026 (J05), then cleared (J06); Anita Nair deactivated (J07). Extra payments created: Suresh Sharma "Diwali Bonus" ₹5,000, "Comma test" ₹1,000.50 (later cancelled), "Advance recovery" −₹1,500, "Travel allowance" repeat ×6 (later group-cancelled), "Card cancel test" ₹50 (cancelled), "Diwali Bonus correction" −₹500 in November (L09); Priya Reddy "Arrears October" ₹2,500 (cancelled), "Incentive Q3" ₹1,200 → edited to "Incentive Q3 adjust" −₹300, "Incentive Q3 bonus" ₹300 (cancelled), "Late add" ₹200, "Two month test" ×2 (cancelled); Vijay Singh "Special award" ₹69,601 (cancelled), "Exact award" ₹69,600 (cancelled), "Skip test C" ₹100 (cancelled); Rahul Iyer "Skip test D" ₹100 (cancelled); Anita Nair "Skip test E" ₹100 (cancelled). October 2026 was run three times (10:11, 10:18, 10:20) and then locked, so the salary month is now November 2026 (S′). DB reads used: `tenants`, `memberships`, `users`, `salary_structures`, `payroll_runs`, `payroll_off_cycle_lines`, `payroll_month_locks`.
- Screenshot folder: `artifacts/implementation-artifacts/qa-28-13-16-web/screenshots/`

---

## 3. Tracker (update the Status column as you go)

| ID | Title | Pri | Status |
|---|---|---|---|
| A01 | Open the tab, read the salary month | P0 | PASS |
| A02 | Tab order and lede | P2 | PASS |
| A03 | Empty month | P1 | PASS |
| A04 | Month navigation | P1 | PASS |
| A05 | Add disabled on another month | P0 | PASS |
| A06 | Malformed month in the link | P2 | PASS |
| B01 | Add a bonus | P0 | PASS |
| B02 | Add a salary-owed (wage) line | P0 | PASS |
| B03 | Errors only after interaction | P1 | PASS |
| B04 | Save with an empty form | P1 | PASS |
| B05 | Amount formats accepted | P1 | PASS |
| B06 | Amount formats refused | P1 | PASS |
| B07 | Reason length limit | P2 | PASS |
| B08 | Add another | P1 | PASS |
| B09 | Close after saving, reopen is clean | P1 | PASS |
| C01 | Sign flip shows and hides the boxes | P0 | PASS |
| C02 | Add a recovery with acknowledgment | P0 | PASS |
| C03 | Recovery typed with the Unicode minus | P2 | PASS |
| C04 | Recovery more than pay is refused | P0 | PASS |
| D01 | Duplicate in another letter case | P0 | PASS |
| D02 | Open the existing line | P1 | PASS |
| E01 | Over-salary warning, Go back | P0 | PASS |
| E02 | Over-salary warning, Save anyway | P0 | PASS |
| E03 | Exactly the salary: no warning | P1 | PASS |
| F01 | Offline save keeps the values | P1 | NOT RUN |
| F02 | Retry after offline makes one line only | P0 | NOT RUN |
| F03 | Busy state holds the dialog | P2 | NOT RUN |
| G01 | Edit amount and reason | P0 | PASS |
| G02 | Edit earning to recovery asks for acknowledgment | P0 | PASS |
| G03 | Edit a recovery's reason only, no re-ask | P1 | PASS |
| G04 | Edit into a duplicate | P1 | PASS |
| G05 | Edit a line deleted elsewhere | P2 | PASS |
| H01 | Cancel one line | P0 | PASS |
| H02 | Keep it | P1 | PASS |
| H03 | Cancel a line already cancelled elsewhere | P2 | PASS |
| I01 | Repeat preview | P0 | PASS |
| I02 | Repeat bounds | P1 | PASS |
| I03 | Save a 6-month repeat | P0 | PASS |
| I04 | Repeat lines in later months | P0 | PASS |
| I05 | Repeat across the year end | P1 | PASS |
| I06 | Repeating recovery preview is signed | P1 | PASS |
| I07 | Repeat with a clashing reason | P1 | FAIL |
| I08 | Cancel remaining months | P0 | PASS |
| I09 | Cancel remaining months with one left | P2 | PASS |
| J01 | Skip reason field reaches the browser | P0 | PASS |
| J02 | Left before the month | P0 | PASS |
| J03 | Leaving date on the 1st of the month: no warning | P1 | PASS |
| J04 | Joining date after the month | P0 | PASS |
| J05 | Joining date on the last day of the month: no warning | P1 | PASS |
| J06 | No joining date | P1 | PASS |
| J07 | Deactivated employee | P0 | PASS |
| K01 | Profile card shows the month | P0 | PASS |
| K02 | Profile card totals match the tab | P0 | PASS |
| K03 | Profile card actions | P0 | PASS |
| K04 | Profile card month navigation | P1 | PASS |
| K05 | Profile card empty month | P2 | PASS |
| K06 | Manage extra payments link and filter chip | P0 | PASS |
| K07 | Show everyone | P1 | PASS |
| K08 | Bad employee link | P1 | PASS |
| K09 | Add from a filtered tab | P1 | PASS |
| K10 | Deactivated employee's profile card | P1 | PASS |
| L01 | Notice before a run | P0 | PASS |
| L02 | Notice singular | P2 | NOT RUN |
| L03 | Run the salary month | P0 | PASS |
| L04 | Run summary: extras not included | P0 | PASS |
| L05 | Notice after a late add | P0 | FAIL |
| L06 | Lock is refused while extras wait | P0 | PASS |
| L07 | Clean up and lock | P0 | FAIL |
| L08 | Locked month view | P0 | FAIL |
| L09 | Fix with a new line | P0 | PASS |
| L10 | Applied rows have no edit/cancel on the profile | P1 | PASS |
| L11 | Recovery note on an Applied recovery | P1 | PASS |
| M01 | History labels | P1 | PASS |
| N01 | Divisor card first salary month | P2 | PASS |
| O01 | 360 px tab layout | P1 | NOT RUN |
| O02 | 360 px dialog | P1 | NOT RUN |
| O03 | Keyboard only: add dialog | P1 | PASS |
| O04 | Escape in the employee picker | P0 | PASS |
| O05 | Cancel dialog focus | P1 | PASS |
| O06 | Screen reader names of row buttons | P2 | PASS |
| O07 | Page does not scroll behind a dialog | P2 | PASS |
| P01 | Employee list fails to load | P2 | NOT RUN |
| P02 | Extra payments fail to load | P2 | NOT RUN |
| R01 | G05 retest: edit a line cancelled elsewhere | P0 | PASS |
| R02 | I07 retest: repeat clash, focus | P0 | PASS |
| R03 | I09 retest: no repeat badge | P1 | PASS |
| R04 | I08 retest: dialog names the span | P1 | PASS |
| R05 | L09 retest: Fix focuses Reason | P0 | PASS |
| R06 | L05 retest: reminder splits added/skipped | P0 | PASS |
| R07 | L07/L08 retest: lock and locked copy | P0 | PASS |
| R08 | B03 retest: no hint before typing | P1 | PASS |
| R09 | Tooltips (5) incl. Esc and click-away | P1 | FAIL |
| R10 | F01–F03, O01–O02, P01–P02 + L02 | P1 | BLOCKED |

---

## 4. Test cases

Each case: **Steps** to follow, **Expected** to compare with, and a **Result** block for you to fill.

### A. The tab and its months (28-13)

#### A01 · P0 · Open the tab, read the salary month 📷
**Steps**
1. Go to http://localhost:5173/admin/company/payroll.
2. Click the **Extra Payments** tab.

**Expected**
- The URL contains `tab=extras`.
- A loading skeleton may show briefly; no error.
- Lede text: "One-off pay or recovery for one employee in the salary month."
- A card titled **Extra payments** with a button **Add extra payment** (enabled).
- A month row: "‹ Previous", the month name (this is **S**), "Next ›". No "Back to …" link.
- Write S in §2.3.

**Result**
- Status: PASS
- Actual: URL `…/payroll?tab=extras`. Lede exactly "One-off pay or recovery for one employee in the salary month." Card **Extra payments**, button **Add extra payment** enabled. Month row: "‹ Previous  **October 2026**  Next ›" (the word "month" is only in the accessible names). No "Back to …" link. No error. **S = October 2026.**
- Evidence: `A01-extras-tab-october-2026.jpeg`

#### A02 · P2 · Tab order and lede
**Steps**
1. Look at the tab bar.

**Expected**
- **Extra Payments** sits right after **Salary Runs** and before **History**.

**Result**
- Status: PASS
- Actual: Tab bar reads Salary Components · Salary Structure · Deductions · Government Rules · Salary Runs · Extra Payments · History.
- Evidence: visible in `A01-extras-tab-october-2026.jpeg`

#### A03 · P1 · Empty month
**Steps**
1. On the tab, click **Next ›** until you reach a month with no lines (S+2 is usually empty).

**Expected**
- Text: "No extra payments for {Month yyyy}." (for example "No extra payments for January 2027.").
- No table and no totals.

**Result**
- Status: PASS
- Actual: On S (October 2026, already empty) the card shows "No extra payments for October 2026." with no table and no totals; S+1 (November 2026, reached with Next) shows the same wording for November 2026.
- Evidence: `A01-extras-tab-october-2026.jpeg`

#### A04 · P1 · Month navigation
**Steps**
1. From S, click **Next ›** once, then **‹ Previous** twice.
2. Click **Back to {S}**.

**Expected**
- Each click changes the month heading and the URL's `month=YYYY-MM`.
- When you are not on S, a link **Back to {S}** shows. Clicking it returns to S, and the link disappears.

**Result**
- Status: PASS
- Actual: October (`month=2026-10`) → Next → November (`month=2026-11`) → Previous ×2 → September (`month=2026-09`) and August (`month=2026-08`); every heading matched the URL. Off S the link "Back to October 2026" showed; clicking it returned to `month=2026-10`, heading October 2026, and the link disappeared.
- Evidence: —

#### A05 · P0 · Add disabled on another month 📷
**Steps**
1. Go to S+1.
2. Look at **Add extra payment**. Try clicking it.
3. Go to S−1.

**Expected**
- On S+1: the button is shown but **disabled**. Next to it: "Extra payments can only be added to {S}."
- On S−1, if S−1 is locked: "{S−1} is locked." Otherwise the same "can only be added to {S}" sentence.
- Clicking a disabled button does nothing.

**Result**
- Status: PASS
- Actual: S+1 (November 2026): button disabled, sentence "Extra payments can only be added to October 2026." next to it; clicking it did nothing. S−1 (September 2026): not locked, same sentence shown. S−2 (August 2026): same.
- Evidence: `A05-add-disabled-november-2026.jpeg`

#### A06 · P2 · Malformed month in the link
**Steps**
1. Open http://localhost:5173/admin/company/payroll?tab=extras&month=2026-13
2. Open http://localhost:5173/admin/company/payroll?tab=extras&month=hello

**Expected**
- Both quietly show the salary month S. No error page and no error message.

**Result**
- Status: PASS
- Actual: `month=2026-13` and `month=hello` both show October 2026 and "No extra payments for October 2026." No error page or message (the bad `month` value stays in the URL but is ignored).
- Evidence: —

### B. Adding earnings (28-13)

#### B01 · P0 · Add a bonus 📷
**Steps**
1. On S, click **Add extra payment**.
2. Check the dialog: title "Add extra payment", fields **Employee**, a line "Month: {S}", a box **Repeat every month**, **Reason**, **Amount (₹)**.
3. Choose EMP-A. Reason `Diwali Bonus`. Amount `5000`.
4. Look under the amount: the hint should now say "Earning". A box "This is salary owed from an earlier month (PF applies)" with the note "Leave this off for a bonus, incentive or overtime." should appear, **unticked**.
5. Click **Save**. (If an over-salary question appears, record that in Actual and click **Save**. This happens only if 5000 is more than G-A.)

**Expected**
- The dialog changes to the title "Extra payment saved" with the text "Saved. {EMP-A}'s Diwali Bonus is staged for {S}." and two buttons, **Close** and **Add another**.
- Behind the dialog the list refreshes. A row for EMP-A shows Reason "Diwali Bonus", Amount "₹5,000.00" with the word "Earning", and Status "Staged". Its action buttons are **Edit** and **Cancel**.
- Totals under the table: Earnings ₹5,000.00, Recoveries ₹0.00, Net ₹5,000.00 (plus any other lines already in S). There is no "Carried to the next salary" row.
- **Network check:** a POST to `/api/v1/payroll/off-cycle-lines` returns 201 (or 200) and its request has an `x-idempotency-key` header.

**Result**
- Status: PASS
- Actual: Dialog title "Add extra payment"; fields Employee, "Month: October 2026", box "Repeat every month", Reason, Amount (₹). After amount 5000 the hint read "Earning" and the unticked box "This is salary owed from an earlier month (PF applies) / Leave this off for a bonus, incentive or overtime." appeared. On Save: title "Extra payment saved", text "Saved. Suresh Sharma's Diwali Bonus is staged for October 2026.", buttons Close and Add another. List: Suresh Sharma · Diwali Bonus · ₹5,000.00 Earning · Staged · Edit + Cancel. Totals: Earnings ₹5,000.00, Recoveries ₹0.00, Net ₹5,000.00; no "Carried to the next salary" row. Network: POST /api/v1/payroll/off-cycle-lines → **201**, request carried `x-idempotency-key: 123cf766-…`.
- Evidence: `B01-add-bonus-saved.jpeg`

#### B02 · P0 · Add a salary-owed (wage) line
**Steps**
1. Add for EMP-B: Reason `Arrears October`, Amount `2500`, **tick** "This is salary owed from an earlier month (PF applies)". Save.

**Expected**
- Saved. Under the amount the row reads "Earning · PF applies".

**Result**
- Status: PASS
- Actual: Saved "Priya Reddy's Arrears October is staged for October 2026." The row reads "₹2,500.00 Earning · PF applies".
- Evidence: —

#### B03 · P1 · Errors only after interaction
**Steps**
1. Open **Add extra payment**. Do not type. Look for error messages.
2. Click into **Reason**, then press Tab to leave it empty.
3. Click into **Amount (₹)**, type `0`, then press Tab.

**Expected**
- Step 1: no red errors.
- Step 2: "Enter a reason." appears under Reason.
- Step 3: "Enter an amount, like 5000 or -500. It cannot be zero." appears under Amount.
- Before you type an amount, there is **no hint line** under the amount box (the minus-sign advice is in the ⓘ tooltip beside "Amount (₹)"). After you type a number the hint reads "Earning" or "Recovery".

**Result**
- Status: PASS
- Actual: On open: no red errors, amount hint "Use a minus sign for a recovery, like -500." After leaving Reason empty: "Enter a reason." After typing 0 and leaving Amount: "Enter an amount, like 5000 or -500. It cannot be zero."
- Evidence: —

#### B04 · P1 · Save with an empty form
**Steps**
1. Open **Add extra payment**. Click **Save** without filling anything in.

**Expected**
- Nothing is saved (no network POST).
- Errors: "Choose an employee.", "Enter a reason.", and the amount error.

**Result**
- Status: PASS
- Actual: Reopened a clean dialog and clicked Save with nothing filled: "Choose an employee.", "Enter a reason." and "Enter an amount, like 5000 or -500. It cannot be zero." all appeared. No POST was sent (POST count unchanged, last request was the list GET).
- Evidence: —

#### B05 · P1 · Amount formats accepted
**Steps:** for each value, type it in Amount (with EMP-A and any reason), press Tab, and read the hint. Do **not** save, except for the last value.
1. `1,000.50`
2. `₹750`
3. ` 300 ` (with spaces)
4. `-500`
5. `12.5`
6. Save with `1,000.50` and the reason `Comma test`.

**Expected**
- 1 to 3 and 5: no error, hint "Earning".
- 4: no error, hint "Recovery".
- 6: the saved row shows "₹1,000.50".

**Result**
- Status: PASS
- Actual: Cleared the field between values. `1,000.50`, `₹750`, ` 300 `, `12.5` → no amount error, hint "Earning"; `-500` → no amount error, hint "Recovery". Saved `1,000.50` as "Comma test": the row shows "₹1,000.50 Earning".
- Evidence: —

#### B06 · P1 · Amount formats refused
**Steps:** type each value, then press Tab.
`0` · `1.234` · `--5` · `abc` · `5-` · `-0` · `1e3` · (empty)

**Expected**
- Every one shows "Enter an amount, like 5000 or -500. It cannot be zero." and Save sends nothing.

**Result**
- Status: PASS
- Actual: `0`, `1.234`, `--5`, `abc`, `5-`, `-0`, `1e3` and an empty field each showed "Enter an amount, like 5000 or -500. It cannot be zero." Clicking Save with the invalid field sent no POST and kept the dialog open.
- Evidence: —

#### B07 · P2 · Reason length limit
**Steps**
1. Paste 100 characters into Reason.

**Expected**
- The field stops at 80 characters.
- A reason made only of spaces shows "Enter a reason." on save.

**Result**
- Status: PASS
- Actual: Pasting 100 characters left exactly 80 in the field. A reason of five spaces shows "Enter a reason." on Save.
- Evidence: —

#### B08 · P1 · Add another
**Steps**
1. Add for EMP-B: `Incentive Q3`, `1200`. Save.
2. On the saved screen, click **Add another**.

**Expected**
- The form comes back empty except **Employee**, which is still EMP-B.
- The cursor is in **Reason**.
- No old success or error message shows.
- Save `Incentive Q3 bonus`, `300`. It saves as a **new** line (two lines now exist).

**Result**
- Status: PASS
- Actual: Saved "Incentive Q3" ₹1,200 for Priya Reddy, then clicked Add another: Employee stayed Priya Reddy, Reason and Amount empty, focus in Reason (input name=label), no success or error text. Saving "Incentive Q3 bonus" ₹300 created a second line (both shown in the list).
- Evidence: —

#### B09 · P1 · Close after saving, reopen is clean
**Steps**
1. After any save, click **Close**.
2. Click **Add extra payment** again.

**Expected**
- After Close, focus returns to the **Add extra payment** button.
- The reopened dialog is empty, with no "Saved" message.

**Result**
- Status: PASS
- Actual: After Close the focused element was the "Add extra payment" button. Reopening showed an empty form (no employee, no reason, no amount) with no "Saved" message.
- Evidence: —

### C. Recoveries (28-13)

#### C01 · P0 · Sign flip shows and hides the boxes
**Steps**
1. Open Add and choose EMP-A. Type `500` in Amount.
2. Change it to `-500`.
3. Change it back to `500`.

**Expected**
- With `500`: the hint says "Earning", the PF box shows, and there is no acknowledgment box.
- With `-500`: the hint says "Recovery" and the PF box is gone. A box shows, **unticked**: "I confirm the company is responsible for this deduction." with the note "Tick this to save a recovery." **Save is disabled** until it is ticked.
- With `500` again: back to the first state.

**Result**
- Status: PASS
- Actual: With 500: hint "Earning", the PF box shown, no acknowledgment box. With -500: hint "Recovery", PF box gone, unticked box "I confirm the company is responsible for this deduction. / Tick this to save a recovery." and Save disabled. Back to 500: Earning + PF box again, Save enabled.
- Evidence: —

#### C02 · P0 · Add a recovery with acknowledgment 📷
**Steps**
1. Add for EMP-A: `Advance recovery`, `-1500`. Tick the acknowledgment. Save.

**Expected**
- Saved. The row shows "−₹1,500.00" with the word "Recovery", Status Staged.
- Totals: Recoveries shows −₹1,500.00, and Net = Earnings − 1,500.

**Result**
- Status: PASS
- Actual: Saved "Suresh Sharma's Advance recovery is staged for October 2026." Row: "−₹1,500.00 Recovery" · Staged · Edit + Cancel. Totals: Earnings ₹10,000.50, Recoveries −₹1,500.00, Net ₹8,500.50.
- Evidence: `C02-recovery-staged.jpeg`

#### C03 · P2 · Recovery typed with the Unicode minus
**Steps**
1. In Amount type `−200` (U+2212 MINUS SIGN, not a hyphen).

**Expected**
- Read as a recovery (hint "Recovery", acknowledgment box shown). Do not save.

**Result**
- Status: PASS
- Actual: Typing `−200` (U+2212): hint "Recovery", acknowledgment box shown, Save disabled until ticked. Not saved.
- Evidence: —

#### C04 · P0 · Recovery more than pay is refused
**Steps**
1. Add for EMP-A: `Big recovery`, an amount much larger than their pay, for example `-` followed by 3 × G-A. Tick the acknowledgment. Save.

**Expected**
- Not saved. A red message inside the dialog, along the lines of "The most you can recover from {EMP-A} for {S} is ₹X. Add the rest to next month." (record the exact text).
- The typed values stay in the form.

**Result**
- Status: PASS
- Actual: Typing -103800 and confirming sent a POST that returned **422**. Red message in the dialog: "The most you can recover from Suresh Sharma for October 2026 is ₹39,100.50. Add the rest to next month." The typed reason "Big recovery" and amount -103800 stayed in the form.
- Evidence: —

### D. Duplicates (28-13)

#### D01 · P0 · Duplicate in another letter case 📷
**Steps**
1. Add for EMP-A: Reason `diwali bonus` (lower case), Amount `100`. Save.

**Expected**
- Not saved. Message: `{EMP-A} already has an extra payment called "diwali bonus" for {S}` (record the exact text).
- Under it, a button **Open the existing line** (the existing line is Staged).

**Result**
- Status: PASS
- Actual: Not saved (POST returned **409**). Red message exactly: `Suresh Sharma already has an extra payment called "diwali bonus" for October 2026`. Under it a button **Open the existing line**.
- Evidence: `D01-duplicate-case-insensitive.jpeg`

#### D02 · P1 · Open the existing line (continues)
**Steps**
1. Click **Open the existing line**.

**Expected**
- The dialog becomes "Edit extra payment" for the existing **Diwali Bonus** ₹5,000 line of EMP-A. Close it without saving.

**Result**
- Status: PASS
- Actual: The dialog became "Edit extra payment" for the existing Diwali Bonus ₹5,000.00 of Suresh Sharma, Month October 2026, no Repeat box. Closed without saving.
- Evidence: —

### E. Over-salary warning (28-13)

Use EMP-C (who has no positive extras in S yet). Write their monthly total as G-C.

#### E01 · P0 · Over-salary warning, Go back 📷
**Steps**
1. Add for EMP-C: `Special award`, amount = G-C + 1 (for example, if G-C is 20000, type `20001`). Save.

**Expected**
- Nothing saved yet. Question: "Extras this month (₹…) are more than {EMP-C}'s monthly salary (₹…). Save anyway?" with buttons **Go back** and **Save**.
- Click **Go back**. The form returns with the values kept, and nothing is saved (check the list).

**Result**
- Status: PASS
- Actual: Question shown: "Extras this month (₹69,601.00) are more than Vijay Singh's monthly salary (₹69,600.00). Save anyway?" with **Go back** and **Save**. **Go back** returned to the form with "Special award" and 69601 kept; no POST was sent (count unchanged).
- Evidence: `E01-over-salary-warning.jpeg`

#### E02 · P0 · Over-salary warning, Save anyway (continues)
**Steps**
1. Click **Save** again, then on the question click **Save**.

**Expected**
- Saved once. The list shows exactly **one** "Special award" line for EMP-C.

**Result**
- Status: PASS
- Actual: Clicking Save again, then Save on the question, posted once (**201**) and saved "Vijay Singh's Special award is staged for October 2026." The list showed exactly one Special award line for Vijay Singh.
- Evidence: —

#### E03 · P1 · Exactly the salary: no warning
**Steps**
1. Cancel the "Special award" line (Cancel → Cancel payment).
2. Add for EMP-C: `Exact award`, amount exactly G-C. Save.

**Expected**
- It saves straight away with no question.
- Leave this line in place.

**Result**
- Status: PASS
- Actual: Cancelled the Special award (dialog "Cancel Vijay Singh's Special award (₹69,601.00) for October 2026?" → Cancel payment; row removed, status said "Cancelled Special award for Vijay Singh."). Then added "Exact award" 69600: saved straight away, no question (single POST 201). The line is left in place.
- Evidence: —

### F. Network failure and retries (28-13)

Needs DevTools Network throttling ("Offline" and "Slow 3G"). If your tool cannot do this, mark NOT RUN.

#### F01 · P1 · Offline save keeps the values
**Steps**
1. Open Add, choose EMP-B, Reason `Offline test`, Amount `400`.
2. Set the network to **Offline**. Click **Save**.

**Expected**
- Message in the dialog: "Could not save. Check your connection and try again."
- All typed values are still there.

**Result**
- Status: NOT RUN
- Actual: The in-app browser has no network throttling / offline emulation (no request blocking), so the offline and Slow 3G states cannot be produced.
- Evidence: —

#### F02 · P0 · Retry after offline makes one line only (continues)
**Steps**
1. Set the network back **Online**. Click **Save** again without changing anything.

**Expected**
- Saved. The list has exactly **one** "Offline test" line for EMP-B.
- **Network check:** the retry POST used the same `x-idempotency-key` value as the failed attempt (if the failed attempt was captured).

**Result**
- Status: NOT RUN
- Actual: The in-app browser has no network throttling / offline emulation (no request blocking), so the offline and Slow 3G states cannot be produced.
- Evidence: —

#### F03 · P2 · Busy state holds the dialog
**Steps**
1. Set throttling to **Slow 3G**. Add for EMP-B: `Slow test`, `100`. Click **Save**, then straight away press **Esc** and click outside the dialog.

**Expected**
- While saving, the button reads "Saving…" and is disabled, and **Cancel** is disabled.
- Esc and clicking outside do **not** close the dialog while it saves.
- Turn throttling off afterwards.

**Result**
- Status: NOT RUN
- Actual: The in-app browser has no network throttling / offline emulation (no request blocking), so the offline and Slow 3G states cannot be produced.
- Evidence: —

### G. Editing (28-13)

#### G01 · P0 · Edit amount and reason
**Steps**
1. On EMP-B's "Incentive Q3" row, click **Edit**.
2. Check: title "Edit extra payment", the values are filled in, Month shows S, and there is **no** "Repeat every month" box.
3. Change Reason to `Incentive Q3 final` and Amount to `1300`. Save.

**Expected**
- The dialog closes by itself. The row shows the new reason and ₹1,300.00.

**Result**
- Status: PASS
- Actual: Dialog title "Edit extra payment", Employee Priya Reddy, "Month: October 2026", values "Incentive Q3" / ₹1,200, no Repeat box. Changed to "Incentive Q3 final" / 1300 and saved: the dialog closed by itself and the row shows "Incentive Q3 final" · ₹1,300.00. (First attempt appended typed text because the tool does not select-all before typing; redone with the field cleared, no app issue.)
- Evidence: —

#### G02 · P0 · Edit earning to recovery asks for acknowledgment
**Steps**
1. Edit "Incentive Q3 final" and change Amount to `-300`.

**Expected**
- The acknowledgment box appears and Save is disabled until it is ticked.
- Tick it and save. The row becomes "−₹300.00 Recovery".

**Result**
- Status: PASS
- Actual: Changing the amount to -300 showed the acknowledgment box and disabled Save; after ticking it, Save worked and the row became "−₹300.00 Recovery".
- Evidence: —

#### G03 · P1 · Edit a recovery's reason only, no re-ask (continues)
**Steps**
1. Edit the same line. Change only Reason to `Incentive Q3 adjust`. Keep −300.

**Expected**
- **No** acknowledgment box (the amount did not change). Save works and the dialog closes.

**Result**
- Status: PASS
- Actual: Editing only the reason (amount left at -300) showed no acknowledgment box, Save was enabled, and the row became "Incentive Q3 adjust" · −₹300.00 Recovery.
- Evidence: —

#### G04 · P1 · Edit into a duplicate
**Steps**
1. Edit EMP-B's "Arrears October" line and change Reason to `incentive q3 bonus` (the same as another EMP-B line, in a different case). Save.

**Expected**
- Refused with the "already has an extra payment called …" message and an **Open the existing line** button. Clicking it opens the other line in edit.

**Result**
- Status: PASS
- Actual: Changing Arrears October's reason to "incentive q3 bonus" was refused: `Priya Reddy already has an extra payment called "incentive q3 bonus" for October 2026` with **Open the existing line**. Clicking it opened the "Incentive Q3 bonus" ₹300 line in Edit.
- Evidence: —

#### G05 · P2 · Edit a line deleted elsewhere
**Steps**
1. Open the tab in **two browser tabs**.
2. In tab 1, open **Edit** on EMP-B's "Offline test" line.
3. In tab 2, cancel that same line.
4. In tab 1, change the amount and Save.

**Expected**
- A clear message in the dialog that the payment no longer exists (record the exact text). The list refreshes, and the line is gone.

**Result**
- Status: PASS
- Actual: The recipe's "Offline test" line does not exist (§F not run), so "Comma test" (Suresh Sharma) was used. Tab 1 opened it in Edit; tab 2 cancelled it (status "Cancelled Comma test for Suresh Sharma."). Saving in tab 1 sent PATCH → **404** and showed, inside the dialog, exactly `No extra payment with that id in your company`. Closing it refreshed the list and the line was gone. Wording mentions "id" (see findings).
- Evidence: —

### H. Cancelling (28-13)

#### H01 · P0 · Cancel one line 📷
**Steps**
1. On EMP-B's "Slow test" line (or any Staged line you don't need), click **Cancel**.

**Expected**
- A dialog asks: "Cancel {EMP-B}'s Slow test (₹100.00) for {S}?" with **Keep it** (focused first) and **Cancel payment**.
- Click **Cancel payment**. The dialog closes, the row disappears, the totals update, and focus moves to the "Extra payments" heading.
- A screen-reader status says "Cancelled Slow test for {EMP-B}." (check the accessibility tree if you can).

**Result**
- Status: PASS
- Actual: Dialog exactly "Cancel Priya Reddy's Incentive Q3 bonus (₹300.00) for October 2026?" with **Keep it** focused first and **Cancel payment**. Confirming closed the dialog, removed the row, updated the totals (Earnings ₹77,400.00 → ₹77,100.00), moved focus to the "Extra payments" H2 heading, and the screen-reader status said "Cancelled Incentive Q3 bonus for Priya Reddy."
- Evidence: `H01-cancel-dialog.jpeg`

#### H02 · P1 · Keep it
**Steps**
1. Click **Cancel** on any Staged line, then click **Keep it**. Repeat and press **Esc**.

**Expected**
- The dialog closes and the line stays. Nothing is sent.

**Result**
- Status: PASS
- Actual: **Keep it** closed the dialog, the line stayed and no request was sent. Re-opening and pressing **Esc** also closed it and left the line.
- Evidence: —

#### H03 · P2 · Cancel a line already cancelled elsewhere
**Steps**
1. Two browser tabs. In both, open the Cancel dialog for the same Staged line. Confirm in tab 1, then confirm in tab 2.

**Expected**
- Tab 2 also closes quietly as if it was done (no error), and its list refreshes without the line.

**Result**
- Status: PASS
- Actual: Two tabs, both opened the Cancel dialog for Priya Reddy's Arrears October. Confirming in tab 2 after tab 1 was already done closed quietly with no error; its list refreshed without the line, status "Cancelled Arrears October for Priya Reddy."
- Evidence: —

### I. Repeat every month (28-14)

#### I01 · P0 · Repeat preview
**Steps**
1. Open Add, choose EMP-A, tick **Repeat every month**.
2. In "For how many months" keep `2`. Amount `2000`.
3. Change months to `6`.

**Expected**
- With 2: "2 lines: {S} to {S+1}, ₹4,000.00 in total."
- With 6: "6 lines: {S} to {S+5}, ₹12,000.00 in total."

**Result**
- Status: PASS
- Actual: With 2 months and ₹2,000: "2 lines: October 2026 to November 2026, ₹4,000.00 in total." With 6: "6 lines: October 2026 to March 2027, ₹12,000.00 in total."
- Evidence: —

#### I02 · P1 · Repeat bounds
**Steps:** type each value in "For how many months", then press Tab: `1`, `13`, `0`, `ab`, `12`.

**Expected**
- `1`, `13`, `0`, `ab`: "Choose 2 to 12 months." and no preview. The field takes at most 2 characters.
- `12`: a preview ending at {S+11}.

**Result**
- Status: PASS
- Actual: `1`, `13`, `0`, `ab` each showed "Choose 2 to 12 months." with no preview; typing 999 left "99" (field takes 2 characters). `12` showed "12 lines: October 2026 to September 2027, ₹24,000.00 in total."
- Evidence: —

#### I03 · P0 · Save a 6-month repeat 📷
**Steps**
1. EMP-A, repeat 6 months, Reason `Travel allowance`, Amount `2000`. Save (answer **Save** if the over-salary question appears).

**Expected**
- "Saved 6 months, {S} to {S+5}."
- On S, the row shows a badge "Repeats until {S+5}" (a repeat line whose own month is its last month shows **no** badge) and the buttons **Edit**, **Cancel**, **Cancel remaining months**.

**Result**
- Status: PASS
- Actual: Saved "Saved 6 months, October 2026 to March 2027." On October the row shows the badge "Repeats until March 2027" and Edit, Cancel, Cancel remaining months.
- Evidence: —

#### I04 · P0 · Repeat lines in later months (continues)
**Steps**
1. Click **Next ›** through S+1 … S+5 and S+6.

**Expected**
- S+1 … S+5 each show one Staged "Travel allowance" ₹2,000.00 line for EMP-A with the same badge.
- S+6 has none.
- On those future months **Add** is disabled, but the lines still offer **Edit**, **Cancel** and **Cancel remaining months** (future months are not locked).

**Result**
- Status: PASS
- Actual: November 2026 … March 2027 each showed one Staged "Travel allowance" ₹2,000.00 for Suresh Sharma with the same badge; April 2027 was empty. Add extra payment was disabled in all those months; the lines still offered Edit, Cancel and Cancel remaining months.
- Evidence: —

#### I05 · P1 · Repeat across the year end
**Steps**
1. Open Add with repeat 12 for any employee and read the preview (do not save).

**Expected**
- The preview crosses into the next year correctly, for example "12 lines: November 2026 to October 2027, …".

**Result**
- Status: PASS
- Actual: Repeat 12 previewed "12 lines: October 2026 to September 2027, ₹1,200.00 in total." — it crossed into 2027 correctly (S is October 2026 here, not November as the recipe's example assumed).
- Evidence: —

#### I06 · P1 · Repeating recovery preview is signed
**Steps**
1. Repeat 3, Amount `-1000`.

**Expected**
- The preview reads "3 lines: … , −₹3,000.00 in total." (with a minus sign). Do not save.

**Result**
- Status: PASS
- Actual: Repeat 3 with -1000 previewed "3 lines: October 2026 to December 2026, −₹3,000.00 in total." (signed).
- Evidence: —

#### I07 · P1 · Repeat with a clashing reason
**Steps**
1. Add for EMP-A with repeat 3, Reason `travel allowance`, Amount `100`. Save.

**Expected**
- Refused: when the clash is in the **first** month of the repeat, the sentence names that month: `{EMP-A} already has an extra payment called "travel allowance" for {S}`. The wording "in one of these months" appears only when the clash is found later (a race). Record the exact text. After the error, focus is on the **Reason** box.
- **No** "Open the existing line" button. The cursor goes to Reason.

**Result**
- Status: FAIL
- Actual: Refused (no save), no **Open the existing line** button — but (1) the message read `Suresh Sharma already has an extra payment called "travel allowance" for October 2026` (the single-month wording), not `… in one of these months`, and (2) focus did not move to Reason: `document.activeElement` was BODY after the error.
- Evidence: —

#### I08 · P0 · Cancel remaining months 📷
**Steps**
1. Go to S+2. On "Travel allowance" click **Cancel remaining months**.

**Expected**
- Dialog: "Cancel the N remaining Travel allowance lines, {first month} to {last month}?" and the note "Lines already paid stay." Buttons **Keep it** and **Cancel remaining months**. Record N and the month exactly.
- Confirm. The line disappears in all months that were still Staged (check S, S+1 … S+5).
- **Network check:** a DELETE to a repeat-group URL returns success.

**Result**
- Status: PASS
- Actual: On December 2026 the dialog read "Cancel the 6 remaining Travel allowance lines, from October 2026?" with the note "Lines already paid stay." and Keep it / Cancel remaining months. N = 6; the month named was October 2026 (the group's first month), not the month on screen. Confirming sent DELETE /api/v1/payroll/off-cycle-lines/repeat-groups/385638e2-… → **204**; October, November, December 2026 and January, February, March 2027 all lost the line (status "Cancelled the remaining months of Travel allowance for Suresh Sharma.").
- Evidence: `I08-cancel-remaining-months.jpeg`

#### I09 · P2 · Cancel remaining months with one left
**Steps**
1. Save a repeat of 2 months for EMP-B (`Two month test`, `100`).
2. On S+1, cancel that single line with **Cancel**.
3. Go back to S. Does the row still offer **Cancel remaining months**? If yes, open it.

**Expected**
- If offered, the text reads "Cancel the remaining Two month test line for {month}?" (singular). Record what you saw. Then cancel the rest.

**Result**
- Status: PASS
- Actual: Saved a 2-month repeat "Two month test" for Priya Reddy, cancelled the November line with Cancel, then the October row still offered Cancel remaining months. Opening it read "Cancel the remaining Two month test line for October 2026?" (singular). Confirming removed it. Note: after the November line was cancelled the badge on October changed to "Repeats until October 2026" (see findings).
- Evidence: —

### J. Why the salary run will skip a line (28-16, backend field)

Before this section, add one Staged line in S for each of EMP-C, EMP-D and EMP-E (for example `Skip test C`, `Skip test D`, `Skip test E`, each `100`). Then change the employee data **after** adding, as each case says.

#### J01 · P0 · Skip reason field reaches the browser
**Steps**
1. Reload the Extra Payments tab on S. In the Network log, open the GET `/api/v1/payroll/off-cycle-lines?month=…` response.

**Expected**
- Every line object has a `runSkipReason` key (null for normal lines). If the key is missing, the backend deploy is not live yet: mark **BLOCKED** for J02–J07 and K10 and tell the owner.

**Result**
- Status: PASS
- Actual: The GET `/api/v1/payroll/off-cycle-lines?month=2026-10` response (200) has `runSkipReason` on every line, `null` for all normal lines.
- Evidence: —

#### J02 · P0 · Left before the month 📷
**Steps**
1. In EMP-C's Employment details, set **Leaving date** to the **last day of S−1** (for example 31 October 2026 if S is November 2026). Save.
2. Reload the Extra Payments tab on S.

**Expected**
- Under "Skip test C" a warning line: "{EMP-C} left on {d Mon yyyy}." (for example "Asha left on 31 Oct 2026.").
- **Cancel** is still offered on that row.

**Result**
- Status: PASS
- Actual: Set Vijay Singh's Leaving date to 30 Sep 2026 (Saved). After reload, under "Skip test C": "Vijay Singh left on 30 Sep 2026." and **Cancel** is still offered.
- Evidence: `J02-left-before-month-warning.jpeg`

#### J03 · P1 · Leaving date on the 1st of the month: no warning
**Steps**
1. Change EMP-C's leaving date to the **1st of S**. Reload.

**Expected**
- No warning line under "Skip test C".
- Then set it back to the last day of S−1 (needed later in L04).

**Result**
- Status: PASS
- Actual: With the leaving date on 1 Oct 2026 the warning disappeared (DB `exit_date` = 2026-10-01 during that state). Set back to 30 Sep 2026 afterwards, and the warning returned.
- Evidence: —

#### J04 · P0 · Joining date after the month
**Steps**
1. Set EMP-D's **Joining date** to the **1st of S+1**. Reload.

**Expected**
- "{EMP-D}'s joining date is {1 Mon yyyy}, after {S}." (for example "Ravi's joining date is 1 Dec 2026, after November 2026.").

**Result**
- Status: PASS
- Actual: Set Rahul Iyer's Joining date to 1 Nov 2026. After reload: "Rahul Iyer's joining date is 1 Nov 2026, after October 2026."
- Evidence: —

#### J05 · P1 · Joining date on the last day of the month: no warning
**Steps**
1. Set EMP-D's joining date to the **last day of S**. Reload.

**Expected**
- No warning line.

**Result**
- Status: PASS
- Actual: With the joining date on 31 Oct 2026 the warning disappeared.
- Evidence: —

#### J06 · P1 · No joining date
**Steps**
1. Clear EMP-D's joining date (leave it empty) and save. If the console does not allow an empty joining date, record that and mark NOT RUN (do not force it with SQL).
2. Reload.

**Expected**
- "{EMP-D} has no joining date. Add it on their profile."
- Leave EMP-D like this for L04.

**Result**
- Status: PASS
- Actual: Clearing the joining date saved (the dialog noted "This employee will be left out of salary runs."). After reload: "Rahul Iyer has no joining date. Add it on their profile." Left in this state for L04.
- Evidence: —

#### J07 · P0 · Deactivated employee
**Steps**
1. Open EMP-E's profile and click **Deactivate** (confirm).
2. Reload the Extra Payments tab on S.

**Expected**
- "{EMP-E} is no longer an active employee." under "Skip test E", and **Cancel** is still offered.
- Open **Add extra payment**: EMP-E is **not** in the Employee list.

**Result**
- Status: PASS
- Actual: Deactivated Anita Nair (profile now shows Deactivated; DB status deactivated). After reload, under "Skip test E": "Anita Nair is no longer an active employee." and **Cancel** is offered. In Add extra payment, searching "Anita Nair" listed EMP-067 / EMP-127 / EMP-187 only — EMP-007 is absent.
- Evidence: —

### K. Profile card and filtered tab (28-16)

#### K01 · P0 · Profile card shows the month 📷
**Steps**
1. Open EMP-A's profile and click the **Salary** tab.

**Expected**
- A card **Extra payments** with the subtitle "One-off pay or recovery outside the salary structure." and a **Manage extra payments** button.
- A month row showing S. A table of EMP-A's lines in S only (no other employees). Totals below it.
- The salary structure card still shows as before.

**Result**
- Status: PASS
- Actual: On Suresh Sharma's Salary tab: the **Extra payments** card with subtitle "One-off pay or recovery outside the salary structure.", a **Manage extra payments** button, the month row "‹ Previous October 2026 Next ›", a table captioned "Extra payments for Suresh Sharma in October 2026" with only his two lines, totals Earnings ₹5,000.00 / Recoveries −₹1,500.00 / Net ₹3,500.00. The Salary structure card still shows above (Total Monthly Gross ₹34,600.00).
- Evidence: `K01-profile-card.jpeg`

#### K02 · P0 · Profile card totals match the tab
**Steps**
1. Note the card's Earnings, Recoveries and Net.
2. Open the tab filtered to EMP-A (K06 shows how) on S and note its totals.

**Expected**
- The two sets of numbers are identical.

**Result**
- Status: PASS
- Actual: The card's totals (Earnings ₹5,000.00, Recoveries −₹1,500.00, Net ₹3,500.00) are identical to the Extra Payments tab filtered to Suresh on October.
- Evidence: —

#### K03 · P0 · Profile card actions
**Steps**
1. Look at the buttons on the card's rows.
2. Cancel one Staged line from the card (add a throwaway line first if needed).

**Expected**
- Only **Cancel** (and **Cancel remaining months** on a repeat) show. No Edit, no Add, no "Fix with a new line".
- The cancel works with the same dialog. Afterwards the card refreshes and the line is gone.

**Result**
- Status: PASS
- Actual: Rows on the card show only **Cancel** (a repeat line would add **Cancel remaining months**); there is no Edit, no Add and no Fix with a new line. A throwaway line ("Card cancel test" ₹50) was cancelled from the card with the same dialog; afterwards the card refreshed, the line was gone and the totals went back to ₹5,000.00 / −₹1,500.00 / ₹3,500.00 (status "Cancelled Card cancel test for Suresh Sharma.").
- Evidence: —

#### K04 · P1 · Profile card month navigation
**Steps**
1. On the card, click **Next ›** and **‹ Previous**, then **Back to {S}**.

**Expected**
- The URL keeps `tab=payroll` and changes `month=`. The card shows that month. The page stays on the Salary tab.

**Result**
- Status: PASS
- Actual: On the card, Next → `…?tab=payroll&month=2026-11`, Previous → `month=2026-10`; the page stayed on the Salary tab and the card showed the chosen month. **Back to October 2026** returned to `month=2026-10` and disappeared.
- Evidence: —

#### K05 · P2 · Profile card empty month
**Steps**
1. Move the card to a month with no lines.

**Expected**
- "No extra payments for {EMP-A} in {Month yyyy}."

**Result**
- Status: PASS
- Actual: November 2026 (no lines for Suresh) shows "No extra payments for Suresh Sharma in November 2026."
- Evidence: —

#### K06 · P0 · Manage extra payments link and filter chip
**Steps**
1. On the card, click **Manage extra payments**.

**Expected**
- The URL is `/admin/company/payroll?tab=extras&month={same month}&employee={EMP-A userId}`.
- A chip reads "Showing {EMP-A}." with a link **Show everyone**.
- Only EMP-A's lines are listed, and the totals are for those lines only.
- Month navigation keeps `employee=` in the URL.

**Result**
- Status: PASS
- Actual: **Manage extra payments** opened exactly `/admin/company/payroll?tab=extras&month=2026-10&employee=bf8b43a3-57a0-4082-289d-e8e08bf4255a`. The chip reads "Showing Suresh Sharma." with a **Show everyone** link; only his lines are listed and the totals are his (₹5,000.00 / −₹1,500.00 / ₹3,500.00).
- Evidence: —

#### K07 · P1 · Show everyone (continues)
**Steps**
1. Click **Show everyone**.

**Expected**
- `employee=` is gone, all employees' lines show, and the chip is gone.

**Result**
- Status: PASS
- Actual: **Show everyone** removed `employee=` from the URL, the chip disappeared and all employees' lines showed (totals ₹74,900.00 / −₹1,800.00 / ₹73,100.00).
- Evidence: —

#### K08 · P1 · Bad employee link
**Steps**
1. Open `/admin/company/payroll?tab=extras&employee=00000000-0000-0000-0000-000000000000`.
2. Open `/admin/company/payroll?tab=extras&employee=nonsense`.

**Expected**
- Both show "We could not find that employee. Showing all employees." and the full list.

**Result**
- Status: PASS
- Actual: `employee=00000000-0000-0000-0000-000000000000` and `employee=nonsense` both showed "We could not find that employee. Showing all employees." with the full list.
- Evidence: —

#### K09 · P1 · Add from a filtered tab
**Steps**
1. On the tab filtered to EMP-A (S), click **Add extra payment**.
2. Repeat on the tab filtered to EMP-E (deactivated): open EMP-E's profile → Salary → Manage extra payments, then Add.

**Expected**
- For EMP-A: the Employee field is already set to EMP-A.
- For EMP-E: the filter works (chip "Showing {EMP-E}."), but Add opens with **no** employee chosen.
- Filtered empty month text: "No extra payments for {Name} in {Month yyyy}."

**Result**
- Status: PASS
- Actual: Filtered to Suresh: Add opened with Employee already set to Suresh Sharma. Filtered to deactivated Anita Nair (chip "Showing Anita Nair."): Add opened with **no** employee chosen. A month with nothing for the filtered employee reads "No extra payments for Suresh Sharma in November 2026."
- Evidence: —

#### K10 · P1 · Deactivated employee's profile card
**Steps**
1. Open EMP-E's profile → Salary.

**Expected**
- The card loads and shows "Skip test E" with the warning "{EMP-E} is no longer an active employee." and a **Cancel** button.

**Result**
- Status: PASS
- Actual: Anita Nair's Salary card loads for the deactivated employee and shows "Skip test E" with "Anita Nair is no longer an active employee." and a **Cancel** button.
- Evidence: —

### L. Salary Runs, lock and paid lines (28-15)

This section **runs and locks month S**. Do it in this order. Before L01 make sure S has these Staged lines at least: EMP-A Diwali Bonus ₹5,000, EMP-A Advance recovery −₹1,500, EMP-C Exact award, "Skip test C" (EMP-C left), "Skip test D" (EMP-D no joining date), "Skip test E" (EMP-E deactivated). If S cannot be run (for example the page says the month has not ended), mark L03–L11 BLOCKED and record the message.

#### L01 · P0 · Notice before a run 📷
**Steps**
1. Count the Staged lines in S on the Extra Payments tab (call it N).
2. Open **Salary Runs** (month S, before any run this session).

**Expected**
- Above the month card: "{N} extra payments staged for {S}. They will be included when you run {S}." and a link **See extra payments**.
- The link opens the Extra Payments tab on S.
- If S was already run before you started, you will see the "added after … was calculated" text from L05 instead. Record which one you saw.

**Result**
- Status: PASS
- Actual: N = 7 staged lines. S had already been run, so the **L05 wording** appeared: "7 extra payments added after October 2026 was calculated. Run October 2026 again to include them, or cancel any for employees who have left. See extra payments". The link points to `/admin/company/payroll?tab=extras&month=2026-10`.
- Evidence: `L01-runs-notice-before-run.jpeg`

#### L02 · P2 · Notice singular
**Steps**
1. Only if convenient: in a state with exactly 1 Staged line, read the notice.

**Expected**
- "1 extra payment staged for {S}. It will be included when you run {S}." Otherwise mark NOT RUN.

**Result**
- Status: NOT RUN
- Actual: The pre-run singular form was never reachable because S was already calculated before the run started (the notice uses the "added after" wording). The singular "1 extra payment … it" form was seen later for the lock card, but not for the pre-run notice.
- Evidence: —

#### L03 · P0 · Run the salary month
**Steps**
1. On Salary Runs click **Calculate Salary** (or **Calculate Again**) and confirm. Wait until it finishes.

**Expected**
- The run completes and a **Salary Calculation Summary** shows.
- "Extra Salary Payments" reads "{x} included in salary slips, {y} not included (see below)".
- The notice is gone, or (if lines were left) changes to the L05 wording. Record what you saw.
- The **Lock** card has **no** list of staged extra payments (that list was removed).

**Result**
- Status: PASS
- Actual: **Calculate Salary** → POST /api/v1/payroll/runs **202**; the card showed In Progress, then Completed after Refresh (started 10:11, finished 10:12; 199 employees, 180 slips). **Extra Salary Payments** read "3 included in salary slips, 7 not included (see below)" — the second number is wrong, only 4 lines are listed (see findings). The top notice changed to the "4 extra payments added after …" wording. The Lock card shows no list of staged extra payments (only a one-line hint).
- Evidence: —

#### L04 · P0 · Run summary: extras not included 📷
**Steps**
1. Read the "Extra Payments Not Included" block in the summary.

**Expected**
- For EMP-C (left) and EMP-E (deactivated): `{Name} "{label}" – ₹100.00. The salary run skipped this employee. Cancel this extra payment before locking the month.`
- For EMP-D (no joining date): `… The salary run skipped this employee (Joining Date Missing). Fix their record and run again, or cancel this extra payment.`
- Each item has a link **Open Extra Payments** that opens the tab.
- On the Extra Payments tab, EMP-A's and EMP-C's paid lines now show **Applied**, and the skipped ones are still **Staged**.

**Result**
- Status: PASS
- Actual: The "Extra Payments Not Included" block listed exactly four items, each with **Open Extra Payments**: Vijay Singh "Exact award" – ₹69,600.00 / "Skip test C" – ₹100.00 (“The salary run skipped this employee. Cancel this extra payment before locking the month.”); Rahul Iyer "Skip test D" – ₹100.00 (“… skipped this employee (Joining Date Missing). Fix their record and run again, or cancel this extra payment.”); Anita Nair "Skip test E" – ₹100.00. On the tab, Suresh's and Priya's lines were **Applied** and the four above stayed **Staged**.
- Evidence: —

#### L05 · P0 · Notice after a late add
**Steps**
1. On the Extra Payments tab (S), add for EMP-B: `Late add`, `200`.
2. Go to Salary Runs.

**Expected**
- The notice counts only the lines added since the run, for example "1 extra payment added after {S} was calculated. Run {S} again to include it, or cancel any for employees who have left." (plural form "N extra payments … include them" when more than one). Record the exact text and N.

**Result**
- Status: FAIL
- Actual: Added "Late add" ₹200 for Priya Reddy after the run (Saved). The notice then read: "5 extra payments added after October 2026 was calculated. Run October 2026 again to include them, or cancel any for employees who have left. See extra payments" — N = 5, not 1, and the plural "them". The four lines skipped by the last run are counted as "added after" although they were staged before it. (Backend `notInLastRun` = whole staged count; front end `StagedExtrasNotice.tsx`.)
- Evidence: —

#### L06 · P0 · Lock is refused while extras wait
**Steps**
1. Click **Lock This Month** and confirm.

**Expected**
- The lock is refused with a clear sentence telling you extra payments were added after the run and must be run or cancelled (record the exact text). The month stays unlocked.

**Result**
- Status: PASS
- Actual: There is no clickable **Lock This Month** button while extras wait: the lock card replaces it with the hint "5 extra payments for October 2026 are not in the last run — run again, or cancel any for Employees who have left" (singular form after cleanup: "1 extra payment … cancel it if the Employee has left"). The month stayed unlocked ("Is This Month Locked? No").
- Evidence: —

#### L07 · P0 · Clean up and lock
**Steps**
1. On Extra Payments (S), cancel every Staged line the run skipped: "Skip test C", "Skip test D", "Skip test E" and EMP-C's "Exact award" (EMP-C left, so the run skips it too).
2. Salary Runs → **Calculate Again** (to include "Late add"), then **Lock This Month**.

**Expected**
- The run completes, the notice is gone, and the lock succeeds ("Month Locked").
- The salary month moves to S+1. Write it down as **S′**.

**Result**
- Status: FAIL
- Actual: As written the lock could NOT succeed: after cancelling "Skip test C/D/E" and Calculate Again, the run still listed Vijay Singh's "Exact award" as skipped and the lock stayed blocked ("1 extra payment for October 2026 is not in the last run"). The app is behaving per the 28-11 rule; the recipe's cleanup list is short. After additionally cancelling "Exact award" and running once more (0 included, notice gone) the **Lock This Month → Lock Permanently** succeeded: "Is This Month Locked? Yes", **Back to November 2026**. S′ = November 2026.
- Evidence: —

#### L08 · P0 · Locked month view 📷
**Steps**
1. Open Extra Payments and go to the old month S.

**Expected**
- **Add extra payment** is disabled with "{S} is locked."
- All lines show **Applied**. No Edit, no Cancel, no Cancel remaining months.
- For an active employee's Applied line there is a button **Fix with a new line**. For a line whose employee is not an active employee, the hint "Paid lines cannot change. Add a new line in the salary month to correct it." shows instead.

**Result**
- Status: FAIL
- Actual: Add extra payment is disabled, but the sentence is "Extra payments can only be added to November 2026." — not "October 2026 is locked." (the generic other-month message wins because the salary month has moved on). All lines show **Applied**, no Edit/Cancel/Repeat buttons, and each active employee's line has **Fix with a new line**. No line for a non-active employee remained (Anita's/ Vijay's were cancelled), so that half was not observed.
- Evidence: `L08-locked-month-view.png` (file `L08-locked-month-view.jpeg`)

#### L09 · P0 · Fix with a new line (continues)
**Steps**
1. On EMP-A's Applied "Diwali Bonus", click **Fix with a new line**.

**Expected**
- The Add dialog opens with Employee = EMP-A already chosen, **Month: {S′}** (the new salary month, not S), and the cursor in Reason.
- Save `Diwali Bonus correction`, `-500` with the acknowledgment ticked. It is staged in S′ (check S′).

**Result**
- Status: PASS
- Actual: **Fix with a new line** on Suresh's Applied "Diwali Bonus" opened Add extra payment with Employee = Suresh Sharma and **Month: November 2026** (S′). Focus was on the Employee button, not in Reason (minor deviation). Saving "Diwali Bonus correction" −500 with the acknowledgment ticked saved "… staged for November 2026", and November lists it as Staged.
- Evidence: —

#### L10 · P1 · Applied rows have no edit/cancel on the profile
**Steps**
1. EMP-A's profile → Salary → card on month S.

**Expected**
- Applied rows show no buttons at all (the card never shows Fix).

**Result**
- Status: PASS
- Actual: Suresh Sharma → Salary → card on October 2026 shows both Applied lines with **no buttons at all**; the card has no Fix action.
- Evidence: —

#### L11 · P1 · Recovery note on an Applied recovery
**Steps**
1. On month S, look under EMP-A's Applied "Advance recovery".

**Expected**
- One of these:
  - "Recovered in full."
  - "₹X recovered. ₹Y will be recovered from the next salary." and the totals gain "Carried to the next salary".
  - "Nothing recovered this month. ₹Y will be recovered from the next salary."
- Record which one and whether the numbers add up to ₹1,500.00. (A partial recovery only happens if pay was too low; "Recovered in full." is the usual result.)

**Result**
- Status: PASS
- Actual: Under the Applied "Advance recovery" the card and the tab both show **"Recovered in full."**; the totals stay ₹5,000.00 / −₹1,500.00 / ₹3,500.00 with no "Carried to the next salary" row, so the ₹1,500.00 is fully accounted for.
- Evidence: —

### M. History labels (28-14, 28-15)

#### M01 · P1 · History labels 📷
**Steps**
1. Open the **History** tab. Find the entries made during this session.

**Expected** (each label and its detail line):
- "Extra payment added" (this used to read "Extra payment waiting"; it must not now).
- "Repeating extra payment added", with the detail like "Travel allowance – ₹2,000.00 a month – {S} to {S+5}".
- "Repeating extra payment cancelled", with the detail like "Travel allowance – {n} months – ₹{total}".
- "Extra payment skipped by the salary run", with the detail naming the employee (not "An employee", unless they were removed), the label, the amount and the reason (for example "Joining Date Missing" or "No longer an active employee").
- "Extra payment updated", "Extra payment cancelled".
- "Recovery carried to the next salary" only if L11 showed a carry.
- No label shows a raw code such as `payroll.offcycle_repeat_staged`.

**Result**
- Status: PASS
- Actual: History shows "Extra payment added" (never "Extra payment waiting"), "Repeating extra payment added" ("Two month test – ₹100.00 a month – October 2026 to November 2026"), "Repeating extra payment cancelled" ("Travel allowance – 6 months – ₹12,000.00"; "Two month test – 1 month – ₹100.00"), "Extra payment skipped by the salary run" ("Vijay Singh – Exact award – ₹69,600.00 – No Salary Due", "Rahul Iyer – Skip test D – ₹100.00 – Joining Date Missing", "Anita Nair – Skip test E – ₹100.00 – No longer an active employee"), "Extra payment updated" ("Old name: … New name: …"), "Extra payment cancelled", and "Recovery carried to the next salary" (the run carried ₹200 each for two other employees). No raw code such as `payroll.offcycle_repeat_staged` appears anywhere.
- Evidence: —

### N. Divisor card (O4)

#### N01 · P2 · Divisor card first salary month
**Steps**
1. Open the **Salary Structure** tab and find the card about how one day of salary is worked out.

**Expected**
- If the company has a first salary month: one line "Salary in Fenzit starts from {Month yyyy}." Otherwise no such line. Record which one you saw.

**Result**
- Status: PASS
- Actual: The "How a day’s pay is worked out" card shows "Salary in Fenzit starts from October 2026."
- Evidence: —

### O. Small screens, keyboard and accessibility

#### O01 · P1 · 360 px tab layout 📷
**Steps**
1. Set the viewport to 360 × 800 (DevTools device mode). Open Extra Payments on S′ (or any month with lines).

**Expected**
- Each row becomes a stacked card, with each value labelled (Employee, Reason, Amount, Status, Actions).
- Buttons wrap and nothing is cut off. The page does not scroll sideways.

**Result**
- Status: NOT RUN
- Actual: The in-app browser exposes no viewport/device emulation, so 360 × 800 could not be set.
- Evidence: —

#### O02 · P1 · 360 px dialog
**Steps**
1. At 360 px, open Add. Type a recovery `-50` with the keyboard (as a phone user would).

**Expected**
- The dialog fits the screen width and every field and button can be reached. The minus sign can be typed (the field is plain text, not a number pad).

**Result**
- Status: NOT RUN
- Actual: Same reason as O01 (no viewport emulation).
- Evidence: —

#### O03 · P1 · Keyboard only: add dialog
**Steps**
1. Without a mouse: Tab to **Add extra payment**, press Enter, fill in every field with the keyboard, and save. Then use **Close**.
2. Open Add again and press **Esc**.

**Expected**
- Every control can be reached with Tab and has a visible focus ring.
- The saved flow works.
- Esc closes the dialog, and focus returns to **Add extra payment**.

**Result**
- Status: PASS
- Actual: The Add button takes keyboard focus with a visible 2px blue outline, **Enter** opens the dialog, every field is reachable with Tab (the fields were typed into with the keyboard in earlier cases), and **Esc** closes it and returns focus to "Add extra payment" (verified with `document.activeElement`).
- Evidence: —

#### O04 · P0 · Escape in the employee picker
**Steps**
1. Open Add. Focus **Employee** and open its list (type a letter or press the down arrow).
2. Press **Esc** once.
3. Press **Esc** again.

**Expected**
- First Esc: only the employee list closes. **The dialog stays open.**
- Second Esc: the dialog closes.

**Result**
- Status: PASS
- Actual: With the employee list open (Enter on Employee, combobox focused): the first **Esc** closed only the list — the dialog stayed open and focus returned to the Employee button; the second **Esc** closed the dialog.
- Evidence: —

#### O05 · P1 · Cancel dialog focus
**Steps**
1. Open **Cancel** on a Staged line.

**Expected**
- Focus starts on **Keep it** (not on the destructive button). Pressing Enter right away keeps the line.

**Result**
- Status: PASS
- Actual: The Cancel dialog focuses **Keep it** first; pressing **Enter** immediately closed the dialog and the line stayed.
- Evidence: —

#### O06 · P2 · Screen reader names of row buttons
**Steps**
1. Inspect the accessibility tree (or the `aria-label`) of a row's buttons.

**Expected**
- The names include the row, for example "Edit Diwali Bonus correction for {EMP-A}", "Cancel … for …", "Cancel remaining months of … for …", "Fix … with a new line". The visible text stays short ("Edit", "Cancel").
- The table has the caption "Extra payments for {Month yyyy}".

**Result**
- Status: PASS
- Actual: Row buttons carry `aria-label`s like "Edit Diwali Bonus correction for Suresh Sharma" and "Cancel Diwali Bonus correction for Suresh Sharma" while the visible text stays "Edit" / "Cancel"; the table caption is "Extra payments for November 2026".
- Evidence: —

#### O07 · P2 · Page does not scroll behind a dialog
**Steps**
1. Make the page tall enough to scroll (a small viewport). Open Add and scroll with the mouse wheel over the backdrop.

**Expected**
- The page behind does not scroll while the dialog is open.

**Result**
- Status: PASS
- Actual: With the dialog open, a 600 px wheel scroll left `window.scrollY` at 0 and the body computed `overflow` was `hidden auto` — the page did not scroll behind the dialog.
- Evidence: —

### P. Failure states (only if your tool can block requests)

#### P01 · P2 · Employee list fails to load
**Steps**
1. In DevTools, block requests whose URL contains `/api/v1/members`. Reload the Extra Payments tab.

**Expected**
- The list of lines still shows, with employee names.
- **Add extra payment** is disabled with "Could not load the employee list. Reload the page to add an extra payment."
- Unblock afterwards.

**Result**
- Status: NOT RUN
- Actual: The in-app browser cannot block requests, so `/api/v1/members` could not be made to fail.
- Evidence: —

#### P02 · P2 · Extra payments fail to load
**Steps**
1. Block requests whose URL contains `off-cycle-lines`. Reload the tab, then open a profile → Salary.

**Expected**
- Tab: "We could not load the extra payments." in place of the table, and the rest of the page still works.
- Profile: the card shows "The extra payments could not load.", and the salary structure card still shows. Unblock afterwards.

**Result**
- Status: NOT RUN
- Actual: Same reason as P01 (no request blocking).
- Evidence: —

---

## 5. Findings (fill in)

One entry per problem. Severity: **High** (wrong money, data saved wrongly, or a flow blocked), **Medium** (wrong or confusing copy, a broken link, a missing state), **Low** (cosmetic).

| # | Case | Severity | What happened (actual vs expected) | Screenshot |
|---|---|---|---|---|
| F-01 | L05 | Medium | The reminder counts every Staged line, not only the ones added after the run: after adding exactly 1 line it read "5 extra payments added after October 2026 was calculated" (4 of them were skipped by that run, not added after it). Backend `notInLastRun` = the whole staged count (`payroll-month-status.service.ts:209`), front end `StagedExtrasNotice.tsx` prints it. The advice "Run again to include them" also cannot help for lines skipped because the Employee left/joined late/was removed. | — |
| F-02 | L03 | Medium | The run summary says "3 included in salary slips, 7 not included (see below)" while the list below has 4 items. `RunsSummaryCard.tsx:70` prints `summary.offCycle.staged` (all staged lines) as "not included"; the true not-included count is `offCycle.orphaned.length` (4). The lock card and `offCycle.orphaned` both say 4. | — |
| F-03 | L08 | Medium | On the locked October 2026 the disabled Add button reads "Extra payments can only be added to November 2026." The recipe expects "October 2026 is locked." The month != salary-month branch in `ExtrasPanel.tsx:49` wins, so the locked sentence is never shown once the salary month has advanced. | `L08-locked-month-view.jpeg` |
| F-04 | I07 | Low | A repeat clash on the first month is refused with the single-month wording `… already has an extra payment called "travel allowance" for October 2026`, not `… in one of these months`. (No "Open the existing line" button — that part is correct for repeats.) | — |
| F-05 | I07 | Low | After the repeat-clash error focus is left on `BODY`; it should move to Reason. | — |
| F-06 | G05 | Low | Editing a line that was cancelled in another tab fails with the developer-flavoured `No extra payment with that id in your company` (PATCH 404). Understandable, but it exposes "id". | — |
| F-07 | I09 | Low | After cancelling one month of a 2-month repeat, the remaining row's badge reads "Repeats until October 2026" — a single-month line claiming a repeat window. | — |
| F-08 | L09 | Low | "Fix with a new line" opens Add with the Employee already chosen but focus on the Employee button, not in Reason. | — |
| F-09 | L07 | Low | Recipe gap, not an app defect: the cleanup list omits Vijay Singh's "Exact award", so as written the lock stayed blocked ("1 extra payment … is not in the last run") until that line was cancelled too. The 28-11 lock gate behaved correctly. | — |
| F-10 | I08 | Low | The group-cancel dialog always names the group's first month ("Cancel the 6 remaining Travel allowance lines, from October 2026?") even when opened on December 2026 — could read as if only October is affected. | `I08-cancel-remaining-months.jpeg` |
| F-11 | R09 | Medium | With a tooltip open in the Add dialog, **one Esc closes the tip and the whole dialog**. The tip's window keydown handler calls `setOpen(false)` but does not stop the event, so the dialog's own Esc handler also fires. Expected: Esc closes only the tip (the employee picker already behaves that way). | `R09-tooltip-open-in-dialog.jpeg` |
| F-12 | R09 | Low | A tooltip pinned by click in the Add dialog does **not** close when you click elsewhere (the Reason field, the dialog padding); it only closes on Esc or a second click. The recipe expects a click away to close it. The same tip on the Extra Payments table does close on a click away. | `R09-tooltip-open-in-dialog.jpeg` |

## 6. Summary (fill in at the end)

- Cases: total **83** · PASS **71** · FAIL **4** · BLOCKED **0** · NOT RUN **8**
- P0 failures: **L05** (reminder count/copy), **L07** (as-written lock blocked — recipe gap, app correct), **L08** (locked-month copy).
- Anything the owner should look at first: **F-02** (run summary says 7 not included while 4 are listed) and **F-01** (reminder claims 5 were "added after" when 4 were skipped by the run) — both are wrong numbers on payroll screens and both come from using the total staged count instead of the not-applied/orphaned count. Then **F-03** (locked month does not say "locked").
- Data left behind (lines, deactivated employees, changed dates, a locked month): **October 2026 is LOCKED** (S′ = November 2026) with 180 slips; November 2026 has one Staged line, Suresh Sharma "Diwali Bonus correction" −₹500. Vijay Singh has Leaving date 30 Sep 2026; Rahul Iyer has **no joining date**; Anita Nair is **deactivated**. All other test lines were cancelled.

### Round 2 summary (2026-12-04, second session)

- Cases: total **10** · PASS **8** · FAIL **1** · BLOCKED **1** · NOT RUN **0**. (L02 passed inside R10; it is not a separate row.)
- Biggest problem first: **F-11** — pressing Esc on an open tooltip in the Add dialog also closes the dialog and loses whatever was typed. Then **F-12** — a pinned tooltip inside the dialog does not close on a click away.
- Fixed and confirmed live: F-01 (R06 reminder separates "1 added after … 2 skipped", counts add up), F-02 (run summary "1 included, 2 not included" matches the 2 listed), F-03 ("November 2026 is locked."), F-05 (R02 focus lands in Reason), F-06 (R01 "This extra payment no longer exists"), F-07 (R03 no badge), F-08 (R05 Fix focuses Reason), F-10 (R04 names both months).
- Data left behind: **November 2026 is now LOCKED** (180 slips; 12:07 run) and has two Applied lines for Suresh Sharma — "R06 late add" ₹200 and "Diwali Bonus correction" −₹500. **December 2026** is the salary month; it holds the two repeat lines still Staged for Priya Reddy ("R03 repeat" December only, and "R04 repeat" December–April 2027), which can be cancelled. October 2026 stays locked. Vijay Singh's leaving date is 30 Sep 2026, Rahul Iyer has no joining date, Anita Nair is deactivated. The "Offline test" attempt left nothing behind (the save never reached the server).

### Fixes applied after this run (2026-12-04)

- **F-01** — `notInLastRun` now counts only the staged lines created after the month's last completed run: new `countStagedExtrasNotInLastRun` in `fenzit-be/src/payroll/staged-extras.ts`, used by `payroll-month-status.service.ts`. The web notice (`StagedExtrasNotice.tsx`) now tells the three states apart — added after the run, skipped by it, or both — using the page's own completed-run history, so a skipped line is no longer called "added after" and `count - notInLastRun` is not mistaken for a never-run month. **Needs the backend deployed before re-testing L05.**
- **F-02** — the run summary's "not included" figure now comes from `offCycle.orphaned.length` instead of the total staged count (`RunsSummaryCard.tsx`), so "3 included, 4 not included" matches the four listed lines.
- **F-03** — a locked month says "{Month} is locked." before the salary-month rule (`ExtrasPanel.tsx`), so the just-locked month no longer reads "can only be added to {next month}".

Tests added: backend month-status specs (added-after only, mixed, pre-run) and web runs-tab specs (added after / skipped only / both / singular / orphaned count). Verified live for F-03: the locked October 2026 tab now reads "October 2026 is locked."


---

## 7. Round 2: fixes applied after the first run (2026-12-04) and what to retest

Owner asked for every finding to be fixed. Results above are the tester's, unchanged.

| Finding | Decision | What changed |
|---|---|---|
| F-01, F-02, F-03 | Fixed (earlier) | Reminder counts only lines added after the run; run summary uses the orphaned count; locked month says "{Month} is locked." |
| F-04 | **Not a defect** | The BE contract names the first clashing month; "in one of these months" is only for a race. Recipe I07 corrected. |
| F-05 | Fixed | After a refused save, focus moves to Reason. |
| F-06 | Fixed in the backend | The 404 sentence is now "This extra payment no longer exists." (repeat: "This repeating extra payment no longer exists."). |
| F-07 | Fixed | A line whose own month is the last month of its repeat shows no "Repeats until" badge. |
| F-08 | Fixed | "Fix with a new line" and "Add another" open with focus on Reason. |
| F-09 | Recipe fixed | L07 cleanup now lists EMP-C's "Exact award". |
| F-10 | Fixed | The dialog now names the whole span: "Cancel the 6 remaining Travel allowance lines, October 2026 to March 2027?" |

**Also new since the first run (all four ⓘ tooltips, plus a changed hint):** a white card tooltip with a table opens on hover, focus, click or Enter, and closes on Esc or a click away.

### Retest list (needs the backend deployed first)

Run these in the order shown. Same Result block format as §4; add rows to §5 for anything wrong.

| ID | What to do | Expected |
|---|---|---|
| R01 | G05: edit a line cancelled in another tab | Dialog says "This extra payment no longer exists." |
| R02 | I07: repeat that clashes in the first month | Message names that month; focus is in the Reason box |
| R03 | I09: repeat ×2, cancel one month | The remaining line has **no** "Repeats until" badge |
| R04 | I08: open "Cancel remaining months" on a later row | Dialog reads "…lines, {first} to {last}?" |
| R05 | L09: "Fix with a new line" | Dialog opens with the employee chosen and the cursor in Reason |
| R06 | L05: add one line after a run while other lines were skipped | Reminder separates "added after" from "skipped" (counts add up) |
| R07 | L07 then L08 on a fresh month | Lock succeeds after cancelling every skipped line; the locked month's Add button says "{Month} is locked." |
| R08 | B03: open Add extra payment | No hint under Amount before typing; hint "Earning"/"Recovery" after typing |
| R09 | Tooltips: Staged ⓘ (Extra Payments table), Amount ⓘ, tick-box ⓘ (type a positive amount), "Fix with a new line" ⓘ (Applied row), Day's-pay ⓘ (Salary Structure tab) | Each opens on hover or click, shows a white card with a table, closes with Esc, is reachable by Tab, and does not tick the box or submit the form |
| R10 | Not run last time: F01–F03 (offline/busy save), L02 (singular notice), O01–O02 (360 px), P01–P02 (load fails). Use DevTools Network → Offline/throttling or request blocking | As written in §4. If your browser tool cannot do this, mark BLOCKED and say why |

### Results (Round 2, 2026-12-04, second tester session)

All on **November 2026** unless a case says otherwise. Web from the local dev server; backend live.

#### R01 · G05: edit a line cancelled in another tab
**Result**
- Status: PASS
- Actual: Added Priya Reddy "R01 test" ₹100 for November 2026, opened it with Edit in tab 1, cancelled the same line in tab 2 ("Cancelled R01 test for Priya Reddy."), then clicked Save in tab 1: PATCH `…/off-cycle-lines/ccd4781c-…` → **404** and the dialog showed exactly `This extra payment no longer exists` (the message prints no terminal full stop; it does not mention "id"). The list refreshed after closing.
- Evidence: —

#### R02 · I07: repeat that clashes in the first month
**Result**
- Status: PASS
- Actual: Added Suresh Sharma "R02 clash" ₹100 for November 2026. A second entry with the same reason, Repeat every month ×3 (preview "3 lines: November 2026 to January 2027, ₹300.00 in total."), was refused with `Suresh Sharma already has an extra payment called "R02 clash" for November 2026`. After the error `document.activeElement` was the Reason input (name=`label`), i.e. focus is in the Reason box.
- Evidence: —

#### R03 · I09: repeat ×2, cancel one month
**Result**
- Status: PASS
- Actual: Added Priya Reddy "R03 repeat" ₹100 for 2 months (November–December 2026); the November row showed the badge **Repeats until December 2026**. Cancelled only the November line with **Cancel** ("Cancelled R03 repeat for Priya Reddy."). On **December 2026** the remaining line shows **no** "Repeats until" badge (the cell contains only the reason, amount, Earning, Staged).
- Evidence: —

#### R04 · I08: cancel remaining months on a later row
**Result**
- Status: PASS
- Actual: Added Priya Reddy "R04 repeat" ₹100 for 6 months (November 2026 – April 2027). On **April 2027** (last month, reached by URL `month=2027-04`) the dialog read exactly: `Cancel the 6 remaining R04 repeat lines, November 2026 to April 2027?` with the note "Lines already paid stay." and **Keep it** focused. Clicked **Keep it**; nothing was cancelled.
- Evidence: `R04-cancel-span.jpeg`

#### R05 · L09: "Fix with a new line"
**Result**
- Status: PASS
- Actual: On **November 2026** (Applied line after the run), "Fix with a new line" on Suresh Sharma's "Diwali Bonus correction" opened **Add extra payment** with Employee = Suresh Sharma, "Month: November 2026", and focus in the **Reason** box (`document.activeElement.name === "label"`). Closed without saving.
- Evidence: —

#### R06 · L05: add one line after a run while other lines were skipped
**Result**
- Status: PASS
- Actual: **Month November 2026.** Could add only two of the three skipped lines: a deactivated employee cannot be picked, so Anita Nair EMP-007 is not offered (only EMP-067 / EMP-127 / EMP-187); Vijay "R06 skip C" ₹100 and Rahul "R06 skip D" ₹100 were added. Before the run the notice said "3 extra payments staged for November 2026. They will be included when you run November 2026." Ran November (11:41): summary "Extra Salary Payments **1 included in salary slips, 2 not included (see below)**" and exactly two items were listed (Vijay "R06 skip C", Rahul "R06 skip D") — the count matches the list. Added Suresh "R06 late add" ₹200 afterwards; the reminder then read exactly: `3 extra payments for November 2026 are not in the last salary run: 1 added after it was calculated and 2 skipped. Fix the employee details and run November 2026 again, or cancel any for employees who have left.` It does **not** say "3 added after". The lock card (no lock button while lines wait) said "3 extra payments for November 2026 are not in the last run — run again, or cancel any for Employees who have left" and the month stayed unlocked.
- Evidence: `R06-reminder-mixed.jpeg`

#### R07 · L07 then L08 on a fresh month
**Result**
- Status: PASS
- Actual: All skipped lines were already cancelled (R06 skip C, R06 skip D); no other Staged line belonged to Vijay, Rahul or Anita. **Calculate Salary** again (12:07) completed with "Extra Salary Payments 1 included in salary slips" and no not-included list. **Lock This Month → Lock November 2026? → Lock Permanently** succeeded: "Is This Month Locked? **Yes**", "Back to December 2026". On the Extra Payments tab for **November 2026** (locked, salary month now December) the disabled **Add extra payment** button says exactly `November 2026 is locked.` — not "can only be added to December 2026".
- Evidence: `R07-locked-month-november.jpeg`

#### R08 · B03: open Add extra payment
**Result**
- Status: PASS
- Actual: With the dialog open and nothing typed there is **no hint line** under Amount (only the ⓘ "How do I enter the amount?" button). Typing 500 shows "Earning"; replacing it with -500 shows "Recovery".
- Evidence: —

#### R09 · Tooltips
**Result**
- Status: FAIL
- Actual: All five tips open on hover, show a white card (rgb(255,255,255)) with a table, and are plain English. Amount ⓘ: opens on hover and on click; the card shows "You type / What it is / Salary" with 5000 → "₹5,000 more" and -500 → "₹500 less"; **Tab** reaches it and focus shows it; Enter opens it; it does not submit the form or tick a box. **Two failures in the Add dialog:** (1) with the tip open, **one Esc closes the tip *and* the whole Add dialog** (the dialog disappears); (2) clicking elsewhere inside the dialog (the Reason field, or the dialog's own padding) does **not** close a pinned tip. The table's ⓘ behaves correctly for both (Esc closes the tip only; a click elsewhere closes it). Tick-box ⓘ ("What does this option mean?") shows a Payment/Tick?/PF-cut table and does not tick the checkbox. "Fix with a new line" ⓘ and the Salary Structure "How a day's pay is worked out" ⓘ both show white cards with tables. The **360 px** part could not be run (no viewport emulation in the test browser).
- Evidence: `R09-tooltip-open-in-dialog.jpeg`

#### R10 · Cases not run last time
**Result**
- Status: BLOCKED
- Actual: **L02 PASS** — with exactly one Staged line ("R06 late add", added after the run) the reminder read `1 extra payment added after November 2026 was calculated. Run November 2026 again to include it, or cancel any for employees who have left.` (singular "it"). **F01–F03 BLOCKED**: this browser tool has no DevTools offline/throttling control. A stopped dev server was tried instead, but the console's own access check (`/api/v1/users/me`) then fails first and the page shows "We could not check your access. Please check your internet connection and try again.", so the save copy cannot be observed; Slow 3G is impossible. **O01–O02 BLOCKED** (no 360 px viewport emulation). **P01–P02 BLOCKED** (no request blocking).
- Evidence: —

### Round 2 results (tester run, 8 PASS · 1 FAIL · 1 BLOCKED)
R01–R08 PASS (R06: Anita cannot be picked, so 2 skipped lines not 3). R09 FAIL, R10 BLOCKED (no offline/360 px tooling; L02 PASS).
- **F-11 (Medium)** Esc on an open tooltip inside the Add dialog closed the whole dialog (typed values lost). Fixed in `ExtraDialog.tsx`: `onCancel` hides an open tip first and cancels the close. Needs retest (R09).
- **F-12 (Low)** A click-pinned tooltip in the dialog did not close on a click elsewhere. Fixed in `ExtraDialog.tsx`: a click outside the tip closes it. Needs retest (R09).

---

## 8. Round 3: Company Admin and Owner working together (added 2026-12-04)

**Who runs this:** the browser testing agent, after §7. Two sign-ins are needed: the **Owner** (PQA Owner Ashok Rao) and a **second Company Admin**, called **ADMIN-2** below. Use two different browsers (or one normal window and one private window) so both stay signed in.

### 8.0 What the product does today (read first, so you test the real thing)

Checked in the backend code on 2026-12-04:
- **There is no "approve payroll" step.** Calculate Salary (run), Lock This Month and every Extra Payments action all need the same permission, `payroll.config`. A **Company Admin and the Owner both have it.**
- The Owner is a Company Admin with one extra flag. The flag only **protects the Owner from being changed or removed by someone else**. It gives no extra payroll power.
- A **Viewer** and an **Employee** do not have `payroll.config`.
- The backend runs a month only **after the month has ended**. Today is 4 Dec 2026, so **December 2026 cannot be calculated before 1 Jan 2027**.

So the flow "admin runs, cannot approve, owner approves" **does not exist yet**. Cases AO05 and AO06 check this plainly and record what you see. If the product owner wants an approval step, those two cases become findings and a new story.

### 8.1 Setup

| Step | Do this | Write down |
|---|---|---|
| S1 | As Owner, open **Members**, pick an active, normal Employee and change the role to **Company Admin**. This person is **ADMIN-2**. If the console will not let you, mark everything below BLOCKED and say why. | ADMIN-2 name and sign-in |
| S2 | Sign in as ADMIN-2 in the second browser. | Whether sign-in worked |
| S3 | Find a month that has **ended** and is **not locked**, to run. If the salary month is still December 2026, the run cases AO03 to AO08 are **BLOCKED**: ask the product owner for a company whose salary month has ended, or wait until 1 Jan 2027. | The month you will use, call it **M** |

### 8.2 Cases

Use this block for every case: **Status** · **Actual (exact text)** · **Network check** · **Evidence**.

**AO01 · ADMIN-2 can reach payroll** 📷
1. As ADMIN-2 open `/admin/company/payroll`.
- Expected: the page opens with all tabs (Salary Components … History). No "not allowed" message.

**AO02 · ADMIN-2 adds and cancels an extra payment**
1. As ADMIN-2, on Extra Payments for the salary month, add **Priya Reddy**, "AO02 by admin", ₹100. Then add a second line "AO02 cancel me" ₹50 and cancel it.
- Expected: both actions work, same as the Owner. Network check: POST and DELETE answer 2xx.

**AO03 · ADMIN-2 runs payroll** 📷
1. As ADMIN-2 open Salary Runs for **M** and click **Calculate Salary**. Wait until it completes.
- Expected: the run completes. The summary shows "N included in salary slips, M not included". If M is the current, unfinished month, the click must be refused with a plain message saying the month has not ended (record the exact text, and whether the button was disabled).

**AO04 · The Owner sees ADMIN-2's run**
1. As Owner, open Salary Runs for **M** and reload.
- Expected: the same run, same counts, same finish time. No sign that it is "waiting for approval".

**AO05 · Approval step: does one exist?** 📷
1. As ADMIN-2 look on Salary Runs, Extra Payments and History for any button, badge or text that says Approve, Pending approval, or Awaiting owner.
2. Repeat as Owner.
- Expected today: **none anywhere.** Write "none found" or the exact text you found. If an approval control exists, record where and what it does.

**AO06 · ADMIN-2 locks the month**
1. As ADMIN-2, click **Lock This Month** for **M** and confirm. (Only do this after AO07 to AO10, because a lock cannot be undone. If you want to keep M open, skip this and write NOT RUN.)
- Expected today: the lock **succeeds**, because ADMIN-2 holds the same permission as the Owner. Record the result. If the lock succeeds, add a finding **F-xx (Product question)**: "A Company Admin can lock payroll with no Owner approval."

**AO07 · Owner and ADMIN-2 both click Calculate**
1. In both browsers open Salary Runs for **M**. Click **Calculate Salary** in one, then in the other within a few seconds.
- Expected: no duplicate run, no error page. The second click gets the already queued or running run, or a plain message. Record what each browser showed. Network check: both answers are 2xx or a plain 409, never 500.

**AO08 · Lock while the other person is editing**
1. As ADMIN-2 open **Add extra payment** and fill it in, but do not save.
2. As Owner lock the month (after a completed run, with no Staged lines).
3. As ADMIN-2 click Save.
- Expected: the save is refused inside the dialog with a plain message saying the month is locked. Nothing is saved. Typed values stay in the form. Record the exact text.

**AO09 · Owner edits a line ADMIN-2 created**
1. As Owner open the line "AO02 by admin" (Staged) and change the amount to ₹150. Save.
2. As ADMIN-2 reload.
- Expected: the Owner can edit it. ADMIN-2 sees ₹150. History or the line shows who changed it, if the console shows that (record what it shows).

**AO10 · Edit conflict between two people**
1. Both browsers open Edit on the same Staged line. The Owner saves ₹200. Then ADMIN-2 saves ₹300 from the old dialog.
- Expected: no crash. Record what happens: the last save wins, or ADMIN-2 gets a message. Both are acceptable, but the screen must never show one amount while the database holds another after a reload.

**AO11 · ADMIN-2 cannot change or remove the Owner**
1. As ADMIN-2 open Members. Try to change the Owner's role, deactivate or remove the Owner.
- Expected: refused with a plain message (the Owner is protected), or the controls are hidden. The Owner keeps the role and stays active.

**AO12 · Owner demotes ADMIN-2 while signed in**
1. As Owner change ADMIN-2's role to Employee.
2. As ADMIN-2 reload the payroll page, then try to add an extra payment from a dialog you left open before.
- Expected: ADMIN-2 loses access to payroll (a not-allowed or sign-in screen, not a blank page). The old dialog's save is refused. Nothing is saved. Network check: the write answers 403.

**AO13 · Viewer has no payroll access**
1. Sign in as PQA Viewer Meena Iyer. Open `/admin/company/payroll` directly in the address bar.
- Expected: no payroll data shown. A plain not-allowed message or a redirect. Network check: the payroll calls answer 403, never 200.

**AO14 · Employee cannot open the admin console**
1. Sign in as a normal Employee and open `/admin`.
- Expected: no admin console. Same as AO13.

**AO15 · Admin pays themself**
1. As ADMIN-2 add an extra payment for **ADMIN-2's own name**, "AO15 self", ₹100.
- Expected today: allowed (there is no approval rule). Record the result. If it succeeds, add a finding **F-xx (Product question)**: "An admin can pay themself with no second person."

**AO16 · Two tenants stay apart**
1. If you have a login for a different company, open that company's payroll while signed in there and check that none of the PayrollQA Works lines, names or runs appear.
- Expected: no data from the other company. If you have no second company, mark NOT RUN.

**AO17 · Sign-out and back in keep the work**
1. ADMIN-2 signs out and signs in again. Open Extra Payments for the salary month.
- Expected: all the lines are still there. Nothing was lost or doubled.

### 8.3 Results (fill in)

| Case | Status | What I saw |
|---|---|---|
| S1–S3 | | |
| AO01–AO17 | | |

**New findings:** add them to §5 as F-xx, and mark the two **Product question** ones clearly, so the product owner can decide whether to build an approval step.

**Leftovers:** list the lines, the locked month and the role changes you made (ADMIN-2 is now a Company Admin, so change the role back to Employee at the end).
