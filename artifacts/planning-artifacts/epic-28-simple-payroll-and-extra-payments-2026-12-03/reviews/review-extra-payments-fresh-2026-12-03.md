> History note (2026-12-03): Epic 29 and Epic 28 were merged into Epic 28 "Simple Payroll and Extra Payments". Story numbers in this review are the ORIGINAL ones: 29-1..29-6 → now 28-1..28-6; old 28-1..28-9 → now specs XP-1..XP-9. See `../epics.md`.

# Fresh review — Epic 28 Extra Payments (PRD + addendum + epics)

| | |
|---|---|
| Date | 2026-12-03 |
| Reviewer | fresh-context product + engineering reviewer (no anchoring on earlier reports; they were read after this pass) |
| Inputs | `prds/prd-Fenzit-2026-12-03/prd.md`, `addendum.md`, `epic-extra-payments-2026-12-03/epics.md`, sprint-status epic-28 + 23-7/23-9/23-11/26-9/26-12 entries, `deferred-work.md` |
| Verified against | fenzit-be `959d974` (main), fenzit-web `cf15cfd` (main), fenzit-app (working tree), live schema of Fenzit-Be via Supabase MCP (read-only: PG 17.6; `payroll_off_cycle_lines` 0 rows, `payroll_recovery_lines` 0 rows; membership statuses in use `active, invited, removed`) |
| Scope | Read-only. PRD, addendum and epics are untouched — this report is the vehicle for changes. |

## Verdict

The model (one employee + one month + optional date + free label + signed amount + PF
treatment + status) is right and small. The UI half of the epic fits the console well.
The money half does **not** fit the shipped engine the way the addendum says it does.
The addendum's "the engine needs no math change" is wrong in three places that move
real rupees: the 50% cap carry-forward already exists as a different mechanism, the
TDS estimate forgets an extra payment after its own month, and the run reads the
lines outside its lock so an edit or cancel mid-run desynchronises payslip and line.
None of these need a bigger product — they need the stories to build on what exists.

Severity count: **critical 2 · high 8 · medium 10 · low 5** (25 findings).
Triage: **patch 16 · ask-owner 7 (all answered 2026-12-03, see "Owner decisions") · accept-with-reason 2** (F-1, F-3 and F-5 carry both
an owner question and a patch that holds whichever way the owner answers).

## Findings

Each finding: evidence (file:line), consequence, triage. "Patch" items are folded into
the story files under `stories/` and marked "(from fresh review F-n)".

### Critical

**F-1 — The carry-forward in FR-17 duplicates a shipped mechanism that works differently.** *ask-owner (Q1) + patch → answered: shipped ledger only, cap removed (D1)*
Evidence: the run already carries cap excess forward, through `payroll_recovery_lines`
(`supabase/migrations/20261118000000_payroll_run_tables.sql:81-90` — `month_raised`,
`original_amount`, `outstanding_amount`; unique `(tenant, membership, month_raised)` in
`20261118120000_offcycle_and_recovery_hardening.sql`). The engine raises the excess in
its write tx (`payroll-run-engine.service.ts:366-397`) and the next run of any later
month absorbs it as a `recovery:<month>` deduction (`:1156-1162`), reconciled by row id
(`:1192-1213`). The excess is the excess of the **whole** deduction set — PF, TDS,
heads, older recoveries and off-cycle negatives together (`run-math.ts:56-89`) — so it
cannot be attributed to one extra-payment line.
The addendum instead adds a staged `carry_forward` off-cycle row "for the next unlocked
month, linked to the original". Built as written, a capped recovery is collected
**twice**: once through the shipped recovery ledger and once through the new row —
unless the shipped raise is removed, which changes 23-9's re-run idempotency
(delete-untouched / merge-partially-absorbed rules, `:358-397`).
Consequence: double deduction from an employee's salary, or a rewrite of proven 23-9
logic. Patch either way: whichever model wins, exactly one mechanism carries a
remainder, and the tab/card/payslip read "recovered vs carried" from it.

