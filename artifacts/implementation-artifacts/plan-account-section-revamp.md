---
title: 'Account section revamp — compact grouped settings'
type: 'feature'
ticket: ''
created: '2026-11-29'
status: 'draft'
route: 'full'
route_source: 'pinned'
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - 'workspace/core/frontend/fenzit-app/src/theme/DESIGN_SYSTEM.md'
---

## Intent

**Problem:** The Account tab is ~4 viewports of ten equally-weighted cards. Employees and Notifications are oversized dashboard tiles, every destination carries a sentence-shaped subtitle, and destructive actions sit at the same weight as privacy links. The sub-pages repeat the same one-card-per-row pattern and bury their real job (approving leave, checking a report, finding an offline employee) under form chrome.

**Approach:** Rebuild the Account home as one compact screen of three eyebrow-labelled groups (People, Work, App) plus a quiet account floor, using one card per group with 56px divider rows and trailing state. Then apply the same row grammar to the four contained sub-pages: Employees (filter strip + compact directory), Attendance setup (compact setup list), Edit profile (locked identity + sticky save). Notifications, Leave and Reports are a second pass because each changes an interaction model; they keep their current behavior until that pass.

## Boundaries & Constraints

**Always:** Use `colors`, `spacing`, `typography`, `radius`, `layout` tokens and DS components; never hard-code. Keep the Play-mandated Privacy policy and Terms of service one tap from Account. Keep `DeleteAccountConfirm`, `ConfirmDialog`, and the `clearAuthToken() + runAllResets() + reset()` logout sequence. Keep `useCanWrite`, `hasTeam(profile)`, the ungated Attendance funnel, the Attendance-on-focus setup gate, and the Reports row visible to viewers exactly as today (owner-only describes the request writes inside Reports, not the row). Every row is one accessibility button whose label includes its trailing state; touch target >=44. Inline controls (call, Resend) must sit outside the row's pressable body or the container must be `accessible={false}`. Row counts are server truth; no optimistic counts.

**Never:** No new API calls from MoreScreen (use the stores already loaded). No fake trailing counts where the screen has no data. No route renames. No change to delete/logout copy or role gating. No redesign of Notifications, Leave or Reports in this plan. No test weakening to match UI changes.

**Supersession:** The owner-approved design `artifacts/account-revamp/designs/final/02-employees.png` deliberately drops the EMP chip from the row (2026-11-11 owner ask). The row keeps name, full phone, status pill, call, and the invite-SMS notice; the code stays searchable. `TechnicianRow.test.tsx`'s chip assertion is replaced, not weakened.

**Deferred:** The Attendance completion card and per-row setup state need offices / enrolments / holidays reads the hub does not load; phase 1 ships the compact grouped list only. Record it in `deferred-work.md` with this plan as owner.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Owner | profile + customers loaded, 42 unread | People/Work/App rows render; Notifications shows `42`; Delete account is a red text link. | n/a |
| Viewer | `useCanWrite()` false | No Add invitations; same groups except Your team only when `hasTeam`; no owner-only rows invented. | n/a |
| Counts loading | customers `hasLoaded` false; unread null | No trailing state on those rows; no "Add your first customer" prose. | n/a |
| Team lead | `hasTeam` true | Your team row appears last in People, no trailing count. | n/a |
| Logout | tap Log out | ConfirmDialog appears; confirm clears token, runs all resets, resets auth. | Dialog cancel leaves state untouched. |
| Employees filter | All/Active/Offline + search | Chips and search compose; counts always describe the whole roster, not the filtered set. | Empty filter shows a quiet no-match line, not the roster empty state. |
| Attendance viewer | `canWrite` false | Only the view-only notice, no rows, gate not called. | Gate failures never redirect. |
| Edit profile dirty | no changes | Save is disabled with the existing hint. | Failed PATCH keeps the form and shows InlineError. |

## Code Map

