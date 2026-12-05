---
status: in-progress
baseline_commit: 664760b7870148929573e3fb26a0e0e196ece860  # fenzit-be HEAD (meta HEAD 9dc05c3516590a3f3e88bd8de19e47a2af5902e0; fenzit-app 6f867ad)
context: []
---

# Plan 28-20 — Everyone active (except the owner) is tracked and paid

Status: REVIEWED four times (fresh-context reviewers, 2026-12-05). All findings triaged, owner decisions A–H recorded. **This file is the single build contract** — the top sections hold the final rules; superseded drafts were rewritten in place on the fourth review (history at the bottom). **Awaiting the owner's go-ahead to build.** No code written.
Category: cross-layer (BE, DB, WEB, APP). Not a test story. Tests are written after the owner confirms it works.

## The rule (owner decisions, 2026-12-05)

1. Payroll, attendance and leave cover every **active** membership **except the owner** (`memberships.is_owner = true`): roles `employee`, `company_admin` (non-owner) and `viewer`. "Tracked member" below means exactly this.
2. Payroll opt-in is a salary structure in effect. No new setting. No structure → skipped and flagged, as today.
3. Admins and viewers mark attendance and apply for leave like employees (real LOP, no "full month" shortcut).
4. **Leave** for an admin/viewer subject is decided by **the nearest active manager above them (never the subject), plus the owner** (decisions A, F). Higher managers neither see nor decide it (owner decision 2026-12-05, confirmed in review): the request is visible only to the subject, the filer, the nearest active manager (resolved approvers), the owner and platform staff. Inactive links are skipped up the chain to the owner; if the owner is also disabled the request waits (decision B).
5. **Pay edits, attendance/leave-balance writes, manager pointer, employment fields and role/active/removal changes** for an admin/viewer subject are done only by the **authority set = the first active admin above them in the chain ∪ the active owner**, never the subject (decisions C, D, E, G). A plain employee/viewer manager in the chain approves leave only.
6. Employee subjects: every rule unchanged.
7. The app: admins and viewers keep their current shell and gain self screens under the **Account tab** (the four tabs do not change). Viewers get the same self-service as admins; their console rights stay read-only.
8. The owner is out of attendance, leave and payroll: no enrolment, no payslip, no self screens (403 `ATTENDANCE_NOT_TRACKED`).
9. Payroll admins may see every member's pay (admins included) and change company-wide pay rules; the owner's run approval and lock are the control (decision H).

## Why this is its own story
Epic 28 excluded owners/admins ("excluded in v1", SPEC CAP intent line 38). The gate is not only the role filter: only `EMPLOYEE` holds `attendance.own`, `leave.own`, `payroll.own`, so admins and viewers get 403 on every self route. A user resolves to one membership (first active), so one role per company.

## BE (fenzit-be) — L

### 1. Predicates (one place, two fragments)
- `TRACKED_ACTIVE` = `m.status = 'active' and not m.is_owner` — payroll population (`payroll-run-engine.service.ts` population, today `.eq('role','employee')`), month-status missing-checkout join (`payroll-month-status.service.ts:306`), colleagues, counts.
- `TRACKED_PRESENT` = `m.status <> 'removed' and not m.is_owner` — enrolment, existence and deactivated-409 gates.
- Each gate **keeps its existing `not u.disabled` term** where it has one today (e.g. `enrolments.repository.ts:68`). Role is dropped everywhere. Each gate names which fragment it uses.
- Gates: `enrolments.repository.ts:68` + `enrolments.service.ts` (`listCompanyMembers({role})`, `company-members.ts:104`); `leave.repository.ts:496, :517, :721, :875`; `leave.service.ts:278`; `setup-incomplete-reason.ts:63`; `users.service.ts:721` (`readOwnTeam`); payroll extras `offcycle-validation.ts:112`, `offcycle-repeat.ts:57` (+ `offcycle-rows.ts:123`), `offcycle-update.service.ts:196` (these use `role !== 'employee'`).
- **Existence helpers** `employeeExistsInTenant` (`leave.repository.ts:488`) and `assertEmployeeNotDeactivated` (`leave.repository.ts:509`) widen to `TRACKED_PRESENT` for reads **and** writes. Every **write** caller additionally calls `assertSubjectWritable` (§4). Read callers (`day-status.read.ts:122`, `punches.read.ts:75`, corrections list) only widen.
- Out of scope (job-scoped): `listTechnicians`, `reports.service.ts:434` roster, `members.service.ts:245` role-tab count.
- Final check, recorded in the build: `rg "role (=|!==|<>|!=) ?'employee'|Role\.EMPLOYEE|eq\('role', ?'employee'\)"` → zero hits outside job code and the allow-listed `members.service.ts:245`.

