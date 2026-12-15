# Plan review: fenzit.com public-site redesign

Reviewer: fresh-context adversarial pass. Read-only on code and plan. Date: 2026-12-15.
Reviewed: epic-website-revamp.md (E), feature-truth-matrix.md (M), gap-analysis.md (G), design-spec.md (D), against fenzit-web, fenzit-app, fenzit-be, sprint-status.yaml.
Paths: web = `workspace/core/frontend/fenzit-web`, app = `workspace/core/frontend/fenzit-app/src`, be = `workspace/core/backend/fenzit-be/src`.

## Verdict

The truth matrix is mostly sound. About 35 claims were checked and almost all hold. The plan is NOT ready to build as written. Four blockers (story order, headline overclaims, tests that will break, redirect mechanism) and a set of patches are listed below. Fold the patches into the plan first. Two owner questions (A1, A2) change scope.

## Blockers

**B1. Story order breaks "deployable after every story" and leaves broken links and missing art.**
- WEB-2 AC1 and D section 7 put a "Salary" nav link live (E:135), but `/payroll` is built in WEB-6, after WEB-3, 4 and 5 (E:78). AC2 says "nav links go to real pages" (E:136). E:145 also says the footer links `/payroll` "only after publish gate", which contradicts E:214 ("no hidden-page switch") and D:116 ("Noindex while gate is off"). Fix: either drop Salary from nav and footer until WEB-6 ships, or build WEB-6 straight after WEB-2. Delete the noindex line from D:116.
- Art dependencies are wrong in the build order (E:78):
  - WEB-4 needs S4, S9 and G1-G8 (12b, D:194-218), but only 12a is listed as a dependency (E:187).
  - WEB-3 Home uses S4, S7, S9, S10, S19, E1 and C1 (D:101-110), which are 12b and 12c. E:171 lists only 12a.
  - WEB-9 and WEB-10 need S13 and S12 (12c), but 12c is scheduled after WEB-11.
  - WEB-7 Pricing uses S17, PR3, PR4, St1 and St2 (D:118), but E:234 says "SVG needs: none".
  - WEB-8 needs 12d (E:250), but 12d is not in the build order at all.
  - WEB-8 and WEB-5 show "one real screen strip" and need WEB-16. WEB-8 does not list it.
  - Fix: add the real art dependency per story. Adopt D2 (lucide stand-ins, swap later) as an epic rule. Place 12b, 12c and 12d in the order. Add 16 to WEB-8.

**B2. Headline copy overclaims.**
- H1 "Know who came to work. Pay them right." (E:57, D:101). Fenzit does not pay anyone. M Part 5 #8 bans "salary paid through Fenzit". Say "Get their salary right" or "Know who came to work. Get salary right."
- Home sub "At month end, salary is ready." (E:57). Salary is ready only after the owner sets salary structures, approves and locks (be `payroll-lock.service.ts:113`, `payroll-run.controller.ts:109`). Say "At month end, Fenzit works out salary from attendance and leave."
- "Add your team in a day" (E:158, "Set up in a day" E:180). No code proves a time. M and E decision 11 already treat timings as unprovable. Change to "Add your team from one Excel file".

**B3. Existing guard tests will fail, and the plan is silent on the test-timing rule.**
- `web/src/app/publicTrialCopy.test.ts:8-62` reads about 14 files by path, including Hero.tsx, PlanCards.tsx, PricingHero.tsx, TrialOverview.tsx, SavingsCalculator.tsx, pricingContent.ts, Faq.tsx and AfterTrial.tsx. WEB-3 and WEB-7 delete or rewrite these. It also requires the literal "180" in the page files (LENGTH_SOURCES), which a `config/trial.ts` constant removes.
- `web/src/app/pageMeta.test.ts` has a region-neutral guard (see A1), a 60-character title cap, and `contactPoint` must be a single object. WEB-13 4b wants WhatsApp in `contactPoint`. An array fails `toMatchObject` at pageMeta.test.ts:85.
- Header.test, Footer.test, Clients.test, Audience.test, HeroPreview.test, registry.test and legalCopy.test pin the old copy.
- Fix: say that updating or deleting existing tests broken by a change is part of that story (keeps `bun run test` green). That is not "writing new tests" under the test-timing rule. List these files in WEB-2, 3, 7, 11 and 13.

