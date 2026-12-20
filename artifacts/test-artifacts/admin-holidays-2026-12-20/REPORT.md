# Admin Console — Holidays Section: Live QA Report

**Date:** 2026-12-20 (IST)
**Environment:** Live `https://console.fenzit.com` (Calendar `/admin/company/holidays`, Full List `/admin/company/holidays/schedule`, Bulk Upload `/admin/company/holidays/upload`) and live API `https://api.fenzit.com/api/v1`
**Database:** Supabase project `pnlvreaijzslfymlnoti`, tenant `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`), `attendance_today = 2026-12-20`
**Identity:** primary UI/API identity Test Admin (`company_admin`, non-owner); role matrix used owner, viewer, employee, TestTech, QA EMP Active, platform admin via dev-channel OTP. Secrets never written to artifacts.
**Scope:** Exhaustive live QA of Holidays UI, API, DB seams, permissions, notifications, responsive/accessibility/print. **No application code changes made.** Child repos `fenzit-web` (`31d62fe`) and `fenzit-be` (`c8fea8d`) remain clean.
**Plan / log / raw evidence:** `PLAN.md`, `evidence/execution-log.md`, `evidence/*.json`, `evidence/ui/**`, `evidence/bulk/**`, `evidence/analysts/**`.

---

## 1. Executive summary

**Verdict: substantial functional coverage passes, but the section is not ready for sign-off.** Three High-severity live defects break core admin workflows or the page layout, plus 15 Medium and 4 Low defects (22 counted findings). The admin can create holidays (all-office or scoped) and use most read views, filters, bulk happy/validation paths and multi-office scoping; however **editing any all-office holiday through the UI always fails**, **deleting from the inspector wedges the schedule page in a revalidation loop**, and **one long unbroken holiday name blows out the Calendar page to 1719 px on desktop and 889 px on mobile; even ordinary holiday names become one-character-wide columns in the mobile month grid**.

- **Live defects:** 22 (3 High, 15 Medium, 4 Low). HQA-17 (forced-colors) is retained as an **unverified probe**, not counted as a confirmed defect, because its computed-style and screenshot evidence contradicted each other (§2, §11).
- **Passed highlights:** auth/role matrix (51 API cases), core CRUD/validation/collision/rollback, bulk API template/create/skip/update/validation/cap/upload guards (19 bulk cases), multi-office overview/impact/office scoping/day-status/leave seams, future notification matrix (18 API steps), 2027/2026 calendar+schedule, modal confirm/responsive fit, empty/failed/retry states, cleanup.
- **Cleanup:** all 18 remaining QA holidays deleted live, 34 QA notification rows removed by exact entity IDs, temporary F1/F2 offices and TestTech split restored; **DB/API baseline equals P0** (documented `TestTech` assignment `updated_at` delta only). No QA offices/holidays/notifications remain.
- **Independent review:** evidence-only reviews by John (PM) and Sally (UX) are recorded in §11 after execution.

### Severity definitions
- **High:** breaks a core workflow or makes a page unusable for a realistic input.
- **Medium:** wrong contract/validation, accessibility blocker, cross-browser/responsive break, data-integrity risk in a realistic path.
- **Low:** minor contract/polish/edge defect.

---

## 2. Defect findings (FAIL)

Every finding below was reproduced live. Repro uses Test Admin unless stated. `evidence/` paths are relative to `artifacts/test-artifacts/admin-holidays-2026-12-20/`.

