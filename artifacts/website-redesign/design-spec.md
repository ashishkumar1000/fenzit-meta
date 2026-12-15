# Design spec: fenzit.com public site redesign

Author: Sally (UX). Date: 2026-12-15. Status: spec only, no code changed. Inputs: `epic-website-revamp.md`, `feature-truth-matrix.md`, `gap-analysis.md`, research A, D, F, `fenzit-web` CLAUDE.md, PRODUCT.md, `tokens.css`, `src/theme`.
Binding from John: iOS and Android both public; WhatsApp +91 92792 30451 is real; `/payroll` live; push alerts live; no Startup India logo (DPIIT text only); no Singapore line; no prices; no testimonials, ratings or fake logos. Copy is plain Indian English, positive only, no emoji.

## 1. Design principles

1. **Real screens are the proof; sketches explain.** Product screens are clean and unedited. Hand-drawn strokes sit around them (arrows, underlines, circles) and in spot art. Never draw fake UI.
2. **One idea per screen on a phone.** An owner reads at 360 px. Each section: one heading, one sentence, one picture, one next step.
3. **Calm and warm, not cute.** Payroll, Data safety and legal pages use fewer, quieter sketches (trust topics). Homepage and use-case pages can be more playful.
4. **One hand.** Every SVG obeys the style card (section 10). A set that looks drawn by one person beats a clever set.
5. **One next step.** Start free is always the loudest thing. Everything else is quieter.
6. **Nothing moves unless it helps.** Motion is a single fade-and-rise, once. Reduced motion shows the final state.
7. **Fast on cheap phones.** 5 font files, lazy SVGs, no video, no libraries.

## 2. Fonts (public pages only)

Decision: keep the default pair. Poppins 600 and 700 for headings, Mukta 400 and 600 for body, Kalam 400 for tiny sketch labels. Admin console and `/login` keep Inter.
Why (opened sources, see section 14): one article advises one family covering Latin and Devanagari so a later Hindi line matches; it names Poppins, Mukta and Hind as safe, clear at small sizes. Mukta and Poppins both cover Devanagari, so Hindi (deferred) needs no font change later. Risk noted: one search result calls Poppins weak for long body text, so Poppins is used only for headings (large sizes). Kalam is handwriting, so it is used only for 2 to 5 word labels at 16 px or more, never for sentences.
Files: Poppins-700, Poppins-600, Mukta-400, Mukta-600 (latin subset, `font-display: swap`) plus Kalam-400, loaded only on pages that show labelled screens (Home, Features, Attendance, Payroll). Preload Poppins-700 only. If the owner wants a hard 4-file limit, drop Kalam and write labels in Mukta 600 (decision D3). Use a `size-adjust` fallback (guide `visually-stable-font-fallbacks`) so no layout shift.
Public-only variables, in `src/styles/public.css` (not tokens.css, not `src/theme`): `--font-public-heading`, `--font-public-body`, `--font-public-sketch`. They are set on the public layout root only.

## 3. Tokens: what exists, what is new

Use only existing tokens from `tokens.css`: colours (`--color-primary`, `--color-status-done-solid`, `--color-status-scheduled-solid`, `--color-surface-page`, `--color-surface-card`, `--color-text-strong`, `--color-text-body`, `--color-text-muted`, `--color-danger`, soft backgrounds `--color-primary-soft`, `--color-status-done-bg`, `--color-status-scheduled-bg`), spacing `--space-*`, radius, shadow, motion, touch (`--touch-min` 44px), `--layout-gutter-*`. No raw hex anywhere. Danger red is for form errors only, never in art or marketing.
Notes: `--radius-pill` is 5px in this build, so do not use it for pills. Use `--radius-xl` for chips. Text on page: body copy `--color-text-body` (AA on `--color-surface-page`), muted text only for captions of 14 px or more.

**New values needed (public-only, so they live in `public.css`, built from existing tokens):**

| Name | Value idea | Why |
|---|---|---|
| `--public-max` | 75rem content width | tokens only have a 480 px app width |
| `--public-section-y` | `clamp(var(--space-12), 8vw, var(--space-20))` | section rhythm |
| `--public-h1`, `--public-h2` | fluid `clamp()` between `--font-size-3xl` and `--font-size-4xl` (H1), `--font-size-2xl` and `--font-size-3xl` (H2) | fluid heading scale |
| `--font-public-*` | font stacks | section 2 |

If the owner prefers these as real design-system tokens, the path is: add in `fenzit-app` `src/theme`, run `bun run sync:design-system` then `bun run tokens`. Never edit `tokens.css` or `src/theme` here. Recommendation: keep public-only, no theme change (matches epic criterion 6).

## 4. Type scale and spacing

