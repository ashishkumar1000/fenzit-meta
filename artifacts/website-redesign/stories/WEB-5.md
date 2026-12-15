# WEB-5 Attendance page

Index: `../epic-website-revamp.md`. Roles: John, Sally, Amelia. Depends on: WEB-1, WEB-2, WEB-16, WEB-6 (`/payroll` link is plain). Art: S2 (hero, 12a), S5, S6, S21, E1 (12a/12c-2), A1, A2 (12b-1). Stand-ins until the waves land.
Deploy safety: replaces `/attendance` in one commit.

## Value
The owner believes check-ins are real and sees how leave and month end become simple.

## Exact copy
1. **Hero.** H1 "Attendance you can trust, from your team's own phones." Lead "Your team checks in from their phones. Fenzit checks the phone's location against your office. You see today at a glance, handle leave with one tap, and get a clean month." Buttons Start free, Book a demo. Real punch screen with S2.
2. **Problem.** H2 "The register stays at the shop. Your team does not." Lines: "A paper register cannot tell you who really came." / "Leave arrives as paper notes, calls and messages. Some get lost." / "At month end you try to remember who came on which day." Art P1 to P3.
3. **Can you trust the check-in?** (F12, F13, F16, F17, F22, F23). Sample check-in: label "Sample check-in". Button "Check in". Result text: inside "You are at the office. Check-in accepted." / outside "You are 600 metres from the office. Check-in not accepted." (The labelled sample may show made-up distances.) Four proofs: "You set how close your employee must be, from 50 to 1,000 metres." / "Check-ins made with a fake-location app are flagged for you." / "You can correct a wrong day. Fenzit keeps a record of who changed what." / "Location is taken only at check-in. Never in the background." Art S21, S2.
4. **Your day at a glance.** H2 "See who is in, who is late, who is on leave". Lines: six tiles named On attendance, Checked in, Not checked in, Short hours, Late, On leave (F18); "Tap a person to see when they checked in and from which office." (F19); "Missing check-outs are flagged for you." (F20). Art A1.
5. **Set the rules once.** H2 "Set the rules once". Checklist: "Offices, each with its own timings" / "How close an employee must be" / "What counts as late" / "Full-day and half-day hours" / "Weekly offs for everyone, or for one person" / "Holidays: add one by one or upload a list" / "Who is tracked, and from which date" (F13, F14, F24 to F26, F29). Note: "Offices are set up in the Fenzit app." (F15). Art A2.
6. **Leave in the same place.** H2 "Leave, in the same place". Lines: "Employees apply from their phones." / "Four leave types are ready: earned, sick, bereavement and comp-off. You set the days for each." / "Approve or decline with one tap. Give a reason." / "Add leave for someone who called in sick." / "Team leads can approve leave for their own team." / "Employees see how many leave days they have left." (F32 to F37, F10). Art S5.
7. **Month end.** H2 "A clean month, ready to read". Lines: "See each person's month with a colour for every kind of day." / "Download the attendance report as a PDF." / "Attendance and leave feed into salary." link "See how salary works" (to `/payroll`) (F21, F30, F58). Art S6.
8. **FAQ (5).** "What if an employee is away from the office?" "If the phone is too far from the office, the check-in is not accepted. The employee sees how far away they are." / "Do I need a biometric machine?" "No. Fenzit runs on the phones your team already has." / "Can I use attendance without jobs?" "Yes. Attendance and leave work on their own." / "How do employees sign in?" "With their phone number and a 4-digit code sent by SMS." / "Who sees what?" "You choose what each employee sees in the app." (F9, F91)
9. Closing band.

## Files touched
`src/pages/AttendancePage.tsx`, new `src/features/attendance/components/*` (`SampleCheckIn.tsx` plain `useState`, no library; replaces `AttendanceArt.tsx`), `pageMeta.ts`, `llms.txt`.

## SEO and loaders
Title "Attendance and leave app with office-distance check-in" (60 or fewer). FAQPage JSON-LD is rendered inside the page component as a `<script type="application/ld+json">` (see WEB-13) only when the visible FAQ text matches word for word.

## Existing tests to update inside this story
`router.test.tsx` (if it renders the attendance page), `pageMeta.test.ts` (Attendance title if pinned), `src/entry-server.test.tsx` lines 49-55 (review 2 B3 item 5): it pins the store FAQ text "iPhone from the App Store" on `/attendance`, but the new 5-question FAQ has no store answer. Change the `/attendance` assertion to a sentence that exists on the new page (for example the "How do employees sign in?" answer); the store text stays checked on Home.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`accordion`, `accessible-error-announcement`, `motion`, `scroll-entry-exit-effects`, `form-factor-adaptation`, `respect-os-text-scale`.

## Acceptance
1. Given the FAQ and body, then nothing says the button is locked; the away-from-office answer is the one above.
2. Given the sample check-in, when a visitor presses Check in, then the made-up employee dot moves 320 ms into or out of the loose boundary and the result text switches; with reduced motion it jumps; the result sits in an `aria-live="polite"` region labelled with the word "Sample"; the button is a native `<button>`; keyboard works.
3. Given leave text, then it names exactly the four leave types and never says "any leave type".
4. Given 360, 390, 768, 1280, then no overflow, targets 44 px or more.
5. Given the page, then WhatsApp appears only as the old habit (messages piling up) and as the contact button, never as a Fenzit feature.
6. Given alerts (F27), then the wording is "Reminders go to employees who forget, and you get a list of who has not checked in." with no platform promise beyond "on your phone".

## Intended new test
The sample check-in toggles the result text and is operable with the keyboard.
