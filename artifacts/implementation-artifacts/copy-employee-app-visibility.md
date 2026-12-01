# Copy inventory — employee app visibility / app modules

Every user-facing string the feature ships, quoted exactly as it appears in source.
Read-only extraction; no code was changed.

Repos, all under `workspace/core/`:

- `backend/fenzit-be`
- `frontend/fenzit-web`
- `frontend/fenzit-app`

Feature state: uncommitted working tree in all three repos (no feature commit exists yet).

How to read the tables:

- `{braces}` mark the variable part of a template literal or JSX interpolation. The literal
  values that fill each brace are listed in the same row or in "Labels & module names".
- Paths are repo-relative with the repo name first, e.g. `fenzit-web/src/pages/AdminSettingsPage.tsx:40`.
- Behaviour-bound strings and test-pinned strings are flagged in the last section.

---

## 1. Web console — Settings page

Route `/admin/settings`, owner only. The page is the `Employee app` tab plus the per-component
exception sheet.

| String (exact) | Where it shows | file:line |
|---|---|---|
| `Employee app` | Settings tab strip's only tab | fenzit-web/src/pages/AdminSettingsPage.tsx:9 |
| `Settings` | Sidebar nav row under the "Preferences" caption (was a disabled row, now a real link) | fenzit-web/src/features/admin/adminLoader.ts:117 |
| `Console` | Breadcrumb root link | fenzit-web/src/pages/AdminSettingsPage.tsx:31 |
| `›` | Breadcrumb separator (aria-hidden, still read by some AT in browse mode) | fenzit-web/src/pages/AdminSettingsPage.tsx:34 |
| `Settings` | Breadcrumb current page | fenzit-web/src/pages/AdminSettingsPage.tsx:37 |
| `Settings` | Page `<h1>` | fenzit-web/src/pages/AdminSettingsPage.tsx:40 |
| `Choose what your employees see in the Fenzit app. Changes reach their phones the next time they open it.` | Page lede under the title | fenzit-web/src/pages/AdminSettingsPage.tsx:42-43 |
| `Could not load these settings` | Failed-load card title | fenzit-web/src/pages/AdminSettingsPage.tsx:51 |
| `This server does not have the employee app settings yet. Try again after it is updated.` | Failed-load body when the API answers 404 (`reason: "unavailable"`) | fenzit-web/src/pages/AdminSettingsPage.tsx:53-54 |
| `The page did not reach the server. Try again; nothing has changed.` | Failed-load body for any other failure (`reason: "offline"`) | fenzit-web/src/pages/AdminSettingsPage.tsx:55 |
| `Trying…` | Retry button while revalidating | fenzit-web/src/pages/AdminSettingsPage.tsx:64 |
| `Retry` | Retry button at rest | fenzit-web/src/pages/AdminSettingsPage.tsx:64 |
| `Company settings` | First card's heading | fenzit-web/src/features/admin/settings/EmployeeAppTab.tsx:20 |
| `These apply to everyone in the company unless you set something different for one person.` | Helper line under that heading | fenzit-web/src/features/admin/settings/EmployeeAppTab.tsx:23-24 |
| `People with their own setting` | Second card's heading | fenzit-web/src/features/admin/settings/EmployeeAppTab.tsx:42 |
| `No one has their own setting. Everyone follows the company settings.` | Second card, when no component has an override | fenzit-web/src/features/admin/settings/EmployeeAppTab.tsx:46 |
| `Everyone else follows the company settings. Open one to see who differs and why.` | Second card, when at least one component has an override | fenzit-web/src/features/admin/settings/EmployeeAppTab.tsx:50 |
| `Manage` | Per-row link that opens the exception sheet | fenzit-web/src/features/admin/settings/ComponentRow.tsx:78 |
| `Saved` | Row save state (`role="status"`) | fenzit-web/src/features/admin/settings/ComponentRow.tsx:85 |
| `Saving…` | Row save state while in flight | fenzit-web/src/features/admin/settings/ComponentRow.tsx:85 |
| `No one has their own setting` | Row meta, count 0 | fenzit-web/src/features/admin/settings/settingsCopy.ts:11 |
| `1 person has their own setting` | Row meta, count 1 | fenzit-web/src/features/admin/settings/settingsCopy.ts:12 |
| `{count} people have their own setting` | Row meta, count ≥ 2 | fenzit-web/src/features/admin/settings/settingsCopy.ts:13 |
| `{name} approves {people}'s leave and jobs. With this off they lose the team screen, but approval notifications still open the request.{more}` | Your-team caution, under the Your team row and inside its confirmation | fenzit-web/src/features/admin/settings/settingsCopy.ts:157 |
| `A manager` | `{name}` fallback when the affected manager has no name | fenzit-web/src/features/admin/settings/settingsCopy.ts:151 |
| `1 person` | `{people}` when the manager has one report | fenzit-web/src/features/admin/settings/settingsCopy.ts:152 |
| `{n} people` | `{people}` when the manager has more than one report | fenzit-web/src/features/admin/settings/settingsCopy.ts:152 |
| ` {n} more manager too.` | `{more}` tail when exactly one further manager is affected (leading space) | fenzit-web/src/features/admin/settings/settingsCopy.ts:155 |
| ` {n} more managers too.` | `{more}` tail when two or more further managers are affected (leading space) | fenzit-web/src/features/admin/settings/settingsCopy.ts:155 |

