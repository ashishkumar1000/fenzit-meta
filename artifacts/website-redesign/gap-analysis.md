# Gap analysis: fenzit.com today versus what Fenzit really does

Author: John (PM), with Sally's view on layout. Date: 2026-12-15. Inputs: research A to F, the feature truth matrix (F-IDs below point to it). The owner said we may rewrite, add, remove or merge any page copy.

## (a) Shipped but missing or weak on the current site

| # | What is shipped | Where the site stands today | Fix (page) |
|---|---|---|---|
| 1 | Salary, PF and ESI end to end (F56-F73): monthly run from attendance, approve and lock, extra payments, ESI file, payslips in the app. This is the biggest thing built since October. | Not on any page. Features page says "Everything Fenzit does today" and leaves it out. Privacy policy also has no payroll data line. | New page PAY (`/payroll`), a Home section, a Features group, Attendance link "From attendance to salary". |
| 2 | Owner decides what each employee sees (F09) | Not mentioned. | Features, Home trust section. |
| 3 | Team leads approve leave and jobs (F10) | Not mentioned. | Features, Attendance. |
| 4 | Employees can create jobs, owner approves (F50) | Not mentioned. | Features. |
| 5 | Add 500 employees from Excel with undo (F03); bulk customers (F04) | Not mentioned. | Features (setup group), Home "start in a day". |
| 6 | Leave balances, four leave types, revoke with reason, on-behalf (F33-F37) | Attendance page says only "approve or revoke in a tap". | Attendance leave section. |
| 7 | Corrections with history (F23), fake-location flag (F16), distance on day sheet (F22) | Only one line on Attendance. | Attendance "Can you trust it?" section. |
| 8 | Holidays upload and per office (F25), weekly off per person (F24) | One phrase. | Attendance rules section. |
| 9 | Web console overview with trends (F78) and the console itself (F79) | Not shown at all; no real screenshot anywhere. | Home and Features with real screens. |
| 10 | Excel, CSV and PDF downloads (F75) | Only "PDF reports". | Features. |
| 11 | iPhone app (F81) | Public, confirmed by owner; PRODUCT.md and one spec still say Android only. | Say "Android and iPhone", both badges. Fix the stale docs. |
| 12 | Owner reminders and alerts (F27, F76) | Not mentioned. | Attendance, Features (after push confirmation). |
| 13 | DPIIT certificate is real | Shown with a temporary Startup India logo. | Keep the text and verify link; remove the logo. |
| 14 | Phone, WhatsApp and email support | Only in header strip and footer (no WhatsApp). | A "Talk to us" band (Call, WhatsApp, Email) on every page. |
| 15 | No hardware needed (F91) | Mentioned deep in FAQs. | Home hero support line. |

## (b) Claims on the current site that are stale, wrong or overclaimed

Fix or remove. "Where" is in `fenzit-web/src/` (full detail in research A).

