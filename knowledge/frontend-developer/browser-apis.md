# Browser APIs: clipboard, print, downloads, dates

## 1. Copy to clipboard (with fallback)

`navigator.clipboard.writeText()` returns a Promise and needs a **secure context** (HTTPS or `localhost`) and, in most browsers, a user gesture (call it from a click handler). Netlify serves HTTPS, so the main path works in production; the fallback covers old browsers, `http://` LAN previews and permission denials.

```js
// src/lib/clipboard.js  (DOM helper, not pure; keep out of unit tests or mock it)
export async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true } catch { /* fall through */ }
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch { ok = false }   // deprecated, fallback only
  document.body.removeChild(ta)
  return ok
}
```

UI: show "Copied!" in an `aria-live="polite"` region; on `false`, tell the user to select and press Ctrl/Cmd+C.

## 2. Print

`window.print()` opens the print dialog synchronously. Use a print stylesheet so the plan prints cleanly on white paper, even though the app is dark-themed.

```css
@media print {
  :root { color-scheme: light; }
  body { background: #fff; color: #000; font-size: 11pt; }
  header nav, .export-bar, [role="tablist"], form, .no-print { display: none !important; }
  [role="tabpanel"][hidden] { display: block !important; } /* print all tabs */
  [role="tabpanel"] { break-before: page; }
  [role="tabpanel"]:first-of-type { break-before: auto; }
  table, tr, li { break-inside: avoid; }
  a[href^="http"]::after { content: " (" attr(href) ")"; font-size: 9pt; }
  @page { margin: 15mm; }
}
```

Optionally listen for `beforeprint`/`afterprint` events, e.g. to set a document title like `Release plan - Artist - Title` so "Save as PDF" gets a good filename.

## 3. Download `.txt`, `.md`, `.ics`

```js
export function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)   // Firefox needs it in the DOM
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)   // free memory after the click
}

downloadFile('release-plan.txt', toPlainText(plan))
downloadFile('release-plan.md',  toMarkdown(plan), 'text/markdown;charset=utf-8')
downloadFile('release-plan.ics', toICS(events),    'text/calendar;charset=utf-8')
```

- Sanitize filenames: `slug = s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')`.
- iOS Safari supports `download` since iOS 13; an `.ics` file opens the Calendar import sheet.

## 4. Dates: the pitfalls

### Parse `YYYY-MM-DD` as a LOCAL date

Per the ECMAScript spec, a date-only ISO string is parsed as **UTC**, so `new Date('2026-03-06')` is 5 March in the evening for anyone west of UTC. `<input type="date">` gives exactly this format, so always parse it by hand:

```js
// src/lib/dates.js  (pure)
export function parseLocalDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '')
  if (!m) return null
  const [y, mo, d] = [+m[1], +m[2], +m[3]]
  const dt = new Date(y, mo - 1, d)          // local midnight
  // reject rollovers like 2026-02-30 -> 2026-03-02
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? dt : null
}

export function formatISO(dt) {              // local Y-M-D, never toISOString()
  const p = n => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`
}
```

`toISOString()` converts to UTC and can shift the day; don't use it for calendar dates.

### Add days with `setDate`, not milliseconds

```js
export function addDays(date, n) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())  // copy, at midnight
  d.setDate(d.getDate() + n)   // handles month/year rollover and DST
  return d
}
```

`date.getTime() + n * 86400000` is wrong across DST changes: a 23- or 25-hour day moves you to 23:00 the previous day or 01:00, and after truncation the date is off by one.

### Difference in whole days, DST-safe

```js
export function diffDays(a, b) {   // b - a, in calendar days
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((ub - ua) / 86400000)
}
```

### Display

```js
const fmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
fmt.format(date)   // "Fri, 6 Mar 2026" (user's locale)
```

Weekday check for the Friday-release convention: `date.getDay() === 5`.

The `Temporal` API (`Temporal.PlainDate`) removes these pitfalls but is not yet in every browser; don't depend on it in v1 without a polyfill.

## Sources

- MDN, `Clipboard.writeText()`: https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
- MDN, Secure contexts: https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts
- MDN, `document.execCommand()` (deprecated): https://developer.mozilla.org/en-US/docs/Web/API/Document/execCommand
- MDN, `window.print()`: https://developer.mozilla.org/en-US/docs/Web/API/Window/print
- MDN, Printing (CSS): https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Printing
- MDN, `URL.createObjectURL()`: https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static
- MDN, `<a download>`: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/a#download
- MDN, `Date.parse()` (date-only forms are UTC): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse
- MDN, `Date.prototype.setDate()`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setDate
- MDN, `Intl.DateTimeFormat`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat
- MDN, `Temporal`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal
