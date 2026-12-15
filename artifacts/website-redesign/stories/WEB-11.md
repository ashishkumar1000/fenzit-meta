# WEB-11 Partners, Data safety and legal look

Index: `../epic-website-revamp.md`. Roles: John (words), Sally, Amelia. Depends on: WEB-1, WEB-2. Art: S10, S11, S18 (12c-1), PT1 to PT3, DS1, DS2 (12c-2). Stand-ins until then.
Deploy safety: legal text changes are minimal and listed; layout is the main change.
Gate before the WEB-11 commit (A5, decided): the owner or a lawyer reads the privacy policy, including the new payroll data line, before commit. The payroll data line is MANDATORY (payroll data such as PAN, bank account, UAN and ESI number is now stored).

## Value
Partners and careful owners get clear, honest pages. Legal pages match the new look.

## Exact copy
**Shared trust copy** `src/features/trust/trustCopy.ts` is the single source used by Home, Features, Data safety and the Security page. The file is CREATED in WEB-3 (review 2 B2); this story only reuses it on Data safety and Security and adds nothing new unless a line below is missing from it:
- "Sign in with your phone number and a 4-digit code sent by SMS."
- "Each company sees only its own data."
- "Fenzit checks which company each person belongs to before showing data."
- "Location is taken only when your employee checks in or finishes a job step that needs it. Never in the background."
- "Photos and signatures are kept in private storage and opened through links that expire."
- "The website and the app talk to our servers over a secure HTTPS connection."
- "You choose what each employee sees in the app."
- "Attendance corrections and salary changes are recorded, so you can see who changed what."
- "You can ask to delete your account from the app or from this website. Our team reviews your request. Records that your company needs may stay."
- "Recognised as a startup by DPIIT. Certificate DIPP290906." plus the verify link.

**Partners.** H1 "Work with Fenzit". Lead "Help the businesses you already work with run their teams better." H2 "Who we want to talk to": "Installers", "Service companies", "Software resellers" with one line each ("You set up equipment for customers who also run field teams." / "You run teams at customers' sites." / "You sell software to small businesses."). H2 "What a partner does": "Tell your customers about Fenzit." / "Help a team get set up on the app." Form: the existing demo contact form with its note field (the backend has only `call_back` and `demo` kinds; no backend change; A-4 decided by John). So the sales queue can tell a partner from a customer (review 2 P8): the button reads "Send request", and the note starts with a visible, editable first line "Partner enquiry:". The privacy notice and policy link sit under the button (P7). Or Call, WhatsApp, Email. No commission, programme or terms wording. Art S11, PT1 to PT3.

**Data safety.** H1 "How Fenzit handles your data". Lead "Plain facts about your team's data." Two lists: "What we do" (first six trust lines) and "What you control" (the last four). Primary button Book a demo. Art S10, DS1, DS2. No extra art.

**Security and trust page.** Replace the sentences listed in the matrix Part 4 with the shared lines. Keep the "Report a security problem" section as is.

**Privacy policy changes (only these):**
1. Remove "Our database and server are in Singapore." from the "Where your data is kept" paragraph (`src/pages/legalCopy.ts:65`). Keep the rest: "Photos and signatures are kept in Cloudflare storage and opened through links that expire."
2. Add the payroll data line under "What we collect": "If you use salary, we also keep each employee's salary details, PAN, bank account, UAN and ESI number, and their payslips." (owner or lawyer reads it)
3. Deletion wording: "Records that your company needs may stay." Named for the lawyer gate (review 2 P10): the sentence to replace is in the `keep-title` section of `legalCopy.ts`, "When an account is closed, we delete the team's data. Some records may be kept for longer where the law requires it." Deletion is a request our team reviews by hand and needed records may stay (`account-deletion.service.ts:14-24`). Also the "Where your data is kept" heading and text, which keeps only the Cloudflare sentence after the Singapore line goes, is shown to the owner or lawyer (A5).
**Terms change:** remove the bullet "Our database and server are in Singapore." from "How your data is protected" (`src/pages/LegalPage.tsx:219`). Update "Last updated" only because text changed.
**Delete account page:** look only; two-step form unchanged.

## Files touched
`src/pages/InfoPages.tsx` (split into `PartnersPage.tsx`, `DataSafetyPage.tsx`), `src/pages/LegalPage.tsx` (296 lines: move `TERMS_FACTS` and helpers into `src/pages/legalFacts.ts` so it stays under 300), `src/pages/legalCopy.ts`, `src/pages/DeleteAccountPage.tsx`, `src/features/trust/trustCopy.ts` (exists from WEB-3, reuse only), `pageMeta.ts`, `llms.txt` (company lines), new `PartnersPage.module.css` and `DataSafetyPage.module.css` (every new page file needs a paired module.css, P11).

## SEO
Partners title "Partner with Fenzit"; Data safety "How Fenzit handles your data"; legal titles keep their pattern. Descriptions 25 to 160. No Singapore sentence anywhere in the repo (`grep -ri singapore src public index.html` returns nothing).

## Existing tests to update inside this story
`legalCopy.test.ts` (review 2 B3 item 6: the test "every legal lead shows the same updated date" pins "Last updated 10 November 2026."; WEB-11 changes the text and the date on all three pages, privacy, terms and security, so update that date. The test does NOT pin Singapore wording; no test mentions Singapore, so the Singapore check is a new test, written after owner confirmation), `router.test.tsx` (Partners and Data safety text), `pageMeta.test.ts` if titles are pinned, `DeleteAccountPage` tests if any copy changes.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`typography`, `css-layout`, `forms`, `accessible-error-announcement`, `state-aware-sticky-headers` (legal table of contents), `improve-text-layout-and-legibility`.

## Acceptance
1. Given the repo, then the word Singapore is gone from both `legalCopy.ts` and `LegalPage.tsx` and nowhere else exists.
2. Given Home Trust, Data safety and Security pages, then the shared sentences render identically from one file.
3. Given the Security page, then none of SOC 2, ISO, DPDP, bank-grade, encrypted at rest, secure sessions appears.
4. Given the privacy policy, then the payroll data line exists and the A5 gate result (reader and date) is recorded in the plan.
5. Given legal pages at 360 to 1280, then the reading column is at most 45rem, the table of contents is sticky from 1024, no overflow.
6. Given Partners, then no invented programme, commission or benefit appears.
7. Given the delete-account form, then the two-step flow still works.

## Intended new test
Home, Data safety and Security render the same trust sentences from `trustCopy.ts`; no file contains "Singapore".
