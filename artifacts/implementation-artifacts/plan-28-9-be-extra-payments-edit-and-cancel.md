---
title: '28-9 — Extra payments: edit and cancel (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev'
category: 'BE'
repo: 'fenzit-be (code only, no migration)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md (story table, row 28-9)'
context:
  - 'specs/XP-4-edit-cancel-or-correct-a-line.md (BE slice): AC 1, 3, 4, 5; API contract deltas; Risks (cancel audit rolls back); fresh review F-2, F-16'
  - 'specs/XP-3-recover-money-from-an-employee.md: "removing or lowering an earning … refused the same way"'
  - 'plan-28-7-be-extra-payments-table-change-and-add.md: D3 (salary-month rule, decided: 409), D4 (`assertNoRunInProgress`), D5 (28-9 owns PATCH/DELETE; `assertEditableMonth`), D6 (copy), D8 (`offcycle-validation.ts`, `offcycle-rows.ts`), D10'
  - 'plan-28-8-be-extra-payments-recovery-rules.md: D1 (forced bonus tag), D2/D3 (`assertRecoveryFits` contract), D6, D7 (copy), D9'
  - 'plan-28-4-be-only-the-owner-locks-the-salary-month.md and plan-28-3-be-run-the-salary-month.md: `PayrollMonthStatusService.facts()`, `salaryMonthOf`, `monthLabel`'
  - 'Supabase project pnlvreaijzslfymlnoti (Fenzit-Be), SELECT-only for checks. Fenzit-dev is stale and is NOT touched.'
---

# Plan — 28-9 Extra payments: edit and cancel

**Decided 2026-12-03 (owner: "take your best decision"): 28-7 D3 = 409 with the existing code; the D3 veto below is not used, so re-target stays salary-month only. Original wording:** what status code the refusal for "not the salary month" returns (existing code `PAYROLL_NOT_SALARY_MONTH` with **409**, recommended, or 422 with a new code). This story reuses whatever 28-7 settles; it does not decide it.
**Decision made here (D3), not vetoed by the owner:** a PATCH that changes the month may only go to the **current salary month**. The console never sends `month`, so only API callers feel it. XP-4's PATCH contract lists no not-salary-month refusal at all, so this is an addition.

Status: drafted and **reviewed 2026-12-03** (fresh-context adversarial review, no blockers, 12 findings; patches folded in, see Plan review). Rewritten into the house build-ready format the same day. Build only after 28-7 and 28-8 are built and the owner says go.
Size: S-M. Also **owns the leftovers 28-7 and 28-8 deliberately left on PATCH and DELETE** (28-7 D5; 28-8 D3).

## What this story does

- **Edit re-checks every add rule.** A PATCH re-runs: sign and acknowledgment (28-8 copy), the forced `bonus` tag on a negative, a case-insensitive twin (held by the 28-7 DB index; the plain-English copy is in the 23505 catch), the month state, an active employee with an effective salary structure, and 28-8's "recovery more than pay" check.
- **Edit and cancel refuse while a payroll run is queued or running** for any month they touch (409 `PAYROLL_RUN_IN_PROGRESS`), with nothing changed.
- **Re-target rule.** A PATCH that changes the month may only go to the current salary month; a locked target is refused first.
- **Applied is immutable, in plain English.** Edit and cancel on a paid line answer 422 "This payment is already on the {Month} payslips. To fix it, add a new line in {salary month}."
- **Cancel is audited in the same transaction.** `payroll.offcycle_cancelled` now carries the employee as its target and `{ id, membershipId, month, label, amount, tag }`. A failed audit rolls the cancel back (intended for a hard delete).
- **Cancel re-checks recoveries.** Cancelling a positive line that would leave existing recoveries above gross is refused 422 `RECOVERY_MORE_THAN_PAY`, with its own plain copy (28-8 D3 leftover).
- **The file is split.** `update` and `remove` move out of `payroll-offcycle.service.ts` into two new injectable services (pure move first), so no file passes about 300 lines.

Nothing is visible to the owner yet (28-13 is the Extra Payments tab). Release order: BE 28-8 -> **BE 28-9** -> 28-10. Copy and rule changes only; no contract shape change except one 409 code on cancel.

## Rules for the build agent