**F-2 — The run reads the month's lines outside its lock; an edit or cancel mid-run splits the payslip from the line.** *patch*
Evidence: `computeMonth` reads `payroll_off_cycle_lines` with the plain client
(`payroll-run-engine.service.ts:722-748`) before the write tx takes the advisory key
(`:234-238`). PATCH and DELETE take the same key (`payroll-offcycle.service.ts:236-241`,
`:375-379`) but nothing stops them between the read and the write tx. The flip
re-checks only `status = 'staged'` and `month` (`:341-349`), not amount or existence.
So: (a) owner edits ₹5,000 → ₹500 during the read-to-write gap → payslip pays ₹5,000,
line shows ₹500 Applied; (b) owner cancels → payslip pays a line that no longer exists.
NFR-2 states the right rule ("refused with 'Payroll is running'") but no story builds it.
Fix (BE, owning layer): every create/edit/cancel refuses with 409
`PAYROLL_RUN_IN_PROGRESS` (existing key, `error-code.enum.ts:168`) when a run for that
month is `queued` or `running`, checked inside the advisory-keyed tx; and the engine's
write tx verifies the captured lines are unchanged (compare `updated_at` of the
captured id set) and fails the run with a plain reason if not.

### High

**F-3 — TDS forgets an extra payment after its own month.** *patch + ask-owner (Q3) → answered: spread, remembered all year (D3)*
Evidence: `tdsProjection` annual = current monthly structure × months employed +
**this run month's** off-cycle amounts only (`run-math.ts:102-118`; engine passes
`tdsAnnualWithOffCycle(0, memberOffCycle)` for the run month, `:1128-1138`). In the
next month the bonus is gone from the annual estimate, while `priorFyTds` keeps the
tax already taken. A November ₹1,00,000 bonus raises November's TDS, then December
to March re-estimate without it and under-deduct; a recovery does the reverse.
FR-25 ("every line joins the payroll month's FY TDS estimate") is not true today
beyond the first month. Fix (BE): the annual estimate adds every **applied** line of
the FY's earlier months plus the run month's lines. Owner question Q3 on lump-sum vs
spread.

**F-4 — The 50% cap scales statutory deductions, so "a recovery is capped at 50%" is not what happens.** *ask-owner (Q2) → answered: cap removed everywhere (D1)*
Evidence: `capClamp` scales every line proportionally — PF, TDS, heads, recoveries
(`run-math.ts:70-81`); the clamped PF is written as both employee and employer PF
(`payroll-run-engine.service.ts:1229-1231`, `pf_employer: clampedPf` at `:1254`). A
large recovery therefore cuts this month's PF (and employer PF) and TDS, and the cut
part re-appears next month as a generic "Recovery" deduction — PF money labelled as
a recovery. Pre-existing 23-9 behaviour, but Epic 28 makes big recoveries a
one-click action. Q2 asks for the cap order.

**F-5 — The employee app is a missing layer.** *ask-owner (Q5) + patch → answered: app slice in 28-6 (D5)*
Evidence: `fenzit-app/src/features/payslips/payslipModel.ts:76-84` maps
`pf_employee`, `tds`, `head:`, `recovery:` — **not** `offcycle-recovery:`, so an
employee today sees the raw source string "offcycle-recovery:Advance clawback".
`PayslipDetailScreen.tsx:161-166` keys earnings by `line.name` and deductions by
`source:amount` (`:180`), which collide once FR-8 allows the same label on two dates.
FR-23's "how much was recovered this month and how much next month" has no app
surface. The epic lists only BE and web.

**F-6 — The Salary Runs panel depends on the list FR-18 removes.** *patch*
Evidence: `RunsPanel.tsx:95` fails the whole panel when the off-cycle slice fails; the
lock dialog lists staged lines from that same read (`:464`, `:565-586`). Removing the
list (28.1) without keeping a staged read breaks the lock warning, and 28.1 ships
before the reminder (28.5). Fix: 28.1 keeps the staged read for the lock dialog and
moves the reminder in with the removal (or 28.5 lands in the same web release).

**F-7 — The reminder counts only "the coming run's month"; a line added to a month that already ran never gets paid.** *patch*
Evidence: shipped flips only the ids captured by a run (`:341-349`); a line staged into
a month that already has a completed run stays Staged until someone re-runs. FR-6
allows any unlocked, non-future month, and FR-14's correction target ("earliest
unlocked month at or after the original") is often exactly such a month. FR-22 never
says "re-run needed". Fix: the reminder reports staged lines per unlocked month, and
flags a month whose newest completed run is older than its newest staged line with
"Re-run {month} to include them".

