---
title: 'Skip SMS delivery for development builds (app + local web)'
type: 'feature'
created: '2026-12-02'
status: 'reviewed'
review_loop_iteration: 1
baseline_commit: 'fenzit-meta 225ada1ba3349ae7d0971f408765ea988a1defd4; fenzit-be 9cd502007150f34b8209a67108d3abf759ef92ef; fenzit-app c138a61fe5f01add56bcd48d911b41ffad97e34d; fenzit-web d3ab327000ddd0543be61e255d7d41f8ff30b9aa'
context: ['{project-root}/CLAUDE.md', '{project-root}/workspace/core/backend/fenzit-be/project-context.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Every login OTP and invite SMS is handed to MSG91, including requests from `debug`/`metroDebug` app builds and the local Vite dev server — real SMS credit and DLT quota for work that is not a real login.

**Approach:** Development clients mark requests with `X-Client-Channel: dev`; the API skips the vendor call for those requests only. The skip rides the existing `OTP_DEV_ECHO` flag, so the go-live flip that removes the master code removes this too.

## Boundaries & Constraints

**Always:**
- The header only suppresses the provider call: never read in `checkOtpCode`, `verifyOtp`, guards or permissions, and no response carries a code.
- Skip only when `OTP_DEV_ECHO === 'true'` AND the header is exactly `dev`; every other state behaves as today (a stale header after go-live changes nothing).
- Release app and built web omit the header; absent means production.
- OTP: same rate limit, TTL, response shape and session creation; one `otp_delivery` log line with `outcome: 'skipped_dev_client'`.
- Invite: skipped after the pending guard, before the cap reservation — invite saved, no cap slot consumed, audit row and `sms_status: 'skipped_dev_client'`.
- Import captures the header at commit and carries it in memory into the background run.

**Ask First:** a new environment variable; any rate-limit or cap semantics change; touching verification; applying the migration after the code deploy.

**Never:** returning an OTP; a per-number allowlist; changing master-OTP behaviour; reusing `X-Client`; a dev branch in `checkOtpCode`; a service-role key in a client; a new RPC or stored function (owner, 2026-12-02 — plain table reads and writes only).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Behavior | Error Handling |
|----------|--------------|-------------------|----------------|
| Dev OTP send | flag on, header `dev` | `200` + session; provider not called; log `skipped_dev_client` | N/A |
| Any other send | header absent, flag off, or unknown value | Provider called exactly as today | Existing 502 contract unchanged |
| Dev invite | flag on, header `dev`, pending | Invite kept, `skipped_dev_client`, no cap slot, audit row (not `invited` → `skipped_active`, existing guard wins) | N/A |
| Dev import | flag on, header `dev`, 3 rows | Each row skipped and recorded `skipped_dev_client` | A failed status save is logged; row stands |

</frozen-after-approval>

## Code Map

- `fenzit-be/src/auth/` — `auth.service.ts` (`sendOtp`→`deliverOtp`, `inviteMember`→`sendInviteSms`); `auth.controller.ts` (`otp/send`, `invite`; import `@Headers`).
- `fenzit-be/src/auth/invite-sms/` — `invite-sms.service.ts` status union and the pending-guard→`phoneHash` gap; thread via `invite-sms-resend.service.ts` and `invite-sms.controller.ts` (`resendInviteSms` ~88 has no `@Headers` today).
- `fenzit-be/src/members/import/` — commit controller, commit service (`RunInput`), runner (`sendSms`).
- `fenzit-be/src/common/cors/cors-options.ts` (+spec); `docs/api-contracts.md`; `.env.example`.
- `fenzit-be/supabase/migrations/` — copy `20261117000001_invite_sms_audit_skipped_active.sql`; `20261130000002_…` owns `employee_import_rows_sms_status_check`.
- `fenzit-app/src/services/clientMetadata.ts` (only app header hook); `features/technicians/{types,inviteSms,components/InviteSmsNotice}`.
- `fenzit-web/src/services/api.ts` (base headers); `features/admin/{smsOutcome,employeeImport/employeeImportApi,employeeImport/BatchResult}`.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/20261202000001_skipped_dev_client_status.sql` — widen `invite_sms_audit_outcome_check` by name, and widen `employee_import_rows_sms_status_check` inside a `do $$ if to_regclass('public.employee_import_rows') is not null …` guard (the table is absent on Fenzit-dev, so an unguarded drop aborts the whole file). Apply via Supabase MCP to Fenzit-Be (`pnlvreaijzslfymlnoti`) and Fenzit-dev before the BE deploy; without it an invite skip leaves the row at `pending` ("Waiting to send" on web).
- [x] `src/common/sms/dev-client-channel.ts` — new: `CLIENT_CHANNEL_HEADER`, `preReleaseDevEnabled()`, `shouldSkipSmsForDevClient(value)` — trim the value, read the flag from `process.env` directly (spec fixtures inject a config stub without it).
- [x] `auth.service.ts` — `sendOtp(dto, clientChannel?)` logs and returns before `deliverOtp`; `inviteMember` passes the channel on. Do not touch `email-login.service.ts` (identical one-liner, no behaviour change).
- [x] `auth.controller.ts` — read `x-client-channel` on `otp/send` and `invite`; Swagger says "handed to the provider, or skipped for a dev client".
- [x] `invite-sms.controller.ts` + `invite-sms-resend.service.ts` — read the header on resend and thread it; add `skipped_dev_client` to the swagger list.
- [x] `invite-sms.service.ts` — optional `clientChannel?`; audit and return `skipped_dev_client` immediately after the pending guard and before `phoneHash`/`companyName`/`reserveCounter` (a later placement turns a no-op into `failed` on a config or DB blip); extend the union.
- [x] import controller/commit/runner — capture the header at commit and carry it on `RunInput` into `sendInviteSms`.
- [x] `cors-options.ts` + spec — allow `X-Client-Channel`; the spec pins the list explicitly (its `arrayContaining` would pass silently otherwise).
- [x] `clientMetadata.ts` — header when `__DEV__`; web `api.ts` — header in `createApiFetch`, so `slowFetch` (import commit) carries it too; `fetchXlsx` bypasses the client and must not gain an SMS path.
- [x] app `types`/`inviteSms`/`InviteSmsNotice` — parse and render `skipped_dev_client`, and hide Resend for it exactly as `not_configured` does (unknown maps to `null`, which currently renders a false "Could not send" and a retry loop). web `smsOutcome`/`employeeImportApi`/`BatchResult` — same status, dev-build copy, no retry.
- [x] `.env.example` + `docs/api-contracts.md` — document header, gate and go-live flip.
- [x] Tests — the matrix audit above (be, app, web), written after the owner confirmed the live behaviour; all three suites run clean.

**Deploy order:** migration → `fenzit-be` → `fenzit-app` + `fenzit-web`.

**Acceptance Criteria:**
- Given `OTP_DEV_ECHO=true` and a dev-client OTP request, when the send route runs, then the provider is never called; with the flag unset the provider is called exactly as today.
- Given a dev-client invite or import commit, when it is sent, then the invite stands, no cap slot is consumed, and the audit row or `sms_status` says `skipped_dev_client`.
- Given any request, when a code is verified, then `checkOtpCode` behaves identically with and without the header.

## Spec Change Log

- 2026-12-02 (owner amendment after approval): added "no new RPC or stored function" to **Never**. Trigger: owner instruction. Amended: everything is plain table I/O from NestJS code; the migration stays plain DDL (one-time `do $$` guard, not a callable function). Known-bad state avoided: a DB function carrying the audit or cap logic, against the project's stored-procedure rule. KEEP: the existing `invite_sms_reserve_send` RPC untouched — a dev-client invite returns before the cap reservation, so the new path never calls it.

## Design Notes

The header is a cost control, not a security boundary: any client can set it and the only effect is that the sender's own SMS is not sent. It cannot log anyone in because the code stays hashed and never leaves the server. Tying it to `OTP_DEV_ECHO` makes the go-live flip remove the master code, the email shortcut and this skip together. Import threads the header because its runner starts after the 202.

Accepted limitation: local web account deletion consumes a real OTP session and refuses the master code, so it cannot be completed from a dev-server session while the skip is active. Test that flow against a backend with the skip off.

Go-live consequence (owner decision 2026-12-02): this is pre-launch only. When `OTP_DEV_ECHO` is unset, dev builds send real SMS again — the durable answer at that point is a dev backend, not a permanent bypass. Record it in the go-live checklist beside the master-code and email-shortcut removal.

No production data or live users exist (owner, 2026-12-02): no compatibility window, no backfill, no dual-shape deploy. The migration applies directly; the Fenzit-dev guard exists because that project is missing the import tables, not to preserve data.

## Verification

**Commands:** `(fenzit-be) bun run typecheck && bun run lint && bun run test`; `(fenzit-app) bun run lint && bun run test`; `(fenzit-web) bun run typecheck && bun run lint && bun run test` — all clean. Supabase MCP against `pnlvreaijzslfymlnoti`: apply the migration, then `pg_get_constraintdef` on both constraints — both list `skipped_dev_client`.

**Manual:** dev-build login logs `skipped_dev_client` in Render with no MSG91 call and the master code still works; a built web bundle sends no `X-Client-Channel`.

**Tests (added after the owner confirmed the live behaviour — 2026-12-02):**

| Matrix row | Where it is pinned |
|---|---|
| Dev OTP send | `fenzit-be/src/auth/auth.service.spec.ts` (`sendOtp`: skip, session/slot kept, no code in the body, 429 still applies, master code still signs in) + `src/common/sms/dev-client-channel.spec.ts` (exact `dev`, trimmed, flag off, unknown/cased values) |
| Any other send | same two files: absent header, flag off, `DEV`/`devtools`/`production`, empty and whitespace values all call the provider exactly as today |
| Dev invite | `src/auth/invite-sms/invite-sms.service.spec.ts` (skip outcome, no provider, no cap reservation, masked audit row, `skipped_active` wins, missing hash key still skips) + `invite-sms-resend.service.spec.ts` (channel threaded, 201 not 429) |
| Dev import | `src/members/import/employee-import-runner.spec.ts` (channel reaches `sendInviteSms`, the answered status is saved on the row, a production commit carries none, later mode never sends) |
| Header wiring | `src/auth/auth.controller.spec.ts`, `src/auth/invite-sms.controller.spec.ts`, `src/members/import/employee-import.controller.spec.ts`, `src/common/cors/cors-options.spec.ts`, and the HTTP boundary in `test/auth.integration.spec.ts` (real Fastify inject: header skips, absent/near-miss values send, flag-off sends) |
| Clients | app `src/services/clientMetadata.test.ts` (header only on `__DEV__`), `src/features/technicians/inviteSms.test.ts` and `components/TechnicianRow.resend.test.tsx` (parsed, copy, Resend hidden); web `src/services/api.test.ts` (header only when `import.meta.env.DEV`), `src/features/admin/smsOutcome.test.ts`, `src/features/admin/employeeImport/smsCounts.test.ts` and `BatchResult.test.tsx` (skipped counted apart, never "sent to all") |

**Live proof (2026-12-02, local BE with `OTP_DEV_ECHO=true`, `SMS_DELIVERY_PROVIDER=mock`, Pixel 6 debug build):**
- Web dev server: request carried `x-client-channel: dev`; `otp_delivery … skipped_dev_client`; UI reached the code step. No provider call.
- Phone debug build: same skip on OTP send; master `1039` signed in (verify `200`). No SMS.
- Invite: with header → `sms_status: skipped_dev_client`; without header → `sent` (mock provider called). Five resends with the header all returned `skipped_dev_client`, never `429`; `invite_sms_audit` holds the rows and `invite_sms_counter` holds no row for the skipped number.
- Local `.env` has no `INVITE_SMS_HASH_KEY`, so a local no-header invite answers `failed` (pre-existing gap, not this change).

## Review (2026-12-02, iteration 1)

`/bmad-code-review` — thorough: blind hunter, edge-case hunter, verification gap, intent alignment.

**Patched:**

- The import commit seam was untested end to end: added `employee-import.controller.spec.ts` (header → `start`, absent header, missing key still 422) and a real-HTTP case in `test/auth.integration.spec.ts` (debug header skips, absent/`DEV`/`production` send, flag-off sends).
- The `otp_delivery` line was promised in docs but unasserted: the send test now spies `logger.log` for `"outcome":"skipped_dev_client"`.
- The app's Resend rule for the new status had no render test: `TechnicianRow.resend.test.tsx` now covers `skipped_dev_client` (and `skipped_active`).
- `countSms` had no direct test: added `smsCounts.test.ts` (buckets, empty batch, dev skip counted apart from waiting).
- Edge case found in both clients: `skipped_active` (returned by the existing invite path) fell through the app parser to a false "Could not send / try again" and the web default to "sending is turned off". Added to both status unions, the app's line copy, `isSmsSendingOff`, and both web helpers.
- Stale prose fixed: `auth.service.ts`'s "the flag's only remaining job" comment (it now gates three things), `.env.example`'s section title, `services/resources/technicians.ts`'s status list, and `docs/api-contracts.md` now states the precedence (`skipped_active` and `not_configured` win over the skip).
- Migration hardened: `drop constraint if exists`, a "keep in step with `InviteSmsStatus`" note, and the Fenzit-dev ordering follow-up written into the file.

**Accepted, with reason:** the dev-server account-deletion dead end stays as the Design Notes record it (owner-accepted; the master code is refused by that route by design, and the durable answer is a dev backend). The web roster showing no per-row SMS status is a pre-existing gap, out of this change's scope.

**Ledgered** in `deferred-work.md`: the OTP screens never mention the skip/master code; the web resend toast's fixed `success` tone; the Fenzit-dev import-constraint re-run; a per-row SMS status on the web roster.

**Verdicts recorded:** the "no test at the real HTTP boundary", "log line untested", "import seam untested", "`countSms` untested" and "stale comment" findings were real and are patched. The intent lens's central observation — the intent's guarantee is about a composed request, and the tests now reach the HTTP boundary but still not a real device build — is covered by the live proof above. The blind hunter's "OTP screens give no guidance" is real but is new user-facing copy outside this change's scope (ledgered).
