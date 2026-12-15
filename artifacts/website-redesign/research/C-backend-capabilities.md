# C. Fenzit backend capabilities, from code only

Repo: `workspace/core/backend/fenzit-be` (NestJS 11 on Fastify 5, Bun, Supabase Postgres, Cloudflare R2).
Method: controllers, services, constants and migrations read directly. No live DB queried. 279 route decorators scanned across ~45 controllers. Paths below are relative to the repo root.
Status key: SHIPPED = code path exists and is wired. PARTIAL = exists with a stated limit. NOT PRESENT = no code found (grep for the term returned nothing).
Caution: `README.md`, `docs/*.md` and `project-context.md` in the BE repo are STALE (they still say "Phase 1", "owner/technician only", "mock OTP", "JWT 7d"). Do not use them for claims. Code wins.

## 0. Headline findings for marketing validation (John's view)

1. No pricing, plan tiers, seat limits, billing or payment gateway exist in the backend. Only a 180-day free trial and a manual "validity_until" date. Any price on the website is not backed by code.
2. Trial = 180 days (not 90 or 30). Set on company creation (`src/auth/auth.service.ts:707`, migration `20261201000001_trial_180_days_and_welcome.sql`). Trial expiry makes the OWNER read-only for writes; employees keep working (`src/common/guards/subscription-expiry.guard.ts`).
3. TDS is only an estimator inside the payroll run (new regime FY 2026-27). No Form 16 / 24Q / challan. Do not claim "TDS filing".
4. PF is computed (12% on basic, ceiling 25,000 from 2026-09-17). No ECR / EPFO file export found. ESI is computed AND has an ESIC monthly-contribution (MC) upload sheet export (.xls).
5. Professional Tax, LWF, gratuity, Form 16, bank advice/NEFT file: NOT PRESENT as features. Professional Tax appears only as an example name of a custom deduction head (`src/payroll/dto/payroll-deductions.dto.ts:34`). The owner can add a flat or percent head by hand.
6. Attendance is GPS geofence only (office circle radius 50 m to 1000 m, default 100 m). No selfie, face, biometric, QR or Wi-Fi check. Fake-location detection exists.
7. Notifications: in-app inbox + FCM push. SMS is used ONLY for OTP and the invite link. No email sending at all (email is only a web login identifier). No WhatsApp.
8. Security caveats that must not be marketed away: login JWT never expires (`src/app.module.ts:213-217`); a hardcoded dev email password and a master OTP `1039` exist behind the `OTP_DEV_ECHO` flag with "REMOVE AT GO-LIVE" notes (`src/auth/auth.service.ts:84`, `src/auth/email-login.constants.ts:12`). No app-level encryption found. Do not claim "bank-grade encryption", "SOC2", "ISO 27001" or "DPDP compliant" from code evidence.
9. Account deletion is a request queue reviewed by a platform admin, not self-service instant deletion. No automatic data retention/purge job found.

## 1. Auth, OTP, sessions

| Capability | Status | Evidence |
|---|---|---|
| Phone OTP login (country code + number, 4-digit code) | SHIPPED | `src/auth/auth.controller.ts:46,85` (`otp/send`, `otp/verify`) |
| OTP rules: valid 5 min, 5 sends per 10 min per number, 5 wrong tries lock the session | SHIPPED | `src/auth/auth.service.ts:73-76` |
| OTP over SMS via MSG91 with DLT template, sender ID FENZIT | SHIPPED (wired; template IDs in code) | `src/common/constants/sms-templates.ts:49-59`, `src/auth/msg91-sms-delivery.provider.ts` |
| Master OTP "1039" (pre-release) | PRESENT, gated on `OTP_DEV_ECHO`, marked remove-at-go-live | `src/auth/auth.service.ts:84` |
| Email + fixed password login (web) | PRESENT as DEV SHORTCUT with hardcoded password | `src/auth/email-login.constants.ts:12`, `auth.controller.ts:127` |
| Link an email to a phone account | SHIPPED | `src/auth/email-link.service.ts`, `auth.controller.ts:163` |
| Invite by phone (SMS with app download link) + resend | SHIPPED | `auth.controller.ts:197`, `src/auth/invite-sms.controller.ts` or `invite-sms/`; template at `sms-templates.ts:44` |
| Session tokens | PARTIAL | custom JWT, no expiry claim, only revocation is rotating the secret (`src/app.module.ts:213-217`). Realtime token is 1 hour (`auth.service.ts:97`) |
| Password / SSO / 2FA | NOT PRESENT | no code |
| Roles | SHIPPED | `platform_admin`, `company_admin` (owner), `employee`, `viewer` (`src/common/enums/role.enum.ts:7-11`). Permission map in `src/common/permissions/permissions.ts` |
| Manager hierarchy ("Reports to") with tree-derived approvers for leave/jobs | SHIPPED | `PATCH member/:userId/manager` (`members.controller.ts:163`), migration `20261126000004_membership_manager_hierarchy.sql` |

