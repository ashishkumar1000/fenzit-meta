# Admin Console — Employees Section: Exhaustive Test Plan

**Date:** 2026-12-19 (IST)
**Section under test:** Console → **Employees** (single section, one pass)
**Environment:** Live console `https://console.fenzit.com`, live API `https://api.fenzit.com/api/v1`
**Database:** Supabase `pnlvreaijzslfymlnoti` (Fenzit-Be) — read-only verification; writes only through UI/API
**Tenant:** `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`) unless a second tenant is required for isolation tests
**Execution mode:** QA Lead orchestrator (single live writer) + parallel read-only analysts + independent evidence-only reviewers (John, Sally)
**Status:** Drafted before execution; consolidated with UI/BE/DB inventories and risk matrix from parallel specialist agents.

---

## 1. Section boundary — what "Employees" includes

In scope (all routes reached from / under the Employees nav item):

| Surface | Routes / resources |
| --- | --- |
| All Employees list | `/admin/company/employees` (stats tiles, status chips, search, role/job-setting/sort filters, table, pager, CSV export, Invite Employee dialog, Resend, Job settings quick edit) |
| Bulk Import upload + review | `/admin/company/employees/import` (template download, file upload/parse, review table, edit/remove/undo, validation, error-rows download, confirm dialog, import history) |
| Import batch page | `/admin/company/employees/import/:batchId` (polling progress, result/interrupted/undone/failed/not-found, retry, failed-rows download, undo import) |
| Employee profile | `/admin/company/employees/:userId` — visible tabs: Profile (Master Record, default), Jobs, Attendance, Leave, Salary, App access; query `?tab=` and `?month=` |
| Employment dialog resource | `/admin/company/employees/employment?...` (EmploymentDialog / EmploymentForm: statutory, bank, job, personal sections) |
| Supporting APIs used by these screens | `/members`, `/members/page`, `/members/:userId`, `/members/:userId/{active,role,manager,job-settings,employment}`, `DELETE /members/:userId`, `/auth/invite`, `/auth/invite/:userId/resend-sms`, `/members/import/*`, profile tab reads (app-modules, jobs, attendance punches/enrolments/offices, leave balances/requests, payroll structures/payslips/extras/breakup), `/users/me` |

Out of scope for this pass:
- Other nav sections (Overview, Customers, Jobs, Leave, Attendance, Holidays, Salary, Settings, Help) — touched only as navigation helpers if a deep link leaves Employees.
- Mobile app screens; sign-in OTP UI beyond using login to transition an invited user to active (API-level OTP verify used for fixtures; UI login smoke noted separately if used).
- Code changes, fixes, commits, pushes, deployments — this pass is test + evidence + review only.

**Requirement / oracle sources:** see §3.

---

## 2. Operating model — parallel workforce + independent review

Adapted from current multi-agent QA practice (role separation, evidence-only independent review, no self-grading, sealed receipts):

1. **Lead QA orchestrator (this agent):** owns plan, fixtures, live browser/API execution, read-only SQL verification, evidence capture, consolidation. Single writer against live tenant to avoid race/ordering conflicts.
2. **Parallel read-only specialists (dispatched before execution):**
   - **UI mapper** — enumerates every screen, control, state, copy, URL/query rule, focus/dialog behavior.
   - **BE/DB mapper** — enumerates endpoints, permissions, validation, error codes, transactions, audit, DB constraints/RLS, async import machine.
   - **Test designer (BMAD TEA risk-based)** — equivalence/boundary/state/decision tables, permissions matrix, failure paths, fixture needs.
3. **Executor (same lead, serialized):** runs cases in planned order; every PASS/FAIL cites observed evidence (UI text/URL/screenshot; HTTP status/error_code/response excerpt; SQL rows/constraints). No verdict based only on code reading or assumptions.
4. **Independent reviewers (after execution, fresh context, evidence-only):**
   - **John — BMAD Product Manager lens:** requirement/AC fit, business rules, permissions/product behavior, copy legality, severity/release risk.
   - **Sally — BMAD UX Designer lens:** UI/UX, accessibility (WCAG 2.2 AA), responsive/mobile, microcopy/error/empty/loading states, interaction/focus.
   - Reviewers receive the plan, evidence pack and source references — **not** the executor's conclusions; they independently confirm/reject each found defect and flag missed coverage. Findings are triaged by lead: confirmed / false-positive / needs-owner-decision / coverage gap.
5. **Evidence pack:** `artifacts/test-artifacts/admin-employees-2026-12-19/` containing `PLAN.md`, `REPORT.md` (execution ledger + findings), and `evidence/` (UI snapshots/URLs, HTTP request/response summaries, SQL query results, screenshots where available).
6. **No destructive cleanup without consent:** all fixtures named `QA EMP ...`; leave rows in place unless cleanup is approved or use reversible transitions. Never hard-delete users/memberships/audit rows from SQL.

---

## 3. Requirements and oracle map

| Area | Authoritative sources | Core contract to verify |
| --- | --- | --- |
| Roles / permissions | `artifacts/implementation-artifacts/roles-and-access-spec.md`; `fenzit-be/src/common/permissions/permissions.ts` | Employee/viewer cannot open owner console routes; company_admin (incl. non-owner console "owner") has member permissions; platform admin handled separately; tenant isolation on every query; no self-removal/self-role-change; last-admin/owner protections. |
| Tracked admin/viewer (28-20) | `plan-28-20-everyone-active-is-tracked-and-paid.md` | Non-owner company_admin/viewer are tracked in attendance/leave/payroll; owner is never tracked; pay edits/manager/employment/role/active/removal authority rules for admin/viewer subjects; employees unchanged. Job pickers remain employee-only (accepted). |
| Invite/login/membership | roles spec §Membership; `auth.service.ts`, `invite-core.ts`, `invite-sms.service.*`, `auth.controller.ts` | POST `/auth/invite` creates invited membership, per-tenant unique `EMP-NNN`, idempotent-ish duplicate refusal, optional active manager, audit row, SMS outcome audit/cap; login activates invited on first verify; removed re-invite reactivates same row/code. |
| Employee list | `AdminEmployeesPage.tsx`, `MembersTable.tsx`, filters/pager/export, BE `members.service.listPaged`, migrations | Whole-team stats stable under filters; URL-owned filters; table rows match DB; search name/code/phone literal; sort; page clamp; export whole roster with formula guard/BOM; loading/empty/error states. |
| Profile tabs | `AdminEmployeeProfilePage.tsx`, `MasterRecordPanel`, `ReportingBlock`, `Profile*Panel`, `employeeProfileLoaders.ts`, `EmploymentDialog/Form`, BE members/employment/leaves/attendance/payroll/app-module APIs | Header identity/status/role/flags/chain; deactivate/reinstate guards; five/six tab data loads only for addressed tab; month navigation; statutory fields validation/masking/audit; app access overrides; owner-not-tracked notes. |
| Bulk Import | `AdminEmployeeImportPage.tsx`, `AdminEmployeeBatchPage.tsx`, `employeeImport/**`, BE `members/import/**`, `test-cases-employee-import.md` historical seed | Template content; XLSX/CSV size/type/row/field validation; editing/re-check; error-rows download; confirm + idempotency; async runner progress/result/interrupt/undo; history cursor/filter; tenant-scoped batch/undo/failed-rows. |
| Web copy/UX/a11y | `fenzit-web/CLAUDE.md`, `docs/repos/fenzit-web/standards.md`, `modern-web-guidance` baseline rules | "Employee" not "Technician"; plain English; no raw error codes; sentence case; 360/390/768/1280 no horizontal scroll; 44px targets; keyboard/focus/ARIA; labels/hints; loading/error/empty affordances; disabled reasons. |

