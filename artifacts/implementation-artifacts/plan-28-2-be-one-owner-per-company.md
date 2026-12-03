---
title: '28-2 — One owner per company (BE)'
type: 'backend'
created: '2026-12-03'
status: 'ready-for-dev'
category: 'BE'
repo: 'fenzit-be (code + one migration) and fenzit-meta (ledger, sprint status)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md §Story 28-2'
context:
  - 'epics.md Part A: SR4, SR10 (data), SNR2, SNR4, "Additional Requirements" (the is_owner column, index and check)'
  - 'fenzit-be/project-context.md rules 5 and 6 (function grants; no new DB functions)'
  - 'Supabase project pnlvreaijzslfymlnoti (Fenzit-Be) — the house target. Fenzit-dev (yufrzvqpucjrvljmcnls) is stale and is NOT touched.'
---

# Plan — 28-2 One owner per company

## What this story does

Every company gets exactly one **owner**: a company admin who can never be removed, deactivated or have their role changed through the product. Fenzit support changes the owner by hand in the database.

- A new column `memberships.is_owner` marks the owner. The database itself refuses a second owner per company, and refuses an owner who is not an active company admin.
- The migration marks one owner for every existing company. New companies mark their creator in `setup_tenant_for_owner`.
- Remove, deactivate and role change refuse the owner with a plain 409: "The owner can't be removed or changed. Contact Fenzit support to change the owner."
- `GET /users/me` returns `isOwner`. Each member in `GET /members`, the paged list and `GET /members/:id` carries `isOwner`, so the console (story 28-5) can explain why the owner has no Remove button.
- The company's default reporting manager (story 24-8) now follows `is_owner` instead of `tenants.created_by`.

This is an **additive** backend change. The app and the console need no release for it. 28-4 builds "only the owner locks" on top of it.

## Rules for the build agent

1. Work in `/Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be` (code) and `/Users/admin/workspace/fenzit-meta/artifacts/implementation-artifacts` (two meta edits). Touch nothing else.
2. Every edit is an exact find-and-replace. The **Find** text must occur exactly once in the named file. If it does not, **stop and report**. Do not improvise.
3. Copy the replacement text exactly. Keep the indentation shown.
4. Bun only (`bun run …`). Never npm, yarn or pnpm. Never commit `bun.lock`.
5. Apply the migration only through the Supabase MCP tool `apply_migration`, on project `pnlvreaijzslfymlnoti`. Write the `.sql` file first, then apply exactly its content.
6. **Do not write new tests.** The house rule is: build, the owner confirms it works, then tests. The intended tests are named at the end. The only spec edits allowed are those listed in Edit group G, plus the narrow fallout rule in Verification step 3.
7. Do not commit or push. The owner commits after `/bmad-code-review`.
8. Ponytail style: the smallest change that does exactly what is listed. No extra refactors, no renames.

## Ledger scan (house rule)

| Ledger item | Decision |
|---|---|
| `deferred-work.md` line 394 — "`users.tenant_id` not re-linked on idempotent re-call…" (1-3 review, about `setup_tenant_for_owner`) | Owned here ("next time the function is touched"). It is **stale**: `users.tenant_id` no longer exists (checked live 2026-12-03). Close it (Edit L1). |
| Line 395 — "RPC `setup_tenant_for_owner` callable directly by any authenticated user" | Owned here. It is **stale**: migration `20261020000003` line 1173 revoked it, and live `has_function_privilege` shows `authenticated` false, `anon` false, `service_role` true (checked 2026-12-03). Close it (Edit L1). |
| Line 575 — migrate the legacy RPCs (including `setup_tenant_for_owner`) to app code | Not owned here. This story adds one column value to the function's existing insert, which is not new business logic. It does not move the RPC. The entry stays open for its own refactor story. |
| No other open entry names 28-2, `is_owner`, the owner guard or the default manager. | — |

## Decisions (with reasons)

