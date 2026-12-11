// Unit tests for src/lib/validate.js — docs/requirements.md §2 (data contract), FR-01, FR-02.
import { describe, it, expect } from 'vitest';
import { validateTrack } from './validate.js';

const DATE_MSG = 'Enter a real date as YYYY-MM-DD';
const BPM_MSG = 'BPM must be 40–220';

const minimal = () => ({
  artist: 'Nova Lane',
  title: 'Night Drive',
  genre: 'melodic house',
  releaseDate: '2027-03-05',
  distributor: 'DistroKid',
});

const full = () => ({
  ...minimal(),
  bpm: 122,
  key: 'A minor',
  mood: 'euphoric, late-night',
  label: 'Lane Records',
  releaseType: 'single',
  playlists: 'Night Drive, Melodic House & Techno',
  dsps: ['Spotify', 'Apple Music', 'Beatport'],
  budget: 250,
  instagram: 'novalane',
  tiktok: 'nova.lane',
  youtube: '@novalane',
  x: 'nova_lane',
  website: 'https://novalane.example',
  contactEmail: 'hello@novalane.example',
});

// errors may be an object keyed by field or an array of { field, message }
function errorFor(res, field) {
  const e = res.errors;
  if (!e) return undefined;
  if (Array.isArray(e)) {
    const hit = e.find((x) => x && (x.field === field || x.name === field || x.key === field));
    return hit ? hit.message ?? hit.msg ?? String(hit) : undefined;
  }
  return e[field] || undefined;
}
const errorFields = (res) =>
  Array.isArray(res.errors)
    ? res.errors.map((x) => x.field ?? x.name ?? x.key)
    : Object.keys(res.errors || {}).filter((k) => res.errors[k]);

describe('validateTrack — required fields (FR-01)', () => {
  it('accepts a track with only the five required fields', () => {
    const res = validateTrack(minimal());
    expect(res.valid).toBe(true);
    expect(errorFields(res)).toEqual([]);
  });

  it('accepts a fully filled valid track', () => {
    const res = validateTrack(full());
    expect(errorFields(res)).toEqual([]);
    expect(res.valid).toBe(true);
  });

  it('an empty form flags artist, title, genre, releaseDate and distributor', () => {
    const res = validateTrack({});
    expect(res.valid).toBe(false);
    for (const f of ['artist', 'title', 'genre', 'releaseDate', 'distributor']) {
      expect(errorFor(res, f), f).toBeTruthy();
    }
  });

  it.each(['artist', 'title', 'genre'])('whitespace-only %s is rejected (trimmed first)', (f) => {
    const res = validateTrack({ ...minimal(), [f]: '   ' });
    expect(res.valid).toBe(false);
    expect(errorFor(res, f)).toBeTruthy();
  });

  it('artist and title accept 100 characters and reject 101', () => {
    const a100 = 'A'.repeat(100);
    expect(validateTrack({ ...minimal(), artist: a100, title: a100 }).valid).toBe(true);
    const r = validateTrack({ ...minimal(), artist: 'A'.repeat(101), title: 'T'.repeat(101) });
    expect(r.valid).toBe(false);
    expect(errorFor(r, 'artist')).toBeTruthy();
    expect(errorFor(r, 'title')).toBeTruthy();
  });

  it('accepts any Unicode artist/title', () => {
    expect(validateTrack({ ...minimal(), artist: 'Røyksopp', title: '相対性理論' }).valid).toBe(true);
  });

  it('genre over 60 characters is rejected', () => {
    expect(validateTrack({ ...minimal(), genre: 'g'.repeat(61) }).valid).toBe(false);
    expect(validateTrack({ ...minimal(), genre: 'g'.repeat(60) }).valid).toBe(true);
  });

  it('rejects an unknown distributor and accepts every listed one', () => {
    expect(validateTrack({ ...minimal(), distributor: 'Napster' }).valid).toBe(false);
    for (const d of ['DistroKid', 'TuneCore', 'CD Baby', 'Amuse', 'Ditto', 'LANDR', 'UnitedMasters', 'Symphonic', 'Label Worx', 'LabelGrid', 'Believe', 'Other']) {
      expect(validateTrack({ ...minimal(), distributor: d }).valid, d).toBe(true);
    }
  });
});

