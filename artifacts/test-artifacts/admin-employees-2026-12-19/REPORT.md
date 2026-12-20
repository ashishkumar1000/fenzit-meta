# Admin Console — Employees Section: Live QA Report

**Status:** Final after independent evidence-only review by John (BMAD PM) and Sally (BMAD UX); triage folded in §5.
**Plan:** `artifacts/test-artifacts/admin-employees-2026-12-19/PLAN.md`
**Evidence:** `evidence/baseline.md`, `evidence/execution-log.md`, `evidence/employees.csv`, `evidence/fixtures/`
**Environment:** Live `https://console.fenzit.com` + `https://api.fenzit.com/api/v1` (BE `fenzit-be` @ `166ad29`, web @ `c4ee2b3`), Supabase `pnlvreaijzslfymlnoti` (Fenzit-Be), tenant `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`).
**Date:** 2026-12-19 (IST)
**Mode:** Test only — no code edits, fixes, commits, pushes, or deployments. SQL read-only via Supabase MCP; writes only through live UI/API. Single live writer; parallel read-only analysts + reviews.

---

## 1. Executive summary

The **Employees** section was exercised across UI, API, and database: All Employees list/stats/filter/search/sort/paging/CSV, invite/validation/resend negative paths, job-settings UI, profile header and all six tabs (Profile, Jobs, Attendance, Leave, Salary, App access), employment dialog validation/discard/save, reporting-manager dialog, app-access override set/clear, deactivate/reinstate, Bulk Import template/upload/parse/review/remove/undo/confirm/batch/result/history/undo, cross-tenant/role negatives, and DB invariants/audit rows.

**Confirmed findings after independent review (final triage):**

- **F-01 (P2, BE):** `POST /auth/invite` accepts a whitespace-only `name`, creating an invited membership whose user has `name = null` (`No Name` in UI), writing audit, and attempting SMS.
- **F-02 (P2, FE):** Attendance tab for a non-enrolled active member shows misleading failure state (`Assigned Office —`, `Assignment date not available.`, `We could not load the work timings.`) instead of the honest not-set-up state, because `/attendance/enrolments` now lists all tracked active/invited members with `attendanceAccess: "none"`.
- **F-03 (P1, FE):** App access tab wrongly blocks a non-owner `company_admin` ("Their app access cannot be changed here") with no controls, while the backend allows the same write (200) and 28-20 says non-owner admins are configurable like viewers.
- **F-04 (P2, FE):** After deactivating and reactivating an employee, the profile header immediately shows the pre-armed `Confirm Deactivation` + `Cancel` pair instead of the normal `Deactivate` button (stale local confirm state).
- **F-06 (P2, FE copy/access UX):** Member denied owner route gets wrong/stale denial handling: transient banner says `That page is for Fenzit staff only.` (source also redirects members to `/admin/me`, dropping the denied message). Roles spec requires permission wording; denial experience should be coherent.
- **F-07 (P3, FE):** Profile header shows a `Needs Approval for Jobs` badge for the owner and a viewer who cannot create jobs.
- **F-08 (P3, FE copy):** Owner is rendered as `Admin` in the reporting-manager candidate row and CSV Role column while list/profile show `Owner`.
- **F-09 (P3, FE/URL):** `?page=99` renders the clamped page but leaves `page=99` in the address bar.
- **F-10 (P3, BE API copy only):** `/members/page?sort=bad` validation message lists only 3 of 6 valid sort values; not user-facing (UI maps 422 generic). API hygiene, not UX gate.
- **F-11 (P2, FE — added from Sally UX review):** Employment dialog server validation errors show only generic footer `Please correct the highlighted details and try again.` without field-level error, `aria-invalid`/description, section marker or focus; with four sections the user must hunt for the invalid field (WCAG 3.3.1 error identification).
- **F-12 (P2/P3, FE — added from Sally UX review; source + observed header):** `Assign Job` action is shown on owner/viewer profiles; job pickers remain employee-only, so the link lands on the job form with no eligible employee preselected and no explanation. Hide/disable with reason or explain hand-off.

