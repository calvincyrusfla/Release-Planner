// Spreadsheet import: turn rows from an Excel/CSV sheet into contact profiles.
// Pure functions; the file reading lives in importFile.js.
import { CONTACT_TYPES, uid, emptyContact } from './contacts.js';
import { norm, compact, addTag } from './search.js';
import { lookupPlace, addressQuery, US_STATES } from './geo.js';
import { isISODate } from './dates.js';
import { socialPlatformForUrl } from './cardParser.js';

// ---------- target fields ----------
export const FIELDS = [
  { key: 'ignore', label: '— Don’t import —' },
  { key: 'name', label: 'Full name' },
  { key: 'firstName', label: 'First name' },
  { key: 'lastName', label: 'Last name' },
  { key: 'company', label: 'Company / venue' },
  { key: 'title', label: 'Role / title' },
  { key: 'types', label: 'Type (promoter, venue…)' },
  { key: 'tags', label: 'Tags / genres' },
  { key: 'phone', label: 'Phone' },
  { key: 'phone:Mobile', label: 'Phone (mobile)' },
  { key: 'phone:Office', label: 'Phone (office)' },
  { key: 'phone:WhatsApp', label: 'Phone (WhatsApp)' },
  { key: 'email', label: 'Email' },
  { key: 'website', label: 'Website / links' },
  { key: 'social:instagram', label: 'Instagram' },
  { key: 'social:tiktok', label: 'TikTok' },
  { key: 'social:x', label: 'X / Twitter' },
  { key: 'social:soundcloud', label: 'SoundCloud' },
  { key: 'social:facebook', label: 'Facebook' },
  { key: 'social:youtube', label: 'YouTube' },
  { key: 'social:spotify', label: 'Spotify' },
  { key: 'social:bandcamp', label: 'Bandcamp' },
  { key: 'social:other', label: 'Other social' },
  { key: 'socials', label: 'Socials (mixed list)' },
  { key: 'address', label: 'Full address / location' },
  { key: 'street', label: 'Street' },
  { key: 'city', label: 'City' },
  { key: 'region', label: 'State / region' },
  { key: 'postal', label: 'ZIP / postcode' },
  { key: 'country', label: 'Country' },
  { key: 'notes', label: 'Notes' },
  { key: 'deadline', label: 'Deadline date' },
  { key: 'deadlineNote', label: 'Deadline description' },
  { key: 'openDeadlines', label: 'Deadlines list (date: text)' },
];
export const FIELD_LABEL = Object.fromEntries(FIELDS.map((f) => [f.key, f.label]));

// Header spellings people use, normalised with norm(). First match wins.
const HEADER_SYNONYMS = [
  ['firstName', ['first name', 'first', 'firstname', 'given name', 'fname']],
  ['lastName', ['last name', 'last', 'lastname', 'surname', 'family name', 'lname']],
  ['name', ['name', 'full name', 'contact', 'contact name', 'artist', 'artist name', 'person', 'dj name', 'stage name', 'promoter name', 'host']],
  ['company', ['company', 'organization', 'organisation', 'org', 'business', 'venue', 'venue name', 'label', 'collective', 'brand', 'agency', 'promotion company', 'crew']],
  ['title', ['title', 'role', 'position', 'job title', 'job']],
  ['types', ['type', 'types', 'category', 'categories', 'contact type', 'kind', 'group']],
  ['tags', ['tags', 'tag', 'genre', 'genres', 'style', 'styles', 'scene', 'keywords', 'labels']],
  ['phone:Mobile', ['mobile', 'cell', 'cell phone', 'mobile phone', 'mobile number', 'cell number']],
  ['phone:Office', ['office', 'office phone', 'work phone', 'business phone', 'landline']],
  ['phone:WhatsApp', ['whatsapp', 'whats app']],
  ['phone', ['phone', 'phones', 'phone number', 'phone numbers', 'telephone', 'tel', 'number', 'contact number']],
  ['email', ['email', 'emails', 'e mail', 'email address', 'mail', 'booking email']],
  ['website', ['website', 'web', 'site', 'url', 'link', 'links', 'homepage', 'epk', 'linktree']],
  ['social:instagram', ['instagram', 'ig', 'insta', 'instagram handle']],
  ['social:tiktok', ['tiktok', 'tik tok']],
  ['social:x', ['twitter', 'x', 'x twitter', 'twitter x']],
  ['social:soundcloud', ['soundcloud', 'sound cloud']],
  ['social:facebook', ['facebook', 'fb']],
  ['social:youtube', ['youtube', 'yt']],
  ['social:spotify', ['spotify']],
  ['social:bandcamp', ['bandcamp']],
  ['socials', ['socials', 'social', 'social media', 'handles']],
  ['address', ['address', 'addresses', 'full address', 'location', 'locations', 'mailing address', 'based in', 'city state', 'market']],
  ['street', ['street', 'street address', 'address 1', 'address line 1', 'address1']],
  ['city', ['city', 'town', 'city town']],
  ['region', ['state', 'region', 'province', 'state province', 'st']],
  ['postal', ['zip', 'zip code', 'zipcode', 'postal code', 'postcode', 'post code']],
  ['country', ['country', 'nation']],
  ['notes', ['notes', 'note', 'comments', 'comment', 'details', 'description', 'info', 'remarks', 'history']],
  ['deadline', ['deadline', 'due', 'due date', 'deadline date', 'release date', 'follow up', 'follow up date', 'next step date']],
  ['deadlineNote', ['deadline note', 'deadline description', 'next step', 'task', 'to do', 'todo', 'action', 'follow up note']],
  ['openDeadlines', ['open deadlines', 'deadlines']],
];
const SYN_INDEX = new Map();
for (const [key, list] of HEADER_SYNONYMS) for (const s of list) if (!SYN_INDEX.has(s)) SYN_INDEX.set(s, key);

