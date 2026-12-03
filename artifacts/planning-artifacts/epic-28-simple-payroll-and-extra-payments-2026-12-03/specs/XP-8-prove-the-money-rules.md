# XP-8 — Prove the money rules

> **Feature spec XP-8** (was story 28-8 before the 2026-12-03 merge). Built by story 28-18 (TEST) — see `../epics.md` for the execution order. The Status/Size/Layer rows below describe the whole feature.

| | |
|---|---|
| Status | backlog (story enriched 2026-12-03) — runs **after** the owner confirms XP-1..28-7 work (house test-timing rule) |
| Size | **M** (~2–3 days) |
| Layer | fenzit-be (real-DB journey + unit specs) · fenzit-web (component/loader specs) · fenzit-app (payslip model spec) |
| Depends on | XP-1..28-7 and XP-9 built and owner-confirmed (owner questions answered 2026-12-03) |
| Contract | NFR-1..NFR-5 cross-story; PRD §8 success measures · fresh review F-25 |

## User story

As the payroll admin, I want the money rules tested against real month scenarios, so that I
can trust the numbers before a real payroll leaves the building.

## Scope note (F-25)

Each build story already carries its own NFR acceptance criteria. This story does not
add behaviour; it proves the epic end to end, across stories, on a real database, and
closes the gaps a single story cannot see (tab vs card, run vs edit, two companies).

## Layer ownership

| Layer | Owns | Why here |
|---|---|---|
| fenzit-be | Journey legs on the real-DB harness (23-9 idiom: `journey` suite), unit specs for `offcycle-math` / validation / lock gate | The money and isolation invariants live in the BE. |
| fenzit-web | Specs for the tab loader/action, shared row/totals/state functions, deep-link resolution | The "totals match" and "never prefill an unusable employee" rules live here. |
| fenzit-app | `payslipModel` label/keys spec | The employee-facing rendering. |

No deploy of its own; tests ride each repo's commit after `/bmad-code-review`.

## Fixture set (one tenant A, one tenant B; FY 2026-27)

| # | Scenario | Expected (requirement behaviour) |
|---|---|---|
| 1 | Bonus ₹5,000 (PF box unticked) | Gross +₹5,000; PF unchanged; Applied once |
| 2 | Two lines "Overtime 10 Nov" and "Overtime 15 Nov", ₹10,000 each | Two payslip rows with exactly those labels; month total ₹20,000 |
| 3 | Ticked ("salary owed from an earlier month") line crossing the PF ceiling; two ticked lines share headroom in creation order (S3) | PF = 12% × ceiling exactly; excess still paid |
| 4 | Recovery of 90% of gross (no cap, D1) | Deducted in full; note "Recovered ₹X" |
| 5 | Run gross falls below recoveries (loss of pay) | PF and TDS first; net ₹0.00; remainder raised once in `payroll_recovery_lines`; next run collects it once |
| 5a | Recovery above the month's gross at entry | Refused 422 `RECOVERY_MORE_THAN_PAY` naming the most allowed; no row (D1) |
| 5b | Two parallel recoveries that together exceed gross | One saved, one refused |
| 5c | Salary deduction heads above 50% of gross, no extras | Deducted in full; nothing scaled (cap removed everywhere) |
| 6 | Re-run of 5 | No double raise, no double collection |
| 7 | Orphan (employee removed after staging) | Run completes; line Staged; summary + audit; reminder counts it; lock refused until it is cancelled (S4) |
| 8 | Add to a month other than the salary month (single line) | Refused 422 "Extra payments can only be added to {Month}" (S4) |
| 9 | Timezone boundary for the salary month (31 Oct 23:59 vs 1 Nov 00:00 IST) | The salary month and the add rule switch exactly at company midnight |
| 10 | Case-insensitive duplicate (" diwali bonus " vs "Diwali Bonus") | 409 |
| 11 | Bonus in Nov, TDS in Dec–Mar | FY TDS = tax on full annual incl. bonus (F-3) |
| 12 | Edit during calculation | Run fails cleanly; no payslip replaced; line Staged (F-2) |
| 13 | Add to the salary month after it ran | Line Staged; reminder says run again; lock refused 409 `PAYROLL_EXTRAS_NOT_IN_RUN`; re-run applies it and lock succeeds (F-7, S4) |
| 14 | Fix an Applied October line with a new −₹500 line in November (S2) | Accepted as a normal line; audit shows both; no link column |
| 15 | Two recoveries in one month with different reasons | Two distinct deduction rows on web, PDF and app (F-10) |
| 16 | Leaver's exit-month run with a large recovery | Full deduction to net zero; nothing carried (F-17) |
| 17 | Edit or cancel an Applied line | Refused 422 with "add a new line in {salary month}" (S2) |
| 18 | Repeat ₹2,000 for 12 months, then "Cancel remaining months" after 3 runs | 12 lines; 3 Applied stay; 9 Staged removed; one audit (XP-9) |
| 19 | Repeat 13 months / repeat over a month that already has the same reason | Refused with plain copy; no rows (XP-9) |
| 20 | Employee leaves after month 2 of a 6-month repeat | Months 3–6 flagged on the tab as needing attention (XP-9) |