| # | Claim | Where | Problem | Action |
|---|---|---|---|---|
| 1 | "Mock content for the pricing page ... sample copy" (live) | `features/pricing/pricingContent.ts:4-5` | Mock plans live to the public | Replace whole page (WEB-7) |
| 2 | Plan cards Starter 15 / Growth 16-75 / Large 76+, "Most popular" | `PlanCards.tsx`, `pricingContent.ts:77-120` | No tiers exist in BE (C:161). Also contradicts "full access" | Remove |
| 3 | Savings calculator: 2.48 hrs per employee, 18.4% fuel, "$0", "day 1 to 90" | `SavingsCalculator.tsx:48-69`, `savings.ts:1-4` | Invented numbers, wrong currency, 90 vs 180 | Remove |
| 4 | "$0.00 / month", "Day 165 check-in", "save with a yearly plan", "do not pay for staff who are not working" | `pricingContent.ts:42-64,129-160` | No rule behind them | Remove |
| 5 | "Trusted by growing businesses ... nationwide" + nine placeholder marks | `Clients.tsx:9-21`, `ClientMarks.tsx:4-9` | Unverifiable; marks are invented | Remove; show business-type strip instead (F05) |
| 6 | Temporary Startup India logo in header, trust card, footer (owner: leave it out) | `Header.tsx:9,53-61`, `DpiitBadge.tsx:3,31-33` | File is named LOCAL-TEST; permission not confirmed | Remove logo file and usage (WEB-2) |
| 7 | "Not in the app yet" list (offline, invoices, portal, accounting, trip reports) | `FeaturesPage.tsx:56-62`; several use-case FAQs; Home FAQ "Does it work offline? Not yet" | Negative text; breaks positive-only rule | Delete everywhere |
| 8 | "The check-in button stays locked until they are inside" | `AttendancePage.tsx` FAQ; geofencing and employee-attendance FAQs | Stale since 2026-11-10 | Rewrite (see matrix Part 4) |
| 9 | Footer: "accurate real-time geofenced intelligence ... contractors and distributed fleets", "Route and milestone sync", "multi-location enterprise suite" | `Footer.tsx:23-45,116-121` | No such features | Remove |
| 10 | "14 specialized workflows" | `Footer.tsx:170` | All pages share one template | Remove count |
| 11 | "Live" badge on Book a demo | `Footer.tsx:16` | Pre-launch leftover | Remove |
| 12 | "Everything Fenzit does today" but payroll etc. missing | `FeaturesPage.tsx` | Heading untrue | Rebuild page (WEB-4) |
| 13 | "Cancel or export any time"; "No credit card needed" repeated; "We reply within one working day"; "Mon to Sat 10am to 7pm"; "In 30 minutes" vs "15-minute demo" | `BookDemoPage.tsx:22-26,54,80,98`; `AfterTrial.tsx:37` | "Cancel" has no terms; times unconfirmed; two demo lengths | Keep "no card" (no payment code exists). Remove the rest unless confirmed |
| 14 | Home hero preview with invented names (Ravi K., Sunita M.), "GPS: 28.6315° N" | `HeroPreview.tsx`, `HeroJobsPanel.tsx`, `HeroAttendancePanel.tsx` | Looks like a real screenshot | Replace with real captured screens or clearly sketch-style art |
| 15 | Three different product descriptions on Home; `og:locale en_US`; `theme-color #1868db` | `index.html:6-25,68,10`; `site.webmanifest` | Inconsistent; wrong locale and colour | One description; `en_IN` (A1 reversed); `#1A56DB` |
| 16 | "AC service employees", "he/him" in plumber page; "teams of 2 to 20" | `plumber.ts:10,12`; `acService.ts` | Wording and an unbacked number | Rewrite gender-neutral; drop number |
| 17 | Use-case FAQs that state limits ("no live map", "no invoices", "no route planning") | all 20 `content/*.ts` | Negative text | Delete those questions or reword to what Fenzit does |
| 18 | Page title and URL use "Technician" | `pageMeta.ts:89-94`, `/technician-tracking-software` | Terminology rule | Rename URL to employee wording with a 301 (owner default yes) |
| 19a | "Our database and server are in Singapore." | `legalCopy.ts` privacy | Owner decision | Remove everywhere |
| 19 | Data safety page repeats Trust section; Security sentences too strong | `InfoPages.tsx:10-40`, `legalCopy.ts:179-224` | See matrix Part 4 | One shared copy source (WEB-11) |
| 20 | Pricing FAQ and Terms: "price ... around day 165" | `pricingContent.ts` | Not backed | Use Terms wording: "we will tell you the price before we charge" |
| 21 | Mobile header has no menu | `Header.tsx`, `Header.module.css:87-132` | Pricing, Features and Book a demo are unreachable at the top on phones | Build menu (WEB-2) |
| 22 | `/#...` nav links reload Home from inner pages | `Header.tsx:16-18` | Bad UX | Point nav to real pages |
| 23 | Four equal CTAs in the Home hero; split lead paths (store badge, call-back, demo, mailto) | `Hero.tsx:21-32` and pages | No clear primary action | One primary, one secondary (see (d)) |
| 24 | 404 has no header or footer | `NotFoundPage.tsx:9-26` | Dead end | Add shell |
| 25 | Marquee loop and repeating dot pattern | `Clients.module.css`, `Audience.tsx:85-98` | Against flat, calm design rules | Drop with the client strip |
| 26 | Wobble filter on all 21 sketch scenes | `UseCaseArt.tsx:12-24` | Slow on low-end phones | New SVGs without the filter (WEB-12) |