**Rejected as defects / accepted owner decisions (do not report as bugs):**

- **F-05** owner profile showing Deactivate and surfacing backend `409 OWNER_PROTECTED` is **accepted by owner decision 28-5 D11** ("leave the button; show the BE message verbatim"). Initial plan expectation was stale; triage corrected. Optional P3 UX enhancement only if owner reopens.
- **O-05** removed-member `GET /members/:id/employment` staying readable is **intentional per plan 23-1** (historical employment/payroll records; same-tenant `member.employment` only). Not a privacy regression; no change needed unless owner changes retention policy.

**Open observations / decisions needed:**

- **O-06 (source risk, NEEDS-EVIDENCE):** `listCompanyMembers` uses an unpacked Supabase select; >1,000 members could hit the default row cap (list/stats/export/directory etc.). Not live-verified; schedule pagination check before scale. P1 at scale, not current gate blocker.
- **O-07 (resolved by review):** Routing inconsistency explanation: both employee/viewer are redirected through `/admin?denied=...`; `AdminHome` then redirects console role `member` to `/admin/me` and drops `?denied=`, so the denial message is lost (employee capture was transient). Folded into **F-06**; product decision: restore explicit permission message or accept silent `/admin/me` redirect; wrong `Fenzit staff only` copy still needs correction.
- **R-01 (M-03, NEEDS-EVIDENCE):** Source CSS shows several touch targets below 44 px standard (chips 32px, dropdown options 36px, table action chips 32px, name/sort links ~24px); cannot measure at coarse pointer because viewport control is absent. Verify/fix in responsive pass.
- **R-02 (M-04, NEEDS-EVIDENCE):** `ConsoleFilterDropdown` Escape closes via state without explicit focus restoration to trigger (source-inspected); live test attempt blocked by harness click issue. Add to keyboard follow-up.
- **INC-01 (QA process incident):** Two accidental live SMS sends occurred during pre-fixture validation/permission probes without `X-Client-Channel: dev` (EMP-010, EMP-011); both `invite_sms_audit.outcome='sent'`. One number `9876543210` is a plausible real external number — do not assume non-production. Owner must be informed; assess SMS consent/cleanup and enforce dev-header guardrail before next live pass. Disclosed in §6.

**What passed (evidence in `evidence/execution-log.md`):** list stats/rows/search/filter/sort/pager/URL fallbacks, CSV export content/BOM/whole-team behavior, invite validation boundaries (negative API + UI), job settings UI save + DB/audit, employment dialog discard/validation/valid save + DB/audit, manager change + DB/audit, app access override set/clear + DB/audit, deactivate/reinstate writes + DB/audit, unknown profile/batch error states, populated profile tabs (TestTech attendance/salary; Test Employee leave), owner not-tracked notes, Bulk Import end-to-end happy path with skipped row, failed-rows download, history and undo reversal with full DB/audit verification, parsed-file error codes, pagination with temporary 11-member fixture and removal, Lighthouse accessibility/best-practices/SEO 1.0 on list/profile/import pages.

**Explicitly not executed / blocked (acknowledged by both reviewers):** responsive widths 360/390/768/1280, 200% text/zoom, forced-colors/dark-mode/touch-target measurement (built-in browser has fixed viewport, no resize/emulation tool); real SMS-sent UI happy path (avoided for cost/safety; tested via API dev header + negative paths); signed-out cold redirect and session-expiry/401 live; platform-admin credential flows; import XLSX upload/parser, review cell edit/revalidate, Send now SMS, idempotency replay/race, rate-limit 30/min, interrupted/sweeper polling; populated profile tables (0 jobs/0 leave requests/empty punch history in tenant; only empty states for Jobs/Leave history; populated salary/payslip and attendance office/timings observed); >1,000-member tenant cap; email login paths; other admin sections. Details in §4 and 5.

---

## 2. Findings (evidence-backed)

