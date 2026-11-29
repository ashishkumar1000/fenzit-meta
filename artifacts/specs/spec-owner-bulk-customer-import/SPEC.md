---
id: SPEC-owner-bulk-customer-import
companions: [import-flow.md]
sources: []
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete contract for what to build, test, and validate.

# Bulk customer import (Excel, with per-row geocode)

## Why

An owner onboarding an existing list, and Fenzit staff onboarding a new owner, both start from a spreadsheet — nobody types hundreds of customers in one at a time. Whoever holds the sheet uploads it, fixes the bad rows and fills in the map coordinates before submit. The owner reaches the flow as the **Bulk Import** tab of their own Customers page; staff reach the same panel from Inspect Person after a phone lookup. Scope is the web console only — no mobile-app change.

## Capabilities

- **CAP-1**
  - **intent:** The owner, or staff for a searched owner's company, can upload an Excel or CSV file (required: name, address, phone; optional: latitude, longitude, city, state, pincode, address_details) and see a parsed preview. The screen shows the column format before upload and offers a sample file (.xlsx and .csv, headers plus one example row) to download, fill and upload.
  - **success:** A 50-row sheet produces a 50-row preview with per-row values and per-row errors. A malformed file shows a plain-English error and no rows.
- **CAP-2**
  - **intent:** Either of them can edit any preview cell, and each row is re-validated by the server after an edit.
  - **success:** Editing a phone to a duplicate or invalid value marks that row, without touching other rows.
- **CAP-3**
  - **intent:** Either of them can press "fetch location" on a row to fill latitude and longitude from all of its address parts (address, city, state, pincode) that are filled, and repeat after editing any of them.
  - **success:** A known address returns coordinates in the row. An unknown address shows "no location found" and leaves coordinates blank. Repeat fetch overwrites the previous coordinates.
- **CAP-4**
  - **intent:** Either of them can submit the import. Valid rows are saved as customers of the chosen company. Rows whose phone matches an existing customer update that customer, changing only the fields the sheet fills in (name, address, coordinates). Phone never changes, and a blank cell never clears a stored value. Failed rows are returned with reasons and are not saved.
  - **success:** After submit, each valid row exists once for that company. A duplicate phone updates the existing customer and creates no second row. A failed row is reported with its reason, and valid rows are saved even when others fail.
- **CAP-5**
  - **intent:** The flow runs on one company only — the owner's own, or the company staff selected through phone lookup — and never on any other company.
  - **success:** Every request carries that company's id. A row written for company A never appears under company B.

## Constraints

- Who may import: a company's own owner, and Fenzit staff. The two import endpoints require `customer.write`; the forward geocode requires `places.search` (the same grant as the other places routes). A company admin and a platform admin hold both; an employee and a viewer hold neither. The tenant comes from the request user — staff's from the `X-Company-Id` header, an owner's from their membership, whose header is ignored.
- The server owns validation, phone normalisation, tenant scope and duplicate rules. Client-side parsing is a convenience, and the server re-checks every row.
- The Google key stays on the server. The browser never calls Google.
- Web rules: CSS Modules, data loaded in loaders (no fetch in `useEffect`), exact-pinned dependencies. A new dependency must be at least two weeks old and listed in the standards stack table.
- Backend ships first. The change is additive. Schema changes are allowed (pre-launch).
- The subscription gate keeps applying: an owner's write in a lapsed company answers 402 `SUBSCRIPTION_EXPIRED` before any row is written, and the import routes never opt out of it.
- Limits: at most 500 rows and 5 MB per import. Accepted formats: `.xlsx` and `.csv`, same columns. Column format is in import-flow.md and is shown on the upload screen.

## Non-goals

- Owner-facing import anywhere except the console's Customers tab: no mobile-app change, no new page, no new permission, no new route.
- Formats other than `.xlsx` and `.csv`.
- Merging customers or deleting any customer. Duplicates update the matching customer only, and only in the fields the import sets.
- Creating jobs, or importing anything other than customers.
- Automatic geocoding without an explicit user action.
- Mobile app changes.
- Imports over 500 rows in one go. Larger lists are imported in several batches.

## Success signal

An owner uploads a 50-row sheet with two bad phones and one unknown address, fixes the bad rows, fetches the coordinates and submits. Their customer list then shows the new rows with coordinates; the duplicate phone updates its existing customer, and the bad rows are reported with reasons. Fenzit staff do exactly the same for a searched owner's company from Inspect Person.

## Decisions (confirmed by user)

- Duplicate phone: **update existing** customer. Only fields the sheet fills in change (name, address, coordinates). Phone never changes; a blank cell never clears a stored value.
- Commit: **partial, row by row**. Valid rows save; failed rows are returned with reasons.
- Address lookup: fetch location uses **every filled address part** (address, city, state, pincode, country India). The server builds the query, not the browser.
- State: **optional** sheet column (up to 100 characters), stored in a new nullable `customers.state` column (pre-launch schema change, same migration as `created_via`). Written by import only; manual create/edit forms are unchanged.
- Coordinates: **optional**. A row may save without lat/lng; the preview flags it as having no map pin.
- Geocode budget: **60 per minute per user** (staff or owner), separate from the reverse-geocode budget.
- Sample file: **browser-generated** from the same column list (no backend route). Offered as .xlsx and .csv. Its example row is marked as an example, so it is deleted before upload.
- Limits: **500 rows** and **5 MB** per import. Formats: `.xlsx` and `.csv`.
- Audit: **one import-batch record per run** (who, company, file name, row counts, outcome) plus the `bulk_import` tag on each new customer. Adds one table.
- Phone without a dial code: the person importing picks **one country for the whole sheet** before upload. Rows that already carry a dial code keep it, and a row whose code differs from the picked country is flagged.
- Parsing: the file is read **in the browser**. Rows go to the backend as JSON, so there is no upload route. The backend re-checks every row.
- Company choice: an owner's sheet goes to their own company, with no picker. Staff pick the company from the **phone lookup results**; each company the person belongs to is a choice.
- Owner visibility: **yes**. The import writes one company audit entry, visible in the owner's audit log. The words name the actor: "Fenzit staff imported N customers" for a staff run, "Imported N customers from a sheet" for the owner's own (owner decision, 2026-11-29). The noun follows the count — "1 customer", "2 customers" — and the same distinction rides the entry's details as `actor: 'staff' | 'owner'`, so nothing has to parse the prose.

## Assumptions

- "Seed the data in db" means importing into the searched owner's company, not creating test fixtures.
