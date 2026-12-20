---
title: 'Admin Holidays QA remediation — fix confirmed findings and add regression tests'
type: 'bugfix'
ticket: ''
created: '2026-12-20'
status: 'built'
route: 'full'
route_source: 'pinned'
review: 'thorough'
review_source: 'pinned'
lenses_ran: ['edge-case-hunter', 'verification-gap', 'ponytail-review']
review_loop_iteration: 1
context:
  - 'artifacts/test-artifacts/admin-holidays-2026-12-20/REPORT.md'
  - 'artifacts/test-artifacts/admin-holidays-2026-12-20/evidence/analysts/oracle-spec.md'
---

# Admin Holidays QA remediation — plan (2026-12-20)

**Problem:** Live QA found 22 confirmed defects in the Admin Holidays section across FE payload/URL/focus/layout/print/upload and BE validation/concurrency/archived-office handling. Core edit/delete paths are broken and mobile/print/accessibility paths fail.

**Approach:** One owner-directed remediation pass across `fenzit-web` and `fenzit-be` (no DB migration/RPC), fixing root causes at the owning layer and adding QA-boundary regression tests after implementation. Every owner/PM ambiguity in `REPORT.md §4` gets a recorded decision; only chosen decisions are implemented.

## Chosen decisions / scope (owner delegated “best decision based on data”)

- **Implemented defects:** HQA-01..HQA-16 (except HQA-17), HQA-18..HQA-23.
- **HQA-17 forced-colors:** not counted; add small `@media (forced-colors: active)` state outlines defensively per `modern-web-guidance` `color` guide, but record forced-colors live probe as still needing re-capture.
- **HQA-01/HQA-08 API contract (folded plan-review patch):** split DTO/service rules — `CreateHolidayDto` rejects `(scope ?? 'all') === 'all'` with non-empty `officeIds`; `UpdateHolidayDto` rejects only explicit `scope === 'all'` with non-empty `officeIds` (so `PATCH {officeIds:[id]}` without `scope` on an existing offices holiday stays valid via service `existing.scope`). Service `createHoliday` rejects non-empty `officeIds` for scope all; `updateHoliday` accepts `officeIds: []` with all-scope, rejects non-empty when effective scope !== offices, and dedupes `officeIds` before insert/response/fanout. Results: PATCH all + `officeIds:[]` → 200; POST/PATCH scope all + non-empty → 422/400; duplicate ids echoed once.
- **HQA-05 year guard (folded patch):** keep documented `year>=0001`; build both weekly-off window bounds zero-padded (`0001-01-01` lower clamp, `0002-01-12` upper; `9998-12-20`/`10000-01-12` for 9999) so `0001` returns 200 instead of 500. UI defaults/fallbacks use IST year; invalid `0000` redirects to canonical URL.
- **HQA-06/08/10 text policy (folded patch):** ban NUL at DTO 422 via `@Matches(/^[^\0]*$/)`; trim description with a single `trimToNull` transform (blank → null, explicit null stays null); reject explicit `name:null`/`date:null`/`scope:null`/`officeIds:null` on PATCH using `@ValidateIf((_, v) => v !== undefined)` (never stack `@IsOptional` with it); CR/LF allowed and normalized/escaped in ICS.
- **HQA-07 archived office (folded patch, no API shape change):**
  - Single POST/PATCH: service asserts supplied `officeIds` exist and are active (`archived_at is null`) when scope offices and officeIds supplied; PATCH scope/officeIds omitted (name/date/description only) still works for legacy archived-scoped rows.
  - Template: existing rows keep pre-filling only active office names (Reference lists active offices only).
  - Bulk service: treat a pre-filled row’s office cell as unchanged when it matches the stored row’s active-office subset and the stored scope includes now-archived office ids — preserve stored scope/officeIds (all-archived row has blank cell ⇒ keep archived scope, never flip to all); unchanged rows skip; changed names/descriptions on preserved offices update name/description while preserving archived scope; new/changed office sets resolve against active offices only and reject archived ids. FE `classifyHolidayRows` mirrors this: when stored office ids include ids absent from active `officeIdByName`, matching the active subset (or blank when active subset is empty) counts as “same”.
