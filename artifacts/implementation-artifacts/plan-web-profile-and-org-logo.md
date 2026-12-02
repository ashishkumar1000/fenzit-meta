---
title: 'Settings → Profile, self-service details, and the organisation logo'
type: 'feature'
ticket: 'SPEC-web-profile-and-org-logo'
created: '2026-12-02'
status: 'review'
route: 'full'
route_source: 'pinned'
review: 'adversarial plan review 2026-12-02 — 21 findings triaged and folded'
review_source: ''
lenses_ran: ['adversarial']
review_loop_iteration: 1
context:
  - 'artifacts/specs/spec-web-profile-and-org-logo/SPEC.md'
  - 'artifacts/specs/spec-web-profile-and-org-logo/edge-cases.md'
  - 'artifacts/implementation-artifacts/brainstorm-web-profile-and-org-logo-2026-12-02.md'
  - 'workspace/core/frontend/fenzit-web/CLAUDE.md'
---

## Intent

**Problem.** The console's Settings page has one tab, Employee app, and only owners can open it. A person cannot correct their own details from the web console at all — not their name or photo, not their date of birth or family names. The phone number, employee code and role are read-only by design but are never shown together as "your account", and the company's own facts (name, address, UPI, GSTIN) exist in the database with almost no write path and no display. The product also has no organisation logo: reports carry the Fenzit mark only, so the company can never look like itself.

**Approach.** Add Profile as a Settings tab and open Settings to every console role. The page is built as five zones by need: an identity hero (photo, name, role, employee code, company), "Your details" (name, email), locked account facts (phone, code, role, status, company, joined), personal details with a collapsed read-only payroll sheet (PAN/PF/UAN/bank), and an owner-only Organisation area (brand logo with a sidebar preview, then company name/address/UPI/GSTIN/business types). Reuse carries the build: profile reads ride `GET /users/me`, profile writes extend `PATCH /users/me`, company writes extend `PATCH /company`, photos reuse the app's existing presigned upload endpoints, and the logo adds the same two-phase pair. R2 CORS now lets the browser use that flow directly. The organisation logo also renders in the console sidebar so the stored logo has a visible home from day one.

**Owner decisions (2026-12-02).** Profile for every console role; self-edit personal fields only (PAN/PF/UAN/bank stay owner-managed); email editable with uniqueness; logo in the Profile tab and the console sidebar; company name, address and UPI editable too.

## Boundaries & Constraints

**Always:**
- Self routes read the caller from the token; no `userId` parameter on `GET/PATCH /users/me/employment`.
- The self-employment DTO contains exactly six fields: `dateOfBirth`, `fatherName`, `motherName`, `spouseName`, `designation`, `department`. The global whitelist pipe strips anything else — a tampered `pan` or `bankAccountNumber` must never reach the write.
- Reuse the member employment rules (`buildEmploymentUpdate`, `writeEmploymentInTx`, `readEmploymentInTx`, `isOldEnough`) so one source owns dates, age, clearing and column names.
- Company writes keep `@Can('company.manage')`; the logo write is the same permission.
- Images: PNG/JPEG only, 2 MB or less, magic-byte sniffer in one shared helper, R2 keys under `logos/<tenantId>/` and `avatars/<userId>/`, old object deleted only after the row is saved.
- Presigned read URLs for `logoUrl` / `avatarUrl`, minted per read; never a public bucket URL.
- Audit rows name action and changed field names, never values (no PAN, DOB, bank, no image bytes).
- Every card has loading, empty, error and save states; CSS Modules with a paired `.module.css`; tokens only; lucide icons; plain-English sentence case; 360/390/768/1280 verified; keyboard reachable with visible labels.
- Backend first: migration + endpoints before the console uses them.

**Never:**
- No new stored procedures/functions. One additive migration (`tenants.logo_key` + shape CHECK).
- Never expose `employeeCode`, `role`, `status`, `joinDate` or `company` as writable self fields; they are displayed, not disabled inputs that post.
- Never validate images by the client's declared content type alone.
- Never let a member read or write another company's logo or employment row.
- No change to the existing two-phase avatar endpoints the mobile app uses.
- No report-PDF or mobile-app work in this plan.

**Supersession:** none.

