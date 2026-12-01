---
title: '180-day owner trial: first-run welcome, Trial Plan banner, owner expiry block'
type: 'feature'
created: '2026-12-01'
status: 'planning'
route: 'full'
---

## Intent

Every new company owner starts with a **180-day free trial with full access**, and every current company is reset to a trial of at least 180 days from today. The owner sees a celebratory welcome **once per owner account**, on the mobile app and on the web console, and never again — reinstall, cleared data or a second device included. In the **final 7 days** of any plan (trial or paid), the owner gets a separate, calmer **renewal reminder on every login/launch** until the plan is renewed. The web admin overview names the plan **Trial Plan** with the trial end instead of the old Enterprise/annual copy. When the trial or subscription lapses, the **owner** is blocked on both app and web; employees, viewers and Fenzit staff continue exactly as before and see no trial or expiry UI.

Owner decisions (2026-12-01):

1. Trial is **180 days** everywhere; the public copy moves from 90 days / "3 months" to 180 days.
2. Existing companies are reset too — everyone gets **at least 180 days from today** (never shortened).
3. The welcome is **server-tracked, once per owner account**, and dismissible. It is marked seen as soon as it is displayed, so a force-quit, reinstall or second device can never show it twice.
4. An expired owner gets a **full-screen block on web** (like the app already does).
5. The admin banner says **Trial Plan** and replaces the billing line with **Full access trial • ends <date>**.
6. Stitch designs approved **exactly as generated** (mobile card may scroll on short screens; desktop keeps the `Auto-activated` line).
7. The final-week renewal reminder applies to **any plan end** (trial or paid), opens **/pricing on web** and **the dialler on mobile**, and gets its **own Stitch design** (amber, calm urgency). The one-time welcome takes precedence if both are due; the reminder appears on the next login.

## Boundaries & constraints

- Only `company_admin` (owner) is gated. `employee`, `viewer` and `platform_admin` keep today's access everywhere. Employees receive no trial value (`trial` is null) and no screen, banner, popup or block changes for them.
- The source of truth for trial, expiry and welcome-seen state is the **database**, resolved once in `/users/me`. Clients never recompute gating from a local clock or a local flag.
- Backend reads stay allowed for an expired owner (`GET /users/me` must work so the clients can discover the block). The block is UI-level; owner **writes** already answer 402.
- No new permission, route/page, role, pricing engine, or payment/renewal flow.
- Cross-repo order: additive `fenzit-be` first (columns, extra profile fields, new POST), then `fenzit-web` and `fenzit-app`.
- Pre-launch: resetting every tenant is safe (no paying customer exists). This is the owner's explicit decision.

## Data model

Migration `supabase/migrations/20261201000001_trial_180_days_and_welcome.sql`:

| Column | Type | Meaning |
|---|---|---|
| `tenants.trial_ends_at` | `timestamptz NULL` | End of the free trial window. `NULL` = not a trial company. |
| `tenants.trial_welcome_seen_at` | `timestamptz NULL` | When the owner was shown the welcome. `NULL` = never shown. |

Backfill for every existing tenant (owner decision: reset all):

```sql
UPDATE public.tenants
   SET validity_until = GREATEST(COALESCE(validity_until, now()), now() + interval '180 days'),
       trial_ends_at  = now() + interval '180 days',
       updated_at     = now();
```

`GREATEST` guarantees "at least 180 days", never shortening a longer subscription. This deliberately re-activates lapsed pre-launch tenants and marks every current company as trialing; no paid customer exists yet. `trial_welcome_seen_at` is new and stays `NULL`, so each current owner sees the welcome once.

`src/auth/tenant-validity.ts`:

- `NEW_COMPANY_VALIDITY_DAYS = 180`.
- `startCompanyValidity` sets `validity_until` **and** `trial_ends_at` to now + 180 days, only when `validity_until IS NULL` (idempotent repeat setup).

Super-admin validity extension (`PUT /admin/tenants/:id/validity`): when the company is still inside its trial window (`trial_ends_at` in the future) and the new date is later, move `trial_ends_at` with it, so an extended trial keeps reading as a trial. A company whose trial window has passed is untouched.

## API contract (`fenzit-be`)

`GET /users/me` → `subscription` gains two additive fields, resolved on the server:

```ts
subscription: {
  validUntil: string | null;
  planName: string;              // the stored plan ("Enterprise", "Growth", ...)
  billingCycle: string;
  autoRenews: boolean;
  access: "active" | "expired";  // NEW: from validity_until + the server clock
  daysLeft: number | null;       // NEW: whole days until the plan ends; null when none/expired
  renewalDue: boolean;           // NEW: access active and 7 days or fewer left
  trial: {                       // NEW: owner-only, non-null while the trial is live
    endsAt: string;
    welcomeSeen: boolean;        // trial_welcome_seen_at !== null
  } | null;
}
```

