# Employee bulk import — overnight completion report

2026-11-30 · PayrollQA Works · local BE + Supabase `pnlvreaijzslfymlnoti`

## What was asked

Fill an Excel sheet with every case, upload it, verify every screen against the
design, import real data, check the database, fix what is wrong (BE allowed),
review it, test it, push it, and leave a report.

## What was done

1. Built 14 fixtures from the real template: a 61-row branch matrix, a clean
   12-row import, send-later and mixed batches, and 10 file-level refusals
   (empty, missing header, old template, formula without a value, 1001-char
   cell, 501 rows, wrong type, over-size, unknown columns, CSV with BOM).
2. Ran all 61 row cases against the server and asserted every expected status:
   11 ready · 8 warnings · 42 errors, zero mismatches. Ten file-level cases
   produce the right code and copy; the CSV (quoted comma, leading zero) and the
   ignored-columns notice work.
3. Drove every screen in the browser at 1256 px and 390 px: upload, review,
   confirm, progress, result, history, undone. Filters, pagination, one open
   cell, Enter/Escape, remove/undo, the checking state, the skipped download and
   the review's errors download were exercised.
4. Imported real rows three ways (send now, send later, mixed) and verified the
   database: memberships, roles, employee codes, managers (existing, by code and
   in-file), skills, office enrolments (future join starts on the join date),
   PAN/IFSC capitalisation, audit rows, SMS audit rows and the batch/row records.
   Every import was undone; the active membership count returned to its
   pre-run value of 202.
5. Fixed what the runs found, wrote 52 feature tests + 3 BE tests, ran both
   suites, had Sally review the built screens and two independent reviewers
   audit the diff, then pushed.

## Defects found and fixed

| # | Defect | Fix |
|---|---|---|
| 1 | The commit sent only the importable rows, so the server never recorded the review's skipped rows: a mixed batch showed "2 added · 0 skipped" and no failed-rows download. | The commit sends every row; the server's plan already marks error rows as skipped. Result, history and downloads now match the review. |
| 2 | A cell that was a number in Excel lost that verdict after any edit: `/validate`, `/commit` and the error-rows file disagreed with the review (UAN/bank/code rows vanished from the download). | BE `ImportRowDto.numericColumns` (optional, additive) echoed from the parse; the FE keeps it on the row and drops only the edited cell's flag. Old clients behave exactly as before. |
| 3 | The progress footer could read "Showing the last 1 of 0" while the first row was written. | Counts the created rows it is showing. |
| 4 | The history undo panel was rendered inside the action cell, squeezing the row into a tall misaligned column. | Full-width band under the row; focus moves into the panel and back to the trigger. |
| 5 | A blur save pulled focus back to the cell (and a page change dropped it to body). | Only Enter/Escape return focus; a blur save leaves focus where the user clicked. |
| 6 | The progress line called skipped rows "employees" and the bar's screen-reader text "imported" — 60 errors read "60 of 100 imported" with nobody added. | "X of N rows" and an honest aria value ("N added, N failed, N skipped"). |
| 7 | An undone batch's result still said "12 employees added", present tense. | Past tense for undone batches; the band keeps the historical count and the note says they were removed. |
| 8 | Every SMS in this environment failed. | Local `.env` lacked `INVITE_SMS_HASH_KEY`; the server was restarted with one. Not a code defect — with the key, mock sends record `sent`. |

Sally's pass also removed duplicate coloured row edges (the severity mark already
carried it), fixed the 390 px counter wrap and the amber pill's contrast, and
labelled the phone cards' metadata for screen readers.

## Evidence

- `test-cases-employee-import.md` — fixtures, the 61-row expected/observed table,
  file-level cases, 21 flow cases, DB checks.
- `ux-review-employee-import.md` — Sally's scores and dispositions.
- `qa/api-report.json` — per-row statuses vs the manifest (`edgeMismatches: []`).
- Browser: no console errors; page never scrolls sideways at 390/1256; table
  1086 px inside a 1086 px card.
- Tests: FE 1560 pass / 0 fail (52 new across 10 files); BE 212 suites, 3993
  tests pass (3 new).
- Checks: typecheck, lint (4 pre-existing warnings), `check:styles`,
  `check:design-system` on both repos.

