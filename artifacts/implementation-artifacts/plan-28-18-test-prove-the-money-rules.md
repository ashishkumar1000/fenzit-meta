# Plan 28-18 — Prove the money rules

Status: REVIEWED 2026-12-05 (patches folded below); ready to build. Layers: fenzit-be (unit + real-DB journey), fenzit-web (specs), fenzit-app (spec gaps only). Test-only story: no behaviour change. If a test and the code disagree, fix the code (CLAUDE.md) and say so.
Contract: `specs/XP-8-prove-the-money-rules.md` (20 fixture rows, AC 1-10). Owner answers 2026-12-04: scope = BE journey first, then web, then app; the real-DB journey may run against the project in `fenzit-be/.env` (throwaway tenants, R2 PDF legs included). Owner asked to "complete the last story", so the "owner confirms 28-2..28-17" gate is taken as given.

## Baseline (measured 2026-12-04, real DB, `bun run test:e2e:real -- test/payroll-journey.e2e-spec.ts`)

44 failed / 37 passed / 81 legs, 69 s. Failing groups: 23-1 (2, unrelated: migration replay + /me keys), 23-4 calendar (6), 23-6 (11), 23-7 (5), 23-8 (4), 23-9 (11), 23-13 (5). Most are a chain: the 23-4/23-6 legs pin the removed calendar and the 50% cap, so later legs lose their state. The file is 7,092 lines, all helpers are private inside one `describe` closure.

## Coverage found (Explore report, spec titles + spot reads)

- Unit proof exists (mocked tx) for rows 1, 4, 5, 5a, 5c, 6, 8, 10, 12 (gate only), 13 (gate), 17, 18, 19 (2 and 12 only), AC4/5 (partial), AC6 (mocked).
- NO proof found: row 3 (PF ceiling, shared headroom in creation order), row 9 (IST midnight, `payroll-clock.service.ts` has no spec), row 14 (−₹500 correction), row 2 (two labelled earning rows on the payslip), row 15 web/PDF, row 16 net zero, row 19 (13 months), row 20 web flag, AC2 per-payslip invariant, AC3 Salary Runs count = tab Staged count, AC7 403 on extras routes, AC8 no uuid/SQL/"off-cycle" in error bodies, AC9 (manual).
- No real-DB proof for any 28-x rule; every old extras leg in the journey is the 23-9 contract.

## Work, in order (each step small, ~300 lines per file, own commit group after review)

### Phase 1 — BE unit gaps (cheap, fast, no DB)
1. `payroll-clock` / salary-month boundary: 31 Oct 23:59 vs 1 Nov 00:00 IST switches the salary month and the add rule exactly (row 9). New `payroll-clock.service.spec.ts`.
2. PF ceiling with ticked ("earlier month") lines, two lines share headroom in creation order, PF = 12% x ceiling exactly, excess still paid (row 3). In `offcycle-math.spec.ts` or a new `offcycle-pf-headroom.spec.ts`.
3. Row 14 (new −₹500 line over an Applied one: accepted, no link) and row 19 (13 months refused, repeat over same reason refused) at service/controller level.
4. AC7: extras routes answer 403 for viewer and employee tokens (controller guard spec, `@Can('payroll.config')`), reads included.
5. AC8: error bodies for the extras refusals contain no uuid, SQL, table name or "off-cycle" (iterate the refusal fixtures from the existing service specs).
6. AC2: invariant helper over generated payslips: sum(earnings)=gross, sum(deductions)=total, gross−total=net, net ≥ 0, to the paisa, property-style over many fixtures (zero/one/many lines, recoveries exactly at gross).

### Phase 2 — BE real-DB journey
7. Extract a shared world to `test/helpers/payroll-world.ts` (+ `payroll-world-seed.ts` if over 300 lines): `bootApp`, `seedTenant`, `awaitRun`, `payslipOf`, `seedPunches`, `seedStructureFor`, cleanup. Closure variables become parameters. The old file keeps working (it may adopt the helper later; not in scope).
8. New small journey files `test/extras-*.e2e-spec.ts` (one fixture group each; `maxWorkers: 1`; each boots its own throwaway tenants A and B; idempotent, run twice):
   - `extras-run-money` — rows 1, 2, 3, 4, 5, 5c, 6, 16 + AC2 per payslip.
   - `extras-recovery-rules` — rows 5a, 5b (parallel recoveries, one wins), 10 (409), 11 (FY TDS with Nov bonus, TDS Dec–Mar), 14, 15 (two distinct rows).
   - `extras-month-gates` — rows 7, 8, 9, 12 (edit during a run), 13 (add after run → lock 409 `PAYROLL_EXTRAS_NOT_IN_RUN` → re-run → lock ok), 17.
   - `extras-repeat` — rows 18, 19, 20.
   - `extras-isolation-perms` — AC4 (409 `PAYROLL_RUN_IN_PROGRESS`, add racing lock), AC5 (same key/body → one row; changed body → 422 `IDEMPOTENCY_KEY_REUSED`), AC6 (tenant B), AC7 (viewer/employee 403, employee sees own payslip only after lock), AC8.
