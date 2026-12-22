# Fenzit Meta — Agent Operating Rules

Control-plane meta-repo. Three child repos, each with its own git history and remote:

- `workspace/core/frontend/fenzit-app` → https://github.com/ashishkumar1000/fenzit-app.git
- `workspace/core/backend/fenzit-be` → https://github.com/ashishkumar1000/fenzit-be.git
- `workspace/core/frontend/fenzit-web` → https://github.com/ashishkumar1000/fenzit-web.git

## Key working rules

- No branches — work only on main in all repos.
- No commit/push without consent — always ask first, even if tests pass.
- ASC Submit-for-Review pre-authorized (owner grant 2026-11-24) — inside a DECLARED release cycle (owner explicitly says "ship \<version\>" for a named app; when unsure whether a cycle was declared, ask first), no per-step asks: the release commits/pushes that cycle requires (main→release merge, store tag), App Store Connect (ASC) version setup, and the final "Submit for Review" click. Rails:
  - TestFlight gate first — ASC submit only after the owner-approved CI `testflight` environment upload has registered the build; a build that skipped the owner's gate click is never submitted.
  - Setup scope — version record, build attach, What's New from the staged release-notes file, screenshots already captured; anything beyond (new listing copy, compliance/privacy declarations, pricing, territories, new platforms, emails) stays consent-gated.
  - Release mode — automatic unless the owner names manual or phased for that cycle.
  - One live submission — never submit while the same app has another submission in review on the same store; canceling or replacing an in-review submission always asks first.
  - Other stores stay gated — Play Console actions and every CI environment gate (`play-production` included) remain owner-clicked/consent-gated.
  - Lifecycle — the grant ends at Apple's verdict: after a rejection or any failed/refused submit, report and ask before resubmitting; record each submission (version, date) in `artifacts/implementation-artifacts/sprint-status.yaml`.
- No commit before BMAD code review — run `/bmad-code-review` before every commit.
- Plan review before work — never start building on an unreviewed plan. After a story plan (or any implementation plan) is drafted, run an adversarial review of it against the spec/story contract and the shipped code (fresh-context reviewer, findings triaged patch / ask-owner / accept-with-reason), and fold the patches into the plan before the first line of code. Reviews are read-only on the plan; the corrected plan is what gets built.
- Test timing — implement feature → user confirms it works → write tests → review (never write tests upfront).
- Test-writing mindset — when writing test cases, think as a tester/QA engineer, not as a developer. Test the requirement's behaviour, not the code's happy path: hunt boundaries (empty / zero / one / many), malformed and adversarial input, failure and error paths, race and ordering, permissions and tenant isolation. A test that merely restates the current implementation proves nothing — if the implementation changed but the requirement did not, the test must still pass.
- When a test and the code disagree, fix the code — never weaken the assertion to match the implementation. Only change the test if the test itself is wrong about the requirement, and say so explicitly.
- Fix where the fix belongs — for every bug or gap, analyse whether the right fix is FE (`fenzit-app`), BE (`fenzit-be`), or DB (migration/view/RPC) before writing any code. We own all three layers; never default to patching the layer where the symptom appeared. Decide by root cause and long-term contract: which layer should own the semantics so the invariant holds for every future consumer, which change keeps `GET`/write responses self-consistent, and which avoids re-planting the same trap in the other layers. State the chosen layer and why (one line) before implementing; if the symptom spans layers, fix the owning layer and adapt the other only at its boundary.
- Compact after each task — run `/compact` between story tasks.
- Deferred-work discipline — `artifacts/implementation-artifacts/deferred-work.md` is not a parking lot. For every review finding that is not patched in the story, decide in this order and SAY which you chose: **(1) fix now** if the fix is small, safe and belongs in this story's change; **(2) ask the owner** if it's a real inconsistency but the fix is outside the story's approved scope or touches another surface — never silently defer those; **(3) consciously accept** if it is inert in practice, matches a deliberate house idiom, or is polish — record the acceptance with its reason in the story's plan doc; **(4) ledger** only if it is a real defect AND has a named owner (a story ID, a trigger condition, or "next time file X is touched"). An unowned ledger entry is a decision to accept, not deferred work. Pickup: every story plan scans the ledger first for items it owns; ownerless entries are dropped at each epic retrospective.

