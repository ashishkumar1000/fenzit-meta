# A. Current public site inventory (fenzit-web)

Read-only research. Repo: `workspace/core/frontend/fenzit-web` (all paths below are relative to it). Lenses: John (PM: claim / audience / CTA / gaps) and Sally (UX: layout, flow, visuals, mobile). "FLAG" = looks stale, inconsistent or unverifiable; truth is not judged.

Caveats: I did not run the site in a browser, so UX notes come from TSX/CSS ("what the code does"), not from a visual check. I did not open the bmad-agent-pm / bmad-agent-ux-designer SKILL.md files; John and Sally are used only as the two lenses named in the brief.

---

## 0. Stack, routes, shared rules

- Vite + React, React Router, CSS Modules, lucide-react icons, Inter only. Rules: `CLAUDE.md:7-30`. Static prerender of public pages: `scripts/prerender.ts:1-30`.
- Route table: `src/app/routes.tsx:46-` (public routes `:61-107`; use-case routes generated from the registry `:92-95`; `*` 404 at `:549`).
- `PRODUCT.md:42`: "No marketing content, testimonials, or customer evidence exist in-repo. Future surface work must not invent customers, benchmarks, or claims." (Compare with the client strip in 2.2 and the savings numbers in section 3.)
- `PRODUCT.md:11`: audience = "Small-business owners in India running field service teams (electronics repair and similar trades)". `PRODUCT.md:23`: "owners are not desktop-software natives — plain English is a hard requirement". `PRODUCT.md:25`: Hindi localization deferred (owner, 2026-10-03). `PRODUCT.md:19`: positioning is marked "[Inferred from implementation — confirm with owner.]" ("verification-first attendance ... attendance and jobs form one connected record").
- Product principles `PRODUCT.md:46-48`: plain English first; "never invent numbers the backend did not produce"; mobile-first parity.
- Copy rule: user-facing copy says "Employee", not "Technician" (meta CLAUDE.md). Public leftovers: URL `/technician-tracking-software` (`pageMeta.ts:89-94`), internal id `technician-rule` (`DeleteAccountPage.tsx:43`), `HOURS_SAVED_PER_TECHNICIAN` (`savings.ts:4`).

### Public route list (32 indexable pages)
Home head lives in `index.html`; the other 31 are in `PUBLIC_PAGES` (`src/app/pageMeta.ts:241-273`).

| Route | Component | File |
|---|---|---|
| `/` | HomePage | `src/pages/HomePage.tsx` |
| `/features` | FeaturesPage | `src/pages/FeaturesPage.tsx` |
| `/attendance` | AttendancePage | `src/pages/AttendancePage.tsx` |
| `/pricing` | PricingPage | `src/pages/PricingPage.tsx` |
| `/book-demo` | BookDemoPage | `src/pages/BookDemoPage.tsx` |
| `/app/download` | DownloadAppPage | `src/pages/DownloadAppPage.tsx` |
| `/partners`, `/data-safety` | PartnersPage, DataSafetyPage | `src/pages/InfoPages.tsx` |
| `/privacy-policy`, `/terms`, `/security-trust` | LegalPage wrappers | `src/pages/LegalPage.tsx`, copy in `src/pages/legalCopy.ts` |
| `/delete-account` | DeleteAccountPage | `src/pages/DeleteAccountPage.tsx` |
| 20 use-case routes | UseCasePage template | `src/features/use-case/components/UseCasePage.tsx`, content `src/features/use-case/content/*.ts` |
| `*` | NotFoundPage | `src/pages/NotFoundPage.tsx` |
| `/login`, `/admin/**` | client-only console | out of scope (noindex shells, `pageMeta.ts:280-306`) |

Header + Footer wrap every public page except the 404.

---

## 1. Shared shell

### 1.1 Header (`src/features/landing/components/Header.tsx`)
- Blue promo strip: "The Fenzit app is live on Google Play and the App Store." + links "Get the app" (`/#get-app`) and "Call +91 92792 30451" (`:27-35`); strip bg is `--color-primary` (`Header.module.css:1-11`).
- Sticky white bar: logo + "Fenzit" + a "Startup India" wordmark image (`:53-61`). Nav (`:15-21`): How it works (`/#how-it-works`), Features (`/#features`), Questions (`/#faq`), Pricing, Book a demo. Right side: "Log in" (`/login`) or "Console" (signed in) (`:78-86`).
- FLAG (Sally, mobile): `.nav { display: none }` with display only at `min-width: 768px` (`Header.module.css:87-89`, `:128-132`). `Header.tsx` has no hamburger or drawer. Below 768px the bar holds only logo, Startup India wordmark and "Log in". Pricing, Features and Book a demo are reachable only via in-page buttons and the footer.
- FLAG (Sally): `/#...` links are plain `<a>`, so from any inner page they cause a full page load of `/` (`Header.tsx:16-18`, `:67`).
- FLAG (compliance): the Startup India wordmark is commented `TEMPORARY, LOCAL TEST ONLY ... Remove or replace before any commit or deploy` (`Header.tsx:9`, `:53-54`; `DpiitBadge.tsx:3`, `:31-33`). The file `src/assets/brand/startupindia-wordmark.LOCAL-TEST.png` is tracked in git (appears in `git ls-files`; clean tree) and is rendered in header, trust card and footer chip. `DpiitBadge.tsx:32-33`: "Permission to publish it has not been confirmed in writing." `PRODUCT.md:38`: "no official Startup India badge asset exists and none may be fabricated."

### 1.2 Footer (`src/features/landing/components/Footer.tsx`)
- "Company" list (`:14-20`): Pricing, Book a demo (badge "Live"), Your data (padlock), Partners, Get the app.
- Note card (`:116-121`): "Built for high-trust field teams" / "Empowering field employees, contractors, and distributed fleets with accurate real-time geofenced intelligence." FLAG: "contractors", "distributed fleets", "real-time geofenced intelligence" are not backed by product docs; a use-case FAQ says "Fenzit does not show a live map of employees moving between jobs" (`acService.ts:62`).
- DPIIT chip (`:124`); social links LinkedIn/Instagram/Facebook (`:127`, `contact.ts:10-12`); small store badges (`:128`); "Questions?" phone + email (`:129-147`).
- "Solutions & capabilities" cards (`:23-45`) with notes: "Platform overview", "Unified shift tracking", "App on Google Play & App Store", "Location-verified logs", "Approval workflows", "Status & dispatch", "Route & milestone sync" (Employee tracking), "Tailored multi-location enterprise suite" (Service businesses). FLAGS: "Route & milestone sync" and "enterprise suite" are not described on those pages (`technicianTracking.ts:62-68` says no route planning or live map).
- "Industry verticals" with "14 specialized workflows" and 14 tags (`:55-71`, `:170`). FLAG: all 14 pages share one template.
- Legal strip: Privacy Policy, Terms of Service, Security & Trust, Delete Account; "© 2026 Fenzit. All rights reserved." (`:47-53`, `:198`).
- FLAG: "Live" badge on Book a demo (`:16`; comment `:13` "the one that takes sign-ups today") reads like a pre-launch leftover. Label "Your data" (`:17`) vs page title "How Fenzit keeps your business data separate" (`pageMeta.ts:189`).

