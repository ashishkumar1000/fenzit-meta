---
title: 'Owner-controlled employee app availability — Settings tab, per-person overrides, server-enforced hiding'
type: 'feature'
created: '2026-12-01'
status: 'draft'
route: 'full'
review: 'REVISE — adversarial review 2026-12-01; 27 findings triaged and folded (11 patches, 16 patches/notes applied in place)'
review_source: 'subagent adversarial review'
lenses_ran: ['adversarial']
review_loop_iteration: 1
context:
  - 'artifacts/specs/spec-employee-app-visibility/SPEC.md'
  - 'artifacts/specs/spec-employee-app-visibility/modules.md'
  - 'artifacts/specs/spec-employee-app-visibility/edge-cases.md'
  - 'artifacts/planning-artifacts/ux-designs/ux-fenzit-2026-12-01-employee-app-visibility/DESIGN.md'
  - 'artifacts/planning-artifacts/ux-designs/ux-fenzit-2026-12-01-employee-app-visibility/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the employee app is all-or-nothing. Every employee sees Apply leave, the policy card, My month, Leave history, Payslips, Your team and Add job whether or not they use them, and the console's Settings row is drawn disabled. The owner has no way to say "this person does not use payslips" without support.

**Approach:** a per-tenant availability catalog with company defaults and per-person overrides, resolved on the server (`override ?? company ?? catalog default`); a new Settings tab in the console to set both; a second door on the employee profile; and server-refused reads/writes where a module owns its action, so the app's hiding is a courtesy and the API is the rule. `can_create_jobs` is folded into the same model so Create jobs has one truth.

</frozen-after-approval>

## Boundaries & Constraints

**Always:**
- One resolver, server-side. The app receives only its own resolved map; no client ever sees another member's overrides.
- **No stored procedures or functions are added.** Reads use a SQL view; writes are plain guarded SQL in one `PgPoolFactory.withTransaction` with the audit insert in the same transaction. The retired `set_member_job_settings` is dropped, not replaced by another function.
- Absent row = catalog default (all on, `create_jobs` off), so a company that never opens the page keeps today's behaviour.
- Owner writes carry a company-admin-only permission outside `ADMIN_PERMISSIONS`; platform staff cannot change a tenant's app.
- Deny-by-default: RLS on for every table, no policies, `revoke all` from `anon`/`authenticated`/`public`, `grant` to `service_role` only — and the **view** gets the same revoke/grant plus `security_invoker = true`, because Supabase's default privileges grant new public objects to `anon`/`authenticated`.
- One audit row per real change, with old and new values; a no-op save writes nothing. Concurrent saves are serialised by locking the tenant row (company change) or the membership row (person change) `for update` before the read-compare-write.
- Four modules are enforced server-side (Apply leave, My month, Payslips, Create jobs); three are display-only by design (Shift and location policy, Leave history, Your team) because the same read carries a duty or cleanup path. The exceptions are listed in the spec and in `modules.md`.
- A hidden module still lets the person clean up what they already own and keeps approvals and apply-on-behalf working.
- The employee app never renders a disabled control: the component is absent.

**Never:**
- No new runtime dependency in either frontend.
- No per-office, per-role or scheduled rules in this build.
- No `role="tablist"` for the Settings strip (it is page navigation).
- No `<input type="checkbox" switch>` (not Baseline Widely) and no polyfill.
- No change to the owner's own app surfaces.
- No dual-write of `can_create_jobs`: the column is retired in a second migration, never mirrored, and the drop ships only after the code that reads it is deployed.
- No test file until the owner confirms the feature on the live server (house test-timing rule); the one exception is the in-migration backfill assertion, which must run at migration time because the column no longer exists afterwards.

## Data model

Three tables and one view, all `public`, all tenant-scoped.

```sql
app_modules (
  key text primary key check (key in
    ('apply_leave','shift_location_policy','my_month','leave_history',
     'payslips','your_team','create_jobs')),
  label text not null, description text not null,
  default_enabled boolean not null,
  sort_order int not null
)                                     -- seeded catalog, platform-owned

company_app_modules (
  tenant_id uuid not null references tenants(id) on delete cascade,
  module_key text not null references app_modules(key),
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references users(id),
  primary key (tenant_id, module_key)
)

membership_app_modules (
  membership_id uuid not null,
  tenant_id uuid not null,
  module_key text not null references app_modules(key),
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references users(id),
  primary key (membership_id, module_key),
  foreign key (membership_id, tenant_id)
    references memberships(id, tenant_id) on delete cascade
)
```