| Role | Font | Size (token) | Weight | Line height |
|---|---|---|---|---|
| H1 | Poppins | `--public-h1` (36 to 48 px) | 700 | `--leading-tight` |
| H2 | Poppins | `--public-h2` (28 to 36 px) | 600 | `--leading-tight` |
| H3 | Poppins | `--font-size-xl` (22 px) | 600 | `--leading-snug` |
| Lead | Mukta | `--font-size-lg` (18 px), 20 px from 768 | 400 | `--leading-relaxed` |
| Body | Mukta | `--font-size-base` (16 px) | 400 | `--leading-normal` |
| Small | Mukta | `--font-size-sm` | 400 | `--leading-normal` |
| Eyebrow | Mukta | `--font-size-sm`, `--tracking-caps`, upper case not used (sentence case) | 600 | 1.2 |
| Sketch label | Kalam | `--font-size-lg` | 400 | 1.2 |
| Button | Mukta | `--font-size-base`, 18 px on large | 600 | 1 |

Measure: body lines at most 65 characters (`max-inline-size: 65ch`). Headings use `text-wrap: balance`, paragraphs `text-wrap: pretty`.
Spacing: stack gaps `--space-4` (inside card), `--space-6` (between elements), `--space-8` (between blocks), section padding `--public-section-y`. Gutter `--layout-gutter-mobile` (16 px), `--layout-gutter-desktop` (24 px) from 768.

## 5. Layout grid and breakpoints

Mobile first, `min-width` only, one set: base (360 and 390), 768, 1024, 1280. No 700, 720, 900, 960.
- Base: one column, 16 px gutters. 768: 8-column feel, two columns for splits and cards. 1024: 12 columns, content to `--public-max`. 1280: same width, more air.
- No horizontal scroll: media `max-inline-size: 100%`, long words `overflow-wrap: anywhere` in cards.
- `100dvh` for any full-height element (menu sheet). Safe-area insets on header, sticky bar, menu: `padding-inline: max(var(--layout-gutter-mobile), env(safe-area-inset-left))`.
- Tap targets at least `--touch-min`. Inputs 16 px text.
- Backgrounds alternate `--color-surface-page` and `--color-surface-card`. Colour bands (CTA, trial) use `--color-primary` with `--color-text-on-color`. No gradients, no patterns, no dot grids.

## 6. Section patterns

Each is a typed component with its own CSS Module (WEB-1 primitives: Section, Band, Split, Stack, Card, Eyebrow, BentoGrid, FeatureList, CtaBand).

1. **Hero.** Mobile: eyebrow, H1, lead, Start free (primary, full width), Book a demo (secondary), one-line reassurance ("No card needed. Works on the phones your team already has."), store badges row, then the screen. Desktop (1024): text left (6 cols), phone frame with real screen plus sketch strokes right (6 cols). Screen is the LCP image: `<img>` with width, height, `fetchpriority="high"`, never lazy. Phone-only: first fold at 360x640 shows H1, lead, primary button and the top of the image.
2. **Owner-problem strip.** H2 "Does this sound like your month?" Three cards (P1 to P3), each one sketch, one line in the owner's words. Stack on phone, three columns from 768.
3. **Verification demo.** H2 "Can you trust a check-in?" Split: left the sample check-in (section 11), right the S2 sketch of the office distance. The word "Sample" is always visible. Below, 4 short proofs (distance checked at the tap, fake-location flag, corrections kept with history, location only at check-in).
4. **Bento features.** 4-column bento from 1024, 2 columns from 768, 1 column on phone. Cards: 1 large (real console screen), 2 medium (real phone screen + sketch), up to 6 small (spot sketch + title + one line). Card tap area is the link to the right page. No hover-only reveals.
5. **3 steps.** Numbered 1, 2, 3 with St1 to St3 sketches. A hand-drawn dashed path joins them on 768 and up (decorative, aria-hidden). On phone, vertical list.
6. **Trial band.** `--color-primary` band. H2 "Start free for 180 days" (value from the single config constant). Three ticks in text: whole team, every feature, no card needed. Primary button on blue is inverted (`--color-surface-card` fill, `--color-primary` text). No price, no plan card.
7. **FAQ.** Native `<details name="faq">` accordion (guide `accordion`; no headings inside `summary`), summary at least 48 px high, plus sign from lucide `Plus` rotating to `Minus`-like by CSS. FAQ art E1 on the side from 1024. FAQPage JSON-LD only when text matches.
8. **Closing CTA band.** Always last before footer. Left: H2 and sentence, Start free, Book a demo, WhatsApp, phone. Right (from 768): C1 sketch. On Home it also holds the call-back form (existing action).

## 7. Header, mobile menu, footer