## 2. Organisation / tenancy / onboarding

| Capability | Status | Evidence |
|---|---|---|
| Multi-tenant companies, company profile + logo upload | SHIPPED | `src/company/company.controller.ts:37,59,85,103` |
| Business-type list (AC & HVAC, electrical, plumbing, appliance repair, pest control, cleaning, carpentry, painting, interior, locksmith, CCTV, solar, water tank, gardening and more) | SHIPPED | `supabase/migrations/20261107000013_edit_profile_company_avatar.sql:30-44` |
| Company timezone per tenant, INR formatting | SHIPPED (tenant timezone column used by payroll migrations; `src/common/format-inr.ts`) | |
| One owner per company | SHIPPED | `20261203000001_one_owner_per_company.sql` |
| Per-employee app visibility toggles (apply leave, shift/location, my month, leave history, payslips, your team, create jobs) | SHIPPED | `src/app-modules/app-modules.types.ts:13-21`; `PUT app-modules/global` and `member/:userId/app-modules` |
| Platform admin tools (user lookup, tenant validity override, app roadblock, Play Console dashboard) | SHIPPED (internal, not customer-facing) | `src/admin*`, `src/play-console` |
| Contact-us form endpoint | SHIPPED | `src/contact-requests/contact-requests.controller.ts:9` |
| Multi-language / i18n | NOT PRESENT | no locale/i18n modules in `src` |

## 3. Employees

| Capability | Status | Evidence |
|---|---|---|
| Employee list (paged), detail, role change, deactivate/reinstate, remove | SHIPPED | `src/members/members.controller.ts:41-302` |
| Employment data: join date, UAN (12 digits), ESIC IP number, PAN, bank account (9-18 digits), IFSC | SHIPPED (shape-validated, stored as entered) | `src/members/employment-rules.ts:5-10`, `members.controller.ts:233,262` |
| Bulk import from Excel: up to 500 rows, file up to 5 MB, template download, validate, commit, failed-rows xlsx, undo a batch | SHIPPED | `src/members/import/employee-import.columns.ts:10-11`, `employee-import.controller.ts:72-310` |
| Customer bulk import: up to 500 rows | SHIPPED | `src/customers/import/import-rows.types.ts:2` |
| Profile photo upload (image max 2 MB) | SHIPPED | `src/users/users.controller.ts:132,157`, `src/common/uploads/image-upload.ts:22` |
| Audit trail of who changed what, readable by owner | SHIPPED | `GET audit-log` `members.controller.ts:362`; payroll audit `GET payroll/audit` |

## 4. Attendance

