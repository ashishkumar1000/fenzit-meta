# E - Sprint truth for the website redesign

Read-only research, 2026-12-15. Sources: S = artifacts/implementation-artifacts/sprint-status.yaml (last_updated 12-10-2026, line 25), D = artifacts/implementation-artifacts/deferred-work.md, PM = workspace/core/frontend/fenzit-web/PRODUCT.md. Lenses: John (PM) and Sally (UX). The BMAD resolver was skipped (sandbox-blocked). I did not open the two agent SKILL.md files; the lenses are applied by role only.
Citations are file:line. Where a claim has no source I say so.

## 0. Headline facts for copy writers

- Product name is Fenzit. User-facing word is "Employee", never "Technician" (PM:24). Plain English, Indian English, no Hindi words (PM:23-25). Hindi localization is deferred by the owner (PM:25).
- Pricing: nothing is on record. The home-page research says "No prices" and allows "Free to start" only if the owner confirms (research/web-home-page-2026-10-19.md:13). The onboarding scope decided "no commerce copy: no free trial, no paid plans" (ux-designs/onboarding-redesign/onboarding-redesign-scope.md:61, :65). PM:42 says no marketing content, testimonials or customer evidence exist, and nothing may be invented.
- Trial: the backend gives every new company 90 days. After that an owner's writes return 402 SUBSCRIPTION_EXPIRED, and employees are not blocked (specs/spec-app-roadblocks/SPEC.md:18-24, :60). Manual extension is a backend endpoint only (SPEC.md:26, :50). The Play listing draft says "Every team gets 90 days free... We will tell you the price for your team before the trial ends" (play-listing/listing-copy.md:36-38). This conflicts with the onboarding "no trial copy" decision (above). Ask the owner before the site says "90 days free".
- Plans or tiers: none on record.
- Compliance claims on record (all can be cited):
  - DPIIT recognition certificate DIPP290906, valid to 20-09-2036. It is real and citable. No official badge asset exists and none may be made up. The badge design is an open owner decision (PM:33, :38).
  - Data separation per company, and OTP sign-in via MSG91 with a DLT-approved template, sender FENZIT (S:102-119, S:449-458).
  - Privacy policy and in-app account deletion with consent for Play compliance (S:396-412). Play listing links https://fenzit.com/privacy-policy and /delete-account (listing-copy.md:40-41).
  - Payroll statutory features (PF, ESI, TDS, Form V payslip): see section 1, but no website claim of "compliant" has been signed off. The Frappe benchmark gaps (S:557-571) show professional tax (PT) is not built.
- Stage: the site is live (S:309 "confirmed the site is live 2026-10-25"). Meta descriptions still say "Launching 2026." (S:309, D:932). The Play Console steps are still manual (S:412). Whether the Play or App Store listings are public is not stated in the sprint file. The only store facts are: App Store 1.4.11 was Waiting for Review, and 1.4.12 (build 10412) is on TestFlight, to submit after 1.4.11 clears (D:1767-1782, 2026-12-02). In Epic 28 the app release is "not declared" (S:710).

## 1. SHIPPED / done (grouped by customer theme)

### Jobs and field work
- Epic 1 done (S:31-36): address search and a map pin for customers (1-1..1-5).
- Epic 2 done (S:41-43): exact map navigation from the job (2-1, 2-2).
- Epic 3 done (S:45-50): live owner job status updates, a notifications bell, and deep links to jobs (3-1..3-4).
- Epic 4 and Epic 5 done (S:48-59): a skills catalog, skill-tagged jobs, a step-by-step workflow, auto-advance on attachment, exact employee matching (4-1..4-5, 5-1..5-4).
- Epic 7 done (S:66-76): GPS location captured at job steps that require it, plus the distance from the job site (7-1..7-10). The owner toggle 7-9 was superseded; the step setting is the single source (S:75).
- Epic 9 done (S:99): a full-screen photo and signature viewer.
- Epic 11 done (S:125-133): home quick actions, redesigned new-job pickers for skill, customer and employee, a time-urgency colour rail on job cards, a redesigned More screen.
- Epic 22 done (S:476-484): employees can create jobs, with per-employee owner approval, notifications and reports. Mobile is in app 1.4.4 (S:483). The web approvals queue and reports are done (S:484).
- Owner bulk customer import (Excel) done 2026-11-29 (S:445).
- Employee bulk Excel import done (S:622-631): template, validation, background commit, SMS now or later, history, all-or-nothing undo.

