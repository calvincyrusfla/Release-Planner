// Unit tests for src/lib/dates.js (owner of tests: qa-tester / Tess).
// Spec: .claude/skills/date-math-testing/SKILL.md, docs/requirements.md FR-02.
// All comparisons use 'YYYY-MM-DD' strings so the time zone cannot leak in.
// Run under several zones: TZ=UTC, TZ=Pacific/Kiritimati (UTC+14), TZ=America/Los_Angeles (DST).
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  isValidISODate,
  addDays,
  diffDays,
  todayISO,
  formatLong,
  formatShort,
  weekdayShort,
} from './dates.js';

describe('isValidISODate', () => {
  it.each(['2027-03-05', '2028-02-29', '2027-01-01', '2027-12-31', '2026-12-11', '2000-02-29'])(
    'accepts the real date %s',
    (s) => expect(isValidISODate(s)).toBe(true),
  );

  it.each([
    '',
    '2027-02-30', // FR-02
    '2027-13-01', // FR-02
    '05/03/2027', // FR-02
    '2027-02-29', // not a leap year
    '1900-02-29', // century, not a leap year
    '2027-00-10',
    '2027-03-00',
    '2027-04-31',
    '2027-3-5',
    '27-03-05',
    'abc',
    '2027-03-05T00:00',
    null,
    undefined,
    20270305,
  ])('rejects %j', (s) => expect(isValidISODate(s)).toBe(false));
});

