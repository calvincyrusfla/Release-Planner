import { addDays, addMonths, daysBetween } from './dates.js';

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

// ---- snooze ----

export const SNOOZE = [
  { key: 'day', label: '1 day' },
  { key: 'week', label: '1 week' },
  { key: 'month', label: '1 month' },
];

/** New deadline after snoozing. Overdue deadlines are pushed from today, not from the old date. */
export function snoozeDate(deadline, today, choice) {
  const base = deadline < today ? today : deadline;
  if (choice === 'day') return addDays(base, 1);
  if (choice === 'week') return addDays(base, 7);
  if (choice === 'month') return addMonths(base, 1);
  return base;
}

// ---- contact history ----
export const NOTE_KINDS = [
  { key: 'note', label: 'Note' },
  { key: 'call', label: 'Call' },
  { key: 'text', label: 'Text' },
  { key: 'email', label: 'Email' },
  { key: 'meeting', label: 'Met' },
];

/** The latest call, text, email or meeting logged on a contact, or null. */
export function lastContacted(contact) {
  let best = null;
  for (const n of contact.notes || []) {
    if (!n.kind || n.kind === 'note') continue;
    if (!best || (n.createdAt || '') > (best.createdAt || '')) best = n;
  }
  return best;
}