### HQA-01 — All-office holiday edit always fails with HTTP 400 (High)
- **Layer:** FE/BE API contract.
- **Repro:** Open `+ Add Holiday`, create an all-office holiday (e.g. 2026-12-16 Founder's Day), then edit its name or description from Calendar or from the Schedule inspector and click Save.
- **Expected:** PATCH succeeds (200) and the holiday updates.
- **Actual:** UI sends `PATCH /attendance/holidays/:id` with `{"date":"2026-12-16","name":"QA HOLIDAY — Should not save","description":"Company foundation celebration","officeIds":[],"scope":"all"}`. BE returns **400** `{"error_code":"VALIDATION_ERROR","message":"officeIds only apply when the scope is offices."}`. Modal shows generic `"Please correct the highlighted details and try again."`; nothing saved. Scoped (offices) edits succeed.
- **Evidence:** `evidence/p2-ui-alerts.json` (`editAllScope.nets`), `evidence/p2-ui-targeted.json` (`alerts.editAllScope`), `evidence/ui/p2/modal-edit-400-bug.png`, `evidence/ui/p2/inspector-edit-400-bug.png`; compare scoped pass in `evidence/p3-ui-multi.json` (`modal.editOpen/edited`).
- **Root cause:** `holidayLoaders.ts:233-238` always passes the form's `officeId` list; `companyApi.ts:634-645` always serialises `{...input, officeIds, scope}`; BE `holidays.service.ts:617-625` rejects `dto.officeIds !== undefined && scope !== 'offices'`, so an empty `officeIds: []` with `scope: "all"` is rejected. Create accepts the same shape (`holidays.service.ts:240-262`), which is why create works but edit does not.

### HQA-02 — Inspector Delete leaves the Schedule page in an infinite revalidation loop / stuck UI (High)
- **Layer:** FE routing/revalidation.
- **Repro:** On `/admin/company/holidays/schedule?inspect=2026-12-13` (or any holiday), click `Delete Holiday`, then `Yes, delete`.
- **Expected:** DELETE 204 → inspector closes, `?inspect` removed, row disappears, table remains usable.
- **Actual:** Row is deleted in DB (DELETE 204; `probeStillExists:false`), but the page continuously re-requests `GET /attendance/holidays/overview?year=2026` (observed **15 requests in 2.5 s**, **25 `net::ERR_ABORTED`** in network log), table rows render **0**, URL stays `?inspect=2026-12-13`, and the sidebar remains stuck showing the deleted holiday with `Deleting…` / plain-day content. Repro also in `p2-ui-core` (`inspector_after_delete`).
- **Evidence:** `evidence/p2-ui-targeted.json` (`deleteLoop`), `evidence/p2-ui-core.json` (`inspector_delete_confirm`, `inspector_after_delete`, `schedule_logs`), `evidence/ui/p2/schedule-after-delete-stuck.png`, `evidence/ui/p2/schedule-after-ui-delete.png`.
- **Root cause:** `HolidayInspectorSidebar.tsx:44-46` runs the close effect when `fetcher.data` is `done`; dependency array includes `onClose`, which is the unstable `closeInspect` function recreated every render (`HolidaysSchedulePage.tsx:130-134, 419-424`). Every render calls `navigate(...)` again, aborting the pending loader and re-rendering, so the navigation never settles.

### HQA-03 — Calendar page horizontal overflow from long holiday names; mobile layout blows out to 889 px (High)
- **Layer:** FE CSS/layout.
- **Repro:** With a holiday whose 80-char name contains a long unbroken token (`QA HOLIDAY — LongName WWWW…`, seeded through the live API), open `/admin/company/holidays`.
- **Expected:** Past-holiday row wraps/truncates within its card; page scrollWidth equals viewport (no horizontal scroll).
- **Actual:** At 1280 px viewport `document.scrollWidth = 1719`; at 768 px `889`; at 360/390 px mobile layout viewport expands to **889 px** (`innerWidth` reports 889) and at 320 px `docSW = 889`. Offenders trace through `_pastList_vsiip_765` and `_pastRow_vsiip_774` (`sw 852` vs `cw 368/286`) and the grid/stack/card chain. At 320 reflow, calendar `sw` reaches 988.
- **Evidence:** `evidence/p2-ui-mini.json` (`overflow_1280`, `overflow_360mobile`, `overflow_320`), `evidence/p2-ui-responsive.json` (`responsive.calendar-360/390/768/1280`, `reflow.calendar-320`), `evidence/ui/p2/mini-calendar-overflow-*.png`, `evidence/ui/p2/p2-calendar-*.png`, `evidence/ui/p2/p2-reflow-320-calendar.png`.
- **Root cause:** `.pastList` / `.pastRow` (`AdminHolidaysPage.module.css:765-783`) have no `min-width:0` / `overflow-wrap:anywhere` / ellipsis handling on the row text; the flex/grid ancestors (`_stack`, `_grid`, `_page`, `main`) then expand to the min-content width of the unbroken name as a consequence (the grid itself is not independently the cause).

### HQA-04 — Inspector long holiday name/description overflows and clips at narrow widths (Medium)
- **Layer:** FE CSS.
- **Repro:** Open inspector for the long-name holiday at 360/390 px (or inspect at desktop with long description).
- **Expected:** Title and description wrap inside the 360/390 px sheet.
- **Actual:** `asideSW = 1102` vs `asideCW = 359/389`; title paragraph `sw 862` vs `cw 319/349`; description `sw 867` vs `cw 285/315`; text is visibly clipped in screenshot.
- **Evidence:** `evidence/p2-ui-responsive.json` (`inspector.360/390`), `evidence/ui/p2/p2-inspector-360.png`, `evidence/ui/p2/inspector-long.png`.
- **Root cause:** `HolidayInspectorSidebar.module.css:68-96` (date/title/holiday text) and description styles around lines 120–160 / `.holidayDot` lack wrapping/`min-width:0`/overflow containment; `.sidebar` itself is `width:min(420px,100vw); overflow-y:auto` (lines 4-19) without horizontal clipping/wrapping.

### HQA-05 — `GET /attendance/holidays/overview?year=0001` returns 500 (Medium)
- **Layer:** BE validation/date-window construction.
- **Repro:** `GET /api/v1/attendance/holidays/overview?year=0001` as admin.
- **Expected:** 400 `VALIDATION_ERROR` for unsupported year (the guard at `holidays.service.ts:179-187` already rejects `0000`).
- **Actual:** **500** `INTERNAL_SERVER_ERROR`. `year=0000` → 400; `year=9999` → 200. FE `/admin/company/holidays?year=0001` and `?year=0000` both render the failed state (`The holiday calendar could not load. Try Again`).
- **Evidence:** `evidence/p1-api-auth.json` (`overview_year_0000`, `overview_year_0001`, `overview_year_9999`), `evidence/p1-ui-fix.json` (`urls.cal-year-0000/0001`), `evidence/ui/p1/cal-year-0001.png`.
- **Root cause:** Guard only checks `Number(year) < 1`; for year 0001 the edge window `${Number(year) - 1}-12-20` becomes `0-12-20` (`holidays.service.ts:204-212`), which PostgreSQL rejects as an invalid date, surfacing as 500.

### HQA-06 — NUL/control characters in name or description return 500 instead of 422 (Medium)
- **Layer:** BE validation/error mapping.
- **Repro:** `POST /attendance/holidays` with `{"date":"2026-06-04","name":"QA HOLIDAY — NUL\u0000Name"}` or a NUL in `description`.
- **Expected:** 422 validation error naming the invalid character (or deterministic rejection before SQL).
- **Actual:** **500** `{"error_code":"INTERNAL_SERVER_ERROR","message":"Failed to add holiday"}` for both name and description. CRLF is accepted 201 (see HQA-10 for its ICS effect).
- **Evidence:** `evidence/p2-api-crud.json` (`VAL_nul_name`, `VAL_nul_description`, `VAL_crlf_name_desc`).
- **Root cause:** No control-character check in `holiday.dto.ts`; PostgreSQL rejects NUL in text and `throwHolidayWriteError` maps every non-23505/23503 error to `internalError` (`holidays.service.ts:1052-1075`).

### HQA-07 — Archived office accepted on holiday scope create; template omits it and re-upload flips the holiday to all offices (Medium)
- **Layer:** BE validation + bulk/template coupling.
- **Repro (F2 fixture):** With archived office `QA HOLIDAY — Archived` (`af9e34e2-4f95-46ec-8945-c93c071bb373`, `archived_at` set), `POST /attendance/holidays` `{"date":"2026-12-08","name":"QA HOLIDAY — Archived office scope","scope":"offices","officeIds":["af9e34e2-…"]}`.
- **Expected:** 400/422 for an archived office (consistent with template/office reads that exclude archived offices), or explicit documented policy.
- **Actual:** **201** created; overview returns it with `employeesOff: 0`; impact shows no closed office and affectedEmployees `[]`. Bulk template's row for the archived-office holiday has a blank `Offices` cell; re-uploading the unchanged template **updates** the holiday `scope:"offices" → "all"` (`updated:1`). The archived office is excluded from office lists/template by source (`readActiveOffices` / template query filter `archived_at is null` at `holidays.service.ts:343, 994, 1015`); note the saved `template_with_archived_scope` evidence does not include the Reference sheet rows (field `reference` absent), so the Reference-sheet omission is source-supported rather than directly captured in that workbook shot.
- **Evidence:** `evidence/p3a-multi-office.json` (`create_scope_archived_office_2026-12-08`, `overview_2026_with_archived_scope`, `impact_2026_12_08_archived_scope`, `template_with_archived_scope`, `reupload_template_with_archived_scope`, `list_after_archived_template_reupload`; `template_two_offices` has Reference rows for active offices only).
- **Root cause:** `insertHolidayOffices` (`holidays.service.ts:817-837`) relies only on FK existence; no `archived_at is null` check. Office reads/template filter archived (`holidays.service.ts:343, 994, 1015`), so the template renders an empty Offices cell; bulk parse treats blank as `all` (`holidays.service.ts:449-492, 495-522`).

### HQA-08 — Scope/description validation inconsistencies across POST/PATCH (Medium)
- **Layer:** BE API contract/validation.
- **Repro & actual (all live):**
  - `POST` `scope:"all"` + non-empty `officeIds` → **201** with `officeIds: []`, silently discarding the supplied ids, whereas `PATCH` same shape → 400 (`officeIds only apply when the scope is offices.`).
  - Duplicate `officeIds` echoed in POST/PATCH responses (e.g. two copies returned) even though DB insert dedupes; response misstates stored set.
  - Whitespace-only `description` on POST/PATCH stored as `""` instead of `null` (GET returns `""`); PATCH `description:null` clears to null.
  - `PATCH {"name":null}` → **200** and silently keeps the existing name, while `name:""`/whitespace → 422.
- **Expected:** One consistent contract: reject `officeIds` with `scope:"all"` on both POST and PATCH (or accept/ignore consistently with documented rule), return deduped officeIds, normalize blank description to `null`, reject explicit `name:null`.
- **Evidence:** `evidence/p2-api-crud.json` (`VAL_scope_all_with_officeIds`, `VAL09_patch_scope_all_officeIds`, `VAL09_patch_officeIds_without_scope`, `VAL_duplicate_officeIds`, `VAL_duplicate_officeIds_patch`, `VAL_desc_whitespace_only`, `CRUD07_patch_desc_whitespace`, `CRUD07_patch_desc_null`, `VAL_name_null_patch`).
- **Root cause:** DTO `IsOptional`/`@IsString` allows null/undefined through for PATCH (`holiday.dto.ts:59-181`); service create has no cross-field `officeIds` rejection (`holidays.service.ts:240-262`) and returns `cmd.officeIds` verbatim (`holidays.service.ts:309-312`, `700-703`).

### HQA-09 — Concurrent PATCH causes lost update (Medium)
- **Layer:** BE concurrency/data integrity.
- **Repro:** Two simultaneous PATCHes on the same holiday: A changes `name` (description unchanged), B changes `description` (name unchanged).
- **Expected:** Either both changes persist or the second request is rejected on conflict.
- **Actual:** Both return 200; final row retains A's name change but **description reverts to the initial value** (B's write overwritten / stale read used as full update).
- **Evidence:** `evidence/p2-api-crud.json` (`ADV08_concurrent_patch_setup/A/B/final`).
- **Root cause:** PATCH reads the row, then updates all mutable columns `name, description, scope, holiday_date` from the stale snapshot (`holidays.service.ts:609-650`) with no `SELECT ... FOR UPDATE`, version column or optimistic check.

### HQA-10 — `.ics` export leaves raw carriage returns in SUMMARY/DESCRIPTION (Medium)
- **Layer:** FE export/security/standards.
- **Repro:** Create holiday with CRLF name/description (accepted 201), download Export Calendar `.ics`; inspect lines.
- **Expected:** CRLF content is normalized/escaped so each content line is valid iCalendar text (or rejected at input).
- **Actual:** `escapeIcs` escapes `\\ ; , \n` only; raw `\r` remains before the escaped `\n`, producing `SUMMARY:QA HOLIDAY — ICS\r\\nLine2` and `DESCRIPTION:desc line1\r\\nline2\\; comma\\, semi\\\\`. Semicolon/comma/backslash/newline escaping itself works.
- **Evidence:** `evidence/p2-ui-ics-crlf.json`, `evidence/ui/p2/downloads/fenzit-holidays-2026-crlf.ics`; `holidaysMath.ts:308-314`.
- **Root cause:** `replace(/\n/g, "\\n")` without `\r` handling (`replace(/\r\n?/g, ...)` or normalize CR before escaping).

### HQA-11 — Inspector overlay is not modal: no Escape close, focus stays on BODY, no trap/restore (Medium)
- **Layer:** FE accessibility.
- **Repro:** On Schedule, open a row (`?inspect=…`) using mouse or `Enter`; press Escape; press Tab repeatedly.
- **Expected:** Escape closes the inspector; focus moves into the sheet on open, is trapped while open and restored on close; background controls inert.
- **Actual:** `Escape` does nothing (`afterEscape` URL still `?inspect=2026-12-20` and sheet still open). `document.activeElement` remains `BODY` after open. Tab moves through background sidebar/table controls. Element is a plain `<aside aria-label="Holiday inspector">` with no `role="dialog"`, `aria-modal`, `tabindex`, or focus management. Close button works and focus is not returned to the originating row.
- **Evidence:** `evidence/p2-ui-targeted.json` (`schedule.todayOpen`, `schedule.afterEscape`, `schedule.afterCloseButton`), `evidence/p2-ui-responsive.json` (`inspector`), `evidence/ui/p2/p2-inspector-360.png`; `HolidayInspectorSidebar.tsx:71-90`, `HolidaysSchedulePage.tsx:416-426`.

