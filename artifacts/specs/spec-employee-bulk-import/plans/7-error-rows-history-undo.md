# Plan — Story 7: error-rows file, import history and undo an import

| | |
|---|---|
| Status | built 2026-11-29 (fenzit-be) — tests owed after the owner confirms the feature |
| Layer | BE (fenzit-be) |
| Covers | CAP-5, CAP-8, CAP-9 |
| Depends on | Stories 3, 4, 6 |
| Checkpoints | spec_checkpoint; done_checkpoint (backend complete — deploy fenzit-be before stories 8–9) |
| Plan review | done 2026-11-29 — patches folded in below ("Plan review patches" override Scope/ACs where they differ); owner questions answered 2026-11-29 (see "Owner answers") |

## Scope
1. **Error-rows file** `POST /members/import/error-rows` — body `{ rows, results }` from the review screen (rows still with errors). Server re-validates the rows itself (does not trust `results`) and returns an xlsx built from the **same catalogue** as the template: Employees sheet with the error rows + an `Issue` column at the end, Lists sheet and version cell included so the file uploads back as is (parser ignores the Issue column as an unknown column). Every text cell starting with `= + - @` is written with a leading `'` (formula escape).
   Also `GET /members/import/batches/:id/failed-rows.xlsx` for the result screen's failed rows: since raw values are not stored (privacy), it holds row number, name and issue only.
2. **History** `GET /members/import/batches?cursor&limit` — newest first: id, file name, created by (name), created at, status, counts. Keyset pagination on `(created_at, id)`.
3. **Undo** `POST /members/import/batches/:id/undo` with `IdempotencyInterceptor`:
   - One pg transaction, tenant lock, batch row `for update`; batch must be `done` or `interrupted`, not already `undone`.
   - Blockers, checked for all created rows: membership `status = 'active'` (has logged in), any `jobs.technician_id` = user in this tenant, any `attendance_records.employee_id` = user. If any → 409 `IMPORT_UNDO_BLOCKED` with the blocking employee names; nothing changes.
   - Otherwise, for each created membership still not `removed`: same steps as `MembersService.remove` (re-parent reports to the next manager, set `removed`, `manager_id = null`, audit `member.remove` with `details.via = 'import_undo'`). Extract the remove body into a tx-taking helper (no behaviour change to DELETE /members/:id) rather than copying it.
   - Office assignments of removed members: follow whatever `remove` does today (do not invent extra cleanup); note it in the review.
   - Batch → `undone`, `undone_at`, `undone_by`; one `member.import_undo` audit row.
   - Re-activated members go back to `removed` like the rest (decision on record).

## Out of scope
Per-row undo. Hard delete. Undo after any employee is in use.

## Acceptance criteria
1. Error-rows file opens in Excel, has only error rows + Issue column, uploads back through parse with no structural error.
2. A name `=HYPERLINK(...)` is exported as text, not a formula.
3. History lists batches newest first; another company's batches never appear.
4. Undo with SMS already sent and nobody logged in → all batch members `removed`, reports re-parented, batch `undone`.
5. One member has logged in (or has a job, or an attendance record) → 409 naming them; no membership changed.
6. Double undo → second call replays / returns already-undone, no extra audit rows.

## Tests (after owner confirms)
Undo real-DB leg (each blocker type separately, plus the clean path incl. a re-activated member); error-rows round trip (build → parse); history pagination + tenant isolation.

## Plan review patches (2026-11-29)
**Undo**
- **P1 (high).** First lock all batch memberships `for update`; undo is blocked unless each is `invited` (or already `removed`). This replaces "status active = logged in": it also catches a member who logged in and was later deactivated, and closes the login race (`activateMembership` updates `where status = 'invited'`, so it becomes a no-op).
- **P2 (high).** Job and attendance blockers count only rows created at or after `batch.created_at` — a re-activated member's history from an earlier stint must not block undo forever.
- **P3.** Other "in use" tables (leave requests/events, day overrides, corrections, salary structures, payslips, leave credits): see Q-9. Office enrolments made by the import itself never block.
- **P4.** Use `removeInTx` from plan 5 (no copy). Skip approval snapshots for an `invited` member with no reports outside the batch, so a 500-row undo does not hold the exclusive tenant lock for long. AC: undo of 500 rows finishes within a stated time (measure in the real-DB test).
- **P5.** A row whose user appears as `created` in a later batch is skipped (undoing batch A must not remove batch B's re-activated member).
- **P6.** Second undo with a new key → 409 `IMPORT_ALREADY_UNDONE`, no audit row. The same key → interceptor replay.
- **P7.** Re-activated member's overwritten old data: see Q-10.

**Files**
- **P8.** Formula escape: prefixes `= + - @`, tab, CR, LF; also the Issue column. Write values as string-typed cells using the exceljs quote-prefix style if available (confirm with Context7 at build time), otherwise a leading `'` — plan 4 strips one leading `'` on parse.
- **P9.** Error-rows file is built with plan 3's `buildImportWorkbook` (same Lists sheet and version cell). Route `bodyLimit` ≈ 3 MB. Body rows carry `rowNumber`.
- **P10.** `failed-rows.xlsx`: fixed Content-Disposition filename (never echoes `file_name`), `@Can('member.employment')`. Holds row number, name and issue only, so the result copy must not say it can be uploaded back.

**History**
- **P11.** `limit` 1–50, default 20; opaque cursor; `where tenant_id = caller`.
- New ACs: undo of a re-activated member with earlier jobs succeeds; a deactivated batch member blocks undo; a member who logs in during undo either blocks it or is left untouched, never half-removed.

## Owner answers (2026-11-29)
- **Q-9:** undo is also blocked by payslips, salary structures and leave requests (created at/after `batch.created_at`). Other tables (day overrides, corrections, leave credits/events) don't block.
- **Q-10:** accepted — a re-activated member's old employment values overwritten by the import are not restored on undo. Undo dialog/docs say so.
- **Q-12:** error-rows download allowed for an expired subscription; undo stays blocked.

## Review Findings (code review 2026-11-29, group 3: stories 6 and 7)
- [x] **D1. Undo misses a job assigned after the import.** P2 filters `jobs.created_at >= batch.created_at`; a job created earlier and then given to the new employee does not block, so undo removes someone with a job. Decided as recommended: for a member this batch newly created (`was_reactivated = false`) any record blocks, whatever its date; the date filter stays only for re-activated members (its actual purpose).
- [x] **D3. Skipped rows in failed-rows.xlsx.** Only `failed` rows are written; rows rejected at validation (`skipped`, Q-2) never imported either but are missing, and a batch with only skipped rows gives 404. Decided: `skipped` rows included (same row, name, issue).
- [x] **P9. History cursor loses rows.** The cursor stores `created_at` in milliseconds; Postgres keeps microseconds, so same-millisecond batches are skipped. Put `created_at::text` in the cursor; tighten the UUID check (a 36-dash id gives a 500). [history.read.ts:22,34]
- [x] **P10. `limit` error is 400**, but the comment and house rule say 422. [history.service.ts:44]
- [x] **P11. Undo blocker with no name** shows `""`. Falls back to the stored row name, then "Row N". [undo.store.ts:68]
- Accepted: a member removed after the import and then re-invited by hand reuses the same membership, so undo would remove that untouched invite (rare; only a pending invite is lost, the admin re-invites). Error-rows download consumes the check limit (group 2 decision, plan 4). Crash between SMS send and status save can offer a Resend for a delivered SMS (P6 design; the 5/hour cap bounds it).