**Header.** Sticky, `--color-surface-card`, bottom border `--color-border-subtle`, height `--layout-app-bar-h` (56 px). No promo strip, no Startup India logo. Left: logo. Desktop (1024): nav links Features, Attendance, Salary, Pricing, then Log in (text), Book a demo (secondary), Start free (primary). Below 1024: Start free (primary, compact) and the menu button (44x44). Nav links are real pages, no `/#` hash links. Current page has `aria-current="page"` and a thicker underline stroke (a short hand-drawn underline SVG, decorative).
**Mobile menu** (guide `navbar`): one `<nav aria-label="Primary">`; the menu button uses `popovertarget` with `popover` panel (no JS toggle logic), `aria-expanded` kept in sync, panel is a full-width sheet under the header, height `100dvh` minus header, scrollable. Order: Features, Attendance, Salary, Pricing, Download the app, Book a demo, Log in; then at the bottom Start free (primary, full width) and WhatsApp and Call as two equal buttons. Light dismiss (tap outside) and Escape come with the popover; a link tap closes it (`hidePopover()` on route change). Focus returns to the button. Links stay in Tab order, no arrow-key menu roles. Motion: opacity 200 ms, none with reduced motion.
**Mobile sticky bar** (Home, Features, Attendance, Payroll, use-case pages only): after the hero leaves the viewport, a bottom bar with Start free (primary) and a WhatsApp icon button (lucide `MessageCircle`, label "Chat on WhatsApp"). Height 56 px plus safe-area; pages add equal bottom padding. Hides on the Book demo and Download pages.
**Footer.** Four columns (Product: Features, Attendance, Salary, Pricing, Download; Use cases: the 8 most visited and "All use cases"; Company: Partners, Book a demo, Data safety; Legal: Privacy, Terms, Security, Delete account). Top: a sketch strip F1, then H3 "Talk to us" with phone, email, WhatsApp. DPIIT line as text with certificate number and verify link. Social links, store badges (both). Phone: columns become 2x2, then one column below 360. No taglines about fleets or "enterprise".

## 8. CTA hierarchy

| Rank | Action | Style | Where | Goes to |
|---|---|---|---|---|
| 1 | Start free | Primary button, `--color-primary`, 48 px high | Header, hero, after each 2 sections, trial band, closing band, sticky bar | `/app/download` |
| 2 | Book a demo | Secondary (outline, `--color-primary` border) | Hero, closing band, menu | `/book-demo` |
| 3 | Chat on WhatsApp | Text button with `MessageCircle` icon, `--color-status-done-solid` icon colour only | Closing band, footer, menu, sticky bar, Book demo | `https://wa.me/919279230451` |
| 4 | Call +91 92792 30451 | Text link, `Phone` icon | Closing band, footer, menu | `tel:` |

Rules: one primary per screen; never two filled buttons side by side except inside the blue band (one inverted filled, one outline). Payroll and Data safety pages lead with Book a demo as primary (per gap analysis). WhatsApp is a contact channel only, no feature claim. "No card needed" appears under each primary only on Home hero, Pricing and trial band. Store badges (Play and App Store) show on Home hero, Download, footer.

## 9. Page wireframes (text)

Every page ends with the closing CTA band (6.8) then footer. Hero art listed by ID (section 12).

**Home `/`**
1. Hero: eyebrow "Attendance, jobs and salary", H1 "Know who came to work. Get salary right.", lead, Start free, Book a demo, badges, real owner "today" screen in phone frame, S1 behind and around it. 
2. Problem strip: P1 register at the shop, P2 leave paper notes and calls, P3 month-end memory.
3. "Know who really came to work": verification demo (6.3) with S2.
4. "Run jobs with proof": split, real job-steps screen left, S3 and S4 on the right.
5. "Leave without paper notes": S5 and real leave-approval screen.
6. "From attendance to salary": S6 into S7, link to `/payroll`.
7. Owner control and team: S9 plus "Add your team from one Excel file" (Excel upload screen).
8. "Built for many kinds of work": S19 strip, 8 trade chips link to use-case pages.
9. Trust: S10 spot, location only at check-in, one company sees only its data, DPIIT text, link to Data safety.
10. 3 steps (St1 to St3). 11. FAQ (6) with E1. 12. Closing band with call-back form and C1.

**Features `/features`** Hero S15, H1 "Everything Fenzit does, in one place", jump chips for 8 groups (same-page anchors, here allowed). Eight group sections G1 to G8, each: H2 (8 words or fewer), bento of 3 to 6 cards, real screen in groups 2, 4, 5. Closing band.

**Attendance `/attendance`** Hero S2 and real punch screen. Problem line. "Can you trust the check-in?" (sample check-in, S21 sketch map, 4 proofs). "Your day at a glance": 6 tiles, A1. "Set the rules once": A2 and a 6-item checklist. "Leave in the same place": S5, four leave types. "Month end": S6, links to `/payroll`. FAQ (E1). Closing band.

**Payroll `/payroll`** Hero S7 (calm), H1 "Month-end salary, PF and ESI, without the stress", primary Book a demo, secondary Start free. "How a month goes": 6 steps PY1 to PY6 (vertical timeline on phone, 3x2 grid from 1024). "PF in plain words" and "ESI in plain words" boxes with S8 (box design: `--color-primary-soft` background, border, a "Reviewed by" line only after sign-off). "Extra payments and your own deductions" PY7. "Every change is recorded" PY8. "Employees read payslips in their app" PY9 with real payslip screen. "You choose what employees see" S9. FAQ. Closing band.

**Pricing `/pricing`** Hero S17, H1 "Start free for 180 days", three tick lines, Start free. "What you get in the trial": 6 feature rows with lucide icons (no art). "How it works": 4 steps (St1, St2, PR3, PR4). FAQ (4). Closing band. No plan cards, no numbers except the trial constant.

