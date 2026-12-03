---
title: '28-1 — Update the payroll contract (DOCS)'
type: 'docs'
created: '2026-12-03'
status: 'ready-for-dev — reviewed 2026-12-03, patches folded in, owner question answered'
category: 'DOCS'
repo: 'fenzit-meta only (no code, no migration)'
story: 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md §Story 28-1'
context:
  - 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md (Part A: SR1–SR11, SNR1–SNR4)'
  - 'artifacts/planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/reviews/review-salary-simplification-2026-12-03.md (F14, D1–D7)'
  - 'artifacts/specs/spec-payroll/SPEC.md'
  - 'artifacts/specs/spec-payroll/canonical-fixture.md'
---

# Plan — 28-1 Update the payroll contract

## What this story does (one paragraph)

The new payroll rules (Epic 28 Part A) are:

- A salary month runs from the 1st to the last day.
- There is no cut-off day, no pay date and no per-state switch.
- Months are worked one at a time.
- One company owner locks.

This story changes **only documents**, so that every later story (28-2 onward) builds against the new rules. No code, test, migration or database work happens here. Every edit below is an exact find-and-replace. The build agent copies the text and does not reword it.

## Rules for the build agent

1. Edit only the files listed below. Do not touch `workspace/core/**`.
2. For each edit, the **Find** text is an exact substring of the file and occurs once. If a Find does not match exactly once, **stop and report**. Do not improvise.
3. Keep the replacement text exactly as written: wording, bold and punctuation.
4. Do not reflow or re-wrap other lines.
5. Run the checks in "Verification" at the end and paste their output in the hand-back.
6. Do not commit. The owner commits after `/bmad-code-review`.

## Ledger scan (house rule)

| Ledger item | Decision |
|---|---|
| `deferred-work.md` line 1290 (RESOLVED, locked-month leave gate, says "the run opens on the cut-off day") | Owned by this story: append a "superseded" note (Edit L1). |
| Line 1293 (RESOLVED, journey leg "post-cut-off → 200") | History. The leg itself is rewritten in story 28-3. It is mentioned in the L1 note, so no separate edit. |
| No other open entry names 28-1. | — |

## Scope decisions (accepted with reason)

- **The 50% cap is not rewritten here.** Removing it (D1) and re-working fixture variant D belong to story 28-12 (XP-6 item 5), and the money proof belongs to 28-18. This story adds only a one-line pointer in two places (S8, S12) so no one builds the cap anew.
- **`specs/spec-payroll/stories.yaml` and the `REVIEW-*.json` files are the shipped Epic 23 history.** Rewriting history is wrong. `stories.yaml` gets a one-line header note (Y1). The JSON files are left alone.
- **Review files** (`prds/.../review-*.md`, `epic-28.../reviews/*`) are history and are not touched.
- **The backend journey test** asserts the old November row (`test/payroll-journey.e2e-spec.ts:4004-4007`: gross `29615.39`, net `26876.93`). The code it tests is unchanged until 28-3, so it stays green. **28-3 owns updating it** to the new November row (gross 30,800.00, net 27,960.00) and adding the October late-leave row. That is noted on 28-3 in the sprint status (Edit T2).
- **The fixture has no separate "Sep 26–30" rows.** The prior-period idea appears only in the Effective dating prose, which is fixed by X5.
- **The Epic 25 QA plan** (`attendance-payroll-qa-test-plan.md`), the Frappe benchmark, the research digests and `plan-23-*` are history and are not edited. A future payroll regression pass must re-derive cases N35/E29/H9 under Epic 28.
- **26-5 preview scope** (whether preview is limited to the salary month, and the first-salary-month bound for a company that has never run) is decided in 26-5's own plan. E3 only removes the cut-off wording.
- **The word "owner" in the SPEC.** It is used loosely ("owner-corrected", "owner sets") to mean any company admin. Rather than rewrite more than ten clauses, add one terminology note (S1). The CAP-9 text uses "owner" in the new strict sense.

## Fixture re-derivation (checked by hand, 2026-12-03)

**Variant G, late leave.** This is the base variant plus one unpaid full-day leave on Tue 27 Oct 2026. It is a working day: the Sundays are 4, 11, 18 and 25 Oct.

| Line | Value |
|---|---|
| Payable days | min(31, 26) = 26 |
| LOP-equivalent days | 3.5 + 1.0 = 4.5 |
| Paid days | 21.5 |
| Basic line | 20,000 × 21.5/26 = 16,538.4615… → 16,538.46 |
| HRA line | 8,000 × 21.5/26 = 6,615.3846… → 6,615.38 |
| Gross (sum of rounded lines) | **23,153.84** |
| PF | 12% × 16,538.4615… = 1,984.6154… → **1,984.62** (ceiling 25,000 not binding) |
| TDS | 0.00 (structure unchanged from base) |
| PT | 200.00 |
| Net | 23,153.84 − 1,984.62 − 200.00 = **20,969.22** |

