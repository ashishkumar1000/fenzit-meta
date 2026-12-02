---
status: draft
updated: '2026-12-02'
product: Fenzit Operations Console — Settings → Profile
visual_reference: ./DESIGN.md
---

# EXPERIENCE — Settings → Profile

## Foundation

- **Surface:** responsive web console (`fenzit-web`), used on desktop at a desk and on a phone in the field.
- **UI system:** the Fenzit console's existing components (`Tabs`, `SectionCard`, `TextInput`, `Button`, `Avatar`, `Badge`, `toastStore`, `Skeleton`); this document specifies only the behavioural delta. Visual tokens are owned by `DESIGN.md`.
- **Roles:** Company owner, Team member (employee or viewer), Fenzit staff. The page shapes itself by role and never shows a control the role cannot use.
- **Mental model:** "This is me. These are my details. This is my company." One page, five zones, ordered by how often a person needs them.

## Information Architecture

`Preferences → Settings` in the sidebar. URL `/admin/settings`, the tab in `?tab=` (existing `Tabs` convention).

| Role | Tabs | Default |
|---|---|---|
| Owner | Employee app, **Profile** | Employee app (unchanged) |
| Team member | **Profile** | Profile |
| Fenzit staff | **Profile** | Profile |

Profile zones, in order:

1. **Identity hero** — photo, name, role, employee code, company. Read-only except the photo.
2. **Your details** — one card, one Save: Full name, Email, Date of birth, Designation, Father's name, Mother's name, Spouse's name, Department. The statutory/bank record is a collapsed read-only sheet at the bottom of the same card.
3. **Account details** — Phone, Employee code, Role, Status, Company. Locked, with one reason. The joining date lives in the hero ("Member since").
4. **Brand** (owner only) — organisation logo + a miniature sidebar preview.
5. **Company details** (owner only) — Company name, Address, UPI ID, GSTIN, State (locked), Business types.

Zones 2–3 are the person's; 4–5 are the company's and are visibly separated by an "Organisation" divider caption so an owner never confuses a company change with a personal one.

Staff never see 4–7 (no membership, no company). An invited or deactivated member sees the same page; their Status pill says so.

## Voice and Tone

Plain, warm, short. Sentence case. Never blame, never exclaim. No "Technician".

| Where | Copy |
|---|---|
| Page lede (Profile) | "Your details, and how your team sees you." |
| Hero helper | "This photo appears next to your name in the console." |
| Hero aside | "Member since {12 Jan 2026}" · "View employee record" (owner only) |
| Photo action | Overlay "Change photo" on hover/focus (button name "Change profile photo") · helper "PNG or JPG, up to 2 MB" |
| Account details header | "Managed by your company admin" |
| Locked row reasons | Phone: "Used to sign in." · Others: "Your admin keeps this up to date." |
| Payroll summary | "Payroll details · Read-only · {n} on record" |
| Payroll hint | "Ask your admin to change these." (employee) · "You manage these in your employee record." with a link (owner) |
| Brand subtitle | "This logo appears in the console, on reports and on payslips." |
| Status states | "Saved." · "Saving…" · "Could not save. Check your connection and try again." |
| Email taken | "That email is already used by another account. Try a different one." |
| Image refused | "Choose a PNG or JPG file up to 2 MB." |
| Empty value | "Not added" |

The tone is a good office manager: informative, never chatty.

## Component Patterns

**Tabs.** Existing component; only the tab set changes by role. Switching tabs is a navigation, not a re-render — data for the tab you land on is the only data fetched.

**Identity hero.** Photo on the left, identity text beside it, and a right-aligned aside: "Member since {date}" and — for an owner — a quiet "View employee record" action into the page that edits statutory details. A masked dot grid fills the right side; it is aria-hidden and never sits behind dense text. The photo itself is the control (accessible name "Change profile photo"): hovering or keyboard-focusing it lays a dark scrim with a pencil and "Change photo"; a device without hover keeps a small pencil badge visible so the action is never hover-only. There is no separate button. A picked photo previews instantly and uploads immediately (it is its own resource); other fields are untouched. There is no remove action (the API has none); initials show when no photo is set.

**Editable card.** A `SectionCard` with a footer; every field's label sits on the input border (floating label), never as a placeholder: quiet state line on the left ("No changes yet" never shown; instead show nothing until saving/saved/failed), primary "Save changes" on the right, disabled until the card is dirty and valid. Enter in a text field submits the card's form. The server response replaces the displayed values; the card never keeps its own copy of server data.

**Locked facts sheet.** A sunken block with one header line and a lock glyph. Each row: label above value, no input, no tab stop. Phone shows the country flag and the number in full. This is deliberately not a form: there is nothing to submit and nothing to misunderstand.

**Payroll sheet.** A native `<details>` at the bottom of the "Your details" card. Summary names the section, the read-only state and how many fields are on record, so a person can decide whether to open it without clicking. Missing values read "Not added". One hint line closes the sheet: an employee is told to ask their admin; an owner gets a link to their own employee record, which is where the payroll dialog lives.

**Logo field.** A dashed well; clicking it opens the picker. Empty, the well itself says "Add logo"; filled, hovering or focusing it lays the same scrim-plus-pencil as the photo, with a small pencil badge on a device without hover. The chosen file previews in the well and in a miniature sidebar card ("Your logo in the console") before upload finishes. Upload starts on pick; the well shows a quiet progress state; failure restores the previous logo and shows the error. "Remove" stays a plain text button (not hover-only).

**Business-type chips.** Native checkboxes rendered as chips; click or Space toggles; at least one required; the error appears under the group and the first chip takes focus on a failed save.

**Company details.** Fields save together. A quiet note under the card head states where these values appear. State is displayed as a locked fact inside the card with "Set when your company was created", never editable here.