describe('validateTrack — release date (FR-02)', () => {
  it.each(['', '2027-02-30', '2027-13-01', '05/03/2027', '2027-02-29', 'abc'])(
    'rejects %j with "%s"',
    (d) => {
      const res = validateTrack({ ...minimal(), releaseDate: d });
      expect(res.valid).toBe(false);
      expect(errorFor(res, 'releaseDate')).toBe(DATE_MSG);
    },
  );

  it('accepts a leap day and a past date (post-release mode)', () => {
    expect(validateTrack({ ...minimal(), releaseDate: '2028-02-29' }).valid).toBe(true);
    expect(validateTrack({ ...minimal(), releaseDate: '2020-01-03' }).valid).toBe(true);
  });
});

describe('validateTrack — optional fields', () => {
  it('bpm 300 shows "BPM must be 40–220"', () => {
    const res = validateTrack({ ...minimal(), bpm: 300 });
    expect(res.valid).toBe(false);
    expect(errorFor(res, 'bpm')).toBe(BPM_MSG);
  });

  it.each([39, 221, -5])('bpm %d is rejected', (bpm) => {
    expect(validateTrack({ ...minimal(), bpm }).valid).toBe(false);
  });

  it.each([40, 220, 128.5, null])('bpm %s is accepted', (bpm) => {
    expect(validateTrack({ ...minimal(), bpm }).valid).toBe(true);
  });

  it('bpm with 2 decimals is rejected', () => {
    expect(validateTrack({ ...minimal(), bpm: 128.55 }).valid).toBe(false);
  });

  it('budget must be 0..1,000,000', () => {
    expect(validateTrack({ ...minimal(), budget: -1 }).valid).toBe(false);
    expect(validateTrack({ ...minimal(), budget: 1000001 }).valid).toBe(false);
    expect(validateTrack({ ...minimal(), budget: 0 }).valid).toBe(true);
    expect(validateTrack({ ...minimal(), budget: 1000000 }).valid).toBe(true);
  });

  it('rejects bad handles', () => {
    expect(validateTrack({ ...minimal(), instagram: 'bad handle!' }).valid).toBe(false);
    expect(validateTrack({ ...minimal(), x: 'a'.repeat(16) }).valid).toBe(false);
    expect(validateTrack({ ...minimal(), x: 'nova.lane' }).valid).toBe(false); // x allows no dot
    expect(validateTrack({ ...minimal(), tiktok: 'a'.repeat(31) }).valid).toBe(false);
  });

  it('accepts a handle with one leading @', () => {
    expect(validateTrack({ ...minimal(), instagram: '@novalane' }).valid).toBe(true);
  });

  it('rejects a non-http website and a malformed email', () => {
    expect(validateTrack({ ...minimal(), website: 'ftp://novalane.example' }).valid).toBe(false);
    expect(validateTrack({ ...minimal(), contactEmail: 'not-an-email' }).valid).toBe(false);
  });

  it('rejects an unknown DSP and duplicate DSPs', () => {
    expect(validateTrack({ ...minimal(), dsps: ['Napster'] }).valid).toBe(false);
    expect(validateTrack({ ...minimal(), dsps: ['Spotify', 'Spotify'] }).valid).toBe(false);
  });

  it('rejects an unknown releaseType', () => {
    expect(validateTrack({ ...minimal(), releaseType: 'mixtape' }).valid).toBe(false);
  });

  it('key over 20 and mood over 120 characters are rejected', () => {
    expect(validateTrack({ ...minimal(), key: 'k'.repeat(21) }).valid).toBe(false);
    expect(validateTrack({ ...minimal(), mood: 'm'.repeat(121) }).valid).toBe(false);
  });

  it('does not mutate its input', () => {
    const t = Object.freeze({ ...full(), dsps: Object.freeze(['Spotify']) });
    expect(() => validateTrack(t)).not.toThrow();
  });
});