**Use-case template `/<slug>`** Hero (H1 under 12 words naming the trade, lead, Start free, scene U01 to U20). "Sound familiar?" 3 problems (P1 to P3 reused, or trade text only). "How it works for you": 4 steps with St icons. "What you get": 5 to 6 items (lucide icons from matrix F-IDs). One real-screen strip (2 phone screens). FAQ (3 to 5, E1). Related pages (3 cards, small trade chips). Closing band.

**Book a demo `/book-demo`** Phone: form first (name, phone, email, company, note), then "What we will show you" (4 lines), then S13. Desktop: form right, text and S13 left. Phone, email and WhatsApp as alternatives below the form. Success state E2, error state E3 (text: what went wrong, how to fix).

**Download `/app/download`** Android: keep redirect behaviour and visible fallback badge; iPhone: App Store badge. Desktop: S12, large QR (existing `download-qr.svg`, 160x160 minimum, white quiet zone) with D2 arrow doodle, both badges, "What happens next" 3 steps (install, sign in with phone number and 4-digit code, add your team).

**Partners `/partners`** Hero S11, H1 about working together. "Who we want to talk to": PT1 installers, PT2 service companies, PT3 software resellers. "What a partner does": two lines (introduces Fenzit, helps teams get set up). One short form (uses demo kind with note field) or email and phone. No commission or programme words.

**Data safety `/data-safety`** Hero S10, two lists "What we do" (DS1) and "What you control" (DS2), sentences from the shared trust copy file only. DPIIT text. Book a demo primary. Calm: no extra art.

**Legal (privacy, terms, security, delete account)** Narrow reading layout (max 45rem), S18 small at top, sticky table of contents from 1024, text unchanged except approved lines. Delete account keeps the two-step form.

**404** Header and footer, S14 hero, H1 "We could not find that page", Go home (primary), Features link, phone line.

## 10. Real product screens and hand-drawn framing

- Source: demo company with made-up names (WEB-16), light theme, 2x, WebP, under 150 KB each. Phone frame is plain CSS: `--radius-2xl` corners, `--color-border-default` 1 px border, `--shadow-sm`, a notch-free bar. No brand device mockup. Console screens sit in a plain browser-top frame (three dots are not used; a 1 px top rule only).
- The image is never tinted, cropped through content, or covered by a stroke. Strokes live in the padding around the frame (a layer behind and beside it).
- Annotation kit (inline in the same SVG for a screen, or separate): arrow (curved, 1 head), underline, loose circle around an area (open at one end), bracket, small number badge (hand-drawn ring, number is HTML). Max 3 annotations per screen. Each annotation has an HTML label in Kalam (2 to 5 words, example "Distance is checked here"), which is real text for screen readers; the stroke SVG is `aria-hidden`.
- Colour meaning for strokes: blue = look here or tap here, green = done or verified, amber = waiting or needs a decision.
- Layout: label, arrow, then the screen. On phone, labels sit above or below the frame (no overlap); on 768 and up, labels may sit beside the frame. Arrows are placed with CSS grid and `translate`, not absolute pixel offsets, so they follow when the frame resizes.
- Alt text of each real screen describes what it shows ("Owner's today view with five people checked in"), no marketing words.

## 11. Motion rules

- Default state of everything is visible. Motion is added only inside `@media (prefers-reduced-motion: no-preference)`.
- Scroll reveal (guide `scroll-entry-exit-effects`, `motion`): sections and figures fade and rise 16 px once, 320 ms (`--motion-duration-slow`, `--motion-ease-out`), with `animation-timeline: view()` inside `@supports (animation-timeline: view())`. No JS observer, no repeat, no exit animation, no parallax, no marquee, no loops. Animate only `opacity` and `transform`.
- Draw-on strokes: only the inline Home hero S1 (paths carry `pathLength="1"`), 600 ms once on load, after the image is visible. External `<img>` SVGs do not animate.
- Hover and focus: colour or underline change in 120 ms (`--motion-duration-fast`). No hover-only information (tap-only rule).
- Sample check-in: a made-up employee dot moves in 320 ms; with reduced motion it jumps.
- Menu and FAQ: 200 ms opacity or height; none with reduced motion.
- No auto-playing video, no carousels, no counters.

## 12. Accessibility rules

- Landmarks: `header`, `nav aria-label="Primary"`, one `main`, `footer`. Skip link first. Headings in order, one H1.
- Focus: visible ring using `--color-border-focus` and `--color-ring-focus`, 2 px offset, never removed. Menu returns focus to its button.
- Contrast: AA with existing tokens; white text only on `--color-primary` or darker; amber text uses `--color-status-scheduled-fg`, green text `--color-status-done-fg`. Strokes carry no meaning alone (always with a text label).
- Illustrations: decorative art (almost all) is `<img alt="">` or inline `aria-hidden="true"`; meaningful art (marked M in section 13) is `role="img"` with a written `alt`, or sits in a `<figure>` with a visible caption. No `<text>` in SVG. No SVG `<title>` on decorative ones.
- Forms: visible labels, 16 px text, errors linked by `aria-describedby` and announced (`aria-live="polite"`), 48 px fields.
- Touch: 44 px minimum targets with 8 px gaps. Text zoom to 200 percent without clipping. Respect OS text scale.
- Sample check-in: native `<button>`, result in `aria-live="polite"`, works with keyboard, the word "Sample" is in the region label.
- Links have meaningful text ("See attendance", not "Click here"). Store badges have alt "Get it on Google Play" and "Download on the App Store".