**Known accepted decisions to avoid re-reporting (verify current shipped behavior still matches):**
- Owner is not tracked in attendance/leave/payroll; profile shows not-tracked note; owner cannot be assigned a manager or removed.
- Job pickers/approval surfaces keep employee-only scope; employee list profile quick-edit duplicates are accepted.
- Export CSV is whole-team (client-built from `/members`), not filtered-page-only (verify intended wording/copy; flag only if misleading/inconsistent with requirement).
- No "+ Add Skill" on Master Record (skills read-only; employee adds in app).
- Pending jobs can remain assigned to deactivated/removed employees; job settings UI only shows quick edit for active employees.
- Mobile app screens out of scope.

---

## 4. Environment, fixtures and safety

### 4.1 Existing live baseline (captured pre-test)

Tenant `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`):
- `TestOwner` — `EMP-001`, company_admin, is_owner=true, active, +91 9999900010
- `TestTech` — `EMP-002`, employee, active, +91 9999900011
- `Test Admin` — `EMP-003`, company_admin, non-owner, active, +91 9999900020 (current console session)
- `Test Employee` — `EMP-004`, employee, active, +91 9999900021
- `invite live-verify probe` — `EMP-005`, employee, invited, +91 9399990214
- `employee_sequences.last_seq = 9`; invite SMS audit has one prior `sent` row (2026-11-25).
Baseline counts captured 2026-12-19: memberships = 5, removed memberships = 0, import batches = 0, import rows = 0, audit rows = 80, invite SMS audit rows = 1, SMS counter rows = 0. Baseline artifact to be captured before mutations: memberships/users/sequences/audit/import batch counts.

### 4.2 Fixtures needed (create only as required; prefer dev-channel API to skip SMS)

| Fixture tag | Need | Creation path | Safety rule |
| --- | --- | --- | --- |
| `QA Owner` | Real owner session for owner-only/owner-protection checks | Existing `TestOwner`; login via OTP master 1039 if needed; save token/session for tests | Do not modify owner; no deactivation/removal |
| `QA Admin` | Existing Test Admin session (company_admin non-owner) | Already signed in | Restore session after role switches |
| `QA Viewer` | Viewer membership for role/profile/console checks | Invite via API with `role=viewer` + `X-Client-Channel: dev` (skip SMS), activate via OTP API/UI; OR a temporary invited viewer for list/status tests | Prefer dedicated phone in `99999000xx` range; no real SMS |
| `QA Active Emp` | Fresh active employee for deactivate/reinstate/job settings/profile edits | Invite API dev channel, activate via OTP API | Label `QA EMP ...`; reversible states |
| `QA Invited` | Fresh invited row for resend/lifecycle | Invite via UI once (observed SMS failure/skip) or API dev channel | UI invite submission uses a non-deliverable/controlled test number or one approved test number; note SMS audit outcome |
| `QA Deactivated` | Deactivated row for list/filter/profile/restore tests | Deactivate a QA fixture via profile UI or PATCH active=false; reinstate after | Restore after test unless leaving as documented fixture |
| `QA Import` | Small valid `.xlsx` and `.csv`, invalid/error/mixed/empty/over-limit fixtures generated from live template | Template download via UI/API; build fixtures in `/tmp`/workspace scratch, not committed | Max 5 MB/500 rows; never upload real personal data |
| Second tenant/foreign IDs | Cross-tenant isolation checks | Read-only other test tenant `TestCoTwo` or other tenant members if present; use IDs only for refusal tests | Never write to foreign tenant |

### 4.3 Safety / order constraints

- **No real SMS spend unless unavoidable:** use `X-Client-Channel: dev` with OTP_DEV_ECHO live for API-created fixtures (expected `skipped_dev_client`, no counter slot). UI has no dev header; if UI invite must be submitted, use a clearly invalid/controlled number and verify SMS outcome; do not send to real people. If live SMS cannot be skipped for a case, mark that exact SMS-sent branch BLOCKED/limited and verify through DB/audit/API fixture instead.
- **Rate limits:** invite resend 5 per phone per window; OTP send 5/10 min, wrong verify 5/session; import parse/validate rate limits (check BE constants). Do not exhaust shared phone counters; test cap on a dedicated QA phone only once.
- **Write order:** UI read-only/baseline → list/filters/export → profile read tabs → invite/validation → fixture API setup → profile writes (employment/manager/app access/deactivate) → import upload/parse/review/commit/batch/undo → permission/tenant API checks → cleanup/restore QA state.
- **Reversible changes:** avoid changing existing active `TestOwner/Test Admin/TestTech/Test Employee` fields unless required; use QA fixtures for writes. If testing existing rows (e.g., job settings, manager), restore original values afterward.
- **No code edits; no commits/pushes; no new DB functions/RPCs.**

---

## 5. Exhaustive test matrix

Priority: P0 critical/security/data integrity/core journey; P1 major feature/permission/data accuracy; P2 moderate edge/UX; P3 polish. Layer: `UI`, `API`, `DB`, `E2E`, `NFR`.