- **HQA-09 concurrency (folded patch):** `readScopedById` accepts `{ forUpdate }` and appends `FOR UPDATE OF h` to lock the outer holiday row inside PATCH/delete transaction; add SQL-shape assertion that PATCH read contains `for update`, note unit mocks do not prove concurrency; real integration/live race test is post-deploy gate.
- **HQA-11 inspector (folded patch):** native `<dialog>` with `showModal()` guarded on `.open`, single close path (`dialog.close()` then native `close` event calls `onClose`; button click calls `dialog.close()` only); tests stub `showModal` and query `role="dialog" name="Holiday inspector"`.
- **HQA-02 lifecycle (folded patch):** one-shot ref guard around done-remove effect so `navigate` fires once even if `onClose` identity changes; modal/inspector close paths validated not to double-call.
- **HQA-13/HQA-20 focus (folded patch):** explicit `nameRef.current?.focus()` after `showModal()` (no reliance on `autoFocus`); on fetcher idle+error focus error alert (`tabIndex=-1`, `role=alert`) once per failed submission; tests assert activeElement for initial open and validation/409/400 errors.
- **HQA-16 URL matrix (folded patch):** canonical redirects after auth, before overview fetch where possible: invalid `year` (non-4-digit or `0000`) → drop `year`; calendar `month` invalid or not prefixed `${year}-` → drop `month`; schedule invalid `month` → drop; schedule `inspect` invalid shape or non-real date → drop; schedule unknown `office` → after overview fetch, drop `office` if not all/known; upload invalid `year` → drop. Valid params preserved exactly; IST year fallback on bare page. Existing loader tests intentionally updated from “returns current year” to canonical redirect where URL invalid, plus new redirect tests.
- **HQA-19 bulk parity (folded patch):** FE reader resolves named `Holidays` sheet across all `<sheet>` entries in workbook order (fallback first), detects header only when A1 trimmed lower is `date` (row 1 data otherwise); BE `parseHolidayWorkbook` still returns `[]` for empty sheets, `bulkCreateHolidays` rejects zero parsed rows with 422 `ATTENDANCE_HOLIDAY_BULK_INVALID` row 0 and exact FE message; tests cover headerless, named-sheet preference, header-only 422.
- **HQA-21/22 layout:** mobile calendar grid uses readable minimum column width (88px) with internal horizontal scroll; desktop grid gives calendar more width (1.6fr/1fr) and compact cell/chip padding so words fit; schedule table uses fixed layout/col widths + wrapping so columns fit 768/1280 and scroll only on narrow screens.
- **HQA-15 print:** class-based `@media print` in holiday page modules + shell/tabs CSS only for shell/sidebar/skip/tabs; hide crumbs/actions/year row/filter/buttons/dialogs/inspector; schedule table unclipped with edit column hidden; dialog `::backdrop`/top-layer handled. jsdom tests only guard rules; live 320/360/768/1280/print-PDF verification is post-deploy gate.
- **O-01/O-08/O-10/O-11/O-12/O-13/O-16:** accept all-year ICS + no line folding (deliberate), keep single-office picker hidden, keep long-weekend/leave scope approximation, fix dedupe docs if found in touched docs, keep RLS hygiene note, keep emoji/visual language, reject `year=0000` on FE; `9999` accepted (upper-range cap remains owner decision, no arbitrary cap).
- **Copy:** fix `1 get the day off` → `1 gets`; preserve office-name capitalization in inspector (`Day off for Branch Office`, `all offices` lowercase for all-scope); banner today renders stacked `TODAY` block instead of `IN 0 DAYS`.

**Not in scope:** schema/DDL/RPC/trigger changes, commit/push/deploy (requires owner consent), email/reminder/mobile app, historical audit backfill, live retest until deploy approved.

## Existing tests intentionally updated (review fold)

