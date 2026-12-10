---
status: ESI-0/1/2a/2b/3 shipped 2026-12-09 (fenzit-be 69f4e94, fenzit-web 60fd7a2); ESI-4 committed in fenzit-app a661ed7; ESI-5 + ESI-6 BE shipped (971666b, 845694e)
baseline_commit: TBD  # record fenzit-be / fenzit-web / fenzit-app HEADs when building starts
context:
  - artifacts/implementation-artifacts/plan-23-5-deduction-heads-and-statutory-engine.md
  - artifacts/specs/spec-payroll/SPEC.md
---

# Plan — Configurable ESI (Employees' State Insurance) in payroll

Status: **REVIEWED once (fresh-context adversarial reviewer, 2026-12-09).** 22 findings triaged below; patches folded in; owner decisions D8–D10 recorded. **This file is the build contract.** Awaiting the owner's go-ahead to build. No code written.
Category: cross-layer (DB, BE, WEB, APP). Tests are written after the owner confirms it works (test-timing rule).
Cross-repo order: `fenzit-be` first (additive), then `fenzit-web`, then `fenzit-app` (additive new fields).

## Goal

ESI works like PF today: org-level switch, per-employee exclusions, a deduction in the monthly run, payslip lines, an override path. Unlike PF it is **fully configurable** (rates, ceiling, wage base, exemption, rounding), **effective-dated**, with **government defaults** the owner can edit.

## Owner decisions

| # | Decision |
|---|---|
| D1 | Wage base setting = **`gross` or `basic`** (D9 supersedes the earlier "Basic + DA": the code has no DA component, only an `is_basic` flag). |
| D2 | Coverage is judged **fresh every month**; ESIC's "stay covered to end of contribution period" rule is not applied. Conscious acceptance (Risks). |
| D3 | Configurable, effective-dated DB rows: employee %, employer %, wage ceiling, daily-wage exemption threshold, rounding. Deliberate exception to the "statutory constants live in code" comment at `statutory.ts:7-9`. |
| D4 | Owner can exclude named employees (Manage exclusions dialog). |
| D5 | **IP gate like PF**: no ESI (IP) number → no deduction + run warning. An override changes the figure, never eligibility. |
| D6 | **No per-employee PwD flag.** Owner raises the single ceiling. |
| D7 | In scope: deduction, IP number field, payslip + employer share, web settings, app payslip fields. |
| D8 | **Eligibility uses the contract (full-month) wage** under the chosen base; the **deduction is computed on the earned wage** (after unpaid days). Coverage cannot flip because of LOP or one-off extras. |
| D9 | Wage-base setting reads **Gross / Basic** (matches PF and deduction heads). A DA flag is a later story if a customer needs it. |
| D10 | **MC export is split into its own plan**, starting with a spike on the real ESIC template. Not part of this build. |
| D11 | **Default wage base = `basic`** (owner choice, 2026-12-09; the reviewer-side recommendation was Gross). Basic may under-deduct versus ESIC practice, which is traditionally on total wages; the rules dialog states this and offers Gross. Owner accepts the compliance exposure. |
| D12 | **IP number shape (10 digits) is validated in the form and the API only, not by a database constraint**, so a format change never blocks valid employees. |
| D13 | The verification record below is part of the plan and ESI-0 cites it. |

## Government defaults (seed values; code constant `ESI_GOVT_DEFAULTS`)

| Setting | Default | Source status |
|---|---|---|
| Employee share | 0.75% | secondary sources, unchanged since 1 Jul 2019 |
| Employer share | 3.25% | same |
| Wage ceiling | ₹21,000 / month | ₹30,000 hike *proposed Aug 2026, not notified* — re-check before build |
| Daily-wage exemption | paid-days average daily wage ≤ ₹176 → no employee share, employer still pays | secondary only — **verify** |
| Rounding | each share rounded **up** to next rupee | secondary; one source disagrees — **verify** |
| Wage base | **Basic** (owner choice D11) | ESIC practice is traditionally total wages; overtime and "core wages" treatment unresolved under the Code on Social Security |

