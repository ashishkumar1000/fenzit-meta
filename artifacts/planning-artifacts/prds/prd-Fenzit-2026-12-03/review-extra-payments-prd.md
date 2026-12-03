# BMad Review — Extra Payments PRD

**Content:** `artifacts/planning-artifacts/prds/prd-Fenzit-2026-12-03/prd.md` (draft v0.1)
**Class:** document (behaviour-defining PRD)
**Lenses:** adversarial, edge-case hunter, structure, prose (prose ran on top of structure)
**Reader:** human; **Style guide:** Microsoft Writing Style Guide
**Also considered:** the owner wants the smallest complete v1; flat amounts only

## Verdict

The model is sound and the feature is real, but the document is not yet simple. The four lenses produced **69 findings**. They cluster into four themes:

1. **Speculative structure** — the reason category, the separate direction field, and the duplicated profile-card field list add decisions without changing what the feature does.
2. **Undefined money semantics** — PF on recoveries, PF ceiling with wage lines, the 50% cap roll-forward, and monthly re-runs are under-specified where money can silently go wrong.
3. **Orphan and lock paths** — staged lines in a locked month, exited employees, and re-target validation have no defined owner.
4. **Duplicated decisions in the document** — §9 restates requirements, §10 re-asks settled questions, and three surfaces re-list the same fields.

## Overlap (signal, not duplication)

- Direction as a field: adversarial #1, structure row 4, prose row 2.
- Profile card duplication: adversarial #3, structure row 3, edge case #21.
- §9/§10: structure rows 1–2, adversarial #16.
- Re-target: edge cases #3–6, #17; adversarial #17; prose row 20.
- Applied-line correction: adversarial #11, edge case #12/#14.

## Adversarial lens (17 findings)

1. **Direction carried three ways** — §5 "Direction", FR-3 sign, and FR-2 "Recovery" can disagree. Keep one: signed amount only; delete Direction from the model and FR-18; delete Recovery from FR-2. Consequence: an earning can also reduce PF in the same run.
2. **Optional work date doubles every downstream rule** — null-safe uniqueness, blank date in three lists, arrear labels, two mental models. Make the date required and default a lump line to the month's last day, or state the null branch as a deliberate exception with its cost. Consequence: a disagreement between partial index, service check and form creates two month-level lines.
3. **Profile card re-implements the tab** — month picker, list, totals, states, deep link, filter chip, new query filter. Cut §6.7 and the chip from v1, or make the card a thin read-only reuse of the tab's row renderer. Consequence: two month pickers, two total computations, two lock interpretations.
4. **Reason category is read by no requirement** — no filter, total, tax map or payslip use. Drop categories in v1 and keep the free label, or keep only categories that change behaviour. Consequence: a taxonomy choice per line with no payoff, and the category-vs-treatment counter-metric cannot be produced.
5. **PF/TDS changes are invisible before the lock** — the only pre-run feedback is one sentence of copy. Add a pre-run preview of net/PF/TDS delta for staged lines, or confirm the resulting payslip total at save. Consequence: errors found after the month locks; the only remedy is another wrong month.
6. **Wage/bonus is offered on recoveries but the PF rule covers only positive wage lines** — state whether a recovery reduces PF wages (recommend: never) and hide the treatment choice for a recovery. Consequence: two implementers compute different PF liabilities.
7. **FR-8 promises several dated lines, FR-14 blocks same date + same label** — drop the label from the key or state the block plainly and remove the "each occurrence" promise. Consequence: invented labels ("Extra duty 2") and wrong-line conflict remedies.
8. **Add-another collides with uniqueness and idempotency** — define the post-save reset (clear label and amount, keep employee/month) and separate "same submission twice" from "same business key". Consequence: silent no-ops in the flow G1 is built around.
9. **Locked staged lines have no defined fate** — FR-11 says the run applies staged lines, yet FR-13 exists for a line whose month locked first. Define lock vs run, and warn on Salary Runs when a staged line survives its lock with a one-click re-target. Consequence: FR-13 is unreachable or a line silently falls out of a paid month.
10. **Re-target missing from audit; cancel is a lifecycle word over a hard delete** — audit old and new month; state whether cancel is status or delete and that history survives. Consequence: a payroll dispute cannot answer "why did this move" or "was it ever paid".
11. **No same-month reversal for an applied line** — add a linked reversing line in the month the error is found, or state corrections only reach the next month and warn at apply. Consequence: a wrong ₹50,000 line cannot be undone in that month.
12. **No ceiling or confirmation on the amount** — a soft guard: an amount above the employee's monthly gross needs one confirmation showing the resulting total. Consequence: a typed ₹50000 instead of ₹5000 is immutable after the run.
13. **The old in-tab list is never retired** — say whether the read-only list is replaced by the reminder link or retained, and which surface is authoritative. Consequence: three surfaces render the same rows with three behaviours.
14. **Capped recovery shows as fully applied** — show "₹X of ₹Y recovered, ₹Z carried forward" in the tab, card and payslip. Consequence: the tab, payslip and card disagree on exactly the lines that need checking.
15. **Success measures are unmeasurable** — replace "under a minute", "without help" and the tautological card-equals-tab measure with counts a test run can produce. Consequence: no evidence at launch for what to cut or extend.
16. **Open questions restate settled requirements** — promote settled answers into FRs and keep only the questions that change the build. Consequence: developer and reviewer disagree after copy is written.
17. **Re-target duplicates cancel + add** — cut it from v1 or define its validation and collision behaviour. Consequence: an extra endpoint branch for a job delete/create already does.