- `src/features/more/MoreScreen.tsx` — replace tiles/rows with grouped SettingsGroup/SettingsRow; keep logout/delete flows and focus loaders.
- `src/components/{SettingsGroup,SettingsRow}.tsx` — new shared compact-row primitives (used by More, Technicians and Attendance), not feature-local.
- `src/features/more/components/{MoreTile,MoreRow}.tsx` — only used by MoreScreen/tests; delete after replacement.
- `src/features/technicians/TechniciansScreen.tsx` — replace prose summary with status chips; SectionList by first letter; keep search/add/sheets/refresh.
- `src/features/technicians/components/TechnicianRow.tsx` — flat 64px row: avatar, name + phone, status pill, call; keep invite-SMS notice. Drop EMP chip. Call button and Resend are siblings outside the row's Pressable body.
- `src/features/technicians/format.ts` — add `groupTechniciansByLetter` (pure, tested later).
- `src/features/attendance/home/AttendanceHomeScreen.tsx` — rename visible title to “Attendance setup”; replace `Tile` list with SettingsGroup rows; keep gate, viewer notice, flash.
- `src/features/editProfile/EditProfileScreen.tsx` — eyebrow + card sections, read-only phone row, fixed footer Save (existing dirty flags).
- Tests: `more/MoreScreen.test.tsx`, `technicians/__tests__/TechniciansScreen.test.tsx`, `technicians/components/TechnicianRow.test.tsx`, `attendance/home/AttendanceHomeScreen.test.tsx`.

## Tasks & Acceptance

**Execution (phase 1, this plan):**
- [ ] `theme/spacing.ts` + `theme/DESIGN_SYSTEM.md` — add `layout.settingsRowH` (56), `layout.employeeRowH` (64), `layout.settingsDividerInset` (60); document the grouped-list row grammar.
- [ ] `components/SettingsRow.tsx` + `SettingsGroup.tsx` — new shared primitives: token-sized row, 32px icon square, optional trailing value/pill, chevron, danger variant; group is a padding-none Card with hairline inset dividers. Replaces MoreRow because that component is a Card-per-row and cannot sit inside a group without a second surface; its only caller is MoreScreen, so this is a rewrite, not a fork.
- [ ] `more/MoreScreen.tsx` — one-screen grouped layout; profile card tappable (pencil removed); no tiles; Leave trailing from `profile.attendance.pendingLeaveRequests` when `canWrite && attendanceEnabled` (fail-hidden); notifications count badge; delete as text link. Attendance/Reports get no trailing in this pass.
- [ ] `more/components/{MoreTile,MoreRow}.tsx` — delete after replacement.
- [ ] `more/MoreScreen.test.tsx` — retarget row queries; add viewer/team-lead/count-loading cases.
- [ ] `technicians/format.ts` — `groupTechniciansByLetter` pure helper.
- [ ] `technicians/components/TechnicianRow.tsx` — compact row, status trailing, no card, no EMP chip; row `onPress` still opens `JobSettingsSheet` for `canWrite`; call/Resend outside the pressable body.
- [ ] `technicians/TechniciansScreen.tsx` — status chips + SectionList; row tap still opens JobSettingsSheet; keep search/add/sheets/refresh.
- [ ] `technicians/__tests__/TechniciansScreen.test.tsx` — FlatList assertions → SectionList (`props.sections`, flattened rows).
- [ ] `technicians/components/TechnicianRow.test.tsx` + `.resend.test.tsx` — EMP assertion replaced; nested call/Resend reachable.
- [ ] `attendance/home/AttendanceHomeScreen.tsx` — “Attendance setup” title + compact grouped rows; keep gate, viewer notice, flash. No completion card.
- [ ] `attendance/home/AttendanceHomeScreen.test.tsx` — update the closed-set label assertion.
- [ ] `editProfile/EditProfileScreen.tsx` — eyebrow sections, read-only phone row (number + lock/support line, no unbacked “Verified” badge), sticky footer Save in a `KeyboardAvoidingView`, hint moved to the footer, scroll padding for the footer.
- [ ] Run `bunx tsc --noEmit` + targeted eslint; verify on the connected Android device. Write the new Edit profile test after the owner confirms the UI (test-timing rule).

