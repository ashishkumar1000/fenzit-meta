# B. Fenzit mobile app: what it really does today (code-only audit)

Repo: `workspace/core/frontend/fenzit-app` (v1.4.12, `package.json:3`). All paths below are under `src/` unless they start with `android/`, `ios/`, `.github/`, or `package.json`. Method: read code only, no running. Lenses: John (PM: real capability, for whom, value) and Sally (UX: best visual moments).
Legend: SHIPPED = reachable in code. PARTIAL = reachable but limited/conditional. NOT PRESENT = no code found (grep zero hits or code comment says deferred).

## 0. Platform, stores, roles

- Both platforms are built. React Native 0.88.1 (`package.json:42`). Android applicationId `com.fenzit`, versionName 1.4.12 (`android/app/build.gradle:127,150-151`). iOS bundle id `com.fenzit`, deployment target 15.1, marketing version 1.4.12 (`ios/FenzitApp.xcodeproj/project.pbxproj:294-305`).
- CI: `.github/workflows/android-release.yml` (Play `production` track behind the `play-production` gate, lines 232-274) and `.github/workflows/ios-release.yml` (TestFlight behind the `testflight` gate, lines 1-10).
- Store config (appStores) lives in fenzit-web, not the app: `fenzit-web/src/config/appStores.ts:6` Play URL `https://play.google.com/store/apps/details?id=com.fenzit`; `:16` App Store URL `https://apps.apple.com/app/id6838286809` with the comment "live since 2026-11". So both stores are linked. Caution: the web spec `artifacts/implementation-artifacts/spec-web-android-launch.md:45` says "Never: iOS, iPhone, App Store wording", which is now out of date against `appStores.ts:15-16`. Owner must decide marketing wording.
- Stale doc: `PRODUCT.md:7` says Platform "android" only. Code and CI contradict it (iOS shipped). Do not quote PRODUCT.md for platform.
- In-app store link for forced update: Play vs App Store copy at `features/remoteConfig/ForcedUpdateScreen.tsx:22-26`.
- Roles on the wire: `company_admin` (shown "Admin"), `employee`, `viewer` (read-only) (`features/auth/roles.ts:23-27,36-41`). There is no "manager" role. A "manager" is an employee (or viewer) who has people reporting to them; the app shows "Your team" when the server's `team.headcount > 0` (`features/team/YourTeamScreen.tsx:1-16`). Owner = company_admin with `isOwner` true; a non-owner admin/viewer is a "tracked member" who marks attendance like an employee (`roles.ts:69-83`, `navigation/RootNavigator.tsx:247-254`). Viewer can look but not write (`roles.ts:85-86`, `YourTeamScreen.tsx:7-9`).
- Three separate app shells: owner/admin 4 tabs Home, Jobs, Attendance, Account (`navigation/MainTabs.tsx:28-47`); employee 3-4 tabs Today, Jobs, Attendance (only if attendance is on for them), Profile (`navigation/TechnicianTabs.tsx:75-92`, Attendance registered conditionally at `:86`).
- Hindi / other languages: NOT PRESENT. App is hardcoded English, "no i18n layer" (`features/attendance/settings/WeeklyOffDayPicker.tsx:23`); Hindi explicitly deferred by owner on 2026-10-03 (`PRODUCT.md:19`). Zero hits for i18n libraries.

## 1. Sign-in and onboarding

