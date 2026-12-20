// Contact search. Forgiving on purpose:
//  - case, accents, hyphens and spacing don't matter: "hip hop" = "Hip-Hop" = "hiphop"
//  - locations match by city, nickname, state name or code, and country:
//    a Las Vegas, NV contact is found by "las vegas", "vegas", "nevada" or "NV"
import { US_STATES } from './geo.js';

const COUNTRY_NAMES = {
  US: 'united states usa america', CA: 'canada', MX: 'mexico', GB: 'united kingdom uk england britain',
  DE: 'germany', FR: 'france', ES: 'spain', IT: 'italy', NL: 'netherlands holland', BE: 'belgium',
  AU: 'australia', IE: 'ireland', PT: 'portugal', PL: 'poland', JP: 'japan', BR: 'brazil', SE: 'sweden',
  NO: 'norway', DK: 'denmark', CH: 'switzerland', AT: 'austria', CZ: 'czech republic czechia',
  NZ: 'new zealand', ZA: 'south africa', CO: 'colombia', AR: 'argentina', CL: 'chile',
};

const CA_PROVINCES = {
  AB: 'alberta', BC: 'british columbia', MB: 'manitoba', NB: 'new brunswick', NL: 'newfoundland',
  NS: 'nova scotia', ON: 'ontario', PE: 'prince edward island', QC: 'quebec', SK: 'saskatchewan',
};

// Nicknames people actually type, keyed by normalised city name.
export const CITY_NICKNAMES = {
  'las vegas': ['vegas', 'lv', 'sin city'],
  'new york': ['nyc', 'new york city', 'big apple', 'brooklyn', 'manhattan', 'queens', 'bronx'],
  'los angeles': ['la', 'l a', 'socal'],
  'san francisco': ['sf', 'frisco', 'bay area'],
  oakland: ['bay area'],
  'san jose': ['bay area'],
  philadelphia: ['philly'],
  'new orleans': ['nola'],
  atlanta: ['atl'],
  chicago: ['chi', 'chi town', 'chitown'],
  washington: ['dc', 'washington dc', 'dmv'],
  detroit: ['the d'],
  houston: ['h town', 'htown'],
  'san antonio': ['satx'],
  austin: ['atx'],
  dallas: ['dfw', 'big d'],
  'fort worth': ['dfw'],
  miami: ['mia', 'the 305'],
  boston: ['beantown'],
  denver: ['mile high'],
  phoenix: ['phx'],
  'salt lake city': ['slc'],
  minneapolis: ['twin cities', 'mpls'],
  'st paul': ['twin cities'],
  nashville: ['music city'],
  memphis: ['bluff city'],
  portland: ['pdx'],
  seattle: ['sea'],
  'san diego': ['sd'],
  'kansas city': ['kc'],
  'st louis': ['stl'],
  baltimore: ['bmore'],
  cleveland: ['the land'],
  toronto: ['the 6ix', 'the six'],
  london: ['ldn'],
  'mexico city': ['cdmx', 'ciudad de mexico'],
};

export function norm(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\bsaint\b/g, 'st')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export const compact = (s) => norm(s).replace(/ /g, '');

// Canonical form of a tag, so "Hip-Hop", "hip hop" and "hiphop" are one tag.
export const tagKey = compact;

export function locationTerms(a) {
  const out = [a.street, a.city, a.region, a.postal, a.country, a.placeLabel, a.label];
  const region = String(a.region || '').trim();
  const regionUpper = region.toUpperCase();
  const regionNorm = norm(region);
  if (US_STATES[regionUpper]) out.push(US_STATES[regionUpper]);
  if (CA_PROVINCES[regionUpper]) out.push(CA_PROVINCES[regionUpper]);
  for (const [code, name] of Object.entries(US_STATES)) if (norm(name) === regionNorm) out.push(code);
  // placeLabel looks like "Las Vegas, NV" or "Toronto, ON, CA"
  const labelParts = String(a.placeLabel || '').split(',').map((p) => p.trim());
  for (const p of labelParts.slice(1)) {
    if (US_STATES[p]) out.push(US_STATES[p]);
    if (CA_PROVINCES[p]) out.push(CA_PROVINCES[p]);
    if (COUNTRY_NAMES[p]) out.push(COUNTRY_NAMES[p]);
  }
  const country = String(a.country || '').trim().toUpperCase();
  if (COUNTRY_NAMES[country]) out.push(COUNTRY_NAMES[country]);
  for (const city of [a.city, labelParts[0]]) {
    const nick = CITY_NICKNAMES[norm(city)];
    if (nick) out.push(...nick);
  }
  return out;
}

