# Plan — Story 5: make invite, employment save and office enrolment composable in one transaction

| | |
|---|---|
| Status | built 2026-11-29 (fenzit-be) — tests owed after the owner confirms the feature |
| Layer | BE (fenzit-be) — refactor, no behaviour change |
| Covers | enables CAP-6 (per-row all-or-nothing save) |
| Depends on | Story 1 |
| Checkpoint | spec_checkpoint — owner reviews before build (touches the live invite path) |
| Plan review | done 2026-11-29 — patches folded in below ("Plan review patches" override Scope/ACs where they differ); owner questions answered 2026-11-29 (see "Owner answers") |

## Why this layer / why a separate story
A row must be saved fully or not at all (CAP-6): user + membership + skills + employment fields + office. Today these are three separate writes:
- invite: `AuthService.runInviteTx(tx, …)` — already tx-based but `private`, and it does locks + caller check inside.
- employment: `MembersService.updateEmployment` — uses the **Supabase admin client**, not a pg transaction.
- office: `EnrolmentsService.setEnrolment` — opens **its own** pg transaction.
Splitting the refactor from the import keeps the risky change reviewable and proves the existing endpoints behave exactly as before.

## Scope
1. **Invite core** — move the body of `runInviteTx` into `src/auth/invite-core.ts` as an exported function `inviteInTx(tx, deps, { caller, tenantId, dto, role, skillIds })`. `AuthService.inviteMember` calls it unchanged. Same locks, same order, same errors.
2. **Employment write** — extract the validation + column-building half of `updateEmployment` into `src/members/employment-write.ts`: `buildEmploymentUpdate(row, dto, today)` (pure; returns `{ updates, changedFields }` or throws the same 422/409s) and `writeEmploymentInTx(tx, tenantId, userId, updates)` (pg `update … where user_id and tenant_id`, maps the employee-code unique violation to the same 409). `updateEmployment` keeps its current external behaviour (it may keep using the admin client for the read, or move to pg — pick the smaller diff, behaviour identical).
3. **Office enrolment** — split `setEnrolment` into the public method (opens tx, maps errors as today) and an exported `enrolInTx(tx, tenantId, employeeId, officeId, startDate)`. Check carefully: `openLifecycle` takes the tenant lock; the invite core also takes `attendance_lock_tenant` — same lock in the same tx is re-entrant for advisory xact locks, confirm by reading the function. Also check the coverage constraint trigger (DEFERRABLE INITIALLY DEFERRED) still validates at the row's COMMIT, and that enrolling an **invited** member is allowed (if the enrolment path rejects invited members, record that and ask the owner whether import should skip office for now).
4. Move code into new files so `auth.service.ts` (1215 lines) and `members.service.ts` (1654) shrink, not grow.

## Open points — checked in code (2026-11-29)
1. **Invited member can be enrolled: yes.** `readEmployee` (`src/attendance/enrolments.repository.ts`) accepts any status except `removed`; `requireTenantEmployee` blocks only `deactivated`. No owner question needed.
2. **Lock clash: none.** Invite takes `attendance_lock_tenant(t, true)` (exclusive); enrolment takes `(t, false)` (shared). Both are `pg_advisory_xact_lock*` on the same key; a transaction never conflicts with its own locks, so the shared call returns at once.
3. **Deferred coverage trigger: works, one catch.** It fires at COMMIT, so a bad row rolls back fully (what we want). But today the 23514 → `ATTENDANCE_ASSIGNMENT_GAP` mapping sits around `setEnrolment`'s own commit. In the import, the row runner owns the commit, so it must map that error to the row's issue.

## Out of scope
Any behaviour change, new endpoint, or import code.

## Acceptance criteria
1. Full fenzit-be unit + e2e + real-DB suites pass with **no test edits** except import paths.
2. A throwaway real-DB probe (not committed) runs invite + employment + enrolment in one tx, throws at the end, and confirms nothing persisted (no user, no membership, no assignment, sequence counter rolled back).
3. Same probe without the throw persists all three.