## Project context

- Fenzit pre-launch — app/backend not live; any DB/schema/shape changes allowed.
- Single sprint — one source of truth: `artifacts/implementation-artifacts/sprint-status.yaml`.
- Cross-repo structure — fenzit-app and fenzit-be deploy independently; backend changes deploy first.

## Terminology

- User-facing copy says **"Employee"**, not "Technician" — app screens, web admin, notifications, emails, and store text. Plain English.
- Internal identifiers stay as they are: the DB role value `technician`, API fields, route and folder names such as `technicianApp`. Renaming them is a separate, planned change, never a side effect of copy work.

## Commit in the repo the change belongs to — never here

- Files under `workspace/core/frontend/fenzit-app/` → run git with that directory as cwd (or `git -C workspace/core/frontend/fenzit-app ...`), push to its own remote. Same for `workspace/core/frontend/fenzit-web/` and `workspace/core/backend/fenzit-be/`.
- Files under `docs/`, `artifacts/`, `_bmad/custom/`, or other meta-repo-only paths → commit here in `fenzit-meta`.
- Never `git add -A && git commit` from the meta-repo root — `workspace/core/*` is gitignored here on purpose. A change spanning repos = one commit in each repo (optionally noted together under `docs/initiatives/`).

<!-- Why: each child repo has its own .git, so a root-level add/commit can never capture their changes. -->

- Last-resort net: `hooks/pre-commit` (installed via the husky `prepare` script) rejects commits here touching `workspace/core/**` or `workspace/external/**` — but don't rely on it; get the cwd right.

## Bun only

This repo and all child repos use **bun** — never npm, yarn, or pnpm (enforced by the `preinstall` check in `package.json`). Use `bun install`, `bun run <script>`, `bunx <pkg>`. Never generate or commit `package-lock.json`, `yarn.lock`, or `pnpm-lock.yaml`. `fenzit-be` has no lockfile — never commit `bun.lock` there. On `fenzit-app`, run tests via `bun run test` — bare `bun test` breaks on RN Flow types.

## Context7 — hard rule for library docs

**Never answer a library/framework/SDK/API/cloud-service question — or write code that touches a library/cloud API — from training data alone.** Pull current docs from the Context7 MCP tools first, even when you are sure you already know the answer; training data goes stale (React Native/Expo, React, NestJS, Supabase SDK usage, Bun, Cloudflare, Grafana, Render…). The rule covers writing and reviewing code as much as Q&A, and applies to subagents too — carry it into BMAD build/review dispatches whenever the task touches a library API.

- **Precedence — project sources win.** Supabase MCP for DB/schema questions (first-party, not a Context7 mirror); vendor docs (cloudflare-api MCP, vendor sites) for their own services; Context7 for framework/library docs. A refactor or code review of project code does not exempt the rule when the answer hinges on a library API. Passing mentions and answers CLAUDE.md already fixes (bun commands, test runners) do not force a lookup.
- **Failure fallbacks.** Only-unavailable exception: Context7 not connected, erroring, or unreachable — say so in one line ("Context7 unavailable — answering from training data"), proceed, and keep flagging follow-ups on the same topic. Also stop-and-flag (same one-line form): resolve returns no match, a known ID returns nothing or garbage even after one re-resolve, the query cap is exhausted, or a mid-flow error — any of these means no usable docs; never guess an ID or loop on retries.

