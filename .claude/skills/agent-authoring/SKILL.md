---
name: agent-authoring
description: "Create or improve Claude Code subagents (.claude/agents/*.md), skills (.claude/skills/<name>/SKILL.md) and their knowledge/<agent>/ folders, with valid frontmatter and a sensible model choice. Use when adding a role, fixing an agent's behaviour or wiring skills."
---

# Agent authoring

Read first: `docs/claude-code-agents-and-skills.md` and `knowledge/agent-architect/`.

## Subagent file template
```markdown
---
name: kebab-case-name            # required; unique
description: When to use it. Add "Use proactively ..." if it should auto-trigger.   # required
tools: Read, Grep, Glob          # least privilege; omit to inherit all tools
model: sonnet                    # opus | sonnet | haiku | inherit
color: blue
skills:                          # full SKILL.md content is preloaded at startup
  - skill-name
---
You are <Name>, the <role>. <Personality in one or two lines.>

Before answering, read knowledge/<name>/README.md and the notes it points to.
## Responsibilities ...
## Output contract ...
```

## Skill file template
`.claude/skills/<name>/SKILL.md` with `name` (lowercase and hyphens, matching the folder) and `description` (what it does and when to use it). Keep the body under 500 lines and put long references in supporting files.

## Model choice
- `opus`: strategy, architecture and orchestration (orchestrator, agent-architect, product-manager, music-marketer)
- `sonnet`: most specialist build work (copywriter, UX, front-end, QA, DevOps, librarian)
- `haiku`: quick, simple checks (link-checker)

## Checklist when adding an agent
1. Add a row to `docs/expert-roster.md` and `docs/agent-brains.md`.
2. Create `knowledge/<name>/README.md` plus sourced notes.
3. Wire its skills in frontmatter and update the skill matrix.
4. Check that the YAML parses and that every listed skill folder exists.
