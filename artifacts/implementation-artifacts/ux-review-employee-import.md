# UX review — employee bulk import (Sally)

🎨 Reviewed against `design/DESIGN.md`, `design/EXPERIENCE.md` and the Stitch set,
at 1256 px and in a 390 px frame, on the built pages (not the mocks).

## Scores

| Dimension | Score | Note |
|---|---|---|
| Accessibility | 3 / 4 | Keyboard path and names are solid; the history undo panel did not take focus on open (fixed). Table cell buttons are 36 px targets on pointer screens, 44 px rows; phone controls are 44 px. |
| Performance | 4 / 4 | 25-row pages, one row editor at a time, no layout-thrashing effects, the one bar animation respects reduced motion. |
| Theming | 4 / 4 | Tokens throughout; the few `color-mix` tints follow the existing house pattern; no raw hex. |
| Responsive | 4 / 4 | No page-level horizontal scroll at 390/768/1256; the table scrolls inside the card with name/status pinned; the phone cards and history stack cleanly. |
| Implementation integrity | 4 / 4 | After the fixes below: the design's grammar is used, not approximated; copy is the product's own; no fabricated capability (no resend endpoint, no invented reasons). |

## Findings

1. **High — duplicate severity, craft-floor violation.** The phone cards and the
   table's row-number cell carried a 3 px coloured left edge while the severity
   mark already sat at the row's start. A coloured `border-left` above 1 px on
   cards is a refused default. **Fixed:** the edges are gone; the mark is the only
   severity signal, always beside a word.
2. **High — history undo panel broke the row.** The panel rendered inside the
   action grid cell, squeezing to ~150 px and pushing When/By/Result into a tall,
   misaligned row. **Fixed:** the panel is a full-width band under the row; focus
   moves into it on open and returns to the Undo trigger on close.
3. **Medium — progress footer could contradict itself.** "Showing the last 1 of 0"
   when a row was written before the batch count caught up. **Fixed:** the total is
   the created rows being shown.
4. **Medium — result counters wrapped on a phone** and left an orphan hairline
   under "failed". **Fixed:** equal-width counters; the three numbers stay on one
   line at 390.
5. **Low — phone cards carried noise.** "No role · No office" and "No problems
   found." were removed; the design's card shows one metadata line and a message
   only when there is a problem.
6. **Low — warning pill contrast.** Amber text on a 14 % amber tint was under
   4.5:1. **Fixed:** the word is `text-strong` on the tint; the icon stays amber.
7. **Accepted deviation — status words are column names** ("Mobile", "Bank
   account", "2 warnings"), not reasons ("Duplicate", "Shared"). The wire carries
   prose, not a reason code; parsing it would invent meaning. The message strip
   and the errors download carry the reason.
8. **Accepted deviation — history filters cover loaded rows** and say so, because
   the endpoint is cursor-paged.
9. **Accepted — "Import history" on the batch screen** goes to the import page
   where the statement lives; there is no separate history route and I did not
   invent one.

## Verdict

Ship. The screen that matters — the review — now reads as the design intends:
one open cell, a mark you can scan, a counted reason, and a bar that states the
consequence before the verb. The two hard fails are fixed.
