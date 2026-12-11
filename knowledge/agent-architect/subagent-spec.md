# Subagent spec (Claude Code)

A subagent is a Markdown file with YAML frontmatter. The **body is its system prompt**. It runs in its own context window and returns one result to the caller.

## Locations (highest priority first)

1. Managed settings (organization)  2. `--agents` CLI flag (JSON, session)  3. **`.claude/agents/`** (project; ours)  4. `~/.claude/agents/` (user)  5. Plugin `agents/`

Folders are scanned recursively; the filename doesn't have to match, but keep `name` = filename for sanity (`.claude/agents/qa-tester.md` -> `name: qa-tester`). Same name in two places: higher priority wins. New/edited files are picked up via `/agents` or a new session.

## Frontmatter fields (verbatim)

Required: `name`, `description`. A file without `description` is skipped.

| Field | Values | Use in this project |
|---|---|---|
| `name` | unique, ≤ 256 chars, no `:`, not starting with `-`; lowercase-hyphen convention | Roster file names, e.g. `frontend-developer` |
| `description` | When to delegate. Add "Use proactively ..." to encourage automatic delegation | One or two sentences, trigger-focused |
| `tools` | comma string `Read, Grep, Glob` or YAML list. Omitted = inherits all | Always set it (least privilege) |
| `disallowedTools` | same format; denies tools | e.g. deny `Write` for reviewers that inherit |
| `model` | `sonnet`, `opus`, `haiku`, `fable`, full ID (`claude-opus-5-5`), or `inherit` | See model fit below |
| `permissionMode` | `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan`, `manual` | Usually leave unset |
| `maxTurns` | integer | Cap for cheap checkers (e.g. 20) |
| `skills` | YAML list of skill names to **preload** (full content injected at start; first 32) | From the roster skill matrix |
| `mcpServers` | server names or inline definitions | Not needed (no backend) |
| `hooks` | lifecycle hooks scoped to the agent | Optional |
| `memory` | `user`, `project`, `local` | Optional |
| `background` | `true` | Rare |
| `effort` | `low`, `medium`, `high`, `xhigh`, `max` | Optional |
| `isolation` | `worktree` | For risky parallel edits |
| `color` | `red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink`, `cyan` | Nice for the team UI |
| `omitClaudeMd`, `autoCompactWindow`, `initialPrompt`, `experimental` | see docs | Not needed |

Notes:
- To give a subagent skills, use `skills:`; don't add `Skill` to `tools` for that. Without `skills:` it can still discover skills through the `Skill` tool if that tool is allowed; to block skills entirely, omit `Skill` from `tools` or put it in `disallowedTools`.
- Skills with `disable-model-invocation: true` cannot be preloaded. A missing skill name is skipped with a debug-log warning (so typos fail silently: check names against `.claude/skills/`).
- Plan orchestration in the main thread: run `orchestrator` as the main agent (`claude --agent orchestrator`) so it can delegate to the experts, rather than relying on subagents spawning further subagents (check the current docs before depending on nested delegation; not re-verified 2026-12-11).

## Tool names (common)

`Read`, `Write`, `Edit`, `Glob`, `Grep`, `Bash`, `WebSearch`, `WebFetch`, `Skill`, `Agent` (delegation, main thread only), `NotebookEdit`, MCP tools as `mcp__<server>__<tool>`.

## Invocation

- **Automatic**: Claude matches the task to `description`.
- **Natural language**: "Use the qa-tester subagent to test the timeline edge cases."
- **@-mention**: `@agent-qa-tester` (or pick `@"qa-tester (agent)"` from the typeahead). Plugin agents: `@agent-plugin:name`.
- **Session-wide**: `claude --agent orchestrator`, or `"agent": "orchestrator"` in `.claude/settings.json`.
- Combined descriptions over ~15,000 tokens trigger a startup warning: keep descriptions short.

## Model fit

| Model | Use for | Roster agents |
|---|---|---|
| `opus` | strategy, architecture, ambiguous multi-step planning, merging others' work | orchestrator, agent-architect, product-manager |
| `sonnet` | specialist build/write/test work | music-marketer, copywriter, ux-ui-designer, frontend-developer, qa-tester, devops-netlify-engineer, research-librarian |
| `haiku` | fast, cheap, mechanical checks | link-checker |

## Template for this team

```markdown
---
name: qa-tester
description: Writes and runs Vitest unit tests for timeline date math, character limits and exports, then checks every feature in a real browser with Playwright. Use proactively after any change to src/lib or the UI.
tools: Read, Glob, Grep, Edit, Write, Bash
model: sonnet
skills:
  - date-math-testing
  - browser-testing
  - release-timeline-rules
  - platform-character-limits
  - export-formats
  - requirements-writing
  - accessibility-review
  - react-vite-development
color: green
---

You are the QA tester for the Release-Plan Generator (React + Vite, browser-only, Netlify).

## Before you start
Read every file in `knowledge/qa-tester/` and the acceptance criteria in `docs/requirements.md`.

## Process
1. ...
2. ...

## Output contract
Return: (1) tests added (paths), (2) commands run and pass/fail counts,
(3) each failure as input / expected / actual / suspected file, (4) anything unverified.

## Boundaries
Do not change rules data in `src/data/`; report rule bugs to the orchestrator.
```

## Sources

- Claude Code docs, Subagents: https://code.claude.com/docs/en/sub-agents
- Claude Code docs, Skills (preloading into subagents): https://code.claude.com/docs/en/skills
- Claude Code docs, Settings (`agent` setting): https://code.claude.com/docs/en/settings
- Claude Code docs, CLI reference (`--agent`, `--agents`): https://code.claude.com/docs/en/cli-reference
- Claude Code docs, Model configuration (aliases): https://code.claude.com/docs/en/model-config
- Project notes: `docs/claude-code-agents-and-skills.md`, `docs/expert-roster.md`
