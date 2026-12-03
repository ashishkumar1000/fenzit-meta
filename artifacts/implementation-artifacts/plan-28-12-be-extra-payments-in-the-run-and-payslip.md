---
title: '28-12 — Extra payments in the salary run and payslip (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev (plan review 2026-12-04, no blockers; patches folded in)'
category: 'BE'
repo: 'fenzit-be (one migration, then code)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md (story table, row 28-12)'
context:
  - 'specs/XP-6-apply-extra-payments-to-the-payslip.md (BE slice): "What this story changes" items 1-6, AC 1-14, Risks'
  - 'plan-28-3-be-run-the-salary-month.md: the engine without the cut-off (built)'
  - 'plan-28-7 D4 and plan-28-9 D2 / D7 (writers take the month advisory key and refuse while a run is queued or running), plan-28-8 (recoveries above gross are refused at entry), plan-28-11 (a Staged line blocks the lock)'
  - 'src/payroll/payroll-run-engine.service.ts (write tx ~:213-400, off-cycle read ~:690-715, member loop ~:1040-1270), offcycle-math.ts, run-math.ts, payroll-payslips.service.ts, reports/registry/payslip.template.ts and payslip.data.ts'
  - 'Supabase project pnlvreaijzslfymlnoti (Fenzit-Be), SELECT-only for checks. Fenzit-dev is stale and is NOT touched.'
---

# Plan — 28-12 Extra payments in the salary run and payslip

Status: drafted 2026-12-03 and **reviewed 2026-12-04** (fresh-context adversarial review: no blockers, 2 majors, 10 minors; patches folded in, see Plan review). Build only after 28-8, 28-10 and 28-11 are built (it relies on recoveries being capped at entry, on the post-28-7/28-10 file layout, and on a Staged line blocking the lock), and only after the owner's go. The migration needs the owner's consent before it is applied live.
Size: L (the money engine changes; one migration; two new pure modules; the payslip view and PDF).

## What this story does

Everything here changes what the salary run computes and what the payslip says. All of it is backend; the web (28-15) and app (28-17) only show what this produces.

- **The 50% cap is gone, for every deduction.** `capClamp` and the leaver's `finalRunCap` are replaced by one **net-floor** rule: PF, then TDS, then the salary deduction heads, then older recovery-ledger rows (oldest month first), then this month's extra-payment recoveries (creation order). Each deducts in full until net pay reaches ₹0.00. Nothing is scaled down.
- **What cannot be deducted is carried once** through the existing `payroll_recovery_lines` ledger and collected by a later run. A leaver's final run carries nothing; it reports the uncollected part in the run summary.
- **TDS keeps the extra all year.** The TDS estimate now includes the Applied extra payments of earlier months of the same financial year, as well as this month's.
- **Payslip names are the admin's own words.** The earning row reads exactly the label ("Arrear for October"), with no "Off-cycle:" prefix. Each recovery's deduction source carries its line id (`offcycle-recovery:<lineId>:<label>`), so two recoveries with the same label never collide; the PDF drops the id.
- **The payslip says what was recovered and what is carried.** A new `extras_note` snapshot column holds `{ recoveredThisMonth, carriedToNextRun }`, returned on the payslip view and printed under Deductions in the PDF.
- **The run no longer pays over an edit.** If an extra payment was edited or cancelled while payroll was calculating, the run fails with plain copy and no payslip is replaced.
- **Skipped lines are audited.** One `payroll.offcycle_skipped` audit row per orphaned line, one `payroll.recovery_carried` row per Employee whose run carried money.
- **The line list shows what was really recovered.** An Applied recovery line carries `recoveredAmount` (what the payslip actually deducted).

Release order: BE 28-7 -> 28-8 -> 28-9 -> 28-10 -> 28-11 -> **28-12** -> web 28-13 + 28-15 -> app 28-17. **Deploy order inside this story: migration, then code.** Behaviour change to tell the owner: payslip numbers change for any Employee whose deductions were above 50% of pay (they are now deducted in full), and an unlocked month must be run again after deploy to pick up the new names.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. Touch nothing else, including every file under `artifacts/`.
2. Bun only (`bun run ...`). Never npm, yarn or pnpm. Never commit `bun.lock`.
3. **Do not write new tests.** House rule: build, the owner confirms it works, then tests. The only spec edits allowed are listed in Verification 2 (deleting the blocks that assert the removed 50% rule is a changed requirement, not new test writing).
4. Do not commit or push. Do not edit `sprint-status.yaml`. Do not apply the migration to the live database; the orchestrator does that with the owner's consent. The owner commits after `/bmad-code-review`.
5. Ponytail style: the smallest change that does exactly what is listed. New logic goes in the two new files (`net-floor.ts`, `offcycle-run.ts`); the engine is already 1,346 lines, so edit it only where listed.
6. Every file you add stays under about 300 lines. `payroll-run-engine.service.ts` and `payslip.template.ts` are already over; they must not grow by more than the listed edits (report `wc -l` before and after).
7. Library APIs: use only what the repo already uses (`pg` `PoolClient.query`, the Supabase admin client, `writeAuditRow`). If anything new is needed, look it up in Context7 first and say so.
8. User-facing copy says "Employee", never "Technician". Internal ids (`technician`, `technicianApp`) stay.
9. All money is exact: two decimals, `roundMoney` / `moneyText` from `formula.ts`, rounding **once per emitted figure**. No bare floating-point sums in a returned value.
10. If a Find text, line anchor or named symbol is not where this plan says, **stop and report**. Do not improvise. Line numbers are approximate ("around").

## Ledger scan (house rule)

`deferred-work.md` was scanned on 2026-12-03 for 28-12, XP-6, `capClamp`, `finalRunCap`, "50%", recovery ledger, TDS, `priorFyTds`, `FY_START`, orphan, payslip and `extras_note`.

| Ledger item | Decision |
|---|---|
| Line ~1797 (Epic 28 block): `test/payroll-journey.e2e-spec.ts` pins the old contract. **Owner: 28-18.** | Not fixed here. This story adds more reasons it breaks (variant D at `:3741-3812` asserts the 50% clamp; `:5108` an acknowledged clawback "past the 50% cap"; the "Off-cycle:" earning name). The orchestrator adds one line to the 28-18 entry (Done when). The unit specs that assert the removed rule are deleted here (D11). |
| XP-6 "Deferred work owned": none. Risk: `FY_START` / `FY_END` / `monthsEmployedInFy` are hardcoded to FY 2026-27 (story 26-1). | Not fixed here. The new prior-FY read reuses `FY_START` as the engine does today, so it has the same limit; from 2027-04 TDS is wrong for everyone until 26-1 is built. Said in the release note. |
| No other entry names 28-12. | None owned here. |