| Capability | Status | Evidence |
|---|---|---|
| Multiple offices with GPS geofence circle (radius 50-1000 m, default 100) | SHIPPED | `src/attendance/dto/create-office.dto.ts:26-28`; CRUD + archive in `offices.controller.ts` |
| Check-in / check-out from the app with GPS | SHIPPED | `me-attendance.controller.ts:95,133` |
| Guards: accuracy worse than 100 m rejected, fix older than 30 s rejected, mock location rejected, replay-safe | SHIPPED | `src/attendance/constants.ts:5-22` |
| Fake-location alert to owner on the 3rd mocked attempt in a month | SHIPPED | `constants.ts:55`, `notification-events.ts` |
| Abuse block (counted rejections, 10-min block) | SHIPPED | `constants.ts:15-25` |
| Per-employee enrolment ("tracked"), office assignment per employee | SHIPPED | `enrolments.controller.ts` |
| Weekly offs per company + per-employee overrides | SHIPPED | `weekly-offs.controller.ts:55-171` |
| Holidays: add, edit, delete, bulk upload, impact preview, office-scoped, notify tracked employees | SHIPPED | `holidays.controller.ts:64-273`, `holidays-bulk.ts`, migration `20261126000001_holiday_office_scope.sql` |
| Day-status engine with 12 statuses: not_tracked, not_checked_in_yet, in_progress, weekly_off, holiday, worked_on_holiday, leave, half_day_leave, present, half_day, absent, checkout_missing; markers: corrected, leave_pending, checkout_missing, fake_location_attempt | SHIPPED | `src/common/day-status/keys.ts:11-31` |
| Late and early-checkout minutes; owner-set full-day / half-day hours | SHIPPED | `day-status.model.ts` (`computeLateMinutes`, `computeEarlyCheckoutMinutes`, `full_day_hours`/`half_day_hours` ruling at line 189) |
| Owner/manager manual corrections (status or times) with employee acknowledgement of attempts | SHIPPED | `corrections.controller.ts:40-152` |
| Owner dashboard (today tiles, per-office filter, flag strips) + trend | SHIPPED | `dashboard.controller.ts:35,59`, `dashboard.ts` |
| Monthly grid for company and for self | SHIPPED | `monthly.controller.ts:31,52` |
| Punch-level list | SHIPPED | `punches.controller.ts:27` |
| Shifts with named rosters, overtime pay | NOT PRESENT (no shift/overtime module; only full/half-day hour thresholds) |
| Selfie / face / biometric / QR / Wi-Fi attendance | NOT PRESENT |
| Offline check-in queue | PARTIAL: check-in has idempotency / replay handling (`check-in-out.replay.ts`); offline sync endpoint exists for jobs only (`src/sync/sync.controller.ts`) |

## 5. Leave

| Capability | Status | Evidence |
|---|---|---|
| Fixed 4-type catalog seeded per company: Earned (1/month, carry forward), Sick (0.5/month), Bereavement (annual), Comp-Off | SHIPPED | `src/attendance/leave-catalog.seed.ts:14-39`. Paid/unpaid and enable per type configurable (`leave-types.controller.ts:55`). Custom leave types are NOT possible (catalog is "FIXED", migration `20261119000000_leave_accrual_fixed_catalog.sql`) |
| Apply, preview impact, cancel (employee) | SHIPPED | `me-leave.controller.ts` |
| Approve / reject / revoke (owner or manager via tree), change type, on-behalf creation, coverage view | SHIPPED | `leave.controller.ts:202-321` |
| Balances, manual credit, accrual, carry forward | SHIPPED | `leave-balance.service.ts`, `leave.controller.ts:67,95` |
| Check-in auto-cancels same-day leave (with confirmation) | SHIPPED | `notification-events.ts` LEAVE_CHECKIN_AUTO_CANCEL |
| Pending-leave reminders, approver change notices | SHIPPED | `notification-events.ts` |

## 6. Jobs / field service (the original product)

| Capability | Status | Evidence |
|---|---|---|
| Customers: create, list (paged), edit, auto customer codes, bulk import | SHIPPED | `src/customers/customers.controller.ts`; migration `20261117130000_customers_overview_and_codes.sql` |
| Jobs: create, assign, list scopes (today/upcoming/overdue/history/all), edit, priority normal/urgent | SHIPPED | `src/jobs/jobs.controller.ts`, `enums/job-list-scope.enum.ts` |
| Job statuses: scheduled, in_progress, completed, cancelled, pending_approval, rejected | SHIPPED | `src/jobs/enums/job-status.enum.ts` |
| Ordered workflow steps (template per skill/service) the employee advances | SHIPPED | `jobs.controller.ts:197`, `workflow-template.model` |
| Employee-created jobs with owner approval (optional, off by default) | SHIPPED | module `create_jobs` default false; `jobs.controller.ts:142` |
| Attachments via presigned R2 upload, up to 50 MB each (default), report-a-bad-attachment flow | SHIPPED | `src/jobs/attachments.service.ts:34`, `jobs.controller.ts:241-296` |
| Skills catalog (service types) | SHIPPED | `src/skills`, migrations `20260920000001_expand_skill_catalog_28.sql`, `20261107000007_wider_service_catalog.sql` |
| Owner job report and approval queue | SHIPPED | `src/job-reports/job-reports.controller.ts` |
| Place autosuggest / reverse / geocode (Google Places, rate-limited) | SHIPPED | `src/places/*` |
| Offline sync of jobs to the app | SHIPPED (pull of assigned jobs) | `src/sync/sync.service.ts` |
| Invoicing, quotes, GST, payments from customers, inventory | NOT PRESENT |
| Live tracking / dispatch map / route optimisation | NOT PRESENT |

