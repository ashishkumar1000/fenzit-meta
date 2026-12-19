# Plan — fenzit-be test coverage uplift (2026-12-18)

Status: READY FOR DEV — plan reviewed 2026-12-18 (fresh-context adversarial review), findings folded below.
Repo: `workspace/core/backend/fenzit-be` (main only; baseline commit `3bbd216`). No commit/push without owner consent.
Scope: test-only work. Parallel writers add/update spec files only; production fixes are reported with a failing case +
minimal diff and applied serially by the lead after writers quiesce, then re-tested. (Owner rule: if a test and code
disagree, fix the code — never weaken the assertion.)

## Baseline (measured 2026-12-18, `bun run test:cov`; CI sets TZ=Asia/Kolkata)

- Suites: **276 passed**; Tests: **5290 passed**; ~87 s.
- Lines **79.99%** (14,402 / 18,004); Statements **79.49%**; Branches **71.04%**; Functions **73.29%**.
- Committed ratchet `coverage-baseline.json`: lines 79.82 / statements 79.32 / branches 70.88 / functions 73.13.
  Current run is above the ratchet. Do not edit `coverage-baseline.json`; do not run `coverage:bump` or
  `node scripts/coverage-ratchet.mjs --update` this session (CI raises the baseline on merge).
- Uncovered lines: **3,602** across **284 files**; all 284 files are partitioned below into 9 disjoint groups
  (no file overlap, totals sum to 3,602).
- `bun run typecheck` and `bun run format:check` are green on baseline (`typecheck` uses `tsconfig.build.json`
  which excludes `*.spec.ts` — spec compilation is verified by ts-jest and `format:check`).

## Goal (measurable)

- **Primary metric: lines.** Minimum acceptance bar: **overall line coverage ≥ 88%** (requires +1,442 covered lines =
  ~40% of the 3,602 missed lines). Stretch target: **≥ 90%** (+1,802 lines = ~50% of missed lines).
- **Per-group bar:** each group covers **at least 50% of its listed missed lines**, or records each skipped file with a
  concrete reason in its report (folded into the build record by the lead). Total covered lines are measured by the
  lead from `coverage/coverage-summary.json` after `bun run test:cov` at integration.
- If overall lines land below 88% after integration, run a second pipeline pass on the lowest-coverage groups
  (writer → reviewer → fix) before closing the plan.
- Statements/branches/functions must not drop below the committed ratchet values.
- Behaviour over line-ticking: tests prove requirement behaviour — boundaries (empty / zero / one / many), malformed
  and adversarial input, failure and error paths, race and ordering, permissions and tenant isolation,
  idempotency/replay, and response/error contracts. Every new test names the behaviour it protects and must fail if
  that behaviour regresses.

## Deferred-work ledger scan (2026-12-18)

Scanned `artifacts/implementation-artifacts/deferred-work.md` before drafting. Relevant open items folded below;
the owner's explicit request for this BE coverage/test pass on 2026-12-18 authorizes writing these tests now
(test-timing trigger satisfied for this pass; DB/real-DB integration legs remain out of scope for this unit-only wave
and stay in the ledger):

- **G3** — request-level CSV body parser tests (`text/csv; charset=utf-8` reaches parse route as Buffer, leading
  zeros kept) and Template v2 old-header aliases / old `.xlsx` → `OLD_TEMPLATE` (`employee-import.parse.ts` /
  `employee-import.columns.ts`); ledger items from 2026-11-29/30 employee-import reviews.
- **G4** — stricter employment rules (UAN/bank shape 422 at PATCH, 23514 shape mapping, age 14 exact birthday /
  29 Feb / future DOB, `exit_date` reset on re-invite) unit-level portions in `members` services/DTO rules;
  ledger item 2026-11-29. (`--check` script mode and plan-5 rollback probe are out of scope — no script edits.)
- **G5** — day-status `leaveRequestId` threading (`day-status.read.ts` / `day-context.read.ts`) and Dashboard
  partition invariants (`dashboard.ts`: `checkedIn + notCheckedIn + onLeave === tracked`, `late <= checkedIn` across
  weekly_off/holiday/rule-7/rule-6 fixtures); unit portions folded, real-DB integration legs stay deferred.
- **G7** — `users.service.ts` `pendingLeaveRequests` mapping case (`pending_leave_requests: 3` → 3), and
  `admin-dossier.ts` / `admin-reports.service.ts` coverage (companyId mapping, stable hash, batch status waits).

## Hard rules for every writer agent (carried verbatim into each dispatch)

- Read `fenzit-meta/CLAUDE.md`, `fenzit-be/project-context.md`, and the owned source + existing specs before writing.
- **Bun only.** Never npm/yarn/pnpm. Do not run `bun install`; never create `bun.lock` or other lockfiles.
- **No commit/push/branch/worktree/git mutation.** Work only in the shared `main` working tree. Do not touch
  existing untracked/ignored files (`tmp/`, `.env*`, `tmp-verify-12-5.ts`, etc.). No temp scripts/files left behind;
  report `git status --short` at the end.
- **Ownership boundary is exact:** the Appendix source files for your group + the existing writable spec files
  listed for your group + new spec files you create for your owned sources. Directory labels in the table are
  context only. Every other file is read-only, including all other existing specs (some large exact-match specs,
  `*.qa.spec.ts`, `*.28-20.spec.ts`, `epic28-regressions.*`, and cross-cutting specs are read-only reference).
  Read the relevant existing specs first to avoid duplicate coverage.
- **New spec naming (never overwrite):** before creating a file, check it does not exist (`test -e`). Never modify an
  existing spec outside your writable list; never overwrite an existing spec. For a new concern on a source that
  already has a large spec, create `<source>.<concern>.spec.ts` next to it (e.g.
  `src/payroll/payroll-run-engine.lock-gate.spec.ts`). Only edit a writable existing spec when it is small
  (≤ ~300 lines) and the new behaviour belongs there.
- **Do-not-touch shared/config files:** `package.json`, `bun.lock`, `coverage-baseline.json`, `scripts/**`,
  `.github/**`, `.husky/**`, `.env*`, `supabase/**`, `test/**`, `src/main.ts`, `src/app.module.ts`,
  `bunfig.toml`, `tsconfig*.json`, `nest-cli.json`, `project-context.md`, `docs/**`, `README.md`,
  and shared test helpers: `src/members/tree-fixture-spec.ts`, `src/customers/import/import-test.harness.ts`,
  `src/customers/import/import-test.fake-db.ts`, `src/payroll/offcycle-test-builder.ts`, any
  `*-test-builder.ts` / `*-test.harness.ts` / `*-test.fake-db.ts` / `*-fixture-spec.ts`.
  If a helper is missing, define a local helper inside your spec file.
- **No repository-wide commands:** do not run full `bun run test`, `test:cov`, `test:e2e`, `build`, `typecheck`,
  `lint`, `format:check`, `format`, `coverage:check`, `coverage:bump`, `node scripts/coverage-ratchet.mjs`,
  `bun fmt` (repo-wide), or scripts. Allowed: read-only inspection commands, targeted
  `TZ=Asia/Kolkata bun run test --runInBand <your spec files>` (always `--runInBand` to cap CPU under 9 writers),
  and scoped read-only `bun fmt --check <your spec files>`.
- **Test-only during the parallel wave.** Do not edit production `.ts` source files. If a test exposes a genuine
  requirement/behaviour defect: do **not** leave a failing spec in the shared tree; report the failing case,
  exact reproduction, and minimal proposed production diff to the lead, keep the rest of your specs green, and
  continue. The lead applies source fixes serially after writers quiesce, then the regression test is landed and
  verified. Never weaken or delete an assertion to match the implementation.
- **No new dependencies.** No `.only`, `.skip`, `.todo`, `@ts-ignore`, `@ts-expect-error`, snapshots,
  regex/source-text assertions, or tests that only exercise a mock. Stub at boundaries following repo conventions
  (`SupabaseClientFactory`, `PgPoolFactory`, `StorageService`, clock/SMS/push providers, `RequestUser`) with
  query-shape dispatch that throws on unexpected SQL/table access. Never hit real network/Supabase.