### 1.3 Config (`src/config/*`)
- `contact.ts:5-12`: phone `+91 92792 30451` (`tel:+919279230451`), email `hello@fenzit.com`, LinkedIn `https://www.linkedin.com/company/fenzittechnology/posts/`, Instagram `https://www.instagram.com/fenzittechnology/`, Facebook `https://www.facebook.com/people/Fenzit/61591180153893/?sk=followers`. FLAG: LinkedIn goes to the `/posts/` tab and Facebook to `?sk=followers`.
- `appStores.ts:6,16`: Play `https://play.google.com/store/apps/details?id=com.fenzit`; App Store `https://apps.apple.com/app/id6838286809` ("live since 2026-11", `:15`); Play intent link `:12-13`.
- `console.ts:8`: `https://console.fenzit.com`.
- `recognition.ts:2-18`: certificate `DIPP290906`, year 2026, valid to 2036-09-20; issued 29-10-2026 to "FENZIT TECHNOLOGY LLP"; valid "only while turnover stays at or below Rs 200 Cr"; `verifyUrl` set to a startupindia.gov.in link.
- `env.ts`: only `VITE_API_BASE_URL` (`:16-60`); API origin `api.fenzit.com` appears in `index.html:79`. No analytics or CRM config.

### 1.4 Reusable UI
- `StoreBadge` (`src/components/ui/StoreBadge.tsx:1-70`): Google Play PNG + App Store SVG, external links in new tab.
- `LinkButton` primary/secondary; `Container` max 1440px, gutters 16px/24px at 768 (`Container.module.css:1-12`); `SectionHeading` left-aligned, max 640px, title 28px -> 36px at 768 (`SectionHeading.module.css`).
- `DpiitBadge` chip and card (`src/components/ui/DpiitBadge.tsx`).

---

## 2. Home `/` (`src/pages/HomePage.tsx`)

Section order (`HomePage.tsx:17-29`): Strip + Header, Hero, Clients, Audience, Features, HowItWorks, Trust, Faq, CallBack, GetApp, Footer.

Head (in `index.html`): title "Fenzit — Jobs, Attendance and Leave Software" (`:6`); description "Fenzit runs field jobs, attendance and leave in one app for AC service, plumbing, delivery and field teams. Live on Google Play and the App Store." (`:7`); OG description "Assign jobs, dispatch your team, and track every task in real time. Built for AC service employees, plumbers, delivery teams, and collection agents. Live on Google Play and the App Store." (`:22`); JSON-LD SoftwareApplication "Fenzit lets owners add employees, assign and dispatch jobs, and track every task in real time — for AC service employees, plumbers, delivery teams, and collection agents." (`:68`). FLAG: three different product descriptions on one page; "AC service employees" wording. `og:locale` is `en_US` (`:25`) for an India audience. `theme-color` is `#1868db` (`index.html:10`, `public/site.webmanifest`) vs brand primary `#1A56DB` (`tokens.css:54`). FLAG.

1. **Hero** (`Hero.tsx`)
   - H1: "Run your jobs, attendance and leave **in one place.**" (accent blue) (`:13-16`).
   - Sub: "Use Fenzit for field jobs, for attendance and leave, or for both. Owners set it up once, and the team uses it on their phones. Every team gets 180 days free." (`:17-20`).
   - CTAs (`:21-32`): store badges; "Request a call back" (`#call-back`, secondary); "Book a demo" (`/book-demo`, secondary); "See what it does" (`#features`, secondary). FLAG (John): no primary-weight CTA; three secondary buttons + two badges in one wrapped row.
   - Visual `HeroPreview` (`HeroPreview.tsx:9-15`): an HTML mock card (aria-label "Sample of the Fenzit app") with two panels over a dot grid. "Jobs": Water tank cleaning / Done / Ravi K. 9:00 AM; Pump repair / In progress / Sunita M. 11:30 AM; Gate fitting / Scheduled / Arjun T. 2:00 PM; Completed (1) / In Progress (1) / Scheduled (1) (`HeroJobsPanel.tsx:16-39`, `:50-56`). "Attendance and leave": "Office location: HQ Connaught Place", "Checked in 8:45 AM", "GPS: 28.6315° N, 77.2167° E (Accurate 3m)", "Monthly attendance / Report for each person", "Leave request / Ravi K." (`HeroAttendancePanel.tsx:17-49`). The mock is not a screenshot of the real app; visible text does not say "sample".
   - Layout: single column; copy centred above full-width preview from 768px (`Hero.module.css:42-69`); H1 36px mobile, 48px desktop (`:19`, `:53`). Panels stack on phone, 2 columns at 768 (`HeroPreview.module.css:15-22`).

2. **Clients** (`Clients.tsx`): H2 "Trusted by growing businesses"; lead "From regional workshops to nationwide operations, companies rely on Fenzit for real-time field operations." (`:9-14`). Nine cards in an infinite marquee: 48s linear loop, paused on hover (`Clients.module.css:53`, `:66-68`), edges masked by a gradient (`:34-41`). Names/places (`Clients.tsx:11-21`): Surya College (Chhattisgarh), Raj Electronics (Bihar), Crown International (Hyderabad), Surya International School (Jagdalpur), Master Mind (Jharkhand), Pearl (New Delhi), Aircool Airconditioners (New Delhi), Fem Pharma (New Delhi), Zuba Spirits (Mumbai).
   - Marks are hand-drawn placeholders: "The clients are real businesses that have not supplied logos yet — these stand in until they do" (`ClientMarks.tsx:4-9`).
   - FLAGS: "nationwide operations" and "companies rely on Fenzit" are unverifiable in-repo (`PRODUCT.md:42`). A college, a school, pharma and spirits companies do not match the "field service trades" audience (`PRODUCT.md:11`). "city" field holds states. Invented marks stand in for client logos. Marquee loop and gradient mask vs design-system "no gradients ... no decorative loops" (`DESIGN_SYSTEM.md:135-141`); reduced-motion fallback exists (`Clients.module.css:134-`).

3. **Audience** (`Audience.tsx`): H2 "Built for owners and employees"; lead "Owners set up jobs and attendance. Your team uses the app on their phones." (`:45-49`). Two cards on a faint dot-and-cross SVG pattern (`:85-98`):
   - "For owners": "Create jobs and assign the right skill and team." / "Turn on attendance, set office locations and approve leave." / "See live job status, and get PDF reports." (`:19-24`).
   - "For employees": "Check in and out, and see your own month." / "Apply for leave from your phone." / "See today's jobs, and mark each step done with photos and the customer's signature." (`:29-34`).
   - Art: two hand-drawn glyphs, clipboard+chart and phone+pin+check (`AudienceArt.tsx:9-55`). FLAG: repeating pattern vs `DESIGN_SYSTEM.md:135-136`.

4. **Features** (`Features.tsx`): H2 "Everything your team needs, in one place"; lead "Use any one of these on its own, or several together." (`:43-47`). Four cards, each with pill, one line and a decorative mock (`:9-36`, previews `:64-113`):
   - "Jobs and live status" [Live updates]: "Create jobs and follow each step as it changes." Mock "AC service visit / In progress / Ravi Kumar".
   - "Photos and signatures" [Proof of work]: "Employees add photos and the customer's signature." Mock "Customer sign-off ... Signed by Priya Sharma".
   - "Customers and addresses" [Address search]: "Save customers with address search, then open directions in one tap." Mock "Sharma Traders Pvt. Ltd., 42 MG Road, Bengaluru" + Directions.
   - "Attendance and leave" [Office locations]: "Check in at your office locations, see monthly attendance, and handle leave requests." Mock map + "Leave request approved".
   - Link row (`:119-127`): "See attendance and leave in detail" (`/attendance`), "Track field jobs live" (`/field-job-tracking`), "See the full feature list" (`/features`).