## 7. Payroll (largest module)

| Capability | Status | Evidence |
|---|---|---|
| Salary components (earning types) and salary structures per employee with a guarded formula language (percent-of, + - * /, max depth 8, 32 nodes, 100 lines) | SHIPPED | `src/payroll/formula.ts:21-24`, `payroll-components.controller.ts`, `salary-structures.controller.ts` |
| Salary revisions history (effective-dated) | SHIPPED | `salary-revisions.controller.ts:26` |
| Wage divisor setting: fixed-26, fixed-30 or calendar days | SHIPPED | `src/payroll/dto/payroll-settings.dto.ts:13`, migration `20261203000002_payroll_settings.sql` |
| Monthly run: loss-of-pay from attendance, leave, holidays, weekly offs, join/leave-date proration, per-employee overrides | SHIPPED | `payroll-run.controller.ts:51-182`, `payroll-run-engine.service.ts`, `run-lop.ts`, `run-window.ts` |
| Owner approval of a run, then permanent month lock (payslip date of issue stamped at lock) | SHIPPED | `payroll-run.controller.ts:104`, `payroll-config.controller.ts:97-124`, `payroll-lock.service.ts` |
| Off-cycle / extra payments: bonus, arrear, correction (positive) and recovery (negative, needs liability acknowledgment), repeat groups, cancel | SHIPPED | `payroll-offcycle.controller.ts:64-193` |
| Net-pay floor protection | SHIPPED | `src/payroll/net-floor.ts` |
| Custom deduction heads (flat or percent, on basic or gross), pause/resume/deactivate | SHIPPED | `payroll-heads.controller.ts`, `dto/payroll-deductions.dto.ts:22-24` |
| PF: 12% employee on min(earned basic, wage ceiling); employer share recorded equal (no EPS split) | SHIPPED | `src/payroll/statutory.ts:34-82`. Ceiling Rs 15,000 until 2026-09-16, Rs 25,000 from 2026-09-17 (statute encoded in code). Per-employee PF exclusion; PF config endpoints |
| ESI: employee 0.75% and employer 3.25%, ceiling Rs 21,000, daily-wage exemption Rs 176, wage base basic/gross, rounding up/nearest/none, owner-editable and effective-dated | SHIPPED | `src/payroll/esi-statutory.ts:33-40`, `payroll-esi.controller.ts` |
| ESIC monthly-contribution upload sheet (6-column .xls), with warnings for missing IP numbers | SHIPPED (code notes "confirm against the portal's own sample before first filing") | `src/payroll/esi-mc-export.ts:1-50`, `payroll-esi.controller.ts:130` |
| TDS estimate, new regime FY 2026-27: slabs 0-4L nil up to 30% above 24L, Rs 75,000 standard deduction, s.157 rebate to Rs 12L with marginal relief, 4% cess, monthly spread over remaining FY, leaver full-remainder | PARTIAL: estimator in the run, read-only config endpoint. Old regime, declarations, HRA, 80C, Form 16, 24Q: NOT PRESENT | `statutory.ts:84-180`, `payroll-statutory.controller.ts:139`, `payroll-run-engine.service.ts:825` |
| Payslip snapshot per employee per month; employee sees own history and month; PDF on request (queued, presigned URL) for owner and for employee | SHIPPED | `payroll-payslips.controller.ts:47-176` |
| Salary workbook export (Excel): summary, one row per payslip, earning/deduction lines, leave balances, skipped employees, run messages | SHIPPED | `src/payroll/salary-export.ts:1-14`, `payroll-payslips.controller.ts:64` |
| Payroll audit log | SHIPPED | `payroll-audit.service.ts`, `GET payroll/audit` |
| PF ECR file, Professional Tax calc, LWF, gratuity, bonus-act calc, Form 16/24Q, bank transfer (NEFT/bulk) file, payout via gateway | NOT PRESENT |
| Statutory rate tables live in code, not editable by owner (PF, TDS) | design note | `statutory.ts:6-13` (deliberate) |