`HolidaysSchedulePage.actions.test.tsx` (dialog role), `HolidayInspectorSidebar.test.tsx` (dialog role + showModal stub + office casing), `AdminHolidaysPage.test.tsx` / `.calendar.test.tsx` / `.states.test.tsx` (state-aware cell aria-label, TODAY copy, aria-current), `holidays.service.spec.ts` (active-office query mock + FOR UPDATE SQL shape), `holidaysBulkSheet.reader.test.ts` (named sheet/headerless), `holidayLoaders.test.ts` (canonical redirects + IST fallback), `AdminHolidayUploadPage.done.test.tsx` (done link year), plus new regression tests listed below.

## Layer ownership (one line each)

- **FE `fenzit-web`:** payload normalisation/URL canonicalisation, dialog/focus/ARIA/touch/print/responsive CSS, ICS escaping, bulk reader parity, done-link year, copy/pluralisation.
- **BE `fenzit-be`:** DTO text/NUL/null validation, scope/office validation + dedupe, active-office enforcement, transaction row lock, year window clamp, bulk empty-sheet rejection, template archived-office preservation.
- **DB:** no migration; existing constraints used.

## I/O & edge-case matrix

| Scenario | Input / state | Expected |
|---|---|---|
| All-office edit | PATCH `{scope:"all",officeIds:[]}` | 200 updated; non-empty `officeIds` with all → 422/400 |
| Offices partial PATCH | PATCH `{officeIds:[id]}` on existing offices holiday | 200 (inherits existing scope) |
| Post scope all + ids | POST `{scope:"all",officeIds:["x"]}` | rejected 422/400, never silently dropped |
| NUL text | name/description with `\u0000` | 422, no SQL 500 |
| Blank desc / null fields | `"   "` desc / `{name:null}` / `{date:null}` | desc `null`; other nulls 422; omitted unchanged |
| Concurrent PATCH | two partial PATCHes same holiday | locked read (`FOR UPDATE OF h`) serializes; no stale overwrite |
| Year 0001 | `overview?year=0001` | 200 with zero-padded window `0001-01-01`..`0002-01-12`; 0000 → 400 |
| Archived office | POST/PATCH/bulk new/changed | rejected; template unchanged prefill skips/preserves; legacy name-only PATCH allowed |
| Bulk edge sheets | headerless, named sheet, header-only | FE/BE agree; header-only 422 |
| Inspector open/delete | Esc/close/delete done | native modal focus; delete closes once, no loop |
| Modal error | validation/409/400 | dialog stays open, focus in dialog (error alert) |
| URL invalids | bad year/month/inspect | canonical redirect, no dead params |
| Long text/mobile | unbroken 80-char name, 320/360/768/1280 | no page overflow; readable columns; inspector wraps |
| Print | populated pages/dialogs | chrome/actions hidden; table not clipped |

## Code map

- FE: `src/features/admin/companyApi.ts`, `holidayLoaders.ts`, `holidaysMath.ts`, `holidaysBulkSheet.ts`, `components/HolidayModal.tsx/.module.css`, `components/HolidayInspectorSidebar.tsx/.module.css`, `pages/AdminHolidaysPage.tsx/.module.css`, `pages/HolidaysSchedulePage.tsx/.module.css`, `pages/AdminHolidayUploadPage.tsx/.module.css`, `pages/AdminPage.module.css`, `features/admin/components/Tabs.module.css`, tests alongside each.
- BE: `src/attendance/dto/holiday.dto.ts`, `src/attendance/holidays.service.ts`, `src/attendance/holidays-bulk.ts` (only if needed), tests `dto/holiday.dto.validation.spec.ts`, `holidays.service.spec.ts`, `holidays-bulk.spec.ts`, `holidays-bulk.limits.spec.ts`, `holidays.controller.spec.ts`.
- Plan/artifacts: this plan; update `REPORT.md` with fix status after review; deferred ledger only for owned residual if any.

## Tasks & acceptance

1. BE validation/service fixes + tests (HQA-01/05/06/07/08/09/19).
2. FE payload/URL/ICS/bulk/copy + tests (HQA-01/10/16/18/19/23, O-09).
3. FE dialogs/inspector/focus/ARIA + tests (HQA-02/11/12/13/20).
4. FE CSS responsive/touch/print/forced-colors + CSS guard tests (HQA-03/04/14/15/17/21/22).
5. Run FE/BE targeted + full suites, typecheck/lint/format/style checks.
6. Run BMAD code review (fresh reviewers) and Ponytail review; fold patches; final verification summary. No commit.

