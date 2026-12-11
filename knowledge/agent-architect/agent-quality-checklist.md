# Agent and skill quality checklist

Run this before adding or changing any file in `.claude/agents/` or `.claude/skills/`. Report each item as pass / fail / n.a.

## 1. Frontmatter validity

- [ ] YAML parses (`---` fences, no tabs, quotes around values with `:` or `#`).
- [ ] Subagent: `name` and `description` present; `name` unique across `.claude/agents/`, no `:`.
- [ ] Field names spelled exactly (camelCase for subagents: `disallowedTools`, `maxTurns`; hyphenated for skills: `allowed-tools`, `disable-model-invocation`). Unknown keys are silently ignored, so a typo = a missing setting.
- [ ] Every name in `skills:` exists as `.claude/skills/<name>/SKILL.md` and none sets `disable-model-invocation: true`.
- [ ] `skills:` matches the skill matrix in `docs/expert-roster.md`.
- [ ] Skill: directory name = `name`, kebab-case ≤ 64 chars; `description` ≤ 1,024 chars; `SKILL.md` < 500 lines.

## 2. Description: clear and single-purpose

- [ ] Says **what** the agent does and **when** to use it, in one or two sentences.
- [ ] One job per agent; no overlap with another agent's description (two agents claiming "tests" confuses delegation).
- [ ] Names concrete triggers (files, artifacts, events): "after changes to `src/lib`", "when writing pitch copy".
- [ ] Includes "Use proactively ..." **only** when automatic delegation is wanted (qa-tester after code changes, link-checker after docs change). Leave it out for agents that should run only on request (agent-architect, devops-netlify-engineer for deploys).
- [ ] Short: combined descriptions across all agents stay well under ~15,000 tokens.

Good: `Writes and runs Vitest and Playwright checks for timeline date math and exports. Use proactively after any change to src/lib or the UI.`
Bad: `Helps with the project.`

## 3. Least-privilege tools

| Agent type | Suggested `tools` |
|---|---|
| Read-only reviewer / link-checker | `Read, Grep, Glob` (+ `WebFetch` if it must check URLs) |
| Researcher / librarian | `Read, Grep, Glob, Write, Edit, WebSearch, WebFetch` |
| Writer of data/copy (marketer, copywriter, PM, UX) | `Read, Grep, Glob, Write, Edit` |
| Builder / tester / devops | `Read, Grep, Glob, Write, Edit, Bash` |
| Architect | `Read, Grep, Glob, Write, Edit, WebFetch` |

- [ ] `tools` is set explicitly (omitting it inherits **everything**, including MCP tools).
- [ ] `Bash` only when the agent must run commands (build, test, deploy).
- [ ] Web tools only for agents that research or check links.
- [ ] No `Agent` (delegation) tool on specialist subagents; only the orchestrator delegates.

## 4. Knowledge first

- [ ] Body starts with: "Before anything else, read every file in `knowledge/<name>/`", plus the specific `docs/` files from the roster.
- [ ] The `knowledge/<name>/` folder exists with a `README.md` index and focused notes that end in **Sources**.
- [ ] Facts in the agent body are either sourced or flagged **(unverified)**.

## 5. Output contract

- [ ] Body defines exactly what to return, e.g.:
  1. Files created/changed (absolute or repo-relative paths)
  2. Commands run and results
  3. Decisions and assumptions
  4. Open issues / unverified items / handoffs to other agents
- [ ] Defines boundaries: which files it may edit and which belong to others ("rules are data owned by music-marketer").
- [ ] States the project constraints that apply: no backend, no API keys, real character limits, no paid-placement advice.

## 6. Model fit

| Pick | When | Roster |
|---|---|---|
| `opus` | strategy, architecture, planning, merging conflicting outputs, writing other agents | orchestrator, agent-architect, product-manager |
| `sonnet` | specialist implementation, copy, design, tests, config | music-marketer, copywriter, ux-ui-designer, frontend-developer, qa-tester, devops-netlify-engineer, research-librarian |
| `haiku` | simple, mechanical, high-volume checks with clear pass/fail | link-checker |

- [ ] Cheap model + `maxTurns` cap for mechanical checkers; don't put judgement-heavy work on `haiku`.
- [ ] Use `inherit` only when the agent should follow the user's session model.

## 7. Smoke test

- [ ] Run `/agents` and confirm the agent is listed (a missing `description` or bad YAML hides it).
- [ ] Invoke once with `@agent-<name>` on a tiny task; check it read its knowledge folder and returned the output contract.
- [ ] For skills: `/skill-name` shows up and a matching natural-language request triggers it.

## Sources

- Claude Code docs, Subagents (fields, tools, model, proactive delegation): https://code.claude.com/docs/en/sub-agents
- Claude Code docs, Skills: https://code.claude.com/docs/en/skills
- Anthropic, Skill authoring best practices (concise, descriptions, progressive disclosure): https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
- Anthropic, Models overview (Opus / Sonnet / Haiku trade-offs): https://platform.claude.com/docs/en/about-claude/models/overview
- Anthropic Engineering, Building effective agents: https://www.anthropic.com/engineering/building-effective-agents
- Project: `docs/expert-roster.md`, `docs/claude-code-agents-and-skills.md`
