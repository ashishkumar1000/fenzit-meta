# Companion: behaviour matrix

Every row is a decision the build and the tests must honour.

## Availability resolution

| Scenario | State / input | Expected behaviour | Failure handling |
|---|---|---|---|
| Company default only | No company row, no person row | Catalog default (on; off for Create jobs) | Malformed stored value is treated as absent, never as "off" |
| Company switched off | Company row off, no person row | Every member without an override sees it hidden | — |
| Person switched on | Company off, person on | That person sees it; everyone else hidden | — |
| Person switched off | Company on, person off | Only that person hidden | — |
| Override cleared | Person row deleted | Person returns to the company value immediately | — |
| Company value changes later | Person has an override | Override wins; the person's value does not move | Console shows "Own setting" beside that value |
| New joiner | Invited after the change | Inherits company defaults; no override row is created | — |
| Re-invited / re-activated member | Previous overrides exist | Overrides are keyed to the membership, so they still apply | Removed membership cascade removes its rows |

## App surfaces

| Scenario | State / input | Expected behaviour | Failure handling |
|---|---|---|---|
| Hidden module on the Attendance tab | `apply_leave` off | Banner and apply row both gone; no empty gap; My month and policy cards keep their place | — |
| Hidden Leave history, apply still on | `leave_history` off | Apply entry stays; history rows and the "no leaves yet" state are gone | — |
| Hidden My month | `my_month` off | Banner gone; the day sheet no longer offers "apply for this day" | — |
| Hidden policy card | `shift_location_policy` off | Card and the leave-form ⓘ sheet gone; check-in and late rules unchanged | — |
| Hidden Payslips | `payslips` off | Profile row gone; no empty card left behind | — |
| Hidden Your team | `your_team` off, person has no reports | Row gone; nothing else changes | — |
| Hidden Your team, person has reports | `your_team` off, headcount 3 | Row gone; an approval notification still opens the team queue in approvals-only posture with working Approve/Decline | A refused decision still shows the shipped "already handled" or not-an-approver message |
| Hidden Create jobs | `create_jobs` off | Add job action gone; the create-job routes are guarded | A pending job the person already created stays visible and decidable by the owner |
| Owner session | Owner opens the employee app | Sees everything; the switches never touch the owner | — |
| Viewer session | Any module off | Same hiding; modules needing a write (Create jobs) have no effect | — |
| Route reached directly | Notification tap or retained navigation state | Guard sends the person to the permitted parent; no hidden screen paints | No crash when the map is missing |
| Screen open when the switch flips | Owner saves while the employee is on the screen | The screen closes or the surface disappears on the next foreground refresh | An in-flight read that answers after the flip is discarded |
| App offline | The resolved map held for the session | The app keeps the value it already resolved; a foreground refresh corrects it when the network returns | A cold offline start falls back to catalog defaults (all visible, Create jobs off), which is today's behaviour |
| Older backend | Field absent from the boot read | App keeps today's visible behaviour | — |
| New console, old backend | Settings read lacks the feature (404) | Page shows an honest unavailable state with retry, worded as a missing feature rather than a lost connection | Retry re-runs the read |

## Backend refusal

| Scenario | State / input | Expected behaviour | Failure handling |
|---|---|---|---|
| Direct call for a hidden module | `POST /attendance/leave` with `apply_leave` off | `403 APP_MODULE_DISABLED` with a plain-English message naming the section | Client maps the code once; no raw message shown |
| Read for a hidden module | `GET /payroll/payslips/me` with `payslips` off | Same code and shape as the action refusal | Owner console reads the same data through its own owner-scoped route, unaffected |
| Own request cleanup | Cancel or revoke an existing leave request with `apply_leave` off | Allowed; the duty does not depend on the module | — |
| Approval duty | Approve or decline with `your_team` off | Allowed; the decision endpoints do not consult `your_team` | — |
| Cross-tenant attempt | Caller of company A names a member of company B | 404, indistinguishable from "no such person" | — |
| Platform staff attempts a write | Staff account with no company | 403; the permission is company-admin only | — |
| Expired subscription | Owner saves | 402 `SUBSCRIPTION_EXPIRED` from the existing guard | Console shows the shipped expired copy |
| Unknown module key | Body carries a key outside the catalog | 422 `VALIDATION_ERROR` (the app-wide validation status); nothing is written | — |
| Wrong value type | `enabled` is not a boolean or null | 422 `VALIDATION_ERROR`; nothing is written | — |
| No-op save | Same value as stored | 200 with the stored value; no audit row | — |
| Concurrent saves | Two owners change the same key | Last committed write wins; both audit rows exist with their old and new values | Neither write half-applies |
| Target is the owner | A per-person override names the owner | 400 `NOT_AN_EMPLOYEE`; only the owner (`is_owner`) is exempt — non-owner admins and viewers are configurable (story 28-20) | — |
| Target is invited or deactivated | Membership is not active | Allowed: the owner may set or clear a value before the person joins or while they are away; the row applies when they are active. The console says so beside the value | — |
| Target is removed | Membership is removed | 404 with a plain reason; no row is written | — |

## Console surfaces

| Scenario | State / input | Expected behaviour | Failure handling |
|---|---|---|---|
| Owner opens Settings | Owner session | Employee app tab loads; nested settings are reachable | Forbidden role is redirected with a reason, matching the other owner pages |
| Employee opens Settings URL | Employee session | Redirected out of the console section; no settings data is fetched | — |
| Employee profile door | Owner opens a person who is not an employee | App access block explains it is not configurable for the owner | — |
| Long roster | 200 employees | Search and paging keep the page fast; only the current page is read | — |
| Save fails | Network or 5xx | The switch returns to its stored value and the error appears beside it | Retry is a user action |
| Two tabs open in the same console | Owner changes the same value elsewhere | The stale tab shows the server value after its next load | Dirty-state guard warns before discarding |

## Accessibility and copy

| Scenario | Expected behaviour |
|---|---|
| Keyboard only | Every switch, manage link and row action is reachable and operable; the switch announces its on/off state and the component's name |
| Screen reader | The switch reads "Payslips, on" and, when overridden, the row says "Own setting"; the override count is a sentence, not a bare number |
| Reduced motion | No state change depends on animation |
| Narrow screen (360 px) | The component list, override count and manage action stack without horizontal scroll |
| Copy | Sentence case, "Employee", never "Technician"; a disabled control always says why; the tab is "Employee app" |
