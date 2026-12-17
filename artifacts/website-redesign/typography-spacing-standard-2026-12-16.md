# Fenzit web typography and spacing standard

Authors: John (PM) and Sally (UX) · Date: 2026-12-16 · Status: implemented in the working tree (not committed yet)

Supersedes the Poppins/Mukta/Kalam public-font proposal in `artifacts/website-redesign/design-spec.md` and the matching references in the website-redesign stories, research and plan reviews.

## Decisions

- **One family: Inter**, self-hosted variable WOFF2 (400–800 range), preloaded, `font-display: swap`, optical sizing auto. No second family, no new font files.
- **Four weights on web:** 400 regular, 500 medium, 600 semibold, 700 bold. `800` (`--font-weight-extra`) is retired on web and stays only in the shared RN theme.
- **Base:** body 16px / 1.65 (`--leading-relaxed`), root stays browser default 16px.
- **Minimum text:** 12px (`--font-size-xs`) for short non-essential captions/meta; 14px for interactive text, labels, footer links and buttons; 16px for all inputs/selects/textareas at every width and pointer type.
- **Tracking:** generator fixed to emit `em` (zero stays `0`); all `--tracking-*` variables are valid CSS. H1 tight (-0.02em), H2/H3 snug (-0.01em), body/UI normal (0), uppercase labels caps (+0.06em).
- **Leading:** new `--leading-display: 1.1` token (added in `fenzit-app/src/theme/typography.ts`, synced and generated). H1 display 1.1; H2 tight 1.2; H3 snug 1.35; body relaxed 1.65 for public prose; admin/UI normal 1.5; captions normal/snug.
- **Spacing:** keep the existing 4px grid tokens (`--space-0`…`--space-32`). Public section rhythm 48px mobile → 64px ≥768 → 80px ≥1024, hero gets 32/48 → 48/64 → 48/80; cards 20px → 24px padding; prose measure 68ch (lead 60ch, fine print 70ch), hard cap <80ch.

## Type roles

| Role | Mobile | ≥768px | Weight | Line-height | Tracking | Measure / wrap |
|---|---|---|---|---|---|---|
| H1 / page title | `3xl` 36px | `4xl` 48px | 700 | display 1.1 | tight -0.02em | balance, max 40rem, wrap anywhere |
| H2 / section | `2xl` 28px | `3xl` 36px | 700 | tight 1.2 | snug -0.01em | balance, max 40rem |
| H3 / card & sub-heading | `lg` 18px | `xl` 22px | 600 | snug 1.35 | snug -0.01em | wrap anywhere; no balance inside boxes |
| Lead | 18px | 18px | 400 (PricingHero promise: 600) | relaxed 1.65 (promise 1.5) | normal | 60ch, pretty |
| Body | 16px | 16px | 400 | relaxed 1.65 | normal | 68ch, pretty |
| Small / detail / links | 14px | 14px | 400/500/600 | normal 1.5 | normal | 68ch as needed |
| Caption / legal meta | 12px | 12px | 400/500 | snug 1.35–normal 1.5 | normal | short text, 70ch fine print |
| Eyebrow / uppercase label | 12px | 12px | 600 | snug 1.35 | caps +0.06em | uppercase sparingly |
| Nav links | 16px | 16px | 500 | snug 1.35 | normal | nowrap short labels |
| Buttons | 16px (compact 14px, large 18px) | same | 600 | tight 1.2 | normal | nowrap, 44–56px tall |
| Inputs / selects / textarea | 16px | 16px | 400 | normal 1.5 | normal | 44–48px min height |
| Field labels | 14px | 14px | 600 | snug 1.35 | normal | floating label 12px/500/tight |
| Hint / error / helper | 14px | 14px | 400 | normal 1.5 | normal | 68ch |

Compact utility-page exception (`/login`, 404, RouteError, expired trial block): page H1 uses the H2 role 28px/700/1.2/snug.

## Spacing tiers

| Tier | Tokens | Use |
|---|---|---|
| Micro | `space-1` 4, `space-2` 8 | icon↔label, chips, vertical pill padding, field label↔control |
| Compact | `space-3` 12, `space-4` 16 | chip horizontal padding, card title→body, small stacks, form rows |
| Card / block | `space-5` 20, `space-6` 24 | card padding mobile/desktop, mobile block gap, section-head bottom mobile |
| Large | `space-8` 32, `space-10` 40 | desktop block gaps, section-head bottom desktop, large panel padding |
| Section | `space-12` 48, `space-16` 64, `space-20` 80 | section vertical padding mobile/tablet/desktop; footer top; closing CTA |
| Reserve | `space-32` 128 | full-bleed breaks only |

