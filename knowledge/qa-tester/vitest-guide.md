# Vitest guide

Vitest reuses the project's Vite config and transforms, so there is no Babel/Jest setup. Current: **vitest 5.1.2** (Node `^22.12.0 || ^24 || >=26`, peer `vite` ^6/^7/^8).

## Install and configure

```bash
npm install -D vitest
npm install -D jsdom @testing-library/react @testing-library/user-event   # only for component tests
```

```json
// package.json
"scripts": {
  "test": "vitest run",
  "test:watch": "vitest",
  "test:tz": "TZ=America/New_York vitest run && TZ=Europe/Berlin vitest run && TZ=UTC vitest run"
}
```

```js
// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',                 // default: fast, fine for src/lib
    include: ['src/**/*.test.{js,jsx}'],
    restoreMocks: true,
  },
})
```

Per-file environment override, for component tests that need a DOM:

```js
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
```

- **node**: pure functions (`dates.js`, `timeline.js`, `ics.js`, `copy.js`). Prefer this; most tests belong here.
- **jsdom**: React components, `document`, `Blob`. jsdom has no real layout, printing or clipboard, so test those in Playwright instead.

`TZ=...` must be set **before** the Node process starts (on the command line, or in `process.env.TZ` at the very top of a config file). Setting it inside a test is too late on some platforms.

## Writing tests

```js
// src/lib/dates.test.js
import { describe, it, expect } from 'vitest'
import { parseLocalDate, addDays, diffDays, formatISO } from './dates.js'

describe('parseLocalDate', () => {
  it('parses YYYY-MM-DD as local midnight', () => {
    const d = parseLocalDate('2026-03-06')
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 2, 6, 0])
  })
  it.each(['', '2026-02-30', '06/03/2026', '2026-13-01', null, undefined])(
    'rejects %s', input => expect(parseLocalDate(input)).toBeNull())
})

describe('addDays', () => {
  it.each([
    ['2026-03-06', -42, '2026-01-23'],
    ['2026-01-10', -21, '2025-12-20'],
    ['2028-03-01', -1,  '2028-02-29'],
  ])('%s %i days = %s', (start, n, want) => {
    expect(formatISO(addDays(parseLocalDate(start), n))).toBe(want)
  })
  it('does not mutate its input', () => {
    const d = parseLocalDate('2026-03-06'); addDays(d, 5)
    expect(formatISO(d)).toBe('2026-03-06')
  })
})
```

Useful matchers: `toBe`, `toEqual` (deep), `toMatchObject` (subset), `toHaveLength`, `toContain`, `toBeNull`, `toThrow`, `toMatchInlineSnapshot()` (good for `.ics`/Markdown output).

## Freezing "today"

The app's logic takes `today` as a parameter, which is the easiest to test: just pass a date. When code calls `new Date()` or `Date.now()` internally (e.g. `App.jsx`, `DTSTAMP`), fake the clock:

```js
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

describe('with a fixed today', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 15, 9, 0))   // 15 Jan 2026 09:00 LOCAL
  })
  afterEach(() => vi.useRealTimers())

  it('new Date() returns the mocked time', () => {
    expect(new Date().getDate()).toBe(15)
  })
})
```

- `vi.setSystemTime()` only affects `Date` while fake timers are on (or it mocks `Date` alone if you call it without `useFakeTimers` in recent versions; calling `useFakeTimers` first is the safe pattern).
- Use the local constructor `new Date(y, m, d, h)` for "today"; `new Date('2026-01-15')` is UTC midnight and is the previous day in the Americas.
- Fake timers also freeze `setTimeout`; advance with `vi.advanceTimersByTime(ms)` if a component uses timeouts (e.g. "Copied!" toast).

## Mocks you may need

```js
// Clipboard in jsdom
Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue() } })
// Object URLs in jsdom
URL.createObjectURL = vi.fn(() => 'blob:mock'); URL.revokeObjectURL = vi.fn()
```

## Running

```bash
npx vitest run                         # once (CI)
npx vitest run src/lib/timeline.test.js -t "leap"   # one file, filter by name
TZ=America/New_York npx vitest run     # DST zone
npx vitest run --coverage              # needs @vitest/coverage-v8
```

## Sources

- Vitest, Getting Started: https://vitest.dev/guide/
- Vitest, Configuring (`test.environment`, `include`): https://vitest.dev/config/
- Vitest, Test environment (per-file `@vitest-environment`): https://vitest.dev/guide/environment
- Vitest, Mocking dates and timers: https://vitest.dev/guide/mocking/timers
- Vitest API, `vi.useFakeTimers` / `vi.setSystemTime`: https://vitest.dev/api/vi
- Vitest API, `test.each`: https://vitest.dev/api/#test-each
- Testing Library, React: https://testing-library.com/docs/react-testing-library/intro/
- Node.js, `TZ` environment variable: https://nodejs.org/api/cli.html#tz
