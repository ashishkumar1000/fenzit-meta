# Oracle/spec analyst packet — Holidays (read-only handoff)

Analyst session `ses_d6dd4d725ffeZErQbQw6Xx8zDy`. Citation roots: `BE/` = `workspace/core/backend/fenzit-be/`, `FE/` = `workspace/core/frontend/fenzit-web/`, `SPEC/` = `_bmad-output/specs/spec-holidays-console-redesign-2026-11-26/`, `PLAN.md` planning artifact.

## Requirements / acceptance criteria (H-*)

- **H-ACC-01..06 Access/shell/actions:** three sibling routes Calendar/Full List/Bulk Upload, tabs `aria-current`, lazy pages/loaders/actions. Web gates all 3 with `requireConsoleRole(["owner"])`; `company_admin` or owner passes, platform_admin/employee/viewer redirected `/admin?denied=`; 401/403 clears session → `/login`. Shell crumbs `Workspace › Settings › Holidays & Time-off`; greeting; office subtitle 0/1/N; failed state `HolidaysUnavailable` keeps crumb/tabs + retry; failed impact closes inspector; unknown `?year` falls back local year; `?year=0000` passes FE→BE 400 failed page. Actions intents create/update/remove; payload shapes (create desc omitted if blank, update desc null if blank; scope offices if picks else all). 409 copy; missing name/date; missing id; unknown intent refused pre-auth. BE read vs manage role split (viewer read only; employee none).
- **H-CAL-01..08 Calendar:** year pills `year-1/year/year+1` (link drops month), Current tag only IST current year; month title/grid Sun-first, `data-today/data-off/data-holiday`, any date click opens add/edit modal, arrows roll year boundary and write `?year&month`, malformed month fallback current IST month, valid month in other year not guarded, focus reveal scroll; upcoming banner first date ≥ today, `IN n DAYS` (0 today); upcoming list heading/count/See Full List keeps `?year`, first 4 rows only, office tag/`Offices no longer listed`, Edit; past list `<today` reverse chrono; totals card counts all year + office summary + days off; long-weekends card/client math weekly-off-default-aware (≥3 consecutive off days, must include holiday in viewed year, all-scope adds no constraint, monthly overrides ignored) + explainer dialog; Add seed IST today if viewed=current year else Jan 1.
- **H-MOD-01..04 Modal:** native dialog, title Add/Edit, close aria, busy locks Close/Cancel/Esc/backdrop, error alert stays open; fields name* max80, desc max280, date* required + weekday readout + `Full Day Off` helper, no email checkbox/no half-day/no classification card; office chips only >1 office, All Offices clears picks, picked hidden inputs, zero picks->all, single office hides picker; edit prefill; archived/unknown office edge hidden input retained; **no leave-overlap warning/impact call in modal** (Story 15.6 conflict).
- **H-LST-01..07 Schedule:** Print `window.print()`, Export `.ics`, Add seed; stats year-wide unfiltered total holidays/days off, offices + tracked employees, long-break count only if weekly off; client office/month filter pills (`?office/?month`), unknown office falls back all, unknown month not validated (no pill + empty table), filters don't affect stats/coverage/ICS; focusable labelled table, month groups, row click/Enter/Space sets `?inspect`, Edit stopPropagation; no per-row headcount/impact tag/month badge/footer count (design gaps); Branch Office Coverage bars/percent/WFH staff; `.ics` all viewed-year holidays (unfiltered) with UID/DTSTAMP/DTSTART/DTEND next day/SUMMARY/DESCRIPTION/escaping, filename `fenzit-holidays-{year}.ics`; loading skeleton same-pathname search changes (no shouldRevalidate, refetches every param).
- **H-INS-01..07 Inspector:** `?inspect=YYYY-MM-DD` loader calls impact; non-auth failure silently sets inspect null; bad shape never calls; impossible shaped date→BE 422→closed; auth redirects; back/forward; plain-day view reachable via manual URL; aside aria-label; eyebrow Official Holiday/Plain Working Day; Edit+close; holiday card name/tag/desc/paid holiday officeLine/long date; leave bar count `approvedLeaveCount out of trackedCount`, bar aria, width clamped; plain day `offDuty`; closed-office chips `name (staffCount staff)`; WFH chip only scope all + unassigned>0; scoped holiday unassigned stays open; next upcoming strictly greater date in viewed year, non-interactive; delete inline confirm Cancel/Yes with busy/error, success closes+clears inspect; footer Close plain.
- **H-BLK-01..05 Bulk Upload:** page title/safe preview/3 steps/download busy/caption `Includes {n} holidays` (all years existing) plural bug; download filename `fenzit-holidays-{IST today}.xlsx`, auth/error/retry; BE template filename `fenzit-holidays-template.xlsx`, headers Date/Holiday Name/Description (optional)/Offices (optional), F1 `Generated on tenantToday`, prefill all existing rows across years, Reference active offices sorted, validation; FE pre-validation (extension/size 10MiB/parse/blank skip/date formats/serials year range/limits/duplicates/500 cap/office names case-insensitive/all/all offices/separators-only) errors table + no backend; confirm classification new/changed/same (`was:`), warnings stale stamp/changed>10/past-new/duplicate name>1 in same year (max 3), nothing-to-change disabled, native dialog/Esc; upload raw xlsx once; 422 rows replace popup, 413 copy, 5xx/network copy, 401 inline+toast; done card counts/lists/updates/skipped/silent note/Open calendar/Upload another; classification revalidation.
- **H-BE-01..07 Contracts:** scope/unique/atomic, validation limits + `year>=1` guard but `year=0001` window risk, notifications TS outbox event/payload/dedupe key with date suffix/future-only/settings gate/enrolled∧assigned covering date∧active office/office scope fail-closed/update+delete branch matrix, day-status/leave scoped applicability, overview anchors (year holidays asc/employeesOff date; offices/unassigned today; weekly defaults window), impact anchors (affected approved leave, holiday, counts, perOffice closed queried date), list asc.
- **H-INT-01..03 Integration:** leave calendar loader consumes holidays+weekly defaults but client off-day math only treats all-scope holidays as off (approximation) and holidays fail loader; live recompute on read; mobile compatibility additive.

