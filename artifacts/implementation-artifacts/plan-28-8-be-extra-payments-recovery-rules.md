---
title: '28-8 — Extra payments: recovery rules (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev (after 28-7 is built; D8 decided 2026-12-03: web-side warning, no new endpoint)'
category: 'BE'
repo: 'fenzit-be (code only, no migration)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md §Story 28-8'
context:
  - 'specs/XP-3-recover-money-from-an-employee.md (BE slice): AC 2, 3, 4, 8, 9, 10; D1 (no 50% limit, block recoveries above gross); FR-3, FR-4, FR-5, FR-10'
  - 'plan-28-7-be-extra-payments-table-change-and-add.md: D4 and D8 (`assertNoRunInProgress`, `offcycle-validation.ts`, `offcycle-rows.ts`), D10 (spec fallout rule). NOT BUILT YET.'
  - 'plan-28-9-be-extra-payments-edit-and-cancel.md: calls `assertRecoveryFits` with `excludeLineId` (its D4, D5). Keep the helper contract below exact.'
  - 'plan-28-4-be-only-the-owner-locks-the-salary-month.md: house format and the `PAYROLL_*` error-code block this story extends'
  - 'Supabase project pnlvreaijzslfymlnoti (Fenzit-Be). Fenzit-dev is stale and is NOT touched. This story needs no DB change; the live smoke is dummy data.'
---

# Plan — 28-8 Extra payments: recovery rules

> **DECIDED 2026-12-03 (owner: "take your best decision"): D8 = the recommended option, web-side warning, no new endpoint.** Original question: The epic row says "over-salary warning data", but spec XP-3 puts the over-salary warning in the **web**, computed from reads that already exist. Keep the web-side warning computed from `GET /payroll/structures?employee=` plus the month's lines (`GET off-cycle-lines?month&membershipId`, from 28-7)? **Recommended: yes, no new endpoint.** Or add a small BE read `GET /payroll/off-cycle-lines/month-summary?membershipId&month` returning `{monthlySalary, positiveTotal, recoveryTotal, maxRecovery}`, which would also let the web show the recovery limit before Save. **This plan is written for the recommended option.** If the owner picks the endpoint, the plan changes (new route, DTO, one more file) and needs a fresh review before building.

## What this story does

Nothing visible yet; the web ships later (28-13). After this story the API:

- **Refuses a recovery bigger than the employee's pay for that month** (422 `RECOVERY_MORE_THAN_PAY`): "The most you can recover from {Name} for {Month} is ₹{max}. Add the rest to next month." Gross is the effective salary structure's monthly total plus that month's positive extras; recoveries up to exactly gross are accepted. No 50% limit anywhere.
- **Never stores a PF "wage" tag on a recovery**: a negative amount is always stored with tag `bonus`, on create and on edit, whatever was sent.
- **Speaks plain English** when the liability confirmation is missing or the amount is zero.
- Also refuses an edit that **lowers gross** (moves, lowers or flips an earning) below the recoveries already staged for that employee and month. Cancelling a positive line is the same case and lands in 28-9 through the same helper.

Size S-M. Release order: BE 28-7 then **BE 28-8** then 28-9. All changes are tightening or copy.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. Touch nothing else (no web, no app, no meta repo, no `sprint-status.yaml`).
2. Bun only (`bun run ...`). Never npm, yarn or pnpm. Never commit `bun.lock`.
3. **Do not write new tests.** House rule: build, the owner confirms it works, then tests. The only spec edits allowed are the narrow ones in Verification step 2 (28-7 D10 rule: updating changed expectations is not new test writing). Intended tests are named at the end.
4. Do not commit or push. The owner commits after `/bmad-code-review`.
5. Ponytail style: the smallest change that does exactly what is listed. No extra refactors or renames.
6. Every file you touch stays under about 300 lines (check `wc -l` after).
7. Library APIs: Context7 first for anything not already used in this repo. Everything here uses `pg` `PoolClient.query` and `@nestjs/common` `UnprocessableEntityException`, both already used in `src/payroll`, so no lookup is expected; if you reach for anything else, look it up.
8. User-facing copy says "Employee", never "Technician". The DB role value `technician` and names such as `technicianApp` are untouched.
9. This plan is written against the **post-28-7 layout**, which does not exist yet. If a named file, symbol or line is not where the plan says, **stop and report**. Do not improvise.

## Ledger scan (house rule)

Scanned `artifacts/implementation-artifacts/deferred-work.md` (1,808 lines) on 2026-12-03 for 28-8, XP-3, recovery, "more than pay", `RECOVERY_MORE_THAN_PAY`, `formatInr`/`inr()` and Indian grouping.

| Ledger item | Decision |
|---|---|
| Nothing names 28-8, XP-3 or `RECOVERY_MORE_THAN_PAY`. The "recovery" hits (lines 145, 489, 959) are unrelated (realtime socket, an attendance race, an admin demote). | Nothing owned by this story. |
| Line 1293, RESOLVED 2026-11-18 (23-9): zero-amount and unacknowledged-negative refusal already built server-side. | Context only. This story rewrites the two sentences (D7), it does not add the rule. |
| Line 1797, Epic 28 block: `test/payroll-journey.e2e-spec.ts` still pins the old contract; owner **28-18**. | This story adds two more reasons it breaks (recoveries -30000 at ~line 5002 and -100000 at ~line 5129 now hit the 422). Handed to **28-18**, same as 28-7 did. No new ledger entry; add one line to the 28-18 owner note if the owner wants it recorded. |
| Line ~1799, mocked-e2e suite red on `main`. | Unrelated. |

Pickup for later stories: 28-9 owns the cancel and edit re-check calls; 28-10 reuses `assertRecoveryFits` for the repeat batch; 28-13 owns the web warning and tick box.

## Decisions (with reasons)

