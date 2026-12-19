import { isISODate } from './dates.js';

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };

function iso(y, m, d) {
  const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return isISODate(s) ? s : null;
}

/**
 * Parse pasted tour dates, one stop per line, e.g.
 *   2027-03-01 Austin, TX
 *   3/2/2027 - San Antonio, TX
 *   Mar 4 2027  Houston, TX
 *   Houston, TX 2027-03-04
 * Returns { stops: [{ date, city }], errors: [line] }.
 */
export function parseTourLines(text) {
  const stops = [];
  const errors = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    let date = null;
    let rest = line;
    let m;
    if ((m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(line))) {
      date = iso(m[1], m[2], m[3]);
    } else if ((m = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(line))) {
      date = iso(m[3], m[1], m[2]);
    } else if ((m = /\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/.exec(line))) {
      const mon = MONTHS[m[1].slice(0, 4).toLowerCase()] || MONTHS[m[1].slice(0, 3).toLowerCase()];
      if (mon) date = iso(m[3], mon, m[2]);
    }
    if (m) rest = line.replace(m[0], ' ');
    const city = rest.replace(/^[\s\-–—:|@]+|[\s\-–—:|@]+$/g, '').replace(/\s+/g, ' ').trim();
    if (!date || !city) errors.push(line);
    else stops.push({ date, city });
  }
  return { stops, errors };
}
