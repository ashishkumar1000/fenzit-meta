---
status: final
updated: 2026-12-01
name: Fenzit Console — Employee app availability
description: How the owner decides what the employee app shows, and how the employee app honours it.
design: DESIGN.md
---

# Fenzit Console — Employee app availability

## Foundation

**Surfaces.** Two, in different hats. The **owner console** (web, desktop and phone browser) is where the decision is made. The **employee app** (React Native) is where the consequence lands. The console is the only place with new UI; the app loses UI and gains guards.

**UI systems.** The console inherits the Fenzit design system synced from `fenzit-app/src/theme` into `fenzit-web/src/theme`, with CSS Modules and generated tokens. The app composes the same design system's native kit (`Card`, `Switch`, `SettingsRow`, `ProfileActionRow`, `SectionHead`). Neither surface gains a new visual language; this feature only adds one console component (the switch), lifted from an existing local implementation.

**Platform rules.** Console: Baseline Widely, CSS Modules, no new dependency. App: existing React Navigation trees, the established module-store pattern (`useSyncExternalStore`).

## Information Architecture

### Console

```
/admin/settings                     ← Settings, first tab "Employee app"
  ?tab=employee-app (default)
    Company settings card
      seven component rows (switch + consequence + override count + Manage)
      Your team warning line when a manager with reports is affected
    Exceptions card
      "N people have their own setting" summary
      Manage opens the per-component sheet
  ?tab=employee-app&component=payslips
      Override sheet: search, roster, Company / On / Off per person
```

Future tabs sit beside "Employee app" in the same strip; nothing in this build assumes it is alone.

### Employee profile (second door)

```
/admin/company/employees/:userId?tab=app-access
  Identity header
  App access block
    seven rows for this person, each Company / On / Off
    "Changed by Ravi on 1 Dec" line
    link: "Manage everyone in Settings"
```

The profile door writes the same truth as the Settings door. A person who is not configurable (owner, platform staff) sees one sentence explaining why, not a disabled grid.

### Employee app

The app gains no screen. It loses seven entry points and guards four routes. Its surface map is the module catalog in the spec.

## Voice and Tone

Plain, second person, consequence first. The owner is deciding for their people, so the copy says what the person will experience, never what the system does.

| Where | Copy |
|---|---|
| Tab | Employee app |
| Page lede | Choose what your employees see in the Fenzit app. Changes reach their phones the next time they open it. |
| Section | Company settings |
| Section help | These apply to everyone in the company unless you set something different for one person. |
| Row: apply leave | Apply for leave — Their Apply for leave entry disappears. They can still cancel a request they already sent. |
| Row: policy | Shift and location policy — The policy card disappears. Check-in and late rules still apply. |
| Row: my month | My month — Their month calendar disappears. |
| Row: leave history | Leave history — Their past requests disappear. |
| Row: payslips | Payslips — Their Payslips row disappears. |
| Row: your team | Your team — Their team screen disappears. |
| Row: create jobs | Create jobs — Their Add job action disappears. They can still see jobs already assigned to them. |
| Override count | No one has their own setting / 1 person has their own setting / 3 people have their own setting |
| Manage action | Manage |
| Sheet title | Who has their own setting — {Component} |
| Sheet help | Everyone else follows the company setting. |
| Tri-state | Company setting / On / Off |
| Clear override | Use company setting |
| Save confirmation | Saved. Their app updates the next time they open it. |
| Save failure | Could not save. Try again. |
| Your team warning | {Name} approves {n} people's leave and jobs. With this off they lose the team screen, but approval notifications still open the request. |
| Profile block help | These are this person's own settings. Anything set to Company follows the company. |
| Employee app unavailable (old backend) | This setting isn't available yet. Update the app, or try again later. |

Never: "Technician", "feature flag", "module", "entitlement", "toggle". Say "what they see", "turned off", "their own setting".

## Component Patterns

- **Component row.** A switch that asks before it saves. Flipping it opens the confirmation (below) with the scope in its title and the consequence in its body; only Confirm moves the switch. Pending: the switch dims and holds its new position, and the row says "Saving…". Failure: the switch returns to the stored value and a red line appears under the consequence text. Success: a small "Saved" line that stays until the next save; no toast.
- **Confirmation dialog.** A centred 480px modal over the page, icon chip and title on one line ("Turn off Payslips for everyone?" / "Turn off Payslips for Meena Kulkarni?" / "Use the company setting for Payslips?"), one sentence naming what employees lose or get back, and a note carrying the one surprise: how many people keep their own setting, or which manager loses the team screen. Cancel is the focused action; Escape and a backdrop tap are the same answer as Cancel. Confirm names the change ("Turn off Payslips"), never "OK". The same dialog covers company switches, sheet rows and the profile block.
- **Override count.** Tappable only when it is greater than zero; it opens the same sheet filtered to people with a setting. A zero count is plain text, not a dead link.
- **Override sheet.** Opens from a row's Manage. Header names the component. Search filters by name and employee code. Each person row has a three-way control; changing it saves that one person immediately and shows a per-row pending state. A "Use company setting" action clears the override. Closing the sheet is never blocked by a save; a save in flight finishes and the row reflects it on return.
- **Profile block.** Seven rows with the same three-way control, scoped to one person, saving per row. It shows where the value came from and who last changed it.
- **Employee app absence.** A hidden component renders nothing at all: no spacing, no empty card, no placeholder. If a hidden route is reached anyway, the app shows its generic unavailable state with a back action — never the setting's reason.

## State Patterns

