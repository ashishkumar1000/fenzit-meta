# Plan — fenzit-web test coverage uplift (2026-12-17)

Status: COMPLETE 2026-12-17 — all 9 workstreams built, reviewed (BMAD + ponytail per group + final whole-diff review), fixed and re-reviewed.
Changes committed and pushed on `main` for both repos (web `5db9acf` + CI follow-up `203df5c`; plan record in meta).

Repo: `workspace/core/frontend/fenzit-web` (main only; no branches/worktrees). Do not commit or push without owner consent.
Test-only work: agents write tests only; production/CSS fixes are reported with a failing test + minimal diff and applied
serially by the lead after writers quiesce, then re-tested. (Owner rule: if a test and code disagree, fix the code.)

## Baseline (measured 2026-12-17)

- Line coverage: **87.62%** (43,653 / 49,823 lines) across 531 lcov file records (225 files with missed lines; lcov also
  lists the public helper modules loaded by tests). `coverage-baseline.json` = 87.61 (raised in CI after this improvement).
- Suite: **3,432 tests across 273 files**, full `bun run test:cov` green (3,432 pass / 0 fail) after the P0 fix below.
  Earlier on the pre-P0 tree one full-suite run had 1 intermittent failure: `src/pages/AdminMePage.test.tsx` → "keeps
  focus during a slice retry, then lands on that card's alert if it fails again". P0 fixed the underlying race.
- Uncovered lines: **6,170** across 225 files (unchanged after P0; helper is fully covered). The 9 workstreams below
  plus the lead-owned `AdminMePage` 17 lines partition all 6,170 missed lines with no overlap. Exact per-group manifests
  are in the Appendix.
- Non-lcov/dead files: `src/features/admin/config/ForceUpdateFields.tsx` is never imported anywhere (only self-reference),
  so it is not in lcov and excluded from G2. Decision: do not import dead code just to add it to coverage; record as a
  conscious accept / owner cleanup question in the build record (ponytail: candidate for deletion later). Other
  non-lcov files (`main.tsx`, `dossier-types.ts`, `reviewTableTypes.ts`, `payrollViews.ts`) stay out of scope.
- Counts were measured before the lead-owned P0 fix. P0 adds a small fully-tested helper (LF/LH both rise; missed
  lines do not) and may cover a few `AdminMePage` lines; missed-line manifests are guidance and will be re-derived from
  `coverage/lcov.info` after P0 if needed, but no group's ownership changes.

## Goal

Close behavioural coverage gaps in the weakest product surfaces. Tests must prove requirement behaviour as a QA
engineer thinks: boundaries (empty / zero / one / many), malformed/adversarial input, failure and error paths, race and
ordering, permissions/tenant isolation, loading/empty/error states, keyboard/focus/dialog semantics, copy/contracts.
Every new test must name the behaviour it protects and fail if that behaviour regresses. This is not a line-ticking
exercise: accepted residual gaps (especially decorative SVG path lines) are recorded with a reason in the build record.

## Hard rules for every writer agent (carry into each dispatch)

- Read `workspace/core/frontend/fenzit-web/CLAUDE.md` and relevant sections of `docs/repos/fenzit-web/standards.md`.
- **Bun only.** Run `bun run test <your files>` (which invokes `bun test --timeout=15000`). Never npm/yarn/pnpm,
  never Vitest/Jest.
- **No commit/push/branch/worktree/git mutation.** Work only in the shared main working tree.
- **No repository-wide commands:** do not run `bun run test` without file args, `test:cov`, `build`, `lint`,
  `typecheck`, `format:check`, `coverage:check`, `coverage:bump`, `bun fmt` (repo-wide), or scripts. The lead runs those
  after writers quiesce. Only targeted `bun run test <files>` and read-only inspection commands are allowed.
- **One writer per file; stay inside your workstream's owned paths.** Do not edit files owned by another group.
- **Test-only during the parallel wave.** Do not edit production `.ts`/`.tsx` or `.module.css` files. If a test exposes a
  genuine requirement/behaviour defect, stop on that file, keep the failing test or report the failing case + minimal
  proposed source patch to the lead, and continue other owned tests. Never weaken an assertion to match code.
- **Do not touch shared/lead-owned files:** `src/testing/**`, `src/theme/**`, `src/styles/**`, `scripts/**`,
  `package.json`, `bun.lock`, `bunfig.toml`, `coverage-baseline.json`, `.github/**`, `src/pages/AdminMePage.tsx`,
  `src/pages/AdminMePage.test.tsx`, `src/features/admin/meRetryFocus.ts` + its test. If a shared helper is missing,
  write a local helper in your own test file or report it; do not edit shared kits. If you need a jest-dom matcher not
  declared in `src/testing/bun-test.d.ts`, report it — do not edit that file.
- **No new dependencies.** No `.only`, `.skip`, `any`, `@ts-ignore`, internal-module mocks, snapshots,
  regex/source-text/CSS-class assertions, or render-only tests (except the decorative SVG contract below).
- **Deterministic async only:** deferred promises + `act`/`findBy*`/`waitFor`; no fixed `setTimeout` sleeps for UI
  settling; wrap router/loader resolution in `act`; avoid new act warnings. For API/action tests use the wire contract
  through `src/testing/fetchMock.ts`: method, URL/query, headers/idempotency, body, 204/empty-200/error_code mapping,
  permission/tenant refusals where applicable, and no unintended requests.
- **Extend before creating:** if an existing test file in your scope covers the module and is under ~300 lines, extend
  it with new behaviours instead of creating a near-duplicate file. Create a new `*.test.ts(x)` only when the existing
  file is large (roughly 300+ lines), the concern is separate, or no test file exists. Never duplicate existing
  setup/assertions. In your report list existing tests you read, behaviours already covered, and why any new file was
  needed.
