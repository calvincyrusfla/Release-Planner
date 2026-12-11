# Release-Plan Generator

A browser-only planning tool for **independent electronic/dance music artists and small labels**. Enter a track's details and get three outputs:

1. **Release timeline.** Milestones counted back from your release date: final mixdown, master and artwork deadlines, a distributor upload date that matches your distributor's real lead time, the Spotify, Apple and Amazon pitch windows, the pre-save launch and reminders, announce, press and premiere outreach, release week and the post-release push. Each milestone shows a status (**On track / ASAP / Missed**) and fallback advice when it's too late.
2. **Pitch copy.** A Spotify for Artists editorial pitch, a press/blog email with subject line, a playlist curator email, a short bio, and Instagram, TikTok, X, Threads and YouTube Shorts captions. Each one fits the platform's real character or word limit, with a live counter.
3. **Promo calendar.** One entry per day from 6 weeks before release to 4 weeks after (R-42 to R+28): channel, format, a content idea for electronic artists, and a ready caption.

Every output can be **copied**, **printed** or **downloaded** (`.md` / `.txt`), and the timeline and promo calendar export as **`.ics`** files that import into Google, Apple or Outlook calendars. A **Resources** page, linked from the footer, lists every source and doc the project relies on.

It runs entirely in your browser on rules and templates: **no API key, no backend, no database.** Your form is saved in your own browser's `localStorage` and nowhere else.

![Timeline tab](docs/screenshots/desktop-timeline.png)

| Pitch Copy | Promo Calendar | Mobile |
|---|---|---|
| ![Pitch copy](docs/screenshots/desktop-pitch-copy.png) | ![Promo calendar](docs/screenshots/desktop-promo-calendar.png) | ![Mobile](docs/screenshots/mobile-390-timeline.png) |

## How the rules work
- Dates are counted from **release day R** (for example, R-21 means 21 days before). Each milestone has an **ideal** offset and a **hard deadline**. If today is past the ideal date but before the deadline, the item becomes **ASAP**. If today is past the deadline, it's **Missed** and comes with fallback advice.
- Upload lead times depend on the distributor, for example DistroKid R-28 (minimum 14 days) and Symphonic R-42 (minimum 35). Master and artwork move earlier automatically, so they're always at least 7 days before the upload.
- Releases under 6 weeks away show a runway warning. Under 4 weeks, the warning also names your distributor's minimum lead time.
- Items appear only when they apply. For example, the Spotify pitch only shows when Spotify is selected, and Beatport delivery only when Beatport or Traxsource is.
- The app never suggests paid "guaranteed streams" or playlist placement. If your text mentions them, it shows a warning that links to Spotify's policy.

The rules are data (`src/data/timelineRules.js`, `src/data/promoRules.js`, `src/data/templates.js`), and each one cites the research file in [`docs/`](docs/README.md) it comes from. Facts that couldn't be confirmed on an official page are marked **unverified**, most notably Spotify's 500-character pitch limit, which every guide quotes but no official page states.

## The AI agent team
The research, design, code and tests were produced by a team of Claude Code subagents. Each one is defined in [`.claude/agents/`](.claude/agents/), loads shared playbooks from [`.claude/skills/`](.claude/skills/), and reads its own sourced reference notes in [`knowledge/<agent>/`](knowledge/) before answering.

| Agent | Name | Model | What they did on v1 |
|---|---|---|---|
| `orchestrator` | Vera | opus | Planned the task graph, ran experts in parallel, aligned the shared data contracts, ran the fix round and verified the build |
| `agent-architect` | Forge | opus | Meta agent: the spec for creating and improving agents and skills (the team itself was set up in Phase 3) |
| `product-manager` | Priya | opus | Wrote [`docs/requirements.md`](docs/requirements.md): data contract, FR-01 to FR-15 with Given/When/Then, MoSCoW, v2 backlog |
| `music-marketer` | Dex | opus | Encoded 26 timeline milestones, 12 distributor lead times and the promo-calendar cadence as data |
| `copywriter` | Lyric | sonnet | Wrote 10 length-aware copy templates and 147 caption variants ([samples](docs/copy-samples.md)) |
| `ux-ui-designer` | Nova | sonnet | Dark design tokens with measured WCAG contrast, component styles, print CSS, calendar layout ([design system](docs/design-system.md)) |
| `frontend-developer` | Kai | sonnet | Built the React app: pure date and plan engine in `src/lib`, components, exports, `.ics`, Resources page |
| `qa-tester` | Tess | sonnet | 322 Vitest unit tests across 3 time zones, plus a 48-check Playwright browser test ([report](docs/test-report.md)) |
| `devops-netlify-engineer` | Rio | sonnet | Project skeleton, `netlify.toml`, `.nvmrc`, build verification |
| `research-librarian` | Archie | sonnet | Compiled the 141-link Resources data from every research source |
| `link-checker` | Pip | haiku | Checked 251 unique URLs ([report](docs/link-report.md)) |

More detail:
- Roles and the skill-sharing matrix: [`docs/expert-roster.md`](docs/expert-roster.md)
- Models and personalities: [`docs/agent-brains.md`](docs/agent-brains.md)
- How the team works: [`CLAUDE.md`](CLAUDE.md)

