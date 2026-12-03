# PRD Quality Review — Extra Payments

**PRD:** `artifacts/planning-artifacts/prds/prd-Fenzit-2026-12-03/prd.md` (revised, post-cut)
**Addendum:** `artifacts/planning-artifacts/prds/prd-Fenzit-2026-12-03/addendum.md`
**Prior review:** `review-extra-payments-prd.md` — items already fixed are not re-reported.
**Purpose:** finalize gate — decision-readiness for UX → architecture → stories.

## Overall verdict

The revision did what the prior review asked: direction-as-field, reason categories, re-target, the duplicated card logic and the restated assumptions are gone, and the money-safety rules that were missing are now named. What remains is not architectural — it is three localized holes where a rule exists but the record, the action, or the surface does not: the recovery carry-forward, the correction line, and the staged-line reminder. Close those and this is safe to hand to UX and story creation; leave them and stories will either invent behaviour or stall.

## Decision-readiness — thin

The hard choices are now stated as choices, which is a real improvement. §4 is a genuine non-goal list with reasons the reader can argue with, and the addendum's "Deferred with triggers" gives each omission a price and a trigger. That is what decision-readiness looks like.

The problem is the two questions this PRD still does not answer for the reader, both of which are money-shaping. §9 "Open questions" is not open: Q1 asks whether v1 needs a non-taxable reimbursement treatment, but §4 already excludes "Non-taxable reimbursements" and the question's own parenthetical answers it ("reimbursement waits"). Q2 asks about retention windows and answers itself ("Current draft: all months, because the list is already month-scoped"). So the section reads as theater — and the prior review already asked for the "(Current draft)" tails to be removed. Meanwhile the decisions that actually carry risk go unflagged: corrections reach the next month only (no apply-time warning), there is no pre-run preview of the PF/TDS delta, and the 50% cap can silently convert a recovery into a partial one. A decision-maker reading §9 comes away thinking nothing is unsettled, when the unsettled thing is the cap.

There are also zero `[ASSUMPTION]` tags in a PRD whose §2 admits "No production usage evidence exists yet." One blanket sentence is doing the work of an assumptions index, and the specific bets it covers (no preview, next-month-only corrections, no cap guard at entry) are exactly the ones a reviewer would want flagged.

### Findings

- **[medium] Open Questions are self-answered and duplicate §4** (§9 Q1, §4) — Q1 asks whether a non-taxable reimbursement treatment is needed; §4 already excludes it and Q1's parenthetical settles it. Q2 likewise answers itself. *Fix:* delete Q1 (or move it to the addendum's deferred-with-triggers, where it already belongs) and either decide Q2 or state it as a non-goal; if any genuinely open question remains, state it without the "(Current draft)" tail.
- **[medium] No assumptions flagged despite no production evidence** (§2, §9) — "No production usage evidence exists yet" is the only hedge in the document; there is no `[ASSUMPTION]` tag and no index. *Fix:* tag the three unconfirmed bets explicitly — no pre-run preview, corrections only in a later month, amount guard only above gross — and index them.
- **[low] Same-month reversal is listed as a non-goal without its cost** (§4) — the omission is honest, but the consequence is not stated: an applied mistake cannot be fixed until the next unlocked month, so the correction shifts cash and TDS into a later month and the employee sees the wrong payslip meanwhile. *Fix:* one clause naming the consequence, or a `[NOTE FOR PM]` at FR-15.

## Substance over theater — strong

Two users, both load-bearing: the owner drives every FR, and the employee drives FR-24 and the deferred "Employee pre-lock visibility" trigger. No persona count inflation. The NFRs are product-specific rather than boilerplate — NFR-5 names 360px, NFR-3 names idempotency, NFR-6 names financial-year TDS. §5's three company examples (school invigilation, factory Diwali bonus, survey field days) and the two-shapes example are the cheapest possible defence of G4 and they earn their space. §8's counter-metric ("the share of applied lines that later need a correction") is a real counter-metric, not a renamed activity metric.

No findings.

## Strategic coherence — adequate

There is a thesis and it does work: one model, the company's own words, no industry list. It is what killed the reason category and the re-target control, so it is not decorative. The feature set follows from it.

Two places where the arc weakens. First, G2 promises "the PF and tax treatment the owner chose" — but the model has exactly one treatment axis (PF), and NFR-6 makes TDS unconditional on every line. The owner chooses no tax treatment at all, so the goal overpromises the product's central correctness promise. Second, §8 validates the thesis nowhere: every measure is a correctness invariant, which is right for money, but G4 ("one model fits every kind of business") is never measured — no signal that a second industry actually uses its own labels without a new field. For a pre-launch horizontal bet that is the one thing worth watching.

### Findings

