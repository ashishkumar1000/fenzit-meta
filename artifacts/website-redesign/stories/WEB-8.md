# WEB-8 Use-case pages (20) plus the use-cases hub, in six slices

Index: `../epic-website-revamp.md`. Roles: John (copy per trade), Sally (template), Amelia. Depends on: WEB-1, WEB-2, WEB-16 (the real-screen strip), and for 8c the A2 rename (decided yes). Art: U01 to U20 (wave 12d), P1 to P3, St icons, E1, C1. Stand-ins (a tinted tile with a large lucide icon per trade) until wave 12d lands.
Build position (review 2 P4): slice 8a (template and the `/use-cases` hub) is built right after WEB-2, so every use-case page stays linked; slices 8b to 8e come after WEB-11. Meta titles use the one "| Fenzit" suffix rule (P14).
Deploy safety: 8a changes the template and keeps old copy working; each later slice swaps copy for 4 to 6 pages. Every slice builds and ships alone.

## Slices
| Slice | Content |
|---|---|
| 8a | New template (`UseCasePage.tsx` and section components), registry fields, the `/use-cases` hub page, footer "All use cases" target |
| 8b | employee-attendance-app, geofencing-attendance, leave-management-software, facility-management-software, service-business-software |
| 8c | field-job-tracking, **employee-tracking-software (renamed from technician-tracking-software, 301)**, delivery-tracking, collection-agent-tracking |
| 8d | ac-service-software, appliance-repair-software, electrician-software, plumber-software, cctv-installation-software |
| 8e | cleaning-services-software, pest-control-software, solar-installation-software, water-purifier-service-software, it-amc-software, salon-at-home-software |

## Template copy (every page)
1. **Hero.** H1 (below), lead (below), buttons Start free and Book a demo, art U-slot, line "No card needed. Works on the phones your team already has."
2. **"Sound familiar?"** Three problems from the current page, rewritten gender-neutral and without limits.
3. **"How it works for you."** Four steps with lucide icons (from the current content, kept if true).
4. **"What you get."** 5 or 6 items chosen from the matrix by F-ID for that trade (listed in the slice plan).
5. **Real screens.** Two phone screens from WEB-16 with Kalam labels (2 to 5 words).
6. **FAQ (3 to 5).** Positive questions only: "Do my employees need the app?" "Yes, on Android or iPhone, signed in with the phone number you added." / "What does Fenzit record about location?" "The phone's location at check-in and at job steps you choose." / trade-specific questions about proof (photos, signature, steps). No limit questions ("live map", "invoices", "route planning", "offline") remain; delete them.
7. **Related pages** (3 cards) and the closing band. The current tests pin four sibling links ("See it working for your team", `router.test.tsx`; "derives four sibling links", `registry.test.ts:62`), so those two tests change to three in slice 8a (review 2 B3 item 2).

## H1 and lead per page (final wording is confirmed in each slice plan; all under 12 words)
| Page | H1 | Lead |
|---|---|---|
| employee-attendance-app | Attendance on every employee's phone | Your team checks in from their phones. You see who is in, who is late and who is on leave. |
| geofencing-attendance | Check-ins verified against your office | Fenzit checks the phone's location against your office when your employee taps Check in. |
| leave-management-software | Leave requests and approvals on your phone | Employees apply from the phone. You approve or decline with one tap. |
| field-job-tracking | Track every field job, from start to done | Create a job, send it to an employee and follow each step with photo proof. |
| employee-tracking-software | Assign each job to the right employee | Pick the skill and the employee. Follow the job to the customer's signature. |
| service-business-software | Run jobs, attendance and leave in one app | One app for your jobs, your team's attendance and their leave. |
| ac-service-software | AC service jobs with proof of every visit | Installations, repairs and yearly service visits, with photos and the customer's signature. |
| appliance-repair-software | Run every repair visit with signed proof | From the first call to the signed job, every step is on record. |
| cctv-installation-software | CCTV installation jobs from start to handover | Assign installers, follow each step and hand over with photos and a signature. |
| cleaning-services-software | Cleaning rounds on time, with proof of each room | Send the crew, collect photos and keep a PDF report of each job. |
| collection-agent-tracking | Collection visits with proof of every stop | Assign visits to agents and see photo and location proof at each stop. |
| delivery-tracking | Local deliveries with proof of delivery | Save the address, assign the delivery and collect the customer's signature. |
| electrician-software | Electrician jobs from first call to finished work | Assign the job, follow the steps and keep photos of the finished fitting. |
| facility-management-software | Site teams across buildings, checked in at each site | Set each building as an office location and see who is in at each one. |
| it-amc-software | IT service visits with a signed report | Create each service visit as a job and keep a signed report. AMC means a yearly service contract; Fenzit keeps the proof of every visit. |
| pest-control-software | Pest control visits with proof of treatment | Assign visits, record each treatment with photos and a signature. |
| plumber-software | Plumbing jobs for your team, with proof | Save the customer, assign by skill and follow each step to the signature. |
| salon-at-home-software | Home salon visits from booking to signature | Turn each booking into a job, assign the beautician and close with a signature. |
| solar-installation-software | Rooftop solar jobs from survey to handover | Assign the crew, follow each step and hand over with a report. |
| water-purifier-service-software | Purifier service visits with proof | Assign visits by skill, record each service with photos and a signature. |
Each lead may mention only what the F-IDs prove. "Reports per client", "warranty reminders", "auto follow-ups", "AMC due reminders" and "spare parts" are removed unless a plan shows code proof (review 2 B4: the code has no AMC, warranty or recurring-visit feature; only the per-job PDF F52 and the attendance PDF F30 exist as reports, and jobs have steps, not days). Current content files that claim banned things include `cctv.ts`, `applianceRepair.ts`, `itAmc.ts`, `pestControl.ts` (line 53-56 says Fenzit does not repeat follow-ups, so no follow-up claim either way), `waterPurifier.ts`, `cleaning.ts` (lines 41-42 sell "Monthly reports") and `solar.ts` (line 35 "Follow the days live"). `acService.ts` "yearly service visits" is fine as a plain job; confirm. **Re-check list: all 20 `content/*.ts` files against matrix Part 5, each marked pass or reworded in its slice plan.**