| Surface | Loading | Empty | Error | Partial |
|---|---|---|---|---|
| Settings tab | Region skeleton with seven row shapes | Never empty: the catalog always has seven rows | Card with "Could not load these settings" and Retry | One read fails: show the rows from the read that answered, and a quiet line for the failed part |
| Override sheet | Skeleton rows under the search field | "No one has their own setting for this." plus "Everyone follows the company setting." | Inline message with Retry; the list keeps what it had | Search with no match: "No one matches '{query}'." |
| Confirmation | Opens after the flip, before any request; the switch keeps its stored position | — | The change is not sent; the dialog closes and nothing moves | A save from an earlier confirmation still in flight: the dialog's confirm button shows busy |
| Save (switch or row) | Switch dimmed and held, "Saving…" | — | Switch reverts, red line beside it, retry by flipping again | — |
| Profile block | Skeleton rows | — | Block-level Retry | — |
| Employee app boot | No flash: last-known-good map applies before paint | — | Keeps last-known-good; never shows a component because a read failed | A changed map applies on the next foreground |

## Interaction Primitives

- A switch is operable by click, tap, Space and Enter; it is a `role="switch"` button, not a checkbox, so its state is announced as on/off.
- The tab strip is links (navigation), so it uses `aria-current="page"`, not tab roles.
- The sheet traps focus while open, returns focus to the Manage button on close, closes on Escape and on the close button; it does not close on a scrim tap mid-save.
- The confirmation is a native modal `<dialog>`: Cancel holds focus on open, Escape and the backdrop cancel, and focus returns to the switch that asked. Opening it from inside the sheet does not dismiss the sheet — the roster the owner is working in stays put.
- The override count and Manage are separate targets: the count is a shortcut, Manage is the labelled action.
- Every switch has an accessible name that includes the component and its state.
- Nothing is hover-only; nothing depends on colour alone.

## Accessibility Floor

- WCAG 2.2 AA. Contrast 4.5:1 for text, 3:1 for the switch's on state and focus ring.
- Keyboard order matches visual order; the seven rows are one list, not a grid of independent tab stops beyond their switches.
- The switch announces "Payslips, on" / "Payslips, off"; the override chip is read as "Payslips, company setting" when it inherits.
- Focus is visible on every interactive element with tokens, never removed.
- Loading regions are `aria-busy` with a polite live region for "Saving…" and "Saved".
- 360px: rows stack title over consequence, the switch stays on the right, no horizontal scroll.
- Reduced motion: switches change state without transition; nothing is hidden behind an animation.

## Key Flows

**1 — Ravi turns Payslips off for the whole company.** Ravi, who runs a 28-person AC service company, opens the console on his laptop during a payroll handover to his accountant. Settings → Employee app. He reads the row that says "Payslips — Their Payslips row disappears." He flips it and the confirmation says "Turn off Payslips for everyone?" with the consequence, the note that no one has their own setting, and "You can turn this back on at any time." He confirms. The switch dims, the row says "Saving…", then "Saved". The override count still reads "No one has their own setting". *Climax:* he opens the Employees list on his phone browser during a site visit and the same row reads Off, with no second place to disagree.

**2 — Ravi makes one exception.** Meena, his delivery supervisor, still needs her payslips for a home loan. From the Payslips row he taps Manage, searches "Meena", and sets her to On. The confirmation names her — "Turn on Payslips for Meena Kulkarni?" — and notes that everyone else follows the company setting. Her row shows "On" and the count above changes to "1 person has their own setting". Two weeks later he clears it with "Use company setting" and the count returns to zero. *Climax:* the count, the sheet and Meena's profile all tell the same story without him checking twice.

**3 — Meena opens the app.** Meena, on a Pixel 6 in a parking lot with one bar of signal, opens the app. Today the app boots on last-known-good, so nothing flashes. Her Profile tab has no Payslips row; her Attendance tab still has Apply for leave, My month and Leave history. She does not see a greyed row or an explanation she did not ask for. *Climax:* a payslip notification she received yesterday still opens — and lands on the app's unavailable state with a back action, not a broken screen.

**4 — Arjun approves without the team screen.** Arjun is a supervisor and a reporting manager; the owner turned Your team off for him. A leave request from his report arrives. He taps the notification. The team queue opens in approvals-only posture with the request and its Approve/Decline actions. He approves. *Climax:* the request is decided and the approval chain never stalls, even though the standing team hub is gone from his Profile tab.

**5 — Ravi checks one person.** A new joiner says they cannot see their payslips. Ravi opens the employee's profile, sees the App access block: Payslips set to Off for this person only, "Changed by Ravi on 1 Dec". He sets it to Company setting and confirms "Use the company setting for Payslips?". *Climax:* the fix takes one row and needs no trip to a different page.

## Responsive & Platform

- 1280px: the card fills the console content column (no width cap — one row per component, switch at the far right); the sheet is a right-hand panel and the confirmation sits in the middle of the page.
- 768px: same column, sheet becomes a full-height panel with a visible close button.
- 390px and 360px: gutters 16px, rows wrap title and consequence above the switch, the tab strip scrolls horizontally, the sheet is full-screen, the confirmation keeps its 480px shape inside the viewport, and the save controls stay reachable above the keyboard.
- Inputs are 16px text so iOS does not zoom; the page uses `100dvh` where a full-height surface is needed.
- Safe areas: the sheet header and its footer respect `env(safe-area-inset-*)`.
- The console works in a phone browser during a site visit; no surface requires a desktop width.
