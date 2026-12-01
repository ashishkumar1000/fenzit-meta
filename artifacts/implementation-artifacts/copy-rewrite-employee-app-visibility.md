# Copy rewrite — employee app visibility & app features (supplied by the owner's rewrite agent)

Simple-English UI copy. This is the approved replacement text; apply it to the
code and update the tests that pin the old wording. Source of the original
strings: `copy-employee-app-visibility.md` in this folder.

Purpose: rewrite the user-facing text in simple English for business owners,
managers and employees who may not be familiar with technical terms.

Important:
- Keep every {placeholder} exactly as written. The system fills these values automatically.
- Keep internal feature keys, routes, file paths and API names unchanged in code.
- Some messages are connected to how the app works. Read the implementation notes at the end before changing them.
- The original source says the feature changes are still uncommitted in the three repositories. This rewrite does not change that status.

## 1. WEB CONSOLE — SETTINGS PAGE

### Page and navigation
- Tab: Employee App
- Sidebar: Settings
- Breadcrumb: Console > Settings
- Page title: Settings
- Intro text: Choose what employees can use in the Fenzit app. Changes will appear on their phones the next time they open the app.

### Loading and error messages
- Error title: We could not load these settings.
- If the server does not support this feature yet: These settings are not available on the server yet. Please try again after the server is updated.
- If the page cannot connect: We could not connect to the server. Please try again. No changes were made.
- Retry button while checking: Trying…
- Retry button: Try again

### Company settings card
- Heading: Settings for everyone
- Helper text: These settings apply to everyone in your company, unless you choose a different setting for someone.

### People with different settings card
- Heading: People with different settings
- When nobody has a different setting: Everyone follows the company settings. No one has a separate setting.
- When someone has a different setting: Everyone else follows the company settings. Open a feature to see who has a different setting and why.

### Per-feature actions and save states
- Link: Manage
- Saved state: Saved
- Saving state: Saving…
- No one has a separate setting
- One person has a separate setting
- {count} people have a separate setting

### Your team warning
- Main message: {name} approves leave and jobs for {people}. If you turn this off, they will no longer see the team page. They will still be able to open approval requests from notifications.{more}
- If the manager has no name, use: A manager
- If the manager has one team member, use: 1 person
- If the manager has more than one team member, use: {n} people
- If one more manager is affected, add: {n} more manager will also be affected.
- If more than one additional manager is affected, add: {n} more managers will also be affected.

### 1A. CONFIRMATION — CHANGE A SETTING FOR THE WHOLE COMPANY

Dialog titles
- Turning a feature on: Turn on {label} for everyone?
- Turning a feature off: Turn off {label} for everyone?

Confirm buttons
- Turn on {label}
- Turn off {label}

Notes in the dialog
- When some people have their own setting: {overrideCountLabel}, so they can keep their own setting.
- When turning a feature on: You can turn this off again at any time.
- When turning a feature off: You can turn this on again at any time.
- Secondary button: Cancel

### 1B. CONFIRMATION — CHANGE A SETTING FOR ONE PERSON

Dialog titles
- Turn on {label} for {person}?
- Turn off {label} for {person}?

When changing only one person's setting:
- This change is only for {person}. Everyone else will follow the company setting, which is {on|off}.

When removing a person's separate setting
- Dialog title: Use the company setting for {label}?
- Message: {person} will now follow the company setting. It is currently {on|off}.
- Note: Their separate setting will be removed. You can set a different choice for them again at any time.
- Confirm button: Use company setting

Fallback names
- If the person's name is not available in the dialog: This person

### 1C. WHAT HAPPENS WHEN A FEATURE IS TURNED ON OR OFF

These messages explain exactly what employees will or will not be able to do.

Apply for leave
- When turned off: The Apply for leave option will disappear. Employees cannot send new leave requests, but they can still cancel requests they have already sent.
- When turned on: The Apply for leave option will appear again. Employees can send leave requests.

Shift and location policy
- When turned off: The shift and location policy card and the rules shown in the leave form will disappear. Check-in and late-arrival rules will still apply.
- When turned on: The shift and location policy card and the rules in the leave form will appear again.

My month
- When turned off: The My month calendar will disappear and employees will not be able to open it.
- When turned on: The My month calendar will appear again.

Leave history
- When turned off: Employees will no longer see their past leave requests in the Attendance tab.
- When turned on: Employees will be able to see their past leave requests in the Attendance tab again.

Payslips
- When turned off: The Payslips option will disappear. Employees will not be able to view or download payslips.
- When turned on: The Payslips option will appear again. Employees can view and download payslips.

Your team
- When turned off: The team page will disappear. Leave and job approval requests will still open from notifications.
- When turned on: The team page will appear again, including the people the manager looks after.

Create jobs
- When turned off: The Add job button will disappear. Employees will not be able to create jobs, but they can still see jobs already assigned to them.
- When turned on: The Add job button will appear again. Employees can create jobs.

### 1D. LIST OF PEOPLE WITH THEIR OWN SETTINGS

