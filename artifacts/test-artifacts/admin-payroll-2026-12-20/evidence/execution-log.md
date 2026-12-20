# Admin Payroll QA — execution log

## P0 — Baseline (2026-12-20)

- Live console + API reachable as Test Admin (`9999900020`), TestOwner (`9999900010`), QA EMP Viewer (`9999900051`), Test Employee (`9999900021`) using dev-channel OTP (code not recorded). Tokens kept in `/tmp/payroll-auth.json` only; never written to artifacts.
- API baseline captured to `evidence/p0-api-baseline.json` (all 7 tabs, month status Dec/Nov, lock, runs, audit, heads, PF/ESI/TDS config, overrides, extras, revisions, structures).
- UI baseline captured to `evidence/p0-ui-baseline.json` + screenshots `evidence/ui/p0-baseline/` at 1280×900 and 360×800 for all seven tabs; 0 console errors, 0 horizontal overflow.
- DB baseline via Supabase MCP read-only: `payroll_settings 1` (fixed-26, first 2026-11), `salary_components 1` Basic, `salary_structures 2`, `payroll_deduction_heads 0`, `payroll_pf_config 1` (2026-12-16 covered), `payroll_pf_exclusions 0`, `payroll_esi_config 0`, `payroll_esi_exclusions 0`, `payroll_runs 4` (all Nov completed), `payroll_payslips 2`, `payroll_month_locks 1` (2026-11), `payroll_run_overrides 0`, `payroll_recovery_lines 0`, `payroll_off_cycle_lines 0`, `payroll_slip_sequences 1`; `audit_log` tenant rows 109 (max created_at 2026-12-20 04:12:19 UTC); notifications tenant rows 158.
- Fixture authorization: owner selected "Authorize SQL cleanup (Recommended)" in reply to fixture question. Direct SQL allowed only for temporary `QA PAYROLL —` fixtures/teardown/restoration; no DDL/trigger/constraint bypass. Note `audit_log` is append-only by trigger, so QA audit rows cannot be deleted without forbidden trigger bypass and will be itemised as residual audit entries.
- Baseline checks after read-only API probes: components 1, structures 2, heads 0, pf_config 1, esi_config 0, extras 0, overrides 0, runs 4, audit 109 (no mutations from refusal probes).

## P1–P2 — Read-only API/UI probes (captured)
- `evidence/p1-api-probes.json`: 169 read-only/refusal probes; role matrix 401/403 correct; no 5xx; no DB mutations (counts unchanged 109 audit / 158 notifications).
- `evidence/p2-ui-readonly.json`: 32/32 checks pass after correcting script waits (deep links, statutory alias, past-month locked runs + receipt, revisions deep link, extras locked/future/unknown states, deduction section switch, PF/ESI rules dialogs, exclusions, override dialog, component dialogs validation/focus, structure preview/unsaved guard/discard, role redirects, owner past-month read-only). Zero console errors.

## P3 — Live fixture mutations (`QA PAYROLL —` prefix, TestOwnerWorks, admin dev OTP session)
- Evidence: `evidence/p3-api-mutations.json` (71 API calls, statuses/bodies), `evidence/p6-api-cleanup.json`.
- Components: created/renamed `QA PAYROLL — Allowance Renamed`; duplicate/second-basic refusals; clear Basic designation live (200) then restored true; deactivation refusal while referenced by QA EMP Active 3 revisions returned "QA EMP Active and 2 more" (confirming row-count bug).
- Deduction heads: created flat/percent/midmonth; percent 0/150/1.234 refused 422; update/resume/deactivate; API delete all three (cleanup).
- Settings divisor: saved fixed-30 then restored fixed-26.
- Structures: created TestTech Dec revision (8500→8600 upsert), QA EMP Active Dec 1/10/20 revisions with Basic + QA allowance; preview 8600; deactivation 409; all QA structures removed via SQL.
- Employment: TestTech QA PF/UAN/ESI/PAN/IFSC/bank/designation/department/DOB saved; restored to nulls via API cleanup.
- PF/ESI: future config row 2027-02-01 upserted both PF and ESI; PF/ESI exclusion true then false; all temp rows deleted via SQL cleanup.
- Overrides: TestTech pf_employee 100→125 then cleared (204); Test Employee 50 then cleared via UI Reset all; UI verified populated list, Reset all confirm, toast "All changes removed for December 2026.".
- Extras: bonus create/edit/duplicate 409; arrear; recovery over-salary -9000 accepted because pay+staged earnings allowed; no-ack refusal; recovery -100; repeat 3 months + cancel group (staged rows removed); API cancel remaining lines (recovery first then arrear). All off-cycle rows deleted via service; SQL count 0.
- UI populated checks: `evidence/p4-ui-populated.json`, `evidence/p4-ui-targeted.json`; screenshots `evidence/ui/p4-populated/`. Confirmed live: raw `2026-12-20` date in own deductions table; Reset all works; Structure editor Cancel discards dirty draft with no prompt (reopened value 8600); History shows fallback "Run override cleared" without detail + raw `2026-12` in details; Add extra validation messages, no request.
- Responsive/a11y: `evidence/p5-responsive-a11y.json`; 320/360/390/768/1280 all tabs; only overflow is runs-nov (docSW 486/518/541/824) caused by hidden lock tooltip extending past viewport; axe-core 0 violations all tabs+sections; forced-colors/reduced-motion/print 1280 clean; 5 coarse-pointer controls <44px (breadcrumb, month prev/next 42px, info icon 24px).

