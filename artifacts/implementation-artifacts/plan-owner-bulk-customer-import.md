---
title: 'Owner-facing bulk customer import from the Customers tab'
type: 'feature'
ticket: ''
created: '2026-11-29'
status: 'built'
route: 'full'
route_source: 'auto'
baseline_revision: 'meta 02b629e4085a8d3393978083c556bb34d28e7aed / be 6f2d1d55a7b8f4da238e7f62aed1a08c0187a645 / web 8dcf3009d0312564f428f0edafda2bc5ed3f8d9f'
review: 'thorough'
review_source: 'auto'
lenses_ran: ['blind-hunter', 'edge-case-hunter', 'verification-gap', 'intent-alignment']
review_loop_iteration: 0
context:
  - '{project-root}/CLAUDE.md'
  - '{project-root}/artifacts/specs/spec-owner-bulk-customer-import/SPEC.md'
  - '{project-root}/artifacts/specs/spec-owner-bulk-customer-import/import-flow.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A working Excel/CSV customer import exists, but it is staff-only and reachable only from Inspect Person after a phone lookup. An owner onboarding an existing list has no way in: the Customers page offers add-one and export, and the import endpoints return 403 for an owner's token. To the owner the feature looks lost.

**Approach:** Give the owner the same import as a tab on the Customers page (`?tab=import`, the Jobs pattern), reusing the shipped `BulkImportPanel`. Widen the import endpoints from `user.manage` to `customer.write` and `places/geocode` to `places.search` — both held by owners and staff, not employees/viewers. Staff keep the Inspect entry.

## Boundaries & Constraints

