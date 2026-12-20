# Admin Payroll QA — Fix Plan (2026-12-20)

Baseline restored after live QA (domain tables back to baseline; `audit_log` 109 → 159 append-only rows; notifications unchanged at 158). No source edits made yet. This plan is for adversarial review before implementation.

## Review folded in (2026-12-20)
Plan reviewer verdicted "must patch" for test/mock impacts and two scope gaps; folded below: PF switch payload dated unconditionally at `${month}-01`; all StatutoryPanel/EsiSection tests plus AdminPayrollPage statutory/ESI tests updated; payrollPageKit PATCH mock must merge saved body for EmploymentForm baseline; AuditPanel affects copy/AdminPayrollPage audit tests; DeductionsPanel/AdminPayrollPage deduction tests updated and generic month-start helper reused; StructureEditor tests cover storedFormula replacement and Cancel guard; `.infoWrap` loses `position: relative` so `.titleRow` owns tooltip; off-cycle builder gains freshAcknowledged and existing concurrent-flip test flips to refusal; component deactivation uses ranged row read + dedupe; symmetric `isBasic && !active` invariant refused (both making inactive Basic and deactivating Basic).

## Chosen fixes (first pass)

### Frontend — `workspace/core/frontend/fenzit-web`

1. **PF/ESI “in force” state resolves against the salary month, not the browser day/calendar**
   - Layer: FE presentation. BE already owns month-start resolution (`resolveEffective` against month day 1) and loader already receives `salaryMonth` from `/payroll/months/current`.
   - Change: pass `month` (loader `salaryMonth`) into `StatutoryPanel` and `EsiSection`; resolve PF/ESI current rows against `${month}-01`; PF switch save uses `${month}-01` as `effectiveFrom` unconditionally (matching `EsiSection`, so old history is not rewritten); `DeductionSections` PF/ESI “on” summary uses `${month}-01`; PF rules dialog shows the in-force start date (`policy.effectiveFrom ?? monthStart`). Tests: update StatutoryPanels, AdminPayrollPage.statutory and AdminPayrollPage.esi fixtures/expectations (kit runnableMonth 2026-11 → 2026-11-01).
   - Evidence: live baseline UI shows PF `Deducting` on 20 Dec 2026 from row `2026-12-16` while December run month start `2026-12-01` resolves no row (uncovered). Fix makes UI say not deducting for Dec until a row dated on/before Dec 1 exists.
   - Tests: update/add `StatutoryPanels.test.tsx` cases for mid-month row not current, switch payload date uses month start, month changes resolve correctly.
2. **Employment dialog loses edits after a successful save**
   - Layer: FE form state.
   - Change: track local baseline seeded from `employment` (updated from `save.data.employment` on save success). `done` requires saved result and dirtyTotal === 0 (clears on first edit); dirty count/guard/validate/submit diff operate against baseline so subsequent edits are saveable. `requestClose`/Esc discard guards work again after save. Update `payrollPageKit.tsx` PATCH mock to merge the saved body (tri-state null clears) like the real BE.
   - Tests: add focused `EmploymentForm` test for save → edit → Save visible → close guard; update AdminEmployees employment tests if needed.
3. **Payroll History: `run_override_cleared` missing label/details + machine months in details**
   - Layer: FE copy/rendering (`AuditPanel.tsx`).
   - Change: add `run_override_cleared` label (“Government deduction change removed”) and details line naming field + formatted month; `month()` helper formats valid `YYYY-MM` via `fmtMonthHead`. Update `AuditPanel.test.tsx` expectations from raw `2026-11` to `November 2026`; add cleared-row test.
4. **Deduction heads: raw ISO dates, misleading mid-month copy, percent validation**
   - Layer: FE form/display (`DeductionsPanel`, `HeadForm`, shared month-start helper).
   - Change: render stored dates via `fmtDay` in table + accessible names + locked row; note month-start rule (first salary month whose first day is on/after chosen date) in panel lede/helper and success copy using resolved month-start date (reuse `esiEffectiveStart` from `esiForm.ts`, no duplicate helper); validate percent client-side `0 < p <= 100`, max 2dp with field error (`aria-invalid` via `TextInput`) and prevent invalid submit; keep server as authority.
   - Tests: update `DeductionsPanel.test.tsx` (EMPTY_GUIDANCE + accessible names) and AdminPayrollPage.deductions locked-row date; add `HeadForm` percent boundary tests (0, 100, 100.01, 0.001, 150, 2.50).
