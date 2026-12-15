# Feature truth matrix: what fenzit.com may say

Author: John (PM). Date: 2026-12-15. Status: draft for owner review. No code was changed.

Sources: research reports A to F in `research/`, `sprint-status.yaml` (S:line), and my own code checks. Items I re-checked in code myself are marked [V]. Evidence paths: app = `workspace/core/frontend/fenzit-app/src/`, BE = `workspace/core/backend/fenzit-be/src/`, web = `workspace/core/frontend/fenzit-web/src/`. Line numbers come from the reports unless marked [V].

Rules this matrix follows (owner decisions). Positive-only means no gaps, limits or "not yet"; "only" and "no" are allowed in trust lines the code proves (F17, F82, F86). No timing claims ("in a minute", "in a day"):
- Website copy shows only positive, proven items. A feature needs code or sprint proof to be claimable.
- "MAY CLAIM" values: **yes** = safe to publish now; **yes-confirm** = proven in code, but one owner check is needed first (the check is named in the Notes column or in the epic's open questions); **no** = do not put it on the site.
- "Who" = O (owner), E (employee), M (employee who leads a team).
- Pages: HOME, FEAT (features), ATT (attendance), PAY (new payroll page), PRICE, DEMO, DL (download), DATA (data safety), UC (use-case pages), PART (partners).

## Part 1. Verdicts on the seven conflicts (with evidence)

| # | Question | Verdict | Evidence |
|---|---|---|---|
| 1 | Trial length | **180 days.** Backend, migration and app agree. The "90" in the Play draft and the old spec is stale. An older migration (90 days) was replaced by the 180-day one. The app text "180 days" is typed in the app; the end date comes from the server. | BE `auth/auth.service.ts:707` [V] ("trial runs 180 days"); `supabase/migrations/20261201000001_trial_180_days_and_welcome.sql:34-35` [V] (`interval '180 days'`); older `20261109000001_app_roadblocks_validity_and_config.sql:24` [V] (90, superseded); app `features/trial/TrialWelcomeModal.tsx:99,106` [V]; Play draft `play-listing/listing-copy.md:36-38` (90, stale). Website may say "180 days free" (decided by John: one constant). Build it from ONE constant so it changes in one place. |
| 2 | Offline | **Not shipped. Do not claim.** The backend has a delta-sync endpoint, but the app never calls it. The app blocks a check-in or a job step when there is no network. The offline queue was deferred by the owner. | BE `sync/sync.controller.ts:22-45` [V] (POST /sync, `job.sync`); app grep for `/sync`, `lastSyncedAt` = zero hits [V]; app `features/attendance/today/useCheckInOut.ts:378-380` [V] (offline message, no queue); `features/technicianApp/useWorkflowAdvance.ts:184` [V] ("EPIC4: enqueue here ... until the offline queue exists"); S:83-89 (Epic 8 deferred 2026-09-11). Report C row "offline sync shipped" is wrong for the app. New copy simply says nothing about offline; the old "Not yet" FAQ is removed. |
| 3 | Payslip PDF | **App: yes. Web: no.** Employees download their payslip PDF in the app (locked months only). The backend can make a PDF for owners too (`POST payslips/:membershipId/:month/pdf`), but the web console has no button for it. Owners on the web get a payslip breakup per employee, the salary Excel workbook and the ESI file. | App `features/payslips/PayslipDetailScreen.tsx:2,10-11,93-98` [V], `usePayslipDetail.ts`; BE `payroll/payroll-payslips.controller.ts:138,176` [V]; web: grep for "pdf" in payslip and employee-profile files = zero hits [V] (`features/admin/payslipBreakup.ts`, `components/employee/`). |
| 4 | iOS | **iPhone app is real.** The site already links the App Store (`appStores.ts:15-16`: "live since 2026-11"). PRODUCT.md "android only" and the old spec "never mention iOS" are stale. One doubt: the sprint log said iOS 1.4.11 was "Waiting for Review" on 2026-12-02 (D:1767-1782). Owner confirmed on 2026-12-15 that both apps are public. | web `config/appStores.ts:15-16` [V]; app iOS target `ios/FenzitApp.xcodeproj/project.pbxproj:294-305`; CI `.github/workflows/ios-release.yml`. Default: say "Android and iPhone". |
| 5 | Server numbers | See Part 2, "Numbers allowed in copy". | Verified in code [V]. |
| 6 | WhatsApp | **UPDATED 2026-12-15: owner confirmed +91 92792 30451 is on WhatsApp. A "Chat on WhatsApp" link (`https://wa.me/919279230451`) is allowed as a contact option, stored in `contact.ts`. No WhatsApp FEATURE exists.** Earlier finding: no WhatsApp number was in the site config `contact.ts` has one phone (+91 92792 30451), one email and three social links only. The chat link is a contact channel only. WhatsApp may appear only as the old habit that Fenzit replaces (existing problem lines), never as a Fenzit feature (no WhatsApp payslips, alerts or reports). | web `config/contact.ts:5-12` [V]; app and BE grep for WhatsApp = zero hits (B:135, C:151). |
| 7 | Security and data-safety copy | Existing pages claim no certificate, which is good. Several sentences are too strong or unverifiable. See Part 3. | web `pages/legalCopy.ts:179-224` [V]; `pages/InfoPages.tsx:10-40`; `features/landing/components/Trust.tsx:13-29`; BE caveats C:17. |

## Part 2. The matrix

### 2.1 Sign-in and setup

| ID | Feature | One-liner for the website | Who | Evidence | Status | MAY CLAIM | Pages |
|---|---|---|---|---|---|---|---|
| F01 | Phone number and SMS code sign-in | "Sign in with your phone number and a 4-digit code. There is no password to remember." | O,E | app `features/auth/constants.ts:7-8`; BE `auth/auth.controller.ts:46,85`; `auth.service.ts:73-76` [V] | Shipped | yes (say "4-digit code", no other OTP numbers) | HOME, FEAT, DATA, DL |
| F02 | Invite employees by SMS with the app link, resend | "Add an employee by phone number. They get an SMS with the app link." | O | app `features/technicians/inviteSms.ts:1-14`; BE `auth.controller.ts:197`, `common/constants/sms-templates.ts:44`; web `features/admin/components/AddEmployeeDialog.tsx:47`; S:447-463 | Shipped (live 2026-11-17) | yes | HOME, FEAT, DL |
| F03 | Bulk add employees from Excel or CSV, review, undo | "Add up to 500 employees from one Excel file. Check the list before you confirm. Changed your mind? Undo the whole upload." | O | BE `members/import/employee-import.columns.ts:10-11` [V] (500 rows, 5 MB); web `features/admin/employeeImport/*`; S:622-631 | Shipped | yes | FEAT, HOME |
| F04 | Bulk add customers from Excel | "Bring your customer list in from Excel." | O | BE `customers/import/import-rows.types.ts:2` (500); web `features/admin/bulkImport/*`; S:445 | Shipped | yes | FEAT |
| F05 | Pick your kind of business from a ready list | "Tell us your kind of work from a ready list. AC, plumbing, cleaning, pest control, solar and many more." | O | BE `supabase/migrations/20261107000013_edit_profile_company_avatar.sql:30-60` [V] (32 rows at review time; never publish a count); app `features/auth/screens/ProfileScreen.tsx:23-25` | Shipped | yes (no number; the count can change) | HOME, UC |
| F06 | Attendance setup wizard | "A short guided setup: office, timings, weekly off, holidays, employees." | O | app `features/attendance/setup/SetupWizardScreen.tsx:1-10` | Shipped | yes | ATT, HOME |
| F07 | Owner "Getting started" checklist | Not a headline. | O | app `features/home/components/GettingStartedCard.tsx` | Shipped | yes (minor) | FEAT |
| F08 | Company profile and logo | "Put your company name and logo on your account." | O | BE `company/company.controller.ts:37-103`; web `features/admin/settings/ProfileBrandCard.tsx`; S:659-662 | Shipped | yes (minor) | FEAT |
| F09 | Owner decides what each employee sees in the app (7 switches, per company and per person) | "Choose what your employees see in the app. Turn leave, payslips, month view or job creation on or off, for everyone or for one person." | O | app `services/resources/appModules.ts:21-45`; BE `app-modules/app-modules.types.ts:13-21`; web `features/admin/settings/EmployeeAppTab.tsx`; S:639-650 | Shipped | yes | FEAT, HOME, PAY |
| F10 | "Reports to" line, team lead approves leave and jobs for their team | "Name a team lead for each person. Leads approve leave and jobs for their own team." | O,M | app `features/team/YourTeamScreen.tsx:1-16`; BE `members/members.controller.ts:163`; web `features/admin/components/employee/ManagerDialog.tsx`; S:500-511 | Shipped | yes (call the person a "team lead"; there is no separate login role) | FEAT, ATT |
| F11 | Fixed roles in the system: company admin (the owner), employee, viewer (view-only), plus a platform role for Fenzit staff | "Give someone view-only access when they should look but not change." | O | BE `common/enums/role.enum.ts:7-11` (platform_admin, company_admin, employee, viewer); bulk import role column `employee-import.columns.ts` [V] | Shipped (role pick is in import and profile; the web invite dialog has no role choice) | yes-confirm (check the exact web path before claiming) | FEAT |

### 2.2 Attendance

| ID | Feature | One-liner | Who | Evidence | Status | MAY CLAIM | Pages |
|---|---|---|---|---|---|---|---|
| F12 | One-tap check in and check out; the phone's location is checked against the office at the moment of the tap | "Employees tap Check in. Fenzit checks their phone's location against your office." | E | app `services/location/attendanceLocation.ts:43-59`, `features/attendance/today/PunchButton.tsx`; BE `attendance/me-attendance.controller.ts:95,133` | Shipped | yes. Do NOT say "the button stays locked until inside" (stale: app stopped pre-blocking on 2026-11-10, `attendanceTodayModel.ts:6-12`; the server decides) | HOME, ATT, UC |
| F13 | Office distance (geofence) from 50 m to 1000 m per office, default 100 m | "Set how close an employee must be, from 50 metres to 1,000 metres." | O | BE `attendance/dto/create-office.dto.ts:26-28` [V]; app `features/attendance/offices/RadiusStepper.tsx:18-19` | Shipped | yes (the range numbers are safe) | ATT, UC |
| F14 | More than one office, each with its own timings, late cut-off, full-day and half-day hours | "Run more than one office or site. Each has its own timings and rules." | O | app `offices/OfficeFormScreen.tsx:1-20`, `OfficeRuleFields.tsx:58-106`; BE `offices.controller.ts`; `dto/create-office.dto.ts:26-40` [V] | Shipped | yes | ATT, UC (facility) |
| F15 | Pick the office on a map with address search | "Drop a pin on the map or search the address." | O | app `offices/MapPinPickerScreen.tsx:1-25` | Shipped (app only; the web console cannot create offices, D:22) | yes, but say "in the Fenzit app" | ATT |
| F16 | Fake-location check-ins are flagged; owner alert on the 3rd attempt in a month | "If someone checks in with a fake-location app, you see a flag." | O | BE `attendance/check-in-out.service.ts:226` (mocked becomes a rejection) and `check-in-out.rejections.ts:69-157` (owner alert on the 3rd attempt in a month); `dashboard.controller.ts:40-45`; app `dashboard/dashboardModel.ts:128`, `calendar/dayStatusVisual.ts:184-189` | Shipped | yes (wording: "flagged"; never "any phone") | ATT, HOME |
| F17 | Location is taken only at check-in and chosen job steps; no background tracking | "Fenzit looks at the phone's location only when your employee checks in or finishes a step that needs it. Never in the background." | E,O | app `attendanceLocation.ts:9-10`; Android `AndroidManifest.xml:5-6,26-27`; iOS `Info.plist:53-56`; `onboarding/PermissionsPrimerScreen.tsx:231-232` | Shipped | yes | DATA, ATT, HOME, DL |
| F18 | Owner's Today view: 6 tiles (On attendance, Checked in with %, Not checked in, Short hours, Late, On leave) | "See today at a glance: who is in, who is late, who is on leave." | O | app `attendance/dashboard/AttendanceDashboardScreen.tsx:1-30`, `dashboardModel.ts:59-77` | Shipped | yes | HOME, ATT |
| F19 | Per-person list for today; office filter | "Tap a person to see when they checked in and from which office." | O | app `dashboard/LiveTeamPulse.tsx:1-25`; web `pages/AdminAttendancePage.tsx` | Shipped | yes (never say "live map") | ATT |
| F20 | Flags for missing check-out and fake location | "Missing check-outs are flagged for you." | O | app `dashboard/FlagStrip.tsx` | Shipped | yes | ATT |
| F21 | Monthly view per employee, colour-coded calendar, 12 day statuses | "A clean month for each person: present, half day, absent, leave, holiday, weekly off." | O,E | app `monthly/AttendanceMonthlyScreen.tsx:1-30`, `me/AttendanceMyMonth.tsx:1-14`; BE `common/day-status/keys.ts:11-31`; web `AdminAttendancePage.tsx:41-42` | Shipped | yes | ATT, HOME |
| F22 | Day sheet shows times, office and distance from office | "See the time, the office and how far the person was." | O | app `calendar/DayDetailSheet.tsx:1-16` | Shipped | yes | ATT |
| F23 | Owner can correct a day, with a note; every change is recorded | "Fix a wrong day. Fenzit keeps a record of who changed what." | O | app `calendar/CorrectionStage.tsx:1-21`, `CorrectionHistory.tsx:1-10`; BE `corrections.controller.ts:40-152` | Shipped (app) | yes, say "in the app" | ATT, DATA |
| F24 | Weekly off: company default plus per-person | "Set weekly offs for everyone, or change them for one person." | O | app `settings/WeeklyOffScreen.tsx:1-10`; BE `weekly-offs.controller.ts:55-171` | Shipped | yes | ATT |
| F25 | Holidays: add, edit, upload from Excel, per office; employees are told | "Add holidays one by one or upload a list. Employees are told." | O | web `holidayTabs.ts:10-12`, `pages/AdminHolidayUploadPage.tsx`; BE `holidays.controller.ts:64-273`; S:595-606 | Shipped | yes (push wording per F76) | ATT, FEAT |
| F26 | Late marks and short days from your own rules (late after N minutes; full-day and half-day hours) | "You decide what counts as late and what counts as a half day." | O | BE `attendance/day-status/day-status.model.ts` (`computeLateMinutes`); app `OfficeRuleFields.tsx:58-106` | Shipped | yes | ATT |
| F27 | Reminders to employees and a "not checked in" summary to the owner | "Reminders go to employees who forget. You get a list of who has not checked in." | E,O | app `attendance/notifications/notificationEvents.ts:37-42,125-137`; BE `attendance/notification-events.ts` | Shipped in code; push live status not confirmed (E:94) | yes (owner confirmed push is live) | ATT |
| F28 | Employee sees own month, own office rules and leave history | "Employees see their own month and rules. No more asking the office." | E | app `attendance/me/AttendanceTabScreen.tsx:1-30` | Shipped | yes | ATT, HOME |
| F29 | Choose who is tracked, and when they start | "Switch attendance on for the people you choose, from the date you choose." | O | app `enrolments/RosterScreen.tsx:1-12`; BE `enrolments.controller.ts` | Shipped | yes | ATT |
| F30 | Attendance PDF report | "Download the attendance report as a PDF." | O | app `features/reports/reportModel.ts:30-43`; web `components/ReportExportCard.tsx`; BE `reports/registry/*`; S:580-585 | Shipped | yes | ATT, FEAT |
| F31 | Double tap is safe (no double punch) | Internal. | E | app `useCheckInOut.ts:34`; BE idempotency | Shipped | no (internal detail) | none |

### 2.3 Leave

| ID | Feature | One-liner | Who | Evidence | Status | MAY CLAIM | Pages |
|---|---|---|---|---|---|---|---|
| F32 | Apply for leave on the phone | "Apply for leave from your phone." | E | app `attendance/leave/LeaveApplyScreen.tsx:1-26`; BE `me-leave.controller.ts` | Shipped | yes | ATT, HOME, UC |
| F33 | Four leave types ready: Earned, Sick, Bereavement, Comp-off. Owner switches each on or off and sets the days | "Four leave types are ready. You set the days for each." | O | BE `attendance/leave-catalog.seed.ts:14-39` [V]; app `leave/LeaveTypesPane.tsx:1-18`, `leaveTypesModel.ts:22-24` | Shipped (custom types not possible, so never say "any leave type") | yes | ATT, FEAT |
| F34 | Owner approves, declines or revokes, with a reason | "Approve or decline in one tap. Give a reason." | O | app `leave/OwnerLeaveScreen.tsx:1-26`, `RevokeSheet.tsx:1-14`; BE `leave.controller.ts:202-321` | Shipped | yes | ATT, UC |
| F35 | Apply for leave on someone's behalf | "Add leave for an employee who called in sick." | O,M | app `leave/ApplyOnBehalfScreen.tsx:1-25` | Shipped | yes | ATT |
| F36 | Team leads approve leave for their own team | See F10. | M | app `features/team/YourTeamScreen.tsx:1-16`; S:500-509 | Shipped | yes | ATT |
| F37 | Leave balances on the phone and on the payslip | "Employees see how many leave days they have left." | E | app `leave/LeaveBalancesCard.tsx`, `payslips/PayslipDetailScreen.tsx:6-8`; S:536-540 | Shipped (app 1.4.7) | yes | ATT, PAY |
| F38 | Employee can cancel own leave; check-in cancels same-day leave after a confirm | Not a headline. | E | app `leave/CancelSheet.tsx`; BE `notification-events.ts` | Shipped | yes (minor) | FEAT |
| F39 | Leave console on the web: requests, upcoming calendar, settings, who else is off | "See all leave requests and who else is off that day." | O | web `pages/AdminLeavePage.tsx:20-24`; `leaveApi.ts:121-200` | Shipped | yes | ATT, FEAT |

### 2.4 Jobs

| ID | Feature | One-liner | Who | Evidence | Status | MAY CLAIM | Pages |
|---|---|---|---|---|---|---|---|
| F40 | Create a job: skill, customer, date and time, employee who has that skill, notes, urgent flag | "Create a job. Pick the customer, the skill and the employee." | O | app `features/newJob/NewJobScreen.tsx:1-36`; BE `jobs/jobs.controller.ts`; web `AdminMeNewJobPage` and `/jobs/new` | Shipped | yes | HOME, FEAT, UC |
| F41 | Job lists: Today, Upcoming, Overdue, History | "See today's jobs, what is coming and what is late." | O,E | app `features/jobs/JobsScreen.tsx:1-21`; BE `enums/job-list-scope.enum.ts` | Shipped | yes | FEAT, UC |
| F42 | Steps for each job, set by type of work. A step can need a photo, a signature or a location | "Each job has steps. Some steps need a photo, a signature or a location before the employee can move on." | E | app `services/resources/jobs.ts:56-66`, `technicianApp/stepperModel.ts:1-9`, `workflowActionBarModel.ts:1-50` | Shipped | yes | HOME, FEAT, UC |
| F43 | Photo proof from camera or gallery | "Employees add photos of the finished work." | E | app `technicianApp/photoPicker.ts:35-58` | Shipped | yes (no photo-count number) | HOME, UC |
| F44 | Customer signature on the phone | "The customer signs on the employee's phone." | E | app `technicianApp/SignatureScreen.tsx:1-14` | Shipped | yes | HOME, UC |
| F45 | Location and distance from the site at a job step | "Fenzit notes where the employee was at a step, and how far from the site." | E,O | app `LocationCaptureScreen.tsx:33`; S:66-76 (Epic 7); `jobDetail/JobDetailScreen.tsx:695` | Shipped | yes (say "at the step", never "live tracking") | FEAT, UC |
| F46 | Open the customer's address in maps; call the customer | "One tap for directions. One tap to call." | E | app `technicianApp/components/TechJobDetailContent.tsx:165-200` | Shipped | yes (no "route plan") | FEAT, UC |
| F47 | Customers with address search, map pin, job history | "Save each customer once, with a pin on the map." | O | app `customers/AddCustomerScreen.tsx:1-22`; web `AdminCustomersPage` | Shipped | yes | FEAT, UC |
| F48 | Owner sees job status change as steps are finished (banner and push) | "See each step move from scheduled to done, as it happens." | O | app `notifications/RealtimeBridge.tsx:1-18`; S:45-50 | Shipped | yes (say "as it happens", no "real-time map") | HOME, UC |
| F49 | Notification inbox with one card per job | "One card per job, with its steps." | O,E | app `notifications/NotificationsScreen.tsx:1-30` | Shipped | yes | FEAT |
| F50 | Employees can create jobs; owner or team lead approves | "Let chosen employees add jobs. You approve them." | O,E | app `jobs/components/PendingQueue.tsx`; BE module `create_jobs` (default off); web approvals tab `AdminJobsPage.tsx:413`; S:476-484 | Shipped | yes | FEAT |
| F51 | Job history: timeline and edit history | "See what happened on a job, step by step." | O | app `jobDetail/components/ActivityTimeline.tsx`, `editHistoryModel.ts` | Shipped | yes | FEAT |
| F52 | Employee job report (PDF) | "Download a job report for your team." | O | app `reports/ReportsScreen.tsx:1-22`; web `ReportExportCard.tsx` | Shipped | yes (the 25-employee cap per report is a limit: do not mention) | FEAT, UC |
| F53 | Ready list of skills (service types) | "Pick the kind of work from a ready list." | O | BE migrations `20260920000001_expand_skill_catalog_28.sql`; app `skills/useSkills.ts:1-12` | Shipped | yes | FEAT |
| F54 | Web console: jobs, approvals, activity, reports | "Manage jobs from your computer too." | O | web `AdminJobsPage.tsx:47-50` | Shipped | yes | FEAT |

### 2.5 Salary (payroll), PF and ESI

All rows: sprint says done (Epic 23, Epic 28, ESI) and the owner confirmed on 2026-12-15 that they are deployed. Rows are now **yes**, still limited to the one-liners here (no rates, no ceilings).

| ID | Feature | One-liner | Who | Evidence | Status | MAY CLAIM | Pages |
|---|---|---|---|---|---|---|---|
| F56 | Salary parts (basic, allowances) and a salary set-up for each employee, with a live preview | "Set each person's salary once. See the payslip before you save." | O | BE `payroll/formula.ts:21-24`, `salary-structures.controller.ts`; web `AdminPayrollPage.tsx:35-41` | Shipped | yes | PAY |
| F57 | Salary changes saved with a start date | "Raise a salary from a date. The old salary stays on record." | O | BE `salary-revisions.controller.ts:26` | Shipped | yes | PAY |
| F58 | Monthly salary calculated from attendance: days worked, leave, holidays, weekly offs, joining and leaving mid-month | "At month end, Fenzit works out each person's salary from their attendance and leave." | O | BE `payroll-run.controller.ts:51-182`, `run-lop.ts`; web `RunsMonthCard.tsx` | Shipped | yes | PAY, HOME |
| F59 | Owner approves the month, then locks it for good | "Check the month, approve it, then lock it. A locked month cannot be changed." | O | BE `payroll-run.controller.ts:104`, `payroll-lock.service.ts`; web `RunsApprovalCard.tsx`, `RunsLockButton.tsx` | Shipped | yes | PAY |
| F60 | People left out of a run are listed with the reason | "If someone cannot be paid yet, Fenzit tells you why." | O | web `components/payroll/RunsSkippedCard.tsx` | Shipped | yes | PAY |
| F61 | Extra payments (bonus, arrears, correction) and recoveries; repeat each month | "Add a bonus, an arrear or a recovery. Repeat an extra payment for up to 12 months." | O | BE `payroll-offcycle.controller.ts:64-193`; web `ExtrasPanel.tsx`; S:700-709 | Shipped | yes | PAY |
| F62 | Your own deductions, flat amount or percent | "Add your own deductions, like a uniform or a loan." (example wording only; keep to flat or percent) | O | BE `payroll-heads.controller.ts`, `dto/payroll-deductions.dto.ts:22-24` | Shipped | yes (do not name Professional Tax) | PAY |
| F63 | PF worked out for each employee | "Provident fund (PF) is money set aside each month for an employee's retirement. Fenzit works out the employee's PF share for you." | O | BE `payroll/statutory.ts:29-82` [V] | Shipped (rules in code; ceiling changes with law) | yes (no rates or ceilings; owner or CA reads the plain-words box) | PAY |
| F64 | ESI worked out, with rules you can edit | "ESI is a government insurance scheme for employees with lower salaries. Fenzit works out each person's share and the employer's share." | O | BE `payroll/esi-statutory.ts:33-40` [V], `payroll-esi.controller.ts`; web `features/admin/components/payroll/EsiSection.tsx:114` | Shipped | yes (no rates on the site) | PAY |
| F65 | ESIC monthly file (.xls) to download; people with missing ESI numbers are listed | "Download the monthly ESI contribution sheet." | O | BE `payroll/esi-mc-export.ts:1-50` (code note `esi-mc-export.ts:5-8`: "confirm against the portal's own sample before first filing"), `payroll-esi.controller.ts:130`; web `features/admin/components/payroll/RunsEsiExportCard.tsx:164` | Shipped | yes (say "monthly ESI contribution sheet"; no portal wording) | PAY |
| F66 | TDS estimate inside the salary run (FY 2026-27 only) | none | O | BE `payroll/statutory.ts:84-180` | Partial estimator | no (hard-coded to one financial year, S:553; no filing) | none |
| F71 | Net-pay floor protection | none (internal) | O | BE `payroll/net-floor.ts` | Shipped | no (internal) | none |
| F67 | Employee payslips in the app: month list, details, leave balance, PDF download (locked months) | "Employees open and download their own payslip in the app." | E | app `features/payslips/PayslipsScreen.tsx:1-17`, `PayslipDetailScreen.tsx:1-14` [V]; BE `payroll-payslips.controller.ts:93,138` [V]; S:526-540 (app 1.4.6) | Shipped | yes | PAY, HOME |
| F68 | Owner sees the payslip breakup for each employee on the web | "See each payslip's earnings and deductions on screen." | O | web `features/admin/components/employee/PayslipBreakupCard.tsx`, `payslipBreakup.ts` | Shipped | yes (web: view only; no PDF, see verdict 3) | PAY |
| F69 | Salary workbook in Excel | "Download the month's salary as an Excel file." | O | BE `payroll/salary-export.ts:1-14`; web `RunsExportButton.tsx` | Shipped | yes | PAY |
| F70 | Salary changes record who did what | "Every salary change is recorded." | O | BE `payroll-audit.service.ts`; web `AuditPanel.tsx` | Shipped | yes | PAY, DATA |
| F72 | Choose how a day's pay is counted (26 days, 30 days or calendar days) | "Choose how a day's pay is counted." | O | BE `dto/payroll-settings.dto.ts:13` | Shipped | yes | PAY |
| F73 | Employee details kept in one place: join date, PAN, bank account, UAN, ESI number | "Keep each employee's PF and ESI numbers and bank details together." | O | BE `members/employment-rules.ts:5-10`; web `employeeProfileLabels.ts:26-39` | Shipped | yes | PAY |

### 2.6 Reports, alerts, web console

| ID | Feature | One-liner | Who | Evidence | Status | MAY CLAIM | Pages |
|---|---|---|---|---|---|---|---|
| F74 | PDF reports prepared in the background; you are told when ready; history list | "Ask for a report. We tell you when it is ready." | O | BE `reports/reports.controller.ts:38-167`; app `ReportsScreen.tsx:1-22` | Shipped | yes | FEAT |
| F75 | Excel and CSV downloads: employees, jobs, attendance month, salary, ESI file | "Download your data as Excel or CSV." | O | web `EmployeesExport.tsx:33`, `JobsExport.tsx`, `AttendanceExport.tsx:67` | Shipped | yes | FEAT, DATA |
| F76 | Alerts on the phone: job assigned, job status, leave, holidays, reports | "Alerts on your phone when something needs you." | O,E | app `features/push/FirebaseBridge.tsx:1-21`; BE `push/fcm-push-sender.ts` | Shipped in code; "fully live" not confirmed (E:94) | yes (owner confirmed push is live) | HOME, FEAT |
| F78 | Web overview: attendance trend, jobs and approvals, employee numbers; 7 days, 30 days, this month | "See your business on one screen." | O | web `pages/AdminCompanyPage.tsx:440,654,779` | Shipped | yes | HOME, FEAT |
| F79 | Web console at console.fenzit.com for the owner | "Use Fenzit on your phone, and on your computer for the bigger jobs." | O | web `config/console.ts:8`; routes `/admin/*` | Shipped | yes | FEAT, HOME |

### 2.7 Platform, trust and company facts

| ID | Feature | One-liner | Who | Evidence | Status | MAY CLAIM | Pages |
|---|---|---|---|---|---|---|---|
| F77 | Notification inbox in the app (one card per job, mark all read) | "Your alerts are kept in one list." | O,E | app `features/notifications/NotificationsScreen.tsx:1-30`; BE `notifications/notifications.controller.ts:42-97` | Shipped | yes | FEAT |
| F80 | Member changes are recorded (who changed what), readable by the owner | "Changes to people and salary are recorded." | O | BE `members.controller.ts:362`, `payroll-audit.service.ts` | Shipped (web shows payroll history only) | yes (say "salary changes" on the web) | DATA, PAY |
| F88 | Location only at check-in and chosen steps | same as F17 | E,O | see F17 | Shipped | yes | DATA |
| F81 | Android app and iPhone app | "Fenzit works on Android and iPhone." | O,E | app `android/app/build.gradle:127,150-151`; iOS `project.pbxproj:294-305`; web `appStores.ts:6,16` [V] | Android and iPhone both public (owner, 2026-12-15) | Android yes; iPhone yes (owner confirmed both apps public) | HOME, DL |
| F82 | Free trial for every new company: 180 days, all features, no card | "Start free. Use every feature with your whole team for 180 days. No card needed." | O | BE `auth.service.ts:707` [V]; migration `20261201000001:34-35` [V]; app `TrialWelcomeModal.tsx:99,106` [V]; no payment code exists (C:161-162); no employee cap (C:163) | Shipped | yes (180 from one constant; "no card" decided by John) | HOME, PRICE, DL, DEMO |
| F83 | Owner gets a reminder in the last 7 days of the trial, with the support phone | Supports the promise "we will tell you before it ends". | O | app `features/trial/TrialRenewalReminder.tsx:11,22-26` | Shipped | yes | PRICE |
| F84 | Amounts in rupees, dates in Indian time | "Amounts are in rupees and dates follow Indian time." | O | BE `common/format-inr.ts`; web console IST rule (`standards.md`) | Shipped | yes (minor) | FEAT |
| F85 | Delete your account from the app or from the website | "You can ask to delete your account from the app or from this website. Records that your company needs may stay." | O,E | app `features/more/MoreScreen.tsx:442`; web `pages/DeleteAccountPage.tsx:62-157`; BE `account-deletion/account-deletion.service.ts:14-24` | Shipped (team reviews each request by hand) | yes (say "ask to delete"; never "instant") | DATA, legal |
| F86 | Each company sees only its own data | "Each company sees only its own data." | O | BE permission guard `common/guards/*`, tenant filter on every query; RLS partial (C:169) | Shipped | yes (plain sentence only; no "fully isolated", no "every request") | DATA, HOME |
| F87 | Photos and signatures kept in private storage; opened with links that expire | Same sentence. | O | BE `jobs/attachments.service.ts:34`, presigned R2 links | Shipped | yes | DATA |
| F89 | DPIIT recognised startup, certificate DIPP290906 | "Recognised as a startup by DPIIT. Certificate DIPP290906. Check it on the Startup India website." | O | web `config/recognition.ts:2-18`; PRODUCT.md:38 | Real certificate | yes (text and verify link only; no Startup India logo until written permission) | HOME, DATA, footer, DEMO |
| F90 | Phone, WhatsApp chat and email support | "Call or chat on WhatsApp on +91 92792 30451, or write to hello@fenzit.com." | O | web `config/contact.ts:5-12` [V] | Real | yes (no hours or reply-time promise) | all |
| F92 | WhatsApp chat link to the Fenzit team | "Chat with us on WhatsApp." | O | owner confirmation 2026-12-15; web `config/contact.ts` (add `WHATSAPP_URL`) | Owner-confirmed | yes (a contact channel only; never "get alerts, payslips or reports on WhatsApp") | all |
| F91 | Plain-English product, no hardware | "No machine to buy. It runs on the phones your team already has." | O | no hardware code anywhere; Android and iPhone apps | True | yes | ATT, UC |

## Part 3. Numbers allowed in copy [V = verified in code]

| Number | Allowed? | Evidence |
|---|---|---|
| 4-digit sign-in code | yes | `features/auth/constants.ts:7-8` |
| Code valid 5 minutes, 5 sends per 10 minutes, 5 wrong tries | no (internal limits; do not publish) | `auth.service.ts:73-76` [V] |
| Office distance 50 m to 1000 m | yes | `create-office.dto.ts:26-28` [V] |
| Default distance 100 m | yes, optional | same |
| Late cut-off up to 120 minutes | no (not needed) | `create-office.dto.ts` [V] |
| Import up to 500 employees, 5 MB file | yes ("up to 500 at a time") | `employee-import.columns.ts:10-11` [V] |
| Report limits (3 reports at once, 25 employees per report) | no | `reports.controller.ts:55`, `reports.service.ts:41` [V] |
| PF 12%, ceiling Rs 15,000 / Rs 25,000 from 2026-09-17 | no (law-dependent; owner or CA must confirm; avoid) | `statutory.ts:29-31` [V] |
| ESI 0.75% / 3.25%, ceiling Rs 21,000, daily-wage exemption Rs 176 | no (same reason) | `esi-statutory.ts:34-37` [V] |
| TDS slabs FY 2026-27 | no (hard-coded to one year, S:553) | `statutory.ts:84-180` |
| Number of business types (30) | no (use "many kinds of work") | migration 20261107000013 [V] |
| Four leave types | yes | `leave-catalog.seed.ts` [V] |
| Seven app switches | yes ("seven") or just "switches" | `appModules.ts:21-45` |
| 180 days free | yes after owner confirms | see verdict 1 |

## Part 4. Security and data-safety sentences: review of the current site

| Where | Current sentence | Problem | New truthful, positive sentence |
|---|---|---|---|
| `Trust.tsx:13-29`, `InfoPages.tsx`, `legalCopy.ts:184` | "Sign in with your phone number and a one-time code." | True. Do not add "secure sessions": the login token never expires (BE `app.module.ts:213-217`). | "Sign in with your phone number and a 4-digit code sent by SMS." |
| `legalCopy.ts:190-191` | "Our server checks every request against the company it belongs to before it returns any data." | "Every request" is an absolute claim. Access runs through the server with a tenant filter; database-level isolation tests skip without a real database (C:169). | "Fenzit checks which company each person belongs to. Each company sees only its own data." |
| `legalCopy.ts:198` | "...data sent between them is encrypted in transit." | HTTPS is real. Keep, but do not extend to "encrypted" in general. No app-level encryption of stored data (C:174). | "Fenzit's website and app talk to our servers over a secure HTTPS connection." |
| `legalCopy.ts:205` | "Photos... private storage... links that expire" | True (presigned links). Keep. | Keep. |
| `legalCopy.ts:65` privacy AND `LegalPage.tsx:219` Terms | "Our database and server are in Singapore." | Render is Singapore (`render.yaml:10-12`); the database region is provider config not shown in the repo (C:202). | Owner decision 2026-12-15: REMOVE the sentence everywhere, including the privacy policy. No server-location sentence anywhere. |
| `DeleteAccountPage.tsx`, privacy | "All of your company's data will be deleted..." | The deletion is a request that the team reviews by hand; the code keeps some records with names removed; there is no auto-delete job (C:175-176). The page already says "reviews every request by hand". Check the owner-facing sentence matches "what we keep". | "Ask to delete your account. Our team reviews your request. Records that your company needs may stay." |
| `BookDemoPage.tsx:22-26` | "Cancel or export any time", "Your data stays in your account" | "Cancel" has no terms behind it (Terms has no cancel clause). Export is real (Excel, CSV, PDF). | "Download your data as Excel, CSV or PDF." |
| `PricingFaq`, `AfterTrial.tsx` | "You own your data. Get PDF reports anytime." | Reports are PDF for jobs and attendance only. | "You can download your records as PDF, Excel or CSV." |
| Footer `Footer.tsx:116-121` | "accurate real-time geofenced intelligence", "contractors, distributed fleets" | Overclaim; no live tracking exists (`acService.ts:62`). | Remove. |
| Attendance FAQ `AttendancePage.tsx` | "The check-in button stays locked until they are inside..." | Stale since 2026-11-10 (`attendanceTodayModel.ts:6-12`). | "If an employee is too far from the office, the check-in is not accepted. They see how far away they are." |
| All pages | No sentence may say: SOC 2, ISO 27001, DPDP compliant, bank-grade, military-grade, encrypted at rest, 24x7 uptime, 100% secure, no data leaks. | None are provable (C:17, C:179-180). | Not used. |

## Part 5. DO NOT CLAIM list (internal only; never published)

Say none of these on any page, in any meta tag, in llms.txt or in an FAQ, even as "not yet" or "coming soon":

1. Works offline, or syncs later (verdict 2).
2. Live map of employees, live tracking, route planning, trip distance, travel or fuel savings.
3. Selfie, face, fingerprint or QR check-in; Wi-Fi check-in; biometric device support.
4. Breaks, lunch tracking, shifts with rosters, overtime pay or overtime tracking.
5. Invoices, quotes, GST, payment from customers, inventory, spare parts, AMC contracts or warranty reminders, customer portal, customers tracking a job.
6. WhatsApp as a Fenzit feature (messages, payslips, reports or alerts via WhatsApp; the chat link to the team is allowed), SMS to customers, email alerts or email payslips.
7. Hindi or any other language. No Hindi words in English copy either.
8. Professional Tax, labour welfare fund, gratuity, bonus-act maths, Form 16, TDS filing or TDS return, PF ECR file, bank transfer file, salary paid through Fenzit, "payroll for any financial year".
9. Payslip PDF on the web console (verdict 3); owner can create offices on the web; web notification centre; web role editor; company-wide audit trail beyond member changes and payroll.
10. In-app purchase, card or UPI payment, plan picker, plan tiers (Starter, Growth, Large), seat counts, per-employee prices, "most popular".
11. Savings numbers: 2.48 hours per employee, 18.4% fuel, any "$" amount, any ROI claim.
12. Clients, customer counts, "trusted by", logos, ratings, reviews, testimonials, "nationwide" (none provable, PRODUCT.md:42).
13. Security: SOC 2, ISO 27001, DPDP, GDPR, bank-grade, encrypted at rest, secure sessions, two-step login, uptime or SLA, automatic data deletion or retention period.
14. "Manager" as a login role; custom leave types; employees without a phone.
15. Support hours, reply within a day, demo length (30 or 15 minutes): unconfirmed.
16. The Startup India logo or wordmark (no permission on record; owner 2026-12-15: text and verify link only).
17. Words: "Technician" in visible copy, "coming soon", "not yet", "not available", "unlike", competitor names or competitor comparisons.
18. Any server or database location (Singapore line removed by owner); rates and ceilings for PF, ESI or TDS; the 30-type count; OTP limits; photo counts; report limits.
