---
status: draft
updated: '2026-12-02'
product: Fenzit Operations Console — Settings → Profile
designSystem: Fenzit Design System (fenzit-web tokens, generated from fenzit-app theme)
---

# DESIGN — Settings → Profile

## Brand & Style

Calm operational confidence. This is the one page in the console that is about *the person reading it*, not about a dataset — so it gets more air, a warmer surface and a clear identity anchor, while staying inside the same console grammar (Inter, hairline borders, soft cards, indigo action, no gradients-as-decoration).

Three rules:

1. **The person first.** A hero block answers "who am I here?" before any form appears (photo, name, role, employee code, company).
2. **Editable and locked never look alike.** Editable fields are inputs on white; locked facts are a quiet metadata sheet on a sunken surface with one lock explanation per section, not six dead inputs.
3. **One decision per card.** Each card owns one mental model and one Save. No page-wide save bar, no cross-card dirty state.

Visual temperature rises only where identity lives: the hero uses a soft indigo tint and the avatar ring; everything below is neutral.

## Colors

All values come from `src/styles/tokens.css`; no new colours.

| Role | Token | Use |
|---|---|---|
| Page | `--color-surface-page` `#F9FAFB` | Content background |
| Card | `--color-surface-card` `#FFFFFF` | Editable cards |
| Sunken | `--color-surface-sunken` `#F3F4F6` | Locked facts sheet, payroll sheet, logo well |
| Primary | `--color-primary` `#1A56DB` | Save buttons, tab underline, links, avatar ring |
| Primary soft | `--color-primary-soft` `#EFF4FE` | Hero tint, focus ring backing |
| Text strong | `--color-text-strong` `#111827` | Names, values |
| Text muted | `--color-text-muted` `#4B5563` | Labels, helper lines |
| Text disabled | `--color-text-disabled` `#9CA3AF` | Locked values, empty values |
| Border subtle | `--color-border-subtle` `#E5E7EB` | Card borders, dividers |
| Border focus | `--color-border-focus` `#1A56DB` | Input focus |
| Success | `--color-success` `#06956F` | Saved confirmation, Active pill |
| Danger | `--color-danger` `#C92A2A` | Field errors, Remove |

No colour carries meaning alone: locks pair a glyph with text, status pairs a pill with a word, errors pair a red border with a message.

## Typography

Inter throughout; tokens from `--font-size-*` and `--font-weight-*`.

| Element | Size / weight | Notes |
|---|---|---|
| Page title "Settings" | `--font-size-3xl` / 700 | Existing console h1 |
| Hero name | `--font-size-2xl` / 600 | Truncates at one line on mobile |
| Card title | `--font-size-lg` / 600 | `SectionCard` heading |
| Card subtitle | `--font-size-sm` / 400, muted | One line, ends with a full stop |
| Field label | `--font-size-sm` / 500 | Always visible, never placeholder-only; on the Profile form it notches into the field's top border (`TextInput` `variant="floating"`), the same grammar as the mobile app |
| Field value | `--font-size-base` / 400 | 16px minimum inside inputs |
| Locked label | `--font-size-xs` / 500, muted | Uppercase-free |
| Locked value | `--font-size-sm` / 500 | Strong for the value, muted for the label |
| Helper / reason | `--font-size-xs` / 400, muted | "Used to sign in", "Ask your admin" |
| Tab label | `--font-size-sm` / 500 | Existing `Tabs` |

No letter-spacing except the existing eyebrow caption style. Numbers and identifiers (PAN, IFSC, account, UAN) set in `font-variant-numeric: tabular-nums`.

## Layout & Spacing