- **Decorative art/glyphs:** test only the semantic contract (`aria-hidden="true"`, no accessible role/name/text, size
  or variant props where required, labels for meaningful icons). Do not assert SVG path/class markup or render every
  export merely to execute lines; record path-only residual lines as accepted gaps.
- **File size:** keep new/edited test files under ~300 lines (split by concern if larger). Match repo formatting
  (double quotes, semicolons, trailing commas, width 100) by hand; do not run a repo-wide formatter.
- **Targeted verification:** run each new/changed test file 3 times serially (`bun run test <files>`) and fix all
  failures/flakes before reporting. Do not run coverage.
- **Browser patterns:** no `modern-web-guidance` lookup is needed for pure unit/component tests of existing patterns; if
  you write or discover a browser-side production pattern issue, report it to the lead (apply the guidance before any
  source change).
- **Report:** files added/edited; existing tests reviewed; requirement/behaviour matrix; targeted command + pass/fail
  counts (3x); any production defect found with failing test + proposed minimal diff; residual uncovered lines per file
  and reason; blockers.

## Workstreams (disjoint file ownership; 9 writer agents in one pipeline)

Uncovered line counts are from the 2026-12-17 lcov. Own every listed file plus new tests inside the same area
(patterns in the table plus exact Appendix manifest). Existing test files in the owned area are owned by that group
except the lead-owned files above.

| Group | Owned scope (see Appendix for exact files) | Missed lines | Main gaps / focus |
| --- | --- | ---: | --- |
| **G1 — Config Play playbook** | `src/features/admin/config/play/**`, `config/playApi.ts`, `config/playActions.ts`, `config/playFormat.ts` | 937 | Play tab, store vitals, rollout panel/dialog, releases, listing/issues/anomaly, API + action mapping and failure paths |
| **G2 — Config Reviews + page** | `src/features/admin/config/reviews/**`, `reviewsQuery.ts`, `config/ConfigForm.tsx`, `ConfigTabs.tsx`, `ConfigSkeleton.tsx`, `MessageField.tsx`, `MinVersionDialog.tsx`, `src/pages/AdminConfigPage.tsx` | 539 | Reviews tab/filter/reply/item/summary, query building/parsing, config form loading/error/save wiring, tabs, version refusal copy/focus |
| **G3 — Config cards + glyphs + API** | `src/features/admin/config/form/**`, `configGlyphs.tsx`, `configSave.ts`, `configLoaders.ts`, `configApi.ts`, `configRules.ts` | 667 | Banner/settings/support/lifecycle/platform/save bar/audit line, icon glyph semantic contracts, config parse/save/load error paths, remaining rule validation boundaries |
| **G4 — Settings, deletion, trial, login** | `src/features/admin/settings/**`, `src/features/account-deletion/**`, `src/features/trial/**`, `src/pages/DeleteAccountPage.tsx`, `src/pages/AdminSettingsPage.tsx`, `src/features/login/components/LoginForm.tsx` | 658 | Override sheet/control, confirm module dialog, profile brand/company/details cards, settings API/action/loaders, account-deletion API/input/action/page, trial dialogs/banners, login form error/loading/code step boundaries |
| **G5 — Employee import + profile loaders** | `src/features/admin/employeeImport/**`, `src/features/admin/bulkImport/**`, `src/features/admin/employeeProfile*`, `src/pages/AdminEmployeeImportPage*`, `src/pages/AdminEmployeeBatchPage.tsx`, `src/pages/AdminEmployeeProfilePage.tsx` | 468 | Import API (success/error/abort/partial), undo/import history/review card/cell editor/upload step, bulk import panel/parse/sheet, profile loaders/labels |
| **G6 — Holidays console** | `src/pages/AdminHolidaysPage.tsx`, `src/pages/HolidaysSchedulePage.tsx`, `src/pages/AdminHolidayUploadPage.tsx`, `src/features/admin/holidays*`, `src/features/admin/holidayLoaders.ts`, `src/features/admin/components/Holiday*` | 774 | Holidays page (tabs/filters/CRUD/empty/error/loading/permissions), schedule page, upload/parse/preview/apply errors, bulk sheet/math, inspector sidebar, holiday modal |
| **G7 — Admin data views, dialogs, exports, skeletons** | `src/features/admin/components/TrendChart.tsx`, `AddCustomerDialog.tsx`, `FlagControls.tsx`, `RegionSkeleton.tsx`, `src/features/admin/ReportExportCard.tsx`, `ReportHistoryList.tsx`, `src/components/ui/Skeleton.tsx`, `consoleIcons.tsx`, `toastStore.ts`, `src/features/admin/DossierSections.tsx`, `ApprovalQueueSection.tsx`, `src/features/admin/components/employee/ProfileAppAccessPanel.tsx` | 794 | Trend chart data/empty/range/points, add-customer validation/duplicate/error, flags toggles/confirm/rollback, skeleton a11y, report export/history/download/failure, dossier/approval/access panels (permissions, empty/error, save/cancel) |
| **G8 — Admin pages, loaders, actions, APIs** | `src/pages/Admin{Page,ReportsPage,AccountPage,CompanyPage,CustomersPage,DeletionRequestsPage,InspectPage,JobDetailPage,JobsPage,AttendancePage,EmployeesPage}.tsx`, explicit `src/features/admin/*` files in Appendix (excluding lead-owned `AdminMePage`) | 691 | Page-level loading/empty/error/refusal/permission states, route loaders + parsers, action refusals/idempotency, request contracts, formatting edge cases (nulls, timezones, zero, locale), export/API error mapping |
| **G9 — Payroll UI + shared UI/app misc** | Explicit Appendix list: payroll components/actions/loaders, leave components/loaders, remaining small admin components, small `components/ui`, `app` routes/error, entry-server, landing FeatureArt/useHeaderMenu, use-case registry, services/api, worker | 625 | Payroll employment form/structure editor/audit/deductions/extras/runs cards/actions/loaders, leave components/loaders, small admin components, shared route error/routes/API envelope/worker headers, small UI/public gaps |
| **Lead (P0)** | `src/pages/AdminMePage.tsx` (+ existing test) + new `src/features/admin/meRetryFocus.ts` + test | 17 | Retry focus race fix + deterministic regression proof + remaining AdminMePage coverage |