| Capability | Status | Evidence |
|---|---|---|
| Phone number + SMS OTP login, 4-digit code | SHIPPED | `features/auth/constants.ts:7-8` (OTP_LENGTH 4); `features/auth/AuthFlow.tsx:1-9` phone, otp, profile steps |
| OTP guard rails: 5-attempt lockout, 5-min life, 5 sends per 10 min (server-side, documented in constant comment) | SHIPPED (server) | `constants.ts:7-12` |
| Resend SMS after 90 s | SHIPPED | `constants.ts:14` |
| OTP auto-read: Android SMS Retriever, iOS one-time-code | SHIPPED | `features/auth/components/OtpInput.tsx:154` |
| Phone decides the role at login (owner vs employee), not the picked intent | SHIPPED | `features/onboarding/IntentScreen.tsx:1-8`; `AuthFlow.tsx:29-35` |
| "Not on a team" screen for numbers nobody added | SHIPPED | `features/auth/screens/NotOnTeamScreen.tsx:80,96` |
| New owner company setup (business name, owner name, city, state, business type) | SHIPPED | `features/auth/screens/ProfileScreen.tsx:23-25`; `auth/constants.ts:19` India states |
| Welcome hero "Streamline field work, effortlessly." | SHIPPED | `features/onboarding/WelcomeScreen.tsx:146-156` |
| Role picker: "I am an Employee: Get jobs, check in, close work with photo proof." / "I run the business: Assign jobs, watch live status, run attendance." | SHIPPED | `IntentScreen.tsx:65-81` |
| Owner tour "How every job runs" (Check in on site, Work the steps in order, Close with proof) | SHIPPED | `features/onboarding/HowItWorksScreen.tsx:53-92` |
| Permission primer (location, camera, notifications) with plain promises | SHIPPED | `features/onboarding/PermissionsPrimerScreen.tsx:179-254` |
| Owner "Getting started" checklist on Home | SHIPPED | `features/home/components/GettingStartedCard.tsx:1-8` |
| Attendance setup wizard for owners (offices, timings, weekly off, holidays, employees) | SHIPPED | `features/attendance/setup/SetupWizardScreen.tsx:1-10`; `setup/wizardModel.ts:1-8` |
| Delete account in-app (request goes to platform admin queue) | SHIPPED | `features/more/MoreScreen.tsx:442`; `features/more/components/DeleteAccountConfirm.tsx:1-8`; employee `features/technicianApp/ProfileScreen.tsx:301` |
| Biometric / PIN / password login | NOT PRESENT | no hits |

Marketing note (John): "no passwords, sign in with an SMS code" is true. Say "4-digit code".

## 2. Attendance (the strongest feature set)

### 2a. Employee punch in/out
- SHIPPED one-tap Check in / Check out button, state machine, label flips to Check out when checked in: `features/attendance/today/attendanceTodayModel.ts:1-26`, `today/PunchButton.tsx` (label logic near `attendanceTodayModel.ts:94-109`). Lives on the employee Today tab (`features/technicianApp/TodayScreen.tsx:1-16`).
- SHIPPED location verified at press time: fresh GPS fix each tap, indoor-first (balanced accuracy, up to 15 s old fix, falls back to strict high-accuracy after a 10 s timeout) `services/location/attendanceLocation.ts:43-59`. No background tracking, no watcher, nothing stored `:9-10`; Today tab only takes a snapshot on focus `features/attendance/today/usePunchPrescreen.ts:1-14`.
- SHIPPED geofence: server gates every punch, app shows distance and inside/outside card ("You are 600 m from ..."): `attendanceTodayModel.ts:6-12,195,437-500`. Owner sets radius 50 m to 1000 m per office: `features/attendance/offices/RadiusStepper.tsx:18-19`. Note: the app does NOT lock the button client-side since 2026-11-10 (`attendanceTodayModel.ts:6-12`); the server decides.
- SHIPPED fake-location detection: app sends `mocked` flag and provider with each punch (`services/location/attendanceLocation.ts:26,145`; `services/resources/attendanceCheckIn.ts:61`); owner sees a "Fake location attempt" flag on the dashboard (`features/attendance/dashboard/dashboardModel.ts:128`) and "Fake location" tag on the day (`features/attendance/calendar/dayStatusVisual.ts:184-189`).
- SHIPPED rate limit with countdown ("Try again in 9:42"): `useCheckInOut.ts:86,144`; `attendanceTodayModel.ts:160-175,188`.
- SHIPPED confirmations before punching on a holiday, weekly off, or approved full-day leave: `useCheckInOut.ts:1-15`; `today/checkInDialogs.ts:30-35`.
- SHIPPED double-tap safe (new idempotency key per tap): `useCheckInOut.ts:34`.
- SHIPPED worked-hours chip, "Short by ..." versus shift: `attendanceTodayModel.ts:54-71`.
- SHIPPED reminders by push: employee check-in and check-out reminders, owner "not checked in" summary per office at start + late cut-off: `features/attendance/notifications/notificationEvents.ts:37-42,125-137`.
- PARTIAL offline: offline is detected and the button blocks with a message; NO queue, no punching offline: `useCheckInOut.ts:54-64`; `attendanceTodayModel.ts:15-16` (offline posture); `calendar/correctionSavePosture.ts:15-16`. Do not claim "works offline".
- NOT PRESENT selfie / photo at check-in, face recognition, biometric: zero hits for selfie, face, biometric.
- NOT PRESENT breaks / lunch tracking, overtime pay or overtime tracking: zero hits (a "Short hours" KPI and "Worked on holiday" day status exist, not overtime) `dashboardModel.ts:65`; `services/resources/attendanceDayStatus.ts:152-165`.
- NOT PRESENT live GPS tracking of employees. Copy explicitly says last captured location, "not live tracking": `features/jobDetail/JobDetailScreen.tsx:695`; iOS strings `ios/FenzitApp/Info.plist:53-56` "never tracks you in the background". Android manifest has only fine and coarse location, no background location: `android/app/src/main/AndroidManifest.xml:5-6,26-27`.

