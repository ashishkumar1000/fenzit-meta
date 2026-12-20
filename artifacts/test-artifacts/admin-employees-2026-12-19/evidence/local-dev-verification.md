# Employees QA Remediation — Local Dev Verification

**Date:** 2026-12-20 (IST)
**Scope:** Fix-first and same-batch/batch findings from `REPORT.md` §5 triage (F-01, F-02, F-03, F-04, F-06–F-12).
**Environment:** Local `fenzit-be` (`bun run start:dev`, `http://localhost:3000/api/v1`) + local `fenzit-web` (`bun run dev --host 127.0.0.1`, `http://127.0.0.1:5173`) with Vite proxy to local BE.
**Safety controls:** Local BE started with `SMS_DELIVERY_PROVIDER=mock` and `CORS_ALLOWED_ORIGINS=http://localhost:5173`; any direct API invite/resend probe sent `X-Client-Channel: dev`. No live SMS provider calls were made in this round. OTP login used the development OTP path (`OTP_DEV_ECHO=true`, master code `1039`).

## Automated checks

| Check | Result |
|---|---|
| `fenzit-web`: `bun run typecheck` | PASS |
| `fenzit-web`: `bun run lint` | PASS (1012 files, no problems) |
| `fenzit-web`: `bun run format:check` | PASS (after formatting touched files) |
| `fenzit-web`: `bun run check:styles` | PASS (339 paired CSS modules) |
| `fenzit-web`: `bun run check:employment-contract` | PASS (contract current) |
| `fenzit-web`: `bun test --timeout=30000` (full suite) | PASS — 4802 tests, 433 files (an earlier full run hit one timing flake on an existing `document.title` assertion in `AdminEmployeeProfilePage.test.tsx`; targeted rerun and full rerun passed) |
| `fenzit-be`: `bun run typecheck` | PASS |
| `fenzit-be`: targeted Jest suites (`invite-member.dto.validation`, `invite-core.28-20`, `members-page-query.dto.validation`) | PASS — 63 tests |
| `fenzit-be`: full Jest suite with higher heap (`NODE_OPTIONS='--experimental-vm-modules --max-old-space-size=8192' node node_modules/jest/bin/jest.js --runInBand`) | PASS — 554 suites, 7428 tests, 0 failures (347.2s) |

## Local end-to-end checks (browser + API)

| Finding | Local verification | Result |
|---|---|---|
| **F-01** whitespace-only invite name | `POST /api/v1/auth/invite` with `name:"   "` and `X-Client-Channel: dev` → `422 VALIDATION_ERROR`, `message:["name must not be blank"]`; no user/membership created. DTO trims `"  Ravi Kumar  "` to `"Ravi Kumar"`; `inviteInTx` also has a defensive 400 guard before any write. | PASS |
| **F-02** non-enrolled Attendance false error | Test Admin opened `QA EMP Active` (`EMP-013`) `?tab=attendance`: `Attendance is not set up for this employee yet.`, `No work timings have been set because this employee is not enrolled for attendance.`, history empty copy `Attendance is not set up for QA EMP Active yet, so there is no attendance history to show.` No false `Assignment date not available.` / load failure; no office read. | PASS |
| **F-03** non-owner admin App access blocked | Test Admin (`EMP-003`, `company_admin`, `isOwner:false`) own profile `?tab=app-access`: all 7 module rows render with Company/On/Off controls (`[role=group]` count 7). `TestOwner` profile remains read-only with owner wording: `TestOwner is the company owner. Their app access cannot be changed here.` | PASS |
| **F-04** pre-armed confirm after reinstate | Test Admin on `QA EMP Active`: Deactivate → Confirm Deactivation → status `Deactivated`; Activate Again → status `Active`; header returns to `Deactivate` with no `Confirm Deactivation`/`Cancel` pair. | PASS |
| **F-06** member denial copy/lost query | Logged in as `Test Employee` (`EMP-004`) and visited `/admin/company/employees` → final URL `/admin/me?denied=%2Fadmin%2Fcompany%2Femployees`; text keeps `You do not have permission to open that page.` with Dismiss; no `Fenzit staff only` wording. | PASS |
| **F-07** Needs Approval badge on ineligible profiles | `TestOwner` and `QA EMP Viewer` profiles show no `Needs Approval for Jobs` badge. (`QA EMP Active` eligible employee retains job badges/actions.) | PASS |
| **F-08** owner labelled Admin in picker/CSV | Manager dialog on `QA EMP Active`: `TestOwner` row reads `EMP-001 · Owner`; `Test Admin` reads `EMP-003 · Admin`. CSV export from Employees list contains owner line `...,"EMP-001","Owner","Active",...` and `Test Admin` line `...,"EMP-003","Admin","Active",...`. | PASS |
| **F-09** `?page=99` URL left stale | Browser navigated to `/admin/company/employees?page=99`; loader redirected to `/admin/company/employees` (address bar canonicalized) and rendered the clamped page. | PASS |
| **F-10** incomplete sort enum error copy | `GET /api/v1/members/page?sort=bad` on local BE → `422` with `sort must be joined_new, joined_old, name_az, name_za, code_az or code_za`. | PASS |
| **F-11** employment server errors lacked field identification | Employment dialog on `QA EMP Active`: typed invalid IFSC `BAD` in Bank, switched to Job, clicked Save. Dialog returned to Bank tab with `Bank, 1 unsaved change, 1 field needs fixing`, inline `IFSC must be 4 letters followed by 7 letters or digits (like HDFC0001234).`, `aria-invalid="true"`, `aria-describedby` includes `-ifsc-error`, focus on IFSC input, footer `Check the highlighted fields and try again.`, and no PATCH sent (stored IFSC remained `HDFC0001234`). Unit tests cover PAN/UAN/ESI/bank/IFSC shapes, real-date checks, 14-year age floor/leap boundary, max lengths, cleared code, join/exit cross-field rules. | PASS |
| **F-12** Assign Job offered on ineligible profiles | `TestOwner`, `QA EMP Viewer`, and invited (`No Write` fixture behavior via code/tests) profiles show no `Assign Job` link; active employee profile retains the link. Ineligible Jobs empty state drops the hidden-button instruction (`No jobs assigned yet.`). | PASS |