5. **HowItWorks** (`HowItWorks.tsx`): H2 "How a job works"; lead "Jobs are one way to use Fenzit. Attendance and leave work on their own." (`:38-42`). Cards (`:7-32`): "01 Set up the job — Pick the customer and the skill the job needs." / "02 Assign to an employee — Jobs go to employees who have that skill." / "03 Track it to done — Watch each step move from scheduled to done, with the proof attached." Mocks: "Sharma Traders Pvt. Ltd. / AC Repair skill", "Ravi Kumar / Assigned", "2 photos and a signature" (`:55-86`). Section covers jobs only; attendance has no equivalent "how it works" on Home.

6. **Trust** (`Trust.tsx`): H2 "Your business, kept separate". Points (`:13-29`): "Sign in with your phone number and a one-time code." / "Each company sees only its own jobs, attendance, people and reports." / "Location is taken only at job steps and attendance check-ins that need it." Then DPIIT card: "DPIIT Recognised Startup", "Recognition No. DIPP290906 · 2026", "Recognised as a startup by the Department for Promotion of Industry and Internal Trade (DPIIT), Government of India.", "Verify on Startup India" link, plus the temporary wordmark (`DpiitBadge.tsx:20-58`).

7. **Faq** (`Faq.tsx:14-55`): H2 "Questions"; 5 `<details>`: "Who is Fenzit for?" ("Businesses with field teams, such as repair, cleaning and installation, and businesses that track attendance and leave for their staff."); "Can I use only attendance and leave?" (yes); "Does it work offline?" ("Not yet. Employees need a mobile connection to update a job."); "Do employees need to install an app?" (yes, Play / App Store, phone-number sign-in); "How do I get the app?" (links, "every team gets 180 days free"). No pricing, data export, support or onboarding answers on Home.

8. **CallBack** (`CallBack.tsx:11-13`): H2 "Get a call from our team"; form: phone with country-code select + email, "Give a phone number, an email address, or both.", submit "Request a call back" (`ContactForms.tsx:113-116`, `:196`). Posts to the Home route action `kind: call_back` (`contactRequestAction.ts:86-88`). Validation copy `:31-68`. Success text comes from the server (`useContactSubmission.ts:21`).

9. **GetApp** (`GetApp.tsx`): H2 "Get the Fenzit app"; lead "Live on Google Play and the App Store. Every team gets 180 days free." Buttons: store badges; "Prefer a walkthrough? Book a demo" (`:22-32`). Perks: "Built for owners and employees." / "Phone-number sign-in — no usernames." / "Every team gets 180 days free." (`:9-13`). QR + "Scan to install on your phone." shown only at 768+ (`GetApp.module.css:58-60`, `:74-79`; `GetApp.tsx:44-53`). The QR `<img>` has width/height 37 but is styled 96px.

Home summary: only commercial hook is "180 days free" (repeated in Hero, FAQ, GetApp). No price, no real app screenshot, no testimonial, no video, no comparison with paper register/WhatsApp (those appear only on inner pages). Three sections end in a lead/download action (Hero, CallBack, GetApp).

---

## 3. Pricing `/pricing` (`src/pages/PricingPage.tsx`; content `src/features/pricing/pricingContent.ts`)

Meta: "Fenzit pricing — 180 days free for every team" / "Every team gets 180 days free to try Fenzit. Call or email us for the price for your team before the trial ends." (`pageMeta.ts:173-178`).

FLAG (critical): the content file says "Mock content for the pricing page. The figures and plan details are sample copy until the owner confirms the real ones." (`pricingContent.ts:4-5`). It is live public copy.

Sections (`PricingPage.tsx:22-28`):
1. **PricingHero**: H1 "Pricing"; "Every team gets 180 days free to try Fenzit."; "Try every feature with no risk. No credit card needed to start." Perks (`pricingContent.ts:14-24`): "No credit card / Start in 2 minutes"; "180 days unlimited / Full access for the whole trial"; "Cancel anytime / No lock-in fees"; "Free setup call / Talk to our engineer" (`PricingHero.tsx:8-23`). Icons: four custom outline SVGs (`PerkIcons.tsx`).
2. **TrialOverview**: badge "100% free trial / Plan: all features"; H2 "180 days free for every team"; "Your team can use everything on our features page for the first 180 days." Bullets (`pricingContent.ts:27-32`): "Check in and out at your office"; "Create jobs and assign them to your staff"; "Add location, photos and a signature to each job"; "PDF reports for jobs, and a monthly attendance report for each person". CTAs "See the features" (`/features`, primary) and "Book a demo" (`TrialOverview.tsx:49-56`). Right "Sample simulator": "Office check-in / Inside the office area / Active"; "Live job updates / Everyone on a job sees changes right away / Live"; header "Sample view · 180 days"; note "No contract to sign. We show prices only after the trial. You can cancel before day 180." (`:8-23`, `:59-79`).
3. **TrialSteps**: H2 "How pricing works after the trial"; lead "Our prices are simple. No hidden fees and no lock-in tricks." (`TrialSteps.tsx:9-13`). Steps (`pricingContent.ts:42-64`): "Day 1 to 180 / 100% free full access / Use Fenzit with your whole team: field staff, supervisors and office staff. No charges. / Cost: $0.00 / month"; "Day 165 check-in / A fair price for your team / We look at how many people use Fenzit. Then we send you a fair price before the trial ends. / No surprise charges ever"; "Ongoing plan / Flexible monthly terms / Pay month by month, or save with a yearly plan. Your data stays with you. / Price changes with team size".
   - FLAGS: "$0.00" in US dollars (DESIGN_SYSTEM: money is "₹ with Indian grouping", `:154`); "save with a yearly plan" implies a plan that is not defined anywhere; "supervisors and office staff" roles not on the features page.
4. **SavingsCalculator** (`SavingsCalculator.tsx`): eyebrow "Estimate your savings"; H2 "See your team savings"; "See how much time and fuel you could save." Slider "Field staff" 5 to 250, default 25, ticks "5 (small)", "50", "100", "250 (large)" (`pricingContent.ts:163-168`). Tiles (`:48-69`): "Trial cost (day 1 to 90) / $0 / Free during the trial"; "Office hours saved / {members x 2.48} hrs/mo / Timesheets made for you"; "Fuel saved / 18.4% / On the starter plan"; "Plan for your team / Starter|Growth|Large teams / We send a quote before day 180". `savings.ts:1-4`: "Mock savings maths ... Not a real forecast: each figure is a fixed sample rate"; `HOURS_SAVED_PER_TECHNICIAN = 2.48`.
   - FLAGS (critical): "day 1 to 90" contradicts 180 days everywhere else (`SavingsCalculator.tsx:50`); "18.4%" fuel saved is hard-coded and fuel/route savings are not a product feature (use-case FAQs say no route planning); 2.48 hrs/member is invented; `$` currency; the visitor is not told these are mock figures; conflicts with `PRODUCT.md:42` and principle 2 (`PRODUCT.md:46`).