### HQA-12 — Upload dropzone keyboard focus is invisible (Medium)
- **Layer:** FE accessibility.
- **Repro:** On `/admin/company/holidays/upload`, Tab from `Download Excel Sheet` to the dropzone.
- **Expected:** Dropzone or its Browse button shows a visible focus ring.
- **Actual:** Focus lands on the hidden `input[type=file]` (`activeRect 1×1`, UA outline 1px on that 1 px box); label has no `:focus-within` style (`outline:none`, `box-shadow:none`, unchanged border). Visually there is no focus indicator.
- **Evidence:** `evidence/p2-ui-mini.json` (`dropzoneTabFromDownload`), `evidence/ui/p2/mini-dropzone-focus.png`; `AdminHolidayUploadPage.module.css:223-310`, TSX `463-511`.
- **Root cause:** Visually-hidden clipped input (`position:absolute;width:1px;height:1px;clip:rect(0 0 0 0)`) with no `.dropzone:focus-within` rule.

### HQA-13 — Missing ARIA state on pills/year chips/calendar cells; modal opens focus on Close (Medium)
- **Layer:** FE accessibility semantics.
- **Observed:**
  - Calendar year chips are `<Link data-active="true">` with **no `aria-current`**.
  - Schedule office/month filter buttons use `data-on="true"` with **no `aria-pressed`** (same in modal office chips).
  - Calendar day buttons have no accessible name beyond the day number (`1`…`31`); today/weekly-off/holiday state is not announced (`data-today`, `data-off`, `data-holiday` only; no `aria-current="date"`, no label).
  - Add/Edit modal initial focus lands on the header `Close` `×` button, not the `Holiday Name` field (despite `autoFocus` on the name input at `HolidayModal.tsx:149-152`, `showModal()` focuses the first DOM focusable).
- **Expected:** `aria-current="page"/"date"`, `aria-pressed`, state-aware cell labels; focus starts in name field.
- **Evidence:** `evidence/p1-ui-fix.json` (`a11y.calYearChips/calDayCells/schedulePills`, `modal.add.activeElement`, `modal.focusTabSeq`), `evidence/p2-ui-mini.json` (`modal_360.active`), `evidence/p3-ui-multi.json` (`modal.afterPickO2/afterAll`), screenshots.
- **Source:** `AdminHolidaysPage.tsx:165-179, 234-246`; `HolidaysSchedulePage.tsx:242-277`; `HolidayModal.tsx:72-95, 149-152, 207-225`.

### HQA-14 — Many touch targets below 44 px on coarse-pointer/mobile (Medium)
- **Layer:** FE touch accessibility.
- **Observed:** At 360/390 px (coarse), Calendar year chips 41 px high, Today 33 px, row Edit 34×31; Schedule pills 30 px, header Print/Export/Add 41/41/39, table Edit 30×30, inspector Edit 50×27 / Close 29×28 (at 390; Delete/Edit buttons 41/39), Upload Download 41, confirm dialog Cancel/Add buttons 41. Shell controls also <44 (menu/collapse etc.) but holiday-specific offenders are listed above.
- **Expected:** ≥44×44 CSS px hit areas for coarse pointers.
- **Evidence:** `evidence/p2-ui-responsive.json` (`responsive.*.smallTargets`, `confirm360.buttons`, `inspector.360/390.buttons`), `evidence/p3-modal-many-offices.json` (all offices chip 41 px, etc.), `evidence/ui/p2/p2-*.png`; CSS `HolidaysSchedulePage.module.css:236-248`, `AdminHolidaysPage.module.css:109-150`, `HolidayInspectorSidebar.module.css:41-62`, `AdminHolidayUploadPage.module.css`.

### HQA-15 — Print has no print styles; PDFs include app chrome and clip the table (Medium)
- **Layer:** FE print/UX.
- **Repro:** Populated Calendar/Schedule/Upload (and modal/inspector open) → Print → save PDF.
- **Expected:** Print-only layout (chrome/nav/buttons/filters hidden, table fits or wraps, single usable document).
- **Actual:** `Print` only calls `window.print()` (`HolidaysSchedulePage.tsx:167-169`); no `@media print` rules exist in any holiday module CSS. PDFs are **2 pages each** and include sidebar/topbar, buttons, tabs/filters, and the long schedule table is clipped horizontally (Quick Look thumbnail).
- **Evidence:** `evidence/p2-ui-responsive.json` (`prints`: 5 PDFs, 2 pages each), `evidence/p2-ui-core.json` (`print_spy`), `evidence/ui/p2/print/calendar-populated.pdf`, `schedule-populated.pdf`, `schedule-populated-thumb.png`, `schedule-inspector-open.pdf`, `calendar-modal-open.pdf`, `upload-populated.pdf`.

### HQA-16 — URL state incoherence & browser-local year fallback (Medium)
- **Layer:** FE URL parsing.
- **Observed:**
  - `/admin/company/holidays?year=2027&month=2026-06` shows **June 2026** grid while the **2027** year chip is active and totals read 2027.
  - `/admin/company/holidays/schedule?month=13` (and `?month=1`) shows the empty-state table but **no active month pill** (invalid value not normalized to `all`).
  - `validYear` falls back to `new Date().getFullYear()` (browser-local year) rather than IST `today` (`holidayLoaders.ts:27-30`); invalid/empty values accepted as 4 digits and forwarded to BE (`?year=0000` shows failed state; `?year=0001` hits HQA-05).
  - Calendar `?month=bad`/`2026-13`/`2026-6` silently falls back to December with URL unchanged; unknown schedule office falls back to All Offices (good) but URL retains unknown id.
- **Expected:** Coherent year+month state (reject/fallback mismatch), normalize invalid months, IST-consistent default year, clear URL or canonical redirect.
- **Evidence:** `evidence/p1-ui-fix.json` (`urls.cal-year-month-mismatch`, `cal-month-bad`, `cal-month-2026-13`, `cal-month-2026-6`, `cal-year-0000/0001`, `schedule-month-13`, `schedule-month-1`, `schedule-office-unknown`), `evidence/ui/p1/*.png`.
- **Source:** `holidayLoaders.ts:27-30`; `AdminHolidaysPage.tsx:93-98`; `HolidaysSchedulePage.tsx:84-90, 101-108`.

### HQA-17 — Forced-colors evidence is inconclusive (verification gap, not counted)
- **Layer:** FE accessibility CSS / QA probe validity.
- **Observation:** Source has no `@media (forced-colors: active)` rules in holiday modules. The automated probe (`forced.matchMedia:true`) recorded computed styles where the active year chip was `color rgb(0,0,159)` on `background rgb(255,255,255)` (navy LinkText, not the "black text" originally stated) and the holiday cell computed black/white, yet the captured screenshots `p2-forced-calendar.png`, `p2-forced-schedule.png`, `p2-forced-modal.png`, `p2-forced-inspector.png` still render the normal blue selected chips/pills/buttons and blue holiday tints. No inactive control was captured for comparison.
- **Disposition:** Do **not** count as a confirmed defect. Re-probe forced-colors cleanly (with inactive controls and consistent screenshot/emulated-media capture) before filing. Evidence: `evidence/p2-ui-responsive.json` (`forced`), `evidence/ui/p2/p2-forced-*.png`; see §11 Sally review.

### HQA-18 — Bulk done card's `Open the calendar` loses uploaded year context (Low)
- **Layer:** FE navigation.
- **Repro:** Open `/admin/company/holidays/upload?year=2029`, upload clean sheet, click `Open the calendar →`.
- **Expected:** Link preserves the viewed/uploaded year (or feedback explains current year).
- **Actual:** `Open the calendar →` is a bare `<Link to="/admin/company/holidays">`; rendered `href` is `/admin/company/holidays` (no year), so the uploaded/viewed year context is lost. `Upload another sheet` is an in-place reset button (no navigation) and is not part of this defect.
- **Evidence:** `evidence/p2-ui-core.json` (`upload_done_links`), `evidence/ui/p2/upload-done.png`; `AdminHolidayUploadPage.tsx:793-798`.

### HQA-19 — FE and BE bulk parsers disagree on edge sheets (Low)
- **Layer:** FE/BE bulk validation parity.
- **Observed live via API (FE code path inspected):**
  - Headerless sheet: BE keeps row 1 as data and creates a holiday (`11-headerless-row1-data` → 201 created 1); FE unconditionally treats row 1 as header (`holidaysBulkSheet.ts:154`).
  - Multi-sheet workbook where first sheet is not `Holidays`: BE prefers the sheet named `Holidays` (`12-sheet-name-fallback` → created holiday from `Holidays`), FE reads the first worksheet in workbook order.
  - Header-only sheet: BE returns 200 `created:0` (silent no-op), FE validation path would reject/flag row 0.
- **Expected:** One documented parser contract shared/ mirrored so the confirm preview matches what the server will do.
- **Evidence:** `evidence/p2-api-bulk-stage2.json` (`11-headerless-row1-data`, `12-sheet-name-fallback`, `19-header-only`), `evidence/bulk/11-headerless-row1-data.xlsx`, `12-sheet-name-fallback.xlsx`, `19-header-only.xlsx`, `evidence/p2-ui-core.json` (`upload_fe_validation_errors`, `upload_backend_422`); FE `holidaysBulkSheet.ts:154, 298-359`.