The view is pinned, not left to interpretation:

```sql
create view public.effective_app_modules_v
  with (security_invoker = true) as
select m.id            as membership_id,
       m.tenant_id,
       m.user_id,
       am.key          as module_key,
       coalesce(o.enabled, c.enabled, am.default_enabled) as enabled,
       o.updated_at    as override_updated_at,
       o.updated_by    as override_updated_by,
       c.updated_at    as company_updated_at,
       c.updated_by    as company_updated_by
  from public.memberships m
  join public.app_modules am on true
  left join public.company_app_modules c
         on c.tenant_id = m.tenant_id and c.module_key = am.key
  left join public.membership_app_modules o
         on o.membership_id = m.id and o.module_key = am.key
 where m.status <> 'removed';

revoke all on public.effective_app_modules_v from public, anon, authenticated;
grant select on public.effective_app_modules_v to service_role;
```

`status <> 'removed'` keeps a removed person out of the owner's counts (removal is a status flip, so the cascade never fires). The `memberships × app_modules` cross join guarantees a row per module even when neither override nor company row exists.

**Create jobs backfill** — only the people it is `true` for, so everyone else still falls through to the company value:

```sql
insert into public.membership_app_modules (membership_id, tenant_id, module_key, enabled, updated_by)
select m.id, m.tenant_id, 'create_jobs', true, null
  from public.memberships m
 where m.can_create_jobs is true and m.status <> 'removed';

insert into public.company_app_modules (tenant_id, module_key, enabled, updated_by)
select t.id, 'create_jobs', false, null from public.tenants t;

do $$
declare backfilled int; expected int;
begin
  select count(*) into expected from public.memberships
   where can_create_jobs is true and status <> 'removed';
  select count(*) into backfilled from public.membership_app_modules
   where module_key = 'create_jobs' and enabled;
  if backfilled <> expected then
    raise exception 'create_jobs backfill mismatch: % of %', backfilled, expected;
  end if;
end $$;
```

**Two migrations, applied in this order:**

1. `20261201000002_app_modules_catalog.sql` — tables, view, seeds, grants, backfill, assertion. The column and the function still exist, so this migration is safe on its own.
2. `20261201000003_retire_can_create_jobs.sql` — `drop function public.set_member_job_settings(...)` and `alter table public.memberships drop column can_create_jobs`. Applied **only after** the rewired backend is running, because plpgsql bodies are not dependency-tracked and old pods still hold the old query.

`job_approval_required` stays on the membership and is unrelated to visibility.

## API contract

| Route | Permission | Behaviour |
|---|---|---|
| `GET /users/me` | `@AnyMember` | adds `appModules: Record<ModuleKey, boolean>` to the employee/viewer branch and the company branch; the no-company early return omits it; an owner's values are all true |
| `GET /app-modules/me` | `@AnyMember` | lean foreground refresh: `{ modules }`, one view read; no company → catalog defaults |
| `GET /app-modules/settings` | `app_access.configure` | catalog + company defaults + per-module override counts |
| `GET /app-modules/members?q=&page=&pageSize=&moduleKey=` | `app_access.configure` | paginated non-owner, non-removed members with `overrides`, `effective`, `name`, `employeeCode`, `status`; filter parsing reuses the `/members/page` DTO shape so the two rosters cannot drift |
| `GET /app-modules/members/:userId` | `app_access.configure` | the profile door: per module `{ company, override, effective, updatedBy, updatedAt }`, the newest of the person and company stamps |
| `PUT /app-modules/global` | `app_access.configure` | `{ moduleKey, enabled }` |
| `PUT /members/:userId/app-modules` | `app_access.configure` | `{ moduleKey, enabled: boolean \| null }`; null clears the override |
| `PATCH /members/:userId/job-settings` | `member.job_settings` | unchanged request/response; `canCreateJobs` now reads and writes the `create_jobs` module row |

Errors: `APP_MODULE_DISABLED` (403) for enforcement, `VALIDATION_ERROR` (400) for an unknown key or wrong type, `RESOURCE_NOT_FOUND` (404) for a cross-tenant or missing member, `NOT_AN_EMPLOYEE` (400) when the target is an owner. The existing `SubscriptionExpiryGuard` gives owner writes their 402 unchanged.

