# Admin Payroll — baseline snapshot (2026-12-20, before Payroll writes)

Environment: live `https://console.fenzit.com` + `https://api.fenzit.com/api/v1`, Supabase project `pnlvreaijzslfymlnoti`, tenant `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`). Read-only SQL via Supabase MCP. UI baseline via Playwright system Chrome at 1280×900 and 360×800 after dev-channel OTP login as Test Admin (`9999900020`). TestOwner (`9999900010`) token available for owner-only lock/approval probes.

## Database baseline

| Table | Rows | Key facts |
|---|---|---|
| `payroll_settings` | 1 | `divisor_convention=fixed-26`, `first_salary_month=2026-11`, updated 2026-12-04 |
| `salary_components` | 1 | `Basic` (`f6f89207-f3a9-453a-8635-50129519c162`), `is_basic=true`, `active=true` |
| `salary_structures` | 2 | `94ad8109-…` TestTech membership `f670c830-…` Basic 8000.00 from 2026-11-01; `fb3e7bfd-…` Test Employee membership `218bb2d3-…` Basic 9000.00 from 2026-11-01 |
| `payroll_deduction_heads` | 0 | — |
| `payroll_pf_config` | 1 | `effective_from=2026-12-16`, `covered=true` |
| `payroll_pf_exclusions` | 0 | — |
| `payroll_esi_config` | 0 | — |
| `payroll_esi_exclusions` | 0 | — |
| `payroll_runs` | 4 | all `2026-11`, `completed`; latest `d3f5fdcd-9011-4748-8428-64841b1a8dba` approved by TestOwner 2026-12-11; summary 2 payslips, net/gross 14384.61, Test Admin skipped `not_configured` |
| `payroll_payslips` | 2 | `9933e664-…` TestTech `PS-2026-11-0007` net 6769.23; `fae458f8-…` Test Employee `PS-2026-11-0008` net 7615.38 |
| `payroll_month_locks` | 1 | `2026-11` locked by TestOwner at 2026-12-11T03:42:09Z |
| `payroll_run_overrides` | 0 | — |
| `payroll_recovery_lines` | 0 | — |
| `payroll_off_cycle_lines` | 0 | — |
| `payroll_slip_sequences` | 1 | — |

Memberships (tenant): TestOwner `2db9f2b4-…` owner (EMP-001, phone 9999900010); Test Admin `f9bcc7a1-…` company_admin non-owner (EMP-003, phone 9999900020); TestTech `1ff82783-…` employee (EMP-002); Test Employee `8ae90f76-…` employee (EMP-004); QA EMP Active `6d420a9c-…` employee (EMP-013); QA EMP Viewer `c6b7e886-…` viewer (EMP-012); invited/removed legacy rows.

## API baseline (Test Admin token)

Captured in `evidence/p0-api-baseline.json`:

- `GET /payroll/components` 200 one Basic; `GET /payroll/settings` 200 fixed-26 firstSalaryMonth 2026-11.
- `GET /payroll/months/current` 200: month/runnableMonth `2026-12`, `canRun:false`, reason `You can run December from 1 January`, `reminderPhase:null`, pendingLeaveRequests 0, missingCheckouts 0, `divisorConvention:"fixed-26"`, `lastRunDivisor:null`, `approval:{state:"none",canApprove:false}`, `canLock:false`, `lockBlockedReason:"Only TestOwner can lock salary"`, `stagedExtras:{count:0,notInLastRun:0}`, `ownerName:"TestOwner"`, `locked:false`, `firstPayrollMonth:"2026-11"`, cutoffDay/payDate/effectiveFrom null.
- `GET /payroll/months/2026-11` 200: locked true, `runBlockedReason:"November 2026 is locked — its payslips are final and cannot be re-run"`, `lastRunDivisor:"fixed-26"`, `approval.state:"approved"`.
- `GET /payroll/months/2026-11/lock` 200 receipt (`statement`, `permanence`, `remedy`, `stagedOffCycleLines:[]`); `GET /payroll/months/2026-12/lock` 404 `December 2026 is not locked`.
- `GET /payroll/runs` 200 4 runs; `GET /payroll/audit` 200 entries incl. legacy Nov testing events.
- `GET /payroll/deduction-heads` 200 `[]`; `pf-config` 200 one covered row; `pf-exclusions` 200 empty with 5 `missingBothMembershipIds`; `esi-config` 200 rows `[]` with defaults employeeRate 0.7500 / employerRate 3.2500 / ceiling 21000.00 / dailyWageExemption 176.00 / wageBase basic / rounding up; `esi-exclusions` 200 empty + 5 missing ESI numbers; `tds-config` 200 FY 2026-27 new regime.
- `GET /payroll/run-overrides?month=2026-12` 200 empty; `GET /payroll/off-cycle-lines?month=2026-12` 200 `[]`.
- `GET /payroll/salary-revisions?month=2026-12` 200 empty; `?month=2026-11` 200 rows Test Employee 9000.00 and TestTech 8000.00 from 2026-11-01.
- `GET /members/…/salary-structures`: TestTech 8000.00, Test Employee 9000.00, Test Admin `[]`.

## UI baseline

Captured in `evidence/p0-ui-baseline.json`, screenshots `evidence/ui/p0-baseline/*.png` (1280 and 360, all seven tabs). All tabs load with 0 console errors, 0 horizontal overflow at 1280 and 360.

- Components: `Salary components`, `Add Salary Component`, Basic row active with Edit, footer `1 component · 1 active · Basic: 1`.
- Structure: `How a day's pay is worked out` (26 days selected, Save disabled unchanged), `Salary structure` picker empty state.
- Revisions: December 2026, empty-state copy, prev/next month.
- Deductions: section picker Government/Your Own, PF Deducting, ESI Not deducting, `Modify deductions`.
- Runs: December 2026, `Daily salary calculation: 26 days · Change`, `You can run December from 1 January`, ESI monthly return disabled with `Calculate salary for this month first.`, History table with November 2026 Latest+Locked, `Show 3 earlier runs`, View.
- Extra Payments: December 2026, empty state, Add extra payment.
- History: dated groups 16 Dec (1), 11 Dec (5), 4 Dec (48), 25 Nov (2).

## Source state

Child repos clean on main: `fenzit-web 15cddfd`, `fenzit-be 9fe3a75`. No source changes in this QA pass.
