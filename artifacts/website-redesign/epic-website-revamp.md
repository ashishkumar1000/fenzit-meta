# Epic: Public website revamp (fenzit.com)

Author: John (PM). Updated: 2026-12-15 after the plan review (`plan-review.md`) and Sally's `design-spec.md`. Status: PLAN ONLY, not in `sprint-status.yaml` (owner registers it). Epic id suggestion: `web-revamp`.
This file is the INDEX. Each story has its own file in `stories/WEB-N.md` with exact copy, files, SEO changes, tests to update, guide IDs, art used and acceptance checks.
Companions: `feature-truth-matrix.md` (copy source, F-IDs), `gap-analysis.md`, `design-spec.md`, `plan-review.md`, `research/`.
Roles: John (scope, copy, claims), Sally (layout, type, motion, art briefs), Amelia (build). Plan review runs before work; each story plan is reviewed again by a fresh-context reviewer.

## 1. Goal
A small-business owner in India lands on fenzit.com and understands in one read what Fenzit does: know who really came to work, run jobs with proof, handle leave, and have salary with PF and ESI worked out from attendance. They can start free in one tap. Every sentence is true, simple, positive and backed by the truth matrix.

## 2. Success criteria (checkable)
1. Every public sentence that states a capability traces to an F-ID marked yes in the matrix (claim audit in WEB-15). None matches the do-not-claim list.
2. Zero visible: "Technician", "not yet", "coming soon", "not available", "$", emoji, Hindi words, mock figures presented as real, invented client names, the Startup India logo, any server-location line. The labelled "Sample check-in" on Attendance and Home may show made-up distances.
3. One primary CTA (Start free to `/app/download`) and one secondary (Book a demo) on every marketing page. Call, WhatsApp chat and email are in the closing band of every page. On phones a sticky bar shows Start free and WhatsApp on Home, Features, Attendance, Payroll and use-case pages.
4. The mobile header has a working menu; nav and footer links go to real pages.
5. Every page works at 360, 390, 768 and 1280 px with no content wider than the viewport, 44 px tap targets, 16 px inputs, reduced motion respected, keyboard and screen reader flow working.
6. Public pages use the new fonts through a public-only scope; the console keeps Inter; `src/theme/*` and `tokens.css` are untouched; brand colours unchanged.
7. Lighthouse mobile on Home, Features, Pricing, Payroll and one use-case page: performance 90 or more, accessibility 95 or more, SEO 100, LCP under 2.5 s.
8. `bun run build` and `bun run test` pass. Descriptions are 25 to 160 characters and titles 60 or fewer (checked by `pageMeta.test.ts` after WEB-13). `llms.txt` and `PUBLIC_PAGES` list the same paths (intended new test in WEB-13, written only after the owner confirms; review 2 P13). The build itself checks speculation rules and sitemap only (`scripts/lib/page-head.ts:115-131`).
9. The owner reviews locally before any push. No new tests are written until the owner confirms (test timing). Existing tests that a change breaks are updated or deleted inside that story so `bun run test` stays green; that is not new test writing. `/bmad-code-review` runs before each commit.

## 3. Scope
In: all public pages (34 after this epic: 33 existing-plus-`/payroll`, and the new `/use-cases` hub counted in WEB-8), shared header and footer, public-only design layer, copy, illustrations (78 SVGs in waves), real screenshots, SEO files, `/payroll`, the technician URL rename with a 301, legal pages (look plus the listed text edits).
Out: admin console and `/login`; `src/theme/*`, `tokens.css`, colours; Hindi; blog; comparison pages; testimonials or ratings; WhatsApp as a product feature (the chat link is a contact option); chat widgets; analytics; BE or app changes (if a story needs one, stop and ask; BE deploys first); new RPCs (hard rule).

## 4. Personas
Owner (small shop, workshop or service team, 5 to 50 people, reads on a phone), employee (sees only the app), the CA beside the owner (reads `/payroll`), partner (installer, service company, reseller). Illustrative, not customers.

