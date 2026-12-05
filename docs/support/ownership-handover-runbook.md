# Runbook — move a company's owner (support, manual)

There is no hand-over in the product. Fenzit support moves the owner by hand. Source: the comment in `workspace/core/backend/fenzit-be/supabase/migrations/20261203000001_one_owner_per_company.sql` (story 28-2); extended by story 28-20, because the owner is out of attendance, leave and payroll while every other active member is tracked.

## Before you start

- Every company has exactly one owner (`memberships.is_owner`, unique index, not deferrable).
- The new owner must already be an **active company admin** (a check in the migration enforces it).
- Use the Supabase MCP, in one transaction, on the right company. Take a note of both user ids first.

## Steps

1. Clear the old owner, then mark the new one (this order; the unique index is not deferrable):

   ```sql
   update public.memberships set is_owner = false where tenant_id = '<company>' and is_owner;
   update public.memberships set is_owner = true  where tenant_id = '<company>' and user_id = '<new owner>';
   ```

2. The new owner is now out of tracking, so also, in the same transaction:
   - Clear the new owner's `manager_id` (the owner never has a manager).
   - End the new owner's attendance enrolment.
   - End the new owner's salary structure (effective-dated end; do not delete history).
   - Cancel the new owner's pending leave requests and staged/pending payroll extras.
3. The old owner is now a tracked member:
   - Point the old owner's `manager_id` to the new owner (their leave then routes to the new owner, and pay edits go to the new owner).
   - Enrol them and give them a salary structure only if they should be paid through payroll; otherwise they are skipped and flagged, as any member with no structure.
4. Check any admin or viewer whose `manager_id` pointed at the new owner or the old owner still resolves up the chain (no loop, no pointer to a removed member).

## After

- Confirm the old owner can open the self screens (Account tab) and the new owner gets 403 `ATTENDANCE_NOT_TRACKED` on them.
- Confirm the new owner can lock salary and the old owner cannot (403).
- Record the change in the support ticket with both user ids and the time.
