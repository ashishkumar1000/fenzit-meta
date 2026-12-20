# Deferred work

## Ledger policy (2026-11-18, owner direction)

This ledger is for work that must not be lost — not a parking lot. An entry
earns its place only if BOTH hold:

1. It is a real defect or gap (not polish, not "nice to have").
2. It has an owner: a named story, a trigger condition, or "next time file X is
   touched". An unowned entry is a decision to accept — say so in the story's
   plan doc instead and leave the ledger alone.

Everything else is settled in the moment: fix it now, or consciously accept it
and record the acceptance in the story plan — never the ledger.

**Pickup mechanism:** every story plan starts by scanning this file for items it
owns (by story ID or file/surface) and folds them into its scope; items without
an owner are dropped at each epic retrospective.

---

- source_spec: `artifacts/implementation-artifacts/spec-1-1-backend-address-autosuggest-endpoint.md`
  summary: RESOLVED (2026-09-09) — `GooglePlacesProvider` implemented and live: the live-credential check passed (2026-09-08, see the spec-google-places-live-provider entries below), and `places.module.ts` now binds it as the `PlacesProvider` DI default via a config factory (`createPlacesProvider` returns the Google provider whenever `GOOGLE_PLACES_API_KEY` is set, falling back to `MockPlacesProvider` otherwise) — so test/dev environments without a key keep the deterministic mock.
  evidence: Split off Story 1.1's spec to stay under the token ceiling, and because `GOOGLE_PLACES_API_KEY` has no real value yet — the live provider can't be exercised against real Google traffic until the user supplies a key, so it can't usefully ship (or be verified) alongside the module scaffold. The narrowed spec ships `PlacesModule` fully wired end-to-end with `MockPlacesProvider` as the DI default, satisfying every AC testable without a live key; swapping in `GooglePlacesProvider` is a follow-up `useClass` change with no other code impact once the key exists.
  followup_note: |
    A real API key was later supplied and manually verified against live Google endpoints (2026-09-05), confirming/correcting the assumed contract for this deferred provider:
    - Autocomplete (New) response is nested one level deeper than assumed: `suggestions[].placePrediction.{placeId, text.text, structuredFormat, types}` — NOT a flat `{placeId, text}`. `GooglePlacesProvider.autosuggest()` must read `s.placePrediction.placeId` / `s.placePrediction.text.text` and map into our own normalized `{placeId, text}` contract (the normalized shape in the epics/spec is our own endpoint's output, not Google's raw shape — no conflict, just the mapping detail).
    - Place Details (New) with the Essentials field mask (`id,formattedAddress,location,addressComponents,postalAddress`) works with no billing/tier error, and `location{latitude,longitude}`, `postalAddress.postalCode`, and an `addressComponents` entry typed `locality` all appear as assumed — for a specific-enough place.
    - Important edge case: for a broader/less-specific `placeId` (e.g. a sublocality-level result), `postalAddress` can be **entirely absent** from the response (not just missing `postalCode`), while `locality` may still be present. `GooglePlacesProvider.resolve()` must read pincode as `postalAddress?.postalCode ?? null`, never assume `postalAddress` exists — this is consistent with the already-approved AC that `pincode` is nullable, just flags a real code path to test.
    - `sessionToken` in the Autocomplete request body is accepted with no error.
    - The sandboxed dev environment's egress proxy does TLS interception (`curl` needed `-k` to reach `googleapis.com`); this is a local dev-sandbox artifact only, not expected in the deployed backend's runtime.

- source_spec: `artifacts/implementation-artifacts/spec-1-1-backend-address-autosuggest-endpoint.md`
  summary: RESOLVED (2026-09-08) — Backend-side minimum query length on `GET /places/autosuggest`: `AutosuggestQueryDto.q` now carries `@MinLength(3)` (exported as `MIN_AUTOSUGGEST_QUERY_LENGTH`), mirroring the FE 3-char debounce gate; sub-3-char queries get 422 before any provider call.
  evidence: Surfaced during step-04 review (Blind Hunter layer). Today only the frontend enforces the 3-char minimum before firing a call; a direct API caller (buggy client, script, or future integration) could bypass that and fire single/two-character queries straight at the backend. Once the real `GooglePlacesProvider` is wired in, this becomes a real billing exposure, not just a wasted mock call. Not blocking for Story 1.1 (mock-only, no real Google cost yet) — worth adding when the deferred `GooglePlacesProvider` item is picked up.

- source_spec: `artifacts/implementation-artifacts/spec-1-1-backend-address-autosuggest-endpoint.md`
  summary: RESOLVED (2026-09-08) — `Retry-After` header on places 429s: the 429 body now carries `retryAfterSeconds` (the window), which `GlobalExceptionFilter` lifts into a `Retry-After` response header (never sent as a body field). Applied to both autosuggest and resolve limiters.
  evidence: Surfaced during step-04 review (Blind Hunter layer). Without it, a typeahead client has no signal for how long to back off before retrying, and will likely just retry immediately, defeating the point of the limiter. Not required by Story 1.1's approved AC/I-O matrix (which only specifies the 429 status + error code), so not blocking — a client-experience polish for a later pass.

- source_spec: `artifacts/implementation-artifacts/spec-1-1-backend-address-autosuggest-endpoint.md`
  summary: RESOLVED (2026-09-08) — Rate-limit budgets moved to config/env: 4 optional Joi-validated vars (`PLACES_{AUTOSUGGEST,RESOLVE}_RATE_LIMIT_{MAX,WINDOW_SECONDS}`, declared in app.module.ts, documented in .env.example), read via ConfigService in `PlacesService.rateLimitBudget()` with fallback to the exported default constants (60s; 30 autosuggest / 10 resolve).
  evidence: Surfaced during step-04 review (Blind Hunter layer). Already flagged transparently as a judgment call in the spec's own Spec Change Log at implementation time ("easy to retune later") — this entry just tracks the follow-up so it isn't forgotten. Low priority; not a defect, a tunability nice-to-have.

- source_spec: `artifacts/implementation-artifacts/spec-1-2-backend-address-resolve-endpoint.md`
  summary: RESOLVED (2026-09-08) — Format/length validation on the `placeId` path parameter of `GET /places/resolve/:placeId`: new `PlaceIdParamsDto` (regex `^[A-Za-z0-9_-]{10,255}$`, validated by the global ValidationPipe) rejects malformed IDs with 422 before any provider call. Pattern verified compatible with real Google IDs, all mock fixtures, and the `__simulate_resolve_error__` sentinel; well-formed-but-unknown IDs still take the 502 path.
  evidence: Surfaced during step-04 review (Blind Hunter + Edge Case Hunter layers). Today `MockPlacesProvider`'s prototype-safe fixture lookup (fixed in this story's patch pass) already maps any bad `placeId` to the documented 502 path, so there's no defect with the mock — but once the deferred `GooglePlacesProvider` lands, an unbounded/malformed `placeId` reaching Google's API becomes a real billing/network-cost exposure, mirroring the already-deferred min-query-length item for autosuggest.

- source_spec: `artifacts/implementation-artifacts/spec-1-2-backend-address-resolve-endpoint.md`
  summary: RESOLVED (2026-09-08) — `PlacesService`'s rate-limit-store-failure log line is now per-endpoint: `enforceRateLimit` interpolates its `label` param into the message (`Places rate-limit store failed to increment (autosuggest|resolve):`), so autosuggest vs resolve store failures are distinguishable in logs. Provider-failure branches already had distinct messages.

- source_spec: `artifacts/implementation-artifacts/spec-1-2-backend-address-resolve-endpoint.md`
  summary: RESOLVED (2026-09-09) — `Retry-After` on places 429s now reports the time REMAINING in the window, not its full length: `PlacesRateLimitStore.increment()` returns `{ count, windowRemainingSeconds }` (ceil of remaining ms, minimum 1; a fresh window reports the full ttl), `PlacesService` puts `windowRemainingSeconds` in the 429 body's `retryAfterSeconds`, and the existing GlobalExceptionFilter lift into the `Retry-After` header is unchanged. Pinned by unit tests (mid-window trip asserts `retryAfterSeconds: 7`), store tests (ceil computation + ≥1 floor), and a ranged e2e assertion.
  evidence: The store-API change deferred here ("needs increment() to also return the key's TTL") is exactly what shipped — implemented as a result object rather than a second method/exposed TTL.

- source_spec: `artifacts/implementation-artifacts/spec-1-2-backend-address-resolve-endpoint.md`
  summary: RESOLVED (2026-09-08) — `PlacesService.resolve()`'s runtime guard now also rejects geographically-invalid coordinates (latitude outside `[-90,90]`, longitude outside `[-180,180]`) to the same 502 `PLACES_UPSTREAM_ERROR` as the NaN/Infinity check, with unit tests for the out-of-range and boundary-value (±90/±180 accepted) cases.
  evidence: Surfaced during the 2026-09-08 places-hardening review (Blind Hunter layer, deferred). No known provider path produces out-of-range-but-finite values; the range check is defense-in-depth beyond the requested NaN guard.
  evidence: Surfaced during step-04 review (Blind Hunter layer). Both endpoints already map to the correct `502 PLACES_UPSTREAM_ERROR` response, so this is a production log-triage clarity improvement, not a functional defect — low priority polish.

- source_spec: `artifacts/implementation-artifacts/spec-1-2-backend-address-resolve-endpoint.md`
  summary: RESOLVED (2026-09-08) — Runtime guard added in `PlacesService.resolve()`: non-finite (`NaN`/`Infinity`) `latitude`/`longitude` from any provider now maps to the documented 502 `PLACES_UPSTREAM_ERROR` (with a specific log line) instead of silently violating the "always real numbers" contract.
  evidence: Surfaced during step-04 review (Blind Hunter layer). Currently an unenforced doc-comment-only invariant on the `ResolvedPlace` interface; not exploitable via `MockPlacesProvider` (its fixtures are fixed, valid numbers), but becomes a real risk once the deferred `GooglePlacesProvider` parses external JSON and could return `NaN`/`undefined` for a malformed upstream response.

- source_spec: `artifacts/implementation-artifacts/spec-1-3-backend-persist-structured-address-on-customer-creation.md`
  summary: RESOLVED (2026-09-08) — `findOrCreateByPhone` now accepts and persists the 5 structured-address fields (`formattedAddress`, `pincode`, `latitude`, `longitude`, `placeId`): `NewCustomerDto` mirrors `CreateCustomerDto`'s validators, `FindOrCreateCustomerInput` and the insert in `customers.service.ts` were extended, unit + e2e tests pin the chain through the whitelist ValidationPipe. Deploy order: additive backend change → `fenzit-be` merges/deploys first; the visible behavior waits for the fenzo-app FE story (address picker on the job-creation flow), which can land anytime after.
  evidence: Implemented directly from the deferred item (no spec). BMAD code review (2026-09-08, 3 layers) passed with patches applied (e2e happy-path through POST /jobs, legacy-shape test fix, this doc entry). Open follow-up surfaced by review: when the phone already exists, the dedup path still ignores supplied address data (pre-existing for address/city, widened by this change) — decide update-vs-ignore when the FE wiring story lands.

- source_spec: `artifacts/implementation-artifacts/spec-1-3-backend-persist-structured-address-on-customer-creation.md`
  summary: Consider server-side re-verification of client-submitted `placeId`/`latitude`/`longitude`/`formattedAddress` against the Places provider before persisting, instead of trusting the create-customer payload wholesale.
  evidence: Surfaced during step-04 review (Verification Gap layer). Today nothing stops a client from submitting a `placeId` that doesn't correspond to the given coordinates/address — `createCustomer` never calls `PlacesProvider.resolve()` again to cross-check. Not a blocker (the resolve endpoint already validated the data once, client-side, in the same user flow), but worth a security/data-integrity look once the real `GooglePlacesProvider` is live and re-validation has a real cost/benefit tradeoff to weigh.

- source_spec: `artifacts/implementation-artifacts/spec-1-3-backend-persist-structured-address-on-customer-creation.md`
  summary: RESOLVED (2026-09-08) — `GET /customers` list 200 response now documents its schema: new `CustomerListItemDto` (mirrors the service's `CustomerListItem`, including the 5 structured-address fields plus `jobCount`/`lastJobDate`), composed into the generic `PaginatedResponse` envelope via the allOf/`getSchemaPath` pattern (no swagger CLI plugin, so `type:` can't take a generic).
  evidence: Surfaced during step-04 review (Blind Hunter layer). Pre-existing gap on the list endpoint that this story's fields fall into — cosmetic/documentation only, not a functional defect.

- source_spec: `artifacts/implementation-artifacts/spec-google-places-live-provider.md`
  summary: RESOLVED (2026-09-08) — One real end-to-end hit of `GooglePlacesProvider` against live Google: **LIVE CHECK PASSED**. `autosuggest("MG Road Bengaluru")` returned 5 suggestions with the nested `placePrediction` mapping correct; `resolve()` on the first returned real coordinates (12.9730884, 77.616979), city `Bengaluru` from the `locality` component, and `pincode: null` — a route-level place has no `postalAddress`, exercising exactly the `?? null` path predicted on 2026-09-05. Essentials-tier field mask produced no billing/tier error.
  evidence: Run via a throwaway bun script (deleted after use) instantiating the provider directly from the user's terminal. New environment fact: the TLS interception (`SELF_SIGNED_CERT_IN_CHAIN`) is machine-wide, NOT sandbox-only — the user's own terminal hits the same corporate proxy; the one-off ran with `NODE_TLS_REJECT_UNAUTHORIZED=0`. No code change needed; deployed runtime unaffected.

- source_spec: `artifacts/implementation-artifacts/spec-google-places-live-provider.md`
  summary: RESOLVED (2026-09-08) — Both edge cases now pinned in `google-places.provider.spec.ts`: a malformed `suggestions[]` entry (null/absent `placePrediction`, missing `placeId` or `text`) is silently dropped while well-formed entries survive; and the FIRST `locality` component wins when Google returns several (documents the `.find()` behaviour).
  evidence: Surfaced during step-04 review (Edge Case Hunter layer). Neither is a known defect — the current behavior (drop malformed suggestions, take first `locality` match) is reasonable and matches the spec's intent — but there's no regression test pinning either choice today.

- source_spec: `artifacts/implementation-artifacts/spec-1-4-frontend-address-search-screen.md`
  summary: RESOLVED (2026-09-09) — the stale error banner now clears the moment the input changes, not ~300ms later: a `useEffect` keyed on `query` in `useAddressAutosuggest.ts` clears `autosuggestError` immediately (and blanks the error-path's leftover empty-list state, guarded so ordinary typing with visible results never blanks the list mid-debounce); the resolve-failed banner clears on input the same way. Regression-pinned: banner-drop test (positive phase assertion) and a mid-debounce list-persistence test in `useAddressAutosuggest.test.tsx`.
  evidence: The guarded-blanking nuance (blank only when an error was actually showing, else the banner-free state re-classifies as a bogus 'no-results') was surfaced and pinned by the 2026-09-09 batch review.

- source_spec: `artifacts/implementation-artifacts/spec-1-4-frontend-address-search-screen.md`
  summary: RESOLVED (2026-09-09) — shared `src/utils/isAbort.ts` (barrel-exported) replaced all 4 local copies (`useAddressAutosuggest.ts`, `JobDetailScreen.tsx`, `TechJobDetailScreen.tsx`, `CustomerDetailScreen.tsx`); unit tests pin the `status === 0 && code === 'CANCELLED'` conjunction including discriminating negatives.

- source_spec: `artifacts/implementation-artifacts/spec-1-4-frontend-address-search-screen.md`
  summary: RESOLVED (2026-09-09) — icon-only header back buttons sized to the ≥44px touch-target minimum via the theme's `touch.min` token (explicit `minWidth`/`minHeight`, icon centred, `hitSlop={8}` kept): `NewJobScreen.tsx` first, then the same pattern's remaining copies found by review — `AddCustomerScreen.tsx`, `JobDetailScreen.tsx`, `TechJobDetailScreen.tsx`, `CustomerDetailScreen.tsx` (each inspected; only genuinely sub-44px icon-only buttons touched). Note: the original item named `AddressPickerScreen`, a screen replaced by `AddressPickerSheet` in Story 1.5 — the gap actually lived in the sibling screens that copied the pattern.
  evidence: Surfaced during step-04 review (Blind Hunter layer). Copied verbatim from `NewJobScreen.tsx`'s existing back button — a pre-existing gap in that screen that this story's pattern-reuse propagates, not a defect newly introduced by this story's own logic.

- source_spec: `artifacts/implementation-artifacts/spec-1-5-frontend-return-selection-to-add-customer-bottomsheet.md`
  summary: RESOLVED (2026-09-09) — follow-up story filed: `artifacts/implementation-artifacts/spec-1-6-frontend-addresspickersheet-scrollable-list.md` (status `backlog`). Tracks `AddressPickerSheet`'s suggestion list rendering without a `ScrollView`/`FlatList` (plain `.map()` into a `View`, no in-sheet scrolling for a long result list), the original on-device `scrollable` finding, and the re-evaluation order once react-native-true-sheet moves upstream. The underlying scroll fix itself remains open under that story.
  evidence: Surfaced during step-04 review (Blind Hunter layer). A deliberate, accepted trade-off made live during this session after `react-native-true-sheet`'s `scrollable` binding was found to leave real, successfully-fetched results invisible on-device (see the file's own doc comment and git history) — not a regression, but the "real fix pending an upstream resolution" has no tracked follow-up ticket today.

- source_spec: `artifacts/planning-artifacts/research/technical-client-side-image-compression-before-upl-2026-09-07/research.md`
  summary: RESOLVED (2026-09-08) — Gallery photos uploading uncompressed (up to 10 MB each). Fixed in fenzo-app commit `e7a3189` ("feat(technicianApp): downscale photo picks to 2048px q0.8 at the picker"): `photoPicker.ts` now exports `MAX_DIMENSION = 2048` + `PHOTO_QUALITY = 0.8` and passes them to BOTH `launchCamera` and `launchImageLibrary`; the 10 MB `validateAsset` check stays as a backstop. No new library added (react-native-image-resizer stayed ruled out), per the research decision.
  evidence: Research follow-up tracked outside the story files (BMAD deep-recon 2026-09-07 picked zero-dependency picker built-ins over any new library). Tests in `photoPicker.test.ts`. Only optional leftover from the research's verification gate: the on-device smoke test (iPhone HEIC "High Efficiency" photo via gallery multi-select + Android orientation check) — low risk since BE already accepts `image/heic`.

- source_spec: `artifacts/implementation-artifacts/spec-2-1-backend-expose-customer-coordinates-in-job-detail-response.md`
  summary: RESOLVED (2026-09-07) — No technician-role coverage for the new `latitude`/`longitude` fields in `getJobDetail`. Fixed directly (user-approved follow-up outside the story): both the unit technician test (`jobs.service.spec.ts` "allows a technician to view their own assigned job") and the e2e AC4 technician test (`jobs.e2e-spec.ts`) now assert the full `customer` object via `toEqual`, including the coordinates. Suites re-run green (69 unit / 96 e2e jobs).
  evidence: Surfaced during step-04 review (Blind Hunter layer). Pre-existing repo-wide pattern (the AC4 e2e test has always asserted just the id); not a defect in this story's change, a general test-depth gap.

- source_spec: `artifacts/implementation-artifacts/spec-2-1-backend-expose-customer-coordinates-in-job-detail-response.md`
  summary: WON'T DO (user decision, 2026-09-07) — Job-detail read hard-codes `latitude, longitude` in the customers select; any environment where the Story 1.3 migration hasn't applied gets a PostgREST schema error → 500 on the whole endpoint. User decided to take no action: the live database is in good shape (verified clean during review), and a migration/deploy-verification strategy will be considered later, once the product is complete.
  evidence: Surfaced during step-04 review (Verification Gap layer). Same coupling exists for Story 1.3's own read-back and every other select in the repo; live project verified clean via Supabase MCP during review. Migration-before-deploy is the repo workflow. If revisited post-launch, the lightest fix is a pre-deploy SQL check that verifies the required columns exist.

## Deferred from: code review (2026-09-08) — findOrCreateByPhone structured-address fields

- Dedup path drops supplied structured-address data when the phone already exists (`customers.service.ts` found-customer branch) — pre-existing for `address`/`city`, widened by the 5 new fields; decide update-vs-ignore when the fenzo-app FE wiring story lands.
- Whitespace-only strings pass validation and persist as `''` instead of null for `formattedAddress`/`placeId` (and pre-existing `address`/`city`) — fix at a shared transform, not per-DTO.
- RESOLVED (2026-09-08) — Validator-rejection tests for the new `NewCustomerDto` fields on the jobs path: 5 parametrized e2e cases in `jobs.e2e-spec.ts` (5-digit pincode, latitude > 90, longitude < -180, whitespace-only name, 2-digit phoneNumber) all assert 422 `VALIDATION_ERROR`, guarding against DTO copy-paste divergence.
- RESOLVED (2026-09-09) — File-local `trim` helper copies extracted to the shared `src/common/utils/trim.transformer.ts`. The original 3 copies (create-customer.dto, new-customer.dto, create-job.dto) plus 3 more identical copies found during the follow-up check (users/dto/update-profile.dto, users/dto/get-profile-query.dto, jobs/dto/list-jobs-query.dto) all import the shared helper now; full unit suite green after the swap.
- RESOLVED (2026-09-09) — Runtime range/NaN guard on customer-creation coordinates at the service interface: shared `hasInvalidCoordinates` (`src/common/utils/validate-coordinates.ts`) behind `CustomersService.assertValidCoordinates`, called by BOTH `findOrCreateByPhone` and `createCustomer` (review found the manual-create path equally exposed). Rationale note (corrected 2026-09-09): the DTO layer DOES reject NaN/out-of-range values (class-validator 0.15 `@IsNumber()` fails on NaN) — the guard is defense-in-depth for direct service callers that bypass the ValidationPipe, mirroring the `PlacesService.resolve` guard. Unit tests: 6 bad-coordinate cases per path + all four boundary corners accepted.
- RESOLVED (2026-09-09) — Four-way duplication of the structured-address field list collapsed: `StructuredAddressDto` base class (shared by `CreateCustomerDto` and `NewCustomerDto`, validators inherited), `StructuredAddressFields` interface (on `FindOrCreateCustomerInput`), and `structuredAddressColumns()` (single insert mapping). Residual nuance — the DTO class and service interface remain two parallel shapes — is tracked under the 2026-09-09 review defers below.

## Deferred from: code review (2026-09-09) — second easy-win batch (no spec)

Status after the same-day follow-up checks (2026-09-09): 4 of the original 8 resolved, 4 remain open.

RESOLVED (2026-09-09, follow-up checks):

- RESOLVED — Inherited-validator pinning: the jobs path was already pinned by e2e (the 2026-09-08 parametrized 422 cases — latitude > 90, longitude < -180, 5-digit pincode — are all inherited `StructuredAddressDto` validators firing through `NewCustomerDto`), and a new `structured-address.dto.spec.ts` now pins inheritance itself (MaxLength, pincode regex, range checks on a subclass). Fact-check finding: class-validator 0.15 REJECTS NaN via `@IsNumber()` — the earlier "NaN passes the DTO layer" claim (from the review and repeated in the coordinate-guard justification) was wrong; affected code comments were corrected. The service guard stands as defense-in-depth for direct (no-ValidationPipe) callers, not as a NaN hole fix.
- RESOLVED — OTP Retry-After parity: `InMemoryOtpSessionStore.increment()` now returns `{ count, windowRemainingSeconds }` (mirroring the places store's contract, including the ceil/≥1 floor), and the `requestOtp` 429 body carries `retryAfterSeconds`, which `GlobalExceptionFilter` lifts into the `Retry-After` header. `RATE_LIMIT_EXCEEDED` was deliberately kept distinct from the places `RATE_LIMITED` (both pre-date this work; changing it would break FE error matching). Pinned in `auth.service.spec.ts`.
- RESOLVED — DTO-layer cross-module import: `StructuredAddressDto` moved from `customers/dto/` to `common/dto/` (with its spec); `CreateCustomerDto` and `NewCustomerDto` now both import from `common` — the jobs→customers DTO dependency is gone, matching the service layer's stated boundary rationale.
- RESOLVED — 400-vs-422 status split: documented as intentional. Service-layer `BadRequestException` + `VALIDATION_ERROR` is an established repo convention ("Company setup required", "Unknown country code"); the DTO layer's 422 at the HTTP edge is the whitelist ValidationPipe's shape. The layers answer different questions (edge validation vs service-interface backstop), so no harmonization.

Still open (structural / flake-risk — not actionable now):

- `StructuredAddressFields` (interface in `customers.service.ts`) and `StructuredAddressDto` (class in `common/dto/`) remain two parallel shapes a new structured-address field must be added to by hand — only the insert-column mapping is single-source today. Collapsing via `type StructuredAddressFields = StructuredAddressDto` is possible but couples the service interface to the swagger-decorated class — taste call.
- Identity fields (`name`/`countryCode`/`phoneNumber`) and their validators are still copy-pasted between `CreateCustomerDto` and `NewCustomerDto`. TS classes are single-inheritance and both already extend `StructuredAddressDto` — an identity base would have to sit ABOVE the address base, putting identity fields on the address DTO. Needs composition-based validators or a decorators-per-mixin approach.
- e2e Retry-After assertion is a `[1, WINDOW]` range, so it passes on the pre-fix full-window behaviour too; exact behaviour is pinned only at the unit layer (`retryAfterSeconds: 7`). Tightening to a fresh-window band risks CI flake.
- `PlacesRateLimitStore.increment` (and now `InMemoryOtpSessionStore.increment`) are get-then-set (non-atomic): two concurrent increments can both read undefined and undercount — pre-existing single-process design; serialize per-key or move to atomic INCR when the Phase 2 Redis store lands.

## Deferred from: code review of Epic 3 story specs (2026-09-09)

- ~~Uncommitted-but-applied migration `workspace/core/backend/fenzit-be/supabase/migrations/20260909000001_enable_rls_users_country_codes.sql` (users + country_codes RLS) has no owner commit~~ **Resolved 2026-09-09** — committed in fenzit-be as `9af01bb` (own commit, not bundled into Story 3.1).

## Deferred from: code review of spec-3-3-frontend-owner-live-job-status-updates (2026-09-09)

- No recovery path for a dead socket — `CHANNEL_ERROR`/`TIMED_OUT` are log-only and `CLOSED` is unhandled in the subscribe callback (`useOwnerNotifications.ts:154-158`); supabase-js auto-reconnect covers most transient drops, auth-rejection loops would not recover until a background/foreground cycle. Revisit when Story 3.4 adds push.
- No event-type filtering — every INSERT broadcast on the owner topic renders a job-status banner (`useOwnerNotifications.ts:106`); fine while the trigger fans only job-status rows, but Story 3.4's notification list will need type/operation filtering.
- `handleJobStatusEvent` is a closure inside the hook with a `(topic, message)` signature, not the exported pure `handleJobStatusEvent(payload)` the Design Note prescribed as the Phase 2 seam — reshape it when the FCM data-message handler lands in Story 3.4.

## Deferred from: code review of spec-3-4-frontend-notifications-bell-list-deeplink (2026-09-09)

- Notifications list rows never re-render their relative timestamps while the
  screen sits open — a row showing "Just now" stays that way until the data
  changes (focus/pull-to-refresh fixes it). Polish: needs an interval tick;
  accepted as cosmetic for now. [fenzo-app src/features/notifications/components/NotificationRow.tsx]

- source_spec: `artifacts/implementation-artifacts/spec-4-1-global-skills-catalog-with-read-only-api.md`
  summary: Repo-wide — real-DB integration tests (`test/integration/*.spec.ts`) are skipped in every normal verification run (`jest.env.setup.ts` stubs `SUPABASE_URL`, and the unit jest config never collects `test/integration`), so schema/RLS drift is caught only when someone sets real credentials or via manual Supabase MCP spot-checks; no CI exists to run them. Surfaced by Story 4.1's verification-gap review layer; the pattern pre-dates this story (it is the AR-20 harness pattern).
  evidence: `test/jest.env.setup.ts:3` sets `SUPABASE_URL='https://test.supabase.co'` for the whole e2e config, `IS_REAL_DB` gates every `maybeIt`, `package.json` unit config has `rootDir: "src"`, and the pre-push hook runs only typecheck. Story 4.1 mitigated its own drift risk by asserting the exact six seeded rows in order inside the `maybeIt` block (they fail the moment real creds are provided), but a standing way to run them regularly (a bun script, a pre-deploy hook, or CI) is still missing repo-wide.

## Deferred from: code review of spec-4-1-global-skills-catalog-with-read-only-api (2026-09-10)

- E2E mocks are never reset between tests — `mockCreate`/`mockCreateAdmin` are created once in `beforeAll`, `jest-e2e.json` has no `clearMocks`, and `mockJwtClient` only replaces return values, so mock state and call history leak across the GET and POST/DELETE blocks in `test/skills.e2e-spec.ts`. Harmless today by coincidence (POST/DELETE use `createAdmin`), fragile for Story 4.2's edits. Pre-existing harness pattern (beforeAll mocks pre-date this story's diff).
- Mint-contract duplication — `SkillsService.listGlobalSkills` re-implements `AuthService.mintRealtimeToken`'s claim shape and the jsonwebtoken gotcha (payload `exp`, no `expiresIn` option) from scratch, and `POSTGREST_TOKEN_TTL_SECONDS` is exported but unconsumed. Both sites currently document that they mirror each other, so drift risk is noted, not hidden; a shared mint helper (and dropping/using the export) is a refactor candidate for a later story.

## Deferred from: code review of spec-4-2-technician-skills-cut-over-to-the-global-catalog (2026-09-11)

- source_spec: `artifacts/implementation-artifacts/spec-4-2-technician-skills-cut-over-to-the-global-catalog.md`
  summary: The retargeted FK `user_skills.skill_id → skills(id) ON DELETE RESTRICT` has no test asserting its guard behaviour — a DELETE of a skill row that technicians still reference must fail (23503), not silently strip assignments (the whole rationale for RESTRICT over CASCADE in migration 35). The RLS suite covers reads/writes of user_skills but never attempts a skill DELETE.
  evidence: `supabase/migrations/20260911000001_tenant_skills_cutover.sql:16-19` (RESTRICT), `test/integration/rls-isolation.integration.spec.ts` (no DELETE probe on skills); surfaced by the Story 4.2 blind-hunter review layer, judged low severity — the constraint is declarative and the migration applied cleanly.

## Deferred from: code review of spec-4-3-workflow-templates-and-skill-tagged-jobs (2026-09-11)

- source_spec: `artifacts/implementation-artifacts/spec-4-3-workflow-templates-and-skill-tagged-jobs.md`
  summary: `workflow_templates.steps` JSONB is validated only as an array (`jsonb_typeof(steps) = 'array'`) — per-step shape (required keys, non-null labels, valid boolean/enum values, first/last step sanity) and the enumerated value domains for `advances_on`/`sets_status` are unchecked. Story 4.4's engine becomes the first consumer of these fields; when it lands, add a stricter CHECK (or a seed-time validation in the migration) so a malformed template row fails loudly instead of at advance time.
  evidence: `supabase/migrations/20260911000002_workflow_templates_skill_tagged_jobs.sql:35` (array-only CHECK), Design Notes step shape in the spec (keys/labels/`advances_on: "photo_confirm"` are conventions, not constraints); surfaced by the Story 4.3 blind-hunter review layer — Story 4.4 owns the step semantics, so the domain validation belongs with that story.
- source_spec: `artifacts/implementation-artifacts/spec-4-3-workflow-templates-and-skill-tagged-jobs.md`
  summary: `jobs.workflow_template_version` is an INT copied from the template row, but no composite FK ties `(workflow_template_id, workflow_template_version)` to `workflow_templates(id, skill_id, version)` — a hypothetical buggy writer could stamp a version number that doesn't exist on the referenced template. Only the RPC writes the stamp today (resolved inside the RPC via the latest-version lookup), so there is no actual writer that can desync; revisit composite-FK hardening if any future code path writes the stamp directly.
  evidence: `supabase/migrations/20260911000002_workflow_templates_skill_tagged_jobs.sql:91-93` (plain INT column, single-column FK on id only); surfaced by the Story 4.3 edge-case-hunter review layer, judged not actionable now — the immutable-stamp invariant is enforced by the RPC being the only writer.

## Deferred from: code review (2026-09-11) — code review of spec-4-4-generic-workflow-engine-and-attachment-auto-advance.md

- Only PT409 is swallowed in `confirm_attachment`'s delegated auto-advance; any other error raised inside `advance_workflow_step` rolls back the whole transaction including the attachment insert, contradicting the "attachment always commits" header claim. Practically unreachable today: the migration-36 array CHECK + `workflow_steps_valid` close the malformed-steps raise path, `activity_logs.actor_id` is nullable (migration 8), and the notification insert is filtered out rather than attempted with a NULL actor. Widening the catch to `WHEN OTHERS` would swallow genuine bugs and deviates from the frozen design notes.
- `confirm_attachment`'s SQL auto-advance has no permanent automated test — all specs that touch the endpoint mock the RPC. Verified live this session via three rolled-back MCP scenarios (advance fires / no-op / terminal PT409 swallow); a lasting integration test needs the same real-DB infra the always-skipped RLS isolation suite waits on.
- TS parser / SQL CHECK divergence: the validator compares `key`/`label` via `->>` (text coercion), so a JSON number passes the CHECK while `parseTemplateSteps` requires `typeof === 'string'` and 500s the advance. Fails safe and unreachable post-CHECK; tightening the validator requires a new migration (Ask First per spec).
- `workflow_steps_valid` permits degenerate template authoring: mid-chain `sets_status: 'completed'` terminal-locks the rest of the chain, multiple `advances_on: 'photo_confirm'` steps resolve to the first, and a chain can strand a job in `scheduled`. Authoring-contract gap for future templates; the 6 v1 seeds are sane.
- Create-path flag payload (`requireCompletion*`) is silently stripped by the whitelist (201) rather than 422-rejected — matches the DTO-whitelist mechanism the matrix names and is the safer behaviour for the backend-first deploy; the matrix's blanket 422 wording holds on the PATCH path (flag-only PATCH → empty-PATCH 422).
- TS parser parity unit tests (65-char key, whitespace label, non-object array entries, JSON nulls) not added — belt-and-braces for a post-CHECK-unreachable path.
- `V1_TEMPLATE_STEPS` test fixture duplicated across 5 spec files (unit, e2e ×3, integration) — no shared fixture root spans those test roots; a seed-shape drift needs 5 coordinated edits.
- `project-overview.md` still says "all four planned epics delivered" while the sprint now tracks Epic 5 — pre-existing text adjacent to this change's one-line update.
- Owner notification is skipped when a first photo is confirmed on the Worker path (D1, accepted by Ashish): `webhooks.service.ts` calls `confirm_attachment` with `p_actor_id: null`, so the delegated `advance_workflow_step` still advances the workflow and writes the activity log (actor is nullable), but its notification guard `t.owner_id <> p_actor_id` filters out every row when the actor is NULL — no notification row is written. The primary technician-app path notifies as specified; the advance and the attachment both commit correctly on the Worker path. Fixing it would need either skipping the auto-advance for NULL actors (job state lags) or a synthetic system user as actor.

---

# Migrated deferred work (2026-09-11) — single-sprint consolidation

Everything below was migrated verbatim from the child repos' repo-local
`deferred-work.md` files on 2026-09-11, when the meta sprint became the only
active sprint. From now on this file is the ONLY deferred-work log. The child
repo files now carry a RETIRED pointer and are no longer updated. Story IDs
below refer to the child repos' own local story numbering (fenzo-app epics 1–5,
fenzit-be epics 1–4), NOT to this sprint's epic numbering.

## From: fenzo-app repo-local deferred-work.md

## Deferred from: code review of 1-1-wire-jobs-list-to-get-jobs (2026-09-03)

- ~~**App.test.tsx fails to boot**~~ — **Fixed 2026-09-03.** Three stacked fixes, each unblocking the next: (1) worklets mock + css/native/proxy `setCSSEventHandler` noop in `jest.setup.js` (reanimated 4.6's own mock imports the real source, whose native initializer crashes in jest); (2) `__mocks__/react-native-bootsplash.ts` (TurboModule can't exist in jest); (3) `__mocks__/react-native-mmkv.ts` (Map-backed) + `@react-native-community/datetimepicker` added to the `transformIgnorePatterns` ESM allowlist. Baseline is now green: 5/5 suites, 43/43 tests.
- ~~**JobsScreen has no component test**~~ — **Fixed 2026-09-03** (`__tests__/JobsScreen.test.tsx`, 7 tests). The boot-mock work above made the scaffolding trivial: the real screen mounts with the real `useJobs` store (`jobService` mocked at the module boundary), profile/customers stubbed to static data, and `useFocusEffect` reduced to "run once mounted". Covers: loading spinner, name resolution, failed-no-data (banner + Retry refetch), failed-refresh-with-data (dismissible banner, rows kept), per-filter empty-state copy, `onEndReached` pagination, and "New job" navigation.
- **401 forced-logout clears no stores** — `setOnUnauthorized` is exported from `src/services/api/apiClient.ts` but never registered anywhere in the app, so an expired session forces nothing. Global session-expiry handling is Story 5.3's scope; when wiring it, clear the jobs store (tenant-scoped data must not survive auth expiry) alongside profile/customers/technicians.
- **Technician-side screens render placeholder-heavy cards** — TodayScreen/HistoryScreen pass no `customerName`/`technicianName`, so cards fall back to service-type labels and a literal 'Technician' avatar. Story 3.1 owns the technician card variant; the arrays are empty today.