**Acceptance Criteria:**
- Given an owner with 200 employees, 0 customers and 42 unread, when the Account tab opens, then all primary destinations and destructive actions fit one 390x844 screen, with counts only where the store has data.
- Given a viewer, when Account opens, then no add-invitation copy or owner-only row appears and Your team follows `hasTeam`.
- Given the Employees screen, when a status chip is selected, then the list narrows and the chip counts still describe the whole roster; search composes with the chip.
- Given Attendance setup as a viewer, when it opens, then only the view-only notice renders and no setup GET fires.
- Given Edit profile with no changes, when it opens, then Save is disabled in a fixed footer and the phone row is read-only.

## Implementation Notes

Phase 2 (Notifications date grouping, Leave queue-first, Reports history-first + sheet) shipped in the 2026-11-29 follow-up pass — see `## Phase 2 — Shipped` below.

## Design Notes

Row grammar: 56px, 16px horizontal padding, 32px icon square (`radius.md`), 12px gap, label `typography.body`/`bodyStrong`, trailing `typography.bodySm` muted, chevron 16. Group: Card `padding="none"`, `overflow: hidden`, hairline divider inset 60px. Eyebrow above with `marginTop: spacing.s5`, `marginBottom: spacing.s2`. Delete link: 44px min height, centered, `colors.danger`, `typography.bodySm`. Edit profile's fixed footer sits inside a `KeyboardAvoidingView` (iOS padding; Android adjusts resize) so the keyboard never covers Save.

## Review Triage Log

Plan review 2026-11-29 (adversarial, fresh context). Verdicts: 4 high, 5 medium, 1 low.

| Verdict | Finding | Route | Action |
|---|---|---|---|
| patch | EMP chip removal reverses a 2026-11-11 owner ask | supersession | Added the owner-approved design supersession boundary; test assertion replaced, not weakened. |
| patch | FlatList → SectionList breaks four assertions and the row tap must keep opening JobSettingsSheet | fix now | Added explicit row-tap task and SectionList test migration. |
| patch | Nested call/Resend/profile-pencil controls under one labelled button | fix now | Pencil removed; TechnicianRow body is the pressable, call and invite notice are siblings. |
| patch | Attendance completion card needs reads the hub never loads | defer | Phase 1 ships compact rows only; deferred-work entry names this plan. |
| patch | Leave trailing count is free from the profile mirror | fix now | Leave row uses `attendance.pendingLeaveRequests` when attendance is on. |
| patch | “owner-only Reports” misstates the shipped row gate | fix now | Boundary reworded; Reports row stays visible to viewers. |
| accept | Extend MoreRow instead of new SettingsRow | accept | MoreRow is a Card-per-row and its only caller is MoreScreen; a non-card rewrite under the old name would be the same change. SettingsRow/Group are shared by three screens and documented in DESIGN_SYSTEM. |
| patch | Magic numbers / no token or doc update | fix now | Added layout tokens and the grouped-list grammar to DESIGN_SYSTEM.md. |
| patch | Sticky footer needs keyboard handling; “Verified” has no wire field | fix now | KeyboardAvoidingView + footer hint; phone row renders number + lock + support line, no Verified badge. |
| patch | Test list incomplete | fix now | Execution lists all four moved suites; the new Edit profile test follows owner confirmation (test-timing rule). |

## Owner Review — 2026-11-29 (after first device build)