## Review-driven follow-up hardening (automated verification)

After the local browser pass, the BMAD/Ponytail/John reviews surfaced additional edge cases. These were fixed and verified with automated tests (no further browser/DB mutation was performed for these follow-ups):

- **F-02:** a `none` roster row with an office is now kept (company attendance kill switch); unenrolled profiles skip the punches read; a failed enrolment/empty history and `history_only` ended-access copy no longer promise future check-ins.
- **F-03:** the read-only gate now keys only on the member's real `isOwner` flag; page-level tests cover both owner and non-owner company admins on the App access tab.
- **F-06:** denied-path matching uses segment boundaries; members denied non-company paths get permission wording while real staff-only pages keep the staff wording.
- **F-07/F-12:** both job badges, Assign Job, and the Jobs-tab empty copy share one active-employee eligibility helper; tests cover non-false `canCreateJobs` on viewer/owner/invited/deactivated members.
- **F-09:** the clamped page is numerically coerced before redirect (no redirect loop on a string page); the stale mock describing the replaced pager behavior was replaced with a realistic clamp redirect test.
- **F-11:** stale server refusals clear on edit; ESI keeps its single live `esiNumberError` check (the unreachable submit channel was removed); tests assert Save disabled/`aria-describedby` summary and join/exit error clearing after correction.
- **F-01/F-10:** invite name DTO also caps at 80 characters (matching dialog/import) and the service guard moved before tenant/country/skill reads; the sort refusal list is derived from the single `SORTS` array and tests all six accepted values.

## Review outcome and deferred non-blocking notes

- BMAD code review lenses (blind-hunter, edge-case-hunter, verification-gap, intent-alignment), Ponytail review, and John PM re-review were run on the remediation batch. Findings were triaged and fixed as above; John's final follow-up verdict is **PASS** for the remediation batch.
- Deferred non-blocking polish/follow-ups (not blocking this batch): full malformed-URL canonicalisation beyond clamped pages; exporting shared cross-field employment/age/leap rules through the generated contract and moving `isRealDay` to a shared date utility; company kill-switch (`attendanceAccess:"none"` with an office) empty-history wording still uses the standard "once … checks in" sentence.
- Employees section sign-off remains gated on the existing residual follow-ups: **INC-01** (owner awareness/cleanup for accidental live SMS and `EMP-010` cleanup decision), **O-06** (>1,000-member scale/pagination evidence), **R-01/R-02** (touch targets, filter-dropdown Escape focus), and the blocked responsive/a11y/platform-admin/import/populated-tables coverage plan.

## Local data hygiene / incidental note (verified read-only in Supabase)

- Local API/UI checks did not create or remove any user, membership, invite, import batch, or SMS audit row. `invite_sms_audit` has **0 rows** since `2026-12-20T00:00:00+05:30`.
- Writes were confined to existing QA fixture `QA EMP Active` (`EMP-013`, `6d420a9c-f3ed-4a63-b8da-ed3720a045bb`) and produced exactly four `audit_log` rows, all by Test Admin (`f9bcc7a1-d976-49f5-bc20-99b3c74159e1`):
  - `2026-12-20T03:07:38.385501Z` — `member.deactivated`
  - `2026-12-20T03:07:40.014682Z` — `member.reinstated`
  - `2026-12-20T03:08:35.476245Z` — `member.employment_update` (`changed_fields: ["ifsc_code"]`; the accidental `HDFC000123B` PATCH)
  - `2026-12-20T03:08:55.007726Z` — `member.employment_update` (`changed_fields: ["ifsc_code"]`; restoring `HDFC0001234`)
- Final fixture row confirmed: `role = employee`, `status = active`, `is_owner = false`, `employee_code = EMP-013`, `ifsc_code = HDFC0001234`, `exit_date = null`.
- During the first F-11 browser check, `browser.fill` appended to the pre-filled IFSC input and the resulting `HDFC000123B` happened to satisfy the IFSC shape, so one PATCH succeeded. The fixture's original IFSC `HDFC0001234` was restored via local API and verified; the corrected check (native input setter) blocked the invalid value with no PATCH.
- Local BE ran against the existing Supabase project with mock SMS provider override; no live SMS audit rows were generated in this round.
- Local servers were stopped after verification (background command timeout/exit); no code was committed during verification.
