# Edge cases — Settings → Profile and the organisation logo

| # | Scenario | Input / state | Expected behaviour |
|---|---|---|---|
| 1 | Owner opens Settings | `GET /admin/settings` with no tab | Employee app tab (today's default); Profile is the second tab. |
| 2 | Employee opens Settings | member role, no tab | Profile tab; no Employee app tab rendered; `app-modules/settings` never called. |
| 3 | Employee types the owner tab URL | `?tab=employee-app` | Redirected to `/admin/settings` (Profile); no error page, no data leak. |
| 4 | Staff opens Settings | platform admin, no company | Profile tab with the You card and Account facts; no Work details, no Organisation card; no tenant reads. |
| 5 | Profile copy with an older backend | `/users/me/employment` answers 404 | Work details card shows "This server is older than the console" and the rest of the profile still works. |
| 6 | Existing email | PATCH with an email another user owns | 409 `EMAIL_TAKEN`, field message under the email input, nothing written, form values kept. |
| 7 | Own email unchanged | PATCH with the same email, different case | Saved as lowercase; no conflict with self. |
| 8 | Clearing email | PATCH `email: ""` | Stored as null; the Account facts row shows "Not added". |
| 9 | Empty display name | PATCH `name: ""` | 422 field message; no write. |
| 10 | Saving nothing | PATCH `{}` | 422 "Change something first"; no write, no audit row. |
| 11 | DOB boundary | Person turns 14 today | Accepted. One day short → 422 with the age rule. |
| 12 | Impossible DOB | `2026-02-30` | 422 "not a real calendar date", same message the owner dialog gives. |
| 13 | Clear a personal field | `fatherName: null` or `""` | Cleared; the owner dialog shows "Add". |
| 14 | Tampered self-employment body | body has `pan`, `bankAccountNumber`, `employeeCode` | Stripped by the whitelist pipe; those columns never change; response shows the stored values. |
| 15 | Cross-user attempt | any `userId` in the self route | Ignored — the route reads the caller from the token, there is no id parameter. |
| 16 | Staff without membership | `GET /users/me/employment` | 404 `NOT_A_MEMBER`; the console hides Work details for staff anyway. |
| 17 | Viewer | member role `viewer` | Same self reads and personal writes as an employee (the row is theirs). |
| 18 | Logo upload — PNG | 300 KB PNG, presigned PUT, confirm | Saved, old object deleted, sidebar and card show the new image. |
| 19 | Logo upload — JPEG | 1.8 MB JPEG | Saved as `.jpg`. |
| 20 | Logo upload — too large | 2.1 MB PNG | The client refuses before uploading; a bypassing client is refused at confirm (R2 size) with "2 MB or smaller"; the object is deleted, previous logo intact. |
| 21 | Logo upload — wrong type | PDF renamed `.png`, uploaded as `image/png` | Confirm's magic-byte check refuses it (422 "PNG or JPG only") and deletes the object; nothing is stored. |
| 22 | Logo upload — zero bytes | empty object at the key | Confirm refuses (422); nothing stored. |
| 23 | Logo replace failure after object write | DB update fails | New object is deleted, old key kept, 500 with retry copy. |
| 24 | Remove logo | `DELETE /company/logo` | Column cleared, object deleted best-effort, sidebar falls back to the Fenzit mark. |
| 25 | Employee tries to change logo | member token → logo route | 403 `FORBIDDEN`; nothing written. |
| 26 | Two owners change the logo at once | concurrent uploads | Last write wins on `logo_key`; the loser's object is deleted on its own confirm path; no orphan rows. |
| 27 | Company name empty | PATCH `companyName: "   "` | 422, previous name kept. |
| 28 | GSTIN invalid | `29ABC` | 422 with the existing GSTIN message. |
| 29 | Business types empty | `[]` | 422 "Pick at least one business type" (existing rule). |
| 30 | UPI cleared | `upiVpa: null` | Cleared; the card shows "Not added". |
| 31 | Offline | network failure on any save | Inline "Could not connect…" with the form values kept; a retry works. |
| 32 | Photo upload from mobile web | 360 px viewport | Photo picker opens the camera/photo library; the preview does not overflow. |
| 33 | Slow profile read | placeholder while loading | Skeleton blocks in the card shapes; no layout shift when data lands. |
| 34 | Sidebar logo fails to load | presigned URL expired or blocked | The `img` falls back to the Fenzit mark; the company name is still readable. |