### 2. Leave routing — leave-only resolver, TS and SQL together
- New leave-only resolver; the shared `resolveApproversWithTree` stays for jobs. **Every leave caller switches**: file-time routing (`leave.service.ts:431`), decide (`leave.service.ts:551`), list/detail `canDecide` (`leave-read.service.ts:682`), the leave branch of the reassignment snapshot (`approval-reassignment.ts:76`), members `approvalRequesters`, and notification/reminder recipients. A spec fails if any leave path calls the shared resolver.
- Admin/viewer subject: walk the manager chain skipping inactive/disabled members → nearest active manager ≠ subject (`kind: single`). No manager reachable → the active owner. Owner disabled → `unresolved` (waits). The `self` branch is deleted for the leave resolver.
- **The owner's place:** the `ApproverSet` holds the nearest manager (or the owner when that is the terminal step). The owner is additionally a `mayDecide` override for admin/viewer subjects and a notification recipient — not added to the set. `leave_events.resolved_approvers` and the SQL digest return the set only.
- Employee subject: today's walk and the "all active admins" fallback stay.
- **Jobs and employee leave stay unchanged through data too:** admins now carry pointers, so for job and employee subjects the shared walk treats a `company_admin` node as the top (its `manager_id` is ignored, as `null` is today). Pinned by a spec whose fixture seeds admins **with** pointers.
- `loadApprovalTree` (`approval-routing.ts:107-131`) and `RoutingMember` gain `is_owner`; the SQL twin reads `m.is_owner` (not role/created_at ordering).
- New migration (name sorts after `20261204000006`, e.g. `20261205000001_leave_approvers_tracked_admins.sql`) rewrites `attendance_leave_approvers` (20261127000003:75, fallback :120) and the reminder digest (:211) to mirror the TS walk exactly. Applied via Supabase MCP.
- `mayDecide` gains the subject's role and owner flag: for an admin/viewer subject it is true only for the set member and the owner, never the subject; the same call feeds `decisionFor` so list `canDecide` matches the write. Platform staff keep today's support override (accepted: staff are not company members).
- On-behalf: `applyTransact` and `previewApplyOnBehalf` (`leave-read.service.ts:141-152`) for an admin/viewer target require the caller to be the set member or the owner, else 404. `createdDecided` follows the same rule and is never true when the target is the caller.
- `leave.approve` is held by employee, viewer and admin (tree-derived); the service refuses anyone outside the rule. Spec pins it.