- **Isolation hygiene:** restore every mutated `process.env` key, fake timer, module mock (`jest.useRealTimers`,
  `jest.restoreAllMocks`, env snapshot restore) in `afterEach`/`finally`, even on failure. Tests must be deterministic
  and order-independent.
- **Extend before creating** where allowed; never duplicate existing setup/assertions. Report existing specs read,
  behaviours already covered, and why any new spec file was needed.
- **File size:** keep new/edited spec files under ~300 lines (split by concern if larger; split new files with
  distinct concern names). Match repo formatting: 2-space indent, single quotes, semicolons, trailing commas,
  ~80–100 col width. Verify with `bun fmt --check <files>`.
- **Targeted verification:** run each new/changed spec file 3 times serially
  (`TZ=Asia/Kolkata bun run test --runInBand <files>`); fix all failures/flakes before reporting. Do not run coverage.
- **Context7 unavailable — answering from training data** (MCP not connected in this session). Verify APIs against
  the repo's pinned dependencies and existing specs. Supabase MCP may be used read-only for schema/RPC shape
  verification if needed; **no DB writes, no migrations, no new RPCs or `.rpc(...)` calls in production code.**
- **Modern Web Guidance out of scope** (backend NestJS/SQL unit tests; no browser/DOM patterns).
- **Residual gaps:** require tests for 0%-covered services, controllers, DTO validation and telemetry config/header
  logic. Accepted residual gaps must be named per file with a concrete reason (e.g. dead placeholder
  `src/reports/engine/pdf-renderer.stub.ts` — recommend deletion later; brand-kit PDF layout callbacks
  `src/reports/templates/brand-kit/data-table.ts` lines 85–93; pure Swagger decorator metadata). Do not pre-waive
  whole directories.
- **Report:** files added/edited; existing specs read; requirement/behaviour matrix (behaviour → test name);
  targeted command + pass/fail counts (3x); any production defect found (failing case + minimal proposed diff);
  residual uncovered lines per owned file with reason; blockers; `git status --short`. Do not edit
  `deferred-work.md` — report defer candidates to the lead.

## Workstreams (disjoint file ownership; 9 writer agents in one pipeline)

Ownership boundary = Appendix source files + listed writable specs + new `<source>.<concern>.spec.ts` for owned
sources. Table directory labels are context only.

| Group | Owned scope (context) | Missed lines | Main gaps / focus |
| --- | --- | ---: | --- |
| **G1 — Payroll run engine + overrides** | `payroll-run-engine.service.ts`, `payroll-run-override.service.ts`, `payroll-run.service.ts` | 435 | Engine orchestration and every branch: empty/single/multi run inputs, lock/approval gates, divisor/rounding boundaries, override merges, failure paths, idempotency |
| **G2 — Payroll rest** | Remaining `src/payroll/**` (exports, ESI/PDF/Excel, payslips, components, structures, off-cycle, DTOs, controllers) | 431 | ESI MC export + DTOs, salary export xlsx parity, payslips, components/structures validation, off-cycle boundaries, controller delegation/errors |
| **G3 — Employee import: parse/template/rules** | `src/members/import/*parse*`, `*template*`, `*row-fields*`, `*plan*`, `*errors*`, `*rules*`, `*fields*`, `*validate*`, `*rows*`, `*snapshot*`, `*error-rows*`, `*failed-rows*`, `*status.read*`, `*row-write*`, `*audit*`, import DTOs | 376 | Malformed/empty/huge spreadsheets, header detection + Template v2 old-header aliases/OLD_TEMPLATE, CSV content-type/leading zeros, cell parsing boundaries, formula injection, template generation, error row mapping, validation rules |
| **G4 — Employee import: commit/stores + members surface** | Remaining `src/members/**` (commit/check/undo/history services, batch/undo stores, runner, controller, members service/controller, remove, write, authority) | 344 | Commit replay/idempotency, partial failure rollback, batch/undo stores, rate limit, permissions (owner vs technician), manager rules, tenant isolation, stricter employment rules unit cases |
| **G5 — Attendance core services/models** | `src/attendance/**` core logic files listed in Appendix (corrections, dashboard, monthly, repositories, leave/holiday/office services, check-in/out, day status) | 380 | Timezone/day-boundary math, leave balance/accrual boundaries, correction state machine, dashboard partition invariants, monthly aggregation, leaveRequestId threading, replay/idempotency, race and permission paths |
| **G6 — Attendance controllers/DTOs + auth, notifications, sync, webhooks** | Remaining `src/attendance/**` controllers/DTOs + `src/auth/**`, `src/notifications/**`, `src/sync/**`, `src/webhooks/**` as listed in Appendix | 331 | DTO validation boundaries (empty/malformed), route delegation + permission metadata, OTP/invite failure paths, notification read/count contracts, sync payload validation, webhook signature/errors |
| **G7 — Admin & control-plane** | `src/admin/**`, `src/account-deletion/**`, `src/admin-config/**`, `src/app-modules/**`, `src/play-console/**`, `src/users/**`, `src/skills/**`, `src/country-codes/**` as listed in Appendix | 453 | Admin dossier/report assembly, account-deletion request lifecycle/tenant guard, config/version refusal boundaries, rollout/sync failure paths, users/skills CRUD validation, pendingLeaveRequests mapping, country codes |
| **G8 — Platform plumbing** | `src/telemetry/**`, `src/push/**`, `src/common/**` as listed in Appendix | 412 | Metrics/OTLP header mapping, telemetry config/disabled paths, push copy/sweep/chunk boundaries + FCM failure mapping, zip guard (malformed/oversized), spreadsheet cell read/escape, pg pool factory, exception filter, guards, interceptors |
| **G9 — Business modules** | `src/customers/**`, `src/jobs/**`, `src/reports/**`, `src/company/**`, `src/job-reports/**`, `src/storage/**`, `src/contact-requests/**`, `src/places/**` as listed in Appendix | 440 | Customer/import validation and pagination boundaries, job state machine/attachments/notifications, report registry/template/worker failures, company logo/profile, storage presign failures, places geocode fallbacks |

Totals: 435 + 431 + 376 + 344 + 380 + 331 + 453 + 412 + 440 = **3,602** missed lines, 284 files, no overlap.

## Per-agent BMAD + ponytail review pipeline (fresh context per reviewer; read-only)

Pipeline: as each writer finishes, launch a fresh-context read-only reviewer for that group while other writers
continue. A group is accepted only after review triage + any fixer pass. No commit/push without consent.

1. Writer returns its report (files, behaviours, test output 3x, defects, git status).
2. Reviewer prompt (fresh context, read-only; **ponytail style** noted):
   - Scope: `git status --short` + `git diff` + untracked files restricted to the group's owned source/spec paths
     only; read source + existing specs/callers as needed. No file edits, no commits.
   - Spec/contract: the group's section + Appendix in this plan file.
   - Run the BMAD `/bmad-code-review` layers adapted to test-only changes, handing the reviewer the exact prompt
     files (subagents don't inherit skills):
     - **Blind Hunter**: missing tests/edge cases; findings list only.
     - **Edge Case Hunter**: read `/Users/admin/workspace/fenzit-meta/.claude/skills/bmad-code-review/review-prompts/edge-case-hunter.md`
       and follow it (boundaries, malformed input, error paths, races, implicit branches).
     - **Verification Gap**: read `/Users/admin/workspace/fenzit-meta/.claude/skills/bmad-code-review/review-prompts/verification-gap.md`
       and follow it (would the test fail if the behaviour regressed? duplicate coverage? weakened assertions?
       skipped/flaky/mock-only tests?).
     - **Acceptance Auditor**: check the group's diff/tests against the plan group section + Appendix (ownership,
       target files, folded ledger items, per-group bar).
   - Run the **ponytail review** pass: lean tests, reuse existing helpers/patterns, no over-engineering or dead test
     code, no duplicated setup, safety preserved.
   - Hard-rule audit: production source edits, `.only`/`.skip`/`@ts-ignore`, shared/config file edits, cross-group
     edits, temp files, lockfile changes, env/timer/spy restore, `--runInBand` targeted tests run 3x, `bun fmt --check`.
   - Return findings with file:line, concrete regression case, and minimal fix — or "Looks good. Ship."
