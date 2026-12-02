# Brainstorm — Settings → Profile tab, self-service profile, organisation logo

- Date: 2026-12-02
- Topic: a personal Profile tab in the web console's Settings, plus a place for an owner to set the organisation logo
- Goal: every signed-in person can correct their own details at any time, and the company's logo finally has an owner-set home that other surfaces can use
- Stance: ideate for me (owner asked for a brainstorm; decisions follow)
- Inputs read: `tenants`, `users`, `memberships`, `user_skills` schema + RLS on the live DB; `users`, `members`, `company`, `storage` modules in `fenzit-be`; `AdminSettingsPage`, `settingsLoaders`, `adminLoader`, `AdminMePage`, `MasterRecordPanel` in `fenzit-web`; `EditProfileScreen` in `fenzit-app`.

## 1. What the system already holds

| Layer | Field | Today's door | Self-editable today? |
|---|---|---|---|
| `users` | display name | `PATCH /users/me` | yes (app only, no web UI) |
| `users` | photo (`avatar_key`) | presigned R2 upload + `PUT /users/me/avatar` | yes (app only) |
| `users` | email | set by staff / auth flow | no |
| `users` | phone + country code | identity used for OTP sign-in | no — must stay locked |
| `memberships` | employee code | owner (`PATCH /members/:id/employment`) | no — locked by design |
| `memberships` | role, status, manager | owner actions | no |
| `memberships` | join / exit date | owner employment dialog | no — payroll truth |
| `memberships` | DOB, father/mother/spouse name | owner employment dialog | no |
| `memberships` | PAN, PF, UAN | owner employment dialog | no |
| `memberships` | bank name, IFSC, account | owner employment dialog | no |
| `memberships` | designation, department | owner employment dialog | no |
| `user_skills` | skills | owner at invite; RLS lets the person write | no UI anywhere (the console copy that says "the employee can add them from their app" is stale) |
| `tenants` | company name, address, state, GSTIN, UPI | company created once; only GSTIN + business types have a write path (`PATCH /company`, app only) | no |
| `tenants` | logo | **does not exist** | — |

Two reads are missing for a self-service profile: the employment block is owner-only (`GET /members/:id/employment`, `member.employment`), and there is no org-logo column, bucket prefix, write endpoint, or read URL.

## 2. Divergent ideas (kept, then converged)

**A. Where the profile lives**
1. Settings tab (`?tab=profile`) — matches the owner's ask, one Preferences home.
2. Reuse `/admin/me` for employees and add the tab only for owners — two doors, two field sets, double maintenance.
3. New `/admin/profile` route — clean but splits Preferences.
4. Settings tab available to every role; Employee app tab stays owner-only — one page, role-shaped tabs.
5. Put it under the sidebar user chip (click your name) — discoverable, but the ask was Settings.

**B. Who owns each field**
6. Locked identity block: phone, employee code, role, join date, manager, status — visible, disabled, with a "why" line.
7. Self-edit personal facts: DOB, family names, designation, department.
8. Self-edit statutory facts: PAN, PF, UAN, bank — the person knows them best, the owner may override.
9. Self-edit with an owner approval queue (pending-change table) — safest, largest build.
10. Owner keeps statutory writes; the profile shows them read-only with "Ask your admin".
11. Skills become self-edit (RLS already allows it).
12. Email editable with unique-per-user check (no verification mail yet).
13. Email read-only pre-launch; phone is the identity anyway.

**C. Org logo**
14. `tenants.logo_key` + presigned R2 upload reusing the avatar pattern; confirm step checks type/size/owner.
15. Accept SVG for crispness — reject: sanitisation risk, PDF embedding risk. PNG/JPEG only.
16. Store a square + a wide crop — later; one image scaled by CSS now.
17. Show in the Profile tab's org card.
18. Show in the console sidebar brand block in place of the Fenzit mark for company users.
19. Show on report PDF headers (tenant logo left, company name right) — replaces the Fenzit logo there.
20. Show in the mobile app header / account card (another repo).
21. Show on payslips, Form V, attendance exports.
22. Fallback chain: org logo → Fenzit mark; never an empty box.

**D. Org details in the same card**
23. Logo only.
24. Logo + company name, address, UPI, GSTIN, business types — one org profile the owner can correct.
25. Company name/address editable but flagged "appears on reports and payslips".

**E. Safety and rollout**
26. Every profile write audited (actor, field, old → new) in the existing `audit_log`.
27. `PATCH /users/me/employment` with a strict allow-list, reusing the existing employment validators.
28. Locked fields refused server-side, never only hidden in the UI.
29. Worth mentioning: `users_update_own` RLS lets a token update its own `users` row directly. BE writes still validate; no client-side-only rule.
30. Org logo read as a short-lived presigned URL on each profile read, same as avatars.
31. Cross-repo order: BE + migration first, web second; app/report use is additive later.
32. Empty state: a dashed logo well with "Add your logo" and a plain-English size/type rule.

## 3. Convergence — three packages

### Package A — "Identity card" (smallest)
Profile tab shows photo, name, email, phone (disabled), employee code (disabled), role/status (disabled), org name. Edits: name + photo. Org: logo upload + display in the profile card only.

- Cost: 1 BE endpoint extension + 1 migration + 1 web tab.
- Misses the owner's "cover everything a user needs to update".

### Package B — "Everything that is the person's" (recommended)
Profile tab, available to every console role; Employee app tab stays owner-only. Two groups:

1. **You** — photo, name, email. Phone, employee code, role, join date, reporting manager, status shown disabled with a reason.
2. **Work details** — DOB, father/mother/spouse name, designation, department, PAN, PF, UAN, bank name/IFSC/account. Self-editable through a new `GET/PATCH /users/me/employment` that allow-lists exactly these fields and reuses the current validators; the owner keeps their existing door and can override.
3. **Organisation (owner only)** — logo + the company facts that already have a write path (GSTIN, business types) surfaced in the console for the first time, and the logo also rendered in the console sidebar.

- Cost: 1 migration (`tenants.logo_key`), 2 new BE endpoints + 2 extended, 1 web tab + logo component + sidebar change.
- Covers the ask end to end without an approval queue.

### Package C — "Self-service with owner approval" (largest)
Everything in B, but statutory/bank changes (PAN, PF, UAN, bank) land in a pending-change table the owner approves; the person sees "Waiting for your admin". Report and app surfaces included in the same build.

- Cost: new table, approval UI, notifications, plus B.
- Right at scale; more than this ask needs today.

## 4. Recommendation

Build **Package B**, with the org-details question answered explicitly:

- Be honest about what is locked: phone, employee code, role, join/exit date, reporting manager, status, company. Disabled inputs with one quiet reason each, not hidden rows.
- Self-edit the facts the person genuinely owns (personal, tax, bank). The owner's existing employment dialog stays the authoritative override.
- Org: logo is new; GSTIN + business types already have a write path and should finally appear in the console. Company name/address/UPI are only worth opening if the owner wants to correct them — they appear on reports and payslips.
- Logo surfaces in this story: Profile tab card + console sidebar. Report PDFs and the mobile app are a follow-up story once the column and upload exist (they are additive).
- Audit every self-write; validate server-side; never rely on hidden fields.

## 5. Decisions needed from the owner

1. Who gets the Profile tab — all console roles, or owners only?
2. Employee self-edit scope — personal + statutory + bank (B), personal only, or approval queue (C)?
3. Email — editable or read-only?
4. Org logo surfaces now — profile card only, + sidebar, + report PDFs?
5. Org details — logo only, or also let the owner correct company name/address/UPI?