### 3. Manager pointers (decisions E, G)
- `members.service.ts:876` and `:882-890` key on `is_owner`, not role. The owner never gets a manager and is never a report (`assertManagerAssignable`). `:636-640` stops clearing `manager_id` on promotion to admin.
- **Backfill** of existing admins/viewers with a null pointer: point **only to the active, enabled owner**; if none, leave null (the walk's terminal step handles it). No `resolveDefaultManager` in the backfill.
- **Role change into a tracked role with a null pointer** (promotion or demotion): `resolveDefaultManager` with the subject **and the subject's subtree** excluded, then the cycle probe; probe fails → leave null.
- Cycle probe runs under the tenant advisory lock on every pointer write. `nextManagerForReports` / `resolveDefaultManager` exclude the leaver's reports and probe before the bulk update (`members.service.ts:484-511`), else leave unassigned.
- Invite (`invite-member.dto.ts`, `invite-core.ts:220`) and import (`employee-import.row-rules.ts:133`) accept a manager and an office for admins/viewers under the same rules.
- `setManager` and `updateEmployment` (join date, exit date, bank details) for an admin/viewer subject use `assertMayEditPay` (§4).
- **Decision G — role/active/removal gate:** `changeRole`, `setMemberActive` (deactivate/reinstate) and remove for an admin/viewer subject require the caller in that subject's authority set. Any pointer write, role change or removal of **another** member that changes some admin/viewer's first-admin-above requires the caller in that admin/viewer's **current** authority set (or the owner). This closes the demote→edit→promote and the re-parent-yourself-above paths.
- Removed subject (pointer nulled at `member-remove.ts:113-117`): authority set = the owner only.

### 4. Write guard
- `assertMayEditPay(tx, tenant, callerId, subjectId)` and write-only `assertSubjectWritable(tx, tenant, callerId, subjectId)`. For an admin/viewer subject: caller ∈ authority set, never the subject; empty set → 409 "No one can edit this right now". Employee subjects unchanged.
- Applied to: salary structures, statutory overrides, extras add/edit/cancel/repeat/repeat-cancel, recovery, PF exclusion, run override, attendance corrections put/remove, **attempts acknowledge** (`corrections.service.ts:340-352`), **leave request type change** (`leave.controller.ts:272-300`, `setRequestType`), enrolment, office, weekly-off, manual leave credit (`leave-balance.service.ts:446`), `setManager`, `updateEmployment`, `changeRole`, `setMemberActive`, remove.
- The guard runs in the same `tx` as the write where the write already runs in a pg transaction. Where the write goes through PostgREST (e.g. `salary-structures.service.ts:124,160`), the check-then-write race is **accepted** (pointer changes are rare, audited, pre-launch).
- Extras add/repeat refuse the owner explicitly ("The owner is not paid through payroll").

### 5. Permissions and owner out
- Grant `attendance.own`, `leave.own`, `payroll.own` (and the employee's leave self-service set) to `COMPANY_ADMIN` and `VIEWER`. Viewer does **not** get `leave.create_on_behalf`; `leave.read_team` stays tree-derived. A spec lists the exact grants; PLATFORM_ADMIN inherits nothing.
- One `assertTrackedSelf` on every `*.own` route (me-attendance, me-leave, payslips/me + /:month + pdf, me/corrections, me/monthly, day-statuses/me, self-filing in `applyTransact`) → owner gets 403 `ATTENDANCE_NOT_TRACKED`.
- `GET /users/me/access` adds `isOwner` (additive; `users.service.ts:520-526`). `/users/me` already returns `isOwner` (:836) and the attendance block for non-employees (:975-992) — no other change.
- Notification recipients for an admin/viewer subject = the set member + the owner, never the subject, never every admin: `readCompanyAdminIds` at `leave.service.ts:850`, `check-in-out.leave.ts:57`, `check-in-out.rejections.ts:138`.
- `app-modules.service.ts:247, :426, :584`: per-person exclusion keys on `is_owner`, not role, so non-owner admins are configurable like viewers (rule 7); fix the copy that calls every admin "the company owner".

### 6. Web support from the owning layer
- The payroll roster read returns a per-member `canEditPay` flag computed by the BE authority rule, so the web never re-derives the chain.

## DB — S–M
- `memberships_role_check` already allows all three roles. Schema unchanged apart from the routing migration (§2).
- Audit, read-only first, live via Supabase `pg_proc` / `pg_policies` as well as the files: `attendance_leave_approvers`, the reminder digest, the `attendance_*` RPCs, the check-in reminder (`20260929000001`, `20260929000004`, `20261127000003`). Any implicit employee-only or admin-fallback hit becomes part of the migration. Check-in reminder reads enrolments only — verify.
- No role-keyed RLS found on attendance/leave tables (verify live).

## WEB (fenzit-web) — S–M
- Pickers `StructuresPanel.tsx:44`, `StatutoryPanel.tsx:48`, `OverrideDialog.tsx:28`, `ExtraForm.tsx:48`, `ExtrasPanel.tsx:44`, `extrasLoaders.ts:37`: one shared predicate "not owner", keeping each picker's current status rule. Rows with `canEditPay = false` are disabled with a plain reason ("Only the first admin above them or the owner can change this"); the caller is never offered. Verify `payrollLoaders.ts:135`.
- `ReportingBlock.tsx:35-36`: `canEdit` keys on `!member.isOwner`, not role. `memberHierarchy.ts:65` reportsToLine keys on `isOwner`; a non-owner admin shows their chain and a Change control.
- Employees page tabs/counts: verify only. Copy says "Employee".
- ACCEPT: job pickers (`meCreateJobLoaders.ts:97`, `ApprovalQueueSection.tsx:87/:99`, `approvalLoaders.ts:124`) and `MembersTable.tsx:253` — jobs out of scope.

## APP (fenzit-app) — M
- Session: add `isOwner` to `Session`/`AuthResult`; `parseSession` treats a missing or non-boolean `isOwner` as `null`; `sessionSync` maps it; `updateSessionIfChanged` compares it. `isTrackedMember(session)` in `features/auth/roles.ts` = role admin or viewer and `isOwner === false` (null → not tracked, self screens hidden until the next `/users/me/access` refresh).
- Self screens under the Account tab via ModuleGate wrappers (reuse, never bare screens): `MyPayslips`, `MyPayslipDetail`, `LeaveApply`, `AttendanceMyMonth`, `AttendanceIntro`, the check-in/out screen (inside `AttendanceTabScreen`); `RootStackParamList` types. Self screens do not depend on `canWrite`; they degrade on 403.
- Notification taps: `notificationTapModel.ts:98/:241/:268` and `notificationEventRegistry.ts:103` — a tracked admin/viewer's own attendance/leave event opens their own screen; the owner keeps today's behaviour. Also `YourTeamScreen.tsx:95`, `PermissionsPrimerScreen.tsx:89`.

## Docs — the story amends the specs it contradicts
spec-payroll CAP-3 (owners/admins excluded), CAP-7 and "owner-or-own" payslip access; spec-company-hierarchy D11, D12, D13/CAP-3–6 and the CAP-4 admin override; spec-owner-footer-attendance-nav (self screens under Account, tabs unchanged); spec-employee-app-visibility note (non-owner admins configurable); the ownership hand-over runbook (comment in `20261203000001_one_owner_per_company.sql:5-12`) moves to a support doc with the extra steps: clear the new owner's `manager_id`, end their enrolment and structure, cancel their pending leave/extras, point the old owner to the new owner.

## Build order
1) Predicates on every gate → 2) leave-only resolver in TS **and** the SQL migration together → 3) manager pointers, backfill, decision G gate → 4) decide/on-behalf rules → 5) write guard → 6) grants, owner `ATTENDANCE_NOT_TRACKED`, `/users/me/access` `isOwner`, recipients, app-modules, `canEditPay` → 7) BE spec updates, deploy BE → 8) WEB → 9) APP. Each repo commits in its own repo after `/bmad-code-review` and owner consent.

