# XP-4 — Edit or cancel a staged line

> **Feature spec XP-4** (was story 28-4 before the 2026-12-03 merge). Built by story 28-9 (BE), 28-13 (WEB) — see `../epics.md` for the execution order. The Status/Size/Layer rows below describe the whole feature.

*(Renamed from "Edit, cancel or correct a line" by owner simplification S2,
2026-12-03. The file name and sprint key keep the old slug to avoid churn.)*

| | |
|---|---|
| Status | backlog (story enriched 2026-12-03; reshaped by S2/S4 2026-12-03) |
| Size | **S–M** (~1.5 days) |
| Layer | fenzit-be → fenzit-web |
| Depends on | XP-1, XP-3 (sign rules) |
| Contract | PRD FR-13, FR-15, FR-17, FR-30 (FR-14 withdrawn, S2) · addendum "Service rules" · fresh review F-2, F-13, F-16 |

## User story

As the payroll admin, I want to fix a staged line, and fix a paid one with a plain new
line, so that a mistake never becomes an untraceable payroll adjustment.

## Owner simplification (2026-12-03)

- **S2 — no linked corrections.** There is no "Correct this line", no
  `source_line_id`, no one-correction index. A mistake on an Applied line is fixed by
  adding a normal line (positive or negative) in the current salary month with a plain
  reason. The audit trail is the link.
- **S4 — no stranded lines.** Lock is refused while the month has a Staged line
  (XP-5), so a locked month never holds one. Cancel therefore keeps the shipped
  locked-month refusal; there is no cancel in a locked month.

## Layer ownership

| Layer | Owns | Why here |
|---|---|---|
| fenzit-be | Edit re-validation (incl. uniqueness pre-check), in-tx cancel audit, plain Applied refusal copy | Money-moving rules and the audit record. |
| fenzit-web | Row actions, edit dialog, cancel confirm, the "fix with a new line" hint | Presentation. |

**Deploy order:** fenzit-be first (copy and audit only; no contract change), then fenzit-web.

## Touch-points (verified)

- `payroll-offcycle.service.ts` `update` `:180-343` (re-validation already re-runs
  amount/label/target; add the case-insensitive uniqueness pre-check), `remove`
  `:350-413` (keep `assertMonthUnlocked` at `:380` and the `status = 'staged'` delete
  guard `:382-384`; move the audit into the tx, F-16; set `targetUser` to the employee,
  today `null` at `:404`).
- Audit humanizer `fenzit-web/src/features/admin/components/payroll/AuditPanel.tsx:25-80`
  (`offcycle_staged/updated/cancelled`) — unchanged set.

## API contract (deltas)

- `PATCH /payroll/off-cycle-lines/:id` — the console never sends `month` (re-target
  stays API-only, addendum). Refusals: 422 Applied ("This payment is already on the
  {Month} payslips. To fix it, add a new line in {salary month}."), 409
  `PAYROLL_MONTH_LOCKED`, 409 `DUPLICATE_RESOURCE`, 409 `PAYROLL_RUN_IN_PROGRESS`
  (F-2), 409 `OFFCYCLE_LINE_CHANGED`, 404 for another company's id.
- `DELETE /payroll/off-cycle-lines/:id` — Staged only; Applied → 422 (same copy).
  Audit row `payroll.offcycle_cancelled` written inside the delete tx with
  `{ id, membershipId, month, label, amount, tag }`.

## Acceptance criteria

1. **Edit a Staged line.** Changing reason, amount, PF tick box or employee re-runs
   every save rule (sign + acknowledgment, uniqueness, month state, employment); the
   edit audit keeps old/new pairs.
2. **Cancel a Staged line.** A confirm dialog names the employee, reason and amount;
   on confirm the row disappears, totals and the Salary Runs reminder drop, and the
   History tab shows "Extra payment cancelled" with those details.
3. **Applied is immutable.** Edit and Cancel are not offered on an Applied row; the row
   offers "Fix with a new line", which opens Add for the current salary month with the
   same employee and an empty reason and amount. A forged PATCH/DELETE returns 422
   with the "add a new line" copy.
4. **Run in progress.** Edit or cancel during a queued/running run for the affected
   month is refused 409 with nothing changed.
5. **Tenant isolation.** PATCH/DELETE on another company's line id returns 404 with
   the house copy; nothing about that line is revealed.

## UX notes

- Row actions in a per-row "Actions" button opening a `popover` menu (not a dialog);
  Cancel confirm is a modal `<dialog>` with Cancel focused first.
- **modern-web-guidance IDs:** `dialog`, `declarative-dialog-popover-control`,
  `platform-controls-dismiss-dialog`, `forms`, `accessibility`.

## Deferred work owned

None.

## Open questions

None. D6 (correction prefill) is superseded by S2.

## Test intent (after owner confirms)

Edit and cancel in an unlocked month, during a run, and on an Applied line; an edit
that collides case-insensitively with another label; cross-company ids.

## Risks

- Moving the cancel audit into the tx means an audit RPC failure now rolls back the
  cancel — intended for a hard delete; say so in the plan.