### HQA-20 — Modal loses keyboard focus to `BODY` after validation or server errors (Medium)
- **Layer:** FE accessibility/dialog focus.
- **Repro:** Open Add Holiday, submit blank/whitespace name (validation error), or submit a duplicate date (409), or attempt an all-office edit (400); inspect `document.activeElement` while the dialog remains open.
- **Expected:** Focus stays inside the open dialog (on the error or focused field), consistent with healthy opens; dialog keeps its focus trap.
- **Actual:** Dialog remains open (`dialogs: 1`) but `activeElement` is **`BODY`** in all reproduced error states (`modal_whitespace_validation`, `ui_edit_attempt_error`, `modal_duplicate_409`, `inspector_edit_attempt_error`, plus `p2-ui-alerts.editAllScope/duplicate409`). Keyboard/screen-reader users lose their position; contradicts the broad "modal focus trap" PASS. Healthy modal opens start on the Close button (HQA-13) and tab stays inside.
- **Evidence:** `evidence/p2-ui-core.json` (`modal_whitespace_validation`, `ui_edit_attempt_error`, `modal_duplicate_409`, `inspector_edit_attempt_error`), `evidence/p2-ui-alerts.json` (`editAllScope.snap.activeElement`, `duplicate409.snap.activeElement`), `evidence/ui/p2/modal-whitespace-error.png`, `modal-duplicate-409.png`, `modal-edit-400-bug.png`; `HolidayModal.tsx:231-233` error render.
- **Expected fix direction:** keep focus in the dialog on submit/error re-render (e.g. focus the error alert or name field; avoid unmount/remount focus loss).

### HQA-21 — Calendar month grid collapses holiday names to one character per line on mobile and breaks words on desktop (Medium)
- **Layer:** FE CSS/layout/readability.
- **Repro:** With populated fixtures (ordinary names such as `QA HOLIDAY — Training Day`), open Calendar at 360 px; also inspect 1280 px with long names.
- **Expected:** Holiday chips remain readable/wrapped at word boundaries; 360 px grid remains usable without vertical towers or internal clipping.
- **Actual:** At 360 px the holiday calendar region is an internal scroller (`cw 286 / sw 340`, accessible name `Holiday calendar, December 2026`); holiday names wrap **one character per line** (`T/r/a/i/n/i/n/g/...`, `QA HOLIDAY — Long Weekend Saturday`), cells grow to **395 px** tall and the long-holiday cell to **525 px** (`cellScrollH 523`); chip width 15 px. At 1280 px names break mid-word (`Found er's Day`, `Team Offsit e`, `Toda y Cele brati on`). Combined with HQA-03 this leaves mobile Calendar effectively unusable.
- **Evidence:** `evidence/p2-ui-responsive.json` (`responsive.calendar-360` `grid/scrollers/crop`), `evidence/p2-ui-mini.json` (`overflow_360mobile`), screenshots `evidence/ui/p2/p2-calendar-360.png`, `mini-calendar-overflow-360mobile.png`, `p2-forced-calendar.png`, `p2-calendar-1280.png`.
- **Root cause (source):** calendar grid chip sizing in `AdminHolidaysPage.module.css` around `.cell`/`.cellHoliday` (lines 274–360) and the narrow 7-column grid; chip text has no readable min width/wrapping strategy.

### HQA-22 — Schedule table hides most columns behind horizontal scroll with no discoverable affordance (Low)
- **Layer:** FE responsiveness/discoverability.
- **Repro:** Open populated Schedule at 1280 px (and 768 px); look at the table.
- **Expected:** All core columns (DATE/HOLIDAY/DAY/DURATION/OFFICES/EDIT) are visible at desktop, or a clear scroll affordance indicates more columns exist.
- **Actual:** `tableW 1305` inside `.tableWrap` `cw 934` at 1280 and `cw 694` at 768; only `DATE` and `HOLIDAY` are visible in `p2-schedule-1280.png`; DAY/DURATION/OFFICES/EDIT are off-screen with no visible scroll hint. `role="region"`/`aria-label="Holiday schedule table"` exists (keyboard scrollable), so this is a sighted-user discoverability issue.
- **Evidence:** `evidence/p2-ui-responsive.json` (`schedule-768.table`, `schedule-1280.table`), `evidence/ui/p2/p2-schedule-1280.png`, `p2-schedule-768.png`.

### HQA-23 — Upcoming list says “1 get the day off” for a one-employee holiday (Low)
- **Layer:** FE copy/pluralization.
- **Repro:** Under F1, future scoped holiday 2027-03-16 (`Future O2 0316`, scope Office 2, 1 employee covered) appears in `?year=2027` Calendar upcoming list.
- **Expected:** Grammatically correct singular wording (`1 gets the day off` / `1 employee gets the day off`).
- **Actual:** Upcoming row reads `Tuesday · 1 get the day off` (2027-03-17 all-office with 2 employees reads `Wednesday · 2 get the day off`, which is correct).
- **Evidence:** `evidence/p3-ui-multi.json` (`calendar.year2027.text`), screenshot `evidence/ui/p3/calendar-2027-multi.png`; `AdminHolidaysPage.tsx:392-398` renders `{employeesOff(...)} get the day off` with no singular branch.
- **Note:** Previously missed in O-09; John review caught the live `1 get the day off` string. Now scored Low FAIL copy/pluralization.

---

## 3. SPEC/design deviations for PM/UX triage (not counted as runtime FAIL)

| ID | Deviation / fact | Expected per SPEC/design | Evidence |
|---|---|---|---|
| D-01 | Schedule table omits per-row employees/headcount (`employeesOff`) column/impact tag | SPEC CAP-4 / design mapping includes per-row headcount/impact | `evidence/p2-ui-core.json` table shows DATE/HOLIDAY/DAY/DURATION/OFFICES/EDIT only; `HolidaysSchedulePage.tsx` table 301-350; API overview does return `employeesOff` (verified) |
| D-02 | Holiday add/edit modal has no warning when existing approved leave overlaps the date (Story 15.6 gap) | Story 15.6 asks for overlap awareness | No leave lookup/notice in `HolidayModal.tsx`; modal snapshots for 2026-12-20 (approved leave overlap) show no warning in `evidence/p2-ui-core.json` / `p3-ui-multi.json` |
| D-03 | Upcoming list rows offer only `Edit`; no Remove action | Design mapping previously listed remove affordance | `evidence/p2-ui-core.json` (`after_ui_create`), `AdminHolidaysPage.tsx:382-415` |

---

## 4. Owner / PM decision list (facts recorded; no auto-FAIL)

1. **`.ics` scope & folding (O-01):** Export Calendar downloads the whole year regardless of office/month filters (month-filtered view still exported 8–9 events) and does not RFC-fold >75-octet lines. Decide contract (`all year` is deliberate?) and whether folding is required. `evidence/p2-ui-core.json` (`ics_dec_filter`), `evidence/p2-ui-ics-crlf.json`.
2. **Archived-office policy & template coupling (O-02):** Accepting an archived office on API create produced employeesOff 0 and a blank template cell that flips the holiday to all offices on re-upload (defect HQA-07). Decide whether archived offices should be rejected on create/PATCH and whether template should preserve such rows.
3. **Holiday mutation audit trail (O-03):** `audit_log` stayed 1247 total / **0** holiday actions through all create/update/delete/bulk operations (baseline P0 vs final `p4-final-db.json`). Decide if holiday mutations must be audited.
4. **POST/PATCH scope asymmetry (O-04):** POST accepts `scope:"all"` + `officeIds` (201, drops ids) while PATCH rejects `officeIds:[]` for all-scope (which breaks UI edit, HQA-01). Decide canonical contract; fixing HQA-01 requires either FE omitting `officeIds` when all or BE accepting `[]` for all.
5. **Blank description / PATCH null semantics (O-05):** Whitespace-only description stored as `""` vs `null`; explicit `PATCH {"name":null}` silently keeps old name. Decide API policy.
6. **NUL/control-character policy (O-06):** Validation policy for NUL/control/CR/LF in name/description (500 is still a defect; HQA-06). Decide trim/reject/strip rules.
7. **Bulk parser divergence & silent bulk semantics (O-07):** FE/BE edge-sheet disagreements (HQA-19); bulk future create is silent while later DELETE emits removed notifications; bulk has no idempotency. Decide whether to align parsers and whether bulk should notify/idempotency.
8. **Single-office modal hides office picker (O-08):** With one active office, Add/Edit modal omits the `Which Offices Does This Apply To?` fieldset entirely (0 office inputs). Decide whether single-office flow should show picker or remain hidden. `evidence/p1-ui-fix.json` (`modal.add.hasPickerLegend:false`, `officeInputs:0`), `evidence/ui/p1/modal-add-single-office.png`.
9. **Copy polish (O-09):** On the holiday date itself banner shows `IN 0 DAYS` instead of `Today`; inspector lowercases office labels (`Day off for testoffice`, `Day off for qa holiday — office 2`). The singular upcoming copy `Tuesday · 1 get the day off` **was** observed under F1 and is now scored as Low defect HQA-23 (while `2 get the day off` is correct). Decide remaining copy standards. `evidence/p2-ui-alerts.json`, `evidence/p2-ui-targeted.json`, `evidence/p3-ui-multi.json`.
10. **Long-weekend / leave-calendar approximations (O-10):** Client long-weekend scan uses weekly-off defaults and ignores monthly overrides; leave preview/day-status scopes holiday applicability (verified live differences under F1: TT off 2027-03-16 O2, Employee working; both off 2027-03-17 all). Confirm accepted scope.
11. **Dedupe doc drift (O-11):** Dedupe key observed with trailing `:<holidayDate>` (`<tenant>:<event_type>:<user_id>:<holiday_id>:<YYYY-MM-DD>`); any notification registry/doc that omits date suffix should be corrected.
12. **RLS hygiene (O-12):** `holidays` still has legacy anon/authenticated grants, but RLS enabled with 0 policies; live probes returned `[]` and `holiday_offices` 401 `permission denied`. No exposure; decide whether to revoke legacy grants for hygiene.
13. **Inspector emoji / visual language (O-13):** Inspector and calendar use `●` markers/emoji-style indicators (`● Official Holiday`, `● Holiday`) where oracle ambiguity 13 asks whether emoji are allowed. Decide branding/visual-language policy (`evidence/p2-ui-targeted.json`, screenshots).
14. **Remaining design-mapping gaps (O-14):** Schedule month badges / stats labels, inspector `Edit Date` vs `Edit Holiday Details` split and clickable "next upcoming" affordance, modal classification/legend gaps, and "Employees off" wording in calendar upcoming list vs schedule. Decide whether these are accepted redesign simplifications or follow-up design work (`evidence/analysts/oracle-spec.md` ambiguity 4; `evidence/p2-ui-core.json`, `evidence/p3-ui-multi.json`).
15. **Bulk zip-guard wiring / heavy cap residual risk (O-15):** Zip-inflation/decompression-bomb guard was source-only and heavy 500/501-row bulk upload paths were only partly exercised (controlled 501-row 422 + >10MB 413 live). Decide whether a dedicated safe staging test of zip-inflation and 500/501 boundary is required (`PLAN.md`, `evidence/p2-api-bulk-stage2.json`, §8).
16. **Overview upper year-range policy (O-16):** `?year=9999` is accepted (200) and the UI renders `9998 / 9999 / 10000` year chips; only `<1` is guarded and `0001` 500s (HQA-05). Decide supported year range/upper bound (`evidence/p1-api-auth.json`, `evidence/p1-ui-fix.json`).
17. **Print classification (O-17):** HQA-15 (no `@media print`, chrome/buttons included, table clipped) is scored Medium FAIL under "print unusable output"; PLAN also listed no-print-CSS as a SPEC/design deviation. PM/UX should confirm whether print styling is a required fix or an accepted design gap (evidence `evidence/ui/p2/print/**`).