| Decision | Where | What changed |
|---|---|---|
| Group eyebrows removed | `MoreScreen` | The owner asked for "People / Work / App" to go: the card break and 20px gap carry the grouping. `Eyebrow` import dropped; section wrapper is style-less. |
| Section eyebrows removed | `EditProfileScreen` | "You / Your business" removed for the same reason. |
| Footer hint removed | `EditProfileScreen` | "Change something to save" (and its error variant) deleted; the disabled Save plus per-field errors carry the state. |
| Field labels notched app-wide | `Input`, `Select`, `MultiSelect` | `floatingLabel` is now the default (opt out with `false`). The label sits in the field's top border via `FloatingLabel`, matching Add customer / Add employee. Documented in `DESIGN_SYSTEM.md`. |
| Custom icon set abandoned | — | The hand-drawn set was rejected on review; Lucide stays everywhere. All generated icon code, the registry and its artifacts were removed. |

Sally's conformance pass was run against the shipped screens; the fixes applied in the same pass: dark status bar on the two pushed screens, `ScreenHeader` anatomy on Edit profile, status-tinted "Team attendance" tile, 44px `StatusFilterBar`-grammar chips, `layout.employeeDividerInset` (68), one badge size in `SettingsRow`, `bodySm` subtitle, `surfaceSunken` for the Log out tile and the read-only sign-in block. The section-label findings (1 and 2) are superseded by the owner's removal above. Deferred: wrapping each employee section in a `Card` surface (needs a SectionList restructure).


## Phase 2 — Shipped (2026-11-29)

