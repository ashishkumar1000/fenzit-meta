---
id: SPEC-web-profile-and-org-logo
companions:
  - edge-cases.md
  - ../../implementation-artifacts/brainstorm-web-profile-and-org-logo-2026-12-02.md
  - ../../implementation-artifacts/plan-web-profile-and-org-logo.md
sources: []
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate.

# Settings → Profile, self-service details, and the organisation logo

## Why

**A pain to solve.** A person's own facts are spread across pages nobody owns. The web console can show an employee's master record to an owner, but the person cannot correct their own name, photo, date of birth or family names anywhere in the console. The mobile app has a small Edit profile (name, photo, GSTIN, business types), which is not where a person sits when they are working in the console, and it has no employment fields at all. The employee code, phone number and role are read-only by design but appear nowhere together as "your account". Meanwhile the company has a name, address, UPI and GSTIN in the database, but the console never shows them and there is no logo anywhere in the product — reports carry the Fenzit mark, payslips and export headers have no way to carry the company's own identity.

The Settings section already exists with one tab (Employee app, owner only). This feature adds the second tab the owner asked for — Profile — and makes Settings reachable by every console role, so a person can correct their own details at any time. It also gives the organisation a logo with one owner-set home, and surfaces the company facts that already exist.

## Capabilities

- **CAP-1**
  - **intent:** Every signed-in console user can open Settings → Profile.
  - **success:** The Settings nav item appears for owner, member (employee/viewer) and Fenzit staff; the page opens on Profile for non-owners and on Employee app for owners; the Employee app tab remains owner-only and a hand-typed `?tab=employee-app` by another role lands on Profile.
- **CAP-2**
  - **intent:** A person updates their own photo, display name and email through the profile endpoint they already have.
  - **success:** `PATCH /users/me` saves name and email alongside the existing name-only contract; a save shows the new value after reload; the photo replaces the old one; an email already linked to another account is refused with a plain-English message and nothing is written.
- **CAP-3**
  - **intent:** A company member updates their own personal work details through the same profile endpoint.
  - **success:** Date of birth, father's name, mother's name, spouse's name, designation and department save as part of `PATCH /users/me` and persist; an under-14 date of birth is refused; the owner's existing employment dialog reads the same values and can still override them; the values ride `GET /users/me` (no second read endpoint).
- **CAP-4**
  - **intent:** Locked facts always appear, visibly disabled, with the reason they cannot be changed.
  - **success:** Phone number, employee code, role, status, company and joining date are shown as locked rows for the person they belong to; no request can change them through the profile; a tooltip or helper line says who can.
- **CAP-5**
  - **intent:** Statutory and bank details stay owner-managed but the person can see what is on record.
  - **success:** PAN, PF account, UAN, bank name, IFSC and account number appear read-only with "Ask your admin to change this"; the self-save endpoint ignores them even when a tampered body sends them.
- **CAP-6**
  - **intent:** The owner sets, replaces and removes the organisation logo, which then appears in the console.
  - **success:** A PNG or JPEG of 2 MB or less uploads, previews in the Profile tab and shows in the console sidebar for that company's users; replacing it shows the new image without a hard refresh; removing it falls back to the Fenzit mark; a wrong type or oversized file is refused before and after the upload with the same plain-English rule.
- **CAP-7**
  - **intent:** The owner corrects the company facts that already exist, and sees what they are used for.
  - **success:** Company name, address, UPI and GSTIN save and persist; GSTIN keeps its existing format rule; business types stay selectable; the state code is shown read-only as a fact set when the company was created.
- **CAP-8**
  - **intent:** Every write is safe and traceable.
  - **success:** Profile writes act only on the caller's own rows; company writes require the company-admin permission; the logo and employment saves write an audit row naming the actor, action and changed field names (never PAN, DOB, bank values or the image bytes); presigned read links are short-lived; no client can read another company's logo or employment record through these routes.
- **CAP-9**
  - **intent:** The tab behaves on every screen and connection.
  - **success:** Loading skeletons, inline errors, retry, and empty states exist for each card; the page works at 360, 390, 768 and 1280 px with no horizontal scroll; every control is reachable by keyboard and has a visible label; the phone and locked rows are announced as text, not empty inputs.

## Constraints

- **Reuse before invention.** The profile read is `GET /users/me` (already fetched on every console load and cached for 30 s); the profile write is `PATCH /users/me` (extended, not replaced); company details are `PATCH /company` (extended). Photos reuse the mobile app's existing two-phase presigned endpoints unchanged (`POST /users/me/avatar/upload-url` → browser `PUT` → `PUT /users/me/avatar`). The organisation logo adds the same two-phase pair (`POST /company/logo/upload-url`, `PUT /company/logo`) plus `DELETE /company/logo`. R2 CORS was configured on `fenzit-storage` for `https://fenzit.com` (and the local Vite origins) on 2026-12-02, so the browser uploads directly to storage with a presigned URL — no proxy body and no bucket policy surprise later.
- **One write path per row.** `PATCH /users/me` writes the `users` row and the caller's `memberships` personal columns in one PostgreSQL transaction, reusing `buildEmploymentUpdate` and `writeEmploymentInTx`; no second self-employment endpoint.
- **No service keys or secrets in the browser.** The web app calls fenzit-be directly with the signed-in token; uploads are validated again on the server.
- **Phone number, employee code, role, membership status, joining date and company are never self-editable.** The backend refuses them by not accepting them: the self DTO contains only the allowed fields, and the global validation pipe strips the rest.
- **Email is one per person.** Lowercase on save; a duplicate is a 409 with a stable code; clearing is allowed because the column is nullable and phone is the identity.
- **Images:** PNG or JPEG only, 2 MB or less. The browser uploads with a presigned PUT bound to the declared content type; the confirm step re-checks R2 metadata (size, type) and the file's magic bytes before the key is saved, and deletes the object on any refusal. Stored in R2 under `logos/<tenantId>/<uuid>.<ext>` for the company and `avatars/<userId>/<uuid>.<ext>` for a person. The replaced object is deleted after the row is saved; a failed delete is logged, never thrown.
- **Read links:** brand logos and avatars are served as short-lived presigned URLs minted per profile read, never public object URLs.
- **Audit:** `company.logo_update`, `company.logo_remove`, `company.details_update` and `user.employment_self_update` write rows through the existing audit path with changed field names only.
- **No new stored procedures or functions.** One additive migration adds `tenants.logo_key` and its shape CHECK; every write is plain SQL inside NestJS.
- **Backend first.** The migration and endpoints deploy before the web console uses them; the console's Profile tab treats a 404 as "the server is older" with its own copy.
- **House UI rules.** CSS Modules with a paired file, design tokens only, lucide icons, plain-English sentence-case copy, mobile first and responsive, loading/error/empty states, no `useEffect` data fetching.
- **Modern Web Guidance:** `forms`, `accessible-error-announcement` and `validate-input-after-interaction` guides apply (retrieved at plan time; IDs recorded in the plan). Baseline Widely available features only; no polyfill beyond the guide's own fallback.
- **Terminology:** user-facing copy says Employee, never Technician.

## Out of scope (recorded as decisions)

- Organisation logo in report PDF headers and the Fenzit mobile app: the stored key and read API are the foundation; those surfaces are a follow-up story.
- Self-service PAN/PF/UAN/bank edits and an owner approval queue for them: owner chose "personal only" on 2026-12-02.
- Self-service skills: the mobile app's copy that says an employee can add skills is ahead of the product; out of this SPEC.
- Restricting the `users_update_own` RLS policy to specific columns: a defence-in-depth follow-up, because the service layer is the validated write path today.