5. **Structure editor: stored deep formula cannot be replaced; Cancel silently discards dirty draft**
   - Layer: FE editor (`StructureEditor`, `StructuresPanel`).
   - Change: render note + normal controls for storedFormula lines when editable (keep empty amount = preserve formula; entered amount replaces; switching to Percentage covers replacement); add panel-owned Cancel discard prompt using existing `UnsavedDialog` when `dirty` (reuse same copy/guard), otherwise close immediately.
   - Tests: extend `StructureEditor.test.tsx` / `StructureEditorGuard.test.tsx`.
6. **Runs past-month tooltip/summary overflows viewport at 320–768**
   - Layer: FE CSS (`RunsMonthCard.module.css`).
   - Change: add `position: relative` to `.titleRow`, REMOVE `.infoWrap { position: relative }` (so titleRow is containing block), set tooltip max-inline-size `min(360px, 100%)`; hidden tooltip no longer widens page. Re-run overflow probe at 320/360/390/768/1280.
   - Evidence: `p5-responsive-a11y.json` overflow docSW 486/518/541/824 on runs-nov; axe 0 violations on all tabs; forced-colors/reduced-motion/print 1280 clean.

### Backend — `workspace/core/backend/fenzit-be`

7. **Off-cycle PATCH reuses stale pre-tx acknowledgment and can manufacture consent**
   - Layer: BE service transaction (`offcycle-update.service.ts`).
   - Change: `LINE_COLUMNS`/LineRow already include acknowledged; only raw locked SELECT and inline type add `l.acknowledged`. Derive `resultChanged = resultAmount !== freshAmount`; `acknowledged = dto.acknowledged === true || (!resultChanged && freshRow.acknowledged === true)`; validate fresh result with that. Pre-read checks remain early UX but transaction is authority. DB store `resultAmount < 0` unchanged.
   - Tests: add `freshAcknowledged` to offcycle-test-builder fresh row; update existing concurrent-flip test to reject 422 unless fresh acknowledged; add specs (pre-seeded negative unacknowledged row + label-only PATCH rejected; unchanged recovery with stored ack accepted; new negative requires explicit ack).
8. **Component deactivation refusal misreports employee count; inactive component can become Basic**
   - Layer: BE service (`payroll-components.service.ts`).
   - Change: replace count probe with ranged membership_id row read (cap 1000), dedupe membership IDs; list names from first 5 distinct IDs; “and N more” uses distinct employee count, truncated cap appends “and other employees”; guard final invariant `is_basic && !active` refused 422 plain copy (covers both making inactive component Basic and deactivating the Basic component).
   - Tests: update payroll-components.service.spec mock (ranged row read), duplicate-membership + truncated test fixtures, gaps spec failure test branch, add inactive-basic/deactivate-basic cases.
9. **Salary structure save ignores existing-revision lookup error**
   - Layer: BE service (`salary-structures.service.ts`).
   - Change: destructure `error` from lookup; log + throw `internalError('Failed to save the salary structure')`; never upsert/audit after read failure.
   - Tests: add failed existing lookup spec.

## Not fixing in this pass (recorded in REPORT with owner/deferred decision)
- Server concurrency/architectural findings needing schema/concurrency redesign: override-lock race, ESI export current-state vs snapshot (needs stored snapshot/contract), missing FKs on `payroll_run_overrides` (DDL out of scope), PostgREST row-cap pagination across engine/list/export, first-salary-month claim ordering, engine error raw text, recovery summary math, re-target created_at approval demotion, payslip PDF dedupe, lock gate code order.
- Broader browser-clock vs runnableMonth consistency outside statutory (structures revisions, deduction/ESI rules defaults) — partial fix only in statutory; ledger for next payroll story.
- Additional UX polish findings: exclusion dialog dismiss mid-save, extras focus/toast feedback, extras filter roster-failure copy, override reset orphans, rerun stale error, profile breakup failure fallback, timestamp timezone mix, override toast field switch, structure “Starts from” copy for all dates (HeadForm fixed; structure editor copy may follow if small), coarse-pointer 44px targets on breadcrumb/month-nav/info icons.
- No DB/DDL/trigger/RPC changes. Locked November untouched. No new dependencies.