9. Old `payroll-journey.e2e-spec.ts`: delete the legs whose contract no longer exists (23-4 calendar, 23-6 old-numbers legs, 23-9 old cap legs, `calendarRowsOf` / `stateRulesRowOf`) since the new files replace them; re-run; every remaining red leg is triaged as fix (our change broke it) or ledger with owner (unrelated, e.g. the two 23-1 legs).
   - **Asks the owner at that moment if a deletion removes coverage that has no replacement.**

### Phase 3 — WEB specs (vitest, fenzit-web)
10. AC3: tab filtered to one employee+month equals the profile card totals in Staged/Applied/locked; unfiltered = company month total; Salary Runs count = tab Staged count. Row 15 (two recovery rows on the web payslip) and row 20 (leaver flag on tab). Only the gaps; read the existing specs first and extend, not duplicate. Keep files under 300 lines.

### Phase 4 — APP
11. Rows 2 and 15 on the app are covered by 28-17 (`payslipModel.test.ts`, `PayslipDetailScreen.test.tsx`). Gap check only; add a spec only if a gap is found.

AC9 (keyboard, screen reader, 360 px) cannot be run by me: written as a manual checklist in the test sheet for the owner; recorded as open.

## Run plan
- Unit/web/app: `bun run test` per repo, `bunx tsc --noEmit`, lint on touched files.
- Real DB: `bun run test:e2e:real -- test/extras-<name>.e2e-spec.ts` (real Node via nvm; macOS has no `timeout`). Each new file run twice for AC1 (idempotent). Cleanup verified (no leftover throwaway tenants).
- Mutation spot-check per group: break the rule in the code, see the test go red, restore.

## Risks / open
- The run worker in-process: `AppModule` boots it in the same process (the old journey proves this); `REPORT_WORKER_EXCLUSIVE` is set by `jest.env.setup.ts`.
- 5b/12 are races: assert the final DB state (exactly one row / no payslip replaced), never timing.
- Live DB is shared: tenants are throwaway uuids and removed in `afterAll`; a crash leaves rows — add a leftover sweep by name prefix in the helper.
- The BE deploy of 28-19 / 28-12 is still pending; the journey runs the code in the working tree, not the deployed API.

## Deferred ledger scan
`deferred-work.md` entry at line 1797 ("payroll-journey.e2e-spec.ts still pins the OLD contract") is owned by this story: items covered by steps 8-9. 28-19 ledger items (run-service approval-mapping spec, engine completion spec) are also test gaps: add the approval-mapping spec in Phase 1 if cheap, else leave ledgered with owner 28-18.

## Review lenses at code review
Tests assert requirements not code; no weakened assertions; real-DB cleanup; no uuid/SQL in assertions' fixtures leaking; file sizes; no flaky timing.

## Plan review triage (2026-12-05, fresh-context reviewer; owner answers same day)

Owner decisions: (a) no PDF legs and no report-queue pause in the new files — recovery rows are asserted on payslip data; PDF wording stays on the existing `payslip-extras-note` unit spec. (b) Row 12: keep the unit proof (`offcycle-run.spec.ts`) and add ONE real-DB leg that changes the line directly in the DB between the engine's read and write; assert no payslip replaced and the line Staged. No sleeps.