**Deferred (ledgered with this plan as owner):**
- Organisation logo in report PDF headers and the mobile app header — the stored key and read API are the foundation; name the follow-up story when the logo is live.
- Self-service PAN/PF/UAN/bank and an approval queue — owner chose personal-only on 2026-12-02.
- `users_update_own` RLS column scoping — defence-in-depth follow-up; the service layer is the validated path today.

## I/O & Edge-Case Matrix

The full matrix lives in `artifacts/specs/spec-web-profile-and-org-logo/edge-cases.md` (34 cases). The ones that shape the code:

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Owner opens Settings | owner, no tab | Employee app tab (unchanged default); Profile second | n/a |
| Employee opens Settings | member role | Profile tab only; no app-module call | Hand-typed `?tab=employee-app` redirects to Profile |
| Staff opens Settings | platform admin, no company | Profile + locked facts; no work/org card | No tenant reads |
| Email taken | PATCH email owned by another | Nothing written | 409 `EMAIL_TAKEN`, field message, form kept |
| Tampered self body | body carries `pan`, `bankAccountNumber` | Stripped; stored values returned | No 422, no write |
| DOB one day under 14 | `dateOfBirth` | Refused | 422 with the age rule |
| Logo wrong type | SVG renamed `.png` | Nothing stored | 422 "PNG or JPG only" (magic bytes) |
| Logo too large | 2.1 MB | Nothing stored, old logo intact | 422 "2 MB or smaller" |
| Member tries logo | member token | 403 | Nothing written |
| Offline save | network failure | Form values kept, inline error | Retry works |

## Code Map

**Reuse decisions (2026-12-02, owner direction "use existing API / reuse code"):**

| Need | Existing asset reused | New surface |
|---|---|---|
| Read my profile | `GET /users/me` (already on every console load, 30 s identity cache) | `employment` block + `tenant.logoUrl` on the same response |
| Save identity / work details | `PATCH /users/me` | email + six personal employment fields on the same DTO |
| Save company details | `PATCH /company` (`@Can('company.manage')`) | companyName / address / upiVpa on the same DTO |
| Employment rules | `buildEmploymentUpdate`, `writeEmploymentInTx`, `readEmploymentInTx`, `isOldEnough` | — |
| Company read | `CompanyService.getCompany`, `TenantSummary`, business types | `logoUrl` |
| Web file upload | the mobile app's two-phase presigned flow (`upload-url` → browser `PUT` → confirm); a shared `uploadToPresignedUrl` helper mirrors the app's | one confirm intent per image |
| Web UI | `Tabs`, `SectionCard`, `TextInput`, `Button`, `Avatar`, `Badge`, `toastStore`, `settle`, `messageForError`, `MASTER_RECORD_FIELDS`, `fmtPhone`, `fmtDay` | Profile cards, logo field |
| Server image validation | `AvatarService` prefix/size check, avatar size/mime constants, `StorageService` | shared `confirmImageUpload` + logo confirm |

**Infrastructure (done 2026-12-02):** R2 bucket `fenzit-storage` gained a CORS policy — origins `https://fenzit.com`, `http://localhost:5173`, `http://localhost:4173`; methods `PUT`, `GET`, `HEAD`; allowed header `content-type`; exposed `ETag`, `Content-Length`; preflight cached 1 hour. Verified by re-reading the policy. No proxy body, no new parser, and the browser now uses the same presigned flow as the app.

### `fenzit-be` (deploy first)