5. **PlanCards** (`PlanCards.tsx`): H2 "Plans for every team"; lead "Every plan starts with 180 days free. After that, pick the plan that fits your team." Each card shows "180 days free / Then a price for your team" (`:47-50`).
   - Starter, "Up to 15 users", "For small teams that want attendance and leave."; features: check in/out, leave + history, monthly attendance report, PDF reports for jobs and attendance; CTA "Start free trial" -> `/book-demo` (`pricingContent.ts:77-90`).
   - Growth, "16 to 75 users", badge "Most popular", "For teams that run jobs and attendance together."; "Everything in Starter, plus:" create jobs/assign staff; location, photos, signature; customers on a map; live alerts; CTA "Claim 180 days free" -> `/book-demo` (`:91-105`).
   - Large teams, "76+ users", "For large teams that need more control."; "Office places, work hours, weekly offs and holidays", "Fix a day's attendance, with a record of the change", "Approve or cancel leave for someone else", "Each company sees only its own data"; CTA "Contact sales" -> `mailto:hello@fenzit.com` (`:106-120`, `PlanCards.tsx:12-18`).
   - FLAGS: tier cut-offs 15/75 and feature gating are sample (file header); gating contradicts "full access to all Fenzit features ... no limits on people or jobs" (`pricingContent.ts:134`) and the Features page where office locations, working hours and corrections are core (`FeaturesPage.tsx:27-30`); Starter lacks jobs while all use-case pages sell jobs; "Most popular" has no evidence; "Start free trial" and "Claim 180 days free" lead to a demo form because "there is no sign-up page yet" (`PlanCards.tsx:8`).
6. **AfterTrial** (`AfterTrial.tsx`): badge "No surprises"; H2 "After the trial"; "We will tell you your price before the 180 days end. Ask us any time." / "Want a quote today? Talk to our team."; buttons: phone, email, "Book a 15-minute demo" (`:11-39`); footnote "Your data is yours", "You own your data. Get PDF reports anytime." FLAG: "15-minute demo" vs "In 30 minutes, we will show you" (`BookDemoPage.tsx:54`).
7. **PricingFaq** (`pricingContent.ts:129-160`; first item open): "What happens during the 180-day free trial?" ("There are no limits on people or jobs."); "How will we know our price before the trial ends?" ("around day 165"); "Do we need to enter a credit card?" (no); "What if our team size changes during the year?" ("You do not pay for staff who are not working."); "Can we get our records if we stop using Fenzit?" (PDF reports). FLAG: "do not pay for staff who are not working" is a pricing rule stated nowhere else. Terms say only "We will not charge you until we have told you the price and how to pay." (`legalCopy.ts:129`).

Pricing summary (John): no price anywhere; page is a trial promise plus contact funnel, about half of it mock content. Seven sections is long for "contact us for price".

---

## 4. Features `/features` (`src/pages/FeaturesPage.tsx`)

Meta: "Fenzit features — jobs, attendance and leave in one app" / "Every feature Fenzit ships today: live job tracking, attendance with office locations, working hours, reports and leave approvals." (`pageMeta.ts:19-24`).

Layout: one text-only page; H1 "Everything Fenzit does today"; lead "Jobs, attendance and leave. Use any one of them on its own, or several together." then four bullet lists (`:72-103`). No illustration, screenshot or CTA (no download or demo button before the footer). FLAG.

Exact claims (`:15-62`):
- For owners (12): create a job from a skill, a customer and one or more employees; job list and details with live status; save customers with address search and a map pin; one-tap directions; invite employees and see their skills; "Get live notifications, with a link to the job."; "Get PDF reports for jobs and attendance."; attendance with office locations, working hours, weekly offs and holidays; "See who is in today on a live daily dashboard."; monthly attendance report per person; "Correct a day's attendance, with a record of the change."; "Approve, revoke or apply for leave, including on someone's behalf."
- For employees (5): today's jobs and steps; "Record location at the steps that need it."; photos and customer signature; check in/out and own month; apply for leave and see history.
- Platform (3): phone number + one-time code sign-in; "Updates appear live."; per-company data separation.
- "Not in the app yet" (`:56-62`): "Working offline. Employees need a mobile connection to update a job."; "Invoices and payments."; "A customer portal."; "Accounting sync."; "Trip distance reports."
- FLAG (John): H1 says "Everything Fenzit does today", but the console has sections not mentioned here: payroll, bulk employee import, holiday upload, approvals, deletion requests (route titles `pageMeta.ts:287-297`; recent meta-repo commits mention ESI/payroll work). Whether these are public-ready was not checked.

---

## 5. Attendance `/attendance` (`src/pages/AttendancePage.tsx`)

Meta: "Attendance and leave software for field teams — Fenzit" / "GPS-verified check-ins from employees' own phones, office locations, working hours, monthly reports and leave approvals." (`pageMeta.ts:26-31`).

1. Hero (`:83-101`): H1 "Attendance and leave, without the register"; lead "Your team checks in from their own phones at the office. You see today live, get a clean monthly report, and handle leave in a tap — on its own, or with Fenzit jobs." CTA: store badges only. Art `AttendanceArt` (`src/features/attendance/components/AttendanceArt.tsx`, hand-drawn with wobble filter).
2. Problem (`:103-117`): H2 "The register lives at the office. Your team doesn't." Bullets: paper register at the shop; "Leave requests arrive as WhatsApp messages and get lost in the chat."; "At month-end you rebuild who came on which day — from memory."
3. How it works (`:12-37`, `:119-134`): "Set the rules once" (office locations, working hours, weekly offs, holidays); "Check in from their own phone" ("The button works inside their office location, so a check-in is GPS-verified."); "See today, live" ("who is in, who is on leave and who had a short day"); "Month-end, already done" (monthly report; corrections keep a record).
4. Leave (`:39-43`, `:136-149`): "Leave, in the same place"; "You approve or revoke in a tap — even on someone's behalf."; note "Attendance and leave ship together, but each can be switched on separately."
5. FAQ (5) (`:45-75`): attendance without jobs; app install; "What if an employee is not at the office?" ("The check-in button stays locked until they are inside their office location."); offline "Not yet"; "What about half days and mistakes?" ("Short days show on the daily dashboard"). FLAG: does not say whether half-day leave exists, while the Leave page has a half-day FAQ (`leaveManagement.ts:72`) and tokens include a half-day-leave status (`tokens.css:110-113`).
6. CTA (`:165-183`): "See it working for your team" / "Download the Fenzit app for Android or iPhone, add your team, and start with 180 days free." + badges + link "See the full feature list".

CTA pattern: Attendance and all 20 use-case pages convert only through store badges. There is no "Book a demo" or phone CTA in-body. FLAG (John): the lead-capture path is absent on the pages most likely to bring search traffic.

---

## 6. Use-case pages (20) — one template

Template `src/features/use-case/components/UseCasePage.tsx:51-145`; registry `src/features/use-case/content/registry.ts:29-50` (sibling rotation `:53-66`). Structure: Hero (H1 + lead + store badges, sketch art right) -> Problem (H2 + 3 bullets) -> How it works (H2 + 4 steps with lucide icons) -> "Questions" (4-5 `<details>`) -> CTA "See it working for your team" / "Download the Fenzit app for Android or iPhone, add your team, and start with 180 days free." + badges + "Fenzit also helps:" + 4 sibling links (`UseCasePage.tsx:60-141`).

All 20 pages are structurally identical; only copy and art change. No numbers, prices or screenshots on any page, except `plumber.ts:10` ("teams of 2 to 20"). FAQs state honest limits (no live map, no invoices/AMC contracts, no route planning, offline "Not yet"; e.g. `acService.ts:60-69`).

