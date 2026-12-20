// RFC 5545 calendar file: open deadlines and tour dates as all-day events.
import { addDays } from './dates.js';
import { displayName } from './contacts.js';

const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const day = (iso) => iso.replace(/-/g, '');

// Lines longer than 75 octets are folded with CRLF + space, without splitting a UTF-8 character.
export function fold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '';
  let len = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (len + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; len = 0; }
    cur += ch;
    len += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

function stamp(now) {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** events: [{ uid, start: 'YYYY-MM-DD', end?: 'YYYY-MM-DD' (inclusive), title, description }] */
export function buildIcs(events, { name = 'Grime Book', now = new Date() } = {}) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//American Grime//Grime Book//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(name)}`];
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}@grime-book`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${day(e.start)}`,
      `DTEND;VALUE=DATE:${day(addDays(e.end && e.end > e.start ? e.end : e.start, 1))}`,
      `SUMMARY:${esc(e.title)}`,
    );
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`);
    lines.push('TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

export function calendarEvents(contacts, tours) {
  const out = [];
  for (const c of contacts) for (const n of c.notes || []) {
    if (!n.deadline || n.done) continue;
    out.push({ uid: `deadline-${n.id}`, start: n.deadline, title: `Due: ${n.text || 'Deadline'} (${displayName(c)})`, description: n.text });
  }
  for (const t of tours) for (const s of t.stops || []) {
    if (!s.date) continue;
    out.push({ uid: `stop-${s.id}`, start: s.date, end: s.endDate || '', title: `${t.artist || t.name}: ${(s.placeLabel || s.city).split(',')[0]}${s.venue ? ` @ ${s.venue}` : ''}`, description: t.name });
  }
  return out;
}