- `supabase/migrations/20261202000002_tenant_logo_key.sql` — `alter table public.tenants add column logo_key text` + `tenants_logo_key_check` (`^logos/<uuid>/<uuid>\.(jpg|png)$`). Additive; applied to Fenzit-dev and Fenzit-Be.
- `src/common/uploads/image-upload.ts` (new) — `IMAGE_MAX_BYTES` (2 MB), `IMAGE_MIME_TO_EXT`, `IMAGE_UPLOAD_TTL_SECONDS`, `sniffImage(bytes)`, and `confirmImageUpload(storage, { key, keyPrefix })`: prefix ownership, R2 metadata (size/type), a 12-byte ranged read for magic bytes, object delete on refusal. `avatar.constants.ts` re-exports the `AVATAR_*` names from it so the avatar DTO, mobile contract and logo rule cannot drift.
- `src/storage/storage.service.ts` — add `getObjectHead(key, bytes)` (a `GetObjectCommand` with `Range: bytes=0-11`) beside the existing presign/head/delete methods.
- `src/users/avatar.service.ts` — `confirmUpload` delegates to `confirmImageUpload`; the two-phase routes and response shape are unchanged, so the app keeps working and the web starts using them.
- `src/users/dto/update-profile.dto.ts` — `name` optional, add optional nullable `email` (`IsEmail`, trim, lowercase, 254 max) and the six personal employment fields (`dateOfBirth`, `fatherName`, `motherName`, `spouseName`, `designation`, `department`) with the owner DTO's validators; share the length limits from `employment-rules.ts` rather than copying numbers.
- `src/users/users.service.ts`
  - `getMyProfile`: the membership select gains `date_of_birth, father_name, mother_name, spouse_name, designation, department, join_date, pan, pf_account_number, uan_number, bank_name, ifsc_code, bank_account_number`; `UserProfileBase` gains `employment: EmploymentView | null`; `TenantSummary` gains `logoUrl` (presigned next to the existing avatar presign).
  - `updateMyProfile`: collects present keys; requires at least one; when any employment field is present, requires a tenant + membership and runs one `PgPoolFactory.withTransaction` that updates `public.users` and calls `writeEmploymentInTx`; maps `users_email_key` 23505 → 409 `EMAIL_TAKEN`; writes one best-effort audit row (`user.profile_update`, changed field names only) and returns `getMyProfile`.
- `src/users/users.controller.ts` — no new routes; the existing avatar endpoints are reused as they are.
- `src/company/dto/update-company.dto.ts` — add optional `companyName`, `address`, `upiVpa` (trim; null/empty clears address/UPI; name can never be blank).
- `src/company/company.service.ts` — summary gains `logoUrl`; extended update writes present keys and audits `company.details_update` with changed field names.
- `src/company/company-logo.service.ts` (new) — the same two-phase shape as `AvatarService`: `requestUpload(user, dto)` keys `logos/<tenantId>/<uuid>.<ext>`; `confirmUpload(user, key)` checks the prefix `logos/<tenantId>/`, runs `confirmImageUpload`, saves `logo_key`, deletes the old object, audits `company.logo_update`; `remove(user)` clears the key, deletes the object best-effort, audits `company.logo_remove`.
- `src/company/company.controller.ts` — `POST /company/logo/upload-url`, `PUT /company/logo`, `DELETE /company/logo` (all `@Can('company.manage')`).
- `src/company/company.module.ts` — import `StorageModule`; provide `CompanyLogoService`.
- Tests (after owner confirmation): `users.service.spec.ts` (partial update, email conflict, personal-field whitelist, age, clear, audit), `company-logo.service.spec.ts` (prefix ownership, size/type/magic-byte refusal + object delete, replace deletes the old key, remove, presign), controller guards.

### `fenzit-web` (after the backend deploys)

- `src/features/admin/settings/settingsTabs.ts` (new) — `tabsFor(role)`: owner `[employee-app, profile]`; member/staff `[profile]`; `resolveTab(role, url)`.
- `src/features/admin/settings/settingsLoaders.ts` — load for every role; Profile reads ride the identity read already fetched by `loadMe`; employee-app slice for owners only; redirect a non-owner `?tab=employee-app`; action intents `profile-identity`, `profile-work`, `profile-company`, `profile-avatar`, `profile-logo`, `profile-logo-remove` beside the existing module saves. Owner gate stays inside the company intents.
- `src/features/admin/settings/settingsApi.ts` — `saveMyProfile` (one `PATCH /users/me` for identity and work), `uploadMyAvatar` (reuses the existing avatar upload-url + confirm endpoints), `updateCompanyDetails` (`PATCH /company`), `uploadCompanyLogo` (logo upload-url + confirm), `removeCompanyLogo`, and one shared `uploadToPresignedUrl(uploadUrl, file)` that `PUT`s the file with its exact content type.
- `src/features/admin/settings/ProfileTab.tsx` + `.module.css` — the identity hero, the four cards and their states.
- `src/features/admin/settings/ProfileIdentityHero.tsx`, `ProfileAccountFacts.tsx`, `ProfileWorkCard.tsx`, `ProfileBrandCard.tsx`, `ProfileCompanyCard.tsx`, `LogoField.tsx` + paired `.module.css` — each under ~300 lines.
- `src/pages/AdminSettingsPage.tsx` — role-aware tab strip, per-tab lede, Profile render, existing override sheet untouched.
- `src/pages/AdminPage.tsx` — an org row in the brand block (logo + company name) for users with a logo; falls back to today's mark.
- `src/features/admin/adminLoader.ts` — Settings in the member and staff sections; layout data gains `companyName` / `companyLogoUrl`.
- `src/features/admin/adminApi.ts` — `CurrentUser` gains `avatarUrl`, `employment`, `tenant.companyName`, `tenant.logoUrl`.
- `src/features/admin/identityCache.ts` — invalidate after a name/photo save so the sidebar chip and org row refresh.
- `src/utils/errorMessages.ts` — `EMAIL_TAKEN`, image refusals; no new `NOT_A_MEMBER` code (staff simply has no employment block).
- Tests (after owner confirmation): loader role/tab matrix, action refusals, locked facts, file type/size checks, sidebar fallback.

