# XP-6 — Apply extra payments to the payslip

> **Feature spec XP-6** (was story 28-6 before the 2026-12-03 merge). Built by story 28-12 (BE), 28-15 (WEB), 28-17 (APP) — see `../epics.md` for the execution order. The Status/Size/Layer rows below describe the whole feature.

| | |
|---|---|
| Status | backlog (story enriched 2026-12-03; owner decisions D1, D3, D5 folded in — unblocked; owner simplification S1/S3/S4 folded in 2026-12-03) |
| Size | **L** (~5 days — includes removing the 50% cap from the engine) |
| Layer | fenzit-be (engine, payslip snapshot, PDF) → fenzit-web (row figures) → fenzit-app (payslip labels) |
| Depends on | XP-1 (migration); Part A (simple payroll) (engine without the cut-off). XP-2 withdrawn (S1). TDS beyond FY 2026-27 needs 26-1. |
| Contract | PRD FR-5, FR-12, FR-16, FR-17, FR-23, FR-24, FR-25, FR-30 · owner decisions D1, D3, D5 · simplification S1, S3, S4 · fresh review F-1, F-2, F-3, F-4, F-5, F-10, F-14, F-17 |

## User story

As the payroll admin, I want the run to pay each line once, with the right PF and TDS
treatment, so that the payslip matches what I entered and the employee can see why.

## What already ships (verified — do not rebuild)

- Positive lines are flat earnings, never prorated; they join gross
  (`offcycle-math.ts:40-54`, engine `:1067-1085`).
- `wage` lines (the S3 tick box "salary owed from an earlier month") join the PF base,
  `bonus` never; ceiling binds in `pfDeduction`
  (`offcycle-math.ts:73-81`, `statutory.ts:56-60`, engine `:1111-1114`).
- Staged → Applied by exact captured ids in the write tx (`:341-349`); re-run reads all
  statuses so an Applied line stays on the replaced payslip (`:718-748`) — FR-12 holds.
- Orphans (member not paid this run) stay Staged and are listed in the run summary
  `offCycle.orphaned` (`:1284-1303`, `:1342-1346`).
- Employee sees payslips of locked months only (`payroll-payslips.service.ts:173-177`,
  `:287`) — FR-24 holds; verify, do not rebuild.
- Leaver's final run deducts TDS and recovery-shaped lines in full, net floored at
  zero, nothing carried (`offcycle-math.ts:136-217`) (F-17). With the cap gone (D1),
  this "deduct in full up to net zero" rule becomes the model for every run; only the
  carry differs (a leaver carries nothing).
- Anything a run cannot deduct is carried by the `payroll_recovery_lines` ledger and
  collected once by a later run (`:358-397`, `:1156-1162`, `:1192-1213`). D1 keeps this
  ledger as the only carry mechanism.

## What this story changes

1. **Run vs edit race (F-2).** In the write tx, after the advisory lock, re-read the
   captured line ids with `updated_at`; if any was deleted or changed since
   `computeMonth` read it, fail the run with "Extra payments for {Month} changed while
   payroll was calculating. Run {Month} again." (XP-1 already refuses new writes while a
   run is queued/running; this closes the read-to-claim gap.)
2. **TDS keeps the extra all year (F-3).** `tdsProjection`'s annual adds the signed sum
   of the member's **Applied** lines from earlier months of the same FY plus this
   month's lines. New read in `computeMonth` (one query, FY-bounded). The tax stays
   spread over the remaining FY months (D3); a recovery lowers it the same way.
3. **Payslip names (F-10, FR-23).** Earnings: `{label}` — the payroll admin's reason, nothing
   added (no work date, S1). The "Off-cycle: " prefix goes. Deduction source: `offcycle-recovery:<lineId>:<label>`
   so two same-label recoveries never collide; PDF and app labelers strip the id.
4. **Recovered vs carried (FR-17, FR-23, D1).** No new rows and no `carry_forward`
   kind. The payslip snapshot gains `extras_note jsonb` `{ recoveredThisMonth,
   carriedToNextRun }` for the member, computed from the off-cycle deduction lines and
   this run's `excessLines` for the member. The line view gets `recoveredAmount` from
   the payslip's matching deduction line. Most months carry nothing, because XP-3 blocks
   recoveries above gross at entry; a carry happens only when the run's gross is lower
   than at entry (loss of pay) or PF and TDS leave too little.
