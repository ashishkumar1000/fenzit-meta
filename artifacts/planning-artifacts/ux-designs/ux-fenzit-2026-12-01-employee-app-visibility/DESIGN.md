---
status: final
updated: 2026-12-01
name: Fenzit Console — Employee app availability
description: The owner's Settings surface for deciding what the employee app shows. An extension of the Fenzit design system, not a new identity.
colors:
  primary: "var(--color-primary) #1A56DB"
  primaryHover: "var(--color-primary-hover) #1645B2"
  primarySoft: "var(--color-primary-soft) #EFF4FE"
  page: "var(--color-surface-page) #F9FAFB"
  card: "var(--color-surface-card) #FFFFFF"
  sunken: "var(--color-surface-sunken) #F3F4F6"
  textStrong: "var(--color-text-strong) #111827"
  textBody: "var(--color-text-body) #374151"
  textMuted: "var(--color-text-muted) #4B5563"
  textDisabled: "var(--color-text-disabled) #9CA3AF"
  borderSubtle: "var(--color-border-subtle) #E5E7EB"
  borderDefault: "var(--color-border-default) #D1D5DB"
  success: "var(--color-success) #06956F"
  warning: "var(--color-warning) #D97706"
  danger: "var(--color-danger) #C92A2A"
  info: "var(--color-info) #1A56DB"
typography:
  body: "var(--font-size-base) / var(--leading-normal) / var(--font-weight-regular)"
  bodySmall: "var(--font-size-sm) / var(--leading-snug) / var(--font-weight-regular)"
  label: "var(--font-size-sm) / var(--leading-snug) / var(--font-weight-medium)"
  rowTitle: "var(--font-size-base) / var(--leading-snug) / var(--font-weight-semibold)"
  pageTitle: "var(--font-size-2xl) / var(--leading-tight) / var(--font-weight-bold)"
  sectionTitle: "var(--font-size-lg) / var(--leading-snug) / var(--font-weight-semibold)"
  meta: "var(--font-size-xs) / var(--leading-snug) / var(--font-weight-regular)"
rounded:
  control: "var(--radius-md) 10px"
  card: "var(--radius-lg) 14px"
  switchTrack: "var(--radius-xl) 20px"
  pill: "var(--radius-pill)"
  sheet: "var(--radius-2xl) 28px"
spacing:
  xs: "var(--space-1) 4px"
  sm: "var(--space-2) 8px"
  md: "var(--space-3) 12px"
  lg: "var(--space-4) 16px"
  xl: "var(--space-6) 24px"
  xxl: "var(--space-8) 32px"
  gutterMobile: "var(--layout-gutter-mobile) 16px"
  gutterDesktop: "var(--layout-gutter-desktop) 24px"
  touchMin: "var(--touch-min) 44px"
  touchComfort: "var(--touch-comfort) 48px"
components:
  switch:
    track: "40px x 22px, radius-xl, border-default when off, primary when on"
    knob: "16px circle, card white, 3px inset, 150ms motion-ease-standard"
    focus: "2px --color-border-focus outline, 2px offset"
    disabled: "opacity 0.45, cursor not-allowed, reason shown in text"
  componentRow:
    layout: "icon 20px, title + description stack, trailing switch, min-height 64px"
    divider: "1px --color-border-subtle, inset to the title column"
  overrideChip:
    on: "--color-primary-soft background, --color-primary text"
    off: "--color-surface-sunken background, --color-text-muted text"
    inherit: "transparent background, --color-border-default border, --color-text-muted text"
  settingsTabStrip:
    layout: "horizontal links, 44px tall, underline on the current tab"
    current: "2px --color-primary bottom border plus --color-text-strong"
  overrideSheet:
    width: "min(560px, 100vw) on desktop, full-height full-width under 768px"
    header: "title, one-line subtitle, close button 44px"
    rows: "person, code, tri-state control, inline save state"
  profileBlock:
    layout: "heading, one-line explanation, seven rows, footer link to Settings"
---

# Fenzit Console — Employee app availability

## Brand & Style