**Variant G, November.** Uses the F revision of 30,800. The 27 Oct leave stays in October.

| Line | Value |
|---|---|
| Payable / LOP | 26 / 0 |
| Gross | Basic 22,000.00 + HRA 8,800.00 = **30,800.00** |
| PF | 12% × min(22,000, 25,000) = **2,640.00** |
| TDS | 30,800 × 7 (Sep–Mar) − 75,000 = 1,40,600 → below ₹4,00,000 → **0.00** |
| PT | 200.00 |
| Net | 30,800.00 − 2,640.00 − 200.00 = **27,960.00** |

This replaces the old November row (LOP 1.0, gross 29,615.39, net 26,876.93), which depended on the 25th cut-off.

---

## Edits

Paths are relative to `/Users/admin/workspace/fenzit-meta/artifacts/`.

### File 1 — `specs/spec-payroll/SPEC.md`

**S1 — terminology note.**
Find:
```
> **Canonical contract.** This SPEC and `companions:`
```
Replace with:
```
> **Terminology (2026-12-03, Epic 28).** Every other use of "owner" in this SPEC (owner-corrected, owner override, owner-set, owners/admins, owner-or-own) means any company admin. The company **owner** in CAP-8/CAP-9 is the one super admin per company (Epic 28 SR4) who alone locks a month. Where the companion research describes a cut-off → run → pay-date cadence, Epic 28 Part A supersedes it.

> **Canonical contract.** This SPEC and `companions:`
```

**S2 — CAP-3 run bound.**
Find:
```
a run is accepted only for months on/after the company's first payroll month (the earliest month any employee's join date falls in — fixture: 2026-09) and only from the month's cut-off day onward (tenant tz, attendance inclusive of the cut-off day) — future months and pre-cut-off attempts are rejected with a plain-English reason.
```
Replace with:
```
a run is accepted only for the company's **salary month** (CAP-8) and only once that month has ended (tenant tz) — any other month is rejected with a plain-English reason ("Lock October first", "You can run December from 1 January"); any company admin can run and re-run it.
```

**S3 — CAP-4 (both lines).**
Find:
```
  - **intent:** Company admin can set the LOP divisor convention (calendar days | fixed-30 | fixed-26, default fixed-26); the setting is effective-dated and resolves per month-start resolution (Run arithmetic).
  - **success:** The canonical fixture under each convention produces its own distinct expected row (fixture §Divisor conventions); a change applies from its effective date — an unlocked month re-runs on the divisor effective for that month; locked history keeps snapshots.
```
Replace with:
```
  - **intent:** Company admin can set the LOP divisor convention (calendar days | fixed-30 | fixed-26, default fixed-26). It is one company setting with no history: a change is used by the next run of the unlocked salary month; locked payslips keep their snapshot; every change is audited with its old and new values.
  - **success:** The canonical fixture under each convention produces its own distinct expected row (fixture §Divisor conventions); after a change, re-running the salary month uses the new divisor; locked payslips keep their snapshot; the owner cannot lock a month whose last run used a different divisor from the current setting (CAP-9).
```

**S4 — CAP-7 date of issue.**
Find:
```
on the **central Form V template (Code on Wages (Central) Rules, 2026, rule 52)** — date of issue;
```
Replace with:
```
on the **central Form V template (Code on Wages (Central) Rules, 2026, rule 52)** — date of issue (the date the month was locked — saved on every payslip row of that month inside the lock transaction, so the PDF renders it from the snapshot; a pre-lock admin preview prints "Not issued yet");
```

**S5 — CAP-7 payment date.**
Find:
```
slip number (unique per tenant per salary period), payment date.
```
Replace with:
```
slip number (unique per tenant per salary period), wage divisor. There is no payment date and no attendance cut-off on the slip. The payslip API keeps `cutoffDay: null` and `payDate: null` until old app builds age out (Epic 28 SNR3).
```

