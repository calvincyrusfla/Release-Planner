// Track-details validation and normalisation (docs/requirements.md §2). Pure.
import { isValidISODate } from './dates.js';

export const DISTRIBUTORS = [
  'DistroKid', 'TuneCore', 'CD Baby', 'Amuse', 'Ditto', 'LANDR',
  'UnitedMasters', 'Symphonic', 'Label Worx', 'LabelGrid', 'Believe', 'Other',
];

export const DSPS = [
  'Spotify', 'Apple Music', 'Amazon Music', 'Beatport', 'Traxsource',
  'YouTube Music', 'SoundCloud', 'Deezer', 'Tidal',
];

export const RELEASE_TYPES = [
  { id: 'single', label: 'Single' },
  { id: 'ep', label: 'EP' },
  { id: 'album', label: 'Album' },
];

export const DEFAULT_DSPS = ['Spotify', 'Apple Music'];

export const EMPTY_TRACK = {
  artist: '', title: '', genre: '', bpm: '', key: '', mood: '', releaseDate: '', label: '',
  distributor: '', releaseType: 'single', playlists: '', dsps: [...DEFAULT_DSPS], budget: '',
  instagram: '', tiktok: '', youtube: '', x: '', website: '', contactEmail: '',
};

export const EXAMPLE_TRACK = {
  artist: 'Nova Lights',
  title: 'Night Drive',
  genre: 'melodic house',
  bpm: '122',
  key: 'A minor',
  mood: 'euphoric, late-night',
  releaseDate: '2027-03-05',
  label: '',
  distributor: 'DistroKid',
  releaseType: 'single',
  playlists: 'mint, Melodic House & Techno, Late Night Drive',
  dsps: ['Spotify', 'Apple Music', 'Beatport'],
  budget: '150',
  instagram: 'novalights',
  tiktok: 'novalights',
  youtube: '',
  x: '',
  website: 'https://novalights.example.com',
  contactEmail: 'hello@novalights.example.com',
};

export const MESSAGES = {
  date: 'Enter a real date as YYYY-MM-DD',
  bpm: 'BPM must be 40–220',
};

const STRING_FIELDS = [
  'artist', 'title', 'genre', 'key', 'mood', 'releaseDate', 'label', 'distributor',
  'releaseType', 'playlists', 'instagram', 'tiktok', 'youtube', 'x', 'website', 'contactEmail',
];

const s = (v) => (v === undefined || v === null ? '' : String(v)).trim();
const len = (v) => [...v].length;
const isEmpty = (v) => v === undefined || v === null || String(v).trim() === '';
const stripAt = (v) => s(v).replace(/^@/, '');

function toNumberOrNull(v) {
  if (isEmpty(v)) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  const t = s(v);
  if (!/^-?\d+(\.\d+)?$/.test(t)) return NaN;
  return Number(t);
}

const decimals = (v) => {
  const t = typeof v === 'number' ? String(v) : s(v);
  const m = /\.(\d+)$/.exec(t);
  return m ? m[1].length : 0;
};

function isHttpUrl(v, schemes = ['https:', 'http:']) {
  try {
    const u = new URL(v);
    return schemes.includes(u.protocol) && !!u.hostname;
  } catch {
    return false;
  }
}

/**
 * validateTrack(track) -> { valid, errors: { [field]: message } }
 * Accepts raw form values (strings) or an already normalised track.
 */
