import { describe, it, expect } from 'vitest';
import { offDays, routeSuggestions, milesToSegment, isFullyBooked, outreachCounts } from './tour.js';

const austin = { lat: 30.2672, lon: -97.7431 };
const dallas = { lat: 32.7767, lon: -96.797 };
const waco = { lat: 31.5493, lon: -97.1467 }; // on I-35 between them
const contact = (id, p) => ({ id, name: id, types: ['promoter'], addresses: [{ city: id, ...p }] });

describe('offDays', () => {
  it('finds the gap between stops, respecting multi-day stops', () => {
    const stops = [
      { id: 'a', date: '2027-03-01', endDate: '2027-03-02' },
      { id: 'b', date: '2027-03-06' },
      { id: 'c', date: '2027-03-07' },
    ];
    expect(offDays(stops)).toEqual([expect.objectContaining({ start: '2027-03-03', end: '2027-03-05', days: 3 })]);
  });
  it('crosses month and year ends', () => {
    const [gap] = offDays([{ id: 'a', date: '2026-12-30' }, { id: 'b', date: '2027-01-02' }]);
    expect(gap).toMatchObject({ start: '2026-12-31', end: '2027-01-01', days: 2 });
  });
  it('fully booked when there are no gaps', () => {
    expect(isFullyBooked([{ id: 'a', date: '2027-03-01' }, { id: 'b', date: '2027-03-02' }])).toBe(true);
    expect(isFullyBooked([{ id: 'a', date: '2027-03-01' }, { id: 'b', date: '2027-03-04' }])).toBe(false);
  });
});

describe('route suggestions', () => {
  it('Waco is on the Austin–Dallas route', () => {
    expect(milesToSegment(waco, austin, dallas).miles).toBeLessThan(15);
  });
  it('suggests contacts along the drive, not ones already near a stop', () => {
    const contacts = [contact('waco', waco), contact('austin', austin), contact('elpaso', { lat: 31.76, lon: -106.49 })];
    const out = routeSuggestions(austin, dallas, contacts, { radiusMiles: 40 });
    expect(out.map((x) => x.contact.id)).toEqual(['waco']);
  });
});

it('counts outreach', () => {
  expect(outreachCounts({ outreach: { a: 'confirmed', b: 'contacted', c: 'passed', d: 'confirmed' } })).toEqual({ contacted: 1, confirmed: 2, passed: 1 });
});
