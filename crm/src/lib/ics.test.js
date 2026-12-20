import { describe, it, expect } from 'vitest';
import { buildIcs, fold, calendarEvents } from './ics.js';
import { snoozeDate, lastContacted } from './deadlines.js';
import { addMonths } from './dates.js';

describe('.ics', () => {
  const now = new Date(Date.UTC(2026, 11, 20, 12, 0, 0));
  it('writes all-day events with an exclusive end date and CRLF', () => {
    const ics = buildIcs([{ uid: 'a', start: '2027-01-05', title: 'Due: EP master, artwork; final' }], { now });
    expect(ics).toContain('DTSTART;VALUE=DATE:20270105\r\nDTEND;VALUE=DATE:20270106');
    expect(ics).toContain('SUMMARY:Due: EP master\\, artwork\\; final');
    expect(ics).toContain('DTSTAMP:20261220T120000Z');
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });
  it('multi-day stops end the day after the last day, across a year end', () => {
    const ics = buildIcs([{ uid: 's', start: '2026-12-30', end: '2026-12-31', title: 'Fest' }], { now });
    expect(ics).toContain('DTEND;VALUE=DATE:20270101');
  });
  it('folds long lines without breaking characters', () => {
    const long = `SUMMARY:${'é'.repeat(60)}`;
    const folded = fold(long);
    expect(folded.split('\r\n ').join('')).toBe(long);
  });
  it('collects open deadlines and tour stops only', () => {
    const contacts = [{ id: 'c', name: 'Maya', notes: [{ id: 'n1', text: 'master', deadline: '2027-01-05' }, { id: 'n2', deadline: '2027-01-06', done: true }] }];
    const tours = [{ name: 'T', artist: 'Maya', stops: [{ id: 's1', city: 'Austin, TX', date: '2027-03-01' }, { id: 's2', city: 'X' }] }];
    expect(calendarEvents(contacts, tours).map((e) => e.uid)).toEqual(['deadline-n1', 'stop-s1']);
  });
});

describe('snooze', () => {
  it('pushes a future deadline from itself', () => {
    expect(snoozeDate('2027-01-05', '2026-12-20', 'week')).toBe('2027-01-12');
  });
  it('pushes an overdue deadline from today', () => {
    expect(snoozeDate('2026-12-01', '2026-12-20', 'day')).toBe('2026-12-21');
  });
  it('a month from Jan 31 is the end of February', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(snoozeDate('2026-12-31', '2026-12-20', 'month')).toBe('2027-01-31');
  });
});

it('last contacted is the newest call/text/email/meeting', () => {
  const c = { notes: [{ id: 1, kind: 'call', createdAt: '2026-12-01' }, { id: 2, kind: 'note', createdAt: '2026-12-10' }, { id: 3, kind: 'email', createdAt: '2026-12-05' }] };
  expect(lastContacted(c).id).toBe(3);
});