| ID | Draft severity | Layer (owner by root cause) | Title | Observed / reproduction | Expected (oracle) | Evidence |
|---|---|---|---|---|---|---|
| F-01 | P2 | BE (`InviteMemberDto` / invite core) | Invite accepts whitespace-only name | `POST /auth/invite` with `{name:"   ", countryCode:"+91", phoneNumber:"0000000000"}` → 201; membership EMP-010 created status `invited`, `users.name = null`; list renders `No Name`; audit `member.invite`; invite SMS audit `sent`. | Non-blank name required after trim; refuse whitespace-only name with plain validation error; no identity/membership/SMS. | API probe + DB rows `EMP-010`, `invite_sms_audit` `931c6cf7…`; list row `? No Name`. |
| F-02 | P2 | FE (`employeeProfileLoaders` / `ProfileAttendancePanel`) | Non-enrolled member attendance tab shows false failure state | Open `QA EMP Active` profile → Attendance: `Assigned Office —`, `Assignment date not available.`, `Work Timings: We could not load the work timings.` BE `GET /attendance/enrolments` returns 8 tracked rows; QA EMP Active has `attendanceAccess:"none", attendanceStartDate:null, officeId:null`. Panel only shows "not set up" when `enrolment.data === null`, but loader treats every roster row as non-null assigned enrolment. | Show "Attendance is not set up for this employee yet." and "No work timings have been set because this employee is not enrolled for attendance." (or equivalent honest not-enrolled state), no false load error. | UI text capture on `?tab=attendance`; API response; `ProfileAttendancePanel.tsx` branches; `employeeProfileLoaders.ts` enrolment find. |
| F-03 | P1/P2 | FE (`ProfileAppAccessPanel`) | Non-owner company_admin app access wrongly blocked | Test Admin (`company_admin`, `isOwner=false`) own profile → App access shows only `Test Admin is a company admin. Their app access cannot be changed here.`; no module controls. API `PUT /members/<TestAdmin>/app-modules {moduleKey:"create_jobs",enabled:null}` returned 200 (and BE allows non-owner admins; plan 28-20 keys exclusions on `is_owner`, not role). | Show per-person module controls for a non-owner admin (same as viewer/employee), or if product intends otherwise, align BE/copy/plan. | UI capture `?tab=app-access`; API response 200; `as-is` source; plan-28-20 rule 7/§6. |
| F-04 | P2/P3 | FE (`AdminEmployeeProfilePage` local state) | Deactivation confirm stays pre-armed after reinstate | As Test Admin on `QA EMP Active`: Deactivate → Confirm Deactivation → status Deactivated; Activate Again → status Active; header immediately shows `Confirm Deactivation` + `Cancel` (instead of `Deactivate`). Reload fixes. | After reactivation the normal `Deactivate` button appears; confirmation requires a fresh first click. | UI capture after reactivate; DB status active; audit `member.deactivated`/`member.reinstated`; `confirmDeactivate` state not reset on status change. |
| F-05 | **REJECTED — accepted 28-5 D11** | FE (accepted behavior) | Owner profile shows Deactivate; backend refusal message shown | TestOwner profile viewed by Test Admin shows `Deactivate`; confirm → inline alert `The owner can't be removed or changed. Contact Fenzit support to change the owner.`; DB remains active. | Owner decision 28-5 D11 (2026-12-03): leave the Deactivate button on the owner profile as is; show backend 409 `OWNER_PROTECTED` message verbatim. Initial plan expectation was stale. Optional P3 enhancement only if owner reopens. | UI capture + alert; plan-28-5 D11; DB active. |
| F-06 | P2 | FE copy/UX (`AdminPage.tsx` + member-route flow) | Denial copy/experience wrong or dropped for employees/viewers | Signed in as Test Employee, navigate `/admin/company/employees` → transient `/admin?denied=...` rendered `That page is for Fenzit staff only.`; source shows both member roles are then sent to `/admin/me`, dropping `?denied=`. | Roles spec decision 18 requires employee/viewer to see permission wording; do not tell an employee it is Fenzit-staff-only; decide whether to show explicit denial then destination or redirect silently and remove wrong banner. | Access-gate UI probe; `AdminPage.tsx:620-628,863-865`; roles spec. |
| F-07 | P3 | FE (`AdminEmployeeProfilePage` badges) | `Needs Approval for Jobs` badge shown for non-job-creating roles | TestOwner profile and QA EMP Viewer profile display `Needs Approval for Jobs`; list Job settings cells show `—`; `jobApprovalRequired` default true and badge not gated by `canCreateJobs`/employee role. | Show job-approval badge only when the person can create jobs and approval is required; otherwise omit. | UI text headers on both profiles vs list rows/cells. |
| F-08 | P3 | FE copy (`ManagerPicker`, `EmployeesExport`) | Owner labelled Admin in picker/export | Manager picker row reads `TestOwner | EMP-001 · Admin`; CSV Role column `"Admin"` for TestOwner while list/profile pill reads Owner. | Owner label rule 28-5 D10: real owner should read Owner wherever role/owner designation shown; use owner-aware label helper. | Manager dialog snapshot; `evidence/employees.csv`; UI list/profile Owner pill; plan-28-5 D10. |
| F-09 | P3 | FE URL state (`EmployeesPager`/loader) | Out-of-range page remains in URL | `/admin/company/employees?page=99` renders clamped page 1 (footer `Showing 1 to 5 of 5 employees` at baseline; pager 1 active) but URL stays `?page=99`. | Normalize address to clamped page or visibly indicate invalid page; share/refresh should not show lying URL. | UI/API state; API response `page:1`; URL `page=99`. |
| F-10 | P3 (API copy only; not UX gate) | BE validation copy (`MembersPageQueryDto`) | Incomplete enum list in sort error | `GET /members/page?sort=bad` → 422 `sort must be joined_new, joined_old or name_az` (omits code_az etc.; UI maps generic). | List all valid values or use a generic "Choose a valid sort" copy. API hygiene only; console never sends invalid sort. | API probe output; enum source has 6 values. |
| F-11 | P2 | FE (`EmploymentForm`) | Employment server validation does not identify/highlight field | Bank tab IFSC `BAD` → Save → PATCH 422 → footer alert `Please correct the highlighted details and try again.`, value retained, no field error, no section marker/`aria-invalid`/focus; only mounted section shown. | Mark invalid field(s)/section, set `aria-invalid`/`aria-describedby` (or surface field message), focus first error; align copy with actual highlighting. | UI capture; source `EmploymentForm.tsx`; WCAG 3.3.1. |
| F-12 | P2/P3 | FE (`AdminEmployeeProfilePage` action eligibility) | Assign Job offered on owner/viewer/non-employee profiles | Header `Assign Job` link appears on TestOwner and QA EMP Viewer profiles; link targets `/admin/company/jobs/new?technician=<id>`; job pickers remain employee-only (accepted) so ineligible person cannot be preselected and no explanation is shown. | Hide/disable with plain reason for ineligible roles, or explain hand-off; keep accepted employee-only picker rule. | UI header text for owner/viewer; source `AdminEmployeeProfilePage`/`meCreateJobLoader`; accepted 28-20 note. |