**B4. The redirect mechanism is undefined.**
- E:249 and E:326 say "`src/worker.ts` or router redirect". A React Router redirect is not a 301. The old page file stops being prerendered, so `not_found_handling: 404-page` answers with the SPA shell and a 404 (web `wrangler.jsonc`). Only the Worker (`run_worker_first: true`) can return a real 301.
- Fix: specify the Worker. Match `/technician-tracking-software` and the trailing-slash form. Return 301 through `withSecurityHeaders`. Add the case to `worker.test.ts`.

## Patch (fix in the plan, no owner needed)

**P1. Contradictions between E, M and D.**
- Fonts: E:122 and E:68 say at most 4 font files. D:20 plus D3 make it 5 with Kalam. Poppins 600 and 700 plus Mukta 400 and 600 already make 4. Decide Kalam in or out and make all three documents agree. Both Kalam and the "4 files" limit are owner-visible.
- WEB-2: E:142 says `contact.ts` "no change expected". E:139 and E:141 need a new `WHATSAPP_URL`.
- Lighthouse pages: E:19 says Home, Features and a use-case page. E:339 adds Pricing.
- SVG count: E:292-307 plan about 20 SVGs and 6 use-case families (E:250, "6 family scenes"). D:164-283 plan 78 SVGs and 20 use-case scenes. Update E and the story table (WEB-12, WEB-8).
- E:202 cites F77. It does not exist in M. F66, F71, F80 and F88 are also missing. Success criterion 1 says every sentence traces to an F-ID.
- Success criterion 2 (E:14) bans "mock or sample numbers". The Attendance "Sample check-in" (E:197) shows made-up distances. Reword the criterion: "no mock figures presented as real; the labelled Sample check-in is allowed".
- Missing from the stories:
  - The sticky mobile bar (D4, D:82) has no story and no acceptance check.
  - The footer link "All use cases" (D:83) has no target page. The footer shows only 8 of 20 use-case pages. Either add a `/use-cases` hub to `PUBLIC_PAGES`, the sitemap, llms.txt and speculation rules, or list all 20 in the footer for crawlability. "8 most visited" is unprovable too: name the 8.
  - The menu list differs: D adds "Download the app" (D:81).

**P2. The "positive only" rule contradicts the planned copy.**
- E:39 bans "only", "just", "yet", "unlike". M F17 ("only when your employee checks in... Never in the background"), F86 ("sees only its own data") and the Home trust and Attendance proofs (D:70 "location only at the tap") use "only" and "never".
- Also "No card needed", "no password", "No machine to buy", "A locked month cannot be changed".
- Fix: restate the rule as "no 'not yet', 'coming soon', limits or feature gaps; 'only' and 'no' are allowed in trust lines the code proves" (F17, F86, F82). Otherwise the WEB-15 text scan and the copy guard will fight the trust copy.

**P3. The build does not check what E:19-20 says it checks.**
- E success criterion 8 says the build checks pageMeta, speculation rules, llms.txt and sitemap, and that descriptions are 25-160. In code:
  - `scripts/lib/page-head.ts` checks speculation rules and sitemap (lines 115-131). It does NOT check llms.txt.
  - `pageMeta.test.ts:22-28` caps descriptions at 200, not 25-160.
  - No mechanism exists for per-page JSON-LD (FAQPage). `buildHead` only rewrites title, description, canonical, robots and OG tags (page-head.ts:20-85).
- Fix: either add a build or test check for the 25-160 range and one for llms.txt, or soften the criterion. Specify that FAQPage JSON-LD is rendered as a `<script type="application/ld+json">` inside the page component (SSR output). Add `scripts/lib/page-head.ts` to the WEB-13 files.

**P4. Fonts and the `index.html` preload.**
- `index.html:41` preloads Inter for every page, because it is the template for all prerendered pages. WEB-1 AC3 wants Poppins preloaded on public pages and Inter only for the console. That needs a change in `page-head.ts` or prerender for public vs console shells. Add it to WEB-1 files.
- `global.css:44` sets Inter on `body`. The public layout root must override it. Check that popover and top-layer elements inherit it (they do, as DOM children).
- `body{overflow-x:hidden}` (global.css:58) hides horizontal overflow. The WEB-14 "no sideways scroll" check must measure `scrollWidth` of content, not rely on the page scrolling.

