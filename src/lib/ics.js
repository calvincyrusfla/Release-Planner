// RFC 5545 all-day event export. Pure (no DOM).
import { addDays, compactDate } from './dates.js';

export const PRODID = '-//Release-Plan Generator//EN';

/** Escape a TEXT value: backslash, semicolon, comma, newline. */
export function escapeText(s = '') {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

const utf8Len = (ch) => {
  const cp = ch.codePointAt(0);
  if (cp < 0x80) return 1;
  if (cp < 0x800) return 2;
  if (cp < 0x10000) return 3;
  return 4;
};

/** Fold a content line at 75 octets; continuation lines start with one space. UTF-8 safe. */
export function foldLine(line) {
  const s = String(line);
  let total = 0;
  for (const ch of s) total += utf8Len(ch);
  if (total <= 75) return s;
  const out = [];
  let cur = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of s) {
    const b = utf8Len(ch);
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
      limit = 74; // the leading space takes one octet
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const p2 = (n) => String(n).padStart(2, '0');

/** UTC 'YYYYMMDDTHHMMSSZ' */
export function utcStamp(now = new Date()) {
  return (
    `${now.getUTCFullYear()}${p2(now.getUTCMonth() + 1)}${p2(now.getUTCDate())}` +
    `T${p2(now.getUTCHours())}${p2(now.getUTCMinutes())}${p2(now.getUTCSeconds())}Z`
  );
}

/**
 * toICS(events, { calName, now }) -> string (CRLF line endings, trailing CRLF)
 * events: [{ uid, date: 'YYYY-MM-DD', summary, description?, categories? (string | string[]) }]
 */
export function toICS(events = [], { calName = 'Release plan', now = new Date() } = {}) {
  const stamp = utcStamp(now);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${PRODID}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(calName)}`,
  ];
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compactDate(e.date)}`,
      `DTEND;VALUE=DATE:${compactDate(addDays(e.date, 1))}`,
      `SUMMARY:${escapeText(e.summary)}`,
    );
    if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`);
    if (e.categories && (!Array.isArray(e.categories) || e.categories.length)) {
      const cats = Array.isArray(e.categories) ? e.categories : [e.categories];
      lines.push(`CATEGORIES:${cats.map(escapeText).join(',')}`);
    }
    lines.push('TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
