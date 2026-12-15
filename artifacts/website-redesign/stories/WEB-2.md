# WEB-2 Shared header, mobile menu, sticky bar, footer, CTA band, 404 shell

Index: `../epic-website-revamp.md`. Roles: Sally, Amelia, John. Depends on: WEB-1.
Deploy safety: replaces the shared shell on all pages in one change. Header, `<main>` and Footer move INTO `PublicLayout` (created in WEB-1) and are removed from every page that renders them today, in the SAME commit; otherwise every page would show two headers (review 2 B1). `<main id="main">` lives in `PublicLayout`; pages render only their sections. WEB-8a (hub) is built right after this story, so "All use cases" never points to a wrong page. Nav and footer list only pages that exist at that moment (no Salary link until WEB-6 adds it; the nav is a typed list so WEB-6 adds one entry). The Startup India file is deleted in the same commit that removes its usages.

## Value
On a phone, a visitor can reach every main page and always sees one clear next step (Start free), with phone, WhatsApp and email within reach.

## Exact copy
- Header (desktop from 1024): logo; links "Features", "Attendance", "Pricing"; "Log in" (text); "Book a demo" (secondary); "Start free" (primary). **Signed-in variant kept:** when a session exists (`useIsSignedIn()`, reacts to the storage event), "Log in" is replaced by "Console" linking to `console.fenzit.com`, in the desktop header and in the menu panel. The four existing `Header.test.tsx` cases for this stay and are updated only for new wording. Below 1024: "Start free" (compact) and a menu button named "Menu".
- Menu panel order: Features, Attendance, Pricing, Download the app, Book a demo, Log in (or Console when signed in). Bottom of panel: "Start free" (full width), then two equal buttons "Chat on WhatsApp" and "Call".
- No promo strip. No Startup India logo or wordmark anywhere.
- CTA band (shared component, last section before the footer). Default heading "See Fenzit with your own team." Line "Start free, or ask us to show you." Buttons: "Start free" (primary), "Book a demo" (secondary). Contact row: "Call +91 92792 30451", "Chat on WhatsApp", "Email hello@fenzit.com".
- WhatsApp ready text (in the wa.me link): "Hi Fenzit, I would like to know more."
- Sticky mobile bar (Home, Features, Attendance, Payroll, use-case pages; hidden on Book a demo and Download): button "Start free" and an icon button labelled "Chat on WhatsApp".
- Footer columns. Product: Features, Attendance, Pricing, Download the app. Use cases: Employee attendance, Office location attendance, Leave management, Field job tracking, Service business, AC service, Plumber, Cleaning, and "All use cases" (link to the hub page added in WEB-8a). Company: Partners, Book a demo, Data safety. Legal: Privacy policy, Terms, Security and trust, Delete account. Top: "Talk to us" with phone, email, WhatsApp. Store badges: Google Play and App Store (text near them: "Android and iPhone"). DPIIT line: "Recognised as a startup by DPIIT. Certificate DIPP290906." plus link "Check it on the Startup India website". Social links as today. Copyright line as today.
- Removed forever: "accurate real-time geofenced intelligence", "contractors", "distributed fleets", "14 specialized workflows", "Live" badge, "Route and milestone sync", "enterprise suite".
- 404: H1 "We could not find that page." Lead "The link may be old or wrong. Here are good places to start." Buttons: "Go home" (primary), "See features". Phone line under them.

## Illustrations used
S14 (404 hero), F1 (footer strip). Both through `ArtSlot`, lucide stand-ins at first (wave 12c-1 for S14, 12c-2 for F1).

## Behaviour decisions (no `useEffect` in `features/` or `pages/`)
- Mobile menu: native `popover` panel with `popovertarget` on the button (guides `navbar`, `declarative-dialog-popover-control`). Light dismiss and Escape come from the platform. A link tap closes it through the link's `onClick` calling the panel's `hidePopover()` through a ref. No effect, no route listener. Focus returns to the button. `aria-expanded` is kept by the platform popover relationship.
- Sticky bar: CSS only. The bar is `position: fixed` at the bottom; it fades in with `animation-timeline: scroll()` after about one hero height inside `@supports (animation-timeline: scroll())` and `prefers-reduced-motion: no-preference`; without support it is simply always visible on phones. Pages add bottom padding equal to the bar height plus `env(safe-area-inset-bottom)`. No hook, no observer.
- Nav links are real pages. No `/#hash` links from inner pages.

