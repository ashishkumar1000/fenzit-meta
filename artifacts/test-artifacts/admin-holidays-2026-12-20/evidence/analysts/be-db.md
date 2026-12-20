# BE/API/DB analyst packet — Holidays (read-only handoff)

Analyst session `ses_d6dd4d694ffe1CIvVCf1EtgMy4`; source reads + SELECT-only SQL; no writes. Tenant `TestOwnerWorks` `90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`.

## Endpoint map (`/api/v1/attendance/holidays`)
| Endpoint | Permission | Contract |
|---|---|---|
| `GET /` | attendance.read | 200 asc `[{id,date,name,description,scope,officeIds}]`; unknown tenant 404 |
| `GET /overview?year=` | attendance.read | 200 `{year,holidays:[…employeesOff],offices:[{officeId,name,staffCount}],unassignedCount,weeklyOffDefaults}`; holidays year asc; offices/unassigned anchored today; employeesOff anchored each holiday date; weekly-off window Dec20 prev year–Jan12 next; year 0000→400 |
| `GET /impact?date=` | attendance.read | 200 `{date,affectedEmployees,holiday|null,approvedLeaveCount,trackedCount,perOffice,unassignedCount}`; plain date 200 holiday null |
| `POST /` | attendance.manage | 201; tx holiday+joins+future fan-out; 23505→409 `ATTENDANCE_HOLIDAY_TAKEN`; 23503→400 |
| `GET /bulk-template` | attendance.manage | 200 xlsx MIME/filename `fenzit-holidays-template.xlsx`; sheets Holidays+Reference; headers Date/Holiday Name/Description (optional)/Offices (optional); F1 `Generated on <tenantToday>`; prefilled existing rows |
| `POST /bulk` | attendance.manage | 200 raw xlsx, all-or-nothing: create new dates, update existing in place, skip unchanged; silent (no notifications); 422 `ATTENDANCE_HOLIDAY_BULK_INVALID {errors:[{row,date,name,message}]}`; empty/non-Buffer 400; 10MB body limit |
| `PATCH /:id` | attendance.manage | 200 partial fields incl date; omitted keep; description null clears; malformed id 400; unknown/foreign 404 `ATTENDANCE_HOLIDAY_NOT_FOUND`; collision 409; date/scope/office changes on future dates emit removed/added; name/desc-only silent |
| `DELETE /:id` | attendance.manage | 204 hard delete + join cascade; future emits removed; past/today silent; unknown 404; malformed 400 |

No BE calendar endpoint (FE bucketing over overview/list). Legacy holiday RPCs dropped (0 in pg_proc). No idempotency interceptor (retry POST 409/DELETE 404 documented AD-6).

## Auth/roles (AUTH-01..18)
- `attendance.read`/`manage`: platform_admin + company_admin; `attendance.read` only: viewer; employee none. Guard order JWT 401 → Permissions 403 → SubscriptionExpiry 402 (owner/company_admin writes only; GET bypass) → ValidationPipe 422 → controller checks. Response error envelope `{statusCode,error_code,message,…}`. Unknown body/query keys stripped.
- Platform admin requires `X-Company-Id`; missing 403, malformed/nonexistent 404. Company member sending header ignored.
- Cases: 01 no auth 401; 02 bad bearer/scheme 401; 03 expired/non-access token 401 (source/unit); 04 disabled/no active membership 401/403; 05 owner allowed; 06 non-owner company_admin same permission but subscription gated writes; 07 viewer GET 200/template+mutations 403; 08 employee 403; 09 platform admin header ±; 10 requireTenant/unknown tenant source; 11 expired subscription write 402; 12 cross-tenant holiday id 404 (foreign probe `cf207fec-0a04-4119-a97d-36735805b490` tenant `3dbc2e93-…`); 13 foreign office id 400 `"Unknown office in officeIds"` rollback; 14 same date other tenant allowed; 15 malformed id/order; 16 mass assignment stripped; 17 parameterized SQL/SQLi; 18 manager not extra role.