**Deliberate cuts (observations only, never FAIL):** email notice transport/checkbox, legacy holiday PL/pgSQL RPCs (confirmed absent in DB), reminder tenant-wide suppression, mobile app holiday UI, half-day holidays/types, employee-facing holiday pages, client weekly-off-aware long weekend ignoring overrides, scoped leave-calendar approximation (see O-10), no idempotency (duplicate POST 409 / DELETE retry 404).

---

## 5. Verified PASS highlights

| Area | Result | Evidence |
|---|---|---|
| Auth/role/tenant API matrix | 51 cases: no/bad token 401; owner/admin/viewer GET 200; TestTech/Employee/QA EMP Active 403; platform admin header rules 403/200/404; viewer/employee writes & template 403; bad id 400; unknown/foreign holiday 404; overview/impact query validation 422/400; empty/bulk content-type 400 | `evidence/p1-api-auth.json` |
| RLS read-only probes | anon + publishable `holidays` GET `[]`; `holiday_offices` 401 | `evidence/p1-rls-probe.json` |
| Empty UI / routes / errors | Three tabs load empty at 1256 no overflow/console errors; owner/admin vs viewer/employee/platform role redirects; failed-state cards + Try Again for API 500; modal Add single-office; keyboard focus visible on calendar year chips/cells/rows (custom 2 px ring) and on Schedule/Upload/inspector controls (browser-default 1 px focus outline — no custom holiday focus style); healthy modal tab order stays inside dialog, Esc closes, focus returns to `+ Add Holiday` | `evidence/p1-ui-empty.json`, `evidence/p1-ui-fix.json`, `evidence/p2-ui-mini.json`, `evidence/p2-ui-responsive.json`, `evidence/ui/p1/**` |
| API CRUD/validation | 82 cases; 15 temp rows created, cleanup list 15 entries = 13×204 + 2×404 retries on rows already deleted earlier during delete-scope tests; final list `[]`; create all/scoped, trim, 80/280 bounds, 422 invalid dates/names/desc/scope/office ids, 409 duplicate rollback, PATCH partial/date move/desc clear/scope, DELETE 204 + retry 404, foreign office 400 rollback, concurrent POST one 201/one 409, overview/impact/seams shapes & permissions | `evidence/p2-api-crud.json` |
| Bulk API | 19 cases; template download; mixed clean create; unchanged skip; in-place update; 422 row abort/collected errors/office errors/duplicates/cap 501/malformed; 400 empty/wrong content-type; 413 >10MB; serial/ISO/day-first dates | `evidence/p2-api-bulk-stage1.json`, `p2-api-bulk-stage2.json`, `p2-bulk-cleanup.json`, `evidence/bulk/**` |
| UI core flows | Calendar populated/explainer/month nav/cell click/Add/Edit modal/whitespace validation/create refresh/duplicate 409 message; Schedule rows/filters/inspector/edit from inspector; Upload template download/busy/bad extension/FE errors/confirm/done/mixed/backend 422 | `evidence/p2-ui-core.json`, `p2-ui-alerts.json`, `p2-ui-fixtures.json`, `evidence/ui/p2/**` |
| Multi-office (F1/F2) | Overview/impact scoped counts & flags; office filter 2026/2027 row counts; modal scoped create/edit; template Reference 2 offices; day-status & leave-preview scoped differences; 20-office modal scroll reachable at 320/360/1280×600 (dialog fits width, internal vertical scroll; Save/Cancel reachable by scroll) | `evidence/p3a-multi-office.json`, `p3-ui-multi.json`, `p3-ui-filters.json`, `p3-modal-many-offices.json`, `evidence/ui/p3/**` |
| Notifications | 18 future API steps matrix: 23 rows during tests + 11 cleanup removals = 34; recipient scoping, dedupe-key date suffix, payload shape `{holidayName,holidayDate}`, job null/entity attendance/entity_id holiday, future-only, applicability-only added, date move removed+added, future→past removed, past→future added, name/desc silent, duplicate POST 409 silent, settings enabled; no real push (device_tokens 0). **Caveat:** row-level details are summary-only; raw deleted `RETURNING` output was not archived (see §8 item 14). Final counts (158 total / 4 baseline / 0 other) are independently verified in `p4-final-db.json` | `evidence/p3b-notifications.json`, `p3b-extra.json`, `p4-notifications.md` |
| Responsive/visual | Schedule and Upload tabs no page overflow at 360/390/768/1280; confirm dialog fits 360 with internal table scroll; Calendar **modal** fits 320/360 (measured in `p2-ui-mini.json modal_320/modal_360`; `p2-ui-responsive.modals.viewport360` is not usable because the page behind was already blown out to 889 by HQA-03); inspector closes via ×; Print button invokes `window.print()`; reduced-motion loaded animations 0/transitions 0s; Upload confirm opens with focus on Cancel (defensible safe default, recorded) | `evidence/p2-ui-responsive.json`, `p2-ui-mini.json`, `p3-modal-many-offices.json`, `p2-ui-core.json` |
| Cleanup & baseline | Final DB counts equal P0; API list/overview/impact equal P0; template sheets/data/reference equal P0; all 3 pages load empty at 1256 with no console/page errors/overflow; child repos clean | `evidence/p4-final.json`, `p4-final-db.json`, `p4-template-compare.json`, `p4-cleanup-holidays.json`, `evidence/ui/p4-final-*.png` |

**Lighthouse caveat:** Empty-state Lighthouse scores (1.0/1.0/1.0 all tabs) are recorded in `evidence/baseline.md` from the built-in browser. Populated-state Lighthouse runs were reported during execution as 1.0/1.0/1.0 with no failures, but raw Lighthouse JSON was not saved into `evidence/`, so that populated claim is **not independently re-verifiable from artifacts**.

---

## 6. Database / API integrity and final state

- **No DDL/schema/migration changes; no trigger or constraint bypass.** Direct SQL writes were limited to authorized temporary fixtures (F1 split, F2 archived office, 18 extra offices for modal probe) and exact-entity notification cleanup; all were reverted.
- **Fixture SQL log:** `evidence/execution-log.md` (P3/P4). F1 office id `e13270b8-54b6-4604-9a47-0c782ca9e808`; F2 archived `af9e34e2-4f95-46ec-8945-c93c071bb373`; 18 `QA HOLIDAY — Extra Office 01..18`; teardown restored TestTech assignment and deleted offices/rules/assignments atomically with row-count guards.
- **Final baseline comparison (P0 → final):**