## (c) New sections and pages worth adding

| New item | Why (proof) |
|---|---|
| **Page: Salary, PF and ESI (`/payroll`)** | Largest shipped theme (Epic 23, 28, ESI). Competitors do not explain ESI and PF in plain words (F:1). Owner pain: salary arguments. Needs "yes-confirm" items (matrix 2.5) first. |
| Home: "From attendance to salary" strip | Shows the connected story: one record per person per day (PRODUCT.md:17-19). |
| Home: "What your day looks like" (owner and employee) | Replaces the Audience cards with real moments. |
| Home: "You choose what your team sees" | F09, a real control. |
| Features: grouped by what the owner wants to do (set up, see the day, keep time and leave, run jobs, pay salary, download records) | The page can finally match "everything" truthfully. |
| Attendance: "Can you trust the check-in?" (distance, fake-location flag, location only at the tap, corrections with history) | This is the product's real difference and it is all shipped. |
| Attendance: "Try a check-in" small sample (clearly a sample) | One interactive moment, per research F:2. No library; respects reduced motion. |
| Pricing: "What you get in the free trial" list from the matrix | Replaces mock plans with provable content. |
| Download: QR on desktop, short "what happens next" (sign in with phone, set up the company) | Fixes the desktop gap (A:226). |
| Data safety: "What we do" and "What you control" lists | Positive facts from F17, F85-F87. |
| Partners: who we want, what a partner does with Fenzit, one contact form | Page is one sentence today. Terms of a partner programme do not exist: no invented benefits. |
| Footer "Talk to us" band; phone and email in every page's closing section | One support path. |
| Use-case pages: new varied layout with a "what you get" block pulled from the matrix, and one real-screen strip | Pages look identical today (A:174). |
| NOT adding: comparison pages, blog, testimonials, ratings, Hindi, WhatsApp button, video, live chat | Not provable or out of scope. |

## (d) Final public page list

CTA vocabulary (one system):
- Primary: **Start free** goes to `/app/download`. Reason: the owner signs up inside the app with a phone number (app `ProfileScreen.tsx`; trial starts when the company is created, BE `auth.service.ts:707`). There is no web sign-up.
- Secondary: **Book a demo** goes to `/book-demo`.
- Quiet third: **Call** and **Chat on WhatsApp** (`wa.me/919279230451`, owner confirmed the number is on WhatsApp) and email.

| Route | Page job (one line) | Primary CTA | Notes |
|---|---|---|---|
| `/` | Tell a small-business owner in ten seconds what Fenzit does, prove it with real screens, send them to start free | Start free | Remove Clients; merge Call-back form into the closing band |
| `/features` | One honest, grouped list of everything Fenzit does | Start free | Rebuilt from the matrix |
| `/attendance` | Show attendance and leave you can trust | Start free | Links to PAY and use cases |
| `/payroll` (NEW) | Explain salary, PF and ESI in plain words | Book a demo | LIVE: in nav, sitemap and llms.txt (owner confirmed deploy) |
| `/pricing` | Explain the free trial and how we tell you the price | Start free | No numbers except the confirmed trial length |
| `/book-demo` | Get a demo request with the least friction | Send request | One form; times only if confirmed |
| `/app/download` | Get the right store for the device | Store badge (auto) | QR on desktop |
| `/partners` | Invite installers, service companies and resellers to talk | Send request or email | No invented programme |
| `/data-safety` | Explain, in plain words, how data is handled | Book a demo | Shared copy with Home trust and Security page |
| `/privacy-policy`, `/terms`, `/security-trust`, `/delete-account` | Legal and compliance. New look only; text changes only where Part 4 of the matrix says | none | Security page gets the corrected sentences |
| 20 use-case pages | One search page per trade or task (below) | Start free | New template |
| `/use-cases` (NEW hub) | List all 20 use cases so crawlers and the footer reach them | Start free | Added to PUBLIC_PAGES, sitemap, llms.txt, speculation |
| `*` (404) | Get lost visitors back | Go home | Add header and footer |

