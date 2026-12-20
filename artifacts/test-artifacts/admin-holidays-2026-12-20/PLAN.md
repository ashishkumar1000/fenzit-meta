# Admin Console — Holidays Section: Exhaustive Test Plan (reviewed — ready for live execution)

**Date:** 2026-12-20 (IST)
**Section under test:** Console → **Holidays** — Calendar (`/admin/company/holidays`), Full List (`/admin/company/holidays/schedule`), Bulk Upload (`/admin/company/holidays/upload`) plus holiday BE/API/DB seams
**Environment:** Live `https://console.fenzit.com`, live API `https://api.fenzit.com/api/v1`
**Database:** Supabase `pnlvreaijzslfymlnoti` — read-only SQL via Supabase MCP for verification; direct SQL writes authorized only for QA fixture setup/teardown/cleanup per §0 (no DDL/schema/migration/trigger bypass); holiday CRUD runs through live UI/API
**Tenant:** `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`)
**QA identity:** `Test Admin` (`9999900020`, non-owner `company_admin` with owner-console access); role probes via dev-channel OTP (`1039`) per identity matrix §5.4
**Status:** Reviewed (adversarial review folded); no live writes started before this revision.

## 0. Owner authorization update — 2026-12-20 (DB writes allowed for test fixtures)

The owner explicitly authorized database modification to test correctly ("you can modify database do anything to test correctly"). This supersedes the earlier read-only-SQL constraint for **fixtures and cleanup only**:

- Direct SQL writes via Supabase MCP (`execute_sql`) are authorized for **temporary QA fixture setup/teardown/notification cleanup** and restoration of baseline state. No DDL, schema/migration changes, or trigger/constraint circumvention; seed mutations are limited to QA-named fixtures and must be reverted.
- **Standardized fixture names:** all QA-created names use prefix `QA HOLIDAY —` (office names `QA HOLIDAY — Office 2`, `QA HOLIDAY — Archived`; holiday names `QA HOLIDAY — ...`).
- **F1 fixture (reviewed correction — split TestTech, not Test Employee):** `Test Employee` holds the only approved leave on 2026-12-19/12-20, so splitting their assignment would contaminate leave/day-status/impact probes. Split **`TestTech`** (`1ff82783-a5ab-4ef3-87e2-2e79f013ccd5`) instead, in ONE transaction (deferred coverage trigger + immediate EXCLUDE require atomic update+insert):
  1. Insert temporary office `QA HOLIDAY — Office 2` (new UUID; copy lat/lng/radius from TestOffice; `archived_at null`).
  2. Insert `attendance_office_rules` for it copying TestOffice's active rule (09:30–18:30, 15m grace, 8h/4h), valid `[2026-10-21,)`.
  3. Update TestTech's TestOffice assignment `valid` from `[2026-10-21,)` to `[2026-10-21,2026-12-20)` and insert a QA Office 2 assignment for TestTech `valid [2026-12-20,)` — same transaction.
  4. Expected today headcount: TestOffice 1 (Test Employee), QA HOLIDAY — Office 2 1 (TestTech); future holiday scopes split by office; past (before 12-20) both coverage on TestOffice.
  5. Teardown after holidays are verified 0, ONE transaction: delete TestTech's QA Office 2 assignment first, then update original TestOffice assignment `valid` back to `[2026-10-21,)`, delete QA rule, delete QA office. Restore note: original assignment `valid`, id, employee_id, office_id restored exactly; `updated_at` WILL differ from baseline because of the update trigger — snapshot original `created_at/updated_at` and document the expected delta rather than claiming byte-identical.
- **F2 archived office:** `QA HOLIDAY — Archived` created with `archived_at = now()` and **no rule/assignment** (assigning an active enrolled employee to an archived office violates the coverage guard). Used only for archived-office template exclusion/archived-id holiday probes; teardown deletes referencing holidays first then office.
- **F3 holidays:** created only through live UI/API (no SQL-seeded holiday rows). Routine fixtures use dates **<= tenantToday (verify `attendance_today` = 2026-12-20 before each phase)** so writes emit zero notifications. Future dates (`> tenantToday`) create/update/delete notification rows — future holidays are created ONLY in the dedicated P3 notification phase, each holiday ID recorded, and their `attendance.holiday_added`/`attendance.holiday_removed` notification rows logged and deleted in cleanup (exact predicate by QA holiday `entity_id`s only; never touch the 4 baseline historical holiday notification rows).
- **Notification cleanup predicate:** `tenant_id = '90ce5b2a-...' AND event_type IN ('attendance.holiday_added','attendance.holiday_removed') AND entity_id = ANY(<QA future holiday IDs>)`; log RETURNING rows (id, user_id, event_type, payload, entity_id, dedupe_key, pushed_at, created_at) before/while deleting; device_tokens baseline 0 so no real push delivery.
- Every direct-SQL fixture write/cleanup must be logged in `evidence/execution-log.md` with exact SQL, RETURNING/rows, before/after verification, and restoration check. Never mutate foreign-tenant rows (foreign IDs read-only only), attendance_settings, subscriptions, or create leave rows.
- **No "unassigned employee" fixture**: coverage guard makes live unassigned-enrolled states structurally unavailable; WFH/unassigned chip paths are source/unit-only or BLOCKED unless an authorized safe fixture arises (do not disable triggers).

