# Admin Console — Salary / Payroll Section: Live QA & Remediation Report

**Date:** 2026-12-20 (IST)
**Environment:** Live `https://console.fenzit.com` (`/admin/company/payroll` — Components, Structure, Revisions, Deductions, Runs, Extra Payments, History; `/admin/company/payroll/override`; employment resource route) and live API `https://api.fenzit.com/api/v1`
**Database:** Supabase `pnlvreaijzslfymlnoti`, tenant `TestOwnerWorks` (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`)
**Identities:** Test Admin (`company_admin`, non-owner), TestOwner (owner), QA EMP Viewer (viewer), Test Employee (employee), no-session — dev OTP channel only; tokens not written to artifacts.
**Plan / log / evidence:** `PLAN.md`, `FIX_PLAN.md`, `evidence/execution-log.md`, `evidence/*.json`, `evidence/ui/**`.
**Fixed commits:** `fenzit-web` `f71e643` + `ac56210`; `fenzit-be` `03553fe` (rebased on coverage baseline commits; remote `cfde914` pulled).

---

## 1. Executive summary

**Verdict: Salary / Payroll QA and remediation complete for this pass, with deferred items recorded.** Read-only API probes (169 cases), live fixture mutations (71 API calls), UI read-only checks (32/32), populated-state checks, responsive/a11y probes (320–1280 px, forced-colors, reduced-motion, print, axe-core), local browser verification of fixes (15/15), and production verification (9/9) all passed after the fixes below. Axe-core found 0 violations on all tabs and sections; zero console errors in production verification.

- **Fixed and deployed:** 9 defect families across FE/BE (PF/ESI effective dating, employment post-save editing, History labels/months, deduction head formatting/validation, structure editor stored-formula + cancel guard, Runs lock tooltip overflow, off-cycle stale acknowledgment, component deactivation distinct-employee count + Basic-active invariant, structure lookup error handling).
- **Cleanup:** all QA fixtures removed; domain tables match P0 baseline. `audit_log` has +50 append-only QA rows (109 → 159; DB trigger forbids delete); TestTech membership fields restored null with `updated_at` advanced to cleanup time; `salary_components.updated_at` restored to baseline.
- **CI/deploy:** BE Coverage + render deploy succeeded; FE lint, build, Cloudflare deploy, and coverage ratchet succeeded for `ac56210`. FE's GitHub Pages coverage-report publish job failed only after a rerun produced duplicate `github-pages` artifacts in the same run — not a code/test/deploy failure.
- **Residual/open:** architectural/concurrency and broader browser-clock items are deferred and itemised in §5; no blocker for this section's shipped fixes.

---

## 2. Scope and live QA coverage

| Surface | Coverage | Evidence |
|---|---|---|
| Shell/tabs/routes | 7 tabs, `statutory` alias, invalid tab fallback, `?month`/`?employee` deep links, role redirects (viewer/employee/none), owner read-only past month | `p2-ui-readonly.json` 32/32 |
| API auth/roles/validation/refusals | 169 read-only/refusal probes: auth 401, viewer/employee 403, invalid dates/months/amounts, locked month, export contracts, no 5xx | `p1-api-probes.json` |
| Live writes (`QA PAYROLL —`) | Components create/rename/deactivate/clear-basic; deduction heads create/update/stop/resume/delete; divisor save/restore; structure revisions/preview; employment statutory fields; PF/ESI future config + exclusions; overrides set/update/clear/reset-all; extras add/edit/duplicate/recovery/repeat/cancel | `p3-api-mutations.json` (71 calls), `p6-api-cleanup.json`, screenshots `ui/p4-populated/` |
| Populated UI | Components list, 3 revisions, own deduction heads, override review/reset-all toast, extras edit/add validation, History actions | `p4-ui-populated.json`, `p4-ui-targeted.json` |
| Responsive/a11y | 320/360/390/768/1280 all tabs; overflow; axe-core 0 violations all tabs + own deductions; forced-colors + reduced-motion + print 1280; coarse touch target scan | `p5-responsive-a11y.json`, screenshots `ui/p5-responsive/` |
| Local fix verification | Pre-deploy against live API proxy: PF month-start, HeadForm validation/copy, History, structure Cancel guard, Runs overflow/tooltip | `p8-local-fix-verification.json` 15/15 |
| Production verification | Post-deploy: PF Not deducting, History reset label/formatted month, Cancel guard, HeadForm validation, Runs 360 overflow/tooltip, Basic deactivate 422, off-cycle stale-ack refusal; post-fix production axe-core 0 violations all 7 tabs | `p9-production-probe.json` 9/9, `p9b-production-axe.json`, `ui/p9-production/`, execution log |

Blocked by calendar (documented): successful December run/approval/lock happy paths cannot execute on 2026-12-20 (December not ended; November locked). Refusals, read-only views, and source/unit tests cover those paths.

---

## 3. Fixed defect families (all committed/deployed)

| ID | Severity | Layer | Defect | Fix |
|---|---|---|---|---|
| P-FIX-01 | High | FE | PF/ESI “Deducting / in force” resolved from browser today/calendar month; baseline PF row `2026-12-16` showed Deducting while December run (month start `2026-12-01`) deducts no PF. PF/ESI saves used today/policy date rather than salary-month start. | Pass loader `salaryMonth` into statutory sections; resolve rows against `${month}-01`; PF/ESI switch saves dated `${month}-01`; legacy mid-month rows display resolved first salary month; switches disabled when salary-month status fails to load (`salaryMonthKnown`). |
| P-FIX-02 | High | FE | Employment form after a successful save kept inputs editable but removed Save; later edits were silently lost on Close/Esc; in-flight edits were overwritten by response. | Local saved baseline refreshed from response; `done` requires clean draft; dirty/guards/submit compare against baseline; in-flight edits preserved; post-save clearance warnings/guards work. |
| P-FIX-03 | Medium | FE | History lacked an action label/details for `payroll.run_override_cleared` and printed machine `YYYY-MM` months. | Added “Government deduction amount reset” + field/month sentence; month helper formats via `fmtMonthHead`. |
| P-FIX-04 | Medium | FE | Own deduction heads showed raw ISO dates/actions; mid-month dates read as starting on that day; percent/flat validation was missing/misleading. | Resolved applied month-start dates in table/actions/dialogs; month-start copy in lede/hints/success; client validation (`0 < percent ≤ 100`, max 2dp; flat > 0, max 2dp) only after blur/submit with field errors; tests for boundaries. |
| P-FIX-05 | Medium | FE | Stored deeper formula line showed a caption promising an Amount field but rendered no controls; invalid non-empty amount silently saved old formula; structure Cancel discarded dirty draft with no confirmation. | Stored-formula lines render note + normal controls (blank keeps formula; entered amount/re radios replace; invalid typed amount blocks Save); panel-owned `UnsavedDialog` on dirty Cancel with Keep editing/Discard; layout CSS fixed. |
| P-FIX-06 | Medium | FE/CSS | Past-month Runs lock tooltip widened the viewport at 320–768 (docSW 486–824). | Tooltip right-aligned to info control on desktop with caret; below 900px anchored under title row with max 100% and caret hidden; verified no overflow 320/360/390/768/1280 and tooltip fits 360. |
| P-FIX-07 | High | BE | Off-cycle PATCH trusted pre-transaction acknowledgment; a label-only edit could manufacture consent for a concurrently flipped negative row. | Locked fresh select reads `acknowledged`; new/changed negative requires explicit acknowledgment; unchanged recovery keeps stored consent only; early pre-read check is UX only. Live verified 422 with SQL fixture, cleaned. |
| P-FIX-08 | Medium | BE | Component deactivation counted structure revisions as employees (live “QA EMP Active and 2 more”); inactive component could become Basic / Basic could be deactivated leaving invalid invariant. | Paginated distinct-member read for referencing employees (exact count, 1001-row test); 422 Basic-must-stay-active invariant enforced for both directions before structure probe. |
| P-FIX-09 | Low/Medium | BE | Salary structure save ignored existing-revision lookup error and could upsert/audit after a failed read. | Destructure/log/500 on lookup error; no upsert/audit; test added. |

**Verification details:** FE targeted payroll/employment tests 615 pass + new HeadForm/employment tests; FE full coverage suite 4888 pass and 99.77% coverage ratchet (baseline maintained); BE typecheck + 109 targeted payroll tests pass; CSS modules + web-type checks pass; local browser 15/15 and production 9/9 pass, 0 console errors.

---

## 4. QA evidence highlights

- **Read-only UI:**
  - Statutory alias maps to Deductions; invalid tab falls back to Components.
  - Past locked November: read-only banner/back link, locked chip + receipt dialog, earlier runs expand, owner sees read-only with no approval action.
  - Revisions deep link opens Structure at chosen revision; stale employee id shows nobody chosen; extras locked/future/unknown filter states gentle.
  - Dialogs: focus/initial focus/close/Escape returned; override review + Reset all toast “All changes removed for December 2026.”; extras add/edit validation; component empty-name/error/focus.
  - Structure preview updates with BE-priced gross; unsaved guard on navigation; Keep editing preserves draft; Discard navigates.
- **Live mutation/API:** role matrix 401/403; validation 422/409 plain copy; duplicate paper/component; extras repeat cancel deletes staged rows; overrides set/update/clear; audit rows append-only; no 5xx.
- **DB cleanup:** post-cleanup counts components 1, structures 2, heads 0, pf_config 1, esi_config 0, exclusions 0, offcycle 0, overrides 0, recovery 0, runs 4, payslips 2, locks 1, notifications 158; audit 159. See `evidence/p7-baseline-delta.md`.
- **Responsive/a11y:** after fix, all tabs no horizontal overflow at 320/360/390/768/1280; axe-core 0 violations; forced-colors/reduced-motion/print 1280 clean. Residual coarse-pointer controls under 44 px: breadcrumb 24px height, month previous/next 42px, `InfoTip` 24×24 (5 samples).

---

## 5. Remaining findings / deferred items (not fixed this pass)

Recorded for the next payroll story/ledger; none break the fixes shipped above.

**Backend architectural/concurrency/DDL (out of scope — no DDL/trigger bypass allowed):**
- Override save/clear lock check outside transaction/advisory lock → lock/override race; `payroll_run_overrides` lacks FKs; lock gate order/message for next month before month end.
- ESI MC export reads current membership ESI number/exclusion instead of run-time snapshot → post-run exclusion/number changes can alter already-deducted export; needs snapshot/contract decision.
- PostgREST row-cap pagination across engine population/structures/off-cycle/prior payslips/overrides/recoveries, admin payslip list, off-cycle month list; salary export pages, ESI export no count check.
- Engine recovery summary `outstandingAfter` math for partially absorbed own-month rows; engine failure catch stores raw error text and unconditionally marks run failed; first salary month claimed before run insert; payslip PDF dedupe hidden-request edge; re-targeted line approval demotion uses `created_at` only.
- Basic designation legacy path: clearing basic is allowed by contract; engine silently computes zero basic/PF if no active basic — now Basic cannot be made inactive/active-invalid, but broader engine guard/run failure is still to own.

**Frontend/broader UX (deferred/ledger):**
- Browser-clock vs BE `runnableMonth` outside statutory (Structure revision current default, `EsiRulesForm` default next-month, deduction defaults); statutory PF/ESI cards fixed, loader `monthKnown` gates writes.
- PF rules dialog uncovered state prints month-start date in “Starts from”; copy polish accepted because note states nobody pays next salary payment.
- Exclusion dialogs dismissible mid-save hiding refusal; extras focus/toast feedback; extras roster-failure filter copy; override reset orphans; rerun stale previous error; profile payslip breakup failure fallback; timestamp timezone mix (browser local vs IST); override toast field switch; structure “Starts from” copy for mid-month dates in some labels/success.
- Coarse-pointer targets under 44 px (breadcrumb/month nav/InfoTip); single-pass polish.

---

## 6. Cleanup and baseline delta

All SQL mutations are logged in `evidence/execution-log.md` and summarised in `evidence/p7-baseline-delta.md`. Locked November 2026 was untouched throughout. `audit_log` remains at 159 rows (50 append-only QA rows itemised by action). TestTech membership fields are baseline null; its `updated_at` remains at cleanup time (baseline timestamp not captured, not guessed).

---

## 7. Modern Web Guidance (disclosure)

Searched/retrieved `modern-web-guidance` (2026_11_16-268fb9ea) for `tooltip overflow viewport`, `form validation error messages`, `unsaved changes prompt`, `native dialog modal`; retrieved `tooltip`, `position-aware-tooltips`, `forms`, `validate-input-after-interaction`, `dialog`.

- **`forms`**: kept semantic labelled inputs and linked errors to fields; TextInput wiring already uses `aria-invalid`/`aria-describedby`, matching “DO use `aria-describedby` to link inputs with help text or error messages.”
- **`validate-input-after-interaction`**: amount errors appear only after blur or submit, not on every keystroke, following “Displaying validation errors the moment a user focuses on a field and starts typing is premature and distracting.”
- **`dialog`**: reused the native `<dialog>` `UnsavedDialog` for structure Cancel confirmation with safe `Keep editing` autoFocus and `cancel` prevention, following “Use `<dialog>` opened as a modal … or from script with `showModal()`” and “DO put `autofocus` on the safe action (such as Cancel or Keep) in a destructive confirmation.”
- **`tooltip` / `position-aware-tooltips`**: checked; did not adopt the Popover/Interest Invoker or CSS Anchor Positioning path because Baseline-wide support/polyfill is not present in this repo and the existing CSS tooltip is simpler; instead fixed viewport overflow with responsive positioning and a hidden caret below 900px.

---

## 8. Independent reviews

### John (PM) — evidence-only review
**Verdict: Recommended for sign-off, with three conditions; no acceptance blockers found.**

John confirmed coverage of all seven tabs, related routes, APIs/DB seams, roles and cross-cutting checks; read-only probes (169 API cases, 32/32 UI), 71 live `QA PAYROLL —` mutations, responsive/a11y (5 viewports, axe 0, forced-colors/reduced-motion/print clean), 9 planned fixes + 12 review patches, local 15/15 and production 9/9 verification, frontend suite 4888 pass/coverage ratchet, and both deploys. Confidence high for everything exercised; limits noted: no live run/approve/lock happy path (December not ended, November untouched) and single test tenant.

Top remaining risks: December PF baseline row is dated 2026-12-16 so corrected UI shows “Not deducting” for December — owner should confirm whether December PF should deduct; 50 append-only QA audit rows remain visible in History and need owner acceptance; first real run/approve/lock smoke check should be scheduled for 1 January 2027; broader browser-clock vs salary-month defaults deferred. Deferred backend architectural items and UX polish are listed for a dated follow-up story.

**Conditions on sign-off:** (1) owner accepts the 50 residual audit rows and membership timestamp delta; (2) owner confirms December PF treatment given the 2026-12-16 config effective date; (3) schedule a first-run smoke check for January 2027 and assign the deferred concurrency/architecture items before then.

### Sally (UX) — evidence-only review
**Verdict: Conditional UX sign-off — no blocking UX defects for this fix cycle.**

Sally verified clear locked/read-only month behaviour (Locked chip, receipt, back link, disabled Add with reason), good empty/error/guard states, destructive confirmations and toast announcements, copy/date fixes (PF/ESI salary-month resolution, History reset label/December 2026, HeadForm resolved date and inline validation), role denial clarity, and responsive/a11y baseline (320–1280 no overflow, fixed Runs tooltip, axe 0 all tabs, forced-colors/reduced-motion/print clean, no console errors). She noted the post-fix axe gap, which was then closed on production (`p9b-production-axe.json`: 0 violations all 7 tabs).

Remaining UX concerns (none blocking): five coarse-pointer controls under 44px (breadcrumb 54×24, month prev/next 42px, two info icons 24×24); PF rules “not covered” state still prints “Starts from 1 Dec 2026” next to “Not deducting” (mitigated by explanatory line; highest-value deferred copy fix); `EsiRulesForm` default date and broader structure/deduction date defaults still use browser calendar; deferred polish (exclusion dialog mid-save dismiss, extras focus/toast/roster copy, override reset orphans/toast field switch, rerun stale error, profile breakup fallback, timestamp timezone mix); minor visual notes (360px tab strip partial labels, tooltip overlap, dense expanded History).

**UX follow-ups:** (1) fix PF rules “not covered” copy and decide EsiRulesForm/structures browser-clock vs salary-month policy; (2) raise coarse-pointer targets to ≥44px; (3) run a production check at 320/390/768 and formatted own-deduction table dates when convenient (local covers these); (4) carry deferred polish into the normal backlog.