| # | Decision | Reason |
|---|---|---|
| D1 | **Owner decision (2026-12-03): Fenzit staff may still disable an owner's account** (`POST /admin/users/:id/disable`, `set_user_disabled`). That path is not changed. | The owner chose "Allow it". A disabled owner keeps `is_owner`; the check constraint covers only the membership's role and status, not `users.disabled`. Support moves the owner by hand when needed. **Handed to 28-4:** a disabled owner gets 401 everywhere and drops out of member lists, so nobody can lock salary until support re-enables or moves them. 28-4's `lockBlockedReason` needs a case for "the owner is disabled or missing" (this also covers the one company with no owner, D8). |
| D2 | The service guard reads `is_owner` from the row it already locks (`… for update`) inside the existing transaction, under `attendance_lock_tenant`. There is no extra query. | SNR2 (checks inside the transaction). The existing specs answer queries by matching SQL substrings, so appending a column to the **end** of an existing select list keeps them working. |
| D3 | When the owner acts on **themselves**, the owner message wins over the "you cannot … yourself" message. The check is `caller.isOwner`, read from the request user. | The AC says "any admin, **the owner included**" gets the owner message. The request user is built from the database on every request, so `isOwner` is current. |
| D4 | `RequestUser.isOwner` is **optional** (`isOwner?: boolean`). `JwtAuthGuard` always sets it. Readers treat a missing value as false. | 85 files build a `RequestUser` by hand (mostly specs). A required field would break all of them for no gain. |
| D5 | `GET /users/me/access` is **not** changed. | Its contract is "exactly three fields, nothing else" (api-contracts.md). The epic names only `/me`. |
| D6 | `isOwner` is added to the shared `CompanyMember` shape. Only the three member reads spread that shape (`list`, `listPaged`, `getMember` in `members.service.ts`), so `isOwner` appears on those three only. The `/me` team lists, app-module lists and member avatars map fields one by one and do not get it. | Additive. It is what 28-5 needs. |
| D7 | `resolveDefaultManager` orders by `m.is_owner desc` instead of `(m.user_id = t.created_by) desc`. | Today the two give the same answer: the backfill picks the creator first, and an owner can no longer leave. After support moves the owner by hand, the default manager must follow the new owner, not the creator. Three spec mocks match the old ORDER BY text and are updated in group G. |
| D8 | Backfill rule: per company, among active company admins whose account is not disabled, pick the creator (`tenants.created_by`) first, then the earliest `memberships.created_at`, then `user_id`. This is the same ranking story 24-8 uses. | Epic SR4. On 2026-12-03 the live DB has 46 companies: 45 whose creator is an active admin, and 1 with no active admin at all. That one gets no owner. The DB data is dummy (owner, 2026-12-03), so it is accepted. |
| D9 | `setup_tenant_for_owner` is replaced with `create or replace` and the **same signature**. The only change is `is_owner` in its insert. The migration repeats the revoke and grant lines (project-context rule 5). | The epic says "setup sets the owner". Setting it in TypeScript after the RPC would be a second, non-atomic write. **Owner-approved exception to project-context rule 6 (2026-12-03).** |
| D10 | A violation of the check constraint or the unique index is **not** mapped to a friendly error. | The service guards answer first, so it is unreachable through the API. If it ever fires, a 500 is correct: it means a bug. |
| D11 | The owner name for "Only {owner name} can lock" is **not** in this story. | 28-4 returns `ownerName` from the month status (epics.md §28-4). |
| D12 | **Accepted, not changed:** the legacy DB functions `remove_member(uuid,uuid,uuid)` and `change_member_role(uuid,uuid,uuid,text)` are still live and have no owner guard. | Nothing in `src` calls them; they are granted to service_role only. A direct call on the owner gets the check's 500, which is correct per D10. Removing them belongs to the legacy-RPC entry (ledger line 575). |
| D13 | **Accepted, not changed:** the staff scripts. `scripts/super/purge.ts` can delete a non-creator owner's membership and leave the company with no owner. `scripts/super/restore.ts` inserts with `on conflict do nothing`, so it silently skips an owner row if the company has a new owner by then. | Both are support-only tools that run by hand, and the DB data is dummy. Skipping a conflicting row on restore is the script's existing rule for every unique constraint. The 28-4 lock-blocked case (D1) shows the "no owner" state plainly. |

## Step 0 — before the first edit

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
```

Paste both outputs in the hand-back under "Before". Write no files outside the two repos. Step 5 compares against them.

Then run this **read-only** pre-check with `execute_sql` on `pnlvreaijzslfymlnoti`. Paste the result in the hand-back.

```sql
select
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'memberships' and column_name = 'is_owner') as is_owner_exists,
  (select count(*) from public.tenants) as companies,
  (select count(*) from public.tenants t
    where exists (select 1 from public.memberships m join public.users u on u.id = m.user_id
                   where m.tenant_id = t.id and m.role = 'company_admin'
                     and m.status = 'active' and not u.disabled)) as companies_with_active_admin;
```

Expected: `is_owner_exists = 0`. If it is 1, **stop and report**. Record `companies_with_active_admin` (it was 45 on 2026-12-03). The after-check compares against it.

## Edits

### Group M — migration (fenzit-be)

**M1. Create** `supabase/migrations/20261203000001_one_owner_per_company.sql` with exactly this content:

```sql
-- Story 28-2 (2026-12-03): every company has exactly one owner.
--
-- The owner is a company admin who can never be removed, deactivated or have
-- their role changed through the product (epic 28, SR4). Only the owner locks
-- salary (story 28-4). There is no hand-over in the product: Fenzit support
-- moves the owner by hand, clearing the old row before marking the new one
-- (the unique index is not deferrable), in one transaction:
--
--   update public.memberships set is_owner = false where tenant_id = '<company>' and is_owner;
--   update public.memberships set is_owner = true  where tenant_id = '<company>' and user_id = '<new owner>';
--
-- The new owner must already be an active company admin (the check below).

alter table public.memberships
  add column is_owner boolean not null default false;

-- Backfill: the creator while they are still an active, enabled company
-- admin; otherwise the earliest such admin (the story 24-8 ranking). A
-- company with no active admin gets no owner.
with ranked as (
  select m.id,
         row_number() over (
           partition by m.tenant_id
           order by (m.user_id = t.created_by) desc, m.created_at, m.user_id
         ) as priority
    from public.memberships m
    join public.users u on u.id = m.user_id
    join public.tenants t on t.id = m.tenant_id
   where m.role = 'company_admin'
     and m.status = 'active'
     and not u.disabled
)
update public.memberships m
   set is_owner = true
  from ranked r
 where r.id = m.id
   and r.priority = 1;