---

## 1. Objective and scope

Test the admin **Holidays** section completely across UI, live API, and database, with an evidence-backed report and independent John (PM) and Sally (UX) reviews. This pass changes no application code; any defect is recorded with repro/expected/actual/layer/root-cause/evidence for the owner to decide whether to fix.

In scope:
- Calendar tab: year switcher, month calendar, holiday cells, add/edit modal from any date cell or `+ Add Holiday`, upcoming banner/list, past archive, total-paid-holidays stat, long-weekend breaks card, empty/error/loading states, URL state.
- Full List tab: stats row, office/month filters, month-grouped table, impact tags, office coverage bars, Print, `.ics` export, row→inspector sidebar with real impact data, Edit/Delete actions and confirm.
- Bulk Upload tab: template download, file validation/preview, confirm/save, results/partial failures/skipped/updated, error recovery, navigation.
- BE/API/DB: CRUD, validation, collisions, office scopes, notifications/dedupe/push payload, overview/impact/list/bulk endpoints, permissions/role matrix, tenant/office isolation, leave/day-status seams, DB constraints/RLS/cascades/no partial writes.
- Cross-cutting: copy/terminology/pluralisation/date-time, keyboard/focus/ARIA/live regions, loading/error/empty/retry, responsive 360/390/768/1280, 200% zoom/reflow, forced-colors, reduced-motion, coarse-pointer targets, clipping/overflow, console/network errors, no SMS/email side effects, accessibility audit (Lighthouse + manual/Playwright).

Out of scope / deliberate cuts from the approved spec: email notice checkbox/transport, mobile (fenzit-app) holiday UI, half-day holidays/holiday types, employee-facing holiday pages, fixing code in this pass, and changing legacy PL/pgSQL reminder behaviour (recorded deliberate cut).

Safety: no real SMS/email; use `X-Client-Channel: dev` on OTP sends; only `QA HOLIDAY —` fixtures created through live UI/API (plus authorized direct-SQL office/rule/assignment/archived-office fixtures and notification cleanup); every fixture removed before final snapshot; no source edits; no DDL/schema/trigger bypass; do not commit meta artifacts or touch pre-existing staged artifacts.

## 2. Multi-agent operating model

Based on multi-agent QA research (read-only auditors on one shared build; single document owner; parallel perspectives; independent verifier; evidence-first handoffs; no agent grades its own work):

1. **Orchestrator (lead, sole live writer + artifact owner):** owns PLAN/execution log/REPORT, runs all live API/UI/DB mutations, resolves ambiguity, deduplicates findings and assigns IDs. No other agent writes live data or files during planning/analysis.
2. **Parallel read-only analysts (already dispatched):**
   - Oracle/spec analyst: requirements, acceptance criteria, API contract, deliberate cuts, test gaps.
   - BE/API/DB analyst: endpoint/DB/security/validation/adversarial matrix, fixture/cleanup plan.
   - FE/UI analyst: every page state/control/interaction, Playwright probes, responsive/a11y matrix, existing coverage gaps.
3. **Adversarial plan reviewer (fresh read-only agent, after analyst packets are folded):** challenges oracle accuracy, coverage holes, unsafe fixtures, concurrency/order, evidence sufficiency; patches folded before first live write.
4. **Single-writer execution:** one live browser/API workflow at a time; SQL read-only verification after each write; raw observations logged in `evidence/execution-log.md` with fixture IDs, request/response/DB evidence.
5. **Independent evidence-only reviews (after execution):** John (BMAD PM) and Sally (BMAD UX) in separate fresh-context read-only subagents, reviewing `PLAN.md`, `evidence/`, and report claims against evidence; their findings/triage recorded in `REPORT.md`.
6. **Final report:** findings with severity/layer/repro/expected/actual/evidence/file:line; DB/API integrity; coverage ledger; blockers; cleanup/final state; owner decision list.

