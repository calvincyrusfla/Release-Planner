# Playwright browser checks

Use a plain Node script with the **preinstalled** Playwright library (no `@playwright/test` install needed). Checked in this sandbox on 2026-12-11: `playwright` 1.63.0 at `/opt/node22/lib/node_modules/playwright`, browsers at `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`. `chromium.launch()`, `grantPermissions`, the `download` event and `emulateMedia({ media: 'print' })` all work there.

## Running it

A global package is not found by ESM `import`, so write the script as **CommonJS** (`.cjs`) and set `NODE_PATH`:

```bash
npm run build && (npx vite preview --port 4173 --strictPort &) && sleep 2
NODE_PATH=/opt/node22/lib/node_modules node scripts/e2e-check.cjs
```

Test against `vite preview` (the production build), not the dev server. Stop the preview server afterwards (by its PID).

## Script skeleton

```js
// scripts/e2e-check.cjs
const { chromium, devices } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const BASE = process.env.BASE_URL || 'http://localhost:4173'

;(async () => {
  const browser = await chromium.launch()            // headless by default
  const context = await browser.newContext({ locale: 'en-GB', timezoneId: 'Europe/Berlin' })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => m.type() === 'error' && errors.push(m.text()))

  await page.goto(BASE)

  // 1. Fill the form
  await page.getByLabel(/artist/i).fill('Nova Pulse')
  await page.getByLabel(/track title/i).fill('Night Drive')
  await page.getByLabel(/release date/i).fill('2027-03-05')   // <input type=date> takes YYYY-MM-DD
  await page.getByRole('button', { name: /generate/i }).click()

  // 2. Tabs: roles, selection, keyboard
  const tabs = page.getByRole('tab')
  assert.equal(await tabs.count(), 3)
  await page.getByRole('tab', { name: /timeline/i }).click()
  assert.equal(await page.getByRole('tab', { name: /timeline/i }).getAttribute('aria-selected'), 'true')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.getByRole('tab', { name: /pitch/i }).getAttribute('aria-selected'), 'true')
  await page.getByRole('tabpanel').filter({ hasText: /Night Drive/ }).waitFor()

  // 3. Clipboard
  await page.getByRole('button', { name: /copy/i }).first().click()
  const clip = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(clip, /Night Drive/)

  // 4. Downloads (.txt, .md, .ics)
  for (const [name, ext] of [[/\.txt|text/i, '.txt'], [/\.md|markdown/i, '.md'], [/\.ics|calendar/i, '.ics']]) {
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name }).click(),
    ])
    assert.ok(dl.suggestedFilename().endsWith(ext), dl.suggestedFilename())
    const body = fs.readFileSync(await dl.path(), 'utf8')
    if (ext === '.ics') {
      assert.match(body, /^BEGIN:VCALENDAR\r\n/)
      assert.ok(!/[^\r]\n/.test(body), 'all line endings must be CRLF')
      assert.match(body, /DTSTART;VALUE=DATE:20270305/)
    }
  }

  // 5. Print stylesheet
  await page.emulateMedia({ media: 'print' })
  assert.equal(await page.getByRole('tablist').isVisible(), false)          // chrome hidden
  assert.equal(await page.locator('[role=tabpanel]:visible').count(), 3)  // all panels print
  await page.pdf({ path: 'print-check.pdf', format: 'A4' })              // Chromium only; eyeball it
  await page.emulateMedia({ media: 'screen' })

  // 6. Mobile viewport
  const mobile = await browser.newContext({ ...devices['iPhone 13'] })
  const m = await mobile.newPage()
  await m.goto(BASE)
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  assert.equal(overflow, false, 'no horizontal scroll on mobile')
  await m.screenshot({ path: 'mobile.png', fullPage: true })

  assert.deepEqual(errors, [], 'no console errors')
  await browser.close()
  console.log('E2E OK')
})().catch(e => { console.error(e); process.exit(1) })
```

Adjust labels and button names to the real UI; prefer `getByRole`/`getByLabel` so the checks also prove accessibility.

## Notes and gotchas

- **Clipboard**: `grantPermissions(['clipboard-read','clipboard-write'])` works in Chromium. Firefox/WebKit don't support these permission names; test clipboard in Chromium only.
- **`window.print()`** opens a native dialog that headless Chromium ignores. Test the *stylesheet* with `emulateMedia({ media: 'print' })`; optionally stub `window.print = () => (window.__printed = true)` via `page.addInitScript` and assert the button calls it.
- **Downloads** need `acceptDownloads` (true by default). `download.path()` waits for completion; `saveAs()` copies it.
- **Time**: freeze "today" with `await page.clock.setFixedTime(new Date('2026-12-11T10:00:00'))` before `goto` so runway warnings are deterministic. Use `timezoneId` on the context to test a DST zone.
- **Keyboard only**: `page.keyboard.press('Tab')` through the form and check `document.activeElement` has a visible focus style.
- Screenshots: `page.screenshot({ path, fullPage: true })` at 1280x800 and mobile for the report.

## Sources

- Playwright, Library (using without the test runner): https://playwright.dev/docs/library
- Playwright, `BrowserType.launch`: https://playwright.dev/docs/api/class-browsertype#browser-type-launch
- Playwright, `BrowserContext.grantPermissions`: https://playwright.dev/docs/api/class-browsercontext#browser-context-grant-permissions
- Playwright, Downloads: https://playwright.dev/docs/downloads
- Playwright, `Page.emulateMedia`: https://playwright.dev/docs/api/class-page#page-emulate-media
- Playwright, `Page.pdf`: https://playwright.dev/docs/api/class-page#page-pdf
- Playwright, Emulation (devices, viewport, locale, timezone): https://playwright.dev/docs/emulation
- Playwright, Clock: https://playwright.dev/docs/clock
- Playwright, Locators (`getByRole`, `getByLabel`): https://playwright.dev/docs/locators
- Node.js, `NODE_PATH` (CommonJS only): https://nodejs.org/api/modules.html#loading-from-the-global-folders
