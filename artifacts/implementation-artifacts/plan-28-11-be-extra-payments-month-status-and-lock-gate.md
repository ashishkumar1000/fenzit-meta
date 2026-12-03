---
title: '28-11 — Extra payments: month status and lock gate (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev (plan review 2026-12-03, no blockers; patches folded in)'
category: 'BE'
repo: 'fenzit-be (code only, no migration)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md (story table, row 28-11)'
context:
  - 'specs/XP-5-see-what-is-staged-before-the-salary-run.md (BE slice): AC 3, 4, 5, 6, 7; API contract; Risks (count inside the lock tx under the advisory key)'
  - 'plan-28-4-be-only-the-owner-locks-the-salary-month.md: D1 (the gate order, ten refusals), `lockRefusal` in `lock-gate.ts`, `canLock` / `lockBlockedReason`'
  - 'plan-28-3-be-run-the-salary-month.md: the month-status read and `facts()`'
  - 'plan-28-7-be-extra-payments-table-change-and-add.md: D4 (add takes the month advisory key); plan-28-9 D2/D7 (edit and cancel take it); plan-28-10 D5 (batch takes it)'
  - 'deferred-work.md: "Stale lock copy at `payroll-lock.service.ts:185`" (owner 28-11)'
  - 'Supabase project pnlvreaijzslfymlnoti (Fenzit-Be), SELECT-only for checks. Fenzit-dev is stale and is NOT touched.'
---

# Plan — 28-11 Extra payments: month status and lock gate

Status: drafted and **reviewed 2026-12-03** (fresh-context adversarial review: no blockers, 2 majors, 12 minors; patches folded in, see Plan review). Build only after 28-7 and 28-9 are built (so the writers that must hold the advisory key do), and the owner says go.
Size: S (one new refusal, one count, one new field, one reworded sentence).

## What this story does

- **The lock waits for staged extra payments.** `POST /payroll/months/:month/lock` is refused **409 `PAYROLL_EXTRAS_NOT_IN_RUN`** while the month has any Staged line: "{n} extra payments for {Month} are not in the last run — run again, or cancel any for Employees who have left". After a completed run every captured line is Applied, so a Staged line at lock time is one added or edited after the last run, or an orphan the run skipped. A locked month therefore never holds a Staged line.
- **The count is taken inside the lock transaction**, under the month's payroll-run advisory key, so a line added between the check and the lock cannot slip into a locked month.
- **Month status shows it first.** `GET /payroll/months/:month` gains `stagedExtras: { count, notInLastRun }`, and `canLock` / `lockBlockedReason` use the same new refusal, so the Lock button state and the real refusal cannot disagree (the 28-4 rule).
- **The stale lock sentences are fixed.** The lock confirmation's `remedy` no longer tells the owner to "stage it as an off-cycle line on the NEXT open month" (it contradicts 28-7: extra payments go to the salary month). The staged-lines list in the confirmation is now always empty and is no longer queried.

The web half is 28-15 (the notice, the refusal copy, the lock dialog). Until it ships, the deployed 28-5 console already shows `lockBlockedReason` in place of the Lock button, so the new reason appears without a web change. Release order: BE 28-10 -> **BE 28-11** -> 28-12. Additive field; one new lock refusal.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. Touch nothing else, including every file under `artifacts/`.
2. Bun only (`bun run ...`). Never npm, yarn or pnpm. Never commit `bun.lock`.
3. **Do not write new tests.** House rule: build, the owner confirms it works, then tests. The only spec edits allowed are the changed expectations listed in Verification 2.
4. Do not commit or push. Do not edit `sprint-status.yaml`. The owner commits after `/bmad-code-review`.
5. Ponytail style: the smallest change that does exactly what is listed. No extra refactors or renames.
6. Keep every file under about 300 lines (`payroll-month-status.service.ts` is 267 today; this story adds about 15).
7. NestJS and pg APIs: use only what the repo already uses (`tx.query` on the pg `PoolClient`, the `lockRefusal` pattern). If anything new is needed, look it up in Context7 first and say so.
8. User-facing copy says "Employee", never "Technician". Internal ids (`technician`, `technicianApp`) stay.
9. If a Find text, line anchor or named symbol is not where this plan says, **stop and report**. Do not improvise.