## Tests (named, not written; write after the owner confirms)
Real-DB legs run by hand: `bun run test:e2e:real -- attendance-reminder-routing payroll-journey member-functions-races`, with pass counts recorded before the owner confirms and the known ledgered failures (26 in attendance-leave, 21 date-sensitive) listed so a new red stands out. BE unit suites are also hand-run (no CI).

**BE — new**
- Per-gate included set, **real-DB**: one tenant seeded with owner/admin/viewer/employee/removed/invited/disabled; assert the exact user set per gate. `TRACKED_ACTIVE`: invited and removed out. `TRACKED_PRESENT`: invited in, removed out. Disabled out where the gate had it. Unit specs only assert the shared constant is used.
- TS-vs-SQL parity table (real-DB): one seeded tree (incl. disabled owner, viewer manager, inactive links, admins with pointers) through both resolvers and the digest.
- Routing: admin → nearest manager, else next up, else owner; owner disabled → unresolved; loader-level test that an admin with no manager resolves to `{single: OWNER}`; jobs and employee leave unchanged with admins holding pointers; A↔B admin loop → unresolved.
- Decide matrix: subject employee/admin/viewer × caller self/nearest/higher manager/owner/other admin on approve, reject, revoke, on-behalf, preview and list `canDecide`.
- Write-guard matrix on every write in §4 (incl. acknowledge, setRequestType, setManager, updateEmployment, changeRole, setMemberActive, remove): caller self / plain-employee manager / first admin above / owner / unrelated admin; empty authority set → 409.
- Decision G: peer admin demote→edit→promote refused; re-parenting an intermediate employee to become a peer admin's first-admin-above refused.
- Backfill/promotion: disabled owner + two admins never yields A↔B; concurrent A→B and B→A; promote/demote with reports and with a pending leave; removal of an admin manager re-parents and re-routes; reassignment notices for an admin requester (`approver_added` to N, `approver_removed` to M).
- Owner 403 per self route asserting `error_code ATTENDANCE_NOT_TRACKED`, with a non-owner admin 200 and viewer 200 twin on each.
- Exact grants; PLATFORM_ADMIN inherits nothing; tenant isolation of `payroll.own`; viewer files own leave but cannot reach `attendance.manage`, `payroll.config`, `leave.create_on_behalf`.
- Recipients for an admin subject (leave notice, auto-cancel, fake-location alert) = [set member, owner], never the subject.
- Invite/import with an admin manager and an admin office.
- Epic 28 regressions: a tracked admin still gets 403 on lock; the owner's approval set includes an admin's payslip; no structure can be saved for the owner.