Totals: 937 + 539 + 667 + 658 + 468 + 774 + 794 + 691 + 625 + 17 (lead) = **6,170** missed lines assigned, no overlap.

## Lead-owned P0 fix (before agents) — explicit settle state machine

Bug: `AdminMePage` stores `retryTarget` in a ref and a `useEffect` on `[data, revalidator.state]` settles it whenever the
router is `idle`. A stale idle render/effect can run after `requestRetry` sets the ref but before the router's loading
transition is observed, focusing the old failure alert and failing the retry-focus test under load.

Extract the settle decision into a pure helper `src/features/admin/meRetryFocus.ts` (unit-tested for every transition)
and use it in `AdminMePage.tsx`:

- State: `{ pending: RetryTarget | null, seenInFlight: boolean, dataAtRequest: MeData | null }`.
- `beginRetry(state, target, data)`: records the pending target and current data, `seenInFlight = false`.
- `advanceRetryFocus(state, { routerIdle, data })`:
  1. no pending → no settle, state unchanged;
  2. router not idle → `seenInFlight = true`, no settle;
  3. router idle and (`seenInFlight` OR `data !== dataAtRequest`) → settle `pending` and reset state;
  4. router idle before flight and same data reference → **do not settle** (this blocks the stale idle-render race).
- Deterministic regression proof: new `src/features/admin/meRetryFocus.test.ts` covers stale idle-before-flight,
  loading-seen/same-reference failure settle, changed-data settle, no-pending no-op, and reset. Run it plus
  `AdminMePage.test.tsx` (including the previously flaky test) repeatedly. The existing integration test alone is not
  sufficient proof because it was flaky; the helper unit test must fail against the pre-fix logic.

Then refresh `coverage/lcov.info` totals once with `bun run test:cov` before dispatch if practical; ownership/counts
above remain the plan of record.

## Per-agent BMAD + ponytail review pipeline

Pipeline: as each writer finishes, launch a fresh-context read-only reviewer on that group's diff/files while other
writers continue. A group is accepted only after review triage + any fixer pass.

1. Writer returns its report (files, behaviours, test output 3x, defects).
2. Reviewer is read-only (`git diff` + untracked files for the group's owned paths only; read the source callers/tests
   as needed). It runs the BMAD `/bmad-code-review` lenses routed for test-only changes — requirement fidelity, edge
   cases/verification gap (would the test fail if the behaviour regressed? duplicates? weakened assertions? flakiness?)
   — plus the `ponytail-review` pass (lean tests, reuse existing helpers, no over-engineering/dead test code, safety).
   It returns findings with location + concrete regression case + minimal fix, or "Looks good. Ship."
3. Lead triages every finding using the deferred-work discipline: fix now (continue the writer session for test
   edits; lead applies any production/CSS fix serially), ask owner, accept with reason, or ledger with named owner.
4. Fixer pass (writer or lead) re-runs targeted tests 3x; re-review only changed scope. No commit/push without consent.

## Integration and verification (after all accepted)

1. Inspect `git status` / diff: only expected test files (+ lead P0 helper/fix) changed; no shared files, temp files,
   lockfile changes, or production/CSS edits from agents leaked in.
2. Run full `bun run test` (must be green, including P0 and all groups).
3. Run `bun run test:cov`, recompute totals from `coverage/lcov.info`; run `bun run coverage:check` (no `--update`;
   must not drop below 87.61; do not edit `coverage-baseline.json` or run `coverage:bump` this session).
4. Run `bun run typecheck`, `bun run lint`, `bun run format:check`, `bun run check:styles`, `bun run check:web-type`,
   `bun run check:design-system`, and `bun run build` (record any pre-existing/environment failure with evidence).
5. Optional mutation spot-checks for high-value new tests (break behaviour, see red, restore), recorded.
6. BMAD `/bmad-code-review` + ponytail review already run per group; before any future commit, the owner must consent.
7. Update this plan build record: before/after coverage, files added, defects fixed, accepted residual gaps, deferred
   decisions, review triage. No commit/push without owner consent.

## Risks / open questions

- Shared test fixtures/helpers: local helpers only; shared `src/testing/**` is lead-owned.
- Decorative/art-heavy files: semantic contract only; path-only residual lines accepted and recorded.
- 9 parallel writers are safe only because they are test-only on disjoint files; no production/CSS edits during the
  parallel wave, no repo-wide commands, and lead serializes any source fix.
- Full-suite runs warn about act() in some existing tests; do not add new warnings.
- Existing test files in an owned area may already partially cover a module; extend only uncovered behaviours.

## Plan review triage (2026-12-17, fresh-context reviewer)