export function validateTrack(track = {}) {
  const t = track || {};
  const errors = {};

  const artist = s(t.artist);
  if (!artist) errors.artist = 'Enter the artist name';
  else if (len(artist) > 100) errors.artist = 'Artist must be 100 characters or fewer';

  const title = s(t.title);
  if (!title) errors.title = 'Enter the track title';
  else if (len(title) > 100) errors.title = 'Title must be 100 characters or fewer';

  const genre = s(t.genre);
  if (!genre) errors.genre = 'Enter a genre, for example melodic house';
  else if (len(genre) > 60) errors.genre = 'Genre must be 60 characters or fewer';

  if (!isValidISODate(s(t.releaseDate))) errors.releaseDate = MESSAGES.date;

  const distributor = s(t.distributor);
  if (!distributor) errors.distributor = 'Choose a distributor';
  else if (!DISTRIBUTORS.includes(distributor)) errors.distributor = 'Choose a distributor from the list';

  const bpm = toNumberOrNull(t.bpm);
  if (bpm !== null) {
    if (Number.isNaN(bpm) || bpm < 40 || bpm > 220) errors.bpm = MESSAGES.bpm;
    else if (decimals(t.bpm) > 1) errors.bpm = 'BPM can have at most 1 decimal place';
  }

  if (len(s(t.key)) > 20) errors.key = 'Key must be 20 characters or fewer';
  if (len(s(t.mood)) > 120) errors.mood = 'Mood must be 120 characters or fewer';
  if (len(s(t.label)) > 100) errors.label = 'Label must be 100 characters or fewer';

  const rt = s(t.releaseType);
  if (rt && !RELEASE_TYPES.some((r) => r.id === rt)) errors.releaseType = 'Choose single, EP or album';

  if (len(s(t.playlists)) > 500) errors.playlists = 'Playlists must be 500 characters or fewer';

  if (t.dsps !== undefined && t.dsps !== null) {
    if (!Array.isArray(t.dsps) || t.dsps.some((d) => !DSPS.includes(d))) {
      errors.dsps = 'Choose streaming services from the list';
    } else if (new Set(t.dsps).size !== t.dsps.length) {
      errors.dsps = 'Each streaming service can be chosen once';
    }
  }

  const budget = toNumberOrNull(t.budget);
  if (budget !== null) {
    if (Number.isNaN(budget) || budget < 0 || budget > 1000000) {
      errors.budget = 'Budget must be a number from 0 to 1,000,000';
    } else if (decimals(t.budget) > 2) errors.budget = 'Budget can have at most 2 decimal places';
  }

  const ig = stripAt(t.instagram);
  if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) {
    errors.instagram = 'Use up to 30 letters, numbers, dots or underscores';
  }
  const tt = stripAt(t.tiktok);
  if (tt && !/^[A-Za-z0-9._]{1,30}$/.test(tt)) {
    errors.tiktok = 'Use up to 30 letters, numbers, dots or underscores';
  }
  const x = stripAt(t.x);
  if (x && !/^[A-Za-z0-9_]{1,15}$/.test(x)) errors.x = 'Use up to 15 letters, numbers or underscores';

  const yt = s(t.youtube);
  if (yt) {
    if (len(yt) > 100) errors.youtube = 'YouTube must be 100 characters or fewer';
    else if (/^https?:/i.test(yt)) {
      if (!isHttpUrl(yt, ['https:'])) errors.youtube = 'Enter a YouTube handle or an https:// link';
    } else if (!/^@?[A-Za-z0-9._-]{1,100}$/.test(yt)) {
      errors.youtube = 'Enter a YouTube handle or an https:// link';
    }
  }

  const web = s(t.website);
  if (web) {
    if (len(web) > 200) errors.website = 'Website must be 200 characters or fewer';
    else if (!isHttpUrl(web)) errors.website = 'Enter a full link starting with https://';
  }

  const email = s(t.contactEmail);
  if (email) {
    if (len(email) > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.contactEmail = 'Enter an email like name@example.com';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** Normalise raw form values into the §2 contract (call after validateTrack passes). */
export function normalizeTrack(raw = {}) {
  const out = {};
  for (const f of STRING_FIELDS) out[f] = s(raw[f]);
  out.instagram = stripAt(raw.instagram);
  out.tiktok = stripAt(raw.tiktok);
  out.x = stripAt(raw.x);
  if (out.youtube && !/^https?:/i.test(out.youtube)) out.youtube = out.youtube.replace(/^@/, '');
  if (!out.releaseType) out.releaseType = 'single';
  const bpm = toNumberOrNull(raw.bpm);
  out.bpm = bpm === null || Number.isNaN(bpm) ? null : bpm;
  const budget = toNumberOrNull(raw.budget);
  out.budget = budget === null || Number.isNaN(budget) ? null : budget;
  out.dsps = Array.isArray(raw.dsps) ? [...new Set(raw.dsps.filter((d) => DSPS.includes(d)))] : [...DEFAULT_DSPS];
  return out;
}

/** Split the playlists string into trimmed, non-empty names. */
export function splitPlaylists(p) {
  return s(p)
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}
