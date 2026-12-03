# XP-3 — Recover money from an employee

> **Feature spec XP-3** (was story 28-3 before the 2026-12-03 merge). Built by story 28-8 (BE), 28-13 (WEB) — see `../epics.md` for the execution order. The Status/Size/Layer rows below describe the whole feature.

| | |
|---|---|
| Status | backlog (story enriched 2026-12-03; owner decisions D1 and D4 folded in; S3 tick box 2026-12-03) |
| Size | **M** (~2 days — adds the server-side "more than pay" block) |
| Layer | fenzit-be (acknowledgment and treatment rules, mostly shipped) → fenzit-web |
| Depends on | XP-1 (dialog) |
| Contract | PRD FR-3, FR-4, FR-5, FR-10, FR-17 · owner decisions D1, D4 · simplification S3 · fresh review F-4, F-14, F-15 |

## User story

As the payroll admin, I want to record a recovery with a clear liability confirmation, so that
money taken back from an employee is deliberate, visible and never hidden in a
payroll total.

## What already ships (verified)

- Negative amount needs `acknowledged: true` — `payroll-offcycle.service.ts:419-434`;
  stored `acknowledged = amount < 0` (`:101`).
- PATCH keeps the stored acknowledgment only when the amount is unchanged; a new
  negative amount re-asks (`:215-222`) — FR-4's "including after an edit" holds.
- Recoveries never join the PF base: `pfBaseWithOffCycle` adds only
  `amount > 0 && tag === 'wage'` (`offcycle-math.ts:73-81`).

## Layer ownership

| Layer | Owns | Why here |
|---|---|---|
| fenzit-be | Force `tag = 'bonus'` on a negative amount (create and edit) so a stored recovery never carries `wage` | A recovery's stored treatment must be meaningless-by-construction for every future reader (exports, 26-6 register). |
| fenzit-be | The "recovery more than pay" block (D1) | A money limit must hold for every caller, so the server decides; the web only shows it. |
| fenzit-web | Sign-driven form (treatment hidden on negative), acknowledgment checkbox, the plain "more than salary" warning for earnings (D4) | Presentation and advisory confirmation. |

**Deploy order:** fenzit-be first (behaviour-compatible: the web never sends `wage`
on a negative), then fenzit-web.

## Touch-points (verified)

- `payroll-offcycle.service.ts` create `:89-104` and update `:277-293` — the
  `dto.tag ?? 'bonus'` / `dto.tag ?? line.tag` expressions become "negative → bonus".
- Web dialog from XP-1; the employee's monthly structure total for the warning comes
  from the shipped `GET /payroll/structures?employee=` read
  (`fenzit-web/src/features/admin/payrollApi.ts` `fetchStructures`; the
  `totalMonthly` helper in `ProfilePayrollPanel.tsx` is the existing sum — lift it to
  a shared util rather than duplicating).

## API contract (deltas)

- `POST`/`PATCH`: a negative `amount` stores `tag = 'bonus'` whatever was sent
  (documented in the DTO description). No new fields.
- 422 copy (F-9 wording): "To recover money, confirm that the company takes
  responsibility for this deduction."
- **New 422 `RECOVERY_MORE_THAN_PAY` (D1).** On create and edit of a negative line, the
  server sums the Employee's recoveries for that month (this line's new amount
  replacing its old one) and compares with the month's gross pay = the effective
  structure's monthly total for that month + the month's positive extras. If recoveries
  would be more, the save is refused: "The most you can recover from {name} for
  {Month} is ₹{max}. Add the rest to next month." `{max}` = gross − other recoveries,
  never below ₹0.00. The check runs inside the same tx as the write, under a per
  Employee-month lock, so two parallel saves cannot both pass. Removing or lowering an
  earning that would push existing recoveries over the gross is refused the same way.
- There is no 50% limit anywhere (D1). Recoveries up to the full gross are allowed.

## Acceptance criteria

1. **Sign is the only direction.** Typing `-2000` shows "Recovery" beside the amount
   and hides the Treatment field; `2000` shows "Earning" and the Treatment field. No
   separate direction control exists.
2. **Acknowledgment required.** Given a negative amount, Save stays disabled until the
   checkbox "I confirm the company is responsible for this deduction" is ticked; a
   forged request without it is refused 422 with the copy above.
3. **Edit to negative re-asks.** Given a Staged +₹2,000 line, when I edit it to
   −₹2,000, then the acknowledgment is required again; editing only the reason of an
   existing recovery does not re-ask.
4. **Treatment never on a recovery.** A forged POST with `amount: -500, tag: 'wage'`
   stores `tag = 'bonus'`; PF on the month's run is unchanged by the line (verified in XP-6).
5. **Treatment tick box (FR-5, F-14, S3).** For a positive amount, one tick box, off by
   default: "This is salary owed from an earlier month (PF applies)". Ticked stores
   `tag = 'wage'`; unticked stores `tag = 'bonus'` (no PF). Hint under it: "Leave this
   off for a bonus, incentive or overtime." Hidden for a negative amount. No per-line
   ordering rule is shown; PF headroom fills in creation order (XP-6).
6. **Big earnings warning (FR-10, D4).** Given the month's positive extras for the
   Employee (existing + this one) are more than their monthly salary, when I save,
   then one inline confirmation reads "Extras this month (₹X) are more than {name}'s
   monthly salary (₹Y). Save anyway?" with **Save** and **Go back**. No PF, tax or
   take-home figures are shown. Go back saves nothing.
7. **No structure figure.** If the structure read fails or times out, the warning is
   skipped with no false figure, and the save proceeds under BE rules.
8. **Recovery more than pay is blocked (D1).** Given Ravi's November gross is
   ₹35,000 and he has no other recoveries, when I save −₹50,000, then the save is
   refused with "The most you can recover from Ravi for November 2026 is ₹35,000.00.
   Add the rest to next month." and nothing is stored. −₹35,000 is accepted with no
   warning. With an existing −₹10,000 recovery, the most is ₹25,000.00.
9. **Any amount up to the gross.** A recovery of 60% or 90% of gross is accepted with
   only the acknowledgment; no "half of salary" wording appears anywhere.
10. **Exact money.** Amounts display with two decimals and the Indian grouping
    (₹1,00,000.00); `-0.005` is refused at input (two decimals max).

## UX notes

- Amount field: `inputmode="decimal"`, explicit "−" allowed; the sign pill updates
  live and is announced ("Recovery") via `aria-describedby`, not colour only.
- Acknowledgment: a real `<input type="checkbox">` with its label; error shown after
  the first Save attempt.
- **modern-web-guidance IDs:** `forms`, `validate-input-after-interaction`,
  `accessible-error-announcement`, `dialog`.

## Deferred work owned

None.

## Open questions

None. Q2 and Q4 answered 2026-12-03 (D1: no cap, block recoveries above gross;
D4: plain warning).

## Test intent (after owner confirms)

Sign flip in both directions on edit; acknowledgment absent / false / true; forged
`wage` on a negative; the warning at exactly gross (no warning) and gross + ₹0.01
(warning); a recovery exactly at gross (accepted) and gross + ₹0.01 (refused 422);
two parallel recoveries that each fit but together exceed gross (one refused); an edit
lowering an earning under existing recoveries (refused).

## Risks

- Do not compute TDS or net in the browser (F-15) — a second tax engine drifts.