- `access`: no date or an unreadable date → `"active"` (fail safe, matching today's UI roadblock); `now >= validity_until` → `"expired"`.
- `daysLeft`: `Math.max(0, Math.ceil((validity_until - now) / 86_400_000))` while access is active; `null` when there is no date or access is expired. One constant, `RENEWAL_REMINDER_DAYS = 7`, lives next to it.
- `renewalDue`: `access === "active" && daysLeft !== null && daysLeft <= RENEWAL_REMINDER_DAYS`.
- `trial`: non-null only for a **company_admin** whose `trial_ends_at` is in the future **and** whose `access` is `"active"`. Every other role/state gets `null`, so employees gain no trial information.
- `planName` stays the stored commercial plan; the FE banner shows "Trial" from `trial`, so a renewal needs no plan-name rewrite.
- The no-company default is `access: "active"`, `trial: null`.

New endpoint `POST /api/v1/users/me/trial-welcome-seen`:

- `@AnyMember()`, 200, body `{ welcomeSeen: true }`.
- Owner only (`Role.COMPANY_ADMIN` with a tenant); anyone else gets 403 `FORBIDDEN`.
- Idempotent update: set `trial_welcome_seen_at = now()` where the tenant matches **and** the column is `NULL`. A repeat call is a no-op and keeps the original instant.
- DB failure → 500 `INTERNAL_SERVER_ERROR`, generic message.
- The clients call it when the welcome is **displayed**, not only on dismiss.

No change to `SubscriptionExpiryGuard`: owner writes stay 402 after expiry; reads stay open; other roles unchanged.

## `fenzit-web`

- `adminApi.ts`: `SubscriptionSnapshot` gains `trial?: { endsAt: string; welcomeSeen: boolean } | null` and `access?: "active" | "expired"` (optional so an older backend never breaks during rollout).
- `adminCompanyLoader.ts`: normalise at the boundary — `trial: me.subscription?.trial ?? null`, `access: me.subscription?.access` — and every branch compares with `trial != null`, never `!== null`, so an absent field from an older backend degrades to "not a trial" instead of a fake trial with no end date.
- `adminLoader.ts`: `AdminLayoutData` gains `userId` and `subscription` (the whole snapshot). Owner + effective expiry (`access === "expired"`, falling back to `validUntil` when `access` is absent) → `status: "blocked"`. `member`/`staff` are never blocked.
- `pages/AdminPage.tsx` (`AdminLayout`): a blocked owner gets `SubscriptionExpiredBlock` instead of the shell (brand mark, "Your plan has ended", ended-on date, Call/Email from `src/config/contact.ts`, "Check again" → invalidate the identity cache, then `revalidate`, so the 30-second cache cannot hide a just-applied renewal). No Outlet.
- Expiry freshness while the tab stays open: a `visibilitychange` handler triggers a router revalidation when the owner returns to the tab (the loader still owns the read; no polling, no data fetch in the effect). The effect carries a justified eslint-disable because the import rule bans `useEffect` in pages.
- Welcome dialog (`features/trial/TrialWelcomeDialog.tsx` + CSS module): rendered by `AdminLayout` for an owner when `subscription.trial !== null` and not blocked.
  - `useState(() => trial.welcomeSeen === false)` snapshots eligibility **once**; a revalidation cannot unmount an open dialog. The server flag is the truth.
  - On open, `POST /users/me/trial-welcome-seen` once (ref guard), then `revalidate()`. A failed call is retried on dismiss; the dialog is never blocked on it.
  - Native `<dialog>` + `showModal()` via ref callback (house idiom), `aria-labelledby` on the main heading, primary button `autofocus`, `onCancel` treated as dismiss. Split panel stacks below ~720px.
  - Stitch desktop design: gradient left panel (trial pill, crown badge, confetti, "You're on Trial Plan / Full access unlocked", three perk rows), white right panel ("180 days free", "Welcome to full access, on us.", trial-ends card with "No charges today ✓ Auto-activated", full-width "Start exploring →", reminder line).
- Company overview banner (`pages/AdminCompanyPage.tsx`): the plan chip prints `trial != null ? "Trial" : planName` + " Plan" (so the **plan chip** becomes "Trial Plan"; the separate Active/Expired status chip is untouched). When `trial != null`, the billing line is replaced with `Full access trial • ends <fmtIstDay(trial.endsAt)>`; otherwise today's Enterprise/annual copy.
- Renewal reminder (`features/trial/TrialRenewalReminder.tsx` + CSS module): rendered by `AdminLayout` for an owner when `renewalDue === true`, not blocked, **and** the one-time welcome is not due for this load.
  - Shown once per console load (login/reload), not on every navigation. Dismissing sets local state only; the next load shows it again while still due.
  - Stitch reminder design: amber-tinted split dialog, "PLAN ENDING SOON" pill, countdown ring with the days left, "Your plan ends in N days." / "Your plan ends tomorrow.", body copy, plan-ends/access info card, primary **Renew now** → `navigate("/pricing")`, secondary **Remind me later**, support line with `SALES_PHONE_DISPLAY`.
  - Native `<dialog>` + `showModal()` via ref callback, `aria-labelledby` on the main heading, primary button `autofocus`. Stacks below ~720px.
- Pricing/public copy: 90 days / "3 months" → 180 days in `pricingContent.ts`, `PricingHero.tsx`, `TrialOverview.tsx`, `AfterTrial.tsx`, `SavingsCalculator.tsx`, `PlanCards.tsx`, `pageMeta.ts` (pricing **and** terms description), `landing/components/Hero.tsx`, `GetApp.tsx`, `Faq.tsx`, `GetApp.test.tsx`, `use-case/content/serviceBusiness.ts`, `use-case/components/UseCasePage.tsx`, `pages/AttendancePage.tsx`, `pages/legalCopy.ts`, `public/llms.txt` (line 3 plus the two Company links), and the pricing tests.

## `fenzit-app` (React Native)

- `services/resources/users.ts`: subscription type gains `access?: "active" | "expired"` and `trial?: { endsAt: string; welcomeSeen: boolean } | null`; add `usersApi.markTrialWelcomeSeen()` → `POST /users/me/trial-welcome-seen`.
- New `features/trial/TrialWelcomeGate.tsx`: props `endsAt`, `welcomeSeen`. `useState(!welcomeSeen)` snapshots eligibility once, so a profile refresh cannot unmount an open card. A mount effect calls `markTrialWelcomeSeen()` once; a failure is retried on dismiss. Closing only changes local state.
- New `features/trial/TrialWelcomeModal.tsx`:
  - RN `Modal` over the scrim, card max width 360, vertical `ScrollView` when the viewport is short.
  - Stitch mobile design: gradient hero via `react-native-svg` `LinearGradient` (`colors.primaryGradientStart/End`; no new dependency), "TRIAL ACTIVE", glowing crown badge (`Crown` from lucide), confetti/sparkle dots, "You're on Trial Plan / Full access unlocked", "180 days free", "Welcome to full access, on us.", body copy, trial-ends row, three chips (`Sparkles`, `Users`, `CreditCard`), "Start exploring" button, reminder line.
- `App.tsx`: render `<TrialWelcomeGate key={profile.id}>` only when auth is done, the company is accessible, first-run onboarding is complete, role is `company_admin`, `profile.subscription.trial != null`, and neither force-update nor the expiry roadblock is active. Pass `trial.endsAt` and `trial.welcomeSeen`.
- Renewal reminder (`features/trial/TrialRenewalReminder.tsx`): rendered in the same root overlay slot when the owner conditions hold, `subscription.renewalDue === true`, and the one-time welcome is **not** due (`trial == null || trial.welcomeSeen === true`). A local open state dismisses it; the next app launch mounts it again while still due.
  - Stitch reminder design: amber hero, "PLAN ENDING SOON" pill, countdown ring with the days left, "Your plan ends in N days." / "Your plan ends tomorrow.", body copy, plan-ends/access row, primary **Renew now** → `Linking.openURL("tel:<support_phone>")` from remote config, secondary **Remind me later**, support line with the same number. A link failure shows an inline message.
  - Days come from the server (`daysLeft`); the plan end date is formatted like the existing expiry screen.
- Expiry gate: use `profile.subscription.access === "expired"` (fallback to today's `isSubscriptionExpired(validUntil)` when `access` is absent), still owner-only. `SubscriptionExpiredScreen` keeps its existing date display; its renewal check uses `access` when present.
- Employees keep today's app; they never see the gate, the modal, or a trial value.

## Edge cases

| Case | Expected |
|---|---|
| Employee/viewer/staff logs in | No welcome, no trial banner, no block; `trial` is null |
| Owner, trial active, `welcomeSeen` false | Modal opens; POST marks seen immediately |
| Owner dismisses, reopens, reinstalls, other device | Never shows again (server flag) |
| Owner force-quits without dismissing | Never shows again (flag set on display) |
| POST fails while showing | Dialog stays usable; retry on dismiss; the server flag remains the truth |
| Owner trial expired, never renewed | App roadblock (existing) + web full-screen block |
| Owner renewed / longer subscription | `access` active, `trial` null → real plan banner, no block |
| Trial date missing or unreadable | `trial: null`; no popup, no trial badge |
| Manual validity shorter than trial window | `access: "expired"` wins: blocked, `trial: null`, no welcome |
| Staff admin extends validity | Owner unblocks on next revalidate/foreground; an in-window trial extension moves `trial_ends_at` |
| Two tabs/devices open at once | Idempotent update; one flag, one timestamp, no double row |
| Web console left open past expiry | Block appears on the next revalidation: returning to the tab, a navigation, or a reload. Owner writes already answer 402 |
| More than 7 days left | No renewal reminder |
| 7 days or fewer left, owner logs in/launches | Reminder shows, every login/launch while still due |
| Reminder dismissed in the same session | No second reminder until the next login/launch |
| Reminder and unseen welcome both due | Welcome shows first; reminder waits for the next login |
| Renewed before expiry | `renewalDue: false`; no reminder |
| Paid plan (no trial) in its final week | Reminder still shows (any plan end) |
| `daysLeft` 1 | Copy says "Your plan ends tomorrow." |
| `daysLeft` unreadable / no end date | `daysLeft: null`, `renewalDue: false` |

## Test plan (written after the owner confirms the feature works)

- BE: 180-day setup, migration backfill never shortens, `access` active/expired/unreadable, `daysLeft`/`renewalDue` boundaries (8 days → false, 7 → true, 1 → true, expired → null/false, no date → null/false), `trial` owner-only and both-date rule, `welcomeSeen` mapping, endpoint owner-only + idempotent + 403 for employee/viewer, staff extension moves `trial_ends_at` only inside the window, guard still owner-only writes. Update the existing strict `subscription` assertions (`users.service.spec.ts` ~594, ~1647, ~1675) and the no-tenant default.
- Web: banner Trial Plan during the window and Enterprise after, owner blocked page vs member/staff shell, block uses `access` (server) not the device clock, welcome shown once and hidden after revalidate, POST failure path, renewal reminder only in the final week and once per load, welcome precedence, Renew now navigates to /pricing, support links, "Check again" invalidates the identity cache.
- App: popup only for owner with `trial` and `welcomeSeen: false`, absent for employee, absent when expired, absent after the POST, renewal reminder only with `renewalDue` and once per launch, welcome precedence, 1-day copy, call action, date formatting, short-screen scrolling, re-render does not unmount the modal.

## Architecture research (2026-12-01)

Checked current SaaS trial/paywall guidance before finalising:

- [XOFlux — Designing a Free Trial That Converts](https://xoflux.com/blog/free-trial-architecture-time-usage-feature-limits): treat trial as data (`starts_at`/`expires_at`), derive expiry as a state, enforce server-side but render client-side, keep data intact, and cache reads with immediate invalidation on change.
- [Wolf-Tech — SaaS Feature Gating](https://wolf-tech.io/blog/saas-feature-gating-entitlements-plan-limits-and-the-architecture-that-scales): do not scatter `plan == 'pro'` checks; resolve plan semantics at one server-side point, ship the resolved values with the session payload so the client does not flicker, and treat the UI as presentation while the API enforces.
- [Stripe — Trial offers](https://docs.stripe.com/billing/subscriptions/trials): a trial is a time-bounded access state that transitions to the paid state; the transition should be explicit, not implicit in UI code.

How this plan follows it, and where the owner's requirement overrides it:

- **Followed:** `trial_ends_at` and `trial_welcome_seen_at` are data; `access` and `trial` are resolved once on the server and shipped in `/users/me`; the web and app only mirror that decision. Owner writes are already refused server-side. The one-time welcome is persisted server-side, so it survives reinstall and multiple devices.
- **Overridden deliberately:** the guidance prefers a read-only grace state after expiry. The owner asked for a **full block** on app and web. We block the UI completely but keep backend reads open, so renewal restores access instantly and no data is ever deleted or locked at the database.
- **Not built:** a generic entitlements table and a scheduled expiry job. The product has one binary state (full access vs expired) and expiry is checked on every owner write and resolved on every profile read, so an entitlement service or cron would be speculative. This is the smallest complete design, not an oversight.

## Out of scope

Renewal/payment flow, plan changes, invoice copy, email/SMS reminders, employee-facing plan details, changing read-time backend enforcement, rebuilding the existing app expiry screen.
