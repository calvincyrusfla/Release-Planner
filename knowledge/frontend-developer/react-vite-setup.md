# React + Vite setup for the Release-Plan Generator

## Current versions (checked 2026-12-11 via `npm view`)

| Package | Version | Note |
|---|---|---|
| `react`, `react-dom` | 19.3.1 | React 19: `createRoot`, Actions, `useActionState`, ref as a prop |
| `vite` | 8.4.2 | Bundles with Rolldown; needs Node 20.19+ or 22.12+ |
| `@vitejs/plugin-react` | 6.3.1 | Fast Refresh + JSX |
| `create-vite` | 9.4.0 | Templates include `react`, `react-ts`, `react-compiler`, `react-compiler-ts` |
| `vitest` | 5.1.2 | Needs Node 22.12+ / 24+; peer `vite` ^6, ^7 or ^8 |

Because Vitest 5 needs Node 22.12+, pin **Node 22** (or 24) for local, CI and Netlify (`NODE_VERSION = "22"`).

## Scaffold

```bash
# npm 7+ needs the extra "--" before template flags
npm create vite@latest . -- --template react --no-interactive
npm install
npm install -D vitest jsdom @testing-library/react @testing-library/user-event
npm run dev        # http://localhost:5173
npm run build      # -> dist/
npm run preview    # serves dist/ at http://localhost:4173
```

`package.json` scripts (template defaults plus tests):

```json
{
  "type": "module",
  "engines": { "node": ">=22.12" },
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

`vite.config.js`:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // base stays '/' for a Netlify domain-root deploy
  test: { environment: 'node', include: ['src/**/*.test.{js,jsx}'] },
})
```

## Project structure

```text
index.html               # Vite entry (in project root, not public/)
public/                  # copied verbatim to dist/ (favicon, _redirects if used)
src/
  main.jsx               # createRoot(document.getElementById('root')).render(<App />)
  App.jsx                # holds form state, renders Form + Tabs
  components/
    TrackForm.jsx
    Tabs.jsx             # accessible tablist
    TimelineView.jsx
    PitchCopyView.jsx
    PromoCalendarView.jsx
    ExportBar.jsx        # copy / print / download .txt .md .ics
  lib/                   # PURE: no React, no DOM, no Date.now() inside
    dates.js             # parseLocalDate, addDays, formatISO, diffDays
    timeline.js          # buildTimeline(track, rules, today)
    copy.js              # pitch / caption templates + truncate()
    calendar.js          # buildPromoCalendar(track, rules, today)
    exportText.js        # toPlainText(), toMarkdown()
    ics.js               # toICS(events, opts)
  data/                  # rules as data (owned by music-marketer)
    timelineRules.js
    promoRules.js
  styles/
    app.css
    print.css
```

Rule: anything that depends on "today" takes `today` as a **parameter**; only `App.jsx` calls `new Date()`. That keeps `src/lib` deterministic and testable.

```js
// src/lib/timeline.js
import { parseLocalDate, addDays, diffDays } from './dates.js'

export function buildTimeline(track, rules, today) {
  const R = parseLocalDate(track.releaseDate)
  if (!R) return { error: 'invalid-date', items: [] }
  const items = rules
    .map(r => {
      const date = addDays(R, r.offset)            // offset: -42 .. +28
      return { ...r, date, isPast: diffDays(today, date) < 0 }
    })
    .sort((a, b) => a.date - b.date)
  return { R, runwayDays: diffDays(today, R), items }
}
```

## Form state

One controlled object is enough; derive outputs with `useMemo`, don't store them.

```jsx
import { useMemo, useState } from 'react'

const EMPTY = { artist: '', title: '', genre: '', releaseDate: '', bpm: '', mood: '', links: '' }

export default function App() {
  const [track, setTrack] = useState(EMPTY)
  const today = useMemo(() => new Date(), [])
  const plan = useMemo(() => buildTimeline(track, timelineRules, today), [track, today])

  const onChange = e => setTrack(t => ({ ...t, [e.target.name]: e.target.value }))
  return <TrackForm value={track} onChange={onChange} /* ... */ />
}
```

- Use `<label htmlFor>` for every input; `<input type="date">` returns `YYYY-MM-DD` (or `''`).
- Show validation inline with `aria-invalid` and `aria-describedby` pointing at the message.
- Optional: persist `track` to `localStorage` (still no backend).

## Accessible tabs (WAI-ARIA APG pattern)

```jsx
import { useRef } from 'react'

export function Tabs({ tabs, active, onChange }) {
  const refs = useRef([])
  const onKeyDown = (e, i) => {
    const last = tabs.length - 1
    const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1,
                   Home: 0, End: last }[e.key]
    if (next === undefined) return
    e.preventDefault()
    onChange(tabs[next].id)
    refs.current[next]?.focus()
  }
  return (
    <>
      <div role="tablist" aria-label="Release plan">
        {tabs.map((t, i) => (
          <button key={t.id} id={`tab-${t.id}`} role="tab" type="button"
            ref={el => (refs.current[i] = el)}
            aria-selected={active === t.id} aria-controls={`panel-${t.id}`}
            tabIndex={active === t.id ? 0 : -1}
            onClick={() => onChange(t.id)} onKeyDown={e => onKeyDown(e, i)}>
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map(t => (
        <div key={t.id} id={`panel-${t.id}`} role="tabpanel"
          aria-labelledby={`tab-${t.id}`} hidden={active !== t.id} tabIndex={0}>
          {t.content}
        </div>
      ))}
    </>
  )
}
```

Key points: roving `tabIndex` (only the active tab is in the tab order), arrow keys move and activate, `Home`/`End` supported, panels use `hidden`. For print, CSS can un-hide all panels (see browser-apis.md).

## Sources

- Vite, Getting Started (scaffolding, templates, Node 20.19+/22.12+): https://vite.dev/guide/
- Vite, Deploying a Static Site: https://vite.dev/guide/static-deploy
- Vite, Config reference: https://vite.dev/config/
- create-vite templates: https://github.com/vitejs/vite/tree/main/packages/create-vite
- @vitejs/plugin-react: https://github.com/vitejs/vite-plugin-react
- React 19 release post: https://react.dev/blog/2024/12/05/react-19
- React, `useState`: https://react.dev/reference/react/useState
- React, `useMemo`: https://react.dev/reference/react/useMemo
- WAI-ARIA APG Tabs pattern: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
- Vitest config (`environment`): https://vitest.dev/config/