## Ledger scan (house rule)

`deferred-work.md` was scanned on 2026-12-03 for 28-11, `payroll-lock.service`, the lock refusal, "staged", `PAYROLL_EXTRAS_NOT_IN_RUN` and `off-cycle`.

| Ledger item | Decision |
|---|---|
| Line ~1801: "Stale lock copy at `payroll-lock.service.ts:185`" (asserted by the journey at `test/payroll-journey.e2e-spec.ts:5322`). **Owner: 28-11.** | **Fixed here** (D5): the remedy sentence is reworded and the one journey assertion that pins the old sentence is updated in the same change. The orchestrator marks the entry RESOLVED (Done when). |
| Line ~1797: `test/payroll-journey.e2e-spec.ts` pins the old contract (calendar legs, old November numbers, non-owner locks). **Owner: 28-18.** | Not fixed here; only the one `remedy` assertion changes (D5). The suite skips without a real DB. The orchestrator adds one note to the 28-18 entry: the journey's lock legs must now run a month with no Staged line, and must cover the new refusal (Done when); other places the journey pins the old contract (the orphan-on-staged-month flow near `:4637`, the lock legs near `:5307` and `:5534`) are 28-18's. |
| Line ~1302 and the 28-9 / 28-10 entries | Nothing owed here. |
| No other entry names 28-11. | None owned here. |

## Decisions (with reasons)