5. **Remove the 50% cap everywhere (D1).** `capClamp` (`run-math.ts:56-89`) is replaced
   by a net-floor rule for every deduction, not only extra payments:
   - PF and TDS deduct in full first.
   - The rest deduct in full, in a fixed order, until net pay reaches ₹0.00: salary
     deduction heads, then older ledger recoveries (oldest month first), then this
     month's extra-payment recoveries (creation order — S1 removed the work date).
     Order confirmed by the owner, 2026-12-03.
   - Whatever is left raises one `payroll_recovery_lines` row through the shipped path,
     so the next run collects it once. A leaver's final run carries nothing (shipped).
   - Net pay is never below ₹0.00. If PF and TDS alone exceed gross (near-total loss of
     pay), PF deducts first, then TDS up to what is left; take-home is ₹0.00 and nothing
     else deducts. Any TDS not deducted is picked up by the next month's spread, because
     `priorFyTds` is lower (owner, 2026-12-03).
   The shipped 23-x tests that assert the 50% clamp will change. That is because the
   requirement changed (owner decision D1, 2026-12-03), not because the tests are wrong
   about the old rule — record it in the commit and in XP-8.
6. **Orphan audit (FR-30).** One `payroll.offcycle_skipped` audit row per orphaned line
   (`{ id, membershipId, month, label, amount, reason }`), written after commit like
   `run_completed`; a carry-forward writes `payroll.recovery_carried`.
7. **App (D5, F-5).** `fenzit-app/src/features/payslips/payslipModel.ts:76-84`
   maps `offcycle-recovery:` to "Recovery: {label}" (never the raw source text);
   `PayslipDetailScreen.tsx:161-182` keys lines by source (which now carries the line
   id), not index + name, so two same-reason recoveries both show; the extras earning
   names match the web and PDF; render the `extras_note` sentence under Deductions.
   The app ships after the backend is live.

## Layer ownership

| Layer | Owns | Why here |
|---|---|---|
| DB | `payroll_payslips.extras_note jsonb not null default '{}'` | The payslip is a snapshot; the note must survive later edits. |
| fenzit-be | Engine changes 1–6, PDF template, payslip DTO | All money math lives in the engine. |
| fenzit-web | Row shows "₹X recovered, ₹Y carried" for Applied recoveries | Reads BE figures only. |
| fenzit-app | Labels, keys, the recovered/carried sentence | Employees read payslips here. |

**Deploy order:** migration → fenzit-be → fenzit-web → fenzit-app (app tolerates the
old source shape: unknown prefixes fall back to the label text). Re-run any
unlocked month after the BE deploy so its snapshots carry the new names.

## Touch-points (verified)

`src/payroll/payroll-run-engine.service.ts` (write tx `:234-400`; off-cycle read
`:718-748`; member loop `:1067-1270`; summary `:1336-1360`), `offcycle-math.ts`,
`run-math.ts` (`tdsProjection` `:102-118`, `capClamp` `:56-89`),
`reports/registry/payslip.template.ts:99-113`, `payroll-payslips.service.ts`
(`PAYSLIP_COLUMNS` `:61-90`, `toView` `:440-470`), web `payrollRunApi.ts` RunSummary,
`RunsPanel.tsx:382-419` (summary), app files above. Engine is 1,387 lines: put new
logic in `offcycle-math.ts` / a new `offcycle-run.ts`, not inline (F-19).

## Acceptance criteria

1. **Salary extra and PF.** Given a covered employee with earned basic ₹12,000, ceiling
   ₹15,000 and a Staged ₹5,000 with the "salary owed from an earlier month (PF applies)"
   box ticked, when the month runs, then gross rises
   by ₹5,000, PF base is min(₹17,000, ceiling) and PF employee = 12% of ₹15,000 =
   ₹1,800.00; the line becomes Applied.
