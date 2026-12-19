export const CONTACT_TYPES = [
  { key: 'artist', label: 'Artist' },
  { key: 'promoter', label: 'Promoter' },
  { key: 'venue', label: 'Venue' },
  { key: 'homestay', label: 'Home stay' },
  { key: 'agent', label: 'Booking agent' },
  { key: 'press', label: 'Press / media' },
  { key: 'curator', label: 'Curator / DJ' },
  { key: 'photo', label: 'Photo / video' },
  { key: 'vendor', label: 'Vendor / services' },
  { key: 'other', label: 'Other' },
];

export const TYPE_LABEL = Object.fromEntries(CONTACT_TYPES.map((t) => [t.key, t.label]));

export const SOCIAL_PLATFORMS = [
  'instagram', 'tiktok', 'x', 'soundcloud', 'facebook', 'youtube', 'spotify', 'bandcamp', 'twitch', 'linkedin', 'other',
];

export const SOCIAL_LABEL = {
  instagram: 'Instagram', tiktok: 'TikTok', x: 'X', soundcloud: 'SoundCloud', facebook: 'Facebook',
  youtube: 'YouTube', spotify: 'Spotify', bandcamp: 'Bandcamp', twitch: 'Twitch', linkedin: 'LinkedIn', other: 'Other',
};

const SOCIAL_BASE = {
  instagram: 'https://instagram.com/',
  tiktok: 'https://www.tiktok.com/@',
  x: 'https://x.com/',
  soundcloud: 'https://soundcloud.com/',
  twitch: 'https://twitch.tv/',
  youtube: 'https://youtube.com/@',
};

// '@handle' or 'handle' -> profile URL; a full URL is returned as is.
export function socialUrl(platform, value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  if (/^[\w.-]+\.[a-z]{2,}\//i.test(v)) return `https://${v}`;
  const base = SOCIAL_BASE[platform];
  return base ? base + v.replace(/^@/, '') : '';
}

export function safeUrl(url) {
  const v = String(url || '').trim();
  if (!v) return '';
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  return /^(https?|mailto|tel):/i.test(withScheme) ? withScheme : '';
}

export function uid(prefix = '') {
  const rnd = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return prefix + rnd;
}

export function emptyContact() {
  return {
    id: uid('c_'),
    name: '',
    company: '',
    title: '',
    types: [],
    phones: [],
    emails: [],
    socials: [],
    links: [],
    addresses: [],
    notes: [],
    media: [],
    avatarId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function displayName(c) {
  return c.name || c.company || 'Unnamed contact';
}

export function primaryCity(c) {
  const a = (c.addresses || []).find((x) => x.placeLabel || x.city);
  return a ? a.placeLabel || [a.city, a.region].filter(Boolean).join(', ') : '';
}

export function matchesSearch(c, q) {
  if (!q) return true;
  const hay = [
    c.name, c.company, c.title,
    ...(c.types || []),
    ...(c.emails || []).map((e) => e.value),
    ...(c.phones || []).map((p) => p.value),
    ...(c.socials || []).map((s) => s.value),
    ...(c.addresses || []).flatMap((a) => [a.street, a.city, a.region, a.country, a.placeLabel]),
    ...(c.notes || []).map((n) => n.text),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}