## 3. Baseline and environment

See `evidence/baseline.md`: holidays 0 / holiday_offices 0; one active office `TestOffice` with 2 assigned+enrolled employees (TestTech, Test Employee); settings enabled; existing notifications baseline; all three pages load empty at 1256×905 with no overflow/console errors and Lighthouse 1/1/1; existing holiday tests 127 FE + 111 BE pass.

## 4. Execution phases

1. Finish analyst packets → merge into this plan → adversarial plan review → fold patches.
2. Pre-write API/DB baseline capture (list, overview, impact, bulk template hash).
3. Execute UI+API+DB fixtures/cases in controlled order; record PASS/FAIL/BLOCKED/NOT EXECUTED with evidence.
4. Cleanup all holiday rows; verify final DB/API/notifications/SMS/audit.
5. Local Playwright full responsive/a11y pass (360/390/768/1280, print media, forced-colors, reduced-motion, coarse-pointer, keyboard/focus/ARIA).
6. Independent John and Sally evidence-only reviews; triage findings; write `REPORT.md`.

## 5. Case matrix, fixtures, exit criteria

### 5.1 FE/UI analyst matrix (folded 2026-12-20)

ID families (full steps/expected/evidence retained in `evidence/analysts/fe-ui.md`):
- **ROUTE-01..24:** auth/role gates (`/admin?denied=`), nav active state, tab links & query preservation, titles/shells, lazy loading skeleton, year/month/inspect URL parsing & fallback, year-month mismatch, month nav/Today/back, year chips, schedule office/month deep links, query preservation, impact failure, modal back/refresh, failed states/retry, empty tenant, unknown params, upload-year edge, IST-year boundary, 401/403.
- **CAL-01..18:** header/greeting/office line, month grid structure (Sun-first, leap/28/30/31), cell visual states (today/weekly off/holiday precedence), cell click/keyboard, cell a11y/state semantics, focus reveal/scroll padding, long holiday chip wrapping, upcoming banner/plural/day countdown, upcoming list >4 + Edit + Full List link, past list/order, totals pluralisation, long-weekend calculations/explainer, loading skeleton after 300ms, empty tenant, IST date/timezone, responsive 360/390/768/1280 + 200% + coarse, print.
- **MODAL-01..13:** open modes (header/date cell/edit/inspector), validation (required/max lengths/date), office chips (>1 office, All Offices, unselect-all), archived/deleted office prefill, POST/PATCH payload shape (scope/all/offices/description null), server 409/500/403/404/offline retry, busy state/Esc/backdrop/double-submit, success revalidation/no-toast gap, cancel/unsaved discard, focus/ARIA/top-layer/trap/restore, responsive/many offices/200% height, touch/contrast/forced-colors, dirty-edits + browser Back.
- **LIST-01..19:** header/actions/Add seed, stats tiles & reconciliation, month-group table structure, row content/long text, missing per-row headcount discrepancy, office filter (deep-link/unknown/back), month filter (invalid month no fallback), filter semantics/a11y selected state, row click/Enter/Space/Edit stopPropagation, table ARIA, table overflow center scroll, Print (no print CSS risk), `.ics` download contract (all-year vs filtered, escaping, year rollover, MIME/filename), coverage card bars/percent/WFH/ellipsis, loading skeleton, empty/no-match, long content, touch/focus, modal edit refresh/row move.
- **INSP-01..13:** open/loading/`?inspect`, holiday content/status, leave bar math/ARIA/plural/clamp, closed-office chips + WFH, plain working day deep-link, next upcoming holiday, edit flow retaining inspect, delete inline confirm/busy/error/retry, overlay keyboard/focus/Esc/trap gaps (non-modal aside), impact failure silent fallback/dead `?inspect`, responsive/long text/200%, a11y/touch/forced-colors, print overlay risk.
- **UP-01..21:** header/tabs/format steps, template download busy/filename/MIME/auth/revoke/error retry, re-download clearing done card risk, file picker keyboard/focus/dropzone a11y, extension/10MB guards exact boundary, drag/drop race/multiple files, parser clean rows (ISO/day-first/Excel serials/case-insensitive offices/blank rows), parser error table (bad dates/rollover/lengths/duplicates/unknown office/malformed/500 cap/header-only), reading state/disabled input, confirm classification (create/update/skip + `was:` + offices/weekday), confirm warnings (old stamp/today/10-vs-11 changed/past new/duplicate cap), confirm dialog focus/aria/Esc/Cancel/backdrop/uploading lock, confirm responsive/table clipping at 360/200%, POST/422/413/500/offline/401 handling, done card counts/renamed old→new/skipped/silent/links/reset, revalidation on second upload, refresh/back/tab switch state loss, download during done/error state reset, responsive/touch targets, a11y/print.
- **XCUT-01..15:** copy/terminology, plural/date consistency (“1 holidays”, “1 get the day off”, “IN 1 DAYS”, “1 out of 1 employees”, mixed date order), loading/offline/retry, keyboard/focus audit, ARIA/live regions (missing aria-current/pressed, calendar states), reduced motion, forced colors (no rules in holiday modules), 200%/320px reflow, 360/390/768/1280 screenshots, coarse-pointer 44px touch targets, long-text/text-spacing injection, print all tabs/dialogs (no `@media print` anywhere — high-risk), XSS/injection (React + ICS escaping incl `\r`), request/perf waterfall, session/403 mid-view.

