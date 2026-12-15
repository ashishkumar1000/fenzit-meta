# WEB-1 Design foundation for public pages

Index: `../epic-website-revamp.md`. Roles: Sally (specimen, tokens, primitives, motion), Amelia (build), John (copy slots). Depends on: nothing. Blocks: every page story.
Deploy safety: additive. Public pages keep their old look until each page story swaps in the new primitives. Console untouched.

## Value
Every public page can share one calm layout, one font set and one art system, while the admin console keeps Inter and its own look.

## What this story builds
1. **Public-only styles** `src/styles/public.css` (not `tokens.css`, not `src/theme`; decision D5): `--public-max` 75rem, `--public-section-y` clamp(space-12, 8vw, space-20), `--public-h1`, `--public-h2` (fluid clamp between existing font-size tokens), `--font-public-heading`, `--font-public-body`, `--font-public-sketch`. Set on the public layout root class only (new `PublicLayout.tsx`; in WEB-1 it is only the font and variable scope, WEB-2 puts Header, `main` and Footer inside it). `global.css:44` keeps Inter on `body`; the public root overrides it. Popover and top-layer children inherit the root font (they are DOM children of the root).
2. **Fonts (decision D3: keep Kalam, five files):** Poppins 600 and 700, Mukta 400 and 600, Kalam 400. Latin subset, self-hosted woff2 in `src/assets/web-fonts/`, `font-display: swap`, `size-adjust` fallback stack (guide `visually-stable-font-fallbacks`; mixed fonts `visually-stable-mixed-fonts`). Kalam is declared but never preloaded; a browser downloads it only on a page that shows a Kalam glyph (Home, Features, Attendance, Payroll).
3. **Preload split (review 2 P2: the old mechanism does not exist).** `index.html:41` preloads Inter and is the template for Home AND the noindex shells (console, login, 404; `prerender.ts:97-117`); Vite rewrites it to a hashed file. Plan: remove the Inter preload from `index.html`, add a `Poppins-700` preload there (Home needs it), and in `prerender.ts` swap that one `<link rel=preload>` to the hashed Inter file (found from the Vite manifest) for the console and login shells. `page-head.ts` has no preload code today, so this lives in `prerender.ts`. Add a build check that every prerendered page has exactly one font preload. The five woff2 files: say in the plan how they were produced (source, subset command, OFL licence files kept in `src/assets/web-fonts/`). Latin subset must cover every glyph the copy uses; the copy avoids the rupee sign and arrows.
4. **Primitives** (each typed, with its own CSS Module, tokens only): `Section`, `Band`, `Split`, `Stack`, `Card`, `Eyebrow`, `BentoGrid`, `FeatureList`, `StepList`, `FaqList` (native `<details name>`; guide `accordion`; no headings inside `summary`; summary min 48 px), `CtaBand` shell (content filled in WEB-2), `ScreenFrame` (CSS phone frame and browser-top frame for WEB-16 screens), `ArtSlot`.
5. **Art slot registry** `src/features/art/artSlots.ts`: one entry for every illustration ID in design-spec section 13 (S1 to U20, 78 IDs). Each entry is either `{ src, width, height, alt | decorative }` or `{ icon: <lucide name>, tone }`. All 78 start as lucide stand-ins (decision D2). A wave in WEB-12 swaps entries; no page file changes. `ArtSlot` renders `<img width height loading="lazy" decoding="async">` (eager plus `fetchpriority="high"` only when a page marks it as the LCP image), or a tinted tile with the lucide icon.
6. **Motion** (guides `scroll-entry-exit-effects`, `motion`): default state is visible. Inside `@media (prefers-reduced-motion: no-preference)` and `@supports (animation-timeline: view())`, sections and figures fade and rise 16 px once, 320 ms, using `--motion-duration-slow` and `--motion-ease-out`. Only `opacity` and `transform`. No JS observer, no loops, no marquee.
7. **One breakpoint set** for all new CSS: base (360 and 390), 768, 1024, 1280 (min-width only). Fluid scale per guide `fluid-scaling`.
8. **Split big files (file-size rule; review 2 P1).** `src/app/routes.tsx` is 552 lines and the public block is only lines 55-92; `/login` plus the `/admin` tree are lines 93-548. So split twice: public block into `src/app/publicRoutes.tsx`, and the `/login` and `/admin` tree into `src/app/adminRoutes.tsx`; `routes.tsx` only joins them. `src/app/pageMeta.ts` is 306 lines: move the 20 use-case entries into `src/app/pageMetaUseCases.ts` and keep `PUBLIC_PAGES` exported from `pageMeta.ts` in the same order (prerender imports it; `registry.test.ts` checks the order). The 20 `content/*.ts` files import `*_PAGE` from `app/pageMeta`: update those imports to the new file. `RouteError.tsx` (352 lines) is not touched by this epic and is out of the 300-line check.
8b. **Entry JS size (review 2 P18).** All public pages are statically imported in `routes.tsx`. Measure the entry JS gzip size now (before) and record it here; WEB-14 measures again. If it grows by more than 15 percent, make non-Home public pages lazy routes in `publicRoutes.tsx`. `assetsInlineLimit: 0` stays so SVGs remain files.
8c. **Shared shell (review 2 B1).** Today Header and Footer are rendered inside each page (`HomePage`, `FeaturesPage`, `SimplePage`, `UseCasePage`, `LegalPage`, Attendance, Pricing, BookDemo, Download, NotFound), not in a layout, and `RootLayout.tsx` only holds the offline banner and scroll handling. WEB-1 only CREATES `PublicLayout` (font scope root, no Header or Footer yet). WEB-2 moves Header, `<main>` and Footer into it and removes them from every page in the same commit.
9. **Type specimen** (temporary, `bun run dev` only, not routed in production) for Sally and the owner to approve the pair before page stories start.
10. **Docs (review 2 P12):** `docs/repos/fenzit-web/standards.md` records D3 as a named exception for public pages only (owner decision, 2026-12-15), because `src/theme/DESIGN_SYSTEM.md:104` says "A single typeface, Inter". That file is synced from `fenzit-app` and hash-checked by `check:design-system`, so it is NOT edited here; tell the `fenzit-app` design-system owner in the hand-off. Same note covers the art slot registry. No exception note for SVGs is needed (`standards.md:160` already allows raw SVG illustrations; icons stay lucide). Also fix `design-spec.md:14` ("4 font files" becomes 5).

