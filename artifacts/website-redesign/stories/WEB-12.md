# WEB-12 Illustrations: 78 SVGs in six waves (one fresh agent per SVG)

Index: `../epic-website-revamp.md`. Roles: Sally (briefs, alt text, approval), Amelia (embeds through `ArtSlot`), John (checks no claim in the art). Source of truth for every ID, file name, size class, soul and accent: `../design-spec.md` section 13. Depends on: WEB-1 (slot registry, sizes, palette).
Owner decisions applied: D1 (style card plus the approved S2 as a reference image to every agent; each agent is still fresh-context and still invents its own scene), D2 (go live after 12a plus the page heroes with lucide stand-ins for the rest; swap later), D5.
Deploy safety: nothing waits on art. Every slot already renders a lucide stand-in (WEB-1). A wave only changes entries in `artSlots.ts`, so a wave can ship alone with no page edit.

## Process (meta CLAUDE.md "New SVG requests")
1. Fresh background agent per SVG. It opens with 2 or 3 web searches on current hand-drawn illustration for its concept, studies the traditional version in order to avoid it, invents 2 concepts and ships the freshest one that still reads at 160 px.
2. The brief is soul-first (what the picture means, never the object), lists the ban list (design-spec section 13) and adds the style card and the approved S2 image.
3. Output contract: `FILE: <name>.svg` then raw standalone SVG with `xmlns`, `width`, `height`, `viewBox`; no `<text>`, no prose, no fences.
4. Validate before use: parse as XML, check size attributes, no `<filter>` or `feTurbulence`, only palette colours (blue `#1A56DB`, green `#06956F`, amber `#D97706`, ink `#111827`, paper `#F9FAFB`, plus palette tints), no red, under the size class budget. A broken file is re-dispatched, never hand-patched.
5. Approval: Sally and the owner approve the S2 reference first. Then each wave is reviewed as a set (one hand) before the next wave starts. Token spend is large (78 agents), so the S2 approval is the gate for everything else.

## Budgets (replaces "under 60 KB per page")
- Eager art (inline S1 and any other SVG before scroll): at most 60 KB gzipped on any page, counting only what loads before scroll.
- LCP image (the real screen from WEB-16, a WebP; it does not gzip, so it is NOT counted as art): its own budget, at most 100 KB on phone. WEB-14 measures both (review 2 P6).
- Lazy art: at most 250 KB raw per page. Size classes: H hero 560 by 420 (12 KB), S section 420 by 320 (8 KB), P spot 160 by 160 (4 KB), T strip 560 by 160.
- Home hero S1 is inlined (draw-on once, 600 ms, reduced motion shows the final state); all other art is an `<img>` file in `src/assets/illustrations/`.

## Waves (78 total) and launch rule
| Wave | IDs | Count | Unblocks |
|---|---|---|---|
| 12a core | S1, S2 (reference first), S3, S5, S6, S15, P1, P2, P3, St1, St2, St3 | 12 | Home, Features, Attendance, Pricing steps |
| 12b-1 salary and control | S4, S7, S8, S9, S19, S20, A1, A2, PY1 to PY9 | 17 | Payroll, Home, Features |
| 12b-2 feature groups | G1 to G8 | 8 | Features |
| 12c-1 page heroes | S10, S11, S12, S13, S14, S17, S18 | 7 | Data safety, Partners, Download, Book demo, 404, Pricing, legal |
| 12c-2 page extras | S21, E1, E2, E3, C1, F1, D2, PT1, PT2, PT3, PR3, PR4, DS1, DS2 | 14 | FAQ, forms, closing band, footer, Download, Partners, Pricing, Data safety |
| 12d use-case scenes | U01 to U20 | 20 | 20 use-case pages (stand-in tile until then) |
Count check: 12 + 17 + 8 + 7 + 14 + 20 = 78. Heroes 10, sections 30, spots 38.
**Launch rule (D2):** the site may go live once 12a, S7 and 12c-1 are in (20 SVGs, the page heroes). The other 58 SVGs swap in later wave by wave. G1's brief is "setting up your team" (the older "in a day" wording is removed; no timing claims).

**Rename (P16):** any ID or file called `problem-chits.svg` becomes `problem-notes.svg` (decision A5, "paper note" everywhere); fix the words "chits" in `design-spec.md` at lines 102, 105 and 180 in the same pass.

## Alt text and accessibility
Sally writes one-sentence alt text for each meaningful (M) item at build time, describing what it shows with no claim. Decorative items use `alt=""`. Inline Home S1 is `role="img"` with a label. Strokes never carry meaning without a text label.

## Files touched
`src/assets/illustrations/*.svg`, `src/features/art/artSlots.ts`, `src/features/art/HeroDrawOn.tsx` (S1 only; it is a React component, so it takes colours as `var(--color-*)` through its module.css and carries no raw hex; the external SVG files keep hex and the script checks them), `scripts/check-illustrations.ts` (new: XML parse, size attributes, no filter, no `<text>`, palette hex check, size budget), `package.json` (add the script to the `build` command and to CI; it was missing from this list, review 2 P16), `docs/repos/fenzit-web/standards.md` (font scope note only; no SVG exception is needed because `standards.md:160` already allows raw SVG illustrations and icons stay lucide).

## SEO
Alt text on meaningful images; OG image refresh is in WEB-13.

## Existing tests to update inside these waves
Any test that renders a page with old art components (use-case `art/*` tests if present, `FeatureArt`). Delete old scene files in the 12d wave and remove the wobble filter.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`deliver-optimized-decorative-images`, `optimize-image-priority`, `icons`, `accessibility`.

## Acceptance (each wave)
1. Given the wave's files, then each passes the validation script and reads at 160 px.
2. Given the set, then Sally confirms it looks drawn by one person (one stroke weight per drawing, round caps, wobble in the path, no perfect circles, one accent per meaning).
3. Given each page that uses the wave, then the page weight rules above hold (measure eager gzipped bytes).
4. Given the ban list, then none of its objects appears.
5. Given `artSlots.ts`, then only the wave's IDs change, and no page file is edited.

## Intended new test
`scripts/check-illustrations.ts` itself (parse, no filter, no `<text>`, palette, size) run over `src/assets/illustrations`.
