# Plan review 2: fenzit.com public-site rebuild (corrected plan)

Reviewer: fresh-context adversarial pass. Read-only on plan and code. Date: 2026-12-15.
Read: epic, WEB-1 to WEB-16 (all), design-spec, feature-truth-matrix, gap-analysis, plan-review (review 1).
Checked against: `fenzit-web` (CLAUDE.md, standards.md, src, scripts, tests, wrangler, CI, `.husky`), `fenzit-be` and `fenzit-app` code, `sprint-status.yaml`, meta `CLAUDE.md`.
Paths: web = `workspace/core/frontend/fenzit-web`, be = `workspace/core/backend/fenzit-be/src`, app = `workspace/core/frontend/fenzit-app/src`.

## Verdict

Review 1 fixes are mostly in. Copy claims are in much better shape: of about 30 claims sampled, almost all hold. But the plan is still NOT ready to build. Five blockers: a shell change that cannot work as written, a dependency in the wrong order, a list of existing tests that is still incomplete (the pre-commit hook and CI will stop every story), four use-case claims that the plan's own rules ban, and (in Ask-owner) no release plan even though every push goes live. Then 20 patches.

## Review 1 recheck (were B1 to B4 really fixed?)

| Item | Status | Note |
|---|---|---|
| B1 order and art deps | Partly | Art deps now correct (12a, stand-ins, WEB-16 added to WEB-8). Still broken: WEB-4 links `/payroll` before WEB-6 exists (P3); WEB-3 and WEB-4 need `trustCopy.ts` from WEB-11 (B2); 12 use-case pages lose footer links for days (P4). |
| B2 headline overclaims | Fixed | "Get salary right", "works out salary", "one Excel file". No "in a day", "pay them right" left in stories. |
| B3 guard tests | Partly | `publicTrialCopy`, `Header`, `Footer`, `Clients`, `Audience`, `HeroPreview`, `registry`, `legalCopy` are named. At least six more assertions are missed (B3). |
| B4 redirect | Fixed in text | Worker only, with trailing slash, 301 through `withSecurityHeaders`. But it is written in both WEB-8 and WEB-13, so the timing is unclear (P5). |
| P1 contradictions | Mostly | `design-spec.md:14` still says "4 font files" (D3 made it 5). `gap-analysis.md` says preload is `index.html:80`; real line is 41. |
| P4 preload | Wrong mechanism | See P2. |
| P5 file splits | Does not work | See P1. |

## Blockers (must fix before any code)

**B1. WEB-1/WEB-2: the "shared shell" is not shared today, so `PublicLayout` would double the header and footer. WEB-2 also drops the signed-in header.**
- Evidence: Header and Footer are rendered inside each page, not in a layout: `HomePage.tsx:17,29`, `FeaturesPage.tsx:68,107`, `SimplePage.tsx:22,36`, `use-case/components/UseCasePage.tsx:59,143`, `LegalPage.tsx:123,195`, plus Attendance, Pricing, BookDemo, Download, NotFound. `RootLayout.tsx` only has the offline banner and scroll handling.
- WEB-1 item 1 adds `PublicLayout.tsx` "wrapping Header, main, Footer". WEB-2 says it "replaces the shared shell on all pages in one change", but its Files list names no page file. If only the layout is added, every page shows two headers.
- Signed-in state is missing from WEB-2 copy. Today `Header.tsx:12,23` uses `useIsSignedIn()`. It shows a "Console" link to `console.fenzit.com` instead of "Log in" when a session exists, and reacts to the storage event. `Header.test.tsx` pins this. `standards.md` item 18 records it as a decision. WEB-2 lists only "Log in".
- Fix: WEB-2 Files must list every page that currently renders Header or Footer (about 12 files). Decide where `<main>` lives. Keep the signed-in Console variant in the desktop header and in the menu panel, and keep those four Header tests. Do the page edits in the same commit, or the site ships with two headers.

**B2. WEB-3 and WEB-4 use `src/features/trust/trustCopy.ts`, but WEB-11 creates it, and WEB-11 is built after both.**
- Evidence: WEB-3 item 9 "Lines come from the shared trust copy file (WEB-11)"; WEB-4 group 8 "lines from the shared trust copy". Build order (epic section 7) puts WEB-11 after WEB-10.
- Why it matters: WEB-3 cannot import a file that does not exist. The likely result is the same sentences typed twice, which is what the shared file is meant to prevent.
- Fix: create `trustCopy.ts` in WEB-3 (or WEB-1) with the ten approved lines. WEB-11 then only reuses it on Data safety and Security.

