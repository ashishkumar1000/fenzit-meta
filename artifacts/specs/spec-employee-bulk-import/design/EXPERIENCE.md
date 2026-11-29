# Employee bulk import — experience spec

Companion of `DESIGN.md` (the console's visual language) and of
`../SPEC.md` (the contract). This file says how the import **behaves**, what
each state says, and why. Designs: `stitch/` and the Stitch project
`Fenzit Console — Employee Bulk Import`.

## Who is doing this, and what they have

The owner of a 30–300 person field-services company, on a laptop in the evening
or on a phone between sites. They have one filled Excel file and no patience
for three per-person screens. What they fear is not the typing — it is
importing a wrong number and finding out a week later, or losing an hour's work
to a closed tab. So the design's job is: **show every problem before anything
is saved, and never lose the sheet.**

## The flow

```
Employees page ──► Import employees
                   1 download and fill   ──►  (Excel)
                   2 upload and fix      ──►  review screen (this is where the work happens)
                   3 import              ──►  confirm sheet  ──►  batch page  ──►  result
                                                                     │
                                                                     └─►  import history (any time)
```

Three screens own the work: **upload**, **review**, **batch** (running, then
result). History is a fourth, reachable from the upload screen and from the
result. There is no wizard that hides the sheet: once a file is parsed, the
review screen *is* the page, and the upload controls collapse into "Upload
another file".

## 1. Upload screen

The screen must answer "what do I do?" in one glance, so it is two numbered
cards and a history card — not one hero.

- **Step 1, get the template.** The download is a real button with the file
  name under it, because the person will go looking for that name in their
  Downloads folder. Three facts sit beside it: how many columns, which two are
  required, and the size limit. One sentence explains why the template is
  company-specific (roles, offices and skills are already in its dropdowns) —
  this is also the reason an old template is refused, so the user hears it
  before the error, not after.
- **Step 2, upload.** A 180 px drop zone with a real "Choose a file" button
  inside it. The helper line under it states the whole contract in one breath:
  every row is checked before anything is saved; you can fix a cell, remove a
  row, or download the bad rows.
- **File-level rejection** replaces the drop zone with an inline error block
  (not a toast): the server's sentence, the file name, and the same "Choose a
  file" button. Ignored columns are listed as an information note under it,
  because the person is about to wonder why their "Remarks" column did nothing.
- **Recent imports** is a real table, not cards: when, file, who, result,
  status. Done rows can be undone from here (undo is a batch-level action, so
  it lives next to the batch, not in a toolbar).
- Empty history is one sentence, no illustration: "No imports yet."

## 2. Review screen — the heart

The hard case is 500 rows, of which 40 are wrong. The design's job is to make
the wrong ones findable, fixable and countable.

**Layout.** Step strip (1 done, 2 current, 3 next) → page header with the file
name and the three counts → one card holding the filter chips and the table →
a sticky action bar. Nothing else competes.

**The table (desktop).**
- Every column of the sheet in sheet order; the name pinned, the row number
  showing the *sheet* row (3, 4, 5…) so the person can find it in Excel.
- A severity mark at the start of the row (red circle, amber triangle, green
  check) so the eye can scan the left edge and stop only where it must.
- A cell with a problem shows its value plus a 6 px dot; the message appears
  **only for the focused or tapped cell**, under that row, in a 36 px strip
  with a "Done" button. Nothing is permanently expanded: a table where every
  error is pre-opened is unreadable at 40 errors — that is exactly what the
  first build shipped.
- The status column carries the reason, not the severity alone ("Duplicate
  mobile", "Shared bank account", "Already in this company"), with the icon
  carrying severity. Fifteen rows all saying "Error" tells nobody anything.
- Filter chips carry their counts, so the person can choose between fixing
  three cells or accepting seven skips without scrolling.
- Pagination is explicit ("Showing rows 1–8 of 14", prev/next) rather than an
  invisible long page, because the sticky bar must never be the only way to
  reach the end.

**Editing a cell.** Tap or Enter opens the cell's editor in place, seeded with
the current value and selected, with a sentence of help where the rule is not
obvious ("10 digits starting with 6, 7, 8 or 9"). Save on Enter or blur,
cancel on Escape, then the row returns to rest, keeps focus, and the counts
update. **The editor must never re-open itself after a save** — the first build
re-focused the cell on Enter and the same keypress activated it again, trapping
the user in an editor.
- Role and Office are selects fed from the same lists as the template; Skills
  stays text, comma-separated, because one cell may hold several skills.
- Every fix is re-posted to the server and re-validated there; the browser
  never decides. While the check runs the cell keeps its old state and a
  check-in-progress hint appears in the row; the latest check wins if the user
  keeps typing.

**Removing a row.** A quiet icon button at the end of the row with an undo:
removal shows "Row 15 removed. Undo" for a few seconds. Removing is not
undoing an import; it just leaves the row out.

**The sticky bar** holds the consequence, never just the verb: "7 rows with
errors will be skipped" beside "Download rows with errors (.xlsx)" and the
primary "Import 7 employees". The number in the button is the number of rows
that will be created (ready + warnings), so the button never promises a
happier outcome than the import will deliver.

**Warnings are not errors.** They never block, never need acknowledgement, and
never appear in the sticky bar's count. The amber row mark and the chip are the
whole interaction.

## 3. Confirm

A dialog, not a separate page: the decision is small and stays glued to the
sheet it applies to. It restates what will happen (how many, and how many will
be skipped), then asks the one question the server cannot answer — **invite SMS
now or later**, with "Send now" pre-selected and marked Recommended. The footer
carries the no-surprises line: every row is checked again before saving, and a
second click will not create duplicates.

The confirm button is disabled while the request is in flight and shows the
same wording, so a double click is not a data event.

## 4. Batch screen (running → result)

- **Running.** While the import runs the page is a single job, so it uses a
  narrower column: the count "45 of 114", a real progress bar, three counters,
  the sentence that it keeps running if the page is closed, and the last four
  employees added. No spinner alone, no fake percentages; the bar moves when
  the server's count moves (poll every 3 seconds, stop on done).
- **Result.** One bold number ("108 employees added"), then the honest split:
  added, skipped (rejected at review), failed (failed while saving — rare).
  Then where they are ("in the Employees list as Invited"), the invite SMS
  outcome, and the undo panel.
- **Undo** is allowed only while nobody in the batch has used Fenzit. The card
  says the rule before the click, names the blocking employees in the refusal,
  and is styled quietly (bordered danger text, not a red alarm). Undo is
  all-or-nothing, so the confirmation says how many employees it will remove.

## 5. History

A statement, not a feed: newest first, file name, who ran it, counts by
outcome, status, and the one action that applies to that row (undo a finished
batch, download the failed rows of a failed one). Running batches are visible
here and open the batch page. Undone batches keep their counts and say who
undid them — history is not rewritten.

## Responsive

- **Phone.** The table becomes stacked cards: severity mark, name, sheet row,
  one metadata line, and — only when there is a problem — one message line with
  a "Fix" button. One card can be in its fixing state at a time, with the
  editor and its help line inside the card. The filter chips scroll
  horizontally instead of wrapping; the action bar becomes a full-width button
  with the consequence sentence above it.
- **Tablet.** The table returns, but the pinned name column and the status
  column stay visible while the middle scrolls.
- Nothing scrolls horizontally at 360, 390, 768 or 1280 px, and the sticky bar
  never covers the last row.

## Copy rules for this feature

- Sentence case, the user's words: "employees", never "technicians".
- Every error names the column and the fix: "Mobile number must be 10 digits
  and start with 6, 7, 8 or 9", not "Invalid mobile".
- Every count names what it counts: "9 rows with errors will be skipped", not
  "9 issues".
- Never show which other company holds a number: "This number is already
  registered with another company."
- A disabled action says why: "Undo is unavailable: 2 employees have already
  logged in."

## What the first build got wrong (fixed by this design)

1. A 250 px sticky row-number column clipped the name column and pushed Mobile,
   Role and Office off-screen. → Sheet row number is 40 px; name pinned 200 px;
   every column fits inside the card.
2. Every problem rendered an always-open input and message, tripling row
   heights. → Cells rest as values with a severity dot; the message opens on
   focus, never permanently.
3. Enter in an editor re-opened the editor (refocus + keypress). → Save returns
   to the cell once, and the next keypress is ignored for activation.
4. Status said only "Error". → Status carries the reason; severity lives in the
   icon and the colour.
5. Buttons lived at the bottom of a long page with no statement of
   consequence. → Sticky bar with the skip sentence and the counted primary
   action.
6. Downloading the template was a text link; uploading was a bare file input.
   → Two numbered cards with a real drop zone and the file's own name.