| Finding | Decision | Folded as |
| --- | --- | --- |
| B1 — arithmetic 6,153 vs 6,170; `AdminMePage` 17 unassigned; `ForceUpdateFields` not in lcov; baseline was green not 1 fail | Fix now | Lead P0 owns `AdminMePage` 17; totals corrected to 6,170; baseline updated (green 3,421 / flake noted); `ForceUpdateFields` excluded as dead/unloaded, recorded accept/cleanup question |
| B2 — P0 fix underspecified; same-reference retry path; need deterministic regression proof | Fix now | Explicit settle state machine in `meRetryFocus.ts`; required helper unit test + existing integration test; lead-owned file names fixed |
| S1 — 9 writers + production fixes conflict with serialization rule; manifests ambiguous | Fix now | Test-only parallel wave; defects reported for serial lead fix; explicit Appendix manifest; no production/CSS edits by agents |
| S2 — verification command/matchers/final checks incomplete | Fix now | `bun run test <files>`, typed matchers rule, 3x flake check, final `check:web-type`/`check:design-system`/`build`, no `coverage:bump` |
| S3 — new test files encourage duplication | Fix now | Extend existing file first unless large/separate concern; report existing tests read + reason for new file |
| S4 — presentational/glyph line-ticking risk | Fix now | Art/glyph semantic contract only; accepted residual path lines recorded; goal reframed to behavioural gaps |
| S5 — QA anti-gaming/async/wire rules under-specified | Fix now | Added explicit bans, deterministic async, fetchMock wire contract, requirement/behaviour matrix, modern-web wording |
| S6 — BMAD process details (review naming, pipeline, deferred triage) | Fix now | Added per-agent BMAD + ponytail pipeline, `/bmad-code-review` before commit, build record updates |

## Appendix — exact missed-file manifest per group (2026-12-17 lcov)

Format: `missed-lines path`. Own these files and new tests in the same area. Lead-owned P0 file is listed separately.

### G1 (937)

```
123 src/features/admin/config/play/VitalsBody.tsx
104 src/features/admin/config/play/RolloutPanel.tsx
97 src/features/admin/config/playApi.ts
96 src/features/admin/config/play/RolloutDialog.tsx
79 src/features/admin/config/playActions.ts
73 src/features/admin/config/playFormat.ts
67 src/features/admin/config/play/PlayCard.tsx
58 src/features/admin/config/play/ReleasesCard.tsx
57 src/features/admin/config/play/SyncStamp.tsx
43 src/features/admin/config/play/IssuesBody.tsx
42 src/features/admin/config/play/PlayTab.tsx
38 src/features/admin/config/play/ListingBody.tsx
33 src/features/admin/config/play/Gauge.tsx
21 src/features/admin/config/play/AnomalyBanner.tsx
6 src/features/admin/config/play/StatusPill.tsx
```

### G2 (539)

```
108 src/features/admin/config/ConfigForm.tsx
74 src/features/admin/config/reviews/ReplyBox.tsx
74 src/features/admin/config/reviews/ReviewFiltersBar.tsx
53 src/features/admin/config/reviews/ReviewsTab.tsx
49 src/features/admin/config/reviews/ReviewItem.tsx
46 src/features/admin/config/reviews/ReviewsSummaryStrip.tsx
46 src/features/admin/config/reviewsQuery.ts
31 src/features/admin/config/MessageField.tsx
27 src/pages/AdminConfigPage.tsx
22 src/features/admin/config/ConfigSkeleton.tsx
7 src/features/admin/config/reviews/Stars.tsx
2 src/features/admin/config/MinVersionDialog.tsx
```

### G3 (667)

```
239 src/features/admin/config/configGlyphs.tsx
84 src/features/admin/config/form/LifecycleCard.tsx
67 src/features/admin/config/form/BannerCard.tsx
60 src/features/admin/config/form/SupportCard.tsx
40 src/features/admin/config/configLoaders.ts
37 src/features/admin/config/configRules.ts
34 src/features/admin/config/configSave.ts
28 src/features/admin/config/form/SaveBar.tsx
24 src/features/admin/config/form/PlatformSwitch.tsx
24 src/features/admin/config/form/SettingsCard.tsx
19 src/features/admin/config/configApi.ts
11 src/features/admin/config/form/AuditLine.tsx
```

### G4 (658)

```
171 src/features/admin/settings/OverrideSheet.tsx
61 src/features/admin/settings/ConfirmModuleDialog.tsx
54 src/features/admin/settings/ProfileBrandCard.tsx
54 src/features/admin/settings/profileApi.ts
52 src/pages/DeleteAccountPage.tsx
37 src/features/account-deletion/deletionAction.ts
28 src/features/admin/settings/profileAction.ts
22 src/features/admin/settings/ComponentRow.tsx
21 src/features/admin/settings/ProfileTab.tsx
21 src/features/admin/settings/settingsApi.ts
21 src/features/admin/settings/settingsLoaders.ts
20 src/features/admin/settings/OverrideControl.tsx
14 src/features/admin/settings/EmployeeAppTab.tsx
14 src/features/admin/settings/ProfileCompanyCard.tsx
14 src/pages/AdminSettingsPage.tsx
12 src/features/account-deletion/deletionApi.ts
12 src/features/login/components/LoginForm.tsx
10 src/features/admin/settings/ProfileDetailsCard.tsx
9 src/features/account-deletion/deletionInput.ts
3 src/features/admin/settings/settingsCopy.ts
2 src/features/admin/settings/focusOnMount.ts
2 src/features/trial/SubscriptionExpiredBlock.tsx
2 src/features/trial/TrialRenewalReminder.tsx
2 src/features/trial/TrialWelcomeDialog.tsx
```

### G5 (468)