| # | Decision | Reason |
|---|---|---|
| D1 | **The rule lives in `lockRefusal` (`lock-gate.ts`)**, the one rule book the lock and month status share (28-4). `LockGateInput` gains a **required** `stagedExtras: number` (Staged lines in `month`). New refusal, last in the order: **(11) staged extras** -> 409 `PAYROLL_EXTRAS_NOT_IN_RUN`. It comes after "no completed run" and "divisor changed" on purpose: those say "run first / run again", which also clears this; the staged refusal then covers what a run does not (an orphan). Copy, one function `extrasNotInRunMessage(month, count)`: 1 -> "1 extra payment for {Month YYYY} is not in the last run — run again, or cancel it if the Employee has left"; more -> "{n} extra payments for {Month YYYY} are not in the last run — run again, or cancel any for Employees who have left". No trailing full stop (the gate's other sentences have none). `{Month YYYY}` through `monthLabel` ("November 2026"). | XP-5 API contract and AC 3, 4, 9; plural grammar is right in both forms. |
| D2 | **One counting function, `countStagedExtras(tx, tenantId, month)`** in a new `staged-extras.ts`: `select count(*)::int as n from public.payroll_off_cycle_lines where tenant_id = $1::uuid and month = $2 and status = 'staged'` (hits `payroll_off_cycle_lines_tenant_month_status_idx`, `(tenant_id, month, status)`). Failure is logged and answered with the house 500; **it fails closed**: the result must be exactly one row with a numeric `n`, anything else throws the 500 (a malformed or empty result must never read as "nothing staged", because the lock proceeds on 0). The error message is a parameter, so the lock says "Failed to lock the payroll month" and month status says "Failed to load the payroll month status". Used by the lock service and by month status, so the two counts cannot drift (AC 7: the count equals the Staged rows the tab shows for the month). | XP-5 "one count"; single owner. |
| D3 | **Lock service:** inside the existing transaction, after the advisory key and the other reads, `stagedExtras = await countStagedExtras(tx, tenantId, month)` is fed to `lockRefusal`. The month's advisory key is taken **exclusively** at the top of the lock tx (28-4). Every writer of a line holds the same key: add (28-7 D4), edit and cancel (28-9 D2/D7), the batch and group cancel (28-10), and the run engine's flip. So a line cannot be added, edited into the month, or cancelled between the count and the lock insert. **Not covered, accepted:** run enqueue takes no key and the engine's line read runs outside it, so a line added in that window stays Staged and the lock refuses it (safe here); a line edited or cancelled in that window is the one-transaction window already accepted in 28-9 D2 and 28-7 D4, and the engine is not changed here. A PATCH re-targeting a line into the month takes the keys of both months (28-9 D2), so it is covered too. | XP-5 Risks: the check must count inside the lock tx under the key. |
| D4 | **Month status:** `PayrollMonthStatusView` gains `stagedExtras: { count: number; notInLastRun: number }`, counted for the **month asked** (for `current` that is the salary month): the same month `canLock` is about, so the Lock state and the count agree. `count` is the Staged lines in that month. `notInLastRun` equals `count` when the month has a completed run and is `0` before its first run (an unrun month's Staged lines are exactly what the first run will take). The count is one more query inside the pg transaction month status already opens for the owner read and the loose ends (one pooled client, no second transaction: the pool has 5 slots). **Blast radius, accepted:** `monthStatus()` is also called by the employee payslip read (`payroll-payslips.service.ts`, `ownRowOfLockedMonth`) and `validateTarget`, so the count adds one indexed query there and its failure now 500s them too; accepted because it shares the open client and the index. **Deviation from XP-5, accepted:** XP-5 says "for the salary month"; the asked month is used so `canLock` agrees. 28-15 must read `current` (or the salary month) for its notice, never a viewed month, or a month with 28-10 repeat rows would count them. `count` and `notInLastRun` come from different reads (the run list is a parallel REST read); a run finishing between them shows a stale pair for one read; accepted, the lock decides inside its own transaction. `stagedExtras.count` is also passed to `lockRefusal`. Lines in **months after** the salary month (28-10 repeat rows) are never counted: the count is for exactly one month, so XP-9's "reminder ignores future months" holds without a date filter. | XP-5 API contract; XP-9 AC 10 and Risks. |
| D5 | **Stale copy and dead query, `payroll-lock.service.ts`.** (a) `remedy` becomes: "If something is missing after the lock, add it as an extra payment in the next salary month — a locked month cannot take new extra payments, and that month's run will pay it." (b) The staged-lines `select ... join users` query and its mapping are removed: after D3 it can only ever return nothing. The confirmation **must keep** the key `stagedOffCycleLines`, now always `[]`, with a one-line comment: the deployed web reads it unguarded (`fenzit-web` `RunsLockCard.tsx:70`, `lock.confirmation.stagedOffCycleLines.length`; type at `payrollRunApi.ts:91`), so removing it would crash the 28-5 console. The key stays until web 28-15 stops reading it; removing it is a follow-up owned by **28-15** (Done when). Confirmations already stored on locked months keep their old `remedy` and lists; accepted (dummy data, read-only history). (c) The class comment (around `:45-56`) stops mentioning the off-cycle remedy and the staged lines the month "still carries". (d) The Swagger summary and 200 description of the lock route (`payroll-config.controller.ts:114,119`) say "extra payment" in place of "off-cycle payout / off-cycle remedy / staged off-cycle lines". (e) `LockView.confirmation` description (`dto/payroll-lock.dto.ts`) likewise. (f) The one assertion the old sentence pins, `test/payroll-journey.e2e-spec.ts:5322` (`toContain('off-cycle')`), becomes `toContain('extra payment')`. | Ledger owner 28-11; the sentence contradicts 28-7's rule. |
| D6 | **New error code `PAYROLL_EXTRAS_NOT_IN_RUN`** in `error-code.enum.ts`, doc comment: "The month cannot be locked while it holds a Staged extra payment (409): run it again so the payment is included, or cancel it. Raised by the lock and shown by month status as `lockBlockedReason` (story 28-11)." | XP-5 contract names the code. |
| D7 | **Orphans are covered with no extra rule.** A Staged line for an Employee who left stays Staged after the run (the run skips it), so the count includes it and the lock waits until it is cancelled (XP-5 AC 4). Cancel of a Staged line is 28-9's. No new "orphan" query. The copy says "cancel it if the Employee has left", but the same refusal also covers any other line a completed run did not take (for example an Employee with no payable days); accepted, the instruction "run again, or cancel" fits both. The engine also skips Employees for a missing joining date, no salary set up or no enrolment, where the fix is the setup, not a cancel; the sentence is the one XP-5 prescribes, so it stays (**accepted; the owner may reword it in 28-15**; the run summary lists the skips). | XP-5 AC 4. |
| D8 | **Before this story the lock does not refuse on Staged lines**, so a locked month can already hold one in live data (28-9 D3). Month status counts such a legacy line (`stagedExtras.count` can be non-zero on a locked month while `canLock` is false because it is locked); accepted. Live check at Step 0 (SELECT-only): `select tenant_id, month, count(*) from payroll_off_cycle_lines l where status = 'staged' and exists (select 1 from payroll_month_locks k where k.tenant_id = l.tenant_id and k.month = l.month) group by 1, 2`. Any row is reported, not fixed here; the owner decides (the live data is dummy). The new refusal only checks the month being locked, so it never touches an already locked month. | Honest about existing state. |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
grep -n "export function lockRefusal\|runInFlight\|lastRunDivisor" src/payroll/lock-gate.ts
grep -n "lockRefusal\|stagedLines\|stagedOffCycleLines\|off-cycle" src/payroll/payroll-lock.service.ts
grep -n "lockRefusal\|looseEnds\|withTransaction" src/payroll/payroll-month-status.service.ts
grep -n "PAYROLL_DIVISOR_CHANGED" src/common/enums/error-code.enum.ts
grep -n "class PayrollMonthStatusView\|lockBlockedReason" src/payroll/dto/payroll-settings.dto.ts
grep -n "off-cycle" src/payroll/payroll-config.controller.ts src/payroll/dto/payroll-lock.dto.ts
grep -n "off-cycle" test/payroll-journey.e2e-spec.ts | sed -n 1,3p
grep -n "toContain('off-cycle')" test/payroll-journey.e2e-spec.ts
grep -n "payrollRunAdvisoryKey" src/payroll/payroll-offcycle.service.ts src/payroll/offcycle-update.service.ts src/payroll/offcycle-cancel.service.ts src/payroll/offcycle-repeat.service.ts src/payroll/payroll-run-engine.service.ts src/payroll/payroll-lock.service.ts
wc -l src/payroll/lock-gate.ts src/payroll/payroll-lock.service.ts src/payroll/payroll-month-status.service.ts src/payroll/lock-gate.spec.ts
```

And, read-only through the Supabase MCP on **Fenzit-Be** (`pnlvreaijzslfymlnoti`), the D8 query.

Paste all output in the hand-back under "Before". Expected:

- `lockRefusal` ends with the divisor check; `payroll-lock.service.ts` has the staged-lines query near `:156-175` and the remedy at `:185`; month status has the `looseEnds` pg transaction around `:119-135`.
- Reference counts on today's code (2026-12-03): `lock-gate.ts` 128 lines, `payroll-lock.service.ts` 265, `payroll-month-status.service.ts` 267. Report new numbers if 28-7 to 28-10 touched them (they should not) and carry on if the symbols are present.
- The advisory key is taken by: the lock service, the run engine, and (after 28-7, 28-9, 28-10) the off-cycle writers. State, file by file, which of these take the key. **If the off-cycle add, edit, cancel, batch or group cancel does not, STOP and report:** D3 depends on it.
- D8 query: report any rows.

Stop conditions: any symbol above is absent; `lockRefusal` has no `hasCompletedRun`/`lastRunDivisor` (28-4 not built); a writer of lines does not take the advisory key.

## Edits

All paths are under `src/payroll/` unless stated.

### Group C — error code

**C1.** `src/common/enums/error-code.enum.ts`: add `PAYROLL_EXTRAS_NOT_IN_RUN = 'PAYROLL_EXTRAS_NOT_IN_RUN'` directly after `PAYROLL_DIVISOR_CHANGED`, with the D6 doc comment.

### Group N — new file `staged-extras.ts`

**N1.** Exports `countStagedExtras(tx: PoolClient, tenantId: string, month: string): Promise<number>` with the D2 SQL. On a thrown error: `logger.error('Failed to count the staged extra payments:', { error })` (a module-level `new Logger('StagedExtras')`) and `throw internalError('Failed to load the payroll month status')`. Under ~30 lines.

### Group G — the gate (`lock-gate.ts`)

**G1.** `LockGateInput` gains `stagedExtras: number` with the comment "Staged extra payments in this month (28-11)".

**G2.** Add and export `extrasNotInRunMessage(month: string, count: number): string` (D1 copy, `monthLabel`).

**G3.** In `lockRefusal`, after the divisor check and before `return null`:

```ts
  if (input.stagedExtras > 0) {
    return conflict(
      ErrorCode.PAYROLL_EXTRAS_NOT_IN_RUN,
      extrasNotInRunMessage(month, input.stagedExtras),
    );
  }
```

Update the file's header comment: the rule book now also refuses while the month holds a Staged extra payment.

### Group L — the lock service (`payroll-lock.service.ts`)

**L1.** Import `countStagedExtras`. In the transaction, after `runs` is read and before `lockRefusal`: `const stagedExtras = await countStagedExtras(tx, tenantId, month);` and pass `stagedExtras` into `lockRefusal({...})`.

**L2.** Delete the `stagedRes` query and `stagedLines` mapping (D5b). In `confirmation`: `remedy` becomes the D5a sentence and `stagedOffCycleLines: []` with the comment `// always empty since 28-11: the lock refuses while a line is Staged; kept so older consoles that read the key do not break`.

**L3.** Class comment (around `:45-56`): reword per D5c; mention the staged-extras refusal.

### Group S — month status (`payroll-month-status.service.ts`, `dto/payroll-settings.dto.ts`)

**S1.** Import `countStagedExtras`. In the `monthContext` transaction (the one that reads the owner and `looseEnds`), add `const staged = await countStagedExtras(tx, tenantId, month);` and return it with `owner` and `looseEnds`.

**S2.** Compute `const hasCompletedRun = completed.some((r) => r.month === month);` once (the existing `lockRefusal` call already uses that expression; reuse the variable), pass `stagedExtras: staged` into `lockRefusal`, and add to the returned view:

```ts
      stagedExtras: {
        count: staged,
        notInLastRun: hasCompletedRun ? staged : 0,
      },
```

**S3.** `dto/payroll-settings.dto.ts`: add a documented `StagedExtrasView` class (`count`, `notInLastRun`, descriptions per D4) and the property on `PayrollMonthStatusView`:

```ts
  @ApiProperty({
    type: StagedExtrasView,
    description:
      "Extra payments still Staged for this month. `notInLastRun` is the same count once the month has a completed run (they are not in it: run again, or cancel); 0 before the first run. The month cannot be locked while any is Staged.",
  })
  stagedExtras: StagedExtrasView;
```

### Group K — docs and copy

**K1.** `payroll-config.controller.ts`: lock route summary says "missed pay goes through an extra payment in the next salary month instead" in place of "an off-cycle payout"; the 200 description names "the extra-payment remedy" in place of "the off-cycle remedy, staged off-cycle lines"; the 409 description adds "or the month still has a Staged extra payment (`PAYROLL_EXTRAS_NOT_IN_RUN`)". The month-status route description mentions `stagedExtras`.

**K2.** `dto/payroll-lock.dto.ts`: the `confirmation` description reads "the permanence statement and the extra-payment remedy (the staged list is always empty)".

**K3.** `test/payroll-journey.e2e-spec.ts:5322`: `toContain('off-cycle')` -> `toContain('extra payment')`. Nothing else in that file changes.

## Verification (the build agent runs these and pastes the output)

1. **Build, lint, format.** `bun run build`, `bunx eslint` on the changed files **without `--fix`** (`bun run lint` rewrites files; if you use it, report the diff it made), `bun run format:check`. All clean; paste the tails. `wc -l` the four changed `src/payroll` files and `staged-extras.ts`: all under about 300.
2. **Specs.** `bun run test -- src/payroll`. Paste the summary. Allowed changes, nothing else: the `base` input in `lock-gate.spec.ts` gains `stagedExtras: 0` (the field is required); the lock and month-status tx stand-ins answer the new count query (`select count(*)` on `payroll_off_cycle_lines`; the lock spec's `payroll_off_cycle_lines` handler (`payroll-lock.service.spec.ts:72`) must now answer the count SQL with `{ rows: [{ n: 0 }] }`, because the count fails closed on a row without `n`); any expectation that listed the old `stagedOffCycleLines` contents or the old `remedy`. Never remove or weaken an assertion; report each edit with `file:line`.
3. **Grep checks (paste counts).** `grep -rn "off-cycle line" src/payroll/payroll-lock.service.ts src/payroll/lock-gate.ts` -> no output. `grep -rn "PAYROLL_EXTRAS_NOT_IN_RUN" src | grep -v spec` -> the enum, the gate, nothing else. `grep -n "stagedRes\|stagedLines" src/payroll/payroll-lock.service.ts` -> no output.
4. **Module wiring.** No new provider, so this is optional: if the env and database are present, boot once and paste the "Nest application successfully started" line; otherwise say it was skipped.
5. **Live smoke** (dummy data; token from `bun run super token`; needs 28-7 deployed for adds). Only with the owner's go. Use a company whose salary month has ended with a completed run.
   - month status for the salary month with no Staged line -> `stagedExtras` `{ count: 0, notInLastRun: 0 }`, `canLock` as before;
   - add one extra payment to the salary month after the run -> month status `{ count: 1, notInLastRun: 1 }`, `canLock: false`, `lockBlockedReason` = the 1-line sentence; the lock call as the owner -> 409 `PAYROLL_EXTRAS_NOT_IN_RUN` with the same sentence, nothing locked;
   - two lines -> the plural sentence;
   - run again (or cancel the line) -> the lock succeeds; the confirmation `remedy` says "extra payment" and `stagedOffCycleLines` is `[]`;
   - before the first run: a Staged line gives `count: 1, notInLastRun: 0` and the lock says "no completed payroll run yet", not the staged sentence;
   - a Staged line in a month **after** the salary month (a 28-10 repeat) is not counted.
6. **Find-check.** Confirm in the hand-back that every symbol anchor above matched.

## The owner's manual check (after the build, before tests are written)

Run the backend locally against Fenzit-Be (or deploy it) and use Swagger at `/api/docs`. Use a company whose salary month has been run, as its owner.

1. **Nothing staged.** `GET /payroll/months/current` -> `stagedExtras` is `{ count: 0, notInLastRun: 0 }`.
2. **Add after the run.** Add an extra payment to the salary month. `GET /payroll/months/current` -> `{ count: 1, notInLastRun: 1 }`, `canLock: false`, and `lockBlockedReason` reads "1 extra payment for {Month} is not in the last run — run again, or cancel it if the Employee has left".
3. **The lock refuses.** `POST /payroll/months/{month}/lock` -> 409 with that sentence; the month is still unlocked.
4. **Two lines.** Add a second one: the sentence says "2 extra payments ... are not in the last run".
5. **Clear it two ways.** Cancel one line (the staged count drops to 1), run again so the other is included -> `count` is 0, `canLock` is true, and the lock works. Read the lock's `confirmation`: the `remedy` talks about an extra payment in the next salary month, and `stagedOffCycleLines` is empty.
6. **An Employee who left.** A Staged line for an Employee with an exit date before the month still blocks the lock after a run, until you cancel it.
7. **Before the first run.** In a month that has not been run, a Staged line is counted (`count: 1`) but `notInLastRun` is 0, and the lock still says to run payroll first.

## Intended tests (named only; written after the owner confirms it works)

Test-writing mindset: requirement behaviour, boundaries, failure paths, races, permissions. Fix the code, never weaken an assertion.

- **Gate, each refusal order:** no owner / not owner still win over staged (403); an unrun month says "no completed run" (not the staged sentence); a divisor change says "run again" first; staged is refused only when everything before it passes.
- **Copy:** 0 (no refusal), 1 (singular), 2 and many (plural), the month name in the sentence.
- **Lock tx:** a Staged line inserted by a concurrent add between a stale status read and the lock call is refused; a line cancelled in the meantime lets the lock through; the count is read after the advisory key.
- **Orphan:** a Staged line for an Employee with an exit date before the month blocks the lock until cancelled.
- **Month status:** count and `notInLastRun` for zero / one / many, before and after a completed run; the count is the asked month only (a Staged line in the next month is not counted); two companies' counts never mix; `canLock` and `lockBlockedReason` agree with the real lock refusal for the same inputs (the 28-4 rule).
- **Confirmation:** `remedy` is the new sentence; `stagedOffCycleLines` is `[]`.
- **Failure is quiet:** a failing count answers the house 500 for month status and for the lock, and nothing is locked.
- **Fail closed:** `countStagedExtras` throws the 500 on an empty or malformed result; the count query carries the tenant id (assert the SQL parameters); a count failure on the employee payslip path.
- **Order and boundaries:** a run in flight outranks the staged refusal even with a non-zero count; a locked month with a legacy Staged line shows the count but `canLock` is false; 0 / 1 / 2 on `notInLastRun` before and after the run; the lock's call order (advisory key, then the count) asserted through the stand-in. True concurrency needs the real-DB journey (28-18), not mocks.
- **Permissions:** non-owner admin gets 403 before any staged check; no `payroll.config` -> 403.

## Hand-back from the build agent

- Step 0 output ("Before": both `git status` outputs, symbol greps, `wc -l`, the D8 live query, the advisory-key writer check).
- Each of C1, N1, G1-G3, L1-L3, S1-S3, K1-K3 marked "done" or "stopped: <why>".
- Verification 1-6 output, and every changed spec expectation (`file:line`, with the kind).
- Anything surprising.

## Done when

- All edits are in and verification 1-6 is clean.
- The owner has run the manual check and confirms it works.
- Orchestrator, not the build agent: sprint-status updated; the `deferred-work.md` entry "Stale lock copy at `payroll-lock.service.ts:185`" marked RESOLVED by 28-11; a note on the 28-18 entry that the journey's lock legs must run a month with no Staged line and cover the new refusal; a ledger line **owner 28-15**: stop reading `confirmation.stagedOffCycleLines` (`RunsLockCard.tsx:70`), after which the BE key can go; and in the 28-15 handover: read `stagedExtras` for `current`, never a viewed month.
- Then the intended tests, `/bmad-code-review`, and a commit in fenzit-be, each only with the owner's consent.

## Release note

Backend only; no migration and no app release. **Deploy order:** BE 28-7 -> 28-8 -> 28-9 -> 28-10 -> **28-11** -> 28-12 -> web. 28-11 needs the writers that hold the advisory key (28-7, 28-9, 28-10) live first, or the count could race an add. The contract is additive (`stagedExtras` on month status), plus one new lock refusal. **Behaviour change to tell the owner:** once this is deployed, a month with a Staged extra payment cannot be locked, and until the web 28-13 and 28-15 ship an admin can only clear such a line through the API. Nothing in the console creates lines today, so no one is stranded; hold the BE batch until the web is ready if the owner prefers.

For the orchestrator: 28-15 (reading `current`, never a viewed month) renders the notice from `stagedExtras` (count, plus `notInLastRun` for the "run again" wording), shows `lockBlockedReason` as it does now, and replaces the lock dialog's staged list (`RunsPanel.tsx:464`, `:565-586`) with the refusal state.

## Plan review

Fresh-context adversarial review, 2026-12-03: no blockers, 2 majors, 12 minors. The reviewer verified the run engine's capture and flip, the advisory-key holders, the gate order, the live index and the file sizes as correct. Every disposition is one of the four house options.

| # | Finding | Disposition |
|---|---|---|
| 1 | MAJOR: the count could fail open (a malformed or empty result read as 0, so the lock proceeds). | **Fix now:** D2 fails closed (exactly one row with numeric `n`); the lock spec stand-in answers `{ n: 0 }` (Verification 2); test intent added. |
| 2 | MAJOR: D5b claimed the web source is not in this repo; `RunsLockCard.tsx:70` reads `confirmation.stagedOffCycleLines.length` unguarded. | **Fix now:** D5b says the key must stay, cites the file; removal is a ledger line **owner 28-15** (Done when). Old stored confirmations keep their old text: **accepted** (dummy data). |
| 3 | Step 0 writer check could not tell who holds the key; the unkeyed gaps were not stated. | **Fix now:** per-file grep, state each writer; D3 lists the gaps (enqueue unkeyed, engine read outside the key) and accepts them. |
| 4 | The refusal copy fits "Employee left" only; the engine also skips for no joining date, no salary set up, no enrolment. | **Accept with reason** (D7): XP-5 prescribes the sentence; the owner may reword it in 28-15; the run summary lists the skips. |
| 5 | The count adds a query, and a failure path, to the employee payslip read that shares `monthStatus()`. | **Accept with reason** (D4): same client and index; test intent added. |
| 6 | The helper's 500 message said "month status" on the lock route. | **Fix now:** the message is a parameter (D2). |
| 7 | Asked-month counting deviates from XP-5's "salary month"; a viewed future month would count repeat rows. | **Accept with reason** (D4); 28-15 must read `current` (Done when, release note). |
| 8 | `count` (pg) and `notInLastRun` (REST run list) are not one snapshot. | **Accept with reason** (D4): self-heals next read; the lock decides inside its own tx. |
| 9 | Stale line references. | **Fix now:** "around" and corrected numbers. |
| 10 | `bun run lint` rewrites files; `bun run start` needs a database. | **Fix now:** Verification 1 and 4 reworded. |
| 11 | Remedy sentence ambiguity ("but that month's run"). | **Fix now:** "and that month's run will pay it" (D5a); the wording is the owner's to change at 28-15. |
| 12 | The journey pins the old contract in more places than `:5322`. | **Accept with reason:** they are 28-18's (ledger ~1797), now named in the Ledger scan. |
| 13 | Test-intent gaps. | **Fix now:** added (fail closed, tenant filter, order, boundaries, payslip path). |
| 14 | The engine's flip leaves a captured amount if a line is edited or cancelled between its read and write. | **Accept with reason:** a one-transaction window already accepted in 28-9 D2 and 28-7 D4; the engine is not changed here. |

## Code Review

### 2026-12-04
Code review complete: 0 decision-needed, 9 patch (all applied), 3 defer, 5 rejected.

- [x] [Review][Patch] `StagedExtrasView` was inserted under the month-status class doc, leaving `PayrollMonthStatusView` undocumented; the comment moved back and the new view has its own field descriptions/examples. [src/payroll/dto/payroll-settings.dto.ts:55]
- [x] [Review][Patch] `canLock` and the month-status route summary still described the old lock rule; both now name staged extra payments. [src/payroll/dto/payroll-settings.dto.ts:128]
- [x] [Review][Patch] The staged count accepted a negative (reads as "nothing staged") and ignored extra rows; it now requires exactly one non-negative integer row or fails closed, and the failure message is required at every call. [src/payroll/staged-extras.ts:16]
- [x] [Review][Patch] Neither call site had a count-failure test; the lock now asserts a 500 with nothing locked, and month status asserts a 500 when only the staged query fails. [src/payroll/payroll-lock.service.spec.ts:210]
- [x] [Review][Patch] The count's SQL predicate was unpinned; the helper spec now asserts `status = 'staged'` and the tenant/month placeholders. [src/payroll/staged-extras.spec.ts:14]
- [x] [Review][Patch] The non-owner 403 matrix never included a staged month; added, so the owner check provably outranks the staged refusal. [src/payroll/lock-gate.spec.ts:34]
- [x] [Review][Patch] Month status only tested the salary month; added the asked-month count, a legacy locked month with a staged line, and the count-only failure. [src/payroll/payroll-month-status.service.spec.ts:245]
- [x] [Review][Patch] Dead `stagedLines` fixture and the stale "both counts" / journey comments removed or corrected. [src/payroll/payroll-lock.service.spec.ts:25]
- [x] [Review][Patch] An unrelated month-status validation test had been weakened during lint cleanup; restored its exception-type assertion (typed catch). [src/payroll/payroll-month-status.service.spec.ts:381]
- [x] [Review][Defer] The `status = 'staged'` filter and the applied-line non-count are only provable against a real database. **Owner: 28-18** (journey lock legs). [src/payroll/staged-extras.ts:20]
- [x] [Review][Defer] The blocking lines themselves are no longer returned (a count only), so the console cannot list which payments block the lock; 28-15 renders the notice and 28-18's journey covers the state. **Owner: 28-15.** [src/payroll/payroll-month-status.service.ts:202]
- [x] [Review][Defer] The web error-message catalog has no entry for `PAYROLL_EXTRAS_NOT_IN_RUN`, so a fallback surface would show the generic sentence. **Owner: 28-15.** [src/common/enums/error-code.enum.ts:195]

**Rejected**

- `false` — "Use the plural template for one line": the plan's copy requires the singular form for 1; both are pinned.
- `false` — "The staged sentence must outrank no-run/divisor/locked": D1 puts it last because "run again"/"run payroll first" also clear it; the plan review accepted this order.
- `false` — "`notInLastRun` should equal count before the first run": accepted deviation D4 (0 before a run exists).
- `false` — "Reword the cancel hint away from leavers": plan D7 keeps the XP-5 sentence; 28-15 may reword.
- `false` — "Keep listing the blocking lines in the confirmation": the lock refuses before it and the key must stay empty for older consoles; the list belongs in the web notice (28-15).