3. Lead triages every finding using the deferred-work discipline: **fix now** (continue the writer session for test
   edits; lead applies any production fix serially after writers quiesce), **ask owner**, **accept with reason**
   (recorded in build record), or **ledger with named owner** (real defect + trigger/owner). Never silently defer.
4. Fixer pass (writer or lead) re-runs targeted tests 3x; re-review only changed scope.
5. After all 9 groups are accepted, run one **final scoped whole-diff review** (fresh context, read-only) for
   cross-group consistency only: duplicate tests/helpers, ownership violations, shared-file/temp/lockfile changes,
   production edits, coverage of all 284 source files, hard-rule audit. It does not relitigate each group's lenses.

## Integration and verification (after all accepted)

1. Inspect `git status --short` / diff: only expected spec files changed; no production source changes (unless a
   recorded lead-applied defect fix), no shared files, temp files, lockfile, scripts, baseline, or config edits.
2. Run full `bun run test` (must be green).
3. Run `bun run test:cov` (TZ=Asia/Kolkata); record before/after totals from `coverage/coverage-summary.json`; verify
   the ≥ 88% line minimum (stretch 90%) and per-group bar; run `node scripts/coverage-ratchet.mjs` (no `--update`;
   must not drop below baseline). Do not edit `coverage-baseline.json`; do not run `coverage:bump`.
   If below 88%, run a second pass on lowest groups (same pipeline).
4. Run `bun run typecheck` (production only — specs compile via ts-jest) and `bun run format:check` (read-only,
   includes specs). Do **not** run `bun run lint`: its script runs `--fix` over the whole tree and has a known
   pre-existing backlog (bunfig.toml) — record that separately instead of mutating unrelated files.
5. Optional mutation spot-checks for high-value new tests (break behaviour, see red, restore), recorded.
6. Final scoped whole-diff review (above) + per-group BMAD/ponytail reviews complete; before any future commit the
   owner must consent.
7. Update this plan's build record: before/after coverage, files added, defects fixed, accepted residual gaps,
   deferred decisions, review triage table. No commit/push without owner consent.

## Risks / open questions

- 9 parallel writers are safe only because they are test-only on disjoint files with explicit writable-spec lists;
  no production edits during the parallel wave, no repo-wide commands, and lead serializes any source fix.
- Writers use `--runInBand` targeted runs to avoid Jest worker thrash/flakes under 9 concurrent agents.
- Large existing specs (>300 lines) are read-only reference; new concerns go into `<source>.<concern>.spec.ts`.
- Some residual lines (pure decorators, layout callbacks in brand-kit, dead `pdf-renderer.stub.ts`) are recorded
  as accepted gaps with reasons rather than chased; all 0%-covered services/controllers/DTO/telemetry logic are in
  scope.
- Real-DB integration legs from the deferred ledger (e.g. day-status real-DB parity, pendingLeaveRequests view
  column) stay out of this unit-only pass and remain in the ledger.

## Plan review triage (2026-12-18, fresh-context adversarial reviewer)

| Finding | Decision | Folded as |
| --- | --- | --- |
| 1 — new `<source>.spec.ts` name collides with large existing specs | Fix now | Naming rule changed: never overwrite; new concern files `<source>.<concern>.spec.ts`; `test -e` check; existing >300-line specs read-only |
| 2 — missing list of existing specs / writable vs read-only ambiguity | Fix now | Per-group explicit writable spec lists in Appendix (only ≤300-line existing specs); all other existing specs declared read-only context; read-before-writing requirement |
| 3 — shared test helpers/config missing from do-not-touch | Fix now | Added `tree-fixture-spec.ts`, import test harness/fake-db, `offcycle-test-builder.ts`, `bunfig.toml`, `tsconfig*.json`, `nest-cli.json`, `.husky/**`, docs/README to do-not-touch |
| 4 — `bun run lint` mutates tree with `--fix` + known backlog | Fix now | Removed lint from integration; keep typecheck/format:check (read-only); record pre-existing backlog separately |
| 5 — coverage goal not measurable | Fix now | Minimum ≥ 88% lines, stretch ≥ 90%, per-group ≥ 50% of missed lines or recorded gaps; second pass trigger if below 88% |
| 6 — deferred-work ledger not scanned; employee-import timing | Fix now | Ledger scan section added; relevant items folded into G3/G4/G5/G7; owner's 2026-12-18 request treated as test-pass authorization; DB legs stay deferred |
| 7 — wrong script name `coverage:update` | Fix now | Renamed to `coverage:bump`; explicitly forbid `--update` |
| 8 — 9 writers x Jest workers thrash | Fix now | Standardized `TZ=Asia/Kolkata bun run test --runInBand <files>` |
| 9 — env/timer/spy restore rule missing | Fix now | Added isolation-hygiene hard rule + reviewer checklist |
| 10 — typecheck excludes specs; format surfaces late | Fix now | Noted typecheck scope; allow scoped `bun fmt --check <owned spec files>`; ts-jest compiles specs |
| 11 — residual-gap waiver too broad (27.2% in 0% files) | Fix now | Narrowed waiver: tests required for 0% services/controllers/DTO/telemetry logic; named accepted residuals only (dead stub, brand-kit layout callbacks, Swagger metadata) recorded per file+reason |
| 12 — missing Acceptance Auditor + final whole-diff review | Fix now | Reviewer gets plan group section as spec + absolute BMAD prompt paths + acceptance auditor; added final scoped whole-diff review; "ponytail style" in dispatches |
| 13 — "keep suite green" vs keeping failing defect test | Fix now | Clarified: do not leave failing spec in shared tree; report failing case + minimal production diff; lead fixes serially then regression test lands |
| 14 — hygiene / bun install / temp artifacts | Fix now | No `bun install`, no lockfiles/temp files/scripts, report `git status --short` |
| 15 — table scope labels broader than Appendix | Fix now | Stated Appendix source files + writable spec list are the sole writable boundary; table labels context only |

*(All findings patched into the plan before any writer started. No owner decisions needed before dispatch; all fixes are plan-internal.)*

---

## Appendix — exact ownership manifest (2026-12-18 lcov)

Format: `missed-lines path` for owned source files (read-only for writers; tests only). "Writable existing specs" are
the only existing spec files your group may edit (≤300 lines). New files for additional concerns:
`<source>.<concern>.spec.ts` next to the source, checked with `test -e` first. All other existing specs are
read-only reference.

### G1 — Payroll run engine + overrides (435 missed lines, 3 files)

Owned source files (read-only for writers; tests only):

```
 365 src/payroll/payroll-run-engine.service.ts
  54 src/payroll/payroll-run-override.service.ts
  16 src/payroll/payroll-run.service.ts
```

Writable existing specs (edit only if the concern fits and file stays small; otherwise add a new `<source>.<concern>.spec.ts`):

- `src/payroll/payroll-run-override.service.spec.ts`
- `src/payroll/payroll-run.service.spec.ts`

### G2 — Payroll rest (exports, ESI, payslips, components, structures, off-cycle) (431 missed lines, 42 files)

Owned source files (read-only for writers; tests only):