### 1a. Confirmation dialog (company-wide switch)

`ConfirmModuleDialog` renders `copy.title`, `copy.body`, `copy.note`, `copy.confirmLabel`.
Every variant below is produced by `moduleChangeCopy` in
`fenzit-web/src/features/admin/settings/settingsCopy.ts`.

| String (exact) | Where it shows | file:line |
|---|---|---|
| `Turn on {label} for everyone?` | Dialog title, turning a component on | settingsCopy.ts:134 |
| `Turn off {label} for everyone?` | Dialog title, turning a component off | settingsCopy.ts:134 |
| `Turn on {label}` | Confirm button, turning on (company) | settingsCopy.ts:142 |
| `Turn off {label}` | Confirm button, turning off (company) | settingsCopy.ts:142 |
| `{overrideCountLabel}, so they keep their own choice.` | Note line when turning off and people have their own setting, e.g. `2 people have their own setting, so they keep their own choice.` | settingsCopy.ts:127 |
| `You can turn this off again at any time.` | Default note when turning on | settingsCopy.ts:140 |
| `You can turn this back on at any time.` | Default note when turning off and nothing else applies | settingsCopy.ts:141 |
| `Cancel` | Dialog's secondary button (also what Escape and a backdrop press do) | fenzit-web/src/features/admin/settings/ConfirmModuleDialog.tsx:91 |

### 1b. Confirmation dialog (one person)

| String (exact) | Where it shows | file:line |
|---|---|---|
| `Turn on {label} for {person}?` | Dialog title, giving this person their own "on" | settingsCopy.ts:116 |
| `Turn off {label} for {person}?` | Dialog title, giving this person their own "off" | settingsCopy.ts:116 |
| `This is only for {person}. Everyone else follows the company setting, which is on.` | Note for a personal change when the company value is on | settingsCopy.ts:118-120 |
| `This is only for {person}. Everyone else follows the company setting, which is off.` | Note for a personal change when the company value is off | settingsCopy.ts:118-120 |
| `Use the company setting for {label}?` | Dialog title, clearing the person's own value | settingsCopy.ts:107 |
| `{person} will follow the company setting, which is on right now.` | Body when clearing the person's own value, company value on | settingsCopy.ts:108-110 |
| `{person} will follow the company setting, which is off right now.` | Body when clearing the person's own value, company value off | settingsCopy.ts:108-110 |
| `Their own setting is removed. You can give them one again at any time.` | Note when clearing the person's own value | settingsCopy.ts:111 |
| `Use company setting` | Confirm button when clearing the person's own value | settingsCopy.ts:112 |
| `This person` | `{person}` fallback when the person has no name | settingsCopy.ts:102 |

### 1c. Consequence sentences (`MODULE_EFFECT`)

Shown as the dialog body, in the direction the owner chose. `{label}` is the catalog label.