### Attendance and leave (the module ships as "optional")
- Epics 14-19 done (S:179-230). Included:
  - offices with a geofence radius and a map pin picker,
  - weekly offs and holidays,
  - enrolment, with a setup wizard,
  - check-in and check-out with fake-location alerts and a rate limit,
  - a leave lifecycle: apply, approve, revoke, cancel, split, on-behalf,
  - a day-status engine and days worked,
  - owner corrections with an audit history,
  - scheduled reminders,
  - an owner dashboard, a monthly view, an employee self-view.
- Epic 20 done (S:241-275): leave day-sheet actions, a "short day" tile, a Today-tab punch button, an office setup pass with the pin address shown.
- Epic 27 done (S:595-599) and the leave redesign round (S:604-606): a leave console with Types, Requests and Calendar tabs, a two-tab mobile leave, a per-office holiday console with bulk .xlsx upload.
- Earned-leave accrual and balances (23-13, S:536), with leave balances in the app (23-14, S:540, released in 1.4.7).
- Attendance PDF report done (S:580-585), and Epic 12 owner PDF reports done (S:140-147): a technician job activity report with a retry.

### Reporting hierarchy and approvals (Epic 24, status in-progress)
- Done: 24-1..24-6b, 24-8 (S:500-509, S:511). The company reporting hierarchy covers manager-scoped leave and job approvals, a "Your team" area in the app, a web Reports-to column and profile editor, and the owner as default manager.
- Not done: 24-7 retire the old RPC is backlog (S:510).

### Payroll (the largest recent theme)
- Epic 23 done 2026-11-21 (S:526-540): employment data for payroll, a leave-type catalog with loss of pay, salary components and structures, PF and TDS statutory engine, a monthly run engine, a lock with audit, a Form V payslip PDF, off-cycle payouts, web payroll configuration, web runs, lock and audit, mobile payslips (app 1.4.6), leave balances in the app (1.4.7).
- Epic 28 done 2026-12-08, 20 stories (S:692-713): simple payroll for small businesses.
  - No salary calendar or state rules. The owner is one super admin who alone locks a month (S:680-687).
  - Extra payments and recoveries: add, edit, cancel, repeat every month, PF tick box (S:700-709).
  - Payslip extras on web and in the app (S:708, S:710).
  - Owner approves the payroll run (S:711).
  - Everyone active is tracked and paid, with a day-by-day payslip breakup on the web Salary tab and a Locked or Open month chip (S:712).
  - The money rules are proven in the real database (S:713).
  - Open in the epic note (S:692): deploy of BE, web and app; an AC9 manual check; old journey legs ledgered. The old note about "retrospective not yet run" conflicts with the no-retro rule (S:15-16).