## Tasks & Acceptance

**Execution order:** BE migration → BE endpoints → deploy/verify BE → web loader/tab plumbing → web cards → Stitch + Sally conformance → owner walkthrough → tests → `/bmad-code-review` → commit consent.

**Backend**
- [ ] Apply the additive migration to Fenzit-dev and Fenzit-Be; record both.
- [ ] Shared image upload helper (size/mime/magic bytes + prefix check) + `StorageService.getObjectHead`; avatar confirm delegates to it.
- [ ] `GET /users/me`: employment block + tenant `logoUrl`.
- [ ] `PATCH /users/me`: optional name/email + six personal fields, one transaction, 409 `EMAIL_TAKEN`, audit; strips PAN/bank/code.
- [ ] `PATCH /company` extended with name/address/UPI + audit.
- [ ] `POST /company/logo/upload-url`, `PUT /company/logo`, `DELETE /company/logo` + `logoUrl` on company and tenant summaries; the web reuses the existing avatar upload endpoints unchanged.
- [ ] typecheck, lint, run the BE unit suites touched.

**Web**
- [ ] Settings reachable by all roles; role-shaped tabs; non-owner owner-tab redirect.
- [ ] Profile tab: identity hero, your details, locked account facts, personal details + payroll disclosure, brand card, company card.
- [ ] Photo and logo upload through the presigned flow (one shared `uploadToPresignedUrl`).
- [ ] Sidebar org row with graceful fallback.
- [ ] Loading skeletons, inline errors, empty states, responsive at 360/390/768/1280.
- [ ] Stitch screens applied, Sally conformance pass, modern-web-guidance guides honoured.
- [ ] typecheck, lint, `bun run check:styles`, build.

**Design**
- [x] UX contracts written: `artifacts/planning-artifacts/ux-designs/ux-fenzit-2026-12-02-web-profile/{DESIGN,EXPERIENCE}.md`.
- [x] R2 CORS configured and verified for `fenzit.com` + local dev origins.
- [x] Stitch v2 screens generated from the UX contracts (desktop + mobile).
- [ ] Sally (`bmad-agent-ux-designer`) reviews the built screen against the two spines and the console tokens; findings applied in the same pass.
- [ ] Modern Web Guidance: `forms`, `accessible-error-announcement`, `validate-input-after-interaction` retrieved and applied; `### Modern Web Guidance` disclosure in the delivery reply.

**Acceptance Criteria**
- Given an employee signing in to the console, when Settings opens, then only the Profile tab renders, with name/photo/email editable, phone/code/role/status/company/joining date locked, and personal work fields editable.
- Given a tampered profile body carrying `pan` or `bankAccountNumber`, when it is saved, then those columns are unchanged and the stored values come back.
- Given the owner uploading a 2 MB PNG logo, when the save completes, then the Profile card and the console sidebar show it, and reloading keeps it; removing it falls back to the Fenzit mark.
- Given an email already linked to another account, when it is saved, then nothing writes and the error appears under the field in plain English.
- Given a 360 px viewport, when the Profile tab is open, then there is no horizontal scroll and every control is reachable by keyboard.

## Design Notes