### 5.1 Access, roles, route guards, tenant isolation

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| ACC-01 | P0 | UI/API | Signed-out direct `/admin/company/employees` → redirected to `/login`; API/loader unauthorized no data leak. |
| ACC-02 | P0 | UI | Test Admin (company_admin non-owner, console role owner) opens `/admin/company/employees` → 200, list/stats load, heading shows "Admin" not Owner. |
| ACC-03 | P0 | UI/API | Owner (`TestOwner`) opens Employees → 200, heading/badge shows Owner; owner row protected (no deactivate/remove/self actions); API `PATCH active=false/role` on owner refused `OWNER_PROTECTED`/`FORBIDDEN`. |
| ACC-04 | P0 | UI/API | Employee (`TestEmployee`) and Viewer token hit owner console routes `/admin/company/employees`, `/import`, `/:userId`, profile actions → refused/redirected to self view or login; direct member endpoints with role not permitted → 403 and no write. |
| ACC-05 | P0 | API | Viewer can only read allowed endpoints (`GET /members`, page/detail maybe) and cannot invite/change role/active/manager/employment/job-settings/remove/import/undo/export failed rows; viewer own pay/attendance/leave self routes behave per 28-20. |
| ACC-06 | P0 | API/DB | Every Employees endpoint ignores/rejects another tenant's userId/batchId: GET/PATCH/DELETE member/employment/manager/role/active/job-settings, resend, batch status/failed rows/undo → 404/403 and zero rows written to foreign tenant; SQL verifies only caller tenant changed. |
| ACC-07 | P1 | API | Platform admin (staff) behavior on Employees endpoints per permission map: if allowed, X-Company-Id middleware/scoping enforced; if not, 403; no accidental cross-company member access. Record exact observed matrix. |
| ACC-08 | P1 | UI | `/admin/company/employees/:userId` for unknown UUID, malformed UUID, removed member, another tenant member → friendly "Employee / no longer in your team..." state with Back to All Employees, no crash/stack/raw error. |
| ACC-09 | P1 | UI | `/admin/company/employees/:userId` for employee/viewer signed-in -> owner-only guard; no profile data leak. |
| ACC-10 | P2 | API | Direct API malformed UUIDs/body/query params (page 0, -1, 1.5, huge; pageSize 0/101/abc; invalid status/role/jobSetting/sort) → 422/400 or safe defaults as contract; never 500. |
| ACC-11 | P1 | UI | Expired/deleted session or 401 during list/profile/import action → clears session, redirects `/login`, no partial write/toast leak. |
| ACC-12 | P1 | API | Permission boundary stale UI: viewer/employee token calling invite/job-settings/employment/import returns structured `FORBIDDEN`/error_code; FE does not treat 403 as dead session when showing refusal (message surfaced, values kept where applicable). |

### 5.2 All Employees list — stats, filters, search, sort, pager, URL, export

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| LIST-01 | P0 | UI/DB | Load `/admin/company/employees` → 200; stats total/active/invited/deactivated and percentages reconcile with live DB baseline; four tiles correct; no console errors; no horizontal scroll at desktop viewport. |
| LIST-02 | P0 | UI/DB | Table columns and row values: Name/avatar/You pill, Phone, Employee Code, Role (Owner/Admin/Employee/Viewer), Reports to + chain/headcount, Status (Active/Invited/Deactivated), Job Settings cell, Joined On (IST) — exact match to DB rows and formatting. |
| LIST-03 | P0 | UI/API | Search by name (case-insensitive, partial), employee code (exact/lowercase), phone digits/partial, with leading/trailing spaces trimmed; URL `q=` reflects; result rows/count correct. |
| LIST-04 | P1 | UI/API | Search no match → "Nothing matched" + "No employees found. Try changing your filters or search."; stats stay whole-team; Clear All Filters appears and resets. |
| LIST-05 | P1 | UI/API | Search adversarial/edge input: empty, whitespace-only, `%`, `_`, quotes, `<img onerror>`, 80-char max, unicode/emoji, `+91`, very long/trimmed — literal match, no XSS, no SQL error/500, URL safe/truncated as contract. |
| LIST-06 | P1 | UI | Status chips All/Active/Invited/Deactivated counts and links update URL and rows; combine with role/job-setting/search/sort; stats chips keep whole-company counts; Clear All resets all filters/page/sort defaults. |
| LIST-07 | P1 | UI/API | Role filter All/Admin/Employee/Viewer counts/options and rows match DB; unknown role param falls back to all (or documented); combination with status/search correct. |
| LIST-08 | P1 | UI/API | Job settings filter All/Off/Create Only/Approval: list rows and counts match `canCreateJobs/jobApprovalRequired` semantics; invited/deactivated/owner/admin behavior as backend defines; combine with other filters. |
| LIST-09 | P1 | UI | Sort dropdown all 6 options (Recently Joined, First Joined, Name A–Z/Z–A, Code A–Z/Z–A), table column header toggles, aria-sort correct, order matches DB including ties/null names; URL `sort=` updates; back/forward preserves state. |
| LIST-10 | P1 | UI | Pager / rows per page: default 10, 25, 50; page bounds; last-page clamp; invalid Go to Page (empty, 0, 999, non-numeric) shows validation error and stays; direct URL `page=99` safe clamp/no crash; shown "Showing x to y of z", singular employee. |
| LIST-11 | P1 | UI | URL state contract: deep link with every query combo renders correct filters/rows; browser refresh/back/forward; unknown query values fall back without losing valid ones; Clear All returns clean base URL. |
| LIST-12 | P1 | UI | Loading/skeleton state while list loads; failed `/members/page` shows "We could not load the employee list." with retry/Try Again that recovers; degraded secondary calls (countries/directory/jobs pending count) do not blank page. |
| LIST-13 | P0 | UI/API/DB | Download Employee List: whole-roster CSV downloaded; headers/order/rows match live `/members` and DB; BOM; quoting commas/quotes/newlines; formula guard on names/email/employee code; phone formatting; status/role labels; test with filtered view (expected whole roster per code contract). |
| LIST-14 | P2 | UI | Export button pending/busy state disables/double-click; offline/401/500 failure shows plain error (no silent no-op); downloaded filename `employees.csv`; verify content opens in spreadsheet/text. |
| LIST-15 | P1 | UI/NFR | Keyboard access: ⌘K/Ctrl+K focuses search; Tab order chips→search→dropdowns→table links/actions→pager; visible focus; actions reachable; Enter/Space activate; no traps. |
| LIST-16 | P2 | UI/NFR | Responsive & zoom checks at 360/390/768/1280 and 200% text/zoom: no page horizontal scroll, table/controls usable/readable, touch targets ≥44px, mobile layout behavior (cards/scroll container) per standards. |
| LIST-17 | P2 | UI | Empty company with zero employees (separate fixture/tenant if available): "Your team starts here" + "No employees added yet."; no pager/invalid counts; invite CTA works. |
| LIST-18 | P1 | API | `/members/page` returns shape `{data,total,page,pageSize,pages,stats}`; stats unaffected by filters; page clamp returns `page=safePage`; large `pageSize` validation; search is literal includes; no tenant rows leak. |
| LIST-19 | P2 | UI/DB | Table avatar fallback initials/gradient when no image; existing avatar URL loads; missing/expired presign degrades without broken layout. |
| LIST-20 | P1 | UI/DB | Deactivated members appear in list with Deactivated status/filter; removed and disabled users are hidden from list/stats/export; role/admin/viewer counts match DB; job settings cell hidden for deactivated/invited non-employee rows as contracted. |