### 2b. Employee own attendance views
- SHIPPED Attendance tab: shift and location policy card (Office, Timings, Late cut-off, Weekly offs), My month banner, leave history: `features/attendance/me/AttendanceTabScreen.tsx:1-30`; `leave/LeaveApplyScreen.tsx:19-24`.
- SHIPPED My month calendar with day status colours, summary stats, upcoming holidays: `features/attendance/me/AttendanceMyMonth.tsx:1-14`.
- SHIPPED first-entry intro that asks for location permission: `features/attendance/me/AttendanceIntroScreen.tsx:1-15`.
- SHIPPED access states: attendance starts on a future date, history-only after being ended, none = no attendance UI: `AttendanceTabScreen.tsx:5-26`.
- Day status vocabulary (usable for marketing legends): Present, Half day, Absent, Leave, Half-day leave, Holiday, Worked on holiday, Weekly off, In progress, Check-out missing, Not tracked: `services/resources/attendanceDayStatus.ts:152-165`.
- Per-module switches by owner (server-driven, 7 switches): apply_leave, shift_location_policy, my_month, leave_history, payslips, your_team, create_jobs: `services/resources/appModules.ts:21-45`; store `features/appModules/visibilityStore.ts:1-27`. Changes reach the phone on next foreground. This is a real "control what each employee sees" feature.

### 2c. Owner attendance management
- SHIPPED Today dashboard: 6 tiles On attendance, Checked in (with %), Not checked in, Short hours, Late, On leave; office filter; per-person live list (checked in, late, on leave, short day); flag strips Check-out missing and Fake location attempt: `features/attendance/dashboard/AttendanceDashboardScreen.tsx:1-30`; `dashboardModel.ts:59-77,116,128`; `dashboard/LiveTeamPulse.tsx:1-25`.
- SHIPPED Monthly review: per-employee summary list, month chip strip, tap into one employee's month calendar: `features/attendance/monthly/AttendanceMonthlyScreen.tsx:1-30`; `month-detail/AttendanceEmployeeMonthScreen.tsx`.
- SHIPPED day sheet with check-in/out times, office, distance from office ("42 m from {office}", "At the office"): `features/attendance/calendar/DayDetailSheet.tsx:1-16`.
- SHIPPED owner corrections: edit times or status with a required note (max ~500 chars), full correction history with actor and old to new values: `calendar/CorrectionStage.tsx:1-21`; `calendar/CorrectionHistory.tsx:1-10`. Needs connection, no offline correction (`correctionSavePosture.ts:15-16`).
- SHIPPED convert approved half-day to full day: `calendar/ConvertStage.tsx:1-14`.
- SHIPPED multiple offices (name, map pin, radius, start/end time, "Late after N minutes", full-day hours, half-day hours; rules change effective tomorrow): `features/attendance/offices/OfficeFormScreen.tsx:1-20`; `offices/OfficeRuleFields.tsx:58-106`; archive office blocked while employees are assigned `OfficeFormScreen.tsx:15-19`.
- SHIPPED map pin picker (pan to place, use current location, address search, live geofence circle): `offices/MapPinPickerScreen.tsx:1-25`; Google map provider `offices/PickerMapArea.tsx:102`.
- SHIPPED team attendance roster: turn on per employee with an office, future start date ("Starts today"), reassign office with effective date: `features/attendance/enrolments/RosterScreen.tsx:1-12`.
- SHIPPED weekly off: company default plus per-employee overrides with effective date: `features/attendance/settings/WeeklyOffScreen.tsx:1-10`.
- SHIPPED holidays list (upcoming/past, add, edit, delete) and holiday push to employees: `settings/HolidaysScreen.tsx:1-20`; `notifications/notificationEvents.ts:33-35`.
- Viewer sees who is in (Today, Monthly) but cannot see leave or set anything up: `features/attendance/home/AttendanceTabHomeScreen.tsx:19-23`.