1. **Resolve when unsure of the ID** — `resolve-library-id` (library name + a specific query); pick by reputation and snippet count, official org over community mirror; on a tie, query the top two once and pick the one matching our pinned version. Never guess an ID.
2. **Query with the exact ID** — `query-docs`; one narrow, topic-scoped query per concept ("useEffect cleanup", not "React hooks"). Cap: 3 queries per question (the tool's own limit) — rephrase or change angle rather than repeating near-identical queries.
3. **Skip resolve only when the ID was verified earlier this session** (e.g. `/vercel/next.js`) — call `query-docs` directly.
4. **Pass `language`** (TypeScript, SQL…) so code examples match our stack, and name the version when it matters. Versions live in each child repo's `package.json` — the two repos can pin different versions of the same library, so scope to the repo you are coding in.
5. **Verify before using** — cross-check returned APIs against the dependency pinned in the repo you are writing code for. When Context7 and project code disagree, project code wins, and record the stale-docs gotcha (memory or `deferred-work.md`) so the next agent does not repeat it.

## Modern Web Guidance — web platform patterns

`modern-web-guidance` (Google Chrome's skill, `.agents/skills/modern-web-guidance`, symlinked into `.claude/skills` and `.zcode/skills`, and also installed in `fenzit-web`) is the local standard for HTML, CSS, and client-side JS. Training data goes stale here too.

- **When** — before writing or reviewing any browser-side pattern in `fenzit-web`: dialogs, popovers, tables, forms and validation, date/time, dark mode, scrollbars, anchor positioning, animations and view transitions, accessibility, CWV, HTML sanitization, passkeys.
- **How** — `bunx modern-web-guidance@latest search "<2–5 word query>"`, then `retrieve "<id>"` for the matching use-case guide plus the discipline guide (html/css/js/forms/accessibility). Queries name the capability, never the framework or an app noun. Bun only, never `npx`.
- **Precedence** — this owns web platform behaviour; Context7 still owns framework/library APIs (React, React Router, Vite); Supabase MCP owns DB/schema. Our pinned code, design tokens, and CSS Modules win over any guide example, but the platform feature stays.
- **Browser support policy** (owner, 2026-11-30) — Baseline Widely available: use those features with no fallback. A feature that is not Baseline Widely keeps the guide's fallback and adds no polyfill or fallback beyond it.
- **BMAD** — web stories run search/retrieve at plan time and record the guide IDs in the plan; build and review dispatches name "modern-web-guidance" (subagents do not inherit skills); review checks the diff against the retrieved guides. The guide's `### Modern Web Guidance` disclosure belongs in the delivery reply.
- **Out of scope** — `fenzit-app` (React Native, no DOM), backend/SQL, and tooling work.

## Working-tree, concurrency and review hygiene (observed issues, 2026-12-17)

Rules below come only from issues actually observed in our overnight fix run (background: `artifacts/planning-artifacts/research/technical-ai-coding-agent-orchestration-and-review-2026-12-17/research.md`; do not add unobserved research scenarios as extra rules):

- **Keep the index/worktree clean.** Observed: 394 mixed entries, 27 `AM` stale staged copies, staged `AD` deletion, 52 staged paths across workstreams, 10 deletions, 11 untracked files. Don't mix workstreams in staged files; keep logical workstream/commit groups ready; avoid stale staged copies/deletions; no untracked temp artifacts in the repo. No commit/push/merge without owner consent; when approved, commit coherent workstream groups serially on `main`.
- **Limit and isolate concurrent writers.** Observed: shared files had to wait for owners; in-progress untracked files broke typecheck; concurrent TSX/CSS edits caused transient test failures/flakes. Default one writer/fixer per task; cap concurrent writers so their files/modules are disjoint, with explicit scope + do-not-touch list; one writer per file; serialize shared files, shared types/contracts, tests and CSS modules; wait for the owning agent to finish before editing. Read-only reviewers/QA may run in parallel.
- **Avoid redundant reviewer loops.** Observed: pricing through 5 reviewers + 2 fix rounds + re-reviews; mobile nav through 5 reviewers + fix + re-reviews + compat follow-ups; late reviews found extra clipping/contrast overlaps. Route reviews by concern (code/tests, design/UX fidelity, a11y/axe, browser QA) instead of overlapping personas on every change; consolidate findings into one fixer pass per round; re-review only changed scope. Keep independent review — it caught real issues.
- **Don't treat typecheck/tests/axe as proof.** Observed: passes missed forced-colors CTA visibility, a 120ms transition flash, public skip-link orange ring, 768+200% overflow, 200% footer overflow, leave-calendar text overlaps, clipping, and holiday focus-ring clipping — found later by live/reviewer checks. Verify UI live (real viewport, 200% text/spacing, focus rings, forced-colors, keyboard, overflow) and keep one independent reviewer; add a regression test/guard for each defect found.
- **Limit WIP to what can be reviewed/integrated next day.** Observed: review/integration volume outgrew integration with a large uncommitted tree. Finish and close existing streams before opening new ones; consolidate reports in the ledger rather than spawning more parallel fixes.

## Tech constraints

- Android needs JDK 17 — system JDK 26 breaks the build.
- Supabase MCP for DB — use MCP tools, not CLI scripts.
- No new RPCs — hard rule. Never add a new database function/RPC or a new `.rpc(...)` call; use plain table queries or the BE's existing pg-transaction code instead. Existing functions and their current calls stay as they are. If a task seems to need a new one, stop and ask the owner. Carry this into every subagent dispatch that touches the DB.

## Cross-repo change ordering

`fenzit-app` and `fenzit-be` deploy independently — a story touching both is one BMAD session but never one atomic release.

- Additive backend change (new field/endpoint, existing behavior untouched) → merge/deploy `fenzit-be` first, then `fenzit-app`.
- Breaking backend change (rename/remove a field, changed response shape) → three steps: (1) `fenzit-be` adds the new shape alongside the old, (2) `fenzit-app` switches to it, (3) only once nothing depends on the old shape, `fenzit-be` removes it in a separate change.
- Never treat "edited both repos in one session" as "these ship together" — always state which repo merges/deploys first when handing off.

## Coding Guidelines for Backend vs Frontend

When writing backend code (database schema, RLS policies, API endpoints, business logic in `fenzit-be`), think **as a backend engineer**, not as a frontend engineer responding to frontend prompts. Frontend requirements can lead to client-side assumptions that break security, data integrity, concurrency safety, and multi-tenant isolation. Never trust the client.Ensure fenzit-be backend quality by maintaining strict foreign key and check constraints, enforcing explicit deny-by-default RLS security, preventing race conditions via idempotency headers and atomic operations, establishing consistent API contracts and error logging without leaking secrets, and briefing AI agents with backend-first constraints, API definitions, and post-implementation code review checklists. Strictly No Service Role Keys in Frontend.

When writing frontend code (screens, components, hooks, state management in `fenzit-app`), think **as a frontend/UX/React Native engineer**, not as a backend engineer trying to mirror API responses. Backend capabilities don't translate directly to frontend performance, UX, or accessibility. Drive fenzit-app frontend development with a UX-first mindset by strictly enforcing design system tokens and atomic components, applying tiered state management, optimizing performance and resilience with list virtualization, client-side validation, and explicit loading/error/empty states, adhering to accessibility standards and briefing AI dev agents using design-focused prompts, comprehensive checklists, and pre-merge code reviews. Always generate explicit loading skeletons and handle network timeout/offline boundaries gracefully rather than letting the screen freeze or crash.
Do not make any changes until you 95% confidence in what you need to build. Ask me follow-up questions until you reach that confidence.

## Agent/skill guidance

- BMAD code review — always use `/bmad-code-review`, not generic `/code-review`.
- Web UI work — use the `modern-web-guidance` skill first; see "Modern Web Guidance" above.
- BMAD resolver sandbox-blocked — skip `resolve_customization.py`, use manual fallback.
- Verify BMAD skill first — read `SKILL.md` before recommending a skill.
- Indian English — plain English, no Hindi words mixed in.
- Small modular code — ~300 line limit per file, docs updated in the same change.
- Ponytail — lazy-senior-dev style; see "Ponytail × BMAD" below for how it fits with BMAD.

## Ponytail × BMAD

Ponytail (`/ponytail`; six skills under `.agents/skills/ponytail*`, installed via the skills CLI, tracked in `skills-lock.json`) governs HOW code is written — the smallest complete change, reuse what exists, no speculative abstraction. It never changes WHAT the work is.

- BMAD owns scope, ponytail owns style — a spec/plan/CAP and the sprint docs are the requirements contract. Ponytail minimises the implementation inside each approved task; it never shrinks the approved scope, skips plan-mandated tests or review lenses, or bypasses the BMAD phases (spec → plan → build → review).
- Test timing wins — ponytail's "leave one small test with new logic" yields to our test-timing rule (implement → user confirms → tests). During BMAD stories, name the intended test in one line instead of writing it early.
- Deferred work is the shared ledger — when ponytail would cut something nobody asked for, either say so in one line or record it in `artifacts/implementation-artifacts/deferred-work.md` (the BMAD twin of ponytail's `shortcut:` comment form). `/ponytail-debt` reads the same ledger.
- Subagents don't inherit session skills — BMAD's build/review subagents see only their dispatch and the plan. For minimal style there, say "ponytail style" in the dispatch or rely on the plan's constraints; review lenses still run at full depth.
- Reviews compose — `/ponytail-review` is a quick diff pass; it never replaces `/bmad-code-review`, which stays mandatory before every commit.
- Activation — say "ponytail" or "be lazy" on a task, or `/ponytail [lite|full|ultra|off]`; active until "stop ponytail". Ponytail never cuts validation, error handling, security, accessibility, or anything the plan or the user asked for.

## New SVG requests — spawn a fresh agent per SVG (standing rule)

Whenever the owner asks for an SVG (icon, illustration, any context — app, web, docs, dashboards), do NOT draw it yourself and do NOT clone an emoji or a stock glyph. Instead: **spawn one background agent per SVG** (parallel for sets), each with a **fresh context**, that **searches the internet first** and then **hand-makes an original**.

- **Fresh context per SVG, research first** — the agent opens with 2–3 web searches on contemporary hand-drawn/sketch icon design for its concept, studies the TRADITIONAL version specifically in order to avoid it, invents 2 original concepts, and ships only the freshest that still reads at target size.
- **Soul-first brief, cliché banned** — describe the concept's SOUL, not the object ("uptime = an unbroken journey", not "a clock"; "SMS = words travelling", not "an envelope"), and explicitly BAN the obvious metaphors and emoji clones in the brief.
- **Adaptable style contract in every brief** (this is what makes a set feel drawn by one hand): stroke-based line art, round linecaps/joins, ONE accent color per meaning, deliberately imperfect hand-drawn geometry (subtle wobble, no perfect circles/symmetry) — "a confident engineer's margin sketch". Adapt viewBox, size, palette, and background to the destination (e.g. 18×18 on dark for a dashboard; the app's design-system colors in RN); a set shares one contract, a lone SVG takes the destination's.
- **Strict output contract**: `FILE: <name>.svg` followed by raw valid standalone SVG — `xmlns` required, `width`/`height`/`viewBox` required, no `<text>` elements, no prose, no fences. Validate (parse as XML, check size attrs) before use; re-dispatch a broken one rather than hand-patching.
- Where the SVG must be embedded by a third-party surface (e.g. Grafana Cloud text panels sanitize away inline SVG and data-URIs — only remotely-hosted `https` images render), host the files in a public repo and serve via CDN — see the `svg-icon-invention-method` memory for the Grafana specifics.

## Platform tips

- iOS simulator — no backspace key; use `ui_describe_all` for coordinates.
- Render dashboard — NODE_ENV was the silent telemetry killer (see the Grafana memory); it is `production` since 2026-11-17 — Render env overrides the Dockerfile default, so env flips there are deploys of their own.
- Android device UI testing — use uiautomator2 (https://github.com/openatx/uiautomator2), not raw adb + uiautomator dump scripts. It is about 9x faster per screen read. Installed: `python3 -m pip install --user uiautomator2` (v3.7.0), then `python3 -m uiautomator2 init` once per device. Connect with `u2.connect('<serial>')`. `deviceInfo` RPC fails on the Pixel 6 build (ApplicationSharedMemory); dump, click and `app_current` work. Check the sheet or screen name before any save in a UI test.

## Where things live

Full model in `README.md`: `docs/repo-catalog.yaml`, `docs/repos/<id>/`, `docs/initiatives/`, `workspace/core/`. Use BMAD skills under `.claude/skills` (installed via the `bmad-method` package: core, bmm, tea, cis) for planning and dev workflows.
