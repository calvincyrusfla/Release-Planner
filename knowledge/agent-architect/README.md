# Knowledge: agent-architect

Reference notes for the `agent-architect` agent, which creates and improves the team's Claude Code subagents (`.claude/agents/*.md`), skills (`.claude/skills/<name>/SKILL.md`) and `knowledge/<agent>/` folders, keeping them valid against the official docs.

Read this folder first, then [`docs/claude-code-agents-and-skills.md`](../../docs/claude-code-agents-and-skills.md) (full field tables) and [`docs/expert-roster.md`](../../docs/expert-roster.md) (the 11 agents, 16 skills and the skill matrix).

| File | Use it for |
|---|---|
| [subagent-spec.md](subagent-spec.md) | Exact subagent frontmatter fields, model values, tools, preloading skills, invocation (`@agent-name`), a template for this team |
| [skill-spec.md](skill-spec.md) | `SKILL.md` layout, frontmatter fields, naming rules, the 500-line limit, supporting files, a template |
| [agent-quality-checklist.md](agent-quality-checklist.md) | Review checklist before an agent or skill is merged: description, least-privilege tools, knowledge-first, output contract, model fit |

## The three rules that matter most

1. **Field names are exact.** Claude Code silently ignores unknown frontmatter keys. Subagents use camelCase (`disallowedTools`, `maxTurns`); skills use lowercase-hyphenated (`allowed-tools`, `disable-model-invocation`), except `when_to_use`.
2. **Identity = `name`.** Subagent `name` must be unique, no `:`; skill `name` = directory name, lowercase kebab-case, ≤ 64 chars.
3. **Skills are wired with `skills:`** (a YAML list in the subagent), not by adding `Skill` to `tools`.

Docs checked 2026-12-11 (see `docs/claude-code-agents-and-skills.md`).