**Non-finding risk noted for reviewer assessment (not claimed as defect):** CSV phone cells start `+91 ...` and are not passed through `guardFormula`; actual Excel formula behavior was not verified. Import rate-limit is in-memory per process (source); not exercised. `listCompanyMembers` unpaged read (O-06).

---

## 3. DB / API integrity verification (summary)

- **Invite/lifecycle:** `employee_sequences.last_seq` advanced 9→15; codes EMP-010..EMP-015 minted once; accidental whitespace invite EMP-010 + No Write EMP-011, QA fixtures EMP-012 Viewer, EMP-013 Active, EMP-014/015 Page temps (removed), import QAIMP001/002 (removed by undo). No duplicate live membership for same user; FKs/unique constraints held.
- **Job settings:** `membership_app_modules(create_jobs=true)` for EMP-013; `memberships.job_approval_required=false`; effective view true; audit `member.job_settings_change` old/new values, no PII.
- **Employment:** `memberships` required fields persisted exactly; PAN normalized uppercase; audit changed_fields names only (no PAN/DOB/bank values); invalid IFSC did not write (single valid employment audit entry).
- **Manager:** `manager_id` changed TestOwner→Test Admin user id; audit `member.manager_change` old/new ids only; header chain updated.
- **App access:** override set (`enabled=false` then `null`) with updated_by/audit old/new; cleared row deleted, effective fallback true.
- **Deactivate/reinstate:** status transitions and audit `member.deactivated` / `member.reinstated`; owner probe refused with DB unchanged.
- **Import batch:** batch `c7aaa3cf…` done → undone; counts 3 total, 2 created, 1 skipped, 0 failed; rows preserved statuses/issue/sms_status `not_sent`; memberships invited then removed; audit `member.import`, per-row `member.invite` source import, `member.remove via import_undo`, `member.import_undo {removed_count:2}`. All-or-nothing undo verified through UI; row counts reconcile.
- **Audit/RLS:** read-only schema verified audit_log append-only trigger, FKs, unique constraints, employee_import_batches one-running partial unique, sequence/audit counts; no direct SQL writes made except none (all writes via UI/API).
- **Final tenant counts:** employee_import_batches=1 (undone), employee_import_rows=3, audit_log=103, invite_sms_audit=7, invite_sms_counter=2, membership_app_modules override=1, last_seq=15; visible team 9 (active 6, invited 3, deactivated 0), removed rows 4 hidden.

