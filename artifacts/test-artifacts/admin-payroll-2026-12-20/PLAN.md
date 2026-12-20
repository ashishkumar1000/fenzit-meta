# Admin Console — Salary / Payroll Section: Exhaustive Test Plan

**Date:** 2026-12-20 (IST)
**Section under test:** Console → **Salary** (`/admin/company/payroll`) — tabs Components, Structure, Revisions, Deductions, Runs, Extra Payments, History, plus `/admin/company/payroll/override`, `/admin/company/employees/employment`, and payroll BE/API/DB seams
**Environment:** Live `https://console.fenzit.com`, live API `https://api.fenzit.com/api/v1`
**Database:** Supabase project `pnlvreaijzslfymlnoti` — read-only SQL via Supabase MCP for verification
**Tenant:** `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`)
**QA identities:** `Test Admin` (`9999900020`, non-owner `company_admin`, EMP-003), `TestOwner` (`9999900010`, owner, EMP-001) for owner-only lock/approval probes; role probes via dev-channel OTP only (code not recorded)
**Status:** In progress — baseline captured, read-only probes started. No source edits, commits, or pushes.

---

## 0. Safety and write boundary

- No application-code changes in this QA pass. Defects are recorded with repro/expected/actual/layer/root-cause/evidence.
- No DDL, schema, migration, RPC, trigger, or constraint changes.
- Live reads and non-mutating probes run freely. **No payroll write mutation is executed until fixture setup/cleanup safety is agreed** (see §3): several payroll writes have no API delete verb (components, PF/ESI config rows, salary structures, cancelled extras, audit rows), so a live write that cannot be restored would permanently alter the tenant's payroll baseline or audit history.
- No real SMS/email; dev-channel OTP only; never store secrets/JWTs/OTP in artifacts.
- Single live writer and artifact owner; analyses/reviews read-only. Do not touch pre-existing staged `admin-leave-2026-12-20` / `automation-summary.md` artifacts or unrelated `deferred-work.md` diff.
- Locked/approved November 2026 is read-only reference data and must not be modified. December 2026 is the current salary month, unlocked, not yet ended (today 2026-12-20).

## 1. Baseline (captured 2026-12-20 before writes)

Evidence: `evidence/p0-api-baseline.json`, `evidence/p0-ui-baseline.json`, `evidence/baseline.md`, screenshots `evidence/ui/p0-baseline/`.

### 1.1 Database baseline (tenant)

| Table | Rows | Key facts |
|---|---|---|
| `payroll_settings` | 1 | `divisor_convention=fixed-26`, `first_salary_month=2026-11` |
| `salary_components` | 1 | `Basic` (`f6f89207-…`), `is_basic=true`, `active=true` |
| `salary_structures` | 2 | TestTech Basic 8000.00, Test Employee Basic 9000.00, both effective 2026-11-01 |
| `payroll_deduction_heads` | 0 | — |
| `payroll_pf_config` | 1 | effective 2026-12-16, `covered=true` |
| `payroll_pf_exclusions` | 0 | — |
| `payroll_esi_config` | 0 | API answers government defaults (0.75% / 3.25%, ceiling 21000, basic, up) |
| `payroll_esi_exclusions` | 0 | — |
| `payroll_runs` | 4 | all November 2026, completed; latest `d3f5fdcd-…` approved by TestOwner 2026-12-11 |
| `payroll_payslips` | 2 | TestTech `PS-2026-11-0007`, Test Employee `PS-2026-11-0008`; Nov net 6769.23 / 7615.38 |
| `payroll_month_locks` | 1 | November 2026 locked 2026-12-11 by TestOwner |
| `payroll_run_overrides` | 0 | — |
| `payroll_recovery_lines` | 0 | — |
| `payroll_off_cycle_lines` | 0 | — |
| `payroll_slip_sequences` | 1 | — |

Active memberships: TestOwner EMP-001 (owner), Test Admin EMP-003 (non-owner company_admin), TestTech EMP-002, Test Employee EMP-004, QA EMP Active EMP-013, QA EMP Viewer EMP-012. Invited/removed rows exist.

### 1.2 API baseline (Test Admin token)