## 5. Plain-language copy guidelines (binding)
1. Indian English spelling. Simple words. Sentences up to about 18 words. One idea per sentence. Sentence case. "You" and "your team". "Employee", never "Technician".
2. **Positive rule (restated per review P2):** no "not yet", "coming soon", "not available", limits, feature gaps or comparisons. The words "only" and "no" are allowed in trust lines the code proves (F17 location only at check-in, F86 each company sees only its own data, F82 no card needed, "no password") .
3. Every claim has an F-ID. Numbers only from matrix Part 3. No timing claims ("in a minute", "in a day"), no invented counts, ratings or savings.
4. Plain words: geofence = "office distance"; GPS = "phone location"; dashboard = "today at a glance"; workflow = "steps"; real-time = "as it happens"; "chit" = "paper note". Explain PF, ESI and AMC once per page. Do not use KPI, sync, API, tenant.
5. No Hindi words, no emoji, no slang, no competitor names. Headings say what the reader gets.
6. Reading check: each page is read aloud before review; any word a shopkeeper would not know is changed.

## 6. Common acceptance (every story, listed as C1 to C8 in each story's checks)
C1 360, 390, 768, 1280: no content wider than the viewport (measure widest element, since `body` hides overflow), 44 px targets, 16 px inputs. C2 keyboard, focus ring, one h1, landmarks. C3 content visible by default, motion only under `prefers-reduced-motion: no-preference`. C4 copy rules and F-ID map. C5 tokens only, CSS Modules, files under about 300 lines, `check:styles`, typecheck, lint, existing tests updated and green. C6 art through `ArtSlot` (lucide stand-in allowed, D2). C7 page meta (title 60 or fewer, description 25 to 160), llms.txt line, speculation entry, sitemap. C8 the site builds and every link resolves after the story.
Common rules: `modern-web-guidance` search and retrieve at plan time (guide IDs are listed in each story and re-checked), Context7 for React Router and Vite, no `useEffect` fetching or toggling in `features/` or `pages/`, sentence case, bun only.

## 7. Build order (keeps the site deployable)
WEB-1, WEB-2 (includes the page-file edits that remove per-page Header/Footer), WEB-8a (the `/use-cases` hub only, so every use-case page stays linked), WEB-16, WEB-12 wave 12a (S2 reference first), WEB-7, WEB-6 (moved up: Home, Features and Attendance can then link `/payroll` without conditions), WEB-3, WEB-4, WEB-5, WEB-12 wave 12b-1, WEB-12 wave 12c-1, WEB-9, WEB-10, WEB-11, WEB-8b to 8e (8c does the rename plus the Worker 301 in the same commit), WEB-12 waves 12b-2, 12c-2, 12d (any time after WEB-1; swap only), WEB-13 (parts inside each page story, final check here), WEB-14, WEB-15.
Rules: no story waits on art (D2, stand-ins). The "Salary" nav entry is added by WEB-6, not WEB-2. WEB-3, WEB-4, WEB-5 link `/payroll` plainly because WEB-6 is already built. `src/features/trust/trustCopy.ts` is created in WEB-3 (ten approved lines); WEB-4 and WEB-11 only reuse it. WEB-8 depends on WEB-16 (real-screen strip).

### Release plan (owner decision A-1, 2026-12-15)
Every push to `main` deploys to production and there is no preview site. So: build everything locally, the owner reviews in dev, no per-story pushes. Two push points only: **Push 1** after WEB-1, 2, 8a, 16, 12a, 7, 6, 3, 4, 5 are done, reviewed and green (header, Home, Features, Attendance, Payroll, Pricing change together). **Push 2** after the rest, WEB-13, 14 and 15. Each push needs owner consent and `/bmad-code-review` first. Post-deploy checks (run by Amelia, listed in WEB-15): `curl -I` of `/technician-tracking-software` and `/technician-tracking-software/` (301 to the new URL), sitemap, `llms.txt`, IndexNow and Bing submit. Rollback: `wrangler rollback` to the last good Worker version, noted in WEB-15.

## 8. Decisions (all closed on 2026-12-15)