This is the Fenzit console, and it must look like the rest of it: flat surfaces, one blue accent, calm greys, no decoration that does not carry meaning. The screen's job is to make a consequential decision easy to read — "what will my people see?" — so hierarchy is doing the work, not colour or iconography.

The one place it earns a little weight is the component list: each row is a real switch with a real consequence, and the row must read as one unit (name, what disappears, the switch). Everything around it stays quiet.

No gradients, no illustration, no emoji. Icons come from `lucide-react` at the same version as the app.

## Colors

Colour is used for state only.

- **Primary** marks an on switch and the current tab. It never fills a whole card.
- **Muted** carries the consequence line under each component name. The name is strong; the consequence is quiet.
- **Warning** appears once, in the Your team row, when turning it off would hide approvals from a manager with reports. It is a note, not a blocking dialog.
- **Danger** is not used. Nothing here is destructive: every change is reversible.
- **Success** confirms a save in place, with a check and a short sentence, and then fades. No toast for a routine switch.

Contrast: the muted consequence line must clear 4.5:1 on white. `--color-text-muted` does; do not reach for a lighter grey.

## Typography

Inter, as everywhere else. Page title 2xl/bold, the tab label sm/medium, component names base/semibold, consequence lines sm/regular in muted, override counts xs in muted. No all-caps eyebrows, no letter-spaced section labels.

Sentence case everywhere: "Employee app", "Apply for leave", "2 people have their own setting".

## Layout & Spacing

- Page gutter: 16px under 768px, 24px above.
- Content column: single column, max 720px. The component list does not stretch to a wide desktop; a 720px column keeps the switch near the text it belongs to.
- Section rhythm: 32px between the page header, the component card and the exception card; 16px between rows; rows are 64px minimum with 12px vertical padding.
- The override sheet is `min(560px, 100vw)` on desktop and a full-height sheet under 768px.
- Touch targets are 44px minimum; the switch itself sits inside a 44px hit area even though the track is 22px tall.

## Elevation & Depth

Cards use `--shadow-sm` and a 1px `--color-border-subtle`; the sheet uses `--shadow-sheet` over a scrim. Nothing else floats. The page background stays `--color-surface-page`.

## Shapes

Controls 10px, cards 14px, sheet 28px, pills/badges `--radius-pill`, switch track 20px (a full round on a 22px track). No square corners, no circles except the switch knob and the status dot.

## Components

- **Switch** — a 40×22 track with a 16px knob; `role="switch"`, `aria-checked`, an accessible name that includes the component ("Apply for leave, on"). It saves on flip with an in-place pending state (track dims, knob holds), and reverts with a message if the save fails. The web app has no shared switch today; this one is lifted from `LeaveTypeEditor` into `features/admin/components/Switch.tsx`.
- **Component row** — icon in a soft tinted square, name, consequence line, then the switch. The row is not a link; only the switch and the "Manage" action are interactive. The whole row is 44px-plus tall.
- **Override chip** — "Company" / "On" / "Off" beside a person. It tells the owner where a value comes from without making them open anything. The row's override count is a shortcut when it is above zero and plain text when it is zero; the labelled "Manage" action sits beside it.
- **Settings tab strip** — the house `Tabs` component: real links, `aria-current="page"`, underlined current tab, horizontally scrollable on a phone. Not `role="tablist"` (the platform guide forbids ARIA tabs for page navigation).
- **Override sheet** — side sheet on desktop, full sheet on a phone. Search field, a roster of non-owner members, each with a three-way control (Company / On / Off). Saving one row never closes the sheet.
- **Profile block** — the second door: the same seven rows for one person, with a footer link to Settings.

## Do's and Don'ts

- Do show the consequence in plain words ("Their Payslips row disappears").
- Do keep the switch's on/off state legible without colour alone (knob position plus `aria-checked`).
- Do let the owner clear an override in one tap and say what it returned to.
- Don't use a modal to confirm a reversible switch.
- Don't hide a disabled switch; if it cannot be changed, say why in text beside it.
- Don't put the seven switches in a table with one column per component; rows stay readable, the roster is the thing that repeats.