## Exact copy
None (no visible copy). Alt text for later art comes from the wave briefs.

## Illustrations used
None drawn here. All 78 slots exist as lucide stand-ins.

## Files touched
`src/styles/public.css`, `src/styles/fonts.css`, `src/assets/web-fonts/*` (5 files), `index.html` (Inter preload replaced by Poppins-700), `scripts/prerender.ts` (shell preload swap and the one-preload build check), `src/app/PublicLayout.tsx`, `src/app/publicRoutes.tsx` (new), `src/app/adminRoutes.tsx` (new), `src/app/routes.tsx`, `src/app/pageMeta.ts`, `src/app/pageMetaUseCases.ts` (new), the 20 `src/features/use-case/content/*.ts` (import path only), `docs/repos/fenzit-web/standards.md`, `src/components/ui/*` (new primitives with CSS Modules), `src/features/art/artSlots.ts` and `ArtSlot.tsx`.

## Loader, SEO, llms.txt, speculation
No change to routes or meta content. `PUBLIC_PAGES` export and its shape stay identical, so the build check keeps passing.

## Existing tests to update inside this story (not new tests)
`src/app/router.test.tsx`, `consoleShells.test.ts`, `registry.test.ts` (import paths; `PUBLIC_PAGES` order) and any test that imports from `routes.tsx` or `pageMeta.ts`; keep `bun run test` green. `scripts/lib/page-head.test.ts` has no preload assertions, so nothing to change there (review 2 B3 item 7); the one-preload check is a build check.

## Guides to record in the plan
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`visually-stable-font-fallbacks`, `visually-stable-mixed-fonts`, `typography`, `fluid-scaling`, `responsive-design`, `css-layout`, `accordion`, `scroll-entry-exit-effects`, `motion`, `deliver-optimized-decorative-images`.

## Acceptance (Given / When / Then)
1. Given a public page, when it renders, then headings use Poppins, body uses Mukta, and `/admin` and `/login` still render Inter (check both).
2. Given the repo, then `src/theme/*` and `src/styles/tokens.css` are unchanged and `bun run check:design-system` passes.
3. Given a public page load, then at most Poppins-700 is preloaded; no more than five font files exist; no layout shift from font swap (fallback uses `size-adjust`).
4. Given each primitive, then it has a paired `.module.css`, uses tokens only, and works at 360, 390, 768 and 1280 with no content wider than the viewport.
5. Given `prefers-reduced-motion: reduce`, then nothing animates and all content is visible; given no preference, a section fades and rises once.
6. Given `artSlots.ts`, then it holds all 78 IDs and every ID renders (stand-in or file) with the right size attributes.
7. Given `wc -l`, then no file this epic touches in `src/app` is over 300 lines (`RouteError.tsx` is excluded) and `PUBLIC_PAGES` is still exported from `pageMeta.ts` in the same order.
7b. Given the build output, then every prerendered public page has exactly one font preload (Poppins-700 on Home), and console and login shells keep Inter. Entry JS gzip size is recorded.
8. Given the build, then `bun run build` passes and the site looks as before apart from fonts being available.

## Intended new test (named only; write after owner confirms)
The public layout root sets the public font variables and the console layout does not.
