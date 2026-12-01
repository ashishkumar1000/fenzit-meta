# Back behaviour: pages, sheets, dialogs (2026-12-01)

Owner rule, stated on 2026-12-01: **when a popup or modal is open, back closes
that first** — and what "closes" means is decided per surface. This file is the
app-wide policy plus the record of what was fixed to meet it.

## The order (one layer per press)

1. Topmost dialog (confirm, alert) — closes.
2. The stage inside the topmost sheet (a reject reason, a "Reports to" step) —
   steps one stage toward the sheet's root.
3. The sheet's root — dismisses the sheet; the screen underneath is untouched.
4. The screen — pops, or lands on its own tree's tabs when it has no history.
5. The tab's inner segment (Attendance's Monthly / Leave) — unwinds to Today.
6. The tab root — the tab navigator decides (Home, then out of the app).

A press that closes a layer is **consumed**: it must never also pop the host,
switch a tab, or exit the app. A non-dismissible state (a write in flight, a
forced-update roadblock) swallows the press instead.

## Why sheets needed a mechanism

The pinned `@lodev09/react-native-true-sheet` calls the native dismiss BEFORE
any JS callback when `dismissible` is true, so a sheet with its own stages had
no way to intercept back. `Sheet` now takes `onBackStep`: while a stage sets it,
the sheet presents non-dismissible, `onBackPress` runs the step and returns
`true`, and the press is consumed. Omitted at a sheet's root → back dismisses as
before. The cost is that drag-down is blocked while a stage is open, so the
grabber is hidden exactly then (`grabber={false}`); the stage's own Back and
the sheet's X remain.

Screen-level `BackHandler`s (Attendance's segment unwind, Leave's Settings pane)
cannot double-fire while a sheet is open: RN dispatches newest-first and
TrueSheet subscribes on present — after every screen listener — returning
`true` in both modes. `ConfirmDialog` needs no change: Android's Modal is its
own dialog window and captures back before the Activity chain, including while
`submitting` (where `onRequestClose` is deliberately absent).

## What was fixed

| Surface | Was | Now |
|---|---|---|
| Leave (Account → Leave) | pill read "Leave types" | "Settings"; back (header + key) steps Settings → Requests, then leaves; no-history lands on the tabs; the embedded tab pane registers nothing |
| Attendance tab · Monthly / Leave | back left the tab for Home with the segment lost | back and the header chevron unwind to Today first; only Today leaves the tab |
| Attendance setup wizard | device key dropped out of the wizard | mirrors the header: steps 2–4 back, step 1 pops |
| Reports | bare `goBack()` — a notification landing stranded | pop, else `MainTabs` |
| Your team (notification target) | bare `goBack()` in three places | pop, else **its own tree's** tabs (an employee has no `MainTabs`) |
| Day detail sheet (correct / leave-cancel / convert) | back closed the day sheet | back → detail; detail closes; mid-write swallowed |
| Leave detail sheet (revoke / cancel / reject reason) | back dismissed the sheet or dropped the typed reason | reject field → stage → sheet |
| Add employee · "Reports to" | press did nothing | back → form, name kept |
| Job settings · "Reports to" | back dismissed the settings | back → settings |
| Address picker · manual entry | back dropped the typed address | back → search results |
| Weekly-off override, holiday form | dismissible mid-save, hiding the failure copy | `dismissible={!isSaving}` |

Left alone on purpose: pickers/selects/time sheets dismiss (correct), the empty
employee picker in Apply on behalf closes the screen by design, push-only
screens keep plain `goBack()`, and Jobs/tech-jobs status chips are filters over
one list, not panes, so back leaves the tab there.

## The "Reports to" picker (2026-12-01)

Owner: "broken". Confirmed on device: the default row's title wrapped
letter-by-letter ("The co / mpany / owner") because it was the only row whose
title was a direct child of the row instead of the flex text column. Also: no
selection highlight, no avatars, Save/Back were body children so Back hid under
the keyboard, and the stage was indented away from the sheet title.

Now: `ManagerPickerStage` is body-only (search with clear, default owner row as
a first-class radio, shipped `Avatar`, `EMP-00x · Owner/Employee` meta, selected
tint + filled check, 60dp rows, bounded scroll for a 200-person team), and a
shared `ManagerPickerFooter` (Cancel 1 / Save 1.6, inline server error) sits in
the `Sheet` footer slot above the keyboard. Stitch screen
`4255f5f2a51c452e8e81feb544b05e67`, project `470446784646785367`.