**S6 — CAP-8 rewritten.**
Find (the three lines starting `- **CAP-8 — Payroll calendar**` and ending `the pay date prints on generated payslips.`):
```
- **CAP-8 — Payroll calendar**
```
Replace the heading line and its two bullet lines (intent and success) with:
```
- **CAP-8 — Salary month (one month at a time)**
  - **intent:** A salary month is the 1st to the last calendar day in the tenant timezone; payable days, LOP and the attendance freeze use that month only — there is no cut-off day and no pay date setting. The company works one month at a time: the **salary month** is the oldest month that is not locked, counting from the company's **first salary month** — the month before the company's first run, saved on that first run and never moved (earlier months were paid outside Fenzit and are never run). Only the salary month can be run, re-run or locked, and only once it has ended. Salary Runs reminds the admins, counting days in the month after the salary month: from the 1st to the 7th, if not run, run and pay by the 7th (CoW s.17(1)) — phase `due`; after a run that is not locked, the owner must review and lock — phase `awaitingLock`; from the 8th while not locked, run or not, a red overdue notice — phase `overdue`, which wins over the other two; before the salary month has ended there is no reminder (phase null).
  - **success:** On 3 December (tenant tz) with November the salary month, running November covers 1–30 November and running December is rejected ("You can run December from 1 January"); with October not locked, running November is rejected ("Lock October first"); a company whose first run is on 3 December saves November as its first salary month and can never run October; an unpaid leave on 27 October (fixture G) counts in October's run only; month status returns `runnableMonth` (always the salary month, even before it has ended — the Run action is refused until it ends), the reminder phase (`due` | `awaitingLock` | `overdue` | null) and the salary month's pending-leave and missing-check-out counts; it also returns `divisorConvention` and `lastRunDivisor`, and `cutoffDay`, `payDate` and `effectiveFrom` as null for older consoles.
```
(The old intent line begins `  - **intent:** Company admin can configure the attendance cut-off day`, and the old success line ends `the pay date prints on generated payslips.`. Delete both.)

**S7 — CAP-9 rewritten.**
Replace the two bullet lines under `- **CAP-9 — Payroll lock**`. The old intent begins `  - **intent:** Company admin can lock a payroll month` and the old success ends `lists any outstanding staged off-cycle lines.`. The new lines are:
```
  - **intent:** The company **owner** can lock the salary month (CAP-8) — permanent in v1, no unlock; a non-owner admin gets 403 ("Only {owner name} can lock salary"). Lock is rejected with HTTP 409 and a plain reason when the month is not the salary month, has not ended, has never completed a run, has a run in progress, is already locked, was last run with a different divisor from the current setting ("Run again before locking"), or still has a Staged extra payment (Epic 28 story 28-11, `PAYROLL_EXTRAS_NOT_IN_RUN`). The lock freezes the month against re-run, payslip edit, and off-cycle targeting, each rejected with HTTP 409 `PAYROLL_MONTH_LOCKED`; the month-status API returns `locked: true`. Structures and deduction heads are effective-dated rows and the divisor is a single setting — a locked month keeps its snapshotted values, so no config edit is ever blocked. The lock freezes every attendance and leave date of the month (1st to last day); dates in unlocked months stay editable. The owner-only and in-order checks run inside the lock transaction under the payroll advisory lock; hiding the button in the client is never the guard.
  - **success:** Each enumerated operation after locking returns 409 with that code; each lock refusal above returns its plain reason and nothing locks; a non-owner admin's lock returns 403; the month-status API exposes `locked`, `canLock`, `lockBlockedReason` and `ownerName` for the web UI; the lock confirmation states its permanence and the off-cycle remedy.
```

**S8 — CAP-6 cap pointer** (end of the CAP-6 success line).
Find:
```
a statutory value's effective-dated change applies per month-start resolution and locked months keep their old values.
```
Replace with:
```
a statutory value's effective-dated change applies per month-start resolution and locked months keep their old values. *(Superseded by Epic 28 story 28-12: the 50% cap is removed and replaced by a net floor — PF and TDS first, the rest in full, net never below ₹0.00, any remainder carried once. That story rewrites this clause, the Legal cap line and fixture variant D.)*
```

**S9 — CAP-10 month.**
Find:
```
add a one-off line for a specific employee in an unlocked month (current open or earlier unlocked)
```
Replace with:
```
add a one-off line for a specific employee in the salary month (CAP-8; Epic 28 S4 — repeat rows from XP-9 excepted)
```
Find:
```
orphaned staged lines are listed in the lock confirmation and run summary.
```
Replace with:
```
orphaned staged lines are listed in the run summary; any Staged line in the month — an orphan, or one added or edited after the last run — blocks the lock until it is cancelled or the month is re-run (CAP-9).
```

**S10 — CAP-11.**
Find:
```
(structure, deduction heads, calendar, runs, lock, off-cycle) is recorded
```
Replace with:
```
(structure, deduction heads, divisor setting, runs, lock, off-cycle) is recorded
```
Find:
```
each naming actor, action, and target — table-agnostic.
```
Replace with:
```
each naming actor, action, and target — table-agnostic; older `payroll.calendar_saved` and `payroll.state_rules_updated` rows still render.
```