### 5.3 Invite Employee, resend, membership lifecycle

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| INV-01 | P0 | UI | Open "Invite Employee": native modal dialog opens/focus enters; title/hint/labels/fields visible; Cancel/Esc/backdrop close; reopen resets fields and result (no stale success); focus returns to trigger. |
| INV-02 | P1 | UI | Validation boundaries: empty name, whitespace-only name, 1-char/80-char name, missing/short phone (5 digits), 6/15 digits, 16 digits blocked/maxLength, non-digits stripped from phone, country dial code select visible; Send disabled with plain-English reason; no request sent until valid. |
| INV-03 | P1 | UI | Manager picker in invite: opens, default "The company owner", search filters by name/code/phone, lists active members only (no self because new member), selecting manager updates label/hidden `managerId`; Esc/Enter inside picker doesn't submit invite/close unexpected; directory failure shows Try Again and does not blank dialog. |
| INV-04 | P0 | UI/API/DB | Successful invite via UI (controlled number): POST `/auth/invite` 201 with invite_id/employee_code/sms_status; success screen shows saved copy, employee code, SMS outcome; Close refreshes list with new Invited row at top, code increment; DB creates user if new + membership invited + audit `member.invite` + SMS audit outcome; stats update (total/invited +1, active %). |
| INV-05 | P0 | API/DB | API invite with existing/new phone: employee code minted unique sequentially (`EMP-0NN`); users row created/kept identity; membership unique `(user,tenant)`; role default employee; manager default/owner; audit action/target/details; no cross-tenant leak. |
| INV-06 | P1 | API/UI | Duplicate phone already in this company / already invited / existing active / owner / platform staff → 409 duplicate/appropriate error_code; no new user/membership/code consumed; plain-English copy, no raw message/code, dialog keeps values. |
| INV-07 | P1 | API/DB | Duplicate phone already in another company → neutral 409; no info leak about other company; no row written to either tenant. |
| INV-08 | P1 | API/DB | Removed member re-invite → reactivates old membership row (same employee_code/history, status invited, exit_date cleared, no duplicate user); audit reflects reactivation; list shows Invited with old code. |
| INV-09 | P1 | API/DB | Phone normalization edge: leading zero/+91/spaces/dashes; verify canonical stored phone, SMS target/cap hash consistency, no duplicate identity bypass; invalid country code or phone forms → 422 validation; server copy. |
| INV-10 | P1 | API/DB | Manager validation on invite: valid active manager assigned; manager not active/invited/deactivated/foreign/self → 422/404 with code; admin invite with manager / hierarchy rules per spec (MEMBER_IS_ADMIN etc.); default manager resolved by BE; audit manager_id correct. |
| INV-11 | P1 | UI/API | Invite action lock/keyboard: while request pending, Send shows "Sending…" disabled, modal cannot dismiss via Esc/backdrop/Cancel; double-click/Enter twice sends one request; on error unlocks and keeps values; success replaces form with Close. |
| INV-12 | P1 | UI/API/DB | Resend invite from Invited row: button shows pending/Sending, POST `/auth/invite/:userId/resend-sms`; outcome note/toast matches SMS status; row stays Invited; SMS audit/counter behavior; SMS cap 429 maps to readable copy, no duplicate membership. |
| INV-13 | P1 | UI/API | Resend on stale/non-invited row or foreign/removed user → 404/409 `INVITE_NOT_FOUND`/`INVITE_NOT_PENDING` handled with plain copy, no crash/logout; list updates as needed. |
| INV-14 | P1 | API/DB | Invitee first login/OTP verify → membership invited→active, join_date set if needed, active/invited stats update, resend cell replaced by Job settings cell; existing code/manager/history retained; owner/disabled/removed guards work. |
| INV-15 | P2 | API/DB | Concurrent duplicate invites (same phone) / concurrent distinct invites: one success + duplicate refusal, unique codes no gaps/duplicate, no orphan users/audit; transaction/race safety. |
| INV-16 | P2 | UI/API | Invite name sanitisation/trimming/HTML/emoji/quote/newline/long names; display safe in table/profile/CSV; whitespace-only server DTO behavior; no XSS. |
| INV-17 | P1 | API/DB | Invite rejects platform-staff phone (400 `PLATFORM_STAFF_NOT_MEMBER`), disabled phone (403), unsupported country code (400 `VALIDATION_ERROR`), invalid/inactive skills, and self/unknown manager evidence — no membership written on refusal. |
| INV-18 | P1 | API/UI | Resend SMS idempotency/rate: 201 statuses; same `X-Idempotency-Key` replay does not send twice; cap 5/phone/hour yields 429 `INVITE_SMS_LIMIT_REACHED` neutral copy (test only on dedicated QA phone; record DB counter/audit). UI resend error copy maps `INVITE_NOT_FOUND`/`INVITE_NOT_PENDING`/rate limit plainly. |

### 5.4 Job settings quick edit

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| JS-01 | P1 | UI | Active employee row Job settings button opens dialog with switches reflecting DB; copy/hint/labels; Esc/backdrop/Cancel close; reopening resets unsaved changes and prior saved mark. |
| JS-02 | P1 | UI/API/DB | Toggle Can create jobs off→on and approval required on/off; save POST/PATCH `/members/:userId/job-settings` 200; success mark "Job settings saved successfully."; Close; list chip updates (Off/Can Create Jobs/Can Create Jobs with Approval), stats/filters reconcile; DB flags and audit updated. |
| JS-03 | P1 | UI | Approval switch disabled with explanatory reason while create off and not submitted; turning create off stores approval off/expected; disabled/save states; pending busy disables Save/Cancel and locks dialog. |
| JS-04 | P1 | API | Job settings on non-employee (owner/admin/viewer/invited/deactivated/removed/foreign/unknown) → 404/400/403 with `NOT_AN_EMPLOYEE`/not found/refusal, no mutation; invalid body/booleans/missing fields 422. |
| JS-05 | P2 | UI/API | Stale row/user double-save/concurrent admin race: last-write-wins or refusal copy; error remains visible and no false success; list refetch coherent; failed action does not mark success. |

### 5.5 Employee profile header, tabs, actions

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| PROF-01 | P0 | UI/DB | Click row name → `/admin/company/employees/:userId`; header shows avatar/initials, name, code chip, status badge/dot, Added date, phone, Reports-to block/chain/headcount, flags/badges (Owner/Admin/Employee/Viewer, Can Create Jobs, Needs Approval), no "Technician" copy. Data matches DB. |
| PROF-02 | P1 | UI | Visible tabs: Profile (Master Record), Jobs, Attendance, Leave, Salary, App access. Default `?tab` absent → Profile; each tab updates URL/active state/pending highlight/browser title (`Name · Tab · Fenzit`); direct deep links work; back/forward/refresh; invalid tab falls back Profile; unknown month falls back current; only addressed tab fetches (network check); rapid switching between employees/tabs never shows previous person's data. |
| PROF-03 | P1 | UI | Profile actions: Assign Job link goes to `/admin/company/jobs/new?technician=<userId>`; Edit Profile opens Employment dialog; Deactivate/Activate Again flows (confirm pair, cancel, pending, error) and self/owner restrictions; action refetches page. Owner row shows no manager/change/deactivate controls; owner is protected on API. |
| PROF-04 | P1 | API/DB | PATCH active=false on active non-owner member → status deactivated, access gone per guard, row in list shows Deactivated, job-settings hidden/not offered; reactivate true → active again; self-deactivate / last-admin/owner protections return 403/409 clear copy; audit rows recorded. |
| PROF-05 | P1 | UI | Not-found state for unknown/removed/foreign user shows h1 "Employee", honest message, Back to All Employees button; failed load shows retry Try Again; title/document heading correct; no raw 404. |
| PROF-06 | P2 | UI | Header responsive/long content: long names/phone/chain don't overflow or clip; action buttons usable on narrow widths; 44px targets; focus order; tabs scroll without page overflow. |

