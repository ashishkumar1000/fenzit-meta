# Plan — Story 6: commit an import (background, idempotent, managers first, SMS now or later)

| | |
|---|---|
| Status | built 2026-11-29 (fenzit-be) — tests owed after the owner confirms the feature |
| Layer | BE (fenzit-be) |
| Covers | CAP-6, CAP-7 |
| Depends on | Stories 2, 4, 5 |
| Checkpoint | spec_checkpoint |
| Plan review | done 2026-11-29 — patches folded in below ("Plan review patches" override Scope/ACs where they differ); owner questions answered 2026-11-29 (see "Owner answers") |

## Scope
1. **Endpoint** `POST /members/import/commit`, `@Can('member.employment')`, `@UseInterceptors(IdempotencyInterceptor)` (24h replay of the first response). Body DTO: `{ fileName, inviteMode: 'now'|'later', rows }` (≤ 500 rows, same row DTO as validate). Also store the key on the batch: unique `(tenant_id, idempotency_key)` is the backstop if two requests race past the interceptor — on unique violation return the existing batch id.
2. **Start** (inside the request): re-run `loadSnapshot` + `validateRows`. Rows with errors are recorded as `failed` with their issue; valid rows as `pending`. Insert the batch (`running`) and rows in one transaction. Respond **202** `{ batchId, total, pending, failed }`.
3. **Run** (background, in-process, after the response — `setImmediate` and a service method; one batch at a time per tenant via the existing tenant lock inside each row tx):
   - Order: topological — rows that others in the file report to first; ties by row number.
   - Per row, one pg transaction: `inviteInTx` → `writeEmploymentInTx` (if any employment field) → `enrolInTx` (if office). Manager given as a same-file row resolves to the user id created earlier in this run; if that manager row failed, this row fails with "Manager's row was not imported".
   - Re-check under the locks happens naturally inside `inviteInTx` (phone in another company, already a member, staff/disabled). Map those errors to the row's plain-English issue.
   - Mark row `created` (with `membership_user_id`, `was_reactivated`) or `failed` (with issue) and bump batch counts in the same tx as the row (created) or a small tx (failed).
   - Audit: one `member.invite` row per created employee (as single invite does), plus one `member.import` summary row on finish — never PAN/bank/UAN values.
   - After the row commits and `inviteMode = 'now'`: call `inviteSmsService.sendInviteSms` (existing 5/hour/phone cap applies) and store `sms_status` on the row. SMS failure never fails the row.
   - Finish: batch `done`, `finished_at`.
4. **Status** `GET /members/import/batches/:id` — counts, status, per-row outcomes (row number, name, status, issue, sms_status). Tenant-scoped; 404 for another company's batch.
5. **Restart safety**: on module init, batches still `running` whose `created_at` is older than 10 minutes → `interrupted` (rows still `pending` → `failed`, issue "Import stopped — upload these rows again"). Rows already created stay. Comment: `shortcut: in-process background run, move to a queue if imports grow beyond a few hundred rows or multiple instances run`.
6. Subscription: the global `SubscriptionExpiryGuard` already blocks the POST; the background run checks nothing extra.

## Out of scope
Updating existing employees. Cross-instance job queue. Per-row retry button.

## Acceptance criteria
1. 100 valid rows, mode now → 100 created, invited status, SMS status per row, batch done.
2. Same idempotency key replayed (double click / retry) → same batch id, no duplicates.
3. Row with manager = a row further down the file → manager created first, link set.
4. Phone added from the app between validate and commit → that row fails with the "already in this company" message, others succeed.
5. A row whose office enrolment fails → no user/membership left for that row (all-or-nothing).
6. Mode later → no SMS sent; Employees page Resend works.
7. Browser closes after 202 → import still finishes (status endpoint shows done).
8. Another company's batch id → 404.

## Tests (after owner confirms)
Service tests with a fake row writer for ordering, failure isolation and counts; real-DB journey: commit 5 rows incl. a same-file manager, one bad office, one race; idempotency replay; restart marks interrupted.

## Plan review patches (2026-11-29)
**Blocker**
- **Same-file manager vs "manager must be active"** (`manager-assignment.ts:54`): every same-file manager is `invited` and fails the house rule. See Q-3. AC 3 waits on it.

**Run safety**
- **P1 (high).** Replace the 10-minute boot sweep. The runner updates `heartbeat_at` with each row. A sweep at boot and every minute marks `running` batches with heartbeat older than 2 minutes `interrupted`. The runner re-reads batch status before each row and stops if not `running`. Every row change is written `where status = 'pending'`. An `onModuleDestroy` hook stops the loop and awaits it, before the pg pool ends (review P1; Render zero-downtime deploys overlap two instances; a 500-row import with SMS can exceed 10 minutes).
- **P2 (high).** Wrap the background run in try/catch; any unexpected error marks the batch `interrupted` and logs without row values (an unhandled rejection would crash Node).
- **P3.** One running import per company: partial unique index (plan 2) → 409 `IMPORT_ALREADY_RUNNING` on start.
- **P4.** `X-Idempotency-Key` is required on this route: missing → 422 VALIDATION_ERROR (the interceptor lets keyless requests through).
- **P5.** Route `bodyLimit` ≈ 3 MB.
- **P6.** With mode Now, the row tx writes `sms_status = 'pending'`; after the send it becomes the real status. The sweep turns `pending` into `not_sent`; the result screen offers Resend for those.