```
  47 src/payroll/dto/payroll-esi.dto.ts
  46 src/payroll/esi-mc-export.service.ts
  35 src/payroll/payroll-payslips.service.ts
  32 src/payroll/salary-export.xlsx.ts
  25 src/payroll/payroll-esi.controller.ts
  20 src/payroll/payroll-components.service.ts
  20 src/payroll/payroll-heads.controller.ts
  19 src/payroll/dto/payroll-components.dto.ts
  19 src/payroll/salary-export.ts
  14 src/payroll/payroll-components.controller.ts
  14 src/payroll/salary-structures.controller.ts
  11 src/payroll/payroll-run.controller.ts
  10 src/payroll/dto/salary-structures.dto.ts
   8 src/payroll/esi-exclusion.service.ts
   8 src/payroll/payroll-statutory.controller.ts
   7 src/payroll/deduction-heads.service.ts
   7 src/payroll/offcycle-repeat-cancel.service.ts
   7 src/payroll/payroll-clock.service.ts
   7 src/payroll/payroll-payslips.controller.ts
   6 src/payroll/esi-run.ts
   6 src/payroll/payroll-lock.service.ts
   6 src/payroll/salary-structures.service.ts
   5 src/payroll/offcycle-validation.ts
   5 src/payroll/pf-config.service.ts
   5 src/payroll/salary-export.service.ts
   4 src/payroll/offcycle-cancel.service.ts
   4 src/payroll/offcycle-update.service.ts
   4 src/payroll/payroll-settings.service.ts
   4 src/payroll/pf-exclusion.service.ts
   3 src/payroll/offcycle-rows.ts
   3 src/payroll/payroll-offcycle.controller.ts
   3 src/payroll/payroll-offcycle.service.ts
   3 src/payroll/payroll.helpers.ts
   3 src/payroll/structure-lines.ts
   2 src/payroll/offcycle-repeat.service.ts
   2 src/payroll/offcycle-run.ts
   2 src/payroll/payroll-month-status.service.ts
   1 src/payroll/dto/payroll-deductions.dto.ts
   1 src/payroll/dto/payroll-settings.dto.ts
   1 src/payroll/offcycle-math.ts
   1 src/payroll/offcycle-repeat.ts
   1 src/payroll/payroll-config.controller.ts
```

Writable existing specs (edit only if the concern fits and file stays small; otherwise add a new `<source>.<concern>.spec.ts`):

- `src/payroll/esi-config.service.spec.ts`
- `src/payroll/esi-exclusion.service.spec.ts`
- `src/payroll/esi-run.spec.ts`
- `src/payroll/offcycle-cancel.service.spec.ts`
- `src/payroll/offcycle-math.spec.ts`
- `src/payroll/offcycle-pf-headroom.spec.ts`
- `src/payroll/offcycle-recovery.spec.ts`
- `src/payroll/offcycle-repeat.spec.ts`
- `src/payroll/offcycle-run.spec.ts`
- `src/payroll/offcycle-validation.spec.ts`
- `src/payroll/payroll-config.controller.spec.ts`
- `src/payroll/payroll-offcycle.controller.spec.ts`
- `src/payroll/payroll-settings.service.spec.ts`

### G3 — Employee import: parsing/template/rules (pure side) (376 missed lines, 20 files)

Owned source files (read-only for writers; tests only):

```
  94 src/members/import/employee-import.parse.ts
  68 src/members/import/employee-import.template.ts
  47 src/members/import/employee-import.row-fields.ts
  24 src/members/import/employee-import-plan.ts
  23 src/members/import/employee-import-errors.ts
  23 src/members/import/employee-import.file-rules.ts
  12 src/members/import/employee-import.row-rules.ts
   8 src/members/import/employee-import.fields.ts
   2 src/members/import/employee-import.validate.ts
   2 src/members/import/employee-import.rows.ts
   4 src/members/import/employee-import.manager-rules.ts
  19 src/members/import/employee-import.snapshot.ts
  18 src/members/import/employee-import-error-rows.ts
  11 src/members/import/employee-import-failed-rows.ts
   6 src/members/import/employee-import-status.read.ts
   6 src/members/import/employee-import-row-write.ts
   3 src/members/import/employee-import-audit.ts
   2 src/members/import/dto/commit-import.dto.ts
   2 src/members/import/dto/error-rows.dto.ts
   2 src/members/import/dto/validate-import.dto.ts
```

Writable existing specs (edit only if the concern fits and file stays small; otherwise add a new `<source>.<concern>.spec.ts`):

- `src/members/import/employee-import.esi.spec.ts`
- `src/members/import/employee-import.rows.spec.ts`

### G4 — Employee import: commit/stores/services + members surface (344 missed lines, 21 files)

Owned source files (read-only for writers; tests only):

```
  63 src/members/import/employee-import-commit.service.ts
  47 src/members/members.service.ts
  40 src/members/import/employee-import-batch.store.ts
  38 src/members/import/employee-import-undo.store.ts
  22 src/members/import/employee-import.controller.ts
  21 src/members/import/employee-import-runner.ts
  18 src/members/import/employee-import.check.service.ts
  16 src/members/import/employee-import-history.service.ts
  14 src/members/import/employee-import-history.read.ts
  11 src/members/import/employee-import-undo.service.ts
  11 src/members/import/import-rate-limit.ts
  10 src/members/import/employee-import.service.ts
  10 src/members/members.controller.ts
   7 src/members/import/employee-import-errors.service.ts
   5 src/members/member-remove.ts
   4 src/members/employment-write.ts
   2 src/members/authority-set.ts
   2 src/members/dto/members-page-query.dto.ts
   1 src/members/dto/audit-log-query.dto.ts
   1 src/members/dto/set-manager.dto.ts
   1 src/members/employment-rules.ts
```

Writable existing specs (edit only if the concern fits and file stays small; otherwise add a new `<source>.<concern>.spec.ts`):

- `src/members/import/employee-import-runner.spec.ts`
- `src/members/import/employee-import.controller.spec.ts`
- `src/members/member-remove.spec.ts`
- `src/members/members.controller.spec.ts`

### G5 — Attendance core services/models (380 missed lines, 30 files)

Owned source files (read-only for writers; tests only):

```
  90 src/attendance/corrections.service.ts
  65 src/attendance/dashboard.ts
  59 src/attendance/monthly.ts
  25 src/attendance/corrections.repository.ts
  17 src/attendance/day-status.read.ts
  14 src/attendance/check-in-out.replay.ts
  13 src/attendance/leave-read.service.ts
  13 src/attendance/leave.repository.ts
  10 src/attendance/dashboard-flags.ts
  10 src/attendance/offices.service.ts
   7 src/attendance/holidays-bulk.ts
   6 src/attendance/check-in-out.service.ts
   6 src/attendance/holidays.service.ts
   6 src/attendance/leave.service.ts
   5 src/attendance/check-in-out.rejections.ts
   5 src/attendance/leave-balance.service.ts
   4 src/attendance/attendance.service.ts
   4 src/attendance/me-attendance.service.ts
   3 src/attendance/leave-transition.ts
   2 src/attendance/check-in-out.leave.ts
   2 src/attendance/check-in-out.model.ts
   2 src/attendance/check-in-out.records.repository.ts
   2 src/attendance/check-in-out.repository.ts
   2 src/attendance/day-context.read.ts
   2 src/attendance/leave-types.service.ts
   2 src/attendance/weekly-offs.service.ts
   1 src/attendance/attendance-rpc.helpers.ts
   1 src/attendance/setup-incomplete-reason.ts
   1 src/attendance/trend.ts
   1 src/attendance/weekly-offs-response.model.ts
```

Writable existing specs (edit only if the concern fits and file stays small; otherwise add a new `<source>.<concern>.spec.ts`):

- `src/attendance/attendance.controller.spec.ts`
- `src/attendance/check-in-out.model.spec.ts`
- `src/attendance/check-in-out.repository.spec.ts`
- `src/attendance/corrections.service.spec.ts`
- `src/attendance/me-attendance.controller.spec.ts`
- `src/attendance/punches.read.spec.ts`
- `src/attendance/setup-incomplete-reason.spec.ts`
- `src/attendance/trend.spec.ts`
- `src/attendance/weekly-offs-response.model.spec.ts`
- `src/attendance/weekly-offs.controller.spec.ts`

### G6 — Attendance controllers/DTOs + auth, notifications, sync, webhooks (331 missed lines, 41 files)

Owned source files (read-only for writers; tests only):