| Object | P0 baseline | Final | Match |
|---|---:|---:|---|
| `attendance_offices` | 1 | 1 | Yes (only TestOffice, archived_at null) |
| `attendance_office_rules` | 1 | 1 | Yes |
| `attendance_enrolments` | 2 | 2 | Yes |
| `attendance_office_assignments` | 2 | 2 | Yes (valid `[2026-10-21,)` both) |
| `holidays` / `holiday_offices` | 0 / 0 | 0 / 0 | Yes |
| `notifications` total | 158 | 158 | Yes |
| Holiday-event notifications | 4 | 4 | Yes — exact 4 baseline IDs/entity `f1ee92b3…`, 0 QA/other |
| `leave_requests` / `leave_request_days` | 21 / 28 | 21 / 28 | Yes |
| Approved leave days | 2 (12-19, 12-20) | 2 (same IDs) | Yes |
| `audit_log` (holiday actions) | 1247 (0) | 1247 (0) | Yes (gap noted O-03) |
| `device_tokens` / `invite_sms_audit` | 0 / 150 | 0 / 150 | Yes |
| QA offices / holidays / notification payloads | 0 / 0 / 0 | 0 / 0 / 0 | Yes |

- **Documented expected delta:** TestTech's original TestOffice assignment id `427dd250-c4ce-4e2f-b8f4-e3d4620cc49b` retains valid `[2026-10-21,)` and `created_at 2026-10-20T19:19:29.47065+00:00`, but `updated_at` is now `2026-12-20T07:56:16.782824+00:00` from the F1 split/restore transaction. All other assignment rows unchanged.
- **Final API:** list `[]`; overview 2026/2027 and impact 2026-10-20/12-19/12-20/12-25 deep-equal P0; bulk template 10,469 bytes; workbook sheets/data/Reference equal P0 (binary SHA changes only due to xlsx zip timestamps: P0 `1bbf4119…`, final `5eedb1c2…` / re-download `04c81142…`; workbook content compare `sheetsEqual:true`, `dataEqual:true`, `referenceEqual:true`).
- **Final UI:** all three pages load empty at 1256, `scrollWidth=1256`, zero console/page errors or failed requests; screenshots `evidence/ui/p4-final-{calendar,schedule,upload}.png`.
- **Fixture inventory:** P2 API 15 rows created and deleted; P2 bulk 10 rows created/deleted (final cleanup verified 4 remaining UI rows later removed); P2/P3 UI holidays removed live; P4 deleted 18 remaining (18×204); notification cleanup 34 rows by exact 10 entity IDs; temp office fixtures 1+1+18 created/deleted; all call counts and IDs in `evidence/execution-log.md`, `evidence/p4-notifications.md`, `evidence/p4-cleanup-holidays.json`, `evidence/p4-final-db.json`.

---

## 7. Coverage ledger (executed status by plan family)

> **Granularity caveat:** this ledger is **family-level**, aggregating the case IDs listed in `PLAN.md §5.1–5.3`. Individual case IDs were not separately keyed to PASS/FAIL artifacts, so the PLAN exit criterion "every case ID marked" is only partially satisfied; treat family results as coverage summaries, not per-ID certification. Some broad XCUT areas (request waterfall/perf, 403 mid-view) rely on partial artifacts and should likewise be read at family confidence.

Result legend: **PASS** = family executed with expected behavior except linked findings; **FAIL** = linked defect IDs; **OBS** = observation/owner decision; **NOT EXEC** = listed in §8.

| Plan family | Live execution summary | Result |
|---|---|---|
| **ROUTE-01..24** | Tabs/nav, role gates (owner/admin/viewer/employee/platform/bogus), query preservation (year/month/inspect/office), empty/failure/retry states, single-office modal, year edges 0000/0001/9999, unknown params, upload year param; URL mismatches/schedule invalid month | PASS with **HQA-05, HQA-16, HQA-18, O-08** |
| **CAL-01..18** | Header/office line, month grid, cell states/click/keyboard, upcoming banner/list singular/plural copy, past list, totals, long weekends/explainer, loading skeleton partial, empty state, responsive 360/390/768/1280+320 reflow, long text overflow, mobile grid readability, print | PASS with **HQA-03, HQA-13, HQA-14, HQA-15, HQA-21, HQA-23, D-03, O-09**; skeleton probe NOT EXEC (null capture); HQA-17 forced-colors unverified |
| **MODAL-01..13** | Open modes (header/cell/edit/inspector), validation whitespace/required, office chips multi-office + 20-office scroll at 320/360/1280×600, create all/scoped, edit scoped, edit all (fails), duplicate 409, server 422, busy/Esc/backdrop/double-submit, cancel/focus return/healthy tab trap, error-state focus loss, initial focus Close, responsive 320/360, confirm 360, print open modal | PASS with **HQA-01, HQA-13, HQA-14, HQA-15, HQA-20, D-02**; browser Back dirty-discard not separately executed (NOT EXEC); 200% zoom NOT EXEC |
| **LIST-01..19** | Stats, month grouping, rows, office/month filters (deep-link/invalid/back), filter semantics/a11y, row open/Enter/Edit, table ARIA/scroll discoverability, Print, ICS (CRLF, filters, scope), coverage card, empty/no-match, long content, inspector edit/delete, touch/focus | PASS with **HQA-01, HQA-02, HQA-10, HQA-11, HQA-13, HQA-14, HQA-15, HQA-22, D-01, O-01** |
| **INSP-01..13** | Open/loading/`?inspect`, holiday content/status, leave bar math/ARIA/plural, closed-office chips/WFH source-only, plain working day, next upcoming, edit flow, delete confirm/busy/error/retry, overlay key/focus gaps, impact failure fallback, responsive/long text, a11y/print | PASS with **HQA-02, HQA-04, HQA-11, HQA-13, HQA-14, HQA-15, O-08, O-09** |
| **UP-01..21** | Template download/busy/filename/MIME/auth/revoke, bad extension, FE validation table, confirm dialog/mixed/new/unchanged/past warning, confirm cancel/Esc, backend 422 error table, done card/mixed, done links, drag/drop code, 10MB guard 413, clean create/update/skip, parser edge API cases, responsive/touch/print | PASS with **HQA-12, HQA-14, HQA-15, HQA-18, HQA-19, O-07**; drag-race/keyboard native picker permutations NOT EXEC |
| **XCUT-01..15** | Copy/terminology, plural/date, loading/offline/retry, keyboard/focus audit, ARIA/live semantics, reduced motion, forced colors (unverified), 320 reflow + text-spacing injection, screenshots 360/390/768/1280, coarse targets, print all tabs/dialogs, XSS/injection (React/ICS CRLF), waterfall/perf, 403 mid-view | PASS with **HQA-03, HQA-04, HQA-11–HQA-16, HQA-19–HQA-23, O-09**; literal 200% browser zoom NOT EXEC; HQA-17 unverified; native file-picker keyboard permutations NOT EXEC; per-ID evidence not separately keyed (see §7 caveat) |
| **AUTH-01..18** | token/bad token/expired-style 401, owner/admin/viewer/employee/QA EMP Active/platform header matrix, viewer read vs manage, cross-tenant 404/400 rollback, malformed id ordering, mass assignment, SQLi probes, subscription 402 source-only | PASS live except subscription 402 source/unit only (NOT EXEC) |
| **CRUD-01..14** | Baseline, minimal/today create, scoped joins, trim/null/desc clear, list order/tenant, PATCH omitted/partial/full/date move, collision 409 rollback, delete 204/cascade/retry, duplicate POST 409 | PASS with **HQA-01, HQA-07, HQA-08, HQA-09** |
| **VAL-01..14** | Dates/leap, name required/empty/whitespace/80/81, desc 280/281/blank, NUL, scope enum/cross-field, empty/201/duplicate ids, POST vs PATCH asymmetry, unknown fields, query validation 0000/0001/9999, error envelope | PASS with **HQA-05, HQA-06, HQA-08** |
| **OVR/IMP/SEAM** | Baseline/populated overview/impact, employeesOff anchored date (0 pre-enrolment), offices/unassigned, weekly-off overlap, multi-office F1/F2, zero-staff, leave/day-status seams scoped differences, leave rows untouched, audit gap | PASS with **HQA-07, O-03, O-10**; unassigned/WFH fixture blocked by coverage guard; payroll locked-month NOT EXEC |
| **BULK-01..18** | Template headers/Reference/prefill/stamp/exclude archived, clean mixed create, unchanged skip, in-place update case-only name, counts, one bad row abort, shape errors, header heuristic/positional columns, date formats/serial bounds, duplicates, office parsing, 500 cap, 501 error, malformed, content-type/body 413, richText/formula handled, sheet fallback, future bulk create/delete asymmetry | PASS with **HQA-07, HQA-19, O-07**; zip-inflation/heavy 501 cap source-only NOT EXEC |
| **NOTIF-01..10** | Future-only fan-out, recipients/dedupe key date suffix, office fail-closed, dedupe, future PATCH matrix (applicability/date move/future→past/past→future/name-desc), DELETE removed, bulk silent, push payload/copy, registry doc drift | PASS with **O-07, O-11**; settings-disabled gate source-only NOT EXEC |
| **DB-01..07** | Schema/constraints/indexes/triggers, RLS/grants probes, per-op rows/rollback, legacy RPC absent, audit gap, no persisted day-status writes, composite FK, no partial writes | PASS with **O-03, O-12**; archived-assignment employee counts NOT EXEC |
| **ADV-01..15** | NUL 500, POST scope asymmetry, duplicate officeIds echo, archived office acceptance/count drift/template flip, overview 0001, bulk zip guard source-only, concurrent PATCH lost update, concurrent POST 201/409, retry semantics, foreign office rollback, audit absence, dedupe drift, guard ordering, test gaps | PASS/FINDINGS **HQA-05–HQA-09, HQA-19, O-03, O-07, O-11**; zip guard NOT EXEC live |