## Enforcement map

| Module | Refusal |
|---|---|
| `apply_leave` | `POST /attendance/leave` → `APP_MODULE_DISABLED`; cancel/revoke untouched |
| `my_month` | `GET /attendance/me/monthly` |
| `payslips` | `GET /payroll/payslips/me`, `GET /payroll/payslips/me/:month`, `POST /payroll/payslips/me/:month/pdf` |
| `create_jobs` | `POST /jobs` for an employee creator (replaces the `can_create_jobs` read in `employee-submission.ts`) |
| `shift_location_policy` | none — display-only; `GET /attendance/me/summary` untouched |
| `leave_history` | none — display-only; the same list feeds the My-month cancel/convert path |
| `your_team` | none — display-only; entry points hidden, approvals and apply-on-behalf keep working |

Enforcement is one primary-key read on `(membership_id, module_key)` per request, memoised for the request so a controller and its service do not look twice. The owner's console reads are never gated.

## Code map

**fenzit-be**
- `supabase/migrations/20261201000002_app_modules_catalog.sql` — tables, pinned view, seeds, RLS/grants, backfill + assertion.
- `supabase/migrations/20261201000003_retire_can_create_jobs.sql` — drop the function and the column (applied after the code deploy).
- `src/app-modules/app-modules.module.ts` / `.controller.ts` / `.service.ts` / `dto/*.dto.ts` — catalog, owner reads/writes, `resolveForMembership()` used everywhere.
- `src/common/permissions/permissions.ts` — `app_access.configure` on `COMPANY_ADMIN` only.
- `src/common/enums/error-code.enum.ts` — `APP_MODULE_DISABLED`.
- `src/common/members/audit-rows.ts` — an additive `insertCompanyAuditRows` that writes `target_user_id = null` with the same guards; existing helper untouched.
- `src/common/members/company-members.ts` — stop selecting `can_create_jobs`; take `canCreateJobs` from the view/join so `/members`, `/members/page` and the reports read stay correct.
- `src/job-reports/job-report-data.ts` — same swap for the member load behind job reports.
- `src/users/users.service.ts` — `appModules` on the three branches; `readOwnTeam` unchanged.
- `src/jobs/employee-submission.ts` — resolve `create_jobs` instead of `can_create_jobs`.
- `src/members/members.service.ts` + `dto/job-settings.dto.ts` — job settings write goes through the module row in one `withTransaction` with an audit row; the list filter `jobSetting` follows `effective_app_modules_v`.
- `src/attendance/me-leave.controller.ts`, `monthly.controller.ts`, `src/payroll/payroll-payslips.controller.ts` — one resolver guard each.
- `src/app.module.ts` — register the module.
- `docs/api-contracts.md`, `docs/data-models.md` — the new surface and tables.

**fenzit-web**
- `src/features/admin/adminLoader.ts` — add Settings to `sectionsFor("owner")`, use `pick(["/admin/settings"])`, drop the disabled literal.
- `src/pages/AdminPage.test.tsx` — update the two assertions that pin the old list and the disabled row (the "exactly once" invariant test stays).
- `src/app/routes.tsx` — `settings` route (page + loader + action); no `shouldRevalidate` opt-out.
- `src/features/admin/settings/settingsLoaders.ts`, `settingsAction.ts`, `settingsApi.ts`, `settingsModel.ts` — tab parsing, owner gate, intent-keyed action, API calls, pure helpers.
- `src/features/admin/settings/EmployeeAppTab.tsx`, `ComponentRow.tsx`, `OverrideSheet.tsx`, `OverrideControl.tsx`.
- `src/features/admin/components/Switch.tsx` (+ module CSS) — lifted from `LeaveTypeEditor`, with an accessible name that includes the state ("Payslips, on").
- `src/pages/AdminSettingsPage.tsx` (+ module CSS) — shell, header, `Tabs basePath="/admin/settings"`, skeleton, error card. The first tab is the bare path; `preserveSearch` stays off so a stale `?component=` cannot ride a tab click.
- `src/features/admin/components/employee/ProfileAppAccessPanel.tsx` (+ module CSS) — the second door.
- `src/features/admin/employeeProfileLabels.ts` — add the `app-access` section to `EMPLOYEE_PROFILE_TABS`.
- `src/features/admin/employeeProfileLoaders.ts` — add `app-access` to the `TABS` set and fetch that person's map.
- `src/pages/AdminEmployeeProfilePage.tsx` — the render branch for the new section.
- `src/utils/errorMessages.ts` — `APP_MODULE_DISABLED`.
- `src/testing/settingsPageKit.tsx` — test kit (test phase).

