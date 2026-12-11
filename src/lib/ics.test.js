// Unit tests for src/lib/ics.js — RFC 5545 rules in .claude/skills/export-formats/SKILL.md,
// knowledge/frontend-developer/ics-format.md and docs/requirements.md FR-12.
import { describe, it, expect } from 'vitest';
import { escapeText, foldLine, toICS } from './ics.js';
import { buildTimeline } from './timeline.js';
import { buildPromo } from './promo.js';
import { timelineToEvents, promoToEvents } from './exporters.js';
import { CAPTIONS } from '../data/templates.js';

const bytes = (s) => Buffer.byteLength(s, 'utf8');
const unfold = (s) => s.replace(/\r\n[ \t]/g, '');
const NOW = new Date(Date.UTC(2026, 11, 11, 12, 0, 0));

// Event shape per src/lib/ics.js: { uid, date, summary, description?, categories? }.
// UIDs are built by exporters.js (timelineToEvents / promoToEvents); see the pipeline tests below.
const ev = (id, date, title, description = '') => ({
  uid: `${id}-${date.replace(/-/g, '')}@test`,
  date,
  summary: title,
  description,
  categories: ['Release plan'],
});

describe('escapeText', () => {
  it('escapes backslash, semicolon, comma and newline (backslash first)', () => {
    expect(escapeText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
  });
  it('turns CRLF and CR into \\n too', () => {
    expect(escapeText('a\r\nb\rc')).toBe('a\\nb\\nc');
  });
  it('leaves colons and plain text alone', () => {
    expect(escapeText('Release: Night Drive')).toBe('Release: Night Drive');
    expect(escapeText('')).toBe('');
  });
});

describe('foldLine', () => {
  it('leaves a line of ≤ 75 octets unchanged', () => {
    const l = 'X'.repeat(75);
    expect(foldLine(l)).toBe(l);
  });

  it('folds long ASCII lines: every physical line ≤ 75 octets, continuation starts with a space', () => {
    const l = 'DESCRIPTION:' + 'abcdefghij'.repeat(30);
    const f = foldLine(l);
    const parts = f.split('\r\n');
    expect(parts.length).toBeGreaterThan(1);
    parts.forEach((p, i) => {
      expect(bytes(p)).toBeLessThanOrEqual(75);
      if (i > 0) expect(p.startsWith(' ')).toBe(true);
    });
    expect(unfold(f)).toBe(l);
  });

  it('never splits a multi-byte character and counts octets, not characters', () => {
    const l = 'SUMMARY:' + 'é🔥相'.repeat(40);
    const f = foldLine(l);
    for (const p of f.split('\r\n')) {
      expect(bytes(p)).toBeLessThanOrEqual(75);
      expect(Buffer.from(p, 'utf8').toString('utf8')).toBe(p); // no broken surrogate pair
      expect(p).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
    }
    expect(unfold(f)).toBe(l);
  });
});

describe('toICS', () => {
  const events = [
    ev('spotify-pitch', '2027-02-12', 'Spotify for Artists pitch, "Night Drive"; do it', 'Line one, with comma; semi \\ back\nLine two'),
    ev('release', '2027-03-05', 'Release day'),
    ev('year-end', '2026-12-31', 'Year end'),
    ev('feb-nonleap', '2027-02-28', 'Feb 28'),
    ev('feb-leap-eve', '2028-02-28', 'Feb 28 leap'),
    ev('leap', '2028-02-29', 'Leap day'),
    ev('dst-us', '2027-03-13', 'Before US DST'),
    ev('dst-eu', '2027-03-27', 'Before EU DST'),
    ev('long', '2027-03-06', 'L'.repeat(100) + ' ' + 'Ü'.repeat(100), 'D'.repeat(300)),
  ];
  const ics = toICS(events, { calName: 'Nova Lane Night Drive timeline', now: NOW });
  const lines = ics.split('\r\n');
  const ul = unfold(ics).split('\r\n');

  it('uses CRLF everywhere (no bare LF or CR) and ends with CRLF', () => {
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });

  it('every physical line is ≤ 75 octets', () => {
    for (const l of lines) expect(bytes(l), l.slice(0, 30)).toBeLessThanOrEqual(75);
  });

  it('has the calendar envelope, VERSION:2.0 and PRODID', () => {
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines[lines.length - 2]).toBe('END:VCALENDAR');
    expect(ul).toContain('VERSION:2.0');
    expect(ul.some((l) => /^PRODID:.+/.test(l))).toBe(true);
    expect(unfold(ics)).toContain('Nova Lane Night Drive timeline');
  });

  it('one VEVENT per event, balanced', () => {
    expect(ul.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(events.length);
    expect(ul.filter((l) => l === 'END:VEVENT')).toHaveLength(events.length);
  });

  it('all-day DTSTART;VALUE=DATE and DTEND = next day (month, year, leap, DST)', () => {
    const starts = ul.filter((l) => l.startsWith('DTSTART'));
    const ends = ul.filter((l) => l.startsWith('DTEND'));
    expect(starts).toEqual([
      'DTSTART;VALUE=DATE:20270212',
      'DTSTART;VALUE=DATE:20270305',
      'DTSTART;VALUE=DATE:20261231',
      'DTSTART;VALUE=DATE:20270228',
      'DTSTART;VALUE=DATE:20280228',
      'DTSTART;VALUE=DATE:20280229',
      'DTSTART;VALUE=DATE:20270313',
      'DTSTART;VALUE=DATE:20270327',
      'DTSTART;VALUE=DATE:20270306',
    ]);
    expect(ends).toEqual([
      'DTEND;VALUE=DATE:20270213',
      'DTEND;VALUE=DATE:20270306',
      'DTEND;VALUE=DATE:20270101',
      'DTEND;VALUE=DATE:20270301',
      'DTEND;VALUE=DATE:20280229',
      'DTEND;VALUE=DATE:20280301',
      'DTEND;VALUE=DATE:20270314',
      'DTEND;VALUE=DATE:20270328',
      'DTEND;VALUE=DATE:20270307',
    ]);
  });

  it('UIDs are present and unique; DTSTAMP is UTC from `now`', () => {
    const uids = ul.filter((l) => l.startsWith('UID:'));
    expect(uids).toHaveLength(events.length);
    expect(new Set(uids).size).toBe(uids.length);
    const stamps = ul.filter((l) => l.startsWith('DTSTAMP:'));
    expect(stamps).toHaveLength(events.length);
    for (const s of stamps) expect(s).toBe('DTSTAMP:20261211T120000Z');
  });

  it('X-WR-CALNAME carries calName; CATEGORIES is written', () => {
    expect(ul).toContain('X-WR-CALNAME:Nova Lane Night Drive timeline');
    expect(ul.filter((l) => l.startsWith('CATEGORIES:'))).toHaveLength(events.length);
  });

  it('escapes , ; \\ and newlines in SUMMARY and DESCRIPTION', () => {
    const summary = ul.find((l) => l.startsWith('SUMMARY:') && l.includes('Spotify'));
    expect(summary).toBe('SUMMARY:Spotify for Artists pitch\\, "Night Drive"\\; do it');
    const desc = ul.find((l) => l.startsWith('DESCRIPTION:Line one'));
    expect(desc).toBe('DESCRIPTION:Line one\\, with comma\\; semi \\\\ back\\nLine two');
  });

  it('long Unicode summaries are folded and survive unfolding', () => {
    const s = ul.find((l) => l.startsWith('SUMMARY:LL'));
    expect(s).toBe('SUMMARY:' + 'L'.repeat(100) + ' ' + 'Ü'.repeat(100));
  });

  it('an empty event list is still a valid calendar', () => {
    const out = toICS([], { calName: 'x', now: NOW });
    expect(out.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(out.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(out).toContain('VERSION:2.0\r\n');
    expect(out).not.toContain('BEGIN:VEVENT');
  });

  const TRACK = {
    artist: 'Nova Lane', title: 'Night Drive', genre: 'melodic house', releaseDate: '2027-03-05',
    distributor: 'DistroKid', dsps: [], releaseType: 'single', label: '', playlists: '', bpm: null, key: '',
    mood: '', budget: null, instagram: 'novalane', tiktok: '', youtube: '', x: '', website: '', contactEmail: '',
  };

  it.each(['2026-12-11', '2027-02-20', '2027-03-20'])('whole timeline (today %s) -> valid .ics with unique UIDs', (today) => {
    const plan = buildTimeline(TRACK, today);
    const out = toICS(timelineToEvents(plan.items, TRACK), { calName: 'Nova Lane - Night Drive', now: NOW });
    const u = unfold(out).split('\r\n');
    expect(u.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(plan.items.length);
    const uids = u.filter((l) => l.startsWith('UID:'));
    expect(uids).toHaveLength(plan.items.length);
    expect(new Set(uids).size).toBe(plan.items.length);
    expect(out).not.toMatch(/undefined|NaN/);
    expect(out.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    for (const l of out.split('\r\n')) expect(bytes(l)).toBeLessThanOrEqual(75);
    expect(u).toContain('DTSTART;VALUE=DATE:20270305');
    expect(u).toContain('DTEND;VALUE=DATE:20270306');
  });

  it('whole promo calendar -> 71 events with unique UIDs', () => {
    const promo = buildPromo(TRACK, '2026-12-11', { captions: CAPTIONS });
    const out = toICS(promoToEvents(promo.days, TRACK), { calName: 'promo', now: NOW });
    const u = unfold(out).split('\r\n');
    const uids = u.filter((l) => l.startsWith('UID:'));
    expect(uids).toHaveLength(71);
    expect(new Set(uids).size).toBe(71);
    expect(out).not.toMatch(/undefined|NaN/);
    for (const l of out.split('\r\n')) expect(bytes(l)).toBeLessThanOrEqual(75);
  });
});
