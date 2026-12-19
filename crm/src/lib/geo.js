// Distance and place lookup. Places come from public/cities.json (GeoNames),
// rows of [name, adminCode, countryCode, lat, lon, population].

export const EARTH_RADIUS_MILES = 3958.8;
export const DEFAULT_RADIUS_MILES = 80;

export function haversineMiles(a, b) {
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const US_STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky',
  LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire',
  NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota',
  OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', PR: 'Puerto Rico',
};

const CA_PROVINCES = {
  '01': 'AB', '02': 'BC', '03': 'MB', '04': 'NB', '05': 'NL', '07': 'NS', '08': 'ON', '09': 'PE',
  '10': 'QC', '11': 'SK', '12': 'YT', '13': 'NT', '14': 'NU',
};

const COUNTRY_ALIASES = {
  usa: 'US', us: 'US', 'united states': 'US', 'united states of america': 'US', america: 'US',
  canada: 'CA', uk: 'GB', 'united kingdom': 'GB', england: 'GB', scotland: 'GB', wales: 'GB',
  britain: 'GB', 'great britain': 'GB', germany: 'DE', deutschland: 'DE', france: 'FR', spain: 'ES',
  italy: 'IT', netherlands: 'NL', holland: 'NL', belgium: 'BE', mexico: 'MX', australia: 'AU',
  ireland: 'IE', portugal: 'PT', poland: 'PL', japan: 'JP', brazil: 'BR', sweden: 'SE', norway: 'NO',
  denmark: 'DK', switzerland: 'CH', austria: 'AT', 'czech republic': 'CZ', czechia: 'CZ',
  'new zealand': 'NZ', 'south africa': 'ZA', colombia: 'CO', argentina: 'AR', chile: 'CL',
};

const STATE_BY_NAME = Object.fromEntries(Object.entries(US_STATES).map(([k, v]) => [v.toLowerCase(), k]));

export function normalize(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\bsaint\b/g, 'st')
    .replace(/\bsainte\b/g, 'ste')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Some big places are boroughs/neighbourhoods in GeoNames and missing from the list.
const ALIASES = {
  brooklyn: 'new york', manhattan: 'new york', queens: 'new york', bronx: 'new york',
  'the bronx': 'new york', 'staten island': 'new york', nyc: 'new york', 'new york city': 'new york',
  la: 'los angeles', sf: 'san francisco', philly: 'philadelphia', vegas: 'las vegas',
  'washington dc': 'washington', 'washington d c': 'washington', dc: 'washington',
};

export function regionCode(row) {
  const [, admin, country] = row;
  if (country === 'US') return admin;
  if (country === 'CA') return CA_PROVINCES[admin] || '';
  return '';
}

export function placeLabel(row) {
  const region = regionCode(row);
  const [name, , country] = row;
  if (country === 'US') return `${name}, ${region}`;
  return region ? `${name}, ${region}, ${country}` : `${name}, ${country}`;
}

// Build a name -> rows index once.
export function buildIndex(rows) {
  const byName = new Map();
  for (const row of rows) {
    const key = normalize(row[0]);
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(row);
  }
  for (const list of byName.values()) list.sort((a, b) => b[5] - a[5]);
  return { rows, byName };
}

function qualifierMatches(row, q) {
  if (!q) return true;
  const n = normalize(q);
  const [, , country] = row;
  const region = regionCode(row).toLowerCase();
  if (region && n === region.toLowerCase()) return true;
  if (country === 'US' && STATE_BY_NAME[n] === row[1]) return true;
  if (n === country.toLowerCase()) return true;
  if (COUNTRY_ALIASES[n] === country) return true;
  return false;
}

/**
 * Find a place from free text: "Austin, TX", "Berlin, Germany", "Denver",
 * "Brooklyn, NY", "Portland, Oregon, USA". Returns { label, lat, lon } or null.
 * With no qualifier, the most populous match wins.
 */
export function lookupPlace(query, index) {
  if (!query || !index) return null;
  const parts = String(query)
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    // drop ZIP / postal codes
    .map((p) => p.replace(/\b\d{5}(-\d{4})?\b/g, '').trim())
    .filter(Boolean);
  if (!parts.length) return null;

  let cityPart = parts[0];
  let qualifiers = parts.slice(1);
  // "Austin TX" with no comma
  if (!qualifiers.length) {
    const m = /^(.*\S)\s+([A-Za-z]{2})$/.exec(cityPart);
    if (m && US_STATES[m[2].toUpperCase()]) {
      cityPart = m[1];
      qualifiers = [m[2]];
    }
  }
  let key = normalize(cityPart);
  if (!index.byName.has(key) && ALIASES[key]) key = ALIASES[key];
  const candidates = index.byName.get(key);
  if (!candidates) return null;
  const match =
    candidates.find((row) => qualifiers.every((q) => qualifierMatches(row, q))) ||
    candidates.find((row) => qualifiers.some((q) => qualifierMatches(row, q))) ||
    (qualifiers.length ? null : candidates[0]);
  if (!match) return null;
  return { label: placeLabel(match), lat: match[3], lon: match[4] };
}

// Autocomplete suggestions for a partial city name.
export function suggestPlaces(prefix, index, limit = 8) {
  const n = normalize(prefix.split(',')[0]);
  if (n.length < 2 || !index) return [];
  const out = [];
  for (const row of index.rows) {
    if (normalize(row[0]).startsWith(n)) out.push(row);
  }
  out.sort((a, b) => b[5] - a[5]);
  return out.slice(0, limit).map((row) => ({ label: placeLabel(row), lat: row[3], lon: row[4] }));
}

export function addressQuery(addr) {
  return [addr.city, addr.region, addr.country].filter(Boolean).join(', ');
}

let gazetteerPromise = null;
export function loadGazetteer() {
  if (!gazetteerPromise) {
    gazetteerPromise = fetch(`${import.meta.env?.BASE_URL || '/'}cities.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`cities.json ${r.status}`);
        return r.json();
      })
      .then(buildIndex)
      .catch((e) => {
        gazetteerPromise = null;
        throw e;
      });
  }
  return gazetteerPromise;
}

/**
 * Every located address of every contact within radius of point, nearest first.
 * A contact with several addresses appears once, at its nearest address.
 */
export function contactsNear(contacts, point, radiusMiles = DEFAULT_RADIUS_MILES) {
  const out = [];
  for (const c of contacts) {
    let best = null;
    for (const a of c.addresses || []) {
      if (typeof a.lat !== 'number' || typeof a.lon !== 'number') continue;
      const miles = haversineMiles(point, a);
      if (miles <= radiusMiles && (!best || miles < best.miles)) best = { miles, address: a };
    }
    if (best) out.push({ contact: c, miles: best.miles, address: best.address });
  }
  return out.sort((a, b) => a.miles - b.miles);
}
