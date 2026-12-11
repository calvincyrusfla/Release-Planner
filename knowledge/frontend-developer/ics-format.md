# `.ics` export (RFC 5545 essentials)

The promo calendar and timeline export as **all-day events** in one iCalendar file that Google Calendar, Apple Calendar and Outlook can import.

## Structure

```text
BEGIN:VCALENDAR
VERSION:2.0                      required, exactly "2.0"
PRODID:-//Release Planner//EN    required, identifies the generator
CALSCALE:GREGORIAN               optional (default)
METHOD:PUBLISH                   optional; good for "import these events"
  BEGIN:VEVENT
  UID:...                        required, globally unique, stable per event
  DTSTAMP:20261211T120000Z       required, UTC date-time the file was made
  DTSTART;VALUE=DATE:20260306    all-day start
  DTEND;VALUE=DATE:20260307      EXCLUSIVE end = next day
  SUMMARY:...                    title
  DESCRIPTION:...                optional, escaped TEXT
  CATEGORIES:...                 optional
  END:VEVENT
END:VCALENDAR
```

## Rules that break imports if ignored

1. **CRLF line endings** (`\r\n`) on every line, including the last.
2. **Line folding**: lines SHOULD NOT exceed **75 octets** (bytes in UTF-8, excluding the CRLF). Fold by inserting CRLF followed by a single space; the reader drops the CRLF+space. Never split a multi-byte UTF-8 character.
3. **TEXT escaping** in `SUMMARY`, `DESCRIPTION`, `LOCATION`, `CATEGORIES` values: `\` -> `\\`, `;` -> `\;`, `,` -> `\,`, newline -> `\n`. Escape backslash first. Don't escape `:`.
4. **All-day events**: `DTSTART;VALUE=DATE:YYYYMMDD`. `DTEND` is non-inclusive, so a one-day event ends the following day. (Omitting `DTEND` also means one day, but explicit is safest across clients.)
5. **DTSTAMP** must be UTC with a `Z` suffix: `YYYYMMDDTHHMMSSZ`.
6. **UID** must be unique and stable so re-importing updates rather than duplicates, e.g. `${slug}-${milestoneId}-${yyyymmdd}@release-planner`.
7. All-day `DATE` values are floating (no time zone), which is what we want: no `VTIMEZONE` is needed.

## Minimal valid file

```text
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Release Planner//Release Plan Generator//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
UID:night-drive-pitch-20260213@release-planner
DTSTAMP:20261211T120000Z
DTSTART;VALUE=DATE:20260213
DTEND;VALUE=DATE:20260214
SUMMARY:Pitch "Night Drive" in Spotify for Artists (R-21)
DESCRIPTION:Submit the editorial pitch\, genre\, mood and instruments.\nTar
 get at least 7 days before release.
END:VEVENT
END:VCALENDAR
```

(Note the folded `DESCRIPTION`: the continuation line starts with one space.)

## Generator (pure, testable)

```js
// src/lib/ics.js
import { formatISO } from './dates.js'

export function escapeText(s = '') {
  return String(s)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

const enc = new TextEncoder()
export function foldLine(line) {
  if (enc.encode(line).length <= 75) return line
  const out = []
  let cur = '', bytes = 0, limit = 75
  for (const ch of line) {                       // iterates code points
    const b = enc.encode(ch).length
    if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; limit = 74 } // 1 byte for leading space
    cur += ch; bytes += b
  }
  out.push(cur)
  return out.join('\r\n ')
}

const ymd = d => formatISO(d).replace(/-/g, '')
const utcStamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

export function toICS(events, { now = new Date(), prodId = '-//Release Planner//EN' } = {}) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:${prodId}`,
                 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  for (const e of events) {
    const end = new Date(e.date); end.setDate(end.getDate() + 1)
    lines.push('BEGIN:VEVENT',
      `UID:${e.uid}`,
      `DTSTAMP:${utcStamp(now)}`,
      `DTSTART;VALUE=DATE:${ymd(e.date)}`,
      `DTEND;VALUE=DATE:${ymd(end)}`,
      `SUMMARY:${escapeText(e.title)}`)
    if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldLine).join('\r\n') + '\r\n'
}
```

Download with MIME `text/calendar;charset=utf-8` and a `.ics` extension (see browser-apis.md).

## Test checklist (for qa-tester)

- Output contains no bare `\n` (every newline is `\r\n`).
- No physical line exceeds 75 bytes; unfolding restores the original.
- `escapeText('a,b;c\\d\ne')` === `'a\\,b\\;c\\\\d\\ne'`.
- `DTEND` is the day after `DTSTART`, including 31 Dec -> 1 Jan and 28 Feb -> 1 Mar / 29 Feb.
- UIDs are unique within the file.
- Optional: validate with an online iCalendar validator, and import into Google Calendar.

## Sources

- RFC 5545, iCalendar (full text): https://datatracker.ietf.org/doc/html/rfc5545
- RFC 5545 section 3.1, content lines and folding: https://datatracker.ietf.org/doc/html/rfc5545#section-3.1
- RFC 5545 section 3.3.11, TEXT escaping: https://datatracker.ietf.org/doc/html/rfc5545#section-3.3.11
- RFC 5545 section 3.6.1, VEVENT (DTEND / all-day note): https://datatracker.ietf.org/doc/html/rfc5545#section-3.6.1
- RFC 5545 section 3.7.3, PRODID; 3.7.4, VERSION: https://datatracker.ietf.org/doc/html/rfc5545#section-3.7.3
- RFC 5545 section 3.8.4.7, UID; 3.8.7.2, DTSTAMP: https://datatracker.ietf.org/doc/html/rfc5545#section-3.8.4.7
- iCalendar.org validator: https://icalendar.org/validator.html
- MDN, `TextEncoder`: https://developer.mozilla.org/en-US/docs/Web/API/TextEncoder
