# Post-QA baseline delta (TestOwnerWorks, 2026-12-20)

Domain tables restored to P0 baseline:

| Surface | Baseline | After QA + cleanup | Delta |
|---|---|---|---|
| `payroll_settings` | fixed-26, first 2026-11, updated_at 2026-12-04T14:23:55.102586+00, updated_by 2db9f2b4… | identical (restored via SQL) | none |
| `salary_components` | 1 Basic active basic | 1 Basic active basic, updated_at restored 2026-11-25T06:49:39.447651+00 | none after timestamp restore |
| `salary_structures` | 2 rows (2026-11-01 TestTech 8000, Test Employee 9000) | identical 2 rows | none |
| `payroll_deduction_heads` | 0 | 0 | none |
| `payroll_pf_config` | 1 row effective 2026-12-16 covered true | identical | none |
| `payroll_esi_config` | 0 | 0 | none |
| `payroll_pf_exclusions` | 0 | 0 | none |
| `payroll_esi_exclusions` | 0 | 0 | none |
| `payroll_off_cycle_lines` | 0 | 0 | none |
| `payroll_run_overrides` | 0 | 0 | none |
| `payroll_recovery_lines` | 0 | 0 | none |
| `payroll_runs` | 4 | 4 | none |
| `payroll_payslips` | 2 | 2 | none |
| `payroll_month_locks` | 1 (2026-11) | 1 (2026-11 untouched) | none |
| `notifications` | 158 | 158 | none |
| `audit_log` | 109 | 159 | +50 append-only QA rows (trigger forbids delete) |
| TestTech membership | statutory/bank fields null | fields restored null | `updated_at` advanced to cleanup time (2026-12-20T16:33:36.819266+00) |

Residual audit actions added (append-only, itemised):
- component_created 1, component_updated 5, head_saved 3, head_updated 2, head_deactivated 1, head_resumed 1, head_deleted 3, divisor_saved 2, structure_saved 5, member.employment_update 2, pf_config_saved 2, pf_exclusion_set 2, esi_config_saved 1, esi_exclusion_set 2, run_override_set 4, run_override_cleared 4, offcycle_staged 4, offcycle_updated 1, offcycle_repeat_staged 1, offcycle_repeat_cancelled 1, offcycle_cancelled 5.