### Owner decisions
| # | Decision |
|---|---|
| O1 | Android and iPhone apps are both public. Say "Android and iPhone"; both badges. |
| O2 | No Startup India logo or wordmark. Text "Recognised as a startup by DPIIT. Certificate DIPP290906." plus verify link. |
| O3 | +91 92792 30451 is on WhatsApp. "Chat on WhatsApp" link (`wa.me/919279230451`) as a contact option; no WhatsApp feature claims. |
| O4 | Epic 28 payroll and ESI are deployed. `/payroll` ships live. Confirmed by the owner on 2026-12-15 (recorded in the owner confirmations log below). |
| O5 | Push alerts are live (owner, 2026-12-15). Copy says "alerts on your phone" and stays Android-safe: no promise that iPhone push works until the APNs key is confirmed (A3). |
| O6 | The "servers in Singapore" line is removed everywhere: `src/pages/legalCopy.ts:65` AND `src/pages/LegalPage.tsx:219` (Terms). |
| D1 | Every SVG agent gets the style card and the approved S2 reference (fresh agent, original scene). |
| D2 | Go live after 12a, S7 and the page heroes (20 SVGs); lucide stand-ins for the rest; swap later. |
| D3 | Keep Kalam. Five font files: Poppins 600 and 700, Mukta 400 and 600, Kalam 400. |
| D4 | Sticky mobile bar with Start free and WhatsApp on the main pages (CSS only, no effect). |
| D5 | New layout values stay public-only in `public.css`. |
| A1 | Region-neutral decision (commit 406c267) is REVERSED. India copy and `og:locale en_IN` are allowed; the guard test in `pageMeta.test.ts` is updated inside WEB-13. |
| A2 | Rename `/technician-tracking-software` to `/employee-tracking-software` with a 301 in `src/worker.ts` only, and update `standards.md:314`. |
| A3 | Record the owner's confirmation of payroll deploy and push in this plan (log below). "Alerts on your phone" wording; keep iPhone-push wording safe until the APNs key is confirmed. |
| A4 | The CA checks the PF and ESI plain-words boxes and Fenzit's code rates (`payroll/statutory.ts:29-40`, `esi-statutory.ts:33-40`) before the WEB-6 commit. Human wait; if slow, WEB-6 ships without the two boxes. **Owner decision A-2 (2026-12-15):** the headline claim "Fenzit works out salary, PF and ESI" (H1 area, Home, Features, page meta, llms.txt) goes live on code proof and does NOT wait for the CA. Only the two boxes wait. |
| A5 | The owner or a lawyer reads the privacy policy, including the mandatory payroll data line, before the WEB-11 commit. "Chit" becomes "paper note" everywhere. |

