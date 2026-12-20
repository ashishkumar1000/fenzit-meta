# Admin Holidays — baseline snapshot (2026-12-20, before Holidays writes)

Environment: live `https://console.fenzit.com` + `https://api.fenzit.com/api/v1`, Supabase project `pnlvreaijzslfymlnoti`, tenant `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`). SQL read-only via Supabase MCP. UI baseline via Playwright local Chrome at 1256×905 after dev-channel OTP login as Test Admin (`9999900020`, `f9bcc7a1-d976-49f5-bc20-99b3c74159e1`).

## Database baseline

| Fact | Value |
|---|---|
| `holidays` rows (tenant) | **0** |
| `holiday_offices` rows (tenant) | **0** |
| `attendance_offices` rows | **1** — `TestOffice` (`a2021b0d-b3ce-4098-bd90-443547f75c6e`), active (not archived), **2** employees assigned now |
| `attendance_office_assignments` | `TestTech` (`1ff82783-a5ab-4ef3-87e2-2e79f013ccd5`) and `Test Employee` (`8ae90f76-0298-4611-8d1d-ca744701ad5e`) → `TestOffice`, valid `[2026-10-21,)` |
| `attendance_enrolments` | same 2 employees, valid `[2026-10-21,)`; `enabled_at` 2026-10-20 / 2026-12-04 |
| `attendance_settings` | `enabled=true`, `setup_completed_at=2026-10-20 19:25:36 UTC` |
| Active memberships | TestOwner (owner), Test Admin (company_admin, non-owner), Test Employee (employee), TestTech (employee), QA EMP Active (employee), QA EMP Viewer (viewer); invited/removed legacy rows present |
| Existing holiday notifications | Historical `attendance.holiday_added` ×2 + `attendance.holiday_removed` ×2 from the Leave follow-up temporary holiday (already removed); no live holiday |
| Other notifications baseline | leave.* + attendance.reminder_* rows as recorded in execution log §12.6 |

### Holiday schema facts (read-only catalog)

- `public.holidays`: `id`, `tenant_id`, `holiday_date`, `name`, `description`, `scope`, `created_at`, `updated_at`; unique `(tenant_id, holiday_date)`; check `scope in ('all','offices')`; RLS enabled; no policies.
- `public.holiday_offices`: `(holiday_id, office_id)` PK; FK `holiday_id -> holidays(id) ON DELETE CASCADE`; composite FK `(office_id, tenant_id) -> attendance_offices(id, tenant_id) ON DELETE CASCADE`; index `holiday_offices_office_idx`; RLS enabled; no policies; grants only to `postgres`/`service_role` (anon/authenticated revoked).
- `public.holidays` grants include legacy `anon`/`authenticated` privileges, but RLS is enabled with zero policies, so direct client access remains deny-by-default. Recorded as security-hygiene observation only unless live probe shows exposure.

## UI baseline (empty state)

- `/admin/company/holidays` (`Calendar` tab): heading `Holidays & Time-off`, `Official holidays for all 1 office · TestOffice`, `+ Add Holiday`; year pills 2025 / 2026 Current / 2027; December 2026 Sunday-first grid of 31 day buttons, month nav prev/Today(disabled)/next; legend `● Holiday (offices it covers are closed)`; `TOTAL PAID HOLIDAYS 2026` → `0 official holidays · all 1 office` / `0 Days Off`; `LONG WEEKEND BREAKS` → `0 Long Weekends in 2026` with explainer + tip; `Upcoming in 2026` `0 Holidays` + `See Full List →` + empty copy; `Past Holidays This Year` `0 Passed` + empty copy. No horizontal overflow (`scrollWidth=1256`), console errors none.
- `/admin/company/holidays/schedule` (`Full List`): heading + `Print` / `Export Calendar` / `+ Add Holiday`; stats `TOTAL HOLIDAYS 0`, `INDIAN OFFICES 1 — 2 Employees tracked`, `LONG WEEKEND BREAKS 0 — 3+ day breaks`; filters OFFICE (All Offices / TestOffice) and MONTH (All + Jan–Dec); empty copy `No holidays match these filters. Clear the office or month filter, or add a holiday.`; Branch Office Coverage: `TestOffice 2 staff`. No horizontal overflow, console errors none.
- `/admin/company/holidays/upload` (`Bulk Upload`): `Add Many Holidays at Once` / `Batch Processing`; 3-step guide (Download Excel Sheet, Add or Update Holidays, Review and Save); `Download Excel Sheet` button; `Includes 0 holidays · .XLSX format`. No horizontal overflow, console errors none.

## API baseline (read-only, Test Admin token)

- `GET /attendance/holidays` → `200 []`.
- `GET /attendance/holidays/overview?year=2026` → `200 {holidays:[], offices:[{name:"TestOffice",officeId:"a2021b0d-b3ce-4098-bd90-443547f75c6e",staffCount:2}], unassignedCount:0, weeklyOffDefaults:[{days:[1,7],valid:"[2026-10-21,)"}], year:"2026"}`; same shape for 2027.
- `GET /attendance/holidays/impact?date=2026-12-25` → `200 {affectedEmployees:[], approvedLeaveCount:0, date:"2026-12-25", holiday:null, perOffice:[{closed:false,name:"TestOffice",officeId:"a2021b0d-b3ce-4098-bd90-443547f75c6e",staffCount:2}], trackedCount:2, unassignedCount:0}`.
- `GET /attendance/holidays/bulk-template` → `200`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `attachment; filename="fenzit-holidays-template.xlsx"`, 10,469 bytes; sheets `Holidays` (headers Date / Holiday Name / Description (optional) / Offices (optional) / Generated on 2026-12-20, blank rows) and `Reference` (office name `TestOffice` + row rules).

## Lighthouse baseline (built-in browser, 1256×905)

- Calendar / Full List / Bulk Upload: accessibility **1.0**, best-practices **1.0**, SEO **1.0**; zero failures. (No holidays populated yet — re-run populated states later.)

## Existing automated tests baseline (no code changes)

- Frontend holiday-related tests: **127 pass, 0 fail across 18 files** (`bun run test` on `*Holiday*` / `holiday*` tests).
- Backend holiday specs: **111 pass, 0 fail across 6 suites** (`holidays.service`, `holidays.controller`, `holidays-bulk`, `holidays-bulk.limits`, `holidays.service.office-cells`, `holiday.dto.validation`).

## Safety / source state

- No source changes planned in this QA pass; child repos `fenzit-web` (`31d62fe`) and `fenzit-be` (`c8fea8d`) untouched and clean.