**Always:** The tenant comes from the request user — staff's from `X-Company-Id`, a member's from their membership (a member's header is already ignored, `jwt-auth.guard.spec.ts:375`). Only the active tab's data is fetched. `fenzit-be` deploys before `fenzit-web`. The audit entry names the actor truthfully. The subscription gate keeps applying: a lapsed tenant answers 402, not 403.

**Never:** No new permission, route or page. No schema change (`import_batches.actor_user_id` is already neutral). No change to row rules, the 500-row / 5 MB limits, idempotency or the geocode budget. Never `customer.read` or an OR-combined permission on the import routes. No behaviour change in `importApi.ts` (stale comments only). No mobile-app change.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected / Error |
|----------|--------------|------------------|
| Owner opens Bulk Import | `?tab=import` | Panel ready with countries; no `/customers/page` request |
| Owner submits a sheet | Valid rows | Rows land in the owner's company; audit `Imported N customers from a sheet` |
| Owner sends a foreign `X-Company-Id` | Another company's id | Ignored; no cross-tenant write, no error |
| Owner's subscription lapsed | Expired tenant | 402 `SUBSCRIPTION_EXPIRED` before any write |
| Employee / viewer calls an import route | `customer.read` only | 403 on validate, commit and geocode; no writes |
| Staff names no company | No header | 403 "Name the company with the X-Company-Id header" (was a documented 400) |
| Staff imports from Inspect | Unchanged | Same behaviour; audit `Fenzit staff imported N customers` |
| Tab switch mid-sheet | Unimported sheet | Leave dialog on `?tab=` navigation; cancel keeps the sheet |
| Unknown `?tab=` value | e.g. `?tab=jobs` | Falls back to All Customers |
| Duplicate phone in sheet | Existing customer | Updated in filled fields only; no second row |

</frozen-after-approval>

## Code Map

**Backend — `workspace/core/backend/fenzit-be/`**
- `src/customers/import/import.controller.ts` — `@Can('user.manage')` on both routes (~41, ~68); staff-only docblock; both summaries say "staff"; the 400 "Company not set up" responses (~49, ~85) become unreachable through the route.
- `src/places/places.controller.ts` — `geocode` (~133) is the controller's only route not on `places.search`.
- `src/places/places.service.ts` (~42-44, ~221-237), `import-validate.service.ts:24`, `import-commit.service.ts:29`, `cors-options.ts:21-22`, `bulkImport/importApi.ts:6-11` — comments state staff-only.
- `src/customers/import/import-commit.service.ts` — `writeAudit()` (~231) hardcodes the staff string.
- `src/common/permissions/permissions.ts` — `customer.write` (:86) and `places.search` (:95) both sit in `ADMIN_PERMISSIONS`; employees/viewers hold neither. No edit.
- Tests encoding the reversed decision: `import.controller.qa.spec.ts` (permission, owner-403, 403-exception, and ~324 staff-with-no-company→400), `places.controller.geocode.spec.ts` (permission, owner refused), `import-commit.qa.spec.ts` (~108-140) and `import-commit.replay.qa.spec.ts:175-176` (staff string). Harness: `import-test.harness.ts`.

**Frontend — `workspace/core/frontend/fenzit-web/`**
- `src/features/admin/adminApi.ts` — `CurrentUser` (~11) omits `tenant`; `/users/me` sends `tenant.id` (confirmed live).
- `src/features/admin/adminBrowseLoaders.ts` — `CustomersData` (~65) always carries a page; `adminCustomersLoader` (~175) always fetches it. Mirror `JobsData` / `resolveJobsTab` (~280-400).
- `src/pages/AdminCustomersPage.tsx` — 200 lines; `result` (~48) feeds the tiles (~62-93); Add/Export sit in `pageActions` (~111-114).
- Untouched: `bulkImport/BulkImportPanel.tsx` (takes `companyId` + `countries`), `components/Tabs.tsx`, `customersUrl.ts`.
- `src/pages/AdminCustomersPage.test.tsx` — `respondDefault` (~86-99) answers `/users/me` without `tenant`; no test imports the loader directly.

**Meta:** `SPEC.md:13, 35, 44, 63, 70`, `import-flow.md:1, 42, 63`, `stories.yaml:23`, `sprint-status.yaml` (~414-420), `deferred-work.md:1310`, `standards.md:35-37`.

## Tasks & Acceptance

**Execution:**
- [x] `import.controller.ts` — `@Can('customer.write')`; rewrite docblock, both summaries, 403 copy; drop the unreachable 400 descriptions (the service's `!tenantId` guard stays as defence) — the audience changes.
- [x] `places.controller.ts` — `geocode` to `@Can('places.search')`; comment and summary — the controller's own permission, same audience.
- [x] `import-commit.service.ts` — role-aware `p_action` — the owner's log must not credit staff.
- [x] Comment-only: `places.service.ts`, `import-validate.service.ts`, `cors-options.ts`, `importApi.ts`.
- [x] Specs: `import.controller.qa.spec.ts`, `places.controller.geocode.spec.ts`, `import-commit.qa.spec.ts` — new permissions, owner allowed, employee/viewer/none and staff-without-company denied; the replay spec's plural staff string (`Fenzit staff imported 2 customers`) stays as shipped, with the noun singular at one.
- [x] `import-test.harness.ts` — `ownerUser(tenantId)` beside `staffUser`.
- [x] `adminApi.ts` — declare `tenant?: { id: string } | null`.
- [x] `adminBrowseLoaders.ts` — tab union, resolver, import branch carrying `countries` + `companyId: me.tenant?.id ?? null` — Jobs parity, one fetch per tab.
- [x] `AdminCustomersPage.tsx` — greeting + `Tabs` on both tabs; tiles and Add/Export only on the list tab; panel alone on import; failed branch keeps the strip.
- [x] Meta docs — SPEC scope, owner-refused constraint, owner-facing non-goal, per-staff budget line, audit decision; import-flow; stories; sprint-status; deferred-work; standards.
- [x] After owner confirmation: tests for the owner audit wording, loader `companyId`/tab fallback (fixture needs `tenant: { id }`), the page's tabs (no `/customers/page` on import), and the `?tab=` leave dialog.

**Acceptance Criteria:**
- Given an owner on Customers, then two tabs render (All Customers, Bulk Import) and the list tab is unchanged; the import tab has no tiles and no Add/Export.
- Given the Bulk Import tab, when it opens, then no `/customers/page` request is made and a `.xlsx`/`.csv` sheet is accepted.
- Given an owner submits a valid sheet, then the rows exist once in their own company and the audit reads `Imported N customers from a sheet` — checked through the staff dossier or `audit_log`.
- Given an employee or viewer, when they call `customers/import/validate`, `/commit` or `places/geocode`, then 403.
- Given staff on Inspect, when they import, then behaviour and the staff audit are unchanged.
- Given a staff member with no `X-Company-Id`, then 403 "Name the company with the X-Company-Id header".

## Implementation Notes

Route `full` (auto): two repos, more than five files, over 100 lines.

Accepted with reason: the tab union appends to `adminBrowseLoaders.ts` (995 lines, four pages' loaders), over the ~300-line rule; splitting it is unrelated work.

Accepted with reason: the panel's null-company branch says "select a company" with no picker here — unreachable while `/users/me` returns `tenant` for a company admin (`users.service.ts:624-632, 687-698`).

Existing guard assertions are wrong about the reversed requirement, so they are corrected with the code (CLAUDE.md:23); new behaviour tests wait for confirmation (CLAUDE.md:21).

UI audit (2026-11-29, on the live surface): Lighthouse accessibility 1.0, best
practices 1, SEO 1; no console errors; no horizontal overflow at 1256px; the
keyboard walk shows the console's 2px focus ring on every control. Fixed the
same day, in three web commits: the panel's h3 sat under the page h1 (a
screen-reader-only h2 closes the gap); the tab strip fell back to the UA focus
ring; a tab switch dropped the list's filters (tab links now carry the page's
other params, opt-in via `Tabs` `preserveSearch`); the import card sat 20px
below the tabs where the list's card sits at 40 (now one space-5); and
`LeaveDialog` was a div-backdrop modal (now a native `<dialog>` with
`showModal`, Escape and a backdrop click both answering "stay", Stay focused).
The two tabs' cards still differ (SectionCard's 3px top accent vs the page's
plain card) — accepted: Jobs' own tabs use SectionCard too, so changing it
re-skins the console. Owner follow-up: the picker and both sample downloads
now share one action row, and the sheet-wide phone country is a boxed
standalone field (it was half of a joined phone field, so its divider showed as
a stray vertical line) with a helper line under it. Mobile web was not visually
verified — this browser has no viewport emulation; the preview table scrolls
inside its own box, the tab strip scrolls sideways and the action row wraps.