- UX contracts: `artifacts/planning-artifacts/ux-designs/ux-fenzit-2026-12-02-web-profile/DESIGN.md` (tokens, components, do/don't) and `EXPERIENCE.md` (IA, copy, states, flows, accessibility). They are the design authority for this story; the plan follows them.
- The page is five zones ordered by need: identity hero → your details → locked account facts → personal details (+ payroll disclosure) → organisation (brand, then company details). The person's identity comes before any form; company settings are visibly separated.
- Editable and locked never look alike: editable fields are inputs in white cards with a per-card Save; locked facts are a sunken metadata sheet with one "Managed by your company admin" line; payroll is a native `<details>` that names its contents and read-only state in the summary.
- Photo and logo save on pick (own resource, own endpoint) with an instant local preview, a quiet progress state, and the server value as the final truth — the same pattern the mobile Edit profile already uses for photos.
- The brand card shows a miniature sidebar preview, so the owner sees the real effect of the logo before leaving the page.
- Stitch references (project `15998304099482453880`, design system `Fenzit Operations Console`):
  - final shipped-copy desktop: `projects/15998304099482453880/screens/d4e0acc59ca44130ad17ef35309507bf` — "Settings — Profile".
  - v2 desktop (from the UX spines): `projects/15998304099482453880/screens/d44605d1b0d64095863cd1eb29f818f2` — "Settings — Profile".
  - v2 mobile: `projects/15998304099482453880/screens/d0bd05158dc442258b313b7f7c2bf329` — "Settings — Profile (Mobile)".
  - v1 screens kept for comparison: `.../screens/af46caffc95e4773bf94d4b6636bf823`, `.../screens/5c35c1dde9b745149738866fa2804a0d`.
- The repo's tokens and CSS Modules win where a Stitch screen differs; the screen is the layout reference, not a source of colours or spacing.
- Responsive: single column under 720 px (hero, fields, sheets all stacked); two-column field grid at 720 px+; sheets go two-column at 560 px+; the sidebar org row collapses with the rail.

## Review Triage Log

Adversarial plan review 2026-12-02 (fresh context, read-only) returned 21 findings. Triage (patched during the build unless marked):

| # | Finding | Route | What changed |
|---|---|---|---|
| 1 | Email edit bypasses `/auth/email/link` write-once + anti-enumeration cap | patched (owner decision) + ledger | Owner chose an editable email; uniqueness is enforced (`EMAIL_TAKEN`), lowercase/trim/max at the DTO. The per-user taken-answer cap is ledgered for the email-login go-live gate. |
| 2 | `EMAIL_TAKEN` / `NOT_A_MEMBER` did not exist | patched | Both `EMAIL_TAKEN` and `IMAGE_INVALID` added to `ErrorCode` and mapped in `errorMessages.ts`; `NOT_A_MEMBER` dropped (staff simply gets `employment: null`). |
| 3 | `putObject` already existed with another signature | patched | No storage write was added; the presigned flow is reused as-is. |
| 4 | Image refusals would read generic copy | patched | `IMAGE_INVALID` code + the exact sentence in the web map. No 413 path exists (browser uploads straight to R2). |
| 5 | `companyName: null` → 500, no max length, non-atomic | patched (atomicity accepted) | Service refuses a null/blank name (422); DTO caps name 120 / address 500 / UPI 100; scalar fields save in one update. The business-types + scalar split is the shipped shape — ledgered. |
| 6 | Employment DTO rule constants were module-local | patched | `EMPLOYMENT_FIELD_MAX` exported from `employment-rules.ts`; both DTOs read it. |
| 7 | Web employment contract stale | accepted + ledger | The Profile card uses labels only, not the stale generated limits. Ledgered for the next contract sync. |
| 8 | Joining date had no source | patched | `employment.joinDate` rides `GET /users/me`; the locked facts read it. |
| 9 | A cleared date input posts `""` | patched | The work action maps every blank (including the date) to `null`; unit-tested. |
| 10 | Audit path ambiguous | patched | Post-commit `write_audit_row`, failures logged and swallowed — the same semantics as the owner's employment save. |
| 11 | Identity cache only invalidated on name/photo | patched | Every profile/company/logo/avatar success invalidates it. |
| 12 | Business-type catalog had no client | patched | `fetchBusinessTypes` reads the existing `GET /business-types`; loaded for owners, degrading to the saved set. |
| 13 | No broken-image fallback | patched | Photo, logo well and sidebar row each fall back to initials/Fenzit mark on `onError`. |
| 14 | 403 could be treated as a dead session | patched | Company/logo intents use `requireConsoleRole(["owner"])` first (redirect); a later 403 is shown, never logged out. |
| 15 | Older backend silently strips new company fields | accepted + ledger | Backend-first ordering; the table echoes unchanged values on reload. Ledgered with its trigger. |
| 16 | Staff company edits unaudited | accepted + ledger | Out of this story's surface (`auth.service.updateCompanyAsStaff`); ledgered. |
| 17 | Copy claimed GSTIN/UPI/state reach payroll | patched | Copy now names only company name + address for reports/payslips; the state fact says it was set at company creation. |
| 18 | Concurrent logo replace could orphan the loser's object | patched | Conditional update on the old key; zero rows deletes this upload's object. Unit-tested. |
| 19 | Action read `moduleKey` before intent branches; file would exceed 300 lines | patched | Profile intents dispatch first; profile loader/action live in `profileAction.ts`; `settingsLoaders.ts` stays under the limit. |
| 20 | Migration placeholder regex / duplicated constants / RLS note | patched | Real UUID regex applied to both projects; one shared image constants file; the `tenants` write uses the service role (no RLS policy needed). |
| 21 | Upload inherits the 30 s `apiFetch` timeout | patched | The presigned PUT uses `FILE_TIMEOUT_MS`. |

## Owner Review — 2026-12-02

- Every console role gets the Profile tab; the owner keeps Employee app as the default tab.
- Self-edit: name, photo, email, date of birth, family names, designation, department. PAN, PF, UAN and bank are visible with "Ask your admin".
- The organisation logo is set in Profile → Brand and appears in the console sidebar.
- R2 CORS configured and verified (`fenzit.com` + local dev origins) so the browser reuses the app's presigned upload flow.
- No commits made: both repos are left uncommitted for the owner's review.

## Cross-repo handoff

1. `fenzit-be`: migration + endpoints merge and deploy first.
2. `fenzit-web`: loader/tab, cards, sidebar after the backend is live.
3. Tests in both repos after the owner confirms on the live server.

## Code Review

### 2026-12-02

Thorough run (7 lenses over both repos: blind hunter × backend/web-TS/web-CSS, edge-case hunter × backend/web-TS, verification gap × backend, intent alignment over the whole change). The diff was 5,456 lines, split into backend 1,904 / web TS 2,294 / web CSS 1,258. Findings triaged into patches (applied), deferrals (ledgered) and rejections.

- [x] [Review][Patch] Staff with no company could never save their name/email — the details form always posted six blank employment fields, which the backend reads as an employment write and refuses without a company. Now only fields the form actually rendered are sent.
- [x] [Review][Patch] `GET /users/me` employment mapping and `tenant.logoUrl` were asserted nowhere; a swapped mapping or a dropped `logo_key` in the select would have shipped green. Added assertions plus the select-column pins.
- [x] [Review][Patch] `PATCH /company` (company name/address/UPI writes, blank-name refusal, audit) had no test file at all. Added `company.service.spec.ts`.
- [x] [Review][Patch] `PUT /users/me/avatar` had no spec, so the prefix check that stops one person confirming another's upload was untested. Added `avatar.service.spec.ts`.
- [x] [Review][Patch] The three logo routes' permissions were never exercised; a lost `@Can` would open company writes to every member. Added a `company.controller.spec.ts` permission table.
- [x] [Review][Patch] The logo confirm's read-failure and write-failure branches (delete the upload, throw 500) were unreachable in tests. Added both, plus the remove-race case.
- [x] [Review][Patch] A lost logo-confirm race answered 200 with the winner's logo. Now 409 `IMAGE_UPLOAD_STALE`; the web maps it to plain English.
- [x] [Review][Patch] Removing the logo cleared `logo_key` unconditionally from a stale read, so it could erase a logo saved in between. Now conditional on the key it read.
- [x] [Review][Patch] `users.updated_at` was never written (no trigger on that table), unlike the `tenants` writes in the same diff. Now set in the update.
- [x] [Review][Patch] A `null` name passed `@IsOptional` and cleared the display name. Now refused.
- [x] [Review][Patch] A failed magic-byte read was treated as bad bytes, deleting a valid upload. Now a 500 that keeps the object; only genuinely wrong bytes delete.
- [x] [Review][Patch] A logo-signing outage turned `GET /users/me` and `GET /company` into 500s. Now costs the logo only.
- [x] [Review][Patch] The shared image gate guessed the type from a `.png` suffix and classified everything else as JPEG. Now derived from `IMAGE_MIME_TO_EXT`, unknown suffixes refused.
- [x] [Review][Patch] The sidebar company logo and user chip latched "broken" forever, so a new upload would not appear until reload — the exact bug the owner reported. Both now key the fallback on the failing URL.
- [x] [Review][Patch] A failed logo upload left the local blob preview on screen, showing a logo that was never saved; the Remove control also vanished for a logo whose link had expired. Both fixed.
- [x] [Review][Patch] The owner's Profile was unreachable while the Employee-app settings read failed (the tab strip rendered only on success). The strip now renders from the role read.
- [x] [Review][Patch] "Saved." ink used `--color-success` (fails AA at 11px) where the repo's done-state token is `--color-status-done-fg`; "Not added" used the disabled ink for real content.
- [x] [Review][Patch] The locked-facts caption sat in a grid cell instead of spanning it, the hero's border was the same colour as its own background, and the mobile hero dropped the owner's employee-record link. All fixed.
- [x] [Review][Patch] Touch feedback: the upload overlay was hidden under `any-hover: none` even while saving, and the hero action had no coarse-pointer size. Fixed.
- [x] [Review][Patch] A failed business-type catalog with nothing saved blocked the whole company save; the cap of ten was unknown to the UI, so the eleventh chip failed the save after the fact. Both fixed.
- [x] [Review][Patch] The payroll sheet suppressed the native marker with no replacement, so nothing suggested it opened. Added a chevron.
- [x] [Review][Patch] The R2 PUT ignored the caller's abort signal and reported every failure as "Something went wrong."; a renamed business-type field crashed the card. Fixed.
- [x] [Review][Patch] `docs/api-contracts.md` still described `PATCH /users/me` as `{ name }`, with no logo routes, no `employment` block and no `PATCH /company`. Updated, with the controller summary and the `EmploymentView` comment that said it never rides `/me`.

- [x] [Review][Defer] Email self-service skips verification and the anti-enumeration cap — deferred: needs a verify-then-swap flow, out of this story's scope.
- [x] [Review][Defer] `EMAIL_TAKEN` and `DUPLICATE_RESOURCE` mean one thing on two endpoints — deferred: nothing breaks; pick one at the next email change.
- [x] [Review][Defer] A non-active membership can still write its own employment fields — deferred: needs an `active` guard plus invited/removed tests.
- [x] [Review][Defer] The presigned PUT does not pin `ContentLength`, and abandoned uploads are never swept — deferred: needs an R2 lifecycle rule.
- [x] [Review][Defer] The tenant-logo CHECK enforces key shape, not tenant ownership — deferred: the service prefix check is the real guard.
- [x] [Review][Defer] Audit `changed_fields` mixes column names with present-but-unchanged keys — deferred: next audit-path change.
- [x] [Review][Defer] The success line can be dropped by the card remount key — deferred: low harm, the save did happen.
- [x] [Review][Defer] No way to remove one's own photo; statutory identifiers shown unmasked — deferred: needs a DELETE route and a masking decision.

Rejected (9): the dot grid breaks the design system's "no gradients/textures" rule — the owner asked for the pattern by name on 2026-12-02 and approved two strengthening rounds, so the rule is overridden here, not overlooked; `.workspaceInitials` has no style — refuted, the wrapper already sets the size and weight (a hook was added anyway); the navbar "Settings" name collides with "App Settings" — refuted, the labels are distinct and the nav is unchanged by this diff; `initialsOf` is implemented three times — merged only when a fourth caller appears; `ROLE_LABELS` and `ROLE_CAPTION` capitalise differently — pre-existing; `exitDate` is unused — leaving a company is not part of this story; no confirm dialog on logo removal — one-click removal is what the owner approved live; removing `prefers-reduced-motion` blocks — `global.css` already disables all transitions, so neither block was wrong, just redundant; the hero name truncates with no title — it wraps on narrow screens now.