---

## 4. Execution coverage ledger

See `evidence/execution-log.md` for complete per-check evidence, expected/provenance and exact UI/API text. Summary by planned area:

| Plan area | Coverage status |
|---|---|
| Access/roles/tenant isolation | Mostly executed: employee/viewer UI gates, employee/viewer/owner API role matrix, cross-tenant read/write negatives, owner protections, self action refusals, removed empirical checks. **Not executed:** signed-out cold redirect, platform-admin credentials/routes, full disabled-user flow, >1,000-member cap. |
| All Employees list/stats/filter/search/sort/pager/URL | Executed broadly: baseline stats/rows; search (name/code/phone/spaces/%/_/XSS probe); status/role/jobSetting/sort combos via UI and URL; clear-all; header sort + aria-sort; rows/page; invalid Go to Page; page=99 clamp; 11-member page 2 fixture; unknown/bogus params fallback; empty/no-match/loading skeletons; icon/avatar/manager/joined rendering. **Not executed:** actual empty tenant with 0 employees; 50/page; loading network-throttled skeleton capture; 360/390/768 zoom. |
| CSV export | Executed: download file, BOM, exact columns/rows/IST dates, filtered view whole-team behavior, protected text guard source, error/busy from code review. **Not executed:** real Excel/Sheets formula execution for phone/formula cells, 401/500 export failure UI live. |
| Invite/resend/SMS | Executed: dialog validation/cancel/reset/manager picker/focus; API invalid DTO matrix; duplicate/role/manager negative; success via dev header fixtures; resend active/unknown/malformed/foreign refusals; DB/audit/sequence. **Not executed:** UI invite submit live success with real SMS (mocked not run, intentionally avoided); resend SMS cap 5/hour and 429 UI; idempotency resend live; platform staff phone rejection API. |
| Job settings | Executed: dialog states/hints/disabled reasons; toggle create+approval; save success/close; list chip refresh; DB/audit; API invalid targets/body/foreign. **Not executed:** all four toggle combination matrix live, concurrent two-admin race, stale refusal. |
| Profile header/tabs/actions | Executed: header/tabs/titles/URLs for QA EMP Active, Job/Attendance/Leave/Salary/App access/Profile states; TestTech populated attendance/salary; TestEmployee leave; owner not-tracked notes; unknown/malformed profile; no console errors. **Not executed:** profile owner App access (API allows read; not UI opened), Test Admin own Profile delete self not shown (not tested), all 40 G-matrix cases. |
| Employment dialog | Executed: load, section rail keyboard, invalid IFSC server error, discard guard, valid multi-field save, DB/audit, Master Record refresh, missing banner, focus return. **Not executed:** every field boundary live (PAN/UAN/bank/ESI/date/DOB ranges), concurrent duplicate code conflict, stale 409, offline/5xx, copy-buttons/clipboard success. |
| Manager/reporting | Executed: open, existing candidates, unchanged Save disabled, select Test Admin, save, success, header chain, DB/audit, owner candidate labeled Admin. **Not executed:** direct manager refusals via UI (API refusals tested: self, owner target, bad UUID, foreign, missing, invited), staged reparent confirm, clearing to default, depth 20/21/cycle. |
| App access | Executed: viewer/active module rows, set Off override, clear to Company, DB/audit/UI Saved, non-owner admin blocked defect, owner write API 400, unknown module 422, foreign 404. **Not executed:** all 7 modules toggled individually, invited/deactivated target UI, app module global disabled copy. |
| Bulk Import | Executed: upload page/empty history, template UI+API, wrong type client refusal, valid mixed CSV parse/review/remove/undo/confirm Send later/commit 202/batch progress→done result/failed-rows download/undo reversal/history reversed state, parse API error codes, DB/audit/rows. **Not executed:** xlsx upload (only CSV), large/500-row/5MB boundary live, malformed xlsx/zip/old template/unknown-column/long-cell xlsx, review cell edit + revalidate debounce, filter chips beyond Errors/All, leave/discard prompts live, idempotency replay/race, rate-limit, running/interrupted/sweeper polling, cross-tenant batch access API (source-scoped + unknown tested), batch poll failure. |
| A11y/responsive | Executed: Lighthouse 1.0 a11y/best-practices/SEO on list/profile/import; keyboard shortcuts/dialog focus/rail keyboard; labels/aria/roles; rendered copy check 0 `Technician` on list/profile/import. **Blocked:** 360/390/768/1280 visual widths, 200% zoom/text-spacing, forced-colors, reduced-motion, touch target measurement (source risk R-01), full screen-reader/keyboard matrix, filter-dropdown Escape focus (R-02). |
| Auth cold/session & platform staff | **Not executed:** signed-out cold redirect (P0 ACC-01), session expiry/401, disabled user flow, platform-admin permissions/console (no credential). John required these cheap P0/P1 auth checks before final sign-off. |