```
  34 src/auth/auth.service.ts
  21 src/attendance/enrolments.controller.ts
  20 src/notifications/notifications.controller.ts
  19 src/attendance/leave.controller.ts
  16 src/auth/in-memory-otp-session.store.ts
  15 src/attendance/dashboard.controller.ts
  12 src/attendance/dto/weekly-off-days.validator.ts
  12 src/attendance/leave-types.controller.ts
  11 src/attendance/enrolments.repository.ts
  11 src/auth/invite-sms/devanagari-to-latin.ts
  11 src/sync/sync.controller.ts
  10 src/attendance/dto/holiday.dto.ts
  10 src/attendance/punches.controller.ts
  10 src/notifications/dto/notification-response.dto.ts
   8 src/attendance/enrolments.service.ts
   8 src/notifications/dto/list-notifications-query.dto.ts
   8 src/webhooks/dto/storage-event.dto.ts
   8 src/webhooks/webhooks.controller.ts
   7 src/attendance/dto/trend-range.dto.ts
   7 src/attendance/me-leave.controller.ts
   6 src/attendance/corrections.controller.ts
   6 src/attendance/holidays.controller.ts
   6 src/attendance/weekly-offs.repository.ts
   6 src/auth/auth.controller.ts
   6 src/auth/invite-sms/invite-sms.service.ts
   6 src/notifications/dto/mark-read.dto.ts
   5 src/notifications/dto/notification-count-response.dto.ts
   4 src/attendance/dto/dashboard-query.dto.ts
   4 src/attendance/dto/office-rules.validators.ts
   4 src/sync/dto/sync-request.dto.ts
   4 src/sync/dto/sync-response.dto.ts
   3 src/attendance/day-statuses.controller.ts
   2 src/attendance/dto/correction.dto.ts
   2 src/attendance/monthly.controller.ts
   2 src/notifications/notifications.service.ts
   2 src/webhooks/webhooks.service.ts
   1 src/attendance/dto/update-office.dto.ts
   1 src/attendance/offices.controller.ts
   1 src/auth/dto/invite-member.dto.ts
   1 src/auth/dto/setup-company.dto.ts
   1 src/auth/invite-sms/invite-sms-text.ts
```

Writable existing specs (edit only if the concern fits and file stays small; otherwise add a new `<source>.<concern>.spec.ts`):

- `src/attendance/dto/check-in-out.dto.spec.ts`
- `src/attendance/dto/leave.dto.spec.ts`
- `src/attendance/dto/office-address.dto.spec.ts`
- `src/attendance/holidays.controller.spec.ts`
- `src/attendance/leave-controllers.spec.ts`
- `src/attendance/offices.controller.spec.ts`
- `src/auth/auth.controller.spec.ts`
- `src/auth/invite-sms/invite-sms-resend.service.spec.ts`
- `src/auth/invite-sms/invite-sms-text.spec.ts`
- `src/auth/invite-sms/invite-sms.golive.spec.ts`
- `src/webhooks/webhooks.service.spec.ts`

### G7 — Admin, control-plane, users, skills, country codes (453 missed lines, 36 files)

Owned source files (read-only for writers; tests only):

```
  61 src/admin/admin.service.ts
  47 src/admin/admin-dossier.ts
  47 src/admin/admin-reports.service.ts
  27 src/app-modules/app-modules.controller.ts
  26 src/play-console/play-rollout.service.ts
  26 src/users/users.controller.ts
  16 src/play-console/admin-play.controller.ts
  15 src/skills/skills.controller.ts
  13 src/account-deletion/account-deletion.controller.ts
  13 src/admin/admin.controller.ts
  12 src/account-deletion/account-deletion-admin.controller.ts
  12 src/admin/admin-reports.controller.ts
  12 src/play-console/sync/play-sync.service.ts
  10 src/admin-config/admin-tenant-validity.controller.ts
  10 src/skills/skills.service.ts
  10 src/users/users.service.ts
   9 src/country-codes/country-codes.controller.ts
   9 src/country-codes/country-codes.service.ts
   8 src/account-deletion/dto/account-deletion-admin.dto.ts
   8 src/admin/dto/attachment-reports.dto.ts
   6 src/admin/dto/lookup-user-query.dto.ts
   6 src/play-console/play-reviews.service.ts
   6 src/play-console/sync/listing.fetcher.ts
   6 src/skills/dto/create-skill-request.dto.ts
   6 src/users/dto/avatar-upload-request.dto.ts
   5 src/admin-config/admin-config.service.ts
   5 src/admin-config/dto/tenant-validity.dto.ts
   5 src/country-codes/dto/country-code-response.dto.ts
   4 src/admin/dto/platform-admin-flag.dto.ts
   4 src/users/dto/confirm-avatar.dto.ts
   3 src/admin-config/admin-config.controller.ts
   2 src/users/dto/get-profile-query.dto.ts
   1 src/play-console/play-console-version.service.ts
   1 src/play-console/play-edit-session.ts
   1 src/play-console/play-errors.ts
   1 src/play-console/sync/tracks.fetcher.ts
```

Writable existing specs (edit only if the concern fits and file stays small; otherwise add a new `<source>.<concern>.spec.ts`):

- `src/account-deletion/account-deletion.service.spec.ts`
- `src/admin-config/admin-config.service.spec.ts`
- `src/admin-config/admin-tenant-validity.service.spec.ts`
- `src/app-modules/app-module-enforcement.spec.ts`
- `src/play-console/play-console-guards.spec.ts`
- `src/play-console/play-edit-session.spec.ts`
- `src/play-console/play-rollout.apply.spec.ts`
- `src/play-console/sync/play-sync.service.spec.ts`
- `src/skills/skills.service.spec.ts`
- `src/users/avatar.service.spec.ts`
- `src/users/dto/get-profile-query.dto.spec.ts`
- `src/users/users-access.spec.ts`

### G8 — Platform plumbing: telemetry, push, common (412 missed lines, 39 files)

Owned source files (read-only for writers; tests only):

```
  67 src/push/push-copy.ts
  58 src/telemetry/telemetry.ts
  38 src/common/spreadsheet/zip-guard.ts
  38 src/telemetry/runtime-metrics.ts
  17 src/telemetry/fastify-metrics.plugin.ts
  16 src/common/pg/pg-pool.factory.ts
  16 src/push/push.provider.ts
  14 src/push/device-tokens.controller.ts
  13 src/common/spreadsheet/cell-read.ts
  13 src/push/fcm-push-sender.ts
  13 src/telemetry/otlp-headers.ts
  11 src/common/allow-bodiless-delete.ts
   9 src/common/day-status/grid-reader.ts
   8 src/common/filters/global-exception.filter.ts
   8 src/common/route-body-limits.ts
   8 src/telemetry/index.ts
   7 src/common/factories/supabase-client.factory.ts
   6 src/common/correlation/correlation-logger.ts
   6 src/common/members/audit-rows.ts
   6 src/common/pg/db-pool-metrics.binder.ts
   5 src/common/auth/membership-resolver.ts
   4 src/common/uploads/image-upload.ts
   4 src/common/xlsx-body-parser.ts
   3 src/common/guards/subscription-expiry.guard.ts
   3 src/telemetry/app-metrics.ts
   2 src/common/day-status/day-context.ts
   2 src/common/decorators/current-user.decorator.ts
   2 src/common/interceptors/idempotency.interceptor.ts
   2 src/common/spreadsheet/formula-escape.ts
   2 src/common/utils/trim.transformer.ts
   2 src/push/noop-push-sender.ts
   2 src/push/push-sweep.service.ts
   1 src/common/correlation/correlation-headers.ts
   1 src/common/cors/cors-origins.ts
   1 src/common/fastify-adapter-options.ts
   1 src/common/members/company-members.ts
   1 src/common/members/manager-assignment.ts
   1 src/common/members/member-rpc-error.ts
   1 src/common/utils/cursor.util.ts
```

Writable existing specs (edit only if the concern fits and file stays small; otherwise add a new `<source>.<concern>.spec.ts`):