Art: hand-drawn sketch scenes, one blue ink on pale tint, 420x360 viewBox, `feTurbulence` wobble filter on each (`src/features/use-case/art/UseCaseArt.tsx:1-27`). Five scenes (JobTracking, AcService, Plumber, Delivery, Collection) live in `UseCaseArt.tsx`; the rest have their own files in `src/features/use-case/art/`. FLAG (Sally): same style and composition on all 20; filter on every scene costs rendering on low-end phones (target audience).

Per page (content file `src/features/use-case/content/<file>`; `heading` `:10`, `lead` `:11`, `problemHeading` `:12`, `stepsHeading` `:18`, FAQ from about `:45`; meta in `src/app/pageMeta.ts`):

| # | Path | File | H1 | Steps | FAQ questions |
|---|---|---|---|---|---|
| 1 | `/employee-attendance-app` | employeeAttendance.ts | "Attendance on every employee's phone, without the register" | Set the office location once; Employees check in from their phones; Watch the day as it runs; Close the month with reports | Biometric machines or hardware?; Check in from home?; Leave requests?; How do employees sign in?; See where employees are through the day? |
| 2 | `/geofencing-attendance` | geofencing.ts | "Check-ins you can trust, verified against your office location" | Mark the office location; Employees check in from their phones; The check-in is verified; See the day at a glance | Work from home?; More than one office?; Hardware?; GPS not accurate?; See where employees are? |
| 3 | `/leave-management-software` | leaveManagement.ts | "Leave requests and approvals on your phone, without the chits and calls" | The employee applies; The request reaches you; You approve; The record stays | Where do I approve?; Do employees see status?; Leave without jobs?; Do employees need an app?; Half-days? |
| 4 | `/field-job-tracking` | fieldTracking.ts | "Track every field job live, from dispatch to done" | Create the job; Assign with steps; Track it live; Close with reports | Do employees need an app?; What does "live tracking" mean?; How do employees get jobs?; How do I know work was done? |
| 5 | `/technician-tracking-software` | technicianTracking.ts | "Assign every job to the right employee and follow it to the signed proof" | Create the job; Assign the right employee; Follow status live; Proof of the work | Live map?; How does the employee find the site?; Separate device?; Plan the day's route?; End of month? |
| 6 | `/service-business-software` | serviceBusiness.ts | "Run jobs, attendance and leave from one app" | Add your team and office location; Run the day; Answer any customer with status; Close the week | Who is Fenzit for?; Jobs and attendance together?; Separate device?; Offline?; How do I get access? |
| 7 | `/ac-service-software` | acService.ts | "AC service software for installations, repairs and AMC visits" | Create the job; Assign by skill; Record the work; Track and file | Smartphones?; Prove work done?; See where employees are?; Invoices and AMC contracts? (No) |
| 8 | `/appliance-repair-software` | applianceRepair.ts | "Run every appliance repair visit, from the first call to the signed proof" | Book the visit as a job; Assign the employee; Follow live status; Close with proof | Spare parts?; Doorstep visits?; Proof for warranty?; Separate device?; Warranty follow-up scheduled automatically? |
| 9 | `/cctv-installation-software` | cctv.ts | "Track every CCTV installation job, from cabling to signed handover" | Create the installation job; Assign your installers; Follow live status across the day; Hand over with proof | Multi-day installs?; Camera positions?; Customer portal?; Service call?; DVR/cable/spares tracking? |
| 10 | `/cleaning-services-software` | cleaning.ts | "Run the day's cleaning rounds on time, with proof of every room" | Plan the day's rounds; Assign the crew; Proof of every room; Monthly reports | Proof for a client?; Do rounds repeat?; Deep cleans?; Attendance in same app?; Separate device? |
| 11 | `/collection-agent-tracking` | collection.ts | "Track collection agents with proof of every visit" | Plan the day; Assign to agents; Proof at the visit; Live status, records | How do I know the agent visited?; Attendance of field agents?; Cash collected or live map?; What do agents need? |
| 12 | `/delivery-tracking` | delivery.ts | "Track local deliveries with live status and proof of delivery" | Save the address; Assign the delivery; Collect proof; Watch it live | Can customers track?; Proof of delivery?; Rider live location?; Route planning for big fleets? |
| 13 | `/electrician-software` | electrician.ts | "Run every electrician job from the first call to the finished fitting" | Create the job; Assign the electrician; Live status from the site; Proof and reports | Urgent calls?; Find the address?; Fitting actually done?; Month's work?; Wires and spares? |
| 14 | `/facility-management-software` | facilityManagement.ts | "Run site teams across buildings, from the morning check-in to the last round" | Mark each site as a location; Attendance at the right site; Daily rounds as jobs; Leave and monthly reports | Several buildings?; Biometric at each?; Differing shifts?; Reports to building clients?; Live map? |
| 15 | `/it-amc-software` | itAmc.ts | "Keep every AMC visit on schedule, with a signed report to prove it" | Schedule the AMC visits; Assign the engineer; Track each service live; Signed service reports | Asset/inventory records?; Remote sessions?; Prove a visit?; Month at a glance?; Computer needed? |
| 16 | `/pest-control-software` | pestControl.ts | "Keep every pest control visit on time, with proof of treatment" | Schedule the visits; Assign the employee; Record the treatment; Keep follow-ups on time | Proof of treatment?; Auto follow-ups?; Know what treatment?; Plan route?; Separate device? |
| 17 | `/plumber-software` | plumber.ts | "Plumbing job management for teams of 2 to 20" | Save the customer; Assign by skill; Follow the steps; See status live | Plumber sees only own jobs?; Prove work finished?; Live map?; Attendance and leave too? |
| 18 | `/salon-at-home-software` | salonAtHome.ts | "Run every home salon visit, from booking to signature" | The booking becomes a job; Assign the beautician; Live status on the day; Close the visit | Photos inside homes?; Running late?; Attendance?; Separate device?; Can customers pay in Fenzit? |
| 19 | `/solar-installation-software` | solar.ts | "Track every rooftop solar job live, from survey to handover" | Start with the survey job; Assign the install crew; Follow the days live; Hand over with a report | Crew attendance?; Multi-day job?; Proof for customer?; Monthly reports?; Route planning or spare parts? |
| 20 | `/water-purifier-service-software` | waterPurifier.ts | "Run every RO service visit with proof, from booking to signature" | Create the AMC visit; Assign by skill or area; Live status and proof; Service reports per client | AMC due reminder?; Filter actually changed?; Customer signs on phone?; Attendance same app?; Filters and spares used? |

Page-level problem lead lines (examples, exact): AC "Running AC service from a diary breaks fast" (`acService.ts:12`); Service business "Jobs in one place, attendance in another, and leave on phone calls" (`serviceBusiness.ts:12`); Plumber "Why calls and a diary stop working" (`plumber.ts:12`); Collection "Field visits you have to take on trust" (`collection.ts:12`).

Use-case FLAGS:
- `plumber.ts:10` "teams of 2 to 20" is a numeric claim; plumber problem bullets use "he/him" ("where he reached", "show him") while the rest of the site is gender-neutral.
- Page title vs H1 vs URL differ ("Employee tracking software for field jobs" title, `/technician-tracking-software` URL; `pageMeta.ts:89-94`).
- Several pages state capabilities the Features page does not list: "see the employee's distance from the site" (`acService.ts:42`, `:62`); "reports to building clients" and "service reports per client" (check each FAQ). Verify against product before redesign.
- Footer groups 14 of these as "industry verticals" and 6 as "solutions" (`Footer.tsx:23-71`); the pages themselves do not show that split.
- In-body CTA is only store badges; phone number appears only in header strip/footer.