## 3. Leave

- SHIPPED employee apply leave (type, dates, reason), server counts working days and shows its own rejection messages: `features/attendance/leave/LeaveApplyScreen.tsx:1-26`.
- SHIPPED leave types: earned, sick, bereavement, comp-off (fixed four): `features/attendance/leave/leaveTypesModel.ts:22-24`. Owner configures each type's rules (on/off, quotas with 0.5 steps): `leave/LeaveTypesPane.tsx:1-18`; `leaveTypesModel.ts:1-15`.
- SHIPPED leave balances card: `leave/LeaveBalancesCard.tsx`; balances also shown on the payslip `features/payslips/PayslipDetailScreen.tsx:6-8`.
- SHIPPED owner Requests queue with search, filters, inline Approve, Decline with reason, Revoke with reason and split preview (what stays vs what is cancelled): `leave/OwnerLeaveScreen.tsx:1-26`; `leave/RevokeSheet.tsx:1-14`; `leave/leaveSplitModel.ts:1-16`.
- SHIPPED apply leave on behalf of an employee (admin: born approved; manager: pending to next manager up): `leave/ApplyOnBehalfScreen.tsx:1-25`.
- SHIPPED manager leave approval for their own reports under "Your team", with who else is off and balances: `features/team/YourTeamScreen.tsx:1-16`; reason line when someone senior already handles it `leave/LeaveDetailSheet.tsx:84`.
- SHIPPED Home leave-review banner for owner: `features/home/components/LeaveReviewBanner.tsx`; `navigation/types.ts:46-54`.
- SHIPPED employee cancels own leave: `leave/CancelSheet.tsx`.

## 4. Jobs / tasks

Owner/admin:
- SHIPPED Jobs tab: Today, Upcoming, Overdue, History scopes plus status chips, Pending approvals segment: `features/jobs/JobsScreen.tsx:1-21`; `navigation/types.ts:37`.
- SHIPPED create job: pick skill (service type), customer, date and time, assign employee (filtered by skill), notes; add a new customer or employee from the form: `features/newJob/NewJobScreen.tsx:1-36`.
- SHIPPED job detail: customer, employee, photos and signature, activity timeline, Call and Directions buttons, edit job with field-by-field edit history, cancel/reject: `features/jobDetail/JobDetailScreen.tsx:1-14,549-700`; `jobDetail/components/EditJobSheet.tsx`, `ActivityTimeline.tsx`, `editHistoryModel.ts`.
- SHIPPED employee-created jobs needing owner or manager approval (Pending queue, Approve or Reject with reason): `jobs/components/PendingQueue.tsx`, `ApprovalQueueCard.tsx`; `features/team/components/TeamJobApprovalCard.tsx`; `release-notes/1.4.4.txt`. Per-employee switch to allow job creation `features/technicians/components/JobSettingsSheet.tsx:1-9`; also module `create_jobs` default OFF `appModules.ts:44`.
- SHIPPED Home dashboard: today attendance pulse card (Present, Not in yet, On leave, Late), quick actions New job / Add customer / Add employee, overdue strip, today's jobs: `features/home/components/TodayPulseCard.tsx:1-8`; `QuickActions.tsx:1-14`.