**BE — existing specs that encode old behaviour (update)**
`approval-routing`, `approval-reassignment`, `leave.service`, `leave-read.service`, `leave.repository`, `enrolments.service`, `setup-incomplete-reason`, `leave-controllers`, `job-role-grants`, `permissions.guard`, `offcycle-repeat`, `payroll-offcycle.service` (:366-384), `payroll-owner`, `payroll-month-status.service` (fix the `m.is_owner` mock branch at :94), `me-attendance.controller`, `members.service`, `auth.service` (:1471 MEMBER_IS_ADMIN), `check-in-out.service` (:113), `employee-import.rows`; integration `attendance-reminder-routing.integration.spec.ts` (:332-357 admin-self expectations); e2e `attendance-corrections.e2e-spec.ts:898` and `attendance-reads.e2e-spec.ts:497`.

**WEB**: pickers list non-owner admins and viewers, never the owner, disabled when `canEditPay` is false; fix `payrollPageKit.tsx:217-224` (owner row `isOwner: true`, add a non-owner admin and a viewer); `ReportingBlock`/`memberHierarchy` with a non-owner admin; update `extrasLoaders`, `AdminPayrollPage.tabs`, `AdminEmployeesPage`, `AdminEmployeeProfilePage.manager.test.tsx:206`, `memberHierarchy.test.ts:122`.

**APP**: self screens shown for admin/viewer, hidden for owner and for `isOwner` null; `useAuth.test` (stored session without `isOwner` is never tracked); update `module-gates`, `RootNavigator`, `notificationTapModel` (+ `.push.test.ts:24`), `notificationEventRegistry.test.ts:342, :575`.

## Accepted (with reason)
- **Deploy window / old app builds** — pre-launch, no real data (owner, 2026-12-05). No flag or version gate.
- **Admin pay visibility and company-wide pay rules** (decision H) — payroll admins see all pay; company-wide rules apply to everyone; the run approval and lock are the control. The earlier "payslip reports visible only to the chain" rule is dropped.
- **Owner guard keys on the first matched permission** — `PermissionsGuard` refuses the owner when a route's first `*.own` permission matches; every current `*.own` route has a single ``. Revisit if a route ever lists an `*.own` permission first alongside another.
- **PostgREST check-then-write race** in §4 — rare, audited, pre-launch.
- Member tracked after a month's run was approved → late joiner, same as an employee. Legacy owner leave rows: data is dummy. An admin's own pre-lock payslip stays lock-gated like an employee's. Platform staff support override stays.
- No seat/headcount code exists in the BE; `assertAnotherActiveAdmin` counts admins, not tracking.

## Ledger scan
Done: no item in `deferred-work.md` is owned by this story. CI-has-no-DB is already ledgered.