High-value live probes (verify, do not assume defects until reproduced):
1. Print PDFs on all 3 tabs + modal/inspector — no print CSS found.
2. Inspector overlay keyboard/focus/Esc/trap — non-modal `<aside>`.
3. Modal unsaved discard + tall modal with many offices/200% height.
4. Confirm popup 4-col table clipping at 360/200% + long text.
5. Upload dropzone keyboard/focus + drag race + file input clipped 1×1.
6. URL coherence: year/month mismatch, schedule invalid month, tab query loss, failed inspect dead param.
7. Pills/year/calendar state semantics (`aria-current`/`aria-pressed`) + forced-colors visibility.
8. Touch targets/focus rings across Schedule/Upload/Inspector/Unavailable.
9. Schedule table missing per-row `employeesOff` despite source comment.
10. Bulk “Includes N holidays” plural, re-download state reset, done link loses uploaded year.
11. Archived-office prefill retaining hidden office IDs.
12. IST vs browser-local default year around New Year boundary.
13. `.ics` export scope (currently all-year, ignores filters) contract question.

### 5.2 BE/API/DB analyst matrix (folded 2026-12-20)

Full handoff: `evidence/analysts/be-db.md`. Families:
- **Endpoints:** GET list/overview/impact, POST/PATCH/DELETE, GET bulk-template, POST bulk — exact permissions, payloads, statuses, error codes, contracts.
- **AUTH-01..18:** no/bad/expired token; owner/non-owner company_admin; viewer read-200/manage-403; employee 403; platform-admin `X-Company-Id`; subscription 402 write gate (source/unit); cross-tenant holiday 404/foreign office 400 rollback; cross-tenant date allowed; malformed id ordering; mass assignment; SQLi; role oddities.
- **CRUD-01..14:** baseline, minimal past/today create (0 notify), scope offices joins, trim/null/description clear, list mapping/order/tenant isolation, PATCH omitted/partial/full/date move, date collision 409 rollback, delete 204 cascade/retry 404, duplicate POST 409.
- **VAL-01..14:** bad dates/leap; name required/empty/whitespace/80/81; description 280/281/whitespace-empty-vs-null; NUL/control → likely 500 risk; scope enum/cross-field, missing/empty officeIds, 201 entries, duplicate officeIds echoed; **POST scope all+officeIds asymmetry**; PATCH officeIds with scope all 400; unknown fields stripped; impact/overview query validation (`0000` 400, `0001` likely 500, check `9999`); error envelope no leaks; list officeIds order not guaranteed.
- **OVR/IMP/SEAM:** baseline overview/impact; year filter/asc/employeesOff anchored holiday date (0 before enrolment 2026-10-21, 2 after); offices/unassigned today vs impact queried date; weekly-off overlap window; multi-office/zero-staff/archived (temp fixture); `readTrackedCount`/`readUnassignedCount` archived-office risk; affectedEmployees order/avatar/name fallback; impact foreign date; day-status/me/summary/grid/monthly/leave span scoped applicability; existing leave untouched by holiday writes; payroll/reports read grid (avoid locked/approved months); reminder tenant-wide caveat source-only.
- **BULK-01..18:** template headers/Reference/prefill/stamp/exclude archived; clean mixed-scope create silent; unchanged skip; in-place update incl case-only name; mixed counts; one bad row 422 all abort; shape errors; header heuristic/positional columns; date formats/Excel serial bounds; duplicate dates in sheet; office parse blank/all/comma/semicolon/case/unknown/separators; 500 cap; malformed file 422; body/content-type 400/415/413; formula/hyperlink/richText; sheet fallback; future bulk-created later DELETE asymmetry.
- **NOTIF-01..10:** future create fan-out fields/dedupe key including date; today/past silent; settings gate; office fail-closed; dedupe; future PATCH date move removed+added; applicability-only added; name/desc silent; future DELETE removed; push copy; registry doc suffix drift.
- **DB-01..07:** schema/constraints/indexes/triggers; RLS/grants (legacy anon/authenticated on holidays denied by RLS; holiday_offices service_role only); per-op rows/rollback; legacy RPCs absent; audit gap (0 holiday audit rows despite comment); no persisted day-status writes; holiday_offices composite tenant-holiday FK hardening gap.
- **ADV-01..15:** NUL 500; POST all+officeIds asymmetry; duplicate officeIds echo; archived office accepted/count drift; overview 0001; bulk zip guard missing; archived-office template re-upload flip; concurrent PATCH lost update (no lock); concurrent POST same date one 201/one 409; retry semantics; rollback on foreign office; audit absence; dedupe registry drift; guard ordering; test gaps.

