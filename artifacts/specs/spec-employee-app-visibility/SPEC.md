---
id: SPEC-employee-app-visibility
companions:
  - modules.md
  - edge-cases.md
  - ../../planning-artifacts/ux-designs/ux-fenzit-2026-12-01-employee-app-visibility/DESIGN.md
  - ../../planning-artifacts/ux-designs/ux-fenzit-2026-12-01-employee-app-visibility/EXPERIENCE.md
sources: []
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate.

# Owner-controlled employee app availability

## Why

**A pain to solve.** The company owner decides how their business runs, but the employee app is all-or-nothing: every employee sees Apply leave, the shift policy card, My month, Leave history, Payslips, Your team and Add job whether or not that employee needs them. A delivery-only employee does not need payslips; a supervisor without reports should not see a dead "Your team"; an owner who has not finished payroll setup does not want a Payslips row that opens an empty screen. Today the owner cannot say "this person does not use this" without calling support. The console already has a Settings section in its navigation (drawn disabled), and the house pattern for per-employee capability already exists (`can_create_jobs`, `job_approval_required`, set by the owner with an audit row). This feature turns that into complete, company-wide control: one place to switch a component off for the whole company, and one place to make an exception for a single person.

## Capabilities

- **CAP-1**
  - **intent:** The owner can switch each employee-app component on or off for the whole company.
  - **success:** A change saves, appears as the company setting on reload, and applies to every non-owner member who has no personal override, without an app release.
- **CAP-2**
  - **intent:** The owner can override any component for one person, and clear the override back to the company setting.
  - **success:** The person's effective value follows the override; clearing it returns to the company value; changing the company value never overwrites an existing override.
- **CAP-3**
  - **intent:** The employee app shows only the components that are available to that signed-in person.
  - **success:** A disabled component has no entry point anywhere (no row, banner, tile or segment), no placeholder, and its routes cannot be reached, including from a notification tap.
- **CAP-4**
  - **intent:** The backend refuses a disabled component's action or read regardless of what the client does.
  - **success:** A direct API call for a disabled component answers a stable `APP_MODULE_DISABLED` error with a plain-English message; an enabled component is unaffected; the owner's console reads are never blocked.
- **CAP-5**
  - **intent:** The owner can see, for every component, the company setting, how many people have a personal setting, and the history of who changed what and when.
  - **success:** The Settings tab shows the effective company value and an override count per component; the employee profile shows the same person's values; each change writes one audit row naming actor, company, target and old/new values.
- **CAP-6**
  - **intent:** The exception cases behave safely: a manager with reports, a viewer, a new joiner, an employee with pending records, and an offline or older client.
  - **success:** Approvals remain actionable for a manager whose Your team is off; a new joiner inherits company defaults; disabling a component never deletes or cancels existing records; an older client that does not know the field keeps today's visible behaviour.
- **CAP-7**
  - **intent:** "Create jobs" is one control shared by the Settings tab, the employee profile and the job-creation API.
  - **success:** Setting it in either place changes the one truth; the employee's Add job action, the API's create check and the existing job-settings dialog all agree; the two values can never disagree.
- **CAP-8**
  - **intent:** The owner reaches the feature from the console's Settings section as its first tab, and from an employee's profile as a second door.
  - **success:** Settings appears enabled in the console navigation for an owner and opens with the Employee app tab; an employee profile shows the same seven values for that person; neither door can write a value the other disagrees with.
- **CAP-9**
  - **intent:** A change reaches installed apps without shipping a new build.
  - **success:** After an owner saves, an installed app shows the new availability on its next launch or foreground. The resolved map is held for the session; a cold offline start falls back to the catalog defaults, which are today's visible behaviour.

## Constraints

- Disabled means hidden in the app and, wherever a component owns an action or a read of its own, refused by the backend with a stable code. Four modules are enforced that way: Apply leave, My month, Payslips, Create jobs. Three are display-only by design, because the same read carries a duty or a cleanup path: Shift and location policy (the punch flow needs the summary), Leave history (the My-month day sheet finds the request to cancel or convert through the same list), and Your team (notification-driven approvals and apply-on-behalf need the team reads). The display-only exceptions are enumerated, never silent.
- The server resolves effective availability; a client receives only its own resolved map and never another member's overrides.
- **No new stored procedures or functions** — the owner's hard rule. Writes are plain guarded SQL inside one NestJS transaction with the audit row; reads use a view. The existing `set_member_job_settings` function is replaced, not extended.
- Module keys are a fixed vocabulary, database-CHECK-constrained and mirrored by a TypeScript union; owners cannot create modules.
- Absent configuration means today's behaviour: every module defaults on except Create jobs, which stays off.
- Owner writes need a company-admin-only permission kept out of the shared admin set, so platform staff cannot change a company's employee app; reads of one's own map need no special permission.
- New tables are deny-by-default: RLS enabled with no policies, revoked from `anon` and `authenticated`, granted to `service_role` only; every service query still filters by `tenant_id`.
- Every change writes one audit row in the same transaction with actor, company, target and old/new values.
- Turning a component off never deletes data, cancels pending records or blocks approval routing. Decision endpoints stay reachable for a manager whose Your team is off.
- Shift and location policy is display-only; the punch flow keeps its summary read, so check-in never breaks because the card is hidden.
- Backend deploys first. The app and the console keep today's behaviour when the field is absent.
- No new runtime dependency. The web toggle is a `role="switch"` button (the pattern already shipped in `LeaveTypeEditor`), not the platform's `<input type="checkbox" switch>`, which is not Baseline Widely, and no polyfill is added.
- The console page works at 360, 390, 768 and 1280 px with no horizontal scroll, is keyboard operable and meets WCAG 2.2 AA.
- The employee app composes its existing design-system components; a new primitive is added only if the design cannot be built from the shipped kit.
- Schema changes are allowed (pre-launch); retiring `can_create_jobs` is a one-way migration with a backfill, not a dual-write.

## Non-goals

- No per-office, per-role or time-scheduled company defaults in v1.
- No "visible but read-only" middle state; a component is on or off.
- No standalone Customers module in v1 (employees have no Customers screen).
- No owner-editable catalog, custom modules or module ordering.
- No change to the owner's own app surfaces; the owner keeps every screen.
- No per-field redaction inside a module (for example payslip net versus full breakdown).
- No employee-facing "what is hidden and why" screen, and no request-access flow.
- No offline queueing of setting changes on the console.

## Success signal

An owner opens Settings, turns Payslips off for the company, then turns it on for one delivery supervisor. Every other employee's app loses the Payslips row and its API answers `APP_MODULE_DISABLED`; that supervisor still opens their payslips. The audit trail shows both changes with the actor and the old and new values, and no database function was added.

## Assumptions

- Owner means the `company_admin` membership role; platform staff hold no company and only read the audit trail. **Amended (story 28-20):** only the one `is_owner` member is exempt from the switches; non-owner admins are tracked members and configurable like viewers (per-person overrides allowed), and the copy no longer calls every admin "the company owner".
- Viewers are covered by the switches, but a module that inherently needs a write (Create jobs) has no effect on them.
- Hidden means absent, matching the app's existing absent-not-disabled posture.
- The app's boot profile read carries the resolved map, so first paint needs no extra round trip.
- A new joiner inherits the company defaults; no per-person row exists until the owner creates one.

## Open Questions

- Should a later release add a visible-but-read-only state between on and off?
- Should later releases allow per-office or per-role company defaults instead of one company default per module?