**S11 — Legal: Form V switch and 7th day.**
Find:
```
The finalised state rules adopt the identical model form — so the product ships the central Form V template plus a per-state "rules notified?" config switch, not per-state field sets (acceptance: CAP-7).
```
Replace with:
```
The finalised state rules adopt the identical model form — so the product ships the central Form V template for every state, with no per-state switch and no per-state field sets (the "rules notified?" switch was removed 2026-12-03, Epic 28) (acceptance: CAP-7).
```
Find:
```
the 7th itself is legal and the 8th is a breach; uniformly, no size carve-out (acceptance: CAP-8).
```
Replace with:
```
the 7th itself is legal and the 8th is a breach; uniformly, no size carve-out. Fenzit has no pay date setting; Salary Runs reminds admins of this rule and shows an overdue notice from the 8th (acceptance: CAP-8).
```

**S12 — Legal: cap pointer.**
Find:
```
breach clamps with the unabsorbed excess raised as a recovery line on the next run (acceptance: CAP-6, variant D).
```
Replace with:
```
breach clamps with the unabsorbed excess raised as a recovery line on the next run (acceptance: CAP-6, variant D). *(Superseded by Epic 28 story 28-12 — no cap; see CAP-6.)*
```

**S13 — Legal: divisor not dated.**
Find:
```
rates, ceilings, slabs, and the LOP divisor are effective-dated configuration; all dated values (statutory and policy) resolve per month-start resolution (Run arithmetic).
```
Replace with:
```
rates, ceilings and slabs are effective-dated configuration resolved per month-start resolution (Run arithmetic); the LOP divisor is a single company setting (CAP-4).
```

**S14 — Run arithmetic: payable window.**
Find:
```
**Payable days = calendar days of the employment window ∩ (run month ∪ the run's prior-period days — month-M dates after the cut-off), capped at the divisor**
```
Replace with:
```
**Payable days = calendar days of the employment window ∩ the run month (1st to last day), capped at the divisor**
```

**S15 — Run arithmetic: date ownership.**
Find:
```
**each date belongs to the one run that owns it under the cut-off** (a leave dated after the cut-off belongs to M+1's run — never split across months, never double-counted)
```
Replace with:
```
**each date belongs to the run of its own month** (a leave on 27 October belongs to October's run — never split across months, never double-counted)
```

**S16 — Month-start resolution.**
Find:
```
structures, statutory values, and policy settings (divisor, cut-off, pay date, deduction heads) are effective-dated config rows resolved as of the **run month's first day** (tenant tz) — a mid-month-dated change is first used by the next month's run; an unlocked re-run resolves its own month, never the latest save; locked months keep their snapshots.
```
Replace with:
```
structures, statutory values, and deduction heads are effective-dated config rows resolved as of the **run month's first day** (tenant tz) — a mid-month-dated change is first used by the next month's run; an unlocked re-run resolves its own month, never the latest save; locked months keep their snapshots. The divisor is not dated: every run uses the current setting, and a locked month keeps the divisor in its snapshot.
```

**S17 — Run timezone.**
Find:
```
run months are bounded per CAP-3; the tenant timezone governs the run window, cut-off, and pay date.
```
Replace with:
```
run months are bounded per CAP-3; the tenant timezone governs the salary month's boundaries and "today" for the run and lock gates — computed by the backend, never the client, and injectable in tests.
```

**S18 — Data: prior-period line.**
Find:
```
- Attendance/leaves after the cut-off belong to the next month's run as prior-period days (payable-window mechanism: Run arithmetic).
```
Replace with:
```
- Every attendance and leave date belongs to the run of its own month (1st to last day); there are no prior-period days (Run arithmetic).
```

**S19 — Test anchor.**
Find:
```
(lock-confirmation copy, calendar form, employment-data editability)
```
Replace with:
```
(lock-confirmation copy, the divisor card, the salary-month reminder, employment-data editability)
```

**S20 — Assumptions.**
Find:
```
- Company admin runs payroll; platform super admin has no payroll UI in v1.
```
Replace with:
```
- Company admin runs payroll; only the company owner locks it; platform super admin has no payroll UI in v1.
```

### File 2 — `specs/spec-payroll/canonical-fixture.md`

**X1 — first salary month.**
Find:
```
- **First payroll month: 2026-09** (employee A's join month — the earliest among employees); runs for 2026-08 are rejected.
```
Replace with:
```
- **First salary month: 2026-09.** The company's first run is made in October 2026 (tenant tz), so the month before — September — is saved as the first salary month and never moves; runs for 2026-08 are rejected. One month at a time: October can be run from 1 November 2026, and only after September is locked.
```

