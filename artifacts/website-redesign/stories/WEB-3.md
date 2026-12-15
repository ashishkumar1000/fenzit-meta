# WEB-3 Home

Index: `../epic-website-revamp.md`. Roles: John (copy), Sally (layout), Amelia. Depends on: WEB-1, WEB-2, WEB-16 (real screens), WEB-6 (so the `/payroll` link is plain) and WEB-7 (`config/trial.ts`). Art waves: needs 12a (S1, S2, S3, S5, S6, P1 to P3, St1 to St3) and shows stand-ins for S4, S7, S9, S10, S19, S20, E1, C1 until their waves land.
Deploy safety: replaces the Home page in one commit; the old Home components are deleted in the same commit.

## Value
An owner understands in one read what Fenzit does and starts free.

## Exact copy (positive only; each sentence maps to a matrix F-ID)
1. **Hero.** Eyebrow "Attendance, jobs and salary". H1 "Know who came to work. Get salary right." Lead "Fenzit is a phone app for small businesses with field teams. Your team checks in at the office, finishes jobs with photo proof and applies for leave. At month end, Fenzit works out salary from attendance and leave." Buttons "Start free", "Book a demo". Line "No card needed. Works on the phones your team already has." Badges with the words "Android and iPhone". Image: real owner "today" screen (WEB-16) in a phone frame, S1 around it (F12, F18, F58, F81, F82, F91).
2. **Problem strip.** H2 "Does this sound like your month?" P1 "The paper register stays at the shop. Your team is out at the site." P2 "Leave comes as paper notes, calls and messages. Some get lost." P3 "At month end you try to remember who came on which day."
3. **Verification.** H2 "Can you trust a check-in?" Lead "Your employee taps Check in. Fenzit checks the phone's location against your office. If the phone is too far away, the check-in is not accepted and the employee sees how far away they are." Four lines: "You set how close an employee must be, from 50 to 1,000 metres." / "Check-ins made with a fake-location app are flagged for you." / "If a day needs fixing, you can correct it. Fenzit keeps a record of the change." / "Location is taken only when your employee checks in or finishes a job step that needs it. Never in the background." Sample check-in widget with S21 (labelled "Sample"). Art S2 (F12, F13, F16, F17, F23).
4. **Jobs.** H2 "Run every job with proof". Lead "Create a job and pick the customer, the skill and the employee. Your employee follows the steps, adds photos and takes the customer's signature on the phone. You see each step as it happens." Art S3, S4 (F40, F42-F44, F48).
5. **Leave.** H2 "Leave without paper notes". Lead "Your employee applies from the phone. You approve or decline with one tap, and you can give a reason. Four leave types are ready, and employees see how many days they have left." Art S5 (F32-F34, F37).
6. **Salary.** H2 "From attendance to salary". Lead "Attendance and leave are already on record. At month end, Fenzit works out each person's salary from them, including PF and ESI. You check, approve and lock the month. Then you download the Excel file and the ESI file." Link "See how salary works" (to `/payroll`; WEB-6 is already built). Art S6, S7 (F58, F59, F63, F64, F65, F69).
7. **Control and team.** H2 "You choose what your team sees". Lead "Turn leave, payslips, the month view or job creation on or off, for everyone or for one person." Second line "Add up to 500 employees from one Excel file. Check the list before you confirm. Undo it if you change your mind." Art S9, S20 (F03, F09).
8. **Trades strip.** H2 "Built for many kinds of work". Lead "AC service, plumbing, cleaning, pest control, solar, delivery and many more." Eight chips link to use-case pages: AC service, Plumber, Electrician, Cleaning, Pest control, Solar, Delivery, Water purifier. Art S19 (F05).
9. **Trust.** H2 "Your data and your team's privacy". Lines come from `src/features/trust/trustCopy.ts`, **created in this story** with the ten approved trust lines (review 2 B2); WEB-4 and WEB-11 only reuse it: "Sign in with your phone number and a 4-digit code sent by SMS." / "Each company sees only its own data." / "Location is taken only at check-in and at job steps that need it. Never in the background." / "Recognised as a startup by DPIIT. Certificate DIPP290906." with link "Check it on the Startup India website" and link "How we handle your data". Art S10 (F01, F17, F86, F89).
10. **Three steps.** H2 "Start in three steps". St1 "Install the app on Android or iPhone." St2 "Sign in with your phone number and a 4-digit code." St3 "Add your team and set your office location." (F01, F02, F06, F81)
11. **FAQ (6).**
    - "Who is Fenzit for?" "Small businesses with teams that work at an office or out at customers' sites, such as repair, cleaning, installation and service teams."
    - "Do my employees need the app?" "Yes. They install it from Google Play or the App Store and sign in with the phone number you added."
    - "Can I use only attendance and leave?" "Yes. Use attendance and leave on their own, or together with jobs and salary."
    - "What does it cost to start?" "Start free for 180 days with your whole team. No card needed. We tell you your price before the trial ends."
    - "What location does Fenzit use?" "The phone's location at check-in and at job steps that need it. Never in the background."
    - "How do I get help?" "Call, chat on WhatsApp or write to us. The details are at the bottom of every page."
    Art E1.