-- The database refuses demoting, deactivating or removing the owner, and a
-- second owner. The API answers first with a plain 409 (OWNER_PROTECTED).
alter table public.memberships
  add constraint memberships_owner_is_active_admin
  check (not is_owner or (role = 'company_admin' and status = 'active'));

create unique index memberships_one_owner_per_company
  on public.memberships (tenant_id)
  where is_owner;

comment on column public.memberships.is_owner is
  'The company owner (story 28-2): one per company, always an active company admin, never removed, deactivated or demoted through the product. Only the owner locks salary (story 28-4). Fenzit support changes it by hand.';

-- A new company: its creator is the owner. Same signature and body as
-- 20261020000003 (patched by 20261020000007); the only change is is_owner in
-- the membership insert.
create or replace function public.setup_tenant_for_owner(
  p_user_id      uuid,
  p_company_name text,
  p_gstin        text,
  p_address      text,
  p_state_code   text,
  p_upi_vpa      text
)
returns table(id uuid, created_by uuid, company_name text, gstin text, address text, state_code text, upi_vpa text, created_at timestamp with time zone, updated_at timestamp with time zone, inserted boolean)
language plpgsql
security definer
set search_path to ''
as $function$
#variable_conflict use_column
declare
  v_user       public.users%rowtype;
  v_member     public.memberships%rowtype;
  v_tenant_id  uuid;
  v_inserted   boolean := false;
begin
  -- Lock the person's row so two setups by the same person cannot interleave.
  select * into v_user from public.users u where u.id = p_user_id for update;
  if not found then
    raise exception 'user % not found', p_user_id
      using errcode = 'PT404', hint = 'RESOURCE_NOT_FOUND';
  end if;
  if v_user.disabled or v_user.platform_admin then
    raise exception 'this account cannot create a company'
      using errcode = 'PT403', hint = 'FORBIDDEN';
  end if;

  select * into v_member
    from public.memberships m
   where m.user_id = p_user_id and m.status <> 'removed';

  if found then
    if v_member.role <> 'company_admin' or v_member.status <> 'active' then
      raise exception 'this person already belongs to a company'
        using errcode = 'PT409', hint = 'DUPLICATE_RESOURCE';
    end if;
    v_tenant_id := v_member.tenant_id;
    update public.tenants t
       set company_name = p_company_name,
           gstin        = coalesce(p_gstin, t.gstin),
           address      = coalesce(p_address, t.address),
           state_code   = p_state_code,
           upi_vpa      = coalesce(p_upi_vpa, t.upi_vpa),
           updated_at   = now()
     where t.id = v_tenant_id;
  else
    insert into public.tenants (created_by, company_name, gstin, address, state_code, upi_vpa)
    values (p_user_id, p_company_name, p_gstin, p_address, p_state_code, p_upi_vpa)
    returning tenants.id into v_tenant_id;

    -- The employee code is filled in by the memberships trigger. The creator
    -- is the company owner (story 28-2).
    insert into public.memberships (user_id, tenant_id, role, status, is_owner)
    values (p_user_id, v_tenant_id, 'company_admin', 'active', true);
    v_inserted := true;
  end if;

  return query
    select t.id, t.created_by, t.company_name, t.gstin, t.address, t.state_code,
           t.upi_vpa, t.created_at, t.updated_at, v_inserted
      from public.tenants t
     where t.id = v_tenant_id;
end $function$;

revoke all on function public.setup_tenant_for_owner(uuid, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.setup_tenant_for_owner(uuid, text, text, text, text, text) to service_role;
```

**M2. Apply** it with `apply_migration` on project `pnlvreaijzslfymlnoti`, name `one_owner_per_company`, query = the file's full content. If it fails, **stop and report the error**. Do not edit the SQL to make it pass.

### Group A — error code and the shared guard (fenzit-be)

**A1.** `src/common/enums/error-code.enum.ts`

Find:
```
  LAST_ADMIN = 'LAST_ADMIN',
```
Replace:
```
  LAST_ADMIN = 'LAST_ADMIN',
  /** The member is the company owner (story 28-2), who can never be removed,
   *  deactivated or have their role changed through the product (409). */
  OWNER_PROTECTED = 'OWNER_PROTECTED',
```

**A2. Create** `src/common/members/owner-guard.ts` with exactly:

```ts
import { ConflictException } from '@nestjs/common';
import { ErrorCode } from '../enums/error-code.enum';

/**
 * Story 28-2 (SR4): each company has one owner, who can never be removed,
 * deactivated or have their role changed through the product. Fenzit support
 * moves the owner by hand. The database refuses it too (the
 * memberships_owner_is_active_admin check); this plain 409 answers first, so
 * the constraint never has to.
 */
export const OWNER_PROTECTED_MESSAGE =
  "The owner can't be removed or changed. Contact Fenzit support to change the owner.";

export function ownerProtectedException(): ConflictException {
  return new ConflictException({
    error_code: ErrorCode.OWNER_PROTECTED,
    message: OWNER_PROTECTED_MESSAGE,
  });
}
```

### Group R — the request user knows if the caller is the owner (fenzit-be)

**R1.** `src/common/interfaces/request-user.interface.ts`

Find:
```
  platformAdmin: boolean;
  rawJwt: string;
```
Replace:
```
  platformAdmin: boolean;
  /** Story 28-2: true when the caller is the owner of `tenantId`. Always set
   *  by JwtAuthGuard from the database; optional only so hand-built test
   *  users need not name it. A missing value means false. Never true for
   *  Fenzit staff. */
  isOwner?: boolean;
  rawJwt: string;
```

**R2.** `src/common/auth/membership-resolver.ts` — four edits.

R2a. Find:
```
  membership: { tenantId: string; role: MembershipRole } | null;
```
Replace:
```
  membership: {
    tenantId: string;
    role: MembershipRole;
    /** Story 28-2: this membership is the company owner. */
    isOwner: boolean;
  } | null;
```

R2b. Find:
```
    role: string;
    status: string;
  }> | null;