| Surface | Change | Where |
|---|---|---|
| Notifications | One flat run of cards → date sections in IST days: Today / Yesterday / Earlier this week / Earlier. Empty sections are omitted; a future timestamp (server clock skew) clamps to Today; an unparseable one files under Earlier. Cards keep their own renderers. | `notificationDaySections.ts`, `NotificationsScreen.tsx` (FlatList → SectionList) |
| Leave | Config stops being a peer tab. Requests are the screen; "Leave types" is one header door on the pushed screen — a soft 44dp pill (glyph + words), not a text link (owner, 2026-12-01: the 36dp ghost label read as a floating link on the title's line). Journey back is the same pill, labelled "Requests" with a left arrow. The embedded Attendance-tab pane carries NO types door (owner, 2026-12-01: Account → Leave already has it), so that pane is the request queue alone. | `OwnerLeaveScreen.tsx` |
| Reports | History-first: the request form moved into a "New report" sheet behind a header action (and the empty state's CTA). A successful generate closes the sheet and lands the queued row on top of the history. The sheet cannot be dismissed mid-submit. | `ReportsScreen.tsx` |
| Employees | Each alphabet section now carries the full `Card` outline (1px `borderSubtle` sides with radius caps) instead of a bare white block. | `TechniciansScreen.tsx` |

Field labels: `TimeField` and `DatePickerField` also default to the notched label now, so the rule covers every field control, not only the text/select trio. Both keep `floatingLabel={false}` as the opt-out. `TimeField`'s Clear action moved inside the field when notched.

Stitch source for the 2026-12-01 header polish: project `470446784646785367` (`Two-Tab Screen UX Redesign`), screen `7185ee169b464c909bc6331a4349a528` ("Leave Management - Mobile Header Redesign") — grounded in the shipped screen and the real catalog (Earned Leave, Sick Leave, Bereavement, Comp-Off).

Verified on the Pixel 6 (2026-12-01): Account → Leave shows the 44dp soft pill with the config glyph; opening it swaps the same pill to "Requests" with a left arrow, and the way back works; the Attendance tab's Leave pane still has no types door. The pill measures 43.8dp tall in the UI dump (115px at 2.625 density).

Tests added: `notificationDaySections.test.ts` (buckets, boundaries, ordering, drift), `EditProfileScreen.test.tsx` (read-only number, dirty-gated Save, viewer, failure), `groupTechniciansByLetter` cases in `format.test.ts`, queue-first pane switch cases in `OwnerLeaveScreen.test.tsx` (including the 44dp soft-pill door), and the history-first sheet cases in `ReportsScreen.test.tsx`.

## Code Review — 2026-11-29 (thorough, 4 lenses)

Lenses: blind-hunter, verification-gap, edge-case-hunter, intent-alignment. Applied patches:

| Finding | Route | Fix |
|---|---|---|
| Notched geometry keyed off `floatingLabel`, not `label` — every unlabelled search box grew 48→56 with 18pt text (17 call sites) | patch | `Input`/`Select`/`MultiSelect`/`DatePickerField` now require `label` as well; `TimeField`'s label is mandatory. Pinned by a new `Input.floating` case and a new `MultiSelect.test.tsx`. |
| A long notched label wrapped and painted its second line over the value ("Check-out time (optional)" in a two-column row) | patch | `FloatingLabel` is `numberOfLines={1}`; the one over-long label shortened to "Check-out" (tests updated). |
| Reports: the sheet's own close button ignored `dismissible`, so a submit could be closed mid-flight and its failure banner vanish | patch | `onClose` guarded on `isSubmitting`; pinned. |
| Edit profile: a failed save rendered below the fold while Save is pinned | patch | `InlineError` moved into the sticky footer. |
| `FloatingLabel` rendered a `null` sibling, so `children` read as `["From", null]` | patch | Children are the bare string unless `required`. |
| Notifications day buckets were memoised on the cards only — rows stayed under "Today" past IST midnight | patch | Grouping runs each render. |
| Technician row: the status pill was outside the tap target; press had no hint; a formatted number could render a doubled dial code | patch | Pill moved inside the pressable, `accessibilityHint` added, digits-only formatter reused. |
| `MoreScreen` a11y label interpolated `null` for a nameless profile | patch | Falls back to "your profile". |
| `DESIGN_SYSTEM.md` still prescribed an `Eyebrow` above each group | patch | Doc corrected to the card-break grouping. |
| Tests: status chips, the Notifications section wiring, the picker notch defaults, the sheet's close path and the viewer's read-only company fields were unpinned | patch | Added (chips, headings, DatePickerField/MultiSelect/TimeField, sheet close, viewer fields, exact card label). |
| Reports `submitError` survives a close/reopen | accept | The draft survives too, so the banner still describes the unsent request. |
| Offline employee rows lost their sunken-grey card | accept | The status pill carries the state; a uniform list reads better at 200 rows. |
| Leave header toggle does not mark the current pane | accept | The label names the destination ("Leave types" / "Requests"), which is the platform convention for a switch-to action. |
| Sheet cannot scroll inside itself at very large font scales | accept | Content-sized sheet verified on device; every field is a picker, and the form fits at 2× text on the reference phone. Revisit if a field is added. |

Not run: `bmad-code-review`'s renderer (`render_skill.py`) emits an unresolved `workflow.review` placeholder, so the workflow's own step files were followed manually with the four configured lenses.

## Owner fix — 2026-11-29 (row text weight)

Owner: "the font and weight in Account screen is different from we have used in
the app."

It was. `SettingsRow.title` was `typography.body` (16 regular), while every
other compact row title in the app (TechnicianRow, PayslipRow, ReportRow,
TeamPeoplePane, LeaveRequestCard) is `bodyStrong` (16 semibold). The Account
labels therefore read a weight lighter than the employee rows one tap away —
and `SettingsRow` is shared, so Attendance setup was off the same way. The
row is now `bodyStrong`.

The profile card's name was `typography.heading` patched to `fontSize: 18`,
which left heading's 30px line box on an 18px name and read one size below the
app's card titles (job card, customer row). It is now plain `heading` (22
semibold) — the card title role everywhere else.

Pinned by a new `SettingsRow.test.tsx` (label role, danger row keeps its
colour); `DESIGN_SYSTEM.md` now names the role in the grouped-list grammar.
Device-checked on both screens.

## Owner fix — 2026-11-29 (header and the back chevron)

Two more owner reports, both applied:

**The Account title.** It kept the primary band with a white 28px title — a
second, heavier screen title next to every other tab. It now wears the tab
header the app uses (Jobs, Customers, Notifications): `surfacePage`, title in
`textStrong`, no band. Loading state follows (page background, primary
spinner), and the status bar is pinned `dark-content` by a focus-scoped
`StatusBar` stack entry — App's global bar is `light-content` on a dark-mode
phone, so a bare `<StatusBar>` would have left white icons on the light page
(and leaked dark ones onto Home afterwards).

**The back chevron.** Account and Jobs now open with the Attendance tab's
`<` chevron before the title (ghost `IconButton`, `ChevronLeft` 22/2,
`Go back`), through the same `goBackSafely` idiom: pop if there is something
on the stack, otherwise land on the tab group. Jobs also gained the
dark-content status entry, which it was missing (its clock was white on white
in night mode).

`DESIGN_SYSTEM.md` records the header grammar. Device-checked: Account, Jobs,
and Home after both (the status bar returns to its default — no leak).

## Owner fix — 2026-12-01 (the door is "Settings", and back works everywhere)

**The leave door is now "Settings".** The pill on Account → Leave read "Leave
types", which described the catalog but not what the pane does — it sets each
type's rules and hours. The label is "Settings" (owner, 2026-12-01); opening it
still swaps the same pill to "← Requests". Internally nothing moved: the pane
value stays `'types'` and the `{ tab: 'types' }` deep-link param is unchanged,
so a notification queued against the old name still lands correctly.

**Back, both kinds, on the Leave screen.** Settings sits INSIDE the screen, so
the header chevron and the Android back key both step back to Requests first;
only Requests leaves the screen. A deep-link landing with no history lands on
the tabs rather than stranding. The hardware listener is registered on focus,
so a pushed form (Apply on behalf) owns back while it is open, and the embedded
tab pane registers none — its host owns back.

**The app-wide sweep.** Four more paths, from the audit of all 71 `goBack()`
call sites and the device walk:

| Surface | Was | Now |
|---|---|---|
| Attendance tab · Monthly / Leave | Hardware back left the tab for Home with the segment lost | Back (device key AND header chevron) unwinds to Today first; only Today leaves the tab. The chevron's 2026-11-29 Home door is unchanged from Today. |
| Attendance setup wizard | Header Back stepped a step backward; the device key dropped out of the wizard entirely | The device key mirrors the header: steps backward on steps 2–4, and at step 1 stays unhandled so the navigator pops. |
| Reports | Header `goBack()` — a notification landing with no history stranded | `goBackSafely`: pop, else `MainTabs`. |
| Leave (viewer branch) | Header `goBack()` — same exposure | Same guard as the full screen. |

The tab-root chevrons on Account/Jobs/Attendance are KEPT — they were an
explicit owner request on 2026-11-29 (they land on Home from a tab root). What
changed is that a chevron on a non-default segment now unwinds that segment
before it leaves the tab, so it always behaves like back.

**Pinned by tests** (+18): the leave back matrix (settings → requests, requests
→ leave, no-history → tabs, hardware/chevron parity, embedded registers none);
the Attendance segment unwind on both input kinds plus the unfocused guard; the
wizard's device-back parity and step-1 pass-through; the Reports deep-link
fallback.

**Gates:** 374 suites / 4860 tests pass; typecheck clean except the known
`TrialRenewalReminder.test.tsx:60`; lint 0 errors in every file touched.

**Device (Pixel 6, 2026-12-01):** Attendance → Monthly → device back → Today
(same with the chevron, then chevron from Today → Home); Attendance → Leave →
back → Today; Account → Leave → Settings → device back → Requests → back →
Account; Jobs and Account tab roots show their chevrons; the Leave pill reads
"Settings" and swaps to "← Requests".