**fenzit-app**
- `src/services/resources/appModules.ts` — typed service, exported from `resources/index.ts` and `services/index.ts`.
- `src/features/appModules/visibilityStore.ts` — memory-only module store: catalog defaults → `/users/me` seed → `/app-modules/me` refresh; `registerReset`; 30s min-gap; `useAppModules()`; `isModuleEnabled()`. No MMKV: the persisted session has no user id, and a disk cache would paint one employee's map for another on a shared device. Precedence is server profile > fresh `/app-modules/me` > in-memory value > catalog default.
- `src/features/profile/useMyProfile.ts` — seed in `fetchProfile` **and** `setProfileFromServer` (the PATCH path returns the full profile).
- `src/services/appModuleEvents.ts` — reachability seam, initialised to the catalog defaults (true except `create_jobs`) so a tap works before the first fetch.
- `src/navigation/TechnicianTabs.tsx` — mount the lifecycle beside `useAttendanceAccessLifecycle`.
- `src/navigation/TechnicianRootNavigator.tsx` — wrap `TechNewJob`, `SelectCustomers`, `AddCustomer` in a `ModuleGate` **here only**; the owner stack keeps its own registrations untouched.
- `src/features/technicianApp/ProfileScreen.tsx` — hide Payslips and Your team rows. The Payslips row sits inside its own `<Card>`; move the conditional outside it so no empty card remains.
- `src/features/attendance/me/AttendanceTabScreen.tsx` — hide the apply banner, the policy card, the My month banner and the leave section independently.
- `src/features/attendance/me/AttendanceLeaveSection.tsx`, `AttendanceSummaryView.tsx`, `LeaveApplyScreen.tsx` (the ⓘ) — per-module presence.
- `src/features/attendance/me/AttendanceMyMonthScreen.tsx` — the day sheet's `onApplyLeave` is absent when `apply_leave` is off (the existing `undefined` seam the `history_only` posture already uses), so every "apply for this day" door disappears together.
- Route guards: `ModuleGate` wrappers in `TechnicianRootNavigator` around `LeaveApply`, `AttendanceMyMonth`, `MyPayslips`, `MyPayslipDetail`, `TechNewJob`, `SelectCustomers`, `AddCustomer` (draft). `YourTeam` stays open by design — approvals-only posture instead.
- `src/features/team/YourTeamScreen.tsx` — with `your_team` off, the People segment (the standing directory) is absent; the Leave and Jobs queues stay.
- `src/features/more/MoreScreen.tsx` — the viewer's Your team row follows the same module.
- `src/features/notifications/notificationTapModel.ts`, `src/features/push/pushTap.ts`, `src/features/notifications/NotificationsScreen.tsx` — no tap target reaches a gated route today (the notification kinds open job detail, reports, the Attendance tab, owner leave or Your team, which stays open), so the route gates are the seam and these three files are unchanged.
- `src/features/technicianApp/TechJobsScreen.tsx`, `TechNewJobScreen.tsx` — gate Add job on `appModules.create_jobs`; `canCreateJobs` stays on the wire only for older builds.
- `src/services/resources/users.ts` — `appModules` on `MyProfile`.

## Order and deploy

1. **S1a** migration 1 (tables, view, seeds, grants, backfill + assertion) — safe alone.
2. **S2** BE resolver + owner reads/writes + permission + audit helper + the `company-members`/`job-report-data` swap + job-settings rewire.
3. **S3** BE employee map + `/app-modules/me` + the four enforcement points.
4. **S1b** deploy the rewired backend, then apply migration 2 (drop function and column).
5. **S4** Web Settings page + Employee app tab + override sheet + nav enable + the two existing test edits.
6. **S5** Web employee profile App access block.
7. **S6** App visibility store + gates + guards + tap model.
8. **S7** Tests, after the owner confirms on the live server.

