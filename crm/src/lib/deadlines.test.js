import { describe, it, expect } from 'vitest';
import { collectDeadlines, groupDeadlines } from './deadlines.js';
import { matchTour, upcomingStops, tourDateRange } from './tour.js';
import { socialUrl, safeUrl, matchesSearch } from './contacts.js';
import { contactsToCsv } from './csv.js';

const today = '2026-12-19';
const contacts = [
  {
    id: 'a', name: 'A', types: ['promoter'],
    addresses: [{ lat: 30.27, lon: -97.74 }],
    notes: [
      { id: 1, text: 'Release master due', deadline: '2027-01-05' },
      { id: 2, text: 'Sent contract', deadline: '2026-12-10' },
      { id: 3, text: 'Done thing', deadline: '2026-12-20', done: true },
      { id: 4, text: 'No date' },
    ],
  },
  { id: 'b', name: 'B', types: ['homestay'], addresses: [{ lat: 29.88, lon: -97.94 }], notes: [{ id: 5, text: 'Check room', deadline: '2026-12-22' }] },
];

describe('deadlines', () => {
  it('collects open deadlines soonest first', () => {
    expect(collectDeadlines(contacts).map((d) => d.note.id)).toEqual([2, 5, 1]);
    expect(collectDeadlines(contacts, { includeDone: true })).toHaveLength(4);
  });
  it('groups into overdue / week / month / later', () => {
    const g = groupDeadlines(collectDeadlines(contacts), today);
    expect(g.overdue.map((d) => d.note.id)).toEqual([2]);
    expect(g.week.map((d) => d.note.id)).toEqual([5]);
    expect(g.month.map((d) => d.note.id)).toEqual([1]);
    expect(g.later).toEqual([]);
  });
});

describe('tour', () => {
  const tour = {
    stops: [
      { id: 's2', city: 'Nowhere', date: '2027-03-05' },
      { id: 's1', city: 'Austin', date: '2027-03-01', lat: 30.2672, lon: -97.7431 },
    ],
  };
  it('matches contacts near each stop in date order and filters by type', () => {
    const res = matchTour(tour, contacts);
    expect(res.map((r) => r.stop.id)).toEqual(['s1', 's2']);
    expect(res[0].matches.map((m) => m.contact.id)).toEqual(['a', 'b']);
    expect(res[1].matches).toBeNull();
    expect(matchTour(tour, contacts, { types: ['homestay'] })[0].matches.map((m) => m.contact.id)).toEqual(['b']);
    expect(matchTour(tour, contacts, { radiusMiles: 5 })[0].matches.map((m) => m.contact.id)).toEqual(['a']);
  });
  it('gives the date range and upcoming stops', () => {
    expect(tourDateRange(tour)).toEqual({ start: '2027-03-01', end: '2027-03-05' });
    expect(upcomingStops([tour], '2027-03-02').map((u) => u.stop.id)).toEqual(['s2']);
  });
});

describe('contact helpers', () => {
  it('builds social URLs', () => {
    expect(socialUrl('instagram', '@americangrime')).toBe('https://instagram.com/americangrime');
    expect(socialUrl('tiktok', 'grime')).toBe('https://www.tiktok.com/@grime');
    expect(socialUrl('bandcamp', 'https://x.bandcamp.com')).toBe('https://x.bandcamp.com');
  });
  it('only allows safe link schemes', () => {
    expect(safeUrl('example.com')).toBe('https://example.com');
    expect(safeUrl('javascript:alert(1)')).toBe('');
  });
  it('searches every field, all words', () => {
    expect(matchesSearch(contacts[0], 'release master')).toBe(true);
    expect(matchesSearch(contacts[0], 'release homestay')).toBe(false);
  });
  it('exports CSV with quoting', () => {
    const csv = contactsToCsv([{ name: 'Doe, Jane', types: ['venue'], notes: [] }]);
    expect(csv.split('\n')[1].startsWith('"Doe, Jane"')).toBe(true);
  });
});

import { parseTourLines } from './tourParse.js';
describe('parseTourLines', () => {
  it('reads several date styles', () => {
    const { stops, errors } = parseTourLines(
      '2027-03-01 Austin, TX\n3/2/2027 - San Antonio, TX\nMar 4 2027  Houston, TX\nDenver, CO 2027-03-06\nnonsense\n2027-02-30 Bad',
    );
    expect(stops).toEqual([
      { date: '2027-03-01', city: 'Austin, TX' },
      { date: '2027-03-02', city: 'San Antonio, TX' },
      { date: '2027-03-04', city: 'Houston, TX' },
      { date: '2027-03-06', city: 'Denver, CO' },
    ]);
    expect(errors).toEqual(['nonsense', '2027-02-30 Bad']);
  });
});

import { mergeById } from './contacts.js';
describe('mergeById', () => {
  it("keeps a teammate's new note while I edit, and my deletions", () => {
    const base = [{ id: 1 }, { id: 2 }];
    const mine = [{ id: 1, text: 'edited' }];          // I deleted 2, edited 1
    const theirs = [{ id: 1 }, { id: 2 }, { id: 3 }]; // they added 3
    expect(mergeById(base, mine, theirs)).toEqual([{ id: 1, text: 'edited' }, { id: 3 }]);
  });
});
