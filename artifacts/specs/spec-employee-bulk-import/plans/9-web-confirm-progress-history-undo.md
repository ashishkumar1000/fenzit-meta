# Plan — Story 9: web confirm, progress, result, history and undo

| | |
|---|---|
| Status | built 2026-11-29 (fenzit-web) — code reviewed by the owner; tests owed after the owner confirms the feature |
| Layer | FE (fenzit-web) |
| Covers | CAP-6 to CAP-9 on screen |
| Depends on | Stories 6, 7 deployed; story 8 |
| Checkpoint | done_checkpoint (feature complete — owner end-to-end check against the SPEC success signal) |
| Plan review | done 2026-11-29 — patches folded in below ("Plan review patches" override Scope/ACs where they differ); owner questions answered 2026-11-29 (see "Owner answers") |

## Scope
1. **Confirm**: main button "Import 117 employees" (+ "3 rows with errors will be skipped"). Confirm dialog with radio **Send invite SMS now** (default) / **Later**. On confirm: generate one UUID v4 idempotency key per confirm attempt, kept in component state and reused on any retry of that attempt; `POST /members/import/commit` → batch id.
2. **Progress**: route `company/employees/import/:batchId` so leaving and coming back works. Poll `GET /members/import/batches/:id` every 1.5 s, backing off to 5 s after 30 s; stop on `done` / `interrupted` / `undone`. "Importing 45 of 117…" with a progress bar (`role="progressbar"`, aria values). Clear text that it is safe to leave.
3. **Result**: "114 employees added · 3 failed"; failed rows listed with issue; "Download failed rows" (`failed-rows.xlsx`); SMS summary (sent / failed / not sent — Later). Link to the Employees list.
4. **History**: "Past imports" section on the import page — list with file name, who, when, counts, status pill; each links to its batch page. Keyset "Load more".
5. **Undo**: on the batch page, "Undo this import" → confirm dialog explaining every employee in it will be removed. 409 `IMPORT_UNDO_BLOCKED` shows the names returned. Success refreshes the batch (status Undone).
6. Loading, error (with retry) and empty states for history and batch page; offline/timeout banner during polling that resumes on reconnect.

## Out of scope
Per-row retry, per-row undo, push/email notification when the import finishes.

## Acceptance criteria
1. Double-click confirm → one batch (same key sent).
2. Closing the tab during import and reopening the batch URL shows the live progress or final result.
3. Later mode → result says invites not sent; Employees page shows Resend.
4. Undo blocked shows who blocks it; clean undo shows Undone and the employees disappear from the active list.
5. SPEC success signal walk-through passes on fenzit.com staging/prod with 100 rows.

## Tests (after owner confirms)
Polling hook (backoff, stop states, resume after offline); confirm idempotency key reuse; undo blocked/success page tests.

## Plan review patches (2026-11-29)
- **P1 (high).** Idempotency key: mint it when the confirm dialog opens; reuse it only while `rows`, `inviteMode` and `fileName` are unchanged. Any edit, removal or mode change drops it. On 422 `IDEMPOTENCY_KEY_REUSED`, mint a new key and ask the user to confirm again. The button is disabled while the request is in flight. Undo also sends `X-Idempotency-Key`. On 409 `IMPORT_ALREADY_RUNNING`, show "Another import is running for your company" with a link to it.
- **P2 (high).** Polling: the batch route has a loader (`requireConsoleRole(request, ['owner'])` + `GET batches/:id`). One effect (with a justified `eslint-disable`) runs a `setTimeout` that calls `revalidator.revalidate()`; cleanup on unmount and status change; pauses while `document.hidden` or offline (`useOnlineStatus`) and refetches on return. Use the global `OfflineBanner`.
- **P3 (high).** Loader 404, or a batch id that is not a UUID (checked before the fetch) → "This import was not found. It may belong to another company or the link is wrong." with a link back; no polling.
- **P4.** Undo dialog copy: title "Undo this import?"; body "All 114 employees added by this import will be removed from your company. Invite SMS already sent cannot be taken back. You can import them again later."; buttons "Undo import" (destructive) and "Keep employees". Shown only when status is `done`/`interrupted` and created > 0. On 409 `IMPORT_UNDO_BLOCKED`, list the first 10 names + "and N more".
- **P5.** Progress a11y: `role="progressbar"`, `aria-valuemin=0`, `aria-valuemax={total}`, `aria-valuetext="45 of 117 imported"`; a separate polite live region speaks only at 25/50/75% and at the finish; on finish, focus moves to the result heading.
- **P6.** Interrupted result copy: "The import stopped. 60 employees were added. Fix the remaining rows in your original file and upload just those." (failed-rows.xlsx is not re-uploadable). Undone pill and Undone result state. SMS `not_sent` rows offer Resend.
- New ACs: when ready + warning = 0 the Import button is disabled with "No rows are ready to import"; the import count = ready + warning; history empty state "No imports yet"; the confirm dialog shows the SMS choice.

## Owner answers (2026-11-29)
- **Q-2:** result shows "114 added · 3 skipped · 2 failed" (skipped = rejected at review, failed = failed during save).
- **Q-12:** Import and Undo show the subscription-expired message when blocked.
