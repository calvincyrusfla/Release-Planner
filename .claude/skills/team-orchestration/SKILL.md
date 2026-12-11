---
name: team-orchestration
description: "Plan and run multi-agent work on the Release-Plan Generator. Break the goal into tasks, map dependencies, start independent experts in parallel and merge their handoffs. Use when coordinating more than one agent or planning a phase."
---

# Team orchestration

## Procedure
1. **Read the roster.** `docs/expert-roster.md` lists the roles, the dependency flow and who owns which skills.
2. **Write the task graph.** For each task, record its owner agent, its inputs (files) and its output (files). A task is *ready* once all of its input files exist.
3. **Start every ready task at once.** Make several Agent-tool calls in a single message. Only wait when one task needs another's output.
4. **Brief each agent like a peer.** Give it the goal, the input file paths, the exact output path, the acceptance criteria and what is out of scope.
5. **Check each handoff before moving on.** The output file exists, matches its contract and meets the acceptance criteria in `docs/requirements.md`.
6. **Merge and verify.** Run `npm test` and `npm run build` after integrating, and log who did what in the phase summary.

## Standard build graph (v1)
| Step | Owner | Needs | Produces |
|---|---|---|---|
| 1 | product-manager | brief, `docs/` | `docs/requirements.md` |
| 2a | music-marketer | requirements | `src/data/timelineRules.js`, `src/data/promoRules.js` |
| 2b | copywriter | requirements | `src/data/templates.js` |
| 2c | ux-ui-designer | requirements | `src/styles/tokens.css`, `docs/design-system.md` |
| 2d | devops-netlify-engineer | requirements | `netlify.toml`, `.nvmrc` |
| 3 | frontend-developer | 2a, 2b and 2c | `src/**` app, Resources page |
| 4a | qa-tester | 2a and 3 | `src/**/*.test.js`, `docs/test-report.md` |
| 4b | link-checker | 3 | link report |

Steps 2a–2d run in parallel, and so do 4a and 4b.

## Rules
- Only the orchestrator has the `Agent` tool, so specialists never dispatch work themselves. Nesting is allowed by the docs (up to three layers), but running the orchestrator as the main thread (`claude --agent orchestrator`) keeps the team one level deep. See `knowledge/orchestrator/claude-code-orchestration.md`.
- Never mark a phase done while a test is failing. Report failures faithfully.
