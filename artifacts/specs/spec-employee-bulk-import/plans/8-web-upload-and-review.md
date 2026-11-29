# Plan — Story 8: web import page — upload and review screen

| | |
|---|---|
| Status | built 2026-11-29 (fenzit-web) — code reviewed by the owner; tests owed after the owner confirms the feature |
| Layer | FE (fenzit-web) |
| Covers | CAP-1 to CAP-5 on screen |
| Depends on | Stories 3, 4, 7 deployed (fenzit-be first) |
| Plan review | done 2026-11-29 — patches folded in below ("Plan review patches" override Scope/ACs where they differ); owner questions answered 2026-11-29 (see "Owner answers") |

## Scope
Fresh code in `src/features/admin/employeeImport/` (nothing imported from `features/admin/bulkImport/`):

1. **Route** `company/employees/import` (lazy, like `company/holidays/upload`), owner-only loader gate (company admin; others redirected). Entry point: an "Import from Excel" button next to `AddEmployeeControl` on `AdminEmployeesPage`.
2. **Step 1 — Download & upload**: "Download template" (fetch blob from `GET /members/import/template`, save as file); file input + drop zone accepting `.xlsx,.csv`; client pre-check only for type and 5 MB (server is the real check). Upload posts the raw file to `/members/import/parse` with the right content type. File-level errors show the server message in an inline alert with "Try another file".
3. **Step 2 — Review**:
   - Summary bar: "120 rows · 112 ready · 5 warnings · 3 errors"; filter chips All / Errors / Warnings.
   - Table, virtualised if the house table supports it (check `components/Table`); red/amber cells with the message on focus/hover (accessible: `aria-describedby`, not colour only — icon + text).
   - Inline edit: click cell → input → on blur/Enter, re-send **all** rows to `/members/import/validate` (debounced 300 ms; one in flight; latest wins), update counts.
   - Remove row action (with undo toast).
   - "Download rows with errors (.xlsx)" → `POST /members/import/error-rows`.
   - Ignored columns note.
   - Leave-page warning while there are unsaved rows (React Router `useBlocker` + `beforeunload`), reuse the house `LeaveDialog` pattern if one exists outside bulkImport; otherwise a small one.
4. State: one reducer hook `useEmployeeImport` (rows, results, filter, step); the confirm step is story 9 (button present but wired in 9).
5. Loading skeletons on parse and validate; network error/timeout banner with retry; empty state when the filter has no rows.
6. Copy says "Employee", plain English.

## Out of scope
Confirm/commit, progress, history, undo (story 9). Column mapping.

## Acceptance criteria
1. Template downloads with the company name-free filename and opens.
2. Uploading a 501-row file shows the server's message; nothing else happens.
3. Fixing an error cell re-validates and moves counts (error → ready) within one round trip.
4. Fixing a duplicate mobile in one row clears the error on its twin row too (server-side file-wide check).
5. Keyboard-only: can reach a cell, edit, and read its error message; screen reader announces count changes (`aria-live="polite"`).
6. Leaving with rows on screen asks first.

## Tests (after owner confirms)
Reducer tests; page tests with mocked api (upload error, edit → validate, filter, remove row, leave blocker).

## Plan review patches (2026-11-29)
- **P1 (high).** Rows are keyed by `rowNumber` from parse (original sheet row), never by array index — results stay on the right row after a removal.
- **P2 (high).** Validate: each call gets a fresh `AbortController` (aborts the previous one) and a sequence number; a response that is not the latest is dropped. While validate is pending or results are stale, counts show "Checking…" and the Import and Download-errors buttons are disabled. Removing a row also re-validates (duplicate twins and same-file managers change).
- **P3 (high).** Leave blocker: clear the dirty flag before navigating to `import/:batchId` (`replace: true`); the blocker fires only on a pathname change (as `ConfigForm.tsx`).
- **P4.** Leave dialog: move `config/form/UnsavedDialog.tsx` to `components/ui/` with title/body/leave-label props (a feature never imports another feature); `beforeunload` via `hooks/useUnsavedWarning.ts`. Copy: "Leave the import? The rows you checked here will be lost. Nothing has been saved yet."
- **P5.** Review state lives in memory only. A refresh, tab close or session expiry loses it and the user uploads again; `beforeunload` warns first. Rows are never put in browser storage (PAN/bank values). (Accepted.)
- **P6.** Remove row: inline status line in the summary bar ("Row 12 removed. Undo", real button, `aria-live="polite"`), not a toast (the toast store has no action).
- **P7.** New `ReviewTable`, no virtualisation (500-row cap; memoised rows). Each cell is a `<button>` with an accessible name like "Mobile, row 12, error"; its message is linked by `aria-describedby` and shown on focus/tap, never hover-only. Enter opens the editor, Escape cancels, Enter/blur saves, focus returns to the cell. Role and Office edits: see Q-11.
- **P8.** Mobile width: the table scrolls sideways in its own container with a sticky row-number/name column; the summary bar and buttons stack at 360 px; touch targets ≥ 44 px; edit input text ≥ 16 px. Checked at 360/390/768/1280.
- **P9.** `employeeImportApi.ts` with one `fetchXlsx(method, path, body?)` helper (checks the content type) for the template, error-rows (POST) and failed-rows downloads; `createApiFetch({ timeoutMs: 60_000 })` for parse and commit; Content-Type from the file extension, not `file.type`.
- **P10.** Errors go through `messageForError` with each parse error code mapped in `utils/errorMessages.ts`; for the old-template error the alert also offers "Download the latest template". The subscription-expired error code is mapped to plain copy (scope: see Q-12).
- **P11.** Gate: loader `requireConsoleRole(request, ['owner'])`; others redirected to `/admin`.
- **P12.** Files: page, `ReviewTable`, `SummaryBar`, `useEmployeeImport` reducer, `employeeImportApi.ts` — each ≤ ~300 lines.

## Owner answers (2026-11-29)
- **Q-11:** Role and Office edits use a select fed from the template lists (roles fixed; offices from the loader). Skills stay text (comma list).
- **Q-12:** upload and review work with an expired subscription; only Import (story 9) shows the subscription message.
- **Q-4:** map 429 to "Too many checks in a short time. Wait a minute and try again."