```
84 src/features/admin/employeeImport/employeeImportApi.ts
53 src/features/admin/employeeImport/UndoImportSection.tsx
49 src/features/admin/employeeImport/ImportHistory.tsx
44 src/features/admin/employeeProfileLoaders.ts
39 src/features/admin/employeeImport/ReviewCard.tsx
26 src/features/admin/employeeImport/HistoryUndo.tsx
20 src/pages/AdminEmployeeBatchPage.tsx
17 src/features/admin/bulkImport/BulkImportPanel.tsx
16 src/features/admin/employeeImport/CellEditor.tsx
16 src/pages/AdminEmployeeProfilePage.tsx
15 src/features/admin/employeeImport/useImportFileActions.ts
12 src/features/admin/employeeImport/undoFailure.ts
11 src/pages/AdminEmployeeImportPage.tsx
10 src/features/admin/bulkImport/useImportSheet.ts
10 src/features/admin/employeeImport/parseErrorText.ts
9 src/features/admin/employeeImport/saveBlob.ts
8 src/features/admin/employeeImport/ImportUploadStep.tsx
6 src/features/admin/employeeImport/useEmployeeImport.ts
4 src/features/admin/employeeImport/undoText.ts
4 src/features/admin/employeeProfilePayrollLoader.ts
3 src/features/admin/employeeImport/ImportSummaryBar.tsx
3 src/features/admin/employeeProfileLabels.ts
2 src/features/admin/bulkImport/parseSheet.ts
2 src/features/admin/employeeImport/ConfirmImportDialog.tsx
2 src/features/admin/employeeImport/batchLoader.ts
2 src/features/admin/employeeImport/reviewRowStatus.ts
1 src/features/admin/employeeImport/BatchResult.tsx
```

### G6 (774)

```
355 src/pages/AdminHolidaysPage.tsx
161 src/features/admin/components/HolidayInspectorSidebar.tsx
97 src/pages/AdminHolidayUploadPage.tsx
80 src/pages/HolidaysSchedulePage.tsx
35 src/features/admin/holidaysBulkSheet.ts
26 src/features/admin/holidaysMath.ts
13 src/features/admin/holidayLoaders.ts
7 src/features/admin/components/HolidayModal.tsx
```

### G7 (794)

```
159 src/features/admin/components/TrendChart.tsx
128 src/features/admin/components/AddCustomerDialog.tsx
100 src/features/admin/components/employee/ProfileAppAccessPanel.tsx
92 src/features/admin/DossierSections.tsx
82 src/features/admin/ReportExportCard.tsx
66 src/features/admin/components/FlagControls.tsx
49 src/features/admin/components/RegionSkeleton.tsx
37 src/components/ui/consoleIcons.tsx
30 src/components/ui/Skeleton.tsx
30 src/features/admin/ApprovalQueueSection.tsx
15 src/features/admin/ReportHistoryList.tsx
6 src/components/ui/toastStore.ts
```

### G8 (691, excluding lead-owned `AdminMePage.tsx` 17)

```
107 src/pages/AdminReportsPage.tsx
91 src/pages/AdminPage.tsx
85 src/features/admin/adminBrowseLoaders.ts
32 src/features/admin/adminAccountAction.ts
31 src/pages/AdminCompanyPage.tsx
28 src/features/admin/adminReportsLoaders.ts
28 src/features/admin/companyApi.ts
27 src/features/admin/approvalLoaders.ts
23 src/features/admin/adminApi.ts
22 src/features/admin/meCreateJobLoaders.ts
17 src/pages/AdminAccountPage.tsx
14 src/features/admin/adminDeletionLoaders.ts
14 src/features/admin/reportsApi.ts
13 src/features/admin/format.ts
13 src/pages/AdminJobDetailPage.tsx
12 src/features/admin/jobExportApi.ts
11 src/features/admin/adminAccountLoader.ts
11 src/pages/AdminInspectPage.tsx
11 src/pages/AdminJobsPage.tsx
10 src/features/admin/adminCompanyLoader.ts
9 src/features/admin/approvalApi.ts
9 src/pages/AdminCustomersPage.tsx
9 src/pages/AdminDeletionRequestsPage.tsx
8 src/features/admin/SubscriptionSection.tsx
8 src/features/admin/jobDetailApi.ts
7 src/features/admin/LatestJobActivity.tsx
7 src/features/admin/MeJobActivity.tsx
7 src/features/admin/adminMeLoader.ts
6 src/features/admin/salaryExportApi.ts
4 src/features/admin/adminInspectLoader.ts
3 src/features/admin/DossierView.tsx
3 src/features/admin/esiMcExportApi.ts
2 src/features/admin/adminJobDetailLoader.ts
2 src/features/admin/jobReportsApi.ts
2 src/features/admin/smsOutcome.ts
2 src/pages/AdminAttendancePage.tsx
1 src/features/admin/adminLoader.ts
1 src/features/admin/notificationsApi.ts
1 src/pages/AdminEmployeesPage.tsx
```

### G9 (625)