### Implementation notes (recorded while building)

1. **The profile door rides the profile route.** No separate
   `GET /members/:userId/app-modules` resource route: `employeeProfileLoader` gained the
   `app-access` tab and fetches the same `GET /app-modules/members/:userId` detail, and
   `employeeProfileAction` gained the `app-module` intent (through the shared
   `saveMemberFromForm`). One page, one loader, one revalidation.
2. **The app's unknown state renders the catalog defaults.** The map is never persisted, so a
   cold offline start already shows today's behaviour; `status: 'unknown'` only keeps a GUARDED
   ROUTE on the app loader until the profile seeds the store, so a direct link never opens a
   screen on a guess and never flashes a refusal.
3. **"Saved" stays until the next save.** The component row's confirmation does not fade after
   two seconds: the web repo forbids `useEffect` in `features/` and `pages/`, and a render-phase
   timer is worse than an honest, stable line.
4. **Every enable and disable asks first.** A flip opens a confirmation before
   anything is sent: a centred 480px native modal `<dialog>` with the icon and the
   title on one line, the consequence for that direction, and the one surprise
   (how many people keep their own setting, or which manager loses the team
   screen). It covers all three doors — the company switch, the sheet's per-person
   rows, and the profile block — with the same component and the same copy table
   (`moduleChangeCopy`). Cancel holds focus; Escape and the backdrop cancel; the
   confirm button names the change. A confirmation opened inside the exceptions
   sheet stops its `close` from reaching the sheet, so the roster stays open.
5. **The notification tap model is unchanged.** No tap target reaches a gated route (the kinds
   open job detail, reports, the Attendance tab, owner leave, or Your team, which stays open for
   approvals), so the route gates are the seam; the three tap files keep their current behaviour.

`fenzit-be` merges and deploys first. The response shape only grows (`appModules` added, `canCreateJobs` kept), so an older app build keeps working. `fenzit-web` and `fenzit-app` may then ship in either order.

## Test anchors (written after owner confirmation, except the migration assertion)

- In-migration assertion: the `create_jobs` backfill covers every person who had `can_create_jobs = true`, and raises if not.
- Resolution: catalog default, company off, person on, person off, clear, `create_jobs` default off, company change never moving an override, removed member excluded from counts.
- Refusal for the four enforced modules, each with a positive control that an enabled module still answers.
- Duty exceptions: cancel own leave with `apply_leave` off; approve and apply-on-behalf with `your_team` off.
- Tenant isolation: another company's member id answers 404; a platform staff write answers 403; a removed member answers 404.
- Concurrency: two saves of the same key serialise; the no-op save writes no audit row.
- Console: owner gate, per-tab fetch, save/revert, count accuracy, accessible switch name, keyboard, 360px.
- App: absence per surface (no empty Payslips card), guard per route, notification tap, cold offline start = catalog defaults, older backend keeps everything visible, Add job follows the module.

## Design references

- Spines: `DESIGN.md` and `EXPERIENCE.md` (IA, copy table, state patterns, five key flows).
- Stitch project `15998304099482453880`: desktop tab, mobile tab, exceptions sheet, profile block.
- `modern-web-guidance`: `switch` (role=switch button, no polyfill), `tabs` (links, not tablist), `form-factor-adaptation`.

## Review findings record