| String (exact) | Where it shows | file:line |
|---|---|---|
| `The Apply for leave entry disappears, and the app will refuse new leave requests. They can still cancel a request they already sent.` | Body — `apply_leave`, turning off | settingsCopy.ts:43 |
| `The Apply for leave entry comes back, and new leave requests go through again.` | Body — `apply_leave`, turning on | settingsCopy.ts:44 |
| `The shift and location policy card disappears, and so does the rules sheet in the leave form. Check-in and late rules still apply.` | Body — `shift_location_policy`, off | settingsCopy.ts:47 |
| `The shift and location policy card comes back, and so does the rules sheet in the leave form.` | Body — `shift_location_policy`, on | settingsCopy.ts:48 |
| `The My month calendar disappears, and the app will refuse to load it.` | Body — `my_month`, off | settingsCopy.ts:51 |
| `The My month calendar comes back.` | Body — `my_month`, on | settingsCopy.ts:52 |
| `Their past leave requests disappear from the Attendance tab.` | Body — `leave_history`, off | settingsCopy.ts:55 |
| `Their past leave requests come back on the Attendance tab.` | Body — `leave_history`, on | settingsCopy.ts:56 |
| `The Payslips row disappears, and the app will refuse payslip requests and downloads.` | Body — `payslips`, off | settingsCopy.ts:59 |
| `The Payslips row comes back, and payslips can be viewed and downloaded again.` | Body — `payslips`, on | settingsCopy.ts:60 |
| `The team screen disappears. Approval notifications still open the request, so leave and job approvals keep working.` | Body — `your_team`, off | settingsCopy.ts:63 |
| `The team screen comes back, with the people they manage.` | Body — `your_team`, on | settingsCopy.ts:64 |
| `The Add job action disappears, and the app will refuse jobs they try to create. Jobs already assigned to them stay visible.` | Body — `create_jobs`, off | settingsCopy.ts:67 |
| `The Add job action comes back, and they can create jobs again.` | Body — `create_jobs`, on | settingsCopy.ts:68 |

### 1d. Exception sheet (`Who has their own setting — …`)

| String (exact) | Where it shows | file:line |
|---|---|---|
| `Who has their own setting — {module.label}` | Sheet title (em dash) | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:161 |
| `Everyone else follows the company setting, which is on.` | Hint under the sheet title, company value on | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:164-165 |
| `Everyone else follows the company setting, which is off.` | Hint under the sheet title, company value off | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:164-165 |
| `Search by name or employee code` | Search field's visible label | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:177 |
| `Search by name or code` | Search field's placeholder | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:186 |
| `Search` | Search submit button | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:191 |
| `No one can be set here yet.` | Empty state, no search term | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:200 |
| `No one matches “{search}”.` | Empty state with a search term (curly quotes) | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:201 |
| `{first}–{last} of {total}` | Pager range (en dash), e.g. `1–20 of 34` | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:221-224 |
| `Previous` | Pager link | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:229 |
| `Next` | Pager link | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:234 |
| `Unnamed person` | Row name fallback when the member has no name | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:48 |
| `Saved` | Row save state in the sheet | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:88 |
| `Saving…` | Row save state in the sheet, while in flight | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:88 |
| `That change was not sent. Try again.` | Inline save error (`BAD_SEND`), shown in the row's status slot | fenzit-web/src/features/admin/settings/settingsLoaders.ts:104 |

### 1e. The three-way per-person control (shared with group 2)

| String (exact) | Where it shows | file:line |
|---|---|---|
| `Company` | Override control choice: follow the company | fenzit-web/src/features/admin/settings/OverrideControl.tsx:6 |
| `On` | Override control choice: on for this person only | fenzit-web/src/features/admin/settings/OverrideControl.tsx:7 |
| `Off` | Override control choice: off for this person only | fenzit-web/src/features/admin/settings/OverrideControl.tsx:8 |

---

## 2. Web console — person profile panel

The employee profile's `App access` tab: the second door to the same switches.

