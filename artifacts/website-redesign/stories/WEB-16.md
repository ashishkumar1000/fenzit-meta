# WEB-16 Real product screens

Index: `../epic-website-revamp.md`. Roles: Sally (shot list), Amelia (capture and optimise), John (checks no claim in the images). Depends on: WEB-1 (`ScreenFrame`). Needed by WEB-3, 4, 5, 6, 8. Run second in the order so pages have real images.
Deploy safety: adds assets and a component only.

## Value
Visitors see the real app and console, not invented mock cards. Hand-drawn strokes sit around the clean screens (design-spec section 10).

## Capture plan
Demo company with made-up names (owner approved), light theme, 2x, from a current build of the app and the console.
- Phone: employee punch card (Today tab), owner today view (six tiles), monthly calendar, job steps with photo and signature, leave approval, payslip detail, office pin picker.
- Console: overview with trend charts, payroll Runs tab with the Locked chip, leave requests, employee bulk import review.
Each screen gets one sentence of alt text describing what it shows ("Owner's today view with five people checked in").

## Delivery
WebP (PNG fallback only if needed), each under 150 KB on mobile; the Home hero screen, which is the LCP image, is at most 100 KB on phone (review 2 P6; one budget with WEB-3 and WEB-12), width and height attributes, `loading="lazy"` except the Home hero screen. Plain CSS frame (`ScreenFrame`): `--radius-2xl` corners, 1 px `--color-border-default`, `--shadow-sm`, no brand device mockup. Max 3 annotations per screen with Kalam labels of 2 to 5 words (real HTML text); stroke layer is `aria-hidden`.

## Files touched
`src/assets/screens/*`, `src/components/ui/ScreenFrame.tsx` (from WEB-1), `src/features/art/screens.ts` (ID, alt, size).

## SEO
Alt text; no text baked into images that is not also real text on the page.

## Existing tests to update
None expected.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`optimize-image-priority`, `deliver-optimized-decorative-images`.

## Acceptance
1. Given each capture, then no real person, phone number, address or company appears; names are ordinary made-up names; John confirms no image implies a do-not-claim feature (no live map, no web payslip PDF, no selfie).
2. Given each image, then it has width, height, non-empty alt, and size under 150 KB.
3. Given 360 to 1280, then frames resize without cropping content; arrows move with the frame (grid and `translate`, no absolute pixel offsets).

## Intended new test
Every screen entry has width, height and non-empty alt.