Use-case pages (keep all 20 URLs; rename one): employee-attendance-app, geofencing-attendance (consider the title "Attendance checked against your office location"), leave-management-software, field-job-tracking, **technician-tracking-software becomes employee-tracking-software (owner approved; 301 in the Worker)**, service-business-software, ac-service-software, appliance-repair-software, cctv-installation-software, cleaning-services-software, collection-agent-tracking, delivery-tracking, electrician-software, facility-management-software, it-amc-software, pest-control-software, plumber-software, salon-at-home-software, solar-installation-software, water-purifier-service-software.

### Files and settings that must change with pages

| Change | File | What |
|---|---|---|
| New page `/payroll` | `src/app/pageMeta.ts` `PUBLIC_PAGES`; `src/app/routes.tsx`; `index.html` speculation `href_matches`; `public/llms.txt` | Add title and description (25 to 160 chars); the build fails if one is missing (CLAUDE.md) |
| Rename technician URL (owner approved) | `pageMeta` key, route, speculation, `llms.txt`, footer, `content/registry.ts`, `docs/repos/fenzit-web/standards.md:314` | 301 only in `src/worker.ts` (with and without trailing slash, via `withSecurityHeaders`, case in `worker.test.ts`); a router redirect is not a 301 |
| WhatsApp | `config/contact.ts`, footer, CTA band, JSON-LD `contactPoint`, `llms.txt` | One `WHATSAPP_URL` constant |
| Titles | `pageMeta.ts` | One suffix rule (" | Fenzit"), refreshed descriptions for every page, "Employee" wording |
| Home head | `index.html:6-33,41-77` | One description; `og:locale` `en_IN`; `theme-color` `#1A56DB`; JSON-LD: telephone, sameAs, `contactPoint` as an array (phone, email, WhatsApp); no invented offers. `pageMeta.test.ts:32-36,70-85` updated in WEB-13 |
| Manifest | `public/site.webmanifest` | `theme_color` `#1A56DB` |
| FAQ structured data | per page | Add FAQPage JSON-LD only where the visible FAQ matches the text exactly |
| `public/llms.txt` | rewrite summary (add WhatsApp chat link in the contact line, "Android and iPhone", payroll live) (no "AC service employees" wording, add payroll, iPhone if confirmed, 180 days if confirmed); descriptions must match page copy |
| `public/robots.txt`, `BingSiteAuth.xml`, IndexNow key | keep untouched |
| After deploy | IndexNow request with the new and changed URLs (CLAUDE.md) |
| Fonts | `index.html:41` preload, `src/styles/fonts.css` | Add public font files; keep Inter for the console |
| Legal pages | `legalCopy.ts` | New look only. Text edits limited to matrix Part 4 items and a payroll data line (flag for owner; I am not giving legal advice) |


## Update 2026-12-15 (after plan review)
- Page count is 34: 32 earlier pages counted by research A plus `/payroll` and the new `/use-cases` hub (review counted 33 before the hub).
- Fonts: five files (Poppins 600 and 700, Mukta 400 and 600, Kalam 400). Preload split in `scripts/lib/page-head.ts` because `index.html:41` preloads Inter for every shell.
- Big files: `routes.tsx` (552 lines) and `pageMeta.ts` (306) are split in WEB-1; `LegalPage.tsx` (296) is trimmed in WEB-11.
- Singapore appears in `legalCopy.ts:65` and `LegalPage.tsx:219`; both go.
- Existing guard tests to update inside their stories: `publicTrialCopy.test.ts` (WEB-7), `pageMeta.test.ts` (WEB-13), `Header/Footer/Clients/Audience/HeroPreview/GetApp/registry/legalCopy` tests (WEB-2, 3, 8, 11).