**P5. Files already over the 300-line rule.**
- `src/app/routes.tsx` is 552 lines. `src/app/pageMeta.ts` is 306. `LegalPage.tsx` is 296. WEB-1 and WEB-6 add to routes.tsx and WEB-6 and WEB-13 add to pageMeta.ts.
- Fix: in WEB-1 split a `publicRoutes.tsx` and move the use-case metas out of pageMeta.ts (prerender imports from there, so keep `PUBLIC_PAGES` exported).

**P6. Mobile menu and sticky bar need JS, and `useEffect` is lint-banned in features/ and pages/.**
- D:81 closes the popover with `hidePopover()` "on route change". D:82 shows the sticky bar "after the hero leaves the viewport". Both normally need an effect or an IntersectionObserver.
- Fix: close the menu in the link `onClick`. For the sticky bar use a CSS-only approach with an always-visible fallback, or a hook under `src/hooks/` (not covered by the lint rule). Record the choice in the WEB-2 plan.

**P7. Illustration plan feasibility.**
- The per-page budget "under 60 KB" (D:170) fails. Home lists S1 12, S2 12, S3 8, S4 8, S5 8, S6 8, S7 12, S9 8, S10 12, P1-3 12, St1-3 12, S19, S20, S21, E1, C1 and F1, which is about 150 KB raw. Payroll lists S7, S8, S9, PY1-9, E1, C1 and F1, about 80 KB raw.
- Fix: define the budget as gzipped bytes loaded before scroll, or raise it. Hero-size SVGs of 12 KB each are fine because lazy images do not block.
- D2's "about 25 heroes" (D:310) does not match the counts. Heroes (H) are 10, 12a is 12, so about 22.
- 78 fresh agents with 2-3 web searches each is a very large token spend. D2 and D1 (reference image) should be ratified before starting. Put the S2 reference first, so the other agents see an approved piece.
- The epic's exception note for DESIGN_SYSTEM.md:163 (E:66) is unnecessary. That rule covers icons. `docs/repos/fenzit-web/standards.md:160` already allows raw SVG illustrations. The only standards edit needed is the font scope.

**P8. "One trial constant" cannot hold.**
- 180 also lives in static files: `index.html`, `public/llms.txt`, `legalCopy.ts:128` (Terms), `pageMeta.ts` and `site.webmanifest`. Only TS files can import `config/trial.ts`.
- Fix: keep the existing `publicTrialCopy.test.ts` idea and rewrite it to assert every static file contains `String(TRIAL_DAYS)`.

**P9. Singapore removal is wider than the plan says.** It appears in `legalCopy.ts:65` AND `LegalPage.tsx:219` (Terms "How your data is protected"). Name both in WEB-11 AC1b.

**P10. Payroll and statutory wording.**
- F65 "for the ESIC portal" (M:116, E decision 18). The code header says the layout is "confirm against the portal's own sample before the first filing" (be `payroll/esi-mc-export.ts:5-8`). Use "Download the monthly ESI contribution sheet" and no portal wording until a real filing is confirmed.
- PF employer share equals the employee figure, with no EPS split (be `payroll/statutory.ts:54-56`). The PF box must say Fenzit works out the employee's PF share. It must not imply full EPF or EPS compliance.
- F61 "Repeat it every month" is wrong. The code repeats over 2 to 12 months (be `payroll-offcycle.controller.ts:49`). Say "repeat it for up to 12 months".
- Sprint: epic-28 still lists "open: deploy" and 28-20 follow-ups ("two LOP-days cases unverified", S:712). Epic 25 QA is in progress. See A3.

**P11. Matrix evidence errors (copy is unaffected, evidence cites are wrong).**
- F16 cites `be attendance/constants.ts:55`. That line is the attempt-outcome list. The real fake-location logic is `check-in-out.service.ts:226` (`dto.mocked === true` becomes rejection `mocked`) and `check-in-out.rejections.ts:69-157` (alert on the 3rd attempt).
- F11 lists "Four fixed roles: Owner, Admin, Employee, Viewer". The enum is platform_admin, company_admin, employee, viewer (`role.enum.ts:7-11`). Owner is not a role.
- F05 says 30 business types. The migration has 32 (`20261107000013_edit_profile_company_avatar.sql:30-62`). The "no number" rule is right.
- Web paths for ESI, payslip breakup and manager dialog are under `features/admin/components/...`, not `components/employee`.