Patched into the plan:
- Row 9 reworded: `PayrollClock.today()` is one SQL on DB `now()`, so a mocked spec proves nothing and the journey cannot move the clock. Proof = a pure local-date function tested with fixed instants (extract `localDate(instant, tz)` only if the SQL cannot take an instant — a small testability change, said so in the commit), plus one real-DB `select` of `timestamptz '2026-10-31 18:29:59+00' at time zone 'Asia/Kolkata'`. Meaning of the row: for a never-run company the salary month is the month before local today, exact at IST midnight. Once a first salary month is set the add rule does not read the clock.
- Months are time bombs: each throwaway tenant seeds `first_salary_month`; fixture months are computed relative to the DB date (months already ended, so the run gate passes), never hard-coded.
- Reuse `purgeCompanyChildren` / `deleteAuditRows`; check they cover `payroll_off_cycle_lines`, `payroll_recovery_lines`, `payroll_month_locks` (and any lock immutability trigger) before the first live run. Sweep leftover `payroll journey <uuid8>`-style tenants by name prefix in `beforeAll` and `afterAll`.
- Row 3: assert the TOTAL (lines are summed, creation order is irrelevant: `offcycle-math.ts:66-72`, `min(basic, ceiling)`). Row 5: assert the `payroll_recovery_lines` row, the single raise, and the second run collecting once. Row 14: salary set up so the −₹500 fits; "no link column" = one `information_schema` query. Row 16: also assert a recovery above gross is NOT collected (final run carries nothing: engine `:1280-1286`, `:1368`). Row 20: BE flag already proven (`offcycle-repeat.spec.ts:26-35`); web only. Row 19: grep `offcycle-repeat.service.spec.ts` for the 13-month case before writing one. AC7: check `payroll-offcycle.controller.spec.ts` first; the real-DB 403 (step 8) is the proof, no extra guard spec.
- Add AC10: the rewritten 23-x legs record old vs new values for rows that breached the 50% cap, in a table in this plan's build record.
- Step 9 safeguards: first fix the state chain, then produce a leg-by-leg map (old leg → replacement or unit) before deleting; the 23-4 legs may cover non-extras calendar behaviour — no deletion without a named replacement. The two 23-1 failures and 23-13/23-8 failures get triaged after the chain is fixed; unrelated ones are ledgered with a named owner (or asked).
- Rows 4, 5a, 5c, 6, 17 etc: unit proof exists (`net-floor.spec.ts`, `offcycle-recovery.spec.ts`…): only the real-DB legs are new, no duplicate unit specs.
- 5b: `Promise.all` of two injects; assert exactly one row saved.

Accepted: AC9 manual; app gap check as planned.

## Build record (2026-12-05)