**Reviewer-identified residual risks:**
- **Bulk Import** is the largest unverified area: only CSV + Send later + happy path/undo + limited invalid parse paths; XLSX upload/parser, review cell editing/revalidate, Send now SMS, idempotency replay/race, rate limit, interrupted/sweeper, and unsaved-navigation guard remain unexecuted live.
- **Populated profile tables** remain thin: tenant has 0 jobs, 0 leave requests and empty punch history; Jobs table, Leave requests table, punch/late rows and month navigation were observed only as empty states (salary/payslip and office/timings populated data were verified).
- **Responsive/a11y is honestly blocked, not passed.** Lighthouse 1.0 at desktop + manual keyboard checks do not replace 360/390/768/1280, 200% zoom/reflow, forced-colors and screen-reader passes.
- **Scale:** O-06 (unpaged `listCompanyMembers`) not executable without a >1,000-member fixture.

**Bottom line:** this is a wide functional/API/DB pass with an explicit blocked/residual list; both reviewers agree the section is **not clean** and must not be signed off as exhaustively verified until the fix-first items and an accepted follow-up plan for blocked coverage are handled.

---

## 5. Independent review

### John — BMAD Product Manager lens
Verdict: **FAIL / fix-first — do not call Employees clean yet.** Confirmed F-01, F-02, F-03, F-04, F-06, F-07, F-08, F-09, F-10. Rejected **F-05** (accepted owner decision 28-5 D11: keep Deactivate on owner profile and show backend `OWNER_PROTECTED` message verbatim) and **O-05** (plan-23-1 intentionally reads employment records any status for historical payroll/statutory record keeping, same-tenant `member.employment` only). Resolved **O-07**: both employee/viewer route through `/admin?denied=...`, then `AdminHome` redirects console-role member to `/admin/me` dropping `?denied=`; real issue is lost/wrong denial messaging (fold into F-06), not inconsistent routing. Kept O-06 as NEEDS-EVIDENCE source risk (P1 at scale, not current gate blocker). Flagged Bulk Import, populated profile tables, cold auth/session, disabled-user/platform-admin, and responsive/a11y as material residual gaps; raised INC-01 as a QA-process incident needing owner awareness because `9876543210` is plausibly external.