// Fields that may only be filled by one column (the rest can repeat).
const SINGLE = new Set(['name', 'firstName', 'lastName', 'company', 'title', 'street', 'city', 'region', 'postal', 'country', 'deadline', 'deadlineNote']);

export function guessField(header) {
  const h = norm(header);
  if (!h) return 'ignore';
  if (SYN_INDEX.has(h)) return SYN_INDEX.get(h);
  // looser: "Instagram URL", "Booking Email", "Phone #2", "Venue City".
  // Every word/pair of words can suggest a field; the most specific one wins.
  const words = h.split(' ');
  const grams = [...words, ...words.slice(1).map((w, i) => `${words[i]} ${w}`)];
  let best = null;
  for (const g of grams) {
    const f = SYN_INDEX.get(g);
    if (f && g.length > 1 && (best === null || LOOSE_PRIORITY.indexOf(f.split(':')[0]) < LOOSE_PRIORITY.indexOf(best.split(':')[0]))) best = f;
  }
  return best || 'ignore';
}

const LOOSE_PRIORITY = [
  'social', 'email', 'phone', 'postal', 'region', 'city', 'street', 'country', 'deadlineNote', 'deadline',
  'openDeadlines', 'tags', 'types', 'title', 'firstName', 'lastName', 'socials', 'website', 'address', 'name', 'company', 'notes',
];

/** One field per column; a single-value field claimed twice keeps the first. */
export function guessMapping(headers) {
  const used = new Set();
  return headers.map((h) => {
    const f = guessField(h);
    if (SINGLE.has(f)) {
      if (used.has(f)) return 'ignore';
      used.add(f);
    }
    return f;
  });
}

/** The header row is the first row with at least two non-empty text cells. */
export function findHeaderRow(rows) {
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const cells = (rows[i] || []).filter((c) => typeof c === 'string' && c.trim());
    if (cells.length >= 2) return i;
  }
  return 0;
}

/** Index of the sheet that looks most like a contact list. */
export function bestSheet(sheets) {
  let best = 0;
  let bestScore = -1;
  sheets.forEach((sh, i) => {
    const h = findHeaderRow(sh.rows);
    const recognised = guessMapping((sh.rows[h] || []).map((c) => (typeof c === 'string' ? c : ''))).filter((f) => f !== 'ignore').length;
    const score = recognised * 1000 + Math.min(sh.rows.length, 999);
    if (score > bestScore) {
      best = i;
      bestScore = score;
    }
  });
  return best;
}