- **[high] G2 promises a tax choice the model does not have** (§3 G2, §5, NFR-6) — "with the PF and tax treatment the owner chose" implies a second choice; §5's treatment row is PF-only and NFR-6 includes every line in TDS regardless. *Fix:* drop "and tax" from G2, or name the tax behaviour the owner does control and add it to the model.
- **[medium] No measure validates the horizontality thesis** (§8, G4) — every success measure is a correctness invariant; nothing observes a second industry using its own reason labels without a schema change. *Fix:* one measure, e.g. the number of distinct labels per company and whether any company asks for a field the model lacks.

## Done-ness clarity — thin

Most FRs carry a testable consequence — FR-16 gives the exact uniqueness key, FR-21 enumerates the four states, FR-11 gives the trigger and the content of the confirmation. That is better than most PRDs at this stage.

Four places where an engineer cannot reach "done" without inventing something:

1. **The carry-forward has no record.** FR-23 requires that "any part that cannot be deducted this month carries into the next month, and the tab and profile card show what was recovered and what carried forward." §5's model has no field for a carried balance, no line type for the residual, and no rule for who creates it. The addendum only says the existing engine "may roll excess forward." So the PRD demands a display with no source, and §8 asserts "zero lines reach a month other than the one they were staged for" — which the roll-forward, by design, contradicts.
2. **The correction has a rule but no action.** FR-15 says a mistake is corrected by an opposite-signed line "with a label that names the original line," and "The correction is linked to the original." Nothing says which surface offers this, who sets the link, or how the owner names the original without retyping it. FR-14 forbids editing applied lines and FR-26 makes the card read-only when locked, so there is no entry point anywhere.
3. **The reminder cannot fire in the case it exists for.** FR-22: "It appears only when the count is more than zero … and names any line left stranded after a lock." A stranded line in a locked month with nothing staged for the next run leaves count at zero, so the line — and its stranded content — is hidden. That is precisely the silent loss G3 forbids.
4. **The leaver with no work date falls through.** FR-7 allows an exited employee "when the work date falls inside their employment," but the work date is optional (FR-1, FR-8). A month-level final-settlement arrear has no date to test, so its validity is undefined.

FR-8's "is labelled as an arrear" also names no surface: the payslip shows the work date (FR-23), not an arrear marker.

### Findings

- **[critical] Recovery above the 50% cap: unguarded at entry, unrecorded at run, contradicted at display** (§6.1 FR-11, §6.4 FR-23, §5, §8) — FR-11's guard reads for an earning ("more than the employee's monthly gross… shows the resulting salary total"); a −₹1,00,000 recovery against a ₹40,000 gross gets no confirmation and only half is recovered. FR-23 then requires the tab and card to "show what was recovered and what carried forward" with no field, line or rule behind it, while §8 asserts "zero lines reach a month other than the one they were staged for." *Fix:* decide the carry-forward as data (a residual field on the line, or an auto-created linked line with a defined label and owner), state it in §5, extend FR-11 to any amount above the cap or gross in either direction, and rewrite SM-2 to say what actually happens to the residual.
- **[high] The correction line has no initiating action or surface** (FR-15, FR-14, FR-26) — a linked correction is required but no FR offers a "correct this line" action, says which screen hosts it, or explains how `corrects_id` and the naming label are set without the owner retyping the original label. *Fix:* add one FR — where the action lives (applied line row in the tab), what it prefills (employee, opposite sign, label naming the original), and that the link is set by the action, not by typing.
- **[high] FR-22 hides the stranded lines it is required to name** (FR-22, G3) — "appears only when the count is more than zero" and "names any line left stranded after a lock" cannot both hold when nothing is staged for the next month. *Fix:* make the reminder appear when count > 0 **or** any staged line sits in a locked month, and give the stranded case its own sentence and link.
- **[high] An orphan's status after the run is never defined** (§5 status row, FR-17, FR-14, FR-21) — §5 has exactly two states; FR-17 says an inactive member's line "is skipped and reported as an orphan warning. It never stops the run," and never says what status it holds. The Stage-in-a-locked-month situation that FR-14 and FR-21 handle therefore has no stated cause, and the lock↔run relationship is never defined. *Fix:* state that an orphan stays Staged, that its month locks, and that this is the only path to a staged line in a locked month (or name the other paths).
- **[medium] FR-7 cannot validate a leaver's month-level arrear** (FR-7, FR-1, FR-8) — the eligibility test needs a work date that the model makes optional. *Fix:* say what a month-level line for an exited employee uses (e.g. the month's last day, or the exit date).
- **[medium] FR-29 cannot reconstruct an edit or prove the acknowledgment** (FR-29, FR-4) — edits log only the new values, so there is no before/after; the recovery confirmation in FR-4 is not among the audited fields even though the schema carries `acknowledged`; the correction link is not audited either. *Fix:* require old and new values on edit, add the acknowledgment (actor + timestamp) and `corrects_id` to the audit payload.
- **[medium] NFR-1 is unfalsifiable as written** (NFR-1) — "the product's standard rounding rule" is defined nowhere in the PRD or addendum, and "rounding never adds or loses a paisa" cannot hold literally, since every rounding step changes the value by up to half a paisa. *Fix:* either name the rule and where it is defined, or replace the claim with an invariant that can be tested (e.g. sum of payslip components equals net, to the paisa, for every run).
- **[medium] A double submit and a genuine duplicate are not distinguished** (NFR-3, FR-16) — NFR-3 promises a repeated submission creates one line; FR-16 promises a business-key clash is refused with a plain explanation and an offer to open the existing line. On a double-click the owner gets whichever wins. *Fix:* say that a repeated identical request is absorbed silently (idempotent) and only a distinct later attempt hits the FR-16 clash path.
- **[medium] "Labelled as an arrear" names no surface** (FR-8, FR-23) — the rule exists but nothing renders it; FR-23 shows the work date, not an arrear marker. *Fix:* say where the arrear label appears (payslip row, tab row, both) or drop the label promise.