```
Replace:
```
    role: string;
    status: string;
    is_owner: boolean;
  }> | null;
```

R2c. Find:
```
        'id, platform_admin, disabled, memberships:memberships!memberships_user_id_fkey(tenant_id, role, status)',
```
Replace:
```
        'id, platform_admin, disabled, memberships:memberships!memberships_user_id_fkey(tenant_id, role, status, is_owner)',
```

R2d. Find:
```
        ? { tenantId: active.tenant_id, role: active.role as MembershipRole }
```
Replace:
```
        ? {
            tenantId: active.tenant_id,
            role: active.role as MembershipRole,
            isOwner: active.is_owner === true,
          }
```

**R3.** `src/common/guards/jwt-auth.guard.ts`

Find:
```
      platformAdmin: access.platformAdmin,
      rawJwt: token,
```
Replace:
```
      platformAdmin: access.platformAdmin,
      // Staff act on a named company but never own it.
      isOwner: !access.platformAdmin && access.membership?.isOwner === true,
      rawJwt: token,
```

### Group S — the guards on remove, deactivate and role change (fenzit-be)

**S1.** `src/members/members.service.ts` — import.

Find:
```
import { memberRpcException } from '../common/members/member-rpc-error';
```
Replace:
```
import { memberRpcException } from '../common/members/member-rpc-error';
import { ownerProtectedException } from '../common/members/owner-guard';
```

**S2.** `setActive`, self check (the owner message wins, D3).

Find:
```
    if (caller.userId === memberUserId) {
      throw new ForbiddenException({
        error_code: ErrorCode.MEMBERSHIP_SELF,
```
Replace:
```
    if (caller.userId === memberUserId) {
      if (caller.isOwner) throw ownerProtectedException();
      throw new ForbiddenException({
        error_code: ErrorCode.MEMBERSHIP_SELF,
```

**S3.** `setActive`, read `is_owner` on the locked row. Two edits.

S3a. Find:
```
        employee_code: string;
        manager_id: string | null;
      }>(
        `select status, role, employee_code, manager_id from public.memberships
```
Replace:
```
        employee_code: string;
        manager_id: string | null;
        is_owner: boolean;
      }>(
        `select status, role, employee_code, manager_id, is_owner from public.memberships
```

S3b. Find:
```
      if (row.status !== expectedFrom) {
```
Replace:
```
      // Story 28-2: the owner is never deactivated.
      if (!active && row.is_owner) throw ownerProtectedException();
      if (row.status !== expectedFrom) {
```

**S4.** `changeRole`, self check.

Find:
```
    if (caller.userId === memberUserId) {
      throw new ForbiddenException({
        error_code: ErrorCode.FORBIDDEN,
        message: 'You cannot change your own role',
```
Replace:
```
    if (caller.userId === memberUserId) {
      if (caller.isOwner) throw ownerProtectedException();
      throw new ForbiddenException({
        error_code: ErrorCode.FORBIDDEN,
        message: 'You cannot change your own role',
```

**S5.** `changeRole`, read `is_owner` and refuse before the same-role no-op. Two edits.

S5a. Find (in `members.service.ts`):
```
        status: string;
        manager_id: string | null;
      }>(
        `select id, role, status, manager_id from public.memberships
```
Replace:
```
        status: string;
        manager_id: string | null;
        is_owner: boolean;
      }>(
        `select id, role, status, manager_id, is_owner from public.memberships
```

S5b. Find:
```
      // A same-role call is a no-op: no write, no audit row.
```
Replace:
```
      // Story 28-2: the owner's role never changes, not even to the same role.
      if (member.is_owner) throw ownerProtectedException();

      // A same-role call is a no-op: no write, no audit row.
```

**S6.** `remove`, self check.

Find:
```
    if (caller.userId === memberUserId) {
      throw new ForbiddenException({
        error_code: ErrorCode.FORBIDDEN,
        message: 'You cannot remove yourself',
```
Replace:
```
    if (caller.userId === memberUserId) {
      if (caller.isOwner) throw ownerProtectedException();
      throw new ForbiddenException({
        error_code: ErrorCode.FORBIDDEN,
        message: 'You cannot remove yourself',
```

**S7.** `src/members/member-remove.ts` — the shared removal (HTTP remove and the import undo). Three edits.

S7a. Find:
```
import { resolveDefaultManager } from '../common/members/default-manager';
```
Replace:
```
import { resolveDefaultManager } from '../common/members/default-manager';
import { ownerProtectedException } from '../common/members/owner-guard';
```

S7b. Find (in `member-remove.ts`):
```
    status: string;
    manager_id: string | null;
  }>(
    `select id, role, status, manager_id from public.memberships
```
Replace:
```
    status: string;
    manager_id: string | null;
    is_owner: boolean;
  }>(
    `select id, role, status, manager_id, is_owner from public.memberships
```

S7c. Find:
```
  if (member.role === 'company_admin' && member.status === 'active') {
    await assertAnotherActiveAdmin(tx, tenantId, member.id);
  }

  // Capture the requesters BEFORE the write: a removal re-parents the
```
Replace:
```
  // Story 28-2: the owner is never removed.
  if (member.is_owner) throw ownerProtectedException();

  if (member.role === 'company_admin' && member.status === 'active') {
    await assertAnotherActiveAdmin(tx, tenantId, member.id);
  }

  // Capture the requesters BEFORE the write: a removal re-parents the
```

**S8.** `src/members/members.controller.ts` — Swagger text only. Three edits.

S8a. Find:
```
      'The member is not in a state this move allows, or the company would be left without an active admin',
```
Replace:
```
      'The member is not in a state this move allows, the company would be left without an active admin, or OWNER_PROTECTED (the member is the company owner)',
```

S8b. Find:
```
    description: 'LAST_ADMIN — the company would have no admin',
  })
  changeRole(
```
Replace:
```
    description:
      'LAST_ADMIN — the company would have no admin, or OWNER_PROTECTED — the member is the company owner',
  })
  changeRole(
```

S8c. Find:
```
    description: 'LAST_ADMIN — the company would have no admin',
  })
  @ApiResponse({
    status: 403,
    description: 'Removing yourself, or not an admin',
```
Replace:
```
    description:
      'LAST_ADMIN — the company would have no admin, or OWNER_PROTECTED — the member is the company owner',
  })
  @ApiResponse({
    status: 403,
    description: 'Removing yourself, or not an admin',
```

### Group D — the default manager follows the owner (fenzit-be)

**D1. Replace the whole file** `src/common/members/default-manager.ts` with exactly:

```ts
import type { PoolClient } from 'pg';

/**
 * The company's default reporting manager (story 24-8): every non-admin
 * member always has one, so "no manager" is not a state the product can show.
 *
 * The company owner (story 28-2, `memberships.is_owner`) is the default. The
 * owner can never be removed, deactivated or demoted, but Fenzit staff can
 * disable their account, so the answer falls back to the earliest active
 * admin. Null means the company has no active admin at all, which the
 * last-admin rule makes unreachable — callers treat it as "leave unassigned"
 * rather than inventing one.
 *
 * `excludeUserId` keeps the person who is leaving (being deactivated or
 * removed) out of the answer, so a re-parent never points their reports back
 * at them.
 */
export async function resolveDefaultManager(
  tx: PoolClient,
  tenantId: string,
  excludeUserId: string | null = null,
): Promise<string | null> {
  const { rows } = await tx.query<{ user_id: string }>(
    `select m.user_id
       from public.memberships m
       join public.users u on u.id = m.user_id
      where m.tenant_id = $1
        and m.role = 'company_admin'
        and m.status = 'active'
        and not u.disabled
        and ($2::uuid is null or m.user_id <> $2)
      order by m.is_owner desc, m.created_at, m.user_id
      limit 1`,
    [tenantId, excludeUserId],
  );
  return rows[0]?.user_id ?? null;
}
```

### Group P — `isOwner` on `/me` and on member reads (fenzit-be)

**P1.** `src/users/users.service.ts` — the profile type.

Find:
```
  /** Fenzit staff flag (website admin tools). */
  platformAdmin: boolean;
```
Replace:
```
  /** Fenzit staff flag (website admin tools). */
  platformAdmin: boolean;
  /**
   * Story 28-2 — true when the caller is their company's owner: the one
   * admin who can never be removed, deactivated or demoted, and (story 28-4)
   * the only one who locks salary. False for everyone else, Fenzit staff
   * included. Display truth only: every owner-only write re-checks the
   * database.
   */
  isOwner: boolean;
```

**P2.** `src/users/users.service.ts` — the shared profile base.

Find:
```
      tenant: null,
      platformAdmin: user.platformAdmin,
      subscription: {
```
Replace:
```
      tenant: null,
      platformAdmin: user.platformAdmin,
      isOwner: user.isOwner === true,
      subscription: {
```

**P3.** `src/common/members/company-members.ts` — four edits.

P3a. Find:
```
  jobApprovalRequired: boolean;
  /** Present only when `withSkills` was requested. */
```
Replace:
```
  jobApprovalRequired: boolean;
  /** Story 28-2: this member is the company owner (never removed, deactivated or demoted). */
  isOwner: boolean;
  /** Present only when `withSkills` was requested. */
```

P3b. Find:
```
  job_approval_required: boolean;
  users: {
```
Replace:
```
  job_approval_required: boolean;
  is_owner: boolean;
  users: {
```

P3c. Find:
```
      `id, user_id, role, status, employee_code, created_at, job_approval_required, ${USER_EMBED}(${userCols})`,
```
Replace:
```
      `id, user_id, role, status, employee_code, created_at, job_approval_required, is_owner, ${USER_EMBED}(${userCols})`,
```

P3d. Find:
```
      jobApprovalRequired: row.job_approval_required,
```
Replace:
```
      jobApprovalRequired: row.job_approval_required,
      isOwner: row.is_owner === true,
```

**P4.** `docs/api-contracts.md` (fenzit-be).

Find:
```
- **Both roles carry `employeeCode: string | null`** (2026-10-15,
```
Replace:
```
- **Both roles carry `isOwner: boolean`** (2026-12-03, story 28-2): true
  only for the company owner, the one admin who can never be removed,
  deactivated or demoted (409 `OWNER_PROTECTED`: "The owner can't be removed
  or changed. Contact Fenzit support to change the owner."). False for
  everyone else, Fenzit staff included. Every member on `GET /members`, the
  paged list and `GET /members/:userId` carries the same `isOwner`.
  `GET /users/me/access` does not.
- **Both roles carry `employeeCode: string | null`** (2026-10-15,
```

### Group G — existing spec and test-helper fallout (fenzit-be)

These are not new tests. Each one keeps an existing mock or expectation in step with a changed query or shape.

**G1.** `src/members/members.service.spec.ts` — the first default-manager mock (about line 173).

Find:
```
      if (sql.includes('order by (m.user_id = t.created_by) desc')) {
        // Story 24-8: the company's default manager.
```
Replace:
```
      if (sql.includes('order by m.is_owner desc')) {
        // Story 24-8: the company's default manager (the owner since 28-2).
```

**G2.** `src/members/members.service.spec.ts` — the second mock (about line 2447).

Find:
```
          if (sql.includes('order by (m.user_id = t.created_by) desc'))
            return { rows: [{ user_id: opts.defaultManager ?? 'u-owner' }] };
```
Replace:
```
          if (sql.includes('order by m.is_owner desc'))
            return { rows: [{ user_id: opts.defaultManager ?? 'u-owner' }] };
```

**G3.** `src/auth/auth.service.spec.ts` (about line 1232).

Find:
```
          if (sql.includes('order by (m.user_id = t.created_by) desc')) {
```
Replace:
```
          if (sql.includes('order by m.is_owner desc')) {
```

**G4.** `src/common/guards/jwt-auth.guard.spec.ts` (about line 256).

Find:
```
        role: Role.EMPLOYEE,
        platformAdmin: false,
        rawJwt: 'valid-token',
      });
```
Replace:
```
        role: Role.EMPLOYEE,
        platformAdmin: false,
        isOwner: false,
        rawJwt: 'valid-token',
      });
```

**G5.** `src/common/members/company-members.spec.ts` (about line 111).

Find:
```
      canCreateJobs: false,
      jobApprovalRequired: true,
    });
    expect(member).not.toHaveProperty('skills');
```
Replace:
```
      canCreateJobs: false,
      jobApprovalRequired: true,
      isOwner: false,
    });
    expect(member).not.toHaveProperty('skills');
```

**G6.** `test/helpers/auth-test-utils.ts` — two edits.

G6a. Find:
```
  platformAdmin?: boolean;
  disabled?: boolean;
}
```
Replace:
```
  platformAdmin?: boolean;
  disabled?: boolean;
  /** Story 28-2: this person owns their company. Default false. */
  isOwner?: boolean;
}
```

G6b. Find:
```
          p.tenantId && p.role ? { tenantId: p.tenantId, role: p.role } : null,
```
Replace:
```
          p.tenantId && p.role
            ? { tenantId: p.tenantId, role: p.role, isOwner: p.isOwner ?? false }
            : null,
```

**G7.** `src/members/members.service.spec.ts`. The "serves the exact member view" test lists every key of `getMember`'s answer. P3d adds `isOwner`.

Find:
```
          'headcount',
          'jobApprovalRequired',
```
Replace:
```
          'headcount',
          'isOwner',
          'jobApprovalRequired',
```

### Group L — meta edits (fenzit-meta)

**L1.** `artifacts/implementation-artifacts/deferred-work.md`

Find:
```
- `users.tenant_id` not re-linked on idempotent re-call if it becomes NULL post-creation — RPC's `IF v_inserted THEN` skips FK update on the ON CONFLICT path. Admin data repair scenario; out of scope for Phase 1.
- RPC `setup_tenant_for_owner` callable directly by any authenticated user (no GRANT restriction) — security hardening deferred by user until project is complete.
```
Replace:
```
- ~~`users.tenant_id` not re-linked on idempotent re-call if it becomes NULL post-creation — RPC's `IF v_inserted THEN` skips FK update on the ON CONFLICT path. Admin data repair scenario; out of scope for Phase 1.~~ **CLOSED 2026-12-03 (story 28-2):** stale — `users.tenant_id` no longer exists; company membership lives in `memberships` since the roles rewrite (`20261020000003`).
- ~~RPC `setup_tenant_for_owner` callable directly by any authenticated user (no GRANT restriction) — security hardening deferred by user until project is complete.~~ **CLOSED 2026-12-03 (story 28-2):** stale — `20261020000003` revoked it from public, anon and authenticated and granted only service_role; story 28-2's migration repeats both lines. Live check 2026-12-03: authenticated false, anon false, service_role true.
```

**L2.** `artifacts/implementation-artifacts/sprint-status.yaml` — do **not** edit. The planner sets the status; the build agent reports only.

## Verification (the build agent runs these and pastes the output)

1. **Database after-checks** (`execute_sql`, project `pnlvreaijzslfymlnoti`). Paste each result.

```sql
-- V1: every company with an active, enabled admin has exactly one owner. Expect bad = 0.
select count(*) as bad from public.tenants t
 where exists (select 1 from public.memberships m join public.users u on u.id = m.user_id
                where m.tenant_id = t.id and m.role = 'company_admin'
                  and m.status = 'active' and not u.disabled)
   and (select count(*) from public.memberships m where m.tenant_id = t.id and m.is_owner) <> 1;

-- V2: total owners equals Step 0's companies_with_active_admin (45 on 2026-12-03).
select count(*) as owners from public.memberships where is_owner;

-- V3: where the creator is still an active, enabled admin, the creator is the owner. Expect bad = 0.
select count(*) as bad from public.memberships m join public.tenants t on t.id = m.tenant_id
 where m.is_owner and m.user_id <> t.created_by
   and exists (select 1 from public.memberships c join public.users cu on cu.id = c.user_id
                where c.tenant_id = t.id and c.user_id = t.created_by
                  and c.role = 'company_admin' and c.status = 'active' and not cu.disabled);

-- V4: the check and the index exist. Expect 2 rows.
select conname as name from pg_constraint where conname = 'memberships_owner_is_active_admin'
union all
select indexname from pg_indexes where indexname = 'memberships_one_owner_per_company';

-- V5: the function sets the owner and keeps its grants. Expect true, false, false, true.
select position('is_owner' in pg_get_functiondef('public.setup_tenant_for_owner(uuid,text,text,text,text,text)'::regprocedure)) > 0 as sets_owner,
       has_function_privilege('authenticated', 'public.setup_tenant_for_owner(uuid,text,text,text,text,text)', 'execute') as authenticated_exec,
       has_function_privilege('anon', 'public.setup_tenant_for_owner(uuid,text,text,text,text,text)', 'execute') as anon_exec,
       has_function_privilege('service_role', 'public.setup_tenant_for_owner(uuid,text,text,text,text,text)', 'execute') as service_role_exec;
```

V6: the database refuses demoting and deactivating the owner. Each block must end with **no error** (the check fires and is caught, so nothing changes). If either raises `NOT BLOCKED` or `WRONG CHECK`, **stop and report**.

```sql
do $$
begin
  update public.memberships set role = 'employee'
   where id = (select id from public.memberships where is_owner limit 1);
  raise exception 'NOT BLOCKED (role)';
exception when check_violation then
  declare c text;
  begin
    get stacked diagnostics c = constraint_name;
    if c <> 'memberships_owner_is_active_admin' then
      raise exception 'WRONG CHECK: %', c;
    end if;
  end;
end $$;

do $$
begin
  update public.memberships set status = 'deactivated'
   where id = (select id from public.memberships where is_owner limit 1);
  raise exception 'NOT BLOCKED (status)';
exception when check_violation then
  declare c text;
  begin
    get stacked diagnostics c = constraint_name;
    if c <> 'memberships_owner_is_active_admin' then
      raise exception 'WRONG CHECK: %', c;
    end if;
  end;
end $$;
```

2. **Type check and format** (fenzit-be):

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
bun run typecheck
bun run format:check
```

Both must pass. If `format:check` fails only on files this plan touched, run `bun fmt <those files>`, rerun, and list them in the hand-back.

3. **Existing tests** (fenzit-be). Run both:

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
bun run test
bun --no-env-file run test:e2e
```

`test:e2e` covers the nine mocked e2e specs that import `test/helpers/auth-test-utils.ts` (G6). `bun run test` neither compiles nor runs them. Keep `--no-env-file`: plain `bun run` loads `.env`, which points at the live project. Without it, the real-database specs would run instead of skipping on the stub URL. Never run `test:e2e:real` for this story.

All must pass. **Fallout rule (both commands):** if a spec fails **only** because of the new `isOwner` key, fix just that spot and list `file:line` in the hand-back. It counts as `isOwner` fallout when:
- an expected object in a `toEqual` lacks the key;
- a typed literal no longer compiles because the member shape, the profile or the request user gained the key (add `isOwner: false`);
- an exact key list (`Object.keys(...)`) lacks `'isOwner'` (add `'isOwner'`). Any other failure: **stop and report** with the output. Do not change any other assertion.

4. **Find checks:**

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
grep -rn "order by (m.user_id = t.created_by) desc" src test        # expect: no output
grep -rn "ownerProtectedException()" src | wc -l                    # expect: 7
grep -rn "OWNER_PROTECTED" src/common/enums/error-code.enum.ts       # expect: 1 line
```

5. **Changed files.** Run the same two commands as Step 0 and compare them with the "Before" outputs. Lines that were already there do not count.

```bash
cd /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be
git status --short
git -C /Users/admin/workspace/fenzit-meta status --short
```

Expected new or modified in fenzit-be: the migration, `owner-guard.ts`, `error-code.enum.ts`, `request-user.interface.ts`, `membership-resolver.ts`, `jwt-auth.guard.ts`, `members.service.ts`, `member-remove.ts`, `members.controller.ts`, `default-manager.ts`, `users.service.ts`, `company-members.ts`, `docs/api-contracts.md`, the five spec/helper files of group G (G1–G7: `members.service.spec.ts`, `auth.service.spec.ts`, `jwt-auth.guard.spec.ts`, `company-members.spec.ts`, `test/helpers/auth-test-utils.ts`), plus any fallout specs from step 3. In fenzit-meta: `deferred-work.md` only. Anything else: report it.

## The owner's manual check (after the build, before tests are written)

The owner runs the backend locally against the Fenzit-Be database, or deploys it, then:

1. Sign in to the console as a company's owner. `GET /users/me` shows `"isOwner": true`. Sign in as a second admin of the same company: `"isOwner": false`.
2. As the second admin, on Members: try to deactivate, remove, and change the role of the owner. Each is refused with "The owner can't be removed or changed. Contact Fenzit support to change the owner." The owner's row is unchanged.
3. As the owner, try the same on yourself. You get the same message.
4. As the owner, deactivate and reinstate the second admin. It still works, as before.
5. Create a brand-new company with a new number. Its creator's `/users/me` shows `"isOwner": true`.

## Intended tests (written only after the owner confirms; named here, not built)

- Unit, `members.service.spec.ts`: setActive(false), changeRole (to every other role **and** to the same role) and remove on an owner row → 409 `OWNER_PROTECTED`, and no `update public.memberships` query was issued. The owner acting on themselves → 409 `OWNER_PROTECTED`, not the self message. A non-owner admin acting on themselves → the old self messages, unchanged. Reinstating a non-owner → unchanged.
- Unit, `member-remove.ts` via the import undo path: an owner row → 409 and no write.
- Unit, `jwt-auth.guard.spec.ts`: an owner membership → `isOwner: true`; a platform admin whose resolver row says owner → `isOwner: false`; no membership → `false`.
- Unit, `users.service.spec.ts`: `/me` carries `isOwner` from the request user, for both role branches; a missing value reads false.
- Unit, `default-manager`: the owner wins over an earlier-created admin; a disabled owner falls back to the earliest active admin.
- Real-DB (`test:e2e:real`): a second `is_owner = true` in the same company fails on the unique index; demoting or deactivating the owner fails on the check; `setup_tenant_for_owner` on a new user marks them owner; a repeat call does not create a second owner. **Placement:** `test/helpers/member-functions-fixture.ts` refuses the live project (`LIVE_PROJECT_REF`), and `member-functions-setup-tenant.integration.spec.ts` skips when `POINTS_AT_LIVE`. `.env` points at the live project, so legs added there would skip silently. When the tests are written, put these legs in a suite that is allowed to run on `pnlvreaijzslfymlnoti`, or decide then how to handle the guard. Either way, confirm in the run output that they ran and did not skip.

## Hand-back from the build agent

- Step 0 output ("Before": both `git status` outputs; the pre-check SQL result).
- M1 created, M2 applied (paste the MCP result).
- Each edit A1–A2, R1–R3 (R2a–d), S1–S8 (S3a/b, S5a/b, S7a–c, S8a–c), D1, P1–P4 (P3a–d), G1–G7 (G6a/b), L1: "done" or "stopped: <why>".
- Verification 1–5 output, and any fallout specs (file:line).
- Anything surprising.

## Done when

- All edits are in, the migration is applied, and verification 1–5 is clean.
- The owner has run the manual check and confirms it works.
- Then: the intended tests, `/bmad-code-review`, and a commit in fenzit-be and in fenzit-meta, each only with the owner's consent.

## Release note

Additive backend change. Deploy fenzit-be. No app or console release is needed for 28-2. Story 28-5 (console) is the first reader of `isOwner` and `OWNER_PROTECTED`.

**Order:**
- The migration must be live (V1–V5 green) before any fenzit-be build containing R2 runs anywhere, local runs included. R2c asks `memberships` for `is_owner`. Without the column, `MembershipResolver.resolve` fails and every signed-in request errors.
- The other way round is safe. The deployed (old) build keeps working on the migrated DB, with one exception: deactivating, removing or demoting the owner gets a raw 500 from the check until the new build is deployed. That is accepted pre-launch.

## Plan review

Fresh-context adversarial review, 2026-12-03, read-only, against the live DB and fenzit-be HEAD. All Finds were re-checked as unique; the live function body matches M1's base; the backfill gives 45 owners.

| # | Finding | Triage |
|---|---|---|
| 1 | `members.service.spec.ts` exact key list (`Object.keys(view)`) breaks on `isOwner`; the fallout rule did not cover key lists | **Patched:** G7, plus a key-list clause in the fallout rule |
| 2 | The mocked e2e specs that import `auth-test-utils.ts` (G6) never run | **Patched:** step 3 runs `bun --no-env-file run test:e2e`. The planner added `--no-env-file` because `bun run` auto-loads `.env`, which points at the live project. |
| 3 | The planned real-DB setup test would skip on the live project | **Patched:** placement note in "Intended tests" |
| 4 | D6 overstated where `isOwner` appears | **Patched:** D6 reworded |
| 5 | V6 passed on any CHECK violation | **Patched:** V6 asserts the constraint name |
| 6 | Release order not written down | **Patched:** Release note "Order" |
| 7 | The legacy `remove_member` and `change_member_role` functions have no owner guard | **Accepted:** D12 |
| 8 | Staff purge and restore scripts can leave a company with no owner, or skip the owner row | **Accepted:** D13 |
| 9 | D9 bends project-context rule 6 ("do not extend the legacy functions") | **Owner approved the exception** (2026-12-03); recorded in D9 |
| 10 | A disabled owner blocks locking under 28-4 | **Patched:** handed to 28-4 in D1 |
| 11 | Step 0 wrote snapshots outside the session scratchpad | **Patched:** the snapshots go in the hand-back text |