**Acceptance:** every listed defect has a regression test that fails against pre-fix behavior; BE + FE typecheck/lint/tests green; no migration/RPC; no commit.

## Verification

- **New regression tests planned (after implementation):** DTO (NUL 422, explicit null rejects/omitted accepts, scope/office matrix POST/PATCH), service (active office create/update, legacy archived bulk preserve/skip/change, empty sheet 422, year 0001/9999 exact window params, FOR UPDATE SQL shape, description trim null, dedupe ids), loaders (canonical redirect matrix + valid params untouched + IST fallback), UI (all-office edit payload/no 400, inspector delete closes once with unstable callback, native dialog open/close/Esc/backdrop semantics, modal initial focus/error focus, ARIA states/cell labels, singular copy, TODAY banner, done link year, dropzone focus CSS, layout/print CSS guards, ICS CRLF/CR, bulk reader named sheet/headerless).
- **Post-deploy live gate:** 320/360/768/1280 layout, real browser forced-colors re-probe, print PDFs, inspector modal/focus/Esc/return, modal focus after errors, real DB concurrent PATCH, live archived-template round trip. Verifying on localhost (pre-deploy) completed the browser/layout/print/forced-colors/dialog/focus probes; the deployed-environment smoke and real DB concurrent PATCH/archived-office DB round trip remain after deploy. Not committed/deployed in this pass before owner consent.

**Commands:**
- `fenzit-web`: holiday suites then full `bun run test`, `bun run typecheck`, `bun run lint`, `bun run format:check`, `bun run check:styles`, `bun run check:web-type`, `bun run check:design-system`, `bun run build`.
- `fenzit-be`: holiday jest suites then full `bun run test`, `bun run typecheck`, `bun run lint`, `bun run format:check`, `bun run build`.

## Modern Web Guidance

Retrieved `dialog`, `accessibility`, `responsive-table`, `color` guides. Search `print page`/`print stylesheet` returned no direct print guide; applied platform `@media print` practice only. Applied rules: native `<dialog>` showModal (no manual focus trap/role), overscroll containment, focus `:focus-visible`, 44px coarse targets, forced-colors borders/outlines with system colors, table semantic headers/scroll region.

## Implementation Notes

- Adversarial plan review verdict READY-WITH-PATCHES; all must-fix patches folded above before first edit.
- Modern Web Guidance retrieved `dialog`, `accessibility`, `responsive-table`, `color`; no dedicated print guide found (`search "print page"`/`"print stylesheet"` returned unrelated; used platform `@media print`). Applied: native `<dialog>` showModal (no manual focus trap/role), modal overscroll containment, visible focus rings, 44px touch targets, semantic table + focusable scroll region, forced-colors system-color outlines. Disclosure belongs in delivery reply.
- Files changed: `fenzit-web` 28 source/test/CSS files + new `holidayResponsiveContracts.test.ts`; `fenzit-be` 7 files. No DB/schema/RPC changes.
- Verification run: FE `bun run test` full **4,866 pass / 0 fail / 435 files**; typecheck, lint, format:check, check:styles, check:web-type, check:design-system, build all pass. BE full jest with `NODE_OPTIONS=--experimental-vm-modules --max-old-space-size=8192` **554 suites / 7,447 tests pass** (default 4 GB heap OOMs on Node 25); typecheck, format check, scoped lint, build pass.
- Post-review patch pass applied: legacy archived UI PATCH unchanged ids allowed; explicit "All Offices" vs blank template cell preserved distinct; inspector close/Esc locked while delete in flight; `assertActiveOffices` `for share`; Create DTO explicit null scope/officeIds 422; banner/weekend long-name wrapping; shared `isShortMonth`/year validator helper; dead `.tabs` selector removed; 5 verification-gap tests added; confirm-button race test hardened to `findByRole`.
- Localhost live verification (2026-12-20, `bun /tmp/verify-holidays-local.mjs`): **82/82 checks pass** against local BE `:3000` + Vite `:5173` + live Supabase project; evidence `artifacts/test-artifacts/admin-holidays-2026-12-20/evidence/p5-localhost-verify.json` and `evidence/ui/p5-localhost/` (320/360/768/1280 screenshots, print PDFs, ICS, template). Covered API contracts, canonical redirects, ARIA states/labels, long-name wrap at 4 widths, forced-colors Highlight rules, print PDFs with shell/tabs hidden, ICS CRLF normalization, upload template/header-only error, native modal inspector/Esc/focus, modal initial/error focus, delete in-flight lock, and cleanup back to 0 holidays.
- Live-verification fix: inspector Esc/close lost focus to BODY because the route revalidation swapped rows for the skeleton before native `<dialog>` restoration; `HolidaysSchedulePage` now remembers the invoking row date and focuses the row via its mount ref once the skeleton clears, with regression assertion (`document.activeElement` = row after close). Re-ran FE full suite **4,866 pass / 0 fail / 435 files**, lint/typecheck/format/style/web-type/design-system/build pass. BE unchanged since full 554 suites / 7,447 tests pass.