## Risk
Highest-risk story of the set (live invite path, prod incident history 2026-11-25). Reviewer must diff error contracts line by line.

## Tests (after owner confirms)
Real-DB leg for the composed transaction (rollback leaves nothing; employee-code race still steps over).

## Plan review patches (2026-11-29)
- **Correction to open point 1:** enrolment accepts role `employee` only (`readEmployee` filters `m.role = 'employee'`), not disabled, not removed/deactivated. Invited is fine. Plan 4 errors on Office for Admin/Viewer rows.
- **Correction to open point 3:** the row runner maps by `err.hint` first (`ATTENDANCE_ASSIGNMENT_GAP`), then by `err.constraint` name — never by `err.code` alone (23514 also comes from the immediate memberships CHECKs).
- **P1 (high).** Every pg read of the employment row selects `join_date`, `exit_date`, `date_of_birth` as `::text` (node-pg returns JS `Date`; the no-change check and exit/join compare strings). The reader returns the same `EmploymentRow` shape the admin client gives. AC: one row read both ways gives identical objects.
- **P2 (high).** `writeEmploymentInTx` and the row runner never log or store `err.detail` / `err.message` from pg ("Failing row contains (…)" holds PAN/bank/UAN). Log only code, constraint, hint.
- **P3.** One pg write path for employment, used by both PATCH /members/:id/employment and the import (no second copy of the error mapping).
- **P4.** Skill check (active skills of this company) moves into `inviteInTx` as a pg query inside the tx (today it is in `inviteMember` via the admin client) — so the import re-checks at commit.
- **P5.** Move `insertAuditRows(tx, …)` to a shared helper. Plan 6 writes `member.invite` and `member.employment_update` (changed field names only, never values) inside the row tx.
- **P6.** Add scope item 5: extract `removeInTx(tx, actorId, tenantId, memberUserId, via?)` from `MembersService.remove` (with its private helpers); DELETE /members/:id calls it unchanged. Plan 7 uses it.
- **P7.** Optional `employeeCode` input to `inviteInTx`, used instead of minting (no burnt sequence number, no gap). Re-activated member's code: see Q-6.
- **AC 1 changed:** no assertion changes; test setup may move from the admin-client fake to a pg fake.
- **AC 2/3 changed:** the probe runs on the local / real-DB test database, never prod (`pnlvreaijzslfymlnoti` holds live data). It covers (a) a throw after enrolment, (b) a bad office causing 23514 at COMMIT, (c) a re-activated member rolled back to `removed` with the old manager. Each checks no user, membership, skills or assignment rows remain and the sequence value is unchanged. It becomes the committed real-DB test after the owner confirms.
- Accepted (reviewer checked): savepoint reuse inside the row tx is safe; lock order (phone → tenant exclusive → rows) has no deadlock cycle with single invite, enrolment, remove or setActive; exclusive then shared lock in one tx is fine; `setEnrolment` does nothing after commit; commit-time errors reach the caller's catch (`withTransaction` commits inside try); RLS/`updated_at` trigger behave the same on both paths; the caller check repeats per row (an admin demoted mid-import fails the remaining rows — correct).
- Owner decision 2026-11-29: invite + employment + office succeed together or the row rolls back.

## Owner answers (2026-11-29)
- **Q-3:** `inviteInTx` takes an option `allowInvitedManager` (default false). Single invite keeps today's rule (active only). Import passes true: the manager may be `invited` or `active`. Implement as a flag on `assertManagerAssignable` (same cycle/depth checks), not a copy.
- **Q-6:** a re-activated member keeps the old code; the `employeeCode` input is ignored for them (import shows a warning).
- **Q-7:** re-activation inside `inviteInTx` clears `exit_date` — behaviour change for single invite too; note it in the review and the API docs (pre-launch, allowed).

## Review Findings (code review 2026-11-29, group 1: stories 1 and 5)