// ---------- value parsing ----------
const TYPE_SYNONYMS = {
  artist: 'artist', artists: 'artist', musician: 'artist', band: 'artist', dj: 'artist', producer: 'artist', mc: 'artist', rapper: 'artist', act: 'artist',
  promoter: 'promoter', promoters: 'promoter', promo: 'promoter', promotion: 'promoter', promotions: 'promoter', 'talent buyer': 'promoter', buyer: 'promoter', 'event organizer': 'promoter', organizer: 'promoter', organiser: 'promoter',
  venue: 'venue', venues: 'venue', club: 'venue', bar: 'venue', 'nightclub': 'venue', 'event space': 'venue', warehouse: 'venue',
  homestay: 'homestay', 'home stay': 'homestay', 'home stays': 'homestay', housing: 'homestay', host: 'homestay', 'couch': 'homestay', 'place to stay': 'homestay', lodging: 'homestay', accommodation: 'homestay',
  agent: 'agent', 'booking agent': 'agent', booker: 'agent', booking: 'agent', agency: 'agent', manager: 'agent', management: 'agent',
  press: 'press', media: 'press', journalist: 'press', blog: 'press', blogger: 'press', writer: 'press', radio: 'press', podcast: 'press', 'press media': 'press',
  curator: 'curator', 'playlist curator': 'curator', 'curator dj': 'curator', playlist: 'curator',
  photo: 'photo', photographer: 'photo', videographer: 'photo', video: 'photo', 'photo video': 'photo', visuals: 'photo', vj: 'photo',
  vendor: 'vendor', vendors: 'vendor', services: 'vendor', merch: 'vendor', 'vendor services': 'vendor', sound: 'vendor', 'sound engineer': 'vendor', engineer: 'vendor', designer: 'vendor', print: 'vendor',
  other: 'other',
};
for (const t of CONTACT_TYPES) TYPE_SYNONYMS[norm(t.label)] = t.key;