### 5.3 Oracle/spec analyst fold (2026-12-20)

Full handoff: `evidence/analysts/oracle-spec.md`. Requirements/acceptance families H-ACC-01..06, H-CAL-01..08, H-MOD-01..04, H-LST-01..07, H-INS-01..07, H-BLK-01..05, H-BE-01..07, H-INT-01..03 captured with source refs; API contract table; deliberate cuts (no email/no legacy RPCs/reminder tenant-wide suppression/mobile unchanged/client weekly-off-aware long-weekend/math only default weekly offs/leave-calendar scoped approximation/bulk silent/no idempotency); existing test map/gaps; ambiguity list 1–16 (legacy RPC conflict, PLAN-vs-shipped drift, design-mapping gaps, Story 15.6 overlap warning absence, dedupe-key doc drift, create scope asymmetry, API doc drift, year 0001/local-year edge, FE/BE bulk parser parity, leave-calendar approximation, bulk silent edits, inspector emoji, single-office modal hidden picker, inspect outside year, live DB state verification).

### 5.4 Consolidated execution plan (reviewed and folded 2026-12-20)

Reviewer verdict: READY-WITH-PATCHES; all must-fix patches are folded here and in `evidence/analysts/review-fold.md`. Key corrections: (1) split TestTech not Test Employee, atomic F1 SQL; (2) future-date notification invariant; (3) oracle corrections O1–O14 (applicability-only future PATCH emits added only; `.ics` does not escape `\r`; schedule row headcount = SPEC/design deviation; impact leave counts tenant-wide; `validYear` uses browser-local year; `year=0001` likely 500 while `0000` 400; dedupe key includes date; long-weekend requires new non-weekly-off day + drops disjoint-office glue); (4) P0–P5 contamination-safe ordering; (5) live identity availability matrix; (6) evidence artifacts checklist; (7) cleanup updated_at delta note; (8) no-mislabel classification rule.

#### 5.4.1 Live identity availability matrix (no user/role creation)
| Identity | Phone (dev OTP `1039`) | Live executable? | Use |
|---|---|---|---|
| TestOwner (owner, company_admin, is_owner) | 9999900010 | Yes if OTP succeeds | Owner-console UI/API read/write probes; owner vs admin comparison |
| Test Admin (`company_admin`, non-owner) | 9999900020 | Yes (baseline used) | Primary UI identity + write API probes |
| TestTech (`employee`, enrolled/assigned) | 9999900011 | Yes | Employee 403 probes; enrolled employee seam/notification recipient |
| Test Employee (`employee`, enrolled/assigned) | 9999900021 | Yes | Employee 403 probes; leave/scope recipient |
| QA EMP Viewer (`viewer`, not enrolled) | 9999900051 | Confirm OTP; else BLOCKED | Viewer read-200 / manage+template 403 |
| QA EMP Active (`employee`, not enrolled) | 9999900052 | Confirm OTP; else BLOCKED | Employee 403 / not tracked |
| Platform admin | 9279230451 / 8712260000 | Attempt OTP; else BLOCKED/source | `X-Company-Id` matrix (BE allowed, web denied) |
| Disabled/invited/removed/foreign tenant users | — | NOT EXECUTED (source/unit only) | 401/403 source expectations |
Never report source-only role expectations as live PASS.