---

## 7. Book demo `/book-demo` (`src/pages/BookDemoPage.tsx`)

Meta: "Book a Fenzit demo for your field team" / "Tell us about your team and we will reach out to show you Fenzit: jobs, attendance and leave in one app." (`pageMeta.ts:180-185`).

Outline: H1 "Book a demo"; lead "Tell us about your team. We will reach out to set up a time to show you Fenzit." (`:44-50`). Agenda H2 "In 30 minutes, we will show you" with "Jobs, dispatch and proof of work", "Attendance check-ins with location", "Leave requests and approvals", "Reports your office actually uses" (`:14-19`, `:54`). Illustration `DemoRouteIllustration` (pin + dashed route + two job cards, `:3-8` in that file). "Prefer to talk now?" + phone button + "Mon to Sat, 10am to 7pm IST" (`:71-82`). DPIIT pill + "Recognition No. DIPP290906" (`:84-89`). Form card "Your details" / "We reply within one working day." (`:94-99`); fields: name (required), phone + dial code, email, company (optional), note (max 500) (`ContactForms.tsx:248-313`; `contactRequestAction.ts:10-12`); button "Book a demo". Facts: "No credit card needed", "Your data stays in your account", "Cancel or export any time" (`:22-26`).

FLAGS: it is a request form, not a booking (no date/time). "30 minutes" vs "15-minute demo" (`AfterTrial.tsx:37`). "We reply within one working day" and "Mon to Sat, 10am to 7pm IST" are operational promises, unverified. "Cancel or export any time" refers to terms that do not exist in the Terms page.

---

## 8. Download app `/app/download` (`src/pages/DownloadAppPage.tsx`)

Meta: "Get the Fenzit app" / "Install the Fenzit app from Google Play (Android) or the App Store (iPhone), then log in with the phone number your team invited." (`pageMeta.ts:229-234`). Plain `SimplePage` (`SimplePage.tsx:18-39`). Android: instant `<meta http-equiv="refresh" content="0; url=<Play URL>">` (`:34`) with lead "Taking you to Google Play to install the Fenzit app. If it does not open, tap the badge below." (`:31`). iPhone: heading "Get the Fenzit app on your iPhone" + App Store badge (`:8`, `:40-51`). Desktop: lead "Open this link on your phone to install the Fenzit app. Then log in with your phone number." with one block per store ("Android", "iPhone and iPad") (`:53-83`). Target of the invite SMS and the home QR (`:11-19`; `GetApp.tsx:5`). No marketing content. FLAG: desktop version has no QR to scan though the lead says "open this link on your phone".

---

## 9. Partners and Data safety (`src/pages/InfoPages.tsx`)

- Partners (`:42-67`; meta `pageMeta.ts:194-199`): H1 "Partners"; lead "Bring Fenzit to the field service businesses you already work with."; one section "Who we want to talk to" — "Installers, service companies and software resellers who work with field teams." + buttons "Email hello@fenzit.com", "Call +91 92792 30451". FLAG (John): no program, benefits, terms or form; one sentence. Linked from the footer's main company list.
- Data safety (`:10-40`; meta `pageMeta.ts:187-192`): H1 "Your data"; lead "What Fenzit keeps, and who can see it."; four one-line blocks: sign-in ("With their phone number and a one-time code."), "Kept separate for each company", "Location" ("Location is taken only at job steps and attendance check-ins that need it."), "Questions about your data" (email). Duplicates Home Trust (3 identical sentences) and Security page.
- Layout for both: `SimplePage` single narrow column (`SimplePage.tsx:24-34`).

---

## 10. Legal (`src/pages/LegalPage.tsx`, copy `src/pages/legalCopy.ts`)

Layout (`LegalPage.tsx:110-197`): hero title + lead; left rail with "On this page" TOC, "Need legal clarification?" card (email + phone), "Related agreements"; right column of numbered section cards with lucide icons (`:61-104`, `:244-296`). "Last updated 10 November 2026" (`legalCopy.ts:4`).

- Privacy policy (`legalCopy.ts:17-104`): Who we are; What we collect (call-back/demo details; phone; invitee name/phone/role; invite SMS record with masked number; employee and customer data, job details, photos, signatures, attendance, leave; location; camera only for photo/signature; address text to Google; Firebase Analytics events; crash reports to Firebase Crashlytics and Sentry); Why we use it; Who we share it with ("Supabase stores our database. Render runs our server. Cloudflare stores the photos ... MSG91 sends ... Google ... Firebase ... Sentry"; "We do not sell your data, and we do not share it for advertising."); Where kept ("Our database and server are in Singapore."); How long (invite SMS 12 months, scrambled codes 24 hours); Children (under 13); Your rights (delete via `https://fenzit.com/delete-account` or app); Changes. FLAGS (not legal judgement): no payroll data mentioned though a Payroll console section exists (`pageMeta.ts:288`); no grievance/data-officer contact or Indian-law reference; "under 13".
- Terms (`:106-177`): What Fenzit is; account; Free trial ("Every team gets 180 days free to try Fenzit." / "We will not charge you until we have told you the price and how to pay."); data; acceptable use; availability; stopping; changes; contact. FLAG: no governing law, liability, payment or refund terms.
- Security & trust (`:179-224`): sign-in by SMS code; "Our server checks every request against the company it belongs to before it returns any data."; HTTPS in transit; private storage with expiring links; location limits; "Report a security problem" by email. No certifications claimed.
- Meta `pageMeta.ts:201-220`.

---

## 11. Delete account `/delete-account` (`src/pages/DeleteAccountPage.tsx`)

Meta `pageMeta.ts:222-227`. H1 "Delete your Fenzit account"; lead `:32`. Sections: "What happens next" ("Our team reviews every request by hand."), "If you are an employee", "If you own a company" ("All of your company's data will be deleted ..."), "What we keep" ("Records we must keep for audit stay, with names removed.") (`:34-60`). Two-step form: Indian mobile (+91 only) -> 4-digit code + checkbox "I understand that approved deletion cannot be undone." -> "Send deletion request" (`:62-157`). Received copy `:9-14`. Linked from privacy policy and footer legal strip. Plain `SimplePage`.

---

## 12. 404 (`src/pages/NotFoundPage.tsx`)

H1 "This page is not here."; "The link may be wrong or old. Go home to find what you need."; primary "Go home" (`:16-22`). Art `NotFoundArt` (`src/features/not-found/components/NotFoundArt.tsx`, wobble filter). FLAG: no Header or Footer (`:9-26`), so no Pricing/Features/Download links.

---

## 13. SEO, AI and head files

