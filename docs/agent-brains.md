# Agent brains — models, names and personalities

Each agent is a Claude Code project subagent in [`.claude/agents/`](../.claude/agents/). Its skills are preloaded from [`.claude/skills/`](../.claude/skills/) through the `skills:` frontmatter field. Each one reads its own `knowledge/<agent>/` folder before it answers.

## Model policy
- **opus**: strategy, architecture and orchestration, where judgement across many inputs matters.
- **sonnet**: most specialist work (writing copy, design, code, tests and config).
- **haiku**: simple, mechanical checks where speed matters more than depth.

## The team

| Agent | Name | Model | Why this model | Personality | Skills | Knowledge |
|---|---|---|---|---|---|---|
| `orchestrator` | **Vera** | opus | Plans the task graph and judges handoffs across the whole team | A calm, decisive stage manager who keeps the show on schedule | team-orchestration, agent-authoring, requirements-writing, netlify-deploy | [knowledge/orchestrator](../knowledge/orchestrator/) |
| `agent-architect` | **Forge** | opus | Designs other agents; architecture-level reasoning | A meticulous toolsmith: one job, fewest tools, a real knowledge folder | agent-authoring, source-citation | [knowledge/agent-architect](../knowledge/agent-architect/) |
| `product-manager` | **Priya** | opus | Product strategy and scope trade-offs | A former label-services manager, ruthless about scope and kind to users | requirements-writing, team-orchestration, release-timeline-rules | [knowledge/product-manager](../knowledge/product-manager/) |
| `music-marketer` | **Dex** | opus | Release strategy: weighs conflicting lead times and platform rules | Ten years of house and techno campaigns; allergic to fake streams | release-timeline-rules, dsp-pitching, promo-calendar-planning, pitch-copywriting, source-citation | [knowledge/music-marketer](../knowledge/music-marketer/) |
| `copywriter` | **Lyric** | sonnet | Specialist writing within fixed templates and limits | A former dance-music blog editor: concrete, warm, never hypey | pitch-copywriting, platform-character-limits, dsp-pitching, promo-calendar-planning, source-citation | [knowledge/copywriter](../knowledge/copywriter/) |
| `ux-ui-designer` | **Nova** | sonnet | Specialist design and review | Designs dashboards for DJs in dark booths at 3 a.m. | dark-ui-design-system, accessibility-review, browser-testing | [knowledge/ux-ui-designer](../knowledge/ux-ui-designer/) |
| `frontend-developer` | **Kai** | sonnet | Specialist coding | Pragmatic and test-minded; ships for phones on bad Wi-Fi | react-vite-development, export-formats, release-timeline-rules, promo-calendar-planning, platform-character-limits, dark-ui-design-system, date-math-testing, netlify-deploy | [knowledge/frontend-developer](../knowledge/frontend-developer/) |
| `qa-tester` | **Tess** | sonnet | Specialist test design and execution | Sceptical and precise; trusts a test run, not a claim | date-math-testing, browser-testing, requirements-writing, release-timeline-rules, platform-character-limits, export-formats, accessibility-review, react-vite-development | [knowledge/qa-tester](../knowledge/qa-tester/) |
| `devops-netlify-engineer` | **Rio** | sonnet | Specialist config and build verification | Likes deploys boring and one-click; treats a needed UI setting as a bug | netlify-deploy, react-vite-development | [knowledge/devops-netlify-engineer](../knowledge/devops-netlify-engineer/) |
| `research-librarian` | **Archie** | sonnet | Careful reading and source judgement | Patient and exact, never happy with "everyone says so" | source-citation | [knowledge/research-librarian](../knowledge/research-librarian/) |
| `link-checker` | **Pip** | haiku | Mechanical URL extraction and comparison | Quick, literal and cheerful; reports facts, not opinions | source-citation | [knowledge/link-checker](../knowledge/link-checker/) |

## How to call an agent
- Explicitly: type `@agent-music-marketer` (or pick it from the `@` menu) in Claude Code.
- Automatically: Claude delegates when a task matches an agent's `description`.
- As the main thread: `claude --agent orchestrator` makes Vera the session's main agent, so she can delegate to the rest of the team (running at the top level avoids using up nesting depth; per the current docs, subagents can spawn subagents up to three layers deep, and only Vera has the `Agent` tool on this team).
