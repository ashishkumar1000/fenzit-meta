# Story ESI-5 (BE) — Real-database ESI journey tests

Repo: `fenzit-be` (commit there, main only). Parent plan: `plan-esi-configurable-statutory-deduction.md` (read decisions D1–D13 and the "Code review triage — BE" section first). Size: M. No production code change expected; if a test exposes a real bug, fix the code, never weaken the test (CLAUDE.md), and say which layer owns the fix.

## Why
ESI-1/2a/2b are built, unit-tested and pushed (fenzit-be `d146db2`; 270 suites, 5,201 tests). Unit tests cannot reach: the run-engine ESI path, the override read, the import-row mapping, the migration constraints, and tenant isolation. The plan assigns these here. Nothing has been run against a real database or over HTTP yet.

## Scope
Create **one new file** `test/esi-journey.e2e-spec.ts`. Do NOT extend `test/payroll-journey.e2e-spec.ts` (stale, deferred-work :1797-1819). Model it on `test/extras-run-money.e2e-spec.ts` and reuse `test/helpers/payroll-world*.ts` (tenant A with owner + employees + structures + a month of attendance, tenant B with its own owner; months from the DB clock; `IS_REAL_DB` skip guard; `WORLD_PREFIX` cleanup). Split into several files if one passes ~300 lines.

Run with `bun run test:e2e:real` under real Node (`nvm use`); needs `.env`. Target the dummy-data project "Fenzit-Be" only. Test timing rule is satisfied: owner confirmed the feature, tests are the point of this story.

## Test cases (tester mindset: requirement first, not the code's happy path)
Config and API
1. GET `/payroll/esi-config` on a fresh tenant: no rows, `defaults` = 0.75 / 3.25 / 21,000 / 176 / up / basic.
2. First PUT with `covered=true` and a partial field set → 422; full set → 200, audit `payroll.esi_config_saved` holds old + new.
3. Repeat the identical PUT → no new row, no second audit (no-op compares every field).
4. Malformed: rate < 0 or > 100, ceiling 0, ceiling or exemption above ₹1 crore, bad `wage_base` / `rounding`, text money like `"abc"`, `""` → 422, nothing written. Also confirm the DB CHECK constraints reject the same values written directly (service bypass).
5. Effective-dated: a row dated next month does not change this month's run; the run after the boundary uses it.
6. Permission: a user without `payroll.config` gets 403 on every ESI endpoint; employee role too.
7. Tenant isolation: tenant B's owner cannot read or write tenant A's config, exclusions, or another tenant's `userId` (cross-tenant userId → 404/422, nothing written). Composite FK `(membership_id, tenant_id)` rejects a mismatched insert directly.

Exclusions and IP number
8. Exclusion for a member with no ESI number → 422. With a number → set, listed, cleared. Inactive member → refused (`assertMayEditPay(requireActive: true)`).
9. ESI number shape: 9 and 11 digits, letters, spaces → rejected; 10 digits accepted; `''` clears to null.

Run engine (the main gap)
10. Contract wage ₹20,000, basic base, 10-digit IP: employee ₹150.00, employer ₹650.00 (exact, no ₹151 float drift); payslip row has `esi_employee`, `esi_employer`, `esi_wages`, `esi_exempt=false`; `deduction_lines` contains source `esi_employee`.
11. Ceiling boundary on the **contract** wage: ₹21,000 covered, ₹21,001 not covered (all zero). Unpaid leave (LOP) never flips coverage; a wage-tagged extra never flips coverage; a bonus-tagged extra does not enter a gross-base contribution wage.
12. Daily-wage exemption by **paid days**: earned wage ≤ ₹176 × paid days → employee 0.00, employer still computed, `esi_exempt=true`; ₹176.01/day → deducted.
13. Each rounding mode (`up`, `nearest`, `none`) on a value with paise.
14. No IP number → no deduction + run warning "no ESI number — ESI is not deducted"; excluded member → none; switch off → none for everyone.
15. Override (`esi_employee`) end to end through the override endpoint: replaces the figure and clears `esi_exempt`; never creates eligibility (uncovered / excluded / no-IP member stays 0); the DB `payroll_run_overrides.field` check accepts `esi_employee`.
16. Net-floor: PF, then ESI, then TDS order; a net too low to cover ESI → `esiShort` warning, no carry-forward.
17. Locked slip unchanged: lock a run, edit the config, re-read the payslip — same figures (`esi_wages` snapshot).
18. Re-running the same month is idempotent (no duplicate payslip, same ESI).
19. A deduction head named "ESI" (any case, "ESI contribution") → 422; "Resident" style names still allowed.

Payslip surface
20. Payslip API returns `esiEmployee` / `esiEmployer` as numbers; PDF template renders the ESI row once (not again under "others").

Import
21. Employee import with an `ESI Number` column: valid row writes `memberships.esi_number`; invalid shape rejected per row; blank leaves it unchanged.

## Done when
- The new file passes against Fenzit-Be, twice in a row (no leftover rows, `WORLD_PREFIX` sweep clean).
- `bun run format`, `bunx tsc`, and the full unit suite still green.
- `/bmad-code-review` run before commit (ask the owner for consent to commit and push).
- Plan doc: tick ESI-5 and record any finding; update `sprint-status.yaml`.
- Do not commit `bun.lock`.
