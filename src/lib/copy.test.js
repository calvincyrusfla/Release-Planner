// Unit tests for src/lib/copy.js — docs/requirements.md §3 (copy item) and FR-09, FR-14,
// .claude/skills/platform-character-limits/SKILL.md.
import { describe, it, expect } from 'vitest';
import { buildCopy } from './copy.js';
import { findEthicsIssues } from './ethics.js';

const SPEC = {
  'spotify-pitch': { limit: 500, unit: 'chars' },
  'press-subject': { limit: 60, unit: 'chars' },
  'press-email': { limit: 200, unit: 'words' },
  'curator-email': { limit: 120, unit: 'words' },
  'short-bio': { limit: 100, unit: 'words' },
  'instagram-caption': { limit: 2200, unit: 'chars' },
  'tiktok-caption': { limit: 2200, unit: 'chars' },
  'x-post': { limit: 280, unit: 'chars' },
  'threads-post': { limit: 500, unit: 'chars' },
  'shorts-title': { limit: 100, unit: 'chars' },
};
const KEYS = Object.keys(SPEC);

const count = (text, unit) =>
  unit === 'words' ? text.trim().split(/\s+/).filter(Boolean).length : [...text].length;

const minimal = () => ({
  artist: 'Nova Lane',
  title: 'Night Drive',
  genre: 'melodic house',
  bpm: null,
  key: '',
  mood: '',
  releaseDate: '2027-03-05',
  label: '',
  distributor: 'DistroKid',
  releaseType: 'single',
  playlists: '',
  dsps: ['Spotify', 'Apple Music'],
  budget: null,
  instagram: '',
  tiktok: '',
  youtube: '',
  x: '',
  website: '',
  contactEmail: '',
});

const full = () => ({
  ...minimal(),
  bpm: 122,
  key: 'A minor',
  mood: 'euphoric, late-night',
  label: 'Lane Records',
  playlists: 'Night Drive, Melodic House & Techno, Deep Focus',
  dsps: ['Spotify', 'Apple Music', 'Beatport'],
  budget: 250,
  instagram: 'novalane',
  tiktok: 'novalane',
  youtube: 'novalane',
  x: 'novalane',
  website: 'https://novalane.example',
  contactEmail: 'hello@novalane.example',
});

const long = () => ({
  ...full(),
  artist: 'Ä' + 'rtist Name With A Very Long Stage Name '.repeat(3).slice(0, 98) + 'Z',
  title: 'Τhe Longest Night Drive Ever Recorded In One Take '.repeat(2).slice(0, 99) + '🔥',
  mood: 'euphoric, late-night, hypnotic, dreamy, warm, driving, melancholic, uplifting, '.repeat(2).slice(0, 120),
  genre: 'progressive melodic house and techno with breaks',
  label: 'L'.repeat(100),
  playlists: Array.from({ length: 20 }, (_, i) => `Playlist Number ${i}`).join(', ').slice(0, 500),
});

function checkItems(items, t) {
  expect(Array.isArray(items)).toBe(true);
  const keys = items.map((i) => i.key);
  for (const k of KEYS) expect(keys, k).toContain(k);
  expect(new Set(keys).size).toBe(keys.length);
  for (const it of items) {
    const spec = SPEC[it.key];
    if (spec) {
      expect(it.limit, it.key).toBe(spec.limit);
      expect(it.unit, it.key).toBe(spec.unit);
    }
    expect(typeof it.label).toBe('string');
    expect(it.label.length).toBeGreaterThan(0);
    expect(typeof it.text).toBe('string');
    expect(it.text.trim().length, it.key).toBeGreaterThan(0);
    expect(it.count, it.key).toBe(count(it.text, it.unit));
    if (it.limit !== null) expect(it.count, `${it.key} ${it.count}/${it.limit}`).toBeLessThanOrEqual(it.limit);
    expect(it.text, it.key).not.toContain('{');
    expect(it.text, it.key).not.toMatch(/\bundefined\b|\bnull\b|\bNaN\b|\[object Object\]/);
    // no dangling punctuation from empty optional fields
    expect(it.text, it.key).not.toMatch(/BPM:\s*[,.]|\(\s*\)| ,| \./);
    expect(findEthicsIssues(it.text), it.key).toEqual([]);
    if (it.description !== undefined) expect(typeof it.description).toBe('string');
  }
  const ig = items.find((i) => i.key === 'instagram-caption');
  expect((ig.text.match(/#[^\s#]+/g) || []).length).toBeLessThanOrEqual(5);
  return Object.fromEntries(items.map((i) => [i.key, i]));
}

describe('buildCopy', () => {
  it('a full track: every key, within limit, no placeholders', () => {
    const t = full();
    const by = checkItems(buildCopy(t, '2026-12-11'), t);
    expect(by['press-subject'].text).toContain('Nova Lane');
    expect(by['press-subject'].text).toContain('Night Drive');
    expect(by['spotify-pitch'].text).toContain('Night Drive');
    expect(by['spotify-pitch'].text).toContain('Nova Lane');
  });

  it('spotify-pitch uses the long release date (formatLong), not the raw ISO string', () => {
    const by = Object.fromEntries(buildCopy(full(), '2026-12-11').map((i) => [i.key, i]));
    expect(by['spotify-pitch'].text).toContain('5 March 2027');
    expect(by['spotify-pitch'].text).not.toContain('2027-03-05');
  });

  it('only required fields: no dangling words from empty optional fields', () => {
    const t = minimal();
    const by = checkItems(buildCopy(t, '2026-12-11'), t);
    expect(by['spotify-pitch'].text).not.toMatch(/BPM/);
    expect(by['press-subject'].text).toContain('Nova Lane');
  });

  it('FR-09: 100-char title and 120-char mood keep every text within its limit', () => {
    const t = long();
    expect([...t.title].length).toBe(100);
    expect([...t.mood].length).toBe(120);
    const by = checkItems(buildCopy(t, '2026-12-11'), t);
    expect(by['spotify-pitch'].count).toBeLessThanOrEqual(500);
    expect(by['x-post'].count).toBeLessThanOrEqual(280);
    expect(by['press-subject'].count).toBeLessThanOrEqual(60);
    expect(by['shorts-title'].count).toBeLessThanOrEqual(100);
  });

  it('100-char artist AND title with only required fields', () => {
    const t = { ...minimal(), artist: 'A'.repeat(100), title: 'T'.repeat(100) };
    checkItems(buildCopy(t, '2026-12-11'), t);
  });

  it.each(['2026-12-11', '2027-02-20', '2027-03-01', '2027-03-05', '2027-03-20', '2027-04-10'])(
    'works for today = %s',
    (today) => {
      const t = full();
      checkItems(buildCopy(t, today), t);
    },
  );

  it('Unicode artist/title survive', () => {
    const t = { ...full(), artist: 'Røyksopp', title: '相対性理論' };
    const by = checkItems(buildCopy(t, '2026-12-11'), t);
    expect(by['press-subject'].text).toContain('Røyksopp');
    expect(by['press-subject'].text).toContain('相対性理論');
  });

  it('EP and album release types', () => {
    for (const releaseType of ['ep', 'album']) {
      const t = { ...full(), releaseType };
      checkItems(buildCopy(t, '2026-12-11'), t);
    }
  });

  it('is deterministic and does not mutate the track', () => {
    const t = Object.freeze({ ...full(), dsps: Object.freeze(['Spotify']) });
    expect(buildCopy(t, '2026-12-11')).toEqual(buildCopy(t, '2026-12-11'));
  });
});