```
60 src/features/admin/components/payroll/EmploymentForm.tsx
40 src/features/admin/components/payroll/StructureEditor.tsx
38 src/features/admin/payrollAction.ts
30 src/features/admin/leaveLoaders.ts
25 src/features/admin/payrollLoaders.ts
23 src/app/routes.tsx
20 src/features/admin/components/LeaveRequestsTab.tsx
19 src/features/admin/components/payroll/RunsLockButton.tsx
18 src/features/admin/components/LeaveDayModal.tsx
18 src/features/admin/components/payroll/AuditPanel.tsx
17 src/features/admin/components/payroll/InfoTip.tsx
14 src/features/admin/components/payroll/OverrideDialog.tsx
14 src/features/admin/payrollRunAction.ts
13 src/features/admin/payrollApi.ts
12 src/features/admin/components/payroll/DeductionsPanel.tsx
12 src/features/landing/components/FeatureArt.tsx
11 src/app/RouteError.tsx
11 src/features/admin/components/CustomersPager.tsx
11 src/features/admin/components/Dropdown.tsx
11 src/features/admin/payrollRunLoaders.ts
10 src/features/admin/components/payroll/RunsEsiExportCard.tsx
9 src/features/admin/components/JobsFilterBar.tsx
9 src/features/admin/components/employee/ProfileJobsPanel.tsx
9 src/features/admin/components/payroll/RunsMonthCard.tsx
9 src/features/admin/components/payroll/RunsSkippedCard.tsx
8 src/features/admin/components/employee/ProfileLeavePanel.tsx
8 src/features/admin/components/payroll/ExtraForm.tsx
8 src/features/admin/components/payroll/RunsMessagesCard.tsx
8 src/features/admin/components/payroll/StatutoryPanel.tsx
7 src/features/admin/components/LeaveCalendarTab.tsx
7 src/features/admin/components/payroll/RunsExportButton.tsx
7 src/features/admin/components/payroll/StructuresPanel.tsx
6 src/features/admin/payrollRunWatcher.ts
5 src/features/admin/components/ConsoleFilterDropdown.tsx
5 src/features/admin/components/LeaveTypeEditor.tsx
5 src/features/admin/components/MembersTable.tsx
5 src/features/admin/components/payroll/RunsPanel.tsx
5 src/features/landing/components/useHeaderMenu.ts
4 src/entry-server.tsx
4 src/features/admin/components/CustomersFilterBar.tsx
4 src/features/admin/components/LeaveTimeline.tsx
4 src/features/admin/components/ManagerPicker.tsx
4 src/features/admin/components/employee/ManagerDialog.tsx
3 src/features/admin/components/LeaveBreakdownCard.tsx
3 src/features/admin/components/LeaveRequestActions.tsx
3 src/features/admin/components/PendingJobEditForm.tsx
3 src/features/admin/components/StatTiles.tsx
3 src/features/admin/components/employee/MasterRecordPanel.tsx
3 src/features/admin/components/employee/PayslipBreakupCard.tsx
3 src/features/admin/components/employee/ProfileAttendancePanel.tsx
3 src/features/admin/components/employee/ProfilePayrollPanel.tsx
3 src/features/admin/components/payroll/esiExclusionCopy.ts
2 src/components/ui/CountryFlag.tsx
2 src/components/ui/UnsavedDialog.tsx
2 src/features/admin/components/LeaveCalendarGrid.tsx
2 src/features/admin/components/glyphs.tsx
2 src/features/admin/components/payroll/EmploymentDialog.tsx
2 src/features/admin/components/payroll/RunsSummaryCard.tsx
2 src/features/admin/components/payroll/useStructurePreview.ts
2 src/features/admin/leaveDateMath.ts
1 src/app/router.tsx
1 src/components/ui/DpiitBadge.tsx
1 src/components/ui/FenzitMark.tsx
1 src/features/admin/components/Avatar.tsx
1 src/features/admin/components/CustomersTable.tsx
1 src/features/admin/components/JobSettingsDialog.tsx
1 src/features/admin/components/RolePill.tsx
1 src/features/admin/components/employee/ReportingBlock.tsx
1 src/features/admin/components/payroll/DeductionSections.tsx
1 src/features/admin/components/payroll/EsiExclusionSection.tsx
1 src/features/admin/components/payroll/EsiSection.tsx
1 src/features/admin/components/payroll/RunsApprovalCard.tsx
1 src/features/use-case/content/registry.ts
1 src/services/api.ts
1 src/worker.ts
```

### Lead P0 (17 + helper)

```
17 src/pages/AdminMePage.tsx
```

## Build record (2026-12-17)

### Result

- Line coverage: **99.77%** (50,013 / 50,130 lines) vs 87.62% refreshed baseline / 87.61% committed baseline — **+12.16 points**.
- Remaining uncovered: **117 lines across 34 files** (from 6,170 missed across 225 files; 6,053 new lines covered).
- Suite: **4,766 tests across 432 files, 0 failed** (from 3,432 tests across 273 files; +1,334 tests; 21,205 expect calls).
- Changed in `fenzit-web` (cumulative vs `100e6e2`): **232 files** = 68 tracked modified (55 existing
  test files + 13 production source files) + 164 untracked (160 new test files, 3 local test-support modules,
  1 production helper `src/features/admin/meRetryFocus.ts`).
- Root `fenzit-meta` change: this plan document only. P0 gauntlet: `coverage-baseline.json` untouched (still 87.61),
  `coverage:bump` never run, no commits/pushes. Both repos' indexes are unstaged (`git diff --cached` empty).

### Gates (all pass)

- `bun run test:cov`: 4,766 pass / 0 fail; `bun run coverage:check`: lines 87.61% → 99.77% (+12.16).
- `bun run typecheck` (tsc clean), `bun run lint` (0 warnings/errors), `bun run format:check` (All 1360 files formatted).
- `bun run check:styles` (339 component pairs), `bun run check:web-type` (342 CSS modules),
  `bun run check:design-system` (7 files match lock, tokens current).
- `bun run build` (tsc + vite + SSR + prerender + sitemap) succeeded.
- Targeted tests were run 3× serial per group/fixer pass; full suite re-run after all merges/fixes.

### Per-group outcome and review pipeline