describe('addDays', () => {
  it.each([
    // FR-03 / FR-04 anchors (R = 2027-03-05)
    ['2027-03-05', 0, '2027-03-05'],
    ['2027-03-05', -7, '2027-02-26'],
    ['2027-03-05', -14, '2027-02-19'],
    ['2027-03-05', -21, '2027-02-12'],
    ['2027-03-05', -28, '2027-02-05'],
    ['2027-03-05', -35, '2027-01-29'],
    ['2027-03-05', -42, '2027-01-22'],
    ['2027-03-05', -49, '2027-01-15'],
    ['2027-03-05', -56, '2027-01-08'],
    ['2027-03-05', 28, '2027-04-02'],
    // non-leap February
    ['2027-03-01', -1, '2027-02-28'],
    ['2027-02-28', 1, '2027-03-01'],
    // leap year
    ['2028-03-01', -1, '2028-02-29'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2028-02-29', 1, '2028-03-01'],
    ['2028-03-21', -21, '2028-02-29'],
    // year boundary
    ['2026-12-31', 1, '2027-01-01'],
    ['2027-01-01', -1, '2026-12-31'],
    ['2027-01-08', -21, '2026-12-18'],
    ['2027-01-08', -42, '2026-11-27'],
    ['2027-01-08', -56, '2026-11-13'],
    // US DST starts 2027-03-14, ends 2027-11-07; EU starts 2027-03-28, ends 2027-10-31
    ['2027-03-13', 1, '2027-03-14'],
    ['2027-03-14', 1, '2027-03-15'],
    ['2027-03-15', -2, '2027-03-13'],
    ['2027-03-19', -7, '2027-03-12'],
    ['2027-03-27', 2, '2027-03-29'],
    ['2027-04-02', -7, '2027-03-26'],
    ['2027-10-30', 2, '2027-11-01'],
    ['2027-11-06', 2, '2027-11-08'],
    // long spans
    ['2027-01-01', 365, '2028-01-01'],
    ['2028-01-01', 366, '2029-01-01'],
  ])('addDays(%s, %i) = %s', (iso, n, want) => {
    expect(addDays(iso, n)).toBe(want);
  });

  it('returns a YYYY-MM-DD string', () => {
    expect(addDays('2027-03-05', -21)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('diffDays (to - from)', () => {
  it.each([
    ['2026-12-11', '2027-03-05', 84],
    ['2027-02-20', '2027-03-05', 13],
    ['2027-03-01', '2027-03-05', 4],
    ['2027-03-05', '2027-03-05', 0],
    ['2027-03-20', '2027-03-05', -15],
    ['2027-04-10', '2027-03-05', -36],
    ['2026-12-31', '2027-01-01', 1],
    ['2028-02-01', '2028-03-01', 29],
    ['2027-02-01', '2027-03-01', 28],
    ['2027-01-01', '2028-01-01', 365],
    ['2028-01-01', '2029-01-01', 366],
    // across DST changes (a 23- or 25-hour day must still count as one day)
    ['2027-03-13', '2027-03-15', 2],
    ['2027-03-27', '2027-03-29', 2],
    ['2027-10-30', '2027-11-01', 2],
    ['2027-11-06', '2027-11-08', 2],
    ['2027-03-13', '2027-03-19', 6],
  ])('diffDays(%s, %s) = %i', (from, to, want) => {
    expect(diffDays(from, to)).toBe(want);
  });

  it('is the inverse of addDays for every offset -120..120 across DST, leap and year boundaries', () => {
    for (const base of ['2027-03-05', '2027-03-14', '2027-03-28', '2027-11-07', '2028-02-29', '2027-01-08']) {
      for (let n = -120; n <= 120; n++) {
        const d = addDays(base, n);
        expect(diffDays(base, d)).toBe(n);
        expect(addDays(d, -n)).toBe(base);
      }
    }
  });
});

describe('todayISO', () => {
  it('uses the local calendar date of `now`, independent of the time of day', () => {
    expect(todayISO(new Date(2026, 11, 11, 0, 1))).toBe('2026-12-11');
    expect(todayISO(new Date(2026, 11, 11, 23, 59))).toBe('2026-12-11');
    expect(todayISO(new Date(2027, 1, 20, 0, 0, 0))).toBe('2027-02-20');
    expect(todayISO(new Date(2027, 1, 20, 23, 59, 59))).toBe('2027-02-20');
  });

  it('handles the DST-change day and the leap day', () => {
    expect(todayISO(new Date(2027, 2, 14, 3, 30))).toBe('2027-03-14');
    expect(todayISO(new Date(2027, 2, 28, 2, 30))).toBe('2027-03-28');
    expect(todayISO(new Date(2028, 1, 29, 12))).toBe('2028-02-29');
    expect(todayISO(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });

  it('defaults to the current local date', () => {
    const now = new Date();
    const want = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map((v, i) => String(v).padStart(i === 0 ? 4 : 2, '0'))
      .join('-');
    const got = todayISO();
    // guard against the clock ticking over midnight between the two calls
    expect([want, todayISO(new Date())]).toContain(got);
  });
});

describe('formatLong / formatShort / weekdayShort', () => {
  it.each([
    ['2027-03-05', 'Friday, 5 March 2027', '5 Mar', 'Fri'],
    ['2028-02-29', 'Tuesday, 29 February 2028', '29 Feb', 'Tue'],
    ['2027-01-01', 'Friday, 1 January 2027', '1 Jan', 'Fri'],
    ['2027-03-14', 'Sunday, 14 March 2027', '14 Mar', 'Sun'],
    ['2027-03-28', 'Sunday, 28 March 2027', '28 Mar', 'Sun'],
    ['2026-12-31', 'Thursday, 31 December 2026', '31 Dec', 'Thu'],
    ['2027-11-07', 'Sunday, 7 November 2027', '7 Nov', 'Sun'],
  ])('%s -> "%s" / "%s" / "%s"', (iso, long, short, wd) => {
    expect(formatLong(iso)).toBe(long);
    expect(formatShort(iso)).toBe(short);
    expect(weekdayShort(iso)).toBe(wd);
  });
});

describe('FR-02: no UTC parsing of YYYY-MM-DD strings in src/lib', () => {
  it('no src/lib module calls new Date("YYYY-MM-DD") or Date.parse', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const files = readdirSync(dir).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const src = readFileSync(join(dir, f), 'utf8');
      expect(src, f).not.toMatch(/new Date\(\s*['"`]\d{4}-\d{2}-\d{2}/);
      expect(src, f).not.toMatch(/Date\.parse\(/);
    }
  });
});