export function contactSearchText(c) {
  return [
    c.name, c.company, c.title,
    ...(c.types || []),
    ...(c.tags || []),
    ...(c.emails || []).map((e) => e.value),
    ...(c.phones || []).map((p) => p.value),
    ...(c.socials || []).map((s) => s.value),
    ...(c.links || []).flatMap((l) => [l.label, l.url]),
    ...(c.addresses || []).flatMap(locationTerms),
    ...(c.notes || []).map((n) => n.text),
  ]
    .filter(Boolean)
    .join(' | ');
}

/**
 * True when every word of the query appears in the contact, or the whole query
 * appears once spaces and punctuation are ignored ("hiphop" finds "hip-hop").
 * Phone digits match too: "5125550100" finds "(512) 555-0100".
 */
export function matchesQuery(c, query, text = contactSearchText(c)) {
  const q = norm(query);
  if (!q) return true;
  const hay = ` ${norm(text)} `;
  const hayCompact = hay.replace(/ /g, '');
  if (hayCompact.includes(q.replace(/ /g, ''))) return true;
  return q.split(' ').every((w) => hay.includes(w) || hayCompact.includes(w));
}

// Rank: name/company/tag hits first, then everything else.
export function searchContacts(contacts, query) {
  const q = norm(query);
  if (!q) return contacts;
  const scored = [];
  for (const c of contacts) {
    if (!matchesQuery(c, q)) continue;
    const head = compact([c.name, c.company, ...(c.tags || [])].join(' '));
    const qc = q.replace(/ /g, '');
    const score = compact(c.name).startsWith(qc) ? 0 : head.includes(qc) ? 1 : 2;
    scored.push({ c, score });
  }
  return scored.sort((a, b) => a.score - b.score).map((x) => x.c);
}

// Every tag used across contacts, one spelling per tag, most used first.
export function allTags(contacts) {
  const counts = new Map();
  for (const c of contacts) {
    for (const t of c.tags || []) {
      const k = tagKey(t);
      if (!k) continue;
      const e = counts.get(k) || { tag: t, count: 0 };
      e.count += 1;
      counts.set(k, e);
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function addTag(tags, tag) {
  const t = String(tag || '').trim().replace(/^#/, '').replace(/\s+/g, ' ');
  if (!t || (tags || []).some((x) => tagKey(x) === tagKey(t))) return tags || [];
  return [...(tags || []), t];
}

// Why a contact matched, e.g. ["Location: Nevada"], so results never look random.
const REASON_FIELDS = [
  ['Company', (c) => [c.company]],
  ['Role', (c) => [c.title]],
  ['Tag', (c) => (c.tags || []).map((t) => `#${t}`)],
  ['Type', (c) => c.types || []],
  ['Location', (c) => (c.addresses || []).flatMap(locationTerms)],
  ['Email', (c) => (c.emails || []).map((e) => e.value)],
  ['Phone', (c) => (c.phones || []).map((p) => p.value)],
  ['Social', (c) => (c.socials || []).map((s) => s.value)],
  ['Link', (c) => (c.links || []).flatMap((l) => [l.label, l.url])],
  ['Note', (c) => (c.notes || []).map((n) => n.text)],
];

export function matchReasons(c, query, max = 2) {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(' ');
  const qc = q.replace(/ /g, '');
  const hits = (v) => {
    const n = norm(v);
    const nc = n.replace(/ /g, '');
    return nc.includes(qc) || words.some((w) => w.length > 1 && (` ${n} `.includes(w) || nc.includes(w)));
  };
  if (hits(c.name) && compact(c.name).includes(qc)) return [];
  const out = [];
  for (const [label, get] of REASON_FIELDS) {
    const v = get(c).filter(Boolean).find(hits);
    if (v) {
      const text = String(v);
      out.push(`${label}: ${text.length > 48 ? `${text.slice(0, 45)}…` : text}`);
      if (out.length >= max) break;
    }
  }
  return out;
}
