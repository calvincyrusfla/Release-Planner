# Orchestrating subagents in Claude Code

Practical notes on delegating to the team's subagents (`.claude/agents/*.md`). The file format is covered in [docs/claude-code-agents-and-skills.md](../../docs/claude-code-agents-and-skills.md). This note covers **running** agents. Checked against https://code.claude.com/docs/en/sub-agents on 2026-12-11.

## 1. Ways to invoke a subagent

| Method | How | When |
|---|---|---|
| Automatic delegation | Claude matches the request to the agent's `description` ("use proactively" encourages it) | Default; relies on good descriptions |
| Natural language | "Use the music-marketer subagent to write the timeline rules" | The orchestrator prompting itself or the user |
| **@-mention** | Type `@` and pick from the typeahead (`@"code-reviewer (agent)"`), or type `@agent-<name>`, for example `@agent-product-manager` (plugin agents: `@agent-plugin:name`) | Guarantees that the named agent runs |
| **Agent tool** | The tool Claude calls to spawn a subagent, with a `subagent_type`/agent name and a prompt. **Renamed from `Task` in v2.1.63**; `Task(...)` still works as an alias in settings and agent definitions | How the orchestrator dispatches work |
| Session-wide | `claude --agent orchestrator`, or `"agent": "orchestrator"` in `.claude/settings.json` | Run the whole session *as* the orchestrator |

## 2. Context isolation: write self-contained prompts

- Each subagent "starts with a fresh, isolated context window. It doesn't see your conversation history, the skills you've already invoked, or the files Claude has already read."
- It gets its own system prompt (the agent file body), its own tool access, CLAUDE.md (unless `omitClaudeMd: true`), and any skills preloaded through the `skills` field.
- It returns **only a summary** to the caller. Intermediate tool output stays in its own context, which is the main reason to delegate noisy work such as research, test runs and link scans.

So every dispatch prompt must contain everything the agent needs:

```text
Task: <one concrete deliverable>
Inputs: docs/requirements.md (sections 2 and 4), docs/distributor-lead-times.md
Output: src/data/timelineRules.js. You own only this file.
Contract: each rule {id, label, offsetDays, phase, sourceId, unverified?}; see knowledge/orchestrator/team-playbook.md §3
Done when: every Must-have milestone in requirements §4 has a rule with a sourceId.
Do not: run git, edit files you don't own, invent track-details fields.
Report: files changed, open questions, anything unverified.
```

## 3. Parallel runs

- To run agents at the same time, issue **several Agent tool calls in one message**, for example one each for the marketer, copywriter, UX and DevOps in Phase B. The docs' example: "Research the authentication, database, and API modules in parallel using separate subagents."
- **Foreground** subagents block the main conversation until they finish, and permission prompts pass through to the user. **Background** subagents run concurrently while work continues. Their permission prompts surface in the main session with the agent's name. When nothing is configured, subagents Claude spawns from the main conversation start in the background. The `background: true` frontmatter keeps an agent in the background.
- By default, at least 20 subagents can run at once in a session. In practice, 2–5 meaningful parallel tasks is plenty.
- All results return to the main context and use up context space. Ask for **concise** reports (file list, pass/fail, open questions), not file dumps.
- Parallel agents must not edit the same files. Assign file ownership (see team-playbook.md §5). For riskier parallel code work, `isolation: worktree` runs an agent in a temporary git worktree.

## 4. Nesting: can subagents spawn subagents?

The brief for this project assumed that subagents can't spawn subagents. **The current docs say otherwise**: "By default, a subagent can spawn subagents of its own, up to three layers below the main conversation." At the depth limit, Claude Code withholds the `Agent` tool.

- To **forbid** nesting for an agent, leave `Agent` out of its `tools` list (or add it to `disallowedTools`). Setting `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` turns nesting off for the whole session.
- Recommendation for this team: **only the orchestrator dispatches.** Specialist agents get a `tools` list without `Agent`, so the dependency graph stays flat, visible and predictable. If a specialist needs another expert's work, it reports back and the orchestrator dispatches.
- If the orchestrator itself runs as a subagent (not via `--agent`), it is one level deep already. It can still dispatch, within the depth limit.

## 5. Resuming and follow-ups

- Each invocation creates a **new** instance. To continue an earlier agent's work with its full history (tool calls, results and reasoning), ask Claude to resume it. Claude uses the `SendMessage` tool with the agent's ID or name in the `to` field.
- Use resume for small fix-ups ("the Apple pitch rule is missing its sourceId"). Use a fresh dispatch with a complete prompt when the input contract changed.

## 6. Tool and model scoping per agent

- `tools`: give each agent only what it needs. For example: link-checker `Read, Grep, Glob, Bash`; PM `Read, Write, Edit, Grep, Glob`; developer adds `Bash`. Omitting `tools` inherits everything, including `Agent`.
- `skills`: preload the shared skills from the roster's skill matrix so agents share the same rules.
- `model`: use a larger model for the orchestrator, PM and front-end developer, and a smaller or faster one for link-checker and simple checks. `effort` and `maxTurns` cap runaway work.

## 7. Checklist before dispatching

1. Are the inputs present (files exist and match the contract)?
2. Is the prompt self-contained: task, inputs, output file, contract, done-when, don'ts, report format?
3. Are the independent tasks batched in one message?
4. Is the file ownership clear, with no overlap?
5. After the agents return, have you verified their artifacts on disk instead of trusting the summary?

## Sources

- Claude Code docs, subagents: https://code.claude.com/docs/en/sub-agents
- Claude Code docs, skills: https://code.claude.com/docs/en/skills
- Project notes: [docs/claude-code-agents-and-skills.md](../../docs/claude-code-agents-and-skills.md)
- Claude Code docs, settings (agent setting, permissions): https://code.claude.com/docs/en/settings
- Anthropic engineering, how we built our multi-agent research system: https://www.anthropic.com/engineering/multi-agent-research-system