Employee:
- SHIPPED Today tab: punch zone then jobs in In progress / Scheduled / Done today: `features/technicianApp/TodayScreen.tsx:1-16`.
- SHIPPED guided step workflow, template-driven per company/service (steps with required photo, required signature, required location): `services/resources/jobs.ts:56-66`; `features/technicianApp/stepperModel.ts:1-9`; action bar `workflowActionBarModel.ts:1-50`; example step key `on_my_way` `features/jobDetail/eventLabels.ts:71-72`.
- SHIPPED photo proof: camera or gallery, JPG/PNG/HEIC up to 10 MB, resized to 2048 px and compressed on device, max 5 photos per job (tenant cap can reject with 409): `features/technicianApp/photoPicker.ts:35-58`; `attachmentUploadModel.ts:21-22`; "Upload a photo to continue" `workflowActionBarModel.ts:31`.
- SHIPPED customer signature on a drawing pad, saved and step advanced: `features/technicianApp/SignatureScreen.tsx:1-14`; `useWorkflowAdvance.ts:99-106`.
- SHIPPED location capture at a step ("verify location"): `features/technicianApp/LocationCaptureScreen.tsx:33`; `useWorkflowAdvance.ts:106`.
- SHIPPED open the customer address in maps, call the customer: `features/technicianApp/components/TechJobDetailContent.tsx:165-200`; `features/jobDetail/components/PersonRow.tsx`.
- SHIPPED employee Jobs tab with My jobs summary card and Pending/Rejected: `features/technicianApp/TechJobsScreen.tsx`; `components/MyJobsSummaryCard.tsx`; `MyJobsScreen.tsx`.
- SHIPPED employee creates a job (if allowed): `features/technicianApp/TechNewJobScreen.tsx`.
- SHIPPED job reassigned away: friendly "no longer assigned" view: `TechJobDetailScreen.tsx:13-16`.
- NOT PRESENT routes or multi-stop route optimisation, live map of employees, parts or estimate or invoice, recurring jobs, offline job queue (code comment marks it future "EPIC4": `useWorkflowAdvance.ts:184`; `workflowActionBarModel.ts:20,92`). Directions is single-address "open in maps" only.

## 5. Customers and employees (owner)

- SHIPPED customers list with search, add/edit with map pin and structured address (flat, street, pincode), customer detail with job history and Call: `features/customers/CustomersScreen.tsx:1-20`; `customers/AddCustomerScreen.tsx:1-22`; `customerDetail/CustomerDetailScreen.tsx:292`. Address autosuggest uses Google Places style session tokens `features/addressPicker/useAddressAutosuggest.ts:1-10`.
- SHIPPED employees: list, filter All/Active/Offline, add with phone picked from contacts, skills, optional "Reports to" manager, invite SMS with download link and resend (cap 5 per hour per phone), call: `features/technicians/TechniciansScreen.tsx:1-17`; `technicians/inviteSms.ts:1-14`; `technicians/types.ts:74-78`; `TechnicianRow.tsx:112`; `release-notes/1.4.11.txt`.
- SHIPPED skills catalog (service types) is a global read-only list, not owner-editable in the app: `features/skills/useSkills.ts:1-12`.
- SHIPPED edit profile: owner photo, company details: `features/editProfile/EditProfileScreen.tsx`; `ProfilePhotoField.tsx`.

## 6. Payroll, payslips, ESI/PF

- SHIPPED (employee and tracked admin/viewer) payslip history and detail: month, slip number, net pay, paid days and LOP, earnings, deductions, leave balances as of lock, warnings, PDF download (opens system viewer): `features/payslips/PayslipsScreen.tsx:1-17`; `PayslipDetailScreen.tsx:1-14`; `usePayslipDetail.ts:14`; list line "26 paid days · 0 LOP" `payslipModel.ts:152-156`. Only locked (finalised) months appear `PayslipsScreen.tsx:3-5`.
- SHIPPED deduction labels: "PF: employee share", "ESI: employee share", TDS, named heads, recovery; ESI row hidden when amount is 0: `features/payslips/payslipModel.ts:83-90,105-114`; `services/resources/payrollPayslips.ts:125-155`.
- NOT PRESENT in the app: running payroll, configuring PF/ESI/TDS, salary heads, ESI challan or ESIC download. The app has no payroll admin screen ("no payroll admin UI" `PayslipsScreen.tsx:5`). These are web-console features (recent commits show web payroll/ESI work, `git log`). Marketing: payslips on the phone are a view-and-download feature.
- NOT PRESENT expenses / reimbursements / advances / loans: zero hits.

## 7. Reports

- SHIPPED owner PDF reports, history-first, "New report" sheet with date range and employee multi-select, async generation (polls every 5 s and Realtime event flips the row to Ready), tap opens PDF: `features/reports/ReportsScreen.tsx:1-22`.
- Two report types: "Employee job report: Jobs, timing and proofs for your team" and "Attendance report: Presence, late marks and hours for your offices" (attendance one needs attendance enabled): `features/reports/reportModel.ts:30-43`.
- Owner-only route: `ReportsScreen.tsx:20-22`. Employees do not get reports, but get "My jobs" summary.

