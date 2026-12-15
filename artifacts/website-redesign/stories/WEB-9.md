# WEB-9 Book a demo

Index: `../epic-website-revamp.md`. Roles: John, Sally, Amelia. Depends on: WEB-1, WEB-2. Art: S13 (hero, 12c-1), E2, E3 (12c-2). Stand-ins until then.
Deploy safety: replaces the page; the form action and endpoint are unchanged.

## Value
The owner asks for a demo in under a minute, or reaches us on their preferred channel.

## Exact copy
- H1 "Book a demo". Lead "Tell us about your team. We will call you back and show you Fenzit."
- Phone layout: form first. Fields (existing): name, phone with country code, email, company (optional), note (up to 500 characters). Button "Book a demo". Form heading "Your details".
- "What we will show you" (4 lines): "Check-ins with office distance, and leave" (F12, F32) / "Jobs with photos and signatures" (F40 to F44) / "Salary with PF and ESI" (F58, F63, F64) / "Reports and downloads" (F74, F75).
- "Prefer to talk now?" Buttons "Call +91 92792 30451", "Chat on WhatsApp", "Email hello@fenzit.com".
- Privacy notice under the submit button (review 2 P7; pinned by `router.book-demo.test.tsx:37-50`): "We use these details only to contact you about Fenzit." with the privacy-policy link. Kept on Book a demo, the Home call-back form and the Partners form.
- Line "No card needed." Success state (E2) heading "Thank you." text "We have your request. We will call you back." (the existing test pins "Thanks. We will be in touch."; update that assertion) Error state (E3) heading "That did not go through." text "Check the highlighted fields and try again, or call us."
- Removed: "In 30 minutes", "15-minute", "We reply within one working day", "Mon to Sat, 10am to 7pm IST", "Cancel or export any time", the DPIIT pill with the logo.

## Files touched
`src/pages/BookDemoPage.tsx`, `src/features/landing/components/ContactForms.tsx` (look only; validation unchanged), `src/components/ui/DemoRouteIllustration.tsx` (delete), `pageMeta.ts`, `llms.txt`.

## SEO
Title "Book a Fenzit demo" and a description 25 to 160. No structured data. Existing speculation entry stays. Sticky bar hidden here.

## Existing tests to update inside this story
`router.book-demo.test.tsx` (copy assertions and removed promises), `pageMeta.test.ts` if it pins the title.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`forms`, `brand-consistent-forms`, `required-field-feedback`, `validate-input-after-interaction`, `accessible-error-announcement`, `autofill-sign-up-form`.

## Acceptance
1. Given an empty submit, then the existing field errors show, linked with `aria-describedby`, announced in a polite live region.
2. Given success, then the E2 state and text show; given a server error, the E3 state and text show.
3. Given 360 and 390, then the form is first, fields 48 px high with 16 px text, no zoom on focus.
4. Given 768 and 1280, then text and art are left, form right.
5. Given the page, then no unconfirmed promise appears (times, reply speed, demo length).
6. Given the form post, then it still sends kind `demo`.

## Intended new test
Empty submit shows errors, valid submit posts kind `demo`.