### 5.6 Profile (Master Record) tab + EmploymentDialog

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| MR-01 | P0 | UI/DB | Master Record renders four groups/tiles of employment facts (job/statutory/personal/bank etc.): all fields from GET employment formatted; missing values show honest "Add"/missing state; missing statutory banner lists missing fields, Add opens dialog on that section; skills list or empty note; copy buttons/copy all work with toast/no clipboard failure crash. |
| MR-02 | P0 | UI/API | Edit Profile opens Employment dialog on requested section; loading state (no stale previous employee data), fields populated from DB, tabs/sections switch, close via Cancel/Esc/backdrop; pending save locks dismissal; reopening loads fresh. |
| MR-03 | P1 | UI | Employment form validation all fields per contract: employee code required/non-clearable; join/exit dates format & ordering; future/impossible dates; DOB/age; PAN format/case; IFSC format; UAN 11/12 digits? bank account length; designation/PF account max lengths; null/blank clearing rules; field errors/aria and save disabled/refusal copy. |
| MR-04 | P1 | UI/API/DB | Save valid changes (PAN, DOB, join/exit, designation, department, bank/IFSC/account, PF/UAN/ESI, father/mother/spouse) → PATCH `/members/:userId/employment` 200; success copy, dialog/list/profile refresh, DB exact values (IST date handling/case normalization), audit `member.employment_update` with changed fields/old/new no secrets; join/exit impact on attendance/payroll downstream noted. |
| MR-05 | P1 | API/DB | Employment validation/refusals: invalid shapes, missing exit join, exit before join, code conflict/duplicate, stale record 409, foreign/unknown user 404, non-owner admin refusal rules, owner protections; DB unchanged on refusal. |
| MR-06 | P2 | UI | Dirty/unsaved guard closing dialog/route; server 4xx copy rendered without losing entered values; 5xx/offline retry; record not found/404 within dialog; keyboard/focus and a11y labels for all fields/sections. |
| MR-07 | P2 | UI | Empty Master Record/new invited user shows honest missing/empty states, no invented data; Add links target right section; copy identifiers when some fields missing excludes empties safely. |
| MR-08 | P2 | UI/API | Employment data privacy: GET `/members` list does not expose PAN/DOB/bank/UAN; only employment endpoint (permission `member.employment`) returns them; viewer/employee blocked; no statutory data in CSV export. |
| MR-09 | P1 | UI | Employment dialog section rail keyboard Arrow/Home/End, per-tab `N unsaved change(s)`, discard prompt `Discard your changes?` (Keep editing / Discard changes) for Cancel/Esc/backdrop, busy lock, validation/rules per BE: employee code required/cannot clear; joining/leaving dates; DOB age≥14/not future; PAN/PF/IFSC/UAN/ESI/bank shapes; footer notes; errors readable; save success note + profile refresh. |
| MR-10 | P2 | API/DB | Employment endpoint on removed/foreign/owner/admin/viewer targets and stale `EMPLOYMENT_RECORD_CHANGED`; no statutory fields leaked in other member surfaces; audit `member.employment_update` without PAN/DOB/bank values; owner editable only via employment with `allowOwner`. |

### 5.7 Reporting manager (Reports to) picker and hierarchy

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| MG-01 | P1 | UI | ReportingBlock shows current manager name/chain/headcount or default copy; Change opens manager dialog; owner row has no manager/action; self shows no manager-change? Record expected; roster failure shows Try Again and disables save safely. |
| MG-02 | P1 | UI/API/DB | Manager picker search by name/code/phone, active-only candidates, excludes self/subtree, stale inactive current manager shown selected/non-selectable with reason; viewer manager note matches spec; select manager/company owner/null clear; save PATCH `/members/:userId/manager`; dialog/profile/list refresh; DB manager_id; audit. |
| MG-03 | P1 | API | Manager refusal matrix: self, cycle, hierarchy depth >20, invited/deactivated/disabled/removed/foreign/unknown manager, admin with manager where disallowed, authorization (admin/viewer subject authority set, non-owner races, owner rule); correct error codes (`MEMBER_IS_ADMIN`, `HIERARCHY_CYCLE`, `HIERARCHY_DEPTH`, `MANAGER_NOT_ACTIVE`, `RESOURCE_NOT_FOUND`, `FORBIDDEN`) and no mutation. |
| MG-04 | P2 | UI | Manager picker keyboard/ARIA: radio group name/label, search Enter doesn't submit parent form, Esc behavior (should only close picker not whole dialog if designed? test/record), focus return, long roster scroll box. |
| MG-05 | P2 | DB | Hierarchy integrity after changes: no cycles, parent/child chain counts update in list after reload, permissions/approval routing unaffected per accepted behavior, audit details accurate. |
| MG-06 | P1 | UI/API | Manager dialog staged confirmation when member has direct reports: first Save shows reparent sentence with Back/Confirm, Confirm saves; unchanged selection shows "The reporting manager hasn't changed, so there is nothing to save." and disables Save; success copy "Reporting manager updated."+Close; roster failure disables save with retry. |

### 5.8 App access tab

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| APP-01 | P1 | UI/DB | App access tab loads member's effective module overrides vs company defaults for all module keys; rows labels/descriptions/switches/pills honest; loading/error/empty states; retry works. |
| APP-02 | P1 | UI/API/DB | Toggle per-person module override on/off → save POST action with moduleKey/value; success "Saved"/state; DB row in membership_app_modules correct; inheritance vs explicit override semantics; error keeps previous state; disabled module (`APP_MODULE_DISABLED`) shows plain refusal. |
| APP-03 | P1 | API | App module endpoints permissions/tenant isolation; unknown moduleKey 400/refusal; invalid value validation; owner target refused 400 `NOT_AN_EMPLOYEE`; removed target 404; viewer/employee cannot write; cross-tenant user not found; explicit `enabled:null` clears override; no-op same value writes no audit. |
| APP-04 | P2 | UI | App access controls a11y/keyboard labels switch role/state; pending disable; copy says Employee not Technician; responsive; per-row `Company setting`, `Changed by ... on ...` copy accurate. |
| APP-05 | P1 | UI/API/DB | Non-owner company_admin target (e.g. Test Admin) App access: per 28-20 rule non-owner admins are configurable like viewers. Verify UI offers controls/doesn't wrongly say admin cannot be changed; if UI hides it, compare copy against BE/rule (candidate defect). Toggle override and verify `membership_app_modules` row + `effective_app_modules_v` + audit `app_module.member_change`. |
| APP-06 | P2 | UI | Inactive/deactivated member shows note "This person is not active right now..." and override controls behavior matches BE (invited/deactivated allowed, removed 404); confirm dialog copy/accept/cancel; failed save shows inline error and preserves state. |

