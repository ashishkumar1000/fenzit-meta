# WEB-13 SEO, llms.txt, sitemap, redirect, speculation rules

Index: `../epic-website-revamp.md`. Roles: John (descriptions), Amelia. Depends on: page stories (runs after WEB-11 and WEB-8; parts can be done inside each page story).
Deploy safety: head and text files only; the build check guards missing entries.
Owner decisions applied: A1 reversed (India copy and `en_IN` are allowed; the region-neutral guard test is updated in this story), A2 (rename plus 301).

## What changes
1. **Titles and descriptions** (`src/app/pageMeta.ts`, `pageMetaUseCases.ts`, `index.html`): one suffix rule ("| Fenzit" at the end, replacing the old "— Fenzit" and "Fenzit features:" styles; every page story uses it from the start, review 2 P14), title 60 characters or fewer, description 25 to 160 characters, wording says "Employee", India wording allowed (A1). The existing guard in `pageMeta.test.ts` (cap 200, no "India") is updated to: description 25 to 160, title 60 or fewer, and the old no-India assertions removed.
2. **Home head** (`index.html`): one product description reused in title, description, OG, Twitter and JSON-LD. `og:locale` becomes `en_IN`. `theme-color` and `site.webmanifest` become `#1A56DB`. Organization JSON-LD: `telephone`, `sameAs` (the three social links), and `contactPoint` becomes an array of two contact points (phone and email, and the WhatsApp chat link `https://wa.me/919279230451`); `pageMeta.test.ts:80-85` (`toMatchObject` on a single object) is updated for the array. No invented ratings or offers.
3. **FAQPage JSON-LD (review 2 P11):** a plain `.ts` helper `faqJsonLd(items): string` (no component, so `check:styles` is not triggered), rendered as a `<script type="application/ld+json">` inside a page component that already has a module.css. Escape `<` as `<` in the JSON. Server-rendered output. `buildHead` in `scripts/lib/page-head.ts` only rewrites title, description, canonical, robots and OG tags, so no head change is needed for this. Only pages whose visible FAQ matches word for word get it (Home, Attendance, Pricing, use cases, Payroll).
4. **llms.txt** (`public/llms.txt`): rewrite the summary and every description to match the page copy. Summary: "Fenzit is a phone app for small businesses with field teams. Employees check in at the office, finish jobs with photo proof and apply for leave. Owners work out salary with PF and ESI from attendance and leave. Android and iPhone. Start free for 180 days." (the 180 comes from the same number). Contact line: phone, email and the WhatsApp chat link. List `/payroll`, `/use-cases` and `/employee-tracking-software`. No negative statements.
5. **Speculation rules** (`index.html`): one `href_matches` per public page (adds `/payroll`, `/use-cases`, `/employee-tracking-software`; removes the old technician URL).
6. **Redirect (A2): VERIFY ONLY here (review 2 P5).** The 301, its `worker.test.ts` case, `llms.txt`, the speculation rule and the sitemap already shipped in the same commit as the rename (WEB-8c). This story re-checks them: old URL with and without a trailing slash returns 301 for GET and HEAD, query string kept, security headers present, new URL returns 200.
7. **Build checks (what the build really checks today):** `scripts/lib/page-head.ts:115-131` checks speculation rules and sitemap, not llms.txt. Two new tests are INTENDED only and are written after the owner confirms (review 2 P13): (a) every `PUBLIC_PAGES` path appears in `public/llms.txt` and every llms.txt site path exists (ignore external hosts such as Play and the App Store, and `/sitemap.xml`), (b) description 25 to 160 and title 60 or fewer in `pageMeta.test.ts`, covering `PUBLIC_PAGES` AND the Home description in `index.html` (Home is not in `PUBLIC_PAGES`). The guard updates that unblock earlier stories (the no-India assertions in `registry.test.ts:75-88` and `pageMeta.test.ts`, region markers and region-neutral JSON-LD) are done in the FIRST story that adds India wording (WEB-3), so this story only re-checks them.
8. **OG image:** refreshed 1200 by 630 image in brand colours and the heading font, no claims in it.
9. **Keep untouched:** `public/robots.txt`, `BingSiteAuth.xml`, the IndexNow key file.
10. **After deploy (owner pushes):** submit new and changed URLs to IndexNow (list in the hand-off).
11. **Standards doc:** `docs/repos/fenzit-web/standards.md:314` ("the slug and internal identifiers stay") is updated to record the rename and the A1 reversal, with the date.

## Exact text
Titles and descriptions are written per page in each page story (WEB-3 to WEB-11). This story checks them together for uniqueness and length.

## Files touched
`src/app/pageMeta.ts`, `src/app/pageMetaUseCases.ts`, `src/app/pageMeta.test.ts`, `index.html`, `public/llms.txt`, `public/site.webmanifest`, `public/og-image.png`, `src/worker.ts`, `src/worker.test.ts`, `scripts/lib/page-head.ts` (only if needed), `docs/repos/fenzit-web/standards.md`.

## Existing tests to update inside this story
`pageMeta.test.ts`, `registry.test.ts` (it was missing from this list; review 2 B3 item 4), `worker.test.ts` (verify only), `entry-server.test.tsx` (if head output changes), `scripts/lib/*page-head*.test.ts`.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`improve-next-page-load-performance` (speculation rules), `optimize-preload-priority`, `html`.

## Acceptance
1. Given every public page, then title is 60 characters or fewer, description 25 to 160, both unique.
2. Given `index.html`, then one description is used everywhere, `og:locale` is `en_IN`, `theme-color` is `#1A56DB`, JSON-LD has telephone, sameAs and the contact point array.
3. Given a request to the old technician URL (with and without a trailing slash), then the Worker returns 301 to the new URL with security headers, and the new URL returns 200.
4. Given `llms.txt`, then each page description matches the page and the test (a) passes.
5. Given the speculation rules, then each public page has exactly one entry.
6. Given FAQ pages, then JSON-LD appears only where text matches.
7. Given `bun run build` and `bun run test`, then both pass.

## Intended new test
llms.txt and `PUBLIC_PAGES` list the same paths; the Worker 301 case.