All patches applied 2026-11-29. Typecheck clean in `src/`; 44 suites, 903 tests pass. Lint errors left on these files were already at HEAD (unsafe-any destructures, unused `Role` in auth.controller). The web copy of the contract (`fenzit-web` sync) is still to do when the web stories start. `writeEmploymentInTx` now maps 23505 on `memberships_tenant_employee_code_key`, the four shape CHECKs (UAN, bank, PAN, IFSC) to 422, the two join/exit CHECKs to 409, anything else to 500, and refuses a column outside the employment list.

Four lenses (blind hunter, edge case hunter, verification gap, acceptance auditor) over the uncommitted fenzit-be diff for stories 1 and 5. Claims checked against the code, eslint/prettier and the live DB.

- [x] [Review][Decision] Two employment write paths (plan 5 P3) — owner chose to move PATCH onto the pg path. GET/PATCH employment now read with `readEmploymentInTx` and write with `writeEmploymentInTx` in one transaction (code probe included); the audit entry stays after the commit so a failed audit still never undoes the save. Spec fake moved from the admin client to pg; assertions unchanged.
- [x] [Review][Patch] Lint and format fail on the changed files: 10 unused imports in `members.service.ts`, two orphaned JSDoc comments, duplicate `EMPLOYMENT_COLUMNS`, import after a statement in `invite-core.ts`, `Logger('AuthService')` in the new modules, prettier on the changed files [src/members/members.service.ts:25]
- [x] [Review][Patch] Employment contract JSON not regenerated: still UAN 20 / bank 35, no pattern (plan 1 P2) [contracts/employment.schema.json:66]
- [x] [Review][Patch] Clearing UAN or bank with an empty string now gets a 422; the DTO says empty-after-trim is a clear [src/members/dto/update-employment.dto.ts:169]
- [x] [Review][Patch] Named `EMP-NNN` codes from an import never move `employee_sequences`; a later single invite can hit 5 taken codes and return 500 [src/auth/invite-core.ts:261]
- [x] [Review][Patch] `assertSkillsActive` counts rows against a list that may hold duplicates; an import row with "Fitter, fitter" fails as "invalid skill" [src/auth/invite-helpers.ts:60]
- [x] [Review][Patch] `writeEmploymentInTx` maps every 23505 to the duplicate-code 409 and every other 23514 to the stale-read 409; plan 1 P4 wants the constraint name checked and anything else as 500 [src/members/employment-write.ts:240]
- [x] [Review][Patch] `isOldEnough` lets a far-future DOB (year 9986 or later) pass; add a future-date guard [src/members/employment-rules.ts:17]
- [x] [Review][Patch] PAN and IFSC regexes are copied in the DTO and the import row rules; move them to `employment-rules.ts` [src/members/import/employee-import.row-rules.ts:19]
- [x] [Review][Patch] Q-7 (re-activation clears `exit_date`) is not in the invite API docs [src/auth/auth.controller.ts]
- [x] [Review][Patch] `scratch-story5-check.sh` is staged in fenzit-be and holds real ids; unstage and delete before commit [scratch-story5-check.sh]
- [x] [Review][Defer] No tests for the new behaviour on existing endpoints (UAN/bank shape 422, the 23514→422 mapping, age 14 with boundaries, `exit_date` reset, contract drift check) or for the story 5 rollback probe — deferred, test phase after the owner confirms the feature
- [x] [Review][Defer] `members.service.ts` (~1215), `auth.service.ts` (~872) and `member-remove.ts` (332) are over the 300-line rule — deferred, pre-existing size
- Accepted: the skill check now runs after the locks and the caller check (plan 5 P4 required the move), so a bad skill from a non-admin gets 403 before 400.
- Dismissed (12): migration NOT VALID (already applied on live), per-row savepoint and deferred-trigger contract (each row has its own transaction), re-activated code warning (exists in the file rules), invited admin skip-diff (an invited admin is never an approver), named-code shape and non-UUID skills (the import validates both), column allowlist (typed internal input), `actorUserId`/`caller` split, max age, `e.message` fallback, 5 `no-unsafe-assignment` lint errors (already at HEAD), cross-story enum lines.