**B3. The "existing tests to update" lists are still incomplete. `.husky/pre-commit` runs `bun run test`, and `deploy.yml` runs it too, so each missed assertion blocks a commit or a deploy.**
Verified by opening the files. Add these to the named stories:
1. `src/app/router.test.tsx:110-123` "lists every public page in the footer" compares footer hrefs with ALL `PUBLIC_PAGES`. The new footer lists only 8 use cases plus the hub (WEB-2 J10). WEB-2 names router.test only for "header links". Fails at WEB-2. The test intent must change to "every page is reachable from the footer or the hub".
2. `router.test.tsx` "renders four sibling links ..." (region "See it working for your team") and `registry.test.ts:62` "derives four sibling links". WEB-8 template has "Related pages (3 cards)". Fails at WEB-8a.
3. `registry.test.ts:12-25` hard-codes `NON_USE_CASE_PATHS`. `/payroll` (WEB-6) and `/use-cases` (WEB-8a) would be counted as use-case pages, so "enumerates exactly the use-case pages" fails at WEB-6. WEB-6 does not name registry.test.
4. `registry.test.ts:75-88` and `pageMeta.test.ts` ("carries no region markers", and "keeps the index.html structured data region-neutral": single `contactPoint` object, no `areaServed`) block any India wording. A1 is reversed, but the guard update sits in WEB-13, near the end, while WEB-3 to WEB-11 may use India wording earlier. `registry.test.ts` is not in WEB-13's list at all. Fix: update these guards in the first story that adds India wording, or keep India out of titles, descriptions and use-case copy until WEB-13.
5. `src/entry-server.test.tsx:6-11` (`id="hero-title"` and "Run your jobs, attendance and leave"), `:20-25` (Features page text "For owners"), `:49-55` (both-stores FAQ text "iPhone from the App Store" on `/` AND `/attendance`). WEB-3, 4, 5 do not name this file. The new Attendance FAQ (5 questions in WEB-5) has no store answer, so that test fails by content, not only by wording.
6. `src/pages/legalCopy.test.ts` "every legal lead shows the same updated date" pins "Last updated 10 November 2026." WEB-11 changes text and the date, and it changes all three pages (privacy, terms, security). Also, WEB-11 says legalCopy.test pins "Singapore wording": it does not. No test mentions Singapore. Add the Singapore check as a new test only after confirmation.
7. `scripts/lib/page-head.test.ts` has no preload assertions, and `page-head.ts` has no preload code (see P2). WEB-1's "preload expectations" item is wrong.
- Fix: for each story add the exact file and assertion to the "Existing tests to update" list. Run `bun test` mentally per story before commit.

**B4. WEB-8 lead lines and the "claims to re-check" list contradict the plan's own do-not-claim list.**
- Matrix Part 5 #5 bans "AMC contracts or warranty reminders" and "spare parts". WEB-8 itself says "reports per client, warranty reminders, auto follow-ups, AMC due reminders and spare parts are removed". Code: `grep -ril "amc|warranty|recurr"` in `be/` has no hit; no recurring job exists.
- Leads in the WEB-8 table that still make these claims:
  - it-amc: "Plan visits under your yearly service contracts (AMC)". There is no contract or AMC feature. Say "Create each service visit as a job and keep a signed report", and use "AMC" only as the audience name, explained once.
  - pest-control: "keep follow-ups on time". Current `pestControl.ts:53-56` says "Not yet. ... does not repeat on its own". No reminder or follow-up feature exists. Remove.
  - cleaning: "keep monthly reports". `cleaning.ts:41-42` sells "Monthly reports ... to share with the client". Provable: per-job PDF (F52) and attendance PDF (F30). No monthly per-client report. Reword to "collect photos and keep a PDF report of each job".
  - solar: "follow each day's steps". Jobs have steps, not days (`solar.ts:35` "Follow the days live" is old copy). Reword to "follow each step".