**F-8 — No read can answer the stranded count, and the list read truncates.** *patch*
Evidence: `GET /payroll/off-cycle-lines` filters by one month or none, newest first,
`limit(200)` (`payroll-offcycle.service.ts:143-172`). FR-22's "{n} stranded in locked
months" needs a cross-month staged count; FR-19's "every month's lines stay visible"
silently fails past 200 rows unfiltered. Fix: a small `GET
/payroll/off-cycle-lines/summary` (counts by month and state, locked flag); the month
read has no row cap (it is bounded by the month).

**F-9 — Error copy says "off-cycle" and the web shows BE copy verbatim.** *patch*
Evidence: every BE message says "off-cycle line" (`payroll-offcycle.service.ts:115`,
`:202`, `:426`, `:431`, `:458`, `:534`); the console renders BE 4xx copy as-is
(`payrollRunAction.ts:9-13`, `withPayrollError`). The feature is called "Extra
payments" everywhere in the PRD and the existing UI (`OffCycleList.tsx:24`). Fix in
BE (owning layer — every consumer gets plain copy): rewrite messages to "extra
payment" wording; the web keeps rendering verbatim.

**F-10 — Payslip line names and deduction sources collide once dates exist.** *patch*
Evidence: earnings are named `Off-cycle: ${label}` (`offcycle-math.ts:43-48`),
deductions sourced `offcycle-recovery:${label}` (`:57-66`), PDF strips the prefix
(`reports/registry/payslip.template.ts:99-113`). Two recoveries "Canteen" on the 10th
and 15th produce identical sources; the cap sort and both renderers cannot tell them
apart. Fix: the snapshot name carries the date (`{label} ({d MMM})`, arrear form per
FR-23) and the source carries the line id
(`offcycle-recovery:<lineId>:<label>`), with PDF and app labelers updated together.

### Medium

**F-11 — Schema change split across 28.1 and 28.2 means two unique-key swaps.** *patch*
28.1 needs FR-15's case-insensitive key; 28.2 adds `work_date` into the same key. Do
one migration in 28.1: `work_date`, `source_line_id`, `source_kind`, and
`create unique index … (tenant_id, membership_id, month, lower(label), work_date)
nulls not distinct` (PG 17 verified live, so no partial-index pair is needed; label is
already stored trimmed by `payroll_off_cycle_lines_label_trimmed_check`). Prod holds
0 rows, so the swap is safe.

**F-12 — A correction carrying the original work date is refused across a financial year.** *patch*
FR-14 builds the label from the original's date; FR-7 refuses any work date outside
the payroll month's FY. A March line corrected in April would fail FR-7 if the date
is copied. Fix: a correction is month-level (no work date); the date lives in the label.

**F-13 — Correcting a "Part of salary" earning cannot return the PF already taken.** *ask-owner (Q6) → answered: prefill original, editable, PF note (D6)*
The original's PF was deducted from the employee; a full opposite-sign recovery takes
back the gross, so the employee loses the PF share twice-over in net terms (PF sits
in their PF account, not lost, but net pay drops by more than they received).

**F-14 — FR-5's "join PF in work-date order" changes no rupee.** *patch*
`pfDeduction` takes 12% × min(base, ceiling) on the summed base (`statutory.ts:56-60`;
engine `:1111-1114`). Order only matters if the payslip shows per-line PF join, which
no FR asks for. Fix: state the rule as "salary extras add to PF wages; PF wages stay
capped at the ceiling" and drop the ordering clause from the build contract.

**F-15 — FR-10's confirmation promises TDS and net the console cannot compute honestly.** *ask-owner (Q4) → answered: plain warning (D4)*
No preview endpoint exists (26-5 plans `POST /payroll/runs/preview`, not built). A
client-side TDS figure would be a second, drifting tax engine — 26-9 already ruled
"BE truth over client math".

**F-16 — Cancel audit can vanish with the row.** *patch*
Cancel is a hard delete; its audit is best-effort post-commit
(`payroll-offcycle.service.ts:395-412`, `writeAuditRow` swallows failures,
`payroll.helpers.ts:50-89`) and sets `targetUser: null`. The addendum calls the audit
row "the surviving record". Fix: cancel writes its audit row inside the delete tx
(`select public.write_audit_row(...)`) with the employee as target; add/edit keep the
house best-effort idiom (the row itself survives).

**F-17 — The leaver's final run is not "capped at 50%".** *patch*
`finalRunCap` deducts TDS and recovery-shaped lines in full outside the cap, flooring
net at zero (`offcycle-math.ts:136-217`). FR-17 reads as universal. Fix: 28.6 states
the shipped final-run exception explicitly; no behaviour change.