**X2 — divisor setting.**
Find:
```
- Payroll config: LOP divisor **fixed-26**;
```
Replace with:
```
- Payroll config: LOP divisor **fixed-26** (one company setting, no history);
```

**X3 — G edge bullet.**
Find:
```
**leave on Oct 27 (cut-off 25) → November run, LOP 1.0 — tabled below; October unchanged (LOP stays 3.5 — the date is not double-counted)**
```
Replace with:
```
**unpaid leave on Oct 27 → October's own run (there is no cut-off): LOP 3.5 + 1.0 = 4.5 — tabled below; November's run does not count it (a date is never double-counted)**
```

**X4 — G November row → two rows.** Replace the whole paragraph that starts `**G — November row (prior-period money):**` and ends `rounded the structure total once — a shorthand that left the slip's break-up not adding to its gross.)` with:
```
**G — late-month leave, October (re-derived 2026-12-03, Epic 28 story 28-1 — no cut-off):** base variant plus 1 unpaid full-day leave on Oct 27 (Tuesday, a working day): payable = min(31, 26) = 26; LOP **4.5**; paid days 21.5; earnings = Basic 20,000 × 21.5/26 = 16,538.46 + HRA 8,000 × 21.5/26 = 6,615.38 = **23,153.84** (gross is the sum of the rounded component lines — not 28,000 × 21.5/26 = 23,153.85); earned basic 16,538.46 → PF = 12% × 16,538.46 = **1,984.62**; TDS **0.00**; PT 200 → **net 20,969.22**.

**G — November row:** structure 30,800 (F revision effective 2026-11-01); payable = min(30, 26) = 26; LOP **0** (the Oct 27 leave stays in October); earnings **30,800.00** (Basic 22,000.00 + HRA 8,800.00); PF = 12% × min(22,000, 25,000) = **2,640.00**; TDS = 30,800 × 7 (Sep–Mar, months of employment in FY) = 2,15,600 − 75,000 = 1,40,600 → below ₹4,00,000 = **0.00**; PT 200 → **net 27,960.00**. (Replaces the 2026-11-18 prior-period row — November LOP 1.0, gross 29,615.39, net 26,876.93 — which depended on the 25th cut-off.)
```

**X5 — Effective dating, September.**
Find:
```
September's payable for A = **26**: the payable window is employment ∩ month capped keep-first at the divisor (Sep has 30 days, A joined Sep 1, no prior-period days), NOT cut-off-bounded — that reading would give variants E/I 24 against their stated 26. The cut-off governs only LOP **ownership** (which month's run consumes a dated leave).
```
Replace with:
```
September's payable for A = **26**: the payable window is employment ∩ month (1–30 September) capped at the divisor. (Re-checked 2026-12-03, Epic 28: dropping the old Sep 26–30 prior-period days changes no row — the divisor cap already bounded October's window.)
```

**X6 — Effective dating, policy.**
Find:
```
- Non-statutory policy (divisor, cut-off, pay date, heads) uses the same month-start resolution: a change saved mid-month is first used by the next month's run; an unlocked re-run of an earlier month uses that month's values.
```
Replace with:
```
- Deduction heads use the same month-start resolution: a change saved mid-month is first used by the next month's run; an unlocked re-run uses that month's values. The divisor is one company setting with no history: a re-run of the unlocked salary month uses the current setting; a locked month keeps its snapshot.
```

### File 3 — `specs/spec-payroll/statutory-verification.md`

**V1.**
Find:
```
the product ships the central template + a per-state "rules notified?" switch (acceptance: CAP-7).
```
Replace with:
```
the product ships the central template for every state; the per-state "rules notified?" switch was removed 2026-12-03 (Epic 28) (acceptance: CAP-7).
```

### File 4 — `specs/spec-payroll/stories.yaml`

**Y1.** Insert this as the very first line of the file, followed by one blank line:
```
# HISTORY (Epic 23, shipped). Cut-off, pay date, per-state switch and the first-payroll-month bound below are superseded by Epic 28 Part A (2026-12-03) — see SPEC.md CAP-3/4/8/9.
```
If line 1 is `---` (YAML front matter), insert the comment directly **after** the closing `---` instead. Check before editing.

### File 5 — `planning-artifacts/epic-26-payroll-v1-stories/26-2-component-type-taxonomy.md`