12. **Closing band.** H2 "See Fenzit with your own team." Line "Start free, or ask us to show you." Buttons and contact row from the shared band, plus the existing call-back form (kind `call_back`). Art C1.

"180" comes from `src/config/trial.ts` (`TRIAL_DAYS`).

## Illustrations (design-spec section 13)
S1, S2, S3, S4, S5, S6, S7, S9, S10, S19, S20, S21, P1, P2, P3, St1, St2, St3, E1, C1. Only hero S1 is eager (it is inline); S2 sits in section 3, below the fold, so it is lazy; all other art lazy. Art budget: at most 60 KB gzipped eager. The LCP image (real owner screen, WEB-16) has its own budget: at most 100 KB on phone. WEB-14 measures both (review 2 P6).

## Files touched
`src/pages/HomePage.tsx`, new section components under `src/features/landing/components/home/`, delete `Clients*`, `Audience*`, `FeatureArt*`, `Features*`, `HowItWorks*`, `HeroPreview*`, `HeroJobsPanel*`, `HeroAttendancePanel*`, `HeroPanel*`, `Trust.tsx` (replaced), `Faq.tsx` (replaced); keep `CallBack.tsx`, `ContactForms.tsx`; `src/features/trust/trustCopy.ts` (new, review 2 B2); `src/config/trial.ts` (exists from WEB-7); also delete `ClientMarks.*` (used only by Clients), `Hero.*`, `GetApp.*` and `Trust.module.css` (P17); `index.html` (one product description and one title for Home; keep the JSON-LD `operatingSystem` "Web, Android, iOS" that `pageMeta.test.ts` pins).

## Loader, SEO, llms.txt, speculation
Home head lives in `index.html`: use one description everywhere (title, description, OG, Twitter, JSON-LD). India wording is allowed (A1 reversed); `og:locale` becomes `en_IN` and `theme-color` becomes `#1A56DB` (also `site.webmanifest`); the guard test is updated in WEB-13. The existing home route action for `call_back` stays. No new route; speculation list unchanged. `llms.txt` summary is rewritten in WEB-13.

## Existing tests to update inside this story
Delete: `Clients.test.tsx`, `Audience.test.tsx`, `HeroPreview.test.tsx`. Update: `publicTrialCopy.test.ts` (Hero, Faq paths now point to new files; see WEB-7), `router.test.tsx`, `router.call-back.test.tsx`, `GetApp.test.tsx` (delete if `GetApp` goes), `pageMeta.test.ts` only if the Home head assertions change. Also `src/entry-server.test.tsx` (review 2 B3 item 5): lines 6-11 pin `id="hero-title"` and the old H1 "Run your jobs, attendance and leave"; lines 49-55 pin "iPhone from the App Store" in the FAQ on `/` and `/attendance`. Update to the new H1 and to the Home FAQ answer "Do my employees need the app?" (names Google Play and the App Store). If Home uses India wording, update the no-India guards in `registry.test.ts:75-88` and `pageMeta.test.ts` (region markers, region-neutral JSON-LD) in THIS story, not later (B3 item 4).

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`accordion`, `scroll-entry-exit-effects`, `motion`, `optimize-image-priority`, `deliver-optimized-decorative-images`, `form-factor-adaptation`, `content-first-noise-reduction`, `forms`, `accessible-error-announcement`.

## Acceptance
1. Given 360 by 640, then the H1, lead and Start free are visible without scrolling (the second button and badges may sit below the real screen on phones; the stack is about 600 px before the screen, review 2 P6); the hero image is `<img>` with width, height and `fetchpriority="high"`, not lazy.
2. Given 360, 390, 768 and 1280, then no content is wider than the viewport, tap targets are at least 44 px, the sticky bar appears after the hero on phones.
3. Given the page text, then every capability sentence maps to the F-IDs above, there is no client strip, no marquee, no dot pattern, no invented names or coordinates, and no do-not-claim item.
4. Given the call-back form, then validation, success and error states still work.
5. Given the sample check-in, then the word "Sample" is visible and the control is operable by keyboard.
6. Given `TRIAL_DAYS`, then "180" in this page comes from it.

## Intended new test
Home renders each section heading above and none of the banned words.