- `src/attendance/approval-reassignment.spec.ts`
- `src/attendance/reminder-metrics.spec.ts`
- `src/common/auth/membership-resolver.spec.ts`
- `src/common/correlation/correlation-logger.spec.ts`
- `src/common/cors/cors-options.spec.ts`
- `src/common/cors/cors-origins.spec.ts`
- `src/common/day-status/monthly-summary.model.spec.ts`
- `src/common/filters/global-exception.filter.spec.ts`
- `src/common/guards/subscription-expiry.guard.spec.ts`
- `src/common/interceptors/platform-audit.interceptor.spec.ts`
- `src/common/members/company-members.spec.ts`
- `src/common/members/member-rpc-error.spec.ts`
- `src/common/utils/cursor.util.spec.ts`
- `src/push/device-tokens.service.spec.ts`
- `src/push/fcm-push-sender.spec.ts`
- `src/push/push-copy.spec.ts`
- `src/telemetry/app-metrics.spec.ts`

### G9 — Customers, jobs, reports, company, storage, places, misc (440 missed lines, 52 files)

Owned source files (read-only for writers; tests only):

```
  55 src/customers/customers.service.ts
  32 src/jobs/attachment-reports.service.ts
  32 src/jobs/jobs.service.ts
  31 src/company/company.service.ts
  26 src/customers/dto/customer-detail-response.dto.ts
  25 src/customers/customers.controller.ts
  22 src/storage/storage.service.ts
  17 src/customers/dto/customer-list-item.dto.ts
  16 src/jobs/jobs.controller.ts
  13 src/customers/dto/customers-page-query.dto.ts
  12 src/reports/registry/payslip.template.ts
  11 src/contact-requests/contact-requests.controller.ts
   9 src/customers/dto/list-customers-query.dto.ts
   8 src/company/company.controller.ts
   8 src/reports/templates/brand-kit/data-table.ts
   7 src/customers/import/import-commit.replay.ts
   7 src/job-reports/job-reports.service.ts
   7 src/reports/registry/attendance.data.ts
   6 src/company/company-logo.service.ts
   6 src/customers/dto/get-customer-detail-query.dto.ts
   6 src/job-reports/job-reports.controller.ts
   6 src/jobs/attachments.service.ts
   5 src/job-reports/job-report-data.ts
   5 src/reports/engine/pdf-renderer.stub.ts
   5 src/reports/registry/attendance.definition.ts
   4 src/job-reports/approval-queue.service.ts
   4 src/jobs/pending-job-notifications.ts
   4 src/jobs/workflow.service.ts
   4 src/reports/engine/report-worker.ts
   3 src/company/business-types.repo.ts
   3 src/company/dto/update-company.dto.ts
   3 src/contact-requests/dto/contact-request-response.dto.ts
   3 src/jobs/job-notifications.ts
   3 src/places/dto/reverse-query.dto.ts
   3 src/places/places.controller.ts
   3 src/reports/reports.controller.ts
   3 src/reports/reports.service.ts
   2 src/customers/import/import-commit.writes.ts
   2 src/job-reports/dto/approval-queue-query.dto.ts
   2 src/jobs/dto/create-job.dto.ts
   2 src/jobs/dto/jobs-page-query.dto.ts
   2 src/jobs/dto/list-jobs-query.dto.ts
   2 src/jobs/workflow-template.model.ts
   2 src/reports/registry/report-registry.ts
   2 src/reports/report-queue.service.ts
   1 src/customers/import/import-rows.phone.ts
   1 src/customers/import/import.controller.ts
   1 src/job-reports/dto/own-pending-query.dto.ts
   1 src/places/places.service.ts
   1 src/reports/registry/technician-job-activity.data.ts
   1 src/reports/registry/technician-job-activity.definition.ts
   1 src/reports/templates/brand-kit/sections.ts
```

Writable existing specs (edit only if the concern fits and file stays small; otherwise add a new `<source>.<concern>.spec.ts`):

- `src/company/company-logo.service.spec.ts`
- `src/company/company.controller.spec.ts`
- `src/company/company.service.spec.ts`
- `src/contact-requests/contact-requests.service.spec.ts`
- `src/customers/import/import-commit.claim.qa.spec.ts`
- `src/customers/import/import-commit.replay.qa.spec.ts`
- `src/job-reports/job-report-data.spec.ts`
- `src/job-reports/job-reports.controller.spec.ts`
- `src/jobs/dto/create-job.dto.spec.ts`
- `src/jobs/dto/list-jobs-query.dto.spec.ts`
- `src/jobs/employee-submission.spec.ts`
- `src/jobs/owner-edits-pending-jobs.spec.ts`
- `src/places/places.controller.geocode.spec.ts`
- `src/places/places.geocode-fallback.qa.spec.ts`
- `src/places/places.geocode-gaps.qa.spec.ts`
- `src/reports/engine/pdfmake-renderer.render.spec.ts`
- `src/reports/registry/attendance.definition.spec.ts`
- `src/reports/registry/payslip.definition.spec.ts`
- `src/reports/registry/report-registry.spec.ts`
- `src/reports/registry/technician-job-activity.definition.spec.ts`
- `src/reports/registry/technician-job-activity.flags.spec.ts`
- `src/reports/registry/technician-job-activity.metrics.spec.ts`
- `src/reports/reports.controller.spec.ts`
- `src/reports/templates/brand-kit/sections.spec.ts`
- `src/storage/storage.service.spec.ts`


---

## Build record (2026-12-18 / 19)

Status: COMPLETE — all 9 groups accepted after writer → fresh-context BMAD + ponytail review → fixer → scoped
re-review; final scoped whole-diff review clean. **No commit/push** (owner consent pending).

### Results

- Suite: **276 → 544 suites**; tests **5,290 → 7,320**; all passing.
- Coverage (TZ=Asia/Kolkata `bun run test:cov`):

| Metric | Before | After | Δ |
| --- | ---: | ---: | ---: |
| Lines | 79.99% (14,402 / 18,004) | **99.52%** (17,918 / 18,004) | +19.53 |
| Statements | 79.49% | **99.18%** (19,224 / 19,382) | +19.69 |
| Branches | 71.04% | **89.71%** (11,200 / 12,484) | +18.67 |
| Functions | 73.29% | **99.13%** (3,104 / 3,131) | +25.84 |

- Goal bar met: ≥88% minimum / ≥90% stretch → **99.52%**; every group > 50% bar (only 86 missed lines remain).
- `node scripts/coverage-ratchet.mjs` (no `--update`): exit 0, improved all metrics; `coverage-baseline.json`
  unchanged (CI raises it on merge).
- `bun run typecheck`: clean. `bun run format:check`: all 1,194 files formatted.
- Full `bun run test` green before coverage run: 544 suites / 7,320 tests.
- Scope: **45 modified spec files + 268 new spec files = 313 spec-only changes**; zero production/config/shared/
  helper/lockfile/baseline edits; zero deletions; no temp files. Meta repo: only this plan file untracked (plus
  pre-existing `artifacts/test-artifacts/`).
- Not run per plan: `bun run lint` (mutates tree + pre-existing backlog); `test:e2e` (unit-only pass; real-DB legs
  remain in deferred-work ledger).

### Per-group summary (after BMAD + ponytail review/fix loops)

- **G1** payroll engine/overrides: 11 specs / 68 tests; review returned 16 findings (6 medium, 10 low) — fixer
  patched recovery own-month/delete, divisors, effective dating, PF/ESI overrides, clear `requireActive:false`
  lock order, destroy-and-replace delete, dedupe/exclusions/applied-off-cycle/unpaid-leave/multi-slip numbering,
  contract assertions and cheap residual paths; re-review closed all (one lock-order assertion regression caught
  and fixed). Accepted residuals: >20k population guard, orphan read-error/null-key fallback, partially-absorbed
  own-month summary, ESI/PF warning text; 3 specs ~301–327 lines (marginal to ~300 guideline).
- **G2** payroll rest: 49 specs; review returned 10 actionable findings + 1 house-idiom exception (file-scoped
  `jest.mock` accepted). Fixer added query-arg assertions (eq/order/lte/limit), split list errors per table,
  13-digit width pin, 60/61 char name boundary, removed no-behaviour DTO view tests + duplicates, strict SQL
  fallbacks, split oversized specs. All closed. Residual: `structure-lines.ts:82` unreachable.
