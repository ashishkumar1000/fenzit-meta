# Test steps 28-19: the owner approves the payroll run

For the testing agent. Manual and API checks of the built feature (nothing is committed). Report each case as PASS / FAIL with what you saw. On a FAIL, include the screenshot or the API response body.

## Setup

- Backend running with migration `20261204000006_payroll_run_approval` applied (already live on project `pnlvreaijzslfymlnoti`). Web admin console pointed at it.
- One tenant with: an **Owner** (enabled, `is_owner`), an **Admin** (COMPANY_ADMIN, not owner), and 2+ active employees with attendance in the current salary month.
- A second tenant (any admin) for the isolation checks.
- The salary month must have ended for the lock cases (use a past month, or move the company clock). For approve cases the month must also have ended: approve uses the same rules as lock.
- Open the Payroll page, **Runs** tab.

## A. Owner's own run is auto-approved

| # | Steps | Expected |
|---|---|---|
| A1 | Sign in as Owner. Generate the run for the salary month. Wait for completion. | The Runs tab shows **"Approved by {Owner name} on {date}"**. There is no "Approve This Run" button. |
| A2 | Still as Owner, click Lock. | The lock dialog opens and the lock works (no approval refusal). |
| A3 | `GET` the month status for that month (before locking, repeat A1 on another month if needed). | `approval.state = "approved"`, `approvedByName` = the owner, `canLock = true`. |

## B. Admin's run waits for the owner

| # | Steps | Expected |
|---|---|---|
| B1 | Sign in as Admin. Generate the run. | Card reads **"Waiting for {Owner name} to approve…"**. No Approve button. |
| B2 | As Admin, check the Lock card/button. | Lock is disabled or hidden for Admin (owner-only, as before). No approve control anywhere for Admin. |
| B3 | As Admin, `POST /payroll/runs/{runId}/approve`. | **403**, `PAYROLL_OWNER_ONLY`, message "Only the company owner can approve or lock salary." (or the BE sentence "Only {owner} can approve salary"). The run stays unapproved. |
| B4 | Sign in as Owner, same month. | Card shows **"Approve This Run"** button. |
| B5 | Click it. | A modal dialog opens, focus is on **Cancel**. It names the month and the employee count and says approving is **not** the permanent lock. No net total (known deviation). |
| B6 | Press Esc, then click the backdrop. | Dialog closes (not sending). Nothing approved. |
| B7 | Reopen, click Confirm. While the request is in flight, press Esc and click the backdrop. | Dialog stays open while sending. After success it closes. |
| B8 | After B7, reload the page. | Card reads **"Approved by {Owner} on {date}"**. Admin signing in sees the same text. |
| B9 | As Owner, Lock the month. | Lock succeeds. After the lock, the approval card no longer shows (month locked). |

## C. Lock needs the approval

| # | Steps | Expected |
|---|---|---|
| C1 | Admin-run month, not yet approved. As Owner, `POST` the lock for the month (API or button if enabled). | **409** `PAYROLL_RUN_NOT_APPROVED`, message "Approve the {Month name} run first, then lock". |
| C2 | Same state, month status. | `approval.state = "pending"`, `canApprove = true` (owner), `canLock = false`, `lockBlockedReason` is the sentence in C1. |
| C3 | In C1 state, the owner-facing card text. | The owner sees the Approve button (not a bare reason). |
| C4 | Approve, then lock. | Both succeed; `canLock` flips to true after the approve. |
| C5 | Refusal order: an in-flight run, divisor changed, or staged extras not in the run, on an unapproved run. | The older refusal sentence is shown, **not** the approval one (approval is checked last). |

## D. Re-run clears the approval