## Acceptance criteria

1. **Fixtures pass.** Every row above passes on the real-DB journey, twice in a row
   (idempotent harness).
2. **Exact money (NFR-1).** For every payslip produced: sum(earning lines) = gross,
   sum(deduction lines) = total deductions, gross − total = net, all to the paisa;
   net is never below zero.
3. **Totals agree.** With the tab filtered to one employee and month, its totals equal
   the profile card's in Staged, Applied and locked states; unfiltered, the tab shows
   the company month total, and the Salary Runs count equals the tab's Staged count.
4. **Concurrency (NFR-2).** Add/edit/cancel while a run is queued or running → 409
   `PAYROLL_RUN_IN_PROGRESS`, zero rows changed; an add racing the lock either joins
   before the lock check (lock refused) or is refused as locked — never Staged in a
   locked month (S4).
5. **Idempotency (NFR-3).** Same `x-idempotency-key` + same body twice → one row, same
   response; same key + different body → 422 `IDEMPOTENCY_KEY_REUSED`.
6. **Isolation (FR-31).** Tenant B cannot read, list, summarise, edit or cancel
   tenant A's lines (404 or empty list — never a leak of existence beyond the house 404).
7. **Permissions (FR-29).** A viewer or employee token gets 403 on every write and on
   the list/summary reads; an employee sees only their own payslip, only after lock.
8. **Errors (NFR-4).** No 4xx/5xx body in the suite contains a uuid, SQL, a table name,
   or a stack trace; all extra-payment copy says "extra payment", not "off-cycle".
9. **Accessibility and layout (NFR-5).** Keyboard-only walkthrough of add, add-another,
   edit, cancel; screen-reader names on every control; no horizontal page
   scroll at 360px on the tab, dialog, card and Salary Runs notice.
10. **Canonical fixture** unchanged for employees with no extra payments whose
    deductions stayed under 50% of gross (the 23-9 rule). Rows that breached the old
    50% cap change because the requirement changed (D1, 2026-12-03): re-adjudicate them
    and record old vs new values. The shipped 23-x cap tests are rewritten to the new
    rule; this is a requirement change, not weakening an assertion to fit the code.

## Deferred work owned

None. Any finding not patched in this pass follows the ledger discipline
(fix now / ask owner / accept with reason / ledger with an owner).

## Open questions

None. Rows 4–6, 11 and 16 follow owner decisions D1 and D3 (2026-12-03).

## Test intent

This story is the test intent. Mindset: test the requirement, not the code — boundaries
(zero / one / many lines, recoveries exactly at gross, PF ceiling exactly met), malformed input, failure
paths, ordering races, and tenant isolation. When a test and the code disagree, fix
the code.

## Risks

- The real-DB journey needs the run worker in-process (`REPORT_WORKER_EXCLUSIVE`
  test-only flag exists; check its boot guard before enabling).
