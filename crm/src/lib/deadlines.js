import { daysBetween } from './dates.js';

// Every open (not done) note with a deadline, across all contacts, soonest first.
export function collectDeadlines(contacts, { includeDone = false } = {}) {
  const out = [];
  for (const contact of contacts) {
    for (const note of contact.notes || []) {
      if (!note.deadline) continue;
      if (note.done && !includeDone) continue;
      out.push({ contact, note, date: note.deadline });
    }
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export const BUCKETS = [
  { key: 'overdue', label: 'Overdue' },
  { key: 'week', label: 'Next 7 days' },
  { key: 'month', label: 'Next 30 days' },
  { key: 'later', label: 'Later' },
];

export function bucketFor(date, today) {
  const n = daysBetween(today, date);
  if (n < 0) return 'overdue';
  if (n <= 7) return 'week';
  if (n <= 30) return 'month';
  return 'later';
}

export function groupDeadlines(items, today) {
  const groups = Object.fromEntries(BUCKETS.map((b) => [b.key, []]));
  for (const item of items) groups[bucketFor(item.date, today)].push(item);
  return groups;
}