- ESI (Employees' State Insurance), a configurable statutory deduction (S:722-731):
  - done: esi-0 amendment, esi-3 web settings, esi-4 app payslip fields, esi-5 tests, esi-6 ESIC monthly return export (.xls), esi-7 web download button;
  - the later Runs-tab redesign is done (S:731);
  - esi-1, esi-2a and esi-2b are marked "built", not "done" (S:724-726), while the epic note says BE is "built and pushed" (S:717-721). Treat ESI as shipped in code but with a status wording gap. The epic is still "in-progress".

### Company, access and admin
- Employee app availability: owner-controlled app modules done (S:639-650).
  - 1a, 2, 3, 4, 5, 6, 7, 8, 9, 10 done.
  - Only eav-1b is open (S:643).
  - Seven switches, per company and per person, on the web Settings, with enforcement in the app and the backend (S:644-646).
- Web profile and organisation logo (Epic pol-1..3, S:659-662).
- Invite SMS with a download link plus resend (Epic 21, live 2026-11-17, S:447-463). The public app download page is live at https://fenzit.com/app/download (S:451-452).
- Real OTP SMS through MSG91 (Epic 10, S:102-119).
- Web admin console and staff Inspect, and a company Settings page (S:370-394, S:644).
- Play privacy compliance: in-app legal links and in-app account deletion (S:396-412).
- iOS 27 SDK readiness, with iPhone build 1.4.12 on TestFlight (S:674-678, D:1767-1782).
- Correlation and session IDs for support observability (Epic 13, S:160).

### fenzit-web (the public site) itself
- SEO fundamentals, an attendance page, 5 field-tracking use-case pages, then 15 more SEO pages: 23 public URLs in total (S:312-334). All were verified under a "shipped-features manifest" (S:324-325), which means the pages avoid live-map, route-optimisation and offline claims. Region-neutral copy has guards (S:336-340).
- Console host split: the console is served on console.fenzit.com (D:1788-1792).

## 2. In review or in progress

- Epic 24 "in-progress" (S:486): 24-7 is blocked and is not started (S:510).
- Epic 25 in-progress (S:494-499): the attendance and payroll QA sweep, with 192 test cases.
  - 25-4 execution is in progress.
  - 25-5 triage and batch fixes is backlog.
- Epic ESI in-progress (S:722): the ESI stories marked "built" (S:724-726).
- Employee app visibility in-progress (S:639): only eav-1b remains (S:643). The migration to drop memberships.can_create_jobs is written but not applied (S:650).
- 28-20 follow-ups (S:712): the backend deploy before the web chips show; two employee LOP-days cases unverified; a zero-attendance run gate not decided.
- Firebase push plan (FCM, Crashlytics, Analytics) has frontmatter status "in-progress" (artifacts/implementation-artifacts/plan-firebase-integration.md:5). It is not tracked in the sprint file. Push-related stories are marked done inside epics 22 and 24: BE push on job submission (22-5, S:481) and push tap verified on device (ios27-4, S:678). I cannot confirm push is fully live, so do not make a headline claim without asking the owner.

## 3. Planned (backlog, not started)

- Epic 26 Payroll V1, Frappe-benchmarked, registered 2026-11-21 (S:542-571).
  - epic-26: backlog (S:557). All stories are ready-for-dev.
  - Planned: TDS by tax year (26-1), a component-type taxonomy (26-2), professional tax by state (26-3), the employer PF/EPS split (26-4), a run preview (26-5), a salary register and bank advice export (26-6), payslip by email (26-7), an admin payslip viewer (26-8), payslip year-to-date fields (26-10), a mobile YTD hero (26-11), an attendance sheet export (26-13), a report queue pause UI (26-14).
  - Superseded and not built: 26-9 off-cycle staging UI and 26-12 recurring off-cycle (both replaced by Epic 28, S:566, S:569).
  - 26-1 matters. The TDS financial-year 2026-27 slabs are hard-coded and break payslips from 2027-04-01 (S:553). Treat "any financial year" as not yet true.
- Epic 6 (S:80-81): consistent error envelope, backlog (6-1).
- Epic 25-5 triage (S:499).
- 24-7 (S:510); eav-1b (S:643).

## 4. Deferred, dropped or parked

- Epic 8 offline-first sync, deferred 2026-09-11, "not doing" (S:83-89). So the site must not claim offline use. The research page says the same (research/web-home-page-2026-10-19.md:40).
- 11-2 Today sort, dropped (S:125).
- Web staff admin user management, parked (S:350).
- Hindi UI and localisation, deferred (PM:25).
- Live GPS tracking, invoicing, UPI, GST and payments, free-trial and card copy, SMS job alerts, an interactive demo: all rejected in the onboarding scope (onboarding-redesign-scope.md:65). The research page says there is no customer portal, accounting sync or trip distance report (research/web-home-page-2026-10-19.md:41).
- Attendance PRD non-users for v1: owners marking their own attendance, and field-only employees whose owner has not enabled attendance (prds/prd-Fenzo-attendance-2026-09-25/prd.md:40-45). The old statement "payroll not in v1" is superseded by Epic 23 and Epic 28.
- Payroll non-goals (Epic 28 PRD): quantity-times-rate payments, bulk or CSV import of extras, approval workflows for bills, loan EMI with interest, professional tax, labour welfare fund, statutory bonus calculator, automatic overtime, employee claims (prds/prd-Fenzit-2026-12-03/prd.md:35-55). ESI was later brought into scope (S:715-731).
- Maps key must be restricted before launch (S:184-196). The Android and iOS key restriction is a launch-gating item.
- Other pre-launch items: CI enforcement of the row-level-security isolation tests (D:400), an opaque invite token (D:410).

## 5. Launch-gating and owner decisions (John)

1. Pricing and trial wording: undecided on record (see section 0). Owner call needed.
2. Store availability: the store state is only partly on record (D:1767-1782). Check before putting "Download on App Store" or "Get it on Google Play" on the site.
3. DPIIT badge: an open owner decision (PM:33).
4. Payroll copy: do not say "any financial year", "professional tax", "bank file" or "payslip email" until Epic 26 ships.
5. Do not claim offline mode, live GPS tracking, invoicing or payments.
6. Epic 28 and the ESI stories are shipped in code. The deploy and app release are not declared (S:692, S:710), so check the live site and store builds before claiming they are available.

## 6. Recent work (since ~2026-10-16) the public site probably does not mention

The site pages (S:312-334) were written on 2026-10-25, before most of this shipped. I did not read the live site, so "probably" is a judgement from dates.
- Payroll end to end: Epic 23 (2026-11-17..21), Epic 28 simple payroll and extras (2026-12-03..08), ESI (2026-12-09..10), payslips in the app (1.4.6), leave balances (1.4.7).
- Reporting hierarchy and manager approvals (2026-11-16..27).
- Employee-created jobs with approval (2026-11-12..14).
- Owner-controlled app modules per company and per person (2026-12-01..03).
- Employee bulk import and owner bulk customer import (2026-11-29..30).
- Invite SMS with a download link (2026-11-17).
- Leave console, holiday console, earned-leave balances (2026-11-24..26).
- Web profile and organisation logo (2026-12-02).
- Account deletion and privacy links (2026-11-03).
- iPhone support: iOS 27 readiness and the TestFlight build (2026-12-02..03).
- Short-day tile, Today punch button, office pin address (2026-10-01..18).

## 7. Personas and design rules on record (Sally)

- Product owner persona: small-business owners in India running field service teams (electronics repair and similar trades). They use the web console from a browser. Employees use the Android app in the field (PM:11).
- Attendance PRD journey personas: Rakesh, a pest-control owner with 12 employees and two offices; Priya, an office coordinator; Arjun, who applies for leave (prds/prd-Fenzo-attendance-2026-09-25/prd.md:49, :57, :65). These are illustrative, not customer evidence (PM:42).
- Payroll personas: the payroll admin, any company admin who runs payroll, with the owner as the one super admin who locks; and the employee who reads the payslip (prds/prd-Fenzit-2026-12-03/prd.md:24-31).
- Positioning (inferred, "confirm with owner"): verification-first attendance, with location-verified check-in against a geofence tied to job records, so attendance and jobs form one record per employee per day (PM:17-19).
- Product principles: plain-English clarity first; the record is the truth (no invented numbers); mobile-first parity (PM:44-48).
- Tone for attendance: calm, factual, sentence case, no emoji, exact and never vague (ux-designs/ux-Fenzo-2026-09-25-attendance-leave/EXPERIENCE.md:72-74).
- Design rules from the UX work: use only the Fenzit design system tokens; verified claims only (onboarding-redesign-scope.md:11-16).
- Brand commitments: name Fenzit; DPIIT certificate is real; no fake badge (PM:35-38). No testimonials, customers or benchmarks may be invented (PM:42).
- Console and site rules: sentence case; responsive at 360, 390, 768 and 1280 px; "Employee" not "Technician" (fenzit-web CLAUDE.md in the session context).

## 8. Items I could not confirm (do not guess)

- Whether the Play Store or App Store listing is public today.
- Whether push notifications are fully live.
- Whether the live web console already carries the 28-20 chips (a BE deploy is needed first, S:712).
- Any price, plan name, or trial rule beyond the 90-day backend default.
- Where in repo history the public site text mentions payroll (I did not read fenzit-web pages).