## 8. Reports and exports

| Capability | Status | Evidence |
|---|---|---|
| Queued PDF reports, max 3 in flight per company, pause/resume queue, retry, status poll, ready/failed notifications | SHIPPED | `src/reports/README.md`, `reports.controller.ts:38-167` |
| Report types registered: Technician job activity, Attendance, Payslip | SHIPPED (3) | `src/reports/registry/*.definition.ts` |
| PDF engine: pdfmake with Inter font, branded header and footer, Lucide icons | SHIPPED | `src/reports/templates/brand-kit`, `engine/pdfmake-renderer.ts` |
| Excel exports: salary workbook, employee import failed rows, ESIC MC sheet, holiday and employee templates | SHIPPED | `exceljs`, `xlsx` deps in `package.json:59,67` |
| Custom report builder, scheduled email reports | NOT PRESENT |

## 9. Notifications

| Capability | Status | Evidence |
|---|---|---|
| In-app inbox with unread count, mark read | SHIPPED | `src/notifications/notifications.controller.ts:42-97` |
| Push via Firebase Cloud Messaging, device token register, background sweep, lock-screen privacy levels, copy table | SHIPPED | `src/push/fcm-push-sender.ts`, `device-tokens.controller.ts`, `push-copy.ts`, `push-sweep.service.ts` |
| Event types: holiday added/removed, fake location, leave applied/approved/rejected/revoked/cancelled, approver changes, "you haven't checked in" reminders (pg_cron), job assigned, pending-job events, report ready/failed | SHIPPED | `src/attendance/notification-events.ts`, `src/jobs/job-notifications.ts`, `src/reports/engine/report-notifications.ts` |
| SMS (MSG91, DLT) | PARTIAL: only OTP and invite link | `sms-templates.ts` has just `T-INVITE` and `OTP_LOGIN` |
| Email sending | NOT PRESENT (no mail provider) |
| WhatsApp | NOT PRESENT |

## 10. Subscription, billing, plans, pricing

| Capability | Status | Evidence |
|---|---|---|
| 180-day free trial for every new company; "Trial Plan" banner and one-time welcome flag | SHIPPED | `auth.service.ts:707`, `users.service.ts:167-300`, migration `20261201000001` |
| Expiry rule: owner writes refused after `validity_until`; employees, viewers, platform admin unaffected; reads always allowed; checked live every request | SHIPPED | `src/common/guards/subscription-expiry.guard.ts:21-60` |
| Platform admin can extend a company's validity | SHIPPED | `PUT admin/tenants/:tenantId/validity` (`admin-tenant-validity.controller.ts:31`) |
| Plan display facts on tenant: `plan_name` default "Enterprise", `billing_cycle` default "Annual", `auto_renews` default true | PARTIAL: display strings only, no logic behind them | migration `20261127000006_tenant_subscription_plan_facts.sql` |
| Plan tiers, price constants, per-employee seat counts, plan limits, upgrade flow | NOT PRESENT (grep for razorpay, stripe, invoice, seat, max_employees found nothing) |
| Payment collection, invoices to Fenzit customers, GST invoice, auto-renewal billing | NOT PRESENT |
| Employee count cap | NOT PRESENT (no limit enforced beyond 500 rows per import file) |

## 11. Security, privacy, retention, limits

