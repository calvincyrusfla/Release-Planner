import { describe, it, expect } from 'vitest';
import { isISODate, addDays, daysBetween, relativeDays, todayISO } from './dates.js';

describe('dates', () => {
  it('validates ISO dates', () => {
    expect(isISODate('2027-01-05')).toBe(true);
    expect(isISODate('2027-02-30')).toBe(false);
    expect(isISODate('2028-02-29')).toBe(true);
    expect(isISODate('01/05/2027')).toBe(false);
  });
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('counts days across DST changes', () => {
    expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2);
    expect(daysBetween('2026-12-19', '2027-01-05')).toBe(17);
  });
  it('describes relative days', () => {
    expect(relativeDays('2026-12-19', '2026-12-19')).toBe('today');
    expect(relativeDays('2026-12-20', '2026-12-19')).toBe('tomorrow');
    expect(relativeDays('2026-12-15', '2026-12-19')).toBe('4 days overdue');
  });
  it('uses the local calendar date', () => {
    expect(todayISO(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });
});