- `src/app/pageMeta.ts`: `SITE_URL = "https://fenzit.com"` (`:10`); title+description for 31 pages (`:19-234`); `PUBLIC_PAGES` (`:241-273`); `CLIENT_ONLY_TITLES` for `/login`, `/admin/*`, "404" -> "Page not found · Fenzit" (`:280-306`). Description rule 25-160 chars (`CLAUDE.md:45`). FLAG: title suffix inconsistent ("— Fenzit" on most; "Get the Fenzit app", "Fenzit privacy policy", "Fenzit pricing — ..." differ).
- `index.html`: primary SEO/OG/Twitter tags (`:6-33`), icons and manifest (`:35-39`), JSON-LD `@graph` Organization + WebSite + SoftwareApplication (`:41-77`), preconnect `https://api.fenzit.com` (`:79`), Inter preload (`:80`), and `speculationrules` prerender list with 31 `href_matches` entries at `eagerness: moderate` (from `:84`). JSON-LD gaps: Organization has email only (no telephone, sameAs, address); SoftwareApplication has no `offers`. Only the home page has structured data; no FAQPage or BreadcrumbList although 21+ pages have FAQs. `public/og-image.png` 1200x630; `public/logo.png` 360x360.
- `public/llms.txt`: hand-written; summary "Fenzit is software for field teams. Owners add employees, assign and dispatch jobs, track every task live, and run attendance and leave from one phone app. Built for AC service, plumbing, delivery, collection, cleaning, pest control and similar businesses in India. Every team gets a 180-day free trial." (`:3`); contact line `:5`; Product 9 links, Industries 13, Company 11, Optional sitemap. Lists all 20 use-case pages.
- `public/robots.txt`: `Allow: /` for `*` and named AI bots (OAI-SearchBot, GPTBot, ChatGPT-User, Claude-SearchBot, ClaudeBot, Claude-User, PerplexityBot, Perplexity-User, Google-Extended), plus `Sitemap: https://fenzit.com/sitemap.xml`. Sitemap is generated at build (`scripts/prerender.ts:144-147`).
- `public/site.webmanifest`: `display: "browser"`, `background_color #F9FAFB`, `theme_color #1868db`, one 360px icon (not an installable PWA). FLAG: theme colour is not the brand `#1A56DB`.
- `public/_headers`: `/assets/*` immutable 1-year cache. Keep-files: `BingSiteAuth.xml`, `1ab029a21efacc61c5c73a8f5ca4726c.txt`, `3c7da65a76eb496dadb168fe80b707d8.txt` (IndexNow) (`CLAUDE.md:43`).
- Deploy: push to main -> Cloudflare Workers (`.github/workflows/deploy.yml:1-4`).

---

## 14. Illustration and art inventory

- Home hero: HTML mock panels + `FeatureArt.tsx` pieces (PhotoArt, SignatureArt, RouteArt, MapArt, ProgressArt, GeofenceArt, GeofenceMapArt, DotGridArt, MonthlyBarsArt; `:6-139`).
- Home Features/HowItWorks cards: mini HTML mocks with fake names (Ravi Kumar, Priya Sharma, Sharma Traders Pvt. Ltd.).
- Home Clients: 9 hand-drawn placeholder marks (`ClientMarks.tsx`). Home Audience: 2 glyphs (`AudienceArt.tsx`) + dot-cross SVG pattern.
- Attendance + 20 use-case pages: 21 sketch scenes, single blue ink, `feTurbulence` wobble (`UseCaseArt.tsx:12-24`; files in `src/features/use-case/art/`, `src/features/attendance/components/AttendanceArt.tsx`).
- 404 `NotFoundArt`; route error `RecoveryArt` (`src/features/recovery/components/RecoveryArt.tsx`); console empty states use the same style (`src/features/admin/components/*Art.tsx`). Demo page `DemoRouteIllustration.tsx`. Pricing perks: custom SVG icons (`PerkIcons.tsx`).
- Brand assets: logo PNG 1x/2x/3x (`src/assets/brand/logo*.png`), SMIL liquid-fill loader mark (`src/components/ui/FenzitMark.tsx`), store badges, QR (`download-qr.svg`), DPIIT card, Startup India wordmark (temporary).
- No real app screenshots, photos or video anywhere (only brand assets under `src/assets/brand/`).
- Rule conflicts for the redesign brief: `CLAUDE.md:18` ("Never draw an icon by hand. Raw SVG is fine for graphics that are not icons.") and `DESIGN_SYSTEM.md:163` ("No one-off hand-drawn SVGs") vs the large hand-drawn scene set; `DESIGN_SYSTEM.md:135-136` ("No gradients, no photographic hero imagery, no textures or repeating patterns") vs Audience pattern and Clients mask. Meta repo also has a standing "SVG via fresh agent" rule.

---

## 15. Fonts, tokens and theme (exact)

Source of truth: `src/theme/*.ts` (ported from `fenzit-app`; do not edit here) -> generated `src/styles/tokens.css:1-219` (`scripts/build-tokens.ts`); reset and page background in `src/styles/global.css`.

**Font**: Inter only, self-hosted latin-subset variable woff2, weights 400-800, `font-display: swap` (`src/styles/fonts.css:7-16`; file `src/assets/web-fonts/inter-latin-var.woff2`), preloaded at `index.html:80`. Body stack `"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`, line-height 1.55, antialiased (`global.css:43-59`). No second family (`DESIGN_SYSTEM.md:104-106`). Unicode range is latin only (`fonts.css:13-15`), so no Devanagari. `src/theme/fonts.ts` is React Native wiring (`INTER_LINKED = false`), not used on web.

**Theme**: light only; `<meta name="color-scheme" content="light">` (`index.html:12`). No dark tokens.

**Brand anchors** (`src/theme/colors.ts:1-10`): Primary `#1A56DB`, Done `#06956F`, Scheduled `#D97706`, Background `#F9FAFB`, Text `#111827`. Danger `#C92A2A` (`tokens.css:83`). DESIGN_SYSTEM: blue is both primary action and "in progress" status, by design (`DESIGN_SYSTEM.md:67-71`).

**Semantic colours** (`tokens.css:54-85`):
- Primary: `--color-primary #1A56DB`, `-hover #1645B2`, `-active #163C92`, `-soft #EFF4FE`; `--color-on-primary #FFFFFF`; `-on-primary-soft rgba(255,255,255,0.18)`; `-on-primary-faint rgba(255,255,255,0.72)`.
- Surfaces: page `#F9FAFB`, card `#FFFFFF`, sunken `#F3F4F6`, inverse `#111827`; scrim `rgba(17,24,39,0.45)`; gradient start `#3568E5` / end `#1645B2`; card-glass `rgba(255,255,255,0.8)`; shimmer `rgba(255,255,255,0.55)`; backdrop-dark `rgba(17,24,39,0.96)`.
- Text: strong `#111827`, body `#374151`, muted `#4B5563`, disabled `#9CA3AF`, on-color `#FFFFFF`, link `#1A56DB`.
- Border: subtle `#E5E7EB`, default `#D1D5DB`, strong `#9CA3AF`, focus `#1A56DB`; focus ring `#BFD0FB`.
- Status colours: success `#06956F`, warning `#D97706`, danger `#C92A2A`, info `#1A56DB`. Status sets (fg / bg / solid / border): done `#06624A / #E9F8F3 / #06956F / #97DEC8`; progress `#1645B2 / #EFF4FE / #1A56DB / #BFD0FB`; scheduled `#92490A / #FEF6EB / #D97706 / #F9CF94`; cancelled `#A61F1F / #FEF2F2 / #C92A2A / #FBC7C7`; neutral `#4B5563 / #F3F4F6 / #6B7280 / #E5E7EB`; also leave, half-day-leave (same as progress), weekly-off, holiday, not-tracked, not-checked-in (same as neutral), worked-holiday (same as done), checkout-missing (same as scheduled) (`tokens.css:86-137`). Punch-button tokens `--color-punch-*` (`:138-156`).
- Palette scales (`tokens.css:3-53`): blue 50-900 `#EFF4FE #DBE6FD #BFD0FB #93B0F7 #5E84F0 #3568E5 #1A56DB #1645B2 #163C92 #163576`; green 50-900 `#E9F8F3 #C9EEE2 #97DEC8 #5BC7A8 #21AB87 #06956F #057B5C #06624A #084E3C #083F31`; amber 50-900 `#FEF6EB #FCE8CC #F9CF94 #F5B056 #EE9322 #D97706 #B65F05 #92490A #783C0F #653210`; red 50-900 `#FEF2F2 #FDE0E0 #FBC7C7 #F7A1A1 #F06A6A #E13D3D #C92A2A #A61F1F #891E1E #721E1E`; gray 0-900 `#FFFFFF #F9FAFB #F3F4F6 #E5E7EB #D1D5DB #9CA3AF #6B7280 #4B5563 #374151 #1F2937 #111827`.
- Legacy short aliases still defined (`global.css:9-25`: `--blue-700`, `--navy`, `--slate`, `--subtle`...), used by the not-found page.
- Non-token colours in code: LinkedIn `#0A66C2`, Facebook `#1877F2`, white glyph (`SocialLinks.tsx:10-14`).