- WEB-8's re-check list names only `cctv.ts, applianceRepair.ts, itAmc.ts, pestControl.ts, waterPurifier.ts`. `cleaning.ts` and `solar.ts` (checked above) are also affected. Re-check all 20 content files (`acService.ts` "yearly service visits" is acceptable as a plain job, but confirm).
- Fix: rewrite these four leads now, and make "all 20 files re-checked against matrix Part 5" an explicit AC with a list in the story.

## Patches (fix in the plan, small)

**P1. WEB-1 AC7 cannot pass as written.** AC7: "no file in `src/app` is over 300 lines". `routes.tsx` is 552 lines; the public block is only lines 55-92 and `/login` plus the whole `/admin` tree is lines 93-548 (`routes.tsx`). Moving the public block leaves about 500 lines. Also `RouteError.tsx` is 352 lines and untouched by this epic. Fix: split the admin tree into `adminRoutes.tsx` too, and scope AC7 to files the epic touches. Also say that the 20 `content/*.ts` files import `*_PAGE` from `app/pageMeta`; moving them to `pageMetaUseCases.ts` means updating those imports and keeping `PUBLIC_PAGES` order (registry.test checks order).

**P2. Font preload mechanism does not exist.** `page-head.ts` has no preload code. `index.html:41` preloads Inter; Vite rewrites it to a hashed URL in `dist/index.html`. Home is that template, and the noindex shells (console, login, 404) are built from the same template (`prerender.ts:97-117`). So Home needs Poppins-700 and shells need Inter, from one template, with hashed names. Plan says only "change page-head.ts (or prerender.ts)". Fix: specify it. For example, remove the Inter preload from `index.html`, add a Poppins-700 preload, and in `prerender.ts` swap the one `<link rel=preload>` for the shells (find the hashed Inter file from the Vite manifest). Add a build check that each public page has exactly one font preload. Also state how the five woff2 files are produced (source, subset command, OFL licence file in repo). Check that the latin subset has no glyph the copy needs (rupee sign U+20B9, arrows); the copy should avoid them.

**P3. WEB-4 breaks "every link resolves" (C8).** WEB-4 group 5 "card links to /payroll" is unconditional, but WEB-6 comes after WEB-4. WEB-3 and WEB-5 correctly say "no link until WEB-6". Also WEB-6's SEO line promises "Internal links from Home, Features, Attendance", but WEB-6's Files list names none of those files. Fix: make the WEB-4 card link conditional like WEB-3/5, add the three page files to WEB-6 Files, or simply build WEB-6 right after WEB-2 and 16 (stand-in art is allowed). WEB-6 AC5 "page count is 34" is wrong: after `/payroll` the site has 33 URLs (home + 32); 34 comes after the hub in WEB-8a.

**P4. 7 use-case pages are orphaned for days.** Footer (WEB-2) keeps 8 pages; Home chips (WEB-3) name 8; hub is built last (WEB-8a). Not linked from either: appliance-repair, cctv-installation, collection-agent-tracking, technician/employee-tracking, facility-management, it-amc, salon-at-home. Only sibling links reach them. Today the footer lists all. Fix: build WEB-8a (hub) straight after WEB-2, or keep the full footer list until 8a. Until 8a the "All use cases" link goes to `/features`, which is a wrong label.

**P5. Redirect timing.** WEB-8c renames the page and WEB-13 item 6 also "adds" the Worker 301. If 8c ships first, the old URL returns the 404 shell until WEB-13. Fix: the 301, its `worker.test.ts` case, `llms.txt`, speculation rule and sitemap must be in the SAME commit as the rename (WEB-8c). WEB-13 only verifies. Also say: keep the query string, answer GET and HEAD, and note `standards.md:314` is edited in that commit. Also add a post-deploy live `curl -I` of old URL with and without trailing slash, and a rollback note (`wrangler rollback`) to WEB-15.

**P6. Home fold and eager-art budget do not add up.**
- WEB-3 AC1: at 360x640 the H1, lead, Start free AND the top of the real screen must be visible. Phone stack is: header 56, eyebrow, H1 (36 px, 3 lines about 130), lead (41 words, about 5 lines), Start free 48, Book a demo 48, reassurance line, store badges, then the screen. That is about 600 px before the screen starts, and the sticky bar (visible from first paint where scroll timelines are unsupported) adds 56. Fix: relax AC1 to "H1, lead and Start free", or move badges and the second button below the screen on phones.
- WEB-3 says "Heroes S1 and S2 eager". S2 sits in section 3 (below the fold) and WEB-12 says S1 is inline. Make S2 lazy.
- Budget: "eager art at most 60 KB gzipped" (WEB-12) vs the Home hero real screen "under 150 KB" WebP (WEB-16). The LCP image is not "art" and does not gzip. Define a separate LCP image budget (for example 100 KB on phone) and say which one WEB-14 measures.

