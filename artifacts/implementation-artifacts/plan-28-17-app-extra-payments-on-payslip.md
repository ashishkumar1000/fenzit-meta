# Plan 28-17 — Extra payments on the employee's payslip in the app

Status: REVIEWED 2026-12-04 (patches folded below); ready to build. Layer: fenzit-app only. The backend (28-12, BE 9154c5e) already sends everything; nothing in BE/DB changes.
Contract: XP-6 item 7 and AC 8, 9, 13 (APP slice). Depends on 28-12 being deployed (the app tolerates the old shape — see Compatibility).

## What the backend already sends (verified in code)

- Extra earnings arrive as `earningLines[].name` = the admin's label, no prefix. The app already prints `name` verbatim, so AC 8 ("Arrear for October" reads exactly so) already holds. No earnings label change.
- Extra recoveries arrive as `deductionLines[].source = "offcycle-recovery:<lineId>:<label>"` (older: `offcycle-recovery:<label>`). The app's `deductionLabel` has no case for it, so it prints the raw token. This is the bug.
- `extrasNote: { recoveredThisMonth: string | null, carriedToNextRun: string | null }` (money as decimal strings) on every payslip view. The app ignores it.
- The employee only sees locked months' payslips (BE) — AC 13 holds, nothing to build.

## Changes (fenzit-app/src/features/payslips + services type)

1. `services/resources/payrollPayslips.ts` — add optional `extrasNote?: { recoveredThisMonth: string | null; carriedToNextRun: string | null }` to the payslip view type (optional: an older backend omits it). Update the `source` doc comment.
2. `payslipModel.ts`
   - `deductionLabel`: `offcycle-recovery:<36-char id>:<label>` → `Recovery: {label}`; the older `offcycle-recovery:<label>` → `Recovery: {label}`. Never show the raw token or the id. An empty label falls back to "Recovery".
   - New `extrasNoteCopy(note)`: returns the sentence or null. Same words as the PDF (`payslip-extras-note.ts`): "Recovered {₹X} this month from extra payments." when recovered > 0, then "{₹Y} will be recovered from the next salary." when carried > 0; both joined by one space; null when both are zero/absent/non-numeric. Money via the app's own `formatRupee` (house rule: no Intl; it drops ".00" — accepted, it is the app's one money format).
3. `PayslipDetailScreen.tsx`
   - Render the sentence under the Deductions rows, before "Total deductions", in the existing muted-text style (`emptyLines`-like token, no new colours), only when non-null.
   - Row keys: deductions `${source}` already carries the line id for extras, so two same-reason recoveries (AC 9) get distinct keys; add the index as a tie-break (`${source}:${index}`) so two equal PF/head rows can never collide. Earnings key likewise `${name}:${index}`.

No new screens, no new fetches, no navigation change.

## Compatibility

- Old backend (no `extrasNote`, no prefix change): the note is `undefined` → no sentence; sources fall to the new prefix branch or the old fallthrough. Nothing crashes.
- Backend deploys first (CLAUDE.md order). App release is a separate step the owner declares ("ship <version>"); this story does not release.

## Accessibility / UX

- The sentence is plain `Text` in reading order under the rows (screen readers read it in place). No colour-only meaning.
- Long labels wrap (existing MoneyRow behaviour — verify, do not change).

## Out of scope

Web payslip view (28-15 done), PDF (28-12 done), any release or store step, notifications.

## Deferred ledger scan

Scanned `deferred-work.md` for app-payslip items: none owned by 28-17 (confirm at build).

## Test intent (after the owner confirms it works — not now)

- `payslipModel.test.ts`: label cases (with id, without id, empty label, label containing colons), `extrasNoteCopy` (recovered only, carried only, both, zeros, null, absent, garbage string, ₹0.01 carry).
- `PayslipDetailScreen.test.tsx`: two same-label recoveries render two rows; sentence shown/absent; old payload without `extrasNote`.
- `bun run test`, `bun lint`, typecheck.

## Review lenses at code review

Hermes/no-Intl rule, RN list-key stability, tolerance of older backend, copy parity with the PDF sentence.

## Plan review triage (2026-12-04, fresh-context reviewer)

- F1 patch: the sentence prints two decimals ("₹14,200.00") to match the spec ACs and the PDF. Done by adding a `minDecimals` option to `formatRupee` (no Intl); the rest of the app is unchanged.
- F2 accept: keep the PDF wording "…this month from extra payments." (spec AC text is shorter; PDF parity wins, the sentence says why the money moved). Guard mirrors the PDF: either figure > 0.
- F3 accept: the row reads "Recovery: {label}" because spec item 7 mandates it for the app; web/PDF show the bare label. Deliberate, recorded.
- F4 patch: earnings and deduction keys get an index tie-break (already in the plan).
- F5 patch: refresh the `deductionLabel` header comment as well as the type comment.
- F6 accept: old-shape `offcycle-recovery:<label>` stripping has the same vanishing edge as the PDF; kept for parity.
- F7 accept: sentence sits under the rows, above the strong total.
- F8 patch: tolerate `extrasNote` missing, `null`, `{}` and non-numeric strings (`Number(x ?? 0)` + `Number.isFinite`); add those tests later.
- F10 accept: labels are not trimmed in the app (BE owns the text).

## Build record (2026-12-04)

Built in fenzit-app: `payslipModel.ts` (`deductionLabel` offcycle branch, `extrasNoteCopy`), `PayslipDetailScreen.tsx`, `payrollPayslips.ts`/`index.ts` (`PayslipExtrasNote`), `formatRupee.ts` (`alwaysDecimals` option; the plan said `minDecimals`, the name changed, behaviour is the same). Tests written on owner request: model, screen, formatRupee. Full app suite 4960 green.

## Code review triage (4 layers, 2026-12-04)

Fixed:
- Strict UUID regex with the `i` flag and no dotAll flag (`[\s\S]`), so an uppercase id is stripped and a 36-char hex bare label is kept.
- Money strings must be plain decimals ("1e3", "0x10", " 5 " give nothing); under half a paisa rounds to zero so "₹0.00" never prints.
- A carry with no deduction rows shows the sentence, not "No deductions this month."
- Note spacing token; `PayslipExtrasNote` JSDoc; `formatRupee` JSDoc; `deductionLabel` JSDoc re-attached to the function; import and export order.
- Tests: duplicate-key spy (fails when the old key returns — checked), split the double-render test, case-insensitive "no sentence" checks, uppercase id, hex-shaped bare label, exponent/hex/sub-paisa strings, `formatRupee(NaN, alwaysDecimals)`.

Accepted with reason:
- F10 amended: the app trims the recovery label only to decide the empty fallback ("Recovery"); the backend owns the text.
- Copy "will be recovered from the next salary" and "extra payments": same words as the PDF and the spec's AC; parity wins.
- Recovered figure vs row sum cross-check, `useMemo`, Intl, accessibility role: the backend computes the note from the same lines; the sentence is plain `Text` in reading order; the render is cheap; the app has no Intl by house rule.
- Long labels: the existing `MoneyRow` label is `numberOfLines={1}`, unchanged.
- Docs/changelog: no release in this story; the plan is the record.
- Tests before owner confirmation: the owner asked for tests in this turn.

Ledgered: none.