## 13. Illustration plan: inventory (78 SVGs)

**Style card (all briefs).** Stroke-based line art, one stroke weight per drawing (about 2.5 px at target size, so it reads at 160 px), round caps and joins, wobble built into the path itself (no `feTurbulence`, no filter), no perfect circles or mirror symmetry, paper `--color-surface-page` or transparent, ink `--color-text-strong`. One accent per meaning, max two accents per drawing: blue = action, green = done or verified, amber = waiting. Light tint fills allowed (primary-soft, done-bg, scheduled-bg equivalent) used sparingly. "A confident engineer's margin sketch." Colours are written as the token's hex value in the SVG because an external SVG cannot read CSS variables; a script test checks the hex values belong to the token palette (blue `#1A56DB`, green `#06956F`, amber `#D97706`, ink `#111827`, paper `#F9FAFB`, tints from the palette). No red.
**Ban list for every brief:** emoji clones, stock glyphs, clock, perfect pin-on-circle, tick in shield, handshake, piggy bank, rupee coin stack, padlock, headset, calendar with palm tree, lightbulb, rocket, gear, globe, magnifying glass, wrench-on-gear, house-with-tick, generic "team of people holding hands".
**Process per SVG (meta rule):** fresh agent, 2 to 3 web searches on current hand-drawn illustration for that concept, study the traditional version to avoid it, invent 2 concepts, ship the freshest that reads at size. Output `FILE: <name>.svg` then raw SVG with `xmlns`, `width`, `height`, `viewBox`; no `<text>`, no prose, no fences. Validate by XML parse and size attributes; re-dispatch a broken one, never hand-patch.
**Consistency safeguard (decision D1):** research warns that sets beyond about 30 drift apart without one illustrator. So every brief also gets the style card and the first approved SVG (S2) as a reference image. The agent is still fresh-context and still invents the scene.
**Size and delivery:** H = hero 560x420 (max 12 KB); S = section 420x320 (max 8 KB); P = spot 160x160 (max 4 KB); T = strip 560x160. Home hero S1 is inlined (React component, `data-draw`); all others are files in `src/assets/illustrations/` used as `<img width height loading="lazy" decoding="async">`, except page heroes (eager, `fetchpriority="high"` only when LCP). Total illustration bytes on any page under 60 KB. A = decorative (`aria-hidden`, `alt=""`); M = meaningful (labelled).
**Accent letters:** B blue (action), G green (done or verified), A amber (waiting).

### Batch 12a core (12): Home, Features, Attendance

| ID | File | Where | Size | Soul (cliché banned beyond the list) | A or M | Accent |
|---|---|---|---|---|---|---|
| S1 | `hero-home.svg` | Home hero | H | The morning your team shows up: a shop shutter half up, people arriving along one path, trust at the door. No clock, no tick | M | B path, G arrivals |
| S2 | `office-distance.svg` | Home 3, Attendance hero | H | An invisible, uneven fence around your shop that only people truly there can step into: dotted wobbly boundary, one figure inside, one just outside. No circle, no pin | M | B fence, G inside |
| S3 | `job-journey.svg` | Home 4, Features | S | A job's trip from a phone call to a signature in three moments (call, work, signed). No clipboard, truck | M | B, G final |
| S5 | `leave-note.svg` | Home 5, Attendance | S | A day off asked for and answered: a note passes between two people and a quiet answer returns, no paper chit lookalike. No calendar, beach | M | A waiting, G answered |
| S6 | `month-closing.svg` | Home 6, Attendance end | S | The month closing itself: loose daily marks gather into one tidy page. No grid, bar chart | M | G page, B marks |
| S15 | `hero-features.svg` | Features hero | H | Everything in one place: a workbench with tools laid out in order of a day (set up, see, leave, jobs, pay). No gear, grid of icons | A | B |
| P1 | `problem-register.svg` | Home 2, use cases | P | The paper register at the shop counter, names crossed, nobody sure. No book-and-pen stock | A | A |
| P2 | `problem-chits.svg` | Home 2, use cases | P | Leave arriving as scraps, calls and messages piling on one desk | A | A |
| P3 | `problem-memory.svg` | Home 2, use cases | P | The owner at month end trying to remember days, thought-bubble of loose dots. No head-with-gear | A | A |
| St1 | `step-download.svg` | Home 10, Pricing, Download | P | An app arriving in a pocket. No phone-with-arrow | A | B |
| St2 | `step-signin.svg` | Home 10, Pricing, Download | P | A phone number and four small dots becoming a door that opens. No keypad | A | B |
| St3 | `step-team.svg` | Home 10, Pricing, Download | P | A team list filling in, names appearing one by one. No group of identical avatars | A | G |

