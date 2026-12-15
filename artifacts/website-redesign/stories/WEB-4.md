# WEB-4 Features page

Index: `../epic-website-revamp.md`. Roles: John, Sally, Amelia. Depends on: WEB-1, WEB-2, WEB-16, WEB-6 (so the `/payroll` card link is plain, review 2 P3). Art: S15 (hero, wave 12a), G1 to G8 (wave 12b-2), S3, S4, S9. Stand-ins until their waves land.
Deploy safety: replaces `/features` in one commit.

## Value
One honest, complete list of what Fenzit does, grouped by what the owner wants to do.

## Exact copy
- H1 "Everything Fenzit does, in one place". Lead "Use attendance, jobs, leave and salary together, or start with the one you need." Jump chips (same-page anchors, allowed here): the 8 group names.
- Each group: H2 (8 words or fewer) then cards. Card text is the matrix one-liner for the listed F-ID, unchanged except for the edits in the matrix (timings removed, PF and ESI wording, repeat up to 12 months).
  1. "Set up your team" (F01, F02, F03, F04, F05, F06, F08, F09, F10): includes "Add up to 500 employees from one Excel file. Check the list before you confirm. Undo it if you change your mind." Art G1.
  (Placement of rows not named below, review 2 P15: F84, the rupee-amount row, goes in group 6; F07 and F38 go in group 3; F49 in group 4; F77 in group 2. John confirms each against the matrix before build.)
  2. "See your day" (F12 to F22, F76 to F79): "See today at a glance: who is in, who is late, who is on leave." Real screen. Art G2.
  3. "Time and leave" (F23 to F30, F32 to F39). Art G3.
  4. "Run jobs with proof" (F40 to F55). Real screen. Art G4, S3, S4.
  5. "Pay salary" (F56 to F73), card links to `/payroll`. Real screen. Art G5.
  6. "Records and downloads" (F30, F52, F74, F75, F84): "Download your records as PDF, Excel or CSV." Art G6.
  7. "For your employees" (F28, F32, F42 to F44, F46, F67): "Employees check in, follow job steps, apply for leave and open their payslips in the app." Art G7, S20.
  8. "Safe by design" (F17, F85 to F87): lines from the shared trust copy. Art G8.
- Closing band (shared).
- Roles card (F11): mention view-only access only if the web or app path is confirmed in the plan; otherwise leave it out.

## Illustrations
S15, G1 to G8, S3, S4, S9, S20. Total eager bytes under the page budget (60 KB gzipped); group spots are lazy.

## Files touched
`src/pages/FeaturesPage.tsx` (rewrite), new `src/features/features-page/` (one data file per group, for example `groupSetup.ts`, `groupDay.ts`, plus a small `featureGroups.ts` that lists them, so no file passes 300 lines; `FeatureGroup.tsx`, `JumpChips.tsx`; trust lines are imported from `src/features/trust/trustCopy.ts`, created in WEB-3), `src/app/pageMeta.ts` (title and description for `/features`), `public/llms.txt` (Features line).

## Loader, SEO, llms.txt, speculation
Meta: title "Fenzit features: attendance, jobs, leave and salary" (60 characters or fewer, description 25 to 160). Existing route and speculation entry stay. llms.txt Product list line updated to match the new description.

## Existing tests to update inside this story
`pageMeta.test.ts` only if it pins the old Features title; `router.test.tsx` if it checks Features text; `src/entry-server.test.tsx` lines 20-25 (Features page text "For owners" is pinned; change to the new H1 or group heading; review 2 B3 item 5).
Title rule (P14): use the same suffix style as the rest of the epic, "| Fenzit" (see WEB-13); the title above becomes "Features: attendance, jobs, leave and salary | Fenzit" (60 or fewer).

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`card`, `css-layout`, `responsive-design`, `scroll-entry-exit-effects`, `optimize-image-priority`, `icons`.

## Acceptance
1. Given the page, then every matrix row tagged FEAT and marked yes (including F84) appears once, checked by listing the F-IDs from the matrix against the group files; no "not available" list exists; no do-not-claim item appears.
2. Given each group H2, then it is 8 words or fewer and states a benefit.
3. Given 360 and 390, then groups are single-column cards; at 768 two columns; at 1024 a bento grid; at 1280 the same width with more air; no sideways scroll; the jump chips scroll within their own row without clipping focus.
4. Given keyboard use, then every card link is reachable with a visible focus ring.
5. Given the phone alerts card (F76), then the wording is "Get alerts on your phone when something needs you." (Android-safe, no iPhone push promise; see A3).
6. Given the payroll card, then it says only what F56 to F73 prove (no rates, TDS, bank file, web payslip PDF).

## Intended new test
Every feature card text exists in `featureGroups.ts` and none contains a banned word.
