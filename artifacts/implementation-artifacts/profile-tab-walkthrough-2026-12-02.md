# Profile tab + organisation logo — owner walkthrough

- Date: 2026-12-02
- State: built, uncommitted, awaiting your review
- Plan: `plan-web-profile-and-org-logo.md` · Spec: `artifacts/specs/spec-web-profile-and-org-logo/` · UX: `artifacts/planning-artifacts/ux-designs/ux-fenzit-2026-12-02-web-profile/`

## What to try (about 10 minutes)

Sign in to the console as **owner**.

1. **Preferences → Settings.** It still opens on Employee app; Profile is the second tab.
2. **Profile hero.** Your photo, name, role, employee code, company and status. Click **Change photo**, pick a PNG or JPG under 2 MB — the photo saves immediately and the sidebar chip updates on the same revalidation.
3. **Your details.** One card holds name, email, date of birth, family names, designation and department; change any of them and Save once. Reload: the values persist. Try another user's email: you should see "That email is already used by another account…" and the form keeps your input.
4. **Account details.** Phone, employee code, role, status, company and joined date are plain text with the "Managed by your company admin" line. There is no input to post any of them.
5. **Payroll details.** Open the disclosure at the bottom of "Your details". PAN/PF/UAN/bank are read-only: an owner gets a link to their own employee record (where those fields are edited), an employee is told to ask their admin. Clear a personal field and Save: it clears (a blank date is sent as a clear, not a validation error).
6. **Organisation → Brand.** Upload a logo: it previews in the dashed well and in the miniature console row, then appears in the sidebar under the Fenzit mark. Replace it; remove it and the sidebar falls back to the Fenzit mark. Try a PDF renamed `.png` — it is refused by the server's magic-byte check.
7. **Company details.** Change the company name, address, UPI or GSTIN, pick business types, Save. The state is a locked fact ("Set when your company was created").
8. **As an employee.** Sign in as an employee: Settings is in the sidebar, opens on Profile only, has no Employee app tab and no Organisation cards, and a hand-typed `?tab=employee-app` redirects to Profile.
9. **As Fenzit staff.** Settings → Profile shows only your identity and account facts (no company, no payroll card).
10. **Responsive.** Check 360, 390, 768 and 1280 px: no horizontal scroll; payroll summary and chips are keyboard reachable.

## What was applied outside the repos

- **Database:** `tenants.logo_key` + `tenants_logo_key_check` applied to **Fenzit-dev** and **Fenzit-Be** via Supabase MCP. Verified in both (column and constraint present).
- **R2:** bucket `fenzit-storage` CORS configured and read back: origins `https://fenzit.com`, `http://localhost:5173`, `http://localhost:4173`; methods `PUT/GET/HEAD`; allowed header `content-type`; exposed `ETag, Content-Length`; preflight 3600 s. This is what lets the browser reuse the app's presigned upload flow.

## Verification already run

- fenzit-be: `bun run typecheck` clean. `bun run test` is **red on `HEAD` before this change** — a clean checkout of `d8ecc14` fails 126 of 4135 tests (real-DB suites with no database, plus an ordering-sensitive `lucide-react` mock in `reports/brand-kit`). Verified by diffing the failing test names: this change adds 49 tests and **introduces no new failure** (the failing set is identical, one real-DB journey flake apart). Not caused by this work and not fixed by it.
- fenzit-web: `bun run typecheck`, `bun run lint`, `bun run check:styles` (262 pairs), `bun run build` (incl. SSR + prerender), `bun run test` **1723 pass**; new specs for tabs, loader, action and the profile rendering.
- No commit or push in either repo.

## Accepted decisions (recorded, not hidden)

- Email is editable at will (your 2026-12-02 choice). The existing `/auth/email/link` write-once + anti-enumeration cap is **not** applied here; it is ledgered for the email-login go-live gate.
- `PATCH /company` still writes business types and scalar fields in two steps (the shipped shape); ledgered for the next `company.service.ts` change.
- Staff company edits via `auth.service.updateCompanyAsStaff` remain unaudited; ledgered.
- The web's generated employment contract is stale (UAN 20 vs 12, bank 35 vs 18) — not used by this card; ledgered.
- Older backend + newer console can silently drop company fields with a 200; backend-first is the deployment rule, ledgered with its trigger.
- Report PDFs and the mobile app do not use the logo yet — the stored key, read URL and console are the foundation.
- Tests were written in this pass despite the usual "owner confirms first" order, because you asked for everything completed while away.

## Files

Backend (`fenzit-be`, deploy first): migration `20261202000002_tenant_logo_key.sql`; shared `common/uploads/image-upload.ts`; `storage` read head; `users` DTO/controller/service; `company` DTO/controller/service/logo service/module; error codes; specs.

Web (`fenzit-web`, after the backend): `settingsTabs.ts`, `profileApi.ts`, `profileAction.ts`, `focusOnMount.ts`, `ProfileTab`, `ProfileWorkCard`, `ProfileBrandCard`, `ProfileCompanyCard` (+ CSS), `settingsLoaders`, `AdminSettingsPage`, `AdminPage` sidebar row, `adminLoader`, `adminApi`, `errorMessages`, tests.

## Next step on your return

Say the word and I will run `/bmad-code-review` over the diff, then commit per repo (backend first) and push. Nothing is committed yet.