### Batch 12b salary, control and feature groups (25)

| ID | File | Where | Size | Soul | A or M | Accent |
|---|---|---|---|---|---|---|
| S4 | `proof-receipt.svg` | Home 4, Features | S | A photo corner and a signature line as receipts for the work. No camera | M | G |
| S7 | `hero-salary.svg` | Payroll hero, Home 6 | H | Pay that is right because the days are right: days on one side, an envelope of pay on the other, one line joining them. No wallet, coins, rupee sign | M | G, B |
| S8 | `pf-esi-box.svg` | Payroll boxes | S | Small amounts set aside each month so care is there later: a box filling with steady drops, a small cross for health. No piggy bank, shield | M | G |
| S9 | `owner-switches.svg` | Home 7, Payroll, Features | S | Switches that decide what your team sees: three sliders on a notice board. No gear | M | B |
| S19 | `strip-trades.svg` | Home 8 | T | Many kinds of work in one street: eight small trade objects along a line (ordinary tools of the trade, no wrench-on-gear) | A | B |
| S20 | `employee-pocket.svg` | Home 7, Features G7 | P | The employee's day lives in their pocket, one calm card, not a tracker | A | B |
| A1 | `day-glance.svg` | Attendance | P | Six small tiles of the day laid out like pocket cards on a table | A | G |
| A2 | `rules-once.svg` | Attendance | P | Rules written once on a board and left alone | A | B |
| PY1 | `pay-step1.svg` | Payroll steps | P | Attendance and leave already on file, quiet stack of day marks | A | G |
| PY2 | `pay-step2.svg` | Payroll steps | P | Fenzit works out each person's salary: a line of small bundles being tallied | A | B |
| PY3 | `pay-step3.svg` | Payroll steps | P | You check and approve: one hand-drawn stroke of agreement on a page edge (not a tick-in-shield) | A | A |
| PY4 | `pay-step4.svg` | Payroll steps | P | You lock the month: a page folded and tied with string. No padlock | A | G |
| PY5 | `pay-step5.svg` | Payroll steps | P | Files leaving the page: Excel sheet and ESI file as two sheets sliding out | A | B |
| PY6 | `pay-step6.svg` | Payroll steps | P | Payslip arriving in an employee's pocket | A | G |
| PY7 | `pay-extras.svg` | Payroll | P | Extra payments and your own deductions as small coins of different sizes joining and leaving one stack of days. No coin stack | A | B |
| PY8 | `pay-history.svg` | Payroll | P | Every change leaves a footprint: a trail of small marks on a page | A | A |
| PY9 | `pay-payslip.svg` | Payroll | P | A payslip held up to read, one line underlined | A | G |
| G1 | `grp-setup.svg` | Features group 1 | P | Setting up your team: shutters rolling up, sign being hung | A | B |
| G2 | `grp-day.svg` | Features group 2 | P | Seeing your day: a window opening onto the shop floor | A | G |
| G3 | `grp-leave.svg` | Features group 3 | P | Time and leave: hours as a stretch of rope with knots | A | A |
| G4 | `grp-jobs.svg` | Features group 4 | P | Jobs with proof: a path with a stamped end | A | G |
| G5 | `grp-pay.svg` | Features group 5 | P | Pay salary: envelope open, days beside it | A | G |
| G6 | `grp-records.svg` | Features group 6 | P | Records and downloads: sheets stacked, one pulled out | A | B |
| G7 | `grp-employees.svg` | Features group 7 | P | For your employees: one pocket, one card | A | B |
| G8 | `grp-safe.svg` | Features group 8 | P | Safe by design: each company in its own room (no padlock) | A | G |

### Batch 12c page extras (21)