**E1.**
Find:
```
- Keep `payroll_state_rules` (CoW boolean) untouched — it's a labour-law flag, not a
```
Replace the bullet (this line plus its continuation line, ending `component taxonomy concern.`) with:
```
- `payroll_state_rules` is dropped by Epic 28 story 28-6 (2026-12-03) — do not read or
  reference it.
```
Read lines 83–84 first to confirm the continuation line.

### File 6 — `planning-artifacts/epic-26-payroll-v1-stories/26-3-pt-state-engine.md`

**E2.**
Find:
```
`payroll_state_rules` is a single
```
Replace with:
```
`payroll_state_rules` (dropped by Epic 28 story 28-6, 2026-12-03; unrelated to this story's `payroll_pt_state_rules`) was a single
```

### File 7 — `planning-artifacts/epic-26-payroll-v1-stories/26-5-run-preview-and-unmarked-day-semantics.md`

**E3.**
Find:
```
preview validates month format + first-payroll-month
   bound + future-month rejection only (fail fast on garbage input); cut-off and lock
```
Replace with:
```
preview validates month format + first-salary-month
   bound + future-month rejection only (fail fast on garbage input); the salary-month
   (one month at a time, Epic 28) and lock
```
Check that the next line still reads naturally ("checks stay at Commit — …"). Do not change it.

### File 8 — `planning-artifacts/epic-26-payroll-v1-stories/26-13-attendance-sheet-export.md`

**E4.**
Find:
```
- Scope = the same month window the run would use (payroll month, not calendar-first).
```
Replace with:
```
- Scope = the calendar month, 1st to last day — the same window the run uses (Epic 28: no cut-off).
```

**E5.** Delete the bullet that starts `- Feb cut-off >28 is refused by the calendar` and its two continuation lines (ending `don't invent a new rule.`). Replace it with:
```
- (Removed 2026-12-03, Epic 28: there is no cut-off, so every month exports 1st to last day.)
```

### File 9 — `planning-artifacts/prds/prd-Fenzit-2026-12-03/prd.md` ("owner" → "payroll admin")

Only the actor sense changes. Product-owner decision tags such as "(owner, 2026-12-03)", "by the owner", "Owner decisions" and "Owner simplification" **stay as they are**.

**P1 — glossary.**
Find:
```
- **The owner** — in this PRD, any company admin who runs payroll (the payroll
  configuration permission). One operator; no payroll department assumed. Part A (simple payroll)
  calls this role the **payroll admin**; there, the company **owner** is the one
  super admin who alone locks a month (story 28-1 sweeps the wording).
```
Replace with:
```
- **The payroll admin** — any company admin who runs payroll (the payroll
  configuration permission, `payroll.config`). One operator; no payroll department
  assumed. The company **owner** is the one super admin who alone locks a month
  (Epic 28 Part A, SR4–SR5); the owner is also a payroll admin.
```

**P2–P17.** Make one exact replacement for each row:

| # | Find | Replace with |
|---|---|---|
| P2 | `The owner records one extra payment` | `The payroll admin records one extra payment` |
| P3 | `treatment the owner chose` | `treatment the payroll admin chose` |
| P4 | `The owner never runs or locks a month without noticing staged extra` | `The payroll admin never runs, and the owner never locks, a month without noticing staged extra` |
| P5 | `for the owner to cancel` | `for the payroll admin to cancel` |
| P6 | `The owner can add a line for exactly one employee` | `The payroll admin can add a line for exactly one employee` |
| P7 | `the owner must confirm in plain words` | `the payroll admin must confirm in plain words` |
| P8 | `After saving, the owner can add another line` | `After saving, the payroll admin can add another line` |
| P9 | `The owner can edit or cancel a **Staged** line` | `The payroll admin can edit or cancel a **Staged** line` |
| P10 | `leaves it staged. The owner` | `leaves it staged. The payroll admin` |
| P11 | `the owner may recover` | `the payroll admin may recover` |
| P12 | `The owner can tick **Repeat every month**` | `The payroll admin can tick **Repeat every month**` |
| P13 | `the owner's label. Each negative line` | `the payroll admin's label. Each negative line` |
| P14 | `so the owner can edit there` | `so the payroll admin can edit there` |
| P15 | `If the owner saves or edits a line` | `If the payroll admin saves or edits a line` |
| P16 | `Every owner-entered staged line` | `Every staged line a payroll admin entered` |
| P17 | `that the owner did not stage` | `that a payroll admin did not stage` |

All P-rows were checked on 2026-12-03 to match exactly once on a single line.

### File 10 — `planning-artifacts/prds/prd-Fenzit-2026-12-03/addendum.md`

