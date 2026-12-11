# Expert roster — the team that builds the Release-Plan Generator

This roster defines the AI software team for the Release-Plan Generator, a browser-only app (React + Vite, no backend, no API key, deployed on Netlify). It turns a track's details into a release timeline, pitch copy and a promo calendar. Each role is grounded in the Phase 1 research in [`docs/`](README.md).

## The team

| # | Agent (file name) | Role | One-line job description | Main research inputs |
|---|---|---|---|---|
| 0 | `orchestrator` | Orchestrator | Runs the team: breaks work into tasks, starts experts in parallel when their inputs are ready, waits only on real dependencies, and merges the results. | All of `docs/` |
| 1 | `agent-architect` | Meta agent | Creates new agents and skills and improves existing ones, keeping frontmatter, skills and knowledge folders valid against the Claude Code docs. | [claude-code-agents-and-skills.md](claude-code-agents-and-skills.md) |
| 2 | `product-manager` | Product manager | Turns the brief into `docs/requirements.md`: user stories, inputs, outputs, acceptance criteria and scope for v1 and v2. | All of `docs/` |
| 3 | `music-marketer` | Music marketer | Owns release strategy: writes the timeline and promo-calendar rules as data (offsets from release day R), based on distributor, DSP, pre-save and social research. | [distributor-lead-times](distributor-lead-times.md), [spotify-editorial-pitching](spotify-editorial-pitching.md), [pre-save-campaigns](pre-save-campaigns.md), [social-promo-cadence](social-promo-cadence.md) |
| 4 | `copywriter` | Copywriter | Writes pitch, bio and caption templates filled from the track details, within each platform's real character limits. | [playlist-and-blog-pitching](playlist-and-blog-pitching.md), [spotify-editorial-pitching](spotify-editorial-pitching.md), [social-promo-cadence](social-promo-cadence.md) |
| 5 | `ux-ui-designer` | UX/UI designer | Sets a clean, dark, music-industry visual system (tokens, layout, states) that works on mobile, prints cleanly and is accessible. | Brief, requirements |
| 6 | `frontend-developer` | Front-end developer | Builds the React + Vite app: track form, the Timeline / Pitch Copy / Promo Calendar tabs, copy, print and download, `.ics` export, and the Resources page. | [netlify-vite-deploy](netlify-vite-deploy.md), outputs from 3, 4 and 5 |
| 7 | `qa-tester` | QA tester | Writes and runs unit tests for timeline date math and limits (edge cases included), then checks every feature in a real browser. | Requirements, rules data |
| 8 | `devops-netlify-engineer` | DevOps / Netlify engineer | Owns `netlify.toml`, the Node version, the SPA redirect, caching headers and the production build, so Netlify deploys with zero UI settings. | [netlify-vite-deploy](netlify-vite-deploy.md) |
| 9 | `research-librarian` | Research librarian | Keeps `docs/` and every `knowledge/` folder accurate and sourced, flags unverified facts, and supplies the Resources page link list. | All of `docs/` |
| 10 | `link-checker` | Link checker | Quick checks: every URL in Resources, docs and knowledge is well-formed, de-duplicated and listed on the Resources page. | Resources page, `docs/` |

## Dependency flow (who waits for whom)

```
                     orchestrator
                          │
                   product-manager ──► docs/requirements.md
                          │
     ┌──────────────┬─────┴────────┬───────────────────┐       (parallel)
music-marketer   copywriter   ux-ui-designer   devops-netlify-engineer
 (rules data)   (templates)   (design tokens)     (netlify.toml)
     └──────────────┴─────┬────────┘
                frontend-developer ──► React app
                          │
              qa-tester  +  link-checker                (parallel)
                          │
                    orchestrator ──► local build, merge, push
```

- `research-librarian` and `agent-architect` support the team at any stage. They don't block the build.
- `copywriter` and `music-marketer` share one data contract: the track-details object defined in requirements. That lets them run in parallel.

## Skills

Each skill is a reusable playbook (`.claude/skills/<skill>/SKILL.md`). Agents that share a skill follow the same rules, so the marketer's rules, the developer's code and the tester's tests all mean the same thing.

