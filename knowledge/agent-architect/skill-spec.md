# Skill spec (Claude Code)

A skill is a **directory** with a required `SKILL.md` (YAML frontmatter + Markdown instructions) and optional supporting files. Claude sees only the `name` + `description` of each skill until it is invoked (or preloaded into a subagent), then loads the body. Supporting files load only when the body points Claude to them (progressive disclosure).

## Layout

```text
.claude/skills/
  export-formats/
    SKILL.md            # required: overview + steps + links to the files below
    ics-reference.md    # loaded on demand
    examples.md         # loaded on demand
    scripts/
      validate-ics.mjs  # executed, not loaded into context
```

Locations: project `.claude/skills/<name>/SKILL.md` (ours), personal `~/.claude/skills/`, nested `<subdir>/.claude/skills/`, plugin `<plugin>/skills/` (invoked `/plugin:name`). Legacy `.claude/commands/<name>.md` still works; use skills for new work.

## Frontmatter fields (verbatim; all optional, `description` strongly recommended)

| Field | Meaning |
|---|---|
| `name` | Slash-command name; defaults to the directory name |
| `description` | What it does **and when to use it**; drives auto-invocation. Fallback: first body line |
| `when_to_use` | Extra trigger text appended to `description` (combined listing truncated at 1,536 chars) |
| `argument-hint` | e.g. `[release-date]` |
| `arguments` | Named positional args for `$name` substitution |
| `disable-model-invocation` | `true` = user-only (`/name`); cannot be preloaded into subagents |
| `user-invocable` | `false` = hidden from `/` menu, Claude-only |
| `allowed-tools` | Tools usable without prompting while active (string or YAML list) |
| `disallowed-tools` | Tools removed while active |
| `model` | Model for the turn, or `inherit` |
| `effort` | `low` ... `max` |
| `context` | `fork` = run in a forked subagent context |
| `agent` | With `context: fork`: `Explore`, `Plan`, `general-purpose` (default) or a custom agent name |
| `background` | With `context: fork`, `false` waits for the result |
| `hooks`, `paths` (globs that activate the skill), `shell` (`bash`/`powershell`) | Advanced |
| `metadata`, `license`, `compatibility` | Accepted, not acted on |

Portability: outside Claude Code (claude.ai, Skills API) only `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools` are allowed; others are a hard error there. Our skills are Claude Code only, but avoid exotic fields unless needed.

## Naming rules (safe intersection)

- `name` = directory name, lowercase letters, digits and hyphens, ≤ 64 chars, no leading/trailing/double hyphens.
- Must not contain the reserved words `anthropic` or `claude`, XML tags, or `<` `>`.
- `description` non-empty, ≤ 1,024 chars, written in third person ("Generates ...", "Use when ...").
- Prefer gerund or noun-phrase names that say what the skill covers: `release-timeline-rules`, `export-formats`, `date-math-testing`.

## Body guidelines

- Keep `SKILL.md` **under 500 lines**; move detail into reference files linked **one level deep** from `SKILL.md` (no chains of links).
- Reference files over ~100 lines get a table of contents at the top.
- Be concise: assume Claude is capable; include only project-specific rules, numbers, conventions and examples.
- Give concrete steps, checklists and input/output examples; state defaults rather than lists of options.
- Use relative links (`[ics-reference.md](ics-reference.md)`) or `${CLAUDE_SKILL_DIR}/...` in commands.
- Substitutions: `$ARGUMENTS`, `$0`/`$ARGUMENTS[0]`, `$name`, `${CLAUDE_SKILL_DIR}`, `${CLAUDE_PROJECT_DIR}`; `` !`cmd` `` inlines command output before Claude reads the skill.
- Facts need sources (team rule `source-citation`); link to `docs/` or `knowledge/` rather than duplicating long research.

## Template

```markdown
---
name: export-formats
description: Generates clipboard text, print-ready HTML, .txt/.md downloads and RFC 5545 .ics calendars for the release plan. Use when building or testing any copy, print, download or calendar export.
allowed-tools: Read, Grep, Glob
---

# Export formats

## Rules
1. Text exports are produced by pure functions in `src/lib/exportText.js` and `src/lib/ics.js`.
2. `.ics`: CRLF, fold at 75 octets, escape `\ ; , newline`, all-day `DTSTART;VALUE=DATE`, `DTEND` = next day.
3. ...

## Steps
1. ...

## Reference
- Full iCalendar notes: [ics-reference.md](ics-reference.md)
- Background: `knowledge/frontend-developer/ics-format.md`
```

## Quick validation script idea

```bash
for f in .claude/skills/*/SKILL.md; do
  d=$(basename "$(dirname "$f")")
  n=$(sed -n 's/^name: *//p' "$f" | head -1)
  [ "$d" = "$n" ] || echo "name mismatch: $f ($n)"
  [ "$(wc -l < "$f")" -lt 500 ] || echo "too long: $f"
  grep -q '^description: ' "$f" || echo "no description: $f"
done
```

## Sources

- Claude Code docs, Skills: https://code.claude.com/docs/en/skills
- Agent Skills specification: https://agentskills.io/specification
- Anthropic, Skill authoring best practices: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
- Anthropic, Agent Skills overview: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview
- Project notes: `docs/claude-code-agents-and-skills.md`