| String (exact) | Where it shows | file:line |
|---|---|---|
| `App access` | Employee profile tab strip label | fenzit-web/src/features/admin/employeeProfileLabels.ts:16 |
| `App access` | Panel card title | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:112 |
| `These are this person's own settings. Anything set to Company follows the company.` | Panel subtitle (straight apostrophe in "person's"; `Company` refers to the control's label) | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:113 |
| `Manage everyone in Settings` | Card meta link to `/admin/settings` | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:116 |
| `Their app access could not load.` | Failed-load line (rendered through `LoadFailed`, which appends its own retry) | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:121 |
| `Try Again` | Retry button appended by `LoadFailed` | fenzit-web/src/features/admin/components/LoadFailed.tsx:22 |
| `Trying…` | Retry button while revalidating | fenzit-web/src/features/admin/components/LoadFailed.tsx:22 |
| `{name} is a company admin, so their app access cannot be changed here.` | Shown instead of the rows when the person is the company owner | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:124-125 |
| `This person is not active right now. These settings take effect when they are active again.` | Note above the rows for an invited or deactivated person | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:131-132 |
| `Company setting: on` | Under each component's label, company value on | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:49 |
| `Company setting: off` | Under each component's label, company value off | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:49 |
| `Changed by {name} on {date}` | Under the company value, when the person has their own setting | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:41 |
| `an owner` | `{name}` fallback inside that line when the changer's name is unknown | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:41 |
| `Saved` | Row save state | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:90 |
| `Saving…` | Row save state, while in flight | fenzit-web/src/features/admin/components/employee/ProfileAppAccessPanel.tsx:90 |
| `this person` | Fallback name passed into the panel and the confirmation copy when the member has no name | fenzit-web/src/pages/AdminEmployeeProfilePage.tsx:323 |

The panel reuses the `Company` / `On` / `Off` control, the `Cancel` button, and every
confirmation title, body, note and confirm label from group 1a and 1b.

---

## 3. Web console — Leave page + breadcrumb

Only the tab order and the breadcrumb are in scope; the rest of the Leave page is unchanged.

| String (exact) | Where it shows | file:line |
|---|---|---|
| `Requests` | Leave tab strip, first tab (the landing tab) | fenzit-web/src/pages/AdminLeavePage.tsx:17 |
| `Upcoming Leaves` | Leave tab strip, second tab (Title Case is deliberate) | fenzit-web/src/pages/AdminLeavePage.tsx:18 |
| `Config` | Leave tab strip, third tab | fenzit-web/src/pages/AdminLeavePage.tsx:21 |
| `Console` | Breadcrumb root link above the Leave section | fenzit-web/src/pages/AdminLeavePage.tsx:140 |
| `›` | Breadcrumb separator (aria-hidden) | fenzit-web/src/pages/AdminLeavePage.tsx:143 |
| `Leave` | Breadcrumb current page | fenzit-web/src/pages/AdminLeavePage.tsx:146 |

The tab strip renders through the shared `Tabs` component, so its `Page sections` landmark
label (group 9) applies to the Leave and Settings strips alike.

---

## 4. Backend — refusal and error messages the person or owner sees

The app shows `ApiError.message` verbatim in several inline error surfaces, so these strings can
reach an employee's phone. The web console never shows them: it maps `error_code` through
`fenzit-web/src/utils/errorMessages.ts` (also below).

| String (exact) | Where it shows | file:line |
|---|---|---|
| `Your company owner has turned off {label}.` | 403 `APP_MODULE_DISABLED` from every gated route (`apply_leave` on `POST` leave apply, `my_month` on the monthly read, `payslips` on history / detail / PDF). `{label}` is the catalog label from `APP_MODULE_LABEL`. | fenzit-be/src/app-modules/app-modules.service.ts:184 |
| `Your company owner has turned off Create jobs. Ask them to turn it on.` | 403 `APP_MODULE_DISABLED` when an employee without `create_jobs` calls `POST /jobs` (its own sentence, not the shared template) | fenzit-be/src/jobs/employee-submission.ts:80 |
| `The company owner is not configurable.` | 400 `NOT_AN_EMPLOYEE` when the owner tries to set a per-person value on themselves | fenzit-be/src/app-modules/app-modules.service.ts:428 |
| `That person is not an active member of this company.` | 404 `RESOURCE_NOT_FOUND` for a removed membership — Settings save, and the job-settings write | fenzit-be/src/app-modules/app-modules.service.ts:482; fenzit-be/src/members/members.service.ts:697 |
| `Company setup required` | 400 `VALIDATION_ERROR` when the caller has no company | fenzit-be/src/app-modules/app-modules.service.ts:473 |
| `Company setup required before managing members` | 400 when saving the old paired job switches without a company | fenzit-be/src/members/members.service.ts:676 |
| `Job settings apply to employees only.` | 400 `VALIDATION_ERROR` on the job-settings write for a non-employee | fenzit-be/src/members/members.service.ts:703 |
| `Failed to read the app settings` | 500 on any settings read failure | fenzit-be/src/app-modules/app-modules.service.ts:139, 169, 491 |
| `Failed to record the change` | 500 when the company-scope audit row cannot be written | fenzit-be/src/common/members/audit-rows.ts:95, 119 |
| `Failed to load reports` | 500 when the report data cannot resolve the `create_jobs` map | fenzit-be/src/job-reports/job-report-data.ts:153 |
| `Failed to create job` | 500 when the `create_jobs` module read fails during submission | fenzit-be/src/jobs/employee-submission.ts:64, 73 |

Console-side mapping of the same codes:

| String (exact) | Where it shows | file:line |
|---|---|---|
| `This is turned off for your company. Ask your company's owner to turn it back on.` | Console copy for `APP_MODULE_DISABLED` | fenzit-web/src/utils/errorMessages.ts:66 |
| `That person is not an employee of this company.` | Console copy for `NOT_AN_EMPLOYEE` | fenzit-web/src/utils/errorMessages.ts:10 |
| `Your company's plan has expired. Please contact Fenzit support to renew it before making changes.` | Console copy for `SUBSCRIPTION_EXPIRED`, which the settings writes can return (402) | fenzit-web/src/utils/errorMessages.ts:25 |

---

## 5. App — offline / failed-load screen

`ConnectionErrorState` has two faces; the title comes from the caller, the offline title is owned
by the component. Used for today's load and the profile's first load.

| String (exact) | Where it shows | file:line |
|---|---|---|
| `No connection` | Card title when the device is offline (overrides the caller's title) | fenzit-app/src/components/ConnectionErrorState.tsx:47 |
| `Check your mobile data or Wi-Fi, then try again.` | Card body when offline | fenzit-app/src/components/ConnectionErrorState.tsx:51 |
| `Something went wrong at our end. Try again in a moment.` | Card body on a failed load while the device is online | fenzit-app/src/components/ConnectionErrorState.tsx:52 |
| `Try again` | The card's only button | fenzit-app/src/components/ConnectionErrorState.tsx:60 |
| `Could not load today` | Failed-load title on the Today tab | fenzit-app/src/features/technicianApp/TodayScreen.tsx:163 |
| `Could not load your profile` | Failed-load title on the Profile tab when the first `/users/me` fails | fenzit-app/src/features/technicianApp/ProfileScreen.tsx:121 |

Stale-rows banner on Today (kept, not replaced by the full-screen state): the message is the API
error's own text, wrapped by `InlineError`; no new copy.

---

## 6. App — hidden / blocked component surfaces

The route guard. Its screen deliberately never names the setting.

| String (exact) | Where it shows | file:line |
|---|---|---|
| `Not available` | Blocked screen's header title | fenzit-app/src/features/appModules/ModuleGate.tsx:32 |
| `This screen can't open right now` | Blocked screen's empty-state title (straight apostrophe) | fenzit-app/src/features/appModules/ModuleGate.tsx:35 |
| `Go back and try another way in.` | Blocked screen's description | fenzit-app/src/features/appModules/ModuleGate.tsx:36 |
| `Go back` | Blocked screen's button label | fenzit-app/src/features/appModules/ModuleGate.tsx:37 |

Gated routes (no copy of their own; they render the strings above):

| Guard | Route it blocks | file:line |
|---|---|---|
| `apply_leave` | `LeaveApply` | fenzit-app/src/navigation/TechnicianRootNavigator.tsx:51 |
| `my_month` | `AttendanceMyMonth` | fenzit-app/src/navigation/TechnicianRootNavigator.tsx:61 |
| `payslips` | `MyPayslips`, `MyPayslipDetail` | fenzit-app/src/navigation/TechnicianRootNavigator.tsx:71, 81 |
| `create_jobs` | `TechNewJob`, `SelectCustomers`, `AddCustomer` | fenzit-app/src/navigation/TechnicianRootNavigator.tsx:91, 104, 117 |

`your_team` is deliberately not gated: its route stays open so approval notifications still land.

Removed by this feature (was shown by `TechNewJobScreen` before the generic guard took over) —
listed so a rewrite does not resurrect it by accident:

| String (exact) | Was | Removed at |
|---|---|---|
| `You don't create jobs yet` | Blocked view title on the employee's new-job form | fenzit-app/src/features/technicianApp/TechNewJobScreen.tsx (deleted block) |
| `Ask the business owner to allow it for you from their settings.` | Blocked view body on the same screen | fenzit-app/src/features/technicianApp/TechNewJobScreen.tsx (deleted block) |

---

## 7. App — module-specific banners and rows

Every string here already existed; the feature makes it conditional. Listed so a rewrite knows
which surface each one belongs to and which setting hides it. Absence, not disablement: a hidden
piece renders nothing at all.

| String (exact) | Where it shows | file:line |
|---|---|---|
| `Apply for leave` | Attendance tab banner title (`apply_leave` off ⇒ banner absent) | fenzit-app/src/features/attendance/me/AttendanceTabScreen.tsx:293 |
| `Time off` | Chip on that banner | fenzit-app/src/features/attendance/me/AttendanceTabScreen.tsx:294 |
| `Request planned time off or sick leave` | Subtitle on that banner | fenzit-app/src/features/attendance/me/AttendanceTabScreen.tsx:295 |
| `My month` | My month banner title, active posture and history-only posture (`my_month` off ⇒ absent) | fenzit-app/src/features/attendance/me/AttendanceTabScreen.tsx:261, 310 |
| `Attendance history, calendar & summary` | Subtitle on the My month banner | fenzit-app/src/features/attendance/me/AttendanceTabScreen.tsx:263, 312 |
| `Leave` | Section head over the leave rows (kept when only history is hidden and the apply row stays) | fenzit-app/src/features/attendance/me/AttendanceLeaveSection.tsx:59, 66 |
| `Apply for leave` | Apply entry row label (`apply_leave` off ⇒ row absent) | fenzit-app/src/features/attendance/me/AttendanceLeaveSection.tsx:50 |
| `Apply for leave` | Header of the leave form itself | fenzit-app/src/features/attendance/leave/LeaveApplyScreen.tsx:102 |
| `View attendance rules` | The ⓘ in that header (`shift_location_policy` off ⇒ the button disappears with the card it repeats) — also an accessibility label | fenzit-app/src/features/attendance/leave/LeaveApplyScreen.tsx:111 |
| `Could not load your policy details. Check your connection and try again.` | Policy load failure inside the leave form, shown in place of the policy card | fenzit-app/src/features/attendance/leave/LeaveApplyScreen.tsx:86 |
| `My month` | My month screen's header | fenzit-app/src/features/attendance/me/AttendanceMyMonthScreen.tsx:92 |
| `Your team` | Profile tab's team row (`your_team` off ⇒ row absent; also needs the server's headcount) | fenzit-app/src/features/technicianApp/ProfileScreen.tsx:223 |
| `Payslips` | Profile tab's payslips row (`payslips` off ⇒ row absent) | fenzit-app/src/features/technicianApp/ProfileScreen.tsx:242 |
| `Your team` | More tab's team row (`your_team` off ⇒ row absent) | fenzit-app/src/features/more/MoreScreen.tsx:250 |
| `Your team` | Your team screen's header | fenzit-app/src/features/team/YourTeamScreen.tsx:91, 143 |
| `Leave` | Your team segment (always present) | fenzit-app/src/features/team/YourTeamScreen.tsx:45 |
| `Jobs` | Your team segment (always present) | fenzit-app/src/features/team/YourTeamScreen.tsx:46 |
| `People` | Your team segment (`your_team` off ⇒ segment removed, and a stale `people` selection lands on `leave`) | fenzit-app/src/features/team/YourTeamScreen.tsx:47, 116-120 |
| `{n} people in your team` | Subtitle line above the segments | fenzit-app/src/features/team/teamModel.ts:129 |
| `{n} people in your team · You report to {manager}` | Same line when the person has a manager | fenzit-app/src/features/team/teamModel.ts:130 |
| `Add job` | Jobs tab's create button (`create_jobs` off ⇒ button absent; was `canCreateJobs`) | fenzit-app/src/features/technicianApp/TechJobsScreen.tsx:355 |
| `Back` | Your team's failed-profile recovery button | fenzit-app/src/features/team/YourTeamScreen.tsx:95 |

---

## 8. Labels & module names

The seven fixed components. The console label and description come from the catalog table, so
these exact strings are what the Settings row, the person panel row, the sheet title and every
confirmation title render. The backend keeps the same labels in code for its refusal message.

| Key | Label (exact) | Description in the console (exact) | Seed / label source |
|---|---|---|---|
| `apply_leave` | `Apply for leave` | `Their Apply for leave entry disappears. They can still cancel a request they already sent.` | fenzit-be/supabase/migrations/20261201000002_app_modules_catalog.sql:58-59; label also fenzit-be/src/app-modules/app-modules.types.ts:48 |
| `shift_location_policy` | `Shift and location policy` | `The policy card disappears. Check-in and late rules still apply.` | migration:60-61; types.ts:49 |
| `my_month` | `My month` | `Their month calendar disappears.` | migration:62-63; types.ts:50 |
| `leave_history` | `Leave history` | `Their past requests disappear.` | migration:64-65; types.ts:51 |
| `payslips` | `Payslips` | `Their Payslips row disappears.` | migration:66-67; types.ts:52 |
| `your_team` | `Your team` | `Their team screen disappears. Approval notifications still open the request.` | migration:68-69; types.ts:53 |
| `create_jobs` | `Create jobs` | `Their Add job action disappears. They can still see jobs already assigned to them.` | migration:70-71; types.ts:54 |

Defaults: `create_jobs` is off, the other six are on
(`fenzit-be/src/app-modules/app-modules.types.ts:26-34`; mirrored in
`fenzit-app/src/services/resources/appModules.ts:37-45`).

The migration's length guards are part of the contract a rewrite must respect: a label is 1–60
characters, a description 1–240 (migration:47-48).

---

## 9. Accessibility strings

| String (exact) | Role | file:line |
|---|---|---|
| `Breadcrumb` | Landmark `aria-label` on the Settings breadcrumb | fenzit-web/src/pages/AdminSettingsPage.tsx:29 |
| `Breadcrumb` | Landmark `aria-label` on the Leave breadcrumb | fenzit-web/src/pages/AdminLeavePage.tsx:138 |
| `Page sections` | Landmark `aria-label` on every tab strip (Settings and Leave both use it) | fenzit-web/src/features/admin/components/Tabs.tsx:54 |
| `{label}, on` | Switch accessible name, e.g. `Payslips, on` — carries the state so a screen reader hears more than a bare label | fenzit-web/src/features/admin/components/Switch.tsx:29 |
| `{label}, off` | Switch accessible name for the off position | fenzit-web/src/features/admin/components/Switch.tsx:29 |
| `{label} for this person` | Accessible name of a person's three-way control group, e.g. `Payslips for this person` | fenzit-web/src/features/admin/settings/OverrideControl.tsx:31 |
| `Close` | Accessible name of the exception sheet's X button | fenzit-web/src/features/admin/settings/OverrideSheet.tsx:168 |
| `Your team, {n} people` | Accessible name of the Profile tab's team row | fenzit-app/src/features/technicianApp/ProfileScreen.tsx:224-228 |
| `Your team, 1 person` | Same, one report | fenzit-app/src/features/technicianApp/ProfileScreen.tsx:224-228 |
| `{label}, {count}` | Accessible name of a Your team segment, e.g. `Leave, 4` (count is announced, never painted) | fenzit-app/src/features/team/YourTeamScreen.tsx:126 |
| `Apply for leave` | Accessibility label on the Attendance tab's apply row | fenzit-app/src/features/attendance/me/AttendanceLeaveSection.tsx:47 |
| `View attendance rules` | Accessibility label on the leave form's ⓘ button | fenzit-app/src/features/attendance/leave/LeaveApplyScreen.tsx:111 |
| `Loading attendance` | Accessibility label on the Attendance tab's skeleton (pre-existing; the tab now also waits on the module map) | fenzit-app/src/features/attendance/me/AttendanceTabScreen.tsx:219 |

`ConnectionErrorState` sets `accessibilityRole="alert"` on the card and `accessibilityRole="header"`
on its title; the blocked screen's empty state carries no extra accessibility-only text.

---

## Notes for the rewrite agent

**Strings tied to behaviour, not just wording**

1. **The refusal sentence must interpolate the catalog label.** `Your company owner has turned off {label}.`
   (`app-modules.service.ts:184`) is built from `APP_MODULE_LABEL`, so renaming a label in
   `20261201000002_app_modules_catalog.sql` (or in the seven rows of group 8) changes the error
   the employee reads. `create_jobs` already does not use the template — it has its own longer
   sentence — so a rewrite must either keep that special case or unify both.
2. **`Create jobs` is spelled out twice in the backend** (`APP_MODULE_LABEL.create_jobs` and the
   literal `Create jobs` in `employee-submission.ts:80`). Change one without the other and the two
   refusals disagree.
3. **The dialog's icon is chosen by the confirm label.** `ConfirmModuleDialog` does
   `copy.confirmLabel.startsWith("Turn off")` (`ConfirmModuleDialog.tsx:35`) to pick the
   eye-off glyph. A rewrite that stops the off-label beginning with `Turn off` silently flips the
   icon; change both together.
4. **`On` / `Off` in the confirmation copy are the company value, not the control's labels.** The
   sentences "which is on right now" / "which is off" (`settingsCopy.ts:108-110`, `118-120`) and
   "which is on." / "which is off." (`OverrideSheet.tsx:164-165`) read the boolean. The
   `Company` / `On` / `Off` buttons are separate labels (`OverrideControl.tsx:6-8`); the panel
   subtitle refers to `Company` by name ("Anything set to Company…"), so renaming that button
   orphans the subtitle.
5. **The blocked-route screen deliberately never names the setting.** It must stay generic
   (`This screen can't open right now`), because the person cannot act on the owner's choice. The
   test asserts the word "payslip" never appears there. Do not "improve" it by adding the
   component name or "ask your owner".
6. **Each consequence sentence is a promise about backend behaviour.** `The Apply for leave entry
   disappears, and the app will refuse new leave requests. They can still cancel a request they
   already sent.` — cancelling really is still allowed; `your_team` really does keep approvals
   working; `leave_history` really only hides past requests. A rewrite that overstates a refusal,
   or drops a "still works" clause, makes the dialog lie.
7. **The Your-team caution names one manager and counts the rest.** It is a note, not a block, and
   it is only produced when `your_team` is off, the company value is off, and at least one
   manager has reports (`settingsCopy.ts:21-27`). Approval notifications still open the request;
   that clause is the reason the copy is a warning rather than a confirmation gate.
8. **404 vs network is a real distinction.** `This server does not have the employee app settings
   yet…` is only for a 404 (console newer than backend); everything else says `The page did not
   reach the server…`. The two must not be merged.
9. **"Changes reach their phones the next time they open it" is the actual refresh model.** The app
   refreshes `GET /app-modules/me` on a foreground transition only (`visibilityStore.ts`), so the
   lede is a factual promise, not marketing.
10. **Typographic characters are load-bearing.** The sheet title uses an em dash
    (`Who has their own setting — …`), the pager range an en dash (`1–20 of 34`), the no-match line
    curly quotes (`No one matches “…”.`), and `Saving…` / `Trying…` a real ellipsis character.
    Keep them, or a test and a diff review will both notice.

**Strings pinned by tests (a rewrite must update these files too)**

- `fenzit-web/src/features/admin/settings/settingsCopy.test.ts` — pins
  `Turn off Payslips for everyone?`, `Turn on Payslips for everyone?`, `Turn off Payslips`,
  `Turn on Payslips`, `You can turn this back on at any time.`,
  `2 people have their own setting, so they keep their own choice.`,
  `Arjun Rao approves 3 people's leave and jobs.` plus the
  `approval notifications still open the request` fragment, the substrings
  `refuse new leave requests`, `refuse to load it`,
  `Jobs already assigned to them stay visible`, `Check-in and late rules still apply`,
  `past leave requests disappear`, `Payslips row disappears`, `comes back`,
  `Turn off Payslips for Meena Kulkarni?`, `only for Meena Kulkarni`,
  `company setting, which is on`, `Turn off Payslips for This person?`,
  `Use the company setting for Payslips?`, `follow the company setting, which is off right now`,
  `own setting is removed`, `Use company setting`, and all three `overrideCountLabel` values.
- `fenzit-web/src/pages/AdminSettingsPage.test.tsx` — pins `Console`, `Settings` (breadcrumb and
  heading), `This server does not have the employee app settings yet` and
  `The page did not reach the server`.
- `fenzit-web/src/pages/AdminLeavePage.test.tsx` — pins the tab order
  `Requests`, `Upcoming Leaves`, `Config` and the `Page sections` landmark.
- `fenzit-web/src/pages/AdminPage.test.tsx` — pins the sidebar row `Settings` and its
  `href="/admin/settings"` (the row must no longer be disabled).
- `fenzit-web/src/utils/errorMessages.test.ts` — pins `NOT_AN_EMPLOYEE` →
  `not an employee of this company`. `APP_MODULE_DISABLED` is mapped but not yet asserted there.
- `fenzit-app/src/components/ConnectionErrorState.test.tsx` — pins
  `Something went wrong at our end. Try again in a moment.`, `No connection`,
  `Check your mobile data or Wi-Fi, then try again.`, and that a failed load never shows
  `No connection`.
- `fenzit-app/src/features/appModules/ModuleGate.test.tsx` — pins `Not available`,
  `This screen can't open right now`, `Go back and try another way in.`, the `Go back` button, and
  the assertion that the setting's name never leaks (`not.toMatch(/payslip/i)`).
- `fenzit-app/src/features/technicianApp/ProfileScreen.test.tsx` — pins
  `Could not load your profile`.
- `fenzit-app/__tests__/tech-jobs-screen.test.tsx` — pins the `Add job` button appearing only
  while `create_jobs` is on.
- `fenzit-be/src/app-modules/app-modules.service.spec.ts` — pins the exact 403 body
  `Your company owner has turned off Payslips.`
- `fenzit-be/src/jobs/employee-submission.spec.ts` — pins
  `Your company owner has turned off Create jobs. Ask them to turn it on.`
- `fenzit-be/src/jobs/employee-created-jobs.spec.ts` — pins the `Ask them to turn it on` fragment.

**Not pinned, safe to rewrite freely:** `Saved`, `Saving…`, `That change was not sent. Try again.`,
`Manage`, `Previous`, `Next`, `Search`, `Unnamed person`, the sheet's two empty states, the pager
range, `Changed by … on …` / `an owner`, `Company setting: on|off`, the admin/inactive notes in the
person panel, and the whole of groups 5 (other than the pinned lines above) and 7.

**Deliberate copy running in two voices** — worth a decision, not a bug: the console says
`This is turned off for your company. Ask your company's owner to turn it back on.` while the
backend's own sentence says `Your company owner has turned off {label}.` The app can show the
backend's text verbatim, so the same fact can read two ways on one phone.