- **G3** employee import parse/template/rules: 22 specs / 247+ tests; 6 findings fixed (warning>error precedence,
  full invite args + 14 employment-field mappings + reactivated, sharedFormula/result-null, empty skill
  segments, Lists protection, SQL dispatch). All closed. Residuals: `oldCode` undefined, `issueByRow ?? ''`,
  `own_role ?? ''` branch-only.
- **G4** employee import commit/stores + members: 31 specs; 15 findings fixed (rate-limit wiring across all 3
  checks, tracked-authority gate-effect tests for remove/changeRole/setActive, `@Can('member.employment')` on
  all 9 handlers, tenant params + SQL predicates in undo store, idempotency fingerprint rows/inviteMode, spy
  restore, needsApproval status, rate-limit prune, log redaction, runner continuation/summary args, snapshot
  office, unknown DTO keys, setJobSettings exact args). All closed. No residuals.
- **G5** attendance core: 35 specs / 196 tests; 10 findings fixed (holiday scope/cap fixture masked by slice,
  authority refusals at all 3 corrections call-sites, `readOwnBalances`, leave cursor scope, check-in/out
  races/rejections, overlap constraint mapping, todayRecord/holiday scope, remove gate/note 500 boundary,
  weekly-offs overrides + hint, burned-key no-write assertion, strict fakes, 307-line split). All closed.
  Residuals (~35 lines): leave-read preview branches, capture/credit-filter + readEmployeeBalances not-found,
  fake-location no-admin alert, records repo missing-open-record, vanished leave, resolveTenantToday null-data,
  and read-only large-spec gaps (offices/holidays-bulk/holidays/leave-services).
- **G6** attendance shell + auth/notifications/sync/webhooks: 39 specs / 376+ tests; 1 finding fixed (notification
  DTO validation spec: MarkReadDto/ListNotificationsQueryDto boundaries). Closed. Residual: response DTO property
  decorator metadata only.
- **G7** admin/control-plane: 40 specs; 4 findings fixed (dial-code fallback input, throwing SQL stubs + explicit
  branches, tautological DTO test removed, full payloadSummary key order). Closed. Residual:
  `play-edit-session.ts:40` unreachable rejection callback.
- **G8** platform plumbing: 39 specs (29 new + fixer additions + 8 edited); 7 findings fixed (grid-reader success
  assembly spec, leave.approved reason non-leak, histogram ms→s unit, FCM/provider init rejection, companyExists
  query args, zip-guard misnamed test, current-user decorator + residual accounting). Closed. Residuals:
  push-copy invalid-date fallback, day-context defensive Intl guard.
- **G9** business modules: 51 specs; 4 findings fixed (updateJob PT404, import insertClaim network catch,
  rejected-attempts read failure/pagination, split 309/310-line specs). Closed. Accepted residuals:
  `pdf-renderer.stub.ts` dead placeholder, brand-kit `data-table.ts` layout callbacks, `jobs.service.ts:558`
  log-only warning, `pending-job-notifications.ts:86` unreachable empty-rows return, `create-job.dto.ts:38`
  Swagger metadata, dead `isPlainBoolean`.

### Review triage summary

- Plan review (fresh context): 15 findings (6 high, 6 medium, 3 low) — all folded before work started.
- Per-group BMAD (Blind Hunter / Edge Case Hunter / Verification Gap / Acceptance Auditor) + ponytail: every
  finding triaged; all substantive findings fixed in writer sessions and verified by scoped re-review; only
  unreachable/defensive branches, dead placeholder code and house-idiom file-scoped `jest.mock` accepted with
  recorded reasons. Zero owner decisions required during execution.
- Final scoped whole-diff review (fresh context): clean — ownership/hygiene, forbidden patterns, duplicate
  coverage, residual accuracy and meta-repo status all verified.

### Deferred / follow-up candidates (not edited in `deferred-work.md`)

- Delete dead code (needs a production change + owner consent): `src/reports/engine/pdf-renderer.stub.ts`,
  `isPlainBoolean` in `src/jobs/workflow-template.model.ts`.
- Remaining real-DB integration legs from the ledger (day-status parity, pendingLeaveRequests view column, etc.)
  stay deferred — this pass was unit-only.
- Coverage ratchet: `coverage-baseline.json` stays at old values; CI raises it on the merge of this branch
  (push to `main`). Do not run `coverage:bump` manually.

---

## Continued review round 2 (2026-12-19)

After round 1 integration, the owner asked to continue reviewing with BMAD + ponytail. A second fresh-context
review round ran over the whole 313-spec change set: **Blind Hunter**, **Edge Case Hunter**, **Verification Gap**,
**Acceptance Auditor**, and **ponytail-review**. Findings were consolidated into one fixer pass per group (same
writer sessions), then scoped re-reviews by the group reviewers.

### Scope amendments recorded (lead, from round-2 findings)

- **Test-only helpers allowed:** `src/payroll/payroll-run-engine-test-builder.ts`,
  `src/members/import/employee-import-runner-test-builder.ts`,
  `src/attendance/corrections-service-test-builder.ts` — shared fakes/fixtures extracted from duplicated spec setup
  (ponytail finding). They are test-only, contain only mocks/fixtures, and match the existing `*-test-builder.ts`
  convention. `tsconfig.build.json` excludes `**/*-test-builder.ts` (generalized from `**/offcycle-test-builder.ts`)
  so they are not typechecked or emitted into the production build; Jest coverage already excludes
  `!**/*-test-builder.ts`.
- **Production fix (lead, applied serially after writers quiesced):**
  `src/common/spreadsheet/zip-guard.ts` — after adding each entry's inflated size, reject
  `used > maxInflatedBytes` with `ZipGuardError('too_much_data')`. The previous `maxOutputLength:
  Math.max(budget, 1)` let one inflated byte through after exact budget exhaustion (2-byte + 1-byte deflated entries
  with budget 2 resolved). Regression test added in `src/common/spreadsheet/zip-guard.spec.ts`
  ("refuses a deflated entry expanding one byte after exact budget exhaustion") — red without the fix, green
  after; 12 tests pass 3x.
- **Accepted with recorded reason:**
  - `PayrollRunOverrideDto.acknowledgedLiability: false` passes DTO `@IsBoolean` but the service enforces `=== true`
    with the documented 422 contract; adding DTO `@IsIn([true])` would turn it into a 400 validation-pipe error and
    contradict the controller's documented `@ApiResponse(422)`. The 422 service contract is pinned in
    `payroll-run-override.service.save.spec.ts`.
  - `PayrollRunOverrideService.save/clear` do not re-validate `targetUserId` UUID in the service for direct calls:
    both HTTP routes pin `@Param('userId', ParseUUIDPipe)` (now asserted by route-arguments metadata in
    `payroll-run-override.service.clear.spec.ts`); `list` validates its query-string `userId` because it has no
    pipe.
  - CSV request-level spec keeps its self-contained Fastify registration: parser registration is unit-pinned in
    `xlsx-body-parser.spec.ts`, and request-level CSV Buffer + leading-zero parsing is the folded ledger test;
    `main.ts` bootstrap is not unit-bootstrapped.

### Round-2 triage (per group)

- **G1** — fixed: engine filter recording/assertions (tenant/period/status/ids), all 17 reachable warning/recovery
  lines closed (`warnings-recovery.spec.ts`), shared test-builder extracted (engine specs now 86–299 lines),
  override route `ParseUUIDPipe` metadata pinned. Re-review: all tests real; helper scope resolved by tsconfig
  exclusion above. Residuals after final follow-up: 1 defensive line (`:957`, >20k population guard); `:864`
  (zero-employee recovery-list callback) was covered after round 2 by `payroll-run-engine.residuals.spec.ts`.
- **G2** — fixed: full `PutPayrollRunOverrideDto` validation matrix (new `dto/payroll-run.dto.validation.spec.ts`);
  `esi-exclusion.service.spec.ts` absent-row read (`excluded:false`, epoch `updatedAt`). Re-review closed.