## API contract notes
- Error envelope `{statusCode,error_code,message,…}`; guards order JWT→Permissions→SubscriptionExpiry→ValidationPipe(422)→controller.
- BE template/bulk requires `attendance.manage` (viewer 403).
- Bulk parse: named `Holidays` else first sheet; row1 skipped only if A1 case-insensitive `date`; dates ISO/day-first/serial 1950–2099; 500 rows; all-or-nothing; silent even future; existing date skip if name case-insensitive+desc exact+office set same else update in place; name case-only keeps stored casing.
- FE/BE parser divergence noted: FE always skips row1 and uses first worksheet; BE header heuristic and named Holidays preferred.
- PATCH supported all fields incl date; `scope:'all'`+`officeIds` ignored on POST but 400 on PATCH; unknown office 400; malformed id 400; missing/foreign 404; duplicate date 409.

## Deliberate cuts / non-goals
- No email checkbox/transport; no legacy holiday RPCs (4 dropped in migrations; verify live absent) despite PLAN wording.
- Reminder tenant-wide suppression when any holiday exists remains known accepted caveat.
- Mobile UI unchanged; responses backward-compatible.
- Long-weekend math client-side weekly-off default-aware; monthly overrides ignored.
- Half-day/types and member-console holiday pages out of scope.
- Edit date allowed (date-immutability reversed).
- Bulk silent (no notifications) including future.
- Leave calendar scoped-holiday approximation.
- No idempotency interceptor (retry POST 409/DELETE 404).
- Mock-only design data replaced/dropped.

## Existing test map/gaps
- BE specs cover controller delegation/headers/route metadata, service happy+errors+notifications, bulk template/parse/limits/office cells, DTO validation, pure scope, day-context/grid/leave/monthly/me scoped reads, xlsx parser/limits.
- FE specs cover pages/components/loaders/math/bulk/guards/API writes/leave integration/CSS guards; all happy-dom not real browser.
- 20 gaps live QA must probe: live RPC/RLS drift; `year=0001` 500 risk + local-vs-IST year; POST all+officeIds asymmetry; anchors; approvedLeave>tracked clamp; archived-office modal/template edge; FE/BE parser divergence; bulk silent/case/desc; dedupe key suffix vs registry doc; notification matrix; day-status/leave scoped edges; inspector next/plain/URL; schedule month invalid/filters/ICS; calendar URL edges; modal PATCH boundaries/impossible date; bulk UX thresholds; ICS live download/escaping; print CSS; roles/session behavior (platform admin web denied); empty/zero-staff; copy/design gaps.

## Ambiguities / conflicts for owner/PM
1. Legacy RPCs PLAN vs dropped migrations (verify live DB).
2. Reminder tenant-wide suppression accepted cut.
3. PLAN vs shipped UI behavior (shouldRevalidate, upcoming Edit/Remove, Upload tab, weekly-off-aware rule).
4. Design-mapping vs implementation gaps (schedule count/impact/headcount/month badges/stats labels; inspector Edit Date/urgent-duty/clickable next; modal classification card; calendar legend).
5. Story 15.6 overlap warning absent (deliberate drop or gap).
6. Dedupe key includes date in code/live vs registry doc omits date.
7. Create scope all+officeIds silently ignored vs update 400.
8. API doc drift (overview Response omits weeklyOffDefaults/employeesOff; comment says foreign office 422 but code 400).
9. Year edge/timezone year 0001 window 0-12-20; FE local-year fallback.
10. Bulk FE/BE parser parity (header/worksheet/archived-office template vs existing ids).
11. Leave calendar scoped-holiday approximation accepted or finding.
12. Bulk silently edits past/future holidays accepted?
13. Inspector 🏠 emoji vs no-emoji design rule.
14. Single-office modal owner call hides picker / can't edit scoped-holiday office? edge.
15. `?inspect` date outside `?year` allowed?
16. Live DB state unknown until read-only verification.