## Edge-case hunter (22 findings)

1. **Exited employee arrear** — FR-6 demands active, FR-7 refuses post-exit dates; allow when the employment span covers the date and the payroll month is at or after exit (final settlement).
2. **Inactive/deleted membership at run time** — skip the row, mark it orphaned, surface it; never abort the run.
3. **Re-target expiry** — a 10 Nov line retargeted to October violates FR-7; require `work_date <= last day of target month` or blank the date.
4. **Re-target validates only "unlocked"** — reuse the full create validator (future, first payroll month, employment, structure).
5. **Re-target duplicate** — run the FR-14 clash check on the target month.
6. **Re-target audit** — record from-month and to-month; it changes PF and TDS.
7. **Cancel has no status** — the enum has only staged/applied; decide delete-with-audit or a cancelled status that preserves the row and frees the label.
8. **Clash remedy can offer an immutable line** — exclude applied rows from the clash check.
9. **Case/Unicode label duplicates** — make uniqueness `lower(btrim(label))` with normalisation.
10. **Same month run twice** — apply each line at most once per run; skip rows already applied for that month.
11. **Edit/cancel during a run** — lock staged rows at run start or version-check and abort the loser.
12. **Recovery above the 50% cap** — the residual needs its own visible, labelled roll-forward; count it in totals and the reminder.
13. **Negative wage line and PF** — state that recoveries never reduce PF wages; floor at zero and test the ceiling.
14. **PF ceiling with wage lines** — state that the ceiling applies to earned basic + wage extras, capped at the remaining headroom.
15. **Arrear across financial years** — flag or block a work date in a previous FY; TDS would land in the wrong year.
16. **Future date inside the current month** — validate `work_date <= today`, not just month end.
17. **Locked month with a staged line and no later unlocked month** — allow cancel/re-target anyway and surface leftovers in the locked state; otherwise the reminder never clears.
18. **Reminder counts the wrong month** — count only staged lines for the exact month the coming run processes.
19. **Category and sign can disagree** — derive direction from sign, force Recovery on negative, reject mismatches.
20. **Positive line edited to negative keeps the old acknowledgment** — re-check acknowledgment on every edit and re-target.
21. **Tab totals under the employee filter** — declare whether the header totals are filtered or company-wide, and label them.
22. **Deep link with an unknown employee or locked month** — resolve to membership, show not-found and drop the prefill; validate the month and show its lock state.

## Structure lens (9 changes)

| # | Area | Change | Why |
|---|---|---|---|
| 1 | §9 Assumptions (10 bullets) | Keep only the card-default and no-inline-edit items (move into FR-25/FR-28) and the six-categories line; cut the other eight | They restate FR-1/5/7/8/13/14/21/22; saves ~140 words |
| 2 | §10 Open questions (6) | Condense to three: reimbursement, payslip grouping, future date; remove "(Current draft)" tails | Duplicates decisions and contradicts A4/Q2 |
| 3 | §6.7 FR-25–29 | Condense to two FRs that reuse FR-16 fields and FR-17 states, plus the link and lock rule | Third surface re-lists the first two; saves ~75 words |
| 4 | §5 Direction, FR-3, FR-18 | Drop Direction as a field; sign carries it; remove it from the dialog list | One fact, three representations, one wrong form field |
| 5 | §1 + §2 | Merge the horizontality argument into §1; keep two user bullets in §2 | The argument is split across sections that cannot see each other |
| 6 | §6.4 reminder | Merge into §6.3 as a second paragraph | A 44-word section for one FR creates a seventh subhead |
| 7 | §8 Success measures (7) | Condense to four acceptance-level measures | Four restate FRs with no added pass condition |
| 8 | §6 head | Add one sentence: what already exists vs what this PRD adds | The builder's first question is unanswered today |
| 9 | FR-27 | Move the query string out; keep "with that month and employee selected" | Premature detail and a hard-coded tab id |