- **G3** — fixed: row-level formula-character matrix for every non-date/non-mobile `IMPORT_COLUMNS` × `= + - @` and
  leading whitespace; lone-bank-account no-warning case. Re-review closed.
- **G4** — fixed: runner failure log redaction + continuation; shared `employee-import-runner-test-builder.ts`
  (runner specs 118/213 lines); audit-log `data:null` and null tenant/target/details mapping. Re-review closed.
- **G5** — fixed: shared `corrections-service-test-builder.ts` (all 7 corrections specs strict fallback); strict
  SQL fallbacks in monthly/dashboard/day-context specs; day-context query bindings asserted; leave-cancel retry /
  409 / `cancelledDates`; holidays-bulk cap + name/description limits; check-in-only correction + open-record old
  value; unassigned-office dashboard; holiday office-cell + office-scoped comparison. Re-review pending/closed
  below. Residuals reduced by 12 lines.
- **G6** — fixed: real `checkOtpCode` master-OTP rejection for account deletion (new spec); wrong-OTP remaining TTL
  exact values (`90`, clamped `1`) with fake timers (new spec); Devanagari visarga after matra/virama. Re-review
  closed. G6 has 0 missed lines.
- **G7** — fixed: account-deletion `@Can`/`@AnyMember`/`@Public` metadata + real `PermissionsGuard` decisions;
  dossier pg `Date`→ISO mapping; strict dossier SQL fallbacks. Re-review closed.
- **G8** — fixed: grid-reader `(sql, params)` bindings/predicates asserted across all 14 queries; zip-guard
  off-by-one source fix + regression test (above). Re-review: grid-reader closed; zip regression green.
- **G9** — fixed: business-types delete args/exclusion/no-delete-on-error; attachment-reports filter tuples;
  `deleteObject` command input + warning; attendance report 200/201 cap boundary (new spec); routeJobSubmission
  zero-row warning + duplicate-alert filter (new spec); lastJobDate newest-wins ordering (new spec). Re-review
  closed.
- **Acceptance Auditor report corrections** — reconcile per-group spec counts to actual files, G5 residual count
  and names, remove stale G6/G8 line-residual claims (branch-only/0 lines), correct over-300 file count, note
  review-fix specs for baseline 0-miss sources — applied in the round-2 final results block below.

### Round-2 final results (2026-12-19)

- Full `TZ=Asia/Kolkata bun run test`: **554 suites / 7,417 tests passed**.
- Full `TZ=Asia/Kolkata bun run test:cov`: **554 suites / 7,417 tests passed**.
- Coverage:

| Metric | Round 1 | After round 2 | Δ vs baseline |
| --- | ---: | ---: | ---: |
| Lines | 99.52% (17,918 / 18,004) | **99.68%** (17,948 / 18,005) | +19.69 |
| Statements | 99.18% (19,224 / 19,382) | **99.34%** (19,257 / 19,384) | +20.02 |
| Branches | 89.71% (11,200 / 12,484) | **90.05%** (11,244 / 12,486) | +19.17 |
| Functions | 99.13% (3,104 / 3,131) | **99.26%** (3,108 / 3,131) | +26.13 |

- `node scripts/coverage-ratchet.mjs` (no `--update`): exit 0, improved all metrics; `coverage-baseline.json` unchanged.
- `bun run typecheck`: clean (no test-builder files in build program — `tsc -p tsconfig.build.json --listFilesOnly`).
- `bun run format:check`: all 1,207 files formatted.
- Working tree: **45 modified specs + 278 new specs = 323 spec files**; non-spec changes: `src/common/spreadsheet/zip-guard.ts`
  (production fix), `tsconfig.build.json` (generalized `**/*-test-builder.ts` exclusion), 3 new test-only
  `*-test-builder.ts` helpers. Zero deletions, zero temp/stray files, lockfile/baseline untouched. Meta repo:
  only this plan file untracked (+ pre-existing `artifacts/test-artifacts/`).
- Remaining residual missed lines: **57 across 20 files**:
  - G5 (38 / 11 files): `leave-read.service.ts` 10 (preview/action rejection/span branches; 1428-line spec
    read-only), `offices.service.ts` 10 (office read error branches; 1292-line spec read-only),
    `holidays.service.ts` 4 (unexpected rethrow + update/delete not-found; 758-line spec read-only),
    `leave.service.ts` 2 (employee_cancel arm + no-active-admin log), `leave-balance.service.ts` 2 (capture
    credit filter + readEmployeeBalances not-found), `leave-types.service.ts` 2 (read error 500; 798-line spec
    read-only), `check-in-out.rejections.ts` 2 (no-active-admin fake-location alert log/return),
    `check-in-out.leave.ts` 2 (vanished-leave contract-break return), `check-in-out.records.repository.ts` 2
    (matched-no-open-record 500), `holidays-bulk.ts` 1 (sheet-less workbook unreachable via ExcelJS),
    `attendance-rpc.helpers.ts` 1 (`resolveTenantToday` null-data 500).
  - G9 (15 / 5 files): `brand-kit/data-table.ts` 7 (layout callbacks, plan-accepted), `pdf-renderer.stub.ts` 5
    (dead placeholder, recommend deletion), `pending-job-notifications.ts` 1 (unreachable empty-rows early
    return), `workflow-template.model.ts` 1 (dead `isPlainBoolean`), `create-job.dto.ts` 1 (Swagger metadata).
  - G1 (1): `payroll-run-engine.service.ts:957` (>20k population guard, accepted defensive). G2 (1):
    `structure-lines.ts` (unreachable defensive branch). G7 (1): `play-edit-session.ts` (unreachable rejection
    callback). G8 (1): `day-context.ts` (defensive Intl parts guard; push-copy has 0 missed lines). G3/G4/G6: 0.
  - Final follow-up: line `payroll-run-engine.service.ts:864` (`recoveries.reduce` in the zero-employee run
    branch) was covered by a new zero-employee + prior-recovery fixture (`payroll-run-engine.residuals.spec.ts`).

### Round-1 report accuracy corrections (Acceptance Auditor)

- Per-group spec counts in the round-1 summary were inaccurate (they summed to 317 vs 313 actual then, from
  splits/merges). Superseded by the verified final totals: **45 modified + 278 new = 323 spec files**.
- G5 residual was 50 lines across 11 files after round 1 (not ~35); after round 2 it is 38 lines across the same
  11 files, all named above.
- G6 has 0 missed lines (no response-DTO line residuals); G8's only line residual is `day-context.ts:105`
  (`push-copy.ts` has 0 missed lines) — branch-only residuals are not line residuals.
- Over-300-line files: four G1 specs were >300 after round 1; round-2 compaction reduced the engine specs
  (86–299) leaving only `payroll-run.service.lifecycle.spec.ts` at 309 (marginal ~300 accepted).
- `employment-rules.dto-validation.spec.ts` / `employment-write.rules.spec.ts` exercise `UpdateEmploymentDto`
  and `validation-pipe-options.ts` (baseline 0-miss sources) to satisfy the folded G4 ledger item.
- Round-2 also added test specs for reviewed 0-miss baseline sources: `payroll-run.dto.ts` validation, and
  route/metadata specs for account-deletion controllers.

### Round-2 final review

Final scoped whole-diff review (fresh context) after round 2: **clean** except one low report-accuracy finding
(the plan's G1 residual list named 4 lines when LCOV had 2: `:864` and `:957`). Folded: line `:864` was then
covered by a new zero-employee + prior-recovery test (7 tests pass 3x in `residuals.spec.ts`); final totals were
re-measured (`test:cov` 554 suites / 7,417 tests; lines 99.68%, 57 missed lines / 20 files; ratchet exit 0) and
this record was corrected to the single residual `:957`. Final tree: 45 modified specs + 278 new specs = 323 spec
files, plus `zip-guard.ts` fix, `tsconfig.build.json` exclusion, and 3 test-only `*-test-builder.ts` helpers;
no deletions, temp files, or commits.
