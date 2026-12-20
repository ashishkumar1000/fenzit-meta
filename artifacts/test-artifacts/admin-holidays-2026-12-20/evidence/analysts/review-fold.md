# Adversarial plan review — folded patches (2026-12-20)

Reviewer: fresh read-only subagent `ses_d6dc9ac13ffeGmn1fY97U33VtN`. Verdict: **READY-WITH-PATCHES** before first live write. All must-fix patches folded into PLAN §0, §5.4, §5.4.1–5.4.6.

## Must-fix patches accepted
1. **Fixture split corrected:** split `TestTech` (not Test Employee; Test Employee holds approved leave 2026-12-19/12-20). F1 setup/teardown must be single transaction because coverage trigger is DEFERRABLE INITIALLY DEFERRED and EXCLUDE is immediate. Exact SQL in PLAN §5.4.2.
2. **PLAN contradictions fixed & QA notification cleanup explicit:** direct SQL writes authorized for fixtures/cleanup only; no DDL/trigger bypass. Cleanup predicate by exact QA future holiday entity_ids + event types; never touch 4 baseline historical holiday notification rows; log deleted rows.
3. **Future-date notification invariant:** any holiday date > tenantToday (2026-12-20 IST) triggers added/removed notifications on create/PATCH/DELETE (including bulk-created future row later deleted). Routine fixtures use dates <= 2026-12-20; all future holidays dedicated P3 phase with IDs logged and notifications cleaned up. Re-check attendance_today before phases.
4. **Oracle corrections O1–O14:** future applicability-only PATCH = added only; date moves notify only side(s) future; `.ics` does not escape `\r` (defect probe); long-weekend also requires holiday adding non-weekly-off day + drops disjoint-office-scoped glue; schedule row headcount = SPEC CAP-4 design deviation; impact leave counts tenant-wide; approvedLeave>tracked clamp source-only; `validYear` browser-local; year 0000 400; year 0001 likely 500; 9999 likely 200; dedupe key includes date vs registry doc drift; no print CSS/aria-pressed/inspector modal confirmed.
5. **Contamination-safe P0–P5 ordering:** baseline/single-office/empty-state assertions before F1; delete holidays while F1 active before deleting QA office; F2 archived office has no assignment; no attendance_settings/subscription/leave mutations; source/unit-only for settings gate, subscription 402, zip bomb, 501-row heavy sheet, unassigned-enrolled fixture.
6. **Identity availability matrix** added (§5.4.1); source-only expectations must not be reported as live PASS.
7. **Evidence artifacts checklist** added (§5.4.4): raw SQL/API/UI/ledger; redact secrets; populated Lighthouse/axe; exact fixture state noted.
8. **Cleanup verification:** TestTech assignment restore changes `updated_at` via trigger — document expected delta rather than claiming byte-identical; verify ids/employee/office/valid ranges exact.
9. **Standardized naming:** `QA HOLIDAY — Office 2`, `QA HOLIDAY — Archived`, `QA HOLIDAY — <holiday>`.
10. **Classification rule** added (§5.4.5): deliberate cuts = observations; owner/PM decisions = record facts; SPEC/design deviations = PM/UX triage; genuine runtime/contract bugs = FAIL.
11. **Additional high-value probes folded:** long-weekend edge cases; scoped notification matrix under F1 split; impact/inspector edges; URL/state edges; PostgREST RLS read-only probes; bulk safety matrix; no-side-effect assertions; populated UI/a11y/print; concurrency probes; role/source-only table.

## Key fixture/order notes
- F1 expected today headcount after split: TestOffice 1 (Test Employee), QA HOLIDAY — Office 2 1 (TestTech); TestTech assignment chain `[2026-10-21,2026-12-20)` + `[2026-10-21,)` QA office from 2026-12-20.
- P0 snapshot must capture original assignment id/created_at/updated_at and baseline notification rows exactly.
- P3 future matrix expected added/removed sequences recorded against corrected oracle O1.
- Cleanup sequence: live DELETE holidays (F1 active) → SQL delete QA notification rows (logged RETURNING) → F1 teardown transaction (delete QA assignment then extend original) → delete F2 → verify baseline (offices 1/rules 1/enrolments 2/assignments 2/holidays 0/holiday_offices 0/leave 28/notifications baseline/audit 109/device_tokens 0/no QA strings) → final API/template sha256 match → final empty UI clean.