### Decided by John (positive only, nothing unproven)
| # | Question | Decision and reason |
|---|---|---|
| J1 | Trial wording | "Start free for 180 days", from `TRIAL_DAYS` in `config/trial.ts`. BE, migration and app agree. Static files (index.html, llms.txt, Terms, pageMeta) cannot import it, so the rewritten `publicTrialCopy.test.ts` asserts each contains `String(TRIAL_DAYS)`. |
| J2 | Price | No price, plan name or calculator. "We tell you your price before the trial ends." No pricing exists in the BE; Terms promise no charge before telling the price (`legalCopy.ts:129`). |
| J3 | No card | Keep "No card needed" (app copy `TrialWelcomeModal.tsx:106`; no payment code exists). |
| J4 | Client strip | Removed; replaced by "Built for many kinds of work" with no count. |
| J5 | Demo length, reply time, support hours | Removed. "A short demo" and "We will call you back". |
| J6 | Headline claims | H1 "Know who came to work. Get salary right." (Fenzit does not pay anyone). Sub says Fenzit "works out salary from attendance and leave". "Add your team from one Excel file" replaces "Add your team in a day". No timing claims anywhere. |
| J7 | ESI and PF wording | "monthly ESI contribution sheet" (the code says to confirm the layout against the portal's sample, `esi-mc-export.ts:5-8`; no portal wording). PF box says Fenzit works out the employee's PF share (employer share equals it, no EPS split, `statutory.ts:54-56`). Extra payments "repeat for up to 12 months" (`payroll-offcycle.controller.ts:49`). No rates, ceilings, TDS or Professional Tax. |
| J8 | Deletion wording | "Records that your company needs may stay." (matches `account-deletion.service.ts:16`; no legal-duty claim). |
| J9 | DPIIT | "Recognised as a startup by DPIIT" (no "Government of India"), certificate number and verify link; open the link once before publish; note the certificate conditions (valid to 2036-09-20, turnover limit) in the release checklist. |
| J10 | Footer use cases | Footer shows eight named use-case pages plus "All use cases", which links to a new `/use-cases` hub page (WEB-8a). The eight: employee attendance, office location attendance, leave management, field job tracking, service business, AC service, plumber, cleaning. |
| J11 | Partners | Existing demo contact kind with its note field (BE has only `call_back` and `demo`, `create-contact-request.dto.ts:13`); no programme, commission or terms wording. |
| J12 | Fake-location wording | "Check-ins made with a fake-location app are flagged for you." Never "any phone". |
| J13 | Real screens | From a demo company with made-up names. |
| J14 | Role wording | "Team lead" for the reporting line; view-only access mentioned only after the path is confirmed. |
| J15 | Testimonials, ratings, Hindi | None until real; Hindi deferred. |
| J16 | Legal text edits | Only: Singapore lines removed, payroll data line added (mandatory), deletion wording, Security-page sentences. |

### Review 2 outcome (`plan-review-2.md`, 4 blockers, 20 patches, 5 ask-owner, 7 accept)
Folded by John on 2026-12-15 into the stories named below. Owner decisions: A-1 release plan (section 7), A-2 PF/ESI claims on code proof (A4 above). Decided by John, owner may override: **A-3** WEB-7 step 4 reads "You will see a reminder in the app. We will tell you your price before we charge."; **A-4** partner enquiries use the existing demo kind, button "Send request", visible note prefix "Partner enquiry:", no BE `partner` kind; **A-5** rename the URL and the `pageMeta` key only, internal file and component names stay (meta CLAUDE.md: renames are a separate change).
Where each blocker or patch lives: B1 WEB-1, WEB-2; B2 WEB-3, WEB-11; B3 WEB-1, 2, 3, 5, 6, 8, 11, 13; B4 WEB-8; P1 WEB-1; P2 WEB-1; P3 WEB-4, WEB-6 and build order; P4 build order and WEB-8a; P5 WEB-8c, WEB-13; P6 WEB-3, WEB-12, WEB-16, WEB-14; P7 WEB-9, WEB-11; P8 WEB-11; P9 WEB-6; P10 WEB-11; P11 WEB-13 and new-page stories; P12 WEB-1; P13 WEB-7, WEB-13; P14 WEB-13; P15 WEB-4; P16 WEB-12; P17 WEB-2, WEB-3; P18 WEB-1, WEB-14; P19 WEB-2, WEB-14; P20 WEB-3, WEB-15.
Accepted with reason: sticky-bar fallback on phones without scroll timelines (browser policy); popover menu closing in `onClick` (no `useEffect`, precedent `InfoTip.tsx:62`); same two real screens on all 20 use-case pages; "flagged" for fake-location check-ins; filled Start free in header plus filled Book a demo in the Payroll hero; Poppins 600 and 700 as two files; `/payroll` indexable from first deploy (O4). Also accepted: `OfflineBanner` and `RouteError` stay outside `PublicLayout` and keep Inter.

### Owner confirmations log (A3: so the claim audit has a source; the owner may copy it into `sprint-status.yaml`)
- 2026-12-15, owner: Epic 28 payroll and ESI are deployed (sprint note S:692 still lists "open: deploy"; S:724-726 list ESI-1, 2a, 2b as "built").
- 2026-12-15, owner: push alerts are live. Reviewer note: push defaults to `noop` unless `PUSH_DELIVERY_PROVIDER=fcm` (BE `push/push.provider.ts`, `render.yaml:58-70`) and the iOS plist says iPhone push depends on the Apple key. So the copy stays generic ("alerts on your phone").
- 2026-12-15, owner: Android and iPhone apps are public. Reviewer check: the App Store page was live ("Fenzit", v1.4.12 released 3 December).
- 2026-12-15, owner: +91 92792 30451 is on WhatsApp.
- Pending (gates): CA check of PF and ESI text and code rates before WEB-6 commit (A4); owner or lawyer read of the privacy policy before WEB-11 commit (A5).

## 9. Risks
| Risk | Handling |
|---|---|
| CA or lawyer is slow | Both are human waits. WEB-6 can ship without the two plain-words boxes; WEB-11 holds the privacy policy edit only (layout can ship). |
| 78 SVGs, one hand | S2 reference approved first; wave review as a set; launch needs only 20. |
| Fonts on cheap phones | 5 files, latin subset, swap with `size-adjust`; Kalam loads only where used; only Poppins-700 preloaded. |
| Existing tests pin old copy | Updated inside each story (listed per story). |
| Shared head files | `index.html` change is checked by the build and by tests in WEB-13. |
| Files over 300 lines | `routes.tsx` (552) and `pageMeta.ts` (306) are split in WEB-1; `LegalPage.tsx` (296) is trimmed in WEB-11. |
| iPhone push unverified | Generic "alerts on your phone" wording. |
| Statutory numbers | No rates or ceilings on the site; CA gate. |

## 10. Story index
| ID | Title | File | Depends on | Roles |
|---|---|---|---|---|
| WEB-1 | Design foundation (public fonts, primitives, motion, art slots, file splits) | `stories/WEB-1.md` | none | Sally, Amelia, John |
| WEB-2 | Header, mobile menu, sticky bar, footer, CTA band with WhatsApp, 404 shell | `stories/WEB-2.md` | 1 | Sally, Amelia, John |
| WEB-3 | Home (creates `trustCopy.ts`) | `stories/WEB-3.md` | 1, 2, 16, 6, 7 | John, Sally, Amelia |
| WEB-4 | Features | `stories/WEB-4.md` | 1, 2, 16 | John, Sally, Amelia |
| WEB-5 | Attendance (with sample check-in) | `stories/WEB-5.md` | 1, 2, 16 | John, Sally, Amelia |
| WEB-6 | Salary, PF and ESI page `/payroll` (live; CA gate for the two boxes only) | `stories/WEB-6.md` | 1, 2, 16, 7 (built before 3, 4, 5) | John, Sally, Amelia |
| WEB-7 | Pricing (trial only, no mock; creates `config/trial.ts`; guard test repaired) | `stories/WEB-7.md` | 1, 2 | John, Sally, Amelia |
| WEB-8a-e | 20 use-case pages, `/use-cases` hub (8a right after WEB-2), rename with 301 in the same commit (8c) | `stories/WEB-8.md` | 1, 2, 16 | John, Sally, Amelia |
| WEB-9 | Book a demo | `stories/WEB-9.md` | 1, 2 | John, Sally, Amelia |
| WEB-10 | Download the app | `stories/WEB-10.md` | 1, 2 | John, Amelia |
| WEB-11 | Partners, Data safety, legal look (lawyer gate; Singapore removed) | `stories/WEB-11.md` | 1, 2 | John, Sally, Amelia |
| WEB-12 | 78 SVGs in six waves, one fresh agent each (12a, 12b-1, 12b-2, 12c-1, 12c-2, 12d) | `stories/WEB-12.md` | 1 | Sally, Amelia |
| WEB-13 | SEO, llms.txt, JSON-LD, Worker 301, speculation, guard-test updates | `stories/WEB-13.md` | page stories | John, Amelia |
| WEB-14 | Responsive, accessibility, performance pass | `stories/WEB-14.md` | all pages | Sally, Amelia, John |
| WEB-15 | Claim audit, review, hand-off | `stories/WEB-15.md` | all | John, Amelia |
| WEB-16 | Real product screens | `stories/WEB-16.md` | 1 | Sally, Amelia, John |
