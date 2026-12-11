# Knowledge: qa-tester

Reference notes for the `qa-tester` agent: unit tests for the timeline date math, copy limits and exports (Vitest), then real-browser checks of every feature (Playwright).

Read this folder first, then `docs/requirements.md` (acceptance criteria) and the rules data in `src/data/`. The pure functions you test live in `src/lib/` (see `knowledge/frontend-developer/`).

| File | Use it for |
|---|---|
| [vitest-guide.md](vitest-guide.md) | Installing and configuring Vitest with Vite, `describe/it/expect`, freezing "today" with `vi.useFakeTimers()` + `vi.setSystemTime()`, `node` vs `jsdom` environments, running in a fixed time zone |
| [timeline-test-cases.md](timeline-test-cases.md) | The edge-case matrix for release-date math: short runway, past release, today, leap day, month/year boundaries, DST, Friday convention, invalid input, past milestones |
| [playwright-checks.md](playwright-checks.md) | Scripted browser checks with the preinstalled Playwright: tabs, clipboard (permission grant), downloads, mobile viewport, print emulation |

## Definition of done for QA

1. `npm test` passes in `TZ=UTC` **and** in a DST zone (`TZ=America/New_York`, `TZ=Europe/Berlin`).
2. Every row in timeline-test-cases.md has a test.
3. The Playwright script passes against `npm run preview` (the production build), at desktop and mobile widths.
4. Report: list of failing cases with input, expected, actual, and the file/function at fault.

Versions checked 2026-12-11: `vitest` 5.1.2 (needs Node 22.12+), `jsdom` 31.2.0, `playwright` 1.66.0 on npm; this sandbox has **playwright 1.63.0 installed globally** at `/opt/node22/lib/node_modules/playwright` with browsers in `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`.
