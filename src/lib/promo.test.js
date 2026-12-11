// Unit tests for src/lib/promo.js — docs/requirements.md §3 (promo day) and FR-10,
// .claude/skills/promo-calendar-planning/SKILL.md, src/data/promoRules.js.
import { describe, it, expect } from 'vitest';
import { buildPromo } from './promo.js';
import { addDays, diffDays } from './dates.js';
import { PROMO_PHASES, FIXED_DAYS, CHANNELS, CAPTION_KEYS, PROMO_WINDOW } from '../data/promoRules.js';
import { CAPTIONS, LIMITS } from '../data/templates.js';

const R = '2027-03-05';
const HANDLE_CHANNELS = ['instagram', 'tiktok', 'youtube', 'x'];
const CHANNEL_LIMITS = {
  instagram: LIMITS.instagramCaption.limit,
  tiktok: LIMITS.tiktokCaption.limit,
  youtube: LIMITS.shortsDescription.limit,
  x: LIMITS.xPost.limit,
  threads: LIMITS.threadsPost.limit,
  email: Infinity,
  all: LIMITS.xPost.limit, // cross-post must fit the tightest feed
};

const track = (over = {}) => ({
  artist: 'Nova Lane',
  title: 'Night Drive',
  genre: 'melodic house',
  bpm: 122,
  key: 'A minor',
  mood: 'euphoric, late-night',
  releaseDate: R,
  label: '',
  distributor: 'DistroKid',
  releaseType: 'single',
  playlists: '',
  dsps: ['Spotify', 'Apple Music'],
  budget: null,
  instagram: 'novalane',
  tiktok: 'novalane',
  youtube: 'novalane',
  x: 'novalane',
  website: '',
  contactEmail: '',
  ...over,
});

const phaseFor = (offset) => PROMO_PHASES.find((p) => p.start <= offset && offset <= p.end);
const fixedFor = (offset) => FIXED_DAYS.find((f) => f.offset === offset);
const chars = (s) => [...s].length;

function checkDays(res, t, today) {
  const rDate = t.releaseDate;
  const start = diffDays(rDate, today) > PROMO_WINDOW.start ? today : addDays(rDate, PROMO_WINDOW.start);
  const end = addDays(rDate, PROMO_WINDOW.end);
  const n = diffDays(start, end) + 1;
  expect(res.ended).toBe(false);
  expect(res.days).toHaveLength(n);
  res.days.forEach((d, i) => {
    expect(d.date).toBe(addDays(start, i));
    expect(d.offset).toBe(diffDays(rDate, d.date));
    expect(Number.isInteger(d.offset)).toBe(true);
    expect(d.phase).toBe(phaseFor(d.offset).id);
    expect(Object.keys(CHANNELS)).toContain(d.channel);
    expect(typeof d.format).toBe('string');
    expect(d.format.length).toBeGreaterThan(0);
    expect(CAPTION_KEYS).toContain(d.captionKey);
    expect(typeof d.idea).toBe('string');
    expect(d.idea.length).toBeGreaterThan(0);
    expect(d.idea).not.toMatch(/\{|undefined|NaN/);
    expect(d.date >= today).toBe(true);
  });
}

describe('FR-10 full window: today 2026-12-11 (before R-42)', () => {
  const t = track();
  const res = buildPromo(t, '2026-12-11', { captions: CAPTIONS });

  it('has exactly 71 entries, R-42 (2027-01-22) .. R+28 (2027-04-02)', () => {
    expect(res.days).toHaveLength(71);
    expect(res.days[0].date).toBe('2027-01-22');
    expect(res.days[0].offset).toBe(-42);
    expect(res.days[70].date).toBe('2027-04-02');
    expect(res.days[70].offset).toBe(28);
    expect(res.ended).toBe(false);
    expect(res.skippedBefore).toBeFalsy();
    checkDays(res, t, '2026-12-11');
  });

  it('phases match the §3 ranges', () => {
    const at = (o) => res.days.find((d) => d.offset === o).phase;
    expect(at(-42)).toBe('tease');
    expect(at(-29)).toBe('tease');
    expect(at(-28)).toBe('announce');
    expect(at(-22)).toBe('announce');
    expect(at(-21)).toBe('presave');
    expect(at(-1)).toBe('presave');
    expect(at(0)).toBe('release');
    expect(at(7)).toBe('release');
    expect(at(8)).toBe('sustain');
    expect(at(28)).toBe('sustain');
  });

  it('R has a release entry on all channels', () => {
    const r = res.days.find((d) => d.date === R);
    expect(r.phase).toBe('release');
    expect(r.captionKey).toBe('release');
    expect(r.channel).toBe('all');
  });

  it('FIXED_DAYS override the weekly pattern', () => {
    for (const f of FIXED_DAYS) {
      const d = res.days.find((x) => x.offset === f.offset);
      expect(d, `offset ${f.offset}`).toBeTruthy();
      expect(d.channel, `offset ${f.offset}`).toBe(f.channel);
      expect(d.format, `offset ${f.offset}`).toBe(f.format);
      expect(d.captionKey, `offset ${f.offset}`).toBe(f.captionKey);
      expect(d.idea).not.toContain('{');
      if (f.idea.includes('{title}')) expect(d.idea).toContain('Night Drive');
    }
  });

  it('other days follow weeklyPattern; rest days are Story-only', () => {
    for (const d of res.days) {
      if (fixedFor(d.offset)) continue;
      const p = phaseFor(d.offset);
      const slot = p.weeklyPattern[(d.offset - p.start) % 7];
      expect(d.captionKey, `offset ${d.offset}`).toBe(p.captionKey);
      if (slot) {
        expect(d.channel, `offset ${d.offset}`).toBe(slot.channel);
        expect(d.format, `offset ${d.offset}`).toBe(slot.format);
      } else {
        expect(d.format, `offset ${d.offset}`).toBe('Story');
      }
    }
  });

  it('captions are rendered, filled and within each channel limit', () => {
    for (const d of res.days) {
      expect(typeof d.caption).toBe('string');
      expect(d.caption.length, `offset ${d.offset}`).toBeGreaterThan(0);
      expect(d.caption).not.toMatch(/\{|undefined|NaN/);
      expect(chars(d.caption), `${d.channel} offset ${d.offset}`).toBeLessThanOrEqual(CHANNEL_LIMITS[d.channel]);
    }
  });

  it('is deterministic and does not mutate the track', () => {
    const frozen = Object.freeze({ ...t, dsps: Object.freeze([...t.dsps]) });
    expect(buildPromo(frozen, '2026-12-11', { captions: CAPTIONS })).toEqual(res);
  });
});

describe('caption injection', () => {
  it('caption comes from captions[captionKey][channel]', () => {
    const custom = {};
    for (const k of CAPTION_KEYS) {
      custom[k] = {};
      for (const ch of Object.keys(CHANNELS)) custom[k][ch] = [() => `C:${k}:${ch}`, () => `C:${k}:${ch}`, () => `C:${k}:${ch}`];
    }
    const res = buildPromo(track(), '2026-12-11', { captions: custom });
    for (const d of res.days) expect(d.caption).toBe(`C:${d.captionKey}:${d.channel}`);
  });
});

describe('clipping to today', () => {
  it.each([
    ['2027-01-22', 71], // R-42: nothing skipped
    ['2027-01-23', 70],
    ['2027-02-20', 42], // R-13
    ['2027-03-01', 33], // R-4
    ['2027-03-05', 29], // R
    ['2027-03-20', 14], // R+15
    ['2027-04-02', 1], // R+28
  ])('today %s -> %i entries starting today', (today, n) => {
    const t = track();
    const res = buildPromo(t, today, { captions: CAPTIONS });
    expect(res.days).toHaveLength(n);
    expect(res.days[0].date).toBe(today);
    expect(res.days.every((d) => d.date >= today)).toBe(true);
    if (n < 71) expect(res.skippedBefore).toBeTruthy();
    else expect(res.skippedBefore).toBeFalsy();
    checkDays(res, t, today);
  });

  it.each(['2027-02-20', '2027-03-01', '2027-02-06'])(
    'today %s is after R-28 and before R: an announce entry is placed on today',
    (today) => {
      const res = buildPromo(track(), today, { captions: CAPTIONS });
      const first = res.days[0];
      expect(first.date).toBe(today);
      expect(first.captionKey).toBe('announce');
    },
  );

  it.each(['2027-04-03', '2027-04-10'])('today %s (> R+28): ended, no days', (today) => {
    const res = buildPromo(track(), today, { captions: CAPTIONS });
    expect(res.ended).toBe(true);
    expect(res.days).toEqual([]);
  });
});

describe('FR-10 handles', () => {
  const channelsUsed = (t) => new Set(buildPromo(t, '2026-12-11', { captions: CAPTIONS }).days.map((d) => d.channel));

  it.each(HANDLE_CHANNELS)('only %s given: no other handle channel is used', (keep) => {
    const t = track({ instagram: '', tiktok: '', youtube: '', x: '', [keep]: 'novalane' });
    const used = channelsUsed(t);
    for (const ch of HANDLE_CHANNELS) if (ch !== keep) expect(used.has(ch), ch).toBe(false);
    checkDays(buildPromo(t, '2026-12-11', { captions: CAPTIONS }), t, '2026-12-11');
  });

  it('instagram + tiktok given: no youtube or x day', () => {
    const used = channelsUsed(track({ youtube: '', x: '' }));
    expect(used.has('youtube')).toBe(false);
    expect(used.has('x')).toBe(false);
    expect(used.has('instagram')).toBe(true);
    expect(used.has('tiktok')).toBe(true);
  });

  it('no handle at all: channels stay as suggested', () => {
    const t = track({ instagram: '', tiktok: '', youtube: '', x: '' });
    const res = buildPromo(t, '2026-12-11', { captions: CAPTIONS });
    const all = buildPromo(track(), '2026-12-11', { captions: CAPTIONS });
    expect(res.days.map((d) => d.channel)).toEqual(all.days.map((d) => d.channel));
  });

  it('fixed R-7 Instagram Reel moves to a channel the user has when Instagram is empty', () => {
    const t = track({ instagram: '', youtube: '', x: '' });
    const d = buildPromo(t, '2026-12-11', { captions: CAPTIONS }).days.find((x) => x.offset === -7);
    expect(d.channel).not.toBe('instagram');
    expect(d.captionKey).toBe('countdown');
  });
});

describe('boundaries', () => {
  it('leap year R = 2028-03-01: 71 days, includes 2028-02-29 as R-1', () => {
    const t = track({ releaseDate: '2028-03-01' });
    const res = buildPromo(t, '2027-12-01', { captions: CAPTIONS });
    expect(res.days).toHaveLength(71);
    const leap = res.days.find((d) => d.date === '2028-02-29');
    expect(leap.offset).toBe(-1);
    expect(res.days[0].date).toBe('2028-01-19');
    expect(res.days[70].date).toBe('2028-03-29');
    checkDays(res, t, '2027-12-01');
  });

  it('year boundary R = 2027-01-08: 2026-11-27 .. 2027-02-05', () => {
    const t = track({ releaseDate: '2027-01-08' });
    const res = buildPromo(t, '2026-10-01', { captions: CAPTIONS });
    expect(res.days).toHaveLength(71);
    expect(res.days[0].date).toBe('2026-11-27');
    expect(res.days[70].date).toBe('2027-02-05');
    expect(res.days.find((d) => d.date === '2027-01-01').offset).toBe(-7);
    checkDays(res, t, '2026-10-01');
  });

  it('year boundary R = 2027-01-08 clipped at today 2026-12-11', () => {
    const t = track({ releaseDate: '2027-01-08' });
    const res = buildPromo(t, '2026-12-11', { captions: CAPTIONS });
    expect(res.days[0].date).toBe('2026-12-11');
    expect(res.days).toHaveLength(57);
    checkDays(res, t, '2026-12-11');
  });

  it.each([['2027-03-19'], ['2027-04-02'], ['2027-11-12'], ['2027-03-01']])(
    'R = %s (DST / month boundaries): contiguous 71 days',
    (rd) => {
      const t = track({ releaseDate: rd });
      const res = buildPromo(t, '2026-06-01', { captions: CAPTIONS });
      expect(res.days).toHaveLength(71);
      checkDays(res, t, '2026-06-01');
    },
  );
});

describe('long inputs (100-char artist and title, 120-char mood)', () => {
  it('every caption stays within its channel limit with ≤ 5 Instagram hashtags', () => {
    const t = track({
      artist: 'Ä'.repeat(50) + ' ' + 'B'.repeat(49),
      title: 'The Longest Night Drive '.repeat(5).slice(0, 99) + '🔥',
      mood: 'euphoric late-night hypnotic dreamy '.repeat(4).slice(0, 120),
      genre: 'progressive melodic house and techno with breaks',
    });
    for (const today of ['2026-12-11', '2027-02-20']) {
      const res = buildPromo(t, today, { captions: CAPTIONS });
      for (const d of res.days) {
        expect(chars(d.caption), `${d.channel} ${d.date}`).toBeLessThanOrEqual(CHANNEL_LIMITS[d.channel]);
        expect(d.caption).not.toMatch(/\{|undefined|NaN/);
        if (d.channel === 'instagram') expect((d.caption.match(/#[^\s#]+/g) || []).length).toBeLessThanOrEqual(5);
      }
    }
  });
});
