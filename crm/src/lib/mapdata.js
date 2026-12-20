// Pure helpers for the Map page: contacts -> map points, filters, bounds and place lookup.
import { TYPE_COLOR, CONTACT_TYPES } from './contacts.js';
import { US_STATES, lookupPlace, normalize } from './geo.js';
import { tagKey, CITY_NICKNAMES } from './search.js';

const TYPE_ORDER = CONTACT_TYPES.map((t) => t.key);

export function primaryType(c) {
  const types = (c.types || []).filter((t) => TYPE_COLOR[t]);
  if (!types.length) return 'other';
  return types.sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b))[0];
}

export function initials(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0]).toUpperCase();
}

const located = (a) => a && Number.isFinite(a.lat) && Number.isFinite(a.lon);

/**
 * One point per located address. A contact with two addresses (say, home in
 * Austin and a studio in Dallas) shows in both places.
 */
export function contactPoints(contacts) {
  const out = [];
  for (const c of contacts) {
    (c.addresses || []).forEach((a, i) => {
      if (!located(a)) return;
      const type = primaryType(c);
      const second = (c.types || []).filter((t) => t !== type && TYPE_COLOR[t]).sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b))[0];
      out.push({
        key: `${c.id}:${i}`,
        id: c.id,
        name: c.name || c.company || 'Unnamed',
        type,
        types: c.types || [],
        color: TYPE_COLOR[type],
        color2: second ? TYPE_COLOR[second] : null,
        initials: initials(c.name || c.company),
        place: a.placeLabel || [a.city, a.region].filter(Boolean).join(', '),
        lat: a.lat,
        lon: a.lon,
      });
    });
  }
  return out;
}

export const hasLocation = (c) => (c.addresses || []).some(located);

/** Contacts with no located address, so the page can say "3 have no location". */
export const unlocated = (contacts) => contacts.filter((c) => !hasLocation(c));

/** Keep contacts that have any of the chosen types and every chosen tag. */
export function filterContacts(contacts, { types = [], tags = [] } = {}) {
  const want = tags.map(tagKey);
  return contacts.filter((c) => {
    if (types.length && !(c.types || []).some((t) => types.includes(t)) && !(types.includes('other') && primaryType(c) === 'other')) return false;
    if (want.length) {
      const have = new Set((c.tags || []).map(tagKey));
      if (!want.every((t) => have.has(t))) return false;
    }
    return true;
  });
}

/** [[west, south], [east, north]] around points, or null. One point gets a small box. */
export function boundsOf(points, padDeg = 0.25) {
  if (!points.length) return null;
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const p of points) {
    w = Math.min(w, p.lon); e = Math.max(e, p.lon);
    s = Math.min(s, p.lat); n = Math.max(n, p.lat);
  }
  if (e - w < padDeg * 2) { w -= padDeg; e += padDeg; }
  if (n - s < padDeg * 2) { s -= padDeg; n += padDeg; }
  return [[w, s], [e, n]];
}

/** Points inside a [[w,s],[e,n]] box; boxes that cross the antimeridian are handled. */
export function pointsIn(points, box) {
  if (!box) return points;
  const [[w, s], [e, n]] = box;
  const inLon = w <= e ? (lon) => lon >= w && lon <= e : (lon) => lon >= w || lon <= e;
  return points.filter((p) => p.lat >= s && p.lat <= n && inLon(p.lon));
}

/** The same contact once, even if two of its addresses are on screen; sorted by name. */
export function uniqueContacts(points) {
  const seen = new Map();
  for (const p of points) if (!seen.has(p.id)) seen.set(p.id, p);
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const STATE_BY_NAME = Object.fromEntries(Object.entries(US_STATES).map(([k, v]) => [normalize(v), k]));
const NICKNAME_TO_CITY = Object.fromEntries(
  Object.entries(CITY_NICKNAMES).flatMap(([city, nicks]) => nicks.map((n) => [normalize(n), city])),
);

/**
 * What "jump to a place" should show:
 *   { kind: 'state', code: 'NV', label: 'Nevada' }
 *   { kind: 'city', label: 'Las Vegas, NV', lat, lon }
 * or null. States win over same-named cities only when typed in full ("Nevada", not "NV").
 */
export function resolvePlace(query, index) {
  const q = normalize(query);
  if (!q) return null;
  if (STATE_BY_NAME[q]) return { kind: 'state', code: STATE_BY_NAME[q], label: US_STATES[STATE_BY_NAME[q]] };
  const city = lookupPlace(NICKNAME_TO_CITY[q] || query, index);
  if (city) return { kind: 'city', ...city };
  const code = q.toUpperCase();
  if (q.length === 2 && US_STATES[code]) return { kind: 'state', code, label: US_STATES[code] };
  return null;
}

/** "14 contacts in view", "1 contact in view", "No contacts in view". */
export function countLabel(n, where = 'in view') {
  if (!n) return `No contacts ${where}`;
  return `${n} contact${n === 1 ? '' : 's'} ${where}`;
}