- Content column: `max-width: 880px`, centred in the console content area; page gutter `--layout-gutter-mobile` 16px, `--layout-gutter-desktop` 24px.
- Vertical rhythm: hero → `--space-6` → cards at `--space-4` gaps; card padding `--space-5` desktop, `--space-4` mobile; card head to body `--space-4`.
- Field grid: one column under 720px; two equal columns at 720px+; a full-width field spans both. Column gap `--space-4`, row gap `--space-4`.
- Locked facts sheet: two columns at 560px+, single column below; rows `--space-3` apart; hairline dividers between rows on mobile only.
- Logo row: 104px well + `--space-5` + fields; stacks to full width under 560px.
- Hero: avatar 80px desktop / 64px mobile; padding `--space-6` desktop, `--space-4` mobile; sections align top.
- Touch targets ≥44px; inputs 44px tall; Save buttons 40px desktop, 44px mobile.
- Bottom padding `--space-12` so the last card never hugs the viewport edge.

## Elevation & Depth

- Cards: `--shadow-xs` + 1px `--color-border-subtle`; no shadow stacking.
- Hero: no shadow; a `--color-primary-soft` band with a 1px border and the avatar ring carries the lift.
- Sheets (locked/payroll): flat sunken surface, no shadow — they read as "paper", not as another card.
- Focus: 2px `--color-border-focus` ring with 2px offset; never remove the outline.
- The Stitch reference may show heavier shadows; the tokens win.

## Shapes

- Cards `--radius-lg` (14px); inputs and buttons `--radius-md` (10px); sunken sheets `--radius-md`; logo well `--radius-lg` with a dashed `--color-border-default` border.
- Avatar: circle, 2px white ring + 1px `--color-primary-soft` outer ring.
- Pills (status, "Owner only", "Read-only"): `--radius-pill`, `--font-size-xs`, 500 weight.
- Chips (business types): `--radius-pill`, 36px tall, checkbox semantics — selected uses `--color-primary-soft` + primary border.

## Components

- **Settings tabs** — reuse `Tabs` exactly; Profile is the second tab for owners, the first (bare address) for everyone else.
- **Identity hero** — new, Profile-only: the avatar is the control (hover/focus scrim with a pencil and "Change photo"; a persistent pencil badge when the device cannot hover), name, `role · EMP-014`, company line, and the file rule under the avatar. A right-aligned aside carries "Member since {date}" and the owner's "View employee record" action; a masked dot grid (`aria-hidden`, `pointer-events: none`) gives the right side texture without an asset. No card title; it is the page's person.
- **Editable card** — `SectionCard` shell (title, optional subtitle, body) + a footer row with the primary Save (disabled until dirty) on the right and a quiet saved/error line on the left. Every text and date field uses the floating label (the label sits on the input border), consistently across the identity, personal and company cards.
- **Locked facts sheet** — new: a sunken block with a header line "Managed by your company admin" + lock glyph; rows of label/value; phone row shows the country flag; no inputs.
- **Payroll sheet** — a `<details>` block inside the work card: summary "Payroll details · Read-only · 6 on record", body rows in the same sheet grammar, each with "Ask your admin" as the only affordance.
- **Logo field** — dashed well, 104px; empty shows "Add logo" inside; filled reveals the same scrim-plus-pencil on hover/focus (pencil badge without hover); the helper sits under it and Remove stays a text action; beside it a miniature sidebar preview ("Your logo in the console") so the effect is visible before saving.
- **Business-type chips** — native checkboxes visually as chips; at least one required; error line under the group.
- **Toast** — existing `toastStore` success/error, one at a time.

## Do's and Don'ts

**Do**
- Put the person's identity before their settings.
- Keep every label visible; use native `type="email"`, `type="date"`, `autocomplete` values.
- Show locked values as readable text with one reason per section.
- Keep Save local to the card and disabled until something changed.
- Show the logo's real effect (sidebar preview) where the owner sets it.
- Use `--space-*` tokens only; verify at 360, 390, 768, 1280.

**Don't**
- Don't use disabled inputs for facts that are not form data.
- Don't invent a completeness score or fake "Verified" badges — there is no verification.
- Don't add a global save bar, auto-save on blur, or a modal for editing.
- Don't introduce raw hex, new shadows, gradients, illustrations or icon styles outside lucide.
- Don't show a success state before the server confirms.