### Requirement acceptance families (oracle-spec)
- **H-ACC, H-CAL, H-MOD, H-LST, H-INS, H-BLK, H-BE, H-INT:** live coverage as mapped above; passing behavior corroborated by raw evidence; all deviations recorded in §2–§4. Existing automated tests at baseline: **127 FE pass** across 18 holiday files, **111 BE pass** across 6 suites (from `evidence/baseline.md`, not re-run in this pass since no source changes).

---

## 8. Not executed live (with reasons / residual risk)

1. **Subscription 402 write gate:** source/unit only; no safe authorized way to alter tenant subscription, so not live.
2. **Attendance-settings-disabled notification gate:** source/unit only; `attendance_settings` was intentionally not mutated.
3. **Zip-inflation / decompression-bomb and heavy 501-row cap upload:** source/unit only for zip guard; the 501-row validation cap was tested live via controlled xlsx producing 422. Live oversized (>10MB) body returned 413. Residual risk in zip inflation path remains untested live.
4. **Unassigned-enrolled (WFH) chip/fixture:** blocked by DB coverage guard (cannot assign an enrolled employee with no office without disabling triggers, which is prohibited). WFH rendering remains source/unit-only; F1/F2 covered assigned-office multi-office and archived-office paths.
5. **Archived-assignment employee counts:** not executed (no archived assignment fixture; F2 archived office had no rule/assignment by design to respect coverage guard).
6. **Payroll locked-month mutations/reports:** not executed to avoid mutating payroll/approved-month state; holiday read effects outside scope of this pass.
7. **Native file-picker keyboard permutations / drag-race multi-file permutations:** file input focus tested (HQA-12); native OS picker cannot be automated in this harness. Drag/drop handlers inspected in source; `drop` racing with `reading` state not separately exercised live.
8. **Loading skeleton visual capture:** delayed overview probe after 300 ms returned no skeleton element under reduced-motion (source CSS gates shimmer under no-preference); loaded reduced-motion state verified (animations 0, transitions 0s). Skeleton animation in normal motion captured only by source inspection.
9. **Dirty-edit browser Back discard prompt in modal:** not separately replicated; modal cancel/Esc/focus return/409/422/busy paths covered.
10. **Populated Lighthouse raw JSON:** reported 1/1/1 at run time, no artifact saved (see §5 caveat); baseline scores only in `baseline.md`.
11. **Literal 200% browser zoom:** not separately executed; 320 px responsive reflow plus text-spacing injection were exercised instead. The XCUT "200%/320 reflow" ledger entry is therefore 320 px reflow only.
12. **Clean forced-colors re-probe:** original probe evidence is contradictory (computed navy/white vs normal-palette screenshots) and lacked inactive controls; HQA-17 is not counted as a confirmed defect and should be re-captured before filing.
13. **Native file-picker cancel/selection permutations:** only focus visibility and programmatic file upload/change were exercised; native OS dialog interaction remains untested.
14. **Notification row-level raw evidence gap:** the 34-row matrix (23 P3 + 11 P4 removals), recipient scoping, dedupe keys, payloads, `job_id`/`entity_type`/`pushed_at`, and deleted-row `RETURNING` fields were recorded in execution notes/`p4-notifications.md` but **not archived as raw SQL result rows**. Only the 4 baseline rows and final counts (158 total / 4 baseline / 0 other) are independently re-verifiable. Notification fan-out correctness therefore remains lower-confidence until re-confirmed.
15. **Direct-SQL fixture raw log gap:** F1/F2/18-extra-office setup/teardown are summarized with IDs and guards in `execution-log.md` and verified by final state `p4-final-db.json`, but raw SQL text/RETURNING/before-after row dumps were not saved per PLAN §5.4.2/§5.4.4. The final DB baseline reconciliation (offices/rules/enrolments/assignments/notifications/leave/audit) is independently verified.
16. **Per-case-ID evidence mapping gap:** see §7 caveat; family-level ledger does not tie each §5.1–5.3 case ID to a specific artifact.

---

## 9. Risk assessment & recommended owner priorities

1. **Fix HQA-01 and HQA-02 first (High):** these block two primary admin workflows (edit all-office holiday, delete from inspector) and can leave the Schedule page unusable/looping. HQA-01 is a small contract mismatch (FE should omit `officeIds` when scope is all, or BE should accept empty `officeIds` for all). HQA-02 requires stabilizing the `onClose` effect dependency/navigation.
2. **Fix HQA-03 (High)** to make Calendar usable with realistic long holiday names on desktop and mobile; add wrapping/overflow constraints (`.pastList/.pastRow`, grid min-width).
3. **Responsive a11y wave (HQA-11–HQA-15, HQA-20–HQA-22):** inspector modal/focus/Escape, dialog error-state focus retention, dropzone focus, ARIA states, touch targets, print stylesheet, mobile calendar grid readability, schedule table column discoverability. These affect admin accessibility compliance and print workflows.
4. **API hardening (HQA-05–HQA-10):** year guard, control-char validation, archived office rejection/template consistency, POST/PATCH contract symmetry/dedupe/normalization, PATCH locking, ICS CR escaping.
5. **Re-verify HQA-17 (forced colors) with a clean probe** before deciding if CSS changes are needed.
6. **Owner decisions (§4)** then follow-up fixes in separate pass; no code was changed in this QA pass.

---

## 10. Evidence index (top-level)

- **Plan & analyst packets:** `PLAN.md`, `evidence/analysts/{oracle-spec,be-db,fe-ui,review-fold}.md`
- **Baseline/final:** `evidence/baseline.md`, `evidence/p0-db-snapshot.md`, `evidence/p0-api.json`, `evidence/p4-final.json`, `evidence/p4-final-db.json`, `evidence/p4-template-compare.json`, `evidence/p4-cleanup-holidays.json`, `evidence/p4-notifications.md`
- **API evidence:** `evidence/p1-api-auth.json`, `p1-rls-probe.json`, `p2-api-crud.json`, `p2-api-bulk-stage1.json`, `p2-api-bulk-stage2.json`, `p2-bulk-cleanup.json`, `p3a-multi-office.json`, `p3b-notifications.json`, `p3b-extra.json`
- **UI evidence:** `evidence/p1-ui-empty.json`, `p1-ui-fix.json`, `p2-ui-core.json`, `p2-ui-targeted.json`, `p2-ui-alerts.json`, `p2-ui-responsive.json`, `p2-ui-mini.json`, `p2-ui-fixtures.json`, `p2-ui-ics-crlf.json`, `p3-ui-multi.json`, `p3-ui-filters.json`, `p3-modal-many-offices.json`
- **UI captures:** `evidence/ui/p1/**`, `evidence/ui/p2/**` (screenshots, print PDFs, downloads), `evidence/ui/p3/**`, `evidence/ui/p4-final-*.png`, `evidence/bulk/**`
- **Execution log:** `evidence/execution-log.md` (P0–P5)

---

## 11. Independent evidence-only reviews (John PM / Sally UX)

### 11.1 Sally (BMAD UX Designer) — evidence review
**Verdict:** Accept with corrections. All High/Medium UX defects (HQA-01–04, HQA-11–16) were reproduced from raw JSON/screenshots/source. No files changed.

**Corrections folded into this report:**
1. **HQA-17 (forced colors) downgraded to unverified/not counted:** original probe computed styles (`color rgb(0,0,159)` navy LinkText on white, not black text) contradict the saved screenshots which render the normal blue palette; no inactive control comparison was captured. See §2 HQA-17, §8 item 12.
2. **HQA-20 added (Medium):** dialog focus drops to `BODY` after validation or server errors while dialog remains open (`modal_whitespace_validation`, `ui_edit_attempt_error`, `modal_duplicate_409`, `inspector_edit_attempt_error`, `alerts.editAllScope/duplicate409`).
3. **HQA-21 added (Medium):** mobile calendar grid wraps holiday names one character per line (cells 395–525 px high; internal scroller `cw 286/sw 340`), and desktop breaks words mid-word.
4. **HQA-22 added (Low):** Schedule table hides DAY/DURATION/OFFICES/EDIT behind horizontal scroll with no visible affordance at 768/1280 (`tableW 1305` vs `wrapCW 694/934`).
5. **§5 wording corrected:** focus rings are custom 2 px only on Calendar chips/cells/rows; Schedule/Upload/inspector controls have only browser-default `1 px auto` outlines. Modal 320/360 fit must be cited to `p2-ui-mini.json` `modal_320/modal_360` because `p2-ui-responsive.modals.viewport360` was polluted by the HQA-03 page blowout (viewport 889). Numeric "200%/320 reflow" reclassified as 320 px reflow + text-spacing; literal 200% zoom listed NOT EXEC in §8.
6. **Recorded observation:** Upload confirm dialog opens with focus on `Cancel` (safe default, but unrecorded before).
7. **Accepted note:** HQA-03 culprit is the past-list row min-content width; expanded grid/page ancestors are a consequence, and wording was tightened.

