# FE/UI analyst packet — Holidays (read-only handoff)

Source root: `workspace/core/frontend/fenzit-web/`. Analyst session `ses_d6dd4d692ffeMWPeZoAWV67hnZ`. No files/live data changed by analyst.

## Surfaces read
AdminHolidaysPage.tsx/CSS, HolidaysSchedulePage.tsx/CSS, AdminHolidayUploadPage.tsx/CSS, HolidayModal.tsx/CSS, HolidayInspectorSidebar.tsx/CSS, HolidaysUnavailable, LongWeekendExplainer, LoadFailed, Tabs, RegionSkeleton, Skeleton/Spinner/LoadingOverlay/ToastHost/OfflineBanner/UnsavedDialog, holidayLoaders.ts, holidaysMath.ts, holidaysBulkSheet.ts, holidayTabs.ts, leaveDateMath.ts, format.ts, companyApi.ts, routes.tsx, AdminPage.tsx, pageMeta.ts, adminLoader.ts, existing holiday tests + CSS/AX guard tests.

## Case families (see PLAN.md §5.1 for steps/expectations; source refs in each row)

### Routes/URL (ROUTE-01..24)
Auth/role gates; nav active + tab links/aria-current; query loss across tabs; static title; lazy skeleton; `?year` valid/invalid; `?month` valid/invalid; year-month mismatch (`?year=2027&month=2026-06`); month nav/Today/back; year chips; schedule `?office` & `?month` deep links/unknown fallback; query preservation with `?inspect`; impact failure; modal state/Back; failed-state `HolidaysUnavailable` + retry; empty tenant; unknown params; upload `?year`; IST-year vs local-year default boundary; 401/403.

### Calendar (CAL-01..18)
Header/crumbs/greeting/office line; Sun-first grid structure incl leap/28/30/31; cell states (today ring, weekly off, holiday precedence); cell click/Enter/Space; cell a11y state semantics; focus reveal/scroll-padding; long chip wrap; upcoming banner (first upcoming, today/tomorrow, +N, “IN 1 DAYS” bug); upcoming list (>4, Edit, See Full List href keeps year, plural); past list/order; totals/plural/office summary; long-weekend calc + explainer dialog; loading skeleton delay; empty tenant; IST date/timezone; responsive 360/390/768/1280 + 200% + coarse; print (no print CSS).

### Modal (MODAL-01..13)
Open modes (header/date cell/edit/inspector); validation (required, max 80/280, weekday, cleared date); office chips >1 office / All Offices / unselect-all / counts / long names; archived-office hidden prefill risk; POST/PATCH payload scope+officeIds+description null; 409/500/403/404/offline error alert retained fields; busy/lock/Esc/backdrop/one request; success revalidation/no toast + off-screen edited row gap; Cancel/Esc/backdrop dirty discard (UnsavedDialog unused); native dialog focus trap/return/ARIA; responsive many-office + 200% no max-height risk; touch/contrast/forced-colors; browser Back loses edits.

### Full List (LIST-01..19)
Header/crumbs/actions/Add seed; stats tiles incl weekly-off conditional; month-group table structure; row content/scoped/all/unknown office/descriptions; **per-row employeesOff missing though source comment mentions real headcounts**; office filter; month filter invalid no fallback; filter pills no aria-pressed/current; row click/Enter/Space vs Edit stopPropagation; table ARIA (`tr` focusable, labelled); table overflow contained scroll; Print only `window.print()` + `@media print` absent; Export `.ics` (all-year ignores filters, filename `fenzit-holidays-YYYY.ics`, VCALENDAR/VEVENT/DTSTART/DTEND next day/UID/escaping incl `\r`); coverage card bars/percent/WFH row/ellipsis; loading skeleton; empty/no-match copy; long names/office chip nowrap; touch/focus targets; Edit moving row out of filter/month.

