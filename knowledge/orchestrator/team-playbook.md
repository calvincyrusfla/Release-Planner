# Team playbook: build order, parallelism and handoffs

Based on the dependency flow in [docs/expert-roster.md](../../docs/expert-roster.md). Rule: **start an agent as soon as its inputs exist. Wait only on real dependencies.**

## 1. Dependency graph

```
Phase A  product-manager ─────────────► docs/requirements.md (+ track-details object)
              │
Phase B  ┌────┴──────────┬───────────────┬────────────────────────┐   PARALLEL
     music-marketer   copywriter   ux-ui-designer   devops-netlify-engineer
     rules data       templates    design tokens    netlify.toml
         └───────────────┴───────┬───────┘                │
Phase C                  frontend-developer ◄─────────────┘ (config only; not blocking)
                           React app
                                 │
Phase D            qa-tester  +  link-checker                       PARALLEL
                                 │
Phase E            orchestrator: local build, merge, push
```

Not blocking, available any time: `research-librarian` (docs and knowledge accuracy, Resources list) and `agent-architect` (new or updated agents and skills).

## 2. What can run in parallel

| Group | Agents | Why they're independent |
|---|---|---|
| B | music-marketer, copywriter, ux-ui-designer, devops-netlify-engineer | All read only `docs/requirements.md` and `docs/`. The marketer and copywriter share the **track-details object** contract, not each other's output. DevOps depends only on the Vite defaults (`dist`, Node version). |
| D | qa-tester, link-checker | QA tests behaviour and date math. Link-checker scans URLs. Neither writes the other's files. |
| Any | research-librarian, agent-architect | They support the team and don't block the build. |

**Can start early:** `devops-netlify-engineer` can write `netlify.toml` during Phase A, because it needs only the build command, publish directory and Node version from `docs/netlify-vite-deploy.md`. `qa-tester` can write date-math unit tests from the acceptance criteria as soon as Phase A ends, before the UI exists (test-first against the rules-data contract).

**Must stay sequential:** the requirements come before everything else. The app comes after the rules data, templates and tokens. The merge comes after the QA pass.

## 3. Handoff contracts

| From → To | Artifact | Contract (must contain) |
|---|---|---|
| PM → all | `docs/requirements.md` | Track-details object (fields, types, required, validation); user stories with Given/When/Then; MoSCoW v1/v2; DoD |
| Marketer → FE, QA | Rules data module (for example `src/data/timelineRules.js`, `promoCalendar.js`) | Each rule: `id`, `label`, `offsetDays` (relative to R, negative = before), optional per-distributor overrides, `phase`, `sourceId`, `unverified?`. Plain data, no logic. Short-runway behaviour documented. |
| Copywriter → FE, QA | Templates module (for example `src/data/templates.js`) | Placeholders that match the track-details field names (`{artist}`, `{title}`, `{bpm}` ...); a `maxChars` per output (from `platform-character-limits`); a truncation rule |
| UX → FE | `src/styles/tokens.css` + a short spec | CSS custom properties; layout and breakpoints; component states; tabs pattern; print rules; a11y notes |
| DevOps → orchestrator | `netlify.toml` | `[build] command = "npm run build"`, `publish = "dist"`, `NODE_VERSION`, SPA rewrite, headers |
| FE → QA, link-checker | The app | Pure functions for date math (exported, testable); renders rules and templates as data; copy, print, `.ics`, `.txt`/`.md`; a Resources page built from one resources data module |
| QA, link-checker → orchestrator | Test and link reports | Pass/fail per acceptance criterion; `npm test` green; browser checks; link report |

If an agent finds its input contract missing or ambiguous, it stops and reports back. It must not invent fields. The orchestrator sends the question to the owner (usually the PM) and reruns only the affected agents.

## 4. Definition of done per phase

| Phase | Done when |
|---|---|
| A: requirements | `docs/requirements.md` exists with all 8 sections; every story has testable criteria; the track-details object is final; open questions are listed |
| B: rules, templates, tokens, config | Each module imports without errors; every offset or limit has a `sourceId`; unverified items are flagged; tokens pass AA contrast; `netlify.toml` is valid TOML |
| C: app | `npm run build` passes; all Must stories are implemented; no backend calls; works at 360 px; print preview shows all three outputs |
| D: verification | `npm test` green (date math, limits, edge cases: past date, today, runway under 6 weeks, DST); Playwright checks pass for form, tabs, copy, print, download and mobile; axe shows no serious violations; link check passes checks 1–6 |
| E: merge | Clean local build from a fresh install (`npm ci && npm run build`); results merged; commit message lists the stories delivered; push or deploy only when the user asked for it |

## 5. Orchestrator loop

1. **Plan:** read `docs/expert-roster.md` and the current repo state. List tasks with owner, inputs and outputs.
2. **Dispatch:** start every agent whose inputs exist, **in one message with several Agent calls** so they run concurrently.
3. **Collect:** read each agent's summary. Check its artifact against the contract above (open the file; don't trust the summary alone).
4. **Gate:** if the phase DoD is met, move to the next phase. If not, send a targeted fix-up task to the owning agent, with the specific failing item.
5. **Merge:** resolve conflicts (an agent only edits files it owns), run the build and tests, and report.

File ownership prevents conflicts when agents run in parallel. For example, the marketer owns `src/data/timelineRules*` and `promoCalendar*`, the copywriter owns `src/data/templates*`, UX owns `src/styles/tokens.css`, DevOps owns `netlify.toml`, and FE owns the rest of `src/`.

## Sources

- Team roster and dependency flow: [docs/expert-roster.md](../../docs/expert-roster.md)
- Claude Code subagents (parallel, foreground and background): https://code.claude.com/docs/en/sub-agents
- Claude Code skills: https://code.claude.com/docs/en/skills
- Anthropic engineering, how we built our multi-agent research system: https://www.anthropic.com/engineering/multi-agent-research-system
- Anthropic engineering, building effective agents (orchestrator-workers pattern): https://www.anthropic.com/engineering/building-effective-agents
- Netlify file-based configuration: https://docs.netlify.com/build/configure-builds/file-based-configuration/
- Agile Alliance glossary, Definition of Done: https://agilealliance.org/glossary/definition-of-done