**P7. WEB-9 drops the privacy notice at the point of collection.** `router.book-demo.test.tsx:37-50` pins "We use these details only to contact you about Fenzit." plus a privacy-policy link under the submit button. This came from a past finding. WEB-9's exact copy omits it. Keep it on Book a demo, the Home call-back form and the Partners form. Also the success text in the test is "Thanks. We will be in touch."; WEB-9 changes it, so update the test (already listed).

**P8. Partners form is indistinguishable from a demo request.** WEB-11 reuses kind `demo`, with a "Book a demo" button. The sales queue cannot tell a partner from a customer. Fix without a BE change: button "Send request", and prefill a visible first line in the note such as "Partner enquiry:" (or ask the visitor to pick installer, service company or reseller in the note). Ask-owner below also asks if a BE `partner` kind is wanted later.

**P9. WEB-6 "You check the numbers and approve the month" is not always true.** `payroll-run.controller.ts:106-107` and `sprint-status.yaml:711`: "An owner's own run is approved as it completes". So an owner who generates the run does not press an approve step. Lock is still owner-only and permanent (verified `payroll-lock.service.ts:113`). Fix: step 3 "You check the numbers", step 4 "You lock the month", and FAQ "Who approves the month? You do" becomes "Who locks the month? You do." Confirm in `RunsApprovalCard.tsx` what the owner sees.

**P10. WEB-11 privacy edit 3 does not name the paragraph.** The overclaiming sentence is in `legalCopy.ts` "keep-title" section: "When an account is closed, we delete the team's data. Some records may be kept for longer where the law requires it." The matrix says deletion is a request reviewed by hand and records the company needs may stay (`account-deletion.service.ts:14-24`). Name this sentence for the lawyer gate. Also the "Where your data is kept" section keeps only the Cloudflare sentence after the Singapore line goes; confirm the owner is fine with the heading, and have the lawyer see it (A5).

**P11. FAQPage JSON-LD component will fail `check:styles`.** `check-css-modules.ts` roots are `components`, `features`, `pages`; every `.tsx` there needs a paired `.module.css` and the `import styles` line. A script-only component cannot satisfy this cleanly. Make a `.ts` helper `faqJsonLd(items): string` and render `<script type="application/ld+json">` inside a page component that already has styles. Escape `<` as `<` in the JSON. Same rule applies to every new page file (`PayrollPage`, `UseCasesHubPage`, `PartnersPage`, `DataSafetyPage`): each needs its module.css.

**P12. Font policy conflicts with a synced brand doc.** `src/theme/DESIGN_SYSTEM.md:104`: "A single typeface, Inter. No serif, no second family." The file is copied from `fenzit-app` and hash-checked by `check:design-system`, so it cannot be edited here. D3 is an owner decision, but WEB-1 item 10 only adds "a note on the font scope". Record in `standards.md` that D3 is a named exception for public pages (owner, date), and tell the `fenzit-app` design-system owner. Also `design-spec.md:14` still says "4 font files".

**P13. New tests scheduled inside stories.** Meta rule: no new tests before the owner confirms. WEB-13 item 7(a) adds a new llms.txt vs `PUBLIC_PAGES` test, and epic criterion 8 calls it "new test in WEB-13". WEB-7 rewrites `publicTrialCopy.test.ts` into new assertions (`String(TRIAL_DAYS)` in static files). Fix: name them as intended tests only (like the other stories), or get an explicit owner OK that these two are "guard repair". When written, test (a) must ignore external hosts (Play, App Store) and `/sitemap.xml`, which are in `llms.txt`.

**P14. Title suffix rule is not followed by the stories.** WEB-13 item 1: one suffix "| Fenzit". Story titles: WEB-4 "Fenzit features: ...", WEB-6 "Salary, PF and ESI for small businesses" (no suffix), WEB-7 "... | Fenzit pricing", existing titles use "— Fenzit". Pick one rule or drop the rule. All proposed titles are 60 or fewer (checked with a script: 18 to 54). The WEB-13 check (b) covers only `PUBLIC_PAGES`; add the Home description in `index.html` (not in `PUBLIC_PAGES`).