## Files touched
`src/features/landing/components/Header.tsx` (+ new `MobileMenu.tsx`, `StickyCtaBar.tsx`), `Footer.tsx`, `SocialLinks.tsx` (look only), `src/components/ui/DpiitBadge.tsx` (text and link only), `src/features/landing/components/Trust.tsx` (DPIIT part only), `CtaBand.tsx`, `src/pages/NotFoundPage.tsx`, `src/app/PublicLayout.tsx` (now holds Header, `<main>`, Footer). **Page files edited to drop their own Header and Footer (same commit):** `HomePage.tsx:17,29`, `FeaturesPage.tsx:68,107`, `SimplePage.tsx:22,36`, `src/features/use-case/components/UseCasePage.tsx:59,143`, `LegalPage.tsx:123,195`, plus the Attendance, Pricing, Book a demo, Download and NotFound pages (grep `Header` and `Footer` in `src/pages` and `src/features` to catch all; about 12 files), `src/config/contact.ts` (add `WHATSAPP_URL = "https://wa.me/919279230451?text=..."` and `WHATSAPP_DISPLAY`; existing constants unchanged), `src/config/recognition.ts` (read only), delete `src/assets/brand/startupindia-wordmark.LOCAL-TEST.png` and the unused `src/assets/brand/dpiit-startupindia.png` (no import found; review 2 P17). Fix the stale comment in `recognition.ts:11-13` ("stays null until confirmed") when the verify link is opened. Open the DPIIT verify URL once before publish (`recognition.ts:13` says `verifyUrl` was "null until confirmed").

## Loader, SEO, llms.txt, speculation
No new routes. `public/llms.txt` contact line gains the WhatsApp chat link (done in WEB-13 together with the rest of llms.txt, but the constant lives here). JSON-LD changes are in WEB-13 (A1 reversed: India wording and `en_IN` allowed).

## Existing tests to update inside this story
`Header.test.tsx`, `Footer.test.tsx`, `SocialLinks.test.tsx`, `NotFoundPage.test.tsx`, `GetApp.test.tsx` (if the badge row changes), `router.test.tsx` (header links AND the test "lists every public page in the footer", lines 110-123, which compares footer hrefs with ALL `PUBLIC_PAGES`; the new footer lists only 8 use cases plus the hub, so its intent changes to "every page is reachable from the footer or the hub"; review 2 B3 item 1), and any page test that counted two headers or footers. Update assertions to the new copy and links; keep `bun run test` green.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`navbar`, `declarative-dialog-popover-control`, `scroll-position-aware-elements`, `state-aware-sticky-headers`, `icons`, `accessibility`.

## Acceptance
1. Given 360 and 390 px, when the visitor taps "Menu", then the panel opens under the header at `100dvh` minus header height, scrolls if needed, shows the listed links and the three bottom actions; Escape, a tap outside and a link tap close it; focus returns to the button; no sideways scroll.
2. Given 768 px, then Start free and the menu button show (nav links show from 1024).
3. Given any inner page, then every nav and footer link goes to an existing page, and no link uses `/#...`.
4. Given the whole repo, then no Startup India image remains and the DPIIT block is text plus verify link only.
5. Given the footer at 360 px, then the columns become a 2 by 2 grid and all 20 use cases are reachable through "All use cases" (the hub, built in WEB-8a right after this story; if WEB-2 is committed first, keep the old full use-case list in the footer until the hub exists, never point "All use cases" to `/features`).
5b. Given any page, then there is exactly one header, one `<main>` and one footer, and a signed-in session shows "Console" instead of "Log in".
6. Given the sticky bar on a phone, when the visitor scrolls down on Home, then it appears with Start free and a WhatsApp button 44 px or larger, does not cover form fields or the CTA band, and respects the bottom safe area. In a browser without scroll timelines it is visible from the start (accepted fallback; the 56 px bar then sits over the Home fold, so test it in Firefox, and WEB-14 check 7 repeats it).
7. Given the WhatsApp link, then it opens `wa.me/919279230451` in a new tab with `rel="noopener noreferrer"` and an accessible name; the number appears only in `contact.ts`.
8. Given the 404 page, then header and footer show.
9. Given `bun run build`, then it passes.

## Intended new test
At 360 px the menu opens, closes on Escape and on a link tap, and returns focus to its button.