| Capability | Status | Evidence |
|---|---|---|
| Postgres row level security | PARTIAL: 54 `enable row level security` statements across 60 tables created in migrations. Many newer tables are "RLS on, no policies, deny by default", with all access through the backend service role plus an explicit tenant filter (e.g. `20261203000002_payroll_settings.sql`). Cross-tenant RLS test skips without a real DB (`test/integration/rls-isolation.integration.spec.ts:55`) |
| Permission guard per endpoint (`@Can`) + subscription guard + JWT guard | SHIPPED | `src/common/guards/*` |
| Rate limits: OTP 5 per 10 min per number; email login 5 failures per 10 min; check-in abuse block; Google Places per-endpoint budgets (env tunable); import rate limit; report queue 3 in flight | SHIPPED | `auth.service.ts:73-76`, `email-login.constants.ts`, `attendance/constants.ts`, `places-rate-limit.store.ts`, `members/import/import-rate-limit.ts` |
| Idempotency keys (24 h replay) on money and write endpoints | SHIPPED | `src/common/interceptors/idempotency.interceptor.ts` |
| Spreadsheet safety: formula escaping, zip guard | SHIPPED | `src/common/spreadsheet/formula-escape.ts`, `zip-guard.ts` |
| Encryption at rest of PII (PAN, bank, UAN) at app level | NOT PRESENT (stored as plain columns; only disk-level encryption by providers, which this code does not show) |
| Account deletion: public request after OTP proof; platform admin reviews and resolves; some job/attendance records stay with the name removed | PARTIAL (manual review, no self-serve delete) | `src/account-deletion/account-deletion.service.ts:14-24` |
| Data retention / auto-purge policy | NOT PRESENT in code (only a notifications cleanup migration `20260909000004_notifications_cleanup.sql`) |
| Audit log | SHIPPED for member changes and payroll | see section 3 and 7 |
| Hosting | Render (Singapore, Docker) with Supabase "co-located" per comment; files on Cloudflare R2; metrics to Grafana Cloud via OTLP | `render.yaml:10-12`, `src/telemetry` |
| Compliance certifications (SOC2, ISO, DPDP) | NOT PRESENT as code or docs in this repo; cannot be claimed from here |
| Uptime / SLA | NOT PRESENT (only `/health` endpoint and telemetry) |

## 12. Sally's view: what real data exists for demo visuals

Real shapes you can mock faithfully:
- Owner dashboard: today tiles by status, per-office filter, "checkout missing" and "fake location" strips, avatars, 7 or 30 day trend (`dashboard-response.model.ts`, `trend-response.model.ts`).
- Employee day statuses with colour-worthy keys (12 statuses + 4 markers), late and early minutes, "corrected" marker, GPS vs manual source.
- Monthly attendance grid per employee, calendar cells, day-detail sheet with punches.
- Offices with radius (50-1000 m), holiday list with office scope, weekly-off pattern.
- Leave: balance cards for Earned / Sick / Bereavement / Comp-Off, request card, approver chain, coverage view.
- Payroll: run summary (employees, skipped with reasons, warnings), payslip with earnings, deduction lines (PF, ESI, TDS, custom heads), net pay, slip number, date of issue, lock and "approved" state, off-cycle lines (Festival bonus is the API's own example, max 80 chars).
- Employee app: 7 switchable components (Apply leave, Shift and location, My month, Leave history, Payslips, Your team, Create jobs).
- Jobs: statuses scheduled / in progress / completed / cancelled / pending approval / rejected, urgent flag, step workflow, photo attachments, customer name and address, business-type labels (AC & HVAC, pest control, etc.).
- Indian specifics usable in visuals: INR formatting (`format-inr.ts`), UAN 12 digits, ESIC IP 10 digits, PAN, IFSC, FY 2026-27 slabs.
Avoid showing: anything implying selfie or face check, shifts and overtime, Professional Tax line as an automatic row, Form 16, invoices, pricing tiers, email or WhatsApp alerts, live map tracking.

## 13. Caveats about this research

- Code only. I did not run the app, so "SHIPPED" means wired in code, not verified live or released to the stores.
- I did not read every service line by line; payroll rounding, leave accrual maths and the notification reminder schedule (pg_cron) are taken from file headers, DTOs and constants.
- Whether the web admin (fenzit-web) and mobile app expose every endpoint was not checked here.
- Whether MSG91 DLT is live in production is not shown by code (the master-OTP comment says DLT SMS was not live at that time).
- Supabase region and any encryption settings are provider config, not visible in this repo.