**P15. WEB-4 AC1 vs group lists.** "Every FEAT row marked yes appears once" but F84 (rupees, FEAT, yes) is in no group, and F07, F38, F49, F77 placement is unclear. Add F84 to group 1 or 6. `featureGroups.ts` holding about 50 cards with text will pass 300 lines; split per group (one file per group, plus a small list file).

**P16. WEB-12 details.**
- Inline S1 (`HeroDrawOn.tsx`) is a React component, so it may not carry raw hex. Use `var(--color-*)` through its module.css (external SVG files keep hex; the script checks them).
- `scripts/check-illustrations.ts` is said to run in `bun run build`, but `package.json` is not in Files. Add it.
- Old name `problem-chits.svg`, and "chits" in `design-spec.md:102,105,180`: A5 says "paper note everywhere". Rename to `problem-notes.svg` and fix the three lines.

**P17. Dead files and stale items.**
- WEB-3 delete list omits `ClientMarks.*` (used only by Clients), `Hero.*`, `GetApp.*` and `Trust.module.css`.
- `config/trial.ts` is "(new)" in WEB-3 but WEB-7 is built first; say "exists from WEB-7".
- WEB-2 AC4 "no Startup India image remains" fails: `src/assets/brand/dpiit-startupindia.png` is unused but still in the repo (grep shows no import). Delete it with the LOCAL-TEST file.
- `recognition.ts:11-13` comment says `verifyUrl` "stays null until confirmed", but it is set. Fix the comment when opening the link.

**P18. Entry JS size is unmanaged.** All public pages are statically imported in `routes.tsx` (only `/login` and `/admin` are lazy). This epic adds a new page, 20 rewritten content files, a 78-entry art registry, `featureGroups.ts`, and 78 lucide stand-ins into the one entry bundle every visitor, including Home, downloads. Lighthouse 90 is the only guard. Add a measured entry-JS gzip number at WEB-1 (before) and WEB-14 (after), and decide on lazy routes for non-home pages if it grows more than a set limit. `assetsInlineLimit: 0` (vite.config.ts) is good: SVGs stay files.

**P19. WEB-2 AC5 and the sticky bar.** Wording "visible from the start" without scroll timelines puts a 56 px bar over the Home fold and duplicates Start free. Accept as a fallback (see Accept), but test it in Firefox and add the same to WEB-14 check 7.

**P20. Small items.** `gap-analysis.md` says preload at `index.html:80` (it is line 41). WEB-3 "Files": `index.html` edit must keep the JSON-LD `operatingSystem` "Web, Android, iOS" (pinned by `pageMeta.test.ts`). WEB-15 text scan must scan visible text only: `DeleteAccountPage.tsx:43` has `id="technician-rule"` and the speculation rule list has the old path until WEB-8c. `OfflineBanner` and `RouteError` render outside `PublicLayout` and keep Inter (accept, but note it).

## Ask-owner (needs a human decision)

**A-1. Release plan: every push to `main` deploys to production.** `.github/workflows/deploy.yml` deploys on push to `main`; `workers.dev` is disabled (standards item 9), so there is no preview. The epic has about 20 commits (16 stories plus art waves), each "ships alone". D2 also allows going live with lucide stand-in tiles in 58 art slots. Ask: hold all pushes until WEB-14 is done and review everything locally (one release), or push per story? If per story, which stories are the push points (suggest after WEB-2+3+4+5+6+7 as one release so the header, home and nav change together)? Who runs the post-deploy checks (`curl -I` of the 301, sitemap, IndexNow)?

**A-2. A4 gate covers only the two boxes, not the claim.** WEB-6 says: if the CA is slow, ship without the PF and ESI boxes. But "Month-end salary, PF and ESI" (H1), Home section 6, Features group 5, the page meta and `llms.txt` all still say Fenzit works out PF and ESI. The CA check is mainly about whether the code rates (`statutory.ts:29-40`, `esi-statutory.ts:33-40`) are right. Decide: do those claims also wait for the CA, or does the owner accept them on the strength of the code? I could not verify the rates against the law.