### How the team was used
The git history shows the five phases:
1. **Research.** Three research agents ran in parallel and wrote [`docs/`](docs/README.md).
2. **Team design.** [`docs/expert-roster.md`](docs/expert-roster.md) defines the roles and skills.
3. **Build the agents.** 11 subagents, 16 skills and 11 knowledge folders. Three agents wrote the knowledge notes in parallel.
4. **Build the app.** Run by the orchestrator:
   - The PM, DevOps, UX, marketer, copywriter and librarian all started at once, because each one's input was ready (the shared data contract was fixed up front).
   - The front-end developer and QA tester then worked in parallel against agreed function signatures: Tess wrote tests from the spec while Kai wrote the code.
   - Next, the browser check and link check ran in parallel, followed by one fix round.
5. **Finish.** This README.

> **Note on how the agents ran.** The project agents were created during the same Claude Code session that used them. Claude Code loads `.claude/agents/` when a session starts, so in that session each team member ran as a general-purpose subagent briefed to adopt its definition file, skills and knowledge folder. In a new session they are registered by name.

### Using the team yourself
```bash
claude --agent orchestrator          # Vera runs the team as the main agent
```
Or, in any Claude Code session, mention an agent: `@agent-music-marketer update the Beatport lead time`.

## Run it locally
You need **Node.js 22.12 or newer** (`.nvmrc` says 22).

```bash
git clone https://github.com/calvincyrusfla/Release-Planner.git
```
```bash
cd Release-Planner
```
```bash
npm install
```
```bash
npm run dev        # http://localhost:5173
```

Other commands:
```bash
npm test           # 322 Vitest unit tests
```
```bash
npm run build      # production build into dist/
```
```bash
npm run preview    # serve dist/ at http://localhost:4173
```
```bash
TZ=America/Los_Angeles npx vitest run     # run the date tests in another time zone
```
```bash
node scripts/smoke.mjs 2026-12-11 2027-03-05   # print a plan summary for a given today and release date
```
The browser check (`scripts/browser-check.cjs`) uses Playwright with Chromium; its header explains how to run it.

## Deploy to Netlify
`netlify.toml` at the repo root already sets everything Netlify needs, so the UI settings can stay blank:
- build command `npm run build`
- publish folder `dist`
- Node 22
- SPA fallback to `index.html`
- long-term caching for `/assets/*`

### Option A: connect the GitHub repo (recommended, auto-deploys on every push)
1. Sign in at [app.netlify.com](https://app.netlify.com).
2. Click **Add new project** (or **Add new site**), then **Import an existing project**.
3. Choose **GitHub**, authorise Netlify if asked, and pick **`calvincyrusfla/Release-Planner`**.
4. Set **Branch to deploy** to `main`. Netlify reads the build command, publish directory and Node version from `netlify.toml`, so leave those fields as detected (or blank).
5. Click **Deploy**. The first build takes about a minute.
6. Open the `https://<random-name>.netlify.app` URL. To rename it, go to **Project configuration → Change project name**. Custom domains are under **Domain management**.

Every later push to `main` redeploys automatically, and pull requests get Deploy Previews.

### Option B: Netlify CLI
```bash
npm install -g netlify-cli
```
```bash
netlify login
```
```bash
netlify init        # link this folder to a new Netlify project (uses netlify.toml)
```
```bash
netlify deploy --build --prod
```

### Option C: drag and drop
Run `npm run build`, then drag the `dist/` folder onto [app.netlify.com/drop](https://app.netlify.com/drop). This option has no auto-deploys.

**Troubleshooting:**
- If the build fails on Node, check that nothing in the Netlify UI overrides `NODE_VERSION` (it must be 22 or newer).
- If a page 404s on refresh, check that `netlify.toml` was deployed. The Resources page uses `#/resources`, so it works even without the redirect.

## Project structure
```
.claude/agents/      11 subagent definitions
.claude/skills/      16 shared skills (SKILL.md each)
knowledge/<agent>/   sourced reference notes per agent
docs/                research, roster, requirements, design system, test and link reports, screenshots
src/data/            rules, templates and resources as data (marketer, copywriter, librarian)
src/lib/             pure logic and its unit tests: dates, timeline, promo, copy, limits, ics, exporters, ethics
src/components/      React UI
src/styles/          tokens.css, app.css, print.css
scripts/             smoke test and Playwright browser check
netlify.toml         Netlify build, redirect and header config
```

## Ideas for version 2
From the v2 backlog in [`docs/requirements.md`](docs/requirements.md), plus gaps the team found while building v1:
- **EP/album mode** with per-track pitches and a focus-track choice (Spotify pitches one song at a time)
- **Label view:** several releases on one calendar, and shareable read-only plan links (URL-encoded, still no backend)
- **Progress tracking:** per-milestone "done" checkboxes saved locally, and `.ics` reminders (`VALARM`)
- **More copy:** a long bio (250–400 words), 200-character per-curator notes and Amazon Music pitch copy (the Amazon timeline item already exists)
- **More UI:** localised UI and date formats, a Camelot/key picker, and budget allocation suggestions (never paid placements)
- **X counter:** count every URL as 23 characters, as X does
- **Re-verify volatile facts** marked "unverified" (Spotify's 500-character pitch limit, Instagram's hashtag cap, Believe's lead time) once the official help centres can be fetched. 131 of the 141 Resources links couldn't be live-checked from the build sandbox.
- Manual checks not yet automated: importing the `.ics` into Google and Apple Calendar, offline use after load, and printing on Letter paper

## License and credits
Built as a final project by [calvincyrusfla](https://github.com/calvincyrusfla), with a Claude Code agent team. The research sources are listed on the in-app Resources page and in [`docs/README.md`](docs/README.md).