- `GET /users/me`: Test Admin, active company_admin, `isOwner` not true.
- `GET /payroll/components` → 200 one `Basic`; `GET /payroll/settings` → 200 fixed-26, firstSalaryMonth 2026-11.
- `GET /payroll/months/current` → 200 `{month:"2026-12", runnableMonth:"2026-12", canRun:false, runBlockedReason:"You can run December from 1 January", locked:false, canLock:false, lockBlockedReason:"Only TestOwner can lock salary", ownerName:"TestOwner", divisorConvention:"fixed-26", lastRunDivisor:null, approval.state:"none", stagedExtras.count:0, cutoffDay/payDate/effectiveFrom:null}`.
- `GET /payroll/months/2026-11` → 200 locked, `runBlockedReason:"November 2026 is locked — its payslips are final and cannot be re-run"`, `lastRunDivisor:"fixed-26"`, `approval.state:"approved"`.
- `GET /payroll/months/2026-11/lock` → 200 lock receipt; `/months/2026-12/lock` → 404 `December 2026 is not locked`.
- `GET /payroll/runs` → 200 4 completed November runs; `GET /payroll/audit` → 200 history (up to 100).
- `GET /payroll/deduction-heads` → 200 `[]`; `pf-config` 200 one row; `pf-exclusions` 200 empty lists + 5 missing-both membership ids; `esi-config` 200 rows `[]` + defaults; `esi-exclusions` 200 empty; `tds-config` 200 FY 2026-27 new-regime config.
- `GET /payroll/run-overrides?month=2026-12` → 200 empty; `GET /payroll/off-cycle-lines?month=2026-12` → 200 `[]`.
- `GET /payroll/salary-revisions?month=2026-12` → 2026-12 empty; `?month=2026-11` → Test Employee 9000.00 and TestTech 8000.00 from 2026-11-01.
- `GET /members/.../salary-structures` → TestTech and Test Employee one revision each; Test Admin `[]`.

### 1.3 UI baseline (Test Admin, 1280×900 and 360×800)

All seven tabs load with no console errors and zero horizontal overflow at 1280 and 360.

- **Components:** heading `Salary components`, Basic component active with `Edit`; `Add Salary Component`; count footer `1 component · 1 active · Basic: 1`.
- **Structure:** divisor card `How a day's pay is worked out` (26 days selected default, 30 days, actual days), `Salary structure` employee picker empty state.
- **Revisions:** December 2026, `No salary revision starts in December 2026.` with prev/next month buttons.
- **Deductions:** section picker `Government Deductions` / `Your Own Deductions`, PF card `Deducting` with rules/Manage exclusions, ESI card `Not deducting`, `Modify deductions` override card.
- **Runs:** December 2026, divisor line with Change, `You can run December from 1 January`, ESI monthly return card with disabled download reason, History table showing November 2026 latest+locked with `Show 3 earlier runs` and `View`.
- **Extra Payments:** December 2026, empty state, `Add extra payment` enabled.
- **History:** grouped dates 16 Dec (1 event), 11 Dec (5), 4 Dec (48), 25 Nov (2), collapsible groups.
- Retired tab alias `?tab=statutory` maps to Deductions by source; unknown/removed tabs fall back to Components.

## 2. Scope

| Surface | Route / resources |
|---|---|
| Shell + tabs | `/admin/company/payroll?tab=components|structures|revisions|deductions|runs|extras|audit`; alias `statutory`; invalid tab; `?month=` on revisions/runs/extras; `?employee=` on structures/extras; owner/non-owner/viewer/employee access |
| Components | list/table/status chips/Edit dialog/Add dialog/validation/duplicate/basic rules/deactivation guard |
| Structure | divisor card (3 options/save/audit), employee picker/search, revision radio strip, structure editor (lines/amounts/formulas/preview/save/disable), employment fields dialog |
| Revisions | month navigation, summary band, rows/gross/net change, empty state, deep link `?month=` from Runs |
| Deductions | Government vs own section switcher, PF rules + exclusions, ESI rules + exclusions, custom deduction heads add/edit/stop/resume/delete, override dialog entry + review list |
| Runs | month card status/reminder/loose ends/divisor change notice, run trigger/in-flight/poll/retry, findings/skips/warnings/overrides, approval card (owner + non-owner), lock button (owner only) + confirm + receipt, history table/folded runs/past month view, ESI monthly return export/download, Download Excel, staged extras notice |
| Extra Payments | month nav, totals, add/edit/cancel dialogs, repeat every month, recovery + PF tick rules, validation, status chips, links, locked/read-only months, `?employee=` filter |
| History (Audit) | grouped list, action labels/details, member names, older legacy labels, empty/failure states, expansion controls |
| Resource routes | `/admin/company/payroll/override` lookup, `/admin/company/employees/employment` load/save, payroll action intents, `/api/v1/payroll/*` endpoints, `/api/v1/members/:id/salary-structures` |
| API/DB seams | auth/roles/tenant isolation, validation/error envelopes, audit entries, month lock/approval invariants, overrides, extras/recovery/repeat, PF/ESI/head effective dating, runs/payslips snapshots, no partial writes, RLS |
| Cross-cutting | copy/terminology/pluralisation/date-time, keyboard/focus/ARIA/live regions, loading/error/empty/retry, 320/360/390/768/1280 + 200% text/spacing, forced-colors, reduced-motion, coarse-pointer 44px targets, print, console/network errors, XSS/injection, no SMS/email side effects |

