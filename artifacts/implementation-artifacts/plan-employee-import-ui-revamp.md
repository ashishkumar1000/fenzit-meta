# Plan — Employee bulk import: UI revamp (fenzit-web)

| | |
|---|---|
| Status | built and QA'd against the local BE + DB (2026-11-30); pending the code review |
| Layer | FE (fenzit-web) + one additive BE field |
| Covers | stories 8 and 9 screens: upload, review, confirm, batch, result, history, undo |
| Contract | `artifacts/specs/spec-employee-bulk-import/design/{DESIGN.md,EXPERIENCE.md}` + `design/stitch/` |
| Depends on | an additive BE change: `ImportRowDto.numericColumns` echoed from the parse, so a re-check, the error-rows file and the commit keep the "typed as a number" verdict. The BE deploys first. |

## Why

The shipped import screens were driven with a real 15-row file and read badly for
the person doing the work, not because the logic was wrong:

1. `ReviewTable.module.css` sets `.table { width: max-content }` and gives every
   issue a permanent 240 px message span under its cell. With nine columns and
   several issues the table is far wider than the card, so Mobile, Role, Office
   and everything after them sit off-screen behind a sideways scroll, and every
   broken row is two or three times the height of a clean one.
2. The row status is carried only by a background tint (`.error` / `.warning`
   on the `<tr>`) and the word "error" inside a cell's accessible name. There is
   no status column, so a row that fails on a column the table does not show
   (employee code, PAN, bank) has no visible reason at all.
3. Removing a row, pagination and the import action are spread between the
   inline Undo line, a summary bar and the page footer; nothing states the
   consequence ("7 rows will be skipped") next to the button.

The Enter-key defect observed in the browser (Enter saves the cell and the
editor opens again) is real, and the mechanism is the ref callback at
`ReviewTable.tsx:165-170`: React moves focus to the cell button during the
keydown, the browser's default Enter action then activates the newly focused
button, and its `onClick` starts a new edit. The fix is `preventDefault()` on
the closing Enter (and Escape), not an effect.

## Owner decisions (2026-11-30)

- **1280 px table:** all columns stay; row number and name pinned left, status
  and remove pinned right, the middle scrolls sideways *inside the card*. The
  page never scrolls horizontally. Acceptance is written for that.
- **History filters:** chips filter the rows already loaded, with copy that says
  so ("in the imports loaded so far") and the existing Load more footer. No BE
  change, no page numbers.
- **Batch "added so far":** names and sheet row only ("Kiran Menon · row 12"),
  worded "Added so far", because the status payload has no employee code and
  rows are processed manager-first. No BE change.

## State inventory — every shipped behaviour that must survive

The revamp restyles these screens; it does not get to drop behaviour. Each item
is a "keep" requirement, and the test phase asserts it.

**Review page (`AdminEmployeeImportPage.tsx`)**
- `checking` / stale counts: counts read "Checking…" while a validate call is
  pending or results are stale (`ImportSummaryBar.tsx:38`, page `184-192`).
- `checkError` + "Try again" (`153-160`).
- `importNotice` incl. `SUBSCRIPTION_EXPIRED` (`43`, `100`, `230-234`).
- `IMPORT_ALREADY_RUNNING` closes the confirm dialog so the notice is visible
  (`96-99`).
- Idempotency key per fingerprint, reused on retry, dropped on
  `IDEMPOTENCY_KEY_REUSED` (`41-42`, `76-100`).
- `useUnsavedWarning` + `useBlocker` + both `UnsavedDialog`s (`47-52`,
  `236-256`).
- Import disabled with a stated reason when nothing is importable (`197-208`).
- "No rows have errors." / "No rows match this filter." (`175-177`,
  `213-215`).
- Parse busy state in `ImportUploadStep.tsx:42-48`.
- File-level rejection is inline, ignored columns listed (already shipped).

