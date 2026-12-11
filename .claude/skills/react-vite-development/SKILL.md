---
name: react-vite-development
description: "How the Release-Plan Generator's React + Vite code is structured and built — pure logic in src/lib, rules data in src/data, components in src/components, Vitest for tests, npm scripts. Use when writing, reviewing or building app code."
---

# React + Vite development

Read first: `knowledge/frontend-developer/`.

## Structure
```
src/
  data/        rules and templates as plain JS data (owned by marketer and copywriter)
  lib/         pure functions: dates.js, timeline.js, promo.js, copy.js, limits.js, ics.js, exporters.js
  components/  TrackForm, Tabs, TimelineView, PitchCopyView, PromoCalendarView, ResourcesPage, ActionBar
  styles/      tokens.css, app.css, print.css
  App.jsx, main.jsx
```

## Rules
- All date and plan logic is pure and framework-free in `src/lib`, so it can be unit-tested.
- No network calls at runtime. Save form state to `localStorage` only.
- Routing: a hash (`#/resources`) for the Resources page, so it works on static hosting without server config.
- Scripts: `dev`, `build`, `preview`, `test` (`vitest run`).
- Keep the dependency list minimal: react, react-dom, vite, @vitejs/plugin-react, vitest.