Built (tests only, no behaviour change):
- fenzit-be unit: `src/payroll/offcycle-pf-headroom.spec.ts` (9 tests, row 3).
- fenzit-be helpers: `test/helpers/payroll-world.ts`, `payroll-world-seed.ts`, `payroll-world-ops.ts` (throwaway tenants A and B; months come from the DB clock; leftover sweep by the name prefix `xp8 world`).
- fenzit-be real-DB journey: `test/extras-run-money` (10 legs, rows 1-6, 5c, 16), `extras-recovery-rules` (6: 5a, 5b, 10, 11, 14, 15), `extras-month-gates` (6: 7, 8, 9, 12, 13, 17), `extras-repeat` (3: 18, 19, 20), `extras-guards` (AC4-AC8). 33 legs. AC1: the five files passed twice in a row on the real database. Run them ONE AT A TIME (the leftover sweep deletes another run's tenants).
- Mutation checks (red, then restored): a bonus joining the PF base (money file, 1 red); the recovery cap loosened by ₹1 (recovery rules, 1 red).
- Old `payroll-journey.e2e-spec.ts`: retired 15 legs whose contract is gone (six 23-4 calendar, nine 23-9 extras) and the helpers `calendarRowsOf`/`stateRulesRowOf`. 7,092 to 5,734 lines. Baseline was 44 red of 81; now 29 red of 66, all outside the extras rules. Owner chose (2026-12-05): delete 23-4 and 23-9 now, ledger the rest. Ledger updated (`deferred-work.md`, "UPDATE 2026-12-05 (28-18)"), owner: the next payroll-journey rewrite story.
- fenzit-web: `ProfileExtrasCardTotals.test.tsx` (3: card totals equal tab totals in staged, applied and locked states). The existing specs already cover the card-vs-tab totals, the Runs-tab staged count text and the leaver flag.
- fenzit-app: gap check only. 28-17 already covers rows 2 and 15; no spec added.

Deviations from the spec, on the record:
- Row 8: 409 `PAYROLL_NOT_SALARY_MONTH`, not 422 (owner decision D3, 2026-12-03).
- Row 18: 2 runs, not 3 (only months that have ended can be run).
- Row 9: proved with a real-DB `select` at the IST boundary; the clock reads DB `now()`.
- Row 5c: head at 60% of gross; net 8,800.
- Row 12: unit proof plus one deterministic real-DB leg (advisory lock held, line changed, run fails, payslip and line unchanged).

AC10 old vs new (rows that breached the 50% cap): the old 23-6/23-9 numbers (variant D clamp, gross 29,615.39 / PF 2,538.46 / net 26,876.93) are removed with their legs; the new expectations are the requirement's: recovery up to 100% of net-of-PF pay (row 4: 25,200 on 28,000 gross, net 400), the shortfall carried once (row 5: 1,400), deduction heads above 50% taken in full (row 5c: net 8,800).

Risks recorded: the TDS leg uses the FY 2026-27 constants (`FY_START` 2026-04, `FY_END` 2027-03); it needs updating about Mar 2027. AC9 (keyboard, screen reader, 360 px) is a manual checklist for the owner, still open.

Checks: backend unit suite 248 of 248 suites green; web new file 3 of 3.

## Code review triage (4 layers, 2026-12-05)

Layers: Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor. All four returned. Two clean real-DB passes after the patches (files run one at a time); leftover `xp8 world` tenants and users in the DB: 0.

Patched:
- AC4 lock race never approved the run, so the "lock wins" branch was dead (Verification Gap, Edge Case, Auditor all found it). It now approves first. Refusals are collected before the assertions.
- Row 7 and row 13 never proved the lock after the blocker lifted (Auditor). Row 7 now checks the month status no longer names an extra payment. A new last leg, "row 13 (end)", cancels leftovers, re-runs, approves and locks, and expects `locked`. (Locking inside row 13 broke row 12 and 17, which need an open month, so it is last.)
- Row 20 repeat: list order is unspecified, so months are sorted. The `.lines ?? body` fallback hid the real shape (a bare array); it is pinned now.
- `must()` around the membership writes in month-gates, repeat and run-money, so a failed fixture write is loud.
- Idempotency wait now fails with a clear assertion when no log row appears.
- AC8 SQL regex tightened so ordinary English cannot match.
- `membershipOf` throws a clear error for an unknown key.

Accepted with reason:
- Test-timing rule (Blind Hunter): the owner asked for this test story, so the tests are the deliverable.
- Row 11 oracle uses `annualTax` and `tdsPerMonth` (Blind Hunter, Verification Gap, Auditor): it proves the engine feeds the bonus into the annual figure. The slab maths has its own unit specs. A literal figure would break at every tax-slab change.
- Row 12 waits on any ungranted advisory lock: real DB runs are serial by rule (the sweep forbids parallel runs); a foreign waiter would only make the leg red, never falsely green.
- Order-dependent legs and the big first staging leg, `-t` runs fail: the legs share one costly world by design; each file is a journey. Recorded in the file headers.
- Loose status sets in AC6 (`[404, 409, 422]`): the contract is "refused and nothing leaks"; the exact code is not specified.
- Unit-spec extras (zero, empty, paise, float tails), repeatMonths boundary table, 401 without a token, concurrent same-key idempotency, cross-tenant group cancel, removed-then-unknown employee roles: not in XP-8's rows. Not defects of this story.
- Auth and AC7 gaps (month summary in the 403 matrix, own-payslip-only): covered by 28-4 and the payslip specs, outside XP-8.
- Skipped without real-DB credentials: the house pattern, same as the old journey.
- Hard-coded names (`October`) in labels and comments: labels only; no assertion depends on them.
- Phone numbers from `Date.now()`, `bootWorld` cleanup on a throw, IS_REAL_DB prod guard: the project is pre-launch and the DB is a dummy-data dev project; the sweep is documented.
- Process notes (diff built by hand, test README, deferred-work heading style): artefacts of the review bundle, not of the repo.
- Web card test (empty list, cancelled lines, selector): the card renders from the same lines; the selector is the card's only `dl`.
- Row 9 proves the Postgres instant, not product code: the product reads the DB clock, so the SQL is the clock under test. Accepted.
- Row 5 TDS-first: the fixture is under the TDS threshold; row 11 covers TDS separately.
- Row 14 audit count `>= 2`: recorded, rather than exact, because the structure PUT also audits.

Ledgered (owner: the next payroll-journey rewrite story):
- Deleted 23-9 legs with no new replacement: two open recovery rows reconciled by row id (the mis-pair guard, engine `payroll-run-engine.service.ts` around line 1264), the leaver final-run TDS remainder, and re-targeting an orphaned line. Added to the 28-18 entry in `deferred-work.md`.
- FY-boundary risks for the TDS leg and the December-to-January second month (seed daterange): fix when the DB clock reaches March or December, or earlier if the legs go red.
- AC9 manual checklist (keyboard, screen reader, 360 px): owner's to run.