Decisions taken (owner asleep, judged on the data):

- **Drag-down stays blocked on a stage.** The stage has a visible Back/Cancel
  and the grabber is hidden, so the affordance does not lie; a stage-aware
  swipe would need a "discard your pick?" path and risks dropping a write.
- **The default "The company owner" row and the real owner member both stay.**
  The wire has no "this member is the owner" flag, tenants can have several
  company admins, and picking a specific admin is a legitimate choice — hiding
  rows could prevent a valid assignment. The default row is labelled as a
  default instead.
- **Avatars stay the shipped rounded squares**, matching the Employees list;
  the Stitch mock's circles are a cosmetic variant, not a fix.

## The "Job settings" sheet (2026-12-02)

Owner findings, in order: the manager block and the job switches could not be
told apart, the dividers were too heavy, and the job-settings panel's border was
too soft to see. Redesigned in Stitch (screen
`d93a4bbed0f04972bb95003b3d23bfbc`, project `470446784646785367`) with Sally's
hierarchy review, then implemented:

- **Two sections, two rhythms.** One full-bleed hairline under the header (the
  sheet's only rule) → `REPORTING MANAGER` (open: Reports-to row, then the
  chain and headcount as two caption lines) → a 24dp step → `JOB SETTINGS`
  (eyebrow) → the switches inside ONE card. Space between groups is larger than
  any space inside them, so the sheet scans person → who they report to → what
  they can do.
- **Loud panel, soft lines.** The card's outer edge is `colors.borderStrong`
  (gray400 `#9CA3AF`, 2.54:1 on white, 1dp); the divider INSIDE it stays
  `hairlineWidth` + `borderSubtle`. The card fill equals the sheet's white, so
  the border is what groups it — checked on device.
- **A designed toggle.** `Switch` no longer wraps the native platform switch:
  a 51×31 stadium track (`colors.primary` on, `gray300` off), 27dp white thumb
  inset 2, 20dp travel, 200 ms, built on `Animated` with no new dependency.
  API and semantics unchanged (`value`, `onValueChange`, `label`, `disabled`,
  `accessibilityRole="switch"`, `accessibilityState`, 44dp touch row); the four
  usages share it.
- **Defects fixed with it:** double horizontal padding (body `s4` inside the
  sheet's `s5`), four different left edges, hints outside their row (now inside
  it, and in its a11y label), the manager name printed twice under the row
  (a one-link chain no longer earns its own line), the "Saving…"/error feedback
  moved next to the switch that changed, status arms as `InlineNotice`s in the
  same language, `maxFontSizeMultiplier` throughout, and the admin headcount
  line hidden where it said nothing.

Decisions taken (owner asleep, judged on the data): the border stays at
`borderStrong` — a visibly loud edge that is still a border, where gray500
(4.83:1) would read as a heavy box; the card is not made scrollable because it
fits at 1.3× and changing the sheet's detent is a bigger behaviour change than
the risk it removes.

## Also fixed: a date-rollover test bomb

`NotificationsScreen.daySections.test.tsx` built its "today" card at 12:00 UTC,
which is 17:30 IST of the PREVIOUS UTC date for the first 5½ hours of every IST
day — so the suite has been failing between 00:00 and 05:30 IST and went red at
the 2026-12-02 rollover. The fixture now builds IST noon explicitly, matching
the app's IST-day bucketing.

## Gates

375 suites / 4910 tests; typecheck clean except the known
`TrialRenewalReminder.test.tsx:60`; lint 0 new errors across every touched file
(the two `prettier/prettier rule not found` comments in the leave files exist at
`HEAD`).

Device (Pixel 6, 2026-12-01/02): Reports-to stage back → form → sheet closed;
drag on a stage does not dismiss; picker keeps Cancel/Save above the keyboard;
Job settings shows the two sections and the loud card edge at 1× and 1.3×,
manager no longer printed twice; Leave detail: reject reason → actions → sheet
closed; Revoke stage → request; a live toggle saved and reverted on failure;
pushed pages (Employees, Leave, Notifications, Reports, Attendance, job detail)
all return where they came from.