## Scope honesty — adequate

§4 is the strongest section in the document: specific, falsifiable exclusions ("a rate per unit is not", "same-month reversal", "recomputing a previous financial year's TDS"), each with the kind of cost a reader can weigh. The addendum's deferred-with-triggers list is genuine de-scoping with a bring-back condition, not a graveyard. Nothing is cut silently.

Two soft spots, both already covered above rather than duplicated: the absent assumptions index (Decision-readiness), and §9 presenting a settled decision as open. Open-items density is low in count (2 questions, 0 notes, 0 assumptions) — which for a green-light PRD with no production evidence is the wrong direction, not the right one.

## Downstream usability — thin

IDs are clean: G1–G4, FR-1–FR-30 and NFR-1–NFR-6 are contiguous with no gaps or duplicates, and the G/FR/NFR scheme survives the cut. Sections stand alone; §6.4 does not say "see above," it names the payslip rule.

Two things block clean source-extraction. There is no glossary, and the domain nouns drift: "entries" in §1 versus "line" everywhere else; "salary run" (§1 tab name, FR-13 "when the month runs") versus "payroll run" (FR-19); "month" versus "payroll month" (FR-22's `{month}` copy); "the Extra Payments tab" versus "the tab" versus "the Extras card." Second, the PRD never tells the reader what already exists. The addendum does — all four endpoints, validation, the unique key, the run math — but a story writer working from `prd.md` alone will read FR-1 through FR-16 and FR-28 through FR-30 as new build, which is the opposite of the simplest-complete-v1 the owner asked for. The prior review asked for exactly one sentence at the §6 head; it is still missing.

### Findings

- **[medium] No glossary; domain nouns drift across sections** (§1, FR-13, FR-19, FR-22, FR-25) — "entries"/"line", "salary run"/"payroll run", "month"/"payroll month", "Extra Payments tab"/"the tab"/"Extras card". *Fix:* add a short glossary (line, dated line, payroll month, work date, reason label, treatment, Staged, Applied, orphan, arrear, lock, run) and normalise to one term each.
- **[medium] The PRD does not distinguish shipped from new** (§6 head, addendum "Current system") — the endpoints, validation and unique key already exist; the PRD reads as a greenfield build. *Fix:* one sentence at the §6 head naming what exists and what this PRD adds, or an `[EXISTS]`/`[NEW]` marker per FR group.

## Shape fit — adequate

Single-operator internal tool, so the capability-spec shape is right and the absence of UJs is not a defect — the rubric explicitly allows UJs to be overhead here. §8's measures are operational/correctness rather than user-facing, which fits.

The only wobble is weight: 30 FRs and six subsections for a dialog, a tab and a card. Most are one line and each earns its place, so this is a note rather than a finding — but the §6.5 card FRs (25–27) are the thinnest of the set and could collapse to two without losing a rule.

## Mechanical notes

- **ID continuity:** clean. G1–G4, FR-1–FR-30, NFR-1–NFR-6 contiguous, unique, no orphaned references.
- **Broken cross-references:** FR-23's "the existing 50% cap" and NFR-1's "the product's standard rounding rule" both point at rules defined nowhere in this PRD or the addendum. FR-16's "the existing line when that line is still editable" resolves only if the reader infers FR-14.
- **Assumptions Index roundtrip:** not applicable — there are no inline `[ASSUMPTION]` tags and no index. Consistent, but see Decision-readiness.
- **UJ protagonists:** no UJs, by shape choice. §2 names "the owner" and "the employee" as the actors and FRs use them.
- **Placeholders:** `{count}` and `{month}` in FR-22 are intentional UI copy, not unfilled template fields.
- **Front matter:** `status: draft`, `created` and `updated` both 2026-12-03 — correct for this revision, but the status should move off `draft` at finalize.
- **Required sections:** all seven present for these stakes. No Acceptance section, and the FRs carry consequences well enough that one is not required.
