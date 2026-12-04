# Plan 28-19 — The owner approves the payroll run (BE + web)

Status: REVIEWED 2026-12-04 — adversarial review folded in (see "Plan review triage"). Ready to build, BE first.
Owner decisions (2026-12-04): (1) an owner's own run is auto-approved; (2) only the owner locks (already true since 28-4); (3) an extra added/changed after approval clears it; (4) an admin re-run clears the approval.

## What exists today (verified in code)
- `POST /payroll/runs`, run list/status, overrides, extras: `@Can('payroll.config')` (COMPANY_ADMIN, includes owner).
- `PayrollLockService.lock` is already owner-only (`lockRefusal`, `readOwner`, `PAYROLL_OWNER_ONLY` 403) and refuses on: in-flight run, no completed run, divisor changed, staged extras not in the last run.
- No approval step: the admin generates, the owner's only gate is the permanent lock.

## Why approval is not the same as lock
Lock is permanent and issues the payslips. Approval is the owner's reversible "I have checked this run" sign-off that an admin cannot give. It sits between run and lock so the owner can review without committing to the permanent step. Lock requires an approval of the latest completed run.

## Rules (the contract)
1. A run is **approved** when `approved_by` and `approved_at` are set on that `payroll_runs` row. The approval belongs to one run row; any new run is a new row, so a re-run clears approval by construction (no reset code to forget).
2. Owner-initiated run: stamped approved by the owner at completion (auto-approve). Admin-initiated: pending.
3. Only the company owner (`memberships.is_owner`, not disabled) can approve. Admin gets 403 `PAYROLL_OWNER_ONLY` with a plain sentence. The BE checks; the client is never trusted.
4. Approve is allowed only on the **latest completed run of an unlocked salary month**, while no run is in flight, and with no staged extras outside the run (same facts the lock gate reads). Approving a stale run (a newer run exists) → 409.
5. Lock requires the latest completed run to be approved: new refusal `PAYROLL_RUN_NOT_APPROVED` (409). The refusal order puts it after the existing run/divisor/extras checks so the sentences already shipped do not change.
6. **Extras after approval (decision 3):** a staged extra added after the run already blocks lock until a re-run (28-11), and a re-run is a new unapproved run, so approval is cleared by the existing rule. Editing an amount of a staged extra after approval is the same case (the run did not include the new amount). Cancelling a staged extra does not change any payslip, so it does **not** clear approval. Recorded as an accepted nuance in the plan; asserted by tests.
7. Re-approve is idempotent (already approved → 200, same stamp, no second audit row). No "revoke" in this story; the way back is a re-run.
8. Audit: `payroll_run_approved` with run id, month, approver; written best-effort post-commit like the lock audit.
9. Notification of the owner when an admin's run completes: **out of scope** (ledgered, owner: a later notifications story).

## Backend (deploys first)
- Migration `20261204000006_payroll_run_approval.sql`: `payroll_runs` add `approved_by uuid null`, `approved_at timestamptz null`, check `(approved_by is null) = (approved_at is null)`. No functions, no triggers (house idiom). Existing rows stay unapproved (dummy data).
- Engine: at completion, if `initiated_by` is the tenant owner, set approval in the same update that marks `completed`.
- `POST /payroll/runs/:runId/approve` — `@Can('payroll.config')` + owner check in service. Transaction takes the month's payroll-run advisory key exclusively (same as lock) so approve cannot race a run or a lock. Returns the run view.
- `PayrollRunView` gains `approvedBy` (user id, null), `approvedByName`, `approvedAt`.
- `lock-gate.ts`: new input `latestRunApproved`; refusal sentence "Approve the {Month} run first — only {owner name} can approve it, then lock". `PayrollMonthStatusView` gains `approval: { state: 'none' | 'pending' | 'approved'; approvedAt; approvedByName; canApprove }` and `canLock` agrees with the lock service (shared gate).
- Error code `PAYROLL_RUN_NOT_APPROVED`; swagger; contracts updated.

## Web (after BE is live)
- Runs tab (`RunsSummaryCard` area): an approval strip on the salary month's latest completed run: "Waiting for {Owner name} to approve" (admin, no button), "Approve this run" (owner) with a confirm dialog that states what is approved (month, employee count, net total) and that approving is not the permanent lock, "Approved by {name} on {date}" once done.
- Lock button copy/disabled reason uses `approval.state` and the BE's `canLock`; the web never decides.
- Errors: map `PAYROLL_RUN_NOT_APPROVED` and the approve 403/409 in `errorMessages.ts`.
- Native `<dialog>` confirm reuses the existing dialog pattern; modern-web-guidance guides recorded at build time (dialog, accessible-error-announcement, declarative-dialog-popover-control).
- Admin view of a non-owner write controls (extras buttons refused): stays on the 28-13..16 ledger, not solved here.

