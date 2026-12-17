# Digest — 2026 coding agent tools and review/QA products

Researcher: tools landscape subagent · Round 1 · Received 2026-12-17

## Findings (claims)

1. **Claude Code native primitives** — custom subagent definitions (`.claude/agents/*.md`) support `tools`/`disallowedTools` (read-only reviewer), `model`, `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `memory`, `background`, `isolation: worktree`; built-in Explore/Plan read-only; delegates to background subagents by default. Source: Anthropic, *Create custom subagents* (live docs; accessed 2026-12-17), https://code.claude.com/docs/en/sub-agents — confidence high; class tool-capability/guidance.
2. **Official Claude Code guidance endorses pattern with guardrails** — `auto` permission mode, hooks (`Stop` exit 2 blocks finish e.g. typecheck; `PreToolUse` exit 2 blocks edits), deny rules, OS sandbox; "give the agent a pass/fail check"; `/code-review` fresh reviewer subagent; unattended runs need goal/spec, self-check, permission scope, `--max-turns`/`--max-budget-usd`, human merge gate; worktrees `claude -w`, `/batch` splits mechanical change into 5–30 worktree units opening PRs; `claude -p`/`--bare` headless JSON for CI. Source: Anthropic, *Best practices for Claude Code* (accessed 2026-12-17), https://code.claude.com/docs/en/best-practices — high; guidance.
3. **Subagent token cost constraints** — subagents count against plan usage; defaults same/smaller model; agent teams experimental ~7x tokens, keep teammates on Sonnet; enterprise avg ~$13/dev/active-day, $150–250/dev/month; `/usage` per subagent; prompt cache 5m (API/subagents) vs 1h subscription. Source: Anthropic, *Manage costs effectively* (accessed 2026-12-17), https://code.claude.com/docs/en/costs — high; pricing/guidance.
4. **Codex multi-surface family** — CLI/IDE/app/cloud/SDK/`codex exec`, `AGENTS.md` nested/global, skills/plugins/MCP, subagents/custom agents, hooks, sandbox/permissions, scheduled tasks, git worktrees, `/review`, browser previews/Computer Use, GitHub PR review, cloud environments; API-key mode lacks cloud GitHub review/Slack. Source: OpenAI, *Codex Pricing / Feature availability* (accessed 2026-12-17), https://developers.openai.com/codex/pricing — high; tool-capability.
5. **Codex pricing** — Free $0, Go $8, Plus $20/mo, Pro from $100/mo ($100/$200/$500 tiers; Pro no 5-hour limit), business/enterprise + API pay-as-you-go; Plus shares pool local+cloud; typical task 2–15 credits; models churn (GPT-6.3 Astra/6.2 Sol/6 Luna as of access); docs advise smaller AGENTS.md/fewer MCP servers. Sources: https://developers.openai.com/codex/pricing ; https://developers.openai.com/codex/ (items dated 2026-12-11/14) — high; pricing.
6. **GitHub Copilot cloud/Agent HQ limits** — cloud sessions in Actions runners/cloud sandboxes/remote envs; persist across Copilot app/VS Code/CLI/web/mobile; computer use; Agent Merge; scheduled/event automations; agentic workflows in Actions; custom agents/skills/MCP/hooks; Copilot code review. Hard limits: GitHub-hosted repos only; Actions sessions max 59 min; one branch/one PR per task; compute allowance separate from AI credits. Source: GitHub Docs, *About coding agent* (live docs, references Universe 2026; accessed 2026-12-17), https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent — high; tool-capability/pricing.
7. **CodeRabbit pay-per-review credits** — 1 "Carrot"=$1; Essentials 1 Carrot/25 files, Advanced 3/50 files, Enterprise custom; no rate limits, no seat; PR/CLI/IDE/agent-loop review, pre-merge checks, one-click fixes, Verify agentic QA; API+MCP all plans; free public repos; legacy seats $24–$90/dev/mo. Vendor claim "70% more bugs spanning files" marketing/internal Dec 2026. Source: CodeRabbit *Pricing* (accessed 2026-12-17), https://www.coderabbit.ai/pricing — high pricing/features; low benchmark.
8. **Greptile pricing** — Free Starter 1 developer 50 credits/mo; Pro $1/credit no seat fees, shared credits; Base 1, Plus 3, Apex 10 credits, TREX run 3; 14-day Pro trial; self-hosting Enterprise only. Source: Greptile *Pricing* (accessed 2026-12-17), https://www.greptile.com/pricing — high; pricing.
9. **Anthropic argues against general orchestration frameworks** — "most successful implementations weren't using complex frameworks"; start direct APIs/simple composable patterns; frameworks obscure prompts/responses; complexity only when demonstrably improves outcomes; patterns: chaining with programmatic gates, parallelization (voting for vulnerability review), orchestrator-workers for multi-file coding, evaluator-optimizer, autonomous agents with sandboxing/stopping conditions; coding strong fit because tests give verifiable feedback, human review crucial. 2026 update note points to Claude Managed Agents / Agent SDK. Source: Anthropic Engineering, *Building effective agents* (published 2024-12, 2026 update note; accessed 2026-12-17), https://www.anthropic.com/engineering/building-effective-agents — high guidance, medium currency.
10. **Playwright MCP free/open-source; Microsoft recommends CLI+Skills over MCP for high-throughput coding agents** — README: CLI+Skills more token-efficient, MCP for persistent-state/exploratory loops; accessibility-tree snapshots; headless/isolated/storage-state; not a security boundary; persistent profile conflicts with concurrent clients → parallel agents need isolated profiles/distinct `--user-data-dir`. Source: Microsoft, *playwright-mcp README* (accessed 2026-12-17), https://github.com/microsoft/playwright-mcp — high; tool-capability/guidance.
11. **Gaps** — low-confidence snippets only: Anthropic *Building a C compiler with a team of parallel Claudes* https://www.anthropic.com/engineering/building-c-compiler ; OpenHands repositioned "Agent Canvas" https://www.openhands.dev/ . Devin/Cognition, Amp, Jules, Factory, Windsurf, Replit Agent, Aider, LangGraph/CrewAI/AutoGen/A2A not retrieved.
12. **Cursor pricing anomaly** — cursor.com/pricing redirected to grok.com plan page (Free/Plus $8/Premium $30/Super $100/Ultra $200; Grok Build, cloud agents/automations, AI review); do not conclude Cursor pricing/ownership; unresolved.

## Contradictions & weak evidence
- Live docs mostly undated; version/price as of access only.
- Extreme model/version churn; secondary articles stale.
- Cursor redirect anomaly unresolved.
- Poor SEO search quality; excluded listicles.
- Vendor marketing claims unverified.
- Playwright README tension with MCP-based browser QA assumption.
- Framework stance partly dated (2024-12 + 2026 pointer); Claude Managed Agents docs not retrieved.

## Implications for decision
- Founder's pattern already matches official Claude Code primitives; no new orchestration framework needed.
- Codex credible second harness with same primitives; subscription-allowance lock-in.
- Copilot cloud best as CI-side layer, not local loop.
- Replace custom review personas selectively; buy independent PR review (Greptile free/Pro $1/credit; CodeRabbit $1/review), keep one local pre-PR read-only reviewer subagent.
- Browser QA: keep Playwright QA agents, evaluate CLI+Skills over MCP to cut token cost; isolate profiles for parallel agents.
- Avoid LangGraph/CrewAI stacks, enterprise/seat tiers, agent teams at default settings (~7x tokens); use spend caps, route simple subagents to small models, keep instruction files short, limit MCP servers.

## Leads
- Cursor current state/pricing/Bugbot via direct docs.
- Anthropic 2026 Managed Agents, C compiler parallel Claudes, long-running agent harnesses.
- Greptile CI integration; Copilot billing/Agent HQ changelog; Graphite/Qodo official pricing; Cursor Bugbot.
- Devin/Cognition, OpenHands, Aider, Amp, Jules, Factory, Windsurf, Replit Agent, open-source self-hosted.
- Frameworks official stance (LangGraph/CrewAI/Microsoft Agent Framework/OpenAI Agents SDK/Temporal/Dagger), MCP+A2A.
- QA/visual testing: Storybook/Chromatic, axe-core CI, Sentry Seer, CodeRabbit Verify overlap.
- Independent 2026 benchmarks of AI PR-review tools; Claude Code vs Codex parallel workflows.