Verification record (2026-12-09, web search; ESIC's own pages and PDFs were only partly readable):

| Item | Status | Sources |
|---|---|---|
| ₹176/day exemption | **Confirmed** (ESIC contribution page; raised from ₹137 on 6 Sep 2019 per a parliamentary committee document; reported unchanged under the Code) | esic.gov.in/contribution; eparlib.sansad.in committee PDF |
| Rounding up to next rupee | **Likely current** (Rule 19, Social Security (Central) Rules 2026, per secondary sites); older 1983 rules used nearest-rupee; rule text itself not read | taxclue.in rule 19/20 article; blog.petpooja.com |
| IP number = 10 digits (employer code 17) | **Mostly confirmed** (majority of sources; a few contradict) | cleartax.in/s/esic-number; policybazaar.com; ESIC employer booklet (unreadable) |
| Wage base / overtime | **Unconfirmed** — ask a labour consultant or ESIC | — |
| ₹30,000 ceiling | **Proposal only**, not notified | news reports, Aug 2026 |
| Average-daily-wage formula | **Unconfirmed**; plan uses contribution wage ÷ paid days | — |

## Design

### Pattern copied from PF
`payroll_pf_config` / `payroll_pf_exclusions` (`20261117220000_deduction_heads_pf_and_exclusions.sql`), `pf-config.service.ts`, `pf-exclusion.service.ts`, `payroll-statutory.controller.ts` (`@Can('payroll.config')`), engine PF decision (`payroll-run-engine.service.ts` ~:1182), `net-floor.ts:54-57`, snapshot write (~:1334-1359), warning (~:1392), web `StatutoryPanel.tsx`. Copy all four isolation measures: tenant filter on every query, composite FK `(membership_id, tenant_id)`, `assertMayEditPay(requireActive: true)`, `@Can('payroll.config')`.

### Differences from PF (not to be copied blindly)
- PF base is earned basic; ESI has two named quantities: **`eligibilityWage`** (contract monthly total under the base, from `structureTotal`, ~:1117) and **`contributionWage`** (earned wage under the base). The pure function takes both.
- Off-cycle: new `esiBaseWithOffCycle` beside `pfBaseWithOffCycle` (`offcycle-math.ts`). In gross mode subtract bonus-tagged lines; wage-tagged positive lines join the contribution wage in both modes; negative recoveries never reduce it. Extras never affect `eligibilityWage`.
- Day count for the exemption is **`paid_days`** (engine ~:1128), not `daysWorked` (present days only, ~:1096-1107).
- ESI settings live in DB rows (D3), PF ceilings stay code constants; do not touch `PF_CEILING_ROWS`.
- No first-coverage-month storage needed (derived from dated config rows, as PF does).

## Stories (BMAD order)

### ESI-0 — Spec amendment (meta repo) — S — DONE 2026-12-09
Done: `SPEC.md` CAP-7 (:56) and Non-goals (:116) amended, CAP-6 gets an "ESI amendment" clause, `stories.yaml` ESI line updated. Tests that pin the old behaviour and must be updated in ESI-2b (not weakened): `payslip.template.spec.ts` lines ~183-202 (`head:esi` match, "no esi line renders ₹0.00"), `payroll-journey.e2e-spec.ts:3752` (`field: 'esi'` override). `statutory-verification.md` has no ESI claim to change.
Run `bmad-spec` to amend `SPEC.md:56` and `:116` and `stories.yaml:225-227` ("no ESI computation in v1", "admins model ESI as a percent head") to record ESI as first-class and admin-editable by owner decision D3. Name every spec/template test that pins the old behaviour (payslip template spec, `statutory-verification.md`) so they are updated, not weakened. Cite deferred-work line 1243 (rates as effective-dated config data).

### ESI-1 — DB + BE config (fenzit-be) — M — BUILT 2026-12-09 (migration applied to Fenzit-Be by owner choice; uncommitted)
- Migration (DDL only; **no functions, triggers or RPCs**):
  - `payroll_esi_config`: id PK, tenant_id, effective_from, covered bool, `employee_rate numeric(7,4)` check 0–100, `employer_rate numeric(7,4)` check 0–100, `wage_ceiling numeric(18,2)` check > 0, `daily_wage_exemption numeric(18,2)` check ≥ 0, `wage_base` check in ('gross','basic'), `rounding` check in ('up','nearest','none'); unique (tenant_id, effective_from).
  - `payroll_esi_exclusions` mirroring PF (unique tenant+membership, composite FK).
  - `memberships.esi_number` as plain varchar with **no database shape check** (D12). The 10-digit rule is enforced in the DTO/API and the web form only. Normalise '' → null (deferred-work :1269 owned and fixed here for ESI; decide UAN/PF in the same migration).
  - Payslip columns: `esi_employee`, `esi_employer`, **`esi_wages`** (the contribution wage, so locked slips never depend on later config), `esi_exempt` bool.
  - `payroll_run_overrides.field` check: drop the auto-named `payroll_run_overrides_field_check`, re-add with `esi_employee`.
- Services `esi-config.service.ts`, `esi-exclusion.service.ts`. PUT writes the **whole row**; the no-op check compares every field. Service validates the same ranges as the DB (never trust client). Money crosses the API as text via `moneyText`.
- GET `/payroll/esi-config` returns `{ rows, defaults: ESI_GOVT_DEFAULTS }`. "Reset to default" is a UI action that pre-fills the form from `defaults`; saving writes a **new dated row** (never deletes). First PUT with `covered=true` must carry the full field set.
- Endpoints: GET/PUT `/payroll/esi-config`, GET `/payroll/esi-exclusions`, GET/PUT `/payroll/employees/:userId/esi-exclusion`. Audit `payroll.esi_config_saved` (full old + new field set) and `payroll.esi_exclusion_set`.
- Exclusion refused (422) for a member with no IP number.
- `esi_number` members surface (list from review): `members.service.ts`, `employment-write.ts`, `dto/update-employment.dto.ts`, `dto/employment-view.dto.ts`, `import/employee-import-row-write.ts` (+ column map), `users.service.ts` (/me keys), `contracts/employment.schema.json` **regenerated with `bun run contract:employment`**, engine population select (~:651).
- Deduction-head conflict (SPEC:116 legacy path): `deduction-heads.service.ts` rejects head names matching `/^esi\b/i` (422, "ESI is configured in Government Rules"). Data is dummy, no backfill.

### ESI-2a — Pure math + run engine (fenzit-be) — M — BUILT 2026-12-09
- New `esi-statutory.ts` (`statutory.ts` is 193 lines, fine; a separate file keeps ESI cohesive): `ESI_GOVT_DEFAULTS`, `esiDeduction({ eligibilityWage, contributionWage, paidDays, config })`. **Integer-paise arithmetic**; ceil applied to the exact value (JS `0.0075 × 20000 = 150.00000000000003` would round up to ₹151).
- New `esi-run.ts` helper (config, member, wages, overrides → amounts + warnings). The engine (already 1,526 lines) gains one call, not a block.
- Covered = switch ∧ has IP number ∧ not excluded ∧ `eligibilityWage ≤ ceiling`. Employee share is zero (employer still pays) when `contributionWage / paidDays ≤ exemption`.
- `esiEmployeeAmount` mirrors `pfEmployeeAmount`; override service: `FIELDS` array, the 422 message, DTO, and the constraint swap above.
- Net-floor: order **PF, ESI, TDS**; add `esi` to `NetFloorInput` and an `esiShort` result; engine warns like `tdsShort`; no carry-forward (carry is heads/extras only). Update `net-floor.spec.ts` cases.
- Snapshot: raw INSERT + `PayslipInsert` shape (~:126, ~:326-370) gain the four new columns; `esi_employer` stored pre-floor like `pf_employer`.
- Warning: "no ESI number — ESI is not deducted".

### ESI-2b — Payslip surface (fenzit-be) — S/M — BUILT 2026-12-09
- `payslip.template.ts`: **delete the name-match fallback**, read `esi_employee`; add `esi_employee` to `COLUMN_RENDERED_SOURCES` (:172) so it does not render twice under "others". `payslip.data.ts`, `payroll-payslips.service.ts` select lists and DTOs expose `esiEmployee`, `esiEmployer`.
- Honest scope note: the repo has no run-totals or CTC surface for employer PF either; ESI employer share is stored on the payslip and exposed on the payslip API only, like `pf_employer`.

### ESI-3 — Web settings (fenzit-web) — M — BUILT 2026-12-09 (uncommitted, awaiting review + owner consent)
- "ESI Deduction" section beside PF in the Government Rules tab — **merged into the Deductions tab by owner request (2026-12-09)**, presented in the leave-settings master-detail idiom: two compact section cards ("Statutory Deductions", "Non-Statutory Deductions") with the tile icon and title on one line, a plain summary + rule chip, and a Showing below / Switch-to footer (the unselected card keeps "Click to Edit"; the selected card has no badge, only the border, notch and footer arrow). A section whose deductions are all off recedes as a whole (no "Turned Off" label); it stays clickable, because that is how it comes back. The retired `?tab=statutory` address resolves to Deductions so old links still land. Each statute card title carries an Enabled/Disabled tag (`StatuteStateChip`, shared with PF); the toggle; the six rules and the in-force/scheduled date shown **only while ESI is on**; **Rules & Coverage dialog** (government defaults pre-filled, every field editable, "Reset to default", effective-from date; text states that changes apply from the next month start, and that coverage is checked every month); **Manage exclusions** dialog (search, scope filter, count pill, locked rows "Missing ESI number").
- New `EsiSection.tsx` (card + toggle + dialog shell), `EsiRulesForm.tsx` (the editor), `EsiExclusionSection.tsx` (roster), `esiExclusionCopy.ts` (filter/empty-state copy), `StatuteStateChip.tsx` (the shared Enabled/Disabled tag) and `DeductionSections.tsx` (the merged tab's two sections); `StatutoryPanel.tsx` grew only by the chip + heading level. Data layer: `payrollApi.ts` (`fetchEsiConfig`, `saveEsiConfig`, `fetchEsiExclusions`, `saveEsiExclusion`), `payrollViews.ts` (ESI views + `esiNumber` on `EmploymentView`), `payrollLoaders.ts` (the Deductions tab fetches the heads and the statutory data; `statutory` is an alias), `payrollAction.ts` (`esi-config-save`, `esi-exclusions-save`), shared `esiForm.ts` (checks + wire body), `AuditPanel.tsx` labels/details, `OverrideDialog.tsx` + `payrollRunAction.ts` accept `esi_employee`, and the import review screen gained the ESI column.
- ESI number: small extracted `EsiNumberField.tsx` (10-digit check, hint "ESI is deducted only when the employee has an ESI number and is covered."), rendered in `EmploymentForm.tsx` without growing its body; contract snapshot copied from fenzit-be and `bun run sync:employment-contract` regenerated. Shown on the master record and the self payroll sheet.
- Modern Web Guidance (2026-12-09, `bunx modern-web-guidance@latest`): guide IDs **`dialog`**, **`forms`**, **`validate-input-after-interaction`**. Applied: native modal `<dialog>` with `showModal`, no hand-rolled focus trap, `overscroll-behavior` containment, first field focused after open, inline validation after submit/blur, `aria-invalid` + `aria-describedby`, 16px controls and 44px targets.
- ESI number masking on the payroll sheet: **consciously accepted, not masked** — PAN/PF/UAN are already shown verbatim there by owner choice (deferred-work :1690), and ESI is a fourth identifier on the same read-only sheet, so masking only ESI would be inconsistent. :1690 still owns the masking decision for all of them.
- Browser check 2026-12-09 (local dev, live data): card shows the government defaults with ESI off; rules dialog pre-fills every field, reset restores them, a 150% share shows the inline error and sends nothing, an unchanged save writes one dated row and shows "ESI settings saved."; exclusions roster locks every employee with no ESI number, the "With ESI number" filter shows the honest empty state; employment form shows the ESI field and blocks Save on 9 digits. No console errors.
- Browser re-check after the owner's feedback (2026-12-09): the merged Deductions tab shows two compact section cards in the leave-settings style — Statutory (PF + ESI, both with an Enabled/Disabled tag) and Non-Statutory (the existing heads) — with the icon and title on one line, a one-click switch, the active card's notch, and a greyed state when everything in that section is off; with ESI off only the switch and tag remain; the rules dialog still opens from "ESI rules and settings". No console errors.


### ESI-4 — App payslip fields (fenzit-app) — S — DONE 2026-12-09
Additive: `esiEmployee`, `esiEmployer` in `src/services/resources/payrollPayslips.ts` (:121) and `payslipModel.ts` ("ESI — employee share" row, hidden when 0 and not covered), with the four existing payslip tests updated. Deploys after BE.

Built: the type pair (the service pins a missing pair to 0 at the wire boundary — an older BE omits them); `deductionLabel` maps `esi_employee`; `deductionRows()` drops a zero-amount `esi_employee` line because the BE's net-floor emits that line on **every** slip (0 when not covered / exempt / no IP number), so the row would otherwise read "₹0". Employer share stays typed only. Four payslip fixtures + a service test + model tests; bun fmt clean, tsc only pre-existing unrelated errors, lint clean on touched paths, payslip + service suites 6/121 green, full suite 387/5,107 green. Committed + pushed: fenzit-app `a661ed7`.

Device check 2026-12-09 (owner-directed, prod DB): Pixel 6, `com.fenzit` 1.4.12 debug on Metro. Amit Sharma's Nov 2026 slip (`PS-2026-11-0004`) was temporarily edited in prod and restored to the exact backup (all values + `updated_at`; backup SQL kept outside the repos). Verified: old-shape slip (no ESI line) → no ESI row; line `esi_employee 150.00` → "ESI — employee share ₹150" between PF and TDS with the BE's total ₹250 and hero net ₹3,211.54; line `esi_employee 0.00` → no ESI row and the untouched ₹100 total. All three render paths confirmed live.

### ESI-5 — Tests — BUILT 2026-12-09 (see "Code review triage — ESI-5"; story file `story-esi-5-be-real-db-journey.md`)
Tester mindset, requirement-first: ceiling boundary (₹21,000 vs ₹21,001) on **contract wage**, LOP never changes coverage, wage extra never changes coverage, ₹20,000 × 0.75% = ₹150.00 exactly, each rounding mode, exemption boundary (₹176 vs ₹176.01 by paid days), effective-dated switch across a month boundary, exclusions, missing IP number, override never creates eligibility, head named "ESI" rejected, payslip ESI row not rendered twice, net-floor shortfall warning, tenant isolation (cross-tenant userId), malformed config (rates <0 or >100, ceiling 0), repeated PUT idempotency, locked payslip unchanged after config edit. Add a **new real-DB ESI journey file**; do not extend the stale `payroll-journey.e2e-spec.ts` (deferred-work :1797-1819).

### ESI-6 — ESIC monthly return (MC) export — BE BUILT 2026-12-09 (see "ESI-6 build and review triage" at the end); web button built under ESI-7
Starts with a spike: fetch the real ESIC sample template; confirm accepted formats (the repo's `exceljs` ^4.4.0 writes .xlsx/.csv, not legacy .xls — verify); confirm the "days" definition (likely paid days); get the numeric reason codes; ask the owner before adding any new library; settle the 500-rows-per-file split.

### ESI-7 — Web "Download ESIC file" button — BUILD PLAN 2026-12-09 (story `story-esi-7-web-esic-download-button.md`)
Placement: a new `RunsEsiExportCard` in the **Runs tab**, after the salary-calculation summary (`RunsPanel.tsx`). That tab already owns the selected month and the month's run, and it is the place the owner looks straight after a run; the Deductions tab has no month or run state and would need a loader change for no gain. A past month opened from History can also be downloaded (filing happens after the lock).

Data layer: new `src/features/admin/esiMcExportApi.ts` (small, separate from the 437-line `payrollApi.ts`). `downloadEsiMcExport(token, month, signal?)` follows `companyApi.downloadHolidayTemplate` exactly: `getApiBaseUrl() + /api/v1/payroll/esi/mc-export?month=…` (confirmed against `payrollEsiController` and `payrollApi`), bearer token, `Accept: application/vnd.ms-excel`, `AbortSignal.timeout(FILE_TIMEOUT_MS)` combined with the caller's signal, JSON `error_code` read on failure and thrown as `ApiError`. The story's `(month, signal?)` shorthand is read as `(token, month, signal?)` because every payroll/company API wrapper takes the token first. It returns `{ blob, filename, rows, warnings }`. Content type must contain `ms-excel`, else a 200 throws (a proxy page never saves as an .xls); a 200 with a 0-byte body throws for the same reason. `x-esi-mc-rows` parses to a non-negative integer or `null` when absent/malformed, so the UI never claims a count the BE did not send. `x-esi-mc-warnings` is `decodeURIComponent` → `JSON.parse`, filtered to strings; missing, empty, malformed JSON or malformed percent-encoding gives `[]` and never throws (the story's explicit rule; the BE caps the header at 10 names + "and N more", so it stays small). Filename comes from `content-disposition` (`filename*` first, then `filename`, empty falls back), else `esic-mc-<month>.xls`.

UI: `RunsEsiExportCard` + `RunsEsiExportCard.module.css`. Button "Download ESIC file"; `Preparing…` while working; a ref in-flight guard plus `disabled` blocks a double click; the card reads `readSession()?.token` and refuses an empty token instead of sending `Bearer `. Disabled with a short reason when the month's newest run cannot export: no run (`Run payroll for this month first.`; a past month says `This month has no salary run to export.`), stale running (`Salary calculation may have stopped. Run payroll again before downloading.`), queued/running (`Salary calculation is still running. Download the file once it finishes.`), no-employee completion (`No employee was in this month's salary run.`), failed (`The salary calculation did not finish. Run payroll again first.`). Success saves through `URL.createObjectURL` + a temporary `<a download>` + revoke after 1 s (the `ReportExportCard.downloadLocally` pattern, with a false return when the hand-off throws) and shows `ESIC file saved: 1 employee.` / `ESIC file saved: N employees.` — or `ESIC file saved.` when the row header is absent — plus every BE warning as its own line inside one persistent, dismissible `role="status"` notice that survives until Dismissed or the next export (never a toast; an amber edge when it carries warnings). The notice container is always mounted (empty when idle) so the live region pre-exists the result; the button composes the shared `.footerSave`. A `key={month}` on the card clears the result on a month switch. Errors: 404 → `Run payroll for this month first.`; 422 → `No employee is covered by ESI this month, or the month is invalid.`; a non-Excel 200 → `We could not download the ESIC file. Please try again.`; otherwise `messageForError`, with `toastIfSessionEnded` on a dead session. Copy says "Employee", never "Technician".

`payroll.config` hiding: the web exposes no per-user permission list (`/users/me` carries `role`/`isOwner`, not grants). `adminPayrollLoader` already gates the whole page on `requireConsoleRole(["owner"])`, and `consoleRole` maps `owner` to `company_admin` only (platform staff map to `staff`). The BE grants `payroll.config` to `company_admin` only. So every person who can render this page already holds `payroll.config`, and a person without it is redirected before the Runs tab renders — the page gate is the hide. No duplicate role check is added (it would either be wrong for a second admin or a no-op).

Tests (written after the browser check, tester mindset): `esiMcExportApi.test.ts` — headers (rows, warnings, filename from a **non-fallback** name and an encoded `filename*`), missing/empty/malformed warnings → `[]`, non-string entries filtered, malformed percent-encoding → `[]`, non-Excel 200 and 0-byte 200 throw, 404/422/403 stay `ApiError` with their codes, null row count and empty filename fallbacks, request URL/token/month; `AdminPayrollPage.esiExport.test.tsx` — the page gate (a staff user sees no button), disabled reasons with no run / queued / running / failed / no-employee run, the card's position after the summary, selected past month reaches the API, bearer token, row count line and the no-count fallback, every warning shown, dismiss + next export, month switch clears the result, double click sends one request, re-export after a failure, 404/422/500 copy, non-Excel 200 copy, object URL revoked. The shared payroll kit is untouched: the page file wraps `payrollStandard` with its own `setRespond` for the binary endpoint, so no other payroll test sees a new fixture.

Real check: run the web locally against a BE with a Nov 2026 ESI run, download one month, open it in Excel, confirm the six columns, leading-zero IP numbers and the named warnings; report exactly what was seen.

**Layout comparison against public ESIC MC guidance (web search, 2026-12-09).** The public payrolltool.in guide (last reviewed 23 Oct 2026, mirrors the portal's sample and reason-code sheet; the portal's own PDF was not fetched) lists the same six columns in the same order, `.xls` (Excel 97-2003), every cell Text, days rounded up, reason code `0` for everyone paid, and Last Working Day blank for paid people. Our downloaded file matches all of that. Two gaps the file cannot close (already recorded as ESI-6 acceptance, not ESI-7 defects): (1) the portal expects **every mapped IP** in the file, while version 1 leaves out people with no/malformed 10-digit IP and zero-paid-day people, naming them in the warnings instead of guessing reason codes 1-13 or a last working day; (2) the guide describes wages as whole rupees, while a late joiner's file row carries the payslip's 2-dp `esi_wages` (`12923.08`) — the owner's portal-template comparison before the first filing still owns this. No BE layout change is made in ESI-7.

**Build record (2026-12-09).** Built in fenzit-web: new `src/features/admin/esiMcExportApi.ts` (data), `src/features/admin/components/payroll/RunsEsiExportCard.tsx` + module CSS (Runs tab card), two lines in `RunsPanel.tsx` to mount it after the salary summary, and tests `src/features/admin/esiMcExportApi.test.ts` + `src/pages/AdminPayrollPage.esiExport.test.tsx`. `bun run typecheck`, `bun run lint` (749 files), `bun run check:styles` (313 pairs), `bun run format:check` (1,070 files) and the full `bun test` suite (2,653 tests, 219 files, 0 fail) are green. (One unrelated `AdminHolidayUploadPage` case flaked once in a full run, passed alone and on the next full run.) Committed and pushed: fenzit-web `e667261`. The real browser check used a temporary BE test world (`xp8 world`, seeded through the BE's own `bootEsiRunWorld` + `runMonth`, then swept): the Runs tab showed "October 2026", the download produced `esic-mc-2026-10.xls` (5,632 bytes), the success line read "ESIC file saved: 11 employees.", and both BE warnings rendered as lines — "Left out — ESI number is not 10 digits: xp8 world 3" and the zero-paid-day warning naming "xp8 world 4". The downloaded bytes, read back with the BE's SheetJS, had exactly the six headers, 11 rows, IP `0123456789` kept as Text (`t:'s'`, `z:'@'`), days/wages as Text, reason code `0`, and a blank Text Last Working Day. Microsoft Excel was opened with the file, but its AppleEvents timed out in this away/locked session, so the cell-level proof is the downloaded file itself, not an Excel read-back. The seed rows were removed after the check.

## Code review triage — ESI-7 (web), 2026-12-09

Four lenses ran on the web diff (blind hunter, edge-case hunter, verification-gap, intent alignment), plus a separate adversarial read of the plan. Findings were triaged against the story and the shipped code.

**Fixed in the change**
- A 200 with an Excel content type but a 0-byte body now throws instead of saving an empty `.xls` and claiming success.
- A missing/malformed `x-esi-mc-rows` is `null`, and the success line drops the count ("ESIC file saved.") instead of fabricating "0 employees".
- The result is cleared on a month switch (`key={month}`), so October's names cannot sit under November's heading; a page test navigates between months.
- Disabled reasons now cover the states the Runs tab already models: a `queued` run, a stale running run ("may have stopped"), a completed run with `summary.status = "no_employees"`, and a past month with no run ("no salary run to export").
- `saveBlob` returns false when the browser refuses the hand-off, and the card shows "Your browser did not save the file. Try the download again." instead of a success line.
- A stale 404/422 no longer prints twice beside the disabled hint (the hint is suppressed while an error is shown), and a retry clears it.
- A non-Excel 200 gets its own sentence ("We could not download the ESIC file. Please try again.") instead of the generic map.
- The button composes the shared `.footerSave`; the notice gets an amber edge when it carries warnings; the live region is a persistent empty container that is filled, not created with its content; an empty `content-disposition` name falls back.
- The card refuses an empty session token instead of sending `Bearer `.
- Tests added: non-fallback `content-disposition` names and an encoded `filename*`, `queued`/`failed`/no-employee reasons, the card's bearer token, re-export after a failure, a month switch, a missing row header, a non-Excel 200, a 500, and a 0-byte 200. The page permission test was renamed to what it proves: the Payroll page's `payroll.config` gate, not a second permission check.

**Consciously accepted (reason)**
- Malformed/missing warnings still give `[]` (the story's explicit rule) and the notice cannot distinguish "nobody left out" from "header unreadable"; the BE caps the header at 10 names + "and N more", so the 8 KB proxy concern does not apply to this writer.
- The 404 copy is the story's exact sentence even for a non-payslip 404 (a rolled-back endpoint or a proxy 404): the status cannot distinguish them, and the contract names the sentence.
- A network drop or timeout still reads as the generic `messageForError` sentence: the story says "otherwise the existing messageForError", and this follows the raw-fetch bulk-template precedent rather than inventing a second copy map.
- `signal` is accepted on the API but the card does not pass one: the story names the parameter, and the 120 s timeout already bounds the request; cancellation on unmount is a later refactor if wanted.
- The permission requirement is met by the page gate, not a per-user predicate: `/users/me` has no grants, and `requireConsoleRole(["owner"])` is exactly the `company_admin`/`payroll.config` set. A second role check would be a no-op (or wrong for a second admin).
- No shared test-kit branch: the page test wraps `payrollStandard` with its own `setRespond` for the binary endpoint, so the kit and every other payroll test stay untouched.
- The `Technician` assertion is a negative copy guard on the new card; a wider copy sweep of the whole payroll page is not this story.
- A month older than the 50-run history window cannot be opened from History; a hand-typed `?month=` says "This month has no salary run to export."
- The error line persists until the next attempt; only the success notice is dismissible, which is what the story asks, and the duplicate hint is gone.
- Excel's AppleEvents timed out in the away/locked session; the cell-level proof is the actual downloaded file read with SheetJS (six headers, Text cells, leading-zero IP), not an Excel read-back.
- The 500-row split and the portal layout/reason-code gap stay with ESI-6/owner scope; the web only shows the BE's warnings.

**Owned by a story**
- None new. The portal's "every mapped IP" expectation and reason codes 1-13/last working day are the ESI-6 accepted limitation already recorded above; the owner's portal-template comparison owns the final layout before the first filing.

**Follow-up 2026-12-10 — Runs tab redesign + skipped-employee fix links.** The Runs tab is now one month workspace instead of eight stacked cards: a month block (reminder, staged-extras/loose-ends notices, month action), then a two-column workspace — main column (run status, summary with "Employees Not Included"/"Important Messages") and a narrow "Finish this month" rail (approve + lock) — then the ESIC file full width and history last. The two-column split follows the **content** width with a container query (single column at 752px, two columns at 936px), because the console sidebar leaves much less room than the viewport suggests. Every existing action and state is preserved. Design direction came from a Stitch screen in the accessible Fenzit console project (`Fenzit Console — Salary structure merged card`, screen "Fenzit - Payroll Runs Tab (October 2026)", Fenzit design system); the concept's invented top navigation was rejected and the real console shell kept.

The skipped-employee row is a tinted inset row: reason chip, name + employee code, the BE's sentence verbatim, and one 44px action with a per-person accessible name. The link now uses the stable id: the BE adds `userId` to each run skip (`payroll-run-engine.service.ts`, additive), and the web links only by that id. An older run without the id, a duplicate name, or a person no longer on the team gets no link rather than a guess. `missing_join_date` → "Add joining date" (employee profile, where Edit Profile opens the employment editor); `not_configured` → "Open salary structure" (Structure tab with the employee preselected); `never_enrolled` has no editable console surface yet, so it keeps its sentence and no dead-end link; `empty_window` has no action; a locked month keeps the diagnostic text but drops the action. Eleven fix-link page tests, three finish-workspace layout tests and the completed-run confirmation test; the full web suite is 2,668 green, the BE typecheck is clean. Live browser checks at both content widths confirmed the layout, the employee code, the stable-id link and the profile destination. Impeccable audit: 19/20, two accepted P3s (merge the run-status card into the summary header; collapse history behind "Past months") for a later polish pass; the one-sided ESIC notice bar was fixed in this change. Committed and pushed: fenzit-be `b9bdde4` (additive id, deploy first), then fenzit-web `9627b24`.

## Review triage (reviewer: fresh context, 2026-12-09)

| # | Finding | Triage |
|---|---|---|
| 1 | Spec contradiction | patch → ESI-0 |
| 2 | Double deduction / legacy head | patch → ESI-1 (reject head name), ESI-2b |
| 3 | Eligibility wage flips | ask-owner → D8 |
| 4 | Off-cycle extras | patch → `esiBaseWithOffCycle` |
| 5 | Days denominator | patch → `paid_days` |
| 6 | Snapshot base | patch → `esi_wages`, `esi_exempt` |
| 7 | Float rounding | patch → integer paise |
| 8 | .xls vs exceljs | ask-owner → D10 |
| 9 | fenzit-app missing | patch → ESI-4 |
| 10 | File-size budgets | patch → helper files; claim about `statutory.ts` corrected (193 lines) |
| 11 | No DA concept | ask-owner → D9 |
| 12 | Net-floor position | patch → PF, ESI, TDS + `esiShort` |
| 13 | Column types/validation | patch → ESI-1 |
| 14 | "Defaults = govt" mechanism | patch → `ESI_GOVT_DEFAULTS`, Reset writes new row |
| 15 | Override service | patch → ESI-2a |
| 16 | Members surface | patch → ESI-1 list, `contract:employment` |
| 17 | CTC claim unsupported | patch → ESI-2b scope note |
| 18 | Isolation copy | patch → Design |
| 19 | Audit old/new | patch → ESI-1 |
| 20 | PUT concurrency | **accept-with-reason**: single owner-admin surface, upsert key makes retries idempotent, same as PF |
| 21 | Effective-date wording | patch → ESI-3 dialog text |
| 22 | Sizing | patch → ESI-2 split into 2a/2b, ESI-0 added, MC split out |

Deferred-work ledger scan: owned and handled here — :1269 (empty-string numbers), :1243 (rates as dated data), :1797-1819 (own journey file). :1690 (masking) handled at build time as noted in ESI-3. Nothing ledgered as unowned.

## Risks and conscious acceptances

1. **D2 compliance gap**: ESIC keeps coverage to period end if wages cross the ceiling; we judge monthly. Accepted; stated in the rules dialog. (D8 narrows the gap: only a contractual wage change flips coverage.)
2. **Overtime / wage definition** unresolved under the Code on Social Security (in force 21 Nov 2025). Default is Basic (D11), which can under-deduct versus ESIC's traditional total-wages practice; Gross is one setting away. Confirm with a labour consultant before go-live.
3. **Ceiling hike to ₹30,000** may be notified; effective-dated rows make it a data change.
4. Still unverified: wage base/overtime, average-daily-wage formula, 20-employee state list. ₹176, round-up and 10-digit IP number: see the verification record.
5. **No PwD flag (D6)**: raising the ceiling also covers non-PwD employees in that band.
6. "Basic" means the single `is_basic` component; a DA flag is future work (D9).

## Out of scope
Per-employee PwD flag, contribution-period carry-over, DA component, ESIC portal integration/auto-filing, MC export (own plan), challan payment, interest/damages on late payment, run totals/CTC surface, renaming internal `technician` identifiers.

## Code review triage — BE (ESI-1/2a/2b), 2026-12-09

Four layers (blind, edge-case, verification-gap, acceptance). Acceptance auditor: no violations.

**Fixed in the change**
- An override no longer leaves `esi_exempt=true` beside a non-zero share (override replaces the waiver).
- A non-finite contract wage (no salary structure) is "not covered", never silently eligible.
- Config save refuses a ceiling or exemption above ₹1 crore (422): keeps the paise maths far inside 2^53 and under `numeric(18,2)`.
- Tests added: payslip view `esiEmployee`/`esiEmployer`, override field list DTO, `esi_number` in the member-list privacy blocklist, plus the fixes above.

**Consciously accepted (reason)**
- Legacy heads or old slips named "ESI" (double deduction, duplicate row): DB data is dummy pre-launch; new heads are blocked.
- Head-name variants (E.S.I, Employee State Insurance, ESIC): `ESIC` was accepted deliberately; a name guard is a courtesy, not the control.
- No contribution-period (Apr–Sep / Oct–Mar) stickiness: owner decision D2.
- Employer share 0 when excluded / over ceiling / no IP number: D5 ("no deduction").
- Override stored but ignored for an uncovered member: D5 (an override never creates eligibility); the console shows coverage (ESI-3).
- `effectiveFrom` not forced to a month start: the resolver is defined for any date (first run month on/after it); same idiom as PF and heads.
- Config save not blocked for locked months, read-then-upsert race, `previous` audit staleness, exclusion probe-before-permission order, `updatedAt` epoch, no pagination past 1,000 rows: same as the PF idiom the plan mirrors.
- Blank ESI cell on an import update clears the number: same as every other import field.
- `esiShort` has no carry-forward or final-run variant: warning only, owner-visible; revisit if owners ask.
- `esi_wages` / `esi_exempt` not on the payslip API, no challan/MC export: ESI-4 / ESI-6.

**Owned by a story**
- Run-engine ESI path (insert positions, warnings, population select, override read) and the import-row mapping have no unit test; they need a real-DB flow: ESI-5 journey file.
- `esi_number` masking on the payroll sheet: ESI-3.

## Code review triage — ESI-5 (real-DB journey tests), 2026-12-09

Four layers ran (blind, edge-case, verification-gap, acceptance). No production code changed. Result: 52 real-DB tests in `test/esi-config.e2e-spec.ts`, `test/esi-access.e2e-spec.ts`, `test/esi-run.e2e-spec.ts` (helpers `esi-world.ts`, `esi-run-world.ts`); green twice in a row, zero leftover rows; unit suite unchanged (270 suites, 5,201 tests). A mutation check (removing "an override clears the exempt flag") is caught by the override test.

**Fixed in the tests**
- DB constraint test now asserts SQLSTATE `23514` and the constraint name, with a valid control insert and the one-row-per-date key (`23505`); the cross-tenant key asserts `23503`.
- Cross-tenant calls assert exactly 404 and that nothing was written; the other company saves *different* rules and both lists are read back; their exclusion list never carries our ids; run-override cross-tenant covered.
- Forbidden writes (employee token) are shown to write nothing; 401 on four routes; single-employee GET in the 403 sweep.
- Removed employee: exact 422, nothing written, status restored in `finally`.
- Audit payload read back (actor, new and `previous` values); every config field tested as the changed field; accepted edges (rate 0 and 100, ceiling exactly 1 crore); concurrent same-date saves leave one row; more malformed inputs (numeric JSON, exponent, comma, negatives, missing date).
- Head named "ESI": nothing written, and an ordinary name ("Canteen") is accepted (positive control).
- ESI number: Arabic-Indic digits, trailing newline, JSON number refused; '' read back as null from the database; non-admin and other-company PATCH refused.
- Import: a bad number sent straight to commit is not stored; the good row ends `done`; a blank cell never wipes a stored number; cleanup in `finally`; mobiles are per-run unique.
- Run: warnings asserted per employee (names), the excluded employee is not warned; override on an exempt employee clears the flag; override on an excluded, no-number or over-ceiling employee is stored but ignored; override validation (no acknowledgment, negative, unknown field) writes nothing; the capped employee is not carried into month 2; bonus excluded from a Gross-base wage in month 2; `esi_wages` asserted for the bonus; employer share asserted for `nearest` and `none`; re-run compares all 19 slips; month 1 re-run while a month-2 revision exists is unchanged; running a locked month is refused (409) and its slips do not move; switching ESI off checks every employee and that net pay rises by the old share.
- Helper hardening: non-JSON bodies stay visible, `paise()` is exact string maths and rejects garbage, `setEsiNumber` checks a row matched, `esiSlip` fails on duplicate rows; the `up()` helper is exact integer maths with no fudge.

**Consciously accepted (reason)**
- PDF "ESI row renders once" (story case 20, PDF half): the template is unit-tested (`payslip.template.spec.ts`); a real PDF needs the object store. The payslip API half is covered here.
- Exemption boundary ₹176.00 vs ₹176.01 per paid day: depends on the paid-days divisor, covered exactly by the `esiDeduction` unit tests; the journey proves the two sides well away from it.
- Real unpaid-leave (LOP) days, leavers, zero paid days, a run with no ESI config at all, a mid-month revision date: the late-joiner case exercises the same contract-versus-earned split; the others have unit coverage or are D2/D8 behaviour already pinned; mid-month dating is normalised by month-start effective dating.
- TDS in the net-floor order (case 16): TDS needs a taxable salary; the PF-then-ESI-then-TDS order is pinned in `net-floor.spec.ts`.
- Roles other than company admin and employee: the permission is `payroll.config`; the employee role is the only non-admin role that exists in these worlds.
- Duplicate ESI numbers across employees: no uniqueness rule was ever specified.
- Test-order coupling in the run journey: it is one sequential month-to-month story by design (stated in the file header); the config and access files restore state after each test.
- `esi-run.e2e-spec.ts` is 374 lines (cap ~300): one sequential journey; the world setup is already extracted to `helpers/esi-run-world.ts`.
- Tests skip silently without a real database (`IS_REAL_DB`): house idiom, same as the other real-DB suites.


## Code review triage — ESI-4 (app payslip), 2026-12-09

Five lenses (blind hunter, edge case, verification gap, intent alignment, plan conformance). The headline finding was found independently by four of them and is fixed: the BE's net-floor emits `{ source: "esi_employee", amount: 0 }` on **every** slip (`payroll-run-engine.service.ts` stores the lines verbatim), so the app would have printed "ESI — employee share ₹0" for every not-covered, exempt, over-ceiling or ESI-off employee — exactly what the story forbids. Its tests passed only because the fixture omitted the line the wire always sends.

**Fixed in the change**
- `deductionRows()` in `payslipModel.ts` drops a zero-amount `esi_employee` line; the screen renders the filtered list (and the "No deductions this month." branch follows it). Rule chosen: ESI only — zero `pf_employee`/`tds` rows are pre-existing behaviour and out of this story's scope (see accepted below).
- The doc comments no longer claim a BE behaviour that is false: the deduction-line comment now states that `pf_employee`, `esi_employee` and `tds` are emitted on every slip (0 = "nothing deducted"), and the model comment says the BE sends the line at 0.
- The "older backend" promise is now real code: `withEsiShares()` pins a missing/null `esiEmployee`/`esiEmployer` to 0 at the wire boundary in both `/me` reads, with a new `payrollPayslips.test.ts` (present values pass through, missing and null pin to 0, list pins row by row, empty stays empty).
- The ESI screen fixture now matches the wire: the base detail fixture carries `esi_employee: 0` and `tds: 0` lines, and the ESI cases build their own consistent figures. The positive case sets a BE total (₹2,100) that deliberately differs from the row sum (₹2,050) and asserts the hero net pay, so a client-side recompute would fail.
- New cases: a zero-amount ESI line shows no ESI row while PF and the BE total still render; an ESI figure with no line never invents a row; `deductionRows` unit cases (zero dropped, positive kept, other zero lines untouched, order kept, input not mutated); condition-free removal of the `esi_employer` assertion in the unknown-token test so no raw employer token is enshrined as expected copy.
- Removed a pre-existing unused `TechnicianRootStackParamList` import in `PayslipsScreen.test.tsx` (the only lint error in a touched file).

**Consciously accepted (reason)**
- Zero `pf_employee` / `tds` rows still render on the payslip: pre-existing surface behaviour, unchanged by this story, and the story scopes the "no zero row" rule to ESI. If owners want all-zero statutory rows hidden, that is one deliberate follow-up for the whole card, not an ESI-only edit.
- App label "ESI — employee share" vs the PDF's "ESI": the story dictates the app's wording, and it matches the existing PF row ("PF — employee share" vs the PDF's "Employee PF contribution"). Internally consistent; the two documents' vocabularies stay as they are.
- `esiEmployee`/`esiEmployer` are declared required: the DTO serves them after the BE deploy, the service pins the older-BE case at the boundary, and the screen never reads them (rows come from `deductionLines`). Documented on the fields.
- An ESI figure with no line is shown as-is, never repaired or turned into a row: the app displays BE numbers only, and a column/line mismatch is a BE defect to fix there.
- Exact-token matching in `deductionLabel` (no case/whitespace normalisation): the stored `source` is the raw lower-case token the BE writes, same idiom as `pf_employee` and `head:`.
- `PayslipDetailScreen.test.tsx` is ~520 lines against the ~300 guide (430 before this story): it was already over, the three ESI cases are screen-composition acceptance cases the story names explicitly, and the wire-shape logic now has its own unit tests in `payslipModel.test.ts`.
- Release-note line for the employee payslip ESI row: not written here because no release cycle/version bump is declared; it is owed in `release-notes/<version>.txt` at the next app release (CLAUDE.md release-notes rule).

**Owned by a story**
- Nothing. The canvas/PDF divergence for non-covered employees (PDF always prints an ESI row at ₹0.00, app prints none) is the contract this story sets, not a defect.

## ESI-6 build and review triage (BE only), 2026-12-09
Built in fenzit-be: `GET /payroll/esi/mc-export?month=YYYY-MM` (company admin, `payroll.config`) returns a real Excel 97-2003 `.xls` (SheetJS `xlsx` 0.20.3, write-only, from the SheetJS CDN; owner approved the new dependency). Six Text columns: IP Number, IP Name, days (paid days rounded up), Total Monthly Wages (payslip `esi_wages`), reason code `0`, blank Last Working Day. Built from payslip snapshots, any month state. Left-out people are named in the `x-esi-mc-warnings` header (URI-encoded JSON; names capped at 10 then "and N more"); `x-esi-mc-rows` is the count; `Cache-Control: no-store`; the three headers are CORS-exposed.

Owner decisions: file `.xls`; people with no or malformed 10-digit IP number left out and named; zero-paid-day people with an IP number are not listed but warned by name (version 1 does not guess reason codes or last working days); excluded people never listed.

**Source caveat.** The layout comes from a vendor guide (payrolltool.in, reviewed Oct 2026) and the PocketHRMS docs, not from the portal's own "Sample MC Excel Template". Before the first real filing, download the portal's template and compare the headers, the order and the reason codes.

**Fixed after review:** payslip read is paged (PostgREST 1000-row cap) and id lookups are chunked at 100; warnings header capped; `no-store`; Text number format asserted (`z = '@'`) and the sixth column asserted; vacuous e2e assertion replaced; warning names asserted; missing-month 422; CORS spec title.

**Consciously accepted**
- IP number and exclusion are read live, not from the payslip snapshot: editing an IP number after the run changes the file. Wanted for a filing (the portal needs the current number); stated here.
- `xlsx` is a CDN tarball with no integrity hash (fenzit-be has no committed lockfile): write-only use, pinned to a version past the known CVEs.
- Blank Last Working Day cells may be dropped by the BIFF8 writer: harmless to the portal; the sixth header is asserted.
- `Number(esi_wages)` NaN guard: the column is NOT NULL numeric, unreachable.
- Over 500 people: only a warning, no split; the 500-row limit is unverified (D10 spike).
- "Nobody insured" 422 and the zero-day warning have unit coverage, not an e2e case.
- Local note: `bun add` on a repo with no lockfile re-resolved the whole tree and broke jest on ESM-only packages (pdfkit/fontkit, path-to-regexp). Fixed locally by pinning pdfmake 0.3.11 and removing the nested `@fastify/middie` path-to-regexp. A fresh install may resolve newer versions; nothing in `package.json` changed except the `xlsx` line.

## Code review triage — WEB (ESI-3, fenzit-web), 2026-12-09

Four lenses (blind, edge-case, verification-gap, intent alignment). Findings triaged against the plan and the shipped code. The owner's browser feedback landed during the review and is folded in as fixed.

**Fixed in the change**
- Owner feedback (round 2, 2026-12-09): the section cards were compacted (icon and title on one line, smaller padding/glyph/badge, one-line footer); "Editing Now" and "Turned Off" were removed as labels — the selected card is the blue one with the notch, and a section whose deductions are all off simply recedes; the copy is plain English ("Your own deductions", "Showing below"); the "Active Section" wording is gone.
- Owner feedback: the rules table and its sentence are hidden while ESI is off; both PF and ESI now carry an Enabled/Disabled tag beside the title; the chip reads "ESI rules and settings"; the Government Rules tab is merged into Deductions as two leave-settings-style section cards ("Statutory Deductions" + "Non-Statutory Deductions", Editing Now / Click to Edit, summary + chip, footer switch, notch), with `?tab=statutory` aliasing to the merged tab.
- Effective dating matches the engine: `esiPolicyForMonth` compares against the salary month's first day, every save (first switch, later switch, rules dialog) is stored at the resolved month start, a scheduled future revision is labelled "scheduled" instead of "in force", and the dialog shows "In force today" plus "Scheduled from".
- The switch saves the defaults when no revision has started; it never borrows a scheduled future revision's figures.
- The rules dialog locks Esc, backdrop and the close button while its save posts, so a refusal cannot land in a closed box.
- The ESI number field no longer truncates a long paste at ten digits; the inline error and the disabled Save surface it instead.
- The card shows all six rules when ESI is on (rounding and the daily-wage exemption were missing).
- Audit copy names the effective date, employee share and covered state; an unknown override field gets neutral copy and the action refuses an unknown field instead of defaulting to PF.
- The dead `fetchEsiExclusion` client was removed.
- Copy/comments updated for the sixth identifier, the ESI override placeholder, the deduction named on the success screen, and the master-record group renamed "Statutory identifiers".
- Import review gained the ESI column (key, label, issue column, help text, width), so a BE ESI issue has a cell to fix.
- Tests added: mid-month dating, effective-start resolution, scheduled revision + switch defaults, two-change save success, first-refusal stop, ESI number clear, missing-number fallback, copy-all six identifiers, profile ESI row, audit ESI lines, ESI override, import ESI cell.

**Consciously accepted (reason)**
- Contract snapshot sync also narrows UAN (12 digits) and bank account (9–18 digits): the web snapshot is generated from the BE DTO, the BE already enforces those shapes, and ESI-3 must copy the current schema. The form reads only `maxLength`; `pattern` metadata was never consumed by this screen.
- `esiNumber` stays out of the `statutory` completeness banner: ESI is optional, and a PF-only company must not be nagged to add one. It is displayed under "Statutory identifiers".
- Saving unchanged rules writes a new dated revision when the owner presses Save: the dialog states that it adds a revision, and the BE's no-op covers identical same-date saves.
- The company-wide switch has no confirmation dialog: same idiom as PF, owner-only screen, and the card now shows the in-force/scheduled state; the exclusion dialog's disabled Save is the PF idiom with the live count beside it.
- Loading is the shared page-level region skeleton; the ESI surfaces add no separate skeleton, matching PF. Offline/timeout rides the shared 30-second `apiFetch` and `messageForError` path.
- The roster markup mirrors the PF roster: ESI-3 was scoped to a new section without refactoring the shipped PF panel; a shared roster is a later refactor, not this story.
- `AdminPayrollPage.esi.test.tsx` is a single sequential page suite (about 520 lines) and `EsiExclusionSection.tsx` is 308 lines: the same acceptance as the ESI-5 journey file.
- `AdminEmployeeProfilePage.test.tsx` is flaky in this environment (the employment read sometimes misses the 5-second test budget); it is pre-existing and unrelated to ESI. The suite passed on rerun; the only ESI change there is the copy-all fixture/assertion.

## Final delta review — head row actions + the quick review's open findings, 2026-12-09

Three lenses on the delta (BMAD edge-case-hunter, BMAD verification-gap, ponytail) plus a fresh-context quick review of the whole ESI diff. Findings triaged below; all patches applied before the commit.

**Fixed**
- The rules dialog now **saves** the date the run will use: `esiDraftToBody` resolves a mid-month pick to the next month's first day via `esiEffectiveStart` (a 19 Dec pick is stored as 1 Jan), so the card, the history and the audit all name the date the engine applies. Test: mid-month dating in `esiForm.test.ts`.
- The company switch now dates **this month's start**, not the revision it is leaving. Turning ESI off in December no longer rewrites the September revision; the September policy keeps its history and a December row records the change. Test updated in `AdminPayrollPage.esi.test.tsx`.
- A scheduled revision is named while one is in force ("New rules are scheduled from …"), the card and the dialog prefill the **earliest** upcoming revision (not the furthest), and the dialog gains a "Scheduled from" row beside "In force today".
- The ESI number's inline error waits until the field is left (a `TextInput` `onBlur` prop); the save guard still refuses a partial number. Tests updated in `EsiNumberField.test.tsx` and `AdminEmployeesPage.employment.test.tsx`.
- The "a head cannot be named ESI" refusal points at the Deductions tab's ESI card, not the retired Government Rules tab.
- Comment drift fixed (`EmploymentForm` field count, `EsiSection`/`EsiExclusionSection`/`StatutoryPanel` tab names, a CSS comment with no rule).
- Delete's warning tells the truth: the nearest older revision is named only when it is **active** (the resolver never falls back to a retired one), a newer revision gets "Months before … will no longer deduct it", and otherwise "No rule with this name will apply". Tests: the older-active hint and the older-stopped case.
- Row actions are labelled with the start date (`Edit Professional tax from 2026-11-01`), so two revisions of one name are distinguishable to assistive tech.
- **Stop is back** (owner: "i cannot see stop action"): active rows show Edit, Stop and Delete; stopped rows show Resume and Delete. Stop keeps the dated row and posts the BE's confirm-guarded deactivate; the panel comment and the web test that pinned the stop flow are restored.
- Delete is confirm-guarded end to end: the web action refuses `head-delete` without the checkbox, and the BE `DELETE …/:headId` requires `?confirm=true` (422 otherwise) like the sibling deactivate route.
- Edit and resume answer 404 (not 500) when the row vanishes between the read and the write.
- The audit line for an edit shows both figures (`₹200.00 → ₹250.00`), which is why the BE stores `previous`.

**Verification added after review**
- BE unit: delete-without-confirm 422 before any query, edit/resume vanished-row 404, edit/resume write-failure 500 without DB text and with no audit, edit read-failure 500 (61 cases in the heads spec).
- BE e2e: two dated revisions of one name — delete the newer, the older survives with its amount; DELETE without confirm 422; another company's owner gets 404 on edit, resume and delete; staff 403 on all four head write routes; audit count reconciled to 9.
- Web: stop (confirm gate + request), edit flat/percent, edit refusal verbatim, resume, delete confirm gate, older-active hint, older-stopped hint, audit labels/details for updated/resumed/deleted.

**Consciously accepted**
- Delete removes the dated row while Stop keeps it; both are offered because the owner asked for delete and the stop path is the safe, resumable retirement. The BE keeps both verbs for API clients.
- The override surface still does not show ESI coverage (D5's "stored but ignored" case): out of ESI-3's scope; recorded for the runs-tab follow-up.

### Live verification (production, 2026-12-09)

fenzit-be 69f4e94 live on Render (render/deploy success) before the web deploy; fenzit-web 60fd7a2 + 98f8c7b + 97787a2 live on Cloudflare. On fenzit.com/admin/company/payroll?tab=deductions the section cards, Enabled/Disabled tags and the row actions render; a throwaway head was created, edited (₹100 → ₹150), stopped, resumed and deleted through the real API with no console errors. The rules dialog reads "In force today 1 Dec 2026 / Scheduled from 1 Jan 2027" — the legacy 9 Dec row now names the month the engine applies. The shared PageHeader band puts the breadcrumb 8px above the title.