## Hub page `/use-cases`
H1 "Fenzit for your kind of work". Lead "Pick your trade to see how Fenzit fits." 20 cards grouped as Attendance and leave, Field jobs, Repair and installation, Visits and rounds. Meta title "Fenzit for your kind of work" and description 25 to 160. Added to `PUBLIC_PAGES`, route, speculation rules, llms.txt, sitemap, footer, Home trades strip link.

## Rename (A2, decided yes)
`/technician-tracking-software` becomes `/employee-tracking-software`. Implemented only in `src/worker.ts`: match the old path with and without a trailing slash, answer GET and HEAD, keep the query string, return 301 to the new path through `withSecurityHeaders`, add a case in `worker.test.ts`. **Review 2 P5: the 301, its worker test, `llms.txt`, the speculation rule and the sitemap change in the SAME commit as the rename (slice 8c).** WEB-13 only verifies. A React Router redirect is not used (it would not return 301). Update `registry.ts`, sibling lists, footer, llms.txt, speculation rules, `pageMeta` (new key; per A-5 only the URL and the page key change, internal file and component names such as `technicianTracking.ts` and `TechnicianTrackingArt` stay), `docs/repos/fenzit-web/standards.md:314` (it records "the slug stays"; change the note to the rename and the date). Old page title "Employee tracking software for field jobs" already says Employee.

## Files touched
`src/features/use-case/components/UseCasePage.tsx` and new section components, `content/*.ts` (20), `content/registry.ts`, `art/*` (old scenes deleted when 12d lands; wobble filter removed from day one), `src/app/pageMetaUseCases.ts`, `src/app/publicRoutes.tsx`, `src/worker.ts`, `index.html` (speculation), `public/llms.txt`, `Footer.tsx`, `docs/repos/fenzit-web/standards.md`, new `src/pages/UseCasesHubPage.tsx`.

## Existing tests to update inside these slices
`registry.test.ts` (new template fields and removed limit FAQs; `NON_USE_CASE_PATHS` gets `/use-cases` and `/payroll`; "derives four sibling links" becomes three; the no-India guards at lines 75-88 follow the A1 decision), `pageMeta.test.ts` (20 entries plus hub, renamed key), `worker.test.ts` (301 case), `Footer.test.tsx`, `router.test.tsx` (the four-sibling-links test and the footer "lists every public page" test, see WEB-2).

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`card`, `accordion`, `css-layout`, `responsive-design`, `deliver-optimized-decorative-images`, `scroll-entry-exit-effects`.

## Acceptance
1. Given any FAQ, then it has no limit statement and no "not yet".
2. Given any page, then no invented number, no "he or him", no "Technician" in visible text, H1 under 12 words.
3. Given titles (60 characters or fewer) and descriptions (25 to 160), then each is unique and matches `llms.txt`.
4. Given the old URL, then a request returns 301 with the new URL and the security headers; the sitemap, llms.txt and speculation list show only the new URL.
5. Given a page at 360, 390, 768, 1280, then no overflow, tap targets 44 px or more, real-screen strip stacks on phone.
6. Given the hub, then all 20 pages are linked and crawlable.
7. Given art, then use `ArtSlot` entries U01 to U20 (stand-in tile until wave 12d).
8. Given the 20 content files, then each is re-checked against matrix Part 5 and listed pass or reworded in the slice plan; no AMC, warranty, follow-up, monthly report, spare-parts or "days" claim remains (review 2 B4).
9. Given the new `UseCasePage` component and the hub page, then each has a paired `.module.css` (P11).

## Intended new test
Registry contract: unique title, description in range, no banned word, a Start free link, for each of the 20 pages plus the hub; and the 301 case in `worker.test.ts`.
