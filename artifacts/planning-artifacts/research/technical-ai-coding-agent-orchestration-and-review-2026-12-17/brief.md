# Research brief — AI coding agent orchestration and review

**Decision:** Which operating model should Fenzit adopt for AI-assisted fixes and maintenance to improve correctness, speed, and cost versus the current high-concurrency multi-agent plus multiple-review-persona overnight loop?

**Situation framing (not evidence):** Solo owner with a TypeScript/React web app + admin console + NestJS backend. Uses an AI coding harness with many concurrent fixer agents, multiple read-only review personas (product/design/UX/code/minimalism/a11y), browser QA agents, persistent markdown reports, and an uncommitted mixed working tree; recently ran overnight fix loops and is asking whether a materially better approach exists.

**Type:** technical · **Preset:** deep · **Validation:** normal + red-team on major recommendations

## Dimensions

1. **Evidence on multi-agent coding workflows & failure modes (2024–2026):** Single-agent vs multi-agent vs workflow/pipeline; empirical benchmarks/papers/industry reports; coordination/context/reliability/cost failure modes; review fatigue and quality evidence.
2. **Review & verification architecture:** deterministic CI/static/type/test/browser-a11y gates, spec-driven development, TDD, AI code review tools, eval harnesses, preview environments, small-PR/trunk practice — evidence on what catches defects at what cost versus redundant review personas.
3. **Orchestration & isolation patterns in practice:** worktree/branch-per-agent, single-writer ownership, dependency graphs, durable state, human approval gates, merge/integration practices; practitioner postmortems from Anthropic, OpenAI, GitHub, Cursor, Cognition, OpenHands, Sourcegraph, etc.
4. **Solo/small-team operating models & economics:** productivity/maintainability studies (METR, DORA, GitClear, etc.), cost/latency/ROI, architectural constraints, governance/security/legal risk, when multi-agent is overkill.
5. **2026 tool/framework landscape:** current capabilities/limits/pricing of coding agents & orchestration/CI review products; official docs prioritized; interoperability/MCP; five-year regret risk.
6. **Contrary evidence / red-team:** strongest evidence against the likely recommendation; benchmark validity; vendor bias; failed multi-agent experiments; conditions where heavy orchestration wins.

## Run notes
- Workspace: `artifacts/planning-artifacts/research/technical-ai-coding-agent-orchestration-and-review-2026-12-17/`
- Firewall: researcher subagents receive only their brief; project files are framing only, never evidence.
- Output: `research.md` (canonical), `digests/` (raw claims), `.memlog.md` (ledger).
