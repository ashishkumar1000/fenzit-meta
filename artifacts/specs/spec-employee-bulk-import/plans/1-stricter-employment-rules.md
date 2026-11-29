# Plan — Story 1: stricter UAN, bank account and date-of-birth rules

| | |
|---|---|
| Status | built 2026-11-29 (fenzit-be) — tests owed after the owner confirms the feature |
| Layer | BE (fenzit-be) + DB migration; web contract re-sync only |
| Covers | CAP-10 |
| Depends on | none |
| Plan review | done 2026-11-29 — patches folded in below ("Plan review patches" override Scope/ACs where they differ); owner questions answered 2026-11-29 (see "Owner answers") |

## Why this layer
The rule must hold for every writer (profile edit, import, any future surface), so it lives in the API DTO and, where a DB can express it, as a CHECK constraint. The web only mirrors the generated contract.

## Scope
1. `src/members/employment-rules.ts` (new, small): exported constants `UAN_SHAPE = /^\d{12}$/`, `BANK_ACCOUNT_SHAPE = /^\d{9,18}$/`, `MIN_AGE_YEARS = 14`, and a pure `isOldEnough(dobIso, todayIso)` helper. Story 4 imports these — one source of the rules.
2. `src/members/dto/update-employment.dto.ts`: `uanNumber` gets `@Matches(UAN_SHAPE)`, `bankAccountNumber` gets `@Matches(BANK_ACCOUNT_SHAPE)`; `MAX.uanNumber` → 12, `MAX.bankAccountNumber` → 18. Plain-English messages ("UAN must be exactly 12 digits").
3. `members.service.ts updateEmployment`: after date parsing, reject a DOB that is in the future or gives age < 14 (422 VALIDATION_ERROR, "The employee must be at least 14 years old"). Use the tenant-local today the module already uses for dates (check the existing helper; do not invent a timezone).
4. Migration `supabase/migrations/2026113000000x_employment_strict_shapes.sql`:
   - `memberships_uan_shape_check CHECK (uan_number IS NULL OR uan_number ~ '^\d{12}$')`
   - `memberships_bank_account_shape_check CHECK (bank_account_number IS NULL OR bank_account_number ~ '^\d{9,18}$')`
   - Re-run the violation count on prod right before applying (was 0 on 2026-11-29). If any row violates, stop and ask the owner.
5. fenzit-web: `bun run sync:employment-contract` so the generated contract carries the new maxLength/pattern; check the employment dialog shows the server message (no new UI work).

## Out of scope
Age as a DB CHECK (cannot use current_date). Aadhaar. Changing PAN/IFSC rules.

## Acceptance criteria
1. PATCH employment with UAN `12345678901` (11) or `1234567890123` (13) or `12345678901A` → 422; `123456789012` → 200.
2. Bank account `12345678` (8), 19 digits, or with a space/letter → 422; 9 and 18 digits → 200.
3. DOB tomorrow → 422; DOB giving age 13 years 364 days → 422; exactly 14 today → 200; `null` still clears.
4. Direct SQL insert/update with a bad UAN or bank account fails on the CHECK.
5. Existing employment suites still pass; web `check:employment-contract` passes.

## Tests (written after owner confirms, per test-timing rule)
DTO boundary cases above; service DOB boundary (14th birthday today, leap-day DOB 29 Feb); migration replay leg.

## Deploy order
fenzit-be (migration first, then API) → fenzit-web contract re-sync.

## Plan review patches (2026-11-29)
- **P1.** Step 2 also sets `pattern: UAN_SHAPE.source` / `pattern: BANK_ACCOUNT_SHAPE.source` in each field's `@ApiPropertyOptional` (same as PAN/IFSC) — the web contract is generated from Swagger options, not validators.
- **P2.** Step 5 contract sync order: fenzit-be `bun run contract:employment` → commit `contracts/employment.schema.json` → copy into fenzit-web → `bun run sync:employment-contract` (web build runs `check:employment-contract`).
- **P3.** Age check runs only when `dto.dateOfBirth` is a value, placed next to the date parsing (step 1 of `updateEmployment`) so plan 5's `buildEmploymentUpdate` carries it. "Today" helper: see Q-1.
- **P4.** 23514 mapping matches by constraint name (the exit/join checks → existing 409); any other 23514 → 500 + log of code/constraint only (never `err.detail` — it holds the full row incl. PAN/bank/UAN). Same mapping in plan 5's `writeEmploymentInTx`.
- **P5.** Messages follow the house style (field key first, e.g. "uanNumber must be exactly 12 digits"); ACs 1–2 match.
- **P6.** Migration file names fixed: plan 1 `20261130000001_…`, plan 2 `20261130000002_…`.
- Accepted: no CHECKs on payroll snapshot copies of UAN/bank (copies, not source); app unaffected (reads UAN only on payslips); web already sends blank as `null`.
- Prod check 2026-11-29: 0 rows violate the new UAN/bank/DOB rules.

**Owner question Q-1:** age check "today" — IST (`istTodayIso`, simpler) or the company's timezone (one extra read)?

## Owner answers (2026-11-29)
- **Q-1:** IST — use `istTodayIso()` (`src/reports/registry/report-params.util.ts`); move it to a common helper if importing across modules feels wrong.