Blocking set per John: **F-03 (P1), F-02 (P2), F-01 (P2), F-04 (P2)**. Batch next: F-06, F-07, F-08, F-09, F-10; ledger O-06, INC-01.

### Sally — BMAD UX Designer lens
Verdict: all except one confirmed. F-01..F-09 confirmed (severities: F-03 P1; F-01/F-02/F-04/F-05/F-06 P2; F-07/F-08/F-09 P3). **F-10 rejected as user-facing UX defect** — API hygiene P3 only (not reachable in UI). Added **M-01/F-11** (P2, employment errors say "highlighted details" without highlighting/identifying/focusing field — WCAG 3.3.1; fix now), **M-02/F-12** (Assign Job shown on non-employee profiles; picker is employee-only; needs quick live confirmation — observed link on owner/viewer header + source), **M-03/R-01** touch targets below 44px (source-likely, needs coarse-pointer verification), **M-04/R-02** filter dropdown Escape likely loses focus (needs keyboard pass), and export label clarity/accepted whole-team scope note. Required follow-up for responsive/a11y sign-off: 360/390/768/1280, 200% zoom/reflow, 44px targets, 16px inputs, forced-colors/reduced-motion, full keyboard/screen-reader states (filter dropdowns, dialogs, import editor/leave, announcements), contrast, zero-team/loading/error/retry, long names, exported CSV opened in spreadsheet.

### Triage decisions

| Item | Final disposition | Severity | Owner layer |
|---|---|---|---|
| F-01 whitespace-only invite name | Confirmed; fix first (BE trim/reject; cleanup decision for EMP-010). Already ledgered as pre-existing W4 in deferred-work. | P2 | BE |
| F-02 non-enrolled Attendance false error | Confirmed; fix first (use `attendanceAccess:"none"`/missing office, align history copy). | P2 | FE |
| F-03 non-owner admin App access blocked | Confirmed; fix first (gate on `isOwner`, not role; replace test that encoded wrong rule). | P1 | FE |
| F-04 pre-armed Confirm Deactivation after reinstate | Confirmed; fix first (reset confirm state on status change). | P2 | FE |
| F-05 owner Deactivate button | **Rejected — accepted 28-5 D11**; correct plan expectation; optional P3 enhancement only if owner reopens. | — | — |
| F-06 denial copy/experience | Confirmed; fix in access-gate batch (employee/viewer permission wording; decide explicit denial vs silent `/admin/me`; remove transient "staff only"). | P2 | FE |
| F-07 Needs Approval badge on owner/viewer | Confirmed; batch polish. | P3 | FE |
| F-08 Owner labelled Admin in picker/CSV | Confirmed; batch copy consistency (28-5 D10). | P3 | FE |
| F-09 page=99 URL retained | Confirmed; batch URL normalization. | P3 | FE |
| F-10 incomplete sort error enum | Confirmed API copy only; batch API hygiene, not UX gate. | P3 | BE |
| F-11 employment error lacks field identification | Confirmed from live evidence + source (Sally finding M-01, accepted by lead); fix alongside profile validation. | P2 | FE |
| F-12 Assign Job on ineligible profile | Confirmed from observed owner/viewer header + source; hide/disable with reason or explain handoff; keep accepted employee-only picker. | P2/P3 | FE |
| O-05 removed-member employment read | **Rejected as defect — intentional plan 23-1 historical record access (same-tenant admin permission only).** | — | — |
| O-06 unpaged listCompanyMembers | Needs evidence; schedule safe large-team/paging check before scale. | P1 at scale | BE |
| O-07 routing difference | Resolved to lost denial message/wrong copy → folded into F-06; product decision on desired denial UX. | — | FE |
| R-01 touch targets <44px | Needs coarse-pointer live measurement; source-likely standard violation; include in mobile/a11y fix batch if confirmed. | P2 if confirmed | FE |
| R-02 filter dropdown Escape focus | Needs live keyboard confirmation; add focus return if confirmed. | P2 if confirmed | FE |
| INC-01 accidental live SMS | QA process incident; owner awareness and guardrail required before next live pass; assess cleanup. | P2 process | QA |