**P12. Deletion copy.** Planned "Some records we must keep stay, with names removed" (M:178) claims a legal duty. The code says "records that your company needs may stay" (be `account-deletion.service.ts:16`). Use that wording.

**P13. DPIIT.**
- Say "Recognised as a startup by DPIIT" and keep the certificate number and verify link. "Government of India" reads like endorsement. Open the verify URL once before publish: `recognition.ts:13` has the comment "verifyUrl stays null until confirmed".
- Add the certificate's own conditions (valid to 2036-09-20, turnover limit) to the release checklist.

## Ask owner

**A1. Region-neutral decision (commit 406c267, web).** The site deliberately has no "India" in titles, descriptions or structured data, and tests enforce it (`pageMeta.test.ts:32-36, 70-85`). The plan adds `og:locale en_IN`, "Made for India: rupees and Indian time" (F84), Indian-English copy and an Organization `contactPoint` array. Ask: keep region-neutral in meta (copy on the page may be Indian) or reverse it and change the tests.

**A2. Rename of the technician URL.** `docs/repos/fenzit-web/standards.md:314` (2026-12-03) records "the `/technician-tracking-software` slug and internal identifiers stay". E:101 labels the rename "decided by John" and G:48 says "owner default yes". The meta CLAUDE.md says renames of public identifiers are a separate planned change. Ask for an explicit yes. The cost is low (young site, 301), but it reverses a written decision.

**A3. Proof for "payroll deployed", "alerts live" and iPhone.**
- Only the owner's word on 2026-12-15 backs these. S:692 still says "open: deploy"; S:724-726 (ESI-1, 2a, 2b) say "built", uncommitted.
- Push defaults to `noop` unless `PUSH_DELIVERY_PROVIDER=fcm` (be `push/push.provider.ts`, `render.yaml:58-70`). The iOS plist comment says iPhone push delivery is "gated on Apple enrollment + the APNs key".
- The App Store page is live (checked: "Fenzit", FENZIT TECHNOLOGY LLP, v1.4.12 released 3 Dec). So "Android and iPhone" is safe.
- Ask: confirm push works on both Android and iPhone, and write each owner confirmation (payroll, ESI, push, dates) into `sprint-status.yaml` or the plan, so the claim audit (WEB-15) has a source.

**A4. CA or owner sign-off on the PF and ESI boxes (WEB-6 AC2) is a human wait.** E:63 says "no story waits on an owner answer". Name who signs and what happens if they are slow (ship without the boxes, or with the plain-words boxes only after sign-off). Also ask the CA to check that Fenzit's own rates in code (`statutory.ts:29-40`, `esi-statutory.ts`) match the law, because "Fenzit works out PF and ESI" implies correctness, not only the plain-words box.

**A5. Legal text.**
- Dropping "Singapore" from the privacy policy and Terms is the owner's call (recorded). A lawyer should read the policy, because payroll data (PAN, bank, UAN, ESI number, F73) is now stored and the plan makes the payroll data line optional wording. It should be mandatory.
- "Chit" and "chits" appear in several headings (E:152, E:157). It is Indian English, but it is of Hindi origin. Owner may want "paper notes".

## Accept with reason

- Fake-location wording "flagged" on iPhone: the code path exists (`react-native-nitro-geolocation` iOS `isSimulatedBySoftware` on iOS 15+, deployment target 15.1) but was never device-tested. Wording "flagged", not "any phone", is correct (decision 19). The server actually rejects the check-in and counts it (be `check-in-out.service.ts:226`), so "flagged" understates, which is safe.
- "As it happens" (F48): realtime socket works only while the app is open (`RealtimeBridge.tsx:1-18`). Acceptable as plain wording.
- "No card needed": proven by app copy `TrialWelcomeModal.tsx:106`, stronger than M's "no payment code".
- Web exports are CSV (not Excel) for employees, jobs and attendance; salary is Excel. "Download as Excel, CSV or PDF" is true as a set.
- Wobble filter removal, WebP for screens, no libraries: good and feasible with the Cloudflare prerender. Prerender handles `useState` widgets, `<details name>` and popover. Hashed `src/assets` get immutable caching (`public/_headers`).