## Tests (QA mindset, after build confirms)
BE: owner auto-approve; admin run pending; admin approve 403; owner approve ok; double approve idempotent; approve stale run 409; approve while in flight 409; approve with staged extras 409; approve locked month 409; lock before approve 409 with the exact sentence; lock after approve ok; re-run clears; extra added after approval blocks lock then re-run needs re-approval; cancel after approval keeps approval; tenant isolation (other tenant's run id → 404); concurrent approve/run/lock ordering. Web: each card state, confirm dialog, error mapping, a non-owner never sees the button.

## Out of scope / ledger
Owner notification on run completion; revoke approval; multiple approvers; approval for the owner's own run beyond auto-approve.

## Plan review triage (2026-12-04, fresh-context reviewer; code read only)
Core design confirmed sound: approval on the run row, same exclusive month advisory key as run and lock, no payslip-changing path without a new run row (overrides, attendance, salary structure are next-run only; payslips have no update path; a failed re-run rolls back its delete so the old approved run stays valid).

| # | Finding | Verdict | Patch folded into the plan |
|---|---|---|---|
| H1 | Auto-approve can stamp a user who is no longer owner (owner changed or disabled between enqueue and completion) | patch | In the engine write transaction, after the advisory lock, call `readOwner(tx, tenantId)`. Stamp only if `owner && owner.userId === run.initiated_by && !owner.disabled`, in the same `update … set status='completed'`. Test: transferred, disabled, no owner. |
| H2 | Approve gate under-specified; `canApprove` could disagree with the real refusal | patch | Export `approveRefusal(input)` from `lock-gate.ts` (every existing check: owner, locked, not salary month, month not ended, in flight, no completed run, divisor changed, staged extras). `lockRefusal` calls it, then appends the approval check. Month status derives `canApprove`, `canLock`, `approval.state` from the same facts. "Staged extras" = the total staged count (a skipped orphan blocks approval, as it blocks lock). One helper picks the latest completed run (`finished_at desc`) for lock, month status and approve; approve compares `runId` to it, else 409 `PAYROLL_RUN_STALE`. All facts read inside the approve transaction. |
| H3 | Refusal sentence addressed to the wrong reader | patch | Lock refusal is "Approve the {Month} run first, then lock" (only the owner can reach it; non-owners already get `PAYROLL_OWNER_ONLY`). Admin-facing "Waiting for {owner} to approve" lives in the approval strip. |
| M1 | FK on `approved_by` | patch | `approved_by uuid null references users(id) on delete restrict` (matches `locked_by`). No new grants or RLS needed. |
| M2 | Decision 3 half implemented: after an extra is added the card would still read "Approved" while lock is blocked | resolved by owner decision 3 ("clears it") | Display demotion: `approval.state = 'pending'` while staged extras are not in the last run (`countStagedExtrasNotInLastRun`). The stored stamp stays. Cancelling the extra returns to "approved" because no payslip changed; a re-run is a new row and needs a fresh approval. Edit of a staged amount is the same case. |
| M3 | Contract gaps | patch | New codes `PAYROLL_RUN_NOT_APPROVED` and `PAYROLL_RUN_STALE` in the enum. `PayrollRunView` gets `approvedBy`, `approvedByName`, `approvedAt` (`@ApiProperty`); `RUN_COLUMNS` and `RunRow` gain the columns; names come from one batched user lookup (list returns up to 50 rows, no N+1). Month status selects `id, approved_at, approved_by`. Swagger 403/404/409 on the route. Audit: `payroll.month_approved` post-commit best-effort; auto-approve is recorded in the `payroll.run_completed` details (`autoApproved: true`, approver id). |
| M4 | Tenant isolation | patch | Approve reads `where id = $1 and tenant_id = $2` inside the transaction; `ParseUUIDPipe` on `:runId`; other tenant's id → 404. |
| M5 | Existing fixtures break | patch | `lockRefusal` input `latestRunApproved` is required, so `lock-gate.spec.ts`, `payroll-lock.service.spec.ts`, `payroll-month-status.service.spec.ts` and the web `AdminPayrollPage.runs.test.tsx`, `payrollRunLoaders.test.ts`, `testing/payrollPageKit.tsx` need the approval field. Updated with the change. A spec confirms the shipped refusal order is unchanged (approval check last). |
| L1 | Stale-reclaim attribution | accept | A reclaimed run carries the reclaimer's `initiated_by`; an owner's in-flight run is returned as is. Correct. |
| L2 | Idempotency, concurrency | patch | Approve is `update … where id=$1 and approved_at is null returning`; already approved returns 200 with the same stamp and no second audit row. Concurrency test: lock vs approve vs run completion on one tenant-month. A stale `canApprove` in month status is a UI race only; the BE refuses. |

### Web patches
- `RunsLockCard.tsx` owns the lock copy; it keeps `status.ownerName` and `isOwner`. The approval strip is a new `RunsApprovalCard.tsx` on the Runs tab (not inside `RunsSummaryCard`), so no file passes ~300 lines.
- `payrollViews.ts` types and the status loader gain `approval`. The Runs action in `adminPayrollAction` gets an approve branch (`useFetcher`, `isRunResult` handling, like the lock card).
- Confirm dialog says "approving is not the permanent lock" and shows month, employee count and net total; Esc and backdrop are blocked while sending, as the lock dialog does.
- Render "Approved" only when `approval.state === 'approved'`; never infer from the run list. A non-owner never sees the button. Past-month view stays read-only.
- `errorMessages.ts`: the existing `PAYROLL_OWNER_ONLY` text says "lock salary", so add a separate approve message (use a distinct key path for the approve action) plus `PAYROLL_RUN_NOT_APPROVED` and `PAYROLL_RUN_STALE`.
- Modern-web-guidance guide IDs (dialog, accessible-error-announcement, declarative-dialog-popover-control) recorded at build time.

## Build record (2026-12-04)
- BE built (uncommitted): migration `20261204000006_payroll_run_approval.sql` applied live (project pnlvreaijzslfymlnoti); `lock-facts.ts` (one shared fact read), `approveRefusal` + `lockRefusal` in `lock-gate.ts`, `payroll-approve.service.ts`, engine auto-approve (owner re-read in the write transaction), run view and month-status `approval`, error codes, swagger. 1021 payroll+common unit tests pass; the only spec edits are fixtures for the new required input.
- Web built (uncommitted): `RunsApprovalCard.tsx` (+ css), `approve-run` intent, `approveRun` API, view types, error copy. 2172 tests, tsc, lint, check:styles, fmt all green. Two existing tests pinned "lock salary" copy; updated because the owner-only 403 now also covers approve.
- Deviation: the confirm dialog shows the employee count but not the net total — the run summary carries no net total and the web must not recompute money. Ledger: show net total when the BE adds it to the summary (owner: next time the run summary changes).
- Modern-web-guidance guides applied: dialog, platform-controls-dismiss-dialog (Esc and backdrop blocked mid-send, as the lock dialog), accessible-error-announcement (`role="alert"` on the error), declarative-dialog-popover-control (not used: the dialog is opened with `showModal()` to focus Cancel first, like the lock card).
- Owner/testing-agent check 2026-12-04: 50 pass, B7 failed (Esc closed the dialog mid-send: Chrome honours a cancelled `cancel` event once per gesture) -> fixed with an Escape `onKeyDown` guard on both the approval and lock dialogs; I6 (375 px) blocked by the tool, needs a real device check. Test-sheet fixes: E1 owner sees the BE reason (not the button) while an extra is staged, by design; H3 may answer IN_PROGRESS instead of STALE.
- Tests written after the owner's go-ahead: BE lock-gate, approve service, lock service, month status, `isAutoApproved`; web action, error copy, approval card page tests.

## Code review triage (2026-12-04, bmad-code-review: blind, edge-case, verification-gap, acceptance)
Fixed now: (a) the auto-approve decision became the pure `isAutoApproved` with its own spec (six cases; the engine has no spec by house history, two reviewers flagged the bypass path as untested); (b) approving a failed/queued/running/cancelled run id now says "did not finish" instead of "not the latest"; (c) `payroll.run_completed` audit carries `approvedBy` on an auto-approve (M3); (d) month-status approver-name lookup logs and returns null on error (the card falls back to "the company owner"); redundant `!hasCompletedRun` clause removed; (e) "for 1 employee" singular; (f) swagger: lock lists `PAYROLL_RUN_NOT_APPROVED`, `canApprove` text says it is false while an extra waits.
Accepted with reason:
- Auto-approve "defeats the gate": owner decision 1.
- Shared `PAYROLL_OWNER_ONLY` fallback reworded for approve and lock: the BE sentence shows verbatim when present, so only the fallback changes; a per-intent key is polish.
- Approve-verb wording only covers the owner sentences: the other refusals describe the month state ("run again", "already locked") and read correctly on the approve card.
- Stale error reappears on dialog reopen: same house idiom as the lock card (`fetcher.data` persists).
- "Idempotent": re-approving the current run is a no-op; after a lock or a re-run the gate refuses it (409/STALE), which is correct.
- Audit row after commit: house idiom (best-effort, like the lock).
- Month-status builds its own gate input: its run query orders `finished_at desc` and filters completed, the same latest run as `readGateFacts`; a shared helper is polish.
- No backfill, no `status = completed` check, `on delete restrict`: dummy data; the FK mirrors `locked_by`.
- Lock card does not read `approval.state`: it shows the BE's `lockBlockedReason`, which already carries the approval sentence.
- Optional `approval` typing on the web, dialog and CSS duplicated from the lock card, tie-break on equal `finished_at`: polish.
Ledger (owner named): shared confirm-dialog component (owner: the next story that adds a third confirm dialog); net total in the dialog (owner: next time the run summary changes); owner notification on run completion and revoke approval (owner: a later notifications story); run-service approval field mapping spec and engine completion spec (owner: next time those files are touched).