### Inspector sidebar (INSP-01..13)
Open/loading/`?inspect` URL; holiday facts/status/tags/description; leave bar math/aria/clamp/plural (0/0, 1/1 “1 team member”); closed-office chips + WFH chip rules; plain working day deep-link (lowercase weekday grammar, Close only); next upcoming (static, not clickable); Edit flow preserves `?inspect`; delete inline confirm / busy / error / success closes + removes inspect; overlay gaps: no role=dialog/modal, no focus trap/initial focus/Esc/restore, background tabbable; impact 500 silently closes sidebar while keeping `?inspect`; responsive long text/narrow footer; touch/focus/forced-colors; print overlay.

### Bulk Upload (UP-01..21)
Header/tabs/format steps/plural bug (“Includes 1 holidays”); template download busy/filename `.xlsx`/blob URL revoke/failure retry; re-download after done clears done card risk; file picker label+clipped input focus/a11y; extension `.xlsx` case + 10MB exact boundary; drag/drop race/disabled during read; parser clean (ISO/day-first/Excel serials/blank/all/case-insensitive offices); parser errors (invalid/rolled dates, missing name, >80/280, duplicate date, unknown office, malformed, header-only, >500 cap); reading state/status announcement; confirm classification create/update/skip + was + offices/weekday; warnings (old stamp/today/10-vs-11/1-2 past new/duplicate cap 3); native confirm dialog focus/trap/Esc/Cancel/backdrop/upload lock; confirm table clipping at 360/200% no x-scroll; POST raw xlsx + 422 rows/413/500/offline/401 handling; done card counts/renamed/skipped/silent/Open calendar link loses year/Upload another; revalidation second sheet; refresh/back/tab state loss; download during done/error state reset; touch/focus; AX/print.

### Cross-cutting (XCUT-01..15)
Copy/terminology; plural/date consistency (“1 holidays”, “1 get the day off”, “IN 1 DAYS”, “1 out of 1 employees”, mixed date order); loading/offline/retry; keyboard/focus; ARIA/live regions; reduced motion; forced-colors (no rules in holiday modules); 320/200%/400% reflow; 360/390/768/1280 screenshots; coarse 44px targets; long-text/text-spacing; print PDFs (no `@media print` anywhere); injection/XSS/ICS escaping; request/perf/calls count; session expiry/403.

## Existing automated coverage
- FE holiday tests: 127 pass across 18 files (components/pages/loaders/math/bulk/guards).
- Gaps: all page tests use happy-dom/memory router; no Playwright specs; no real layout/print/forced-colors/touch/native dialog/focus trap/download; upload lazy route, year extremes (`0000`/`9999`), month mismatch, IST/year boundary, schedule invalid month untested; no visual/CSS guards for Schedule/Upload/Inspector focus/44px/forced-colors/print/ARIA states.

## High-value live probes (source-derived suspicions, verify live)
1. Print unstyled (all pages/dialogs).
2. Inspector non-modal overlay keyboard/focus/Esc/trap.
3. Modal dirty discard + tall dialog with 20 offices/200%.
4. Confirm popup table clipping at 360/200%.
5. Upload dropzone focus/keyboard + reading drag race.
6. URL coherence: year/month mismatch, invalid schedule month, tab query loss, dead `?inspect` after impact failure.
7. Pill/year/calendar state ARIA + forced-colors.
8. Schedule/Upload/Inspector/Unavailable <44px targets + missing custom focus rings.
9. Schedule table missing per-row headcount (`employeesOff` in overview payload unused in row).
10. Re-download from done/error resets state; done link drops uploaded year; “1 holidays” plural.
11. Archived-office edit retains hidden office ID.
12. IST vs browser-local default year near New Year.
13. `.ics` export honors no active office/month filter (contract question).

## Playwright probe notes
Use local Chrome (`playwright@1.66.0`), real native dialogs/focus, `hasTouch/isMobile` for coarse targets, emulate `forcedColors`, `reducedMotion`, `page.pdf()` for print, `waitForEvent('download')` for `.ics`/`.xlsx`, `ariaSnapshot()`/AX, route delays for skeleton thresholds. Evidence: screenshots, bounding-box JSON, computed styles, HAR/request counts, PDFs, downloaded files.
