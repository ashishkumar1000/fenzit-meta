# WEB-15 Final claim audit, review and hand-off

Index: `../epic-website-revamp.md`. Roles: John, Amelia, a fresh-context reviewer. Depends on: all stories. Deploy safety: audit only, plus fixes.

## Steps
1. **Claim audit** (`artifacts/website-redesign/claim-audit.md`, new): one row per visible capability sentence with its F-ID and the code or sprint proof. Fail on a missing row and on any do-not-claim item.
2. **Owner confirmations log:** the plan records each owner confirmation with its date (payroll and ESI deployed, push alerts live, both apps public, WhatsApp number, DPIIT verify link opened, CA sign-off on PF and ESI text and code rates, A5 reader of the privacy policy). The owner is asked to copy these into `sprint-status.yaml` (this plan does not edit it).
2b. **Release and push points (owner decision A-1; every push to `main` deploys to production, no preview exists).** Build and review everything locally. Push 1 after WEB-1, 2, 8a, 16, 12a, 7, 6, 3, 4, 5 are reviewed and green. Push 2 after the rest and WEB-13, 14, 15. Each push needs the owner's consent and a `/bmad-code-review` first. **Post-deploy checks (Amelia runs, owner watches):** `curl -I https://fenzit.com/technician-tracking-software` and the same with a trailing slash return 301 to `/employee-tracking-software` (push 2); the new URL returns 200; `/sitemap.xml` and `/llms.txt` list the new pages; submit changed URLs to IndexNow and Bing. **Rollback:** `wrangler rollback` to the last good Worker version, then investigate; a note with the previous version id is written before each push.
3. **Text scan** of built public HTML, visible text only (review 2 P20: `DeleteAccountPage.tsx:43` has `id="technician-rule"` and the speculation list holds the old path until WEB-8c, so ids and attributes are not scanned): no "Singapore", no "Technician" in visible copy, no emoji, no `$`, no "not yet", "coming soon", "not available", no Hindi word, no WhatsApp-as-feature wording. The rule is "no gaps, limits or comparisons"; "only" and "no" are allowed in trust lines the code proves (F17, F86, F82).
4. **Release checklist:** DPIIT certificate conditions (valid to 2036-09-20, turnover limit) are noted in `config/recognition.ts` comments; verify link opened once; `bun run build`, `bun run test`, `bun lint`, typecheck pass; Lighthouse results from WEB-14.
5. **`/bmad-code-review`** on the combined diff (and per story before each commit). Findings: patch, ask owner, accept with reason, or ledger with a named owner.
6. **Hand-off note:** pages changed, redirect, files deleted, art wave status (which of 78 are real), docs to update with owner approval (`PRODUCT.md`, Play listing draft), IndexNow URL list. No commit or push without the owner's go.

## Existing tests
Run the full suite; fix only tests that pinned old copy (inside their own story); a copy guard test scanning built HTML for the banned list is written after the owner confirms the build.

## Guides
Build and review dispatches must name "modern-web-guidance" (subagents do not inherit skills). Re-run `search` and `retrieve` at build time, record the IDs actually used, and review checks the diff against them. The delivery reply ends with the `### Modern Web Guidance` disclosure.

`accessibility`, `improve-next-page-load-performance`.

## Acceptance
All six steps are done and written down; the owner has the checklist and the audit file.

## Intended new test
Copy guard over built HTML (banned list above).