2. **Bonus and PF.** The same line with the box unticked (bonus) leaves PF at 12% of ₹12,000.
2a. **PF headroom in creation order (S3).** Two ticked lines of ₹2,000 and ₹2,000 with
   ₹3,000 headroom: the first-created joins in full, the second joins ₹1,000; both pay.
3. **Recovery and PF.** A −₹2,000 recovery never changes PF.
4. **TDS all year (F-3).** Given a ₹1,00,000 bonus Applied in November 2026, when
   December 2026 runs, then the December annual estimate still includes ₹1,00,000 and
   the FY's total TDS through March equals the tax on the full annual income
   (within ₹1 rounding per month).
5. **Large recovery, no cap (D1).** Gross ₹20,000, PF ₹1,800, TDS ₹0, recovery
   −₹15,000 → all ₹15,000 deducted, net ₹3,200.00; note "Recovered ₹15,000.00 this
   month." Nothing carries.
6. **Net floor and carry (D1).** Gross ₹20,000 at entry; loss of pay brings the run's
   gross to ₹16,000; PF ₹1,800 first, then the −₹20,000 recovery takes ₹14,200, net
   ₹0.00; one ledger row of ₹5,800 is raised; the next run collects it once; the payslip
   says "Recovered ₹14,200.00 this month. ₹5,800.00 will be recovered from the next
   salary."
6a. **Other deductions lose the cap too.** An Employee with salary deduction heads
   above 50% of gross (no extra payments) has them deducted in full up to net zero;
   nothing is scaled down.
7. **Final run exception.** For a leaver's exit-month run, recoveries deduct in full up
   to net zero, nothing carries, the summary reports any uncollectable part.
8. **Arrear is just a label (S1).** A line "Arrear for October" in November reads exactly
   "Arrear for October" on the payslip, PDF and app.
9. **Two recoveries in one month.** "Canteen 10 Nov" −₹500 and "Canteen 15 Nov" −₹700
   appear as two deduction rows with correct amounts on web, PDF and app.
10. **Re-run.** Running a completed, unlocked month again recomputes from all its lines;
    no line is paid twice; a carried remainder is not raised twice.
11. **Orphan.** Given a line whose employee was removed after staging, the run completes,
    the line stays Staged, the summary lists it, one `offcycle_skipped` audit row exists,
    the reminder (XP-5) counts it, and the month cannot be locked until it is cancelled (S4).
12. **Edit during calculation (F-2).** Given a run computing November, when a line's
    amount changes before the write tx, then the run fails with the plain copy, no
    payslip is replaced, and the line stays Staged.
13. **Employee visibility.** Before lock the employee sees no November payslip or line;
    after lock the app shows each line with its label.
14. **Exact money.** Every figure has two decimals; sums of payslip lines equal the
    totals to the paisa.

## Deferred work owned

None in the ledger. Adds: "Prior-FY TDS recomputation" stays an addendum trigger.

## Open questions

Q1, Q2, Q3 and Q5 answered 2026-12-03 (D1, D3, D5). One plan-time detail for the
owner: the order non-statutory deductions take when pay runs short (item 5).

## Test intent (after owner confirms)

Fixture months for AC 1–12 on the real-DB journey (23-9 idiom); PF ceiling exactly met
and exceeded by ₹0.01; deductions exactly equal to gross (net ₹0.00, nothing carried)
and gross + ₹0.01 (₹0.01 carried); re-run after partial absorption;
FY boundary (March → April) for the TDS read; canonical-fixture money rows unchanged
for lines without extras.

## Risks

- `monthsEmployedInFy` and `FY_START/FY_END` are hardcoded to FY 2026-27 (owned by
  26-1). From 2027-04 TDS is wrong for everyone, extras included — build 26-1 first.
- Removing the cap (D1) changes existing payslip numbers for every month that breached
  it; pre-launch, so allowed, but the canonical fixture must be re-adjudicated and the
  shipped cap tests rewritten to the new requirement (say so explicitly).
- With no cap, a large recovery can take an Employee's whole month's pay. That is the
  owner's decision; the entry-time acknowledgment (FR-4) is the guard.