**Lead decision:** Final gate is **FAIL / fix-first**. Blocking before Employees sign-off: **F-03, F-02, F-01, F-04**. Fix in the same remediation batch if owner agrees: **F-11, F-06, F-12**. Batch later: **F-07, F-08, F-09, F-10**. No code changes performed. Do not start another admin section until owner directs; owner should also decide acceptance of blocked coverage or schedule a targeted follow-up (XLSX import/review edit, populated profile tables, cold auth/session, responsive/a11y device pass, scale pagination).

---

## 6. Test data created / incident disclosure

| Fixture | Code | Phone | Final state | Notes |
|---|---|---|---|---|
| Accidental whitespace invite | EMP-010 | +91 0000000000 | employee, invited | Created during API negative probe without dev header; name null; **live SMS audit outcome sent**; exposes F-01. |
| Accidental permission probe | EMP-011 | +91 9876543210 | employee, invited (name `No Write`) | Created during owner permission probe; **live SMS audit outcome sent**. |
| QA EMP Viewer | EMP-012 | +91 9999900051 | viewer, active | Dev-channel invite 201 `skipped_dev_client`; OTP activated; used for viewer UI/API; no overrides final. |
| QA EMP Active | EMP-013 | +91 9999900052 | employee, active | Dev-channel invite; OTP activated; job settings override `create_jobs=true`; manager Test Admin; PAN `ABCDE1234F`, designation `QA Field Lead`, dept `Field Ops`, bank/IFSC set; deactivated + reinstated. |
| QA Import One / Two | QAIMP001 / QAIMP002 | 9999900061/62 | removed | Created by UI Bulk Import, mode later; undo reversed batch (`c7aaa3cf…`); rows/memberships/audit retained. |
| QA Page One / Two | EMP-014 / EMP-015 | 9999900071/72 | removed | Dev-channel invites for pagination test; removed via API DELETE 204; audit `member.remove`. |

- No hard deletes / no SQL writes were performed. No test data restored to baseline except deactivation (reactivated); QA fixtures remain in tenant for audit/traceability. Owner/TestAdmin/TestTech/TestEmployee baseline fields unchanged.
- **INC-01:** two unintended live SMS sends happened in the first API validation/permission probe batch before the dev-header rule was enforced. Both were recorded `sent` by provider audit. **Correction from PM review:** `9876543210` is a plausible real external number, not safely assumed non-production. No further non-dev invites were made. This is a QA process incident, not a product defect; owner awareness, possible consent/provider-log implications, fixture cleanup decision, and a dev-header QA harness guardrail are required. Treat as P2 process incident (raise if a real external recipient received it).

---

## 7. QA gate / recommendation

**Gate: FAIL / fix-first — Employees section is not clean and not exhaustively verified.**

- **Block sign-off and fix first:** F-03 (P1 FE), F-02 (P2 FE), F-01 (P2 BE), F-04 (P2 FE).
- **Fix in the same remediation batch (recommended before moving on):** F-11 (P2 FE employment error identification), F-06 (P2 FE denial copy/experience), F-12 (P2/P3 FE Assign Job availability).
- **Batch next:** F-07, F-08, F-09, F-10 (P3 copy/UI/URL/API hygiene).
- **Rejected/accepted, no change:** F-05 (28-5 D11), O-05 (plan-23-1 historical employment read).
- **Follow-up/owner decisions:** INC-01 SMS incident and QA guardrail; O-06 scale pagination risk; R-01/R-02 responsive/touch/keyboard verification; residual coverage gaps (XLSX import/review edit, populated profile tables, cold auth/session, platform-admin matrix, responsive/a11y device pass).
- **No fixes, commits, pushes or next-section work performed.** Awaiting owner direction; do not mark Employees complete until the blocking fixes and an accepted follow-up plan exist.