### 5.9 Jobs tab

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| PJ-01 | P1 | UI/DB | Jobs tab loads jobs assigned to employee (`pageSize 50`); KPI chips Total Jobs / In Progress / Scheduled / Done; table columns Job (link `/admin/company/jobs/:id`), Work Type, Location, Date, Status; rows/values match DB/API; empty state "No jobs assigned yet. Use the Assign Job button above to assign the first job."; error `We could not load the employee's job history.` with retry; shows "Showing the latest N jobs out of M..." with link when truncated. |
| PJ-02 | P1 | API | Jobs profile read scoped to target userId and tenant; company_admin/owner permissions; employee/viewer blocked/own-only; disabled/removed/unknown user; no data leak from other employees/tenant. |
| PJ-03 | P2 | UI | Jobs tab links, date/work-type fallback (—), status labels consistent with status vocabulary; a11y/semantic table; long values/overflow; loading skeleton/error retry. |

### 5.10 Attendance tab

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| PA-01 | P1 | UI | Attendance tab for enrolled active employee: month prev/next links update `?month=YYYY-MM`; Assigned Office card (name/address/radius/Assigned From), Work Timings card (Start/End/Late After/Full Day/Half Day), Attendance History table (Date, Check-in, Check-out, Distance in/out, Status, late computation per rule); rows/values match DB; empty/no punches copy; card-level settled failures show retry without blanking tab. |
| PA-02 | P1 | UI/API | Non-enrolled employee: "Attendance is not set up for this employee yet." / no work timings copy; no fabricated data; enrolment/office failure settled messages; future/invited/deactivated behavior. |
| PA-03 | P1 | UI/DB | Owner attendance tab: "Not tracked: the owner is not on attendance." and no employee punches requested; API owner self/attendance returns 403 `ATTENDANCE_NOT_TRACKED` per 28-20. |
| PA-04 | P2 | API/DB | Month boundary/invalid month fallback (YYYY-MM); year wrapper; month with 28/29/30/31 days; IST dates; full month data limit; tenant scoping; employee data access; deactivated/invited target. |
| PA-05 | P2 | UI | Attendance panel a11y/responsive: month nav labels, table scroll/cards, long values; no horizontal page scroll; loading skeleton; date/time formatting. |