**A-3. "We contact you before the trial ends to tell you your price" (WEB-7 step 4).** Proof is Terms (`legalCopy.ts:129`, "we will tell you") and the app reminder `TrialRenewalReminder.tsx` that asks the owner to call support. No process or owner exists for Fenzit to contact them. Confirm someone will actually do it, or reword to "You will see a reminder in the app. We will tell you your price before we charge."

**A-4. Partner enquiries.** Is a `partner` contact kind wanted later (BE change, deploys first), or is the note-prefix workaround in P8 enough?

**A-5. Internal names.** Meta CLAUDE.md says renames of internal identifiers are a separate change. WEB-8 renames the URL, the `pageMeta` key and probably `technicianTracking.ts`, `TechnicianTrackingArt`. Confirm: URL and page key only, or all web-side names?

## Accept with reason

- Sticky bar fallback "always visible on phones" when scroll timelines are unsupported: this follows the project browser policy (non-Widely features keep the guide fallback). Content is not hidden.
- Popover menu with `hidePopover()` in `onClick`: no `useEffect` needed. `@types/react` has `popover`, `popoverTarget` (`index.d.ts:2940-2942`) and there is a precedent in `InfoTip.tsx:62`.
- Same two real screens on all 20 use-case pages: duplicate imagery but cheap, and proof is real.
- "Flagged" for fake-location check-ins: the server actually rejects them (`check-in-out.service.ts:226`), so "flagged" understates. Safe.
- Header "Start free" and Payroll hero "Book a demo" both filled: different places on screen.
- Poppins 600 and 700 as two files (one could be dropped): D3 is closed and size is small.
- `/payroll` indexable from first deploy: owner confirmed deployment (O4).

## What I verified (evidence)

About 30 claims, all against code unless noted. Holds: 180-day trial (`auth.service.ts:~707`, `TrialWelcomeDialog.tsx:106`); 4-digit code (`OTP_LENGTH = 4`, app `auth/constants.ts:11`); four leave types (`leave-catalog.seed.ts`); office distance 50 to 1000 (`create-office.dto.ts:26-27`); import 500 rows, 5 MB, undo and xlsx exist (`employee-import.columns.ts:10-11`, web `employeeImport/`); 26 / 30 / calendar day-count (`payroll-settings.dto.ts`); extras repeat 2 to 12 months (`payroll-offcycle.controller.ts`); lock cannot be undone (`payroll-lock.service.ts:113`); fake-location rejection and 3rd-attempt alert (`check-in-out.service.ts:226`, `.rejections.ts:69,123`); seven employee switches with `create_jobs` default off (`appModules.ts`); contact kinds `call_back` and `demo` only (`create-contact-request.dto.ts`; note max 500); photo links expire in 15 minutes (`attachments.service.ts:29`); team-lead leave routing (sprint 24-3, 24-5, 24-6); enrolment roster still exists after 28-20 (app `RosterScreen.tsx`), so F29 holds; ESI employee and employer rates exist in code (not published); push defaults to noop and is owner-confirmed; DPIIT data (`recognition.ts`); "Singapore" appears only in `legalCopy.ts:65` and `LegalPage.tsx:219` (whole web repo grep, excluding node_modules and dist).
Repo contract: CSP allows self fonts and `img-src 'self' data:`; all 30 modern-web-guidance guide IDs named in stories exist; the 78-SVG inventory matches the wave totals (12 + 17 + 8 + 7 + 14 + 20 = 78), every ID used in a story is in the inventory and every inventory ID is used by some story; token names and brand hex values exist in `tokens.css`; `PUBLIC_PAGES` has 31 entries, `llms.txt` lists the same 31, speculation rules list the same 31 (home is the template); title lengths in the stories are within 60 and existing descriptions are 98 to 160; routes are static (not lazy) for all public pages; `assetsInlineLimit: 0`.

## What I could not verify

Lighthouse and LCP numbers; real woff2 sizes; whether the DPIIT verify link opens today; PF and ESI rates against the law (A-2); the iPhone push path; whether `+91 92792 30451` is on WhatsApp (owner word only); the live App Store status; rendered fold height at 360x640 (my P6 numbers are estimates, not a browser measurement); I did not run `bun run build` or `bun run test`. React popover docs through Context7 were inconclusive, so I used the installed `@types/react` and the repo precedent instead.