| # | Find | Replace with |
|---|---|---|
| A1 | `owner-only \`payroll.config\`` | `payroll-admin-only (\`payroll.config\`)` |
| A2 | `owner cancels and re-adds` | `payroll admin cancels and re-adds` |
| A3 | `owner's label.` | `payroll admin's label.` |
| A4 | `The owner re-runs or cancels first.` | `The payroll admin re-runs or cancels first.` |
| A5 | `trigger: first owner adding` | `trigger: first company adding` |
| A6 | `trigger: first owner needing` | `trigger: first company needing` |

### File 11 — XP specs (`planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/specs/`)

| # | File | Find | Replace with |
|---|---|---|---|
| X-a | `XP-6-apply-extra-payments-to-the-payslip.md` | `As the owner, I want the run to pay each line once` | `As the payroll admin, I want the run to pay each line once` |
| X-b | same | `the owner's reason` | `the payroll admin's reason` |

XP-2 is withdrawn history, so leave it alone. XP-5's "when the owner locks" is the new strict owner, which is correct; leave it. All other "owner" hits in the XP specs are product-owner decision tags; leave them.

### File 12 — `planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md`

**K1 — fix the stale AC clause in Story 28-1** (S4 already made XP-5 one month only).
Find:
```
and XP-5 lists staged months up to the runnable month
```
Replace with:
```
and XP-5 matches S4 (Salary Runs counts the salary month's Staged lines, and lock is refused while that month has one; later months may hold Staged repeat lines from XP-9)
```

**K2 — Story 28-3 text (one month at a time).**
Find:
```
#### Story 28-3: Run last month's salary, 1st to last day
```
Replace with:
```
#### Story 28-3: Run the salary month, 1st to last day
```
Find:
```
I want to run any finished month's salary for exactly that month's days
```
Replace with:
```
I want to run the salary month, once it has ended, for exactly that month's days
```

**K3 — FR23.** Find `FR23: Payslip shows positive lines with the owner's label` → replace with `FR23: Payslip shows positive lines with the payroll admin's label`.

**K4.** Find `**Given** I am the owner on Payroll` → replace with `**Given** I am the payroll admin on Payroll`.

**K5 — Part B user stories.** The line `As the owner,` stands alone on 6 lines in Part B (currently :368, :406, :484, :529, :555, :582). Replace each of those whole lines with `As the payroll admin,`. Match whole lines only: the regex `^As the owner,$` must count 6 before and 0 after. **Do not touch** line 213 (`As the owner, I want to be the only person who can lock salary…`, story 28-4), which is the real company owner. The same goes for "the owner locks" in Part B, which also means the real owner.

### File 13 — `implementation-artifacts/deferred-work.md`

**L1.** Find `a payslip-LOP mismatch whose only remedy is the off-cycle line.` It is unique and ends line 1290. Replace it with that same text followed by (same line, one leading space):
```
 **Superseded in part (2026-12-03, Epic 28 story 28-1):** there is no cut-off any more — a run opens only after its month ends, so the "frozen today" case above can no longer happen, and the gate freezes every date of a locked month (1st to last day). The gate code and the journey's "post-cut-off → 200" leg (entry below) are rewritten in story 28-3.
```

### File 14 — `implementation-artifacts/sprint-status.yaml`

**T1.** Leave `28-1-docs-update-the-payroll-contract: backlog` as is while the plan is under review. After the review patches are folded in, the orchestrator (not the build agent) sets it to `ready-for-dev`. After the build, it goes to `review`. After `/bmad-code-review` and the owner's OK, it goes to `done`.

**T2.** On the `28-3-...` line, append to its comment (or add a comment if none):
```
 # also owns (from 28-1): every payroll-journey.e2e-spec.ts assertion derived from the old fixture-G November row (~:3996-4007, :4722-4732, :4884-4900; old PF 2538.46) → new row (gross 30800.00, PF 2640.00, net 27960.00) + the Oct-27 October row (net 20969.22), and the cut-off legs
```
Read the line first and keep valid YAML (one `#` comment per line).

---

## Step 0 (before the first edit)

```bash
git -C /Users/admin/workspace/fenzit-meta status --short > /private/tmp/claude-501/28-1-before.txt
```

## Verification (build agent runs these and pastes the output)

Run from `/Users/admin/workspace/fenzit-meta/artifacts`:

