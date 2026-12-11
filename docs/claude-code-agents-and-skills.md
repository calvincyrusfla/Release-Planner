# Claude Code: subagents and skills (reference notes)

Taken from the official docs at code.claude.com, fetched 2026-12-11. Field names below are quoted verbatim. Claude Code **silently ignores unrecognized frontmatter fields**, so spelling and case matter.

---

## Part 1: Subagents

### File locations (priority, highest first)

| Location | Scope | Priority |
|---|---|---|
| Managed settings | Organization-wide | 1 |
| `--agents` CLI flag (JSON) | Current session | 2 |
| `.claude/agents/` | Current project | 3 |
| `~/.claude/agents/` | All your projects | 4 |
| Plugin's `agents/` directory | Where plugin is enabled | 5 |

- Each subagent is a Markdown file with YAML frontmatter, for example `.claude/agents/code-reviewer.md`. The **body is the subagent's system prompt**.
- If two subagents share a name, the one from the higher-priority location wins.
- `.claude/agents/` and `~/.claude/agents/` are scanned **recursively**. Identity comes only from the `name` field, not from the filename or subfolder ("The filename doesn't have to match").

### Frontmatter fields (verbatim names)

Only `name` and `description` are required. Multi-word fields use **camelCase** (`maxTurns`, `disallowedTools`) and must match exactly.

| Field | Req. | Allowed values / meaning |
|---|---|---|
| `name` | Yes | Unique identifier, at most 256 characters, for example `code-reviewer`. Must not contain `:` (reserved for plugin scope such as `my-plugin:reviewer`) and must not start with `-`. Convention: lowercase with hyphens. |
| `description` | Yes | When Claude should delegate to this subagent. A file with `name` but no `description` is skipped. |
| `tools` | No | Comma-separated string (`Read, Grep, Bash`) or a YAML list. If omitted, it inherits every tool available to subagents. "To preload Skills into context, use the `skills` field rather than listing `Skill` here." |
| `disallowedTools` | No | Tools to deny. Same format as `tools`. |
| `model` | No | `sonnet`, `opus`, `haiku`, `fable`, a full model ID (for example `claude-opus-5-5`), or `inherit`. |
| `permissionMode` | No | `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan`, or `manual` (an alias for `default`). Ignored for plugin subagents. |
| `maxTurns` | No | Maximum number of agentic turns before it stops. |
| `autoCompactWindow` | No | Token count of `100000` or more. Requires v2.1.296 or later. |
| `skills` | No | Skills to **preload** into the subagent's context at startup (see below). |
| `mcpServers` | No | Names of configured MCP servers, or inline definitions. Ignored for plugin subagents. |
| `hooks` | No | Lifecycle hooks scoped to this subagent. Ignored for plugin subagents. |
| `memory` | No | `user`, `project`, or `local` (persistent memory scope). |
| `background` | No | `true` keeps it in the background even when Claude asks to wait. |
| `omitClaudeMd` | No | `true` starts it without CLAUDE.md files. Requires v2.1.271 or later. |
| `effort` | No | `low`, `medium`, `high`, `xhigh`, `max`. |
| `isolation` | No | `worktree` runs it in a temporary git worktree. |
| `color` | No | `red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink`, `cyan`. |
| `initialPrompt` | No | Auto-submitted first turn when the agent runs as the main session agent (`--agent`). |
| `experimental` | No | A map. Its `cacheTtl` key takes `5m` or `1h`. |

### Wiring a subagent to skills: the `skills` field

Quoted from the docs, "Preload skills into subagents":

> Use the `skills` field to inject skill content into a subagent's context at startup.
> The full content of each listed skill is injected into the subagent's context at startup, up to the first 32 distinct names in the list. This field controls which skills are preloaded, not which skills the subagent can access: without it, the subagent can still discover and invoke project, user, and plugin skills through the Skill tool during execution. To prevent a subagent from invoking skills entirely, omit `Skill` from the `tools` list or add it to `disallowedTools`.
> You can't preload skills that set `disable-model-invocation: true`.
> If a listed skill is missing or disabled ... Claude Code skips it and logs a warning to the debug log.

- The value is a YAML list of skill **names**, which are the skill directory names or `name` values, for example `release-notes`.
- The opposite direction is a skill with `context: fork` plus `agent: <subagent-name>`, which runs that skill inside the subagent (see Part 2).

### Delegation and invocation

- **Automatic**: Claude delegates based on the request, the subagent's `description`, and context. Include phrases like "use proactively" in `description` to encourage proactive delegation. Keep descriptions brief: there is a startup warning above 15,000 tokens of combined descriptions.
- **Natural language**: "Use the test-runner subagent to fix failing tests".
- **@-mention**: type `@` and pick from the typeahead (shown as `@"code-reviewer (agent)" ...`), or type `@agent-<name>` manually. For plugin agents use `@agent-my-plugin:code-reviewer`.
- **Session-wide**: `claude --agent code-reviewer`, or `"agent": "code-reviewer"` in `.claude/settings.json`.

### Minimal valid subagent (`.claude/agents/code-reviewer.md`)

```markdown
---
name: code-reviewer
description: Reviews code for quality and best practices. Use proactively after code changes.
tools: Read, Glob, Grep
model: sonnet
---

You are a code reviewer. When invoked, analyze the code and provide
specific, actionable feedback on quality, security, and best practices.
```

Example with preloaded skills, from the docs:

