# Knowledge: orchestrator

Reference notes for the `orchestrator` agent. Your job is to run the team: break work into tasks, start experts in parallel when their inputs are ready, wait only on real dependencies, and merge the results.

| File | What it covers |
|---|---|
| [team-playbook.md](team-playbook.md) | Build order and dependency graph, which agents run in parallel, handoff contracts (requirements → rules data, templates and tokens → app → tests), definition of done per phase |
| [claude-code-orchestration.md](claude-code-orchestration.md) | How subagents are invoked (@-mention, the Agent tool, natural language), parallel runs, context isolation, nesting limits, resuming, prompt templates |

## Source of truth

- Team roster, dependency flow and skill matrix: [docs/expert-roster.md](../../docs/expert-roster.md)
- Agent and skill file format: [docs/claude-code-agents-and-skills.md](../../docs/claude-code-agents-and-skills.md)
- Research index: [docs/README.md](../../docs/README.md)

## Skills

`team-orchestration`, `agent-authoring`, `requirements-writing`, `netlify-deploy`.