**F-18 — The tab's default month lands on a locked month after every lock.** *patch*
FR-19 defaults to the newest run's month (`payrollRunLoaders.ts:74-76` idiom). Once
locked, Add is disabled on arrival — the most common visit. Fix: default to the newest
run's month if unlocked, else the next month up to the current month.

**F-19 — Service and panel files are already over the 300-line house limit.** *patch*
`payroll-offcycle.service.ts` 599, `payroll-run-engine.service.ts` 1,387,
`RunsPanel.tsx` 693. Stories that touch them split out what they add (validation
module, correction module, reminder component) rather than grow them.

**F-20 — 26-9 and 26-12 overlap or contradict the epic.** *ask-owner (Q7) → answered: 26-9 superseded, 26-12 becomes story 28-9 (D7)* — see the
section below.

### Low

**F-21 — Idempotency key lifecycle for "Add another" is unspecified.** *patch* —
the interceptor keys on `x-idempotency-key` + body hash
(`common/interceptors/idempotency.interceptor.ts:17`, `:54-62`); the web mints one
key per dialog submission, reuses it on retry, mints a fresh one after a success
(pattern: `meCreateJobLoaders.ts:40-63`).

**F-22 — Nested picker Escape closes the dialog.** *patch* — the ledgered 23-11 defer
(`deferred-work.md:1304`) bites the Add dialog's employee picker; 28.1 owns it.

**F-23 — Web "today" is IST-hardcoded (`istToday`).** *accept-with-reason* — all
tenants are Indian; the BE (`tenantToday`, `payroll-offcycle.service.ts:564-576`) is
the gate and the web only pre-filters.

**F-24 — Two-tab edit race on amount/label is last-write-wins.** *accept-with-reason*
— single owner per company (PRD §2), the edit audit carries old/new pairs, and the
month/employee re-target race is already 409'd (`:266-275`).

**F-25 — The FR coverage map puts every NFR in 28.8 only.** *patch* — NFR-2/3/4/5 are
build behaviour; each build story carries its own NFR ACs, and 28.8 verifies across.

## Internal consistency notes

- FR-14 target "earliest unlocked month at or after the original" vs FR-6 "not in the
  future": when the original's month and all later months up to today are locked,
  there is no valid target. Story 28.4 defines the refusal copy (patch, folded).
- FR-22 "coming run's month" is undefined; replaced by F-7's per-month rule.
- §8 "the only line that may reach a later month is the system-created Carried forward
  recovery" depends on Q1. (Rewritten in the PRD after D1.)
- Epic text for 28.4 lets the owner "edit … employee" — consistent with the shipped
  PATCH `membershipId`; the addendum hides only the month re-target. Kept.
- 31/31 FR coverage holds on paper; FR-24 and most of FR-12 are already shipped
  (`payroll-payslips.service.ts:173-177`, `:287`), so 28.6 verifies rather than builds them.

## 26-9 overlap — recommendation: **supersede, do not fold**