- Sheet title: People with their own setting — {module.label}
- Note below the title: Everyone else follows the company setting, which is {on|off}.
- Search field label: Search by employee name or ID
- Search placeholder: Enter a name or employee ID
- Search button: Search
- Empty list when no search was entered: No one has a separate setting yet.
- Empty list when a search finds nobody: No one matches “{search}”.
- Page range: {first}–{last} of {total}
- Previous page button: Previous
- Next page button: Next
- Name fallback: Name not available
- Saved state: Saved
- Saving state: Saving…
- Save error: We could not save this change. Please try again.

### 1E. CHOICES FOR A PERSON'S SETTING

These are the three choices shown for each feature:
- Company
- On
- Off

Meaning:
- Company: Use the setting chosen for the whole company.
- On: Turn this feature on for this person.
- Off: Turn this feature off for this person.

## 2. WEB CONSOLE — EMPLOYEE PROFILE

### Tab and panel
- Tab name: App access
- Panel heading: App access
- Supporting text: These settings apply only to this employee. If a setting says Company, the employee follows the company choice.
- Link: Manage settings for everyone

### Loading and employee status
- Error: We could not load this employee's app settings.
- Retry button: Try again
- Retry button while checking: Trying…
- If the person is the company owner: {name} is a company admin. Their app access cannot be changed here.
- If the person is invited or inactive: This person is not active right now. These settings will apply when they become active.

### Setting details
- Company setting: {on|off}
- Changed by {name} on {date}
- If the name of the person who made the change is not known: a company owner
- Saved state: Saved
- Saving state: Saving…
- Fallback for a person with no name: this person

The profile panel uses the same Company / On / Off choices and the same confirmation messages as the Settings page.

## 3. WEB CONSOLE — LEAVE PAGE TABS AND BREADCRUMB

Leave page tabs
- Requests
- Upcoming leave
- Settings

Breadcrumb
- Console > Leave

The rest of the Leave page is not part of this copy change.

## 4. BACKEND ERROR MESSAGES SHOWN TO EMPLOYEES OR OWNERS

Messages shown in the employee app
- Your company owner has turned off {label}. → Your company owner has turned off {label}. Please contact them if you need access.
- When an employee tries to create a job but this feature is off: Your company owner has turned off job creation. Please ask them to turn it on.
- The company owner is not configurable. → You cannot change app access for the company owner.
- That person is not an active member of this company. → This person is no longer an active member of your company.
- Company setup required → Please finish setting up your company first.
- Company setup required before managing members → Please finish setting up your company before managing employees.
- Job settings apply to employees only. → These job settings can only be changed for employees.
- Failed to read the app settings → We could not load the app settings. Please try again.
- Failed to record the change → We could not save this change. Please try again.
- Failed to load reports → We could not load the reports. Please try again.
- Failed to create job → We could not create the job. Please try again.

Messages shown in the web console
- This is turned off for your company. Ask your company's owner to turn it back on. → This feature is turned off for your company. Ask the company owner to turn it on.
- That person is not an employee of this company. → This person is not an employee of your company.
- Your company's plan has expired. Please contact Fenzit support to renew it before making changes. → Your company's plan has ended. Please contact Fenzit support to renew it before making changes.

## 5. EMPLOYEE APP — NO INTERNET OR LOADING PROBLEMS

- Offline title: No internet connection
- Offline message: Check your mobile data or Wi-Fi, then try again.
- If the internet works but the page still cannot load: Something went wrong. Please try again in a moment.
- Button: Try again
- Today tab error title: We could not load today's details.
- Profile tab error title: We could not load your profile.

## 6. EMPLOYEE APP — FEATURE NOT AVAILABLE SCREEN

This screen should stay general. It should not tell the employee which company setting caused the screen to be unavailable.

- Small heading: Not available
- Main message: This screen is not available right now.
- Supporting message: Go back and try another option.
- Button: Go back

Features that may lead to this screen: Apply for leave, My month, Payslips, Create jobs.

The Your team page is intentionally not blocked. Approval notifications must continue to open leave and job requests.

Do not bring back these old messages:
- You don't create jobs yet
- Ask the business owner to allow it for you from their settings.

## 7. EMPLOYEE APP — FEATURE LABELS AND MESSAGES

### Attendance tab
- Apply for leave
- Time off
- Request planned leave or sick leave
- My month
- View your attendance history, calendar and summary
- Section heading: Leave
- Leave option: Apply for leave
- Leave form title: Apply for leave
- Help button: View attendance rules
- If the policy details cannot load: We could not load the attendance rules. Check your connection and try again.
- My month screen title: My month

### Profile and More tabs
- Your team
- Payslips
- Your team

### Your team screen
- Screen title: Your team
- Tabs: Leave, Jobs, People
- Team count: {n} people in your team
- Team count when a manager is shown: {n} people in your team · You report to {manager}
- Back button: Back

### Jobs
- Button: Add job

Important:
- If a feature is turned off, the related option or section should be hidden, not shown as disabled.
- Do not show a message or empty space where a hidden feature used to be.
- If the People tab is unavailable, the app should move to the Leave tab rather than showing an empty People tab.

## 8. FEATURE NAMES AND SHORT DESCRIPTIONS

These labels appear in Settings, employee profiles, confirmation messages and other places. Keep the feature names consistent.