## 8. Notifications and realtime

- SHIPPED push notifications via Firebase (FCM), both platforms; token registration, foreground refresh, tap-to-open deep link (cold start and background): `features/push/FirebaseBridge.tsx:1-21`; `push/pushToken.ts:32`. Permission card `push/PushEnableCard.tsx`.
- SHIPPED in-app notification inbox for both roles: jobs grouped as one card per job with a stage timeline, All/Active/Completed filter, Mark all as read, grouped Today/Yesterday/Earlier this week/Earlier: `features/notifications/NotificationsScreen.tsx:1-30`; `notificationDaySections.ts`; `release-notes/1.4.11.txt`.
- SHIPPED live status banner: owner gets job-status toast, employee gets "New job assigned" banner (Supabase Realtime used only as a refetch hint): `features/notifications/RealtimeBridge.tsx:1-18`; `services/supabaseRealtime.ts:1-10`.
- SHIPPED event kinds: job status, job assigned, report ready/failed, holiday added/removed, check-in reminder, check-out reminder, owner not-checked-in summary, leave events: `notificationEventRegistry.ts:1-26`; `attendance/notifications/notificationEvents.ts:33-42`.
- NOT PRESENT: SMS or WhatsApp customer notifications from the app (the only SMS the app triggers is the employee invite, plus login OTP). WhatsApp: zero hits.

## 9. Subscription, trial, and server-driven config

- SHIPPED 180-day free trial welcome (one-time, owner only): "You're on Trial Plan / Full access unlocked / 180 days free / Trial ends {date}": `features/trial/TrialWelcomeModal.tsx:67-68,99,112`. The "180 days" is hard-coded copy; the end date comes from the server (`features/trial/TrialSurfaces.tsx:14-27`). Confirm the number with pricing before quoting.
- SHIPPED final-week renewal reminder (last 7 days) with support phone: `features/trial/TrialRenewalReminder.tsx:11,22-26`.
- SHIPPED subscription-ended roadblock: blurs the app, shows support phone and email, "Check again"; renewal handled over phone (no in-app payment): `features/remoteConfig/SubscriptionExpiredScreen.tsx:1-30`; `App.tsx:101-110,336`.
- NOT PRESENT in-app purchase, Razorpay/UPI payment, plan picker: zero hits. Pricing and renewals are offline/phone.
- SHIPPED forced-update gate per platform (min version, message, store URL): `services/remoteConfig.ts:29-50`; `App.tsx:93-95`; `features/remoteConfig/ForcedUpdateScreen.tsx:22-26,54-65`.
- SHIPPED maintenance banner from server: `services/remoteConfig.ts:48-49`; `App.tsx:308`; `features/remoteConfig/MaintenanceBanner.tsx`.
- SHIPPED config works offline (last-known-good in MMKV, defaults first): `remoteConfig.ts:5-12`; server-set API timeout `:46-47`.
- Backend base `https://api.fenzit.com/api/v1`: `config/index.ts:19-21`. Privacy and Terms links `config/index.ts:60-67`.
- Crash and analytics: Sentry, Firebase Analytics and Crashlytics (role only, no user id): `package.json:29-36`; `features/push/FirebaseBridge.tsx:18-19`. Android manifest strips advertising ID permission `AndroidManifest.xml:17-19`.

## 10. Account / Profile screens

- Owner Account tab rows: Employees, Customers, Your team (if manager), Attendance, Leave, Reports, Notifications, Privacy policy, Terms of service, Log out, Delete account, app version and build: `features/more/MoreScreen.tsx:284-445`.
- Employee Profile tab: identity card with change-photo and edit-name, My jobs summary, Your team (if manager), Payslips, Privacy, Terms, Delete account, Log out: `features/technicianApp/ProfileScreen.tsx:1-14,243-308`.
- Tracked admin/viewer own attendance reached from Account: `navigation/RootNavigator.tsx:247-254`; `navigation/types.ts:84-98`.

## 11. Privacy and permissions (good trust copy, all from code)