1. Work only in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be`. Touch nothing else, including every file under `artifacts/`.
2. Bun only (`bun run ...`). Never npm, yarn or pnpm. Never commit `bun.lock`.
3. **Do not write new tests.** House rule: build, the owner confirms it works, then tests. The only spec edits allowed are the pure move in T1 and the changed expectations listed in Verification 2.
4. Do not commit or push. Do not edit `sprint-status.yaml`. The owner commits after `/bmad-code-review`.
5. Ponytail style: the smallest change that does exactly what is listed. No extra refactors or renames.
6. Keep every file under about 300 lines (the two new services land near 230 and 110).
7. NestJS and pg APIs: use only what the repo already uses (`HttpException`/`ConflictException`/`NotFoundException`/`UnprocessableEntityException` from `@nestjs/common`, `tx.query` on the pg `PoolClient`). If anything new is needed, look it up in Context7 first and say so.
8. User-facing copy says "Employee", never "Technician". Internal ids (`technician`, `technicianApp`) stay.
9. If a Find text, line anchor or named symbol is not where this plan says, **stop and report**. Do not improvise. 28-7 and 28-8 are not built when this plan is written, so those names are taken from their plans; Step 0 checks them.

## Ledger scan (house rule)

`deferred-work.md` was scanned on 2026-12-03 for 28-9, 28-11, `payroll-offcycle`, `off-cycle-lines`, "edit and cancel", `assertEditableMonth` and `payroll-lock.service`.

| Ledger item | Decision |
|---|---|
| Line ~1797 (and the same text under "Deferred from: Epic 28 payroll backend"): `test/payroll-journey.e2e-spec.ts` still pins the old contract. **Owner: 28-18.** | Not fixed here. The 28-18 entry gets a note (orchestrator, Done when) that the journey must also cover these edit/cancel refusals. The suite skips without a real DB, so nothing goes red. |
| Line ~1293 (23-9 notes, RESOLVED) | Nothing owed here. |
| Line ~1302 (off-cycle writes not in the console; BE half stale, fixed by 28-7 D9) | The web half is 28-13's. Nothing owed here. |
| The stale lock copy "stage it as an off-cycle line on the NEXT open month" at `payroll-lock.service.ts:185` (asserted by the journey at `test/payroll-journey.e2e-spec.ts:5322`, `toContain('off-cycle')`) | **Not in the ledger today.** It contradicts 28-7's rule (extra payments go to the salary month). Owner **28-11** (the lock refusal story). Not touched here. The orchestrator adds a ledger line naming 28-11 (see Review row 5). |
| No other entry names 28-9, edit or cancel. | None owned here. |

## Decisions (with reasons)

| # | Decision | Reason |
|---|---|---|
| D1 | **Move `update` and `remove` out of `payroll-offcycle.service.ts`** into two injectable services: `PayrollOffCycleUpdateService` in `offcycle-update.service.ts` (~230 lines with the new rules) and `PayrollOffCycleCancelService` in `offcycle-cancel.service.ts` (~110). Each takes only `SupabaseClientFactory`, `PgPoolFactory` and `PayrollMonthStatusService`. The controller injects all three services; `payroll.module.ts` gains two providers. Shared validators stay plain functions in `offcycle-validation.ts` and `offcycle-rows.ts` (no circular import). The original service drops to about 200 lines. The unused `PayrollLockService` injection (today `payroll-offcycle.service.ts:63`, referenced nowhere else in the file) is dropped from the original too, if Step 0 confirms it is still unused. (Review #6) | House ~300-line rule; 28-7 D8 left the service near 440 on this promise. |
| D2 | **Run in progress** (XP-4 AC 4): update and cancel take the advisory key(s) for the affected month(s) and refuse a `queued` or `running` run for **any** of them with 409 `PAYROLL_RUN_IN_PROGRESS`, through 28-7's `assertNoRunInProgress(tx, tenantId, month)` (28-7 D4 now extracts it by that name). Update locks source and target months, sorted (the only multi-key taker, so no cycle), and checks both. Same wording as 28-7. **Accepted race (review #8):** run enqueue takes no advisory key, so an edit can pass the check just before a run row commits and still commit after the engine's unkeyed read; the engine's flip is by id and status, so the line could flip to applied while the payslip carries the old amount. The window is one edit transaction; accepted, same reasoning as 28-7 D4. A wedged `queued`/`running` run blocks edit and cancel until a re-run reclaims it. | 28-7 D5 handover; XP-4 AC 4 / F-2. |
| D3 | **Re-target rule.** "Changes the month" means exactly `dto.month !== undefined && dto.month !== line.month`. Such a PATCH must target the current salary month (code and status as 28-7 D3 settles it, **inheriting its open owner question**; the refusal builder and sentence are reused from 28-7 as they are). A locked target is refused first with `PAYROLL_MONTH_LOCKED`. A PATCH without a month change only needs its own month unlocked. The old today/first-month rule and `assertEditableMonth` are deleted (T2). **Corrected premise (review #5):** the lock does **not** yet refuse while a staged line exists (that is 28-11), and `salaryMonthOf` is the oldest unlocked month, so no staged line can sit in an unlocked month older than the salary month. Real strays are lines in a **locked** month (possible until 28-11) and lines in a month **after** the salary month (pre-28-7 data). So edit or cancel in place on a line in a locked month gives 409 locked, and the only remedy is re-target to the salary month; a line in a later month stays editable in place. | XP-4 + S4; the orphan remedy survives. |
| D4 | **Edit re-validates every add rule:** sign + acknowledgment (28-8 copy), forced `bonus` tag on a negative (28-8 D1), case-insensitive duplicate (held by the DB index; the 23505 catch carries the plain copy naming employee, reason and month, same as add), month state, active employee with an effective structure, and `assertRecoveryFits` with 28-8's exact contract (`{ excludeLineId?, add? }`, paise result). Call pattern, as 28-8 T4 wires it: same employee and month before and after -> one check with this line replaced by its new amount; otherwise two checks, the target with the line added and the source with it excluded (28-8 D3 limits when the source is checked; this story does not re-derive that). 28-8 already wires this into `update`; the pure move (T1) carries it, and T2 only fixes its **order** (after the run-in-progress check) and its inputs (the fresh, locked in-tx values). (Conscious deviation, review #9: XP-4 asks for a case-insensitive uniqueness pre-check; the DB index plus the 23505 catch is used instead because a pre-check races. It needs the 28-7 migration live first, which the deploy order already requires.) | XP-4 AC 1; 28-8 D3. |
| D5 | **Cancel re-check (28-8 D3 leftover):** cancelling a **positive** line that would leave existing recoveries above gross is refused 422 `RECOVERY_MORE_THAN_PAY` via `assertRecoveryFits` (`excludeLineId`, no `add`). A negative line leaving only lowers recoveries and is never checked. It gets its **own plain copy** (review #4): "Cancelling this would leave {Name}'s recoveries bigger than their pay for {Month}. Cancel or reduce a recovery first." The cancel service catches the helper's 422 by `error_code` and rethrows it with this copy (28-8's contract has no copy parameter; Step 0 says to use one if 28-8 built it). Note for 28-13: the admin cancels recoveries before the earning they rely on. | XP-3 "removing ... an earning ... refused the same way." |
| D6 | **Applied is immutable, plain copy** (edit and cancel, pre-tx and in-tx): 422 "This payment is already on the {Month} payslips. To fix it, add a new line in {salary month}." `{Month}` is the line's month and `{salary month}` is `facts(tenantId).salaryMonth`, both through `monthLabel` ("November 2026"). The salary month is read **once, pre-tx**; the in-tx Applied refusal reuses that string. | XP-4 AC 3 / S2. |
| D7 | **Cancel is rebuilt around an in-tx locked re-read** (review #1, #2). One explicit order for edit and cancel (review #8): pre-tx cheap checks (404, Applied 422, validation; the salary month read once pre-tx from `facts()`, never `facts()` or a clock read inside the tx, the pool is small) -> in tx: sorted advisory keys -> **`select ... for update` re-read** joined to `memberships` for `user_id`, plus `amount` and `tag` (404; Applied 422 using the pre-tx salary-month string; `OFFCYCLE_LINE_CHANGED` if month or employee differ from the pre-read) -> target locked 409 -> run in progress 409 -> recovery 422 -> `update`/`delete ... returning` -> audit. Without the re-read a re-target committing first makes cancel check and audit the wrong month, and a line flipped to applied answers a 404 instead of the Applied copy. **Cancel audit (F-16):** use the house `insertAuditRows(tx, logger, { actorUserId, tenantId, action: 'payroll.offcycle_cancelled', targetUserIds: [employeeUserId], details })` from `src/common/members/audit-rows.ts` (signature verified 2026-12-03: `tx: PoolClient`, `logger: { error }`, entry as shown; one insert reproducing `write_audit_row`'s guards, throws the house 500 on failure), **not** the SQL function (it raises raw pg errors nothing maps; the payroll module avoids database functions). Details `{ id, membershipId, month, label, amount, tag }`, built from the **returned deleted row**. A failed audit rolls the cancel back (stated in the Swagger note). The edit audit stays post-commit best-effort (`writeAuditRow`) with old/new pairs; the asymmetry is accepted. | XP-4 touch-points and Risks. |
| D8 | Other copy in this path moves from "off-cycle line" to "extra payment" with names (XP-1 F-9 follow-through): not found -> "No extra payment with that id in your company" (404, no leak, same for cross-company ids); re-targeted while editing -> "This extra payment was changed while you were editing it. Reload it and try again."; locked -> "{Month} is locked."; duplicate -> `{Name} already has an extra payment called "{label}" for {Month}` (28-7 D6 wording; Name from the validated employee, label as trimmed, Month the target month). | Plain English; finishes the grep gate left by 28-7 T7. |
| D9 | No new tables, no migration, no new response fields. `OFFCYCLE_LINE_CHANGED` kept. | Smallest complete change. |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
ls src/payroll/offcycle-validation.ts src/payroll/offcycle-rows.ts src/payroll/offcycle-gross.ts
grep -rn "export.*assertNoRunInProgress" src/payroll
grep -rn "export.*assertRecoveryFits" src/payroll
grep -rn "assertEditableMonth" src | grep -v spec
grep -n "assertRecoveryFits\|assertNoRunInProgress\|assertEditableMonth\|facts(" src/payroll/payroll-offcycle.service.ts
grep -c "RECOVERY_MORE_THAN_PAY" src/common/enums/error-code.enum.ts
grep -n "lockService" src/payroll/payroll-offcycle.service.ts
grep -n "export async function insertAuditRows" src/common/members/audit-rows.ts
grep -n "async facts(" src/payroll/payroll-month-status.service.ts
wc -l src/payroll/payroll-offcycle.service.ts src/payroll/payroll-offcycle.service.spec.ts src/payroll/payroll-offcycle.controller.ts src/payroll/payroll.module.ts
grep -n "^  async update\|^  async remove\|^  async create\|^  async list" src/payroll/payroll-offcycle.service.ts
```