## Owner decisions (2026-12-05)
- **A** — admin/viewer leave and corrections are decided inside their chain plus the owner; nobody decides their own request.
- **B** — inactive manager → next up the chain to the owner; owner disabled → the request waits.
- **C** — nobody edits their own pay; an admin's/viewer's pay is edited up the chain.
- **D** — a plain employee/viewer manager approves leave only; pay and attendance writes go to the first admin above or the owner.
- **E** — manager pointer and employment fields follow the pay rule.
- **F** — leave is decided by the nearest active manager plus the owner; higher managers do not decide and do not see it (inbox, counts, coverage and revoke preview all hide it, 404 like a missing id). The filer of an on-behalf request always sees their own filing.
- **G** — role change, deactivate, remove and any re-parent that changes an admin's/viewer's first-admin-above are gated by that person's authority set.
- **H** — accept admin pay visibility and company-wide pay-rule edits by payroll admins.
- **I** (2026-12-05, build) — decision G is relaxed: a caller who is in the subject's authority set and is at or above every affected admin/viewer's chain (already an ancestor of the reports whose first-admin-above would change) may act. Callers outside those chains stay refused. Closes demote→edit→promote and re-parent-above without making the owner the only one who can demote/remove an admin that has admin reports.
- **J** (2026-12-05, build) — the step-2 `create or replace` of the existing `attendance_leave_approvers` stays (SQL twin of the TS walk; reminders/digest must reach the new deciders). It edits an existing function; it is not a new RPC. The no-RPC rule in CLAUDE.md forbids NEW functions/calls.
- **K** (2026-12-05, build) — an admin invited with no named manager defaults to the owner; only the owner (and the invite form's explicit manager choice) gives anyone else authority over them. No inviter default.

## Review history
1. First review — 11 findings (self-approval via override/on-behalf, job-flow coupling and missing SQL twin, corrections have no approval flow, incomplete gates, owner via `*.own` grants, app scope). Patched; asks A–C.
2. Re-review after the manager-chain correction — R-A…R-E (self-approval, leave-only routing, manager pointers, `leave.approve` scope, corrections are direct writes). Patched; decision D.
3. BMAD adversarial + edge-case + verification-gap — 40 findings: two predicates, terminal step, `mayDecide`/`decisionFor`, write guard, owner `ATTENDANCE_NOT_TRACKED`, pointer probe/lock, docs, app session. Patched; decision E.
4. BMAD adversarial (16) + edge-case (15) + verification-gap (15), 2026-12-05 — PATCH: demote/re-parent bypass (→ G), acknowledge and request-type guards, existence-helper contradiction and wrong file citation, `not u.disabled` kept and invited test fixed, backfill cycle with a disabled owner, jobs changed through data, leave call sites incl. `approval-reassignment.ts:76`, `is_owner` in loader and SQL, on-behalf by non-chain admin, removed-subject authority, hand-over runbook, `isOwner` in `/users/me/access` and session parsing, `canEditPay` for pickers, `ReportingBlock`, app-modules keyed on `is_owner`, migration name, grep regex, 15 test gaps. ASK → F, G, H. ACCEPT: deploy window, PostgREST race. The plan was rewritten in place so the top sections are the final contract (pre-rewrite copy kept outside the repo).

## API test run triage (2026-12-05, 326 cases)

- Fixed: `loadTree` embed was ambiguous (PGRST201); now `users!memberships_user_id_fkey(disabled)`.
- Fixed: pay/attendance writes whose subject is the owner are refused with `ATTENDANCE_NOT_TRACKED` (`write-guard.ts`; PAY-02, WGD-49).
- Accepted (by design): same-decider re-approve/re-reject answers 200 (AD-6 own retry); owner monthly view keeps history-only members (removed RM); the live enrolments list hides disabled people; an owner-run payroll auto-approves (28-19); no `approver_removed` notice to a member who is no longer active.
- Accepted (owner decision, best judgment): a disabled member is still paid and may have leave on their behalf; only `removed` stops pay.
- Accepted (pre-existing, house-wide): the idempotency key is scoped by tenant, method and path, not user (INP-17); needs the other caller's unguessable key.
- Test-doc expectations to correct: TRK-02, TRK-12, TRK-21, DEC-07/08, PAY-07 (needs a non-owner run), WGD-29, GI-12, DEC-34, MOD-01.

## API retest triage (2026-12-05, 354 cases: 340 Pass / 9 Fail / 1 Blocked / 4 Skipped)

- **OWG fails ×9 (extras, recovery, attendance override, leave-balance credit with the owner as subject): consciously accepted.** Each route already refuses the owner before the new guard runs: extras and recovery return 422 "The owner is not paid through payroll" (`src/payroll/offcycle-validation.ts`); attendance override and leave-balance credit return 404 because the owner is not a trackable employee (`leave-balance.service.ts`, attendance employee lookup). No write happens and no data leaks. Changing the status code would only churn existing contracts. The 403 `ATTENDANCE_NOT_TRACKED` guard stays on the routes that reach `assertMayEditPay` (salary, statutory, override, PF, employment, weekly-off). Test-doc expectation for these nine rows becomes "refused (422/404), no write".
- Platform admin gets 403 `FORBIDDEN` on payroll routes (route guard) and `ATTENDANCE_NOT_TRACKED` on weekly-off: both refuse; accepted.
- **TRK-21: Blocked, accepted for now.** Needs a later date or a backdated-removal fixture; covered by the unit test to be written after confirmation.
- PAY-07, PAY-10, DEC-39/40, parity check: pass.

## Real-DB e2e run (2026-12-05)

- `attendance-reminder-routing`: 8/8 pass after fixing the fixture (the owner is now a flagged `is_owner` member; a tracked admin's own filing goes to the owner, so the owner's digest count is 3 and `approvers(ADMIN2, ADMIN2)` is `[OWNER]`). Test updated to the 28-20 rule.
- `member-functions-races`: suite skipped by its own gate (not run).
- `payroll-journey`: 30 failures, none from 28-20. Evidence: it calls `PUT /api/v1/payroll/calendar`, a route that no longer exists (404), and its fixture tenant has no `is_owner` member, so lock returns `PAYROLL_OWNER_ONLY` (story 28-19). Its 23-1 backfill replay also trips a check constraint on rows already in the dummy DB. This is stale-suite debt from earlier stories, to be fixed when story 23-x/28-19 e2e is next touched.

## BE tests written (2026-12-05)

- Unit: `approval-routing`, `leave-decide-matrix`, `approver-recipients` (`src/attendance/*.28-20.spec.ts`); `write-guard`, `decision-g`, `tracked-self`, `invite-core`, `employee-import`, `epic28-regressions` (`*.28-20.spec.ts`); shared `src/members/tree-fixture-spec.ts`.
- Real-DB: `test/integration/tracked-gates`, `leave-approvers-parity` (117 TS-vs-SQL comparisons, 0 mismatches), `tracked-backfill`; helper `test/helpers/tracked-fixture.ts`. 48/48 pass on the dummy DB, no leftover rows.
- **Accepted:** a mutual A<->B loop of two active admins resolves to each other (nearest active manager); the write-time probe (`defaultPointerFor`) prevents the state. Predicates are inline SQL, not named constants, so gate tests assert behaviour.
- **Not covered (ledger owner: next time the file is touched):** payroll run population (`payroll-run-engine.service.ts:659`), month-status missing-checkout join (`payroll-month-status.service.ts:306`), `offcycle-update.service.ts:196`, `leave.service.ts:289` inline SQL, concurrent A->B / B->A writes, PostgREST check-then-write race (accepted earlier).
- Plan's migration name `20261205000001` is stale; the file is `20261205072005_leave_approvers_tracked_admins.sql` (function rewrite only).

## BMAD code review, BE (2026-12-05)

Four layers (Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor) over the full BE diff (+5,085/−239 after reverting a double-quote formatter churn: `prettier --single-quote` on the 81 files). Hard rule "no new RPCs": clean.

**Fixed now (patch)**
- Owner editing their own employment record returned 403 (`updateEmployment` ran the owner-subject refusal). Profile data is unchanged by 28-20: `assertMayEditPay(..., { allowOwner: true })` for that call only. Tests added.
- `PermissionsGuard` picked the first held permission, so `@Can(<own>, <other>)` refused the owner by array order. A held non-own permission now wins. Inert today (no such route). Tests added.
- PostgREST tree loader in `write-guard.ts` had no paging (1000-row cap) and would cut a big company's tree. Now pages with `.range`. Test added (1,200 rows).
- Test fixture phone numbers could collide across two fixtures in one millisecond: random start per instance.
- Plan §2 promised a spec that fails if a leave path calls the shared resolver: added (`write-guard.review-28-20.spec.ts`).

**Consciously accepted (reason)**
- No manager-pointer backfill in the migration (plan §3): pre-launch dummy data, runtime walk handles null pointers (admin with no manager resolves to the owner). `tracked-backfill.integration.spec.ts` replays the rule by hand; it documents the rule, it does not prove shipped SQL.
- PostgREST write guards check then write without a transaction (weekly-offs, salary structures, PF, run override): the plan already accepts this race (§4).
- Invite of a removed admin/viewer with a chosen manager: same as any new invite (inviter names the manager); not a decision-G change.
- `import_undo` skips the authority gate: it only removes rows its own run created.
- `leave.read_team` granted to the admin set: harmless (admins hold `leave.read_all`).
- `readOwnTeam` directory flag unchanged for a non-owner admin: they use `GET /members`.
- Invite/role-change default falls to the earliest active admin when the owner is disabled: the existing house default.
- Null pointer left when the cycle probe or candidate lookup fails (setManager clear, role change, leaver reports): by design, routing falls to the owner.
- Error-code reuse (`ATTENDANCE_NOT_TRACKED`, `MEMBERSHIP_STATE`, `MEMBER_IS_ADMIN`) is the owner's decision (reuse); copy wording left to the WEB/APP slice.
- Large-tenant cost (tree load per guard call, O(n) gate loop): fine at current sizes; revisit with a scale story.
- Refusals not audited, style nits (import order, `tx: any`, stale log text, specs over 300 lines), `createdDecided` defensive branch, id-casing (ids are DB uuids, lowercased at the guard).

**Ledger**
- Service-level denial tests with the real guard (six specs mock the guard; `write-guard` wiring is a source-text check): owner next time those services' specs are touched, or the 28-20 WEB slice test pass.
- Real-DB suites are not part of `bun run test`: run `bun run test:e2e:real -- tracked leave-approvers-parity attendance-reminder-routing` before release (56/56 passed 2026-12-05 after these fixes).
- `getMine` / `getMyProfile` owner all-true app-modules map has no test: owner next time `app-modules` or `users.service` is touched.

## QA run, fixes and tests (2026-12-05, WEB + APP sheet, 189 cases: 143 Pass / 15 Fail / 28 Blocked / 3 Skipped)

Fixed across layers: web write paths show the BE's 403 sentence (`refusalMessage`) without signing out; owner profile skips pay/punch reads and shows "Not tracked"; extras gated per action; pay pickers and statutory/structure panels list active members only and the BE refuses pay writes for non-active subjects (422, `requireActive`); leave inbox, counts, coverage and revoke preview hide an admin's/viewer's request from non-approvers (`hiddenPairs`, `leave-visibility.ts`); approved rows now carry `decision` (`canDecide` = may revoke); app payslip report rows render "Payslip" for a null range; app hides Approve/Decline/Revoke when the caller cannot decide.
- **A3-05** test-doc expectation corrected: an employee's request can be decided by any admin; an admin's/viewer's only by the nearest active manager and the owner.
- **W2-15** (distant-past effective date) accepted, no code.

## BMAD code review, BE + WEB + APP, after the QA fixes (2026-12-05)

**Fixed now**
- BE: the filer of an on-behalf request could not see their own filing; `callerSees` is now one helper for list, counts, coverage and revoke preview (also removes the all-pairs read from `assertNotHidden` and the second tree load on the list path). `requireActive` now runs after the authority check, so an out-of-authority caller gets 403, not an inactive-status probe. The decision on an approved row answers the same walk as revoke.
- WEB: `refusalMessage` no longer shows the guard's own 403 texts ("Insufficient permissions", the X-Company-Id text) — those still sign out; a 403 with a mapped `error_code` keeps FE copy. Extras: Cancel gated only on pay-edit authority (deactivated/removed people's staged lines stay cancellable, empty roster allows Cancel); Edit and Fix keep the active rule. Selected styling for a disabled current dropdown value; neutral style for the owner's "Not tracked" notes.
- APP: Revoke hidden when an approved row is `higher_manager`/`unresolved`; `attendance.fake_location` stays generic (only holiday events and check-in/out reminders route to a tracked member's own attendance); `MyAttendance` has empty and error-with-Retry states; formatting-only churn reverted, `RootNavigator` diff +65/-1.
- Tests: rewrote tests that were wrong about the requirement (filer-cannot-see, tree-read counts, extras deactivated Cancel, 403 body sentence, approved rows `not_pending`, made-up `attendance.checked_in`).

**Consciously accepted (reason)**
- Deactivated people drop out of the structure and statutory pickers (owner: active only); their old structure is not viewable there.
- "On leave today" dashboard still names admins/viewers on leave to non-approvers: presence, not request detail.
- Extra tree/pair reads on list/summary (about two round trips, pre-launch); hidden pairs and rows are two statements, a millisecond window on a read; a disabled owner sees nothing for tracked subjects; `requireActive` means membership status only and is deliberately absent on cancel/re-target paths and `updateEmployment`.
- Dropdown: Enter on a disabled row is silent (reason text is already announced). Caller cannot cancel own staged line: BE refuses.
- First-run tour may briefly show owner wording before `isOwner` syncs; an owner demoted in place keeps owner-era caches (support runbook); a drifted own-leave payload falls back to the owner leave screen.
- Real flaky tests under load (`AdminHolidayUploadPage`, `AdminCustomersPage` bulk import, profile tabs fetch, `check-store-downgrade`, `pre-commit`): pass alone, untouched.

**Ledger (named owner)**
- Real allow-list for authority refusals on web: the BE throws plain `FORBIDDEN` from `write-guard.ts`/`authority-set.ts`; give them their own `error_code`. Owner: next time either file is touched.
- Oversize files: `leave-read.service.ts` (~900), `leave.repository.ts` (~1000) — move more visibility code out next time `leave-read.service.ts` is touched; web `AdminEmployeeProfilePage.tsx` (405) — extract the tab switch next time it is touched; app `AttendanceTabScreen.tsx` (~450) — extract history-only and active blocks next time it is touched.
- Web `ProfileExtrasCard` still offers Cancel without a roster (outside the extras list): next time the profile extras card is touched.
- `leave.read_team` owner question, `payroll-journey` stale suite: unchanged, already ledgered.