### 5.11 Leave tab

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| PL-01 | P1 | UI/DB | Leave tab loads balances + requests for employee: balance cards (name, remaining days, accrual caption, disabled note if type off), requests table (Leave Dates, Leave Duration, Working Days, Reason, Status) matching DB; latest 8 note "Showing only the latest N..." when more; empty no-leave-types/no-requests copy; card failures settled with retry. |
| PL-02 | P1 | API/DB | Leave profile reads scoped to target user + tenant; balances only accrual-bearing types per contract; viewer privacy per roles spec (viewer cannot read other people's leave; owner/admin can); 404/403 behavior; no cross-tenant leak. |
| PL-03 | P2 | UI | Leave tab formatting/timezone/long type names/empty balance/zero; a11y labels; responsive; no raw error codes. |

### 5.12 Salary/Payroll tab

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| PP-01 | P1 | UI/DB | Salary tab (non-owner): Salary structure card (effective date, in-force/future notice, component lines + per-month, Total Monthly Gross/Annual, revision history with Current/Scheduled/Past and change), Extra payments card (month nav `?tab=payroll&month=`, lines/totals or empty), Payslips table (Month link, Slip, Paid days, Gross, Net) + day-by-day PayslipBreakupCard for selected month; values match DB/API; no structure/no payslips error-free empty states; card failures settle independently. |
| PP-02 | P1 | UI | Owner salary tab: "Not tracked: the owner is not on payroll." and no salary/payroll reads/data; direct owner payroll self APIs 403 `ATTENDANCE_NOT_TRACKED` per 28-20. |
| PP-03 | P1 | API/DB | Profile payroll reads scoped to target member/tenant and month; structure 404→honest empty; payslips locked-only; extras filtered by membershipId (never unfiltered); owner excluded; permissions; deactivated/invited handling; errors settle. |
| PP-04 | P2 | UI | Payroll tab loading/error/retry, extra-payment cancel dialog where staged fixture exists (or display/link checks when none), Manage extra payments/Manage salary link targets, money formatting, a11y, responsive no overflow. |
| PP-05 | P2 | UI | Salary structure revision history/change math labels (First salary, +/-, No change), future structure starts-on note, payslip breakup LOP warning; accessible tables/cards and long names. |

### 5.13 Bulk Import — upload, template, history

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| IMP-U01 | P0 | UI/API | Open Bulk Import tab (`/admin/company/employees/import`): page title/copy/steps, template download card + upload card; Download template GET `/members/import/template` returns `.xlsx` with expected sheets/headers/validations, company offices/skills lists, opens in Excel/SheetJS; busy/error states. |
| IMP-U02 | P1 | UI | File pick/drop validation: `.xlsx`/`.csv` accepted; wrong type `.txt`/`.pdf` refused client-side; >5 MB refused; empty file refused; malformed/zip error plain copy; drag-over visual state; upload busy disables duplicate; file name displayed; Cancel/remove file resets cleanly. |
| IMP-U03 | P1 | API | Parse endpoint edge cases: NO_ROWS, MISSING_HEADER, OLD_TEMPLATE, FORMULA_NO_VALUE, CELL_TOO_LONG, TOO_MANY_ROWS (>500), unsupported media type, empty body, malformed xlsx/csv, rate limit 429, `ignoredColumns` unknown columns notice, valid CSV BOM/quoted comma/leading-zero phone; response shape rows/results/counts; no rows saved. |
| IMP-U04 | P1 | UI/API/DB | After successful parse: review header counts/rows from server; no membership/audit DB writes occur before commit; refresh/reopen loses in-memory rows (expected unsaved review) or warns; Import history section lists prior batches newest first with honest counts/status/actions/filter/cursor. |
| IMP-U05 | P2 | UI | History empty state "You have not added any employees using Excel yet."; history item links go to batch page; failed-rows download button only when applicable; download failure plain error; cursor more/next page if present; filter chips counts honest. |

### 5.14 Bulk Import — review, edit, validation, confirm

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| IMP-R01 | P0 | UI/API | Mixed file (valid + warnings + errors): review rows show status/warning/error copy per row/field, counts/chips All/Errors/Warnings/Ready accurate, filter chips filter rows, pagination 25/page and sheet row numbers, removed-row Undo restores; no false "ready" for skipped/error rows. |
| IMP-R02 | P1 | UI | Cell editing all editable columns: click opens editor with value/rule hint; Enter saves/closes/focus returns; Escape cancels; one open cell at a time; edit changes row status/counts after background validate; invalid edit shows field error; validation stale/checking state prevents commit. |
| IMP-R03 | P1 | UI/API | Remove row/Undo: row removed, counts/sticky action consequence update, Undo restores at original row/order, focus behavior; filter/page clamp after removal; no server write. |
| IMP-R04 | P1 | UI/API | Download error rows from review: GET/POST error-rows returns `.xlsx` with expected rows/Issue column, re-validated; only when errors >0 and not stale; busy/error states; downloaded file readable by SheetJS. |
| IMP-R05 | P1 | UI | Confirm dialog: count "Add N employees?", skipped warning sentence (singular/plural), Send now recommended/Send later choice, re-check line; Esc/cancel returns to review preserving rows/edits; confirm disabled/loading; unsaved navigation blocker/unsaved warning triggers on tab/route leave. |
| IMP-R06 | P0 | UI/API/DB | Confirm commit Send now with valid rows: POST `/members/import/commit` 202 with batch id; navigates batch page; DB batch status running/done, rows created status/issue/membership_user_id/employee codes/managers/office assignments/skills/employment fields exactly match input; audit `member.import` + per-row `member.invite` as specified; SMS mode/outcomes; stats/list update after refresh. |
| IMP-R07 | P1 | API/DB | Confirm Send later: stale rows stored/status/skipped/failed semantics? (verify actual contract: invite_mode later, batch/row statuses, no SMS until later? only if implemented); ensure UI copy matches behavior; audit. |
| IMP-R08 | P1 | API | Commit validation/refusals: invalid rows payload, duplicate phones/codes, manager-chain/self-loop errors, admin with manager/office, removed reactivation, skills/office/role invalid, >limits, missing idempotency key (422 VALIDATION_ERROR), reused key with different data (`IDEMPOTENCY_KEY_REUSED` copy + screen recovers), same key replay returns same batch; concurrent commit while running returns 409 `IMPORT_ALREADY_RUNNING`; rate limit. |
| IMP-R09 | P2 | UI | Long data/large file: 500-row max review performance/virtualization/scroll; 25/page; names/comments with XSS/CSV formula/quotes/newlines rendered safely; sticky action bar/footer; mobile/table horizontal scroll contained; no page-level overflow. |
| IMP-R10 | P2 | UI/API | Error-rows file download from review and batch, plus failed-rows download from batch page, work with Unicode/quoted commas; filenames/headers; failure alerts. |

### 5.15 Bulk Import — batch page, polling, result, undo

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| IMP-B01 | P0 | UI/API | Batch page `/import/:batchId` running: skeleton/progress card, bar/percent/counters/recent names update via polling bounded; leaving/reloading returns live state; Go to Employees link; no runaway polling after unmount; final result transitions. |
| IMP-B02 | P0 | UI/DB | Batch done result: "Employees added successfully", counts created/skipped/failed, names list, SMS outcomes summary (sent/failed/skipped/not configured), View N employees link -> filtered/list?/Employees, Import another, failed employees download available/absent per contract; DB batch/rows exactly match UI and audit rows exist. |
| IMP-B03 | P1 | UI/API | Batch interrupted/failed status: "Import stopped" copy, retry/back behavior, residual created rows accurate, download failed rows, no false complete; batch poll transient failure shows "Try again" and recovers; permanent 403/404 shows unavailable card once (no loop); session 401 redirects login. |
| IMP-B04 | P1 | UI/API/DB | Undo import: panel states count/blockers; confirm removes all created employees only if none logged in/received job/attendance (per contract; blockers named); on success status undone, memberships removed/not listed, batch `undone_at/by`, audit `member.import_undo`; failure IMPORT_UNDO_BLOCKED/IMPORT_ALREADY_UNDONE shows plain copy, no data change; double-undo idempotent/refused. |
| IMP-B05 | P1 | API/DB | Cross-tenant/unknown/malformed batchId: GET status, failed-rows, undo → 404/403, no leak; invalid UUID 400/404; viewer/employee refused; batch rows cannot be accessed by another tenant. |
| IMP-B06 | P2 | UI | Batch page a11y/responsive/loading/error states: headings/focus handoff after retry (title focused), progress role/aria, buttons 44px, no horizontal scroll, copy review; dark/reduced motion not required but focus ring visible. |
| IMP-B07 | P1 | UI/API | Import history states on upload page and linked batch: status pills Running/Completed/Stopped/Reversed, result counts, created-by/undone-by, failed-employees download button conditions, undo action conditions, `Load more` cursor paging, filters All/In progress/Completed/Stopped/Reversed + filtered empty copy, `IMPORT_ALREADY_UNDONE`/blocked error copy. |
| IMP-B08 | P2 | API/DB | Concurrent commit same idempotency key/different payload (`IDEMPOTENCY_KEY_REUSED`), concurrent commit different key while running (`IMPORT_ALREADY_RUNNING`), runner interruption/heartbeat semantics (static/API or simulated if safe; mark BLOCKED if cannot simulate without DB writes), batch counts/checks and unique one-running index. |

### 5.16 Cross-cutting UI/BE/DB quality, security, performance, a11y

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| XCUT-01 | P0 | UI | No "Technician" in any user-facing Employees copy (states, labels, errors, empty states, SMS copy if visible); "Employee" used; plain English/sentence case; no raw error codes/stack traces/JSON in UI. |
| XCUT-02 | P0 | UI | XSS/injection in names, search, import cell values, notes/records: rendered escaped, no `onerror`/script exec; CSV formula cells guarded; no `dangerouslySetInnerHTML` regression; CSP/security headers present on console assets (report if violation). |
| XCUT-03 | P0 | API/DB | Tenant isolation sweep across every Employees read/write endpoint: another tenant cannot list/read/update/delete/invite/import/undo/export failed rows; SQL row counts unchanged for foreign tenant after probes. |
| XCUT-04 | P1 | UI | Error/loading/empty/offline states across all screens: skeletons not blank; retry works; offline banner shows; no infinite spinner; session-expired redirects; slow network actions show pending state; 5xx message generic but retryable. |
| XCUT-05 | P1 | UI/NFR | Responsive at 360, 390, 768, 1280 px for list, dialogs, profile tabs, bulk import review/batch: no page horizontal scroll, readable text, table/card adaptation, 44px tap targets, inputs 16px, safe areas, `100dvh`. Record any blocked viewport if built-in browser cannot resize; use alternative measurement if possible. |
| XCUT-06 | P1 | UI/NFR | Accessibility: keyboard only flow list/invite/profile/dialog/import; focus visible/trap/return; accessible names for icon buttons/inputs; table headers/scope/aria-sort; status announcements; dialog titles/aria; color not only signal; contrast; prefers-reduced-motion. |
| XCUT-07 | P2 | API/DB | Audit/observability: every Employees mutation writes expected audit action/actor/target/tenant/details; no secrets/phone/token in logs/audit; error logs include correlation IDs; no orphan rows; FK constraints hold after failed transactions. |
| XCUT-08 | P2 | NFR | Performance: list/page/profile/import endpoints response times reasonable (record live timings), no N+1/blank >5s on normal network; list table renders 50 rows without lag; export/poll bounded; no console errors. |
| XCUT-09 | P2 | UI | Document titles/meta/route recovery: each profile tab title updates; unknown routes/params friendly; browser refresh/back/forward; tab session state URL-driven; no stale state after switching employees/tabs quickly. |
| XCUT-10 | P1 | UI/API | `X-Client-Channel` / SMS safety and error mapping: invite/resend outcomes map to correct human copy for every status (sent/failed/refused_cap/skipped_dev_client/skipped_active/not_configured); 429/409/404 error copy; rate-limit countdown/lock if surfaced; no unmapped generic errors for known codes. |

---

### 5.17 Additional high-risk cases from specialist test-design review

These close gaps found by the independent BMAD TEA test-design pass after the first plan draft.

| ID | Pri | Layer | Case → Expected |
| --- | --- | --- | --- |
| LIST-21 | P1 | API/DB | Large-team pagination risk: `GET /members` / `/members/page` with >1,000 members must not silently truncate at Supabase row cap (source check `listCompanyMembers` + if feasible seed/throwaway check; record BLOCKED if live fixture cannot be created safely). |
| LIST-22 | P1 | API | Platform-staff permission matrix on Employees endpoints if a platform-admin credential is available: with/without `X-Company-Id`, read/invite/role/remove/audit vs company-admin-only employment/manager/active/job-settings/app-access/import/resend; header ignored for company members; unknown company 404. If no staff credential, record BLOCKED and source-verify only. |
| LIST-23 | P1 | API/UI | Members with weird names: null/no-name fallback "No Name"; names containing HTML/quotes/commas/newlines/emoji/Unicode sort and render safely in table/profile/CSV; joined-date invalid fallback; profile title not blank. |
| LIST-24 | P2 | API | `GET /members/page` boundary query validation: 80-char search accepted vs 81/empty, `pageSize=100` accepted vs 0/101, duplicate params, huge page; malformed cursors/params never 500. |
| INV-21 | P1 | API/DB | Direct API invite fields not exposed in UI: `role` (employee/company_admin/viewer; platform_admin rejected 422), `skillIds` (0 allowed, ≤20 unique UUIDs, invalid/inactive rejected 400), `managerId` active/invited/deactivated/disabled/foreign/self; DB stores exact role/skills/manager; UI invite observes default role employee. |
| INV-22 | P2 | API/DB | Platform-staff phone invite rejected (`PLATFORM_STAFF_NOT_MEMBER`), disabled phone reject, unknown country code reject, invalid skill; no membership/SMS/audit row written. |
| PROF-07 | P1 | UI/API | Profile subtab data isolation: switching tabs requests only addressed resource; employee switch under same tab refetches new member; unknown month/tab fallback; no stale previous person's data. |
| PROF-08 | P1 | API/UI | Deactivated/removed/disabled semantics: deactivated visible with Deactivated status in list/profile and loses access on next request; removed hidden from list/profile (404) and not usable in invite; disabled hidden from all member reads; employment endpoint readability for removed target recorded and assessed against privacy contract. |
| MR-11 | P1 | API/DB | Employment endpoint validation boundary matrix: PAN/IFSC/UAN/ESI/bank shapes, dates fake/future/exit<join/DOB<14, max lengths, employeeCode change/clear, stale/duplicate code conflict, no-op no audit, owner edits allowed via allowOwner only, authority-set rules for admin/viewer subjects. |
| APP-07 | P1 | API/DB | App module writes: explicit `enabled:null` clears override; explicit same value no-op/no audit; unknown module/role target owner refused `NOT_AN_EMPLOYEE`; removed target 404; invited/deactivated allowed; audit `app_module.member_change` actor/target/details; effective view recomputes. |
| IMP-R11 | P1 | UI | Unsaved navigation/discard flows: dirty review blocks in-app navigation with exact "Leave this page?" / discard dialog, browser beforeunload, discarding resets rows/page/notice; leaving running batch is allowed and batch continues. |
| IMP-R12 | P1 | API/UI | Import rate limits: parse/validate/error-rows share per-company 30/min fixed window → 31st returns 429 `RATE_LIMIT_EXCEEDED` plain copy; company isolation; no DB writes; record in-memory/multi-instance caveat. Do only if controlled test can avoid disrupting live other users. |
| IMP-B09 | P1 | UI/API/DB | Import SMS timing contract: compare progress/result copy against actual runner behavior (`send now` per-row SMS vs after-all copy); verify `inviteMode=later` sends no SMS and shows correct copy; use dev-channel API fixture to avoid real SMS; record mismatch as defect if copy/behavior disagree. |
| IMP-B10 | P2 | UI/API | Batch interrupted/recovery path: stale-heartbeat sweep marks running batch interrupted, pending rows failed/not_sent, counts reconcile; if cannot safely simulate live, record BLOCKED with source-verified state machine. |
| XCUT-11 | P1 | UI/API | Cross-tenant probes across every Employees endpoint/batch/member with foreign IDs; responses 404/403, no foreign data in errors, DB untouched; no info leak whether phone exists in another company. |
| XCUT-12 | P1 | UI/NFR | Copy and terminology sweep exact: visible labels Profile/Jobs/Attendance/Leave/Salary/App access; "Employee" not "Technician"; Owner/Admin/Viewer synonyms; "Deactivated"; no raw enum `company_admin`/`deactivated`; no raw codes/stack/JSON; singular/plural counts (1 employee vs 2 employees, 1 row). |
| XCUT-13 | P2 | UI | State/feedback sweep: every async action has busy/disabled/`aria-busy`, double-submit prevention, dialog lock; loaders have skeleton/error/retry; failures settle per-card on profile tabs without blanking header/other cards; offline/401/403/5xx behavior contracts. |

## 6. Execution protocol

1. Capture baseline DB snapshot + browser session; verify live version/tenant.
2. Execute cases in §5 order; record each in `REPORT.md` ledger: ID, result PASS/FAIL/BLOCKED/SKIP, evidence (observed UI/network/SQL), defect ID if failed.
3. For each defect: capture minimal repro, severity (P0–P3), root-cause layer per CLAUDE.md (FE/BE/DB), evidence, and whether it is new/known/accepted. Never fix code in this pass.
4. Run targeted API negative/tenant/security probes with a dedicated token per role; avoid destructive mutations; restore QA fixture states where possible.
5. Run DB post-condition queries after every write category; verify constraints/audit/sequence/no cross-tenant changes.
6. Capture screenshots for key states where built-in browser allows; store paths/artifacts in evidence folder.
7. After execution: dispatch evidence-only reviewers **John** and **Sally** in parallel with plan + REPORT + evidence (no lead conclusions). Triage their verdicts, fold corrections, then finalize `REPORT.md` with final findings list and section gate recommendation (ship/fix-first).
8. Stop after report — do not start the next admin section or fix anything until owner directs.

## 7. Exit criteria

- Every planned P0/P1 case executed or explicitly BLOCKED with reason; P2/P3 gaps recorded honestly.
- Every PASS has cited evidence; every FAIL has repro/evidence/severity/layer.
- All Employees mutations DB-verified (rows/constraints/audit/isolation).
- John and Sally reviews returned with per-finding verdicts; disagreements resolved/accepted with reason.
- No code/commit/push/deploy performed; no next section started.
