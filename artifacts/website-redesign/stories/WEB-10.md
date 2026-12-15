# WEB-10 Download the app

Index: `../epic-website-revamp.md`. Roles: John, Amelia. Depends on: WEB-1, WEB-2. Art: S12, D2 (12c), St1 to St3 (12a). Stand-ins until then.
Deploy safety: replaces the page; keeps the Android auto-redirect and the invite SMS target URL `/app/download`.

## Value
The right store opens for the visitor's phone; a desktop visitor can scan a code.

## Exact copy
- Android: lead "Taking you to Google Play to install the Fenzit app. If it does not open, tap the badge below." (as today). Page keeps the meta refresh and the visible badge.
- iPhone: H1 "Get the Fenzit app on your iPhone" with the App Store badge.
- Desktop: H1 "Get the Fenzit app". Lead "Scan the code with your phone camera, or open this page on your phone." Large QR (existing `download-qr.svg`, at least 160 px, quiet zone, correct width and height attributes), both badges, art D2. Label "Android and iPhone".
- "What happens next" (St1 to St3): "Install the app." / "Sign in with your phone number and a 4-digit code." / "Add your team and set your office location."
- Alert wording, if mentioned: "Get alerts on your phone." (Android-safe; no iPhone push promise until the APNs key is confirmed; see A3.)

## Files touched
`src/pages/DownloadAppPage.tsx`, `src/pages/SimplePage.tsx` (look), `src/config/appStores.ts` (no URL change), `pageMeta.ts`; docs: fix `PRODUCT.md` platform line (it says android only) as a separate owner-approved doc edit.

## SEO
Keep the page indexable; title "Get the Fenzit app" (existing), description updated to name Android and iPhone.

## Existing tests to update inside this story
`DownloadAppPage.test.tsx` (desktop QR and copy).

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`optimize-image-priority`, `form-factor-adaptation`, `accessibility`.

## Acceptance
1. Given Android, then the redirect and fallback badge work as today.
2. Given iPhone, then the App Store badge shows; given desktop, QR plus both badges.
3. Given 360 to 1280, then no overflow, badges at least 44 px high, QR not blurred.
4. Given the sticky bar, then it is hidden on this page.
5. Given the page text, then no "Android only" wording and no push-on-iPhone promise.

## Intended new test
Desktop render shows a QR image with width and height and both store links.