**Batch page**
- Loader `failed` and `not_found` (`AdminEmployeeBatchPage.tsx:25-48`).
- Poll `loading` skeleton, `error` + "Try again", `signedOut → /login`,
  pause when hidden/offline (`useBatchPolling.ts:64, 81-88, 94-98`).
- `interrupted` outcome copy (`BatchResult.tsx:20, 31-37`).
- Progress fill, `role="progressbar"` and its 25/50/75 live region
  (`BatchProgress.tsx:23-37`) — restyle, never remove.
- Result heading takes focus once and the failed/skipped list with SMS status
  (`BatchResult.tsx:19-58`) — keep both.

**History**
- Empty "No imports yet." (`36-38`), Load more busy/error + "Try again"
  (`63-75`), Running / Done / Stopped / Undone words (`7-12`).

## Scope

**Feature-local primitives (`features/admin/employeeImport/`)**

Shared code moves down only when a second feature needs it (CLAUDE.md), and the
other console screens are out of scope, so all five land in this feature. The
existing chip styles in `EmployeesFilterBar.module.css` and
`LeaveDayModal.tsx` are the reason to promote them later, not now.

1. `FilterChip` — 32 px pill, `aria-pressed`, optional tabular count. Replaces
   the ad-hoc chips in `ImportSummaryBar`; used by review and history.
2. `StepStrip` — three steps, states done / current / next, hairline. Used by
   the import and batch pages.
3. `SeverityMark` — `CircleAlert` red, `TriangleAlert` amber, `CircleCheck`
   green, neutral dash; always beside a word, never colour alone.
4. `SummaryBand` — hairline-separated segments: 20 px semibold tabular value,
   12 px muted label.
5. `StickyActionBar` — flat white, top hairline, safe-area padding, slots for
   consequence text, secondary and primary actions.

**Review (`ReviewTable`, `ImportSummaryBar`, new `ReviewCards`,
`ReviewRowMessage`, `reviewRowStatus.ts`, `ImportActionBar`)**

6. Card header "Rows to import" + "n rows"; filters are `FilterChip`s with
   counts: All, Errors, Warnings, Ready. Ready is derived
   (`rows − errors − warnings`), not a wire field.
7. Table: row number 40 px, name pinned 200 px, then Mobile, Role, Office,
   Reports to, Skills, Joining, Status, Remove. Pinned left: row + name.
   Pinned right: status + remove. Middle scrolls inside the card
   (`overflow-x: auto`), page does not. Row height 44 px; every cell truncates
   with `text-overflow: ellipsis` and a `title`, and the full value is in the
   message strip.