Out of scope: mobile app payroll screens, payslip PDF layout beyond the console's PDF/export links (record download contract only), fixing code in this pass, changing legacy November data.

## 3. Fixture and cleanup plan (requires owner agreement before first write)

Read-only probes and validation-only refusals need no fixtures. Mutating probes will use the prefix `QA PAYROLL —` and are grouped by reversibility:

1. **Validation refusals (no mutation):** whitespace/overlong names, duplicate component name, second basic, null/clear refusals, invalid calendar dates/percentages/amounts, bad month shapes, malformed JSON, unauthorized roles, locked-month writes, cross-tenant ids, missing confirm checks, invalid off-cycle lines, etc.
2. **Reversible through API only:** deduction head create → update → deactivate/resume → delete?confirm=true; extra payment create → edit → cancel (row remains cancelled); divisor save → restore fixed-26; structure save same effective date → restore original lines; PF/ESI exclusion toggle → restore; employment field save → restore.
3. **Not fully reversible through API:** salary component create/deactivate (no delete); PF/ESI dated config rows (no delete); repeat-group extras (cancelled rows remain); audit log entries from any write; notification rows if a run triggers.
4. **Preferred cleanup model (to confirm):** if owner authorizes direct SQL fixture/cleanup writes like Holidays QA, limit them to `QA PAYROLL —` fixtures and exact baseline restoration (components, structures, config rows, off-cycle lines, recovery lines, overrides, audit rows created by this QA pass, notifications created by this pass), with every SQL mutation logged in `evidence/execution-log.md`, no trigger/constraint bypass, locked November untouched. Otherwise restrict live mutations to API-reversible probes and record residual audit/fixture noise explicitly for owner acceptance.
5. **December-only writes:** fixtures target the unlocked salary month `2026-12`; never run/lock/alter November 2026 or create runs unless explicitly scoped (December cannot run until 1 January, so run/lock happy paths are read-only/refusal probes; mocked/localhost tests cover happy paths if needed).

## 4. Execution phases

1. Finish source/contract mapping (FE panels, loaders/actions, BE controllers/services/DTOs, existing tests) and capture read-only analytics (all endpoints, role matrix, invalid params, UI deep links/states at 1280/360/320/768).
2. Confirm fixture/cleanup boundary with owner; create evidence baseline (`evidence/baseline.md`).
3. Execute UI+API+DB case matrix with single live writer; record PASS/FAIL/BLOCKED with request/response/DB evidence in `evidence/execution-log.md`.
4. Cleanup all QA fixtures; capture final API/DB baseline comparison.
5. Responsive/a11y/keyboard/forced-colors/reduced-motion/touch/print/axe/Lighthouse pass.
6. Independent read-only John (PM) and Sally (UX) evidence-only reviews; triage findings; write `REPORT.md`.

## 5. Case matrix (families)