#### 5.4.2 Fixture SQL (exact; log each run + RETURNING + verification)
QA office UUID `<qa_office_id>` and archived `<qa_archived_office_id>` generated and logged before execution. All multi-statement setup/teardown run atomically (single transaction / DO block with `IF NOT FOUND/ROW_COUNT` guards; verify MCP supports transaction; otherwise a single data-modifying CTE). Never split assignment update/insert across commits.

F1 setup (single transaction):
```sql
BEGIN;
INSERT INTO public.attendance_offices (id, tenant_id, name, latitude, longitude, radius_m, archived_at)
SELECT '<qa_office_id>', o.tenant_id, 'QA HOLIDAY — Office 2', o.latitude, o.longitude, o.radius_m, NULL
FROM public.attendance_offices o
WHERE o.id = 'a2021b0d-b3ce-4098-bd90-443547f75c6e'
  AND o.tenant_id = '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9' AND o.archived_at IS NULL;
INSERT INTO public.attendance_office_rules
  (office_id, tenant_id, valid, start_time, end_time, late_cutoff_minutes, full_day_hours, half_day_hours)
SELECT '<qa_office_id>', r.tenant_id, daterange('[2026-10-21,)', '[)'), r.start_time, r.end_time,
       r.late_cutoff_minutes, r.full_day_hours, r.half_day_hours
FROM public.attendance_office_rules r
WHERE r.office_id = 'a2021b0d-b3ce-4098-bd90-443547f75c6e'
  AND r.tenant_id = '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9' AND r.valid @> DATE '2026-12-20';
UPDATE public.attendance_office_assignments
SET valid = daterange('[2026-10-21,2026-12-20)', '[)'), updated_at = now()
WHERE employee_id = '1ff82783-a5ab-4ef3-87e2-2e79f013ccd5'
  AND tenant_id = '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9'
  AND office_id = 'a2021b0d-b3ce-4098-bd90-443547f75c6e'
  AND valid = daterange('[2026-10-21,)', '[)');
INSERT INTO public.attendance_office_assignments (tenant_id, employee_id, office_id, valid)
VALUES ('90ce5b2a-79e7-44f5-a286-bb52f6d92ae9', '1ff82783-a5ab-4ef3-87e2-2e79f013ccd5',
        '<qa_office_id>', daterange('[2026-12-20,)', '[)'));
COMMIT;
```
Verify: TestTech assignments = TestOffice `[2026-10-21,2026-12-20)` + QA Office 2 `[2026-12-20,)`.

F1 teardown (only after `holidays`/`holiday_offices` verified 0; single transaction):
```sql
BEGIN;
DELETE FROM public.attendance_office_assignments
WHERE employee_id = '1ff82783-a5ab-4ef3-87e2-2e79f013ccd5' AND tenant_id = '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9'
  AND office_id = '<qa_office_id>' AND valid = daterange('[2026-12-20,)', '[)');
UPDATE public.attendance_office_assignments
SET valid = daterange('[2026-10-21,)', '[)'), updated_at = now()
WHERE employee_id = '1ff82783-a5ab-4ef3-87e2-2e79f013ccd5' AND tenant_id = '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9'
  AND office_id = 'a2021b0d-b3ce-4098-bd90-443547f75c6e' AND valid = daterange('[2026-10-21,2026-12-20)', '[)');
DELETE FROM public.attendance_office_rules WHERE office_id = '<qa_office_id>' AND tenant_id = '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9';
DELETE FROM public.attendance_offices WHERE id = '<qa_office_id>' AND tenant_id = '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9';
COMMIT;
```
Verify offices=1, rules=1, assignments=2 valid `[2026-10-21,)` both TestOffice; note TestTech assignment `updated_at` delta from baseline.

F2 archived office: insert `QA HOLIDAY — Archived` copying lat/lng/radius with `archived_at = now()`, no rule/assignment; teardown delete referencing holidays first then office.

QA notification cleanup (after logging baseline/deleted rows; exact QA holiday entity_ids only):
```sql
BEGIN;
DELETE FROM public.notifications
WHERE tenant_id = '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9'
  AND event_type IN ('attendance.holiday_added','attendance.holiday_removed')
  AND entity_id = ANY(ARRAY['<qa_future_holiday_id_1>', ...]::uuid[])
RETURNING id, user_id, event_type, payload, entity_id, dedupe_key, pushed_at, created_at;
COMMIT;
```
Never delete the 4 baseline historical holiday notification rows. Verify baseline holiday event rows remain exact, total notifications baseline, device_tokens 0.