| Skill | What it covers | Agents that use it |
|---|---|---|
| `team-orchestration` | Task breakdown, dependency graph, running experts in parallel, merging handoffs | orchestrator, product-manager |
| `agent-authoring` | Writing valid subagent and skill files and knowledge folders; choosing models | agent-architect, orchestrator |
| `requirements-writing` | User stories, acceptance criteria, scope (v1/v2), definition of done | product-manager, orchestrator, qa-tester |
| `release-timeline-rules` | Milestone offsets from release day R (master, artwork, upload, pitch, pre-save, announce, release week, post-release), plus short-runway handling | music-marketer, product-manager, frontend-developer, qa-tester |
| `dsp-pitching` | Spotify, Apple and Amazon pitch windows and fields; editorial etiquette; no paid placements | music-marketer, copywriter |
| `promo-calendar-planning` | Phase cadence (tease → announce → pre-save → release week → sustain), channels, content ideas | music-marketer, copywriter, frontend-developer |
| `pitch-copywriting` | Templates for DSP pitch, press pitch, curator email, short bio and captions; tone; placeholders | copywriter, music-marketer |
| `platform-character-limits` | Real limits (Spotify pitch 500, IG 2,200 and 5 hashtags, TikTok 2,200, X 280, Threads 500, Shorts title 100) and truncation rules | copywriter, frontend-developer, qa-tester |
| `dark-ui-design-system` | Colour and type tokens, spacing, components, mobile breakpoints, print stylesheet | ux-ui-designer, frontend-developer |
| `accessibility-review` | WCAG AA contrast, focus, labels, keyboard use and touch targets | ux-ui-designer, qa-tester |
| `react-vite-development` | Project structure, components, state, pure-function logic, Vite build | frontend-developer, qa-tester, devops-netlify-engineer |
| `export-formats` | Clipboard, print, `.txt`/`.md` download and RFC 5545 `.ics` generation | frontend-developer, qa-tester |
| `date-math-testing` | Vitest unit tests for date offsets, time zones, past dates and runways under 6 weeks | qa-tester, frontend-developer |
| `browser-testing` | Playwright checks of every feature: form, tabs, copy, print, download, mobile view | qa-tester, ux-ui-designer |
| `netlify-deploy` | `netlify.toml`, Node version, SPA redirect, headers, deploy steps | devops-netlify-engineer, frontend-developer, orchestrator |
| `source-citation` | Every fact gets a source link; flag anything unverified; keep the Resources list complete | research-librarian, link-checker, music-marketer, copywriter, agent-architect |

### Skill matrix

| Skill ↓ / Agent → | orch | arch | pm | mkt | copy | ux | fe | qa | ops | lib | link |
|---|---|---|---|---|---|---|---|---|---|---|---|
| team-orchestration | ● | | ● | | | | | | | | |
| agent-authoring | ● | ● | | | | | | | | | |
| requirements-writing | ● | | ● | | | | | ● | | | |
| release-timeline-rules | | | ● | ● | | | ● | ● | | | |
| dsp-pitching | | | | ● | ● | | | | | | |
| promo-calendar-planning | | | | ● | ● | | ● | | | | |
| pitch-copywriting | | | | ● | ● | | | | | | |
| platform-character-limits | | | | | ● | | ● | ● | | | |
| dark-ui-design-system | | | | | | ● | ● | | | | |
| accessibility-review | | | | | | ● | | ● | | | |
| react-vite-development | | | | | | | ● | ● | ● | | |
| export-formats | | | | | | | ● | ● | | | |
| date-math-testing | | | | | | | ● | ● | | | |
| browser-testing | | | | | | ● | | ● | | | |
| netlify-deploy | ● | | | | | | ● | | ● | | |
| source-citation | | ● | | ● | ● | | | | | ● | ● |

Legend: orch = orchestrator, arch = agent-architect, pm = product-manager, mkt = music-marketer, copy = copywriter, ux = ux-ui-designer, fe = frontend-developer, qa = qa-tester, ops = devops-netlify-engineer, lib = research-librarian, link = link-checker.

## Working agreements

1. **Research first.** Every agent reads its `knowledge/<agent-name>/` folder before it answers. A rule without a source is flagged as unverified.
2. **Rules are data, not code.** Timeline and calendar rules live in JSON-like modules the marketer owns. The developer renders them and the tester checks them.
3. **Respect real limits.** Copy is generated within each platform's limit, and the UI shows live character counts.
4. **No backend.** Nothing leaves the browser: no API keys, analytics or databases.
5. **Ethics.** Never suggest paying for guaranteed streams or playlist placement (Spotify's artificial-streaming policy).