## Reviews

**Sally (UX):** Accessibility 3, Performance 4, Theming 4, Responsive 4,
Integrity 4. Two hard fails (duplicate coloured edges, the squeezed undo panel)
were fixed during the review; verdict: ship.

**Adversarial code review:** confirmed the commit-all-rows arithmetic
(`created + failed + skipped = total`), the numericColumns round trip and its
backward compatibility, pagination clamps and the history action gating. Patched:
blur focus, the Enter test, the notice placement, the progress wording, the
history panel's ref identity, the undo-failure copy drift, `dt`/`dd` order, the
missing FilterChip class, strip focus return, first-editable-issue on phones,
seeded-text selection, stale notice on reset, and the BE comment that described
the old contract. Accepted: `aria-expanded` during a cell edit (cosmetic),
no busy state on the history download (no data effect), and the undone band's
"added" label (history is not rewritten).

**Verification-gap review:** independently re-derived all 61 statuses and the
file-level codes; found no overstated numbers. It flagged the missing page-level
tests and the unexercised 5 MB refusal — recorded below.

The BMAD code-review runner itself could not start: its renderer rejects the
`--set workflow.review` argument the skill documents, so the workflow halted on
an unset variable. The same adversarial and verification-gap lenses were run as
two independent read-only reviews instead; their findings are folded above.

## Accepted deviations from the design

- **Status words are the column, not a prose reason.** The wire carries messages,
  not reason codes; "Duplicate" / "Shared" would have to be invented. The strip
  and the errors download carry the reason.
- **History filters cover the rows loaded so far**, because the endpoint is
  cursor-paged. The note says so.
- **"Added so far" is sheet order**, not creation order (the status endpoint has
  no timestamps and the runner is manager-first), so it makes no recency claim.
- **No "Resend an invite"** in the SMS card; there is no batch-level endpoint.
- **Undo state machines stay separate** (result card vs history panel) but share
  one failure mapper, so the refusal copy and blockers cannot drift.

## Owed / not covered

- The owner's confirmation on the live server (the standing rule before the
  feature is marked done).
- The 5 MB client refusal could not be exercised through the browser harness
  (it caps uploads at 5 MiB); the check is unit-level code and the server's
  `TOO_BIG` path is covered.
- Reason words and server-side history filters need their own contract changes.
- The refusal notice renders between the review card and the sticky bar, so on
  a long sheet it can sit below the fold after the dialog closes. Needs a
  design decision or a manual 360/1280 px check with a 300-row sheet.
- The poll's 30-second backoff, the three-failure error and its Try again are
  not exercised by the new tests.

## Follow-up: the page-level regression tests (2026-11-30)

The owed state inventory now has a net: 27 tests in four files, plus the
shared `src/testing/employeeImportPageKit.tsx` fixture.

- `AdminEmployeeImportPage.test.tsx` — the loader's failure and dead-token
  paths, a lapsed plan's commit refusal, another import already running, a
  dead session at commit (to `/login`), the invite mode and idempotency key
  surviving a retry, a fixed row starting a new attempt, the reused-key reset,
  a successful commit landing on the batch page without tripping the leave
  warning, both unsaved-work dialogs (Upload another file, and the navigation
  blocker) and the tab-close warning.
- `AdminEmployeeImportPage.review.test.tsx` — a filter and a row removal from
  page 2 clamping back to page 1, the no-ready-rows reason, a failed re-check
  keeping its old counts until Try again, and the stale counts while the
  re-check is pending.
- `AdminEmployeeBatchPage.test.tsx` — a stopped batch's copy, the loader's
  not-found and failed pages, a dead session during polling (to `/login`,
  session cleared), the poll rescheduling while running and stopping once
  done, and polling paused while the browser is offline or the tab is hidden,
  resuming when either returns.
- `useEmployeeImport.test.tsx` — one debounced check, and a pending check
  dropped when the screen goes away.

Writing them found three defects, fixed here:

1. A commit refusal other than `IMPORT_ALREADY_RUNNING` left the confirm
   dialog open over the page's notice, so a lapsed plan or a reused key looked
   like a silent no-op. The dialog now closes on any refusal.