## Verification plan
- Run targeted repo tests (bun), typecheck/build as needed.
- Live verify each fix in built browser after deploy/against local/preview where possible; for live production wait for deploy then re-check PF display, history label, structure cancel prompt, tooltip overflow, deduction form; BE live re-test off-cycle/component/structure where safe with `QA PAYROLL —` fixtures and SQL cleanup, logging all SQL.
- Then BMAD code review + `/ponytail-review`, tests, commit/push per repo, monitor CI/deploy, write REPORT with John/Sally reviews, itemize residual audit_log delta (159).

## Code Review

### 2026-12-20 — BMAD code review (thorough, 4 lenses) + ponytail-review

Summary: 0 decision-needed, 9 patch findings (all applied + verified), 2 defer/low accepted, 0 rejected (plus 1 intent-alignment descriptive note). Diff reviewed: both repos uncommitted changes + untracked HeadForm.test.tsx; plan file this document.

**Applied patches (from blind-hunter, edge-case-hunter, verification-gap, self/ponytail review):**
- [x] [Review][Patch] Resolve deduction head displayed/action/dialog dates to first salary month (DeductionsPanel/HeadForm) with mid-month test.
- [x] [Review][Patch] Resolve legacy mid-month PF row in PF rules dialog via `esiEffectiveStart` with test.
- [x] [Review][Patch] Disable PF/ESI switches when salary-month status failed to load (`salaryMonthKnown`) + visible reason + tests.
- [x] [Review][Patch] Enforce Basic-must-stay-active before structure-reference probe; test referenced Basic returns 422.
- [x] [Review][Patch] Paginate structure-reference read for deactivation: exact distinct employees, no 1000-row cap miscount; 1001-row pagination test; JSDoc updated.
- [x] [Review][Patch] Keep tooltip aligned to info control on desktop and viewport-safe on narrow screens (right-align + caret / title-row fallback, caret hidden under 900px); local overflow/tooltip checks 320–1280 pass.
- [x] [Review][Patch] Stored-formula line with non-empty invalid amount blocks Save instead of silently keeping old formula; test added.
- [x] [Review][Patch] HeadForm: show amount error on kind change when value present; avoid empty `()` when date cleared; tests added.
- [x] [Review][Patch] EmploymentForm: preserve edits typed during in-flight save, `done` requires clean draft, post-save baseline clearance guard test, saved designation persistence assertion, in-flight edit gate test.
- [x] [Review][Patch] Verification-gap coverage: ESI salary-month boundary test, DeductionSections card boundary tests, HeadForm flat invalid/0.01 + blur/edit-date tests, 1001-row deactivation test.
- [x] [Review][Patch] CSS `.lineBody .lineControls { grid-area: auto; }` so controls in stored-formula rows place correctly in real grid layout.

**Deferred / low accepted (reason):**
- [x] [Review][Defer] PF rules dialog uncovered state still prints month-start date in “Starts from” — defer: note immediately says nobody pays PF in next salary payment; changing label is copy polish and would alter pinned copy/tests. [StatutoryPanel.tsx]
- [x] [Review][Defer] `EsiRulesForm` default next-month date remains browser calendar (`istFirstOfMonth(1)`) while other statutory resolution now uses runnableMonth — defer to next payroll story (explicitly out of this pass; loader/config copy change needs UX decision). [EsiRulesForm.tsx]

**Rejected:**
- [Review][Reject] “Tests don't prove PF/ESI switch dates use salary month vs calendar” — false for current fake clock (system date Dec 20 2026 vs kit runnableMonth 2026-11; expected 2026-11-01 would fail under calendar istFirstOfMonth(0)=2026-12-01). Added explicit ESI boundary test anyway.
- [Review][Note] Intent-alignment auditor: diff is a payroll remediation slice; live QA, DB cleanup, review, deploy/CI evidence live outside the diff in artifacts. No code action; evidence recorded in `evidence/`.

**Ponytail review:** What this change does: fixes payroll QA defects in effective-dating display/validation, employment form state, history copy, structure editor guards, runs tooltip overflow, and backend consent/reference/error handling. Must fix: none outstanding after patches. Should fix: none outstanding; pagination loop is bounded by exact count/short page. Nice to have: none. Verdict: Ship. Lean: no new dependencies/DDL/RPC; reused existing helpers (`esiEffectiveStart`, `UnsavedDialog`, `payrollStandard`).
