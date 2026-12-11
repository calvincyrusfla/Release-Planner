# CLAUDE.md — Release-Plan Generator

A browser-only app for independent electronic/dance artists and small labels. The user enters a track's details and gets:
1. a **release timeline** counted back from release day R
2. **pitch copy**: DSP pitch, press pitch, curator email, bio and captions
3. a **promo calendar** from R-42 to R+28

It runs on rules and templates only: no backend, no API key, no database. It deploys to Netlify as a static React + Vite site.

## The AI team
The app is built by a team of Claude Code subagents. See `docs/expert-roster.md` for roles and the skill matrix, and `docs/agent-brains.md` for models and personalities.

| Agent | Name | Model | Owns |
|---|---|---|---|
| orchestrator | Vera | opus | Task graph, parallel delegation, merging, final verification |
| agent-architect | Forge | opus | Creating and improving agents, skills and knowledge folders |
| product-manager | Priya | opus | `docs/requirements.md` |
| music-marketer | Dex | opus | `src/data/timelineRules.js`, `src/data/promoRules.js` |
| copywriter | Lyric | sonnet | `src/data/templates.js` |
| ux-ui-designer | Nova | sonnet | `src/styles/tokens.css`, `docs/design-system.md` |
| frontend-developer | Kai | sonnet | `src/lib/**`, `src/components/**`, Resources page |
| qa-tester | Tess | sonnet | `src/**/*.test.js`, `docs/test-report.md` |
| devops-netlify-engineer | Rio | sonnet | `netlify.toml`, `.nvmrc`, build health |
| research-librarian | Archie | sonnet | `docs/`, `knowledge/`, `src/data/resources.js` sources |
| link-checker | Pip | haiku | URL checks |

## How the team works
- **Agents:** `.claude/agents/<name>.md`. Each agent's skills are preloaded through the `skills:` frontmatter field.
- **Skills:** `.claude/skills/<skill>/SKILL.md`. These are shared playbooks, so agents with the same skill follow the same rules.
- **Knowledge:** `knowledge/<agent>/`. Every agent reads its `README.md` and notes before answering, and every note cites its sources.
- **Research:** `docs/` holds the Phase 1 research, one file per topic, indexed in `docs/README.md`.
- **Orchestration:** run `claude --agent orchestrator` (or ask for `@agent-orchestrator`) for multi-step work. Vera starts independent experts in parallel and waits only on real dependencies.

## Project rules
- Timeline and calendar rules are **data** in `src/data/`, with a `source` field pointing at `docs/`. They are never hard-coded in components.
- Dates are local calendar dates (`YYYY-MM-DD`). Never use `new Date('YYYY-MM-DD')`, which parses the string as UTC.
- Generated copy must respect the limits in `.claude/skills/platform-character-limits/SKILL.md`.
- Never suggest paid or guaranteed streams or playlist placements.
- Before calling work done, run `npm test` and `npm run build`.

## Commands
```bash
npm install      # install dependencies
npm run dev      # dev server at http://localhost:5173
npm test         # Vitest unit tests
npm run build    # production build into dist/
npm run preview  # serve dist/ locally
```