## CRUD/validation (CRUD-01..14, VAL-01..14)
- Name max 80, description max 280 (API only; DB columns no CHECK). Date strict round-trip YYYY-MM-DD; years <0100 rejected by JS Date.UTC quirk (`0100-01-01` accepted). Transform trims strings/array elements.
- CRUD probes: baseline list []; minimal past/today create 201 `{description:null,scope:'all',officeIds:[]}` and 0 notifications; scope offices TestOffice joins; trim/padded UUID; list mapping/sort/tenant isolation; PATCH omitted fields/name-desc only silent/description:null clears/scope offices→all clears joins/full update frees old date; date collision 409 unchanged; PATCH same date 200; unknown 404; DELETE past/today 204 empty body cascade retry 404; duplicate POST 409 no dup joins/notify.
- VAL probes: bad dates `2026-02-30`, `2026-13-01`, `2026-1-1`, `02/10/2026`, empty/missing → 422; leap 2028-02-29 accepted; past/future both allowed (year range limits visibility); name missing/empty/whitespace/null → 422; 80 pass/81 422; PATCH name null keeps existing (oddity); desc 280 pass/281 422; whitespace-only desc becomes `""` (inconsistency vs null); **NUL/control char risk: NUL accepted by DTO → PG 22021 mapped 500**; scope enum/missing invalid 422; scope offices missing/empty officeIds 422; 201 officeIds 422; duplicate officeIds pass validator deduped DB but **echoed duplicates in response**; **POST scope=all + officeIds accepted and silently discarded (201 officeIds []) while PATCH equivalent 400**; PATCH offices officeIds with scope all → 400; unknown fields stripped; impact query validation; overview missing/malformed 422, year 0000 400, **year 0001 likely 500 from window `0-12-20`**, 9999 check; error envelope no leaks; GET list officeIds order not guaranteed (`array_agg` no ORDER BY).

## Overview/impact/seams (OVR, IMP, SEAM-01..07)
- OVR baseline recorded; year filter/asc/employeesOff anchored date (0 before enrolment 2026-10-21; 2 on/after for covered office); overview offices/unassigned anchored today; weekly-off overlap window; temp fixture needed for multi-office/zero-staff/archived; readTrackedCount/readUnassignedCount do not filter archived offices (risk).
- IMP baseline: 2026-12-20 holiday null, affected Test Employee only (approved leave 12-19..12-20?), tracked 2, perOffice TestOffice 2 closed false; 12-25 approvedLeave 0; scope all vs offices closed flags; dates 2026-10-20 tracked 0, 10-21/12-20 tracked 2; tenant isolation foreign 2026-11-08; name/avatar fallback order.
- SEAM: day-statuses/me show holiday status only for covering-assignment office in scope; grid/monthly/tech me/summary use scope; leave preview/span facts holiday only when covering office covered (avoid creating leave); existing approved leave untouched by holiday writes (no auto-cancel/reprice); payroll/reports read grid (do not mutate locked/approved payroll months); PL/pgSQL reminder suppression any tenant holiday remains known caveat.

## Bulk matrix (BULK-01..18)
Template download headers/Reference active offices/prefilled rows; excludes archived/foreign; clean mixed-scope create past dates silent 200 `{created,updated,skipped,holidays,updates}`; unchanged row skipped; changed updates in place join rewrite/case-only name keeps casing; mixed counts; one bad row 422 all aborted exact sheet rows; shape errors collected; header only A1 case-insensitive `date`, positional columns; date formats ISO/D/M/YYYY/D-M-YY/real Date/Excel serial 18264–73050; duplicate dates same sheet error; offices blank/all/comma/semicolon/case-insensitive/unknown echo/mixed error/archived unknown; 500 row cap (501 error); malformed/non-xlsx 422 row0; body/content-type 400/415/413; formula/hyperlink/richText cached result handling; sheet name fallback Holidays else first; future bulk-created row later DELETE fires removed notification.

## Notifications (NOTIF-01..10)
- Fan-out recipients = enrolled ∧ assignment covers holiday date ∧ office not archived; future dates only (`date > tenantToday`); settings enabled+setup completed; scope offices fail-closed/filters office; dedupe key `<tenant>:<event>:<userId>:<holidayId>:<holidayDate>` (`notifications_dedupe_key_uniq` partial unique); moved date re-notifies new date, returning suppressed.
- NOTIF-01 future create all fanout fields payload `{holidayName,holidayDate}`, entity attendance/id, job null; 02 today/past silent; 03 settings gate; 04 offices fail-closed; 05 dedupe; 06 future PATCH date move removed(old)+added(new) same entity id; 07 applicability-only added only, name/desc silent; 08 future DELETE removed; 09 push copy titles/body; 10 registry docs omit date suffix drift.