Optical offsets ≤2px may stay raw (e.g. 1px icon nudges). Geometry calcs tied to a drawn shape (e.g. AdminHolidayUpload step walk-back `var(--space-6) + 10px`) are documented exceptions. All other padding/margin/gap values are tokens.

## Implementation summary

1. **Foundation:** fixed tracking emitter in `scripts/lib/tokens-css.ts`; added `--leading-display` via `fenzit-app` theme sync; regenerated `tokens.css`; global body leading, optical sizing, text-size-adjust and fallback stack.
2. **Shared shell/primitives:** `SectionHeading`, `PricingSectionHead`, `Button`, `LinkButton`, `TextInput`, `DpiitBadge`, `InfoTip`, `Header`, `Footer`, `ContactForms`, `CallBack` aligned to roles. Footer links 14px, cards 14/12px, caps tracking token, breakpoints 768/1024.
3. **Home + Features:** hero/sections/cards/FAQ to the standard; 11px city chips → 12px; no 800 weights; FAQ answers 16/1.65/68ch.
4. **Attendance:** page template aligned, art labels 17px → 16px; no public `/payroll` route in this checkout.
5. **Pricing + trial dialogs:** all pricing sections 48/64/80, FAQ outlier fixed to 68ch, slider input 16px, 800 removed, 2xs→xs; trial dialogs/reminders tokenized and verified in open state via a temporary fixture.
6. **Use-case template (20 pages) + art:** shared template aligned, 17px labels across 16 art CSS files → 16px, related links 14/500 with 44px target.
7. **Book demo, Data safety, Partners, Download, Delete account:** SimplePage/BookDemo/DeleteAccount typography, measures, 16px inputs and 48px controls; `InfoPages`/`DownloadApp` inherit.
8. **Legal, login, 404, RouteError, art, ToastHost:** legal reading column 68ch/16px body; compact headings; RouteError element selectors replaced by classes; copy button 14px/44px; ToastHost tokens.
9. **Admin critical accessibility:** retired all 11px (`2xs`) and 800 weight across CSS modules; 3xs fallback removed; all pagers, leave note, override search, import inputs, selects 16px with 44–48px heights; compact buttons 44px.
10. **Holiday cluster + remaining sub-12px files:** 283 typography + 303 spacing values mapped to tokens across 10 files (holidays list/upload/schedule, inspector, modal, long-weekend explainer, leave calendar tab/grid, company page, console page).
11. **Final lock:** remaining 71 admin typography values and 34 spacing values tokenized; uppercase labels use `--tracking-caps`; collapsed rail badge and 12px calendar chips fixed against 200% text clipping; `scripts/check-web-type.ts` now guards raw typography and >2px raw spacing; wired into `bun run build` and `.github/workflows/deploy.yml`.

## Verification

- `bun run check:web-type`: **passed all 325 CSS modules**.
- `bun run check:styles`, `check:design-system`, `typecheck`, `lint`, `format:check`: pass.
- Full test suite: **2780 pass, 0 fail** (231 files), including new `scripts/lib/web-type-check.test.ts` unit tests for the typography/spacing guard and the `--leading-display`/tracking token tests in `scripts/lib/tokens-css.test.ts`.
- `bun run build`: succeeds; 32 public pages prerendered; sitemap written.
- Browser matrix: all 33 public routes + 404 at 390/1280: no horizontal overflow, no sub-12px text, no <16px inputs.
- Representative routes at 320/768 with 200% text + text-spacing override: pass (only hidden `.srOnly` helpers and intentional marquee/scroll wrappers reported as off-canvas).
- Admin holiday/admin-controls/trial fixtures at 320–1280 + stress: pass; temp fixture files removed.

## Not done / notes

- No commit or push was made (owner consent rule). Working tree in `fenzit-app` (theme `leading.display`) and `fenzit-web` (194 modified files + new `scripts/check-web-type.ts`) is uncommitted.
- Existing temporary local-test Startup India wordmarks in Header/DPIIT remain (`TEMPORARY, LOCAL TEST ONLY`) and should be removed before commit/deploy per their own comments.
- Hindi/Indic font support remains deferred; no new font files or dependencies were added.
