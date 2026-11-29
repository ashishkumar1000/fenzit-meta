# Fenzit Console — design system

The operations console for Fenzit: field-service companies in India, run by an
owner who is often on a phone between site visits and on a laptop in the
evening. The console is where they trust numbers: who is on the team, who is
paid, who is late. It should read like a well-kept ledger, not a dashboard demo.

This document refreshes the console's layout grammar and component treatment.
The palette and the type family are the product's existing ones and do not
change; what changes is hierarchy, density and how a screen is composed.

## Design principles

1. **One bold element per screen.** The primary action or the single number
   that matters. Everything around it stays quiet.
2. **Dense where the data is, open where the decisions are.** Tables and lists
   earn their tight line-height; the space above and below a decision is wide.
3. **Every state is visible without hovering.** A problem is a mark on the row
   and a sentence available by tap or focus — never a hover-only tooltip.
4. **Say what happens next.** The screen always answers: what do I do now, and
   what will change when I do it.
5. **Numbers are tabular.** Counts, amounts and dates line up in columns.
6. **No decoration.** No gradient washes, no identical rounded cards in a row,
   no all-caps eyebrows, no emoji, no arrows on every link.

## Palette (fixed — from the product tokens)

| Role | Hex | Use |
|---|---|---|
| Primary | `#1A56DB` | the one primary action, focus ring, active tab underline |
| Primary hover / active | `#1645B2` / `#163C92` | button states |
| Primary soft | `#EFF4FE` | selected filter, inline highlight |
| Page surface | `#F9FAFB` | app background |
| Card | `#FFFFFF` | the working surface |
| Sunken | `#F3F4F6` | table header, inert wells, grouped rows |
| Text strong | `#111827` | headings, names, numbers |
| Text body | `#374151` | body copy |
| Text muted | `#4B5563` | secondary labels, helper text |
| Border subtle / default | `#E5E7EB` / `#D1D5DB` | hairline rules, inputs |
| Success | `#06956F` on `#E9F8F3` | ready, done |
| Warning | `#D97706` on `#FEF6EB` | worth a look, does not block |
| Danger | `#C92A2A` on `#FEF2F2` | blocks the action |
| Neutral chip | `#4B5563` on `#F3F4F6` | metadata, skipped |

Colour is never the only signal: every status carries a word or an icon beside
it.

## Type

Inter. Body 14 px / 1.5; dense table text 13 px; small labels 12 px; section
title 16 px semibold; page title 24 px semibold; the one large number on a
result screen 28 px semibold. Tabular numerals for counts and dates. Sentence
case everywhere, including buttons ("Download template", "Import 7 employees").

## Space, radius, elevation

4 px grid: 4, 8, 12, 16, 20, 24, 32, 40. Radii: 6 px inputs and chips, 10 px
buttons and cells, 14 px cards, 28 px sheets. One shadow only, on things that
float (dialog, sticky bar): `0 8px 24px rgba(17,24,39,0.12)`. Cards are flat
with a 1 px `#E5E7EB` border.

## Layout

A fixed left icon rail (72 px collapsed, 240 px expanded with labels) and a
content column that maxes at 1200 px with 24 px gutters. The page opens with a
header: title, one line of context, and the primary action on the right. Below
it, sections stack with 24 px between them; a section is a card with a 16 px
header row and no shadow.

On phones (below 768 px) the rail becomes a top bar with a menu button, the
content column takes the full width with 16 px gutters, and the primary action
in a page moves to a sticky bottom bar that respects the safe area.

## Components

- **Button**: primary filled `#1A56DB`, secondary 1 px bordered white,
  ghost text-only, danger text `#C92A2A`. Height 40 px (44 px on touch),
  10 px radius, icon at 16 px with 8 px gap.
- **Chip / filter**: 32 px tall, 6 px radius, sunken when idle, primary-soft
  with a primary border when selected, the count in tabular numerals after the
  label. Status chips use the success / warning / danger / neutral pairs.
- **Table**: header on `#F3F4F6`, 40 px tall, 12 px uppercase-free labels in
  `#4B5563`; rows 44 px (56 px when a cell holds a message), hairline
  `#E5E7EB` separators, no vertical rules, no zebra stripe except a faint
  hover tint `#F9FAFB`. The name column is pinned and 200 px wide. A cell with
  a problem shows its value plus a 6 px status mark; the message opens below
  the header row of that row only while focused, never as a permanent input.
- **Inline editor**: appears only for the cell being fixed, 32 px tall, 1 px
  primary border with a 3 px `#BFD0FB` ring; Enter saves, Escape cancels, and
  the row returns to its resting state on save.
- **Summary band**: the counts (total / ready / warnings / errors) as four
  segments separated by hairlines, numbers 20 px semibold tabular, labels
  12 px muted. It is not four identical cards.
- **Sticky action bar**: at the bottom of a long review, flat white with a top
  hairline, holding the consequence sentence ("3 rows with errors will be
  skipped"), the secondary download, and the primary action.
- **Dialog / sheet**: 28 px radius, 32 px padding, title 16 px semibold, one
  sentence of body, actions right-aligned on desktop and stacked on phones.
- **Progress**: a single 6 px track in `#E5E7EB` with a primary fill, the
  counters beside it in tabular numerals, never a spinner alone.
- **Empty state**: one sentence of what this is for, one action, no illustration
  of a box.

## Motion

One reveal per page: content fades up 8 px over 180 ms with an ease-out. Row
messages expand over 140 ms. Everything disables under
`prefers-reduced-motion`.

## Accessibility

WCAG 2.2 AA. Focus ring 3 px `#BFD0FB` outside a 1 px primary border on every
interactive element. Touch targets 44 px minimum, inputs 48 px. Contrast 4.5:1
minimum for body text. The table is a real table with row and column headers;
each fixable cell is a button whose accessible name says the column, the row
and the status.
