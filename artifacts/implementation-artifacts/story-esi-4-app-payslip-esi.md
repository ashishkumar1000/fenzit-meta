# Story ESI-4 (APP) — Payslip shows ESI

Repo: `fenzit-app` (commit there, main only; tests via `bun run test`, never bare `bun test`). Parent plan: `plan-esi-configurable-statutory-deduction.md`. Size: S. **Deploys after fenzit-be** (additive; BE `d146db2` is already pushed).

## Why
The BE now deducts ESI and sends it on the payslip. Two facts about the wire:
- The payslip view has new numeric fields `esiEmployee` and `esiEmployer` (`fenzit-be/src/payroll/dto/payroll-payslip.dto.ts:112-113`).
- When ESI is deducted, `deductionLines` contains `{ source: "esi_employee", amount }`. The app's `deductionLabel` has no case for it, so today the row would show the raw token `esi_employee`.

## Changes
1. `src/services/resources/payrollPayslips.ts`
   - Add `esiEmployee: number;` and `esiEmployer: number;` to `PayslipView` (beside `pfEmployee`, ~:120).
   - Add `esi_employee` to the `PayslipDeductionLine.source` doc comment (~:72).
   - Older backend (field missing) must not crash: treat as 0 where read.
2. `src/features/payslips/payslipModel.ts`
   - `deductionLabel`: `if (source === "esi_employee") return "ESI — employee share";` (beside the PF case, ~:84). Update the doc comment above it.
   - The deductions list is driven by `deductionLines`, so the ESI row appears only when ESI was actually deducted (amount > 0). Do not add a zero row for an employee who is not covered or is exempt.
   - Employer share: **do not show it** on the employee's payslip rows (PF employer is not shown either); keep it in the type only.
3. Copy: user-facing text says "Employee", plain English.

## Tests (update the four existing payslip test files, do not weaken them)
Files: `src/features/payslips/{PayslipDetailScreen,PayslipsScreen,usePayslipDetail,useMyPayslips}.test.tsx` — their payslip fixtures gain `esiEmployee` and `esiEmployer`.
- `deductionLabel("esi_employee")` → "ESI — employee share"; unknown tokens still pass through unchanged.
- Detail screen with an `esi_employee` deduction line: row "ESI — employee share" and the amount render, and the total deductions still match the BE figure (the app shows BE numbers, never recomputes).
- Detail screen with no ESI line: no ESI row, no "₹0.00" ESI row.
- Fixture from an older BE without `esiEmployee`/`esiEmployer`: screen renders, no crash.
- Loading, error and empty states unchanged.

## Done when
- `bun run test` green, typecheck and the repo's format/lint scripts clean (run format before review).
- `/bmad-code-review` run before commit; ask the owner for consent to commit and push.
- Plan doc: tick ESI-4; update `sprint-status.yaml`.
- Verify on a device or simulator against a BE that has ESI data once ESI-5 / a real run exists (optional, owner's call).