| # | Finding | Verdict |
|---|---|---|
| 1 | Two unlisted `can_create_jobs` readers (`company-members.ts`, `job-report-data.ts`) | Patched — both in S2 |
| 2 | View inherits `anon`/`authenticated` grants | Patched — revoke/grant + `security_invoker` pinned in DDL |
| 3 | Degrading `team` made approvals-only unreachable | Patched — `your_team` is display-only; `team` untouched; spec updated |
| 4 | Dropping the column while the function still writes it | Patched — two migrations, function+column dropped after the code deploy |
| 5 | Backfill wrote a row for everyone | Patched — only `can_create_jobs is true` |
| 6 | Refusing the leave list broke My-month cancel | Patched — `leave_history` display-only; spec updated |
| 7 | No per-person read with actor/time | Patched — `GET /app-modules/members/:userId` + stamps on the view |
| 8 | Audit helper cannot write a company-scope row | Patched — additive `insertCompanyAuditRows` |
| 9 | Guards on routes shared with the owner stack | Patched — `ModuleGate` only in the technician navigator |
| 10 | Backfill test impossible after the drop | Patched — assertion inside the migration |
| 11 | View FROM clause unspecified | Patched — pinned DDL with status filter and coalesce |
| 12 | Empty Payslips card | Patched — conditional outside the `<Card>` |
| 13 | Profile section whitelist not mapped | Patched — `employeeProfileLabels`, loader union, render branch |
| 14 | Two web tests pin the old nav | Patched — named as edits in S4 |
| 15 | Spec said checkbox, plan said button | Patched — spec constraint amended |
| 16 | MMKV key needs a user id the session lacks | Patched — memory-only store, no disk cache; spec/edge-cases amended |
| 17 | Seed precedence and the PATCH path | Patched — explicit precedence, seed in both paths |
| 18 | Two flags for create jobs | Patched — app reads `appModules.create_jobs`; wire field kept for old builds |
| 19 | Day-sheet apply CTA not mapped | Patched — `DayDetailSheet`, `dayDetailModel`, screen added |
| 20 | Notification seam default and three call sites | Patched — defaults to catalog values; all three call sites listed |
| 21 | No-op/concurrent semantics need a lock | Patched — `for update` on the tenant/membership row |
| 22 | `/app-modules/me` no-tenant case undefined | Patched — catalog defaults; `/users/me` branches named |
| 23 | Tab address vs house convention | Patched — bare path is the first tab; `preserveSearch` off |
| 24 | `/app-modules/members` duplicates `/members/page` | Accepted with reason — the settings roster is a different projection; it reuses the filter DTO shape so parsing cannot drift |
| 25 | Accessible name must include state | Patched — lifted switch composes "name, on/off" |
| 26 | DESIGN/EXPERIENCE disagree on count interactivity | Patched — count is a shortcut above zero, plain text at zero |
| 27 | Resolver adds a read per request | Patched — PK lookup memoised per request |

## Risks

- `your_team` is entry-point-only by design; a manager can still reach the queue from a notification. The approvals-only flow is tested explicitly.
- Retiring `can_create_jobs` touches the job-settings dialog, the members list filter, the shared roster read and job creation in one release; the two-migration order and the derived response field keep it invisible to clients.
- A stale app that does not know `appModules` shows everything — accepted, and it is today's behaviour.


## Live verification (2026-12-01, local BE + probe tenant `24-4 Probe 0226`)

Ran against the working tree's backend (dev database) with the web console in a
browser and the Android build on a Pixel 6.

**Backend matrix — 47 of 47 contract cases pass.** Reads (`/app-modules/me`,
`/app-modules/settings`, `/app-modules/members` with search and paging, member
detail), permission refusals (employee → 403), the four enforced modules
(`APP_MODULE_DISABLED` on payslips list and PDF, my month, leave create, job
create), the three display-only modules leaving their reads open, cancel/convert
and approvals staying reachable, override precedence and clearing, owner-only
target refusal, unknown keys, and audit rows (`app_module.company_change` /
`app_module.member_change` with old/new values).

**Web console pass.** Rows and switch names on the Settings tab; the
confirmation dialog in both directions (turn off and turn on), Cancel, and
Escape/backdrop closing it with focus returning to the switch; saving and
reloading to prove persistence; the per-person sheet with its roster, search,
no-match state and pager (exercised with `PAGE_SIZE = 1`, then reverted); a
person's Off / On / Company (clear override) and its effect on the row; the
second door from the employee profile, including the nested dialog that leaves
the sheet open underneath; the Your team warning in both the row and the
dialog; full-width card; dialog centred with the icon and title on one line;
the load-failure card with Retry; a row-level save failure showing the error
and reverting the switch; the expired-plan screen; and responsive layout at
360, 390, 768 and 1024 with no horizontal overflow (dialog 328px at 360,
sheet full-screen at 360). The backend was stopped mid-write to prove the
timeout copy and the recovery path.