## Verified OK (file:line)

1. 180-day trial: `be auth/tenant-validity.ts:4`, `auth.service.ts:707`, migration `20261201000001...:34-35`, app `TrialWelcomeModal.tsx:99,106`.
2. 7-day renewal reminder: app `TrialRenewalReminder.tsx:11`.
3. Office distance 50-1000, default 100: `create-office.dto.ts:26-28`. Late cutoff max 120 (not published, correct).
4. Import 500 rows, 5 MB: `employee-import.columns.ts:10-11`.
5. Four leave types seeded: `leave-catalog.seed.ts:14-39`.
6. Seven employee switches and create_jobs default off: app `appModules.ts:21-45`.
7. Login token never expires (so "secure sessions" is correctly banned): `app.module.ts:215-218`.
8. Fake-location rejection and 3rd-attempt owner alert: `check-in-out.service.ts:226`, `check-in-out.rejections.ts:123-157`. Dashboard flag: `dashboard.controller.ts:40-45`.
9. Location only at check-in/steps, no background: `AndroidManifest.xml:5-6,26-29` (foreground and boot permissions removed), `Info.plist:53-56`, only `remote-notification` background mode.
10. "Too far" card tells distance: `attendanceTodayModel.ts:534-541`. No offline sync call in app (grep for `/sync` and `lastSyncedAt` = zero).
11. Attendance reminder and holiday events exist: `notificationEvents.ts:30-45`.
12. Payroll lock cannot be undone: `payroll-lock.service.ts:113`. Approve before lock: `payroll-run.controller.ts:109`. Day-count conventions calendar, 30, 26: `payroll-settings.dto.ts:13-18`.
13. Payslip PDF in app only; web console shows breakup only: app `PayslipDetailScreen.tsx:2,95`; no PDF in `payslipBreakup.ts`.
14. PF ceiling dated rows (15,000 then 25,000 from 2026-09-17): `statutory.ts:20-38`. Not published, correct.
15. Photos in private storage, links expire (15 min): `attachments.service.ts:30`.
16. Account deletion is a reviewed request: `account-deletion.service.ts:14-24`.
17. Contact request kinds are only `call_back` and `demo`: `create-contact-request.dto.ts:13`. So Partners using demo kind with a note is the only way (E:72 is right).
18. Team lead (no separate manager role): app `YourTeamScreen.tsx:1-16`.
19. Web leave page, Excel/CSV export components, ESIC download card exist under `web features/admin/...`.
20. DPIIT cert number and verify URL in `web config/recognition.ts:11-15`. Contact constants in `config/contact.ts`. Store URLs in `config/appStores.ts`. All three must change only by adding `WHATSAPP_URL`.
21. Matrix Part 3 numbers policy (no rates, no 30-type count, no OTP limits, no report limits) is consistent with the code.
22. Tokens used in D exist (`--radius-pill` is 5px, `--touch-min`, `--layout-app-bar-h`, status fg/bg, motion durations). Brand hex `#1A56DB`, `#06956F`, `#D97706`, `#111827`, `#F9FAFB` match `tokens.css`. `site.webmanifest` and `index.html` theme-color `#1868db` is a real mismatch the plan correctly fixes.
23. 20 use-case pages and slice split 5+4+5+6 = 20 match `PUBLIC_PAGES`. Total pages become 33 with `/payroll`, not "32" (E:73).
24. Prerender, speculation-rule guard, robots, Bing and IndexNow key files: plan keeps them unchanged, matching `CLAUDE.md` rules. Meta test, CSP (`font-src 'self'`, `img-src 'self' data:`) allows self-hosted fonts and images.
25. Commit rules, test timing, BMAD review and plan review are respected in the epic text (E:9, E:74, E:114, E:351-353).

## Not checked

Lighthouse scores, real font weights in kB, whether the DPIIT verify link opens today, and the actual rates in the statutory code against the law. Context7 and modern-web-guidance lookups were not re-run for this review (the plan records guide IDs).