```markdown
---
name: api-developer
description: Implement API endpoints following team conventions
skills:
  - api-conventions
  - error-handling-patterns
---

Implement API endpoints. Follow the conventions and patterns from the preloaded skills.
```

---

## Part 2: Skills

### File layout and locations

Each skill is a **directory** containing a required `SKILL.md`:

| Location | Path |
|---|---|
| Project | `.claude/skills/<skill-name>/SKILL.md` |
| Personal | `~/.claude/skills/<skill-name>/SKILL.md` |
| Nested | `<subdir>/.claude/skills/<skill-name>/SKILL.md` (loads for sessions in or below `<subdir>`) |
| Plugin | `<plugin>/skills/<skill-name>/SKILL.md` (invoked as `/plugin-name:skill-name`) |
| Enterprise | `.claude/skills/<skill-name>/SKILL.md` in the managed settings directory |

The legacy `.claude/commands/<name>.md` files still work. They support the same frontmatter except `name` and `paths`. Prefer skills for new work.

### Supporting files

```text
my-skill/
├── SKILL.md        (required - overview and navigation)
├── reference.md    (loaded when needed)
├── examples.md     (loaded when needed)
└── scripts/
    └── helper.py   (executed, not loaded)
```

Reference supporting files from `SKILL.md` with relative links, and keep `SKILL.md` under 500 lines. `${CLAUDE_SKILL_DIR}` expands to the skill's directory.

### SKILL.md frontmatter fields (verbatim names)

Field names are lowercase and hyphenated, except `when_to_use`. **All fields are optional**, and `description` is recommended. Booleans accept `true`/`false` (also `yes`/`no`/`on`/`off`/`1`/`0`).

| Field | Meaning |
|---|---|
| `name` | Command name shown in the `/` menu. Defaults to the directory name. |
| `description` | What the skill does and when to use it. Claude uses it for auto-invocation. If omitted, the first non-empty line of the body is used. |
| `when_to_use` | Extra trigger context, appended to `description`. Combined with `description`, the text is truncated at 1,536 characters in the listing. |
| `argument-hint` | Autocomplete hint, for example `[issue-number]`. |
| `arguments` | Named positional args for `$name` substitution (a string or YAML list). |
| `disable-model-invocation` | `true` means only the user can invoke it (and it can't be preloaded into subagents). Default `false`. |
| `user-invocable` | `false` hides it from the `/` menu (only Claude invokes it). Default `true`. |
| `allowed-tools` | Tools usable without a permission prompt while the skill is active (space- or comma-separated string, or YAML list). |
| `disallowed-tools` | Tools removed while the skill is active. |
| `model` | Model for the turn, or `inherit`. |
| `effort` | `low`, `medium`, `high`, `xhigh`, `max`. |
| `context` | `fork` runs the skill in a forked subagent context. |
| `agent` | Subagent type used with `context: fork` (`Explore`, `Plan`, `general-purpose`, or a custom agent from `.claude/agents/`). Default `general-purpose`. |
| `background` | With `context: fork`, `false` waits for the result. Default `true`. |
| `hooks` | Hooks map keyed by event name. |
| `paths` | Glob patterns that activate the skill. |
| `shell` | `bash` or `powershell`, for `` !`command` `` blocks. |
| `metadata`, `license`, `compatibility` | Accepted but not acted on. |

Portability: outside Claude Code (claude.ai uploads, the Skills API), only `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools` are allowed. Any other field causes a hard error there.

### Naming constraints

- Open Agent Skills spec / Anthropic platform docs: `name` is at most **64 characters**, uses **lowercase letters, numbers and hyphens only**, must not start or end with a hyphen or contain consecutive hyphens, and should match the directory name. The reserved words "anthropic" and "claude" and XML tags are not allowed. `description` must be non-empty and at most **1024 characters**.
- Claude Code specifics: it refuses names containing control, zero-width, private-use or direction-changing characters, or `<` and `>`. Don't name a skill folder `synced` or `anthropic-skills`.
- **Safe rule**: use the directory name = `name` = lowercase kebab-case of 64 characters or fewer, for example `release-notes`.

### Invocation and substitutions

- Claude invokes a skill automatically when the `description` matches. The user can invoke it with `/skill-name args`.
- `$ARGUMENTS` (all args), `$ARGUMENTS[0]` / `$0` (indexed), `$name` (from `arguments`), `${CLAUDE_SKILL_DIR}`, `${CLAUDE_PROJECT_DIR}`, `${CLAUDE_SESSION_ID}`.
- `` !`cmd` `` in the body runs the command and inlines its output before Claude sees the skill.

### Minimal valid skill (`.claude/skills/release-notes/SKILL.md`)

```markdown
---
name: release-notes
description: Drafts release notes from merged changes. Use when the user asks for release notes or a changelog entry.
allowed-tools: Read, Grep, Glob
---

# Release notes

1. Collect the changes since the last release.
2. Group them under Features, Fixes, and Other.
3. Output Markdown. See [template.md](template.md) for the format.
```

Forked-context example, from the docs:

```markdown
---
name: deploy
description: Deploy the application to production
context: fork
disable-model-invocation: true
---

Deploy the application:
1. Run the test suite
2. Build the application
3. Push to the deployment target
```

---

## Sources

- Subagents: https://code.claude.com/docs/en/sub-agents
- Skills: https://code.claude.com/docs/en/skills
- Agent Skills specification (name/description limits): https://agentskills.io/specification
- Skill authoring best practices: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