8. Row: severity mark first, then a status cell that is a **button**. Its word
   comes from `reviewRowStatus.ts`:
   - count by `issues[].level`, never by `RowResult.status`;
   - label the column via `REVIEW_COLUMNS.issueColumn`, else the raw column;
   - 0 → "Ready"; one error and no warnings → "<label> error"; one warning →
     "<label> warning"; otherwise "N errors" and, when mixed, "N errors, M
     warnings".
   - No message parsing. The three example reasons in EXPERIENCE §2 ("Duplicate
     mobile", "Shared bank account") are not derivable from the wire and are
     therefore a recorded deviation; the message strip and the errors download
     carry the detail.
9. The status button opens that row's message strip, which lists **every**
   issue with its column — so an error on a column the table does not show
   (employee code, PAN, UAN, PF, bank, IFSC, DOB, designation, department) is
   still visible and still fixable via the errors download. The strip is the
   single message surface: 36 px per issue, tinted, with Done.
10. Editing: clicking or Entering a cell opens it in place (seeded, selected)
    and opens the message strip for that cell's issues. Enter saves,
    `preventDefault()`, focus returns to the cell once through the existing ref
    callback, and the Editor must not re-open (acceptance test: Enter, then
    wait, assert no editor). Escape cancels with the same focus return. Blur
    saves without pulling focus. Only one cell is open at a time —
    `openCell: {rowNumber, key} | null` lives in `ReviewTable`, not per row, so
    it can be enforced and tested.
11. `aria-describedby` on a cell points at a **persistent** visually-hidden
    message span (always rendered when the cell has issues), not at the
    transient strip, so the description exists at focus time. The visible strip
    is additional. `th scope="row"` stays on the sheet row number.
12. Remove stays a quiet icon button per row; the "Row N removed. Undo" line is
    kept.
13. Pagination: `page` lives beside the reducer in `useEmployeeImport`'s page
    component, not inside `ReviewState`. Slice `visibleRows(state)` only, never
    `state.rows`. Reset on `loaded`, `filtered`, `reset`; clamp when a removal
    or filter change shrinks the list below the current page (else an empty
    table with the wrong sentence). Clear `openCell` on page/filter change.
    Counts, the errors download and `importable.length` always come from the
    full `state.rows`, never the page. Undo can restore a row onto a different
    page — the "Row N restored." line must name the row so it is not silently
    invisible.
14. `ImportActionBar` (sticky): "N rows with errors will be skipped" (and the
    warnings sentence when relevant), "Download rows with errors (.xlsx)",
    primary "Import N employees", and one — only one — "Upload another file",
    which lives in the page header. When nothing is importable the primary is
    disabled and the bar says why.

**Upload (`ImportUploadStep`)**

15. Two numbered cards: "Step 1 · Get the template" (download button, file
    name, column/required/size facts, why the sheet is company-specific) and
    "Step 2 · Upload the filled sheet" (180 px drop zone, real Choose a file
    button, drag-over state, helper line).
16. Page header per DESIGN.md; file-level rejection inline in card 2 (kept,
    restyled); ignored columns as an information line.

**Confirm (`ConfirmImportDialog`)**

17. Title with the count; skip sentence; invite SMS as two labelled radio rows
    ("Send now" selected and marked Recommended, "Send later"); re-check and
    no-duplicate line; Cancel + counted primary. Stacked on phones. Busy and
    idempotent behaviour unchanged.

**Batch (`AdminEmployeeBatchPage`, `BatchProgress`, `BatchResult`,
`UndoImportSection`)**

18. Progress: "45 of 114" headline, 6 px bar with a visible fill (keep
    `role="progressbar"` + live region), three counters in a `SummaryBand`,
    keep-running sentence, "Go to Employees", and "Added so far" — the last
    four `status === "created"` rows as "Name · row N". No employee code, no
    claim of recency.
19. Result: one bold number, then added / skipped / failed, where they are
    ("in the Employees list as Invited"), invite SMS outcome, failed-rows list,
    quiet undo card whose rule is stated before the click. Focus-once heading
    kept.
20. Undo refusal names the blocking employees (already implemented); styled as
    bordered danger text.

**History (`ImportHistory`)**

21. Statement table: When, File, By, Result, Status, Action. Status words stay
    Running / Done / Stopped / Undone. Filter chips operate on loaded rows only
    and say so; footer keeps Load more + "Try again", no page numbers.
22. Per-row action: Undo for a Done or Stopped batch with created > 0, reusing
    `UndoImportSection`'s confirm and blocker handling (not an inline fire);
    "Download failed rows" whenever `failed + skipped > 0`, regardless of
    status. Running batches link to the batch page.

**Responsive**

23. Below 768 px review becomes `ReviewCards`: severity mark, name, "row N",
    one metadata line, one message line + Fix only when there is a problem,
    one card in its fixing state, labelled values ("Mobile: …") rather than
    unlabelled divs. Filters scroll horizontally. Action bar: sentence above a
    full-width primary. No horizontal page scroll at 360/390/768/1280; sticky
    bar never covers the last row.

## Out of scope

- Any fenzit-be or DB change; endpoints, codes and server copy stay.
- Restyling other console screens; primitives are feature-local.
- New tests (test phase after the owner confirms the feature).
- Dark mode.

## Acceptance criteria

1. At 1280 px the card is the only thing that scrolls: row number, name,
   status and remove are visible without scrolling; the page has no horizontal
   scroll; no text is clipped without an ellipsis and a `title`.
2. A row with one error renders 44 px tall (no pre-opened editor). Click or
   Enter opens the editor; Enter saves, closes it and it stays closed; focus is
   back on the cell; counts update.
3. Every row shows a severity mark and a status word that is not "Error" alone;
   a row whose only issue is on a hidden column still exposes the message via
   its status button.
4. Filter chips show counts and filter correctly; the sticky bar shows the skip
   sentence and the exact import count; disabled import states a reason.
5. Upload leads with template then file; a file-level rejection is inline.
6. Confirm offers Send now (default) and Send later as two labelled rows and
   states the skip count.
7. Batch shows a visible fill, three counters and "Added so far" names; result
   leads with one number and states the split.
8. History filters loaded rows with honest copy; each row's action is correct
   for its status; running rows open the batch.
9. No horizontal page scroll at 360, 390, 768, 1280; action bar never covers
   the last row.
10. `bun run typecheck`, `bun run lint`, `bun run check:styles`,
    `bun run check:design-system`, `bun run test` stay clean. No `useEffect` in
    features/pages (lint bans it); no raw hex, spacing or radius.

## Files touched

New: `features/admin/employeeImport/{FilterChip,StepStrip,SeverityMark,SummaryBand,StickyActionBar,ReviewCards,ReviewRowMessage,ImportActionBar}.tsx`
(+ `.module.css` each), `features/admin/employeeImport/reviewRowStatus.ts`.

Edited: `ReviewTable.tsx(+css)`, `ImportSummaryBar.tsx(+css)`,
`ImportUploadStep.tsx(+css)`, `ConfirmImportDialog.tsx(+css)`,
`BatchProgress.tsx(+css)`, `BatchResult.tsx(+css)`,
`UndoImportSection.tsx(+css)`, `ImportHistory.tsx(+css)`,
`pages/AdminEmployeeImportPage.tsx(+css)`, `pages/AdminEmployeeBatchPage.tsx(+css)`.

Line budget: `ReviewTable` keeps the table only; row rendering, editor,
message strip and cards are split out so no file grows past ~300 lines.

## Tests (test phase, after the owner confirms)

Chip counts incl. Ready; one open cell at a time; Enter closes and does not
re-open; sheet row numbers; pagination bounds on filter/remove; status word for
single/mixed/hidden-column issues; sticky bar counts and disabled reason;
mobile card rendering at 390 px; history filters + per-row action gating; undo
refusal copy; every state-inventory item above.

## Built — what QA found and what changed

Run date 2026-11-30. Evidence: `test-cases-employee-import.md`,
`ux-review-employee-import.md`, `report-employee-bulk-import.md`.

1. **The commit starved the server's skipped count.** The FE sent only the
   importable rows, so a review with errors imported "2 added · 0 skipped"; the
   server's plan already turns error rows into skipped rows. The commit now sends
   every row and the idempotency fingerprint covers it. Result and history show
   the honest split, and the skipped rows download.
2. **Numeric-cell errors vanished after any edit.** The parse marks cells that
   were numbers; the DTO round trip dropped that, so `/validate`, `/commit` and
   the error-rows file disagreed with the review. `numericColumns` now returns
   from the browser; an edit clears it for the edited column. BE change is
   additive and optional.
3. **The progress footer could read "the last 1 of 0".** It now counts the
   created rows it is showing.
4. **The history undo panel was squeezed into the action cell.** It is a
   full-width band under the row, takes focus on open and returns it on close.
5. **Sally's two hard fails** (duplicate coloured row edges, orphaned counters
   at 390) and three low findings are fixed; see the UX review.

QA covered 61 row-level cases, 10 file-level cases, both invite modes, the two
undone paths, the failed-rows downloads and the DB writes (memberships, codes,
managers, skills, office enrolments, audit, SMS audit). Active membership count
returned to 202 after cleanup.