All 9 writers worked concurrently on disjoint, test-only scopes. Each group was followed immediately by a fresh-context
read-only reviewer applying BMAD `/bmad-code-review` lenses (requirement fidelity, edge cases, verification gaps) plus
`ponytail-review` (lean/reuse/safety). Findings were triaged fix-now/accept/record, sent back to the same writer when
test-only (lead applied source fixes serially), and the changed scope was re-reviewed by the same reviewer.

| Group | Missed lines before | After | Review + verification |
| --- | ---: | ---: | --- |
| G1 Config Play | 937 | 0 | Reviewer: 4 should-fix closed; re-review clean; 130 tests ×3 |
| G2 Config Reviews/page | 539 | 0 | Reviewer: 8 closed incl. cross-tab handoff defect; re-review clean |
| G3 Config cards/glyphs/API | 667 | 0 | Reviewer: 5 closed (duplicates/signal noted accepted); verified clean |
| G4 Settings/deletion/trial/login | 658 | 3 | Reviewer: 8 closed; verified clean; 66 tests ×3 |
| G5 Employee import/profile | 468 | 33 | Reviewer: 5 closed; verified clean; 30-file suite green |
| G6 Holidays console | 774 | 4 | Reviewer: 11 closed incl. 3 extra source defects; verified clean; 127 tests |
| G7 Admin views/dialogs/exports | 794 | 4 | Reviewer: 8 closed; verified clean; 31 tests ×3 |
| G8 Admin pages/loaders/APIs | 691 | 39 | Reviewer: 12 closed; verified clean; 323 tests ×3 |
| G9 Payroll/shared UI/app | 625 | 17 | Reviewer: 16 closed incl. watcher-stop; verified clean; 377 tests ×3 |
| Lead P0 AdminMePage | 17 | 17 | P0 fixed race; 17 residual lines remain in lead-owned file (fixed race verified in final review; residual accepted below) |

Total after: 3 + 33 + 4 + 4 + 39 + 17 + 17 = 117 missed lines.

### Final whole-diff review (fresh context)

A final fresh-context read-only reviewer applied the BMAD `/bmad-code-review` lenses (requirement fidelity, edge-case
hunter, verification gaps) plus `ponytail-review` over the complete 230-file uncommitted diff, including the lead-owned
P0 files, all 12 source diffs, all 3 support modules and a targeted inspection/heuristic sweep of the 214 test files.

Findings and triage:
- **Must fix — stale config handoff after a failed redirect target**: the one-shot draft handoff could survive when
  Support failed to load, then resurrect over fresh server values on a later Support visit/mobile save. Fixed by
  carrying `fromKey` in `ConfigHandoff` and clearing only after the redirect navigation starts/settles and the landed
  state is failed/forbidden/elsewhere (`ConfigForm.tsx`, `AdminConfigPage.tsx`); added failed-target redirect regression
  test in `AdminConfigPage.handoff.test.tsx`.
- **Must fix — index/staging state**: index was found staged again mid-review; reset to unstaged (0 staged) before
  final gates. No commits/pushes.
- **Should fix — HolidayInspectorSidebar refusal replay**: cancel now dismisses the refused delete result by reference
  (`HolidayInspectorSidebar.tsx`); reopen hides the old alert while a fresh refused attempt still reports its message.
  Extended `HolidayInspectorSidebar.test.tsx`.
- **Should fix — pre-existing timer leaks in touched files**: `SyncStamp` clears its 8s/20s rechecks on unmount;
  `RolloutDialog` clears its 6s re-sync timeout on unmount and before scheduling a new one. Tests assert cleared timer
  ids and no extra route load (`SyncStamp.test.tsx`, `RolloutDialog.test.tsx`).
- **Should fix — vacuous retry-focus assertion + page wiring proof**: removed the always-true assertion, added a pure
  non-mutation assertion, extracted the effect wiring into `useMeRetryFocus` in `meRetryFocus.ts` used by
  `AdminMePage.tsx`, and added `renderHook` tests for stale idle pass, loading-seen settle, fresh-data settle and no
  repeat (`meRetryFocus.test.ts`).
- **Nice to have — session left set in two bulk-import tests**: added `clearSession()` + `localStorage.clear()` in
  `afterEach` (`useImportSheet.bulkLocation.test.ts`, `BulkImportPanel.states.test.tsx`).
- **Nice to have — duplicate `stubShowModal` in the two G6 local test-support modules**: accepted as tiny local
  duplication under the local-helper rule; no shared-harness edit.

Changed scope re-reviewed by the same reviewer: all findings closed, no new blockers or should-fix items
("Looks good. Ship."). Full gates rerun after the fixes: `test:cov` (4,766/0), `coverage:check`, `typecheck`, `lint`,
`format:check`, `check:styles`, `check:web-type`, `check:design-system`, and `build` all pass.

### Post-push CI follow-up

The first push (`5db9acf` web, `a539f38` meta) worked locally but the GitHub Deploy workflow failed on the newer
Bun 1.5 canary with two order-dependent tests from shared module state:
- `router.home.test.tsx` asserted the module-singleton browser router after an earlier test file had already cached it
  with Bun's default `/test` location. Exported `hydrationFor` from `router.tsx` and tested the pure helper directly
  (stubbing `fetch` offline) for `/` and `/features`.
- `toastStore.test.ts` lacked a `beforeEach(resetToastsForTests)` so leftover toasts from `ToastHost.test.tsx` leaked
  into its first test. Added `beforeEach` reset and added `afterEach(resetToastsForTests)` cleanup to
  `ToastHost.test.tsx`.