**UX triage priority from Sally:** (1) HQA-01/HQA-02 High workflow blockers; (2) responsive/layout pass covering HQA-03 + HQA-21 mobile calendar grid + HQA-04 inspector containment; (3) accessibility wave led by HQA-11 inspector modal, HQA-20 dialog error focus, HQA-12 dropzone focus, HQA-13 ARIA/initial focus, HQA-14 targets; (4) HQA-15 print then clean HQA-17 re-probe; (5) Low/URL/copy HQA-16, HQA-18, HQA-22, O-09.

### 11.2 John (BMAD Product Manager) — evidence review
**Verdict:** Accept with corrections. All originally reported HQA-01..HQA-19 findings had real raw evidence and the core cleanup/final-state numbers reconciled (P0 = final counts, `p4-final.json` equal except disclosed template SHA, 18×204 cleanup, child repos clean `31d62fe`/`c8fea8d`). No defect claim was contradicted by evidence. John reviewed the pre-Sally report; both sets of corrections are now folded.

**Corrections folded into this report:**
1. **Missed Low copy defect added — HQA-23:** `p3-ui-multi.json` `calendar.year2027` shows `Tuesday · 1 get the day off` for the 1-employee scoped 2027-03-16 holiday. Corrected O-09's earlier "not separately observed" statement and added `AdminHolidaysPage.tsx:392-398` source reference.
2. **Evidence confidence gaps documented (§5, §8 items 14–16):** notification row-level raw `RETURNING` output absent (matrix summary-only; final counts verified); direct-SQL fixture/cleanup raw SQL/RETURNING dumps not saved (summary + final-state verification only); coverage ledger family-level rather than per-case-ID. `p4-notifications.md` and `execution-log.md` are marked as execution summaries, not raw dumps.
3. **HQA-07 wording corrected:** template `Reference` omission is source-supported (`archived_at is null` filters) not present in the `template_with_archived_scope` evidence (`reference` field absent); the blank Offices cell + re-upload flip are directly evidenced.
4. **HQA-18 wording corrected:** only `Open the calendar →` loses year context; `Upload another sheet` is an in-place reset button, not a navigation link.
5. **Cleanup wording corrected:** CRUD cleanup has 15 entries = 13×204 + 2×404 retries on rows already deleted during earlier delete-scope tests; final list `[]`.
6. **Print classification flagged for PM call:** HQA-15 is scored Medium FAIL per "print unusable output", with owner/UX to confirm scope (O-17).
7. **Owner decision list completed (O-13–O-17):** inspector emoji/visual language; remaining design-mapping gaps (month badges/stats labels, Edit Date vs Edit Holiday Details split, clickable next upcoming, modal classification/legend); bulk zip-guard wiring/heavy cap residual risk; overview upper-year range policy (`9999` accepted, UI renders `10000`); print classification.
8. **Triage priority from John:** (1) HQA-01, HQA-02, HQA-03; (2) Medium API/data HQA-05–10, HQA-16; (3) accessibility wave HQA-11–14 + clean HQA-17 probe + HQA-15 scope decision; (4) Low HQA-18, HQA-19, HQA-23; (5) escalate all O-01–O-17 decisions; (6) archive raw notification/SQL fixture dumps (or keep lower-confidence labels) before sign-off.

---

## 12. Remediation pass (2026-12-20, owner-directed)

Owner asked: take best decision based on data, fix and write tests, then BMAD + Ponytail code review.

- **Plan / decisions:** `artifacts/implementation-artifacts/plan-admin-holidays-qa-remediation-2026-12-20.md` (adversarial plan review READY-WITH-PATCHES folded before edits; BMAD thorough review + Ponytail review completed and findings patched; 1 deferred browser/print live gate).
- **Code changes:**
  - `fenzit-be`: DTO NUL/blank-description/null-field validation, scope/officeIds contract consistency + dedupe, active-office validation with `FOR SHARE`, legacy archived-office preservation in bulk, `FOR UPDATE OF h` row lock, year 0001 zero-padded window, zero-row bulk 422 (`src/attendance/dto/holiday.dto.ts`, `src/attendance/holidays.service.ts`, `src/common/utils/trim.transformer.ts`, + tests).
  - `fenzit-web`: all-office edit compatibility, inspector native `<dialog>` + one-shot delete close + in-flight lock, modal initial/error focus, ARIA states/cell labels/pressed/current, URL canonical redirects + IST year fallback, ICS CR normalization, bulk reader named-sheet/headerless/All-Offices parity, done-link year, singular/TODAY copy, touch/responsive/print/forced-colors CSS, 320/360/768/1280/print contract tests (`src/features/admin/*`, `src/pages/*`, `src/styles/global.css`, + tests).
- **Verification (local, pre-deploy):**
  - FE full `bun run test`: **4,866 pass, 0 fail across 435 files**; typecheck, lint, format:check, check:styles, check:web-type, check:design-system, build all pass.
  - BE full `jest --runInBand` with `NODE_OPTIONS=--experimental-vm-modules --max-old-space-size=8192`: **554 suites, 7,447 tests pass**; holiday suites 136 pass; typecheck, format check, scoped lint, build pass. (Default 4 GB heap on Node 25 OOMs on the full suite; use the raised heap or CI workers.)
  - Code reviews: BMAD Edge-Case Hunter (5 findings) + Verification Gap (6 findings, 5 test-gap patches + 1 live-gate defer) + Ponytail review (5 findings) → 14 patches applied, 1 deferred, 0 rejected, 0 decision-needed; triage in plan.
  - **Localhost live verification:** local `fenzit-be` (`:3000`, mock SMS) + `fenzit-web` Vite (`:5173`) against the live Supabase project; **82/82 checks pass** (`evidence/p5-localhost-verify.json`; screenshots/PDFs/ICS/template under `evidence/ui/p5-localhost/`). Covered:
    - API: year 0001/0000, all-scope + empty officeIds accepted, non-empty with all rejected, dedupe, null/NUL 422, blank description null, bulk template + header-only 422.
    - UI: all canonical URL redirects, aria-current/aria-pressed/cell labels, singular copy, 1280/768/360/320 no page overflow with long unbroken name, forced-colors Highlight borders/outline, print PDFs with shell/tabs hidden, ICS CRLF normalization, upload template/header-only error, native modal inspector + Esc + focus return, modal initial/error focus, delete in-flight close lock, cleanup to 0 holidays.
  - Live verification found and fixed one residual accessibility defect: inspector close/Esc focus dropped to BODY because the route skeleton removed the row before native dialog restoration; fixed by restoring focus via row ref callback when the row remounts, regression test added, re-verified in live localhost and FE full suite.
- **Post-deploy remaining:** production live smoke plus real concurrent PATCH/delete lock and archived-office template round trip against deployed BE. No DB schema/DDL/RPC changes were made in remediation.

---

## 13. Post-deploy verification (2026-12-20, after owner-approved commit/push)

- **Deploys:** `fenzit-web` Cloudflare deploy run `50613207617` success; `fenzit-be` Render deploy run `50612998261` success. **BE Coverage run `50612998218` failed** at the coverage ratchet (`lines 99.67% vs 99.68%`, statements/functions fell; branches +0.03); artifact inspection points at the new uncovered comparator callback at `fenzit-be/src/attendance/holidays.service.ts:556` (mixed/different office-set bulk branch). No runtime failure.
- **Production smoke evidence:** `evidence/p7-prod-verify.json` + `evidence/ui/p7-prod/` — **80 functional checks passed** (raw JSON labels one check failed only because its console filter looked for `409 (Conflict)` while production Chrome logs the intentional duplicate-date 409 as `409 ()`). Covered API validation contracts, archived-office rejection, legacy name-only PATCH, template archived-scope preservation + explicit All Offices broadening, 5/5 concurrent partial PATCH lock serialization, concurrent PATCH vs DELETE no-500, canonical redirects, ARIA, singular copy, 1280/768/360/320 layout, forced-colors border/outline + screenshot, print PDFs, ICS CRLF, upload template/header-only alert, native inspector/Esc/focus return, modal initial/error focus, delete in-flight lock, UI delete cleanup.
- **Direct-SQL fixtures/cleanup:** temporary archived office + legacy archived-scope holiday created/logged in `evidence/execution-log.md` P7 and fully removed; final tenant baseline: holidays 0, holiday_offices 0, archived offices 0, offices 1, assignments 2, rules 1, holiday notifications 4, QA notifications 0.
- **P8 coarse-pointer touch probe** (`evidence/p8-prod-touch.json`): calendar, modal, inspector, delete-confirm and upload visible controls pass ≥44×44 at 360; **residual P7-R1** — Schedule month filter pills `All` 41×44 and `Jul` 43×44 at 360 coarse (`.pill` had min-height but no min-width). Upload hidden 1×1 file input is inside the large dropzone and is not a hit-target failure.
- **P7-R1 fixed** in `fenzit-web` commit `15cddfd` (`.pill` `min-width: var(--touch-min)` + CSS contract guard); **P7-R2 fixed** in `fenzit-be` commit `9fe3a75` (bulk test for different same-length active office set + service guard test for offices scope with empty officeIds). Post-fix CI: BE Coverage run `50647061948` **success**; web Deploy run `50647230887` **success**. Post-deploy re-probe **7/7 checks pass** (`evidence/p9-prod-touch.json`, screenshots `evidence/ui/p9-prod-touch/`): all Schedule pills and calendar/modal/inspector/delete-confirm/upload controls ≥44×44 at 360 coarse; whitespace validation still focuses alert; cleanup returned tenant holidays to 0.
