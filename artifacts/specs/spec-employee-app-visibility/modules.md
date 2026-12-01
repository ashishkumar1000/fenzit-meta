# Companion: the module catalog

Seven modules, one fixed vocabulary. The key is the same string in the database, the API map and the app's checks (snake_case, no client-side renaming).

`default` is the value when neither the company nor the person has a row. It exists so the feature ships with today's behaviour: all on, Create jobs off (it is off today).

| key | UI label | default | Hides in the employee app | Backend refusal |
|---|---|---|---|---|
| `apply_leave` | Apply for leave | on | The "Apply for leave" banner and row on the Attendance tab; the `LeaveApply` route; the day-sheet prefill that opens it | `POST /attendance/leave` (create). Cancelling or revoking the person's own existing request stays allowed. |
| `shift_location_policy` | Shift and location policy | on | The "Shift & location policy" card on the Attendance tab, and the policy sheet behind the ⓘ in the leave form | None — display-only. `GET /attendance/me/summary` still serves the punch facts. |
| `my_month` | My month | on | The "My month" banner on the Attendance tab; the `AttendanceMyMonth` route | `GET /attendance/me/monthly` |
| `leave_history` | Leave history | on | The Leave section's history rows on the Attendance tab | None — display-only. The same list is how the My-month day sheet finds a request to cancel or convert, so refusing it would break a cleanup path the spec keeps open. |
| `payslips` | Payslips | on | The Payslips row on the Profile tab; the `MyPayslips` and `MyPayslipDetail` routes | `GET /payroll/payslips/me`, `GET /payroll/payslips/me/:month`, and the payslip PDF request |
| `your_team` | Your team | on | The "Your team" row on the Profile tab and on the owner-shell More tab; the team hub's standing entry; the People segment | None on the data — entry points only. The team reads stay open because notification-driven approvals and apply-on-behalf use them; degrading `team` would make the approvals-only path unreachable. |
| `create_jobs` | Create jobs | off | The "Add job" action on the Jobs tab; the `TechNewJob`, `SelectCustomers` and `AddCustomer` routes | `POST /jobs` for an employee creator |

## Rules that follow from the catalog

- **Absence, not disablement.** A hidden component renders nothing — no greyed row, no empty card, no "coming soon". The app's existing posture (`Attendance` tab for an untracked employee) is the model.
- **Routes are guarded too.** Every hidden route early-returns or goes back when it is reached by any means. Deep links in this app are notification taps, so the notification tap model is part of the guard, not an afterthought.
- **Guards never leak the reason.** A blocked route shows the app's generic unavailable state, not which setting blocked it.
- **A notification still arrives for a hidden component.** The tap either lands on a permitted surface or does nothing; it never opens a hidden screen.
- **Your team is the one module with a duty exception.** Turning it off hides the standing entry points and the directory, but a leave or job approval notification opens the team queue in approvals-only posture, so the approval chain never deadlocks. The owner sees that consequence in the warning before saving.
- **Create jobs is a consolidation, not an addition.** `memberships.can_create_jobs` is backfilled into the per-person override table — only for the people it is `true` for, so everyone else keeps falling through to the company value — and then retired. `job_approval_required` stays on the membership and is unrelated to visibility.
- **Shift and location policy changes nothing operational.** Check-in, radius and late rules are server decisions; the card is only the explanation.
- **Defaults belong to the catalog, not to code.** The same default is used by the resolver, the console and the app's fallback.

## What the owner sees for each row

- The company switch (on or off).
- One line of plain English: what disappears when it is off.
- An override count: "2 people have their own setting", or "No one has their own setting".
- A link to manage the exceptions for that component.
- For Your team, the affected-manager warning when anyone with direct reports would lose the hub.
- For Create jobs, a note that it also controls the employee's Add job action and their existing job-settings dialog.
