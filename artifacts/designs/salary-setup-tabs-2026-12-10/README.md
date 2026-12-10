# Salary setup tabs — Components, Structure, Revisions (2026-12-10)

Design record for the second payroll polish pass. Runs and Deductions were
done in `f4f7fd3`; this pass gives the three setup tabs the same card head,
state vocabulary and money treatment.

## Final screens (Stitch)

Project: **Fenzit Console — Salary structure merged card**
(`projects/9361633733849287746`).

| Screen | Local copy |
|---|---|
| Components | `components-v2.png` |
| Revisions | `revisions-v2.png` |
| Structure | `structure-v2.png` |
| Structure, first salary | `structure-empty-v2.png` |

Pass-1 screens are still on the Stitch canvas (the API key has no rename or
delete); the four `-v2` files above are the reviewed set.

## Product decisions (John)

- Value order: Revisions first (the screen read before a run), then
  Components (the highest-consequence setting), then Structure history.
- No invented data: the API sends `name / isBasic / active` for a component
  and `effectiveFrom / monthlyGross / previousGross / previousFrom /
  employeeCode` for a revision. Nothing else is drawn — the pass-1
  "Type / Calculation basis" columns were rejected.
- No component delete (the BE offers deactivate), no search on a dozen rows,
  no filters on one month, no charts.
- A revision whose lines do not add up keeps its dash and says so; the month's
  net change is then unknown, never a partial total.

## Interaction decisions (Sally)

- The revision picker is a radiogroup of dated blocks (native arrow keys,
  one choice), not a dropdown: the state (Current / Scheduled / Past) is
  visible without opening a control. The strip scrolls sideways on narrow
  screens; the page never does.
- The start date belongs to one revision, so it appears only while editing,
  never beside the resting picker.
- Selection is carried by shape as well as colour (border + underline), so
  it survives a colour-blind reader and forced colours.
- Every tab keeps its card head on loading, failed and empty, so the top of
  the page never jumps between tabs.

## Design → data map

| Element | Source |
|---|---|
| Components anchor strip | `SalaryComponentView.isBasic` rule (BE-enforced, one Basic) |
| Basic chip on the name | `isBasic` |
| Active / Inactive chip | `active` (status tone `done` / neutral) |
| Count line | `components.length`, active count, Basic count |
| Month summary | derived from the report rows: first salaries, raises, reductions, net |
| Revision strip | `SalaryStructureView.effectiveFrom`, state from the month's first day |
| Gross headline and total row | sum of `computedAmount` (fallback `amount`); no total when a line cannot be priced |

## Open (not in this pass)

- A shared-session cookie across `fenzit.com` and `console.fenzit.com`
  (owner-accepted extra sign-in).
- Month-over-month comparison on Revisions (needs a BE read; not planned).