## DB evidence (DB-01..07)
- Schema/constraints confirmed: holidays PK/FK cascade/date/name/description/scope CHECK/UNIQUE(tenant,date)/updated_at trigger; holiday_offices pk(holiday,office), holiday FK cascade, composite office+tenant FK cascade, tenant FK cascade, index; no triggers. RLS enabled 0 policies on all holiday/attendance tables; holiday_offices grants service_role only; holidays legacy anon/authenticated grants denied by RLS; notifications own-row policy + dedupe partial unique.
- Per op: tx inserts/updates/deletes only holidays/holiday_offices/notifications; failed PATCH rolls back byte-identical; legacy RPCs absent (PostgREST PGRST202); audit gap: service comment claims audit trail but no `writeAuditRpc`; audit_log baseline 109 rows 0 holiday actions; schema hardening gap: holiday_offices lacks composite `(holiday_id,tenant_id)` FK (service-role direct write could mismatch tenant; API explicit tenant params safe).

## Live DB baseline (2026-12-20)
- Tenant timezone Asia/Kolkata validity_until 2027-05-30; attendance_today 2026-12-20.
- Active memberships: owner 2db9f2b4…, admin f9bcc7a1…, employees TestTech 1ff82783…, Test Employee 8ae90f76…, QA EMP Active 6d420a9c…, viewer QA EMP Viewer c6b7e886…; invited/removed others.
- holidays 0; active office TestOffice a2021b0d… (no archived in tenant); settings enabled/setup completed; 2 enrolments+2 assignments valid [2026-10-21,) both TestOffice; today staff 2 unassigned 0; tracked 2 on/after 10-21 else 0; weekly-off [2026-10-21,) days [1,7] Mon/Sun; office rule 09:30–18:30 15m grace 8h/4h.
- Leave days 28 total; only 2 approved for Test Employee 2026-12-19 and 2026-12-20 (request 36f9ea6b…); 12-25 & 2027-01-01 revoked; no future approved leave.
- Notifications 4 holiday baseline rows (2 added+2 removed) for deleted holiday f1ee92b3… 2026-12-31 to both tracked users; leave baseline recorded; device tokens 0; audit 109/0 holiday; 0 legacy RPCs.
- Foreign probes (never mutate): holiday cf207fec… tenant 3dbc2e93…; foreign office 62b9e7c4…; foreign archived branch 5f170426… tenant 4978055c….

## Fixture/cleanup plan
- All routine CRUD/validation fixtures use past or today dates (2026-12-20 or earlier) so create/PATCH/DELETE emit zero notifications; delete all created holiday rows, verify holidays 0/holiday_offices 0/notifications baseline 4.
- Dedicated future notification test (e.g. 2027-03-15) accepts expected added/removed notification rows; cleanup via live delete of that holiday (produces removed row) + documented DB cleanup of QA notification rows if owner allows; baseline notification count restored.
- Authorized temp DB fixtures (cleanup in `finally`): second active office for multi-office/archived/unassigned; our chosen split: create `QA HOLIDAY OFFICE` + rule; update Test Employee assignment `[2026-10-21,2026-12-20)` + new `[2026-12-20,)` QA office; restore in teardown. Optional archived office fixture for archived-office probes. Capture before/after counts.
- No temp memberships/users needed if split works; never mutate foreign tenant rows; avoid 501-row/zip-bomb unless local/source-only.

## Adversarial/concurrency targets (ADV-01..15)
01 NUL byte → 422 expected, likely 500; 02 POST scope all+officeIds asymmetry; 03 duplicate officeIds echoed; 04 archived office id accepted/counted (service office validation has no archived check; tracked counts no office join); 05 overview year 0001/9999 500 risk; 06 bulk zip inflation guard missing (holiday bulk only 10MB compressed cap); 07 archived-office-scoped holiday template filters office name → re-upload flips scope all; 08 concurrent PATCH lost update (no row lock); 09 concurrent POST/bulk same date one wins/one 409 rollback; 10 retry POST 409/DELETE 404; 11 rollback on foreign office update leaves row unchanged; 12 audit trail absence; 13 dedupe-key registry doc drift; 14 guard/validation order; 15 existing test gaps.

## Open questions for owner/PM
1. POST `scope:'all'` with officeIds: reject or ignore?
2. Archived office ID policy + archived assignments in tracked/unassigned counts.
3. Must holiday mutations write audit_log?
4. NUL/control validation + whitespace description empty-string vs null semantics.
5. Dedupe-key registry doc suffix fix.
6. Wire zip guard into holiday bulk.
7. Archived-office template re-upload policy.
8. Year range guard for overview.