## Cleanup SQL (exact; executed 2026-12-20 via Supabase MCP, logged)
```
begin;
delete from public.salary_structures where tenant_id='90ce5b2a-79e7-44f5-a286-bb52f6d92ae9' and effective_from >= '2026-12-01';
delete from public.salary_components where tenant_id='90ce5b2a-79e7-44f5-a286-bb52f6d92ae9' and name like 'QA PAYROLL — %';
delete from public.payroll_pf_config where tenant_id='90ce5b2a-79e7-44f5-a286-bb52f6d92ae9' and effective_from = '2027-02-01';
delete from public.payroll_esi_config where tenant_id='90ce5b2a-79e7-44f5-a286-bb52f6d92ae9' and effective_from = '2027-02-01';
delete from public.payroll_pf_exclusions where tenant_id='90ce5b2a-79e7-44f5-a286-bb52f6d92ae9' and membership_id='f670c830-c2bf-43d7-a484-bee9ffb654cf';
delete from public.payroll_esi_exclusions where tenant_id='90ce5b2a-79e7-44f5-a286-bb52f6d92ae9' and membership_id='f670c830-c2bf-43d7-a484-bee9ffb654cf';
update public.payroll_settings set updated_at='2026-12-04T14:23:55.102586+00:00', updated_by='2db9f2b4-2ced-46c7-8fe7-b0ad5df031b1' where tenant_id='90ce5b2a-79e7-44f5-a286-bb52f6d92ae9' and divisor_convention='fixed-26';
commit;
```
- Post-cleanup counts: components 1, structures 2, heads 0, pf_config 1, esi_config 0, pf_excl 0, esi_excl 0, offcycle 0, overrides 0, recovery 0, runs 4, payslips 2, locks 1, notifications 158; `audit_log` 159 (baseline 109; +50 append-only QA audit rows, cannot delete without forbidden trigger bypass). `payroll_settings` timestamp/actor restored; baseline rows unchanged. Pending: confirm membership updated_at delta (fields restored null) and capture p7 delta.
- Additional restoration: `update public.salary_components set updated_at='2026-11-25T06:49:39.447651+00:00' where id='f6f89207-f3a9-453a-8635-50129519c162';` (Basic component updated_at advanced when QA cleared/restored its basic flag; timestamp restored).
- Baseline delta recorded in `evidence/p7-baseline-delta.md`; TestTech membership fields restored null but `updated_at` remains at cleanup time (baseline timestamp not captured; not guessed).

## Local browser verification of fixes (pre-deploy, localhost:5173 with live API proxy, read-only)
- `evidence/p8-local-fix-verification.json`, screenshots `evidence/ui/p8-local-verify/`: 15/15 checks passed, 0 console errors.
- Verified: PF card resolves December salary month start (baseline 2026-12-16 row no longer shows Deducting; rules dialog shows Starts from 1 Dec 2026); HeadForm blocks 0/150/1.234 with field errors and no POST, mid-month date copy resolves to 1 Jan 2027; History shows "Government deduction amount reset" + "December 2026" with no raw YYYY-MM; Structure editor Cancel opens discard prompt, Keep editing preserves draft, Discard closes with no save; Runs Nov no horizontal overflow at 320/360/390/768/1280 and tooltip fits 360 viewport; lock info click opens receipt.

## Post-fix commits, deploy, CI, and production verification
- BE commit `03553fe` (rebased on `f3bfe84`, then remote coverage baseline commit `cfde914` pulled); FE commits `f71e643` + coverage test `ac56210`.
- GitHub CI: BE Coverage + render-deploy-status for `03553fe` both success; Render deploy success. FE Deploy to Cloudflare for `ac56210`: lint success, deploy job success including build and Cloudflare deploy + coverage ratchet (99.77% baseline maintained); Publish coverage report job failed only because a rerun left duplicate `github-pages` artifacts in the same run (not a code/test/deploy failure). FE full local coverage suite: 4888 pass, coverage ratchet 99.77% = baseline.
- Production probe `evidence/p9-production-probe.json`: 9/9 pass, 0 console errors — PF card `Not deducting` for Dec salary month; PF rules start 1 Dec 2026; History `Government deduction amount reset` + `December 2026`; Structure editor Cancel discard guard + Discard no write; HeadForm percent validation blocks 0 / accepts 100; Runs Nov no overflow at 360; lock tooltip fits 360; API `PATCH /payroll/components/Basic {active:false}` returned 422 `must stay active` (new BE deployed).
- Off-cycle stale-ack live fixture verification (authorized temporary SQL setup/cleanup):
  - Insert: `insert into public.payroll_off_cycle_lines (id, tenant_id, membership_id, month, label, amount, tag, status, acknowledged, created_by) values (gen_random_uuid(), '90ce5b2a-79e7-44f5-a286-bb52f6d92ae9', 'f670c830-c2bf-43d7-a484-bee9ffb654cf', '2026-12', 'QA PAYROLL — stale ack probe', -100, 'bonus', 'staged', false, 'f9bcc7a1-d976-49f5-bc20-99b3c74159e1') returning id;` → id `e4fbc450-31ce-4145-8203-d02981d5273a`.
  - `PATCH /payroll/off-cycle-lines/e4fbc450-... {label:"QA PAYROLL — stale ack probe renamed"}` returned 422 `To recover money, confirm that the company takes responsibility for this deduction.`; row remained label `QA PAYROLL — stale ack probe`, amount -100, acknowledged false (fix deployed live).
  - Delete: `delete from public.payroll_off_cycle_lines where id='e4fbc450-31ce-4145-8203-d02981d5273a' and tenant_id='90ce5b2a-79e7-44f5-a286-bb52f6d92ae9';` → post-check offcycle 0, audit 159 (unchanged), notifications 158, overrides 0.