2. The dialog held the invite mode, so that fix would have flipped "Send
   later" back to "Send now" on the retry: a different fingerprint and key,
   hence a second batch and a second SMS for one attempt after a lost
   response. The choice now lives on the page.
3. A 401 at commit left the owner on a page that could no longer act; it now
   clears the session and goes to sign in, like the batch poll. A pending
   debounced check is also cleared on unmount, and the review count says
   "1 row" instead of "1 rows".

Full suite after the addition: **1587 pass, 0 fail** (+27). Typecheck, lint
(the same 4 pre-existing warnings), styles and design-system are clean, and
the import-page file ran 10× with no failure. Committed as fenzit-web
`49c81e1` and pushed.

## Deployment order and status

1. **fenzit-be** `5d0d60f` + `411925e` — additive `numericColumns` field and
   `undoneByName`; no migration, old clients unaffected. **Pushed.**
2. **fenzit-web** `01f92ff` — the revamp, the fixes and 52 tests. **Pushed**
   (pre-push gauntlet: lint, prettier, styles, design-system, typecheck,
   1560 tests).
3. **fenzit-meta** `59d38c4` — this report, the test cases, the UX review, the
   plan and the sprint status. **Pushed.**

The local BE still runs the same build the QA used; the web app deploys from the
push. Nothing was applied to the database schema.

## Copy rewrite applied (2026-11-30)

The owner's rewrite agent returned the full copy document. It is now applied
across the frontend screens, the API's user-facing messages and the Excel
template, including the agreed column renames (Role → Access type, Reports to →
Manager, Skills → Work skills, Employee code → Employee ID, Designation → Job
title; PAN/UAN/IFSC/Bank account gain "number"/"code" suffixes).

- **Frontend (sections 1–11, 13):** page frame and steps, upload, review
  table and editor, sticky bar, confirm dialog, progress, result, invite SMS,
  undo, history, loading/failure copy and accessibility labels. The rewrite's
  Title Case was converted to sentence case to match the repo's UI-copy rule.
- **Shared error map (section 12):** `src/utils/errorMessages.ts` and the
  network/timeout copy in `src/services/api.ts`; the employee-import client's
  own copies were aligned.
- **Backend (section 14):** file refusals, row issues, manager/date/PAN/bank
  checks, commit and undo refusals, rate limit and controller messages.
- **Excel (sections 15–16):** Instructions sheet title, steps, table headings,
  rules, purposes and dropdown hints; failed rows sheet "Employees Not Added"
  with Row Number / Employee Name / Reason Not Added; the error-rows column is
  now "What needs fixing?".
- **Template version 2:** the employee-sheet headers changed, so an old .xlsx
  now says "You are using an old Excel template. Please download the latest
  one." Old header names are accepted through aliases, so a CSV made from the
  previous template still maps its columns.

Verification: frontend **1589 pass / 0 fail**; typecheck, lint (the same 4
pre-existing warnings), styles and prettier clean. Backend **3993 pass / 0
fail**, typecheck and the super checks clean. The backend working tree was then
made green: the default-JSON-parser type is now narrowed once at the assignment
instead of casting at the call site (`f2b19c3`), a one-hour boundary flake in the
report-queue pause test was fixed (`71b7d4b`), and the remaining formatting-only
set was committed (`0881e13`). All three repos pushed.

## Code Review (2026-11-30, copy rewrite)

The packaged BMAD runner still rejects `--set workflow.review`, so the two
installed lenses (edge-case/deletion and verification-gap) were run directly
against the copy diff, then triaged.

Three real defects were found and fixed:

1. A stopped batch's page title still said "Employees added successfully"; it
   now says "Import stopped", matching the result headline.
2. The stopped-result sentence dropped the noun ("1 was added"); it now reads
   "1 employee was added" / "N employees were added".
3. The progress heading and the running-history result said "1 of 1
   employees"; they now switch to "employee" when the total is 1.

Two smaller fixes: the normal result lede and the "Invitation SMS sent to all"
sentence are now hidden when a batch created zero employees, and the
failed-rows file comment no longer claims its header says it is not a template.
The interrupted page title and sentence are asserted in the batch page test.

Remaining verification gaps are deferred below: there is no test for the
template-v2 header aliases, and none for the zero-created result layout.