export function splitList(v) {
  return String(v ?? '')
    .split(/[;\n|]+|,(?![^(]*\))/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** "Promoter, DJ, Techno" -> { types: ['promoter','artist'], leftovers: ['Techno'] } */
export function parseTypes(v) {
  const types = [];
  const leftovers = [];
  for (const raw of splitList(String(v ?? '').replace(/\//g, ','))) {
    const t = TYPE_SYNONYMS[norm(raw)] || TYPE_SYNONYMS[norm(raw).replace(/s$/, '')];
    if (t) {
      if (!types.includes(t)) types.push(t);
    } else leftovers.push(raw);
  }
  return { types, leftovers };
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function ymd(y, m, d) {
  y = Number(y);
  if (y < 100) y += 2000;
  const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return isISODate(s) ? s : null;
}

/**
 * Date cell -> 'YYYY-MM-DD' or null. Accepts Date objects (Excel date cells,
 * which arrive as UTC midnight), Excel serial numbers, ISO, US M/D/YYYY and
 * "Jan 5 2027" / "January 5, 2027" / "5 Jan 2027".
 */
export function parseDateCell(v) {
  if (v == null || v === '') return null;
  if (v instanceof Date) {
    if (Number.isNaN(v.getTime())) return null;
    return ymd(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate());
  }
  if (typeof v === 'number') {
    if (v > 20000 && v < 80000) {
      const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000);
      return ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    }
    return null;
  }
  const s = String(v).trim();
  let m;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) return ymd(m[1], m[2], m[3]);
  if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(s))) return ymd(m[3], m[1], m[2]);
  if ((m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/.exec(s))) {
    const mon = MONTHS[m[1].slice(0, 3).toLowerCase()];
    return mon ? ymd(m[3], mon, m[2]) : null;
  }
  if ((m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/.exec(s))) {
    const mon = MONTHS[m[2].slice(0, 3).toLowerCase()];
    return mon ? ymd(m[3], mon, m[1]) : null;
  }
  if (/^\d{5}$/.test(s)) return parseDateCell(Number(s));
  return null;
}

export function cellText(v) {
  if (v == null) return '';
  if (v instanceof Date) return parseDateCell(v) || '';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(v);
  if (typeof v === 'boolean') return v ? 'yes' : '';
  return String(v).trim();
}

const PHONE_LABEL = /^(mobile|cell|office|work|home|whatsapp|fax|phone|other)\s*[:-]\s*/i;
export function parsePhones(v, defaultLabel = 'Phone') {
  return splitList(cellText(v).replace(/\s+\/\s+/g, ';'))
    .map((p) => {
      const m = PHONE_LABEL.exec(p);
      const label = m ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() : defaultLabel;
      const value = (m ? p.slice(m[0].length) : p).trim();
      return { label: label === 'Cell' ? 'Mobile' : label === 'Work' ? 'Office' : label, value };
    })
    .filter((p) => p.value.replace(/\D/g, '').length >= 7);
}

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
export function parseEmails(v) {
  return [...new Set((cellText(v).match(EMAIL) || []).map((e) => e.toLowerCase()))].map((value) => ({ label: 'Email', value }));
}

const SOCIAL_NAMES = { instagram: 'instagram', ig: 'instagram', tiktok: 'tiktok', twitter: 'x', x: 'x', soundcloud: 'soundcloud', facebook: 'facebook', fb: 'facebook', youtube: 'youtube', spotify: 'spotify', bandcamp: 'bandcamp', twitch: 'twitch', linkedin: 'linkedin' };
export function parseSocials(v, platform) {
  const out = [];
  for (let item of splitList(cellText(v))) {
    let p = platform;
    const m = /^([A-Za-z ]+)\s*:\s*(.+)$/.exec(item);
    if (m && !/^https?$/i.test(m[1].trim()) && SOCIAL_NAMES[norm(m[1])]) {
      p = SOCIAL_NAMES[norm(m[1])];
      item = m[2].trim();
    }
    if (!p || p === 'other') p = socialPlatformForUrl(/^https?:/i.test(item) ? item : `https://${item}`) || p || 'other';
    if (item) out.push({ platform: p, value: item });
  }
  return out;
}

export function parseLinks(v) {
  return splitList(cellText(v))
    .map((u) => {
      const m = /^([^:]{1,30}):\s*(\S+\.\S+)$/.exec(u);
      return m && !/^https?$/i.test(m[1]) ? { label: m[1].trim(), url: m[2] } : { label: 'Website', url: u };
    })
    .filter((l) => /\.[a-z]{2,}/i.test(l.url));
}

const US_ZIP = /\b(\d{5})(?:-\d{4})?\b/;
/** "123 Main St, Las Vegas, NV 89101" / "Las Vegas, Nevada" / "Berlin, Germany" -> address object */
export function parseAddress(text) {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
  const a = { label: '', street: '', city: '', region: '', postal: '', country: '' };
  if (!parts.length) return a;
  const zip = US_ZIP.exec(text);
  if (zip) a.postal = zip[1];
  const clean = parts.map((p) => p.replace(US_ZIP, '').trim()).filter(Boolean);
  // trailing country?
  const last = clean[clean.length - 1];
  if (clean.length > 1 && /^(usa|us|united states|united states of america|canada|uk|united kingdom|mexico|germany|france|spain|netherlands|australia)$/i.test(last)) {
    a.country = last;
    clean.pop();
  }
  if (/^\d/.test(clean[0]) && clean.length > 1) a.street = clean.shift();
  if (clean.length >= 2) {
    a.city = clean[clean.length - 2];
    a.region = clean[clean.length - 1];
    if (clean.length > 2 && !a.street) a.street = clean.slice(0, -2).join(', ');
  } else if (clean.length === 1) {
    const m = /^(.*\S)\s+([A-Za-z]{2})$/.exec(clean[0]);
    if (m && US_STATES[m[2].toUpperCase()]) {
      a.city = m[1];
      a.region = m[2].toUpperCase();
    } else a.city = clean[0];
  }
  return a;
}

// ---------- rows -> contacts ----------
/**
 * Build one contact draft from a sheet row.
 * opts: { defaultTypes: [], extraTags: [], index (gazetteer), today }
 * Returns { contact, warnings: [], empty: boolean }
 */
export function rowToContact(row, mapping, headers, opts = {}) {
  const c = emptyContact();
  const warnings = [];
  const notes = [];
  let first = '';
  let last = '';
  let deadline = null;
  let deadlineNote = '';
  const addr = { label: '', street: '', city: '', region: '', postal: '', country: '' };
  const addresses = [];
  let tags = [];
  const types = new Set(opts.defaultTypes || []);

  mapping.forEach((field, i) => {
    const raw = row[i];
    const text = cellText(raw);
    if (field === 'ignore' || (!text && !(raw instanceof Date))) return;
    const [kind, sub] = field.split(':');
    switch (kind) {
      case 'name': c.name = text; break;
      case 'firstName': first = text; break;
      case 'lastName': last = text; break;
      case 'company': c.company = text; break;
      case 'title': c.title = text; break;
      case 'types': {
        const { types: ts, leftovers } = parseTypes(text);
        ts.forEach((t) => types.add(t));
        leftovers.forEach((t) => { tags = addTag(tags, t); });
        break;
      }
      case 'tags':
        for (const t of splitList(text.replace(/#/g, ' ').replace(/\s{2,}/g, ','))) tags = addTag(tags, t);
        break;
      case 'phone': c.phones.push(...parsePhones(raw, sub || 'Phone')); break;
      case 'email': {
        const found = parseEmails(raw);
        if (!found.length) warnings.push(`“${text}” doesn't look like an email (${headers[i]})`);
        c.emails.push(...found);
        break;
      }
      case 'website': c.links.push(...parseLinks(raw)); break;
      case 'social': c.socials.push(...parseSocials(raw, sub)); break;
      case 'socials': c.socials.push(...parseSocials(raw, null)); break;
      case 'address':
        for (const part of text.split(/\s*[|\n]\s*/).filter(Boolean)) addresses.push(parseAddress(part));
        break;
      case 'street': case 'city': case 'region': case 'postal': case 'country':
        addr[kind] = text;
        break;
      case 'notes': notes.push(text); break;
      case 'deadline': {
        deadline = parseDateCell(raw);
        if (!deadline) warnings.push(`“${text}” isn't a date we understand (${headers[i]})`);
        break;
      }
      case 'deadlineNote': deadlineNote = text; break;
      case 'openDeadlines':
        for (const item of text.split(/\s*\|\s*/)) {
          const m = /^(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\s*[:-]\s*(.*)$/.exec(item);
          const d = m && parseDateCell(m[1]);
          if (d) c.notes.push(newNote(m[2], d));
          else if (item) notes.push(item);
        }
        break;
      default:
    }
  });

  if (!c.name && (first || last)) c.name = [first, last].filter(Boolean).join(' ');
  if (Object.values(addr).some(Boolean)) addresses.unshift(addr);
  c.addresses = addresses.map((a) => locate(a, opts.index, warnings));
  if (opts.extraTags) for (const t of opts.extraTags) tags = addTag(tags, t);
  c.tags = tags;
  c.types = [...types];
  c.phones = dedupe(c.phones, (p) => p.value.replace(/\D/g, ''));
  c.emails = dedupe(c.emails, (e) => e.value);
  c.socials = dedupe(c.socials, (s) => s.platform + compact(s.value));
  c.links = dedupe(c.links, (l) => l.url.toLowerCase());
  if (notes.length) c.notes.push(newNote(notes.join('\n\n'), null));
  if (deadline) c.notes.unshift(newNote(deadlineNote || 'Deadline (imported)', deadline));
  else if (deadlineNote) c.notes.push(newNote(deadlineNote, null));

  const empty = !c.name && !c.company && !c.emails.length && !c.phones.length;
  if (empty && mapping.some((f, i) => f !== 'ignore' && cellText(row[i]))) warnings.push('No name, company, email or phone, so this row is skipped');
  return { contact: c, warnings, empty };
}

function newNote(text, deadline) {
  return { id: uid('n_'), text: String(text || '').trim(), deadline, done: false, createdAt: new Date().toISOString() };
}

function dedupe(list, key) {
  const seen = new Set();
  return list.filter((x) => {
    const k = key(x);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function locate(a, index, warnings) {
  if (!index || !(a.city || a.region)) return a;
  const place = lookupPlace(addressQuery(a), index) || (a.city ? lookupPlace(a.city, index) : null);
  if (place) return { ...a, lat: place.lat, lon: place.lon, placeLabel: place.label };
  warnings.push(`Couldn't place “${[a.city, a.region].filter(Boolean).join(', ')}” on the map, so Tour Builder won't find this contact`);
  return a;
}

// ---------- duplicates ----------
export function identityKeys(c) {
  const keys = [];
  for (const e of c.emails || []) keys.push(`e:${e.value.toLowerCase()}`);
  for (const p of c.phones || []) {
    const d = p.value.replace(/\D/g, '').slice(-10);
    if (d.length >= 7) keys.push(`p:${d}`);
  }
  const n = compact(c.name);
  if (n) keys.push(`n:${n}|${compact(c.company)}`);
  return keys;
}

export function buildIdentityIndex(contacts) {
  const idx = new Map();
  for (const c of contacts) for (const k of identityKeys(c)) if (!idx.has(k)) idx.set(k, c);
  return idx;
}

export function findExisting(draft, identityIndex) {
  for (const k of identityKeys(draft)) if (identityIndex.has(k)) return identityIndex.get(k);
  return null;
}

/** Fill gaps in an existing contact from an imported row; never overwrite or delete. */
export function mergeImported(existing, draft) {
  const out = { ...existing };
  for (const f of ['name', 'company', 'title']) if (!out[f] && draft[f]) out[f] = draft[f];
  out.types = [...new Set([...(existing.types || []), ...draft.types])];
  let tags = existing.tags || [];
  for (const t of draft.tags) tags = addTag(tags, t);
  out.tags = tags;
  const add = (list, items, key) => {
    const have = new Set((list || []).map(key));
    return [...(list || []), ...items.filter((x) => !have.has(key(x)))];
  };
  out.phones = add(existing.phones, draft.phones, (p) => p.value.replace(/\D/g, '').slice(-10));
  out.emails = add(existing.emails, draft.emails, (e) => e.value.toLowerCase());
  out.socials = add(existing.socials, draft.socials, (s) => s.platform + compact(s.value));
  out.links = add(existing.links, draft.links, (l) => l.url.toLowerCase());
  out.addresses = add(existing.addresses, draft.addresses, (a) => compact([a.street, a.city, a.region].join(' ')));
  // same note text + deadline already there? skip it, so re-importing a sheet is harmless
  out.notes = add(existing.notes, draft.notes, (n) => `${n.deadline || ''}|${compact(n.text)}`);
  return out;
}

/**
 * Plan an import: which rows create, update or are skipped.
 * mode: 'merge' (update matching contacts), 'skip' (leave matches alone), 'new' (always create)
 * A person who appears on several rows of the sheet becomes one contact.
 */
export function planImport(rows, mapping, headers, existing, opts = {}) {
  const mode = opts.mode || 'merge';
  const known = new Map(); // identity key -> plan entry, or { existing: contact }
  for (const [k, c] of buildIdentityIndex(existing)) known.set(k, { existing: c });
  const updates = new Map(); // existing contact id -> plan entry
  const plan = [];
  const remember = (entry) => {
    for (const k of identityKeys(entry.contact)) known.set(k, entry);
  };

  rows.forEach((row, i) => {
    if (!row || row.every((v) => cellText(v) === '')) return;
    const { contact, warnings, empty } = rowToContact(row, mapping, headers, opts);
    const rowNumber = (opts.firstRowNumber || 2) + i;
    if (empty) {
      plan.push({ rowNumber, action: 'skip', reason: 'empty', contact, warnings });
      return;
    }
    let hit = null;
    if (mode !== 'new') for (const k of identityKeys(contact)) if ((hit = known.get(k))) break;

    if (!hit) {
      const entry = { rowNumber, action: 'create', contact, warnings };
      plan.push(entry);
      if (mode !== 'new') remember(entry);
    } else if (!hit.existing) {
      // same person as an earlier row of this sheet
      hit.contact = mergeImported(hit.contact, contact);
      remember(hit);
      plan.push({ rowNumber, action: 'skip', reason: 'combined', into: hit.rowNumber, contact, warnings });
    } else if (mode === 'skip') {
      plan.push({ rowNumber, action: 'skip', reason: 'duplicate', match: hit.existing, contact, warnings });
    } else {
      const prev = updates.get(hit.existing.id);
      if (prev) {
        prev.contact = mergeImported(prev.contact, contact);
        prev.drafts.push(contact);
        remember(prev);
        plan.push({ rowNumber, action: 'skip', reason: 'combined', into: prev.rowNumber, contact, warnings });
      } else {
        const entry = { rowNumber, action: 'update', match: hit.existing, contact: mergeImported(hit.existing, contact), drafts: [contact], warnings };
        updates.set(hit.existing.id, entry);
        plan.push(entry);
        remember(entry);
      }
    }
  });
  // updates that add nothing new are reported as already up to date
  for (const p of plan) {
    if (p.action === 'update' && JSON.stringify(p.contact) === JSON.stringify(p.match)) {
      p.action = 'skip';
      p.reason = 'unchanged';
    }
  }
  return plan;
}

export function summarize(plan) {
  const s = { create: 0, update: 0, skip: 0, warnings: 0 };
  for (const p of plan) {
    s[p.action] += 1;
    if (p.warnings.length) s.warnings += 1;
  }
  return s;
}