Console shell (owner, 2026-11-29): the collapsed rail kept a faint expand icon
under the logo. At rest it is now icons only; the expand control appears on
hover or `:focus-visible` (not mouse-click focus), keeps its slot so nothing
shifts, and takes no pointer events while invisible (fenzit-web 553115a). A
touch screen, which has no hover, keeps it visible via `@media (hover: none)`.

Audit wording (owner decision, 2026-11-29, renegotiates the SPEC's confirmed decision): the staff wording keeps its shape — `Fenzit staff imported N customers` — with the noun singular at one (`1 customer`); an owner's run writes `Imported N customer(s) from a sheet`. Both carry `p_details.actor` = `staff` or `owner`, so the log is machine-readable without the prose.

## Review Triage Log

Four thorough lenses (blind-hunter, edge-case-hunter, verification-gap, intent-alignment) on the 1,301-line diff. Verdicts below; duplicates across lenses are grouped.

**Patched (13)**
- Staff audit string was no longer byte-identical at N=1 (my pluralisation) — kept the correct grammar and documented the rule; the replay spec's N=2 string is unchanged. [B1/E6/D6]
- Audit recorded the actor only in prose — `p_details.actor` now carries `staff`/`owner`. [B2/B18]
- 402 had no docs, no SPEC line and no FE copy, so a lapsed owner saw "Something went wrong" and would retry forever — added the response docs, the SPEC constraint and `SUBSCRIPTION_EXPIRED` in `errorMessages.ts` (screen-neutral wording, since the map is global). [B9/E5]
- Subscription-gate test read handler metadata only — now `getAllAndOverride` over handler and class. [E4]
- Owner's null-company note said "pick a company above" with no picker — neutral copy. [B7/E3/V-o1/D8]
- Dead `key={companyId}` and its impossible-case comment — removed. [B18]
- List-specific lede above the import panel — `PageHead` takes a per-tab lede. [D8]
- Test gaps: countries never rendered, `pageCalls >= 2` could pass on a double fetch, only validate's company header checked, loader failure path untested — all covered now (two countries, exact counts, validate+geocode+commit headers, loader tab-on-failure). [B15/V1/V2/D3]
- Docs: SPEC Why/Success signal/audit rule/402, import-flow owner branch + heading, stories retitled + owner story, sprint-status note, standards wording, plan checkbox and byte-identical line. [B4/B5/B6/B16/B17/D10]

**Rejected as false (3)**
- "A member's header is ignored is tested nowhere" — `jwt-auth.guard.spec.ts:375` proves it and runs in the 3,990. [B3]
- "The panel is absent while fed new inputs" — it is reused untouched by design; its props already accept `companyId: string | null` and `countries`. [B8]
- "The dropped 400 is still returned" — the guard refuses first, so 400 is unreachable over HTTP; the service throw stays as defence in depth. [B10]

**Accepted with reason (5)**
- `platformAdmin` as the actor discriminator: it is the only staff role; a platform admin who also owns a company is still staff. [B2/D7]
- Filters reset on tab switch: Jobs parity — the console's `?tab=` contract rebuilds the address. [E2]
- Failed branch has no `<h1>` and list-specific copy: Jobs parity, and the import tab cannot fail because `loadCountries` swallows its errors. [B12/E1]
- `tenant` absent vs null untested: `me.tenant?.id ?? null` is the same expression for both. [B14]
- End-to-end token path has no automated test: replaced by a live check against the deployed API with the owner's own token (validate, geocode, preview), which the stubbed suites cannot prove. [D1/D2]

## Design Notes

The owner's company id is already on the wire: `/users/me` returns `tenant.id`, and the guard ignores a member's header. The loader hands the panel the real id, so `companyScopedHeaders` and the API need no change.

Labels follow existing words: "All Jobs" → "All Customers"; holidays' "Bulk Upload" → "Bulk Import" (the mockup's wording).

## Verification

**Commands:**
- `cd workspace/core/backend/fenzit-be && bunx jest src/customers/import src/places --silent`
- `cd workspace/core/backend/fenzit-be && bun run typecheck && bunx eslint <changed files>`
- `cd workspace/core/frontend/fenzit-web && bun run typecheck && bun test src/pages/AdminCustomersPage.test.tsx`

**Manual checks:**
- Owner: upload, fetch a location, submit; rows appear on All Customers.
- Audit: read the staff dossier or `audit_log` — the owner console has no audit page.
- Staff: Inspect Person import unchanged.