## Deferred from: code review of 1-2-owner-job-detail-screen (2026-09-03)

- **Activity timeline event class is colour-only** — the step/completed/cancelled/neutral distinction on timeline dots is conveyed only by dot colour; no text or accessibility label carries it, which fails colour-blind and screen-reader users. Fix with an `accessibilityLabel` on each timeline row (e.g. include the event class wording) when accessibility polish lands.
- **Detail dates render in the device timezone** — `dateLine`/`timestampLabel` format UTC `scheduledStart`/`createdAt` via `toLocaleDateString('en-IN', …)` with no timezone pin, so the displayed day can shift on non-IST devices (early-morning IST slots land on the previous day in UTC-land). Decide the canonical display timezone (probably IST) before launch and pin it centrally, not per-call.
- **Stale technician TODOs now point at an existing screen** — `TodayScreen.tsx:31-33` and `HistoryScreen.tsx:22-24` still say "navigate to a job detail screen once it exists"; that screen now exists (`JobDetail` route). Harmless today (lists are stub-empty), and Story 3.2 owns the technician-side adoption — but the comment should be cleared when that lands so it doesn't mislead.

## Deferred from: code review of 1-1-wire-jobs-list-to-get-jobs, params-serializer follow-up (2026-09-03)

- ~~**Backend query-parser contract has no pinned test**~~ — **Fixed 2026-09-03** (`fenzit-be/src/jobs/dto/list-jobs-query.dto.spec.ts`, 10 tests). Fastify's `inject()` pins the parser dialect (repeat style → string/array, bracket style survives as a literal `status[]` key), plus end-to-end DTO tests through a pipe config mirroring `main.ts` — including the trap case: `?status[]=bogus` validates as an empty query (200), while `?status=bogus` is a 422. fenzit-be suite: 18 suites, 262 tests green.

## Deferred from: code review of 1-3-edit-reassign-cancel-job (2026-09-04)
- ~~Zero-length schedule window (end == start) parity with server unverified~~ — **Resolved 2026-09-04.** Backend rule confirmed in fenzit-be source: createJob (`jobs.service.ts` ~L228) and the update RPC (`20260621000004_rpc_update_job_with_log.sql`, PT422 on the *effective* window) both reject with strict `<`, so a zero-length window is allowed server-side — exactly matching `scheduleWindowError`. Parity pinned by a new model test (both directions).
- ~~ApiError.message typed string but can arrive as an array~~ — **Resolved 2026-09-04 (pulled forward from Story 5.4).** Normalized at the source: `toApiError` now flattens the ValidationPipe's array form (join with '. ') before it reaches any caller, so `ApiError.message` stays a plain `string` and all consumers stay type-safe. Pinned by `__tests__/api-error.test.ts` (3 tests). The model-level `flattenApiMessage` stays as a defensive belt for errors that bypass `toApiError`.
- ~~No e2e/testID/accessibility hooks on EditJobSheet controls~~ — **Resolved 2026-09-04.** Added `testID` hooks: `edit-job-save`, `edit-job-priority-{normal|urgent}`, `edit-job-form-error`, `technician-row-<id>` (rows variant) and `technician-tile-<id>` (tiles variant); `Button` now forwards a `testID` to its Pressable. Sheet test pins the hooks so they can't silently regress.

## Deferred from: code review of 1-4-home-stats-refresh (2026-09-04)

- **`useJobs.ts` keeps its own `15_000` throttle literal** — `FOCUS_REFRESH_TTL_MS` now exists in `src/constants` for exactly this, but `useJobs.ts` (story 1-2's file) still hard-codes the literal, so the "single place" claim in the constant's doc comment isn't true yet. Migrate it to the constant when Stories 2.2/3.1 adopt the TTL.
- ~~**`fetchProfile` catch doesn't handle non-ApiError rejections**~~ — **Fixed 2026-09-04.** The catch now falls back to 'Something went wrong' when the rejection carries no usable message (`||`, not `??` — an empty/undefined message must not render as no-banner), pinned by a test covering both a TypeError passthrough and an undefined rejection. Sibling stores `useJobs.ts`/`useCustomers.ts` carry the same pattern — fix them the same way if/when touched. — if `getMe` rejects with a TypeError/abort/syntax error, `(error as ApiError).message` is undefined and falsy, so a failed refresh renders no error banner while `profile` is retained — looks like success. Fix: fall back to a generic message in the catch. Pre-existing behaviour, surfaced incidentally by this review.
- **Repo has no ESLint config** — `bun run lint` fails with "couldn't find a configuration file" for every story, so lint is never a real gate. Set up an ESLint (or Biome) config once, repo-wide.

- **`totalJobs` sum duplicated between HomeScreen and HomeHeader** — `src/screens/HomeScreen.tsx` (~L114) and `src/components/HomeHeader.tsx` (~L33) each independently sum the same five `jobCounts` buckets; a bucket added later in only one copy would drift the header total from the tiles. Pass the precomputed total into `HomeHeader` instead.

## Deferred from: code review of 1-5-jobs-timeline-scopes (2026-09-04)

- **`upsertJob` row can be overwritten by an in-flight page-1 response** —
  `src/features/jobs/useJobs.ts` (~L230-236): a create/cancel triggers `upsertJob` (prepend for
  today-scope rows) while a page-1 refetch is still in flight; when the stale response lands it
  replaces the list and drops the upserted row. Pre-existing pattern, not introduced by this
  story. Mitigation today: the throttled focus refetch picks the row back up on next focus.
  Fix direction: version/generation-tag in-flight fetches so stale responses can't clobber.
- **`upsertJob` IST-midnight boundary edge** — `src/features/jobs/useJobs.ts` (~L231): a job
  confirmed right at the IST day boundary is guard-rejected (correctly, per the day guard) and
  vanishes from Today until the next focus refetch triggers a reload. Same pre-existing
  pattern family as the race above; fix both together if ever worth it.
- **`list()` sends `date` alongside a non-today scope unguarded** —
  `src/services/resources/jobs.ts` (~L275-284): the client-side type permits `date` with
  `scope=upcoming|overdue|history`, which the server 422s. The store never sends `date`, so
  it's unreachable today; note it as a contract shape to tighten (client-side type narrowing)
  if a caller ever combines the two.

## Deferred from: code review of 2-1-customer-detail-with-job-history (2026-09-04)

- **`dateLine` is now copy-pasted in three screens** — `JobDetailScreen` started it ("12 Aug 2026" via
  `toLocaleDateString('en-IN', …)`), and Story 2-1's `CustomerDetailScreen` + `HistoryRow` followed the
  precedent. Unify into one shared formatter (e.g. `src/utils` or `features/jobs/format.ts`) and pin the
  display timezone in the same move — same family as the 1-2 deferred "detail dates render in the device
  timezone" item.
- **Test coverage beyond Task 5's scope** — the call action (`openTel`), the back button and its
  `canGoBack() === false` → MainTabs fallback, 403-as-not-found, and the load-more failure branch are
  untested in `__tests__/customer-detail-screen.test.tsx`. Add when the screen is next touched.
- **History rows carry no accessibility role/label** — a tap target announcing only its text children;
  include jobNumber + status in an `accessibilityLabel` when accessibility polish lands (same family as
  the 1-2 timeline-label item).
- **Relative imports repo-wide** — CLAUDE.md mandates the `@components`/`@theme` alias imports, but every
  feature file (pre-existing) uses relative paths; Story 2-1 followed precedent. Repo-wide alias migration
  is a standalone cleanup, not a per-story fix.

## Deferred from: code review of 3-2-technician-job-detail (2026-09-04)

- **No accessibilityLiveRegion / image accessibility roles on new surfaces** — the photos grid and
  signature tile render images without `accessibilityRole="image"` / meaningful labels, and state
  transitions (loading → error → loaded) have no live region. Same gap family as the 1-2 deferred
  "timeline event class is colour-only" item — fix accessibility polish repo-wide in one pass.
- **No testIDs on new interactive surfaces** — stepper rows (inert this story, pressable in 3.3),
  History disclosure header, maps row, and error-view Retry have no `testID` hooks. Add them when
  Story 3.3 wires interactivity and the rows need to be driven in tests (same pattern as the 1-3
  EditJobSheet hooks).

## Deferred from: code review of 3-4-photo-capture-upload-r2 (2026-09-05)

- **`limitReached` is a one-way latch** — set on a 409 from presign/confirm, never reset even if a
  later refetch shows fewer than 5 photos; harmless until a photo-delete feature exists, then the
  flag needs a reset path (derive from `photos.length` or clear on refetch).
- **Per-file confirm fires its own full detail refetch** — 4 parallel picks → up to 4 chained silent
  `load(false)` calls; the screen's inflight chaining softens the churn. Batch/debounce if a device
  run shows it.
- **Just-confirmed photo vanishes from the grid until the refetch lands** — the done tile is dropped
  before the refetched detail includes it (brief flicker; the limit briefly under-counts in the same
  window; server 409 is the backstop). Revisit if visible on device.
- **Presign 422 (disallowed mime) is offered a Retry that deterministically fails** — the pipeline
  distinguishes 409/410 but has no retryable-vs-permanent notion.
- **Photo tiles carry no accessibility labels** — confirmed/in-flight/failed tiles announce nothing
  meaningful; same repo-wide a11y-polish family as the 1-2 and 3-2 deferred items.

## Deferred from: second code-review pass over 3-4-photo-capture-upload-r2 (2026-09-05, BE cross-check)

- **5-photo cap can be exceeded by parallel uploads (fenzit-be)** — the limit is counted at presign
  (`attachments.service.ts` ~L118-145, confirmed photos only) and again at confirm (RPC
  `20260621000014`, `SELECT COUNT(*) >= 5` then INSERT), but two overlapping confirms can both read
  4 under READ COMMITTED and both insert — the migration's own comment concedes this. The FE's
  parallel uploads reach the path directly (pick 3 files at 4/5 → 6-7 rows, no 409 ever fires).
  Real fix: a UNIQUE/exclusion constraint in a BE migration; FE-side confirm serialization would
  only narrow, not close, the window.
- **Confirm endpoint lacks the idempotency interceptor (fenzit-be)** — presign and workflow-advance
  have `@UseInterceptors(IdempotencyInterceptor)`; confirm does not, so its `X-Idempotency-Key`
  header is silently ignored. Harmless today (FE mints fresh keys; re-executed confirm is safe —
  the RPC returns the existing row). Fix is one line on the controller, or leave the FE comment
  (now corrected 2026-09-05) documenting the status quo.
- **410/failed confirm after a successful PUT orphans the R2 object (fenzit-be)** — the single
  restart mints a fresh presign (new UUID key), so the first PUT's object is never referenced again.
  The daily cron deletes only the `attachment_uploads` staging row; neither repo deletes storage
  objects and the bucket has no lifecycle rule. Same leak on any confirm failure/network death
  post-PUT. Fix direction: an R2 bucket lifecycle rule, or delete-on-abandon in the BE.
- **Confirm never verifies the R2 object or its size (fenzit-be)** — the backend trusts the
  client-reported `sizeBytes` (bounded ≤ 50 MB) with no HEAD of the object and no content-length in
  the signed URL; confirm can create an attachment row for a missing object. Hardening gap — the FE
  throws on any non-ok PUT so the happy path never hits it.
- **Client-side expiry pre-check trusts the device clock** — `deps.now()` vs the server-issued
  `expiresAt`: a device ≥15 min fast fails every upload with "presign expired" before any request.
  Kept as a deliberate fail-safe (avoids PUTting into a dead URL); revisit only if a device ever
  shows it.

## Deferred from: code review of 1-6-job-requirement-toggles (2026-09-05)

- **Deploy-order hazard: `ApiJob.requireCompletionSignature` is required on the client** — if fenzo-app deploys
  before fenzit-be 3-8, every job row carries `undefined` for the field (seeds `undefined` into drafts, diffs
  truthy against `false` → phantom "changed" flags on first save). Cross-repo ordering rule (BE first) covers
  it; keep BE-first explicit in the 1-6 hand-off.
- **Signature toggle is inert until Story 3-5 ships** — owner can set `requireCompletionSignature`, but the
  technician app doesn't consume it yet. Expected sequencing (3-5 is ready-for-dev, revised to depend on the
  field), not a defect.
- **Fixture duplication across 11 test files** — every new required `ApiJob` field touches all fixtures; a
  shared `makeJob()` factory would stop the churn. Pre-existing pattern family; standalone cleanup.
- **Relative imports in touched files** — new imports followed the file's existing relative style rather than
  the CLAUDE.md `@/` aliases; repo-wide alias migration already deferred from the 2-1 review.
- **Sheet controls not disabled while submitting** — the new Switches stay enabled during an in-flight save like
  every other sheet control (pre-existing pattern); if it matters, disable the whole form in one pass.

## Deferred from: code review of 3-5-signature-capture (2026-09-05)

- **Owner-side signature display picks the oldest attachment** — `AttachmentGrid.tsx:86` uses
  `attachments.find(...)`; after a technician re-capture the owner keeps seeing the first
  (oldest) signature image. Parity fix is the same `filter().slice(-1)` the technician side
  got in 3.5. Shipped with 1-6, outside the 3.5 diff.
- **Owner timeline still counts the fixed 6-step chain** — owner job detail renders
  "Step N of 6" from `STEP_ORDER.length`, so a signature-off job shows a 6-step chain to the
  owner while the technician rail shows 5. Owner-side, untouched in the 3.5 diff.
- **sprint-status 1-6 done-line lacks a commit hash** — unlike every sibling done story's
  comment. Doc nit, committed in c7a9e67.
- **Relative imports in new files** — `SignatureScreen`, `signatureExport`, `base64` follow
  each file's existing relative style rather than the CLAUDE.md `@/` aliases; part of the
  repo-wide alias migration already deferred from 1-6 and 2-1 reviews.

## Deferred from: code review of 5-3-session-expiry-global-401.md (2026-09-05)

- **A 401 from an OLD session can settle after a fresh re-login and wipe the new session** —
  `src/services/api/apiClient.ts`: the `handlingUnauthorized` dedup re-arms on a tick with no
  session-generation guard, so a late 401 from a request issued pre-logout can fire the global
  reset + `expireSession()` after the user has already logged back in, kicking them out again.
  Practically unreachable (old-session requests settle within the API timeout, well before a
  manual re-login completes), pre-existing. Fix needs per-request token identity — a rebuild of
  the interceptor that story 5.3 explicitly forbids. Worth a session-gen guard when Epic 4
  touches this code.
- **Reset registry has no ordering/async contract** — `src/services/resetRegistry.ts` runs resets
  in Set-insertion order, sync only. Today's resets are order-independent; Epic 4's sync store /
  action queue may need ordering or async semantics. Document the contract when that store lands.

## Deferred from: code review of 1-7-home-todays-jobs-section (2026-09-05)

