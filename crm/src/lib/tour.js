import { contactsNear, DEFAULT_RADIUS_MILES } from './geo.js';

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