| # | Steps | Expected |
|---|---|---|
| D1 | Approved month (admin run approved by owner). As Admin, run the month again. | New run completes. Card is back to **"Waiting for {Owner}…"**. `approval.state = "pending"`. Lock refused with `PAYROLL_RUN_NOT_APPROVED`. |
| D2 | Owner approves the new run. | Approved again, lock allowed. |
| D3 | Owner re-runs an approved month. | The new run is auto-approved (owner's own run). |
| D4 | Approve the **old** run id by API after a re-run. | **409** `PAYROLL_RUN_STALE`. |

## E. Extras after approval (owner decision 3)

| # | Steps | Expected |
|---|---|---|
| E1 | Approved month. Add an extra payment (staged) to the month. | Card now reads pending ("Waiting…" for Admin, "Approve This Run" for Owner). Lock is blocked. |
| E2 | Cancel that staged extra. | Card returns to **Approved** (no payslip changed). Lock allowed again. |
| E3 | Add the extra again, then re-run, then approve. | Approve works only after the re-run; with the extra still staged and not in the run, approve is refused **409**. |
| E4 | Edit the amount of a staged extra after approval. | Same as E1: pending until re-run. |
| E5 | Approve by API while a staged extra is outside the run. | **409** (same gate as lock). |

## F. Approve API edge cases

Use the Owner token unless stated.

| # | Steps | Expected |
|---|---|---|
| F1 | Approve an already-approved run again. | **200**, same `approvedAt` and `approvedBy` as before. Only one `payroll.month_approved` audit row exists. |
| F2 | Approve a run that is queued or running. | Refused (no completed run / run in flight), 409, nothing stamped. |
| F3 | Approve a run of a locked month. | **409** month locked. |
| F4 | Approve a run of a month that has not ended / not the salary month. | Refused with the gate's sentence. |
| F5 | Approve with a malformed id (`/runs/abc/approve`). | **400** (UUID pipe). |
| F6 | Approve a random valid UUID. | **404**. |
| F7 | Approve a run that belongs to the **other tenant**. | **404**, nothing stamped on the other tenant's run. |
| F8 | No token / employee token. | 401 / 403. |
| F9 | Owner disabled or no owner set, then approve. | Refused with an owner sentence, not stamped. |
| F10 | Divisor setting changed after the run, then approve. | Refused (divisor changed), as the lock refuses. |

## G. Auto-approve safety

| # | Steps | Expected |
|---|---|---|
| G1 | Owner starts a run, then ownership is transferred (or the owner is disabled) before it completes. | Run completes **unapproved**. |
| G2 | Admin run completes. | Unapproved, `payroll.run_completed` audit shows `autoApproved: false`. |
| G3 | Owner run completes. | `payroll.run_completed` audit shows `autoApproved: true`. |

## H. Concurrency

| # | Steps | Expected |
|---|---|---|
| H1 | Fire two approve calls for the same run at once. | Both 200. One stamp, one audit row. |
| H2 | Fire approve and lock at once on an admin-run month. | Never lock-succeeds-without-approval. Either approve then lock, or lock refused 409. |
| H3 | Approve while a re-run is being enqueued. | Either the approval lands on the old run and the new run is unapproved, or approve gets `PAYROLL_RUN_STALE`. Never an approved new run. |

## I. UI states and accessibility

| # | Steps | Expected |
|---|---|---|
| I1 | Month with no completed run. | No approval card. |
| I2 | Locked month. | No approval card. |
| I3 | Past-month view (viewing another month). | No approval card (read-only). |
| I4 | Force an error on confirm (stale run via a second tab re-run, or 403). | Error text appears inside the dialog, announced to a screen reader (`role="alert"`). The message is the mapped copy: stale = approve the new run; not owner = "Only the company owner can approve or lock salary." |
| I5 | Keyboard: Tab through the dialog, Esc to close, Enter on Confirm. | Focus stays inside the dialog; focus returns to the Approve button on close. |
| I6 | Narrow window (about 375px). | Card and dialog do not overflow or clip. |
| I7 | Admin never sees an Approve button in any state. | Confirmed on every card state above. |

## J. Regression (existing behaviour must not change)

| # | Steps | Expected |
|---|---|---|
| J1 | Lock refusal sentences for owner-only, divisor changed, staged extras, no run, in flight. | Exactly the sentences shipped before this story. |
| J2 | Run list, run status, payslips, extras tab. | Unchanged; run rows now carry `approvedBy`, `approvedByName`, `approvedAt` (null when unapproved). |
| J3 | Lock still stamps the date of issue on payslips. | Unchanged. |

## Out of scope for this story

Owner notification on run completion, revoking an approval, and a net total in the confirm dialog. These are on the ledger.

## Report back

For each failure give: case id, role used, month, request and response (or screenshot), and what you expected.

## Results (2026-12-04)

Environment: the web console (`bun run dev` on :5173) pointed at the **local** backend build of 28-19 on :3000, using the live Supabase project `pnlvreaijzslfymlnoti` (migration `20261204000006_payroll_run_approval` applied there). Note for the record: the **deployed** API at `api.fenzit.com` does **not** have this story yet — `POST /api/v1/payroll/runs/abc/approve` answers `404 Cannot POST` and `GET /payroll/months/2026-11` has no `approval` field. All checks below ran against the local uncommitted BE code.

Tenant: **TestOwnerWorks** (`90ce5b2a-79e7-44f5-a286-bb52f6d92ae9`), salary month **November 2026** (ended; first salary month November). Owner: **TestOwner** (`9999900010`). Admin (non-owner): **Test Admin** (`9999900020`, membership was `invited`, made `active` for this test). Employees: **TestTech** and **Test Employee** (2 active employees, both with November attendance).

Count: **52 cases** — PASS **50**, FAIL **1** (B7), BLOCKED **1** (I6).

| Case | Result | What I saw |
|---|---|---|
| A1 | PASS | Owner run for November completed auto-approved. Runs tab read "Approved by TestOwner on 4 Dec, 7:39 pm." and had no "Approve This Run" button. `approvedBy` = TestOwner, `approvedAt` set. |
| A2 | PASS | Owner clicked Lock → dialog "Lock November 2026?" → Lock Permanently; month locked (no approval refusal). |
| A3 | PASS | `GET /payroll/months/2026-11` before locking: `approval.state = "approved"`, `approvedByName = "TestOwner"`, `canLock = true`. |
| B1 | PASS | Admin run completed. Card: "Owner Approval / Waiting for TestOwner to approve this month's salary calculation." No Approve button. |
| B2 | PASS | Admin has no Lock button (the card shows "Only TestOwner can lock this month"), and no approve control anywhere. |
| B3 | PASS | Admin `POST /payroll/runs/{runId}/approve` → **403** `PAYROLL_OWNER_ONLY`, `"Only TestOwner can approve salary"`. Run stayed unapproved (`approvedAt null`). |
| B4 | PASS | Owner saw the **Approve This Run** button on the same run. |
| B5 | PASS | Dialog: "Approve November 2026? / You are approving this month's salary calculation for 2 employees. / Approving is not the permanent lock. If anything changes, run the month again and approve the new calculation." Focus was on **Cancel**. No net total (known deviation). |
| B6 | PASS | Esc closed the idle dialog; clicking the backdrop also closed it; the run stayed unapproved. |
| **B7** | **FAIL** | With the request in flight (button "Approving…", both dialog buttons disabled), **one Esc closed the dialog immediately** instead of being blocked. The backdrop click *was* correctly blocked. The approval still completed and stamped afterwards. See `artifacts/implementation-artifacts/qa-28-19-run-approval/screenshots/B7-approving-in-flight.jpeg` (dialog open, sending) and `B7-after-escape-dialog-gone.jpeg` (after one Esc, dialog gone while the request was still pending). Expected: dialog stays open while sending. The same pattern reproduced on the existing **Lock** dialog mid-send ("Locking…", button disabled): one Esc closed it and the lock request did not land — so the cause is shared dialog behaviour, not approval-specific. |
| B8 | PASS | Reload as owner and as admin both read "Approved by TestOwner on 4 Dec, 7:48 pm." |
| B9 | PASS | Owner locked the month; the approval card disappeared after the lock. |
| C1 | PASS | Owner lock on the unapproved admin run → **409** `PAYROLL_RUN_NOT_APPROVED`, `"Approve the November run first, then lock"`. |
| C2 | PASS | Same state: `approval.state = "pending"`, `canApprove = true` (owner), `canLock = false`, `lockBlockedReason` is the C1 sentence. |
| C3 | PASS | Owner-facing card showed **Approve This Run** (not a bare reason). |
| C4 | PASS | Approve then lock both succeeded; `canLock` flipped to true after the approve. |
| C5 | PASS | Refusal order kept the older sentences first: in-flight → "The November 2026 run is still in progress — wait for it to finish, then lock…"; divisor changed → "The wage divisor was changed after the last November run — run November again, then lock"; staged extra → "1 extra payment for November 2026 is not in the last run — run again, or cancel it if the Employee has left". The approval sentence never pre-empted them. |
| D1 | PASS | Admin re-ran the approved month: card back to "Waiting for TestOwner…", `approval.state = "pending"`, lock refused **409** `PAYROLL_RUN_NOT_APPROVED`. |
| D2 | PASS | Owner approved the new run; lock allowed again. |
| D3 | PASS | Owner re-ran: the new run was auto-approved. |
| D4 | PASS | Approving the old run id by API after the re-run → **409** `PAYROLL_RUN_STALE`, `"This is not the latest November run — approve the newest run instead"`. |
| E1 | PASS (note) | After adding a staged extra to the approved month: `approval.state = "pending"`, `canLock = false`, `lockBlockedReason` = the extra-payment sentence, and the owner card showed that pending reason. Deviation from the wording of this case: the owner sees the backend reason, **not** an "Approve This Run" button, because `canApprove` is false while the extra is outside the run. Lock was blocked. |
| E2 | PASS | Cancelling the staged extra returned `approval.state = "approved"` (same `approvedAt`), `canLock = true`, and the UI card read "Approved by TestOwner on …". |
| E3 | PASS | Approve with the extra still staged and outside the run → **409** `PAYROLL_EXTRAS_NOT_IN_RUN`; after the admin re-run, approve → **200**. |
| E4 | PASS | Editing the amount of a staged extra after approval (PATCH) kept the month pending (`state pending`, `canLock false`) until a re-run. |
| E5 | PASS | `POST …/approve` while a staged extra is outside the run → **409** `PAYROLL_EXTRAS_NOT_IN_RUN` (same gate as lock). |
| F1 | PASS | Approving an already-approved run again → **200** with the same `approvedAt`/`approvedBy`; exactly **one** `payroll.month_approved` audit row for that run. |
| F2 | PASS | Approving a queued/running run → **409** `PAYROLL_RUN_IN_PROGRESS`; nothing stamped. |
| F3 | PASS | Approving a run of a locked month → **409** `PAYROLL_MONTH_LOCKED`. |
| F4 | PASS | Dec 2026 run (not ended) → **409** `PAYROLL_MONTH_NOT_ENDED` ("You can lock December from 1 January"); Oct 2026 run (before the first salary month) → **409** `PAYROLL_NOT_SALARY_MONTH` ("October 2026 was paid outside Fenzit — your first salary month is November 2026"). |
| F5 | PASS | `/runs/abc/approve` → **400** `VALIDATION_ERROR` ("Validation failed (uuid is expected)"). |
| F6 | PASS | Random valid UUID → **404** `RESOURCE_NOT_FOUND`. |
| F7 | PASS | Another tenant's run id → **404**; nothing stamped on that run. |
| F8 | PASS | No token → **401**; employee token (TestTech) → **403** `FORBIDDEN`. |
| F9 | PASS | Owner user disabled, approve called by the admin → **403** `PAYROLL_OWNER_ONLY` with the owner sentence ("TestOwner's account is disabled — ask Fenzit support to enable it or to change the owner"); run not stamped. Owner re-enabled; the run then approved 200. |
| F10 | PASS | Divisor changed to fixed-30 after the run, then approve → **409** `PAYROLL_DIVISOR_CHANGED` ("The wage divisor was changed after the last November run — run November again, then lock"). Restored to fixed-26 and approved 200. |
| G1 | PASS | Owner started a run; ownership was transferred to the admin while the run was held before its write transaction (month advisory lock), then released. The run completed **unapproved** (`approvedBy null`), and its audit row has `autoApproved: false`. Ownership restored. |
| G2 | PASS | Admin run completion audit: `payroll.run_completed` with `autoApproved: false`. |
| G3 | PASS | Owner run completion audit: `payroll.run_completed` with `autoApproved: true`. |
| H1 | PASS | Two approve calls fired at once → both **200**, same `approvedAt`, one `payroll.month_approved` row. |
| H2 | PASS | Approve + lock fired at once on an unapproved admin month → approve **200**, lock **409** `PAYROLL_RUN_NOT_APPROVED`; the month never locked without an approval. |
| H3 | PASS (note) | Approve while a re-run was being enqueued → approve got **409** `PAYROLL_RUN_IN_PROGRESS` (a third branch, not `PAYROLL_RUN_STALE`); the new run completed **unapproved**. The invariant "never an approved new run" held. |
| I1 | PASS | Month with no completed run: no Owner Approval card, no Approve button. |
| I2 | PASS | Locked month: no approval card. |
| I3 | PASS | Viewing October 2026 (past month, read-only): no approval card. |
| I4 | PASS | Stale-run error on confirm: error text inside the dialog, `role="alert"`, mapped copy "This is not the latest November run — approve the newest run instead". |
| I5 | PASS | Tab stayed inside the dialog (Cancel ↔ Approve); Esc closed it and focus returned to **Approve This Run**; Enter on Approve confirmed and closed the dialog after success. |
| I6 | BLOCKED | This browser tool cannot emulate a 375 px viewport. `window.resizeTo(375, 800)` changed `outerWidth` but `innerWidth` stayed 1256; no device/viewport control exists. |
| I7 | PASS | Admin saw no Approve button in pending, approved or locked states (pending shows "Waiting for TestOwner…", approved shows "Approved by…", locked shows no card). |
| J1 | PASS | The shipped lock sentences are unchanged: owner-only "Only TestOwner can lock salary"; divisor changed, staged extras, "November 2026 has no completed payroll run yet — run payroll first, then lock", and in-flight sentences all as before. |
| J2 | PASS | Run rows now carry `approvedBy`, `approvedByName`, `approvedAt` (null when unapproved); run list, payslips and the extras tab behaved as before. |
| J3 | PASS | Locking stamped `payroll_payslips.issued_on = 2026-12-04` (the lock date) on both slips. |

### Data left behind (test tenant only)

- TestOwnerWorks: **Test Admin** and **Test Employee** memberships changed `invited` → `active`; an office assignment + attendance enrolment added for Test Employee; 42 attendance day-overrides (weekdays in November 2026, `present`) for TestTech and Test Employee; a Basic ₹9,000 salary structure for Test Employee.
- Payroll data for November 2026 was generated and reset several times between scenarios. Final state: two completed, approved runs for November 2026 (the last is `302bcff7-…`, approved by TestOwner), month unlocked, `first_salary_month = 2026-11`.
- The owner was temporarily disabled (F9) and ownership temporarily transferred (G1); both restored.
- No other tenant was changed. PayrollQA Works was only read (its run id used for F7).