## Decisions (with reasons)

| # | Decision | Reason |
|---|---|---|
| D1 | **One pure function `netFloor` in a new `net-floor.ts` replaces `capClamp` and `finalRunCap` completely.** Both are deleted (with `CapResult`, `FinalRunCapInput`, `FinalRunCapResult`). Signature in Group F. | XP-6 item 5: the net-floor rule applies to every run, not only extras. A single function means the leaver and the normal run can only differ by whether the shortfall is raised. |
| D2 | **Order and arithmetic.** `remaining = roundMoney(gross)`. PF takes `min(pf, remaining)`; then TDS takes `min(tds, remaining)`; then each salary head in the order the engine already lists them; then ledger rows **sorted by `month_raised` ascending in the engine before the call** (the read orders by `created_at`, and a re-run deletes and re-inserts a row with a newer `created_at`, so `created_at` is not month order); the engine only offers rows with `month_raised < month`; then this month's extra-payment recoveries in the order `offCycleFor` returns them (`created_at`, then `id`, so creation order). Each takes `min(amount, remaining)`, then `remaining = roundMoney(remaining - taken)`. Net = `remaining`. | Owner-confirmed order (XP-6 item 5, 2026-12-03). Rounding after every step keeps every total exact to the paisa (AC 14). |
| D3 | **What is carried: the unabsorbed part of heads and of extra-payment recoveries, summed per Employee into one `payroll_recovery_lines` row (the shipped `excessLines` path).** The unabsorbed part of a **ledger** row is NOT re-raised: the row keeps its own `outstanding_amount` (it is reduced only by what was absorbed, the shipped by-id reconciliation). Unabsorbed TDS is never carried (next month's spread picks it up because `priorFyTds` is lower). Unabsorbed PF is dropped. | XP-6 item 5 ("whatever is left raises one row") and D1 ("the ledger is the only carry"). The shipped `capClamp` also put ledger lines into its excess while reducing those rows by the absorbed part only, so a clamped ledger row was counted twice (once in its own `outstanding`, once in the new row). Carrying only heads and extras removes that double count. Head shortfalls are carried as today (the shipped clamp did the same). |
| D4 | **A leaver's final run** (`isFinalRun`, exit month): the same floor, but nothing is raised. The carried amount and any unabsorbed TDS go into the run summary warnings ("could not be collected on this final run, reported for final settlement"). Ledger rows keep their outstanding, and the warning also names the leaver's unabsorbed ledger balance (what the row still owes after this run), as the shipped final-run path reported it. | XP-6 item 5 and AC 7; matches the shipped "reported, never raised". The shipped rule let a leaver's TDS go past gross (liability on the slip); the new rule floors net at zero for everyone (XP-6: "net pay is never below ₹0.00"), so the over-gross TDS is reported, not recorded. |
| D5 | **PF and TDS overrides** (`run-override`) still replace the computed figure; the floor then applies to the overridden amount. | Overrides are an owner instruction about the amount, not a licence for negative net. The shipped behaviour already clamped them (variant D). |
| D6 | **Payslip names.** `offCycleEarningEntries` returns `{ name: l.label }`. `offCycleDeductionEntries` returns `source: 'offcycle-recovery:' + l.id + ':' + l.label`. The PDF `deductionLabel` strips the id: a source matching `^offcycle-recovery:[0-9a-f-]{36}:` shows the label after it; the legacy `offcycle-recovery:<label>` form (older payslips) shows the label as is, without the old "Off-cycle: " prefix. | XP-6 item 3 (F-10, FR-23). A line id is a UUID so the 36-char test cannot misread a label. Two same-label recoveries (AC 9) are two rows with two sources. |
| D7 | **`payroll_payslips.extras_note jsonb not null default '{}'`** (migration `20261204000004_payslip_extras_note.sql`). Shape `{ "recoveredThisMonth": "14200.00", "carriedToNextRun": "5800.00" }` (money text, two decimals). It is set only for an Employee who has a negative extra-payment line this month **or** a non-zero carry; otherwise `{}`. `recoveredThisMonth` = the sum actually deducted for the Employee's extra-payment recoveries; `carriedToNextRun` = the Employee's raised carry (`'0.00'` on a final run). | XP-6 item 4 (no new rows, no `carry_forward` kind). A snapshot column keeps the note true after later edits. `{}` keeps most payslips and the PDF unchanged. |
| D8 | **The run fails if extra payments changed while it calculated (XP-6 item 1, F-2).** `computeMonth` returns `lineFingerprint`: for each of the month's lines (all statuses) `id|membershipId|label|Number(amount)|tag|status`, sorted. In the write tx, **after the lock probe and before the payslips are deleted**, re-read the same rows with `tx.query` and compare. Any difference (a line added, deleted, edited, re-targeted, re-tagged, or its status changed) -> `throw new Error('Extra payments for ' + monthLabel(month) + ' changed while payroll was calculating. Run ' + monthLabel(month) + ' again.')`. The existing catch marks the run `failed` with that message; nothing else is written. | The write tx holds the month advisory key, which every line writer also takes (28-7 D4, 28-9, 28-10), so after this check nothing can change before commit. **Deviation from the spec wording** ("re-read the ids with `updated_at`"): the engine reads through PostgREST and the tx through `pg`, and the two format a timestamp differently (microsecond string vs millisecond `Date`), so comparing them would flag a change that is not one or miss one. Comparing every field the run reads is stricter where it matters and quiet where it does not (an edit that changes nothing the run uses does not fail it). It is also stricter than the spec in failing on an **added** line (safe: writers are refused during a run). It closes the read-to-write window that 28-9 D2 accepted; tell 28-9's ledger note when this is built. |
| D9 | **TDS all year (XP-6 item 2, F-3).** `computeMonth` gains ONE read: `payroll_off_cycle_lines` where `tenant_id`, `status = 'applied'`, `month >= FY_START` and `month < <run month>`; summed signed per `membership_id`. Each member's `offCycleAnnual` becomes `priorAppliedSum + tdsAnnualWithOffCycle(0, memberOffCycle)`. | Spec item 2. Earlier months' payslips already deducted tax on those lines (`priorFyTds`), so adding them to the annual keeps the FY total equal to the tax on the full income (AC 4). `month <` excludes this month and later ones: a re-run of October never counts November's Applied lines. |
| D10 | **Audit rows, after commit like `run_completed`, best effort** (`writeAuditRow`, actor = the run's initiator). (a) `payroll.offcycle_skipped`, one per orphaned line, details `{ id, membershipId, month, label, amount, reason }`, `reason` = the skip reason of that Employee this run (`missing_join_date`, `not_configured`, `empty_window`, `never_enrolled`) or `not_active_employee` when they are not in the population. (b) `payroll.recovery_carried`, one per Employee with a carry on a non-final run, details `{ membershipId, month, amount }`. | XP-6 item 6 (FR-30). The skip sites in the engine gain a local `skip(...)` closure that also records `membershipId -> reason`, so the reason is exact instead of a name match. |
| D11 | **Spec fallout.** The unit blocks that assert the removed rule are **deleted**, not edited: `run-math.spec.ts` "variant D cap clamp" and "an unbinding cap leaves the lines untouched"; `offcycle-math.spec.ts` the whole `finalRunCap` describe (`:109-214`) and the `capClamp` keyed-recovery describe (`:216-`). Also adjust the `offCycleEarningEntries` / `offCycleDeductionEntries` expectations in `offcycle-math.spec.ts` for D6, and `payslip.template.spec.ts:290-291` (it asserts `deductionLabel('offcycle-recovery:Advance clawback')` is `'Off-cycle: Advance clawback'`). The requirement changed (owner D1), not the tests being wrong about the old rule; say so in the hand-back. The net-floor cases are named under Intended tests and written after the owner confirms. | CLAUDE.md test rule: a test changes only when the requirement changed, and we say so. The journey's variant D is 28-18's. |
| D12 | **`recoveredAmount` on the line view** (`OffCycleLineView`): for an Applied **negative** line, the amount its payslip actually deducted (the matching `offcycle-recovery:<id>:` deduction line, `0` when the payslip has id-shaped recovery sources but none matches), else `null`. **A payslip with no id-shaped `offcycle-recovery:<id>:` source at all (written before this change) gives `null`, not 0.** Computed only in `list()`; create, update, repeat and cancel responses return `null`. One extra read in `list()` only when the page holds an Applied negative line. | XP-6 item 4. Reading the payslip keeps the figure honest after a floor or LOP changes it. Mutation responses cannot have an Applied line, so `null` is correct there. |
| D13 | **Verify, do not rebuild:** positive lines are flat earnings, never prorated, and join gross; `wage` lines join the PF base with the ceiling applied in `pfDeduction` (so S3 / AC 2a hold with no new code: two ticked lines of ₹2,000 over ₹3,000 headroom give PF on ₹3,000); Staged -> Applied by exact captured ids; Applied lines stay on a re-run; the employee sees only locked-month payslips (`payroll-payslips.service.ts`, FR-24). Step 0 greps each. | XP-6 "What already ships". The ceiling is applied to the sum, which equals the creation-order rule because the total is what is capped. |
| D14 | **Re-run idempotency (AC 10), with one fix.** The shipped write tx deletes this month's untouched own-raised ledger rows and re-raises, and merges into a surviving partially-absorbed row with `original += excluded, outstanding += excluded`. That double-counts: October carries 5,800, November absorbs 2,000 (outstanding 3,800), October is re-run and carries 5,800 again -> 9,600 instead of 3,800. **Fix now (Group E, E14):** on conflict `original_amount = excluded.original_amount` and `outstanding_amount = greatest(0, excluded.outstanding_amount - (payroll_recovery_lines.original_amount - payroll_recovery_lines.outstanding_amount))`, so what a later month already absorbed stays deducted and the total owed stays the recomputed carry. | Nothing to rebuild; only the source of the excess changes (D3). |
| D15 | **The run summary** keeps its shape. Its `warnings` text changes: "exceeded the 50% cap" sentences become "{Name}: ₹{x} could not be deducted this month — it will be recovered from the next salary" (carried) and the D4 final-run sentence. `recovery.raisedThisRun` is the sum of the raised carries, as now. | The old sentences name a rule that no longer exists. |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
grep -n "capClamp\|finalRunCap\|CapResult\|FinalRunCap" -r src test | grep -v "\.spec\.ts"
grep -n "offCycleEarningEntries\|offCycleDeductionEntries\|OFFCYCLE_DEDUCTION_PREFIX\|tdsAnnualWithOffCycle\|pfBaseWithOffCycle" -r src | grep -v "\.spec\.ts"
grep -n "payrollRunAdvisoryKey" src/payroll/payroll-offcycle.service.ts src/payroll/offcycle-update.service.ts src/payroll/offcycle-cancel.service.ts src/payroll/offcycle-repeat.service.ts src/payroll/payroll-run-engine.service.ts
grep -rn "toView\|async list\|interface OffCycleLineView\|OffCycleLineView" src/payroll --include='*.ts' | grep -v spec
grep -n "PAYSLIP_COLUMNS\|private async toView" src/payroll/payroll-payslips.service.ts
grep -n "SNAPSHOT_COLUMNS\|leave_balances" src/reports/registry/payslip.data.ts
grep -n "export function deductionLabel\|sectionTitle('Deductions')" src/reports/registry/payslip.template.ts
grep -n "stagedOffCycle\|consumedStagedIds\|excessLines\|skips.push\|priorTdsRes\|FY_START" src/payroll/payroll-run-engine.service.ts
grep -n "monthLabel" src/common/month-label.ts
ls supabase/migrations | tail -4
wc -l src/payroll/payroll-run-engine.service.ts src/payroll/offcycle-math.ts src/payroll/run-math.ts src/payroll/payroll-payslips.service.ts src/payroll/payroll-offcycle.service.ts src/reports/registry/payslip.template.ts src/reports/registry/payslip.data.ts
```

Read-only through the Supabase MCP on **Fenzit-Be** (`pnlvreaijzslfymlnoti`):

```sql
select column_name from information_schema.columns
 where table_schema='public' and table_name='payroll_payslips' and column_name='extras_note';
select count(*) from public.payroll_recovery_lines where outstanding_amount > 0;
```

Expected: `extras_note` absent (0 rows). Paste all output in the hand-back under "Before". Reference sizes on 2026-12-03: engine 1,346, `offcycle-math.ts` 206, `run-math.ts` 139, `payroll-payslips.service.ts` 561, `payroll-offcycle.service.ts` 599 (28-7 to 28-11 change it; report the new numbers), `payslip.template.ts` 431, `payslip.data.ts` 185.

Stop conditions: any symbol above is absent; the off-cycle add, edit, cancel, batch or group cancel does not take `payrollRunAdvisoryKey` (D8 depends on it); `extras_note` already exists; 28-8 or 28-11 are not built (no `assertRecoveryFits`, no `PAYROLL_EXTRAS_NOT_IN_RUN`).

## Edits

### Group M — migration (needs the owner's consent to apply live)

**M1.** New file `supabase/migrations/20261204000004_payslip_extras_note.sql` (one higher than 28-10's `20261204000003`; if the folder already has a later number, use the next one and say so):

```sql
-- 28-12: what a payslip recovered from extra payments and what it carries.
alter table public.payroll_payslips
  add column extras_note jsonb not null default '{}'::jsonb;

comment on column public.payroll_payslips.extras_note is
  '{recoveredThisMonth, carriedToNextRun} money text, set only when the Employee has an extra-payment recovery or a carry this month; {} otherwise (28-12).';
```

No index, no backfill (old payslips read `{}`). Dummy data, nothing to migrate.

### Group F — new file `net-floor.ts` (pure, no I/O)

**F1.** Exports `netFloor(input): NetFloorResult`.

```ts
import { moneyText, roundMoney } from './formula';
import type { DeductionLine } from './run-math';

export interface NetFloorInput {
  gross: number;               // post-LOP gross including extra-payment earnings
  pf: number;                  // pf_employee after any override
  tds: number;                 // tds after any override
  heads: DeductionLine[];      // source 'head:<name>', engine order
  ledger: DeductionLine[];     // source 'recovery:<month>' with recoveryId, oldest first
  extras: DeductionLine[];     // source 'offcycle-recovery:<id>:<label>', creation order
}

export interface NetFloorResult {
  lines: DeductionLine[];                 // payslip-ready, in D2 order
  totalDeductions: string;
  netWages: string;                       // never below 0.00
  absorbedByRow: Map<string, number>;     // recoveryId -> amount deducted
  carried: string;                        // unabsorbed heads + extras ('0.00' when none)
  extrasRecovered: string;                // what the extras recoveries actually deducted
  tdsShort: string;                       // unabsorbed TDS ('0.00' when none)
}
```

Rules (D2, D3): take in the order PF, TDS, heads, ledger, extras, each `min(amount, remaining)` with `roundMoney` after every step. The `pf_employee` and `tds` lines are **always** emitted (the snapshot columns read them), even at 0.00. A head is emitted when it took something **or** its own amount is 0 (as today). A ledger row or an extra that took nothing is **not** emitted (a 0.00 deduction row reads as nonsense); a ledger row that took nothing still gets `absorbedByRow.set(id, 0)`. `carried` = round(sum over heads and extras of `amount - taken`). Under ~90 lines.

### Group X — new file `offcycle-run.ts` (pure helpers, no engine state)

**X1.** `lineFingerprint(lines: Array<{id; membershipId; label; amount; tag; status}>): string[]` — sorted `id|membershipId|label|Number(amount)|tag|status`. Used on both sides of D8, so the format is defined once.

**X2.** `extrasNote(input: { hasExtraRecovery: boolean; recovered: string; carried: string }): { recoveredThisMonth?: string; carriedToNextRun?: string }` — returns `{}` when `!hasExtraRecovery && carried === '0.00'`, else both keys (D7).

**X3.** `priorAppliedAnnualByMembership(admin, tenantId, month, fyStart): Promise<Map<string, number>>` — the D9 read through **`pg`** (`this.pg`, one aggregate: `select membership_id, sum(amount)::text as total from public.payroll_off_cycle_lines where tenant_id = $1::uuid and status = 'applied' and month >= $2 and month < $3 group by membership_id`), so the PostgREST 1,000-row default limit cannot silently lower TDS; the function takes the pg pool instead of `admin`. On a read error: `throw new Error('the earlier extra payments could not be loaded')` (the run fails, the engine's house idiom).

**X4.** `orphanAuditEntries(orphaned: OffCycleLine[], month, reasonByMembership: Map<string,string>)` returning the D10 (a) detail objects; `carriedAuditEntries(excessLines, month)` for D10 (b).

**X5.** `changedWhileCalculatingMessage(month)` built with `monthLabel` from `../common/month-label` (the D8 sentence). Under ~110 lines for the file.

### Group O — `offcycle-math.ts`

**O1.** `offCycleEarningEntries`: `name: l.label` (drop the `Off-cycle: ` template).

**O2.** `offCycleDeductionEntries`: `source: \`${OFFCYCLE_DEDUCTION_PREFIX}${l.id}:${l.label}\``.

**O3.** Delete `FinalRunCapInput`, `FinalRunCapResult`, `finalRunCap` and the `roundMoney` / `DeductionLine` imports if they become unused. Keep `isFinalRun`, `offCycleFor`, `offCycleEarningsTotal`, `pfBaseWithOffCycle`, `tdsAnnualWithOffCycle`.

**O4.** Update the header comment and the `OFFCYCLE_DEDUCTION_PREFIX` comment: no cap, source shape includes the line id.

### Group R — `run-math.ts`

**R1.** Delete `CapResult` and `capClamp`. Keep `DeductionLine`, `tdsProjection`, `monthsEmployedInFy`, `earnings`, `earnedLine`.

**R2.** Update the `tdsProjection` comment: `offCycleAnnual` now holds the signed sum of this month's lines **and** the Applied lines of earlier months of the FY.

### Group E — `payroll-run-engine.service.ts`

**E1. Imports.** Remove `capClamp`, `CapResult`, `finalRunCap`, `FinalRunCapResult` (and the `isGoverned` helper). Add `netFloor`, and from `./offcycle-run` the X helpers.

**E2. Interfaces.** `PayslipInsert` gains `extras_note: Record<string, string>`. `MonthComputation.offCycle` gains `lineFingerprint: string[]` and `orphanedLines: OffCycleLine[]`; `MonthComputation` gains `carriedAudit: Array<{ membershipId: string; amount: string }>` and `orphanReasons: Map<string, string>`. The zero-employee early return (`population.length === 0`) returns `lineFingerprint` of all lines, `orphanedLines: stagedOffCycle`, `carriedAudit: []`, `orphanReasons: new Map()`.

**E3. Capture the fingerprint.** After the off-cycle read (around `:692-715`), `const lineFingerprint = lineFingerprint(offCycleLines)` (rename the local to avoid shadowing the import).

**E4. Prior Applied annual (D9).** After the `priorTdsByUser` block (around `:719-740`): `const priorExtrasByMembership = await priorAppliedAnnualByMembership(this.pg, tenantId, month, FY_START);`.

**E5. Skip closure (D10a).** Before the member loop, `const skipReasonByMembership = new Map<string, string>();` and a local `const skip = (member: PopulationRow, reason: string, detail: string) => { skipReasonByMembership.set(member.id, reason); skips.push({ employee: member.employee_name, reason, detail }); };`. Replace the four `skips.push({...}); continue;` sites (missing_join_date, not_configured, empty_window, never_enrolled) with `skip(member, '<reason>', '<same detail text>'); continue;`. The summary's `skips` entries keep exactly the same fields and text.

**E6. TDS call.** `offCycleAnnual: (priorExtrasByMembership.get(member.id) ?? 0) + tdsAnnualWithOffCycle(0, memberOffCycle)`.

**E7. The floor (D1-D5).** The `ledger` input is sorted by `month_raised` ascending first (D2). Replace the block from `// The leaver's final run assigns deductions...` through `capped = capClamp(deductionLines, gross);` with:

```ts
const floored = netFloor({
  gross,
  pf: Number(pfEmployee),
  tds: Number(tds),
  heads: deductionLines.filter((l) => l.source.startsWith('head:')),
  ledger: deductionLines.filter((l) => l.source.startsWith('recovery:')),
  extras: deductionLines.filter((l) => l.source.startsWith(OFFCYCLE_DEDUCTION_PREFIX)),
});
```

Keep the existing pushes into `deductionLines` as they are (PF, TDS, heads, ledger, extras) so the filters above see them. Then reconcile ledger rows by id from `floored.absorbedByRow` (replace the loop that read `capped.lines` and `finalRunOutcome`): for each ledger line with a `recoveryId`, `absorbed = floored.absorbedByRow.get(id) ?? 0`, `recoveryAbsorbed += absorbed`, push the `recoveryUpdates` entry exactly as today.

**E8. Carry and warnings (D3, D4, D15).** `const carried = floored.carried;`. When `carried !== '0.00'`: if `finalRun`, `warnings.push(\`${member.employee_name}: ₹${carried} could not be collected on this final run — reported for final settlement\`)`; else `excessLines.push({ membershipId: member.id, excess: carried })`, `carriedAudit.push({ membershipId: member.id, amount: carried })` and `warnings.push(\`${member.employee_name}: ₹${carried} could not be deducted this month — it will be recovered from the next salary\`)`. When `floored.tdsShort !== '0.00'` and `finalRun`: one more warning, "…₹{x} of TDS could not be deducted on this final run". Non-final TDS short: no warning, **except in the last FY month (`month >= FY_END`), where no later month can pick it up: warn "₹{x} of TDS could not be deducted and the financial year ends"**. On a final run the leaver's unabsorbed ledger balance is added to the carried warning (D4).

**E9. Snapshot columns.** `clampedPf` / `clampedTds` read `floored.lines`; `otherDeductions` filter is unchanged (it already matches `head:`, `recovery:` and the off-cycle prefix); `total_deductions: floored.totalDeductions`, `net_wages: floored.netWages`, `deduction_lines: floored.lines.map(...)`. `pf_employer: pfEmployee` (the pre-floor employee PF, never `clampedPf`; employer PF is statutory and must not shrink because the employee's net hit zero; `pf_employee` stays the floored line); `extras_note: extrasNote({ hasExtraRecovery: memberOffCycle.some((l) => l.amount < 0), recovered: floored.extrasRecovered, carried: finalRun ? '0.00' : carried })`.

**E10. Orphan bookkeeping.** After the member loop, return `orphanedLines: orphanedStaged`, `orphanReasons` = `skipReasonByMembership` (members not in it and not paid map to `not_active_employee` inside `orphanAuditEntries`), `carriedAudit`, and `lineFingerprint` in `offCycle`.

**E11. Write tx — the race check (D8).** Immediately after the lock probe (`locked.rows.length > 0` block, around `:244-256`) and before `delete from payroll_payslips`: re-read `select id, membership_id, label, amount, tag, status from public.payroll_off_cycle_lines where tenant_id = $1::uuid and month = $2` with `tx.query`, map to the same shape, `lineFingerprint(...)`, compare to `computed.offCycle.lineFingerprint` element by element; on any difference `throw new Error(changedWhileCalculatingMessage(month))`.

**E12. Write tx — insert.** Add `extras_note` to the column list of the `payroll_payslips` insert and `$42::jsonb` to the values, with `JSON.stringify(payslip.extras_note)` appended to the parameter array (the shipped insert has 41 placeholders `$1`..`$41` plus a literal `now()` for `updated_at`, 42 columns: put `extras_note` **before** `updated_at` in the column list, `$42::jsonb` before `now()` in the values, and append the parameter at the end of the array so the order stays aligned; recount: 43 columns, 42 placeholders plus `now()`).

**E13. After the commit (D10).** After the `payroll.run_completed` audit: loop `orphanAuditEntries(computed.offCycle.orphanedLines, month, computed.orphanReasons)` and `carriedAuditEntries(...)`, one `await writeAuditRow(admin, this.logger, 'run', { actorId: runActor, tenantId, action: 'payroll.offcycle_skipped' | 'payroll.recovery_carried', targetUser: null, details })` each. `writeAuditRow` logs and swallows its own failures, so an audit failure never fails a completed run.

**E14. The merge fix (D14).** In the write tx's `insert into public.payroll_recovery_lines ... on conflict ... do update` (around `:374-386`) replace the two `set` lines with `original_amount = excluded.original_amount, outstanding_amount = greatest(0, excluded.outstanding_amount - (public.payroll_recovery_lines.original_amount - public.payroll_recovery_lines.outstanding_amount))`; keep `updated_at = now()`.

### Group P — payslip view, snapshot and PDF

**P1.** `payroll-payslips.service.ts`: add `'extras_note'` to `PAYSLIP_COLUMNS`; `PayslipRow` gains `extras_note: { recoveredThisMonth?: string; carriedToNextRun?: string } | null`; `toView` returns `extrasNote: { recoveredThisMonth: row.extras_note?.recoveredThisMonth ?? null, carriedToNextRun: row.extras_note?.carriedToNextRun ?? null }`.

**P2.** `dto/payroll-payslip.dto.ts`: `PayslipView` gains `extrasNote: { recoveredThisMonth: string | null; carriedToNextRun: string | null }`; add the Swagger property with an example and the sentence "set only when the Employee has an extra-payment recovery or a carry this month". If the file has a Swagger class mirror of the interface, update it too.

**P3.** `reports/registry/payslip.data.ts`: `PayslipSnapshot` gains `extras_note: { recoveredThisMonth?: string; carriedToNextRun?: string } | null`; add `'extras_note'` to `SNAPSHOT_COLUMNS`.

**P4.** `reports/registry/payslip.template.ts`: `deductionLabel` per D6 (strip the id; no "Off-cycle: " prefix; legacy form still shows its label). Under the deductions table add the note paragraph when `slip.extras_note` has either key: one small muted text line built by a new tiny helper `extrasNoteSentence(note)` in a new file `payslip-extras-note.ts` (so the 431-line template grows by about 6 lines): `Recovered ₹{x} this month.` and, only when `carriedToNextRun` is above zero, ` ₹{y} will be recovered from the next salary.` Amounts use the template's `inr()`.

### Group L — the line view (written against the post-28-7 and post-28-10 layout)

28-7 moves `toView`, `LineRow` and `employeeNames` into `offcycle-rows.ts`, and 28-10 gives `toView` a required third argument (`summaries`). Locate them with Step 0's greps; do not look for `private toView` in `payroll-offcycle.service.ts`.

**L1.** `dto/payroll-offcycle.dto.ts` (and the `OffCycleLineView` interface wherever it lives): add `recoveredAmount: number | null` with the D12 Swagger text.

**L2.** `toView` (wherever it now lives) sets `recoveredAmount: null`; every caller that builds views (create, update, repeat, cancel responses) is unchanged. New helper `recoveredAmounts(admin, tenantId, rows): Promise<Map<string, number | null>>` in `offcycle-run.ts`: for the Applied **negative** rows only, one read of `payroll_payslips` (`tenant_id`, `salary_period in (those months)`, `membership_id in (those ids)`, select `membership_id, salary_period, deduction_lines`; at most one row per Employee-month and at most 200 lines per list, so the 1,000-row limit cannot bite). For each row: if the payslip has no id-shaped `offcycle-recovery:<uuid>:` source -> `null` (legacy payslip); else the sum of the sources starting `offcycle-recovery:<row.id>:` (0 when none). `list()` calls it once and sets `recoveredAmount` on the matching views. A read error: log and answer the house 500 (`Failed to load the off-cycle lines`).

### Group K — docs and copy

**K1.** Swagger on the payslip and off-cycle list endpoints: describe the new fields; the payroll run summary description no longer mentions a 50% cap. `grep -rn "50%" src` afterwards must show no payroll copy left (other modules' unrelated hits stay).

**K2.** `docs/` inside fenzit-be, if a payroll doc mentions the cap or the "Off-cycle:" name, update the sentence. Report what you found; do not search outside the repo.

## Verification (the build agent runs these and pastes the output)

1. **Build, lint, format.** `bun run build`, `bunx eslint` on the changed and new files **without `--fix`**, `bun run format:check`. All clean; paste the tails. `wc -l` every new and changed file; the new files must be under about 300 and the engine and template must have grown by no more than the listed edits.
2. **Specs.** `bun run test -- src/payroll src/reports`. Paste the summary. Allowed changes, nothing else: delete the blocks named in D11; adjust the earning-name and deduction-source expectations (D6, including `payslip.template.spec.ts:290-291`); `PayslipRow` / snapshot fixtures gain `extras_note: null` (or `{}`); the off-cycle list stand-in answers the payslip read when an Applied negative row is present. Never remove an assertion that is still true. List every changed expectation as `file:line` with its kind, and say once: "the requirement changed (owner D1, 2026-12-03), the removed tests were not wrong about the old rule".
3. **Grep checks (paste counts).** `grep -rn "capClamp\|finalRunCap\|CapResult" src` -> no output. `grep -rn "Off-cycle: " src | grep -v spec` -> no output. `grep -n "extras_note" -r src | grep -v spec` -> the engine, both payslip files, the template helper, the DTO. `grep -rn "50%" src/payroll src/reports/registry/payslip*` -> no output.
4. **Money check by script** (no new test file): from a `bun -e` one-liner or a scratch script in the session scratchpad, call `netFloor` for these and paste the outputs; every one must match: (a) gross 20,000, PF 1,800, TDS 0, one extra recovery 15,000 -> net 3,200.00, carried 0.00, recovered 15,000.00 (AC 5); (b) gross 16,000, PF 1,800, extra recovery 20,000 -> extra takes 14,200.00, net 0.00, carried 5,800.00 (AC 6); (c) heads totalling 60% of gross, no extras -> all deducted in full, none scaled (AC 6a); (d) gross 1,000, PF 1,800, TDS 500 -> PF 1,000.00, TDS 0.00, net 0.00, tdsShort 500.00, nothing else deducted; (e) deductions exactly equal to gross -> net 0.00, carried 0.00; gross + 0.01 -> carried 0.01.
5. **Module wiring.** No new provider; boot once if the env and database are present and paste the "Nest application successfully started" line, otherwise say it was skipped.
6. **Live smoke** (dummy data; token from `bun run super token`; **needs the owner's go and the migration applied first**). On a company with 28-7 to 28-11 live and a salary month that has ended:
   - a Staged +₹5,000 "Arrear for October" with the PF tick -> run -> payslip earning row reads exactly "Arrear for October"; gross +5,000; PF on the base capped at the ceiling; the line is Applied (AC 1, 8);
   - the same unticked -> PF unchanged (AC 2); a −₹2,000 recovery -> PF unchanged (AC 3);
   - two recoveries "Canteen 10 Nov" and "Canteen 15 Nov" -> two deduction rows with correct amounts in the payslip JSON and the PDF (AC 9);
   - a recovery above what the run can take (reduce the Employee's pay with leave without pay, then run) -> net 0.00, `extrasNote` shows recovered and carried, one `payroll_recovery_lines` row raised, the audit has `payroll.recovery_carried`; run the next month -> the carry is collected once (AC 6);
   - run the same month twice -> no line paid twice and the carry is not raised twice (AC 10);
   - remove an Employee after staging a line (or set an exit date before the month) -> the run completes, the line stays Staged, the summary lists it, one `payroll.offcycle_skipped` audit row exists (AC 11);
   - edit a line while a run is mid-calculation is hard to time by hand: instead confirm the fingerprint path by reading the code, and leave the race to the real-DB journey (28-18);
   - a Bonus Applied in an earlier month of the same FY -> the later month's `tds` still reflects it (AC 4);
   - the employee token sees no payslip before the lock (AC 13).
7. **Find-check.** Confirm in the hand-back that every symbol anchor above matched.

## The owner's manual check (after the build, before tests are written)

Run the backend against Fenzit-Be (or deploy it) and use Swagger at `/api/docs`, as the owner of a company with a finished salary month. Run every step on dummy data.

1. **Salary extra and PF.** Add an extra payment of ₹5,000 labelled "Arrear for October" with the PF tick box. Run the month. The Employee's payslip earning row says exactly "Arrear for October", gross is higher by ₹5,000, PF follows the ceiling. The line shows Applied.
2. **Bonus.** Add another without the tick: PF does not move.
3. **Two recoveries.** Add "Canteen 10 Nov" −₹500 and "Canteen 15 Nov" −₹700 (acknowledged). After the run both appear as separate deduction rows.
4. **A big recovery.** Add a recovery close to the Employee's pay. It is deducted in full (no 50% limit), net pay is the rest, and `extrasNote` says "recovered".
5. **Not enough pay.** Mark the Employee absent for most of the month, add a big recovery, run. Net pay is ₹0.00, PF and TDS were taken first, and the payslip says how much is carried. Run the next month: the carry is collected.
6. **Run twice.** Run the same unlocked month again. Nothing is paid twice.
7. **An Employee who left.** Stage a line, then deactivate the Employee, then run. The run completes, the line stays Staged and is listed in the run summary, and the History shows the skip.
8. **PDF.** Download the payslip PDF: the labels match the screen and the recovered / carried sentence appears under Deductions.

## Intended tests (named only; written after the owner confirms it works)

Test-writing mindset: requirement behaviour, boundaries, failure paths, races, permissions. Fix the code, never weaken an assertion.

- **Net floor, boundaries:** deductions equal to gross (net 0.00, carry 0.00); gross + ₹0.01 of deductions (carry 0.01); gross 0; PF alone above gross; PF + TDS above gross; one head above gross; heads and extras both short (carry is their sum); a ledger row only partly absorbed keeps its remainder and is **not** re-raised (the double-count the shipped clamp had); ledger rows absorbed oldest first; extras absorbed in creation order; a zero-absorbed extra or ledger row is not emitted; rounding never drifts a paisa across many lines.
- **Leaver:** the same floor, nothing raised, warnings carry the uncollected part and any TDS short.
- **Names:** two same-label recoveries make two sources; the PDF label strips the id; a legacy source without an id still labels without the "Off-cycle: " prefix; a label that looks like a UUID cannot confuse the strip.
- **Extras note:** `{}` for an Employee with no recovery and no carry; both keys with a recovery; carry only (from heads) still sets the note; a final run shows carry `0.00`; the view and the PDF read the same values.
- **TDS all year:** the FY total equals the tax on the full income (within ₹1 a month); a Bonus Applied in November still counts in December; a re-run of October ignores November's Applied lines; a line from the previous FY is ignored (FY boundary March -> April).
- **Fingerprint / race:** a line edited, cancelled, added, re-targeted, re-tagged or status-flipped between the read and the write fails the run with the plain copy and replaces no payslip; an unchanged month passes; the message names the month. True concurrency needs the real-DB journey (28-18).
- **Orphans:** an inactive Employee, a missing join date, no structure, never enrolled each stay Staged with the right audit reason; one audit row per line; an audit failure never fails the run.
- **PF headroom:** two ticked lines of ₹2,000 over ₹3,000 headroom give PF on ₹3,000 and both lines pay in full (AC 2a); PF base exactly at and ₹0.01 over the ceiling.
- **Line view:** `recoveredAmount` is the deducted part for a floored recovery, the full amount for a normal one, 0 when the floor took none, `null` for Staged, positive and mutation responses; two companies' payslips never mix.
- **Re-run after partial absorption (D14):** October carries 5,800, November absorbs 2,000, October re-runs -> outstanding 3,800, not 9,600; ledger order after a re-run is by `month_raised`; a zero-gross month carries every head and grows the ledger (confirm that is intended).
- **Employer PF:** `pf_employer` keeps the pre-floor figure when the floor cuts the employee's PF; a label that starts with a UUID, and a legacy source whose label contains `:`, label correctly; legacy payslips give `recoveredAmount` null; the March TDS-short warning.
- **Visibility:** the employee reads no payslip before the lock (FR-24); the admin sees `extrasNote`; the canonical fixture money rows are unchanged for Employees with no extras.

## Hand-back from the build agent

- Step 0 output ("Before": both `git status` outputs, symbol greps, the advisory-key writer check, `wc -l`, the two live queries).
- Each of M1, F1, X1-X5, O1-O4, R1-R2, E1-E13, P1-P4, L1-L2, K1-K2 marked "done" or "stopped: <why>".
- Verification 1-7 output, the money-check output, and every changed spec expectation (`file:line`, with the kind).
- Anything surprising, especially any caller of `capClamp` or `finalRunCap` outside `src/payroll`.

## Done when

- All edits are in and verification 1-7 is clean (step 6 only with the owner's go).
- The owner has run the manual check and confirms it works.
- Orchestrator, not the build agent: sprint-status updated; the migration applied live with the owner's consent **before** the code is deployed; a note on the 28-18 entry (`deferred-work.md` ~line 1797) that the journey must rewrite variant D (`:3741-3812`) and the clawback leg (`:5108`) for the net floor, assert the "Off-cycle: " prefix is gone, cover `extras_note`, the TDS-all-year legs, the orphan audit and the F-2 race, and re-adjudicate the canonical fixture rows that breached the cap; a handover line for 28-15 and 28-17: the payslip view now returns `extrasNote` and `deductionLines[].source` for extras recoveries is `offcycle-recovery:<lineId>:<label>` (strip the id; unknown prefixes fall back to the label text), and the line view returns `recoveredAmount`.
- Then the intended tests, `/bmad-code-review`, and a commit in fenzit-be, each only with the owner's consent.

## Release note

Backend, one migration. **Deploy order:** BE 28-7 -> 28-8 -> 28-9 -> 28-10 -> 28-11 -> **28-12 (migration first, then code)** -> web 28-13 + 28-15 -> app 28-17. The new payslip fields are additive; the older web and app keep working (they ignore `extrasNote`; the app's label fallback shows the label text for the new source shape, and 28-17 makes it tidy). **Tell the owner:** (1) the 50% limit is gone for every deduction, so any Employee whose deductions were above half their pay now has them taken in full, and the canonical fixture and the shipped tests that asserted the old rule changed because the requirement changed; (2) an unlocked month must be run again after deploy so its payslips carry the new names and note; (3) from April 2027 TDS is wrong for everyone until story 26-1 removes the hardcoded FY 2026-27, extra payments included.

## Plan review

Fresh-context adversarial review, 2026-12-04: no blockers, 2 majors, 10 minors. The reviewer verified D3 (the shipped double count is real and the new rule fixes it), D8 (`Number()` on both sides makes the PostgREST and `pg` amounts equal), money exactness, the line anchors, the four skip sites, the free migration number, and AC 1-4, 8-11, 13 as covered.

| # | Finding | Disposition |
|---|---|---|
| 1 | MAJOR: a re-run after a later month absorbed part of a carry double-counts it (the shipped merge adds both amounts). | **Fix now:** D14 / E14 change the merge. |
| 2 | MAJOR: Group L and Step 0 point at `toView` / `list` in `payroll-offcycle.service.ts`, which 28-7 and 28-10 move and reshape. | **Fix now:** Group L rewritten against the post-28-7/28-10 layout; the read is its own helper; Step 0 greps by symbol. |
| 3 | `payslip.template.spec.ts:290-291` asserts the old prefix. | **Fix now:** named in D11 and Verification 2. |
| 4 | Ledger order is `created_at`, not month. | **Fix now:** sort by `month_raised` (D2, E7). |
| 5 | `pf_employer` shrinks when the floor bites. | **Fix now:** E9 keeps the pre-floor figure. |
| 6 | PostgREST 1,000-row limit on the new reads. | **Fix now** for D9 (a `pg` aggregate); **accept with reason** for D12 (at most 200 rows per list). |
| 7 | Legacy payslips read 0 recovered. | **Fix now:** D12 gives `null`. |
| 8 | A leaver's unabsorbed ledger balance is not reported. | **Fix now:** D4 / E8. |
| 9 | D8 is stricter than the spec and closes 28-9's accepted window. | **Accept with reason**, noted in D8. |
| 10 | Label edge cases. | **Fix now:** test intent added. |
| 11 | Unabsorbed TDS in March has no later month. | **Fix now:** E8 warns when `month >= FY_END`. |
| 12 | Test-intent gaps. | **Fix now:** added. |
| 13 | E12 wording on placeholders. | **Fix now:** E12 states columns and placeholders exactly. |

## Code Review

### 2026-12-04
Code review complete: 0 decision-needed, 10 patch (all applied), 3 defer (28-18, 28-15), 5 rejected.

- [x] [Review][Patch] The PDF note rendered on EVERY payslip: `{}` is truthy, so "Recovered ₹0.00 this month from extra payments." printed for employees with no extras (and legacy rows). The guard now requires a non-zero figure, and two template cases pin presence/absence. [src/reports/registry/payslip.template.ts:366]
- [x] [Review][Patch] A head-only carry printed "Recovered ₹0.00 … from extra payments"; the sentence now omits the recovery clause and states only the carry. [src/reports/registry/payslip-extras-note.ts:12]
- [x] [Review][Patch] The run summary's `recovery.outstandingAfter` still added the full re-raised carry on a re-run, double-counting what a later month had already absorbed; the surviving partially-absorbed own-month row is now subtracted. [src/payroll/payroll-run-engine.service.ts:1400]
- [x] [Review][Patch] `recoveredAmounts` read every member id in one request on an uncapped month list; it chunks by 100 (the employeeNames rule) and answers the house 500 envelope on a read failure. [src/payroll/offcycle-run.ts:122]
- [x] [Review][Patch] A post-28-12 payslip whose only recovery absorbed ₹0 answered `null` ("legacy"), contradicting the field's own contract; a payslip carrying an extras note now answers 0. [src/payroll/offcycle-run.ts:160]
- [x] [Review][Patch] `netFloor` recomputed the net from gross instead of the `remaining` it already tracks; it now returns `remaining`, one source of truth. [src/payroll/net-floor.ts:100]
- [x] [Review][Patch] Dead `recoveryRowById` map left behind by the reconciliation rewrite; removed. [src/payroll/payroll-run-engine.service.ts:1012]
- [x] [Review][Patch] Stale comments still described the 50% cap (engine, run-math TDS, DTO sources); reworded, and `grep "50%" src/payroll` is clean. [src/payroll/run-math.ts:91]
- [x] [Review][Patch] The migration was not re-runnable (`add column` without `if not exists`); guarded. [supabase/migrations/20261204000005_payslip_extras_note.sql:2]
- [x] [Review][Patch] Tests added: the PDF note absent for `{}` and present with both figures, `extrasNoteSentence` cases, the all-unabsorbed ₹0 recovery, the list wiring for `recoveredAmount`, and ledger-before-extras ordering. [src/reports/registry/payslip.template.spec.ts:300]
- [x] [Review][Defer] The engine's run path (final-run carry, fingerprint abort, audits, TDS window, merge arithmetic) has no unit test; only the real-DB journey can prove it. **Owner: 28-18** (its rewrite is already ledgered). [test/payroll-journey.e2e-spec.ts:3741]
- [x] [Review][Defer] A carried extra is collected as a generic ledger row, so a later payslip labels it "Recovery (month)" rather than the admin's label/id. Showing the original line is a report-surface decision. **Owner: 28-15/28-17.** [src/payroll/payroll-run-engine.service.ts:420]
- [x] [Review][Defer] The payslip view always returns an `extrasNote` object with two nulls for `{}`; telling "nothing" from "pre-28-12 row" is a shape change for the web/app. **Owner: 28-15.** [src/payroll/dto/payroll-payslip.dto.ts:117]

**Rejected**

- `false` — "Also carry PF/TDS remainders": plan D3 keeps PF dropped and TDS self-correcting through the FY re-spread; carrying them would double-charge.
- `false` — "Remove the 28-8 staging ceiling too": A1, not A2 — the staging limit is this chapter's own rule and the run now also carries.
- `false` — "Treat a missing payslip as legacy": a missing row cannot be distinguished from a legacy one inside the current read; both answer null as documented.
- `false` — "A label identical to a salary component must be refused": labels are the admin's words; duplicate display rows are allowed (ids distinguish recovery sources).
- `false` — "The fingerprint should ignore additions": plan D8 deliberately fails on any change, including an added line.
