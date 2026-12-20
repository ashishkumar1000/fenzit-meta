# P0 — Pre-write immutable snapshot (2026-12-20T07:00:33Z / 12:30 IST)

Captured read-only via Supabase MCP + live API before any QA live write (only dev OTP logins had occurred for identity availability). Raw API responses: `evidence/p0-api.json`. Template file saved temp `/private/.../holiday-qa/baseline-template.xlsx` (10,469 bytes, sha256 `1bbf4119488ab6ccfe68142167013f347a5bd7eb34370a41101c1d954cf0936e`).

## DB baseline (exact)
- `attendance_today(TestOwnerWorks)` = **2026-12-20**; now 2026-12-20 07:00:33 UTC.
- `attendance_offices` (1): `a2021b0d-b3ce-4098-bd90-443547f75c6e` `TestOffice`, lat `12.9768067114754`, lng `77.7383926324546`, radius `100`, archived_at null, formatted_address `Mana Placido Apartments, Pattandur Agrahara, Whitefield, Bengaluru, Karnataka 560066, India`, created 2026-10-20 19:17:26.955588+00, updated 2026-11-10 06:26:24.653783+00.
- `attendance_office_rules` (1): `496ddf5d-8416-4772-aea5-855dc5eb5423` office TestOffice, valid `[2026-10-21,)`, 09:30–18:30, late_cutoff 15, full_day_hours 8.00, half_day_hours 4.00, created/updated 2026-10-20 19:17:26.955588+00.
- `attendance_enrolments` (2): TestTech `1ff82783-…` `c1094f24-eea8-4af3-98ef-5045f9b1b99f` valid `[2026-10-21,)` enabled 2026-10-20 19:19:29.47065+00; Test Employee `8ae90f76-…` `fd73b194-6b8d-4005-bb98-018c95c5c6dc` valid `[2026-10-21,)` enabled 2026-12-04 14:09:05.965452+00.
- `attendance_office_assignments` (2): TestTech `427dd250-c4ce-4e2f-b8f4-e3d4620cc49b` office TestOffice valid `[2026-10-21,)` created/updated `2026-10-20 19:19:29.47065+00`; Test Employee `2873b470-37e2-4a90-9dd4-b393123f4abc` office TestOffice valid `[2026-10-21,)` created/updated `2026-12-04 14:09:05.965452+00`.
- `holidays` (0), `holiday_offices` (0).
- `notifications` total **158**; holiday events baseline (4):
  - `511ee37a-a317-4f19-b2ce-b4b7b985b8ac` TestTech added 2026-12-31 QA Holiday — year-end verification entity `f1ee92b3-1fb4-4f6e-9ae3-e4c59b10e85f` dedupe `…:attendance.holiday_added:1ff82783…:f1ee92b3…:2026-12-31` pushed 2026-12-20 06:21:20.157172+00 created 06:21:18.345068+00.
  - `11ff8953-9b49-412d-878d-602a891d128c` Test Employee added same holiday/date pushed 06:21:20.157172+00 created 06:21:18.345068+00.
  - `bcfc7cac-dc99-4354-b882-1ea4468fc2cd` TestTech removed same holiday/date pushed 06:21:35.450936+00 created 06:21:31.861147+00.
  - `d572aa8f-46fc-4b49-9ec0-50e4b2b98feb` Test Employee removed same pushed 06:21:35.450936+00 created 06:21:31.861147+00.
  - Other notification event counts: reminder_checkin 48, reminder_checkout 1, reminder_not_checked_in 49, leave.applied 15, leave.applied_on_behalf 6, leave.approved 2, leave.employee_cancelled 22, leave.owner_revoked 8, leave.pending_reminder 1, leave.rejected 2.
- `leave_requests` **21**; `leave_request_days` **28**; approved leave days only: `550ff044-371b-4c22-ac84-7fa4f537f06c` Test Employee 2026-12-19 approved, `6d0b32d9-22fa-48a1-bc21-71c477dbbf56` Test Employee 2026-12-20 approved (request `36f9ea6b-51eb-4d33-a762-09662a97ded0`, request_id `f635d745-92cc-4dee-91fa-66072c31443a`). All other days revoked/rejected/cancelled.
- `audit_log` total **1247**, holiday actions **0**, max created_at 2026-12-20 04:12:19.810766+00. (Note: BE analyst packet's 109 was stale vs live 1247; live P0 value is oracle.)
- `invite_sms_audit` **150**; no email/push transport tables present besides invite_sms tables; `device_tokens` count for tenant users **0**.
- `attendance_settings`: enabled true, setup_completed_at 2026-10-20 19:25:36.665136+00.
- Legacy holiday RPCs in pg_proc: **0 rows**.
- RLS: holidays + holiday_offices relrowsecurity true, policies 0.
- Active identities available via dev OTP verified for owner/admin/testtech/employee/viewer/empactive/platform1/platform2 (secrets kept in temp `tokens.json`, fingerprints recorded in execution log; not committed).
- API baseline: list `[]`; overview 2026/2027 offices TestOffice staff 2 unassigned 0 weeklyOffDefaults `[{days:[1,7],valid:"[2026-10-21,)"}]`; impact 2026-10-20 tracked 0 approvedLeaves 0; impact 2026-12-19 tracked 2 affected Test Employee approved 1; impact 2026-12-20 same; impact 2026-12-25 tracked 2 affected [] approved 0. Template 10,469 bytes sha256 `1bbf4119…f0936e`.
