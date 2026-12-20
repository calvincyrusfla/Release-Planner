import { addDays, daysBetween } from './dates.js';
import { contactsNear, haversineMiles, DEFAULT_RADIUS_MILES } from './geo.js';

export function sortStops(stops) {
  return [...stops].sort((a, b) => {
    const da = a.date || '9999-99-99';
    const db = b.date || '9999-99-99';
    return da < db ? -1 : da > db ? 1 : 0;
  });
}

export function tourDateRange(tour) {
  const dates = (tour.stops || []).flatMap((s) => [s.date, s.endDate]).filter(Boolean).sort();
  if (!dates.length) return null;
  return { start: dates[0], end: dates[dates.length - 1] };
}

/**
 * For each located stop, the contacts within the radius, optionally filtered by type.
 * Returns [{ stop, matches: [{ contact, miles, address }] }] in date order.
 */
export function matchTour(tour, contacts, { radiusMiles = DEFAULT_RADIUS_MILES, types = [] } = {}) {
  const pool = types.length ? contacts.filter((c) => (c.types || []).some((t) => types.includes(t))) : contacts;
  return sortStops(tour.stops || []).map((stop) => ({
    stop,
    matches: typeof stop.lat === 'number' ? contactsNear(pool, stop, radiusMiles) : null,
  }));
}

// Upcoming stops across all tours, from today on.
export function upcomingStops(tours, today, limit = 10) {
  const out = [];
  for (const tour of tours) {
    for (const stop of tour.stops || []) {
      const last = stop.endDate || stop.date;
      if (stop.date && last >= today) out.push({ tour, stop });
    }
  }
  return out.sort((a, b) => (a.stop.date < b.stop.date ? -1 : 1)).slice(0, limit);
}

// ---- off days and route suggestions ----

/** Free days between consecutive dated stops: [{ after, before, start, end, days }]. */
export function offDays(stops) {
  const dated = sortStops(stops).filter((s) => s.date);
  const out = [];
  for (let i = 1; i < dated.length; i++) {
    const prev = dated[i - 1];
    const next = dated[i];
    const prevEnd = prev.endDate && prev.endDate > prev.date ? prev.endDate : prev.date;
    const days = daysBetween(prevEnd, next.date) - 1;
    if (days >= 1) out.push({ after: prev, before: next, start: addDays(prevEnd, 1), end: addDays(next.date, -1), days });
  }
  return out;
}

// Distance in miles from point p to the segment a–b (flat projection; fine at tour scale).
export function milesToSegment(p, a, b) {
  const k = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  const ax = a.lon * k, ay = a.lat, bx = b.lon * k, by = b.lat, px = p.lon * k, py = p.lat;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return { miles: haversineMiles(p, { lat: (ay + t * dy), lon: (ax + t * dx) / k }), t };
}

/**
 * Contacts along the drive from one stop to the next, but not already near
 * either end: the places an off day could become an extra show.
 */
export function routeSuggestions(from, to, contacts, { radiusMiles = DEFAULT_RADIUS_MILES, types = [] } = {}) {
  if (typeof from?.lat !== 'number' || typeof to?.lat !== 'number') return [];
  const pool = types.length ? contacts.filter((c) => (c.types || []).some((t) => types.includes(t))) : contacts;
  const out = [];
  for (const c of pool) {
    let best = null;
    for (const a of c.addresses || []) {
      if (typeof a.lat !== 'number') continue;
      if (haversineMiles(a, from) <= radiusMiles || haversineMiles(a, to) <= radiusMiles) continue;
      const { miles, t } = milesToSegment(a, from, to);
      if (miles <= radiusMiles && (!best || miles < best.miles)) best = { contact: c, address: a, miles, t };
    }
    if (best) out.push(best);
  }
  return out.sort((x, y) => x.t - y.t);
}

// ---- outreach pipeline per stop ----
export const OUTREACH = [
  { key: 'todo', label: 'To contact' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'passed', label: 'Passed' },
];
export const outreachOf = (stop, contactId) => stop.outreach?.[contactId] || 'todo';

export function outreachCounts(stop) {
  const counts = { contacted: 0, confirmed: 0, passed: 0 };
  for (const v of Object.values(stop.outreach || {})) if (v in counts) counts[v]++;
  return counts;
}

/** Every date from the first stop to the last is covered by a stop. */
export function isFullyBooked(stops) {
  return stops.filter((s) => s.date).length >= 2 && offDays(stops).length === 0;
}
