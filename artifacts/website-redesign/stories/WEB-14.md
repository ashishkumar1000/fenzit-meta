# WEB-14 Responsive, accessibility and performance pass

Index: `../epic-website-revamp.md`. Roles: Sally (fixes), Amelia, John (copy reading check). Depends on: all page stories. Deploy safety: fixes only.

## Checks (run on every public route at 360, 390, 768 and 1280 px)
1. **Overflow.** `body { overflow-x: hidden }` (`global.css:58`) hides sideways scroll, so the check measures the widest element: for each route, no element inside `main`, header or footer has `scrollWidth` greater than `clientWidth` of the viewport.
2. **Size and touch.** Body text 16 px or more; tap targets 44 px or more with 8 px gaps; inputs 16 px; FAQ summaries 48 px; sticky bar and menu respect `env(safe-area-inset-*)`; full-height panels use `100dvh`.
3. **Keyboard and screen reader.** Skip link first; one `h1`; heading order; landmarks (`header`, `nav aria-label="Primary"`, one `main`, `footer`); visible focus ring; menu returns focus; forms have visible labels and errors linked by `aria-describedby`; sample check-in works by keyboard; decorative art `alt=""` or `aria-hidden`.
4. **Contrast.** AA with existing tokens (white text only on `--color-primary` or darker).
5. **Reduced motion and text scale.** Nothing animates under `prefers-reduced-motion: reduce`; layout survives 200 percent text zoom (guide `respect-os-text-scale`).
6. **Performance (Lighthouse mobile, slow 4G, mid-range profile) on Home, Features, Pricing, Payroll and one use-case page.** Performance 90 or more, accessibility 95 or more, SEO 100, LCP under 2.5 s, CLS under 0.1. Hero is a non-lazy `<img>` with `fetchpriority="high"` and size attributes; fonts do not shift layout; eager art at most 60 KB gzipped; the LCP image (real screen, WebP) at most 100 KB on phone, measured separately; fonts: at most Poppins-700 preloaded.
7. **Sticky bar** does not cover forms, the closing band buttons or the cookie-free footer links. Also test it in Firefox (no scroll timelines, so the bar is always visible on phones): it must not push Start free or form fields out of reach (review 2 P19).
8. **Entry JS size** (review 2 P18): measure the entry JS gzip size and compare with the number recorded in WEB-1. If it grew by more than 15 percent, make non-Home public pages lazy routes.
9. **Home fold** at 360 by 640: a real browser measurement of the H1, lead and Start free (WEB-3 AC1); the reviewer's numbers were estimates.

## Files touched
Any page CSS Module; `index.html` hints; image assets.

## Existing tests to update inside this story
Any test whose DOM assumptions change because of a fix.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`accessibility`, `accessible-error-announcement`, `respect-os-text-scale`, `optimize-image-priority`, `deliver-optimized-decorative-images`, `responsive-design`, `improve-text-layout-and-legibility`.

## Acceptance
Every check above passes for every route; results (route, width, pass or fix) are written to `../claim-audit.md` appendix at WEB-15.

## Intended new test
A browser check (four widths) that no route has content wider than the viewport.