**Rules**
- **P7.** Order: Kahn topological sort, ties by row number (handles chains of 3+). A row whose manager row was not created fails "Manager's row was not imported".
- **P8.** Error mapping: by `err.hint`, then constraint name (plan 5). The re-activated member's old `exit_date` may break `exit_date >= join_date` — see Q-7.
- **P9.** Per row, inside the row tx: `member.invite` + `member.employment_update` audit (field names only); one `member.import` summary on finish.
- **P10.** Office `startDate`: see Q-8.
- **P11.** Rows rejected at validation: `failed` or `skipped` per Q-2.
- Accepted: audit volume (matches single invite/remove); SMS 5/hour/phone cap only bites on repeated import → undo → re-import and shows `refused_cap`; a replayed 202 returns start-time counts (the client polls).
- New ACs: a 3-level same-file manager chain (after Q-3); a deploy mid-run ends the batch `interrupted`, not `running`, no row lost; a 500 full-width-row body is accepted; a second concurrent commit gets 409.

## Owner answers (2026-11-29)
- **Q-3:** same-file and existing invited managers are allowed (`allowInvitedManager: true`). AC 3 stands.
- **Q-7:** re-activation clears `exit_date`, so the exit/join CHECK cannot trip on it; still map that constraint by name.
- **Q-8:** office `startDate` = joining date when it is in the future, otherwise today (IST).
- **Q-2:** rows rejected at validation are stored as `skipped` and counted in `skipped_count`; 202 returns `{ batchId, total, pending, skipped }`.
- **Q-12:** commit stays blocked by the subscription guard.

## Review Findings (code review 2026-11-29, group 3: stories 6 and 7)
Four layers (blind, edge-case, verification-gap, acceptance). 13 dismissed (by design per P2/P6/Q-9/Q-10, or false positive: the interceptor already 422s a non-UUID key; every row has a cleaned entry; the SMS client has its own timeout).

- [x] **D2. 409 code name.** Decided: renamed (employee import only; customer import keeps `IMPORT_IN_PROGRESS`, both values live in the enum). The plan and plan 9 P1 say `IMPORT_ALREADY_RUNNING`; the code throws `IMPORT_IN_PROGRESS`. Recommend: rename the code to `IMPORT_ALREADY_RUNNING` (web not built yet).
- [x] **P1 (high). Shutdown order.** `onApplicationShutdown` runs after `PgPoolFactory.onModuleDestroy` has ended the pool, so a deploy mid-run cannot mark the batch interrupted; it stays `running` and blocks imports until the sweep. Nest runs every `onModuleDestroy` before `beforeApplicationShutdown`, so the plan's hook is too late as well. Stop and await the runs in the commit service's `onModuleDestroy`; shutdown hooks run in reverse module order, so it runs before the pool ends. [employee-import-commit.service.ts:113]
- [x] **P2. Same-key retry gets 409.** `batchByKey` runs before the tenant lock; a parallel retry waits on the lock, then sees the first batch running. Re-read the key after the lock. [employee-import-commit.service.ts:138]
- [x] **P3. Same key, different rows, replays the old batch** once the interceptor's 24 h cache is gone (or in a parallel race). Store a request hash on the batch; a mismatch is 422 `IDEMPOTENCY_KEY_REUSED` (plan 9 P1 already handles it). Done: migration `20261130000004_employee_import_request_hash` (applied), hash = SHA-256 of canonical {rows, inviteMode, fileName}.
- [x] **P4. "Today" read twice.** `istTodayIso()` for validation and again for the run; across IST midnight they differ. Read once in `start()`. [commit.service.ts:71,155]
- [x] **P5. A failed SMS-status write stops the import.** `setSmsStatus` errors escape and interrupt the batch (against "SMS failure never fails the row"). Catch, log the tag, go on. [runner.ts:132]
- [x] **P6. Summary audit.** `insertImportSummary` throwing rolls back `finishBatch` (a full run ends `interrupted`); and `insertBatchAudit` writes 0 rows silently when the actor was disabled. Write the summary after the finish commits, log a warning on 0 rows. Audit helpers moved to `employee-import-audit.ts` (size limit). [batch.store.ts:247, runner.ts:135]
- [x] **P7. Error mapping by hint, then constraint (P8, Q-5, Q-7).** `plainIssue` maps every 23514 to one sentence and passes "You do not have permission to do that" for a disabled number. Map `ATTENDANCE_ASSIGNMENT_GAP` hint, `memberships_exit_*` constraints, FORBIDDEN → "This number cannot be added.", and a string-array `message`. [employee-import-errors.ts:12]
- [x] **P8. Lint leftovers** in group 3 files: no-misused-promises (setInterval), two unneeded assertions, prettier.