#### 5.4.3 Execution phases (contamination-safe; single writer)
- **P0 pre-write immutable snapshot:** `attendance_today`; exact rows for offices/rules/enrolments/assignments (incl ids/created_at/updated_at)/holidays/holiday_offices/notifications (all fields incl dedupe/pushed_at)/leave requests+days/memberships/device_tokens/audit count; API GET list/overview 2026/2027/impact 12-19/20/25 + bulk-template sha256; UI empty-state screenshots/console logs; verify direct-SQL transaction capability. Log in execution-log P0.
- **P1 read-only/baseline-only (before F1):** empty/single-office UI assertions (all 1 office copy, single-office modal hides picker, template Reference only TestOffice, stats/coverage), empty print PDFs, URL/error/loading states, role/auth/session matrix per identity availability, foreign-id read-only probes, PostgREST RLS probes with anon/publishable + authenticated JWT (SELECT-only; expect no data), baseline impact/day-status/leave seam reads on 2026-10-20, 2026-12-19/20/25, concurrency-free baseline checks.
- **P2 past/today holiday phase (all holiday dates <= tenantToday 2026-12-20):** live API CRUD/VAL/error/bulk past matrix + UI Calendar/Modal/Schedule/Inspector/Bulk Upload happy/edge paths; populated responsive/a11y/Lighthouse/print/PDF/ICS/xlsx downloads using past/today holidays (80-char name, 280-char desc, scoped TestOffice, long text, plural triggers). Successful write fixtures only past/today; do NOT create 2028-02-29 live (use as 422 combo or source/unit). Cleanup each group via live DELETE; verify notifications/leave/audit unchanged after groups. Capture all evidence per 5.4.4.
- **P3 F1 multi-office + F2 archived + future/notification phase:** apply F1 setup transaction (logged); capture post-fixture overview/template/offices/headcount (1+1); run multi-office UI (office chips, All Offices, unselect-all, office filter pills, coverage 2 offices, inspector closed-office chips, modal edit scoped), multi-office template Reference, scoped day-status/leave-seam/me-summary for TestTech (QA office on/after 12-20) vs Test Employee (TestOffice), scoped impact/overview; apply F2 archived; run archived-office template exclusion/id acceptance probes. Then dedicated future-date cases: create future holiday(s) (e.g. 2027-03-15; record every ID) for notification added/removed matrix under F1 split (scope TestOffice→Test Employee only; QA office→TestTech only; all→both; PATCH applicability offices→all added only for newly covered; PATCH future→future date move removed old+added new; future→past removed only; past→future added only; name/desc silent; DELETE future removed), dedupe key contains `:<holidayDate>`, row fields job_id null/entity attendance/entity_id holiday id; 2026-12-21 tomorrow countdown if used; 2027 calendar/schedule/long-weekend; future bulk-created row then live DELETE removed symmetry. No parallel live writers. Cleanup future holidays via live DELETE while F1 active.
- **P4 cleanup/final verification:** (1) delete all QA holidays via live API/UI while F1 active, verify holidays 0/holiday_offices 0; (2) log+delete QA notification rows by exact QA future holiday IDs; verify 4 baseline holiday notification rows exact/total baseline/device_tokens 0; (3) F1 teardown transaction (TestTech split restored) + delete F2 archived if created; verify offices 1/rules 1/enrolments 2/assignments 2 valid ranges; (4) verify leave rows unchanged (28 total, 2 approved 12-19/12-20 same IDs), audit_log 109/0 holiday actions, no `QA HOLIDAY` text anywhere, final API GET baseline matches P0, template sha256 matches P0, final empty UI loads with no console errors.
- **P5 independent evidence-only reviews:** John (PM) + Sally (UX) fresh read-only subagents review PLAN/evidence/REPORT claims/artifacts; triage disagreements; write REPORT.md; then stop — no code fixes without owner direction.

#### 5.4.4 Required evidence artifacts (raw, inspectable, redacted secrets)
- **SQL:** exact query text + raw result rows for P0 snapshot; every fixture write/cleanup with RETURNING/pre-post rows; every verification; deleted QA notification rows with all fields; leave/audit/device_tokens snapshots; final baseline diff incl assignment updated_at delta.
- **API:** timestamp UTC/IST + attendance_today; method/path/query; identity fingerprint not raw JWT; request body; status + full response body or saved binary; error envelope; downloaded .xlsx/.ics with filename/Content-Type/Content-Disposition/sha256/size; RLS probe key type + result.
- **UI (Playwright local Chrome):** browser/version, viewport, timezone, locale, emulation flags (touch/coarse, forced-colors, reduced-motion); per-case screenshots, print PDFs, downloads; overflow/target-size bounding-box JSON; AX/aria snapshot; focus-order trace; console/pageerror/network-failed log; computed styles; route interception details; Lighthouse/axe JSON on empty AND populated states; note active fixtures/date at capture.
- **Ledger:** every case ID → PASS/FAIL/BLOCKED/NOT EXECUTED + evidence filenames; FAIL has minimal repro, expected (SPEC/source line), actual (raw evidence), layer; BLOCKED/NOT EXECUTED has reason; fixture ID lifecycle traceable; final no-residue queries.
- Redact OTPs/JWTs/authorization headers in saved artifacts.