- Android permissions: Internet, Camera, Fine and Coarse location, Post notifications only; background location, foreground service, boot-receive, activity recognition, ad ID explicitly removed: `android/app/src/main/AndroidManifest.xml:3-10,17-29`.
- iOS: "Your location is used only while the app is open, to verify where you punch in and out. Fenzit never tracks you in the background." `ios/FenzitApp/Info.plist:53-54`; privacy manifest `ios/FenzitApp/PrivacyInfo.xcprivacy`.
- In-app copy: "Only at check-in and job steps, never in the background." `features/onboarding/PermissionsPrimerScreen.tsx:231-232`.

## John: capability by audience (use for feature pages)

- Owner/admin: set up offices with geofence and shift rules, see who is in right now, fix attendance with an audit trail, approve leave, create and assign jobs, review proof (photos, signature, location, timeline), approve employee-created jobs, generate PDF reports, add customers with map pins, invite employees by SMS, see payslips if tracked.
- Manager (employee with reports): approve leave and employee-created jobs for their subtree, apply leave for team members, see team list. Not a separate role, driven by "Reports to".
- Employee: check in/out with location, see policy and month calendar, apply for leave, run jobs step by step with photo, signature, location, call/navigate to the customer, get push alerts, view and download payslips.
- Viewer: read-only (see the live attendance picture), no writes.

## Sally: strongest visual moments (screens worth capturing)

1. Employee punch card on Today: big Check in button, tinted status card ("You are at the office, 12 meters away" / too-far in red with distance), worked-hours chip. `features/attendance/today/PunchCard.tsx`, `PunchStatusCard.tsx`, `PunchCardBackdrop.tsx`.
2. Owner Today dashboard: six KPI tiles with check-in %, per-person status chips (green, red, amber, blue) and the flag strips (Check-out missing, Fake location attempt). `dashboard/AttendanceDashboardScreen.tsx`, `LiveTeamPulse.tsx`, `FlagStrip.tsx`.
3. Owner Home: blue gradient attendance pulse card plus New job / Add customer / Add employee quick tiles. `features/home/components/TodayPulseCard.tsx`, `QuickActions.tsx`.
4. Office map pin picker with the geofence circle redrawing live as the radius changes. `offices/MapPinPickerScreen.tsx`, `PickerMapArea.tsx`, `GeofenceHero.tsx`.
5. Guided job: stepper rail with required-photo pill, then the signature pad "Sign here". `technicianApp/components/WorkflowStepper.tsx`, `SignatureScreen.tsx`.
6. Monthly calendar with colour-coded day statuses and day sheet showing distance from office. `attendance/calendar/MonthCalendar.tsx`, `DayDetailSheet.tsx`, `DayStatusLegend.tsx`.
7. Leave revoke sheet with split preview (what stays, what cancels). `leave/RevokeSheet.tsx`, `LeaveSplitSummary.tsx`.
8. Notification inbox: one card per job with stage stepper. `notifications/components/StageStepper.tsx`, `NotificationCard.tsx`.
9. Payslip detail: hero net pay, earnings and deductions cards, PDF button. `payslips/PayslipDetailScreen.tsx`.
10. Onboarding: animated splash and welcome hero, role cards with hand-drawn journey scene (shop, van, pin), trial welcome modal with crown badge. `features/splash/*`, `onboarding/IntentScreen.tsx`, `trial/TrialWelcomeModal.tsx`.
11. Setup wizard four-to-five step walk with illustrations. `attendance/setup/*`.

No store screenshots or listing copy are tracked in the repo (`PRODUCT.md` "Evidence on Hand"): marketing visuals must be freshly captured from a build.

## Claims to AVOID (not backed by code)

Works offline for punching or job updates; selfie/face/biometric check-in; breaks, lunch, overtime tracking; live employee tracking or live map; route optimisation; expenses/reimbursements; in-app payments or plan upgrades; Hindi or any other language; payroll processing, PF/ESI/TDS setup, or ESI challan on mobile (web only); WhatsApp or customer SMS updates; "manager" as a separate login role (it is a reporting line); a separate customer-facing app; Android-only wording (iOS is live too).

## Caveats

- Several server-side promises (OTP limits, ESI/PF rules, 5-photo limit being tenant-configurable, trial length) are enforced by `fenzit-be`; this audit only confirms what the app shows or sends. Verify against the backend before publishing numbers.
- Not reviewed line by line: every test file, design-system components, and the full dir of `components/ui`.
- Line numbers refer to the working tree at commit state on `main` on 2026-12-15 and may shift.
