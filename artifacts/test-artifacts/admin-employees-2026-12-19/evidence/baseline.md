# Employees QA — Baseline Evidence (captured before execution)

- Timestamp: 2026-12-19 (IST)
- Console live URL: https://console.fenzit.com/admin/company/employees
- API: https://api.fenzit.com/api/v1
- Session in built-in browser: `Test Admin` (`EMP-003`, role company_admin, is_owner=false), console role `owner`.
- Tenant: `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`).
- DB project: `pnlvreaijzslfymlnoti`.

## Memberships (baseline)

| Code | Name | User ID | Role | Status | is_owner | Phone |
|---|---|---|---|---|---|---|
| EMP-001 | TestOwner | 2db9f2b4-2ced-46c7-8fe7-b0ad5df031b1 | company_admin | active | true | +91 9999900010 |
| EMP-002 | TestTech | 1ff82783-a5ab-4ef3-87e2-2e79f013ccd5 | employee | active | false | +91 9999900011 |
| EMP-003 | Test Admin | f9bcc7a1-d976-49f5-bc20-99b3c74159e1 | company_admin | active | false | +91 9999900020 |
| EMP-004 | Test Employee | 8ae90f76-0298-4611-8d1d-ca744701ad5e | employee | active | false | +91 9999900021 |
| EMP-005 | invite live-verify probe | fe79676f-6152-4348-b31b-d6c43e12893d | employee | invited | false | +91 9399990214 |

- `employee_sequences.last_seq = 9`.
- Removed memberships = 0; invited = 1; active = 4; deactivated = 0; total = 5.

## Related tenant data (baseline)

- `employee_import_batches` = 0; `employee_import_rows` = 0; `audit_log` = 80; `invite_sms_audit` = 1 (`sent`, 2026-11-25, masked 9399990214); `invite_sms_counter` = 0.
- `company_app_modules`: `create_jobs` enabled=false; `membership_app_modules` = 0 rows.
- `salary_structures`: 2 rows (TestTech EMP-002, Test Employee EMP-004).
- `payroll_payslips`: 2 rows — TestTech 2026-11 PS-2026-11-0007; Test Employee 2026-11 PS-2026-11-0008.
- `payroll_off_cycle_lines`: 0; `leave_requests`: 0; `jobs`: 0; `attendance_enrolments`: 2 (EMP-002, EMP-004 valid from 2026-10-21).

## Baseline schema sanity (read-only SQL)

- `memberships`: unique `(tenant_id, employee_code)`, `(user_id, tenant_id)`; role check company_admin/employee/viewer; status check invited/active/deactivated/removed; owner must be active company_admin; manager not self; employment shape checks (PAN, UAN 12 digits, IFSC, bank 9–18, exit>=join).
- `employee_import_batches`: status check running/done/interrupted/undone; unique `(tenant_id, idempotency_key)`; counts check; undone check.
- `employee_import_rows`: batch+row unique; statuses pending/created/failed/skipped; sms statuses checks; FKs to batch and membership with tenant.
- `audit_log`: FKs RESTRICT; action length check.
- RLS enabled/deny by default for frontend on memberships/import/invite tables (only users/audit_log policies present in inspected scope; BE uses service role per project rules).

## Notes / constraints

- We will use `X-Client-Channel: dev` with API fixture creation to skip live SMS while OTP_DEV_ECHO is on; UI invite test will avoid real-number SMS.
- No production code changes; no new RPCs/functions; no commits/pushes; SQL verification read-only.