Epic 28 covers every 26-9 scope item except two it deliberately drops (the re-target
control, and the client-side cap estimate, which 26-9 itself flagged as dishonest
risk). Folding would keep a second story card alive whose ACs contradict the PRD
(re-target reachable; "estimated" cap preview). Supersede: mark 26-9
`superseded-by: epic-28`, and carry its two still-valid ACs into 28.1 ("every BE
422/409 has matching inline copy, contract-pinned", "disable future months
client-side with the reason"). The 23-11 ledger entry (`deferred-work.md:1302`) moves
to 28.1 as owned and closes there.
26-12 (recurring, expand-at-staging) contradicts the PRD non-goal "recurring lines"
and extends 26-9's sheet. Recommendation: park 26-12 out of epic 26 into the
addendum's "Deferred with triggers" (first retention bonus / EMI request). Q7.
**Owner (2026-12-03):** 26-9 superseded as recommended; 26-12 kept in scope instead,
rebuilt as story 28-9.

## Owner decisions (answered 2026-12-03)

All seven questions are answered; PRD, addendum, epics and stories are updated.

1. **Q1 (F-1) — D1.** No PRD carry-forward line and no `carry_forward` kind. Any
   remainder the run cannot deduct goes through the shipped `payroll_recovery_lines`
   ledger. The owner went further: **remove the 50% cap everywhere** (all deductions,
   not only extras). The owner can recover any amount.
2. **Q2 (F-4) — moot under D1.** No cap, so no cap order. A recovery above the month's
   gross is **blocked at entry** (422 `RECOVERY_MORE_THAN_PAY`, naming the most
   allowed). At the run: PF and TDS in full first, the rest in full, net floored at
   zero, remainder carried once by the ledger (28-6).
3. **Q3 (F-3) — D3.** Keep the spread; fix the forgetting (applied lines of earlier
   months stay in the FY estimate).
4. **Q4 (F-15) — D4.** Plain warning for big earnings, no PF/TDS/net. The recovery half
   of FR-10 is replaced by the D1 block.
5. **Q5 (F-5) — D5.** fenzit-app slice in 28-6; backend deploys first.
6. **Q6 (F-13) — D6.** Prefill the original amount, editable, with the PF note.
7. **Q7 (F-20) — D7.** 26-9 superseded by epic 28 (its two ACs are 28-1 AC 18–19; the
   23-11 ledger entry is owned by 28-1). 26-12 is **not parked**: the owner moved
   recurring into scope as FR-32 / **story 28-9** (repeat 2–12 months, independent
   lines, Cancel remaining months, leaver flag).

Plan-time detail still for the owner (raised in 28-6): the order non-statutory
deductions take when a run's pay cannot cover them all, and what gives way if PF and
TDS alone exceed gross.

## Comparison with the earlier reviews

**Agree** (and the PRD already absorbed them): direction as sign only; no categories;
re-target out of the console; one shared renderer for tab and card; recoveries never
touch PF; orphan as warning not crash; stranded lines surfaced; correction line as
the fix; confirmation above gross; carry-forward needs a record (rubric's critical).

**Disagree:**
- Edge-case #1 (allow an exited employee's arrear as final settlement): the PRD's
  non-goal is the simpler, safer v1 and the shipped final run already settles the
  exit month. Keep the non-goal.
- Adversarial #2 (make the work date required): optional is fine once the unique key
  uses `nulls not distinct` (F-11); a forced month-end date would print fake dates on
  payslips.
- The rubric's critical fix — "an auto-created linked line" — is exactly what collides
  with the shipped recovery ledger (F-1). The earlier reviews did not check the engine.

**Missed by both:** F-1 (duplicate carry-forward mechanism), F-2 (run reads outside
the lock — edge #11 named the risk generically but no fix landed in a story), F-3
(TDS forgetting), F-4 (cap scales PF/TDS), F-5 (app layer and the raw-source bug),
F-6 (lock dialog depends on the removed list), F-7 (ran-month lines never paid),
F-9 (verbatim off-cycle copy), F-10 (source collisions), F-12 (cross-FY correction
date), F-14 (PF ordering is a no-op).

## Story files

`stories/28-1 … 28-9` carry the folded patches and the owner decisions above
(28-9 added 2026-12-03).

## Owner simplification 2026-12-03

After Epic 29 (Salary Simplification) made payroll one month at a time, the owner
approved four simplifications for small businesses (under 500 employees, unorganised
sector). Full wording in the PRD's "Owner simplification 2026-12-03" section.

| Decision | What changes | Findings made moot or reshaped |
|---|---|---|
| **S1** No work date | A line is employee + month + reason + amount + treatment. FR-7 withdrawn; 28-2 withdrawn; Add another moved to 28-1. | **F-10** (dated names) moot — line names are the label; deduction source keeps the line id. **F-11** reduced to one key swap with no date. **F-12** moot. **F-14** moot (no work-date order; creation order). |
| **S2** No linked corrections | FR-14 withdrawn; a mistake is fixed by a normal new line in the current salary month; 28-4 becomes "Edit or cancel a staged line". | **F-12**, **F-13** moot (D6 superseded). |
| **S3** Treatment as one tick box | "This is salary owed from an earlier month (PF applies)", off by default; PF headroom in creation order. | **F-14** closed by the simpler rule. |
| **S4** No stranded lines | Lines only in the current salary month (28-9 repeats excepted); lock refused while the month has a Staged line (28-5, extends Epic 29's 29-4). | **F-7** reshaped — a line added after the run blocks the lock instead of waiting for a re-run. **F-8** moot (no stranded count; staged counts ride Epic 29's month status, no summary endpoint). **F-18** moot (the tab defaults to the salary month). |