**Type scale** (`tokens.css:185-202`): 2xs 0.6875rem, xs 0.75rem, sm 0.875rem, base 1rem, lg 1.125rem, xl 1.375rem, 2xl 1.75rem, 3xl 2.25rem, 4xl 3rem; weights 400/500/600/700/800; leading tight 1.2, snug 1.35, normal 1.5, relaxed 1.65; tracking tight -0.02, snug -0.01, normal 0, wide 0.02, caps 0.06. In use: hero H1 36px -> 48px at 768, weight 800, -0.02em (`Hero.module.css:19-23`, `:53`); section H2 28px -> 36px, weight 700 (`SectionHeading.module.css:8-25`); logo text xl 800 (`Header.module.css:51-60`).

**Spacing / layout** (`tokens.css:157-177`): 4px grid `--space-1..32` = 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 128 px; touch min 44, comfort 48, large 56; gutters 16 / 24; `--layout-content-max 480px` (app width). Site container max 1440px (`Container.module.css:3`).

**Radius** (`tokens.css:178-184`): xs 4, sm 6, md 10, lg 14, xl 20, 2xl 28, pill **5px** (not fully round).

**Shadow / motion** (`tokens.css:208-218`): xs `0 1px 4px rgba(17,24,39,.06)`, sm `0 1px 6px .08`, md `0 4px 24px .08`, lg `0 12px 56px .12`, sheet `0 -8px 56px .14`, primary `0 2px 12px rgba(26,86,219,.28)`; motion 120 / 200 / 320 ms, ease `cubic-bezier(0.2,0,0,1)` and `(0.16,1,0.3,1)`.

**Breakpoints in CSS Modules** (grep count): `min-width` 768 (55 uses), 960 (24), 720 (15), 900 (12), 560 (11), 640 (7), 1024/1100 (5 each), 700 (4); `max-width` 700 (10), 480 (7), 960 (4), 640 (4); reduced-motion queries 42. Mobile-first is the rule (`CLAUDE.md:24`) but the breakpoint set is not unified.

**Design rules in force** (`src/theme/DESIGN_SYSTEM.md`): flat colour, soft cool shadows, no gradients/textures/photo hero (`:128-136`); sentence case, buttons 1-2 words (`:151-153`); "₹ with Indian grouping" and 12-hour times (`:154`); no emoji (`:155`); outline icons, no one-off hand-drawn SVGs (`:161-163`). Button: 48px min height, radius md, primary with blue lift, secondary white with 1px border (`Button.module.css`). Note: this doc is written for the React Native app (`DESIGN_SYSTEM.md:3`) and is shared as-is.

---

## 16. Cross-site claims and numbers (for the claim review)

- "180 days free / Every team gets 180 days free": Hero `Hero.tsx:19`; FAQ `Faq.tsx:51`; GetApp `GetApp.tsx:12,25`; Attendance CTA `AttendancePage.tsx:171`; every use-case CTA `UseCasePage.tsx:126`; Terms `legalCopy.ts:128`; meta `pageMeta.ts:176,212`; llms.txt `:3`. Exception: "Trial cost (day 1 to 90)" `SavingsCalculator.tsx:50`.
- "No credit card": `PricingHero.tsx:12`, `pricingContent.ts:15,146`, `BookDemoPage.tsx:23`.
- "Live on Google Play and the App Store": header strip `Header.tsx:28`, meta `index.html:7`, GetApp `:25`.
- "GPS-verified": `AttendancePage.tsx:23`; "no hardware / biometric": `serviceBusiness.ts:62` and geofencing/employee-attendance FAQs.
- "Reply within one working day" `BookDemoPage.tsx:98`; "Mon to Sat, 10am to 7pm IST" `:80`; "15-minute demo" `AfterTrial.tsx:37` vs "30 minutes" `BookDemoPage.tsx:54`.
- "14 specialized workflows" `Footer.tsx:170`; "Trusted by growing businesses ... nationwide operations" `Clients.tsx:9-13`.
- Numbers present: 180 (days), 165 (check-in day), 90 (calculator typo), 15 / 16-75 / 76+ (plan bands), 5-250 (slider), 2.48 hrs/member (`savings.ts:4`), 18.4% fuel (`SavingsCalculator.tsx:61`), "2 to 20" teams (`plumber.ts:10`), 14 industries, DIPP290906, 12 months / 24 hours retention (`legalCopy.ts:73-74`), 30-minute and 15-minute demo, 4-digit OTP (`DeleteAccountPage.tsx:116`).

## 17. Consolidated gaps (John) and structural weaknesses (Sally)

Gaps:
1. No real price anywhere; pricing content self-declared as mock (`pricingContent.ts:4-5`), with internal contradictions (day 90, `$`, tier gating vs "full access").
2. No real app screenshots/video; hero is an HTML mock with invented names.
3. Social proof is placeholder (invented client marks; `PRODUCT.md:42`); no testimonials, case studies or numbers backed by data.
4. Conversion paths split and inconsistent: store badges (SEO pages), call-back (Home), demo form (`/book-demo`), mailto (Large teams plan). Features, Attendance and use-case pages have no demo/phone CTA in-body; Features has none at all.
5. No about/company page, no help/support link, no blog; Hindi deferred by owner.
6. Public Features page omits console capabilities such as payroll and bulk import.
7. Partners page is one sentence; Data safety duplicates Trust and Security copy.
8. Structured data only on Home; JSON-LD lacks phone, social links, offers.

Structural / UX:
1. Mobile header has no menu (`Header.module.css:87-89`, `:128-132`).
2. Home hero: four equal-weight CTAs; first mobile screen is mostly a stacked fake UI.
3. Marquee loop and dot pattern conflict with the design-system "flat, no loops/patterns" rule.
4. Use-case template repeated 20 times; same blue sketch composition; wobble filter on every scene.
5. 404 lacks Header/Footer.
6. Footer is dense (8 solution cards, 14 tags, social, store, contact bar, legal) and carries unverified taglines.
7. Breakpoints not unified (768/720/700/900/960).
8. Temporary Startup India wordmark is tracked in git and rendered on every page.
9. `theme-color`/manifest `#1868db` vs brand `#1A56DB`; `og:locale en_US`.
10. Header hash links cause a full page load from inner pages.