| ID | File | Where | Size | Soul | A or M | Accent |
|---|---|---|---|---|---|---|
| S10 | `hero-data.svg` | Data safety hero, Home trust | H | Each company behind its own door in a row of doors, yours has your name chalked (no letters). No padlock, shield | M | G |
| S11 | `hero-partners.svg` | Partners hero | H | A toolbox being passed hand to hand along a line of workers. No handshake | A | B |
| S12 | `hero-download.svg` | Download hero | H | An app arriving in a pocket, shop lights behind. No phone-with-arrow | A | B |
| S13 | `hero-demo.svg` | Book demo | H | Two people at a table with one phone between them, one pointing. No headset | A | B |
| S14 | `hero-404.svg` | 404 | H | A lost route that finds its way back: a path doubling back to a door. No broken-robot | A | B |
| S17 | `hero-pricing.svg` | Pricing hero | H | A long calm road with no toll gates, 180 steps felt not counted (no digits). No price tag, gift | A | B, G |
| S18 | `hero-legal.svg` | Legal pages | P | An open page with a plain pen resting on it. No scales of justice | A | B |
| S21 | `sample-office.svg` | Attendance and Home sample check-in | S | A top-down sketch of a shop and a loose boundary for the made-up employee to move across (the dot is HTML). No map pin | A | B |
| E1 | `faq-question.svg` | FAQ blocks | P | A shopkeeper leaning over the counter asking, a short answer coming back. No question mark | A | B |
| E2 | `form-sent.svg` | Form success | P | A note posted and the post box lid closing. No tick | A | G |
| E3 | `form-retry.svg` | Form error | P | A note slipping from the hand, a gentle second try. No sad face | A | A |
| C1 | `cta-door.svg` | Closing band | S | The shop door opening on the morning. No arrows | A | B |
| F1 | `footer-street.svg` | Footer strip | T | A sketched street of small shops, lights on | A | A |
| D2 | `download-scan.svg` | Download QR | P | A loose curved arrow toward a QR frame, with a little phone | A | B |
| PT1 | `partner-installer.svg` | Partners | P | The installer on a ladder with a lead-in coil. No hard hat | A | B |
| PT2 | `partner-service.svg` | Partners | P | A service company: a van-less team at a doorstep with bags | A | B |
| PT3 | `partner-reseller.svg` | Partners | P | The reseller: one shopfront with many small boxes on its shelf | A | B |
| PR3 | `step-trial.svg` | Pricing | P | Using everything with your whole team: a table with all the tools out | A | G |
| PR4 | `step-price-call.svg` | Pricing | P | A call or note arriving before the trial ends, a calm bell-less phone | A | A |
| DS1 | `data-what-we-do.svg` | Data safety | P | We keep each company's records in its own drawer | A | G |
| DS2 | `data-what-you-control.svg` | Data safety | P | You hold the keys to who sees what: hand-drawn key-less switches | A | B |

### Batch 12d use-case scenes (20, hero size S 420x320 each, all A, accent B for the tool in use and G for the finished result)

Each brief names real trade objects and bans the stock object. Files `uc-<slug>.svg`.

| ID | Slug | Soul (trade objects) | Banned stock |
|---|---|---|---|
| U01 | employee-attendance-app | People arriving through a shop door onto a loose floor line | clock, ticks |
| U02 | geofencing-attendance | A uneven fence around a small office, two figures at the edge | pin, circle |
| U03 | leave-management | A desk with a note tray and one note leaving | calendar |
| U04 | field-job-tracking | One employee, three stops on a path, stamp at each | map route with pins |
| U05 | employee-tracking | A day's walk as a single wobbly line through three doors | live map, radar |
| U06 | service-business | A counter with a job board of small cards | briefcase |
| U07 | ac-service | A split-AC unit on a wall, a ladder, a gauge set | wrench-on-gear |
| U08 | appliance-repair | A washing machine panel open, loose screws in a dish | wrench |
| U09 | cctv-installation | A camera on a pole bracket, cable running down a wall | eye, shield |
| U10 | cleaning-services | A mop bucket, trolley and a bright floor patch | sparkle |
| U11 | collection-agent | A bag, a receipt book and a doorstep stop | coin stack |
| U12 | delivery-tracking | A parcel passing hands at a gate | truck, pin |
| U13 | electrician | A switchboard open, a tester screwdriver, coiled wire | lightning bolt, bulb |
| U14 | facility-management | A building floor-plan sketched with a care round line | building icon |
| U15 | it-amc | A desk PC, router, and a service sticker date (no digits) | server rack |
| U16 | pest-control | A sprayer by a doorway, a checked corner | bug icon |
| U17 | plumber | A basin trap opened under a sink, a bucket | wrench, droplet icon |
| U18 | salon-at-home | A kit bag opened on a living-room table, a mirror | scissors-and-comb icon |
| U19 | solar-installation | Panels on a flat roof with a person carrying one | sun icon |
| U20 | water-purifier-service | A purifier unit with its filter being swapped | drop icon |

### Counts for John (resize WEB-12)

| Slice | Count | Hero H | Section S/T | Spot P |
|---|---|---|---|---|
| 12a core | 12 | 3 | 3 | 6 |
| 12b salary, control, groups | 25 | 1 | 4 | 20 |
| 12c page extras | 21 | 6 | 3 | 12 |
| 12d use cases | 20 | 0 | 20 | 0 |
| **Total** | **78** | **10** | **30** | **38** |

Heroes and sections ahead of spots in each slice. Epic had 14 base plus 6 families (about 20); now 78. Suggest WEB-12 splits into five dispatch waves: 12a (blocks Home, Features, Attendance), 12b-1 (S4, S7, S8, S9, S19, S20, A1, A2, PY1 to PY9), 12b-2 (G1 to G8), 12c-1 (page heroes S10 to S18), 12c-2 (E, C, F, D, PT, PR, DS, S21), 12d (20 scenes, parallel). Each wave gets its own acceptance check (XML parse, no `<text>`, no filter, size under budget, reads at 160 px, hex values in palette, alt text from this spec). Launch can ship after 12a plus the heroes; spots may use lucide icons as a temporary stand-in and be swapped (no page rework).
Alt text is written by Sally per M item at build time (one sentence, what it shows, no claims). Decorative items need none.