#### 5.4.5 Classification/triage rule (avoid mislabeling)
- **Deliberate cuts — observations only, never FAIL:** no email transport/checkbox; legacy holiday RPCs absent (verify live); reminder tenant-wide suppression; bulk silent incl future; mobile unchanged; client long-weekend ignores monthly overrides; leave-calendar scoped-holiday approximation; no idempotency (retry POST 409/DELETE 404); half-day/types/employee pages out of scope.
- **Owner/PM decisions — record live facts, do not auto-FAIL:** `.ics` unfiltered all-year export; `?inspect` date outside `?year`; single-office modal hides office picker; POST scope all+officeIds ignored vs PATCH 400; archived-office policy/counts/template re-upload; audit_log writes for holiday mutations; whitespace-only description `""` vs null; NUL/control validation policy (500 itself still defect); year-range guard for overview; Story 15.6 overlap warning absence; inspector emoji vs no-emoji; dedupe registry doc drift; zip guard wiring.
- **SPEC/design deviations for PM/UX triage:** upcoming-list Remove missing; schedule per-row headcount/impact tag/month badges/stats mismatch; inspector Edit Date/Edit Details split/clickable next; modal classification/legend gaps; Print no print styles (PDF evidence; owner/UX triage).
- **Genuine defect FAIL candidates (verify live first):** year=0001 500; NUL/control 500; `?year=0000` FE failure handling; `.ics` `\r` unescaped/injection; browser-local year fallback vs IST boundary; whitespace description inconsistency; duplicate officeIds echoed; POST scope asymmetry; inspector focus/Esc/role/trap gaps; modal dirty-discard/back; missing aria-pressed/current on pills; forced-colors/touch-target/focus-ring gaps; pluralization bugs (“1 holidays”, “IN 1 DAYS”, “1 get the day off”, “1 out of 1 employees”); print unusable output; RLS exposure only if probe returns data; notification matrix deviations only if live deviates from corrected oracle.

#### 5.4.6 Corrected oracle errata (from review)
- Future PATCH applicability-only change emits `holiday_added` only; date moves emit removed(old) if old date future, added(new) if new date future; future→past removed only; past→future added only; past→past silent.
- `.ics` escapes `\\ ; , \n` only — `\r` probe is a suspected defect, not assumed pass.
- Long-weekend rule also requires a holiday that adds a non-weekly-off day and drops runs glued only by disjoint-office-scoped holidays; year-edge padding ±10 days; at least one holiday in viewed year.
- Schedule missing per-row `employeesOff` is SPEC/design deviation (SPEC CAP-4), not runtime crash.
- Impact `approvedEmployees`/`approvedLeaveCount` are tenant-wide approved leave on date, not office-scoped; only `perOffice.closed` is scope-derived.
- Overview `employeesOff`: scope all/covered office staff on each holiday's own date (0 before enrolment 2026-10-21; under F1 split scope TestOffice/QA gives 1).
- `validYear` falls back to browser-local `new Date().getFullYear()` (not IST); `?year=0000` passes FE and becomes BE 400 failed state; `?year=0001` likely 500; 9999 likely 200.
- `year=0000` -> 400; dedupe key includes `:<holidayDate>`; no `@media print`, no aria-pressed on pills, inspector non-modal `<aside>`.

**Status:** All three analyst packets folded; adversarial review must-fix patches folded here and saved in `evidence/analysts/review-fold.md`. Ready to start P0 snapshot and live execution as sole writer.

**Exit criteria:** every case ID in §5.1–5.3 plus reviewer-added probes marked PASS/FAIL/BLOCKED/NOT EXECUTED with raw evidence; all live writes logged/reverted; DB baseline restored & verified (with documented assignment updated_at delta); no console/network errors on final loads; findings/classification recorded per §5.4.5; independent John/Sally reviews recorded; owner decision list for ambiguities.