1. Feature key: apply_leave — Name: Apply for leave — Description: Employees can no longer see the Apply for leave option. They can still cancel a leave request they have already sent.
2. Feature key: shift_location_policy — Name: Shift and location rules — Description: The rules card will disappear. Check-in and late-arrival rules will still apply.
3. Feature key: my_month — Name: My month — Description: The employee's monthly attendance calendar will disappear.
4. Feature key: leave_history — Name: Leave history — Description: The employee will no longer see their past leave requests.
5. Feature key: payslips — Name: Payslips — Description: The Payslips option will disappear from the employee's app.
6. Feature key: your_team — Name: Your team — Description: The team page will disappear. Leave and job approval requests will still open from notifications.
7. Feature key: create_jobs — Name: Create jobs — Description: The Add job button will disappear. Employees can still see jobs already assigned to them.

Default settings: Create jobs is off by default. The other six features are on by default.

Length limits from the original system: Feature name 1–60 characters; feature description 1–240 characters.

## 9. ACCESSIBILITY TEXT

- Breadcrumb label: Breadcrumb
- Tab area label: Page sections
- Switch name when on: {label}, on
- Switch name when off: {label}, off
- Person's setting control label: {label} for this person
- Close button label: Close
- Team row label for several people: Your team, {n} people
- Team row label for one person: Your team, 1 person
- Team tab label with its count: {label}, {count}
- Attendance leave option label: Apply for leave
- Attendance rules help button label: View attendance rules
- Attendance loading label: Loading attendance

Keep these labels available to screen readers even if they are not shown visually.

## 10. IMPORTANT NOTES BEFORE CHANGING THE COPY

1. Feature names appear in error messages. The message "Your company owner has turned off {label}" uses the feature name from the feature list. If a feature name changes, update the feature list and any matching backend text.
2. "Create jobs" appears in more than one backend message. Keep the wording consistent wherever this feature name is used.
3. The confirmation button text controls which icon is shown. The current code checks whether the button starts with "Turn off". If you change this wording, update the icon logic too.
4. Company / On / Off are linked choices. "Company" means the employee follows the company-wide setting. "On" and "Off" apply only to that employee. If these labels change, update the explanations that refer to them.
5. Keep the unavailable screen general. Do not mention the name of the blocked feature on that screen. The employee cannot change the company owner's choice. Do not tell them to ask the owner from this screen.
6. Explain exactly what will happen. Keep important details: employees can still cancel leave requests they already sent; leave and job approvals still open from notifications when the team page is hidden; turning off leave history only hides old leave requests; turning off My month hides the calendar; employees can still see jobs already assigned to them when job creation is off. Do not suggest that other features or actions are blocked if they are not.
7. Keep the warning about managers. When the team page is turned off, affected managers lose the team page, but approval notifications still open the request. This is why the warning is shown.
8. Keep the two loading errors separate. If the server does not support the settings yet, say that the server needs to be updated. If the page cannot connect, say that it could not connect. These are different problems.
9. Be accurate about when changes appear. Changes reach employees' phones the next time they open the app. Do not promise that changes appear immediately.
10. Keep special punctuation where the code or tests depend on it. The original uses: em dash —, en dash –, curly quotation marks “ ”, ellipsis …. If the text is changed, update tests that check the exact wording.

## 11. TESTS THAT MAY NEED UPDATING

- fenzit-web/src/features/admin/settings/settingsCopy.test.ts
- fenzit-web/src/pages/AdminSettingsPage.test.tsx
- fenzit-web/src/pages/AdminLeavePage.test.tsx
- fenzit-web/src/pages/AdminPage.test.tsx
- fenzit-web/src/utils/errorMessages.test.ts
- fenzit-app/src/components/ConnectionErrorState.test.tsx
- fenzit-app/src/features/appModules/ModuleGate.test.tsx
- fenzit-app/src/features/technicianApp/ProfileScreen.test.tsx
- fenzit-app/__tests__/tech-jobs-screen.test.tsx
- fenzit-be/src/app-modules/app-modules.service.spec.ts
- fenzit-be/src/jobs/employee-submission.spec.ts
- fenzit-be/src/jobs/employee-created-jobs.spec.ts

The original tests check some exact phrases and important behaviour. Update the tests together with the copy; do not change the wording alone and leave tests failing.

## 12. WORDING THAT CAN BE CHANGED MORE FREELY

Not pinned by tests and can generally be rewritten: Saved; Saving…; That change was not sent. Try again.; Manage; Previous; Next; Search; Unnamed person; the two empty-state messages in the people list; the page range; Changed by {name} on {date}; the fallback name "an owner"; Company setting: {on|off}; owner and inactive-employee notes in the profile panel; most messages in the offline/error screens and feature banners, except where a test is listed above.

Review behaviour and accessibility before changing any of these.

## 13. CONSISTENCY NOTE

The original copy uses two different ways to explain the same setting:
- Console: This feature is turned off for your company. Ask the company owner to turn it on.
- Employee app/backend: Your company owner has turned off {label}.

Choose a consistent style where possible, but keep the meaning and the correct feature name.