## 14. Research (only pages I opened)

| Source | Taken | Deliberately avoided |
|---|---|---|
| https://staffhisab.in/ | Closest buyer. Primary plus secondary CTA pair (trial and demo), "no card needed" line under CTA, trade tiles ("who uses"), a FAQ near the end, closing CTA repeating the hero pair | Ratings, client logos, stats, emoji icons, price card, mixed numbers (500+ vs 1,000+ shows how number drift costs trust) |
| https://vyaparapp.in/ | Short plain sentences in everyday phrasing ("Internet down? No problem"), 4-step setup, business-type list, FAQ accordion | Popups and exit forms, 18-section length, store-rating and user-count claims, native-script language labels (Hindi deferred) |
| https://khatabook.com/ | Store badges as the hero action, same download row repeating, setup in three steps, paper versus digital framing as a problem strip, mobile-first screens with chat-style bubbles | Hinglish copy (no Hindi words rule), review embeds, city counts |
| https://okcredit.in/ | Nothing. The page came back empty | n/a |
| https://www.zoho.com/payroll/ | Trial and demo pair repeated at the bottom, real screens (dashboard, employee portal, mobile) shown together, a separate compliance block listing PF and ESI | Announcement bar and banners, AI-led hero, no stated trial terms (we state them), compliance without plain-words explanation (our PF and ESI boxes fill that gap) |
| https://www.greythr.com/ | Secondary "Book a demo" next to a free-account button | "Hire-to-retire" enterprise wording, role cards for CIO and CHRO, stats band, price challenge banner |
| https://getillustrations.com/blog/hand-drawn-illustration-ai-era-2026/ | One stroke weight per set, visible wobble in the path (no filter), 2 to 4 colours, paper-like ground, same wobble across the set, use on hero and a few high-impact moments | Its warning that hand-drawn can look wrong in high-trust topics: handled by calmer art on Payroll, Data safety and legal pages, and real screens kept clean. Its warning about sets over about 30 drifting: handled by the style card and reference SVG (D1) |
| https://www.aydesign.ai/blog/modern-saas-landing-page-design-patterns-2026 | Live product preview in the hero, one repeating section grammar, illustration as a visual break between dense sections, dense sections collapse to one column, animated demos become a static sequence on reduced motion | Named testimonials (none exist), loops and scroll-driven canvases on mobile |
| https://www.graphicdesigncourses.in/blog/font-pairing/ | One family covering Latin and Devanagari; Poppins, Mukta and Hind clear at small sizes; set Devanagari a little larger later | Its poster context; not specific to web |
| https://fonts.google.com/specimen/Mukta | Nothing. The page is script-rendered and gave no data | n/a |
| Research F (`research/F-internet-research.md`, John's team) | Pattern list for Keka, Razorpay, Connecteam, Jobber, Homebase, Deputy, font licences (OFL) and Devanagari support. I did not open Keka, Razorpay, Connecteam, Jobber, Homebase or Deputy myself this session | Logo walls, ratings, price in hero (John's rule), WhatsApp-as-promise lines beyond contact |
| Web searches (snippets only, pages not opened) | Kalam: ITF-designed, OFL, Devanagari and Latin, weights 300, 400, 700. Poppins as body is disputed, so heading only | n/a |
| Local `modern-web-guidance` guides (the `bunx` CLI could not reach its package host from the sandbox, so I read the installed guide files directly under `.claude/skills/modern-web-guidance/guides/`) | `ui-components/navbar` (popover menu, one nav tree), `ui-components/accordion` (`details name`), `ui-behaviors/scroll-entry-exit-effects` and `ui-behaviors/motion` (view timeline, opacity and transform only), `performance/deliver-optimized-decorative-images` (LCP caution: use `<img>` for the hero), `visual-design/visually-stable-font-fallbacks` (named, not read in full: Amelia retrieves it at WEB-1 plan time) | `navigation-drawer` (scroll-snap drawer is heavier than needed), cross-document view transitions (not adopted) |

Guide IDs to record in plans: `navbar`, `accordion`, `scroll-entry-exit-effects`, `motion`, `deliver-optimized-decorative-images`, `visually-stable-font-fallbacks`. Amelia re-runs `search` and `retrieve` at each plan.

## 15. Decisions needed from the owner

- **D1.** Give every SVG agent the style card plus the approved S2 as a reference image (still fresh context, still original scene). Recommended yes, to keep 78 drawings in one hand.
- **D2.** 78 SVGs is a big set. Ship after 12a plus all page heroes (about 25) with lucide stand-ins for spots? Recommended yes.
- **D3.** Keep Kalam as a fifth font file (labels only, 4 pages), or drop to the 4-file budget and write labels in Mukta 600? Recommended keep Kalam.
- **D4.** Sticky mobile bar with Start free and WhatsApp on the main pages. Recommended yes.
- **D5.** Keep new layout values (`--public-max`, fluid heading sizes) public-only in `public.css`, no theme change. Recommended yes.