**Android pass.** With attendance set up in the probe tenant (office, hours,
grace, weekly offs, two enrolled and onboarded employees): Payslips row gone
with no gap; Your team row gone; a Create jobs override showing Add job and
opening the form, then clearing it hiding the row; relaunching on a gated route
showing "Not available" with Go back; Apply for leave off hiding the banner and
the day-sheet apply door; Shift and location policy off hiding the card and the
leave form's ⓘ (present when on); My month off hiding its banner and its route
guard blocking on cold start; Leave history off hiding the LEAVE head and rows,
and a leave applied in the app appearing once it is back on; and — the corner
that matters most — Your team off with a leave notification still opening Your
team in the approvals-only posture (Leave/Jobs segments, Approve/Decline), with
the approval going through and the queue emptying.

**Six defects found live and fixed in this pass.**

1. **The console could not save anything.** `settingsApi` posted a JSON string
   without `Content-Type`, so the BE parsed an empty body and answered 422
   ("moduleKey must be a known component"). Every other API module sets the
   header; these two calls now do too.
2. **Add job opened a blocked screen.** `TechNewJobScreen` still gated on the
   profile's boot-time `canCreateJobs`, so a setting turned on while the app was
   open showed the button and then refused the screen. The route is already
   `ModuleGate`-wrapped and the server re-checks the same view, so the stale
   check is gone.
3. **The owner's map disagreed between endpoints.** `/users/me` force-trues a
   `company_admin`'s map, `/app-modules/me` returned the company values, so a
   foreground refresh could pull an owner's surfaces away. The lean endpoint now
   answers all-true for an owner, matching the boot map.
4. **The manager count named the wrong people.** `managersWithReports` counted
   company admins as reporting managers, so the Your team warning said "1 more
   manager too" about someone who cannot lose approvals. The count now excludes
   company admins.
5. **Backdrop close read a stale ref.** The dialog closed on a backdrop click
   only when React had already committed a ref it could not guarantee; it now
   tests `event.currentTarget` against the dialog box.
6. **An unnamed person printed "null".** `moduleChangeCopy` fell through to
   `String(null)` for a member with no name; it now falls back to the employee
   code and then to "this person".

**Negative pass (same day, after the walkthroughs above).** The refusal table in
`edge-cases.md` was exercised directly against the running backend: no-op save
(200, no audit row), wrong value types and unknown keys (422, nothing written),
cross-tenant member (404), a target that is the owner or any company admin (400),
an invited membership (see the divergence below), platform staff with no company
(403 on read and write), expired subscription (402 on both writes, reads still
200 so the page can render), and two simultaneous writes (both 200, last
committed wins, two audit rows chained old→new). The audit count was read before
and after each group to prove the refusals wrote nothing.

On the web: an employee session opening `/admin/settings` is redirected to
`/admin/me` with no `app-modules` request; the owner's profile door for another
company admin shows the "cannot be changed here" note; a 404 from the settings
read (an old backend) shows the unavailable card with Retry; a real Tab key walks
switch → Manage → next switch, Space opens the dialog with Cancel focused,
Escape closes it and returns focus to the switch, and the switch honours
`prefers-reduced-motion`.

On the device: a person-level off with the company still on hides that one row
(no gap); My month off removes its Attendance entry and the day sheet with it;
an employee who already created a job still sees it in My jobs after Create jobs
is turned off (Created 2 / Pending 1 unchanged) while no Add job entry appears;
dropping the server connection mid-session keeps the resolved map (Payslips stays
hidden, no error flash); a cold start with the server unreachable does not crash
and shows the "Could not reach the server" card with Retry.

**Six divergences found in the negative pass, all resolved on 2026-12-01.**

1. **Invited and deactivated members are configurable.** Kept the build's
   behaviour — the roster lists them on purpose and the console already says
   "This person is not active right now…" — and changed `edge-cases.md` to say
   so, splitting the old "removed or invited" row into two.
2. **Body validation answers 422, not 400.** The spec now says 422, matching the
   app-wide `ValidationPipe`; the controller's `@ApiResponse` follows.
3. **The owner-target refusal used `VALIDATION_ERROR`.** It now answers 400
   `NOT_AN_EMPLOYEE` as the spec says; the web maps the code to plain English.
4. **The profile door called every company admin "the company owner".** Copy is
   now "is a company admin".
5. **A 404 said "The page did not reach the server".** The loader now separates
   `offline` from `unavailable`, and the page words a missing feature as "This
   server does not have the employee app settings yet."