## State Patterns

| State | Rendering |
|---|---|
| Loading | Hero skeleton (circle + two lines) and one card skeleton; never a spinner over the whole page. |
| Empty email / DOB / family / payroll rows | "Not added" (muted) or an empty field with its normal label; no invented value. |
| No company logo | Dashed well, "Add logo", helper. Sidebar keeps the Fenzit mark. |
| No photo | Initials on the brand tint, "Add photo". |
| Saving | Save button keeps width, shows "Saving…", fields stay readable and disabled from a second submit only. |
| Saved | Inline "Saved." for 3 seconds + success toast; button returns to disabled. |
| Field error | Red border, message under the field, `aria-invalid`, focus moved to the first invalid field on submit. |
| Server refusal (email taken, image refused) | Inline under the field/well; the form values stay; no toast duplication. |
| Offline / timeout | Inline "Could not connect…" with a retry that posts the same values; no data loss. |
| Older backend (endpoint 404/422) | The card renders its stored values read-only with "This server is older than the console. Reload after the update." No crash. |
| Expired company | The console's existing expired block takes over the whole shell; Profile is not special. |

## Interaction Primitives

- **Navigation:** tab clicks are links; browser back returns to the previous tab.
- **Keyboard:** Tab order follows the DOM: hero → your details → account sheet → personal → payroll summary → brand → company. `<details>` toggles with Enter/Space; chips with Space; Save with Enter.
- **Focus:** after a failed submit, focus the first invalid control; after a successful save, focus stays on the Save button and a polite live region announces "Saved".
- **Dirty guard:** navigating away from a dirty card asks nothing (the API has no draft concept) but the browser's own beforeunload is not used; the values live only in the form. This is deliberate — no modal fatigue.
- **Reduced motion:** the hero and card reveal use opacity/translate ≤ 160ms; `prefers-reduced-motion: reduce` removes them.
- **Toast policy:** one toast at a time; profile saves reuse the existing `toastStore`.

## Accessibility Floor

- Every input has a visible `<label for>`; helpers and errors are linked with `aria-describedby` only while shown.
- `aria-invalid` follows the visual `:user-invalid` state (Modern Web Guidance `accessible-error-announcement`); one polite live region announces an error on blur and the save outcome.
- Locked facts are plain text, not disabled controls; they are read in order with no tab stops.
- Phone is announced as text including the country: "Phone number, India, plus 91 98765 43210. Used to sign in."
- Images: the avatar has an empty `alt` (the name beside it names the person, and the button carries "Change profile photo"); the logo image is decorative inside its named button; the mini sidebar preview is `aria-hidden`.
- Hover-revealed actions also reveal on keyboard focus and stay visible on devices without hover (WCAG 1.4.13, 2.1.1, 2.4.7); opacity only, so the control never leaves the accessibility tree.
- Minimum contrast 4.5:1 for text; focus ring visible on every interactive element.
- Validation copy explains how to fix, never just "Invalid".

## Key Flows

**1. Meera fixes her surname after marriage (team member, phone, 8:40 am).**
Opens the console → Settings is now in her sidebar → Profile is the only tab → she sees her own face at the top, her name, "Team member · EMP-014". She edits "Full name" and taps Save. The card says "Saved." and the sidebar chip above updates on the next navigation. She scrolls past the locked facts ("Managed by your company admin" — she does not need her phone today), adds her date of birth, saves. Total: two edits, no ambiguity about what she is allowed to touch.

**2. Ashok sets the company logo before his first client report (owner, laptop, 6:10 pm).**
Settings → Employee app is where he lands (unchanged) → he picks Profile → below his own details he finds "Organisation" and a dashed well. He drops in a PNG; the well shows it and a miniature sidebar card shows exactly how it will sit above "Fenzit". He removes it once because the background is wrong, tries the transparent version, and leaves it. He never has to guess whether the logo "took" — the preview is the answer.

**3. A payroll identifier is wrong (team member, desktop).**
She opens "Payroll details", sees her PAN, and finds the account number is from her old bank. The sheet says "Ask your admin to change these." — the page does not pretend she can fix it, and it does not hide the value from her either. She copies the PAN to send to her bank; nothing on the page moves.

**4. A viewer with no company (Fenzit staff) opens Settings.**
They see their identity and locked account facts only. No empty "Organisation" card, no "Your admin" copy, no request for a company they do not have.

## Responsive & Platform

- **360–559px:** single column; hero stacks (avatar above text) or photo left / text right if it fits; fields full width; Save full width; payroll `<details>` closed; logo well centred above its fields; tab strip stays two items.
- **560–719px:** locked and payroll sheets go two-column; logo row side by side; fields still single column.
- **720–1023px:** fields two-column; content column 100% of the console content area.
- **1024px+:** 880px centred column; hero avatar 80px; cards breathe with `--space-5` padding.
- No horizontal scroll at 360, 390, 768, 1280. The sidebar keeps its existing collapse behaviour; the org logo row collapses to the logo alone.
- Baseline Widely available features only; native date/email inputs are the platform's own controls.

## Assumptions & Open Questions

- `[ASSUMPTION]` The owner's default Settings tab stays Employee app; Profile is second. If the owner would rather land on Profile, the tab order flips in one place.
- `[ASSUMPTION]` Photo and logo save immediately on pick (the mobile app already works this way for photos); no separate crop step. A crop/zoom tool is a later improvement.
- `[ASSUMPTION]` "Joined" is shown from the membership join date; when it is empty the row reads "Not added".
- `[ASSUMPTION]` Business types are chips with checkbox semantics, not a multi-select dropdown (≤10 options, all worth seeing).
- `[NOTE FOR UX]` No email verification exists, so the page never claims an email is verified.