Paste all output in the hand-back under "Before". Expected:

- `offcycle-validation.ts`, `offcycle-rows.ts` and `offcycle-gross.ts` exist (28-7 and 28-8 built). `assertNoRunInProgress(tx, tenantId, month)` and `assertRecoveryFits(tx, tenantId, membershipId, month, { excludeLineId?, add? })` are exported (28-7 D4; 28-8 D3). `assertEditableMonth` exists once, in `offcycle-validation.ts`, used only by `update`. `RECOVERY_MORE_THAN_PAY` count is at least 1. `update` already calls `assertRecoveryFits` for the target and the source (28-8 T4). `insertAuditRows` and `facts(` are present.
- **If any of `assertNoRunInProgress`, `assertRecoveryFits`, `offcycle-validation.ts` or `offcycle-rows.ts` is missing, STOP and report:** 28-7 and 28-8 must be built first.
- Read the built `assertRecoveryFits`. Note: 28-8's helper returns `null` when the month holds no negative line; callers treat `null` as "check passes". Report (do not decide) two things: whether it has a copy parameter (D5), and whether the "only when a negative line is in play" skip (28-8 D2) lives inside the helper or in the callers. If it lives in the callers, the cancel service applies the same skip before calling it.
- Reference counts on **today's** code (2026-12-03, before 28-7/28-8): service 599 lines, spec 592, controller 138, module 74. `update` at `:180-343`, `remove` at `:350-413`, update's duplicate catch at `:303-309` (create's is `:111-117`). After 28-7 these move; report the new numbers and carry on if the symbols are present.
- `lockService` appears only in the constructor, or not at all (D1). If it is used, leave it in the original service and report.

Stop conditions: any symbol above is absent; `update` does not contain the 28-8 recovery calls; the 28-7 refusal for a non-salary month is not a reusable function (report its name; do not copy its sentence by hand); either new file would pass ~300 lines.

## Edits

All paths are in `src/payroll/` unless stated. Symbols and shapes, not pasted blocks, because 28-7/28-8 change the surrounding text. Anchor on the symbol; the current line numbers are given for orientation.

### Group T1 — pure move (no behaviour change), build and suites green before T2

**A1.** Create `offcycle-update.service.ts`: `@Injectable() export class PayrollOffCycleUpdateService` with `constructor(supabaseFactory, pg, monthStatus)` and the current `update(user, id, dto)` body moved verbatim (today `:180-343`, plus whatever 28-7/28-8 changed in it). Private helpers it uses become imports from `offcycle-validation.ts` / `offcycle-rows.ts` (already plain functions after 28-7 D8). Its own `Logger(PayrollOffCycleUpdateService.name)`.

**A2.** Create `offcycle-cancel.service.ts`: `PayrollOffCycleCancelService` with `constructor(supabaseFactory, pg, monthStatus)` and `remove(user, id)` moved verbatim (today `:350-413`).

**A3.** `payroll-offcycle.service.ts`: delete `update` and `remove` and any import left unused by that (`ConflictException`, `NotFoundException` only if `create` no longer uses them; `PoolClient`, etc.). Drop the unused `lockService` constructor parameter and its import if Step 0 confirmed it unused.

**A4.** `payroll-offcycle.controller.ts`: inject `PayrollOffCycleUpdateService` and `PayrollOffCycleCancelService` beside `PayrollOffCycleService`; `update(...)` calls `this.updateService.update(user, id, dto)` and `remove(...)` calls `this.cancelService.remove(user, id)`. Routes, decorators and Swagger unchanged in T1. Update the class comment (`:25-30`) only in T5.

**A5.** `payroll.module.ts`: import both classes and add them to `providers` after `PayrollOffCycleService`. No new imports of modules.

**A6.** Specs: move the `update` cases (`payroll-offcycle.service.spec.ts` `:388-519`, plus the OFFCYCLE_LINE_CHANGED case `:530-547`; the list cases `:369-386` and `:521-528` stay) into `offcycle-update.service.spec.ts` and the cancel cases (`:549-591`) into `offcycle-cancel.service.spec.ts`. The `build()` stand-in lives inside the one `describe` (`:58-217`); extract it, with `lineRow`, `errorOf`, `adminUser` and the id constants, into `offcycle-test-builder.ts` (not a `.spec.ts` file, so jest does not run it), imported by all three specs. The service passed to `build()` gets the new constructor shape. No assertion is changed or removed in T1. If extracting the stand-in would need an assertion change, **stop and report**.

Exit gate for T1: `bun run build`, `bun run lint` and `bun run test -- src/payroll` all green. Delete `assertEditableMonth` only in T2.

### Group T2 — the rules (`offcycle-update.service.ts`, `offcycle-cancel.service.ts`, `offcycle-validation.ts`)

**B1. Update, pre-tx** (order): `requireTenant`; read the line with the admin client (columns as 28-7 left them, including `acknowledged`/`updated_at`); not found -> 404 `RESOURCE_NOT_FOUND`, "No extra payment with that id in your company"; `facts = await this.monthStatus.facts(tenantId)` **once**; Applied -> 422 (D6, `validationError`); amount, label and acknowledgment checks and the forced tag (28-8 functions); `monthChanged = dto.month !== undefined && dto.month !== line.month`; if `monthChanged`: `facts.lockedMonths.has(target)` -> 409 `PAYROLL_MONTH_LOCKED` "{Month} is locked." **first**, then `target !== facts.salaryMonth` -> the 28-7 D3 refusal (reuse its function). Then the employee/structure validation (`validateTarget`'s employee part; after 28-7 it carries no month rule). The `tenantToday` clock read stays out of the tx.

**B2. Update, in tx:** keys for `[...new Set([line.month, target])].sort()` (exclusive, as today); fresh read:

```sql
select l.status, l.month, l.membership_id::text as membership_id, l.amount::text as amount, l.tag,
       m.user_id::text as user_id
  from public.payroll_off_cycle_lines l
  join public.memberships m on m.id = l.membership_id
 where l.id = $1::uuid and l.tenant_id = $2::uuid
   for update of l
```

Then, in this order: zero rows -> 404 (D8 copy); `status !== 'staged'` -> 422 Applied (D6, pre-tx salary-month string); month or membership differ from the pre-read -> 409 `OFFCYCLE_LINE_CHANGED` (D8 copy); target month locked in tx (replaces `assertMonthUnlocked`, "{Month} is locked.") ; `assertNoRunInProgress` for each key month, sorted; the 28-8 recovery calls (target, then source when 28-8 D3 says so), fed the **fresh** `amount`/`tag` and the resulting amount; `update ... returning` (same column list as 28-7, `acknowledged = amount < 0`, `tag` from the 28-8 forced-tag function). The unique-violation catch (today `:303-309`) answers 409 `DUPLICATE_RESOURCE` with the D8 duplicate copy.

**B3. Update, after commit:** `writeAuditRow(... 'payroll.offcycle_updated' ...)` with the old/new pairs, as today (best-effort). `return toView(updated, employee.name)`.

**B4. Cancel, pre-tx:** `requireTenant`; admin read of the line; 404 (D8); `facts()` once; Applied -> 422 (D6).

**B5. Cancel, in tx:** the one month key (exclusive); the same fresh `for update of l` select joined to `memberships` as B2; then 404 (D8), Applied 422, month/employee changed -> `OFFCYCLE_LINE_CHANGED`, month locked -> 409 `PAYROLL_MONTH_LOCKED` "{Month} is locked.", `assertNoRunInProgress` for the month; **if the fresh amount is > 0** (and any 28-8 D2 skip applies): `assertRecoveryFits(tx, tenantId, membershipId, month, { excludeLineId: id })`, through the new helper `rethrowRemovalRefusal(error, name, month): never` in `offcycle-rows.ts` (it catches the helper's `RECOVERY_MORE_THAN_PAY` by `error_code` and rethrows 422 with the D5 copy; Name from the joined user, Month via `monthLabel`; any other error is rethrown unchanged). Story 28-10's group cancel imports the same helper, so it is built here, once; then

```sql
delete from public.payroll_off_cycle_lines
 where id = $1::uuid and tenant_id = $2::uuid and status = 'staged'
returning id, membership_id::text as membership_id, month, label, amount::text as amount, tag
```

zero rows -> the same 404 (cannot normally happen after the locked read). Then `insertAuditRows(tx, this.logger, { actorUserId: user.userId, tenantId, action: 'payroll.offcycle_cancelled', targetUserIds: [userId], details: { id, membershipId, month, label, amount: Number(amount), tag } })` inside the same `withTransaction` callback. Delete the post-commit `writeAuditRow` call in `remove`.

**B6. Delete `assertEditableMonth`** from `offcycle-validation.ts`, with its imports, and remove any now-unused helper (`tenantToday`, month-bound parts) only if the grep shows no other caller.

### Group T3-T5 — copy, Swagger, DTO text

**C1.** All the D8 strings in the two new services, via `monthLabel` from `src/common/month-label.ts` for every `{Month}`. No message in the edit or cancel path still contains "off-cycle line".

**C2.** `payroll-offcycle.controller.ts` Swagger on PATCH and DELETE: PATCH 422 "Applied (plain copy naming the salary month), a rule refusal (sign, acknowledgment, no structure, not an active employee, recovery more than pay), or a month change to a month that is not the salary month (the 28-7 D3 status)"; PATCH 409 adds `PAYROLL_RUN_IN_PROGRESS`; DELETE 422 "Applied, or cancelling would leave recoveries above pay (`RECOVERY_MORE_THAN_PAY`)"; DELETE 409 `PAYROLL_MONTH_LOCKED` or `PAYROLL_RUN_IN_PROGRESS` or `OFFCYCLE_LINE_CHANGED`; DELETE description says "the audit row is written in the same transaction; if it cannot be written the cancel is rolled back". Update the class comment (`:25-30`) to say PATCH re-targets only to the salary month. Do not touch the `:76` list summary (it matches the grep gate but is the list's wording; 28-7 or the web story owns it).

**C3.** `RECOVERY_MORE_THAN_PAY` doc comment in `error-code.enum.ts`: add "also on cancelling a positive line" (one sentence).

## Verification (the build agent runs these and pastes the output)

1. **Build, lint, format.** `bun run build`, `bun run lint`, `bun run format:check`. All clean; paste the tails. `wc -l` the two new services, the original service, the three spec files and the test builder: all under about 300 (the original spec is allowed to shrink).
2. **Specs.** `bun run test -- src/payroll`. Paste the summary. Expectations that change **in the same change** (28-7 D10 rule), nothing else:
   - the cancel audit asserted through `rpcCalls[0]` (`payroll-offcycle.service.spec.ts:561`): now an `insert into public.audit_log` through the tx stand-in, which therefore gains a handler for the join/`for update` re-read and the audit insert;
   - the Applied copy cases (`:411-426` "already sits on", and `:564-573` "cannot be cancelled") and the not-found copy;
   - the `update` stand-in answers the extra `payroll_runs` and recovery queries 28-7/28-8 introduced.
   The old month-rule cases named in 28-7 D10 (`:294`, `:304`) are **create** cases and 28-7's. Never remove or weaken an assertion; report each edit with `file:line`.
3. **Grep checks (paste counts).** `grep -rn "off-cycle line" src/payroll --include='*.ts' | grep -v spec` shows no message returned by the edit, cancel or create paths. Expected survivors: `payroll-offcycle.controller.ts:76` (list summary), `payroll-lock.service.ts:53` and `:185` (28-11), engine and `offcycle-math.ts` comments. `grep -rn "assertEditableMonth" src` -> no output. `grep -n "write_audit_row\|writeAuditRow" src/payroll/offcycle-cancel.service.ts` -> no output.
4. **Module wiring.** `grep -n "PayrollOffCycle" src/payroll/payroll.module.ts` shows three services. Boot once (`bun run start` for a few seconds) and paste the "Nest application successfully started" line.
5. **Live smoke** (dummy data; needs 28-7 and 28-8 **deployed**; token from `bun run super token`). Only with the owner's go. Insert any dummy run row through Supabase MCP only if the owner allows writes; otherwise skip the `queued` leg and say so.
   - edit reason/amount of a staged line -> 200, and the audit shows old/new;
   - edit to a twin label in another letter case -> 409 with the plain duplicate copy;
   - edit with `month` != salary month -> the 28-7 D3 refusal; a locked target -> 409 locked;
   - edit with a `queued` run row -> 409 `PAYROLL_RUN_IN_PROGRESS`, nothing changed (remove the dummy row afterwards);
   - cancel -> 204, and an audit row exists with `membershipId`, `tag` and the employee as its target;
   - Applied line edit and cancel -> 422 naming the salary month; another company's id -> 404 with the missing-id copy;
   - cancel of an earning that strands a recovery -> 422 with the removal copy.
6. **Find-check.** Confirm in the hand-back that every symbol anchor above matched.

## The owner's manual check (after the build, before tests are written)

Run the backend locally against Fenzit-Be (or deploy it) and use Swagger at `/api/docs` as a company admin. You need an employee with a salary set up and one staged extra payment in the current salary month.

1. **Fix a staged payment.** `PATCH /payroll/off-cycle-lines/{id}` with a new `amount` -> 200. Open the History tab (or `GET /payroll/audit`): "Extra payment updated" shows the old and new amount.
2. **Same reason, different capital letters.** Add a second payment for the same employee, then PATCH it to the first one's reason in other capitals -> 409 saying the employee already has an extra payment with that reason for that month.
3. **Recovery rules still hold on edit.** PATCH a payment to a negative amount without `acknowledged` -> 422 asking for the confirmation. PATCH a recovery above the employee's monthly pay -> 422 "The most you can recover ... is ₹...".
4. **Move to another month.** PATCH with `month` set to a month that is not the salary month -> refused (status as the owner settled for 28-7). Locked month -> 409 "{Month} is locked."
5. **Payroll running.** While a salary run for the month is in progress (or with a test run marked queued), try to PATCH and DELETE -> 409 "Payroll is running for {Month}. Try again once it finishes." Nothing changes.
6. **Cancel.** `DELETE` a staged payment -> 204. History shows "Extra payment cancelled" with the employee, reason and amount.
7. **Cancel that would leave a recovery too big.** Employee with a positive extra payment and a recovery that only fits because of it: cancel the earning -> 422 "Cancelling this would leave {Name}'s recoveries bigger than their pay for {Month}. Cancel or reduce a recovery first." Cancel the recovery first, then the earning works.
8. **A paid payment.** After a run has paid a line, PATCH or DELETE it -> 422 "This payment is already on the {Month} payslips. To fix it, add a new line in {salary month}."
9. **Someone else's company.** Use an id from another company -> 404 "No extra payment with that id in your company", the same as for a made-up id.

## Intended tests (named only; written after the owner confirms it works)

Test-writing mindset: requirement behaviour, boundaries, failure paths, races, permissions. Fix the code, never weaken an assertion.

- **Tenant isolation:** another company's line id -> 404 with the missing-id body on PATCH and DELETE; a foreign `membershipId` in a PATCH -> 422 "not an active employee", never 404.
- **Month position:** a line in a month after the salary month stays editable in place; re-target from a locked month to the salary month works; edit and cancel in place in a locked month give 409.
- **Cancel races:** a re-target committing first (cancel sees `OFFCYCLE_LINE_CHANGED`); a run flipping the line to applied first (Applied copy, not 404).
- **Edit, each rule once:** amount zero, negative without acknowledgment, forced bonus, twin label case-insensitive, inactive employee, no structure, recovery over gross; a reason-only edit of a recovery does not re-ask; month change to a non-salary month refused; month change to the salary month works.
- **Run in progress** (`queued`, `running`) refuses edit and cancel, nothing changed, source **and** target month both checked; `completed` does not block.
- **Cancel:** staged removed and the audit row written in the same transaction; audit failure rolls the delete back; Applied refused with the plain copy; locked month refused; cancelling a positive line that strands recoveries refused with the removal copy; cancelling a recovery is never refused for that reason.
- **Concurrency:** edit vs cancel on the same line, edit vs run enqueue; double-submit PATCH.
- **Move regression:** the controller routes and Swagger still match.

## Hand-back from the build agent

- Step 0 output ("Before": both `git status` outputs, symbol greps, `wc -l`, the two reported facts about `assertRecoveryFits`).
- Each of A1-A6, B1-B6, C1-C3 marked "done" or "stopped: <why>".
- Verification 1-6 output, and every changed spec expectation (`file:line`, with the kind).
- Anything surprising, including every place where 28-7/28-8 differed from their plans.

## Done when

- All edits are in and verification 1-6 is clean.
- The owner has run the manual check and confirms it works.
- Orchestrator, not the build agent: sprint-status updated and each submission recorded as the house rules say; the "28-9 owns PATCH/DELETE" note removed from the 28-7 plan Risks; the 28-18 journey entry (ledger ~1797) gets a note that `payroll-journey.e2e-spec.ts` must cover these refusals; a ledger line naming **28-11** for the stale lock copy at `payroll-lock.service.ts:185` and the journey assertion at `:5322`.
- Then the intended tests, `/bmad-code-review`, and a commit in fenzit-be, each only with the owner's consent.

## Release note

Backend only; no migration and no app release. **Deploy order:** BE 28-7 (migration first, then code) -> BE 28-8 -> **BE 28-9** -> 28-10. This story needs the 28-7 case-insensitive unique index live (the duplicate catch relies on it) and 28-8's helper live. Contract shape does not change; the only new response is the 409 `PAYROLL_RUN_IN_PROGRESS` on PATCH and DELETE, and a 422 on DELETE. Until 28-13 ships there is no console that calls these.

For the orchestrator: 28-13 shows the BE copy verbatim, offers "Fix with a new line" on an Applied row, and cancels recoveries before the earning they rely on.

## Plan review

Fresh-context adversarial review, 2026-12-03: no blockers, 12 findings. The reviewed memo carried `(review #N)` markers for seven of them (#1, #2, #4, #5, #6, #8, #9); findings #3, #7, #10, #11 and #12 are **not tagged in the reviewed text** and the original review output is not in the repo, so their wording could not be rebuilt and is not invented. If the orchestrator holds the transcript, add them. Every disposition below is one of: fix now, ask owner, accept with reason, ledger with owner.

| # | Finding | Disposition |
|---|---|---|
| 1 | Cancel decided and audited from a pre-tx read; a concurrent re-target makes it check the wrong month. | **Fix now:** D7 in-tx `for update` re-read, `OFFCYCLE_LINE_CHANGED`, audit from the returned row. |
| 2 | A line flipped to applied between read and tx answered 404 instead of the Applied copy. | **Fix now:** D7, Applied 422 in tx from the pre-tx salary-month string. |
| 3 | Not tagged in the reviewed text. | Orchestrator to supply; nothing assumed. |
| 4 | Cancelling an earning reused the add-time recovery copy, which does not fit. | **Fix now:** D5 own removal-case copy; B5 catches the helper's 422 by code. |
| 5 | Premise error: the lock does not yet refuse while a staged line exists, so "no stranded lines" is false until 28-11. | **Fix now:** D3 corrected (strays = locked month or later than salary month; remedy = re-target). **Ledger, owner 28-11:** stale remedy copy at `payroll-lock.service.ts:185` (journey asserts it at `test/payroll-journey.e2e-spec.ts:5322`), added by the orchestrator (see Done when). |
| 6 | `update` and `remove` would leave the service over 300 lines. | **Fix now:** D1 and group T1 (two files, pure move first). |
| 7 | Not tagged in the reviewed text. | Orchestrator to supply; nothing assumed. |
| 8 | Run-enqueue takes no advisory key, so an edit can pass the check and commit after the engine's read; plus an unstated check order. | **Accept with reason** (D2): one-transaction window, same reasoning as 28-7 D4. **Fix now:** the explicit order in D7 and B1-B5. |
| 9 | XP-4 asks for a case-insensitive pre-check; the plan uses the DB index and the 23505 catch. | **Accept with reason** (D4): a pre-check races; the index is authoritative and the deploy order already puts 28-7 first. |
| 10 | Not tagged in the reviewed text. | Orchestrator to supply; nothing assumed. |
| 11 | Not tagged in the reviewed text. | Orchestrator to supply; nothing assumed. |
| 12 | Not tagged in the reviewed text. | Orchestrator to supply; nothing assumed. |

Other items the reviewed memo recorded, with their disposition:

| # | Item | Disposition |
|---|---|---|
| A | The edit audit stays post-commit best-effort while the cancel audit is in-tx. | **Accept with reason:** a failed audit on an edit changes nothing irreversible; cancel is a hard delete, so its audit must not be lost (XP-4 Risks). |
| B | Rollback-on-audit-failure blocks cancels with the house 500 if the audit insert breaks. | **Accept with reason:** deliberate; stated in the Swagger note (C2). |
| C | Re-target to a non-salary month: inherits the 28-7 D3 owner question (409 vs 422); and the 28-7 sentence reads "added" not "moved". | **Ask owner** (already open on 28-7 D3, repeated at the top). The sentence reuse is accepted: no new copy is invented here; the owner may want an edit-specific sentence at the same decision. |
| D | D3 veto: re-target restricted to the salary month; XP-4 lists no such refusal. | **Decided:** not vetoed, stays. |
| E | A wedged `queued`/`running` run blocks edit and cancel until a re-run reclaims it. | **Accept with reason:** same as month status and 28-7 D4. |
| F | Journey e2e (`test/payroll-journey.e2e-spec.ts`) needs these refusals. | **Ledger, owner 28-18** (entry ~1797, note added by the orchestrator). |
| G | Web actions menu, confirm dialog, "fix with a new line". | **Ledger, owner 28-13** (epic row). |

**Corrections made while rewriting (verified against the code and sibling plans on 2026-12-03):**

1. The duplicate catch in `update` is at `payroll-offcycle.service.ts:303-309` (the memo said `:333`, which is the audit block).
2. The spec ranges were approximate: the `update` cases are `:388-519` and `:530-547`, the cancel cases `:549-591`, and the shared `build()` stand-in is inside the single `describe` (`:58-217`), so the move needs the extracted `offcycle-test-builder.ts` (A6).
3. The memo said the changing update expectations were "the old month rule/copy cases ~:416-470". The `update` cases do not assert the old month rule; the month-rule cases are the **create** cases at `:294` and `:304` (28-7's). The `update` expectations that change are the Applied/not-found copy (`:411-426`) and the cancel audit assertion (`:561`). The edit audit assertion (`:408`, `rpcCalls`) keeps working because the edit audit stays `writeAuditRow`.
4. The memo said 28-7 must be edited to extract `assertNoRunInProgress`; the current 28-7 plan (D4) already does. No 28-7 edit is owed.
5. The grep gate: `off-cycle line` also matches `payroll-offcycle.controller.ts:76`, `payroll-lock.service.ts:53` and `:185`, and engine comments, none of which this story changes (listed in Verification 3).
6. The memo's "journey e2e asserts it at ~:5322" is right and checked: `test/payroll-journey.e2e-spec.ts:5322` is `expect(String(lockBody.confirmation['remedy'])).toContain('off-cycle')`.
7. 28-4 is already built in the repo (`lock-gate.ts`, `payroll-owner.ts` exist; the lock service is 265 lines), so the stale lock copy at `:185` is the 28-4 text, not pre-28-4 text.
8. `epics.md` has no per-story section for 28-9, only the story-table row, so the front-matter `story` link points at the row.
9. The stale lock copy is not in `deferred-work.md` and the 28-11 epic row does not mention it; the orchestrator adds a ledger line (Done when) so 28-11 actually owns it.

## Code Review

### 2026-12-04
Code review complete: 0 decision-needed, 10 patch (all applied), 3 defer (28-13/28-14, 28-18), 6 rejected.

- [x] [Review][Patch] `assertEditableMonth` (and the payroll-local `tenantToday` only it used) survived the move as dead code carrying the retired future-month rule; deleted, with its imports. [src/payroll/offcycle-validation.ts:56]
- [x] [Review][Patch] PATCH's Swagger listed the not-salary-month refusal under both 422 and 409 while the service answers 409; the 422 text no longer claims it. [src/payroll/payroll-offcycle.controller.ts:115]
- [x] [Review][Patch] DELETE's contract omitted that the audit is now in-transaction, so a failed audit surfaces as the house 500 and rolls the delete back; documented. [src/payroll/payroll-offcycle.controller.ts:151]
- [x] [Review][Patch] The acknowledgment rule keyed on "no amount sent", so re-sending an unchanged recovery re-asked; it now keys on an amount CHANGE, matching its documentation, and the fresh result is re-validated in the tx so a concurrent flip to negative cannot manufacture consent. [src/payroll/offcycle-update.service.ts:86]
- [x] [Review][Patch] The edit audit's `old` block came from the stale pre-read, misattributing a concurrent amount/label change to this edit; it now comes from the locked fresh row. [src/payroll/offcycle-update.service.ts:160]
- [x] [Review][Patch] The cancel audit's details came from the pre-delete read while the deleted row was discarded; it now describes the row actually deleted. [src/payroll/offcycle-cancel.service.ts:129]
- [x] [Review][Patch] The jest test builder was compiled into the production build (dist shipped it); added to `tsconfig.build.json`'s exclude and verified absent from dist. [tsconfig.build.json:3]
- [x] [Review][Patch] The shared test fake answered run lookups for every month and returned a one-column delete row; run rows are now month-aware and the delete returns the real column set, so the new assertions can fail. [src/payroll/offcycle-test-builder.ts:107]
- [x] [Review][Patch] `RECOVERY_MORE_THAN_PAY`'s doc and the list summary still described only the old surface; both updated (cancel sentence; "extra payments"). [src/common/enums/error-code.enum.ts:190]
- [x] [Review][Patch] Tests restored or added: in-tx lock on an in-place edit, foreign membership (422 not 404), a run in the source month, a run in an untouched month, the moved-employee bound parameters, a concurrent employee change on both routes, the cancel key's month, the cancel audit details, the acknowledgment family, zero, and the full-row recovery resend. [src/payroll/offcycle-update.service.spec.ts:120]
- [x] [Review][Defer] "A failed audit rolls the cancel back" is only true of a real transaction; the fake has no rollback. **Owner: 28-18** (real-DB journey). [src/payroll/offcycle-cancel.service.ts:140]
- [x] [Review][Defer] The real-DB journey still asserts the old applied/cancel copy (`already sits on`, `cannot be cancelled`). **Owner: 28-18** (ledger line 1797). [test/payroll-journey.e2e-spec.ts:4937]
- [x] [Review][Defer] The removal refusal drops the computed maximum ("Cancel or reduce a recovery first"); naming the number is a wording call shared with 28-14. **Owner: 28-13/28-14.** [src/payroll/offcycle-rows.ts:39]

**Rejected**

- `false` — "An in-place edit of a line in a non-salary month should be refused": plan D3 keeps such a line editable except for lock/run (the orphan and wrong-employee remedies).
- `false` — "Re-read the salary month inside the tx": plan D7 reads `facts()` once pre-tx; the pool is small and the tx holds the month keys.
- `false` — "Locked must be checked before amount/acknowledgment too": plan B1's order validates the request first; only a month change gets the locked-before-salary ordering.
- `false` — "Cancel should re-check amount/tag/label drift, not only month/employee": the cancel acts on the locked fresh row and audits the deleted row, so a concurrent non-identity edit is cancelled on its current truth.
- `false` — "`rethrowRemovalRefusal`'s string matching is fragile": it is the contract 28-8 D3 promised 28-9 (no copy parameter); a typed error is a later change.
- `false` — "Two audit shapes (edit post-commit, cancel in-tx)": deliberate — the edit is reversible and best-effort, the hard delete is not (plan A/B).