- **ROUTE-01..16:** bare route/tab links/query preservation, `statutory` alias, invalid tab, unknown query params, `?month=` invalid/future/past on revisions/runs/extras, `?employee=` valid/stale/untracked, breadcrumb, owner badge, non-owner owner-only notices, viewer/employee denial (`?denied=`), 401 redirect, session mid-view, failed loader + retry focus, skeleton pending tab state.
- **COMP-01..15:** list/table/count footer, add dialog validation/name limits/duplicate/second basic/busy/error/success, edit rename/basic toggle/deactivate guard/active toggle/clear refusal/audit, empty state, failure slice, keyboard/focus/ARIA, mobile target sizes.
- **STRUCT-01..18:** divisor card choices/save/disabled unchanged/audit/error/effective label, picker search/empty/preselect/stale/unpick, revision strip current/scheduled/past order/gross, lines add/remove/amount/formula/per-component uniqueness/percent of basic/gross, live preview debounce/abort/failure-non-blocking, save validation/409/422/error/success, unsaved-changes guard on reload/nav/picker with hold-and-proceed, employment dialog fields/validation/save/clear/PAN/IFSC/bank/DOB/exit date.
- **REV-01..10:** default month uses salary month, month nav, invalid `?month=`, summary band counts/net change/unknown, rows link to structure, empty state, past/future, loading/failure.
- **DED-01..26:** section switch URL?, PF rules edit/save/cancel/error, PF exclusions roster/filters/search/missing-details tags/save/toast/locked months, ESI defaults/rules form validation/effective dating/rounding/wage base/ceiling/rates/save/error, ESI exclusions roster/locked rows, custom heads add flat/percent basis/invalid amount/date/duplicate name same date/update/deactivate confirm/resume/delete confirm/audit/empty/failure, override card state locked/overrideAllowed, override dialog lookup/save/clear/PF/ESI/TDS/acknowledgment/validation/error/review list.
- **RUN-01..30:** month card (status pill, divisor change + link/Change action, blocked reason, reminder phases, overdue, loose ends counts), run trigger/refusal/not-ended/locked/earlier-month/divisor, in-flight progress/reload/reclaim/no polling leak, run findings/skips/warnings/totals/overrides/extras/recovery, approval card non-owner vs owner/canApprove/refusal/idempotence, lock button non-owner copy/owner canLock/blocked reasons/confirm/receipt/remount, history table latest/locked/folded/View past month read-only, ESI export card states/disabled reason/download error/success, salary Excel download states/error/success, staged extras notice/link, failed slice, retry, 404/500.
- **EXTRA-01..24:** empty/locked/other month states/add disabled reasons, month nav and `?month=`, `?employee=` filter/chip/clear/not-found, add dialog employee picker/recovery vs pay/tag/reason/amount/over-salary warning/PF tick only for recovery from earlier month/acknowledgment/repeat 2–12/idempotency key/validation/errors/success, edit staged line/re-target/repeat, cancel single/group confirm/audit, applied line fixed/fix-link, status chips/links back, totals, table mobile overflow, failure slice.
- **AUDIT-01..10:** grouped dates/event counts/action labels all known+legacy actions/details formatting/actor names/member names/missing member/expansion/collapsed default, empty/failure, long text/mobile, focus/ARIA.
- **BE/API-01..40:** endpoint contracts, role matrix (owner/non-owner admin/viewer/employee/no token/platform admin), tenant isolation/cross-tenant ids, month format/unknown `current`, validation boundaries/extra fields/mass assignment/NUL/SQLi, idempotency headers for extras, unique constraints (components/head/off-cycle), lock/approval state machine refusals, override rules/locked clear, extras recovery/PF/repeat/net floor/locked, structure save effective dating/formula/preview parity/cross-tenant components, PF/ESI effective dating/defaults, audit rows, RLS/grants, concurrency races (double submit/lock/run/extras), no partial writes/rollback, error envelopes/no leaks.
- **XCUT-01..14:** terminology/copy/pluralisation, date/time/IST/currency formatting, keyboard/focus/ARIA/live regions, forced-colors, reduced-motion, 320/360/390/768/1280 + 200% text spacing, coarse pointer 44px targets, print, XSS/HTML injection in names/labels, console/network errors, Lighthouse/accessibility, no SMS/email/notification side effects without a run, deep links/back/refresh state.

## 6. Exit criteria

- Every matrix family attempted or explicitly BLOCKED with reason.
- Every finding has severity, layer, file:line (where known), repro, expected/actual, evidence.
- All temporary fixtures cleaned or residual noise listed with owner decision.
- Final baseline comparison and independent reviews recorded in `REPORT.md`.
