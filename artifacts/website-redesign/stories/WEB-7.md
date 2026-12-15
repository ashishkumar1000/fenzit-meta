# WEB-7 Pricing page (trial only, no mock content)

Index: `../epic-website-revamp.md`. Roles: John, Sally, Amelia. Depends on: WEB-1, WEB-2. Art: S17 (hero, 12c-1), St1, St2, PR3, PR4 (12a and 12c-2). Stand-ins until the waves land.
Deploy safety: replaces the whole page and deletes the mock code in one commit; the nav link `/pricing` exists throughout.

## Value
The owner knows what the free trial gives and how the price is told. No invented numbers.

## Exact copy
1. **Hero.** H1 "Start free for 180 days." (value from `TRIAL_DAYS`). Three tick lines: "Your whole team can use it." / "Every feature is included." / "No card needed." Button Start free; line "We tell you your price before the trial ends." Art S17.
2. **What you get in the trial** (six rows with lucide icons, no art): Attendance with office-distance check-in (F12) / Leave requests and approvals (F32) / Jobs with photos and signatures (F40) / Salary, PF and ESI (F58) / PDF, Excel and CSV downloads (F75) / Phone and email support (F90).
3. **How it works** (4 steps, St1, St2, PR3, PR4): "Install the app on Android or iPhone." / "Sign in with your phone number and a 4-digit code." / "Add your team and use everything." / "You will see a reminder in the app. We will tell you your price before we charge." (F83; review 2 A-3, decided by John: the Terms line `legalCopy.ts:129` and the app reminder `TrialRenewalReminder.tsx` prove this; no process exists yet for Fenzit to call each customer, so the page does not promise a call.)
4. **FAQ (4).** "What happens in the free trial?" "Your whole team can use every feature for 180 days." / "Do I need a card?" "No." / "How will I know the price?" "We tell you before the trial ends. You can also ask us any time by call, WhatsApp or email." / "Can I keep my records?" "Yes. Download your records as PDF, Excel or CSV."
5. Closing band.
No plan card, no calculator, no slider, no rupee or dollar figure, no "most popular", no "day 165", no "yearly plan", no "contact sales" mailto.

## Files touched
`src/pages/PricingPage.tsx`, `src/features/pricing/*`: delete `pricingContent.ts`, `pricingContent.test.ts`, `savings.ts`, `savings.test.ts`, `PerkIcons.*`, `PlanCards*`, `SavingsCalculator*`, `TrialOverview*`, `TrialSteps*`, `AfterTrial*`, `PricingHero*`, `PricingSectionHead*`, `PricingFaq*` and replace with new small components; `src/config/trial.ts` (created HERE, WEB-7 is built before WEB-3; export `TRIAL_DAYS = 180`), new module.css for every new component (P11); `pageMeta.ts`, `llms.txt`.

## SEO
Title "Start free for 180 days | Fenzit" (60 or fewer; one "| Fenzit" suffix rule for all pages, P14). Description 25 to 160 characters from the trial promise. FAQPage JSON-LD only if text matches.
The static files that also hold the number (`index.html`, `public/llms.txt`, `legalCopy.ts` Terms line 128, `pageMeta.ts`) cannot import the constant; the guard test checks they contain `String(TRIAL_DAYS)`.

## Existing tests to update inside this story
`src/app/publicTrialCopy.test.ts` (lines 8 to 62 read about 14 files by path and require the literal "180" in page files): repair it so it passes (remove paths to deleted files, keep the "180" check where the file still holds the number); the full rewrite to `String(TRIAL_DAYS)` assertions is the intended test named below, written after owner confirmation. Delete `pricingContent.test.ts`, `savings.test.ts`, `PlanCards.test.tsx`, `SavingsCalculator.test.tsx`, `PricingFaq.test.tsx` and add replacements only if the owner asks later.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`accordion`, `css-layout`, `typography`, `respect-os-text-scale`.

## Acceptance
1. Given the page, then there is no `$`, no rupee price, no plan name, no calculator, no "Most popular".
2. Given the repo, then the mock pricing and savings code and styles are deleted, not left dead.
3. Given "180", then every TS use reads `TRIAL_DAYS` and the guard test passes for static files.
4. Given 360, 390, 768, 1280, then no overflow; FAQ summaries 48 px or higher.
5. Given the CTA, then Start free goes to `/app/download` and the closing band has call, WhatsApp and email.

## Intended new test (named only; written after the owner confirms, review 2 P13)
The guard test above (rewritten, `String(TRIAL_DAYS)` in static files) plus "page text has no currency symbol". `publicTrialCopy.test.ts` keeps failing against deleted files until it is rewritten, so inside this story only repair it minimally (remove deleted paths) so `bun run test` stays green; the new assertions wait for the owner's OK.