6. **After a cold offline start, Retry recovered the home but not the profile.**
   The Profile tab now shows the failure with a Try again instead of spinning
   forever, and the home's Retry reloads the profile too — so the greeting, the
   Attendance tab and the module map seeded from it all recover without a
   relaunch. The failure itself was redesigned in Stitch ("Today — Offline
   State") and now renders as a deliberate state — a white card with a cloud-off
   medallion, a title and one sentence of advice — instead of a bare red banner.
   `ConnectionErrorState` picks "No connection" and the data/Wi-Fi advice from
   NetInfo, and the failed-load copy otherwise, so a server fault is never
   blamed on the person's connection. Both the Today and Profile first-load
   failures use it.

**Not covered live:** push notifications (no way to send one here) and iOS (no
simulator in this environment). The "already handled" refusal on a second
decision was not raced live; the suite owns it.

**Copy rewrite applied (2026-12-01, owner-supplied simple English).** Every
user-facing string in the three repos now follows
`copy-rewrite-employee-app-visibility.md` (the inventory is
`copy-employee-app-visibility.md`). Two deliberate deviations:

- The rewrite's section-8 descriptions are written as "what happens when you
  turn it off" ("Employees can no longer see…"). The console shows a
  description as a plain, always-visible explanation while the feature may be
  on, so the catalog keeps neutral, present-tense descriptions and the
  on/off consequences live in the confirmation dialog (section 1C).
- `shift_location_policy` is renamed "Shift and location rules" in code and in
  a new catalog migration, because migration 1 was already applied.

Copy lives in `20261201000004_app_modules_copy.sql` (idempotent; 7 rows on the
first run, 0 on the second, verified in a rolled-back transaction).

**Adversarial review (thorough, four lenses) and the fixes it earned.** The
lenses found real defects, all fixed and pinned:

- `ConnectionErrorState` treated NetInfo's `isConnected === null` as offline and
  never read the current state on mount; it now seeds from `NetInfo.fetch()`
  and keeps `null` as "unknown".
- `ModuleGate` could spin forever on a cold offline start; the wait state now
  carries a Back action. `SelectSkills` was the one create-jobs picker without
  a gate — it has one now.
- `TodayScreen`'s Retry called `loadMyProfile()` unforced, so inside the focus
  TTL it refreshed jobs but not the profile/module map; it is forced now.
- The roster's phone search matched every member with no phone on file
  (`digits.endsWith("")`); guarded.
- `SetMemberAppModuleDto` let an omitted `enabled` mean "clear"; an omitted key
  is now a 422 and only an explicit `null` clears.
- `setCompanyModule` reported a missing company as "That person is not an
  active member"; it has its own company-scoped 404.
- `setJobSettings` compared the raw override instead of the resolved value, so
  "off" against a company-wide "on" silently did nothing; it reads the view and
  the non-employee refusal carries `NOT_AN_EMPLOYEE` again.
- Names-only member reads (technician list, job history, reports) skip the
  create-jobs view read, so a preference fault cannot 500 them.
- Web: the sheet's `.range` class existed in JSX but not CSS; a fractional
  `page` was passed to the API; an unknown component key filed its error under a
  fabricated `payslips` row (both doors now answer 400); the confirmation icon
  inferred direction from the button text (now an explicit `direction`); the
  Leave page's sidebar description still described the old tab order.
- New tests close the review's coverage gaps: the resolver's phone search,
  company-lock copy, omitted-vs-null DTO, the job-settings resolved-value
  regression, `/users/me`'s `appModules` map and its fail-open, the report
  member loader, route-level `APP_MODULE_DISABLED` for the four enforced
  routes, the store's boot seed through `useMyProfile`, the console's two write
  paths (company/member/company-clear bodies), off-state absence on Attendance,
  the leave section, Profile and More, the day-sheet CTA, the navigator's gate
  wiring, and `ModuleGate`'s default-off case.

**Migrations 3 and 4 are written, not applied.** `20261201000003` drops
`set_member_job_settings` + `memberships.can_create_jobs` (S1b — run only after
the rewired backend is deployed); `20261201000004` updates the catalog copy.

**Gates after the rewrite and the fixes:** backend 216 suites / 4075 tests,
build typecheck clean, no new lint; web 1689 tests, typecheck, 258 CSS pairs,
format, build green; app 374 suites / 4841 tests, typecheck with only the known
pre-existing `TrialRenewalReminder.test.tsx:60` error.