Fixed in follow-up web commit `203df5c` (`test(web): make router hydration and toast tests order-independent`);
`test:cov` (4,766 pass / 0 fail), `coverage:check`, `typecheck`, `lint`, `format:check`, style/design checks and `build`
all pass again. Final cumulative `fenzit-web` change: **232 files** (215 test files + 3 support modules + 14 production
source/helper files).

### Production defects found by tests and fixed serially (12 modified files + 1 helper)

1. **AdminMePage retry focus race** — stale idle render could settle retry early and focus old alert; extracted
   deterministic `meRetryFocus.ts` state machine + unit regression proof; existing flaky test now stable.
2. **ConfigForm + AdminConfigPage cross-tab validation redirect** — Save with errors only on the other tab triggered
   the unsaved-changes dialog and lost the draft; added blocker-exempt validation redirect state + one-shot draft handoff
   (draft survives, error shows, save succeeds, clear after reload).
3. **SyncStamp stuck syncing after refresh error** — error result now shows its message and re-enables Refresh.
4. **RolloutDialog duplicate fallback build name** — nameless release no longer renders “build 150 (build 150)”.
5. **ReviewsSummaryStrip copy** — singular/plural now `1 review with 1 star` / `N reviews with N stars`.
6. **UndoImportSection blocked-undo focus** — after refusal, focus returns to the re-enabled Undo import button
   (`closeAfterRefusal`, deferred past busy flush).
7. **parseErrorText blank message** — empty/whitespace `body.message` falls back to error-code copy.
8. **SubscriptionExpiredBlock unparseable end date** — no raw `not-a-date` shown; treats like unknown date.
9. **holidaysBulkSheet self-closing row** — regex ordering no longer merges the next row into `<row .../>`.
10. **holidaysBulkSheet workbook first-sheet order** — Relationship `Id`/`Target` parsed case-insensitively, first sheet
    in workbook order now resolves.
11. **holidaysBulkSheet mid-list empty shared string/inline `<t/>`** — self-closing alternatives first; no index shift.
12. **AdminHolidayUploadPage expired-session template download** — now shows session-expired alert instead of silent no-op.
13. **HolidayInspectorSidebar delete refusal** — refusal message rendered as `role="alert"` inside confirm block;
    final review added dismissal on Cancel so reopening does not replay the old alert.
14. **ConfigForm + AdminConfigPage stale handoff after failed target load** (final review) — handoff now clears after the
    redirect settles failed/forbidden/elsewhere using `fromKey` + navigation state, so stale drafts cannot overwrite
    fresh values later; regression test added.
15. **SyncStamp / RolloutDialog pending timers on unmount** (final review) — 8s/20s rechecks and 6s re-sync timeout are
    cleared on unmount (and before rescheduling); tests prove cleared ids / no extra load.
16. **meRetryFocus wiring proof** (final review) — hook extraction `useMeRetryFocus` + `renderHook` tests; vacuous
    assertion removed.

### Accepted residuals and decisions

- 117 residual lines / 34 files are recorded as accepted (no weakened assertions, no spec change). Breakdown:
  - Defensive/unreachable guards/catches: AdminPage disabled-nav/exhaustive branches, AdminCompanyPage Legend no-toggle,
    AdminAccountAction non-ApiError rethrow, adminMeLoader shaped catch, meCreateJobLoaders sessionStorage catches,
    LeaveRequestsTab null-balance branches, leaveDateMath loop fallback, payrollLoaders default switch, payrollRunLoaders
    Response rethrow, StructuresPanel null template, DpiitBadge non-link branch, CountryFlag lazy catch, RouteError
    dev-details else, useHeaderMenu popover-selector catch, batchLoader/AdminPage etc.
  - Residual low-risk UI branches not worth extra traversal now: `ReviewCard.tsx` inline fixer handlers (14 lines),
    `AdminMePage.tsx` alternate slice retry targets (17), `AdminEmployeeBatchPage.tsx` unreachable loading view (7),
    `AdminEmployeeProfilePage.tsx` delayed skeleton branches (5), `AdminBrowserLoaders`/`adminJobs`/`AdminHolidayUpload`
    helper branches, plus 3 support-module helper lines never called (test-only support helpers; not app code).
  - Accepted by review with reason: duplicate `liveAndroidVersion` parse matrix assertions (G3); fetchMock does not
    expose `signal` so signal-forwarding assertion not possible without shared harness edit (G3/G4); `StatusPill` label
    contract (G1); `PLAY_WRITE_TIMEOUT_MS` constant contract (G1); TrendChart `prefersReducedMotion` module-level branch
    (G7); pre-existing CSS source-text assertions in HolidayModal/Skeleton tests (not introduced here, flagged for cleanup);
    `AdminHolidayUploadPage` “was: same name” copy wording left unchanged (owner copy call); `ForceUpdateFields.tsx`
    dead/unloaded file excluded (cleanup candidate, owner decision).
- No deferred-work ledger entries added: no unpatched requirement defect left open in this scope.
- Formatting note: `bun fmt` run on touched files only; repository-wide `format:check` passes.

### Follow-ups for owner

- Website change is committed and pushed (web `5db9acf`, follow-up `203df5c`); confirm the rerun of the Deploy workflow
  is green and watch for the coverage-baseline bot commit.
- Optional cleanup: delete dead `ForceUpdateFields.tsx` and pre-existing source-text CSS assertions in
  HolidayModal/Skeleton tests; decide "was: same name" copy wording; consider a final small test pass for the residual
  low-risk UI branches if the team wants 99.9%+.
- `coverage-baseline.json` stays at 87.61 locally; on main CI the ratchet will raise it on the next run.