- **Today's jobs section has no pagination / truncation notice** — `HomeScreen.tsx` passes only
  `profile.jobs.data` into `TodaysJobsSection`; `hasMore`/`nextCursor` are dropped. A tenant with
  more scheduled/in-progress jobs today than the backend's page size sees `jobCounts.today`
  (header tile) disagree with the list below it, with no "load more" or truncation signal. No AC
  in this story calls for pagination here — needs a UX decision (load-more vs. "view all in
  Jobs") before it's built.
- **`Card` doesn't forward `accessibilityRole`** — `src/components/ui/Card.tsx`'s `interactive`
  mode wraps its own `Pressable` but never accepts/forwards an `accessibilityRole` prop, so an
  accessible tappable card (this story's `OverdueStrip`, and `HomeHeader`'s pre-existing
  `StatCard`) has to hand-roll a `Pressable`-wraps-non-interactive-`Card` workaround instead of
  using `interactive` directly. Now two independent copies of the same workaround. Fix once by
  adding an `accessibilityRole` prop to `CardProps` and forwarding it on both the `View` and
  `Pressable` branches; migrate both call sites when next touched.
- **Relative imports in new files** — `TodaysJobsSection.tsx`, `OverdueStrip.tsx`,
  `selectTodayJobs.ts` follow each sibling file's existing relative style rather than the
  CLAUDE.md `@/` aliases; same repo-wide alias migration already deferred from 1-6/2-1/3-5
  reviews.

## From: fenzit-be repo-local deferred-work.md

## Deferred from: code review of 1-3-tenant-company-onboarding (2026-06-20)

- ~~`users.tenant_id` not re-linked on idempotent re-call if it becomes NULL post-creation — RPC's `IF v_inserted THEN` skips FK update on the ON CONFLICT path. Admin data repair scenario; out of scope for Phase 1.~~ **CLOSED 2026-12-03 (story 28-2):** stale — `users.tenant_id` no longer exists; company membership lives in `memberships` since the roles rewrite (`20261020000003`).
- ~~RPC `setup_tenant_for_owner` callable directly by any authenticated user (no GRANT restriction) — security hardening deferred by user until project is complete.~~ **CLOSED 2026-12-03 (story 28-2):** stale — `20261020000003` revoked it from public, anon and authenticated and granted only service_role; story 28-2's migration repeats both lines. Live check 2026-12-03: authenticated false, anon false, service_role true.
- No max-length on `companyName`, `address`, `upiVpa` in `SetupCompanyDto` — unbounded TEXT; DoS hardening for Phase 2.
- GSTIN regex allows invalid state-code prefixes (first two digits not validated against Indian state codes 01–38) — full GSTIN checksum validation out of scope for Phase 1.
- `tenants` table has SELECT-only RLS; no explicit INSERT/UPDATE/DELETE deny policies documented — security deferred by user.
- AR-10 violation in `findOrCreateUser` (two sequential `.from()` calls) — pre-existing from Story 1.2, not introduced here.
- AR-20 RLS isolation tests always skipped in CI with stub credentials — no CI enforcement gate. Infrastructure gap to address before launch.
- `RolesGuard` spec does not assert `error_code: "FORBIDDEN"` in thrown exception — pre-existing Story 1.2 test gap.
- RPC errors mapped as `VALIDATION_ERROR` regardless of cause — internal DB errors indistinguishable from user input errors. Phase 2 error classification work.

## Deferred from: code review of 1-4-technician-invitation-auto-accept (2026-06-20)

- W1 — RESOLVED 2026-10-02 (bcrypt.compare against the session hash shipped; 5-attempt lockout live). The echo half of W1 (plaintext code in the send response) RESOLVED FULLY 2026-10-15 — the response-echo code was deleted outright (fenzit-be 64597a7); the response never carries the code on any environment.
- W2 — RESOLVED 2026-10-03 (FN-2026-10-03 fix: findOrCreateUser reads a row list and tolerates concurrent inserts).
- W3 — `country_codes` seed maps `+1` to `iso2='US'` only; Canada also uses `+1`. If `iso2` is used for routing or display, Canadian users will be misidentified. Low priority until country-specific logic is added.
- W4 — `name` field in `InviteTechnicianDto` accepts whitespace-only values (`@MinLength(1)` passes `" "`); add `@IsNotEmpty()` or `@Transform(() => value.trim())`.
- W5 — `invite_id` returned in 201 response is the raw `users.id` UUID (internal PK). Acceptable for Phase 1; consider an opaque token before public launch.


## Deferred from: code review of 1-6-update-invite-to-skill-ids (2026-06-20)

- JWT payload shape not asserted after `skill_type` removal — low risk, column dropped in Story 1.5 migration
- `user_skills` 23503 FK error (race-deleted skill) treated as generic 500 — acceptable TOCTOU trade-off, security hardening deferred
- TOCTOU: skill deleted between validation query and `user_skills` insert — architectural concern, pre-existing
- Re-invite of `status: 'invited'` technician blocked with misleading "already registered" 23505 — pre-existing from Story 1.4, needs a re-invite / upsert flow
- 3 sequential DB round-trips in `inviteTechnician()` with no transaction — architectural; ideally wrapped in a Postgres function or transaction

## Deferred from: code review of 2-1-create-customer (2026-06-21)

- C1 — `CustomersService.createCustomer()` uses the service-role client (`createAdmin()`), which bypasses RLS; the `customers_tenant_isolation` policy gives no protection on the write path. Tenant isolation rests entirely on the app setting `tenant_id: owner.tenantId`. Consistent with the skills/auth modules — same RLS-vs-app-layer reconciliation already tracked project-wide. Revisit when RLS is enforced before launch.
- C2 — `customers` text columns (`name`, `address`, `city`) are unbounded `TEXT`; only the DTO enforces `MaxLength`. The `created_via='job_creation'` value has no write path yet (arrives in Story 3.1). Add DB-level length CHECKs and confirm the job-creation insert path when it lands.

## Deferred from: code review of story 3-1-create-job (2026-06-21)

- J1 — AC1 (`job_created` activity-log persistence) and AC10 (sequential/race-safe job numbers, year rollover) are verified only by a manual rollback-wrapped DB block (Dev Agent Record), not by a committed regression test — the `create_job_with_log`/`increment_job_counter` RPCs are mocked in every unit/e2e test. Needs a real-Postgres integration test that runs the migrations and hammers `create_job_with_log` concurrently to assert gap-free numbers + the activity-log row. CI currently has no DB (same infra gap as the AR-20 RLS isolation tests, which are always skipped in CI). Address with the CI-DB enablement work.
- J2 — `create_job_with_log` trusts an app-supplied `p_year` (computed IST year). A wrong/ skewed clock or future caller could mint a job in the wrong `job_sequences` bucket. Harden by computing the year inside the RPC from `now() AT TIME ZONE 'Asia/Kolkata'`. Phase-1 single-instance constraint makes this low risk for now.
- J3 — `lpad(last_seq, 4, '0')` never truncates, so job numbers silently widen from `JB-2026-9999` to `JB-2026-10000` past 9,999 jobs per tenant per year, breaking any fixed-width `JB-YYYY-NNNN` parser. Decide whether to widen the documented format or cap; extremely unlikely to be hit in Phase 1.

## Deferred from: code review of story 3-2-list-jobs (2026-06-21)

- L1 — `GET /api/v1/jobs` filters by `scheduled_start` (IST day window) but sorts/cursors by `created_at DESC, id DESC` (per architecture.md:1041), and the only index is `idx_jobs_tenant_id_scheduled_start`. There is no index supporting the sort/keyset, so Postgres sorts the day-window rows in memory on every page and the cursor predicate re-filters rather than seeks. Acceptable while per-tenant-per-day cardinality is small (Phase 1); consider a `(tenant_id, created_at DESC, id DESC)` composite index in a perf pass to protect NFR-3 (list p95 < 300ms). Out of scope for this no-migration story.

## Deferred from: story 3-3-job-detail (2026-06-21)

- D1 (→ **Story 3.6**) — `GET /api/v1/jobs/:id` returns `attachments: []` as a stable placeholder. The `attachments` table, the abstract `StorageRepository.getPresignedReadUrl(key, 3600)` + `CloudflareR2StorageRepository`, and the upload/webhook flow are all introduced in Story 3.6 (none exist yet — only the four `CLOUDFLARE_R2_*` env vars are validated in `app.module.ts`). Story 3.6 must populate this endpoint's `attachments` with the real rows, each carrying a **freshly-generated R2 pre-signed read URL (1-hour TTL, regenerated every call, never cached/stored)**, and finalize the `JobAttachmentResponse` shape. This satisfies the epic AC "Given a job with 3 photo attachments → each URL is a fresh pre-signed read URL," which is intentionally out of scope for 3.3. [Source: 3-3-job-detail.md#Scope boundaries; architecture.md:175-226]

## Deferred from: story 3-4-edit-reassign-cancel-job (2026-06-21)

- E1 — `PATCH /api/v1/jobs/:id` uses the `COALESCE(p_field, existing)` pattern in `update_job_with_log`, so a `null` RPC param means "leave unchanged". The endpoint therefore **cannot clear a nullable field back to `null`** (`scheduledEnd`, `description`, `notesForTechnician`). The AC set only requires *setting* values, and class-validator's `@IsOptional` cannot distinguish an absent key from an explicit `null` anyway, so an explicit-clear contract was not built. If the product later needs "clear this field", add per-field `p_set_*` boolean flags (or a sentinel) to the RPC + DTO so absent vs. explicit-null are distinguishable. [Source: supabase/migrations/20260621000004_rpc_update_job_with_log.sql; src/jobs/dto/update-job.dto.ts]
- E2 — The atomicity of `update_job_with_log` (job UPDATE + `job_reassigned`/`job_cancelled` log in one transaction), the `PT409` not-modifiable raise, and the reassignment-metadata shape are verified only by a manual Supabase-MCP seed/exercise/cleanup pass during dev (Dev Agent Record), not by a committed regression test — the RPC is mocked in every unit/e2e test. Same CI-has-no-DB infra gap as J1/AR-20; fold into the CI-DB enablement work. [Source: 3-4-edit-reassign-cancel-job.md#Task 6]

## Deferred from: story 3-5-technician-workflow-step-advancement (2026-06-21)

- W1 (→ **Story 4.2**) — The `idempotency_log` 24-hour expiry has **no `pg_cron` cleanup job yet**; rows accumulate indefinitely. The `IdempotencyInterceptor` lookup filters `created_at > now() - 24h` so an un-pruned key never replays past its window, but the table grows without bound until Story 4.2 adds `DELETE FROM idempotency_log WHERE created_at < now() - interval '24 hours'` (hourly). [Source: epics.md line 747; supabase/migrations/20260621000005_create_idempotency_log.sql]
- W2 — `advance_workflow_step` atomicity (job UPDATE + `step_*` log in one transaction), the `PT409` raise (terminal status **and** the compare-and-set conflict), and the `idempotency_log` `UNIQUE(key, tenant_id)` behavior are verified only by a manual Supabase-MCP seed/exercise/cleanup pass during dev (Dev Agent Record), not by a committed regression test — both the RPC and the interceptor's DB calls are mocked in every unit/e2e test. Same CI-has-no-DB infra gap as J1/E2/AR-20; fold into the CI-DB enablement work. [Source: 3-5-technician-workflow-step-advancement.md#Task 10]
- W3 — Idempotency dedup is **read-through** (check `idempotency_log`, then run the handler, then insert the response). Two genuinely concurrent requests with the same key can both miss the lookup and both execute the step before either inserts; the second insert hits `23505` (swallowed) but the step/activity-log may be applied twice. The compare-and-set guard in `advance_workflow_step` makes the *second* advance fail (`PT409`) for the step case, so the practical double-apply window is closed for workflow steps, but the general interceptor (reused by Story 3.6 attachments) has no such backstop. The 24h replay scenario this targets (offline-sync retries) is sequential, not concurrent, so this is acceptable for Phase 1. A fully race-safe design would insert the key inside the same transaction as the side effect. [Source: src/common/interceptors/idempotency.interceptor.ts]
- W4 — `WorkflowService.advanceWorkflowStep` does a read-then-RPC (fetch job for validation, then call the RPC). The friendly step-ordering/terminal checks run on the read snapshot; the RPC re-guards authoritatively under `FOR UPDATE` (terminal status + compare-and-set), so the only consequence of a concurrent change is a `PT409` (mapped to 409), never a wrong write. No fix needed — documented so the two-call shape isn't mistaken for a TOCTOU bug. [Source: src/jobs/workflow.service.ts]

## Deferred from: code review of story 3-5-technician-workflow-step-advancement (2026-06-21)

- CR1 — `PT409` conflation: a terminal-status job (permanently not modifiable) and a lost compare-and-set race (transient, the job is still advanceable) both surface as `409 JOB_NOT_MODIFIABLE`. The client cannot distinguish "retry me" from "give up." Accepted per AC#18 for Phase 1; revisit if a client needs a retry signal (e.g. a distinct error_code or `Retry-After`). [Source: src/jobs/workflow.service.ts; migration 20260621000006_rpc_advance_workflow_step.sql]
- CR2 — The advanceable-status whitelist is duplicated and must be edited in lockstep: the service pre-check uses `JobStatus.SCHEDULED`/`IN_PROGRESS` and the RPC uses SQL `IN ('scheduled','in_progress')`. If the set of advanceable statuses ever changes, both sites must change together; nothing ties them. Low risk (the RPC is authoritative). [Source: src/jobs/workflow.service.ts; migration 20260621000006_rpc_advance_workflow_step.sql]
- CR3 — `GlobalExceptionFilter` casts `r['message'] as string` and emits it verbatim, but `ValidationPipe` produces `message: string[]`. Validation-error bodies therefore carry a `message` array rather than a single string. Pre-existing — predates this story's filter change; flagged during the 3.5 review. Decide a canonical envelope (join the array, or document the array shape) in an error-contract pass. [Source: src/common/filters/global-exception.filter.ts; src/main.ts ValidationPipe]

## Deferred from: story 3-6-job-attachment-upload-via-cloudflare-r2 (2026-06-21)

- A1 — **Worker Queue binding commented out**: `cloudflare-worker/wrangler.toml` has `# [[queues.consumers]]` commented out because Cloudflare Free plan has no Queue support. To migrate to the Worker webhook path on a paid plan: (a) uncomment the Queue binding, (b) add R2 event notification to queue in wrangler.toml, (c) implement `queue()` handler in `cloudflare-worker/src/index.ts`, (d) optionally remove the `POST /internal/webhooks/storage` HTTP endpoint. [Source: cloudflare-worker/wrangler.toml; cloudflare-worker/src/index.ts]
- A2 — **`sizeBytes` client-trusted**: The `sizeBytes` field in `ConfirmAttachmentDto` is supplied by the client and stored verbatim in `attachments.size_bytes`. For Phase 1 this is acceptable (the value is informational, not billed). Before production, derive the true file size server-side by calling `HeadObjectCommand` on the R2 key after the client's PUT completes, replacing the client-supplied value. [Source: src/jobs/attachments.service.ts; src/jobs/dto/confirm-attachment.dto.ts]
- A3 — **No cleanup job for expired `attachment_uploads` rows**: Staging rows with `status='expired'` or `status='pending'` past `expires_at` accumulate indefinitely. Add a pg_cron job (Story 4.2) to `DELETE FROM attachment_uploads WHERE expires_at < now() - interval '1 day'`. The `status` column and `expires_at` index make the query cheap. [Source: supabase/migrations/20260621000007_create_attachment_uploads.sql]
- A4 — **No R2 object cleanup on expired/abandoned uploads**: When a client uploads to R2 but never calls confirm (or confirms after expiry), the object stays in the bucket forever. Add an R2 lifecycle policy (object expiration after N days) in the Cloudflare dashboard, or run a periodic cleanup job that cross-references `attachment_uploads` with R2 keys. Phase 1 storage volumes make this low priority. [Source: src/storage/storage.service.ts]
- A5 — **Presigned URL one-per-file only**: The upload endpoint issues one presigned URL per request. A client uploading 5 photos must call the endpoint 5 times (serially or in parallel). Batching (return N URLs in one request) was evaluated and deferred to avoid adding scope; the client is expected to fire requests in parallel. [Source: src/jobs/jobs.controller.ts POST :id/attachments]

## Deferred from: code review of story 3-6-job-attachment-upload-via-cloudflare-r2 (2026-06-21)

- CR3.6-1 — **Idempotency replay returns a stale presigned URL after 15 min**: `@UseInterceptors(IdempotencyInterceptor)` on `POST /api/v1/jobs/:id/attachments` caches the full response (`presignedPutUrl`, `uploadId`, `expiresAt`) for 24h, but the presigned PUT URL TTL is only 900s. A replay past 15 minutes returns a dead URL with a 200. AC#19's contract is literally "return the original response", and this interacts with the shared `IdempotencyInterceptor` (same class as W3). A fully correct fix would either shorten the idempotency window for this route to the URL TTL or regenerate the URL on replay. [Source: src/jobs/jobs.controller.ts; src/common/interceptors/idempotency.interceptor.ts]
- CR3.6-2 — **RPC error mapping by `.message.includes()` diverges from the repo's `.code`/SQLSTATE convention**: `confirm_attachment` raises bare `RAISE EXCEPTION 'UPLOAD_NOT_FOUND'`/`'UPLOAD_EXPIRED'` (default SQLSTATE P0001), and both `AttachmentsService` and `WebhooksService` branch on `rpcError.message.includes(...)`. The sibling `advance_workflow_step` RPC uses `USING ERRCODE = 'PT409'` and the app branches on `error.code` — the stable, upgrade-safe convention. Message matching can mis-classify a 500 as a 404/410 (or vice-versa) if Postgres/PostgREST ever prefixes or localizes the message. Fix requires changing the RPC to raise custom SQLSTATEs AND the two services to branch on `code`. Fold into the error-contract pass (CR1/CR3). [Source: src/jobs/attachments.service.ts:240; src/webhooks/webhooks.service.ts:70; supabase/migrations/20260621000009_rpc_confirm_attachment.sql]
- CR3.6-3 — **`activity_logs.actor_id` made globally nullable weakens the NOT NULL invariant for all RPCs**: Migration 008 runs `ALTER TABLE activity_logs ALTER COLUMN actor_id DROP NOT NULL` so the webhook NULL-actor path (`p_actor_id = NULL`) can insert a `step_photos_uploaded` log. Only `confirm_attachment`'s auto-advance inserts NULL; every other RPC (`create_job_with_log`, `advance_workflow_step`, etc.) still expects a real actor, but the column-wide guardrail that would catch a NULL-actor bug is now gone. Consider re-tightening with a partial CHECK (`actor_id IS NOT NULL OR event_type = 'step_photos_uploaded'`) or a separate system-actor sentinel UUID. [Source: supabase/migrations/20260621000008_create_attachments.sql:30; supabase/migrations/20260621000002_create_jobs.sql:47]

## Deferred from: code review (re-review) of story 3-6-job-attachment-upload-via-cloudflare-r2 (2026-06-21)

- CR3.6-4 — **Idempotent re-confirm of a *replaced* signature uploadId returns 404 instead of 200**: When a signature is re-uploaded (AC#7), the upsert reassigns `attachments.upload_id` to the newest staging row. The older staging row stays `status='confirmed'` but no longer maps to any `attachments` row. Re-confirming that old uploadId (AC#9 idempotent path) does `SELECT ... WHERE upload_id = p_upload_id`, finds nothing → returns NULL `attachment_id` → the service's null-row guard 404s. No crash and no data corruption, but it contradicts the "idempotent re-confirm returns the original row" contract for the narrow stale-after-replace signature case. A design call is needed (e.g. resolve by job+type rather than upload_id in the idempotent branch for signatures, or keep upload_id stable across replace). [Source: supabase/migrations/20260621000009_rpc_confirm_attachment.sql:56; src/jobs/attachments.service.ts:296]

## Deferred from: code review of story 4-1-delta-sync-endpoint (2026-06-21)

- CR4.1-D1 — **Strict gt() boundary: row updated at exact `lastSyncedAt` timestamp is silently excluded**. `query.gt('updated_at', lastSyncedAt)` is strictly greater-than, so a row whose `updated_at` equals the stored `serverTime` is never delivered. Correct fix is `gte()`, but changes sync semantics and the `serverTime`-before-query strategy was deliberately chosen. Pre-existing design choice; acceptable for Phase 1. [Source: src/sync/sync.service.ts:35]
- CR4.1-D2 — **Trigger may double-set `updated_at` if service also sets it explicitly**: `trg_jobs_updated_at` fires `NEW.updated_at = now()` on every UPDATE. If any RPC or service also explicitly sets `updated_at`, both assignments run; the trigger's value wins (it runs last). Since all paths use server time, values converge and the result is correct. Low impact; flagged for awareness. [Source: supabase/migrations/20260621000011_delta_sync_index.sql:18]

## Deferred from: code review of story 4-2-idempotent-action-replay (2026-06-21)

- CR4.2-D1 — **AC1: no assertion that zero new activity log entries created on replay** — the test verifies the cached body is returned but does not count activity-log inserts. The interceptor design (handler never runs on hit) provides the logical guarantee; a full assertion would require complex mock instrumentation. Fold into the CI-DB enablement work.
- CR4.2-D2 — **AC2: no dedicated test for workflow step expiry path** — expiry is enforced in the interceptor's `gt('created_at', since)` filter; cron is table-hygiene only. The behavior is tested implicitly by the interceptor's own spec. Add an integration test in the CI-DB work.
- CR4.2-D3 — **`fail-open` DB error path not covered by a test** — the interceptor logs and falls through to the handler on lookup error; no test exercises `idempotencyLookup: { data: null, error: { ... } }`. Meaningful safety property; add in a future hardening pass.

## Deferred from: code review of story 4-3-server-side-conflict-resolution (2026-06-21)

- CR4.3-D1 — **F8: NULL `v_att_id` returned silently on signature `unique_violation` recovery race** — two concurrent confirms both reach the ELSE (no existing signature) branch; one loses with `unique_violation`; the recovery SELECT may find nothing if the winner's row is deleted in the same instant, returning NULL `attachment_id` with no error raised. Degenerate race with no practical impact in Phase 1; fold into the general `unique_violation` hardening pass. [Source: supabase/migrations/20260621000013_rpc_confirm_attachment_conflict.sql:120-126]

## Deferred from: code review of story 2-4-customer-detail-job-history (2026-09-03)

- CR2.4-D1 — **`decodeCursor` accepts semantically-invalid timestamps** — Bun's `Date.parse('2026-02-30T00:00:00Z')` rolls over to March 2 (no NaN) and `'1'` parses as a year, so a crafted cursor passes the charset + Date.parse validation and pushes an invalid timestamp into the PostgREST `.or()` predicate → Postgres parse error → 500 instead of the promised 400. Injection-safe (charset blocks structural chars); wrong status code only. Pre-existing shared util, not introduced by this story. Fix shape: tighten `TIMESTAMP_RE`/`decodeCursor` to a strict ISO-8601 format check. [Source: src/common/utils/cursor.util.ts:20]
- CR2.4-D2 — **`idx_jobs_customer_history` built without `CONCURRENTLY`** — plain `CREATE INDEX` takes a lock on `jobs` while building. Harmless pre-launch (index already applied live); adopt `CREATE INDEX CONCURRENTLY` repo-wide once there is real write traffic — the delta-sync migration (20260621000011) has the same gap, so fold both into one hardening pass. [Source: supabase/migrations/20260903000001_jobs_customer_history_index.sql:3]

## Deferred from: code review of story 3-7-jobs-timeline-scopes (2026-09-04)

- CR3.7-D1 — **`advance_workflow_step` `completed_at` stamping/backfill has zero execution-path test coverage** — every unit/e2e path mocks the RPC (`admin.rpc('advance_workflow_step', …)`) and no test/CI step applies `supabase/migrations/*.sql` (no `.github/workflows`, no migration script), so a wrong CASE condition or missed backfill would land undetected; the field the whole timeline feature is built on is verified only through fixtures. Fix needs a real-DB/migration test harness — fold into the CI-DB enablement work (same bucket as CR4.1/CR4.2 items). [Source: supabase/migrations/20260903000003_rpc_advance_workflow_step_completed_at.sql:56]
- CR3.7-D2 — **Backfill approximates completion time with `updated_at`** — `updated_at` is the row's last write, not necessarily the completion; a completed job later edited (notes, photo attach) backfills the later timestamp. No historical completion event exists to do better; accepted approximation, documented in the migration comment. [Source: supabase/migrations/20260903000002_add_jobs_completed_at.sql:2-6]
- CR3.7-D2b — **Keyset pagination drift when a job is rescheduled between pages** — `scheduled_start` is the keyset key for the upcoming/overdue/history scopes; a reschedule moves a row across the keyset boundary so a cursor walk can skip or duplicate it. Pre-launch, low traffic; revisit if reschedule-while-scrolling matters. [Source: src/jobs/jobs.service.ts:526-560]
- CR3.7-D3 — **Five head-count queries are non-transactional** — concurrent job advances between the five count queries can make `jobCounts` bucket sums disagree with each other/the total momentarily. Same pattern as the pre-3.7 profile payload; tolerable for a dashboard. [Source: src/users/users.service.ts:531-537]
- CR3.7-D4 — **New e2e scope tests compute `getIstDayRange()` after the request completes** — a run straddling IST midnight between the two calls would flake the gte/lt equality assertions. Tiny probability; a fix needs clock injection. [Source: test/jobs.e2e-spec.ts:540-556]

## Deferred from: code review of story 3-8-optional-signature-requirement-flags (2026-09-05)

- CR3.8-D1 — **e2e negative path (signature-skip → 422) uncovered** — the 422 reject is unit-tested only; the e2e suite covers the happy-path advance but not the reject wiring (exception filter, error shape). Same pattern as the pre-existing photo-skip 422. [Source: src/jobs/workflow.service.spec.ts, test/jobs.e2e-spec.ts]
- CR3.8-D2 — **Effective-chain workflow semantics absent from docs/data-models.md** — the doc records only the new column line; the effective-chain successor rule (which steps are required under which flags, walk-past behaviour) lives in code comments and the Swagger description. Story scoped docs to the one line. [Source: docs/data-models.md:118]
- CR3.8-D3 — **`current_step='completed'` untested in validateStep truth table** — `STEP_ORDER.find` returns undefined and every request is rejected (correct), but the row is not pinned; unreachable in practice behind the status guard in `advanceWorkflowStep`. [Source: src/jobs/workflow.service.spec.ts:109]
- CR3.8-D4 — **JSON-null flag PATCH counts as an edit** — `PATCH {"requireCompletionPhoto": null}` passes `@IsOptional`, counts in `hasEdit` (null !== undefined), reaches the RPC as NULL (no change) yet logs `job_updated` and bumps `updated_at`. Pre-existing semantics shared by every nullable PATCH field; flags extend the pattern consistently. [Source: src/jobs/jobs.service.ts:363-373]
- CR3.8-D5 — **Sync payload shape change has no client-versioning note** — `SyncJobDto` gains `requireCompletionSignature` additively; no schema/version marker for the offline mobile client. Pre-launch, additive. [Source: src/sync/dto/sync-response.dto.ts:29]

## Deferred from: code review of story 3-9 (2026-09-05)
- CR3.9-D1 — **Profile embed shapes mirror `toDetailResponse` by comment only** — `ProfileTechnicianEmbed`/`ProfileCustomerEmbed` (users.service.ts) re-declare the GET /jobs/:id detail embed fields with no shared type or parity test; a field added to the detail embed can drift from the profile embed with all suites green. Accepted coupling tradeoff (cross-module type import vs duplication); the mirror invariant is documented on both sides. [Source: src/users/users.service.ts:519-528, src/jobs/jobs.service.ts toDetailResponse]


## Deferred from: code review of spec-4-5 (2026-09-11)
- CR4.5-D1 — **RPC-write → re-fetch race window** — a concurrent advance/confirm mutating the job between the write RPC and `refetchWithEmbeds` can make the response report a newer step/status than the operation performed. Benign for the client (sees fresher state); a snapshot fix needs the RPC to return the joined row — an RPC/migration change, Ask-First in this spec. [Source: src/jobs/jobs.service.ts refetchWithEmbeds]
- CR4.5-D2 — **FK embeds never executed against real PostgREST** — every suite (unit + e2e + integration) mocks `SupabaseClientFactory`, so an invalid embed (bad relationship name, dropped FK) would 400 every job read in production while all suites stay green. Story 4.2 has a real-DB precedent in `rls-isolation.integration.spec.ts`; extending it is out of this story's boundaries (spec keeps that file untouched). Fold into the CI-DB enablement bucket (CR3.7-D1). [Source: src/jobs/jobs.service.ts JOB_COLUMNS]

- source_spec: `artifacts/implementation-artifacts/spec-5-2-dynamic-technician-workflow-from-template-steps.md`
  summary: Signature-capture threading (`useSignatureSave`, `SignatureScreen`, `Signature` route param, `TechJobDetailScreen`'s capture/recapture navigation) stays hardcoded to the literal step key `'signature_captured'` and the old `STEP_ORDER` for its 422 reconcile — not cut over to the job's own `workflowTemplate.steps` in this story.
  evidence: Split off Story 5.2's spec to stay under the token ceiling (user chose [S] Split at the 2026-09-11 checkpoint over [K] Keep full spec ~1800-3000 tokens). Story 5.2 narrows to the stepper/action-bar/advance-hook cutover (`stepperModel`, `WorkflowStepper`, `workflowActionBarModel`, `useWorkflowAdvance`'s reconcile generalization, `jobs.ts` type widening, and the `TechJobDetailContent` signature-card visibility fix, which only reads template data and needs no signature-hook change). Accepted rough edge: `useWorkflowAdvance`'s signature reroute becomes template-driven for DETECTION (checks the target step's `requiresSignature` instead of the literal key) but still calls `onCaptureSignature()` with no step-key argument — so for any skill template whose signature step key is NOT `'signature_captured'`, the Signature screen will still POST the wrong literal key and 422 until this follow-up lands. Follow-up must: thread `stepKey` through `onCaptureSignature`, the `Signature` route param (`navigation/types.ts`), `SignatureScreen.tsx`, and `useSignatureSave.ts` (POST + reconcile against the job's own template instead of `STEP_ORDER.indexOf('signature_captured')`).

- source_spec: `artifacts/implementation-artifacts/7-10-frontend-technician-distance-from-job-site.md`
  summary: Core `Clipboard` deprecated in RN (moved to `@react-native-clipboard/clipboard`) — `JobDetailScreen.tsx` copy affordances use the core module deliberately (no new dependency on RN 0.86; it still works). Revisit when the next RN upgrade lands or when the clipboard package is added for another feature; at that point swap the import and drop the core usage.

- source_spec: `artifacts/implementation-artifacts/7-10-frontend-technician-distance-from-job-site.md`
  summary: Unknown `step_*` event keys render their raw string (e.g. `step_on_my_way`) in the timeline and now the header's latest-event badge — the fallback mirrors `eventLabel`'s never-crash rule, but the wording shown to users for unknown steps is a product decision (e.g. a friendlier generic label) for a later pass.

- source_spec: `artifacts/implementation-artifacts/7-10-frontend-technician-distance-from-job-site.md`
  summary: Audience asymmetry on Direction — the owner app enables Direction from saved customer coordinates alone; the technician app's maps row requires a customer address (`TechJobDetailContent.tsx:111-117`). Pre-existing gate unchanged by story 7-10; align the two when the technician customer card is next touched.

## Deferred from: code review of 9-1-frontend-full-screen-attachment-viewer (2026-09-14)

- iOS VoiceOver announcement of page changes — the counter Text carries `accessibilityLiveRegion="polite"` which is an Android-only prop, so iOS VoiceOver users get no page-change announcement from the viewer header ([fenzo-app src/components/AttachmentViewer.tsx:142]). AC6 is met as written (the AC mandates the live region, which is present); the defer is the iOS parity enhancement. If taken up: evaluate `AccessibilityInfo.announceForAccessibility` on the page-change effect alongside the existing announcement hook-up.
- Viewer-list derivation is triplicated across the three call sites (photos-in-arrival-order + last signature + null-URL exclusion) — `AttachmentGrid.tsx:31-40` (`viewerListOf`), `TechJobDetailContent.tsx:90-98` (useMemo), and `PhotoSection.tsx`'s viewable-photo mapping. The three agree today (a behavior defect in one was already caught and fixed in triage), so this is a pure refactor with no behavior defect; if taken up, extract one shared helper exported from `src/components/AttachmentViewer.tsx` and have all three sites consume it.

## Deferred from: code review (2026-09-16)

- source_spec: none (ad-hoc review — Docker/Render setup + stale story 7-1 test cleanup, fenzit-be)
  summary: No real-DB integration test covers the `create_job_with_log` RPC signature or the `JOB_COLUMNS` select shape. All supabase-js calls are mocked in unit and e2e suites, so a drift between app code and the migrated DB function/columns (e.g. a param renamed in a migration, a column dropped like `capture_location_on_steps` was by `20260913000003`) is invisible to CI and surfaces only as a 500 on the first real request.
  evidence: This exact failure class shipped to main — story 7-1's spec asserted `p_capture_location_on_steps: false` against a mocked rpc long after commit b9f219c (migration `20260913000003_remove_capture_location_on_steps.sql`) dropped the column and the RPC param; the test failed on every run but nothing else caught the drift. Verified live via Supabase MCP: function has 12 params, column is gone.
  followup_note: |
    Extend the existing real-DB-gated integration spec pattern (`test/integration/rls-isolation.integration.spec.ts` — self-skips without real SUPABASE_URL):
    - boot `JobsService` against the migrated Supabase, create a job via the real `create_job_with_log`, read it back through a real `JOB_COLUMNS` select — pins both the RPC signature and the select shape against the actual schema.
    - Same treatment eventually for the Docker image: a CI step that builds the image and boots it against `/health`.

## Deferred from: code review (2026-09-20) — both RESOLVED same day (user asked to fix deferred items too)

- [x] **No controller/e2e-level test for `GET /users/me`** (fenzit-be) — RESOLVED: `test/users.e2e-spec.ts` added (5 tests: owner/technician/pre-onboarding 200 shapes incl. the additive `customerCount`, 401 without JWT, 422 invalid jobsScope) with a universal thenable Supabase builder at the factory boundary.
- [x] **Interactive `Card`s expose no `accessibilityRole`** (fenzo-app) — RESOLVED: `Card` now forwards `accessibilityRole` on both render branches, and the three Home quick-action tiles pass `"button"` (pinned in Card.test + QuickActions.test). Other interactive-Card call sites still pass no role — follow-up opportunity, not a regression.

## Deferred from: code review of story 11-8 (2026-09-20)

- **Dial-code digits in search fail to match** (fenzo-app) — a query like "+91 9000000002" strips to "919000000002", which never matches the stored digits-only `phoneNumber`, so a pasted full dialled number shows a false no-match. Pre-existing: `filterCustomers` (src/features/customers/format.ts) has identical semantics; `filterTechnicians` deliberately mirrors it (AC 2). Fix would be a shared behaviour change across both features, not a technician-picker patch.
- **Tile-grid machinery is a third near-identical copy** (fenzo-app) — header row (title + count chip + Browse all), search field, onLayout-measured 3-column grid, VISIBLE_TILES pinning and no-match copy are duplicated across SkillPicker / CustomerPicker / TechnicianPicker. Accepted per-story mirror across 11-5/11-7/11-8; the next behavioural change (like this diff's 5→2 cap) has to be made and re-tested in three places. Follow-up: extract a shared tile-grid component.
- **SelectTechniciansScreen ~403 lines vs ~300 guideline** (fenzo-app) — mirrors the accepted SelectCustomersScreen (~360); deviation is inherited, not invented. Follow-up opportunity if the screen grows.

## Deferred from: code review of 13-1-backend-correlation-id-session-id-propagation (2026-09-21)

(None remain — all 3 deferred items were completed on user request, 2026-09-21, before commit.)

## Deferred from: Attendance & Leave PRD reviewer pass (2026-09-25)

- [x] **Database functions callable directly with the public key** (fenzit-be) — RESOLVED by story 14-1 (2026-09-25): migration `fenzit-be/supabase/migrations/20260925000001_revoke_public_execute_on_db_functions.sql` revoked EXECUTE on all 10 public-schema functions from PUBLIC/anon/authenticated (service_role + owner grants kept — every app call site routes through `createAdmin()`); verified live (`pg_proc.proacl` = `{postgres=X,service_role=X}` per function) and pinned by direct-RPC probes (authenticated + anon keys → 42501) in `test/integration/rls-isolation.integration.spec.ts`. Original finding: Postgres grants EXECUTE to PUBLIC by default and no migration revoked it on the job/workflow RPCs (e.g. `advance_workflow_step`), which trust caller-supplied tenant/actor IDs. The Supabase publishable key ships in fenzo-app (`src/config/index.ts`, used only by `src/services/supabaseRealtime.ts` for live notifications — that part is correct and stays). Details: `artifacts/planning-artifacts/prds/prd-Fenzo-attendance-2026-09-25/review-backend.md`, `review-database.md`.
- [x] **`users_update_own` policy has no column limit** (fenzit-be) — RESOLVED by story 14-1 (2026-09-25): migration `fenzit-be/supabase/migrations/20260925000002_column_limit_users_update_own.sql` revoked whole-table UPDATE from anon/authenticated and granted `UPDATE (name)` to authenticated only (anon loses UPDATE entirely; service_role/postgres untouched). PostgreSQL 17 has no column-list policies (`FOR UPDATE (name)` = syntax error 42601, probed live), so the column limit is carried entirely by the grant-level check — which Postgres evaluates before RLS, so a combined `SET name, role` update is denied (42501) even on a zero-row match. Verified live and pinned by combined/name-only probes in `test/integration/rls-isolation.integration.spec.ts`.
- **Risk note (historical):** today only owners get a realtime token. Attendance FR-27 gives one to every technician, which widens exposure. Revisit these two items before FR-27 ships. User chose to defer (2026-09-25); both were then moved into scope and shipped (see above) — the AD-18 fix is implemented (merge/deploy pending commit).
- **Update (2026-09-25, later):** both items above moved INTO scope of the Attendance & Leave initiative as a prerequisite story (architecture spine AD-18; PRD NFR-1 / §7.1). They ship before the technician realtime token and the app attendance release.

## Deferred from: BMAD build review of spec-14-1-backend-security-prerequisite-job-rpc-and-users-update-own.md

- source_spec: `artifacts/implementation-artifacts/spec-14-1-backend-security-prerequisite-job-rpc-and-users-update-own.md`
  summary: The story-14-1 security probes (and every other real-DB integration probe in test/integration/) run in no automated path — jest's rootDir is src/ so `bun run test` never loads them, and `bun run test:e2e` skips them without real Supabase credentials; CI has no test step or DB.
  evidence: Verification-gap reviewer traced package.json:91-93 (jest rootDir "src"), test/jest-e2e.json (matches .integration.spec.ts, gated on IS_REAL_DB), and .github/workflows/render-status.yml (deploy-status poll only). The security ACL state established by migrations 20260925000001-3 is therefore machine-verified only when someone manually runs `bun run test:e2e` with real credentials. Same CI-has-no-DB infra gap already noted under J1/E2/W2/AR-20 — fold into the CI-DB enablement work.
- **Migrate the six legacy job/workflow RPCs to backend application code** (fenzit-be) — user decision 2026-09-21 (commit `87bc201` in fenzit-meta): keep stored procedures to a minimum; business logic lives in NestJS app code. The decision landed after these RPCs were built, and story 14-1 only locked them down (EXECUTE revokes), not migrated them. `create_job_with_log`, `advance_workflow_step`, `update_job_with_log`, `confirm_attachment`, `increment_job_counter`, `setup_tenant_for_owner` still carry multi-table atomic writes (state change + activity log) as SECURITY DEFINER functions. Migration plan per table-family: express the write as a guarded UPDATE from the NestJS service where possible (single-table transitions — copy the 12-3 report-worker claim pattern); for genuinely multi-table atomic cases (state change + activity_logs insert in one statement), supabase-js/PostgREST offers no transaction — options are (a) restructure so the activity-log write is a DB trigger on the state change, or (b) accept an RPC exception per instance with a recorded justification. Rule now codified as `fenzit-be/project-context.md` rule #6 — no NEW DB functions. Not urgent: the RPCs are service-role-only since 14-1 and their behaviour is pinned by tests; do this as its own refactor story before extending job-flow logic.

## Deferred from: code review of spec-14-1-backend-security-prerequisite-job-rpc-and-users-update-own (2026-09-25)

- **RLS isolation suite (incl. the new 14-1 probes) runs in no automated path** — jest rootDir is `src/` so `bun run test` never loads `test/integration/`; `bun run test:e2e` gates every block on real `SUPABASE_*` credentials; `.github/workflows/render-status.yml` has no test job. A future migration re-granting EXECUTE to PUBLIC or whole-table UPDATE on `users` ships green everywhere. Already tracked under the CI-DB enablement work (same bucket as J1/E2/W2/AR-20); a scheduled CI job exporting real credentials and running `bun run test:e2e -- rls-isolation` closes it without suite changes.
- **Default-privilege guard covers only `FOR ROLE postgres`** — `pg_default_acl` still shows a `supabase_admin`-owned public-schema functions entry granting `anon=X,authenticated=X`, so a function created by any role other than postgres in `public` keeps public EXECUTE. App migrations run as postgres via MCP/SQL editor, so the guard holds for everything the repo ships today; touching `supabase_admin`'s ADP entries is Supabase-managed territory and not attempted. Residual risk noted for awareness.
- **Rule 5 compliance is not machine-checked** — nothing lints `pg_proc` for residual PUBLIC EXECUTE grants; compliance rests on agents reading `project-context.md` rule 5. Fold into the CI-DB enablement work (the same real-DB job could assert ACL end-state).

- source_spec: `spec-14-2-backend-notifications-generalization-and-realtime-token.md`
  summary: Decide dedupe_key index scoping (global vs (tenant_id, user_id)) when the first insert path starts setting dedupe_key.
  evidence: `notifications_dedupe_key_uniq` (20260925000005) is unique on dedupe_key alone, global across tenants; today no src/ insert path sets it, and the migration comment now documents the convention that keys must embed tenant/recipient context (e.g. `<tenantId>:<eventType>:<entityId>`). Review flagged that two tenants deriving the same key text would collide with 23505. The AD-13 event-type registry epic must either keep the convention or migrate the index to (tenant_id, dedupe_key).

- source_spec: `spec-14-2-backend-notifications-generalization-and-realtime-token.md`
  summary: Define the canonical entity_type vocabulary (CHECK constraint or documented constant) when the AD-13 registry epic lands.
  evidence: `entity_type` is free-text TEXT with no CHECK or documented value set; misspellings ('attendance' vs 'attendence') would silently split the deep-link space. Spec's frozen boundary explicitly defers the AD-13 registry to later epics.

- source_spec: `spec-14-2-backend-notifications-generalization-and-realtime-token.md`
  summary: Application-level cleanup of notifications whose entity_id target row is deleted (dangling deep links).
  evidence: entity_id is polymorphic with no FK by design (AD-13); a deleted attendance/leave row leaves a notification pointing at nothing. No insert path sets entity references yet — the epic that introduces them must also delete dependent notifications when the target row is deleted.

## Deferred from: code review of spec-14-3-frontend-technician-notification-bell-and-role-aware-inbox (2026-09-26)

- `failedReportCopy` doc comment contradicts behaviour — the comment promises "never a raw code (FR21)" but the `default` arm returns `Error (code: …)`, and the two engine codes `REPORT_RANGE_TOO_LARGE` / `REPORT_PRESIGN_FAILED` lost their friendly lines entirely. Pre-existing at HEAD (source untouched by 14-3); restore the friendly lines in a small owner-facing copy change.
- Garbage date strings pass `validateRange` as a 0-day range — `rangeDays` returns 0 for unparseable dates and `validateRange` has no explicit date-validity check; rejection is a lexicographic-comparison accident. Pre-existing; form inputs are date-picker driven so not reachable today.
- `mergeNotificationCards` comparator produces NaN ordering on an unparseable `latestCreatedAt` — pre-existing sort pattern; `createdAt` is a typed ISO server field, drift is theoretical.
- Badge pill markup duplicated between `JobsScreen` and `TodayScreen` (only the label function is shared via `bellBadge.ts`) — spec said mirror the owner bell; extract a shared pill component as later cleanup.
- Unread generic (unknown-event-type) cards cannot be individually marked read — inert by design; "Mark all read" covers them today; later epics that emit those event types own per-row read handling.

## Deferred from: code review of epics-attendance-leave.md Story 15.1 (2026-09-26)

- Unthrottled reverse geocode vs Nominatim's ~1 req/s usage policy — `MapSpikeScreen.tsx` reverse-geocode fires on every pan settle with no minimum interval. Throwaway spike, single dev device; production fix is the 15.4 fenzit-be geocoding proxy (already the recorded plan).
- Search failures cleared silently — the debounced search effect's catch wipes `results` with no error message, unlike the locate-me flow which surfaces `locateError`. Spike-level polish; the real picker (15.4) must show an error state.
- Programmatic `animateToRegion` (locate-me, search selection) triggers `onRegionChange` → `isPanning`/"picking…" hint and the pin-lift flash during the fly-over — react-native-maps gives no clean way to distinguish programmatic pans from user pans; cosmetic, disposable screen.
- iOS mount effect does not check location permission before `getCurrentPosition` (the Android path checks `PermissionsAndroid.check` first) — an iOS build would prompt on open, breaking the no-prompt contract. Spike is Android-validated only; mirror the pre-check when 15.4 does the iOS half.

## Deferred from: code review of spec-15-2-backend-attendance-module-foundation-timezone-settings-setup-gating (2026-09-26)

- complete-setup Gate 2 ignores office `archived_at` and `users.status` when counting tracked employees — the enrolment/assignment shapes are AD-8 provisional and are reconciled in Story 15-7, where these predicates belong; revisit there.
- No e2e HTTP-boundary spec for the attendance routes (mounting, 401/403, ValidationPipe 422) — sibling modules pin this via e2e; add `test/attendance.e2e-spec.ts` when Story 15-3 adds the module's real endpoints.
- No `^(attendance|leave)_` pg_proc privilege scan — AD-3 asks for one, but pg_proc is unreachable via supabase-js (PGRST205), so coverage is the hand-added RPC_FUNCTIONS map; revisit in 15-3 with MCP-side verification of new functions' ACLs.
- `SETUP_STEPS` DTO vocabulary and the `attendance_setup_progress_step_check` DB CHECK are duplicated with no cross-pin — both are individually tested (422 unit + probe inserts); a true cross-pin needs pg catalog access; revisit when the step vocabulary next changes.

## Deferred from: code review of spec-15-3-backend-offices-and-office-rules (2026-09-26)

- No pagination/search on office list (unbounded for many archived offices) — 15-4 UX story decides [fenzit-be/src/attendance/dto/list-offices-query.dto.ts].
- DONE 2026-09-26: UUID validation added (`requireOfficeId` → 400) [fenzit-be/src/attendance/offices.controller.ts].
- Blockers RPC unbounded/unordered/possible duplicates + copy-pasted blocker predicate between `attendance_archive_office` and `attendance_office_archive_blockers` — 15-7 owns these lazy-compiled functions [fenzit-be/supabase/migrations/20260926000006].
- Version-tolerant 42P01 archive/blockers probes never auto-tighten after 15-7 — tracked in the spec's 15-7 note [fenzit-be/test/integration/rls-isolation.integration.spec.ts].
- DONE 2026-09-26: name trim via DTO `@Transform` (whitespace-only rejected 422) [fenzit-be/src/attendance/dto/create-office.dto.ts].

## Deferred from: code review of story-15-4, group 1 BE reverse geocode (2026-09-27)

- `attendance_archive_office` accepts `p_actor_id` but never uses it — no audit trail of who archived an office. Pre-existing 15-3 function shape, copied verbatim by the amendment; an audit column/story would own this.
- Geocoding request sends no `language`/`region` param — `formattedAddress` locale is left to Google's server defaults, so the same pin can render differently across environments. Add alongside any i18n story.
- No cache/dedupe on `GET /places/reverse` — repeated pan-settles around one spot re-hit Google and consume the per-tenant budget (increment happens before the provider call, sibling-consistent). A short-TTL cache keyed on rounded coordinates is the carry-forward.
- Reverse `city` extraction matches only the `locality` component (mirrors the pinned resolve contract) — rural/industrial pins may return null city. A fallback (sublocality/administrative_area) needs a product decision on what "city" means for the address row.

## Deferred from: code review of story-15-4, groups 2–3 fenzo-app (2026-09-27)

- Reverse geocode fires on mount for the default pin (one billed Geocoding call before user intent) — product/budget call; spec pins settle-only reverse.
- Confirm always enabled in add mode — untouched Bengaluru default can be committed without placing a pin — product UX call.
- Map-style hex values hand-synced to palette with no token-pinning test (extend the colors.test.ts convention).
- geolocation.ts contract suite — timeout/permission error classification that useLocateMe's distinct copy depends on.
- Unmount-safety tests for useLocateMe (slow fix resolving after unmount).
- Navigator smoke test rendering RootNavigator's screen registrations (MoreScreen row test covers the navigate target meanwhile).
- useOffices throttle near-boundary tests and retry-after-error assertions.
- Full screen-level test suites for OfficesScreen/OfficeFormScreen/OfficeMapPickerScreen (loading/error/empty states, save flows, 409 handling, archive flow) — deferred in favour of targeted contract tests (15-4 review, decision 3a).

## Deferred from: code review of spec-15-5-backend-weekly-offs-and-holidays.md (2026-09-27)

- **Post-write re-read outside the tenant lock** [src/attendance/weekly-offs.service.ts:95,153,179] — the weekly-off writes respond via an unlocked re-read after the RPC commits; a concurrent owner write can interleave into the response. Tolerable (owner-only, lock-serialised writes, next read correct); the fix means the RPCs return state — an AD-3 contract change. Revisit if Epic 16 shows a real need.
- ~~**Live `attendance_holiday_impact` lost the in-file EPIC 17 extension-point comment**~~ — **FIXED 2026-09-27 (same review): `20260927000006_restore_impact_epic17_comment.sql` re-created the function (body byte-identical to migration 03's fix) with the comment restored; applied and verified live.**
- **15-7 must executable-verify the dormant fan-out SQL** [supabase/migrations/20260927000002_rpc_weekly_off_and_holiday_lifecycle.sql:272-289,375-394] — the holiday notification insert branch (event_type literals, camelCase payload keys, `<tenantId>:<eventType>:<recipientId>:<holidayId>` dedupe) is `to_regclass`-gated until 15-7 creates `attendance_enrolments`, so no test executes it; when 15-7 lands, its journey probe must insert an enrolment, call `attendance_add_holiday`/`attendance_remove_holiday`, and assert the persisted rows against `ATTENDANCE_NOTIFICATION_EVENT_REGISTRY` (import-the-registry style at the DB boundary). Same class: migration-03's display-name fallback queries are first-executed post-15-7.

## Deferred from: 15-6 review — technician nav guard (2026-09-27, user-delegated decision)

- **FE role gate keeping technicians out of the attendance settings surfaces** [fenzo-app MoreScreen.tsx:201 Attendance row; AttendanceHome/AttendanceSettings/AttendanceWeeklyOff/AttendanceHolidays routes] — spec 15-6's AC and matrix row 88 promised "none of the new screens are reachable" with a technician JWT, but no FE role-gating pattern exists anywhere in the app and 15-4's Attendance row on MoreScreen is equally ungated. The BE's owner-only role guard still 403s every attendance endpoint (reads and writes), so no data leaks — a technician tapping through today sees generic load errors. A dedicated nav-guard story owns: gating the MoreScreen Attendance row (and any deep-link-able route) on the owner role, and distinguishing 403 copy from "Check your connection". The spec-15-6 AC wording is corrected to record this deferral (Spec Change Log 8).

## Deferred from: 15-6 review — where "today" comes from (2026-09-27, user decision)

- **The FE mirrors the server's "today" instead of reading it** [fenzo-app/src/hooks/useIstToday.ts] — the AC "today's date from the server, NOT client-local" is met in substance (the FE never uses the device's local date) but not literally: no attendance endpoint returns the server's date, so `useIstToday()` derives the day in IST (UTC+5:30), the product's home timezone. It is exact for every tenant that can exist today — `tenants.timezone` defaults to `Asia/Kolkata` and nothing in the product writes it (a grep of `fenzit-be/src` finds `timezone` only inside two `attendance_today` docblocks, so a non-IST tenant is currently reachable only by direct SQL). **Trigger to revisit:** whichever story first lets a tenant set its timezone — at that point the `attendance_today` value must reach the FE (a `today` field on an existing attendance GET, or a small tenant-context endpoint) and `useIstToday` is replaced by it. User decision 2026-09-27: accept the mirror and record the deferral, over a speculative cross-repo BE change that buys nothing observable today.

## Deferred from: code review of spec-15-6 (2026-09-27, iteration 1 delta re-review)

- **Localization stance in the day picker** [fenzo-app WeeklyOffDayPicker.tsx] — accessible day names come from device-locale `Intl` while the entire app is hardcoded English with no i18n layer; the stance needs an app-wide i18n decision, not a per-component one.
- **Day-letter visual ambiguity** [fenzo-app WeeklyOffDayPicker.tsx] — two S's and two T's with no weekday header row; sighted first-run users must already know the Monday-first convention. Design enhancement (header row or distinct glyphs).
- **HOLIDAY_NAME_MAX parity pin** [fenzo-app holidayFormModel.ts ↔ fenzit-be CreateHolidayDto] — the FE's 80-char cap mirrors the BE DTO by comment only; a cross-repo contract test would catch silent desync.
- **Employees-loading vs genuinely-none conflation** [fenzo-app useOverrideSheet.ts] — the Add-override CTA and sheet copy say "No employees yet" while `useMyProfile` is still loading; needs loading-state plumbing from the profile hook.
- **"Save empty to clear" copy on a never-configured tenant** [fenzo-app WeeklyOffDefaultSection.tsx] — in the never-configured + all-deselected state the copy promises clearing a rule that does not exist, and the save is a no-op PUT; copy refinement.
- **Impact-banner flicker + silent failure** [fenzo-app HolidayImpactNotice.tsx] — the old banner vanishes during the 300ms debounce before the interim state appears, and a failed impact call renders nothing with no retry; minor UX polish.

## Deferred from: device QA + spec-15-8 scoping (2026-09-28) — 15-6 cosmetic nits

- **Edit-holiday sheet helper text shows through the translucent disabled Save button** [fenzo-app HolidayFormSheet] — cosmetic layering; fold into any future HolidayFormSheet touch.
- **Add-holiday sheet shows "Name is required." before any interaction** [fenzo-app holidayFormModel/validate] — validate should gate on `hasTouched` like the weekly-off default form does.
- **Reused SelectTechnicians copy says "Choose who will do the job." in the weekly-off override context** [fenzo-app SelectTechniciansScreen] — needs a context-param for the heading, not a per-caller fork.

(The fourth finding from the same device session — add-mode Sunday-only override unsavable — is NOT deferred: it blocks the 15-8 wizard's weekly-off step and is fixed in spec-15-8 with a pinning test.)

## Deferred from: spec-15-8 review (2026-09-28) — fenzit-be docs, one line

- **api-contracts.md roster prose is wrong** [fenzit-be docs/api-contracts.md:1097] — "Empty until anyone is enrolled (200 [], never 404)" contradicts the shipped `listEnrolments` (returns EVERY tenant technician joined with the access view — `enrolments.service.ts:76-99`); the roster is empty only when the tenant has no technicians. One-line doc fix for the next fenzit-be change to own.

## Deferred from: spec-15-8 device walkthrough (2026-09-28) — fenzit-be docs, field semantics

- **api-contracts.md roster field semantics need one honest paragraph** [fenzit-be docs/api-contracts.md — the "Attendance enrolments" GET section] — the shipped view's `attendance_enabled` is the TENANT MODULE flag (`settings.enabled AND setup_completed_at IS NOT NULL` — false for every row until setup completes), while `attendance_start_date` carries the per-employee enrolment truth UNGATED (`<= today` covers, `> today` upcoming, `null` not enrolled) and `office_id` is null for archived offices. The 15-8 FE misread these (Review Findings #7/#8 in spec-15-8; fixed FE-side — the view's semantics are correct for `/users/me` and 15-10's technician surfaces, so the DB view stays as shipped). The contract doc should state the three fields' exact semantics so no future consumer (15-9 roster UI included) repeats the misread; fold into the same fenzit-be docs change as the :1097 roster-prose fix above.
- **VirtualizedLists nesting warning** [fenzo-app OfficePickerSheet] — FIXED in 15-8 (FlatList → plain map; office lists are hand-scale). If a future sheet needs roster-scale lists, give Sheet a proper bottom-sheet list pattern first (RN warns on VirtualizedList-inside-ScrollView).

## Deferred from: story 15-9 (2026-09-28) — user-approved deferrals + closed items

- **CLOSED — the two api-contracts.md roster-doc items above (:1097 prose + field-semantics paragraph)** — both landed with the 15-9 BE pre-patch (fenzit-be 7db6e03, migration 20260928000001's docs change). No further action.
- **Checked-in-today reassign prefill → FE affordance still deferred (updated 2026-09-29)** — the SERVER rule went LIVE with 16-1/16-2: `attendance_records` now exists, `reassignOffice`'s existing probe self-activates (journey-probed in attendance-check-in-out.integration.spec.ts). Remaining here is only the roster-row affordance: prefill the reassign sheet's effective date to tomorrow + disable today with the note "Already checked in today — this takes effect from tomorrow" (epic story 15.9 AC 3). Fold into 16-4 or the next roster-touching FE story. — FR-6's "already checked in today → the change applies from tomorrow" needs `attendance_records` (Epic 16): no endpoint exposes check-ins today, and the SERVER already owns the adjustment (reassignOffice probes check-ins and bumps effectiveFrom itself). When Epic 16 ships, add the roster row affordance: prefill the reassign sheet's effective date to tomorrow + disable today with the note "Already checked in today — this takes effect from tomorrow" (epic story 15.9 AC 3).
- **"Enable all" bulk control → candidate** (user-approved 2026-09-28 deferral) — FR-2's bulk-enable is served today by per-row toggles; the only sanctioned bulk mechanism is an FE loop over the single-employee PUT (api-contracts). If owner feedback shows the pain (many technicians per tenant), add a bulk action with per-row failure accounting and a partial-success summary — do NOT wait for a bulk API (none is planned).

## Deferred from: story 15-9 full-screen DatePicker (2026-09-28, user direction)

- **Adopt `AttendanceEnrolments/DatePickerScreen` at every remaining date-input site** (user: "we will use this common screen at all the applicable places"). The generic full-screen picker route (react-native-ui-datepicker + navigate-back-with-params) currently serves the 15-9 surfaces. Candidates, each a small mechanical swap of its inline `DatePickerField` expansion for a read-only field + route push (opener gains a `pickedDate` param + return-dispatch): `HolidayFormSheet` (holiday add/edit dates), `OfficeForm` (rule `validFrom`), `WeeklyOffOverrideSheet` (override start), `NewJob` `DateTimeFields` + `Reports` `ReportRangeFields` (these two are date-TIME/range — need a range or datetime mode decision first). Fold into whichever story next touches each surface; do NOT fork a second picker implementation.

## 2026-09-28 — 15-10 walkthrough carry-forwards

- **Suspected pre-existing nested-navigate defect (verify):** the owner empty-state CTA in
  `NotificationsScreen` calls `navigation.navigate('Jobs', { scope: 'today' })` from the ROOT
  stack — the same shape that device-testing proved broken for the technician attendance card
  (a tab route one navigator down is "not handled" from the root stack: "The action 'NAVIGATE'
  with payload … was not handled"). If confirmed, the fix is the same nested-delegate form
  (`navigate('MainTabs', { screen: 'Jobs', params: { scope: 'today' } })`) + typing
  `RootStackParamList.MainTabs` with the delegation shape. Not touched in 15-10 (owner tree is
  out of scope; possibly never exercised on device since the empty state needs zero rows).
- **Android permission rationale on the attendance intro** is the shared job helper's copy
  ("…verify step completion") — accepted for 15-10 (AD-20 forbids changing the job helper). If
  reworded later, thread a message param through `requestLocationPermission` with the job flow
  keeping its current text.
- **history_only end-date copy** needs a disable/end date in the `me/access` (or summary)
  payload if the UX's "Attendance tracking ended on {date}" copy is wanted — a BE contract
  addition, deferred.

## Deferred from: code review of spec-18-1-and-18-2 (2026-09-29 — group 2)

- **E2e raw-SQL dispatcher answers unknown SQL with `{ rows: [] }`** — broken read shapes whose substrings match keep passing; only the supabase `qbFor` path throws. A fail-loud unknown-statement catch is a house-wide fake-harness change across every domain's e2e specs; the substance of the CI-path patch already moved to the real-DB integration spec.
- **~100 lines of fake infrastructure duplicated verbatim across the two attendance e2e specs** (`qbFor`, `baseFacts`, `dispatch`, pg-tx override, JWT helpers) — extract into a shared test util when another domain's e2e spec next touches the harness.
- **CI without real-DB credentials silently skips all `.integration.spec.ts` tests** (`IS_REAL_DB ? it : it.skip` while the jest env setup provides dummies) — the rule/write/grid-SQL checks run only where real dev-DB credentials are exported; wire them into the CI runner env.

## Deferred from: code review of spec-19-1-to-19-3-backend-reminders-and-read-views.md (2026-09-29)

- **tenants.timezone write-side lacks IANA validation** — an invalid stored timezone reaches the new dashboard read (`DashboardFlagReads.readTimezone` and the reminder/dashboard tz casts) and fails the request with a 500; validation of the timezone WRITE path (tenant creation, earlier story) predates this change. Deferred as pre-existing; revisit when tenant-creation validation is touched.

## Deferred from: code review of 20-1-frontend-leave-day-sheet-actions-and-owner-attention (backend phase, 2026-10-01)

- **No non-null `leaveRequestId` assertion anywhere** [fenzit-be src/attendance/day-status.read.ts, day-context.read.ts, day-status-response.model.ts, test/integration/attendance-day-statuses.integration.spec.ts] — the grid's leave-day read now selects the covering `leave_requests.id` and threads it ctx→wire, but every existing test asserts only `null` fixtures; the whole chain could regress to null/absent with no failing suite (verified by the verification-gap reviewer: remove the select or null the mapper and everything still passes). Fix during the story's test phase (after user device confirmation): seed one pending + one approved leave day (the `leaveRequest` helper at test/integration/attendance-day-statuses.integration.spec.ts:171-191 exists), assert `ctx.leaveRequestId` on a leave-covered date, extend the grid-vs-`buildDayContext` parity check to that date, and assert the wire row from `DayStatusesService`.
- **No populated `pendingLeaveRequests` mapping case** [fenzit-be src/users/users.service.ts, test/users.e2e-spec.ts] — the profile's view-column mapping is verified only through the `Number(undefined ?? 0)` fallback; hard-coding 0 in the return object (or mapping the wrong key) keeps all 38 unit tests and the mock e2e green. Fix during the test phase: one `users.service.spec` case with `pending_leave_requests: 3` in the `accessState` row expecting `pendingLeaveRequests: 3`, plus a real-DB leg asserting the view column's definition (distinct-request count, owner-gated, tenant-scoped) against seeded leave rows.
- **Story 20-1 journey/e2e extension** — per the standing rule the QA phase (after device confirmation) extends the permanent attendance journey suite; DB assert after each write. Expected legs: pending full-day leave on a future date → day sheet shows Cancel but no Convert and no Apply; approved half-day → Convert (cancel + re-file) and Cancel; past leave days → no CTAs; cancel-write 409 `LEAVE_NOT_CANCELLABLE` on a raced day → notice + sheet close + refetch; owner count > 0 → strip visible, tap → OwnerLeave pending tab.
- **26 real-DB leave-journey probe failures (pre-existing)** [fenzit-be test/integration/attendance-leave.integration.spec.ts] — all 26 probes fail identically at HEAD (stash-verified before any 20-1 patch); the suite's DI/runtime needs the real-Node run mode (`bun run test:e2e:real`, not bun). Not touched by 20-1; revisit when the leave integration spec is next opened.

## Deferred from: code review of 20-1 FE (fenzo-app delta, 2026-10-01)

- AC 13 owner detail-body redesign rides the 20-1 delta deliberately (user-requested 2026-10 mock work) — recorded in the walkthrough, not a defect.
- AC 12 count-chip hue deviation (leave hue) — deliberate; recorded.
- AC 14 "My month" tab entry stays literal text/badge; the visual redesign is a later story — 20-1's contract is the banner push.
- Test gaps outside 20-1's delta: AuthFlow resend round-trip pairing, OfficeFormScreen archive-dialog gate, ProfileScreen logout-dialog gate, direct unit tests for formatTodaySubtitle/monthChipName/daysInMonth/formatHolidayFullDate, LeaveApplyScreen policy-sheet tests.

## Deferred from: BMAD review of the 20-1 follow-up deltas (BE tiles partition fix + FE two-press confirm, 2026-10-01)

- **The tiles partition is pinned by no test yet** [fenzit-be test/integration/attendance-dashboard.integration.spec.ts] — verification-gap reviewer: today's fixture rows agree under BOTH the old status-list and the new status-set code, so `checkedIn + notCheckedIn + onLeave === tracked` survives a revert silently; `notCheckedIn` is only ever asserted over `not_checked_in_yet` rows (no `weekly_off`, no `holiday`, no rule-7 `absent`, no rule-6 arm on today) and there is no `DashboardService` unit spec (the counting runs for zero tests without a real DB). Fix during the test phase (after user device confirmation of the sum fix): extend the fixture's today legs (rule-7 sub-half-day punch-in/out, weekly_off, holiday, rule-1 status-only override, both rule-6 arms) and assert the partition invariant + `late <= checkedIn`. The spec's own narrative ("(overlaps included)… never a partition") is stale in the same pass.
- **The reminder RPC's same-named `notCheckedInCount` diverges from the tile bucket** [fenzit-be supabase/migrations/20260929000004_attendance_run_reminders.sql] — it keys on raw instants with its own conditions (is_working_day, not adjudicated, not full-day leave, past Start+cutoff): a different question. No test or comment links the two; a later "unification" refactor would be a wrong-question bug. The `dashboard.ts` partition docblock now notes the divergence; revisit the SQL side's comment when the reminders spec next opens.
- **Sheet-level retry press is unpinned** [fenzo-app DayDetailSheetLeave.test.tsx] — under the two-press ruling the mounted stage's confirm is the ONLY remaining press that fires a write (the error-retry), and no sheet-level test ever presses it through `DayDetailSheet`. One press-level pin in the test phase; also the leave write's `dismissible={!saving && !leaveSubmitting}` is pinned only for the correction write (pre-existing gap).
- **Racing preview's already-handled pose accepted without change** [fenzo-app cancel/CancelSheet.tsx] — if the fired write actually lands server-side but its response is lost while the stage's preview GET succeeds, the stage silently swaps the write's error for the neutral "already handled" notice (OK → refetch + close). Truth-restoring posture; accepted as the settled semantics of the two-press flow (recorded so a future story doesn't "fix" it into a stuck-error state).

## Deferred from: code review of the bug-bash 2026-10-02 fixes (session B, 2026-10-02)

- **OTP failed-attempt ladder is not atomic under concurrent verifies** [fenzit-be src/auth/auth.service.ts verifyOtp, src/auth/otp-session-store.ts] — the get → bcrypt.compare → set sequence interleaves between async points, so parallel wrong guesses can share one ladder step and the 5-attempt lockout budget stretches. Low risk pre-launch (single-process in-memory store; send-side rate limit caps request pacing; 10^6 code space), but the honest fix is an atomic `incrementAttempts` primitive on the store (trivial in-memory; needs the real primitive if the store ever goes Redis). Revisit when the OTP store is next touched or when DLT wiring lands (Epic 10). — UPDATE 2026-10-15: Epic 10 shipped (fenzit-be 64597a7, deployed) with the store still the single-process in-memory map; the ladder-atomicity item stays deferred on the same reasoning (low risk pre-launch, send-side pacing caps it) and is now the first thing to fix whenever that store goes Redis.
- **Rule-time `::int` casts in the reminder SQL stay rounding** [fenzit-be supabase/migrations/20260929000004*.sql + 20261002000001] — exact-by-construction today (rule times are written through validated HH:MM inputs; time columns carry no seconds in every row), so the floor() fix scoped to the three seconds-carrying instant conversions. If rule times ever gain seconds (schema allows), the start/end/midpoint gates re-open the same early-fire class — floor those casts in the same pass.
- **F8 withdrawal note (for the record)** — "rejected check-in hides the approved-leave chip" (main bug-bash report, session A F8) does NOT reproduce as a state bug: device repro ×2 by session B shows the leave-list row present at every checkpoint, `today.leaveState` has no rendering consumer in the FE at all, and the API/DB return the row throughout. The sighting was the two-line too-far message pushing the row to the viewport's bottom edge + a mid-relayout uiautomator dump. No FE change made; re-open only if a user-visible repro with a screenshot of the chip actually gone (not below the fold) appears.

## Deferred from: code review of 20-3-frontend-today-tab-punch-button (2026-10-02)

- CLOSED 2026-10-02 (test phase, fenzo-app 72c0988): geofence rungs + 120 s boundary + clock-back fail-open + card copy/segments pinned in attendanceTodayModel.test.ts; TodayScreen hosting gate pinned (access-seeded, PunchSection stubbed) in TodayScreen.test.tsx; numeric officeRadius pass-through pinned in attendanceMe.test.ts. Full suite 2949/2949.
- OPEN: Failed access fetch leaves the punch absent on Today until the next foreground/focus refresh (self-correcting via the access-store lifecycle); a Today-tab shimmer/retry would be new-scope UX.
- OPEN (cosmetic): SHIFT ACTIVE's blue card is the only mockup state never rendered on the device (desk GPS lottery); its copy is byte-pinned in tests and its layout is identical to the verified amber card — catch it the next time someone punches in from inside the fence.

## Deferred from: code review of leave-list batch fix a11564c (2026-10-04)

- OPEN: integration probe 24 (real-DB leave journey) pins list status/cursors but not `workingDays` per row — the service-layer spec (leave-read.service.spec.ts, d45be8f) pins the wiring with real-fact derivation, so the e2e assertion is belt-and-braces. Credentials now work locally, so it is cheap to add next time the journey is touched.
- OPEN (pre-existing, proven at efa7c69): 21 real-DB integration failures across attendance-check-in-out / attendance-day-statuses / attendance-reminders suites — TEST FIXTURES are date/time-sensitive: the day-statuses 15-anchor scaffold collides on some calendar days (anchor-collision throw at seed), and the check-in-out worked-minutes assertion is off-by-one when run at certain clocks. Fix = collision-free anchor derivation + clock-independent assertions.
- OPEN (owner decision, see product-perf-sweep-2026-10-04.md): Render↔Supabase per-query RTT ~300–500ms — dashboard 6.7–8.5s, monthly ~6–7s, day-statuses ~5s are fully batched and pay this tax ~19×. Co-locating Render in ap-south-1 fixes every endpoint with zero code change.
- OPEN (minor): job detail signs attachment URLs per row in parallel (bounded, degrades gracefully) — leave unless attachments per job grow.
- OPEN (from code review of fenzit-app 49ef61f, 2026-10-17): the TrueSheet text-drop workaround lore (definite-height floors + single-TextView recipe) is commented inline across 4 files (InlineError, InlineNotice, AddressPickerSheet, SearchPhaseBody) with no canonical write-up — when @lodev09/react-native-true-sheet upgrades/fixed the indefinite-height measure, nothing marks those floors removable. Settle by: one EXPERIENCE.md/docs section named as the canonical reference, with the inline comments pointing at it (and a upstream-issue link if filed).

- source_plan: `artifacts/implementation-artifacts/plan-edit-customer-be-api.md`
  summary: Tests for PATCH /api/v1/customers/:id (e2e describe + updateCustomer service spec) — written immediately after the user confirms the endpoint works, per the repo's implement→confirm→test rule.
  evidence: Deliberate this-session exclusion (repo test-timing rule; plan Verification "Manual checks"). Verification-gap lens pre-verified the unpinned surface: tenant-filter drop, inverted null/absent patch semantics, removed @Roles, or mutable phone would all regress silently; the updateOffice spec (offices.service.spec.ts:552) and customers.e2e-spec.ts harness are the in-repo templates.

- source_plan: `artifacts/implementation-artifacts/plan-edit-customer-be-api.md`
  summary: Plan AC-1 (updated_at advances when a customer row is updated — the customers_updated_at trigger) is verified only by the one-off live check recorded in the plan; no lasting automated test can fire a Postgres trigger through the mocked Supabase client, so the AC stays permanently unpinned.
  evidence: Surfaced by the 2026-10-17 quick code review of the deferred PATCH test pass — every test resolves canned rows at the Supabase client layer, so the trigger never runs inside jest. Same root cause as the repo-wide CI-has-no-DB gap (real-DB integration tests always skipped, AR-20 family above); a real-DB integration spec for customers (or CI DB enablement) is what settles it.

- source_plan: `artifacts/implementation-artifacts/plan-edit-customer-fe-screen.md`
  summary: RESOLVED (2026-10-17, fenzit-app 098aa55) — Edit-mode tests for the shared AddCustomerScreen (seed mapping from `getById`, diff PATCH via `buildCustomerUpdatePatch`, re-pin block-replacement with explicit nulls, manual-entry clear over a pinned customer, CAP-5 `addressDetails` clear, phone read-only/immutability, empty-diff no-request save, and the CustomerDetail header Edit affordance) — written immediately after the user confirms the flow on device, per the repo's implement→confirm→test rule.
  evidence: Deliberate this-session exclusion (repo test-timing rule; plan Implementation Notes and its "Manual checks" Verification section). The ~25 existing add-flow cases in AddCustomerScreen.test.tsx were left untouched and pin the unchanged add path; the unpinned edit surface (the seed/diff mapping in requestMapping.ts, the edit error-copy map in useCreateCustomer.ts, the load/404 views) is what the follow-up pass covers, mirroring the BE plan's deferred PATCH test entry above.

- source_spec: `plan-picker-screen-redesign.md`
  summary: RESOLVED (2026-10-18) — the pulsing-dot ripple and chip bounce now respect OS reduce-motion (PickerCentrePin).
  evidence: Handled at mount via AccessibilityInfo.isReduceMotionEnabled; a live toggle while the picker is open is not tracked (minor).
- source_spec: `plan-picker-screen-redesign.md`
  summary: `servicesOff` is derived from `errorKind === 'servicesOff'`, so a later non-services locate error could replace it while services are still off.
  evidence: MapPinPickerScreen.tsx derivation dates from baseline 49c2f08; surfaced by the edge-case hunter, not caused by the redesign.
- source_spec: `plan-picker-screen-redesign.md`
  summary: Picker iteration 2026-10-18 deferrals — (a) a quiet locate that lands after the search sheet closed can override a manual drag made meanwhile; (b) a failed quiet locate after Turn on shows its error only behind the sheet; (c) double-tap on the banner's Turn on is unguarded; (d) the chip bounce replays on every drag settle.
  evidence: Small BMAD review of the uncommitted iteration; all narrow windows, none block the flow.

## Deferred from: code review (2026-10-18) — Weekly off screen redesign (no spec)
- Day pills are ~39dp wide on a 360dp phone (below 44dp floor); documented exception in `WeeklyOffDayPicker`, height 56 compensates. Revisit with a two-row layout if testers struggle.
- `WeeklyOffEveryoneBackdrop` uses a fixed `BADGE_END` and window width, not the card/badge measured size; may touch the badge at large font scale, tablets or split-screen. Same applies to the footer `marginRight` in `WeeklyOffCardBackdrop` usage.
- `DatePickerField` announces "Date: …" because the weekly-off field passes no `label`; give it an accessibility-only label prop.
- Edit buttons on override rows all read "Edit" to screen readers (`Button` has no `accessibilityLabel` prop).
- Upcoming panel says "Till then: No day off" when the tenant never configured a default (UI shows Sunday off by default).
- Hard-coded sizes (`PILL_SIZE 56`, avatar 44, clock tile 40) bypass tokens; no spacing/size token exists for them yet.
- iOS has no `accessibilityLiveRegion`; day-count chip updates are not announced on VoiceOver.
- Two near-duplicate formatters (`describeDays` for the wizard, `describeDaysOff` here); consolidate when the wizard is redesigned.

## Deferred from: code review of weekly-off BE fixes R-04 / R-02 (2026-10-18)

- No tests yet for R-04 (service maps hint `ATTENDANCE_EMPLOYEE_NOT_ACTIVE` to 422; real-DB journey step: invited → 422 and no row written; other-tenant id still 404) and R-02 (filter body has no `stack` under `NODE_ENV` development/unset; remove the `k !== 'stack'` filter and stale "dev-only stack" comment in `global-exception.filter.spec.ts`; restore env in `finally`). Write after the user confirms the fixes (CLAUDE.md test timing).
- Overrides already saved for employees who are (or were) invited are not cleaned up; they apply once the person becomes active. Decide whether a backfill/audit is wanted.
- Handled 5xx `HttpException`s are not stack-logged server-side (only unhandled ones are). Pre-existing; the stack used to appear only in the dev body.
- `attendance_set_weekly_off_override` uses `set search_path = public` (no `pg_temp`), same as every other RPC in the repo; harden all RPCs together if wanted.
- Set RPC does two `users` lookups (exists, then active); could be one `select status`. Race-safe under the tenant lock; cosmetic.
- Message "Employee is not active" is generic; the FE may show clearer copy. FE should map 422 `ATTENDANCE_EMPLOYEE_NOT_ACTIVE` (picker already hides invited people).
- R-03 (414 on 200-char id) and R-15 (bodiless DELETE returns 400 before the role check) are untouched by this change.

## Deferred from: code review of weekly-off defect fixes round 3 (2026-10-19)

Scope: app uncommitted (Home pulse/tab bar font caps, holiday save message, technician null-name guard, Home test mock) + BE `d5789d5` (chunked bodiless DELETE parser, shared router options, employee-wise queued-change move) + `d868aa5` (everyone-rule queued-change move). Spec: `test-cases-weekly-off-screen-2026-10-18.md`.

- No real-DB test runs either save RPC (`attendance_set_weekly_off_default` / `_override`): the R-20 move logic, the employee-wise `'{}'` case, a move across two employees, and "no earlier rule" are verified only by hand and API. Suggested: extend the real-DB journey suite (seed `[today,d1){A} [d1,){B}`, save B from d2 > d1, assert `[today,d2){A} [d2,){B}`; repeat with `'{}'`; check a second employee is untouched). Tests deferred by owner decision.
- No test boots `AppModule`/`main.ts` to prove a technician's bodiless DELETE gets 403 through the real guards (checked live by hand after deploy). Also untested: whitespace-only DELETE body (still 400, rare), oversized body on DELETE, DELETE with a non-JSON content type.
- `allowBodilessDelete` leans on Fastify internals (`initialConfig`, `getDefaultJsonParser`) and on running in `onReady` after Nest registers its parser. A Nest/Fastify upgrade could break it silently; the new e2e spec would catch that.
- The queued-move logic is duplicated in two migrations (everyone rule and employee-wise). A future fix must be made twice.
- `HolidayFormSheetFooter` imports `saveFailureMessage` from `weeklyOffModel`; move it to a neutral attendance module if a third caller appears.
- `LABEL_FONT_CAP = 1.3` is repeated in `TodayPulseCard`, `TabBar` and the weekly-off pills; make it one theme token. Font caps by design show text at most 1.3x; the pulse dot offset is a fixed px so it sits slightly high at 200%.
- No FE tests for `TodayPulseCard`/`TabBar` layout, `saveFailureMessage` (offline copy), or the holiday footer banner text; `home-screen.test.tsx` only stubs the pulse.
- Other `ProfileTechnician` consumers (display, avatar initials) still read `.name` unguarded; the source of a null name (BE/DB) is not identified.

## Deferred from: code review of weekly-off test-writing round (2026-10-19)

- Real-DB suites silently skip when env is missing (same pattern as the journey suite); nothing in CI runs `test:e2e:real`. Add a `REQUIRE_REAL_DB` fail-when-skipped switch and a CI job against a throwaway project.
- No non-IST tenant test (e.g. Pacific/Kiritimati) where tenant "today" differs from the UTC date; `createCrew` already takes a `tz`.
- Shared scaffolding (setup, `save`/`ok`/`rows`, beforeEach) is copied across the weekly-off RPC specs; extract a `describeWithCrews` helper. Same for the app tests' `texts`/`find` helpers.
- Override GET/PUT routes have no route-level tests (only DELETE).
- RLS deny-by-default for the weekly-off tables/RPCs (anon/authenticated cannot call) is not asserted.
- TodayPulseCard: checkedIn > tracked (percentage over 100%) and negative counts — needs a product decision on clamping. TabBar: `defaultPrevented`, empty routes, stale index.
- Tests cite defect IDs (R-11, R-20 ...) in titles; restate in plain words or link the spec.
- `useWeeklyOffDefaultForm` still infers never-configured when the server omits `configured` (compat path; remove when sure BE is deployed everywhere).
- Jest "did not exit one second after the test run" in every e2e spec that boots `AppModule` (including the older `attendance-journey` suite); the process lingers ~60 s after the tests finish (17 s of tests, 77 s wall). `--detectOpenHandles` reports nothing and the app already closes its pools/timers in `onModuleDestroy`, so it is probably an idle keep-alive socket. Specs that do not boot the app exit cleanly. Pre-existing and harmless; trace with a handle dump if the slow exit starts to hurt CI.
- Employee search (`filterTechnicians`): a query like `EMP-1` also matches phone numbers by its digits. Confirmed intended by the owner (2026-10-19); keep.

## Deferred from: second code review of weekly-off test-writing round (2026-10-19)

- Patched: post-save re-seed from `fresh.next` now has tests (past date dropped, today-or-later kept).
- Dismissed: NULL or out-of-range elements in `p_days` — the table check `days <@ ARRAY[1..7]` already rejects them (23514); only a NULL array needed the new guard.
- Dismissed: Avatar with a whitespace-only name already shows "?" (initials empty falls back to "?").
- Patched: a stale past `nextView` no longer seeds the days (current rule used), in the load seed and the post-save re-seed.
- Deferred: `IS_REAL_DB` has no non-production URL guard beyond the protected tenant id; no CI wiring (already listed above).

## Deferred from: code review of fenzit-web scripts chunk (2026-10-19)

- Design-system drift check is local only. A hand edit followed by a re-sync to match passes the check. CI cannot see fenzit-app, so this is a known limit. Stated in the standard's open items; revisit if a shared package is added.
- Sync is not atomic on a mid-copy I/O failure (for example a read-only theme folder). The source pre-check covers missing or folder sources only. Fix: copy to temp names, then rename.
- Hashes use raw bytes, so a checkout with CRLF line endings (core.autocrlf) reports changes that were never made. No Windows contributors yet.
- Directory listing order is not sorted, and symlink cycles or broken links in component folders are not handled. Neither occurs in this repo today.
- If a theme file fails at import time in check-design-system.ts, the friendly "missing" messages never print. The entry point is not tested.
- Lock hashes written in uppercase hex are reported as changed. Hand-edited locks only.
- build-tokens.ts and the sync script use cwd-relative paths. They are run through `bun run` from the repo root only.

- source_plan: `artifacts/implementation-artifacts/plan-owner-footer-attendance-nav.md`
  summary: Wizard completion always lands on the setup-only attendance hub; an owner who enters via the new tab banner finishes setup on a page with only setup tiles and must tap back to reach the daily tab.
  evidence: Review finding B6 (blind-hunter). Pre-existing wizard behavior — SetupWizardScreen replaces back to AttendanceHome on completion (out of scope per the plan's non-goal "no wizard changes"); the banner path merely exposes it. A fix would retarget the wizard's completion route (e.g. return to the caller) — a wizard-flow change needing its own decision.

- source_plan: `artifacts/implementation-artifacts/plan-attendance-tabs-home-leave-banner.md`
  summary: The CAP-4 Review routing (`navigate('Attendance', { tab: 'leave' })` from HomeScreen) is asserted by no test until the post-device-confirmation test pass.
  evidence: Verification-gap lens pass 1 (pre-verified) — HomeScreen.test fixtures carry no pendingLeaveRequests so the banner never renders there; the section/banner suites stop at the injected callback. Deferred by the house test-timing rule; named in the plan's Named tests.

- source_plan: `artifacts/implementation-artifacts/plan-attendance-tabs-home-leave-banner.md`
  summary: The tab page's `{ tab }` param seed + consume-then-clear is untested until the post-device-confirmation test pass.
  evidence: Verification-gap lens pass 1 (pre-verified) — the page suite always renders `route={{}}`; deleting the consume effect passes everything. Deferred by the house test-timing rule; named in the plan's Named tests.

- source_plan: `artifacts/implementation-artifacts/plan-attendance-tabs-home-leave-banner.md`
  summary: The Leave segment badge (gate, count, focus refresh) is untested until the post-device-confirmation test pass.
  evidence: Verification-gap lens pass 1 (pre-verified) — profile pinned null in the page suite and the segments() helper cannot see a badge; no SegmentedControl badge coverage exists. Deferred by the house test-timing rule; named in the plan's Named tests.

- source_plan: `artifacts/implementation-artifacts/plan-attendance-tabs-home-leave-banner.md`
  summary: The three leaf screens' `embedded` chrome-drop (header absent, SafeArea edges `[]`) is untested until the post-device-confirmation test pass.
  evidence: Verification-gap lens pass 1 (pre-verified) — page suite stubs the leaves; leaf suites render pushed-mode only; inverting an embedded branch passes every suite. Deferred by the house test-timing rule; added to the plan's Named tests by review pass 1.

- source_plan: `artifacts/implementation-artifacts/plan-attendance-tabs-home-leave-banner.md`
  summary: CLOSED (2026-10-23) — the four test gaps deferred from review pass 1 (Review routing, tab-param seed/consume, badge, leaf embedded chrome) were written in the post-device-confirmation pass after the owner-directed device check; 18 tests across HomeScreen.test, AttendanceTabHomeScreen.test and the three leaf suites; full suite 292/292 green.
  evidence: Plan Implementation Notes (post-device test pass); the device pass itself surfaced a fifth gap (first-run Home banner) which was patched and covered in the same pass.

## Deferred from: code review of plan-attendance-tabs-home-leave-banner (2026-10-23)

- SegmentedControl's `icon` field (added by the attendance-tabs story) renders its glyph with no observer anywhere — deleting `{option.icon}` passes every suite. Decorative with no functional contract; pin it (a segment renders its icon child) when SegmentedControl gets its own suite.
- LeaveReviewBanner's Review button announces a bare "Review" — the deleted 20-1 strip's press target carried `accessibilityLabel` bundling role + count ("Leave requests to review, N request(s)"). Restoring the bundle needs `accessibilityLabel` forwarding on the DS Button (today it forwards only `accessibilityState`/`testID`) — a public-surface DS extension needing its own decision. Meanwhile the count and subtitle texts sit adjacent and focusable.

## Deferred from: code review of the pulse/strip/setup-pending round (2026-10-23)

- source_plan: `artifacts/implementation-artifacts/plan-attendance-tabs-home-leave-banner.md`
  summary: MonthChipStrip's "an extension must not yank the viewport" (the scrolledFor guard on the auto-scroll effect) is unpinnable in react-test-renderer — no scroll observability; verified manually on device (extending past Dec 2027 leaves the viewport put). Pin it if the strip ever gets a scroll-observant harness.
  evidence: Verification-gap lens (Other findings) — removing the guard passes every suite; the requirement is word-of-mouth plus the device pass.
- source_plan: `artifacts/implementation-artifacts/plan-attendance-tabs-home-leave-banner.md`
  summary: TodaysJobsSection's established-dashboard branch pins banner PRESENCE only; the above-title ORDER is pinned solely in HomeScreen's first-run branch. One order assertion in TodaysJobsSection.leave.test closes it.
  evidence: Verification-gap lens (Other findings, pre-verified).
- source_plan: `artifacts/implementation-artifacts/plan-attendance-tabs-home-leave-banner.md`
  summary: LiveTeamPulse renders "Full day" for an on_leave row whose leavePart is absent/unknown — unreachable from the current BE (readApprovedLeaveParts always sets a part); revisit if the leave taxonomy grows a part the FE whitelist doesn't know.
  evidence: Edge-case lens finding, triaged low — display fallback for a BE-impossible state; the normalizer now validates leavePart's shape.

## Deferred from: ponytail-review of fenzit-app de8a11b (2026-10-24)

- source_plan: `artifacts/implementation-artifacts/plan-attendance-tabs-home-leave-banner.md`
  summary: Intermittent jest-worker flake — a native-driver Animated timer leaked by an earlier suite in the shared worker crashes whichever animation-rendering suite runs next (`getNativeTagFromPublicInstance is not a function` + "worker process has failed to exit gracefully"). Seen on __tests__/notifications-screen.test.tsx ("tapping a card navigates…") and earlier on AttendanceHomeScreen's resume-path test; both pass standalone; ~2 of 8 full runs today. The attendance suites are clean (SetupPending's confetti loop is mocked in its own suite).
  evidence: Two full-run failures today, neither reproducible standalone nor in re-runs; the signature ties to TimingAnimation on the native driver. To settle: run `bunx jest --detectOpenHandles __tests__` to name the leaker (suspect: a root __tests__ suite rendering a real Animated splash — App's AnimatedBootSplash warns about act() in the same runs), then disable the native driver or mock the animation there.
  update 2026-10-24 (onboarding/login redesign test round): same flake, wider victim list and two more signatures, every victim green standalone — MapPinPickerScreen.customerPin (same `getNativeTagFromPublicInstance` crash), TechniciansScreen, `__tests__/check-store-downgrade.test.js` (120s suite timeout instead of a crash), and once AuthFlow.routing via `window.dispatchEvent is not a function` (react-test-renderer's uncaught-error reporter itself died — the underlying error is the same leaked-worker pollution, not that suite). 3 consecutive full runs → 3 different victims; the touched auth+onboarding suites were green in every targeted run.

## Deferred from: code review of the onboarding/login redesign (2026-10-24, no-plan review; lenses: blind-hunter, edge-case-hunter, verification-gap, intent-alignment)

- **Intent answer's lifecycle ends at first run — two user-visible faces, one root cause** (medium, needs product decision): (1) "Decide later" is permanent — a skipper's later fresh-number login routes to company setup (intent null ≡ owner), the exact stray-company trap the staff screen was built to prevent; (2) on a shared device the stored intent leaks across people — person A picks staff, completes first run, logs out; person B's brand-new owner number then routes to the not-on-team screen (recoverable via its "Set up new company" escape, but wrong). Clearing INTENT_KEY at completeFirstRun fixes (2) but deepens (1) (a staff person's re-login pre-invite would hit company setup). Owner to decide: re-ask returning team-less logins, per-login picker, clear-on-firstRun, or accept. [Source: src/features/onboarding/useOnboarding.ts INTENT_KEY, src/features/auth/AuthFlow.tsx routeAfterVerify, src/App.tsx gate]

## Deferred from: the Today-page redesign (2026-10-24, designer-mockup round)

- **Real biometric verification on the punch** — the mockup's caption claimed "Biometric & GPS auto-verification enabled", but no biometric exists in the app (no library, no native code; the fingerprint is a decorative icon in PunchButton). Shipped honest copy instead ("GPS-verified check-ins"). Real biometric gating (device-capability check + optional biometric confirm before a punch) needs a native dependency (e.g. react-native-biometrics) and its own story — the mockup's claim stays false until then.
- **"General Shift" chip** — the mockup's shift strip carries a named-shift chip, but no named-shift concept exists anywhere (FE services or BE schema; an office has one implicit shift = its timings). The strip ships times-only. If the product ever grows named/rotating shifts, the summary payload is the natural carrier (additive `shiftName`).

## Deferred from: BMAD no-plan review of the Today/Attendance device rounds (2026-10-24; lenses: edge-case-hunter, verification-gap)

Patched during triage: leave-chrome visibility (error keeps head+apply row; apply door survives an empty history; settled-empty keyed on `loaded` so focus refetches can't flash the chrome; Load-more gated), the punch latch (fresh-fix overturns even under rate-limit-masked locks; midnight day-guard), an inaccurate red-face comment, and a NetInfo fetch `.catch`. Verification gaps below deferred per the test-timing rule (pins land in the post-device-confirmation pass):

- **Status-card latch unverified** — deleting the `latchRef` block and `latchedDistanceM` pass leaves every suite green (reviewer-demonstrated). Cheap close: `punchStatusCard({ latchedDistanceM })` rows in `attendanceTodayModel.test.ts` (stale fix + latch → the confirmed card; no latch → "Getting your location…"). [Source: PunchSection.tsx latchRef, attendanceTodayModel.ts punchStatusCard]
- **Failed-red face / sticky-ready scheme unverified** — `maybeFailed` as a no-op passes everything; no test sets `failed` or asserts a face. Close: one PunchSection render with `message: {tone:'error'}` asserting the READY/ON SHIFT pill disappears. [Source: PunchButton.tsx schemeFor/maybeFailed, PunchSection.tsx failed prop]
- **Today redesign surfaces untested** — connectivity dot states and the schedule card/clipboard SVG. (ShiftStrip/TodayClock removed on owner call 2026-10-24 — the shift-time and clock sections went; nothing to pin.) Close: header/dot render assertions. [Source: technicianApp/components/TodayHeader.tsx, TodayScreen.tsx]
- **History empty-state illustration untested** — no suite mounts HistoryScreen; a throwing HistoryArt or reverted empty state ships undetected. Close: mount-and-assert on the empty list. [Source: HistoryScreen.tsx ListEmptyComponent, components/HistoryArt.tsx]

## Deferred from: fenzit-web landing "Clients" section round (2026-10-25, BMAD UX + ponytail, no-plan feature)

- **Hand-drawn SVG marks stand in for real client logos** — all nine clients (Surya College, Raj Electronics, Crown International, Surya International School, Master Mind, Pearl, Aircool Airconditioners, Fem Pharma, Zuba Spirits) are real businesses that have not supplied logo files. `ClientMarks.tsx` carries original placeholder marks (single ink, currentColor, 48×48) drawn in-house. Swap each for the real brand asset when supplied — drop the SVG from the `MARKS` record in favour of an imported asset; the section layout and marquee are unaffected. Until then the marks are invented, not the businesses' actual brand identity — do not use them anywhere else (print, decks) as if they were the clients' logos. [Source: fenzit-web/src/features/landing/components/ClientMarks.tsx]

## Deferred from: code review of the fenzit-web clients section (2026-10-25; lenses: blind-hunter, edge-case-hunter, verification-gap, intent-alignment)

Patched during triage: `index.html` still said "technicians" in the meta description, keywords, og:description and JSON-LD (the src-only grep sweep missed the root-level file) — replaced with the employee vocabulary; the marquee's `overflow: hidden` clipped card shadows at the strip edges — added `padding-block`/negative-margin room; `router.test.tsx`'s home-route test now asserts the clients heading, so unmounting the section from `HomePage` can no longer ship green.

- **Marquee auto-play has no keyboard/touch pause control** — hover pauses the strip and `prefers-reduced-motion` gets the static grid, but a keyboard-only or touch user who wants the motion stopped has neither (nothing inside the strip is focusable, so `:focus-within` is a no-op today). Close it if the section ever grows interactive content: a visible pause control or a `focus-within` pause on a focusable wrapper. WCAG 2.2.2 polish, low. [Source: fenzit-web/src/features/landing/components/Clients.module.css]

- **Features preview stepper: label centres don't sit over their route pins** — the three step labels use `space-between` (left label leads, right label trails) while ProgressArt's pins sit at 4% / 50% / 96% of the track, so only the middle pair is exact; the outer pairs miss by ~13px desktop / ~20px mobile. Centring the outer labels over their pins would overflow the container at narrow widths, so a real fix is a stepper-convention decision (lead/trail labels with end pins pulled to the true edges, or pinned absolute labels with a min-width floor). Not a regression of this round. [Source: fenzit-web/src/features/landing/components/Features.module.css .steps, FeatureArt.tsx ProgressArt]
- **Icon first-line centring hard-codes the body line-height** — `Audience.module.css` and `Faq.module.css` compute icon top margins with `calc((1.55 * 1rem - <icon>px) / 2)`, duplicating the raw `1.55` from `global.css` body (the token scale's `--leading-normal` is 1.5, a different value). If the body line-height or base size ever changes, both centring rules drift silently. Close by adding a body line-height token to the design system in `fenzit-app` and running `bun run sync:design-system`. [Source: fenzit-web/src/features/landing/components/Audience.module.css, Faq.module.css]

## Deferred from: fenzit-web SEO fundamentals (2026-10-25, research + build, no-plan)

- **www → apex redirect — resolved same day via the Cloudflare API** — `www.fenzit.com` is now a proxied CNAME to the apex plus a 301 rule in the zone's `http_request_dynamic_redirect` ruleset (`redirect_www_to_apex`, path + query preserved). Verified live: www URLs 301 to the apex and land 200 (public resolvers 1.1.1.1/8.8.8.8 serve the record; local resolvers may hold the old NXDOMAIN until their negative TTL clears). [Source: Cloudflare zone fenzit.com, DNS record de834fa7, ruleset 793fb388]
- **Search-engine verification and sitemap submission — closed 2026-10-25** — the GSC Domain property was already verified (two google-site-verification TXT records found on the zone), and the user submitted `https://fenzit.com/sitemap.xml`: Search Console reports Status Success with 2 pages discovered, same day. Remaining optional: a Bing Webmaster Tools account for reports (Bing itself already has both URLs — IndexNow submission accepted 202 on 2026-10-25, key file `public/1ab029a21efacc61c5c73a8f5ca4726c.txt`, fenzit-web 386d8b8). Also UI-only and user-side: GSC "Request indexing" for the two URLs (the Search Console API cannot request indexing). [Source: GSC Sitemaps report screenshot, 2026-10-25; fenzit-web/README.md SEO section; api.indexnow.org response]
- **FAQPage / SoftwareApplication structured data deliberately not added** — FAQ rich results were fully removed from Google Search (May 2026) and SoftwareApplication needs `offers` + `aggregateRating`/`review` to qualify, which a pre-launch product cannot honestly supply. Revisit both after launch if ratings exist. Research: Google Search Central, checked 2026-10-25. [Source: fenzit-web/index.html JSON-LD]
- **Home `<title>` "| Coming Soon" suffix — resolved same day** — the user confirmed the site is live, so the suffix came off (`Fenzit — Jobs, Attendance and Leave Software`). "Launching 2026." stays in the meta/og/twitter descriptions for now: the product itself is still pre-launch with early access open, and it dates the snippet usefully; drop those three strings in `index.html` whenever the wording should go fully live. The 216-char meta description will still truncate in SERPs; same call. [Source: fenzit-web/index.html]
- **Intended tests for the SEO + pages rounds — status update 2026-10-25 (all closed)** — the head-building logic moved to `scripts/lib/page-head.ts` with its own suite (per-page heads, noindex shells, exactly-once guards, ld+json + speculationrules validation, sitemap shape), and `router.test.tsx` now covers every public route's heading and document title, the footer's seven links, and the qualified header anchors — 404 tests green. Remaining unautomatable in-repo: the 404-shell body (a noindex shell rendering the not-found page) and the edge-only slash redirects — re-probe with `wrangler dev` when wrangler.jsonc changes. [Source: fenzit-web/scripts/lib/page-head.test.ts, src/app/router.test.tsx, wrangler.jsonc]

## Deferred from: fenzit-app weekly-off wizard gate fix QA round (2026-10-26, device QA on the chained-schedule flow)

- **Editing a mid-chain weekly-off hop silently supersedes every later hop — CLOSED SAME DAY (2026-10-26, user approved the guard)** — the save RPC owns everything from its effective date onward, so a mid-chain edit dropped later queued rules without a word. Fixed in the same uncommitted set as the gate fix: `useWeeklyOffDefaultForm` exposes `supersededHops` (queued rows strictly after the working effective date), and Save raises `WeeklyOffReplaceConfirm` — the house ConfirmDialog in plain English ("Remove upcoming changes?", each date + days listed, "Save anyway" / "Go back") — only when that list is non-empty; an edit with nothing queued behind it saves straight through. Device-verified both ways: Go back leaves the DB untouched; Save anyway supersedes with explicit consent. [Source: fenzit-app/src/features/attendance/settings/useWeeklyOffDefaultForm.ts, WeeklyOffReplaceConfirm.tsx, WeeklyOffScreen.tsx]

## Deferred from: admin user management spec (2026-10-26, analysis + confirmed decisions)

- **The production staff console (web admin page + staff API) is parked, not dropped** — the spec `admin-user-management-spec.md` holds four product-owner decisions (owners+technicians searchable, exact phone match, soft+hard delete, owner hard-delete wipes the company with audit rows left intact) and a verified DB-impact analysis (drop 3 audit_log FKs, two SECURITY DEFINER functions, no schema otherwise). The immediate need — QA cleanup of self-created test users — ships instead as the owner-only super CLI (`fenzit-be/scripts/super.tsx`), which deliberately bypasses the API layer and is never shipped. Revive the spec when fenzit staff (not the owner) need user management in production.

## Deferred from: code review (2026-10-26) — super CLI interactive UI redesign + purge plan tests

- Behavioral surface of the super CLI is untested — the plan tests pin structural invariants (delete order, snapshot hygiene), but role scoping (owner vs technician vs standalone), the staff-refusal rails, dry-run/`--apply` gating, and the backup/restore lifecycle have no tests. They need DB-backed test infrastructure (the same gap as the AR-20 RLS suite); per the repo test-timing rule they follow the user's confirmation that the tool works. [fenzit-be scripts/super/]
- Headless vs interactive command logic is duplicated — `FlagView` re-implements `runFlag`'s resolve/already-set/last-staff/apply sequence and `resolveTarget` duplicates `preparePurge`'s staff refusal, so behavior changes must land in two places. Post-commit refactor candidate once the tool is proven. [fenzit-be scripts/super.tsx, scripts/super/interactive.tsx]

## Deferred from: BMAD code review round 3 (2026-10-27) — whois v3 dossier

- REPEATABLE READ snapshot wrapping backup + delete — concurrent writes during the confirm window would be deleted but unbacked; single-operator tool, architectural fix deferred.
- Flag-flip TOCTOU — `SELECT ... FOR UPDATE` before flag flips; single-operator, low risk.
- Workflow template step labels in the jobs table — current_step shows the raw key; the `workflow_templates` join (label + requires_photo/signature) is future work.
- listBackups parses every backup JSON in full per render — fine at current volumes; move row counts into meta if backups grow.
- Test files sit outside the strict typecheck (`bun:test` types would need @types/bun); they run under `test:super` on pre-push.
- Stamped dates show MM-DD HH:MM (year dropped) — columns tuned for 80 cols; revisit if multi-year history matters.

## Deferred from: web-admin-console BMAD review (2026-10-26) — both repos

- Two-admin demote race — two platform admins demoting each other concurrently can leave zero staff; recovery exists via the super CLI's promote. Single-operator; revisit if staff count grows. [fenzit-be src/admin/admin.service.ts]
- Caller-authority TOCTOU — a demoted admin whose JWT was read before the demotion can still flip one flag; same class as the super-CLI finding. [fenzit-be src/admin]
- Looked-up phone numbers land in request logs — GET lookup carries the phone in the URL and the logging interceptor records the full URL (Grafana). Pre-launch staff-only; fix later via log redaction for this route or a POST-based lookup. [fenzit-be logging.interceptor.ts, fenzit-web SearchForm]
- Dossier logic now exists twice — super-CLI whois (scripts/super/core.ts) and the API port (src/admin/admin-dossier.ts) share queries/parsePhone by copy, not import; they can drift (e.g. phone formats). Merge after both are proven. [fenzit-be]
- Grouped count queries degrade as a group — one drifted table zeroes sibling totals in webCounts/attCounts (CLI-parity); split per-table only if drift ever happens. [fenzit-be src/admin/admin-dossier.ts]
- Company section hidden from staff who also own a company — consoleRole resolves dual-role to staff only; inspect covers their company via the dossier. Intended per spec decision 7; revisit on request.
- Me-page attendance copy says "may not be enabled for you yet" for any failure incl. network — copy nicety only. [fenzit-web AdminMePage]

## Deferred from: web-admin-console round 2 (2026-10-27)

- Staff dossier drill-downs — audit/notifications/activity/jobs sections stay capped at 5–8 rows; full lists need cursor support in (or alongside) the lookup endpoint. Same summary→view-all pattern as the owner pages. [fenzit-be lookup, fenzit-web DossierSections]
- Jobs drill-down shows the first 25 of each timeline (merged four scopes client-side) — a dedicated owner "all jobs" cursor endpoint replaces the merge when job counts grow. [fenzit-be jobs list, fenzit-web AdminJobsPage]
- Employees/holidays lists are unpaginated (bounded today) — revisit if teams pass ~100.
- Country-code selector loads the public country-codes list per search page load — fine now; cache in the loader data or sessionStorage if it feels slow.

## Deferred from: code review (2026-10-28) — fenzit-web DialCodeSelect compact + SearchForm one-line layout

Done in this change: the wrong "full number" copy and sample numbers (placeholders now "Numbers only"; login placeholder "Email or phone number"); the busy state with no reason (status line says why); the Search button stacking on phones (grid stretch below 600px, beside the inputs from 600px); the compact labels that could not tell shared dial codes apart ("US +1" with a full-name tooltip); the inaccurate tooltip and header comments; the India-only sign-in sentence reworded in plain English; tests added (DialCodeSelect both modes; SearchForm idle/busy/status/placeholder); docs added to `docs/repos/fenzit-web/standards.md`.

Still open:
- Browser check at 360px and 1280px: the local backend on port 3000 does not allow requests from `http://localhost:5173` (CORS), so the admin pages cannot load in a browser. Needs an allowed origin in the local backend config, then a measured check of the search row (alignment of select, input and button tops; no horizontal scroll).
- Shared dial codes snap back in the closed control: the select value is the dial code, so choosing a second +1 country re-selects the first. Pre-existing in default mode too. Fix needs the ISO code tracked as its own state. Same-code searches still post the same number, so the search result is not affected.
- India-first defaults: `DEFAULT_DIAL_CODE` is +91, the fallback list is India alone, and sign-in is phone-by-+91 only (backend rule in fenzit-be). Copy is now neutral on screens we control; the default country, the fallback list and the sign-in rule are product decisions.
- Compact labels show ISO codes, not country names. Product may prefer country names; a longer label needs a wider select.

### Review follow-ups left open after the push (fenzit-web 9c64f2f, 2026-10-28)

- Typing "+91" or "91" in the number field after picking +91 joins to "+91+91…"; the backend returns 400 and the page says "That number does not look right". Fix in the shared loader helper, not in the form. Reason: needs a rule for numbers that start with 91 in other countries.
- Submitting an empty number shows the busy state, then no result, with no message. Add a client-side "Enter a number" message.
- Admin loaders (`adminAccountLoader.ts`, `adminInspectLoader.ts`): the country list has no timeout, no shape filter and no "+91 must be present" check, unlike `countryCodes.ts`. One shared helper for both loaders would fix this and the duplicated `phoneFromParams`.
- Shared dial codes snap back in the closed control (pre-existing; see earlier entry).
- Focus: when Busy turns on while the number or country field has focus, it becomes disabled and focus drops. Move focus to the status line or keep the field enabled.
- Breakpoint: the 600px search-row breakpoint is not one of the layout tokens (standards §5 uses 768px). Either move to 768px or record the exception here.
- Form width: `.form` is 640px, wider than the 480px content max, with no stated reason.
- First search: the skeleton does not show on the first lookup (`hasQuery` is false while data is idle).
- Three busy signals at once (button label, status line, skeleton title). Pick one or link the button to its reason with `describedBy`.
- Login: `LOGIN_COUNTRY_CODES` lists India only, and `PHONE_HINT` reads as a general format. Needs a product call on the sign-in rule (backend restricts to +91).
- Not-found notice prints the raw number ("+919876543210") instead of the formatted shape.
- Browser layout check at 360/390/768/1280 is still open; the local backend CORS setting blocked the admin pages earlier. Now testable on the live site.
- Contact requests (`POST /api/v1/contact-requests`) have no rate limit, and every call adds a row. Anyone can fill the table with personal data. Early-access has the same gap. Needs a throttle on both routes, which means a new package: ask before adding it.
- Contact requests: a lone UTF-16 surrogate (for example "\uD800") passes both the DTO and the browser check, then fails in Postgres as a 500. Fix in fenzit-be's contact DTO (reject unpaired surrogates) in the next backend change.
- Contact requests: no component tests yet for ContactForms, CallBack or useContactSubmission (error clears on edit, focus moves on success, double submit is blocked). Add them after the user confirms the forms work.

## Deferred from: code review of SPEC-play-privacy-compliance (2026-11-03)

- DONE 2026-11-03 — the owner confirmed the flows on device, so the test-timing hold lifted: MoreScreen delete-flow tests (success signs out, failure keeps the dialog with the retry line, admin vs employee copy, legal rows open the config URLs), PhoneScreen consent-phrase taps, `openWebPage` cases in linking.test.ts, and a new ProfileScreen test (the technician surface that had shipped without the rows). fenzit-app 394a4b3. 305 suites / 3947 tests green.
- DONE 2026-11-03 — `source` column added (migration add_source_to_account_deletion_requests, default 'web', check constraint web|app), BE files 'web' from the public flow and 'app' from the JWT flow (fenzit-be 39c72b1), the admin queue shows "asked from the app / website" (fenzit-web ba1c31b).

- source_plan: `artifacts/implementation-artifacts/spec-web-android-launch.md`
  summary: DONE 2026-11-07 — the dead early-access endpoint is removed and the table dropped: fenzit-be 033fa14 (module deleted, normalizePhone moved verbatim to src/common/utils/normalize-phone.ts, Render deploy green, live endpoint 404s while contact-requests still 202s) and migration 20261107000001 applied via Supabase MCP (recorded as supabase_migrations version 20261107043842; the repo file's `drop table if exists` is idempotent, so any later `db push` of 20261107000001 no-ops safely).
  evidence: Data check 2026-11-07 found 0 rows in prod and dev (see below), so removal loses nothing. Code review lenses over the diff: no findings.
- source_plan: `artifacts/implementation-artifacts/spec-web-android-launch.md`
  summary: DONE 2026-11-07 — fenzit-be f775182: both branches pinned in create-contact-request.dto.spec.ts through the real plainToInstance+validate pipeline; the verification-gap lens mutation-tested them (breaking either branch fails exactly its new test). 1922 tests green.
  evidence: /bmad-code-review verification-gap lens on fenzit-be 033fa14 (2026-11-07).
- source_plan: `artifacts/implementation-artifacts/spec-web-android-launch.md`
  summary: DONE 2026-11-07 — fenzit-web 59af523: scan tile on the #get-app panel — 96px QR of the Play listing (committed SVG asset generated with node-qrcode, no new dependency), 'Scan to install on your phone.' caption, desktop/tablet only (768px+) per Sally's call; spines amended.
  evidence: Sally design assumption — needs a generated asset for a desktop-only convenience; revisit if owners ask for it.

## Deferred from: code review of spec-web-android-launch.md (2026-11-07)

- source_plan: `artifacts/implementation-artifacts/spec-web-android-launch.md`
  summary: DONE 2026-11-07 — fenzit-web 59af523: (a) router.call-back.test.tsx submits the call-back form at "/" through the real routes table and asserts the contact-requests wire contract, (b) forbidden-copy invariants over PUBLIC_PAGES meta, the index.html template (JSON-LD stays 'Web, Android'), llms.txt and every prerendered page (entry-server.test.tsx), (c) the two flaky home finders now get 3s. 477 tests green.
  evidence: Code-review verification-gap lens (2026-11-07); deferred by the repo's test-timing rule (implement → user confirms → tests).
- source_plan: `artifacts/implementation-artifacts/spec-web-android-launch.md`
  summary: Stale cached home pages (pre-deploy HTML) can still post the removed early-access form to "/", which callBackAction now records as a call_back lead — a few mislabeled rows in the staff queue during the cache-purge window after deploy; accepted, no guard.
  evidence: Code-review deletion lens (2026-11-07), low; a permanent 410-style guard for a transient window adds a branch nobody demonstrated a need for. Rows are human-reviewable in the queue.


## Deferred from: code review of staff bulk customer import backend (2026-11-08)

- Geocode budget is per API instance, not global: with N instances a staff user can make up to N × 60 forward-geocode calls a minute. Accepted for one instance (decided 2026-11-08). Needs a shared counter before scale-out; a DB counter would be a new RPC, so it needs a deliberate choice first.
- A run that dies after its claim is taken but before its answer is stored is re-run after 10 minutes. The re-run updates saved rows, but writes a second batch row and audit entry.
- Concurrent insert of the same phone between validate and insert reports the row as failed (PHONE_TAKEN_DURING_IMPORT) rather than updating it. Rare; message to be clearer.
- Duplicate phone in one sheet marks every copy invalid; the message does not say why. Deliberate under the sheet-wide rule; copy only.
- Excel can drop a leading zero from a numeric phone cell. Harmless for 10-digit Indian numbers; to be noted in the staff format guide.
- Test coverage for buildDossier companyId mapping, the stable hash, the claim heartbeat and the batch status waits for the user's confirmation of the features (test-timing rule).

Resolved 2026-11-08 (decided, applied): stale pin cleared on address change (no coordinates given); batch status column (running / completed); actor_user_id becomes NULL on staff delete (ON DELETE SET NULL, migrations 20261107000015 and 20261107000016); trunk 0 after a dial code is stripped.

## Deferred from: BMAD code review of staff bulk customer import backend (2026-11-08)

Fixed in this change: the hourly idempotency cleanup deleted finished import answers after 24 hours. Migration 20261108000001 excludes the import scope, so the answer is kept for good as the code and tests assume.

Open, from the review (not fixed in this change):
- Stale takeover can overwrite a just-finished answer: takeOver filters on age, not on "still unfinished", so a run that completes between read and takeover is re-run and its stored answer overwritten. Needs an extra filter on response_body (medium).
- Audit entry lost on failure: writeAudit logs and returns, and the answer is stored, so a replay never writes it again. Needs a retry path or a reconciliation job (medium).
- Final batch refresh failure leaves the batch `running` after the run returns completed. No refresh follows the last one (medium).
- City, state or pincode change keeps the old pin, because only the address string is compared. Decide whether a change to any location field clears a pin with no coordinates (medium).
- Coordinates in the commit body are not checked against the forward-geocode refusal (partial match, APPROXIMATE). The refusal only guards the lookup endpoint. Decide whether the commit path needs the same guard (medium).
- lat=0 and lng=0 from a spreadsheet filler cell are stored as a real pin with no flag. A product decision; the test pins current behaviour (medium).
- Trunk-0 strip applies to every dial code, including Italy where the 0 is kept (medium). Limit by country or flag.
- No test for the partial_match and APPROXIMATE refusal in google-places.provider.ts; add when the features are confirmed (test-timing rule).
- A run that goes more than 10 minutes without a refresh can be overtaken, and the original run's row writes are not fenced by claimToken (low).
- An orphan batch row can remain if the batch insert commits but the response is lost (low).
- Strict string compare on the address: a case or spacing change clears a good pin (low).
- update-customer.dto.ts still hardcodes 120 instead of CUSTOMER_NAME_MAX (low, drift only).
- Numeric phone with a dropped leading 0 (9 digits after +91) passes validation (low).
- Lone surrogate in a name passes the code-point check and may fail at save (low, inferred, not run).
- Any FK error 23503 on insert maps to PHONE_UNKNOWN_COUNTRY_CODE, including a tenant FK failure (low).
- Refused partial match looks the same as ZERO_RESULTS to staff; only results[0] is checked (low).
- Geocode budget is spent before the blank-street short-circuit (low).
- Pre-existing lint errors (same at HEAD) in import-commit.replay.qa.spec.ts, import-rows.model.ts, places.service.geocode.spec.ts and places.service.ts (no-base-to-string on cause). Not from this change; fix in a lint pass.

## Deferred from: code review of geocode fallback and Fetch all locations (2026-11-08)

- The customer name is now sent to Google as part of the lookup text. Decision made with the user (name first, then street and state). Recorded here as a privacy disclosure to Google; revisit if the DPA or privacy notice does not cover it.
- No cancel button for Fetch all. A run continues until its lookups finish or stop with an error; leaving the page does not stop it (the 429 wait cannot be aborted).
- A second 429 in the same run shows the rate-limit message per row, but the run does not pause the other rows.
- If the first lookup finds nothing and the retry fails, the server answers 502, not the not-found shape.
- Shared module-level not-found objects (google-places.provider.ts, places.service.ts) are returned by reference. Harmless today; a fresh object per call would remove the risk.
- Mock provider failure sentinel and fixture matching compare the whole query, so a name in front of the sentinel no longer triggers the simulated failure. Test harness only.
- Fetch all reads the sheet as it was when the run started for the addresses it looks up. An address edited during the run is looked up with the old text.

## Deferred from: code review of story 21-3 (2026-11-11)

- Tests for the download page's three platform branches, the iPhone heading, the App Store conditional, the admin index row hrefs, blurb coverage, the chip name, and the sidebar landing state. Wait for owner confirmation (test timing rule).
- Download and admin layout at 360 to 1280 px, `100dvh`, safe-area insets, and phone gutter bleed on the index rows. Needs a device check (story 21-3 AC 8).
- Commit 1ea2e7f in fenzit-web bundled a `ForceUpdateFields.module.css` style change that its message does not mention. Not rewritten without consent.
- Sidebar first-section highlight on the admin landing has no test and is a visual choice to confirm.

## Deferred from: code review of story 21-2 (2026-11-11)

- **Invite request waits on the SMS provider** — `inviteMember` awaits `sendInviteSms`, so each invite HTTP call includes the provider timeout. [Source: src/auth/auth.service.ts]
- **429 has no Retry-After** — the window is a rolling 60 minutes, so the earliest retry time can be computed. [Source: src/auth/invite-sms/invite-sms-resend.service.ts]
- **Resend does not re-check status at send time** — a person who joins between the `invited` check and the send still gets the text. [Source: src/auth/invite-sms/invite-sms-resend.service.ts] **Addressed 2026-11-17:** the shared send path now re-checks the membership status right before sending (`skipped_active`); the residual window is the gap between that select and the provider call, which cannot be closed against an external vendor.
- **Logger object in the stack position** — `logger.error('...', { error })` is a codebase-wide pattern; the Supabase error may print poorly. [Source: src/auth/invite-sms/invite-sms.service.ts]
- **Audit foreign key is ON DELETE RESTRICT** — a future hard delete of a texted membership will fail; check removal flows before any hard delete. [Source: supabase/migrations/20261111000001_invite_sms_audit_and_counter.sql]

## Deferred from: BMAD code review of the invite SMS go-live flip (2026-11-17)

- **Named guard tests (write after the owner confirms the live SMS)** — (1) guard fires on an active/removed/missing membership: no provider call, no counter row, audit `skipped_active`, returns `skipped_active`; (2) guard DB read error: audit `failed`, no provider call; (3) the guard runs before the cap reserve and the company lookup (a skip consumes no slot); (4) the guard's `eq('user_id', …)`/`eq('tenant_id', …)` arguments pin tenant scoping. [Source: src/auth/invite-sms/invite-sms.service.ts status guard]
- **Guard-read DB failure is audited as generic `failed`** — a vendor rejection and a status-guard read blip are indistinguishable in the audit outcome; the log level (error vs warn) is the only trace. Acceptable; a dedicated outcome would need another migration. [Source: src/auth/invite-sms/invite-sms.service.ts]
- **Hard-deleted membership loses its skip-audit row** — if the membership row is deleted between invite and send, the audit insert violates the ON DELETE RESTRICT FK and is swallowed, so the outcome is lost. Extends the existing FK note below; an audit row cannot exist without its FK target. [Source: supabase/migrations/20261111000001_invite_sms_audit_and_counter.sql]
- **`fitFirstName` has no tests at all** — it now feeds the live DLT variable `##employee##`; the story 21-1 test list (Devanagari, 12/13-character cuts, emoji, single letter) was never written. Also named: a test pinning `INVITE_SMS_APPROVED_COPY`'s variable names (`employee`/`company`/`url`) and the rendered length against the fixed URL. [Source: src/auth/invite-sms/invite-sms-text.ts]
- **No real-DB integration test for the audit outcomes** — the widened `skipped_active` CHECK was verified live via MCP on 2026-11-17 (insert inside a rolled-back transaction), but no durable test inserts each of the five outcomes. [Source: supabase/migrations/20261117000001_invite_sms_audit_skipped_active.sql]
- **Owner-app copy for `skipped_active`** — the shipped app renders the value as no status line (safe); honest copy ("Already joined, no SMS was needed") belongs in a later FE change. [Source: fenzit-app src/features/technicians/inviteSms.ts]

## Deferred from: BMAD code review of the resend copy split (2026-11-17)

- **`INVITE_NOT_PENDING` is status-agnostic; the app copy asserts "already joined"** — the backend 409s for any non-`invited` status, so a removed member (only reachable via a race: Resend is offered only on invited rows) would be told they "already joined". Realistic app path makes the copy true; if it ever matters, the owning fix is BE-first: 404 removed members, or a distinct code per status. Also note the BE spec's it.each tests a `suspended` status the schema cannot produce. [Source: fenzit-be src/auth/invite-sms/invite-sms-resend.service.ts:90, invite-sms-resend.service.spec.ts:161]
- **Web admin resend errors show generic copy** — `fenzit-web`'s `errorMessages.ts` has none of the invite codes (`INVITE_NOT_PENDING`, `INVITE_NOT_FOUND`, `INVITE_SMS_LIMIT_REACHED`, `NOT_COMPANY_ADMIN`), so a failed web resend reads "try again" with no reason. Add the four codes to `MESSAGES_BY_CODE`. [Source: fenzit-web src/utils/errorMessages.ts, adminBrowseLoaders.ts resend intent]
- **No roster refresh after a joined-refusal** — when Resend 409s because the person joined, the hook gives the caller no signal to refetch, so the list keeps showing them as pending until a manual reload; a later change should let the hook report the joined state to the list. [Source: fenzit-app src/features/technicians/useResendInviteSms.ts]
- **Release note due at the next app release** — the resend error copy changed (joined-refusal now says why); it is a user-visible change and belongs in `release-notes/<version>.txt`. [Source: fenzit-app release-notes/]

## Deferred from: the invite SMS go-live flip (2026-11-17)

- **2-part SMS for long values** — the approved DLT copy dropped the planned 160-character guarantee: with a 12-character name and a 20-character company the message renders at 170 characters (2 SMS credits). Typical values stay within one part. The template is frozen; a shorter re-registration would be a new DLT template. [Source: src/common/constants/sms-templates.ts T-INVITE comment]
- **Role word gone from the SMS** — the approved copy has no `##role##` variable, so an admin or viewer invite also reads "as an Employee" (owner accepted 2026-11-17). If that ever needs to change, it needs a fresh DLT template registration per role or a longer single template. [Source: artifacts/specs/spec-invite-sms-download-link/SPEC.md]

## Deferred from: code review (2026-11-12, camera/face-detector removal)

- Camera permission "never ask again" on Android shows the generic camera-permission message with no route to Settings. Pre-existing in the shared takePhoto path (photoPicker.ts), not introduced by the removal. Fix in the shared picker when the permission copy is next touched.
- Employee row phone: the full number is on one line (numberOfLines=1), so a narrow screen or large text size can cut the tail with an ellipsis. Layout decision: wrap it or keep one line. (Code review 2026-11-12.)
- Hook-level test missing for the avatar "Take photo" wiring: useAvatarUpload.changePhoto should be tested to pass cameraType 'front' and 512 px bounds. The picker-level tests are in photoPicker.frontCamera.test.ts. (Code review 2026-11-12.)

## Deferred from: BMAD code review of epic 22 backend (2026-11-13)

Full epic-22 BE scope (stories 1-6 + the uncommitted GET /users/me profile-flags change). Four review layers; 12 patch findings fixed in the same-day fix pass (build break, owner edit fields customer/skill/service location, employee-edit lock moved into the DB, phantom-null edit alerts, cancelled jobs in time-to-decision, 404-vs-500 on missing job, actorName on the audit trail, reason trim/omit, 422-before-409 order, unmapped isEmployeeCreator error, job-settings 400 guard, stale notification comment, rejection list total). The items below were NOT fixed — recorded for a deliberate call:

Decision needed (user call, not patched):
- Reports catalogue narrowing: story 6 ships only headline counts, pipeline and per-employee breakdown plus approval-queue filters — the SPEC's reports-dashboard.md also lists per-day trend series ("jobs created per day by creator type", "approval decisions per day"), employee/job-type filters on /job-reports/owner, and "edits so far" on queue items. Either accept the narrowing (this entry is the record) or the reports surface owes these fields later. [Source: src/job-reports/job-reports.service.ts, approval-queue.service.ts]
- No all-time pending/rejected count for mobile (CAP-9): jobCounts is today/upcoming/overdue only and the employee report's pending/rejected are 30-day-window scoped, so a 35-day-old pending job appears in the queue and history but in no count. Where the all-time count should live (new jobCounts keys vs unbounded report field) is a product/shape call. [Source: src/users/users.service.ts getJobCounts; job-reports.service.ts]
- Creator access after removal/reassignment: approving a pending job does not revalidate the creator's membership (a removed employee's approved job is invisible to them until reassigned), and detail visibility is technician_id-only, so reassignment cuts the original creator off entirely while the state table still lists "Creator" under Assigned. Options: auto-reject on removal, or creator keeps read access after decision. [Source: 20261112000003_owner_decides_pending_jobs.sql; src/jobs/jobs.service.ts]
- VIEWER role sees rejected jobs and rejection reasons in history (viewer holds job.read_all; the state table lists pending/rejected as creator+owner only). Accept as "viewer is on the owner side" or filter for non-admin/non-creator callers. [Source: src/common/permissions/permissions.ts; src/jobs/jobs.service.ts]
- Profile jobsScope=all includes pending jobs while GET /jobs history/upcoming exclude them. Rejected there is correct (CAP-7); pending is an unrecorded choice — keep and document, or exclude for consistency. [Source: src/users/users.service.ts listProfileJobs]

Deferred (accepted trade-offs):
- Idempotency race: two concurrent POSTs sharing one X-Idempotency-Key both execute (lookup-then-execute-then-insert; the 23505 is swallowed). The interceptor and its race predate epic 22 and are shared with workflow advance; a real fix needs a unique pre-claim or per-key advisory lock inside the interceptor. CAP-2's double-tap guard leans on this — worth its own story. [Source: src/common/interceptors/idempotency.interceptor.ts:120-156]
- Notification inserts are post-commit log-and-drop: a crash between the RPC commit and the alert insert loses the notification (CAP-4/6 "exactly one" holds only while the process lives). Established house pattern (job-assigned notifications are identical); moving writes inside the RPCs is a design change for its own story. [Source: src/jobs/pending-job-notifications.ts]
- Owner report recomputes up to 366 days of jobs in memory per request (paged reads, no silent cut). Fine at current scale; revisit with server-side aggregation or caching if companies grow past tens of thousands of jobs in range. [Source: src/job-reports/job-report-data.ts]

Test coverage named but not yet written (test-timing rule — after user confirms on device):
- GET /users/me employee flags: extend the employee-profile membership spec with both flags set and the no-membership → false/false case (reverting the change currently keeps every suite green).
- Explicit-null PATCH on a pending job ⇒ no alert, no audit row (the phantom-alert case).
- Owner-edit-fields contract test: owner can change every creator-settable field (would have caught the CAP-5 gap).
- HTTP-level idempotency e2e never touches request_hash or the 422 IDEMPOTENCY_KEY_REUSED branch.

## Deferred from: BMAD code review of epic 22 frontend / story 22-7 mobile (2026-11-13)

Full session scope (steps 1-7: create form, Add-customer reuse, employee Jobs tab, summary card, owner Pending segment + approval queue, sticky decision bar, reject sheet, per-employee job-settings sheet, notification cards, owner Home strip). Four review layers (blind-hunter, edge-case-hunter, verification-gap, acceptance-auditor) over the uncommitted diff. 16 patch findings fixed in the same-session fix pass: upsertJob guard hole (pending/rejected into Today on the `all` chip) + in-place replace for non-today scopes, created job upserted into the Jobs tab store, idempotency key kept across a failed submit (voided on any edit), action bar disabled for pending/rejected, draft address line includes the pincode line, missing-hint arm for a location-less customer, 409 reconcile drops the stale queue row, queue pull-to-refresh spinner + dismissible stale banner, Edit/Cancel enabled on pending jobs (CAP-5), honest reject-sheet subtitle, rejection reason shown on the creator's job detail, addIstDays barrel export, formatWait rounds before splitting, profile-status pill guard, dead TechNewCustomerFields file deleted, stale "Today header Plus" comments corrected, owner-create approval hint shown. NOT fixed — recorded for a deliberate call:

Decision needed (user call, not patched):
- CAP-5/CAP-6 owner-edit history: the spec promises the creator sees every owner edit with before/after values, who and when; the app shows only activity-timeline labels ("Your pending job was changed") with no per-field values. Either a timeline payload extension (BE emits changed-field values) or a dedicated "Owner changes" section on the job detail. [Source: src/features/jobDetail/ActivityTimeline.tsx; fenzit-be activity_logs]
- CAP-10 mobile queue filters (by employee, by age of submission): the BE supports both on GET /approval-queue; the mobile Pending segment ships an unfiltered list. Either accept "mobile = simple queue, filters live on web (22-8)" or add the filter UI. [Source: src/features/jobs/components/PendingQueue.tsx; approvalQueue.ts service]
- CAP-9 employee summary shape: the Approved tile merges manual + auto-approved (the web splits them, so the numbers cannot "match web"), and no tile/row links to the underlying lists (spec: "with a link to each list"). Options: 5 separate tiles, tappable lanes deep-linking Jobs tab segments, or accept the merge as the mobile simplification. [Source: src/features/technicianApp/components/MyJobsSummaryCard.tsx]
- Owner Home strip range: fixed at last 30 IST days, no range switch (the employee card has 7/30 chips). Add chips or accept fixed-30 on the owner strip. [Source: src/features/home/components/EmployeeJobsStrip.tsx]

Deferred (accepted trade-offs):
- Past-slot create button stays enabled when the form sits idle across the chosen slot's boundary (the gate evaluates at render; a useNow tick would refresh it). The submit handler re-checks and shows "Pick a time that is still to come", so the consequence is one wasted tap. [Source: src/features/technicianApp/TechNewJobScreen.tsx isPastSlot]
- ageLabel shows "Just now" for any submission under a whole hour (the queue endpoint serves whole-hour ages only). Cosmetic; revisit only with a minutes-precision age from the BE. [Source: src/features/jobs/components/ApprovalQueueCard.tsx]

Test coverage named but not yet written (test-timing rule — after user confirms on device; the verification-gap layer's list) — **WRITTEN 2026-11-13** (the user lifted the hold; all suites green, full run 332 suites / 4,322 tests):
- useApprovalQueue store → `__tests__/use-approval-queue.test.tsx` (23 tests: join-in-flight, TTL throttle, cursor dedup on refresh-between-pages, removeApprovalQueueItem, force refresh, setQueueFilter clears+reloads, logout reset drops late responses).
- Owner decision flow (JobDetailScreen) → extended `__tests__/job-detail-screen.test.tsx` (+9: bar on pending only, creator named, Approve POSTs + drops queue row + reloads, reject sheet carries the reason, JOB_NOT_PENDING 409 silent reconcile, non-409 alerts, per-button loading, viewer sees no bar).
- statusToBadge/event-labels pinning → extended `__tests__/event-labels.test.ts` (+ Epic-22 lifecycle rows that FAIL if the maps are deleted, eventStatusKey colour coding, null-guard).
- useMyJobReport + addIstDays → `__tests__/use-my-job-report.test.tsx` (15: enabled gate, 7/30 windows pinned, seq guard on switch + failure, retry, unmount safety) and `__tests__/istDate.test.ts` addIstDays block (month/year/leap boundaries, window math, malformed input).
- TechNewJobScreen → `__tests__/tech-new-job-screen.test.tsx` (9: param channels apply-once-and-clear, draft drops saved pick, idempotency key kept across failed submit / voided on edit / cleared on success, newCustomer payload mapping, CAP-2 self-assign, past-slot gate).
- TechJobsScreen → `__tests__/tech-jobs-screen.test.tsx` (14: amber row count-gated on jobCounts.pending incl. additive-safety, "you are here" while Pending open, four segments + no-active state, overdue badge, chip scoping, fail-hidden Add job).
- decidePending wire contract → extended `__tests__/jobs-service.test.ts` (+6: POST verb/URL exact, reason only on reject incl. whitespace-blank omission — fixed the service to omit it, 409 passthrough).
- PermissionsPrimerScreen probe-failure → extended its suite (+2: every row keeps its Allow pill, Continue still asks incl. POST_NOTIFICATIONS). **Code fix with it**: the probe-failure catch left notifications (and camera) 'checking' forever, so the row rendered muted-granted and Continue never asked — now fails open to 'denied' like location (deferred-work item fixed 2026-11-13).
- EmployeeJobsStrip → `__tests__/employee-jobs-strip.test.tsx` (10: silent-tenant invisibility, count-gated waiting row, tiles not tappable, accessibility labels).
- PendingQueue + EmployeeFilterSheet → `__tests__/pending-queue.test.tsx` (14: one employee chip opening the search sheet, roster excludes invited, age chips combine, chips stay mounted during load, filtered vs bare empty states, Clear filters resets both axes).
- SegmentedControl content mode + dividers → extended `__tests__/SegmentedControl.test.tsx` (+6: divider between inactive segments only, content-sizing scroll behaviour, no-active selection state).
- TechnicianTabs initialTab → `__tests__/technician-tabs.test.tsx` (5: attendance tab gating FR-3, pushed instance mounts on the requested tab, bottom instance on Today).
- MyJobsSummaryCard → `__tests__/my-jobs-summary-card.test.tsx` (4: entry point navigates TechMyJobs, no digits on the card, chevron affordance).
- Also fixed en route: HomeScreen/ProfileScreen suites had gone stale against the redesigned UI (useOwnerJobSummary / useNavigation) — re-mocked to the current contracts.

## Deferred from: BMAD code review of spec-employee-created-jobs story 22-7 mobile (2026-11-13)

Full-review deferrals (reviewed, real, not actionable now — mostly UX polish or structural decisions deliberately not made inside the review):

- ApprovalQueueCard gives the owner nothing to triage with: no description/skill/location line and no urgency marker, so every pending row looks alike until opened; a 3-day-old urgent job reads the same as a routine one. [src/features/jobs/components/ApprovalQueueCard.tsx]
- ApprovalQueueCard's age chip shows "Just now" for any submission under a whole hour (BE serves whole-hour ages only); nothing escalates visually as the age grows, and the card's a11y label omits the waiting age. [same file]
- RejectJobSheet: maxLength 500 truncates a pasted long reason with no counter or warning; no autofocus on the reason field; on a 409 reconcile the sheet closes silently — the just-typed reason disappears without a word. [src/features/jobDetail/components/RejectJobSheet.tsx]
- Notifications: approval-lifecycle cards render the default neutral bell glyph, so "waiting", "approved" and "rejected" look identical (the leave cards got per-event glyphs for exactly this reason). [src/features/notifications/NotificationsScreen.tsx]
- decidePending sends no client idempotency key while jobService.create does — verified acceptable: BE owns dedupe on decisions (a lost-response retry hits 409 JOB_NOT_PENDING and the FE reconciles silently), but the create-vs-decide asymmetry in the same file is undocumented. [src/services/resources/jobs.ts]
- JobSettingsSheet fetches the full GET /members list on every open and validates against a second, differently-shaped roster source (members vs /users/me technicians); a `removed` member falls through to the switch UI. (Two small guards ARE being patched this review; the roster-source structure itself is the deferred part.) [src/features/technicians/components/JobSettingsSheet.tsx]
- MapPinPickerScreen: technician-stack registration is documented customer-mode-only but unenforced — a future caller omitting `mode` silently defaults to office and pops to `OfficeForm`, a route absent from that stack. No current caller omits it. [src/features/attendance/offices/MapPinPickerScreen.tsx]
- CircleXIcon hard-codes one SVG mask id shared by every rendered instance — safe while all instances are identical; per-instance props or a duplicate-id-sensitive platform would make first-definition-wins a bug. [src/features/jobs/icons/CircleXIcon.tsx]
- HomeScreen deep-link duplication: `handleOpenJobById` duplicates `handleOpenJob` (one jobId-taking helper would serve both). Cosmetic. [src/screens/HomeScreen.tsx]
- EmployeeJobsStrip's "Created" tile sets border == background (a 1px border that cannot render); the other tiles pair distinct tokens. Visual polish. [src/features/home/components/EmployeeJobsStrip.tsx]
- Home strip chain unverified at the HomeScreen level: no test asserts Home renders the strip with a loaded summary or wires onPressPending → `Jobs { scope: 'pending' }` (the component and the hook are tested in isolation). [src/screens/HomeScreen.tsx]
- Test debts from the verification-gap layer, named for a follow-up test pass: picker `returnTo:'TechNewJob'` sender branch (SelectSkills/SelectCustomers suites all take the owner branch); AddCustomerScreen draft mode (save-as-popTo, no POST, discard-guard bypass); TechJobsScreen one-shot scope/filter param consumption (the suite's useFocusEffect collector is never invoked); MyJobsDetails tiles' push payloads + its pure helpers (formatRate, rateDotColor bands, formatWait "1h 0m not 60m"); technician pending/rejected detail surfaces (workflowActionBarModel `{kind:'none'}`, Progress card hidden, "Owner's reason" note); TechJobDetailScreen's post-refetch dual-store `upsertJob` push; ActivityTimeline's `job_edited` row render at the component boundary; JobCard's description-duplicates-label hide rule; the JobsScreen suite cannot render the Pending path (its services mock lacks approvalQueueService — addressed this review when the segment gets its role gate); useJobs' non-today in-place update branch (addressed this review with the pending-view allowance).
- jest.setup.js's `window.ErrorEvent` global hack (Node 25 jest workaround) has no guard test and no deletion note — pin it or document when it can go.
- Known flake: `check-store-downgrade.test.js` intermittently fails under full-suite load (worker exit warnings), passes in isolation and on rerun. Pre-existing, not from this diff.

Decision recorded during the same review (user's call, 2026-11-13):
- CAP-5 letter deviation ACCEPTED: the owner may reassign a pending job's Employee before approving it (EditJobSheet's picker stays interactive on `pending_approval`). The spec's "any field the creator could set" wording was written before this latitude was considered; approval can now assign to a non-creator. Recorded so a future review doesn't re-flag it.

## Deferred from: BMAD code review of the Sally employee-Home cosmetic pass (2026-11-13)

- **JobCard's meta row mixes two timezones in one label**: `formatIstDateLabel` renders the IST calendar date while `formatTimeLabel` renders the DEVICE-zone clock, so a non-IST device can read "27 Nov · 11:30 PM" for an instant whose IST date is the 26th. Fixing it means deciding whether job times render in IST everywhere — a formatter-design decision, pre-existing before this pass. [src/features/jobs/components/JobCard.tsx:119-124, src/features/jobs/format.ts]
- **LiveTeamPulse's time labels take the device locale's ordering/format** (24-hour time or a differently ordered label on some phones) — only the meridiem casing was pinned app-wide here; a locale-pinned format decision is its own change. [src/features/attendance/dashboard/LiveTeamPulse.tsx:49-54]
- **`radius.pill` (5) vs `radius.stadium` (999) naming**: the token named "pill" is a chip corner; the real capsule token arrived as `stadium`. Renaming `pill` would touch every consumer — a deliberate token-rename change, not a rider. [src/theme/radius.ts]
- **The compact empty-day card's title jumped 17→22 in a width-constrained single row** (44pt refresh pill + subtitle share it) — needs a device look before trusting no overflow; the component has no width-capture test. [src/features/technicianApp/components/TodayEmptySchedule.tsx]
- **`formatTimeLabel` renders "Invalid Date" on unparseable input** — pre-existing guard-less path, unchanged by this pass; a `''` fallback is the likely fix. [src/features/jobs/format.ts:59-60]

## Deferred from: Epic 22 story 22-8 web build (2026-11-14, built but unreviewed)

- **Owner dashboard trends and the owner/employee mix are not rendered** (reports-dashboard.md lists them under Owner): the story-6 BE report (`GET /job-reports/owner`) serves headline, pipeline, per-employee table and permission-without-jobs, but no per-day buckets or mix figures — and the data notes forbid clients aggregating raw job lists. Needs a BE addition (per-day buckets) before the web can draw trends. [fenzit-be job-reports; fenzit-web AdminOwnerDashboard]
- **Owner dashboard employee/type/source filter** (catalogue: owner filters) not built — only the date range. The queue page carries the required CAP-10 filters; the dashboard filter is display-side and deferred. [fenzit-web AdminOwnerDashboard]
- **Approval-queue pagination is announced, not wired**: rows past the first page (50) show a "older submissions continue" line but no Load-more control yet. [src/pages/AdminApprovalQueuePage.tsx]
- **Queue rows show job number + customer only** — no description/skill line (same triage gap the mobile review deferred for ApprovalQueueCard). [same file]
- **The edit form's customer picker lists the first 50 customers**; the job's own customer is always kept selectable, but a customer beyond the first page cannot be newly picked. A search box is the proper fix. [src/features/admin/components/PendingJobEditForm.tsx]
- **Reject dialog and job-settings dialog are JS-rendered modals**, not the DS Sheet (native module is mobile-only here); consistent with existing web dialogs. No change planned unless the web gets a modal primitive.
  - *Update (2026-11-14, Sally polish pass):* both were rebuilt as native `<dialog>` elements (modal focus, Escape, `::backdrop` for free); this line is now closed for them. The pre-22-8 `bulkImport/LeaveDialog` still used the old div-backdrop pattern; converted to a native `<dialog>` on 2026-11-29 (fenzit-web 0285459), so this line is fully closed. [src/features/admin/bulkImport/LeaveDialog.tsx]

## Deferred from: code review of SPEC-employee-created-jobs web, story 22-8 (2026-11-14)

- **Custom date-range UI on the owner dashboard**: the loader already accepts `?range=custom&from=&to=`, but no control offers it — the owner picks from the five presets only. Date-input UI to follow. [src/features/admin/adminLoader.ts ownerRange, src/pages/AdminOwnerDashboard.tsx]
- **Sortable per-employee table** on the owner dashboard: reports-dashboard.md asks for "table, sortable"; the current DataTable is read-only. [src/pages/AdminOwnerDashboard.tsx]
- **Custom date-range UI on the employee activity card**: the owner presets today/this-month/last-month are being added in this review; a custom from/to picker for either dashboard is not (the owner loader already reads ?range=custom). [src/features/admin/adminMeLoader.ts, src/pages/AdminOwnerDashboard.tsx]
- **Dialog-shell and form-control CSS is hand-copied across the five new modules** (`.dialog`/`.dialog[open]`/`::backdrop`, the 16px input block, quiet/danger buttons), and several new modules use element selectors (`.field input`, `.switchRow small`, `li`). The web standard says extract only when a second consumer needs it — that threshold is passed; extract a shared dialog/control block as a dedicated cleanup, not inside this story. [RejectDialog / AdminEmployeesPage / AdminApprovalQueuePage / PendingJobEditForm / AdminMeNewJobPage module.css]
- **Sidebar glyphs for the two new owner entries reuse unrelated art** (Dashboard → GlyphAttendance, Approvals → GlyphJobs). Needs designed icons. [src/pages/AdminPage.tsx]
- **New-job form resets the new-customer fields when the customer kind is toggled** existing→new→existing (the inactive group unmounts). Keeping both groups mounted needs care with constraint validation; deferred. [src/pages/AdminMeNewJobPage.tsx]

## Deferred from: code review of SPEC-employee-created-jobs web test phase (2026-11-14)

- **Timeout and offline simulation** is missing from the test fetch mock: every new test answers failures with HTTP 500, never with a hanging request or a network drop (ApiError status 0), so the timeout copy the repo standard requires of every request is untested. Needs a fetchMock extension (delay/abort control) — infra change, not this suite. [src/testing/fetchMock.ts]
- **Employee dashboard has no custom date range**: reports-dashboard.md lists "custom" among the presets on *both* dashboards; the employee loader (/admin/me) has no custom case and ?range=custom silently falls back to 30 days while the owner loader handles it. [src/features/admin/adminMeLoader.ts]
- **Owner report's employee and job-type/source filters** (reports-dashboard.md "for the owner: employee, job type or source") exist in neither implementation nor suite; only the date range is served. Same BE gap as the deferred trends/mix figures. [src/pages/AdminOwnerDashboard.tsx]
- **CAP-6 web surface**: the notifications inbox list (open + mark read) and the creator's view of owner edits on the job are mobile-only so far; fenzit-web has no inbox or edit-history screen. Not in 22-8 web's scope, recorded so it is not forgotten. [fenzit-web src (no inbox code)]
- **Approval-queue rows do not show "any owner edits made so far"** (reports-dashboard.md queue description; CAP-5/CAP-6 audit visibility). The rows show submitter, submitted time and age only. [src/pages/AdminApprovalQueuePage.tsx]
- **Settings for a removed employee**: the job-settings control renders on removed-status employee rows too (deliberate — pending jobs may belong to now-inactive employees), but what a save against a removed member should do is unpinned by any test or BE contract. [src/pages/AdminEmployeesPage.tsx]

## Deferred from: company-hierarchy planning, SPEC-company-hierarchy (2026-11-16)

Deliberate non-goals of epic 23, recorded so they are not forgotten — most are also in the SPEC's Non-goals:

- **Delegation / substitute approver** when a reporting manager is on leave — the #1 differentiator in user feedback across HRMS products (BambooHR "Acting as", greytHR delegation, Zoho delegates; Darwinbox flagged for lacking it). Today owners cannot delegate at all; once the tree exists (epic 23), the workaround will be re-pointing the manager, and the proper fix stays cheap on our model: a delegate grant, not a tree change.
- **Escalation timers / auto-forward on timeout** up the chain (Zoho level timers, Darwinbox MLA). Industry norm: remind first, escalate second, auto-approve last and off by default. On our tree model escalation is literally "go up one level" from the resolved-approver walk.
- **Comp-off on the same approval rails** — India-market expectation (Keka, greytHR run comp-off through the identical chain). Needs attendance balance work first.
- **Web approval surfaces for managers** (decision D2: app-only in epic 23). Opening the web owner console to managers needs `consoleRole`/`sectionsFor` extension and is a larger role-plumbing change.
- **Manager-queue triage gaps propagate from epic-22 deferrals** (ApprovalQueueCard description/urgency line, age-chip behaviour, queue pagination, edit-visibility on rows) — when managers get queues, those same gaps apply to them; fix together in a queue-polish pass, not per-story.
- **Managers creating jobs for their people** — future story; would be RPC-free per D1.

## Deferred from: code review of SPEC-company-hierarchy (2026-11-16)

- **Epic 23 not yet registered in sprint-status.yaml** — the SPEC/stories reference "epic 23" but the tracker does not have it yet; registration is the next planned step (sprint planning run), not a spec defect.
- **Plain-English refusal copy examples** for invalid manager assignment and unresolved-approver errors are promised but not drafted — build-time detail for story 1, drafted in that story.

- source_spec: `artifacts/planning-artifacts/research/domain-payroll-feature-scope-2026-11-16/research.md` (payroll brainstorm, 2026-11-16)
  summary: DEFERRED — payroll good-to-haves and engine-grade features cut from the first payroll sprint (user direction: keep it simple).
  evidence: Brainstorm locked scope = must-do M1–M5 (monthly payroll run with LOP, configurable divisor, half-day 0.5, statutory payslip in-app+PDF, admin-defined deduction heads) + G1 payroll lock, G3 off-cycle payout, G2 audit trail. Deferred for later epics: G4 leave encashment at exit; G5 comp-off; G6 overtime pay line; statutory filing engines (PF ECR, ESI challans, Form 24Q eTDS, Form 16 generation); bank-transfer advice integration; WhatsApp payslip delivery; loans & advances with EMI; full F&F settlement workflow; maker-checker governance; AI layer; contractor payments; multi-entity payroll.
  followup_note: Statutory rates/ceilings must ship as config data with effective dates (labour-code rules rollout through 2026 — re-check via Deepen pass on the research folder before each follow-on epic).

## Deferred from: code review (2026-11-17) — fenzit-web download-page redirect (no spec, ad-hoc fix)

- source: BMAD code review (verification-gap + blind-hunter layers)
  summary: No-JS visitors never auto-redirect — the meta-refresh tag only appears in the client render after hydration; SSR HTML is always the desktop branch. A User-Agent check in the SSR/route-loader layer returning a redirect would serve the right destination with zero JS and no layout flash.
- source: BMAD code review (blind-hunter + edge-case-hunter layers)
  summary: Back-button re-redirect — pressing Back from the Play listing returns to fenzit.com/app/download, which instantly re-redirects. Mitigations (history.replace, sessionStorage guard) need a hook-based approach; accepted for now since the page's only entry is the SMS link.
- source: BMAD code review (blind-hunter layer)
  summary: No instrumentation on the SMS install funnel — nothing measures "meta redirect fired" vs "visitor tapped the fallback badge" vs "visitor stuck on page", across real Android browsers and in-app webviews. Needs analytics plumbing before measuring go-live conversion.
- source: BMAD code review (verification-gap layer)
  summary: RESOLVED (2026-11-17) — tests written and shipped in fenzit-web `89cb461` (`src/pages/DownloadAppPage.test.tsx`, 3 platform tests). Original note: render DownloadAppPage with useMobilePlatform mocked to "android" and assert the meta refresh is `0; url=https://play.google.com/store/apps/details?id=com.fenzit` plus the new lead; sibling "other" render asserting desktop branch shows the badge with no redirect. Write after the owner confirms the jump on a real device.

## Deferred from: code review of plan-23-2-leave-type-catalog-for-lop (2026-11-17)

- FK index on leave_requests(leave_type_id, tenant_id) — fold into the pre-launch FK-index migration batch (46 indexes already proposed, owner unanswered).
- Case-insensitive leave-type catalog uniqueness (unique on lower(name)) + DB-level whitespace check — needs a new migration; add to the pre-launch batch.
- Expose a leave request's typing (leave_type_id + effective paid marking) on the owner leave list/detail — fenzit-web stories 23-10/23-11 own that surface; stopgap = no-op PATCH /attendance/leave/:id/type returns the current effective marking.

## Deferred from: code review of plan-23-3-component-library-and-salary-structures (2026-11-17)

- Case-insensitive component-name uniqueness (unique on lower(name)) for salary_components — needs a new migration; add to the pre-launch batch alongside the identical leave_types defer from 23-2. (Real edge: "basic" and "Basic" can coexist today.)
- effective-dating.ts (resolveEffective/isMonthKey/monthFirstDay) ships tested but with no production caller until stories 23-4/23-6 adopt it — plan-mandated pre-build; do not delete, wire it into the calendar/heads config resolution next.

## Deferred from: code review of plan-23-5-deduction-heads-and-statutory-engine (2026-11-18)

- **Empty-string UAN/PF-account counts as never-member** — the employment save (23-1) accepts `uan_number: ''` (no IsNotEmpty/normalisation to null), so the exclusion rule's truthiness check treats it as not-populated. Consistent with the run-time derivation, but the data hygiene fix (normalise '' → null on the employment save, ideally with a one-off cleanup) belongs to the employment surface, not this story. Settle when the members module is next touched.
- **roundMoney's epsilon comment overclaims** (formula.ts:265-269, shipped 23-3) — the epsilon term exceeds 0.1 above scaled 5.6e13 (₹5.63e11), so a true .xx4 intermediate can round up there; verified unreachable in the fixture's domain (200k-value sweep, zero drift; the flip needs ≈ ₹1,877 crore annual income). Comment should say "within realistic payroll magnitudes" instead of "never".

## Deferred from: code review of plan-sess_ef008789 customers-page-redesign (2026-11-18)

- **No tests for any customers-page surface** — loader URL→query contract, action intent/409 mapping, customersUrl builder, CSV paged walk, add-dialog rules, page shell (single h1, tiles, VIP≥10, showing-line clamp). The employees twins all have tests; the customers round is the already-agreed follow-up task after the owner confirms the page.
- **CSV phone cell starts with "+"** (CustomersExport.tsx:57, same as shipped EmployeesExport.tsx:46) — a formula trigger the guardFormula comment deliberately exempts. Verify in Google Sheets during the test round; if it garbles, fix both exports together (tab-prefix or drop the +).
- **Hand-edited page bounds not upper-clamped** (readCustomersFilters:111, CustomersPager window) — parity with the shipped employees twins; page-past-end shows the honest empty-state copy and the BE PGRST103 recount degrades gracefully.
- **Add-customer dialog can close mid-POST** (backdrop/Cancel, AddCustomerDialog:34-36) — shipped house pattern across AddEmployeeDialog/JobSettingsDialog/RejectDialog; the create still lands and the list refetches.
- **Jobs column not sortable** (CustomersTable.tsx:136) — the mockup/plan listed it; BE /customers/page has no jobs sort option yet, so the FE header would be a lie. Add the BE sort first if the owner wants it.

## Deferred from: code review of plan-23-7-payroll-lock-and-audit (2026-11-18)

Six further findings were triaged as non-critical and settled in the moment per
the ledger policy (recorded in the story plan, not here): audit-gap watchdog
(best-effort idiom is deliberate), audit read pagination (limit 100 fine
pre-launch), zero-amount staged off-cycle validation (owned by story 23-9 — note
carried on its sprint-status row), wider attendance freeze inventory
(speculative), raw-UUID actors in the audit view (UI story), engine probe test
(accepted for v1).

- RESOLVED (2026-11-18, owner-directed follow-up — fenzit-be `8d95289`) — **Leave writes could still mutate a locked month's dates.** The gate now wires into every leave write path: apply (self + on-behalf, gate before the eligibility facts), approve, revoke, employee-cancel; reject stays deliberately UNGATED (a pending day never fed the run — queue hygiene); the check-in auto-cancel SKIPS a frozen date (logged) instead of failing the check-in it runs inside; the disable sweep's APPROVED arm carves frozen dates out (logged), its pending arm ungated by design. One resolution body behind assertPayrollDateEditable / assertPayrollDatesEditable / hasFrozenPayrollDate / frozenPayrollDates. A frozen "today" is real: the run opens on the cut-off day, so a same-day run+lock freezes the cutoff day itself. Journey leg pins the API answers (apply 409 / approve 409 / reject 200 / future approve 200). The follow-up's own 3-lens review found and patched the last miss (the disable sweep's approved arm). Residuals accepted and recorded in the story plan: the skip is log-only observability, and an unpaid-typed + attended frozen day leaves a payslip-LOP mismatch whose only remedy is the off-cycle line. **Superseded in part (2026-12-03, Epic 28 story 28-1):** there is no cut-off any more — a run opens only after its month ends, so the "frozen today" case above can no longer happen, and the gate freezes every date of a locked month (1st to last day). The gate code and the journey's "post-cut-off → 200" leg (entry below) are rewritten in story 28-3.
- RESOLVED (2026-11-18, same follow-up round, review finding) — **`PATCH /leave/:id/type` is not lock-gated**: reclassifying paid/unpaid on a locked month's approved days rewrites what the run consumed. NOT fixed here on purpose: the write path is non-transactional supabase (no pg tx to hold the advisory gate in), so an atomic gate needs the path restructured first — inert until a recompute surface exists. **Owner: story 23-9** (off-cycle payout is the first recompute surface); note carried on its sprint-status row.

- RESOLVED (2026-11-18, story 23-9 build) — **the two 23-9-owned notes above are closed**: (1) zero-amount staged off-cycle validation — the staging surface refuses zero and unacknowledged negatives server-side, and migration `20261118120000_offcycle_and_recovery_hardening.sql` adds the `amount <> 0` check so the trap never re-opens for a future writer; (2) `PATCH /leave/:requestId/type` — restructured onto a pg transaction with `assertPayrollDatesEditable` inside (the gate's shared advisory locks hold to commit), the no-op re-type answering without a write or an audit; journey leg pins frozen → 409 / post-cut-off → 200 / no-op → 200. The unpaid-typed + attended frozen day's remedy (the off-cycle line) now exists: a negative, acknowledged line on the unlocked successor month.

## Deferred from: code review of plan-23-13-earned-leave-accrual-and-balances (2026-11-19)

- **The migration's reshape is never executed against pre-migration rows by any automated test.** The one-shot DO block (keyword classification → remnant renames → disable → ensure-rows) was live-applied and verified by the manual scratch-tenant probe (all eight reshape assertions in the plan's Implementation Notes), but no suite replays it against legacy-shaped rows; a faithful test needs a transaction-scoped migration-replay harness the repo does not have. If a future migration touches `leave_types` again, build that harness first.
- **No read surface for credit history.** `POST /attendance/leave/credits` is the only credits surface; the owner sees derived balances but cannot list the underlying manual credit rows. A wrong credit is audited and correctable by an offsetting row (the designed mechanism); a per-employee/type/FY credits GET rides a future story (naturally the web config story 23-10/23-11 or a small BE companion).

## Deferred from: story 23-11 web runs/lock/off-cycle/audit (2026-11-19)

- **Off-cycle staging WRITES are not in the console — the lines ship read-only.** The BE's write DTOs (`POST/PATCH /payroll/off-cycle-lines`, the membershipId re-target) key on `memberships.id` (the probe is `.eq('id', membershipId)`), and no shipped BE surface exposes the membership row id: `GET /company/members` selects `user_id` only. Building staging forms against a guessed id would corrupt the line→employee mapping, and fenzit-be's worktree carries ~205 uncommitted files from the owner's concurrent session, so a BE addition was out of scope for this overnight run. The Runs tab renders the month's staged/applied lines read-only with an honest note ("Staging new lines from the console is coming — lines a run has already paid show below"). **Unblock:** add `membershipId` to a members read (or a dedicated surface), then add the stage/edit/cancel/re-target intents to `payrollRunAction.ts` — the panel and kit already render the lines. **Update 2026-12-03: the BE half is already done — `GET /members` carries `membershipId` (`members.service.spec.ts:528`); 28-7 only adds the `membershipId` filter on the off-cycle list.** **Owner: story 28-13 (WEB: `MemberRow.membershipId` and the add/edit/cancel intents)** — moved from 26-9 when 26-9 was superseded by epic 28 on 2026-12-03, renumbered at the epic merge the same day; closes in 28-13. **RESOLVED 2026-12-04 by web stories 28-13..28-16.**
- **No live refresh of run status.** The run status machine is async on the BE; the tab deliberately has NO polling loop (no precedent in the console) — the in-flight line offers a manual Refresh (revalidator). If the owner wants live status, design it as an explicit user-toggled revalidation cadence, not an always-on interval.
- **Escape while the override employee-picker is open closes the whole override dialog too** (4-lens review finding, P3): the shared `Dropdown` handles Escape by closing its popup without `preventDefault`, so the nested `<dialog>`'s cancel also fires and the typed amount/acknowledgment are discarded. Fix is one line in `Dropdown.tsx`'s Escape branch (prevent the keydown default so the dialog's cancel never fires) — deferred because it touches the console-wide shared component and deserves its own interaction tests rather than riding this story's commit. **Owner: story 28-13** (WEB, fresh review F-22, 2026-12-03; renumbered at the epic merge). **RESOLVED 2026-12-04 by web stories 28-13..28-16.**

## Deferred from: code review of plan-jobs-page-redesign-2026-11-20, FE round (2026-11-20)

Review: BMAD two-lens (edge-case-hunter + verification-gap) on the fenzit-web jobs diff; 17 findings triaged → 7 patched in the same round (SkillDropdown honest "Chosen skill" label, CSV name-cell guardFormula, JobCell empty-description fallback, failed-load role regression `isOwner = data.role`, dead OwnerPipelineStrip deleted, owner Activity/Report tab render tests, member-failed tab-strip test, /skills-500 degradation test, pager/go-to interaction tests, Jobs-tab badge assertion), 2 rejected (BE `Math.max(1, ceil(total/pageSize))` refutes the pages≤0 claim; the pages-blind-walk claim rides the same math). Deferred:

- **Mockup chrome with no product backing** (recorded at plan time): tile sub-analytics (↑14%, 98.2% on-time, avg-32-min), Quick Dispatch, Dispatch Template, Live-Sync badge, auto-refresh, list/grid toggle, checkbox bulk select. Each needs product decisions or BE surfaces before it can ship. (Bulk Import left this list on 2026-11-29 — it shipped as the Customers page's own tab, plan-owner-bulk-customer-import.)
- **Export walk keeps fetching after unmount** (JobsExport.tsx) — identical to the shipped CustomersExport twin; the customers review round already rejected this exact finding (bounded walk ≤⌈total/100⌉ requests, React 18 makes the late setState harmless, a guard adds AbortController plumbing for a click-then-leave case).
- **Offset drift if jobs are created/deleted mid-walk** (JobsExport.tsx) — true of any page-number walk; the customers twin shares it; harm is a rare duplicate/skip during the 1–2s walk.
- **Astral surrogate split by `.slice(0,80)`** (readJobsFilters q/skill caps) — readCustomersFilters parity; a lone surrogate search just matches nothing, no crash.
- **Pager go-to text/error persists across navigations** (JobsPager.tsx) — CustomersPager parity; cosmetic.
- **Stale "No jobs match these filters" during a navigation that starts from an empty page** (AdminJobsPage.tsx empty-branch order) — the shipped customers page checks empty before `navigating` in the same order; fixing means touching both twins together.
- **Failed-load branch has no h1** (both roles, AdminJobsPage.tsx) — the shipped customers failed branch is identical (bare alert card); a fix belongs to a console-wide own-header-page pass, not this page.

## Deferred from: code review of plan-attendance-page-redesign-2026-11-20, FE round (2026-11-20)

Review: BMAD two-lens (edge-case-hunter + verification-gap) on the fenzit-web attendance diff (commit `b892292`); 8 findings triaged → 6 patched in the same round (shouldRevalidate's two TRUE paths pinned by click-through tests — tab change refetches only the new tab, "Try again" re-issues the monthly request; page-level export test proving the CSV carries the whole roster while a chip trims the table (the one-token `sorted` regression guard); office names trim-normalized via `officeOf` with blank-after-trim meaning no office; no-office sentinel `"none"` → `ATTENDANCE_NO_OFFICE = "__none__"` so an office literally named "none" stays filterable (page test pins both readings); page imports ATTENDANCE_PATH instead of duplicating the const; test wording "staff member" → "member"), 2 rejected implicitly (the verification-gap reviewer's two "Other findings" were exactly patches 4 and 6). Deferred:

- **Redundant click on the already-active chip / current page refetches the monthly endpoint** (routes.tsx shouldRevalidate same-URL clause) — deliberate: the same-URL clause IS the manual-retry contract, and every console page renders its chips as Links (jobs/customers parity); the cost is one explicit redundant click. To fix, render the active chip as a non-navigating span — touches all four console twins together.
- **Failed load + filter-only navigation never retries** (AdminAttendancePage.tsx failed branch) — from a filtered URL's failed card the tab strip's "This month" link is inert (search differs, tab same → shouldRevalidate false); "Try again" always works. Fix is a failed-state-only useEffect revalidate on search change, guarded to skip tab changes (loader already reruns those) to avoid a double fetch. Rare path; ledgered with the recipe.
- **An office name longer than 120 characters filters to nothing** (readAttendanceFilters cap vs raw dropdown option values) — the reader's 120 cap (hand-edited-URL hygiene) truncates a legitimately huge office name so it can't match its own rows; theoretical (no such office names exist), and the trim-normalization patch covers the plausible sibling (padding).
- **Mockup chrome with no product backing** (recorded at plan time): Bulk Import, Daily Punch Log tab, Leave & Absences tab, per-row Timesheet link + kebab, Report "2 Ready" badge, Active Cycle chip, danger-tone tile, Rule Engine footnote, top-bar search / Live-Sync chrome. Each needs a product decision or BE surface first.

## Deferred from: code review of the Dashboard→Overview merge, FE round (2026-11-20)

Review: BMAD two-lens (edge-case-hunter + verification-gap) on the fenzit-web merge diff (commit `7340a05`); 6 deduped findings triaged → 3 patched in the same round (owner redirect keeps `?range=` search so old `/admin` dashboard deep links keep their period — the approvals-redirect rule, pinned by a wire test; a period pill is now clicked end-to-end in tests — address changes, the report refetches for that window, and exactly one new `/users/me` fires, pinning the layout's shouldRevalidate exclusion), 2 dismissed (the old dashboard's bespoke "Loading the report…" line: the layout's console progress line already renders on own-header pages while busy — porting it would duplicate the shared affordance; the "preset clicks cost a /users/me" wording note: `requireConsoleRole`'s identity fetch is the shipped pattern on EVERY console loader — jobs/attendance/customers all do it — optimizing one page alone would be inconsistent), 1 deferred:

- **Own-header pages' failed state renders zero h1** (AdminCompanyPage.tsx failed branch, and the attendance/jobs/customers failed branches are identical) — when a child loader fails while the layout succeeded, the page shows TopBar + a retry card with no `h1`, so heading navigation skips it. Rare transient state; the fix belongs to one console-wide pass over all own-header pages (add a visually-consistent h1 or an aria-level heading), not to this page alone.
- **Every preset click costs one /users/me round-trip** (requireConsoleRole inside adminCompanyLoader) — recorded here alongside the dismissal above as the standing console-loader pattern; if it ever matters, the fix is a shared memoized me-cache in `loadMe` with layout-driven invalidation, applied to all loaders at once.

## Deferred from: the employee-profile redesign (plan-employee-profile-redesign-2026-11-21, recorded at plan time)

The five-tab profile (Master Record | Jobs | Attendance | Leave | Payroll) shipped per the approved Stitch designs with these reality calls:

- **"+ Add Skill" omitted from the Master Record tab** — admins have no skill-write endpoint for another member (skills are self-edited in the technician app; `GET /members` embeds them read-only). Needs a BE write surface + product decision (owner-assigned skills vs employee-owned) before the affordance can exist.
- **Leave balances cover accrual-bearing types only** — the BE balances contract deliberately excludes Comp-Off (`leave-balance` math); the profile's balance cards render exactly what the endpoint returns. If Comp-Off balances ever matter on the profile, the endpoint's contract changes first.
- **Mobile mis-renders a deactivated member** — the mobile owner roster maps any non-active status to "offline" (`fenzit-app useTechnicians.ts`) and `JobSettingsSheet` shows editable switches for a deactivated employee whose save 404s (BE requires `status='active'`); the enrolments roster now passes `memberStatus: 'deactivated'` through, which mobile may render as its invited shape. The technician-side login path is handled properly (BE treats deactivated like the removed branch at sign-in). A small mobile guard rides the next mobile story.
- **List-page quick-edit cells kept** (owner decision 2026-11-21) — the Employees list keeps its per-row Employment/Job-settings dialogs while the profile page edits the same fields; the row name now links to the profile. Duplicate edit entry points across the two pages are accepted for speed; a later cleanup could fold the cells into the profile only.
- **Failed-branch h1: the profile page HAS one** (not-found + failed states both render an h1) — the console-wide own-header h1 item stays open for the older pages (jobs/attendance/customers/company).
- **Payslip months are an all-or-nothing read** — the Payroll tab fetches the 3 recent months in parallel and shows the retry line if ANY month fails (a partial answer could read as "no payslips this month"). If flakiness ever bites, per-month degradation with a per-month retry is the recipe.

## Deferred from: code review of plan-employee-profile-redesign-2026-11-21 (2026-11-24)

Post-hoc two-lens review (edge-case-hunter + verification-gap) of the employee-profile commits (BE `1da8594`, FE `e71b2ba`+`e2bd99a`, jobs spot-check `214ee60`) — these shipped 2026-11-21 without a review round. 25 findings triaged: 20 routed to patch (recorded in the plan's `## Code Review` section), 1 decision-needed (deactivated members still accept time-corrections/balance-adjustments — product call), 5 rejected. Deferred:

- **`MemberFact['status']` union stale** (`fenzit-be/src/job-reports/job-report-rules.ts:35`) — the type enumerates `'invited' | 'active' | 'removed'` while `job-report-data.ts:138` copies the raw memberships status into it, and `'deactivated'` is now a real value. Behavior is currently correct — the only status branch (`job-report-rules.ts:248`) tests `=== 'active'`, so deactivated employees rightly drop out of `employeesWithPermissionNoJobs` — but the type lies, and a future `switch` on it would silently miss the new member of the set. Widen the union (and decide whether deactivation needs its own rule treatment) when the job-reports module is next touched. — **RESOLVED 2026-11-25:** the union is widened to `'invited' | 'active' | 'deactivated' | 'removed'`; no new rule treatment — the `=== 'active'` branch already handles deactivation correctly.
- **Migration-runner standing constraint (re-confirmed by this review)** — nothing in fenzit-be's normal jest path executes migrations (`test/integration/*` skip without `SUPABASE_URL`), so `20261121000000_membership_deactivated_status.sql` is proven only by the manual real-DB probe (done 2026-11-21: constraint verified to include `'deactivated'` in prod). Every future BE push with a migration needs the same manual apply + verify — already the recorded gotcha; listed here because this review re-flagged it. — **Re-confirmed + enforced 2026-11-25:** the constraint holds (jest never runs migrations); probe 31 now asserts the trgm indexes exist in prod, making this migration's manual apply test-enforced rather than trust-me.

## Deferred from: code review of plan-sess_8f15ae5f-1364-4caa-810d-65c937007b98 (2026-11-24)

Requests-tab redesign + sidebar round (fenzit-web), all four thorough lenses. Ten defers (the header said nine; corrected 2026-11-25), all verified real but design-governed or deferred-by-owner:

- **Day-by-day date states gone from the details card** (`LeaveRequestsTab.tsx:300`) — the deleted LeaveRequestPanel rendered each date with its own state (the split a revoke talks about); the design's card shows only the range span. The wire still carries per-day data, so a later pass is cheap if the owner wants per-day states back. — **RESOLVED 2026-11-25:** the details card now renders the day strip (per-date states as a `ul`, mixed-state spans pinned in AdminLeavePage.test.tsx).
- **"Requested on" (`createdAt`) missing from the card** (`LeaveRequestsTab.tsx:276`) — the design omitted when the request was filed; one line to add if owners want the waiting time visible. — **RESOLVED 2026-11-25:** the card shows "Requested on", viewer-local via `localIsoDate` (which also fixed the UTC-day-slice bug the review caught in the same line).
- **Allowance narrowed to the request's type** (`LeaveRequestsTab.tsx:251`) — the old panel listed every accrual-bearing type's balance; the design's card shows only the selected request's type.
- **Approve/Decline post immediately** (`LeaveRequestsTab.tsx:331`) — the old confirm dialogs are gone; the design shows direct buttons over a shared optional note field. FLAGGED for the owner: one word re-adds confirms.
- **No close/dismiss for the always-present card** (`LeaveRequestsTab.tsx:234`) — the design's card is permanent and the loader auto-selects the first row; there is no URL state that closes it. — **RESOLVED 2026-11-25:** the card gained a close affordance; dismissal refocuses the list wrapper so keyboard focus never drops to `<body>`.
- **Mobile decision reachability** — the details card sits after up to 20 rows in the stacked ≤1100px layout; decisions need a long scroll. Deferred under the owner's "mobile design we will do later". — **RESOLVED 2026-11-25:** the ≤1100px order rules now put the details card ABOVE the list; the residual tap-then-scroll-into-view gap is the "Mobile card-update visibility" defer (2026-11-25 section).
- **Badge read serially adds one RTT to owner full-page loads** (`adminLoader.ts:132`) — deliberate; parallelizing wastes a summary call per member load or breaks the staff-zero-reads contract. Revisit on real latency evidence.
- **Two identical summary reads per requests-tab visit** (`adminLoader.ts:102` + `leaveLoaders.ts:261`) — badge loader and pills loader each fetch; dedupe needs cross-loader caching, overengineering today. — **RESOLVED 2026-11-25:** `leaveSummaryCache.ts` is that cross-loader dedupe (30s TTL, race-guarded — a decision's invalidation deregisters the in-flight promise, so a stale answer serves its waiter but never lands in the cache).
- **"Decline Request" vs "Rejected" pill vs wire `reject` wording** (`LeaveRequestsTab.tsx:368`) — the design's button word against the BE's status vocabulary; owner's wording call.
- **Shared dialog chrome has no tokened `:focus-visible` ring** (`JobSettingsDialog.module.css`, surfaced by the post-patch delta review 2026-11-24) — the revoke dialog's Cancel / confirm / Close buttons (and every other dialog using this shared chrome: jobs, customers) still fall back to the UA default outline; repo-wide only 53/178 style modules carry tokened rings. The requests-tab elements this round owns got rings (revoke trigger + reason input); the shared chrome is the next polish pass — owner: next time `JobSettingsDialog.module.css` is touched.

## Deferred from: code review of the BE round-4 leave backend (2026-11-24)

fenzit-be working tree vs 2872ddd (q search, coverage endpoint, summary counts, approve note), all four thorough lenses (blind-hunter, edge-case-hunter, verification-gap, intent-alignment). 24 findings triaged: 5 patched pre-commit (d4d001d), 3 dismissed, rest deferred:

- **No e2e/real-DB specs for the three new statements** (`test/` has zero hits for summary counts, coverage, or the q list) — the verification-gap medium. The repo convention is "the real-DB journey proves the SQL actually runs"; the gap was closed for TODAY by a manual read-only MCP execution of all four statements against prod (all ran; the roster shapes answered 5 scoped vs 9 wide, proving the company-wide fix live), but standing e2e coverage is the owner's call — it needs live-write journeys (apply → list → coverage → approve). — **RESOLVED 2026-11-25:** `test/integration/attendance-leave.integration.spec.ts` now carries exactly that live-write journey as 31 probes against the real DB (throwaway tenant only), 31/31 green — including the q search, coverage, counts and the index pin.
- **Pill counts ignore an active search/month filter** (`countLeaveRequestsByStatus` takes no q/from/to; `LeaveRequestsTab` renders the tenant-wide numbers beside a filtered list) — with `q=Asha` active, "Needs review 3" can sit over a 1-row list. Counts and filters agree on STATUS (same generated CASE) but not on SCOPE. Options: BE counts follow q/from/to (API complexity) or the FE hides the numeric spans while q/month is active (recommended; small FE patch). Owner call. — **RESOLVED 2026-11-25:** the recommended FE patch shipped — the numeric pill spans go quiet while q/month is active, pinned including the direct month-only leg.
- **Coverage is anchored at tenant-today, not the leave span** (`readCoverage` → `findOfficeAssignment … valid @> today`) — an upcoming leave after a planned office transfer answers with today's office/roster, and a past request answers present-tense availability. All three lenses judged this matches the shipped office-names single-assignment rule and the line's "who's around" wording; revisit if office transfers become common. — **RESOLVED 2026-11-25:** coverage is span-anchored (`anchorDate` on the wire; past/future requests answer their own span); the keep-vs-revert decision went to the owner at the review halt and resolved KEEP ("apply all patch"); 5 unit pins + probe 29 prove it.
- **"Available"/onDuty ignores weekly offs and holidays** (`findAvailableColleagues` excludes only pending-or-approved leave days) — the owner's roster definition is exactly leave-free, so this is spec-as-stated (dismissed), but a richer "actually working that day" reading (readSpanFacts machinery) is a product upgrade if the line ever misleads. — **RESOLVED 2026-11-25:** single-day spans now filter the roster to colleagues actually working that day (multi-day stays leave-free-only; the controller doc states the split, and the wire-marker finding was rejected on API-simplicity grounds).
- **Approve notification omits the note** (`notificationFor` approve branch carries no reason, unlike reject/revoke) — the note is audit-only today; no employee read surface exposes leave_events. One line to add when employees should see approval notes (rides the mobile decision screens). — **RESOLVED 2026-11-25:** the approve payload now carries the note (notification + event, wire parity with reject/revoke); the push copy still reads the span only — quoting waits on the mobile decision screens exactly as this item anticipated, revise `push-copy.ts` then, nowhere else.
- **Unnamed-user onDuty pairing** (`users.name` is nullable; all-unnamed roster → availableCount > 0 with onDutyName null) — theoretical without a real unnamed-user path; the FE renders the null honestly. Fold a `find(c => c.name)` into the next touch of `readCoverage`. — **RESOLVED 2026-11-25:** the truthiness pick is in with the `[null, '', 'Ravi Kumar']` unit pin; PG's nulls-last / `''`-first ordering documented at both the SQL and the service comment.
- **Summary counts scan cross-tenant day rows; no trgm index for q** — `countLeaveRequestsByStatus`'s subquery GROUP BYs all tenants' days before the tenant join (correctness holds — ids are uuids); the q needle has no ILIKE index. Fine at current sizes; a perf migration decision for the owner if leave volume grows (Supabase 5GB egress wall is the real constraint, not CPU). — **RESOLVED 2026-11-25:** both halves done — the count subqueries push `tenant_id` down, and the q needle has its three trgm GIN indexes live in prod (schema-pinned migration `20261125000000_leave_q_trgm_indexes.sql`, `pg_trgm` in `extensions`, applied + verified 2026-11-25; probe 31 enforces the pairing).
- **`limit=abc` → NaN → PG 22P02 → 500** (`ListLeaveQueryDto.limit` has the Number transform but no IsInt/Min/Max) — PRE-EXISTING on the DTO this round touched; limit=0 and absurd limits clamp fine, only non-numeric text 500s. Owner: next time `leave.dto.ts` is touched, add `@IsInt() @Min(1) @Max(50)`. — **RESOLVED 2026-11-25:** the validators are in (`limit=abc` now 422s, not 500s), pinned in the DTO spec.
- **Editor header tile keeps the filled-primary glow for an off type** (`LeaveTypeEditor.module.css .headGlyph`, web) — pre-existing; the neutral "inactive" chip prevents contradiction, but the tile could join the asleep treatment. Owner: next time `LeaveTypeEditor.module.css` is touched. — **RESOLVED 2026-11-25:** fixed in f982671 (the asleep treatment covers the header tile).

## Deferred from: code review (2026-11-25)

The deferred-work completion round itself (owner: "complete all the defrred items" over the three sections above) — 8-lens thorough review (four lenses × the BE diff vs d4d001d, four × the FE diff vs f982671) before any commit. 1 decision-needed (coverage span-anchoring keep-vs-revert — presented at the review halt, **resolved KEEP**), 11 patch groups routed (**all applied 2026-11-25** after the owner's "apply all patch"), 3 new defers, 7 rejected:

- **Mobile card-update visibility** (`LeaveRequestsTab.module.css` ≤1100px order rules) — the reorder puts the details card above the list, but a row tap near the bottom re-renders the decision controls off-screen above with no scroll-into-view. Auto-scroll-on-select is interaction design, not glue: it rides the owner's "mobile design we will do later" pass together with the rest of the mobile work.
- **Behavioral cross-tenant pin for the derived-status count subqueries** (`leave.repository.ts`) — the `where tenant_id = $1` pushdown is pinned only as SQL text (repository spec); a behavioral pin needs a second throwaway-tenant fixture in the integration spec. Isolation holds by construction (`leave_request_days.leave_request_id` is an FK to the globally-unique uuid PK, so the predicate is result-neutral — it shrinks the scan only); build the second-tenant fixture if the count SQL is ever touched again.
- **Decline/revoke cache-invalidation pins** (`leaveLoaders.ts` + `AdminLeavePage.test.tsx`) — only approve's badge refresh is pinned; the decline/revoke branches call the same one-line `dropCounts()`. A regression there costs ≤30s of bounded, self-healing badge/pill staleness. Extend the wire-only decline/revoke tests with badge assertions if the shared summary cache is ever reworked.

**Completion record (2026-11-25, later same day).** The owner answered the review halt with "apply all patch". All 11 patch groups applied, plus the CI fix the owner's linked Actions run exposed: `icuLoose()` in AdminLeavePage.test.tsx (en-IN weekday pins match ICU *data*, which ships with the runtime — CI's libicu moves the comma). The keep-vs-revert decision resolved KEEP. The schema-pinned trgm migration was applied to prod and verified (pg_trgm → `extensions`, three GIN `gin_trgm_ops` indexes in `public`, security advisor unchanged). Gates: fenzit-web full gauntlet 1265/1265; fenzit-be typecheck clean, touched unit specs 70/70, real-DB integration 31/31. Post-patch delta review ran in-session (both dispatched review lenses died on the 5-hour usage limit; per standing rule the pass was not skipped): **0 patch / 1 note** — `LeaveRequestsTab.tsx:496`'s singular `explains` line keeps a static-at-mount `role="status"` (same family as the stripped per-balance lines but outside the prescription's scope; no action). The RESOLVED marks above were written in the same pass. Both trees remain **uncommitted pending ship consent**.

## Deferred from: code review (2026-11-25) — console rewrite round, commit 87ff91b

- Skills vs Work Type naming drift: MasterRecordPanel keeps "Skills and Certificates" while Jobs surfaces say "Work Type" — the rewrite doc's own per-section choices; needs a doc-level naming decision.
- Change-history vocabulary: dossier "Change History" vs Salary tab "History" vs blurbs saying "changes" — same idea, three words (rewrite doc's choices).
- Create-CTA splinters: "Create Job" (member card) / "Create New Job" (owner header) / "Create a New Job" (banner) — rewrite doc's choices; needs one owner call.
- Log in / Log Out / sign in never reconciled (login page was outside the rewrite's 8 sections).
- Dossier chip "Attendance changes 3 (authored 2)" — "authored" is dev jargon; needs the overridesAuthored semantics before rewording.
- RunsPanel "Pending Amounts to Recover: ₹X → ₹Y" — the before→after arrow is unexplained for lay readers; tooltip candidate.
- Skip label `never_enrolled` → "PF / Other Benefit Not Added" (owner doc's wording) — check the BE meaning before it ships further; "No Salary Due" for empty_window similarly terse.
- BE-owned raw messages still surface in FE dialogs ("February never has a 29th", override/run-executor lines) — out of FE scope; needs a BE copy pass.
- CSV headers vs table headers drift + punctuation drift batch ("Saved Successfully." vs "Saved successfully.", curly vs straight quotes, "1+ jobs" vs "2+ Jobs Waiting") — one copy-normalization pass.
- waitLabel "1 d" abbreviations vs MeJobActivity's full "1.5 hours" — tight-chip vs feed formats; unify in a design pass.
- Old-register leftovers outside the rewrite's 8 sections: payrollAction.ts, payrollRunAction.ts, leaveLoaders.ts, bulkImport ("Could not look up this address."), config LiveVersionStrip, landing "Log out", and "(no name)" on Overview/Company pages (AdminMePage/AdminCompanyPage) — queued for the next extraction batch.

## Deferred from: code review of leave-balance-panel-tweaks-2026-11-25 (2026-11-25)

- Mode-null/'none' accrual fall-through unpinned in the math specs — pre-existing: the old "disabled or without a mode" case only ever exercised enabled:false. The fall-through is caller-guarded (readBalancesFor excludes mode-none and remnant rows before derivation), so a spec pin would document the guard, not protect behavior.
- Over-consumed allowance block clamps remaining to 0 — pre-existing display contract (LeaveRequestsTab.tsx Math.max clamp): used caps at gross and the overdraw past it is silent. The disabled gate makes negative remaining slightly more likely (accrual zeroed retroactively), so if owners ever want "−2 days remaining" or a true used count, this is the surface to change.
- .allowOff fade class binding is never asserted in tests — the bun test stub resolves CSS-module keys to undefined (className renders "undefined undefined" in RTL), so class-name asserts are impossible in this suite. The "Turned Off" chip is the tested semantic signal; a vite-based test run or a browser pass would verify the fade binding.

## Deferred from: code review of super purge drift fix (2026-11-25)

- Purge confirm screen lists only DELETE counts; the updateSet link-clears (jobs.created_by / jobs.decided_by / report_queue_pauses.paused_by / memberships.invited_by NULLing) are invisible at confirm time — pre-existing pattern from memberships.invited_by, enlarged by the 2026-11-25 drift fix's new updateSet steps. Presentation is a Sally-owned design call (purge-ui.tsx); a "links cleared" section would be the surface if the owner wants it.

## Deferred from: code review of spec-console-loading-overhaul-2026-11-26 (2026-11-26)

- Dialog mid-send lock is pinned by test on one representative only (AddEmployeeDialog, invite flow). The other lock surfaces — AddCustomerDialog, HolidayModal, JobSettingsDialog, LeaveTypeEditor, EmploymentDialog, OverrideDialog and the MembersTable resend — share the same `setLocked(busy)` pattern (owner, 2026-11-26: one test per pattern, not per dialog). Trigger: next time any of those dialogs is touched, fold a lock assert into its test.
- NavSkeleton's per-archetype swap is not unit-asserted — `targetArchetype` is a private function and the archetype mapping was verified in the browser pass (Overview/Employees/Holidays/Jobs/JobDetail). Trigger: next time the AdminPage shell is touched, export-and-pin the mapping or assert the rendered skeleton shape.
- Fetcher-driven loads do not trigger the LoadingOverlay — deliberate owner override (2026-11-26): in-flight mutations show their own button busy states, and the overlay is reserved for navigation/loader loads. If a silent fetcher load ever reads as a hung click (a long server-side action), the overlay's activation predicate is the seam to widen.
- AdminMePage weeklyOffLabel renders `undefined` when the weekly-off day is unset — pre-existing dev-console noise only (no user-visible effect), flagged by the review, outside this diff. Trigger: next time AdminMePage is touched, add the one-line guard.

## Deferred from: code review of plan-24-5c-mobile-manager-surfaces (2026-11-27)

- The manager apply-on-behalf copy contradicts EXPERIENCE Surface 3: the plan's triage #3 deliberately replaced the born-approved copy ("Approve"/"recorded as approved") with "Apply leave"/"It goes to their manager's approval." for a manager; fix the UX document, not the code.
- `deactivated` reads as an ordinary offline technician in the technician pickers (`toTechnician` maps "not active" to offline). Pre-existing mapping; revisit when the BE returns `deactivated` on the `/users/me` technician roster.
- `useTeamLeaveQueue`/`useTeamJobQueue` and `TeamLeavePane`/`TeamJobsPane` are near-clones (~200 lines each). A shared paged-queue hook would stop their postures drifting (they already differ on reject-sheet error handling); larger than this story's scope.

## Deferred from: code review of plan-24-6-web-manager-column-and-editing (2026-11-27, second review)

Four thorough lenses (blind-hunter, edge-case-hunter, verification-gap, intent-alignment) over the uncommitted web polish set (45 files): 21 patches applied (13 code, 8 tests), 1 defer, 30 rejected with reasons in the plan's `## Code Review` block.

- **Client-side "Late N min" duplicates the backend's late math** (`ProfileAttendancePanel.tsx` `lateBy`) — the FE compares the tenant-local check-in minute against `startTime + lateCutoffMinutes`, the same sum `computeLateMinutes` applies in `common/day-status/day-context.ts`; the punch wire carries `status` but no `lateMinutes`. The two agree today (both use the tenant-local clock and the rule covering that day), and the alternative is a BE wire change. Owner: next time the punches payload or the day-status engine is touched, send `lateMinutes`/`isLate` and delete the FE copy.

## Deferred from: code review of the `/users/me` boot-call batching (2026-11-28)

- **The users e2e suite runs outside every gate** — `.husky/pre-push` runs typecheck only, no CI jest job exists, and `bun run test` never loads `test/`. HEAD's copy of `test/users.e2e-spec.ts` was red (4 tests: the missing `.returns()` terminal and the Story 3.7 `pending` bucket), which the batching diff repaired silently. Fix is a repo-wide verification decision — run `test:e2e` in a gate or fold `test/` into jest with its real-DB implications — so it needs the owner's call. Trigger: next change to the verification gates.
- **The profile's stage-2 reads still serialise after the head batch** — `getOwnSkills` / `listProfileJobs` / `getJobCounts` / `getAttendanceAccess` (and the owner roster set) need only ids the request already carries, yet still wait for the head batch. Pre-existing; folding them in needs its own error-precedence decision. Trigger: next time `/users/me` latency is touched.
- **The batching gain is unmeasured** — the ~0.5–0.7 s estimate comes from the slow-api audit's RTT floor, not from this change. Trigger: next `fenzit-be` deploy; run the audit's two-sample warm probe of `/users/me` before/after.

- source_plan: `artifacts/implementation-artifacts/plan-account-section-revamp.md`
  summary: Attendance setup hub completion card and per-row setup state ("2 steps left", "2 offices", "200 of 200", weekly-off/holiday state) are not built — the hub has no offices/enrolments/holidays reads today.
  evidence: The compact grouped rows shipped in phase 1; the approved design's state card needs three additional GETs and their loading/error states. Owner: this plan; pick up when the Attendance hub gets a focus refresh, or when the setup endpoints gain a combined status response.

## Deferred from: code review of the super purge reporting-tree fix (2026-11-29)

Four thorough lenses (blind-hunter, edge-case-hunter, verification-gap, intent-alignment) over the uncommitted `fenzit-be` scripts/super set: 14 patches applied (8 code, 6 tests), 2 defer, 1 false and 2 low rejected, 1 owner decision. No plan file existed, so the block below is the only record.

- **The live drift probe is opt-in, so the default gate never checks the snapshot** — `SUPER_LIVE_DRIFT=1` gates the only test that reads `pg_constraint`; `.husky/pre-push` runs typecheck + `test:super` only. A mis-transcribed edge passes every stub test while every real purge aborts. Deliberate: a pre-push hook should not reach a real database, so the fix is a scheduled/CI drift check, not a test change. Trigger: next change to the verification gates, or when a scheduled drift check exists.
- **Cleared reporting/inviter links are invisible at the confirm moment** — `countPlan` and `runDeletes` skip `updateSet` steps, so the operator's per-table list and the "Deleted N" receipt never state how many hierarchy links the purge clears (the banner now says they are never restorable, but not how many). Same treatment `invited_by` and `paused_by` already had; fixing it needs a second counter through `Step` → `PreparedPurge` → `PurgeApp` → `PurgeReceipt`. Trigger: next change to the purge confirm screen or the purge receipt.
- Accepted by the owner (2026-11-29), not deferred: purging a manager clears their reports' `manager_id` to NULL instead of re-parenting to the next manager, so story 24-8's "no non-admin member is left without a reporting manager" does not hold for survivors of a purge (`member-remove.ts` re-parents in the ordinary removal path). Approvals fall back to the company admins, the same path a NULL manager already takes. Deliberate consequence of a last-resort destructive tool; revisit only if the purge gains a hierarchy-repair step.

## Deferred from: code review of employee bulk import, group 1 — stories 1 and 5 (2026-11-29)

- **Tests for the stricter employment rules and the tx-composable writes** — UAN/bank shape 422 at PATCH, the 23514 shape mapping, age 14 (exact birthday, 29 Feb, future DOB), `exit_date` reset on re-invite, a `--check` mode for `contract:employment`, and the plan 5 rollback probe. Owner: the employee bulk import test phase, after the owner confirms the feature on the live server.
- **Over-size files** — `members.service.ts` (~1215 lines), `auth.service.ts` (~872), `member-remove.ts` (332). Owner: next time each file is touched for a feature.

## Deferred from: code review of employee bulk import, group 2 — stories 2, 3 and 4 (2026-11-29)

- Request-level tests for the CSV body parser (`text/csv; charset=utf-8` reaches the parse route as a Buffer, leading zeros kept) and the plan 4 test list. Owner: the test phase after the owner confirms the feature.
- Windows browsers may send `.csv` as `application/vnd.ms-excel`, `text/plain` or an empty type; the parse route accepts only `text/csv`. Owner: story 8 — the web upload sets `Content-Type: text/csv` from the file extension.

## Deferred from: the 2026-11-30 overnight QA and UI revamp of the employee bulk import

- ~~**Page-level regression tests for the import state inventory**~~ — **done 2026-11-30, fenzit-web `49c81e1`**: 27 tests across `AdminEmployeeImportPage.test.tsx`, `AdminEmployeeImportPage.review.test.tsx`, `AdminEmployeeBatchPage.test.tsx` and `useEmployeeImport.test.tsx`, with the shared `src/testing/employeeImportPageKit.tsx`. They cover `checking`/stale counts, `checkError` + Try again, `SUBSCRIPTION_EXPIRED`, `IMPORT_ALREADY_RUNNING`, idempotency reuse and `IDEMPOTENCY_KEY_REUSED`, both unsaved-work dialogs plus the tab-close warning, page clamp (filter and removal) and discard reset, the no-ready-rows reason, `signedOut -> /login` (loaders, commit and poll) and the hidden/offline pause and resume, the interrupted copy, the batch loader's not-found/failed pages and the poll's schedule/stop rhythm. Writing them exposed three defects, all fixed in the same commit: refusals other than `IMPORT_ALREADY_RUNNING` hid the notice behind the open dialog; the dialog-owned invite mode would have flipped "Send later" back to "Send now" on a retry (a new fingerprint and key, so a second batch and SMS); and a 401 at commit left the page with no sign-in path. The pending debounce is now cleared on unmount, and the review count says "1 row" not "1 rows".
- **The refusal notice can be below the fold on a long sheet.** It renders between the review card and the sticky bar, so after the dialog closes the owner may not see it without scrolling. Needs a design decision (notice in/near the sticky bar) or a manual 360/1280 px check with a 300-row sheet. Owner: design + the owner's live check.
- **The poll's failure handling is still unexercised**: the 5-second backoff after 30 seconds, `MAX_POLL_FAILURES` (three in a row), the permanent-4xx path and the poll-error Try again. Owner: the test phase.
- **The 5 MB client refusal has no browser test.** The browser harness caps uploads at 5 MiB, so only the code path is checked; the server's `TOO_BIG` is covered. Owner: a Playwright test when one exists.
- **Status words are the sheet column, not a prose reason.** "Duplicate" / "Shared bank account" would need a reason code on the wire. The message strip and the error-rows download carry the reason. Owner: a BE contract change if the owner wants the short reasons.
- **History filters are client-side over the loaded page** because the endpoint is cursor-paged; the copy says so. Owner: a BE `status`/`limit` query for a filtered statement view.
- **No batch-level "Resend an invite".** The SMS card states the outcome only; the resend endpoint is per membership. Owner: a product decision.
- **The undo state machines stay separate** (batch result card vs history panel) and share `undoFailure` for copy and blockers. Owner: fold into one hook if a third surface appears.

## Deferred from: applying the employee bulk import copy rewrite (2026-11-30)

- **Old .xlsx templates are refused by design.** The employee-sheet headers changed (Role → Access type, Reports to → Manager, Skills → Work skills, Employee code → Employee ID, Designation → Job title, PAN/UAN/IFSC/Bank account suffixes) and `TEMPLATE_VERSION` is now 2, so an old template gets "You are using an old Excel template. Please download the latest one." CSV files keep working through header aliases. Owner: accept the one-time re-download, or keep v1 headers forever (not recommended).
- ~~**Backend typecheck is blocked by unrelated work.**~~ **Done 2026-11-30, fenzit-be `f2b19c3`**: the default-JSON-parser type is narrowed once at the assignment, so the cast-free call checks; the one-hour boundary flake in the report-queue pause test was fixed (`71b7d4b`), and the remaining formatting-only working tree was committed (`0881e13`). Backend full jest is 3993 pass / 0 fail.
- **Deploy order matters for the new column names.** fenzit-be must deploy first (row issues now carry "Access type", "Manager", "Work skills", "Employee ID", …); a new web build against the old BE would show the old column names in the status chips and message strips.
- **Template v2 aliases are untested.** `employee-import.columns.ts` bumps the template to v2, renames the employee-sheet headers and accepts the old names through `aliases` (`matchHeaders` in `employee-import.parse.ts`). The backend import jest suite has no test that an old CSV header still maps, or that an old .xlsx gets `OLD_TEMPLATE`. Owner: the next backend test pass; the parser is private, so a small exported helper or a workbook fixture is needed.
- **The zero-created result layout is untested.** `BatchResult` now hides the normal lede and the "sent to all" sentence when `created === 0`, so a batch whose rows all failed or were skipped shows only the counts and the failure note. No component test covers that state. Owner: the next result-screen test pass.


## Admin console audit (2026-11-30)

Six read-only auditors swept the 25 owner-console routes. Twelve defects were fixed
in the same pass (see commit message for the list). The rest are recorded here with
an owner; anything needing an owner decision is marked ASK.

- source_spec: `admin console audit (2026-11-30)`
  owner: jobs pagination story (BE + FE)
  summary: The member jobs table is fed by `fetchJobs` (`src/features/admin/companyApi.ts:438`), which merges four scopes each capped at `limit=25` and returns no `hasMore`. Members with more than 100 jobs silently lose the rest, and the client-side search and "Earliest First" sort run only over that truncated subset.
  evidence: `src/pages/AdminJobsPage.tsx:238` renders the merged list; `:153` filters it in the browser. A real job can answer "No jobs match your search." Fix needs a cursor/total from the BE, then a "Showing 100 of N" line and paging in the FE.

- source_spec: `admin console audit (2026-11-30)`
  owner: payroll hardening
  summary: Three defects in `src/features/admin/components/payroll/RunsPanel.tsx`: "Calculate Again" (`:236`) re-posts a completed month with no confirmation; a `useEffect` watcher (`:76`) polls every 5-60 s with an eslint-disable whose stated reason is false; `run.errorMessage` (`:126`) renders a raw BE string to the owner.
  evidence: The lock dialog in the same file already establishes the confirm pattern this re-run lacks. The watcher bypasses the loader-owned rule; the error line bypasses `messageForError`.

- source_spec: `admin console audit (2026-11-30)`
  owner: leave/holidays mobile pass
  summary: Month grids do not survive 360 px. `LeaveCalendarGrid.module.css:8` uses `repeat(7, minmax(0,1fr))` with 105 px cells and clipped names (~40 px columns, under the 44 px tap target); `AdminHolidaysPage.module.css:225` has the same seven-column pattern.
  evidence: Reported against standard §5 (mobile web worked at 360/390). Fix is a day-list below ~480 px, or a horizontally scrolled grid with ≥44 px columns.

- source_spec: `admin console audit (2026-11-30)`
  owner: settings design-token cleanup
  summary: `AdminConfigPage.module.css:3` re-declares 13 design tokens as raw hex inside `.page`; `AdminCompanyPage.module.css:137` carries ~15 raw colours/shadows; the chart palette in `AdminCompanyPage.tsx:20` is raw hex in TSX with inline-styled legend dots.
  evidence: Breaks "design from tokens"; token/contrast fixes cannot reach these screens. Change the palette in `fenzit-app` and re-sync, then map to `--color-status-*`, `--shadow-*`, `--radius-pill`.

- source_spec: `admin console audit (2026-11-30)`
  owner: company settings story
  summary: `SubscriptionSection.tsx:42` saves the subscription end date with a component-level `apiFetch` (token read at `:33`, loader value copied into state at `:25`) instead of a route action/fetcher.
  evidence: Bypasses the loader/action contract, the pending/error contract and the single error-mapping path. Move it to a `save-subscription` intent on `adminAccountAction` and submit with `useFetcher`.

- source_spec: `admin console audit (2026-11-30)`
  owner: console error-state pass
  summary: Failed loader screens with no retry control: `AdminEmployeesPage.tsx:44`, `AdminEmployeeImportPage.tsx:85`, `AdminHolidaysPage.tsx:67`, `HolidaysSchedulePage.tsx:74`, `AdminHolidayUploadPage.tsx:87`, `AdminCustomersPage.tsx:63`, `AdminAccountPage.tsx:91`, `AdminReportsPage.tsx:25`, the five profile tabs (`ProfileJobsPanel.tsx:19`, `ProfileAttendancePanel.tsx:52`, `ProfileLeavePanel.tsx:29/67`, `ProfilePayrollPanel.tsx:61/116`), and `MeJobActivity.tsx:81/153`.
  evidence: `AdminAttendancePage.tsx:73` and `AdminEmployeeProfilePage.tsx:100` already establish the `useRevalidator().revalidate()` retry pattern; copy it. Several of these tell the owner to "open the page again from the menu".

- source_spec: `admin console audit (2026-11-30)`
  owner: leave/holidays icon pass
  summary: Emoji stand in for UI icons in 22 places (`HolidaysSchedulePage.tsx:172/179/356`, `AdminHolidaysPage.tsx:340`, `HolidayInspectorSidebar.tsx:108/141/201`, `HolidayModal.tsx:212/222`).
  evidence: Standard §5 bans emoji in product UI; they render differently per platform and are read aloud. The hand-drawn stat SVGs on `HolidaysSchedulePage.tsx:450-523` are NOT a defect: the file documents them as an owner decision (2026-11-28) and the rule's exception covers them.

- source_spec: `admin console audit (2026-11-30)`
  owner: console shell
  summary: Three shell gaps: `adminLoader.ts:194/:173` refuses a role with a bare redirect and no message (and a 403 on `/users/me` leaves for `/login` unexplained); the disabled "Settings" rail item is a focusable `span role="link"` whose only reason is a `title` tooltip (`AdminPage.tsx:224`); the collapsed rail's expand toggle is `opacity:0; pointer-events:none` until hover (`AdminPage.module.css:668`), and the top bar/content have no `env(safe-area-inset-*)`.
  evidence: A refused role must say why; a disabled control must say why and must not be a dead link; a control must never be hover-only. The rail rows are also 34 px and the toggle 24 px (target ≥44 px).

- source_spec: `admin console audit (2026-11-30)`
  owner: employee profile dialog
  summary: `AdminEmployeeProfilePage.tsx:327` re-opens "Edit Profile" with `employment.data ?? {state:"loading"}` while the fetcher is still in flight, so `EmploymentForm` seeds `useState(() => seedValues(employment))` from the previous result and keeps it for the whole open.
  evidence: Statutory/bank data is reviewed and saved against a stale snapshot. Key the dialog on a completed load (or clear the fetcher data on open) and render loading/not-found from `employment.state`.

- source_spec: `admin console audit (2026-11-30)`
  owner: CSS debt sweep (next time each file is touched)
  summary: Element selectors inside CSS Modules: `.table th/td` (`AdminAttendancePage.module.css:149`, `HolidaysSchedulePage.module.css:246/257`, `AdminHolidayUploadPage.module.css:416/427`, `MembersTable.module.css:8/64`, `AdminJobDetailPage.module.css:183`), `.table th/td` in `DossierSections`/`JobsTable`, `a.name:hover` (`MembersTable.module.css:102`), `button.day` (`LeaveCalendarGrid.module.css:48`), `.ruleRow dt/dd` (`ProfileAttendancePanel.module.css:58/63`), `.crumb a`/`.back a`/`.shot img`/`.form input[type=…]` in `AdminJobDetailPage`/`AdminMeNewJobPage`, `.navGlyph svg` and `.index li + li` (`AdminPage.module.css:395/580/733`).
  evidence: Standard §5 says class selectors only; `check:styles` does not catch it. Fix each when that file is next edited (add a class, keep the markup).

- source_spec: `admin console audit (2026-11-30)`
  owner: refactor epics (split by concern, not by line count)
  summary: Over the ~300-line rule: `adminBrowseLoaders.ts` 1038, `AdminCompanyPage.tsx` 989, `AdminHolidayUploadPage.tsx` 802, `companyApi.ts` 758, `AdminPage.tsx` 674, `RunsPanel.tsx` 664, `LeaveRequestsTab.tsx` 596, `HolidaysSchedulePage.tsx` 523, `CalendarPanel.tsx` 509, `AdminHolidaysPage.tsx` 501, `EmploymentForm.tsx` 496, `DossierSections.tsx` 427.
  evidence: Each is a genuine review/merge hazard; split along component or endpoint seams.

- source_spec: `admin console audit (2026-11-30)`
  owner: import history
  summary: `ImportHistory.tsx:40` copies the loader's `HistoryPage` into `useState` and mutates it (`setItems` on load-more and on undo); `AdminConfigPage.tsx:120` pushes action results into a toast from a `useEffect`; `config/play/SyncStamp.tsx:45` never clears its refresh timers on unmount; `AdminHelpPage.tsx:67` never clears its "Copied" timer.
  evidence: Server data must not be copied into local state, and a timer that outlives its screen fires requests and setState after unmount. Keep the page cursor in the URL/loader; render action results inline; clear timers in a hook under `src/hooks/`.

- source_spec: `admin console audit (2026-11-30)`
  owner: ASK the owner (design decision)
  summary: Destructive actions with no confirmation: `AdminDeletionRequestsPage.tsx:128` ("Mark as done" / "Reject request" are final), and `RunsPanel.tsx:236` (covered above under payroll hardening).
  evidence: The BE allows one resolve, so a mis-tap closes a privacy request permanently. Both want the confirm-in-place pattern the reports page already uses. Owner decision: same pattern, or a modal naming the person?

- source_spec: `admin console audit (2026-11-30)`
  owner: ASK the owner (ARIA contract)
  summary: `ConsoleFilterDropdown.tsx:90` claims `role="listbox"` with `role="option"` buttons but contains a search input and Reset/Apply buttons, and `aria-haspopup="listbox"` (`:77`) promises a keyboard contract that is not implemented; page tab strips (`Tabs.tsx:54`) are `<nav>` links with `aria-current` and no `role="tabpanel"` relationship.
  evidence: Wrong ARIA announces a listbox that does not behave like one, and a tab panel that is not linked. Two ways to settle each: implement the full pattern (arrow keys, `aria-activedescendant`), or step back to a disclosure and an `aria-labelledby` panel. Owner picks per surface.

- source_spec: `admin console audit (2026-11-30)`
  owner: test pass after the owner confirms on a device (test-timing rule)
  summary: The audit fixes ship without new assertions. The verification-gap lens listed the exact cases to write: the report card's saved/blocked outcome, contact-form focus plus `aria-describedby`, undo panel focus-on-re-render, the activity feed's "New" marker on unread rows only, the "1 Day Available" singular, a payslip row whose period reads "October 2026", exactly one `main` landmark on the profile's not-found state, and an h1 on the App settings refusal.
  evidence: `AdminAttendancePage.test.tsx:170-204`, `router.call-back.test.tsx:68-78`, `ImportHistory.test.tsx:75-85`, `AdminJobsPage.test.tsx:912-945`, `AdminEmployeeProfilePage.test.tsx:879-895`, `:996-1003` all pass while exercising none of the new branches; `AdminConfigPage` has no test file at all. Write them when the owner confirms the behaviour, per the repo's implement -> confirm -> test rule.

- source_spec: `admin console audit (2026-11-30)`
  owner: next time `/admin/me` is touched
  summary: `AdminMePage.tsx:14` throws during tests — `weeklyOffLabel(days)` receives `undefined` and reads `days.length` — caught only by the router error boundary. Tests for `AdminPayrollPage.tabs` and `AdminCompanyPage` log the TypeError on every run.
  evidence: Pre-existing, unrelated to this batch (the file is untouched by it). The owner is redirected away from `/admin/me` today, so the screen is rarely reached, but an employee account can render it. Guard `days` with `?? []` and give the page a fixture.

- source_spec: `admin console audit (2026-11-30)` / code review triage
  owner: next time the contact forms are touched
  summary: Four review points on `src/features/landing/components/ContactForms.tsx` were left unpatched: (1) `useFocusFirstError` keys on the message text, so a second submit failing the same way never moves focus again — key it per submit; (2) the live region is emptied whenever a field is marked, so if focus cannot land the error is announced to no one — carry the text in the live region always; (3) a `contact` error marks phone and email invalid and focuses phone although either would do; (4) the `call-back-error` / `demo-error` ids are written twice each — use `useId()`.
  evidence: Raised by the Blind Hunter lens. (1) and (2) are real edge cases, (3) is the action's own semantics, (4) is a rename hazard. All four are small; none blocks the current behaviour.

- source_spec: `admin console audit (2026-11-30)` / code review triage
  owner: next time a download is added or touched
  summary: The "never claim a download that did not start" fix landed in `ReportExportCard` only. `employeeImport/saveBlob.ts` still revokes its object URL immediately after `click()` (fails on slow devices) and reports nothing; `EmployeesExport.tsx` and `AttendanceExport.tsx` call it without an outcome. Fold all three into one helper that returns whether the file reached the browser and delays the revoke.
  evidence: Blind Hunter lens, verified against `saveBlob.ts`. The same false-success class the report card just lost.

- source_spec: `admin console audit (2026-11-30)` / code review triage
  owner: leave/holidays copy pass
  summary: `LeaveRequestsTab.tsx` still renders `{balance.name} days allowance` with its own local `dayWord`, so "1 days" can still appear there; the profile card was the only one fixed.
  evidence: Blind Hunter lens. One shared `pluralDays` helper next to `accrualCaption` removes the pair.

### Admin console audit — batch 2 (2026-11-30)

Closed since the ledger was written (do not re-open):
- Every failed console load now offers a working retry through `features/admin/components/LoadFailed.tsx` (employees, bulk import, the three holiday screens, customers, photo reports, all five profile tabs, the two member job cards, the approval queue, and every payroll tab). The ledger's "console error-state pass" entry is done.
- `requireConsoleRole` redirects with `?denied=<address>` and the shell says "That page is for Fenzit staff only", so a hand-typed section is no longer a silent bounce. The "console shell" entry's refusal half is done.
- The payroll runs tab no longer prints the BE's developer string for a failed run, and its polling watcher's exception is documented honestly with the unused eslint-disable removed.
- The re-opened employment dialog shows its loading state instead of the previous fetch's statutory data.
- The 10 emoji glyphs in the holiday screens are lucide icons now (the hand-drawn stat SVGs stay: documented owner decision).

Accepted, with reason:
- `AdminConfigPage.module.css` keeps its local token block: the file states it is a deliberate "Jira (Atlassian) look for this page only" decision, so it is a design choice, not drift. Changing it is an owner call.
- `✓`, `✗` and `★` stay as text marks: monochrome glyphs in running text, not emoji, and they read consistently in every browser.

### Admin console audit — the four decisions (2026-11-30)

Taken by the agent under the owner's "go with your best decision". Do not re-ask:

1. **Final actions confirm in place** (not a modal): deletion requests show the consequence and "Yes, mark it done" / "Yes, reject it" / "Keep it open"; a payroll re-run says the month's slips will be replaced, with "Keep this month's slips". A first calculation still runs on one press.
2. **The console filter dropdown is a disclosure, not a listbox.** It holds a search field, toggle buttons and Apply/Reset, so it exposes `aria-expanded`/`aria-controls` on the trigger and `aria-pressed` on the options. The tab strips stay plain navigation links with `aria-current` — they change the URL, so a `tablist` contract would be a lie.
3. **Month grids scroll, they do not become lists.** The leave calendar keeps 44px day cells and scrolls inside its card below 640px, in a focusable region, so the month context survives on a phone. The holidays 7-column grid still needs the same treatment (owner: next time that screen is touched).
4. **List limits are stated, not hidden.** `fetchJobs` returns `hasMore`; the member jobs table says it shows the latest jobs in each timeline and the empty-search copy no longer claims a job does not exist inside an incomplete list. True cursor paging for the member view is still open (the BE already returns `nextCursor`/`hasMore`): owner, member-jobs paging story.

- source_spec: `admin console audit (2026-11-30)`
  owner: RESOLVED (2026-11-30, `fenzit-web` bec8dfc)
  summary: The holiday calendar's seven-column grid got the same treatment as the leave grid: 44px minimum day cells, horizontal scroll inside the card below 640px, focusable region named with its month.
  evidence: Overlaps the "leave/holidays mobile pass" entry, whose month-grid half is now done for both calendars. What remains there is copy and icon polish only.

- source_spec: `admin console audit (2026-11-30)`
  owner: RESOLVED (2026-11-30, `fenzit-web` cfcfd37)
  summary: The test pass the verification-gap lens asked for is written: report download honesty both ways, contact-form focus plus `aria-describedby`, the "New" marker on unread rows only, a one-day balance, a payslip's month label, one `main` landmark in the profile's not-found state, the payroll re-run and deletion confirms (including declining), and a failed employees load retrying. Ten new tests, three strengthened assertions; the suite is 1599.
  evidence: Writing them caught one real gap: the payroll re-run's "this replaces the month's slips" line showed before the press instead of with the confirm, so the confirm appeared with no explanation. Fixed in the same commit.

### Dev-client SMS skip — review follow-ups (2026-12-02)

- source_spec: `artifacts/implementation-artifacts/spec-dev-client-sms-skip.md`
  owner: next time the OTP screens are touched (`fenzit-app/src/features/auth/screens/OtpScreen.tsx`, `fenzit-web/src/features/login/components/LoginForm.tsx`)
  summary: Both screens still say a code was sent, and neither names the master code, so a developer using a debug build reaches the code step with no code to type. A dev-build line ("No SMS is sent from a development build; use the master code") would close it.
  evidence: The skip makes the send a deliberate no-op (spec-dev-client-sms-skip), while the copy is unchanged. The master code (1039) is documented only in the spec and `.env.example`. New user-facing copy, so it stayed out of this change.

- source_spec: `artifacts/implementation-artifacts/spec-dev-client-sms-skip.md`
  owner: next time the resend toast in `fenzit-web/src/features/admin/components/MembersTable.tsx` is touched
  summary: The resend toast is always pushed with the `success` tone, so "No SMS was sent again…" (and the older `failed` / `refused_cap` lines) arrives as a green success. The new `skipped_dev_client` status inherits it.
  evidence: `pushToast(resendOutcomeLine(mine.smsStatus), "success")` at `MembersTable.tsx:52`; the tone is not derived from the outcome. Pre-existing for every non-sent status, so this change did not widen the harm beyond one more value.

- source_spec: `artifacts/implementation-artifacts/spec-dev-client-sms-skip.md`
  owner: whoever applies `20261130000002_employee_import_batches` on Fenzit-dev
  summary: `20261202000001_skipped_dev_client_status.sql` skipped the `employee_import_rows` widening there because the table does not exist yet. When the later migration creates it with the old seven-value check, this file must be re-run on that project (its `if exists` guards make that safe) or the import path cannot store `skipped_dev_client`.
  evidence: Verified live: Fenzit-dev has `skipped_dev_client` on `invite_sms_audit` only. Recorded in the migration header as well.

- source_spec: `artifacts/implementation-artifacts/spec-dev-client-sms-skip.md`
  owner: a "member SMS status on the web roster" story
  summary: The web members table carries no per-row SMS status (`MemberRow` has none), so a dev-skipped invite looks exactly like a sent one once the dialog closes, and the row still offers "Send Invitation Again" — while the app hides Resend for the same status. Nothing breaks (a resend is skipped and says so), but the two clients disagree about one outcome.
  evidence: `fenzit-web/src/features/admin/companyApi.ts` `MemberRow` has no `smsStatus`; `MembersTable.tsx` always renders the resend control for an invited row. Surfacing it needs a BE list field plus web copy — out of this change's scope.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: Email self-service skips the `/auth/email/link` write-once and anti-enumeration cap.
  evidence: The owner chose an editable email on 2026-12-02, so `PATCH /users/me` accepts a new address at will and answers 409 `EMAIL_TAKEN` when it belongs to someone else. The existing link endpoint refuses a second link and caps taken-email answers at 5 per 10 minutes; that cap is not carried over. Email login is still a dev-only shortcut, so the exposure is pre-launch only. Trigger: the go-live gate that removes the dev email login must add the same per-user cap to `PATCH /users/me` (or move the email write onto a link-style service).

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: `PATCH /company` is two writes, not one transaction.
  evidence: Business types are replaced through PostgREST (`tenant_business_types` upsert/delete) and the scalar fields through a second `tenants` update. A failure between them leaves the types changed while the name/address/GSTIN/UPI stayed. This is the shipped shape (GSTIN already had it); the profile story adds scalar fields to the same path. Trigger: next time `company.service.ts` is touched, move both writes onto one `PgPoolFactory` transaction (or accept and document the partial state).

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: Fenzit staff company edits (`updateCompanyAsStaff`) write no audit row.
  evidence: `auth.service.ts` updates `company_name`, `state_code`, `address` and `upi_vpa` for a platform admin with no `write_audit_row` call, while the owner's `PATCH /company` now writes `company.details_update`. The audit trail looks complete but misses staff edits. Trigger: the staff company-update path.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: The web's generated employment contract still disagrees with the backend.
  evidence: `employmentContract.generated.ts` says `uanNumber` maxLength 20 and `bankAccountNumber` 35; the backend DTO and schema say 12 and 18. `check:employment-contract` only compares the web's own two files, so it passes. The Profile card does not read those limits (it uses the labels only), so nothing breaks today. Trigger: the next employment-contract sync (`bun run contract:employment` in fenzit-be → `sync:employment-contract` in fenzit-web).

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: Organisation logo does not yet reach report PDFs or the employee app.
  evidence: The stored `tenants.logo_key`, the presigned `logoUrl` and the console surfaces ship now; the PDF brand kit still embeds the Fenzit logo and the app has no tenant logo surface. Deliberate scope split (owner decision 2026-12-02). Trigger: the first report-design change after this ships, or an explicit "logo everywhere" story.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: An older backend silently drops the new `PATCH /company` fields with a 200.
  evidence: The global pipe strips unknown keys, so a console deployed ahead of the backend would report "Saved" for company name/address/UPI while only GSTIN and business types were written. This story is backend-first and the settings action revalidates from `/users/me`, so a live skew is visible as unchanged values; the app does not yet compare the echoed values. Trigger: the first independent web deploy after this story, if backend-first cannot be guaranteed.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: Email self-service has no verification step, so a typo changes the sign-in identity.
  evidence: `PATCH /users/me` writes `users.email`, which is what email login looks the person up by. The owner asked for an editable email (2026-12-02) but no confirmation mail, re-authentication or "recent login" requirement was in scope. `EMAIL_TAKEN` is the only guard. Trigger: the same go-live gate as the anti-enumeration cap above; a verify-then-swap flow is the natural fix.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: `EMAIL_TAKEN` and `DUPLICATE_RESOURCE` mean the same thing on two different endpoints.
  evidence: `EmailLinkService` answers 409 `DUPLICATE_RESOURCE` for "that email is already linked"; `PATCH /users/me` answers 409 `EMAIL_TAKEN` for the same condition. Both are mapped in `errorMessages.ts`, so nothing breaks, but a client branching on codes needs two cases for one fact. Trigger: the next email-path change; pick one code for both.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: A person whose membership is `invited` or `removed` can still write their own employment fields.
  evidence: `readEmploymentInTx` matches `user_id` + `tenant_id` without a `status = 'active'` filter, so a non-active membership row can be updated through `PATCH /users/me`, and `write_audit_row` then raises (caught and logged) because the actor has no active membership — the least-authorised writes would be the unaudited ones. Trigger: adding the active-only guard to the employment write, with invited/removed tests.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: The logo/avatar presigned PUT does not pin `ContentLength`, and abandoned uploads are never swept.
  evidence: `getPresignedUploadUrl` signs only the content type, so `LogoUploadRequestDto.sizeBytes` is validated and then unused — a client can PUT an arbitrarily large object to the minted URL until the confirm step refuses it. Separately, every `upload-url` call mints a fresh UUID key and nothing expires an unconfirmed object (no R2 lifecycle rule in `wrangler.json`, no sweeper). Trigger: an R2 lifecycle rule on `avatars/` and `logos/`, plus signing `ContentLength`.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: The tenant-logo CHECK constraint enforces key shape, not tenant ownership.
  evidence: `tenants_logo_key_check` matches `^logos/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$`, which accepts any UUID as the tenant segment, so the migration comment ("a cross-tenant key can never be stored") overstates it. The service's prefix check is the real guard. Trigger: rewriting the constraint as `logo_key ~ ('^logos/' || id::text || '/…')`.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: Audit `changed_fields` mixes column names with present-but-unchanged keys.
  evidence: Employment updates report only columns whose value actually differs (`buildEmploymentUpdate`), but `name`/`email` and the company fields are pushed when present, so re-saving an unchanged form can write an audit row claiming a change. Trigger: the next audit-path change; read the current values and compare before recording.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: The profile tab's success line can be dropped by its own remount key.
  evidence: `ProfileTab` remounts each card with a `key` built from the saved values so drafts re-sync without an effect, which also creates a fresh `useFetcher` — so "Saved." disappears as soon as the revalidation lands, and the company card loses a draft if a revalidation happens mid-edit. Low harm (the save did happen); the fix is deriving the draft from props instead of remounting. Trigger: the next change to these cards.

- source_plan: `artifacts/implementation-artifacts/plan-web-profile-and-org-logo.md`
  summary: A person cannot remove their own photo, and statutory identifiers are shown unmasked.
  evidence: The backend exposes only `POST /users/me/avatar/upload-url` and `PUT /users/me/avatar` (no DELETE), so the console offers "Change" only; PAN/PF/UAN and the full bank account render verbatim in the read-only sheet because the owner asked to see them there. Trigger: a `DELETE /users/me/avatar` route, and a masking decision for the payroll sheet.

## iOS release signing mints a certificate per CI run — RESOLVED 2026-12-02

**Found:** 2026-12-02, iOS release archive on `main` failed with
`error: Choose a certificate to revoke. Your account has reached the maximum number of certificates.`

**Cause:** the job relied on `-allowProvisioningUpdates` alone. A fresh runner
has no private key for the team's single distribution certificate, so Xcode
created a new one every run; Apple allows one distribution certificate per team,
so the slot filled up and archives began failing.

**Fixed:** the team's cloud-managed `Distribution Managed` certificate (private
key unrecoverable) was revoked in the developer portal, and a real
`Apple Distribution: FENZIT TECHNOLOGY LLP (R79896A6GV)` certificate was created
from a key generated for CI, valid to 2027-12-02. It is stored as
`FENZIT_IOS_DIST_P12_BASE64` / `FENZIT_IOS_DIST_P12_PASSWORD` and imported into a
throwaway keychain by `ios-release.yml`; the ASC API key only creates/refreshes
the App Store profile now.

**Owner action (backup):** keep a copy of the `.p12` + password in the password
manager. It is the only private key for that certificate — losing it means
revoking and re-issuing (a 5-minute repeat of this procedure).

**Cleanup done 2026-12-02:** all ten leftover `Development` certificates named
"Created via API" were revoked in the portal. The team now holds exactly one
certificate — the `Apple Distribution: FENZIT TECHNOLOGY LLP (R79896A6GV)` above.
The Profiles list was empty, so no profile had to be removed.

**Verified 2026-12-02:** `ios-release.yml` run 46900160544 on `main` (39e2e68)
passes Tests, Import distribution certificate, Archive and Export App Store IPA,
and publishes the IPA artifact + GitHub release asset. The `Publish to TestFlight`
job still fails with zero steps when dispatched from `main`: the `testflight`
environment allows only the `release` branch (`deployment-branch-policies` →
`release`). Ship by pushing/merging `main` → `release`, not by dispatching from
`main`.

## AppDelegate.window exists only for @react-native-firebase/messaging (upstream)

**Found:** 2026-12-02, iOS 27 launch verify died ~3 s after launch with
SpringBoard `Scene creation failed` and no FenzitApp crash report.

**Cause:** `RNFBMessaging+NSNotificationCenter.m`
(`application_onDidFinishLaunchingNotification:`) sends `-window` to
`UIApplication.shared.delegate` with no `respondsToSelector:` check. The RN
0.88 scene template's `AppDelegate` declares no window, so the app dies with
`-[AppDelegate window]: unrecognized selector sent to instance`. Any scene-based
RN app using RNFB messaging hits this, so it is upstream, not app code.

**Current workaround:** `AppDelegate` declares `var window: UIWindow?` and
`SceneDelegate` mirrors its window into it (the scene still owns the window).
`react-native-reanimated` 4.8.0 does not need it — it guards the same lookup
with `respondsToSelector:` and falls back to `RCTKeyWindow()`.

**Why not just upgrade (checked upstream 2026-12-02):** the guard
(`respondsToSelector(@selector(window))`) shipped in `@react-native-firebase`
**27.1.1**, not in the last v26 release — 26.4.2's source still has the
unguarded call. v27 is not a drop-in: 27.0.0 is “iOS: drop CocoaPods Firebase
matrix; SPM-only”, requires `use_frameworks! :linkage => :dynamic` (this
Podfile is static, and dynamic breaks reanimated), Firebase iOS 13, and Kotlin
Gradle ≥ 2.4.0 on Android (this app is on 2.2.0). The upstream guard also
leaves `rctRootView` nil, so the bridge is not worse for the `isHeadless`
prop (upstream issue #9430 tracks that separately).

**Remove when:** the app migrates to RNFB 27+ (SPM Firebase + dynamic
frameworks + Kotlin 2.4), or messaging is dropped. Grep for
`sharedApplication].delegate.window` in the pod before removing.
Owner: dev. Trigger: next RNFB major upgrade.

**Confirmed on xcode-27 (2026-12-02):** `ios-release.yml` run 46891725701 at
`b9850df` installs pods, passes tests/version gates and archives until signing,
where it stops only on the certificate cap. Nothing else in the iOS 27 archive
path fails, so revoking stale certificates is the whole unblock.

## Submit 1.4.12 for review after 1.4.11 clears (owner action)

**State:** App Store version 1.4.11 is *Waiting for Review* with build 10411
(uploaded before the iOS 27 migration, iOS 26 SDK). 1.4.12 (build 10412, iOS 27
SDK) is uploaded to TestFlight only; uploading did not touch the pending
submission.

**Build 10412 (verified in App Store Connect, 2026-12-02):** upload Complete,
status *Ready to Submit*, expires in 90 days, What to Test set. It has **no
TestFlight group and no testers**, so it cannot be installed from TestFlight
yet — `pilot upload` ran without `--groups`. Before the owner device pass, add
build 10412 to an internal group (TestFlight offers "Create New Internal Group";
automatic distribution can be enabled) or add an individual tester.

**Action:** once 1.4.11 is approved and released, create the 1.4.12 version in
App Store Connect, attach build 10412 and submit. Do **not** try to attach 10412
to 1.4.11 — Apple requires removing a version from review first, and the
marketing versions differ.

**Why it matters:** builds uploaded from April 2027 must use the iOS 27 SDK
(ITMS-90725); 10412 is the first build that satisfies it. 10411 is fine for the
current review window. Owner: owner. Trigger: 1.4.11 approved.

## Deferred from: code review of the console host split (2026-12-03)

- **A session on `fenzit.com` is not a session on `console.fenzit.com`.** The token lives in `localStorage`, which is per origin, so a signed-in visitor follows the public header's Console link and meets the console's sign-in screen once. Owner accepted this when choosing to serve the console on its own host; the fix is a shared session (cookie scoped to `.fenzit.com`), which touches login, logout, the API client and every place the token is read. Owner: the next auth/session change. Trigger: any work on session storage or cross-host sign-in.
- **The bare `https://console.fenzit.com` link depends on a zone redirect rule that is not in git.** The public header's signed-in entry points at the bare host, and only a Cloudflare redirect rule (`console.fenzit.com/` → `/admin`) makes that land on the console; delete or rescope the rule and the link serves the marketing home instead, with every test still green. Owner: the next `wrangler.jsonc` or zone-config change. Trigger: zone rebuild, or moving zone rules to Terraform/API management. Check: `curl -sI https://console.fenzit.com/ | grep -i '^location'` must show `/admin`.
- **Some console deep links answer 404.** `scripts/prerender.ts`'s `CLIENT_ONLY_PATHS` omits routes that exist in `src/app/routes.tsx` — `/admin/reports`, `/admin/settings`, `/admin/company/payroll`, `/admin/company/leave`, `/admin/me/new-job` and the rest — so a refresh or shared link to them returns the shell with a 404 status (verified live on `fenzit.com` on 2026-12-03). Pre-dates the console host, and any route with a parameter can never be shelled this way, so the fix is a real list plus a build-time agreement check. Owner: the next prerender/console deep-link change. Trigger: the first time a console deep link is printed or shared.
- **A production `CORS_ALLOWED_ORIGINS` that omits the console host silently breaks it.** The code default now lists both web hosts, but a value set in the BE environment replaces the defaults and nothing at boot checks that it kept the console host; the failure is a CORS block with no server-side diagnostic. `render.yaml` does not set the variable. Owner: the operator who next edits the BE environment. Trigger: any change to `CORS_ALLOWED_ORIGINS` on Render.

## Deferred from: Epic 28 payroll backend (2026-12-03)

- **`test/payroll-journey.e2e-spec.ts` still pins the OLD contract.** Its calendar legs save a cut-off/pay-date calendar (those routes now answer 410), its November row asserts the old fixture-G prior-period numbers (gross 29,615.39 / PF 2,538.46 / net 26,876.93), and its lock legs lock as a non-owner. The suite only runs with a real database, so normal `bun --no-env-file run test:e2e` skips it and nothing went red. **Owner: story 28-18** (prove the money rules) — rewrite the November row to 30,800.00 / 2,640.00 / 27,960.00, add the Oct-27 October row (net 20,969.22), replace the cut-off legs with the salary-month gates, and fix the lock actor. The unit suites added in 28-2/28-3/28-4 already cover the new rules; this entry is the real-DB journey only. **Added 2026-12-03:** 28-6 removes the calendar and state-rules tables and routes (the journey runs SQL on both tables at `:1905`, `:1926` and calls the routes on ~24 lines); 28-7 refuses adds outside the salary month (the journey stages lines into 2026-09..11); 28-8 adds the recovery and bonus-tag rules; 28-9 changes edit/cancel copy and rules. 28-18 must rewrite for all four. **Added 2026-12-03 (plans 28-10, 28-11):** the journey must also cover repeat create (`repeatMonths`), group cancel, the leaver flag (`employeeLeftOn`), the new lock refusal `PAYROLL_EXTRAS_NOT_IN_RUN`, and the lock legs near `:4637`, `:5307` and `:5534`. **Added 2026-12-04 (story 28-12, built):** the journey must also rewrite variant D (`:3741-3822`) and the clawback leg (`:5108`) for the net floor, assert the "Off-cycle: " earning prefix is gone and recovery sources are `offcycle-recovery:<lineId>:<label>`, cover the `extras_note` figures and `recoveredAmount`, the TDS-all-year legs, the orphan/carry audits, the D14 re-run merge arithmetic, and the F-2 fingerprint race.
- **UPDATE 2026-12-05 (28-18): the old journey is still red in 29 legs.** 28-18 retired the 15 legs whose contract is gone (six 23-4 calendar legs, nine 23-9 extras legs) and added five new extras journey files that pass twice on the real database. Left in place and red, because they cover non-extras behaviour with no replacement: 23-1 (2: migration replay, `/me` keys), 23-6 (11: run fixtures pin the removed 50% cap and calendar), 23-7 (6: lock legs, non-owner locking), 23-9 locked-month legs (2), 23-8 (4: PDF and snapshot), 23-13 (5: leave balances). **Owner: the next payroll-journey rewrite story, or the next time any of those groups is touched.** Owner chose this on 2026-12-05. Also ledgered from the 28-18 review, same owner: the deleted 23-9 legs for two open recovery rows reconciled by row id, the leaver final-run TDS remainder, and re-targeting an orphaned line have no replacement yet; the TDS leg and the seed's December-to-January month need a look near March and December.

- **The mocked e2e suite is red on `main`, independent of Epic 28.** `bun --no-env-file run test:e2e` fails 13 suites / 218 tests at `subscription-expiry.guard.ts` (`from('tenants').select(...)` is missing from the older fake Supabase clients in those specs), exactly as it does at the parent of the 28-2..28-4 work. The plans' "e2e must pass" gate therefore cannot be met in this environment; the failure counts were compared instead. **Owner:** the next change that touches `test/helpers/**` or a mocked Supabase fake — add the chainable `from('tenants').select().eq().maybeSingle()` returning `{data:null,error:null}` to the shared fake and delete the per-spec copies.

- **RESOLVED 2026-12-04 (28-11).** The stale lock remedy copy is rewritten to "add it as an extra payment in the next salary month", the staged list is always `[]`, and the journey asserts `extra payment`.

- **History labels for the two new audit actions.** `payroll.offcycle_repeat_staged` and `payroll.offcycle_repeat_cancelled` (28-10) have no friendly label in the History tab, so they show the raw action name. **Owner: story 28-14** (web repeat UI). Found while planning 28-10, 2026-12-03. **RESOLVED 2026-12-04 by web stories 28-13..28-16.**
- **The leaver flag (`employeeLeftOn`) only checks `exit_date`.** It misses an inactive Employee, one with no join date, and one who joins after the line's month. **Owner: story 28-14** (it renders the flag). Found while reviewing plan 28-10, 2026-12-03. **RESOLVED 2026-12-04 by web stories 28-13..28-16.**
- **Stop reading `confirmation.stagedOffCycleLines` in the web lock card.** 28-11 keeps the key as `[]` only because the deployed `RunsLockCard.tsx:70` reads it unguarded. **Owner: story 28-15.** Handover: read `current` (the month status `stagedExtras`), never a viewed month. After 28-15 deploys, a later BE change may drop the key. Found while planning 28-11, 2026-12-03. **RESOLVED 2026-12-04 by web stories 28-13..28-16.**

## Deferred from: code review of plan-28-5-web-salary-screens-without-the-calendar (2026-12-03)

- **`RunsPanel.tsx` is 574 lines** after the RunsLockCard extraction (the ~300-line guide). The story split the card that changed; HistoryCard, RunCard, SummaryCard and LooseEnds still live in the file. **Owner: story 28-13** (it touches the file again). Trigger: any further Runs-tab work. **RESOLVED 2026-12-04 by web stories 28-13..28-16.**
- **`firstSalaryMonth` is fetched and never shown.** `GET /payroll/settings` carries it, but with the Salary Calendar tab gone no console surface states the first month salary can be paid. The value decides whether the current month can run at all, so it needs an owner-chosen home (the divisor card is the obvious one). **Owner: the next payroll-settings UI change** (28-13). Trigger: the first merchant question about why a month cannot run. **RESOLVED 2026-12-04 by web stories 28-13..28-16.**
- **The locked receipt omits `lockedBy`.** `LockView` carries the actor id and the receipt shows only "Locked At"; the old Runs panel did the same, so this is pre-existing. The members list is already loaded on the tab. **Owner: the next lock-card change.** Trigger: any request to see who locked a month.
- **A successful lock can lose its receipt when the follow-up reads fail.** The action redirects to the locked month (D15) and the receipt is re-derived from fresh reads; if the lock/status read fails, the owner lands on the retry line after a permanent, irreversible write. A flash payload would carry the `LockView` the action already has. **Owner: the next lock-flow change.** Trigger: a production report of a lock with no confirmation, or any re-work of the lock redirect.
- **The reminder copy can contradict the month's gates.** D4 fixes the sentences, so the due line says "Run salary" even when `canRun` is false, and the owner's awaiting-lock line says "Review and lock" even when `canLock` is false (the lock card below states the backend's reason). Changing the copy is an owner wording decision. **Owner: the owner, at the next salary-screens review.** Trigger: merchant confusion reported on the Salary Runs tab.
- **The divisor card lost the old calendar's worked example, and the statutory pay day is a literal `7` in three strings.** D6/C5 fixed the card's copy; an example ("₹26,000 ÷ 26 = ₹1,000 a day") or a backend-owned deadline is a product decision, not a bug. **Owner: the owner, at the next salary-screens review.** Trigger: a merchant asks what changing the divisor does.

- **Extras write buttons show for a non-owner admin, though the extras action is owner-only** (28-13..16 web review). Owner: the payroll approval story, which decides who may act. Until then a non-owner sees the buttons and every save is refused.
- **Run summary orphan advice matches the skip by employee display name, and its Extra Payments link drops the month** (28-15 web review). Owner: next time `RunsSummaryCard` is touched; needs the BE to send a membership id with each skip.
- **`payroll-journey.e2e-spec.ts` is stale: 44 of 81 legs fail on the old 23-x flow.** Owner: next time the payroll e2e is touched.
- **Web authority refusals have no distinct `error_code`** (28-20 review). The BE throws plain `FORBIDDEN` from `write-guard.ts` / `authority-set.ts`, so the web deny-lists the guard's own texts. Owner: next time either file is touched; add a code and switch `refusalMessage` to an allow-list.
- **Oversize files touched by 28-20**: `leave-read.service.ts`, `leave.repository.ts`, web `AdminEmployeeProfilePage.tsx`, app `AttendanceTabScreen.tsx`. Owner: next time each file is touched, extract as named in plan 28-20.

## Deferred from: 2026-12-11 production DB performance review (Fenzit-Be + Fenzit-dev)

Accepted decisions from this review are recorded in
`artifacts/implementation-artifacts/db-review-2026-12-11-fenzit-be.md`, not here
— they have no owner to pick them up.

- **`public.tenants_timezone_guard` scans `pg_timezone_names` on every tenant write.** 1,371 calls at 542 ms avg on Fenzit-Be (1.7% of cumulative statement time), and 1,134 calls at 97.9 ms on Fenzit-dev — the dev figure comes from dev's own statement statistics, not the 24 h API window, in which dev served no traffic. The guard (`20260926000001_tenants_timezone.sql`) validates `new.timezone` by scanning the tz catalogue; a `now() at time zone new.timezone` cast inside a `begin ... exception` block is the cheap equivalent, but it accepts abbreviations that `pg_timezone_names` rejects, so it is a validation-semantics change rather than a mechanical swap. **Owner: the next change to `20260926000001_tenants_timezone.sql` or to tenant onboarding.** Trigger: a tenant create takes over ~1 s for the owner, or `tenants` gains a bulk-import path.
- **`attendance_attempts` carries 16,638 seq scans and the source is not yet identified.** The reminder cron is *not* the cause: `public.attendance_run_reminders()` never references the table (checked across `20260929000004` and every later recreation). The candidates are the mocked-attempt strip query in `src/attendance/dashboard-flags.ts` and the nightly coordinate-prune cron body in `20260929000004_attendance_run_reminders.sql`, whose `outcome <> 'ok' and latitude is not null and attempted_at < ...` predicate no index covers. **Owner: the next change to the mocked-attempt strip or to the coordinate-prune cron.** Trigger: measure `pg_stat_statements` for both candidates before adding any index — the attribution is unproven and an index on the wrong query is wasted writes.
- **Notifications cursor pages can still sort.** The first page is an ordered index scan on `idx_notifications_tenant_user_created`; cursor pages add `created_at < $c or (created_at = $c and id < $i)`, an OR form that cannot become a single index range scan and, when statistics under-estimate a user's row count, becomes BitmapOr + Sort over that user's rows (measured on Fenzit-Be: a 142-row user sorts, a typical user does not). The row comparison `(created_at, id) < ($c, $i)` puts the predicate in the Index Cond and always walks in order, but supabase-js cannot express it. **Owner: the next change to the pagination in `src/notifications/notifications.service.ts`.** Trigger: inbox p95 rising with per-user notification count.
- **`Fenzit-dev` lags the schema and can auto-pause.** It has no `public.leave_types` (and whatever else `20261117110000` and later added) where `Fenzit-Be` does, and it took zero API traffic in the 24 h sample — a free-plan project pauses after ~7 days of inactivity and needs a manual dashboard restore. Until it is refreshed, migration files must stay `if exists` / `if not exists`-tolerant: `20261211000002` skips its drop there, so re-run that file once `20261117110000` lands and then re-run `20261211000003` (00002 alone recreates the single-column index 00003 removes). **Owner: the owner, before any change relies on a dev-only verification.** Trigger: a migration that assumes dev matches Be, or the first dev-dependent test run.
- **No backups exist, and the free plan has no PITR.** The database holds payroll and attendance data. A nightly `pg_dump | gzip` needs three decisions before it is safe: a bucket or key prefix **separate** from the one `src/storage/storage.service.ts` hands to tenant-visible uploads and report downloads (do not reuse the API's R2 credentials for a full dump), a runner that is not `pg_cron` (it cannot reach R2, and new DB functions are banned), and a restore drill. **Owner: the owner, before the first real merchant onboards.** Trigger: first production tenant, or any request to restore.
- **The push sweep wakes every 5 seconds and mostly finds nothing.** `src/push/push-sweep.service.ts` defaults `PUSH_SWEEP_INTERVAL_SECONDS` to 5, and each tick claims rows with one batched `update ... where n.id in (select ... for update skip locked)` — so the statement is already collapsed into a single call. The cost is the empty tick: roughly 60 of every 61 ticks claim nothing and still pay a round-trip and a transaction. **Owner: the next change to `src/push/push-sweep.service.ts`.** Trigger: push-latency complaints, connection-pool pressure, or the worker's egress/CPU rising with user count.

## Deferred from: code review of plan-admin-holidays-qa-remediation-2026-12-20 (2026-12-20)

- Responsive/print/touch/forced-colors browser verification for the Admin Holidays remediation: **completed locally (82/82 checks, `evidence/p5-localhost-verify.json`) and post-deploy on production (80 functional checks, `evidence/p7-prod-verify.json`; 360 coarse touch probes `evidence/p8-prod-touch.json` → `evidence/p9-prod-touch.json`)** covering 320/360/768/1280 overflow, print PDFs with shell/tabs hidden, forced-colors Highlight rules + screenshot, native dialog/Esc/focus return, modal focus/error focus, delete in-flight lock, ICS CRLF, upload reader/template, real concurrent PATCH/delete locks, live archived-office template round trip, and ≥44×44 coarse touch targets. Post-deploy residuals P7-R1 (Schedule month pills 41–43 px wide at 360) and P7-R2 (BE coverage ratchet red) are **fixed** in `fenzit-web 15cddfd` and `fenzit-be 9fe3a75`, CI green, production re-probe 7/7 pass; only a manual visual check in real Windows High Contrast remains optional follow-up.