| # | Decision | Why |
|---|---|---|
| D1 | Negative amount means stored `tag = 'bonus'` on create and update, whatever was sent. On update the tag is computed from the **resulting** amount: `amount < 0 ? 'bonus' : (dto.tag ?? existing tag)`. So editing a recovery up to an earning keeps `bonus`, and a line edited to negative loses an old `wage`. DTO descriptions say so. | XP-3 AC 4. A stored recovery has one meaning for every reader. PF is already unaffected today (`pfBaseWithOffCycle` adds only `amount > 0 && tag === 'wage'`, `offcycle-math.ts:73-81`), so this fixes the stored meaning only. |
| D2 | **New 422 `RECOVERY_MORE_THAN_PAY`** (new enum member). On create and on update of any line whose result is negative, inside the existing advisory-keyed tx: `gross = structure monthly total effective for the month + sum of positive lines`; refuse when `all recoveries > gross`. Copy: "The most you can recover from {Name} for {Month} is ₹{max}. Add the rest to next month." `max = max(0, gross - other recoveries)`, two decimals, Indian grouping (`2,00,000.00`). Exactly gross is accepted. **Integer paise (review #1):** the structure total is the sum of `roundMoney(value)` per structure line (what the run's gross does at full pay: `payroll-run-engine.service.ts:1046-1050`, rounding at `formula.ts:265`); every sum, comparison and `max` is in **integer paise**, never JS floats; the line sums are done in SQL on `numeric`. **Only when needed (review #2):** the check runs only when the resulting (employee, month) set contains a negative line, so a positive-only add never reads the structure and never fails on a broken structure. **Unchanged edit (review #4):** an update whose employee, month and amount are all unchanged skips the check (reason-only edit of a recovery), in the same spirit as XP-3 AC 3. | XP-3 D1. A money limit must hold for every caller, so the server decides. |
| D3 | The check also runs when a change **lowers gross**. An update re-checks the **source** (employee, month) only when the line was **positive**, its contribution to the source falls (moved away, lowered, or flipped negative), the source month is **unlocked**, the source employee is still an active employee, and the source set still holds a negative. A negative line leaving a source only lowers its recoveries; a locked or now-inactive source (the orphan and wrong-employee remedies) is never blocked (review #4). Cancel (DELETE) of a positive line is the same case and lands in **28-9** through the same helper (`excludeLineId`), with its own removal-case copy defined there. **Helper contract (review #5), shared with 28-9 and 28-10:** `assertRecoveryFits(tx, tenantId, membershipId, month, { excludeLineId?: string, add?: { amount: number }[] })` returns `{ grossPaise, otherRecoveriesPaise, maxPaise }` and throws the 422. Exclusion is by line id (no double counting); `add` carries the new or replacement amounts (rupees, as the DTO carries them; two decimals), and 28-10's batch passes all its months' pending lines. `update` reads `amount` and `tag` in its **fresh, locked** in-tx select and validates those, not the pre-tx copy (a stale `line.amount` under a concurrent amount-only PATCH, review #7). | XP-3: "Removing or lowering an earning that would push existing recoveries over the gross is refused the same way." |
| D4 | Lines counted for an (employee, month): **all** lines, `staged` and `applied`, because the payslip gross of the run already contains applied ones and a re-run reproduces them. No 50% limit anywhere. | Conservative and simple; one query. |
| D5 | Serialisation: the month's advisory key is already held by create and update (per tenant-month, coarser than the per-employee-month lock XP-3 asks for), and the check runs under it, so two parallel saves cannot both pass. No new lock. It does **not** cover a salary-structure save, a run enqueue or the lock service (none take the key); a structure revised after the check can leave a recovery above the new gross. Accepted (XP-9 agrees: a later structure change is not re-checked; the run's net floor in 28-12 is the safety net). Every multi-month path (28-9 edit, 28-10 batch) must take keys in **sorted order** (review #6). | Reuses the existing mechanism (XP-3 "under a per Employee-month lock"). |
| D6 | New helper `offcycle-gross.ts`: `monthlyStructureTotal(tx, tenantId, membershipId, month)` reads the effective structure through **`tx.query`** (one consistent unit under the advisory key, not a second supabase-js connection), picks the revision with the existing `resolveEffective` / `monthFirstDay` from `effective-dating.ts` (no second copy of the rule), runs `evaluateStructure` with the stored `componentId` as `name` (no component-library read; `name` only feeds error text), and returns the sum of `roundMoney(value)` per line, in paise. If no structure is effective or it does not evaluate while a negative line is in play, the save is refused 422 "{Name}'s salary for {Month} could not be worked out. Fix their salary setup first." (never skip the block silently; review #12). Proration for unpaid leave is **not** applied: the spec says "monthly total", and a later run can only reduce gross by LOP, which the run's net floor (28-12) handles. | Single owner of "what does this employee earn"; a second evaluator would drift (XP-3 F-15). |
| D7 | Copy rewrite on the touched paths (XP-3 F-9): missing acknowledgment becomes "To recover money, confirm that the company takes responsibility for this deduction."; zero becomes "An extra payment cannot be ₹0. Use a positive amount to pay, or a negative amount to recover." Other copy stays as 28-7 left it. | Plain English; the web shows BE copy verbatim. |
| D8 | **Over-salary warning (FR-10, XP-3 D4): no BE endpoint.** XP-3 puts the warning in the web, computed from the shipped `GET /payroll/structures?employee=` read plus the month's lines (`GET off-cycle-lines?month&membershipId`, 28-7). Both reads exist after 28-7. **OPEN OWNER QUESTION** (top of this plan). Whichever way the owner answers, T6 corrects the epic §28-8 wording. | Spec and epic disagree; the spec's version needs no new surface (review #10 agrees). |
| D9 | New 422 `RECOVERY_MORE_THAN_PAY`, built as `new UnprocessableEntityException({ error_code: ErrorCode.RECOVERY_MORE_THAN_PAY, message })` because `validationError()` always sets `VALIDATION_ERROR` (review #11). Different from the 28-7 pending question about the not-salary-month code: this is a brand-new code, so there is no legacy mapping to clash with. | Matches the spec (422). |
| D10 | **Helper return when no check is needed:** `assertRecoveryFits` returns `null` when the resulting set holds no negative line (D2 "only when needed"); otherwise the object in D3. It never throws in the null case and never reads the structure. 28-9 and 28-10 ignore the return value or test it for `null`. | One contract that keeps D2 honest. The object shape for the checked case is exactly the agreed one. |
| D11 | `formatInr` move (review #9): there is no Indian-grouping helper in `src/common`; the only one is the private `inr()` at `src/reports/registry/payslip.template.ts:69-74` (`toLocaleString('en-IN', 2 decimals)`). Move it to `src/common/format-inr.ts` as `formatInr(rupees: number)` (body unchanged, the template's eight call sites keep passing rupees) and add `formatInrPaise(paise: number)` that formats from the integer (whole rupees and the two paise digits separately, no float division). The template imports `formatInr`; there is no second copy. | The template's call sites all pass rupee floats; changing them to paise would touch eight lines for nothing. The paise variant is what the new message uses. |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
ls src/payroll | grep -E "offcycle-(validation|rows|gross)"
grep -rn "assertNoRunInProgress" src | head -5
grep -n "RECOVERY_MORE_THAN_PAY" src/common/enums/error-code.enum.ts
grep -n "PAYROLL_DIVISOR_CHANGED\|PAYROLL_OWNER_ONLY" src/common/enums/error-code.enum.ts
grep -n "export function \(resolveEffective\|monthFirstDay\)" src/payroll/effective-dating.ts
grep -n "export function \(evaluateStructure\|roundMoney\)" src/payroll/formula.ts
grep -n "export function monthLabel" src/common/month-label.ts
grep -n "function inr" src/reports/registry/payslip.template.ts
ls src/common | grep -i "format-inr"
wc -l src/payroll/offcycle-validation.ts src/payroll/offcycle-rows.ts src/payroll/payroll-offcycle.service.ts src/common/enums/error-code.enum.ts src/reports/registry/payslip.template.ts src/payroll/dto/payroll-offcycle.dto.ts
```

Paste all outputs in the hand-back under "Before". Expected on 2026-12-03 (for the current-code lines): `error-code.enum.ts` has the `PAYROLL_*` block ending with `PAYROLL_DIVISOR_CHANGED`, `resolveEffective` at `effective-dating.ts:36`, `monthFirstDay` at `:24`, `evaluateStructure` at `formula.ts:150`, `roundMoney` at `:265`, `inr` at `payslip.template.ts:69`, `payroll-offcycle.service.ts` 599 lines (before 28-7), `payroll-offcycle.dto.ts` 139 lines.

**Stop conditions (stop and report, do not edit):**

- 28-7 is not built: any of `offcycle-validation.ts`, `offcycle-rows.ts` missing, or no `assertNoRunInProgress` definition in `src/payroll`.
- `RECOVERY_MORE_THAN_PAY` or `src/common/format-inr.ts` or `offcycle-gross.ts` already exists.
- `offcycle-validation.ts` is over about 230 lines after 28-7 (adding ~70 would pass the 300 rule). The owner decides where `assertRecoveryFits` lives.
- In `payroll-offcycle.service.ts` after 28-7, any of these is not present: the create transaction (advisory key, month-unlocked check, `assertNoRunInProgress`, insert into `payroll_off_cycle_lines`), the update transaction (advisory keys in sorted order, the `for update` select of `status, month, membership_id`, the update statement with `membership_id, month, label, amount, tag, acknowledged`), the create audit `details.tag`. Re-find them by symbol; line numbers move.
- Today's `assertAmount` (moved by 28-7 into `offcycle-validation.ts`) no longer contains the two sentences named in edit V3, or 28-7 already changed them.

## Edits

Current-code line numbers (verified 2026-12-03, pre-28-7) are given only to help find things; 28-7 moves them. Find by symbol.

### Group E — error code (`src/common/enums/error-code.enum.ts`)

**E1.** After the `PAYROLL_DIVISOR_CHANGED = 'PAYROLL_DIVISOR_CHANGED',` line (currently `:189`, the last member of the `PAYROLL_*` block, before `// Leave accrual (23-13)`), add:

```ts
  /** A recovery (negative extra payment) is bigger than the employee's pay
   *  for the month (422, story 28-8): the structure's monthly total plus
   *  the month's earnings. The message carries the most that can be
   *  recovered. Unlike the rest of this block it is a valid-shape business
   *  refusal, not a 409 state conflict. */
  RECOVERY_MORE_THAN_PAY = 'RECOVERY_MORE_THAN_PAY',
```

### Group I — Indian grouping (`src/common`, `src/reports/registry/payslip.template.ts`)

**I1.** Create `src/common/format-inr.ts`:

```ts
/** Indian digit grouping with two decimals: 200000 becomes "2,00,000.00".
 *  Moved from the payslip template (story 28-8) so one copy serves the PDF
 *  and the API's plain-English messages. */
export function formatInr(rupees: number): string {
  return rupees.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** The same from an integer number of paise: no float division, so no
 *  artefacts (3500000 becomes "35,000.00"). */
export function formatInrPaise(paise: number): string {
  const whole = Math.trunc(paise / 100);
  const fraction = String(Math.abs(paise % 100)).padStart(2, '0');
  return `${whole.toLocaleString('en-IN')}.${fraction}`;
}
```

**I2.** `src/reports/registry/payslip.template.ts`: delete the private function (the doc comment `/** ₹ with Indian digit grouping — the slip's every money cell. */` and the function `inr` below it, currently `:68-74`), add `import { formatInr } from '../../common/format-inr';` with the other imports, and rename the eight `inr(` calls (currently `:190, :191, :192, :195, :197, :203, :313, :387`, verify with `grep -n "inr(" ...`) to `formatInr(`. No behaviour change.

### Group G — gross helper (new file `src/payroll/offcycle-gross.ts`, about 60 lines)

**G1.** Create with this shape:

```ts
import type { PoolClient } from 'pg';
import { resolveEffective } from './effective-dating';
import { evaluateStructure, roundMoney } from './formula';
import type { StoredLine } from './salary-structures.service';

/** The effective salary structure's monthly total for a month, in integer
 *  paise: the sum of roundMoney(value) per line, which is what the run's gross
 *  is at full pay. No unpaid-leave proration (28-8 D6). `null` when no
 *  structure is effective for the month or it does not evaluate: the caller
 *  refuses, it never skips the check. */
export async function monthlyStructureTotal(
  tx: Pick<PoolClient, 'query'>,
  tenantId: string,
  membershipId: string,
  month: string,
): Promise<number | null> {
  const res = await tx.query<{ effective_from: string; lines: StoredLine[] }>(
    `select effective_from::text as effective_from, lines
       from public.salary_structures
      where tenant_id = $1::uuid and membership_id = $2::uuid`,
    [tenantId, membershipId],
  );
  const row = resolveEffective(
    res.rows.map((r) => ({ effectiveFrom: r.effective_from, lines: r.lines })),
    month,
  );
  if (!row) return null;
  const evaluation = evaluateStructure(
    row.lines.map((l) => ({
      componentId: l.componentId,
      name: l.componentId,
      amount: l.amount !== undefined ? Number(l.amount) : undefined,
      formula: l.formula,
    })),
  );
  if (!evaluation.ok) return null;
  let paise = 0;
  for (const value of evaluation.values.values()) {
    paise += Math.round(roundMoney(value) * 100);
  }
  return paise;
}
```

`resolveEffective` takes the latest `effective_from <= monthFirstDay(month)` (`effective-dating.ts:36`), which is the engine's rule (`payroll-run-engine.service.ts:602-611`); do not re-implement it. If `StoredLine` is not exported from `salary-structures.service.ts`, stop and report (it is today, `:49`).

### Group V — rules (`src/payroll/offcycle-validation.ts`, created by 28-7)

**V1. Forced tag.** Add:

```ts
/** The tag actually stored (28-8 D1): a recovery is always 'bonus'; an
 *  earning keeps the requested tag, defaulting to 'bonus'. */
export function storedTag(
  amount: number,
  requested: 'wage' | 'bonus' | undefined,
): 'wage' | 'bonus' {
  return amount < 0 ? 'bonus' : (requested ?? 'bonus');
}
```

**V2. `assertRecoveryFits`.** Add, with exactly this signature and return, shared with 28-9 and 28-10:

```ts
export interface RecoveryFit {
  grossPaise: number;
  otherRecoveriesPaise: number;
  maxPaise: number;
}

export async function assertRecoveryFits(
  tx: PoolClient,
  tenantId: string,
  membershipId: string,
  month: string,
  opts: { excludeLineId?: string; add?: { amount: number }[] } = {},
): Promise<RecoveryFit | null>
```

Behaviour, in order:

1. One SQL under the caller's advisory key, tenant-scoped, exact on `numeric`:
   ```sql
   select
     coalesce(sum(case when amount > 0 then (amount * 100)::bigint end), 0)::text as positive_paise,
     coalesce(sum(case when amount < 0 then (-amount * 100)::bigint end), 0)::text as recovery_paise,
     count(*) filter (where amount < 0)::int as recovery_count
   from public.payroll_off_cycle_lines
   where tenant_id = $1::uuid and membership_id = $2::uuid and month = $3
     and ($4::uuid is null or id <> $4::uuid)
   ```
   with `[tenantId, membershipId, month, opts.excludeLineId ?? null]`. All statuses count (D4). Parse the text sums with `Number`.
2. Fold `opts.add` in paise (`Math.round(amount * 100)`): positives add to the positive side, negatives (as positive paise) to a separate `addedRecoveryPaise`.
3. **Only when needed (D2, D10):** if `recovery_count === 0` and nothing in `add` is negative, return `null` before reading the structure.
4. `const total = await monthlyStructureTotal(tx, tenantId, membershipId, month)`. If `null`, throw `validationError("{Name}'s salary for {Month} could not be worked out. Fix their salary setup first.")` (code `VALIDATION_ERROR`, D6).
5. `grossPaise = total + positive_paise + addedPositivePaise`; `otherRecoveriesPaise = recovery_paise` (existing, excluding the excluded line and **not** counting `add`); `maxPaise = Math.max(0, grossPaise - otherRecoveriesPaise)`.
6. If `addedRecoveryPaise > maxPaise`, or `otherRecoveriesPaise + addedRecoveryPaise` is not a safe integer (a 1e15 recovery, still below the `numeric(18,2)` ceiling, is simply "more than pay"), throw:
   ```ts
   throw new UnprocessableEntityException({
     error_code: ErrorCode.RECOVERY_MORE_THAN_PAY,
     message: `The most you can recover from ${name} for ${monthLabel(month)} is ₹${formatInrPaise(maxPaise)}. Add the rest to next month.`,
   });
   ```
   Case with `add` empty and recoveries already above gross (28-9 cancel of a positive line): `addedRecoveryPaise` is 0, so test `otherRecoveriesPaise > grossPaise` too: refuse when `otherRecoveriesPaise + addedRecoveryPaise > grossPaise`. Exactly gross passes.
7. Otherwise return `{ grossPaise, otherRecoveriesPaise, maxPaise }`.

`{Name}`: read lazily, only on the two refusal paths, with `select u.name from public.memberships m join public.users u on u.id = m.user_id where m.id = $1::uuid and m.tenant_id = $2::uuid`, falling back to `the employee`. Month text is `monthLabel(month)` from `src/common/month-label.ts` ("November 2026"). Imports: `UnprocessableEntityException` from `@nestjs/common`, `ErrorCode`, `monthLabel`, `formatInrPaise`, `validationError` from `./payroll.helpers`, `monthlyStructureTotal` from `./offcycle-gross`.

28-9's cancel copy ("Cancelling this would leave {Name}'s recoveries bigger than their pay for {Month}. Cancel or reduce a recovery first.") is built in 28-9: it catches the `RECOVERY_MORE_THAN_PAY` this helper throws and rethrows with its own message, or checks the returned `maxPaise` itself. This story adds no second error type and no option for alternative copy; if 28-9 needs one, it is a separate agreed change to this contract.

**V3. Copy (D7).** In `assertAmount` (moved by 28-7 from `payroll-offcycle.service.ts:419`), replace the two sentences:

- zero: `'an off-cycle amount cannot be zero — use a positive earning or a negative recovery'` becomes `'An extra payment cannot be ₹0. Use a positive amount to pay, or a negative amount to recover.'`
- unacknowledged negative: `'a negative (recovery) line needs the employer-liability acknowledgment — confirm you accept the liability before saving it'` becomes `'To recover money, confirm that the company takes responsibility for this deduction.'`

Leave the finite-number message (`'amount must be a real number'`) and the label message as they are. If 28-7 already reworded either sentence, stop and report.

### Group C — create wiring (`src/payroll/payroll-offcycle.service.ts`)

**C1.** In the create transaction, immediately after the run-in-progress check (28-7's `assertNoRunInProgress(tx, tenantId, dto.month)`) and before the insert, add:

```ts
await assertRecoveryFits(tx, tenantId, dto.membershipId, dto.month, {
  add: [{ amount: dto.amount }],
});
```

(No `excludeLineId` on create. A positive add never triggers the structure read, D10.)

**C2.** In the insert parameters replace `dto.tag ?? 'bonus'` (currently `:100`) with `storedTag(dto.amount, dto.tag)`. `acknowledged` stays `dto.amount < 0` (`:101`).

**C3.** In the post-commit create audit, replace `tag: dto.tag ?? 'bonus'` (currently `:135`) with `tag: storedTag(dto.amount, dto.tag)` (review #8). The audit must say what was stored. The update audit already logs `updated.tag` (the returned row), so it needs no change.

### Group U — update wiring (`src/payroll/payroll-offcycle.service.ts`, `update`)

**U1.** Widen the in-tx locked select (currently `select status, month, membership_id from public.payroll_off_cycle_lines where id = $1::uuid and tenant_id = $2::uuid for update`, near `:244`) to also return `amount::text as amount` and `tag`, and add both to its row type. Name the fresh values `freshAmount = Number(freshRow.amount)` and `freshTag = freshRow.tag`.

**U2.** After the existing fresh-row checks (status staged, not re-targeted by someone else, month unlocked, 28-7's run-in-progress check), compute from the **fresh** row, not the pre-tx `line`:

```ts
const resultAmount = dto.amount ?? freshAmount;
const sameSlot =
  membershipId === freshRow.membership_id && month === freshRow.month;
```

Use `resultAmount` for the stored amount (`resultAmount.toFixed(2)`, currently `amount.toFixed(2)` at `:288`), `resultAmount < 0` for `acknowledged` (currently `:290`), and `storedTag(resultAmount, dto.tag ?? (freshTag as 'wage' | 'bonus'))` for the tag (currently `dto.tag ?? line.tag` at `:289`). This removes the stale-copy overwrite under a concurrent amount-only PATCH (review #7). The pre-tx `assertAmount(amount, acknowledged)` (`:222`) is unchanged: the acknowledgment ask stays driven by the request.

**U3. Target check (D2, D3, review #4).** Skip the whole check when `sameSlot && resultAmount === freshAmount`. Otherwise, when `resultAmount < 0`, or `sameSlot && freshAmount > 0 && resultAmount < freshAmount`, call:

```ts
await assertRecoveryFits(tx, tenantId, membershipId, month, {
  excludeLineId: id,
  add: [{ amount: resultAmount }],
});
```

(The second condition is a positive line lowered under existing recoveries; the helper returns `null` when the set holds no negative.)

**U4. Source check (D3).** When `!sameSlot && freshAmount > 0` (a positive line leaves its source), the source month `freshRow.month` is not in `payroll_month_locks` for the tenant, and the source employee is still an active employee (`memberships` row with `id = freshRow.membership_id`, `tenant_id`, `role = 'employee'`, `status = 'active'`, the same filter `validateTarget` uses), call:

```ts
await assertRecoveryFits(tx, tenantId, freshRow.membership_id, freshRow.month, {
  excludeLineId: id,
});
```

Do not call it for a negative line leaving a source (it only lowers recoveries), for a locked source, or for an inactive source employee. The source month's advisory key is already held (update takes both months' keys in sorted order); add nothing to the key logic.

### Group D — DTO and Swagger text (`src/payroll/dto/payroll-offcycle.dto.ts`)

**D1.** On both `tag` properties (create `:47-50`, update `:92-95`) add a `description`: `'Treatment of an earning: wage = salary owed from an earlier month (PF applies), bonus = no PF. Ignored on a negative amount: a recovery is always stored as bonus.'`

**D2.** Extend the `amount` description on create (currently `:36-40`, "Positive = earning ...; negative = recovery ...") with: `A recovery cannot be more than the employee's pay for the month (structure total plus the month's earnings, staged and applied lines both counted); the refusal says the most that can be recovered.` Do the same on the update `amount` property (`:84`, which has no description yet; add one with the same sentence).

**D3.** In `src/payroll/payroll-offcycle.controller.ts`, add `@ApiResponse({ status: 422, ... })` text for the two new refusals on the create and update routes (`RECOVERY_MORE_THAN_PAY`, and "salary could not be worked out"); if a 422 response decorator is already present, extend its description instead of adding a second. Read the file first; if the decorators differ from this description, stop and report.

### Group T — docs (T6)

**T6.** The build agent edits no document. The orchestrator, after the owner's answer on D8, corrects the epic §28-8 row wording "over-salary warning data" (epics.md line 42) to "the over-salary warning is computed in the web from existing reads (XP-3 D4)", or, if the owner chose the endpoint, rewrites the row and this plan. Sprint-status note is the owner's.

## Verification (the build agent runs these and pastes the output)

1. **Typecheck, lint, format.** `bun run build`, `bun run lint`. Both clean. Paste the tails. `wc -l` of every file touched: all under about 300 (the service is expected to stay under the 28-7 landing of about 440; that overshoot is owned by 28-9, which moves `update` and `remove` out).
2. **Specs.** `bun run test -- src/payroll src/reports src/common`. Expected fallout, all in `src/payroll/payroll-offcycle.service.spec.ts` (and 28-7's new spec files if they exist):
   - The tx mock throws on any SQL it does not know (currently `:133`, `unexpected SQL in the off-cycle tx`), so the new line-sum query and the structure read break every create and update test until the mock gains handlers for them. Add the narrowest handlers: the line-sum query answers `positive_paise '0', recovery_paise '0', recovery_count 0` by default, and the `salary_structures` read answers one revision with a single amount line.
   - Specs asserting the old copy are updated in the same change (28-7 D10 rule): the zero sentence (`'cannot be zero'`, currently `:248`) and the three `'employer-liability'` assertions (currently `:261`, `:450`, `:506`).
   - **Never remove or weaken an assertion.** If a test and the code disagree, fix the code. Report each spec edit with `file:line`.
   - Any other failure: stop and report.
3. **Grep checks** (paste counts):
   - `grep -rn "function inr" src` returns nothing; `grep -rn "formatInr" src` shows `format-inr.ts`, the template import and its call sites, and `offcycle-validation.ts`.
   - `grep -rn "dto.tag ??" src/payroll/payroll-offcycle.service.ts` returns nothing (both forced-tag sites go through `storedTag`).
   - `grep -rn "RECOVERY_MORE_THAN_PAY" src --include='*.ts'` shows the enum, `offcycle-validation.ts`, and (after the spec handlers) specs only.
4. **Module wiring.** No new provider (all new code is plain functions). Boot once (`bun run start` for a few seconds) and paste the "Nest application successfully started" line.
5. **Find-check.** Confirm in the hand-back that every symbol and anchor matched, or list each one that did not.
6. **Live smoke** (needs 28-7 deployed or running locally against Fenzit-Be; dummy data). Get a token with `bun run super token` (the repo's super CLI) and use an admin of a test company with an active employee on a **Rs 35,000** structure and an unlocked salary month. With `curl` (base URL from your local run or the deployed BE), `Authorization: Bearer <token>`:
   - Stage an earning for the employee, e.g. Rs 5,000 labelled "Smoke bonus", then a recovery of `-35000` with `acknowledged: true`: **201** (gross is 40,000, so max is 40,000). Delete or edit that earning out of the way to test exact gross below.
   - With only the structure (no earnings): `-35000` acknowledged returns **201**; a second `-35000.01` returns **422** `RECOVERY_MORE_THAN_PAY` and "The most you can recover ... is ₹35,000.00".
   - With an existing `-10000` recovery, a new `-30000` returns 422 with max "₹25,000.00".
   - Forged `{"amount": -500, "tag": "wage", "acknowledged": true}` returns 201; read it back through the list: `tag` is `bonus`.
   - PATCH a positive earning down (or to another employee) so recoveries exceed gross: **422**. PATCH only the label of an existing recovery: **200**, no re-ask.
   - Missing acknowledgment on a negative: 422 with "To recover money, confirm that the company takes responsibility for this deduction." Amount `0`: 422 with the new ₹0 sentence.
   - Clean up: cancel the smoke lines.

## The owner's manual check (after the build, before tests are written)

Use Swagger at `/api/docs`, or curl, as a company admin. Pick an employee whose salary is exactly Rs 35,000 and an open salary month with no extra payments yet.

1. Add a recovery of `-35000` and tick the acknowledgment. It saves.
2. Add another recovery of `-0.01`. It is refused, and the message says the most you can recover is Rs 0.00 and to add the rest to next month.
3. Cancel those two. Add a recovery of `-50000`. Refused, "The most you can recover from {Name} for {Month} is ₹35,000.00."
4. Add `-10000` (saves), then `-30000`. Refused, the most is ₹25,000.00. Then `-25000` saves.
5. Send a recovery with the treatment set to "wage" and a negative amount. It saves; reading the list back shows treatment "bonus".
6. Add an earning of Rs 5,000, then a recovery of `-38000` (saves, because pay is now 40,000). Now edit the earning down to Rs 1,000. Refused: the recoveries would be more than pay.
7. Edit only the reason of an existing recovery. It saves and does not ask for the acknowledgment again.
8. Try a recovery without the acknowledgment: you see "To recover money, confirm that the company takes responsibility for this deduction." Try an amount of 0: you see the Rs 0 message.
9. Tell the orchestrator your D8 answer if you have not already.

## Intended tests (named only; written after the owner confirms it works)

Test-writing mindset: requirement behaviour, boundaries, failure paths, races, permissions, tenant isolation. If a test and the code disagree, fix the code.

- **Boundaries:** recovery exactly at gross accepted, gross plus Rs 0.01 refused; gross with several positive extras; a second recovery fitting only up to the remainder; `max` floors at Rs 0.00.
- **Sign flip** both ways on edit (acknowledgment re-asked; tag forced to bonus; recovery edited to positive keeps bonus); editing only the reason of an existing recovery does not re-ask.
- **Forged `wage`** on a negative, on create and on update (and the create audit row's `details.tag` says `bonus`).
- **Parallel:** two recoveries that each fit but together exceed gross; one is refused.
- **Lowering gross:** an earning lowered under existing recoveries refused; an earning moved to another employee that strips the source's cover refused.
- **No evaluating structure:** refused with the setup copy, nothing stored.
- **Tenant isolation:** another company's membership id is never counted (the sums are `tenant_id`-scoped).
- **Extremes and extras:** `numeric(18,2)` ceiling and a 1e15 recovery (refused, no float artefact); `-0.005` and `0.001` already refused by the DTO (`maxDecimalPlaces: 2`, XP-3 AC 10); an applied positive line counts toward gross; recoveries in another month are ignored; re-run after applied lines; an employee with only positive lines never triggers the structure read (even with a broken structure); a reason-only edit of a recovery after the structure was lowered is not refused; a negative line moved out of an over-gross source is not refused; a locked or inactive source is not re-checked.
- **Acknowledgment** absent / false / true.
- **`formatInrPaise`:** 0, 1, 99, 100, 3500000, 20000000 ("2,00,000.00"), and one lakh-crore-scale figure; `formatInr` unchanged for the payslip.

## Hand-back from the build agent

- Step 0 output ("Before") and any stop condition hit.
- Each edit (E1, I1-I2, G1, V1-V3, C1-C3, U1-U4, D1-D3) marked "done" or "stopped: <why>", with the symbol or line it matched.
- Verification 1-6 output; every spec edit with `file:line` and the kind (mock handler / old copy).
- The live smoke results (status and message per call) or why it could not run.
- Final `wc -l` of every touched file.
- Anything surprising, especially anything that makes the helper contract with 28-9 or 28-10 awkward.

## Done when

- All edits are in; verification 1-5 is clean; the live smoke passes against a 28-7 build.
- The owner has answered D8 and confirmed the manual check works.
- Then come the intended tests, `/bmad-code-review`, and a commit in fenzit-be, each only with the owner's consent.

## Release note

Repo `fenzit-be` only; no migration. **Deploy order:** BE 28-7, then **BE 28-8**, then BE 28-9; the web (28-13) ships after all three. All changes are tightening or copy: the API refuses more (a recovery above pay), stores `bonus` on recoveries, and rewords two sentences. The current console never sends `wage` on a negative and does not rely on the old copy, so the old console keeps working; it shows the new 422 text as an error. No app release is needed.

For the orchestrator, not the build agent:

- 28-9 and 28-10 call `assertRecoveryFits` with exactly the contract in D3 and D10 (returns `null` when no negative is in play).
- The D8 answer decides whether the epic §28-8 row is reworded (T6) or this plan grows a read endpoint.
- `test/payroll-journey.e2e-spec.ts` is handed to 28-18 (ledger line 1797).

## Plan review

Fresh-context adversarial review, 2026-12-03: no blockers, 14 findings, patches folded into the plan text. The findings that carry a `(review #N)` marker in the text keep their number. The text does not mark #3, #6-#8 and #11-#14 consistently, so those are mapped to the patched passages by content: **the number-to-finding mapping for those rows is reconstructed, not copied from the review file**; the patches themselves are all in the plan. A second pass while rewriting into the house format (2026-12-03) checked every reference against the code and adds the corrections below.

| # | Finding | Disposition |
|---|---|---|
| 1 | Money precision: structure total and recovery sums must be integer paise, not JS floats; per-line `roundMoney` like the run's gross. | **Fix now**: D2, G1, V2 (SQL sums on `numeric`, paise everywhere). |
| 2 | The check read the structure even for positive-only adds, so a broken structure could block an earning. | **Fix now**: D2, D10, V2 step 3 (only when a negative is in the resulting set). |
| 3 | The advisory key does not cover a structure save, a run enqueue or the lock service; a later structure change can leave a recovery above the new gross. | **Accept with reason**: D5. XP-9 accepts the same, and the run's net floor in 28-12 is the safety net. |
| 4 | A reason-only edit of a recovery, or a negative line moving out of a source, or a locked or inactive source, must not be refused; only a positive line leaving a source re-checks it. | **Fix now**: D2 (unchanged edit skips), D3, U3, U4. |
| 5 | The helper contract was loose; 28-9 and 28-10 need `excludeLineId` and `add`. | **Fix now**: D3 contract, V2 signature. Contract kept exact; D10 adds only the `null` result for "no check needed". |
| 6 | Multi-month paths (28-9 edit, 28-10 batch) must take advisory keys in sorted order to avoid deadlock. | **Fix now**: D5 (binding on 28-9/28-10; the existing update already sorts). |
| 7 | `update` validated the pre-tx copy of the line; a concurrent amount-only PATCH makes `line.amount` stale. | **Fix now**: D3, U1-U2 (fresh locked row feeds amount, tag and check; also stops a label-only PATCH overwriting a concurrent amount edit). |
| 8 | The create audit logged `dto.tag ?? 'bonus'`, not what was stored. | **Fix now**: C3 (update audit already logs the returned row). |
| 9 | No Indian grouping helper in `src/common`; only the private `inr()` in the payslip template. | **Fix now**: D11, I1-I2 (move, no second copy). |
| 10 | Epic row says "over-salary warning data" but XP-3 puts the warning in the web. | **Ask owner**: D8, open at the top. Recommended: web-side from existing reads. T6 aligns the epic wording either way. |
| 11 | `validationError()` always sets `VALIDATION_ERROR`; the 422 needs its own code. | **Fix now**: D9, V2 (explicit `UnprocessableEntityException`). |
| 12 | A structure that does not evaluate must not silently skip the block. | **Fix now**: D6, V2 step 4 (422 "could not be worked out"). |
| 13 | The service spec's tx mock throws on unknown SQL and specs assert the old copy; both break. | **Fix now**: Verification step 2 (same change, narrowest edits, 28-7 D10 rule). |
| 14 | The real-DB journey e2e stages recoveries (-30000, -100000) that now hit the 422. | **Ledger with owner**: story **28-18** (ledger line 1797), as 28-7 did. |

**Corrections found while verifying against current code (2026-12-03):**

| # | Correction | Disposition |
|---|---|---|
| C-a | Line anchors in the memo were off: create tag is `payroll-offcycle.service.ts:100` (not `:98`), create audit tag `:135`, update tag expression `:289` (not `:285`), update `acknowledged` `:290`; `assertAmount` at `:419` and stored `acknowledged` at `:101` were right. | **Fix now**: this plan uses the right lines, as hints only (28-7 moves them). |
| C-b | The memo cited the run's rounding at `run-math.ts:24-29` and `engine:1030-1050`. `run-math.ts:24-29` is `earnedLine`; the rounding is `roundMoney` at `formula.ts:265`; the engine's gross is `payroll-run-engine.service.ts:1046-1050` and its structure rule is `:602-611`. | **Fix now**: D2 and G1 cite the right places. |
| C-c | The memo placed the private `inr()` at `payslip.template.ts:68-73`; the function is `:69-74` (comment at `:68`) and is called at eight sites (`:190, 191, 192, 195, 197, 203, 313, 387`), not seven. | **Fix now**: I2. |
| C-d | The memo's `~:140` for the spec mock's unknown-SQL throw is `:133`; the old-copy assertions are `:248` (zero), `:261`, `:450`, `:506` (acknowledgment), not `~:255-273, :447, :503`. | **Fix now**: Verification step 2. |
| C-e | The memo said `formatInr(paise)` moved from the template. The template's call sites pass rupee floats, so a paise-only signature would force eight call-site edits. | **Accept with reason**: D11 keeps `formatInr(rupees)` unchanged and adds `formatInrPaise(paise)` for the new message. |
| C-f | The memo's "T6 ... correct the epic wording" is a document edit this build agent may not make (rules: touch only BE code). | **Fix now**: T6 is the orchestrator's, after the D8 answer. |
| C-g | The memo said the helper "returns `{ grossPaise, otherRecoveriesPaise, maxPaise }`" and also that a positive-only set never reads the structure; both cannot hold unless something is returned when no check runs. | **Fix now**: D10 (returns `null` when no negative is in play; object otherwise). **Interplay note for 28-9 and 28-10, ask the orchestrator to confirm the sibling plans tolerate `null`.** |
| C-h | 28-9's cancel needs its own copy but the memo's helper "throws the 422" with the add/edit sentence only. | **Accept with reason**: V2 closing paragraph: 28-9 catches the code and rethrows its own copy; no second error type here. Raise with the 28-9 author if they would rather have an option. |
| C-i | Epic §28-8 (epics.md:42) and the memo list the PF tick box, but the BE already accepts both tags; only DTO text is needed. | **Accept with reason**: D1, D1 edit in group D. |

## Code Review

### 2026-12-04
Code review complete: 0 decision-needed, 8 patch (all applied), 5 defer (28-9, 28-12, 28-18), 5 rejected.

- [x] [Review][Patch] A positive add was refused when recoveries already exceeded pay, though it cannot worsen the breach; `create` now runs the recovery check only for a negative amount (and the "a positive add never reads the structure" claim is true again). [src/payroll/payroll-offcycle.service.ts:100]
- [x] [Review][Patch] Amounts up to `numeric(18,2)` could push paise past 2^53; `assertAmount` now caps at ₹10,00,00,00,00,000 and the helper checks every sum for safe integers. Oversized input is a 422, never float drift or a DB 500. [src/payroll/offcycle-validation.ts:34]
- [x] [Review][Patch] The unsafe-integer test never reached its guard (its amount was a safe integer); replaced with 1e16 paise and the exact `amount is too large` answer. [src/payroll/offcycle-recovery.spec.ts:193]
- [x] [Review][Patch] A label-only PATCH stored `dto.label ?? line.label` from the stale pre-tx copy, silently reverting a concurrent rename; the locked fresh row now supplies the label. [src/payroll/payroll-offcycle.service.ts:360]
- [x] [Review][Patch] The salary-could-not-be-worked-out sentence started with a lowercase fallback ("the employee's salary"); it is capitalised, the recovery sentence keeps the mid-sentence form. [src/payroll/offcycle-recovery.ts:40]
- [x] [Review][Patch] The response `tag` and the update `acknowledged` properties did not state their rules (recovery always bonus; a new negative re-asks, an unchanged one keeps consent). [src/payroll/dto/payroll-offcycle.dto.ts:157]
- [x] [Review][Patch] "A recovery is never stored as wage" was only a request rule; a DB check constraint now makes it an invariant for every writer (0 violating rows verified live before applying). [supabase/migrations/20261204000003_offcycle_recovery_tag_check.sql:1]
- [x] [Review][Patch] The source-side retarget refusal, the fresh amount/tag under a concurrent edit, a structure that exists but does not evaluate, the month's revision choice, and the multi-amount contract had no test; added all five (plus a recovery→earning keeps-bonus case and a positive-add-under-breach case). [src/payroll/payroll-offcycle.service.spec.ts:860]
- [x] [Review][Defer] The sums query's real filter (all statuses, this month, this tenant) is only provable against a real database; the opt-in journey owns it. **Owner: 28-18** (ledger line 1797). [src/payroll/offcycle-recovery.ts:61]
- [x] [Review][Defer] The run still caps non-final deductions at 50% of gross and carries the rest, so "recover up to gross" is a staging promise; the run arithmetic is 28-12's (XP-3 knowingly allows no 50% cap at staging). **Owner: 28-12.** [src/payroll/payroll-offcycle.service.ts:103]
- [x] [Review][Defer] Cancel does not re-check recoveries yet, so the DTO's flat promise is bypassable via DELETE until then. **Owner: 28-9** (its D5). [src/payroll/payroll-offcycle.service.ts:419]
- [x] [Review][Defer] The service is 483 lines after the recovery wiring; 28-9 moves `update`/`remove` into their own services. **Owner: 28-9** (its D1). [src/payroll/payroll-offcycle.service.ts:1]
- [x] [Review][Defer] The source-side refusal reuses the add sentence ("Add the rest to next month") for a move; 28-9 adds the removal copy for cancel, and a move-specific sentence is a wording call. **Owner: 28-9/28-13.** [src/payroll/payroll-offcycle.service.ts:336]

**Rejected**

- `false` — "Prorate gross for unpaid leave": plan D6 fixes the full monthly total; the run's net floor (28-12) is the safety net.
- `false` — "Count `payroll_recovery_lines` too": XP-3's limit is about this month's extra payments; carried recovery rows are the run's own channel (28-12).
- `false` — "Refuse a `wage` tag on a negative instead of normalising": plan D1 chose a single stored meaning; the DB check now backs it.
- `false` — "Merge the missing-structure and non-evaluating-structure refusals": two different situations, both plain English; missing structure is refused earlier by `loadActiveEmployee`.
- `false` — "The refusal states an uncollectable maximum": true of a staging limit by design (XP-3), and the 50% carry is recorded for 28-12.