## Code Review

### 2026-12-20 — BMAD thorough (edge-case-hunter, verification-gap) + Ponytail review

Code review complete. 0 decision-needed, 14 patch (all applied), 1 defer, 0 rejected.

**Patch (applied):**
- [x] [Review][Patch] Legacy archived-office holiday UI PATCH (same scope+officeIds) must not be rejected by `assertActiveOffices` [fenzit-be/src/attendance/holidays.service.ts:686]
- [x] [Review][Patch] Explicit “All Offices” cell must broaden all-archived legacy bulk row to scope all; only a blank cell preserves archived scope [holidays.service.ts:531 / holidaysBulkSheet.ts:92]
- [x] [Review][Patch] Lock inspector close/Esc while delete is in flight so failure/outcome is not lost [HolidayInspectorSidebar.tsx:103]
- [x] [Review][Patch] Lock selected office rows with `for share` in `assertActiveOffices` [holidays.service.ts:881]
- [x] [Review][Patch] Create DTO explicit null `scope`/`officeIds` rejected instead of silent coercion [holiday.dto.ts:97]
- [x] [Review][Patch] Wrap long names in upcoming banner and long-weekend list [AdminHolidaysPage.module.css:577]
- [x] [Review][Patch] Share `isShortMonth` + single year-validity helper between loader/page [leaveDateMath.ts:97 / holidayLoaders.ts:27 / HolidaysSchedulePage.tsx:90]
- [x] [Review][Patch] Delete dead `.tabs` print selector [AdminHolidayUploadPage.module.css:694]
- [x] [Review][Patch] Pin delete-path `for update of h` read SQL in test [holidays.service.spec.ts:767]
- [x] [Review][Patch] Add mixed active+archived bulk preservation test [holidays-bulk.spec.ts]
- [x] [Review][Patch] Add partial officeIds-only archived PATCH rejection/active success test [holidays.service.spec.ts]
- [x] [Review][Patch] Add bulk blank/padded description normalization test [holidays-bulk.spec.ts]
- [x] [Review][Patch] Assert `assertActiveOffices` SQL predicates (`archived_at is null`, `for share`) in tests [holidays.service.spec.ts]
- [x] [Review][Patch] Harden confirm-button race in upload test after full-suite flake [AdminHolidayUploadPage.test.tsx:246]

**Defer:**
- [x] [Review][Defer] Responsive/print/forced-colors live verification remains post-deploy gate; CSS contract tests only read source text because happy-dom has no layout engine [holidayResponsiveContracts.test.ts] — deferred: real browser/PDF check after owner-approved deploy.

**Rejected:** none.

## Review Triage Log

- Edge-case-hunter: 5 findings (4 unique defects + 1 claim) — all patched; duplicates merged with Ponytail #1/#3.
- Verification-gap: 6 findings (5 test gaps patched + 1 CSS/live gate deferred).
- Ponytail review: 5 findings (3 must-fix incl. 2 overlaps, 1 shared-helper cleanup, 1 dead selector) — all patched.