```bash
# 1. Old terms in the live contract. Every remaining hit must be a negation
#    ("no cut-off", "there is no", "removed", "dropped", "Replaces", "Superseded",
#    "(Epic 28: no cut-off)"), the S10 audit-row names, or payroll_pt_state_rules
#    (PT, unrelated). Anything else is a miss.
grep -n -i "cut-off\|cutoff\|pay date\|payment date\|prior-period\|rules notified\|state.rules\|first payroll month\|first-payroll-month" \
  specs/spec-payroll/SPEC.md specs/spec-payroll/canonical-fixture.md specs/spec-payroll/statutory-verification.md \
  planning-artifacts/epic-26-payroll-v1-stories/26-{2,3,5,13}-*.md

# 2. Actor "owner" left in the PRD and XP specs. Each remaining hit must be a
#    product-owner decision tag or the strict company owner (glossary, P4, XP-5 lock).
grep -n -i "\bowner\b\|owner's\|owner-" planning-artifacts/prds/prd-Fenzit-2026-12-03/prd.md planning-artifacts/prds/prd-Fenzit-2026-12-03/addendum.md planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/specs/XP-{1,3,4,5,6,7,8,9}-*.md planning-artifacts/epic-28-simple-payroll-and-extra-payments-2026-12-03/epics.md

# 3. Each new fixture value is present (expect 1+ each), and the old November values only inside the "Replaces" note
for v in 20,969.22 27,960.00 23,153.84 1,984.62 2,640.00; do printf "%s " $v; grep -c "$v" specs/spec-payroll/canonical-fixture.md; done
grep -n "26,876.93\|29,615.39" specs/spec-payroll/canonical-fixture.md   # expect exactly 1 line: the X4 "Replaces" note

# 4. YAML still parses
ruby -ryaml -e 'YAML.load_file("implementation-artifacts/sprint-status.yaml"); puts "sprint-status OK"'   # python3 has no yaml module here

# 5. Only the planned meta files changed, and the child repos are untouched
git -C /Users/admin/workspace/fenzit-meta status --short | diff /private/tmp/claude-501/28-1-before.txt -   # new lines may only be SPEC/fixture/statutory/stories.yaml/26-* cards and the plan itself
git -C /Users/admin/workspace/fenzit-meta/workspace/core/backend/fenzit-be status --short
git -C /Users/admin/workspace/fenzit-meta/workspace/core/frontend/fenzit-app status --short   # both must match what they showed before Step 0
```

## Hand-back from the build agent

- The list of edits (S1–S20, X1–X6, V1, Y1, E1–E5, P1–P17, A1–A6, X-a/b, K1–K5, L1, T2), each marked done or stopped, with the reason if stopped.
- Output of checks 1 to 5, with every surviving hit from checks 1 and 2 classified.
- No commit.

## Done when

- All edits are applied, and checks 1 and 2 show no actor-sense leftovers or live cut-off rules.
- `/bmad-code-review` has run on the meta-repo diff, and its findings are triaged.
- The owner approves the commit (meta repo, `docs(planning): …`).

## Plan review (2026-12-03, fresh-context adversarial reviewer)

All Find strings are unique, and the arithmetic was independently confirmed. 18 findings:

| # | Finding | Triage |
|---|---|---|
| 1 | K1 said only the salary month holds Staged lines, but XP-9 repeat rows sit in later months | patch (K1) |
| 2 | Actor "owner" left in `epics.md` Part B (FR23, Given, six user stories) | patch (K3–K5; the reviewer counted 6, the file has 7 — line 213 is the real owner and is excluded) |
| 3 | 28-3 story text still said "any finished month" | patch (K2) |
| 4 | Reminder phases ambiguous: which month's 7th, precedence, before month end | patch (S6) |
| 5 | `runnableMonth` undefined before month end, but XP-1 adds need it | patch (S6) |
| 6 | SNR3 null compatibility fields missing from the SPEC | patch (S5, S6) |
| 7 | T2 understated the journey-test rows 28-3 must update | patch (T2) |
| 8 | Check 4 used python yaml, which is not installed | patch (ruby) |
| 9 | Check 5 could not see child repos, and the meta tree was already dirty | patch (Step 0 + diff) |
| 10 | Check 1 would flag legitimate hits | patch |
| 11 | "Date of issue" before lock, and where the lock date is read from | **owner answered 2026-12-03:** preview prints "Not issued yet"; the lock date is saved on each payslip row at lock (S4) — 28-4 builds it |
| 12 | SNR2 (checks inside the lock transaction) missing | patch (S7) |
| 13 | Paisa trap in the gross shorthand; TDS multiplier 5 vs 7; Sep 26–30 on the record | patch (X4, X5) |
| 14 | S1 terminology note too narrow; research companions describe the cut-off | patch (S1) |
| 15 | L1 anchor imprecise | patch (L1) |
| 16 | QA plan, benchmark and digests still describe the cut-off | accept-with-reason (history; scope note) |
| 17 | S9 named only orphans as blocking the lock | patch (S9) |
| 18 | 26-5 preview-scope questions | accept-with-reason (26-5's own plan) |
