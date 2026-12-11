---
name: browser-testing
description: "End-to-end checks of every feature in a real browser using the preinstalled Playwright + Chromium — form, three tabs, copy, print, downloads, .ics, Resources page and mobile layout. Use after building or changing UI."
---

# Browser testing

Read first: `knowledge/qa-tester/playwright-checks.md`.

## Procedure
1. `npm run build && npx vite preview --port 4173` in the background.
2. Run a Node script with `require('playwright')` and `chromium.launch()`. Don't run `playwright install`.
3. Grant clipboard permissions: `context.grantPermissions(['clipboard-read','clipboard-write'])`.
4. Check:
   - the form fills, and the plan is generated
   - each tab shows content
   - the copy buttons put text on the clipboard
   - each download fires a `download` event with the expected file name, and its contents are checked
   - `.ics` starts with `BEGIN:VCALENDAR`
   - the print button calls `window.print` (stub it)
   - `page.emulateMedia({media:'print'})` hides the form
   - the Resources link from the footer opens the page and lists the links
   - a 390×844 viewport has no horizontal scroll
   - there are no console errors
5. Save screenshots to the scratchpad and record pass or fail in `docs/test-report.md`.