**Preserve:** the three company examples and the two-shapes example in §5 (the cheapest defence of G4), and the G/FR/NFR ID scheme.

## Prose lens (21 changes)

| # | Area | Change |
|---|---|---|
| 1 | FR-2/FR-5/§9 | "Bonus" is both a reason and a treatment; rename treatments to **Part of salary** (joins PF) and **Bonus, outside salary** |
| 2 | §5/FR-16/FR-26 | One column name — **Type** — defined once: earning or recovery |
| 3 | §1 | Replace "backend", "console", "stage" with plain words |
| 4 | §1/G4 | Replace "horizontal", "vertical", "tenant", "enumerate" with "one model fits every kind of business", "company" |
| 5 | G2 | "…chose — and understands" (dangling modifier) |
| 6 | FR-6/FR-12/FR-14 | Name the actor: "The owner can…" instead of unnamed passives |
| 7 | FR-14 | State the uniqueness rule once, not twice, and keep "payroll month" in both clauses |
| 8 | FR-20 | Split into two sentences; define what happens to the capped remainder |
| 9 | FR-7 | Comma after the opening clause; "within the employee's employment"; unstack "a date in an earlier month than the payroll month" |
| 10 | FR-4 | Front-load the trigger and name the actor; "liable for the deduction" reads legal |
| 11 | FR-19 | Escaped angle brackets; "more than zero"; one name for the run |
| 12 | FR-10–12/§8 | Use **Staged**/**Applied** consistently as status names |
| 13 | §5/FR-8/FR-9 | Use **line** for the record and **dated line** for the shape |
| 14 | NFR-1 | Replace "house rounding rule", "stored and rendered", "floating-point drift" with owner-facing words |
| 15 | FR-3/§5/NFR-1 | One currency name and one truth about decimals: entry allows up to two, display shows two |
| 16 | NFR-2 | Describe the owner's situation, not "safe against a concurrent run" |
| 17 | FR-22/FR-23 | "Only the owner — anyone with…" ; add re-target to the audit list |
| 18 | §8 counter-metric | Give it a verb and a measurable pairing |
| 19 | §2/§4/FR-5 | Expand PF/TDS/ESI/PT/LWF once; "estimate" over "projection" |
| 20 | FR-25/FR-15 | One tab name — **Payroll** — not "Salary (payroll)" and "Payroll page" |
| 21 | FR-13/FR-17/FR-29 | Remove dangling time ("locked first"); "the screen says why"; "When there are none, the card says…" |

**Six minor fixes** (expand on request): the "owner / company admin" slash in §2, "360 px" → "360px", §8 list punctuation, "newest payroll run's month" vs "latest month", FR-16's bare "type"/"states", and the double negative in FR-6.

## What I would do for a simple v1

**Cut:**
1. Reason categories — keep the free label; the sign carries earning vs recovery. (Removes a decision per line and the category/sign mismatch class.)
2. Direction as a field and from the dialog.
3. The profile card's duplicate field list and totals logic — keep the card, reuse one row renderer and one lock rule.
4. Re-target separate validation — either cut it and use cancel + add, or reuse the create validator; do not ship a half-validated month move.
5. §9's eight restated assumptions and §10's settled questions.

**Keep and tighten (small, safety-critical):**
- Recoveries never touch PF; treatment is hidden on a recovery.
- Exited-employee arrear is allowed as final settlement.
- At run, an inactive membership becomes an orphan warning, not a crash.
- A staged line left in a locked month is surfaced with a one-click fix.
- The cap roll-forward shows "recovered vs carried forward" on the tab and payslip.
- A correction line (linked, opposite sign, next unlocked month) is the named fix for an applied mistake.
- One pre-save confirmation when the amount exceeds the monthly gross.

**Then:** apply the structure and prose passes, run the reviewer gate again, and only then move to stories.

## Full findings JSON

`review-extra-payments-prd.json` in this folder.
