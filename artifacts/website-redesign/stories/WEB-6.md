# WEB-6 Salary, PF and ESI page (new `/payroll`, live)

Index: `../epic-website-revamp.md`. Roles: John (words), Sally, Amelia. Depends on: WEB-1, WEB-2, WEB-16 (stand-in art allowed). Art: S7 (hero, wave 12b-1), S8, S9, PY1 to PY9 (12b-1). Stand-ins until the wave lands.
Deploy safety: adds a page. This story also adds the "Salary" entry to the header nav, footer and menu lists (they were left out in WEB-2 on purpose).
Build order (review 2 P3): built right after WEB-7 and before WEB-3, 4, 5, so those pages link `/payroll` plainly. The page itself does not link back to them in this story; they add their own links.
Gate before the WEB-6 commit (A4, updated by owner decision A-2): the CA checks the plain-words PF and ESI boxes AND Fenzit's own rates in code (`payroll/statutory.ts:29-40`, `payroll/esi-statutory.ts:33-40`) against the law. This is a human wait. If the CA is slow, the page is committed without the two boxes (one component, added last). The headline claim "Fenzit works out salary, PF and ESI" on all pages does NOT wait for the CA (owner, 2026-12-15). Owner confirmed on 2026-12-15 (recorded here): Epic 28 payroll and ESI are deployed.

## Value
The owner and their accountant see how month-end salary, PF and ESI become simple.

## Exact copy
1. **Hero.** H1 "Month-end salary, PF and ESI, without the stress." Lead "Fenzit already knows who came and who was on leave. At month end it works out each person's salary from that. You check the numbers and lock the month." Buttons: Book a demo (primary on this page), Start free. Art S7.
2. **How a month goes** (6 steps, PY1 to PY6):
   1 "Attendance and leave are already on record." (F58)
   2 "Fenzit works out each person's salary from attendance, leave, holidays and weekly offs." (F58)
   3 "You check the numbers." (F59; review 2 P9: an owner's own run is approved as it completes, `payroll-run.controller.ts:106`, so there is no separate approve step to promise. Confirm what the owner sees in `RunsApprovalCard.tsx`.)
   4 "You lock the month. A locked month cannot be changed." (F59)
   5 "Download the salary file in Excel and the monthly ESI contribution sheet." (F65, F69)
   6 "Employees open and download their payslip in the app." (F67)
   Also: "If someone cannot be included yet, Fenzit tells you why." (F60)
3. **PF in plain words** (box, S8). Title "PF in plain words". Text "Provident fund, or PF, is money set aside each month for an employee's retirement. Fenzit works out the employee's PF share for you from the salary parts you set." (F63; no rates, no ceiling, no employer or EPS wording)
4. **ESI in plain words** (box). Title "ESI in plain words". Text "Employees' State Insurance, or ESI, is a government scheme that gives medical and cash help to employees with lower salaries. Fenzit works out each person's ESI share and the employer's share, and gives you the monthly ESI contribution sheet to download." (F64, F65; no rates; no portal wording)
5. **Set salary your way.** H2 "Set salary your way". Lines: "Set each person's salary parts once and see the payslip before you save." (F56) / "Raise a salary from a date. The old salary stays on record." (F57) / "Choose how a day's pay is counted: 26 days, 30 days or calendar days." (F72) / "Keep each employee's PF and ESI numbers and bank details together." (F73)
6. **Extra payments and your own deductions** (PY7). "Add a bonus, an arrear or a correction. Add a recovery. Repeat an extra payment for up to 12 months." / "Add your own deductions as a flat amount or a percent." (F61, F62)
7. **Every change is recorded** (PY8). "Salary changes are recorded, so you can see who did what." (F70)
8. **Employees read payslips in their app** (PY9, real payslip screen). "Employees see their month, earnings, deductions and leave balance, and download the PDF in the app." / "You see each payslip's breakup on the web." (F67, F68)
9. **You choose what employees see** (S9). "Turn payslips on or off for everyone or for one person." (F09)
10. **FAQ (4).** "Does Fenzit pay salaries?" "Fenzit works out salary and gives you the files. You pay your team the way you do today." / "Who locks the month?" "You do. Nothing is locked until you lock it, and a locked month cannot be changed." / "Can employees see payslips?" "Yes, in the Fenzit app, once you lock the month." / "Where does the salary come from?" "From the salary parts you set and the attendance and leave already on record."
11. Closing band.
Banned on this page: TDS, Professional Tax, Form 16, bank file, email payslip, ECR, any rate or ceiling, "any financial year", "ESIC portal", "full EPF compliance", "payslip PDF on the web".

## Files touched
`src/pages/PayrollPage.tsx` (new), `src/features/payroll-page/*` (steps, `PfEsiBoxes.tsx` separate), `src/app/publicRoutes.tsx`, `src/app/pageMeta.ts`, `index.html` (speculation `href_matches`), `public/llms.txt`, header, menu and footer link lists (add "Salary"), new `PayrollPage.module.css` (every new page file needs a paired module.css for `check:styles`, P11).

## SEO, llms.txt, speculation
`PUBLIC_PAGES` entry: path `/payroll`, title "Salary, PF and ESI for small businesses | Fenzit" (60 or fewer; "| Fenzit" suffix rule, P14), description 25 to 160 characters stating that Fenzit works out salary from attendance and leave with PF and ESI. Speculation rule entry, llms.txt Product line with matching description, sitemap rebuilds. Indexable from the first deploy. Internal links from Home, Features and Attendance are added by WEB-3, 4, 5 (built after this story), and the header, menu and footer link from here.

## Existing tests to update inside this story
`pageMeta.test.ts` (page count and the new entry), `router.test.tsx` if it enumerates routes, any footer or header test that lists nav links, and `src/features/use-case/registry.test.ts:12-25`: it hard-codes `NON_USE_CASE_PATHS`, so add `/payroll` (and `/use-cases` in WEB-8a) or the test counts them as use-case pages (review 2 B3 item 3).

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`css-layout`, `card`, `scroll-entry-exit-effects`, `accordion`, `respect-os-text-scale`.

## Acceptance
1. Given the page text, then it contains none of the banned items above and no digit-based rate.
2. Given the CA sign-off date and the code-rate check result, then both are written in the plan file before the commit (or the boxes are left out of the commit).
3. Given the six steps at 360 and 390, then they stack vertically; at 768 two columns; at 1024 a 3 by 2 grid; no sideways scroll.
4. Given the nav, then "Salary" appears in header, menu and footer and goes to `/payroll`.
5. Given `bun run build`, then pageMeta, speculation list and sitemap include `/payroll`, and the page count is 33 (home plus 32 pages; it becomes 34 only after the hub in WEB-8a, which is built before this story, so check the count in order: 33 at WEB-8a, 34 here).
6. Given the payslip lines, then they say PDF in the app, breakup on the web.

## Intended new test
`/payroll` is in the generated sitemap and its text contains no banned payroll term.
