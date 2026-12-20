// "What needs you today?": the few things worth doing now, worked out from the data.
import { collectDeadlines } from './deadlines.js';
import { upcomingStops, outreachOf, outreachCounts } from './tour.js';
import { contactsNear } from './geo.js';
import { daysBetween, addDays } from './dates.js';
import { primaryCity } from './contacts.js';

const PITCH_TYPES = ['promoter', 'venue'];

export function todayBrief(contacts, tours, today) {
  const deadlines = collectDeadlines(contacts);
  const focus = deadlines.filter((d) => daysBetween(today, d.date) <= 7);

  const [next] = upcomingStops(tours, today, 1);
  let nextStop = null;
  let pitches = [];
  if (next) {
    const { tour, stop } = next;
    const radius = Number(tour.radius) || 80;
    const near = typeof stop.lat === 'number' ? contactsNear(contacts, stop, radius) : [];
    nextStop = { tour, stop, days: daysBetween(today, stop.date), nearby: near.length, ...outreachCounts(stop) };
    pitches = near
      .filter(({ contact }) => (contact.types || []).some((t) => PITCH_TYPES.includes(t)) && outreachOf(stop, contact.id) === 'todo')
      .slice(0, 3)
      .map((m) => ({ ...m, tour, stop }));
  }

  const weekAgo = addDays(today, -7);
  const weekAhead = addDays(today, 7);
  const cityCount = new Map();
  for (const c of contacts) {
    const city = primaryCity(c);
    if (city) cityCount.set(city, (cityCount.get(city) || 0) + 1);
  }
  const best = [...cityCount].sort((a, b) => b[1] - a[1])[0];
  const digest = {
    newContacts: contacts.filter((c) => (c.createdAt || '').slice(0, 10) > weekAgo).length,
    deadlinesThisWeek: deadlines.filter((d) => d.date >= today && d.date <= weekAhead).length,
    bestCity: best && best[1] > 1 ? { city: best[0], count: best[1] } : null,
  };
  return { focus, nextStop, pitches, digest };
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}
