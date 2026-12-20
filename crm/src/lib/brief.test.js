import { it, expect } from 'vitest';
import { todayBrief, greeting } from './brief.js';

const at = (city, lat, lon) => [{ city, lat, lon, placeLabel: city }];
it('builds today’s brief', () => {
  const contacts = [
    { id: 'a', name: 'Jo', types: ['promoter'], addresses: at('San Antonio, TX', 29.42, -98.49), createdAt: '2026-12-18T10:00:00Z', notes: [{ id: 'n', text: 'master', deadline: '2026-12-22' }, { id: 'm', text: 'later', deadline: '2027-02-01' }] },
    { id: 'b', name: 'Dee', types: ['promoter'], addresses: at('Austin, TX', 30.27, -97.74), createdAt: '2026-01-01T00:00:00Z' },
    { id: 'c', name: 'Mo', types: ['homestay'], addresses: at('Austin, TX', 30.27, -97.74), createdAt: '2026-01-01T00:00:00Z' },
  ];
  const tours = [{ id: 't', name: 'T', stops: [{ id: 's', city: 'Austin', date: '2027-01-10', lat: 30.27, lon: -97.74, outreach: { b: 'confirmed' } }] }];
  const b = todayBrief(contacts, tours, '2026-12-20');
  expect(b.focus.map((d) => d.note.id)).toEqual(['n']);
  expect(b.nextStop).toMatchObject({ days: 21, nearby: 3, confirmed: 1 });
  expect(b.pitches.map((p) => p.contact.id)).toEqual(['a']); // Dee is confirmed, Mo is a home stay
  expect(b.digest).toEqual({ newContacts: 1, deadlinesThisWeek: 1, bestCity: { city: 'Austin, TX', count: 2 } });
});
it('greets by time of day', () => {
  expect(greeting(new Date(2026, 11, 20, 20))).toBe('Good evening');
});
