// Unit tests for src/lib/timeline.js — docs/requirements.md FR-03..FR-08,
// .claude/skills/release-timeline-rules/SKILL.md and .claude/skills/date-math-testing/SKILL.md.
// Expected dates are derived from src/data/timelineRules.js where possible, with hard
// numbers asserted for the FR examples (R = 2027-03-05, a Friday).
import { describe, it, expect } from 'vitest';
import { buildTimeline } from './timeline.js';
import { addDays, diffDays } from './dates.js';
import {
  MILESTONES,
  DISTRIBUTOR_LEAD_TIMES,
  ASSET_BUFFER_DAYS,
  MISSED_ADVICE,
} from '../data/timelineRules.js';

const R = '2027-03-05';
const ALL_DSPS = ['Spotify', 'Apple Music', 'Amazon Music', 'Beatport', 'Traxsource', 'YouTube Music', 'SoundCloud', 'Deezer', 'Tidal'];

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
  tiktok: '',
  youtube: '',
  x: '',
  website: '',
  contactEmail: '',
  ...over,
});

const byId = (plan, id) => plan.items.find((i) => i.id === id);
const get = (plan, id) => {
  const it = byId(plan, id);
  if (!it) throw new Error(`no item ${id}`);
  return it;
};

// `when` filter per the comment in timelineRules.js; empty dsps = all DSPs.
function applies(m, t) {
  if (!m.when) return true;
  const dsps = t.dsps && t.dsps.length ? t.dsps : ALL_DSPS;
  const type = t.releaseType || 'single';
  if (m.when.dsps && !m.when.dsps.some((d) => dsps.includes(d))) return false;
  if (m.when.releaseTypes && !m.when.releaseTypes.includes(type)) return false;
  if (m.when.notReleaseTypes && m.when.notReleaseTypes.includes(type)) return false;
  return true;
}

// Expected ideal/hard offsets after the distributor and asset-buffer rules.
function expectedOffsets(t) {
  const lt = DISTRIBUTOR_LEAD_TIMES[t.distributor] || DISTRIBUTOR_LEAD_TIMES.Other;
  const uploadIdeal = -lt.ideal;
  const uploadHard = -lt.min;
  const out = {};
  for (const m of MILESTONES) {
    if (!applies(m, t)) continue;
    let ideal = m.offset;
    let hard = m.hardDeadline;
    if (m.id === 'upload') {
      ideal = uploadIdeal;
      hard = uploadHard;
    } else if ((m.id === 'master' || m.id === 'artwork') && ideal > uploadIdeal - ASSET_BUFFER_DAYS) {
      ideal = uploadIdeal - ASSET_BUFFER_DAYS;
      hard = Math.min(m.hardDeadline, uploadHard);
    }
    out[m.id] = { ideal, hard };
  }
  return out;
}

function fill(s, t) {
  return s.replace(/\{distributor\}/g, t.distributor).replace(/\{title\}/g, t.title).replace(/\{artist\}/g, t.artist);
}

// Generic status rule from the skill + requirements §8 decisions.
function expectedStatus(item, today, rDate) {
  if (diffDays(rDate, today) > 0 && item.idealDate < rDate) return 'missed'; // post-release: every pre-R item
  if (item.idealDate >= today) return 'on-track';
  if (item.hardDeadline === null) return 'asap';
  return today <= item.hardDeadline ? 'asap' : 'missed';
}

function checkContract(plan, t, today) {
  const rDate = t.releaseDate;
  const exp = expectedOffsets(t);
  // same set of ids, no duplicates
  const ids = plan.items.map((i) => i.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect([...ids].sort()).toEqual(Object.keys(exp).sort());
  // sorted by date ascending
  const dates = plan.items.map((i) => i.date);
  expect(dates).toEqual([...dates].sort());
  for (const it of plan.items) {
    const e = exp[it.id];
    expect(it.idealDate, `${it.id} idealDate`).toBe(addDays(rDate, e.ideal));
    expect(it.hardDeadline, `${it.id} hardDeadline`).toBe(e.hard === null ? null : addDays(rDate, e.hard));
    const st = expectedStatus(it, today, rDate);
    if (it.id === 'release') {
      expect(it.status, 'release').toBe('on-track');
      expect(it.date).toBe(rDate);
    } else {
      expect(it.status, `${it.id} status (today ${today})`).toBe(st);
      expect(it.date, `${it.id} date`).toBe(st === 'asap' ? today : it.idealDate);
    }
    expect(typeof it.title).toBe('string');
    expect(it.title.length).toBeGreaterThan(0);
    expect(typeof it.source).toBe('string');
    expect(it.source).toMatch(/^docs\/.+\.md$/);
    expect(typeof it.phase).toBe('string');
    for (const f of ['title', 'description', 'howTo']) {
      expect(String(it[f]), `${it.id}.${f}`).not.toMatch(/\{|undefined|null|NaN/);
    }
  }
}

describe('FR-03 timeline from R (today 2026-12-11, DistroKid)', () => {
  const t = track();
  const plan = buildTimeline(t, '2026-12-11');

  it('spotify-pitch: ideal 2027-02-12, hard 2027-02-26, on-track', () => {
    const it = get(plan, 'spotify-pitch');
    expect(it.idealDate).toBe('2027-02-12');
    expect(it.hardDeadline).toBe('2027-02-26');
    expect(it.status).toBe('on-track');
    expect(it.date).toBe('2027-02-12');
  });

  it('upload: ideal 2027-02-05, hard 2027-02-19', () => {
    const it = get(plan, 'upload');
    expect(it.idealDate).toBe('2027-02-05');
    expect(it.hardDeadline).toBe('2027-02-19');
  });

  it('recap has hardDeadline null; release is R', () => {
    expect(get(plan, 'recap').hardDeadline).toBeNull();
    expect(get(plan, 'release').date).toBe(R);
  });

  it('master and artwork stay at R-35 (2027-01-29), hard R-21 (2027-02-12)', () => {
    for (const id of ['master', 'artwork']) {
      expect(get(plan, id).idealDate).toBe('2027-01-29');
      expect(get(plan, id).hardDeadline).toBe('2027-02-12');
    }
  });

  it('has at least the 21 core items, each with a source, sorted by date', () => {
    const core = ['plan', 'mixdown', 'master', 'artwork', 'upload', 'premiere', 'press', 'announce', 'spotify-pitch', 'presave', 'dj-promo', 'apple-pitch', 'curators', 'presave-reminder-1', 'presave-reminder-2', 'presave-reminder-3', 'release', 'release-week', 'curator-followup', 'remix-content', 'recap'];
    expect(plan.items.length).toBeGreaterThanOrEqual(21);
    for (const id of core) expect(byId(plan, id), id).toBeTruthy();
    checkContract(plan, t, '2026-12-11');
  });

  it('every item is on track and dated R + offset (10+ weeks out)', () => {
    for (const it of plan.items) {
      expect(it.status, it.id).toBe('on-track');
      expect(it.date).toBe(it.idealDate);
    }
  });

  it('placeholders are filled from the track (upload title names the distributor)', () => {
    expect(get(plan, 'upload').title).toContain('DistroKid');
  });

  it('runway: 84 days, level ok, pre-release mode', () => {
    expect(plan.runway.daysToRelease).toBe(84);
    expect(plan.runway.level).toBe('ok');
    expect(plan.mode).toBe('pre-release');
  });

  it('is deterministic and does not mutate the track', () => {
    const frozen = Object.freeze({ ...t, dsps: Object.freeze([...t.dsps]) });
    const a = buildTimeline(frozen, '2026-12-11');
    const b = buildTimeline(frozen, '2026-12-11');
    expect(a).toEqual(b);
    expect(a).toEqual(plan);
  });
});

describe('FR-04 distributor lead times', () => {
  it('Symphonic: upload 2027-01-22 / 2027-01-29; master+artwork 2027-01-15, hard 2027-01-29', () => {
    const t = track({ distributor: 'Symphonic' });
    const plan = buildTimeline(t, '2026-12-11');
    expect(get(plan, 'upload').idealDate).toBe('2027-01-22');
    expect(get(plan, 'upload').hardDeadline).toBe('2027-01-29');
    for (const id of ['master', 'artwork']) {
      expect(get(plan, id).idealDate, id).toBe('2027-01-15');
      expect(get(plan, id).hardDeadline, id).toBe('2027-01-29');
    }
    checkContract(plan, t, '2026-12-11');
  });

  it('DistroKid vs Symphonic: the upload moves by 14 days', () => {
    const dk = get(buildTimeline(track(), '2026-12-11'), 'upload');
    const sy = get(buildTimeline(track({ distributor: 'Symphonic' }), '2026-12-11'), 'upload');
    expect(diffDays(sy.idealDate, dk.idealDate)).toBe(14);
  });

  it.each(Object.keys(DISTRIBUTOR_LEAD_TIMES))('%s: upload = R-ideal / R-min, assets ≥ 7 days before upload', (d) => {
    const t = track({ distributor: d });
    const plan = buildTimeline(t, '2026-10-01');
    const lt = DISTRIBUTOR_LEAD_TIMES[d];
    const up = get(plan, 'upload');
    expect(up.idealDate).toBe(addDays(R, -lt.ideal));
    expect(up.hardDeadline).toBe(addDays(R, -lt.min));
    for (const id of ['master', 'artwork']) {
      expect(diffDays(get(plan, id).idealDate, up.idealDate)).toBeGreaterThanOrEqual(ASSET_BUFFER_DAYS);
    }
    checkContract(plan, t, '2026-10-01');
  });

  it('Label Worx (42/14): assets move to R-49 but keep hard R-21 (earlier than upload hard R-14)', () => {
    const plan = buildTimeline(track({ distributor: 'Label Worx' }), '2026-12-11');
    expect(get(plan, 'master').idealDate).toBe('2027-01-15');
    expect(get(plan, 'master').hardDeadline).toBe('2027-02-12');
  });

  it('Symphonic critical banner names its 35-day minimum', () => {
    const plan = buildTimeline(track({ distributor: 'Symphonic' }), '2027-02-20');
    expect(plan.runway.message).toContain('Symphonic');
    expect(plan.runway.message).toMatch(/\b35 days\b/);
  });

  it('an unknown distributor falls back to Other (28/14)', () => {
    const plan = buildTimeline(track({ distributor: 'Nonexistent' }), '2026-12-11');
    expect(get(plan, 'upload').idealDate).toBe('2027-02-05');
    expect(get(plan, 'upload').hardDeadline).toBe('2027-02-19');
  });

  it('Believe: upload howTo says the 35/21 lead time is unverified', () => {
    const up = get(buildTimeline(track({ distributor: 'Believe' }), '2026-12-11'), 'upload');
    expect(up.howTo).toMatch(/unverified/i);
    expect(up.idealDate).toBe(addDays(R, -35));
    expect(up.hardDeadline).toBe(addDays(R, -21));
  });
});

describe('FR-05 short runway: today 2027-02-20 (R-13), DistroKid', () => {
  const t = track();
  const today = '2027-02-20';
  const plan = buildTimeline(t, today);

  it('spotify-pitch is asap and dated today', () => {
    const it = get(plan, 'spotify-pitch');
    expect(it.status).toBe('asap');
    expect(it.date).toBe('2027-02-20');
    expect(it.idealDate).toBe('2027-02-12');
  });

  it('upload (hard 02-19) is missed and keeps date 2027-02-05', () => {
    const it = get(plan, 'upload');
    expect(it.status).toBe('missed');
    expect(it.date).toBe('2027-02-05');
  });

  it('presave-reminder-2 (ideal 02-26) is on-track', () => {
    expect(get(plan, 'presave-reminder-2').status).toBe('on-track');
    expect(get(plan, 'presave-reminder-2').date).toBe('2027-02-26');
  });

  it('plan (no hard deadline, ideal past) is asap, never missed before R', () => {
    expect(get(plan, 'plan').status).toBe('asap');
    expect(get(plan, 'plan').date).toBe(today);
  });

  it('missed items carry the MISSED_ADVICE fallback in howTo', () => {
    for (const it of plan.items.filter((i) => i.status === 'missed')) {
      if (MISSED_ADVICE[it.id]) expect(it.howTo, it.id).toContain(fill(MISSED_ADVICE[it.id], t));
    }
  });

  it('runway critical (13 days < 28) and names the distributor', () => {
    expect(plan.runway.daysToRelease).toBe(13);
    expect(plan.runway.level).toBe('critical');
    expect(plan.runway.message).toContain('DistroKid');
    expect(plan.runway.message).toMatch(/\b14 days\b/); // FR-05: names DistroKid's minimum
    expect(plan.runway.message).not.toMatch(/\{|undefined/);
    expect(plan.mode).toBe('pre-release');
  });

  it('all statuses follow the on-track / asap / missed rule', () => {
    checkContract(plan, t, today);
  });
});

describe('runway level boundaries (warn < 42, critical < 28)', () => {
  it.each([
    ['2027-01-22', 42, 'ok'],
    ['2027-01-23', 41, 'warn'],
    ['2027-02-05', 28, 'warn'],
    ['2027-02-06', 27, 'critical'],
    ['2027-03-04', 1, 'critical'],
    ['2027-03-05', 0, 'critical'],
    ['2027-03-06', -1, 'past'],
    ['2027-04-02', -28, 'past'],
    ['2027-04-03', -29, 'ended'],
  ])('today %s -> %i days, %s', (today, days, level) => {
    const plan = buildTimeline(track(), today);
    expect(plan.runway.daysToRelease).toBe(days);
    expect(plan.runway.level).toBe(level);
    expect(typeof plan.runway.message).toBe('string');
    if (level !== 'ok') expect(plan.runway.message.length).toBeGreaterThan(0);
  });

  it('warn at 4 weeks (R-28) still compresses earlier items (must-have 2)', () => {
    const t = track();
    const plan = buildTimeline(t, '2027-02-05');
    expect(get(plan, 'plan').status).toBe('asap');
    expect(get(plan, 'mixdown').status).toBe('missed'); // ideal R-49, hard R-30 = 2027-02-03
    expect(get(plan, 'master').status).toBe('asap'); // ideal R-35 = 01-29, hard R-21 = 02-12
    expect(get(plan, 'master').date).toBe('2027-02-05');
    expect(get(plan, 'upload').status).toBe('on-track'); // ideal is today
    checkContract(plan, t, '2027-02-05');
  });
});

describe('FR-06 release under 7 days: today 2027-03-01 (R-4)', () => {
  const t = track();
  const today = '2027-03-01';
  const plan = buildTimeline(t, today);

  it('spotify-pitch (hard 02-26) and apple-pitch (hard 02-23) are missed', () => {
    expect(get(plan, 'spotify-pitch').status).toBe('missed');
    expect(get(plan, 'apple-pitch').status).toBe('missed');
    expect(get(plan, 'spotify-pitch').date).toBe('2027-02-12');
  });

  it('missed spotify-pitch howTo mentions algorithmic playlists and the next single', () => {
    const how = get(plan, 'spotify-pitch').howTo;
    expect(how).toMatch(/algorithmic/i);
    expect(how).toMatch(/next single/i);
  });

  it('presave (hard 03-02) is asap today; release is on-track', () => {
    expect(get(plan, 'presave').status).toBe('asap');
    expect(get(plan, 'presave').date).toBe(today);
    expect(get(plan, 'release').status).toBe('on-track');
  });

  it('release-week items are on track', () => {
    expect(get(plan, 'release-week').status).toBe('on-track');
    expect(get(plan, 'presave-reminder-3').status).toBe('on-track'); // ideal 03-03
  });

  it('runway is critical with 4 days', () => {
    expect(plan.runway.daysToRelease).toBe(4);
    expect(plan.runway.level).toBe('critical');
  });

  it('all statuses follow the rule', () => checkContract(plan, t, today));
});

describe('release today (today = R)', () => {
  const t = track();
  const plan = buildTimeline(t, R);

  it('release is on-track and dated today; runway 0', () => {
    expect(get(plan, 'release').status).toBe('on-track');
    expect(get(plan, 'release').date).toBe(R);
    expect(plan.runway.daysToRelease).toBe(0);
    expect(plan.runway.level).toBe('critical');
    expect(plan.mode).not.toBe('ended');
  });

  it('items with a pre-R hard deadline are missed; plan (no hard) is asap', () => {
    expect(get(plan, 'presave-reminder-3').status).toBe('missed'); // hard R-1
    expect(get(plan, 'spotify-pitch').status).toBe('missed');
    expect(get(plan, 'plan').status).toBe('asap');
    expect(get(plan, 'release-week').status).toBe('on-track');
  });

  it('all statuses follow the rule', () => checkContract(plan, t, R));
});

describe('FR-07 release in the past', () => {
  it('today 2027-03-20 (R+15): post-release, every pre-R item missed, remix asap, recap on-track', () => {
    const t = track();
    const today = '2027-03-20';
    const plan = buildTimeline(t, today);
    expect(plan.mode).toBe('post-release');
    expect(plan.runway.level).toBe('past');
    expect(plan.runway.daysToRelease).toBe(-15);
    expect(plan.runway.message).not.toMatch(/\{|undefined/);
    for (const it of plan.items.filter((i) => i.idealDate < R)) {
      expect(it.status, it.id).toBe('missed');
      expect(it.date, it.id).toBe(it.idealDate);
    }
    expect(get(plan, 'plan').status).toBe('missed'); // null hard deadline, but R has passed
    expect(get(plan, 'release').status).toBe('on-track');
    expect(get(plan, 'remix-content').status).toBe('asap');
    expect(get(plan, 'remix-content').date).toBe(today);
    expect(get(plan, 'recap').status).toBe('on-track');
    expect(get(plan, 'recap').date).toBe('2027-04-02');
    expect(get(plan, 'curator-followup').status).toBe('missed'); // hard R+10 = 03-15
    checkContract(plan, t, today);
  });

  it('today 2027-04-10 (R+36): plan window ended', () => {
    const plan = buildTimeline(track(), '2027-04-10');
    expect(plan.mode).toBe('ended');
    expect(plan.runway.level).toBe('ended');
    expect(plan.runway.daysToRelease).toBe(-36);
    expect(plan.runway.message.length).toBeGreaterThan(0);
  });

  it('today R+28 is still post-release, R+29 is ended', () => {
    expect(buildTimeline(track(), '2027-04-02').mode).toBe('post-release');
    expect(buildTimeline(track(), '2027-04-03').mode).toBe('ended');
  });

  it('today R+1 is post-release', () => {
    expect(buildTimeline(track(), '2027-03-06').mode).toBe('post-release');
    expect(buildTimeline(track(), '2027-03-04').mode).toBe('pre-release');
  });
});

describe('FR-08 DSP-specific items', () => {
  const ids = (t) => buildTimeline(t, '2026-12-11').items.map((i) => i.id);

  it('no Spotify -> no spotify-pitch (or other Spotify-only items)', () => {
    const got = ids(track({ dsps: ['Apple Music'] }));
    expect(got).not.toContain('spotify-pitch');
    expect(got).not.toContain('check-upcoming');
    expect(got).not.toContain('canvas');
    expect(got).toContain('apple-pitch');
  });

  it('no Apple Music -> no apple-pitch', () => {
    const got = ids(track({ dsps: ['Spotify'] }));
    expect(got).not.toContain('apple-pitch');
    expect(got).toContain('spotify-pitch');
  });

  it('empty dsps -> both pitches listed (empty = all DSPs)', () => {
    const t = track({ dsps: [] });
    const got = ids(t);
    expect(got).toContain('spotify-pitch');
    expect(got).toContain('apple-pitch');
    checkContract(buildTimeline(t, '2026-12-11'), t, '2026-12-11');
  });

  it.each([['Beatport'], ['Traxsource']])('%s selected -> upload howTo mentions 3–7 business days', (store) => {
    const t = track({ dsps: ['Spotify', store] });
    const plan = buildTimeline(t, '2026-12-11');
    expect(get(plan, 'upload').howTo).toMatch(/3\s*[–-]\s*7 business days/);
    expect(byId(plan, 'store-delivery')).toBeTruthy();
    checkContract(plan, t, '2026-12-11');
  });

  it('no Beatport/Traxsource -> no store-delivery item', () => {
    expect(ids(track())).not.toContain('store-delivery');
  });

  it('countdown-page only for an EP/album with Spotify', () => {
    expect(ids(track({ releaseType: 'single' }))).not.toContain('countdown-page');
    expect(ids(track({ releaseType: 'ep' }))).toContain('countdown-page');
    expect(ids(track({ releaseType: 'album', dsps: ['Apple Music'] }))).not.toContain('countdown-page');
  });

  it('every DSP selected: the full contract holds', () => {
    const t = track({ dsps: ALL_DSPS, releaseType: 'album' });
    checkContract(buildTimeline(t, '2026-12-11'), t, '2026-12-11');
  });
});

describe('date boundaries', () => {
  it('R = 2027-03-01 (non-leap February)', () => {
    const t = track({ releaseDate: '2027-03-01' });
    const plan = buildTimeline(t, '2026-12-01');
    expect(get(plan, 'presave-reminder-3').idealDate).toBe('2027-02-27');
    expect(get(plan, 'presave-reminder-3').hardDeadline).toBe('2027-02-28');
    expect(get(plan, 'release-week').idealDate).toBe('2027-03-02');
    checkContract(plan, t, '2026-12-01');
  });

  it('R = 2028-03-01 (leap year): R-1 hard deadlines land on 2028-02-29', () => {
    const t = track({ releaseDate: '2028-03-01' });
    const plan = buildTimeline(t, '2027-12-01');
    expect(get(plan, 'presave-reminder-2').hardDeadline).toBe('2028-02-29');
    expect(get(plan, 'presave-reminder-3').idealDate).toBe('2028-02-28');
    expect(get(plan, 'spotify-pitch').idealDate).toBe('2028-02-09');
    expect(get(plan, 'recap').idealDate).toBe('2028-03-29');
    expect(plan.runway.daysToRelease).toBe(91);
    checkContract(plan, t, '2027-12-01');
  });

  it('R = 2028-03-21: spotify-pitch lands on the leap day', () => {
    const plan = buildTimeline(track({ releaseDate: '2028-03-21' }), '2027-12-01');
    expect(get(plan, 'spotify-pitch').idealDate).toBe('2028-02-29');
  });

  it('R = 2027-01-08 (crosses the year boundary)', () => {
    const t = track({ releaseDate: '2027-01-08' });
    const plan = buildTimeline(t, '2026-10-01');
    expect(get(plan, 'spotify-pitch').idealDate).toBe('2026-12-18');
    expect(get(plan, 'upload').idealDate).toBe('2026-12-11');
    expect(get(plan, 'plan').idealDate).toBe('2026-11-13');
    expect(get(plan, 'recap').idealDate).toBe('2027-02-05');
    checkContract(plan, t, '2026-10-01');
  });

  it('R = 2027-01-08 with today 2026-12-11 (R-28) straddling the year', () => {
    const t = track({ releaseDate: '2027-01-08' });
    const plan = buildTimeline(t, '2026-12-11');
    expect(plan.runway.daysToRelease).toBe(28);
    expect(plan.runway.level).toBe('warn');
    expect(get(plan, 'upload').status).toBe('on-track'); // ideal is today
    checkContract(plan, t, '2026-12-11');
  });

  it('US DST week: R = 2027-03-19 (DST starts 2027-03-14)', () => {
    const t = track({ releaseDate: '2027-03-19' });
    const plan = buildTimeline(t, '2027-01-01');
    expect(get(plan, 'presave-reminder-2').idealDate).toBe('2027-03-12');
    expect(get(plan, 'presave-reminder-3').idealDate).toBe('2027-03-17');
    expect(get(plan, 'canvas').idealDate).toBe('2027-03-09');
    checkContract(plan, t, '2027-01-01');
    // runway across the transition
    const p2 = buildTimeline(t, '2027-03-13');
    expect(p2.runway.daysToRelease).toBe(6);
    checkContract(p2, t, '2027-03-13');
  });

  it('EU DST week: R = 2027-04-02 (DST starts 2027-03-28)', () => {
    const t = track({ releaseDate: '2027-04-02' });
    const plan = buildTimeline(t, '2027-01-01');
    expect(get(plan, 'presave-reminder-2').idealDate).toBe('2027-03-26');
    expect(get(plan, 'canvas').idealDate).toBe('2027-03-23');
    checkContract(plan, t, '2027-01-01');
    const p2 = buildTimeline(t, '2027-03-27');
    expect(p2.runway.daysToRelease).toBe(6);
    checkContract(p2, t, '2027-03-27');
  });

  it('US DST end: R = 2027-11-12 (DST ends 2027-11-07)', () => {
    const t = track({ releaseDate: '2027-11-12' });
    const plan = buildTimeline(t, '2027-11-05');
    expect(plan.runway.daysToRelease).toBe(7);
    expect(get(plan, 'release-week').idealDate).toBe('2027-11-13');
    checkContract(plan, t, '2027-11-05');
  });
});

describe('every day from R-60 to R+40 obeys the status rules (DistroKid and Symphonic)', () => {
  it.each(['DistroKid', 'Symphonic', 'LANDR'])('%s', (distributor) => {
    const t = track({ distributor, dsps: [] });
    for (let n = -60; n <= 40; n++) {
      const today = addDays(R, n);
      const plan = buildTimeline(t, today);
      expect(plan.runway.daysToRelease).toBe(0 - n || 0); // avoid -0
      if (n <= 28) checkContract(plan, t, today);
    }
  });
});

describe('long inputs', () => {
  it('100-character artist and title still produce a valid plan', () => {
    const t = track({ artist: 'A'.repeat(100), title: 'Ť'.repeat(100), distributor: 'Believe' });
    const plan = buildTimeline(t, '2027-02-20');
    checkContract(plan, t, '2027-02-20');
  });
});

describe('invalid release date (matrix rows 17-18)', () => {
  it.each(['', '2027-02-30', '2027-13-01', '05/03/2027', 'abc'])('%j -> no items, no crash, no NaN', (d) => {
    let plan;
    expect(() => (plan = buildTimeline(track({ releaseDate: d }), '2026-12-11'))).not.toThrow();
    expect(plan.items).toEqual([]);
    expect(JSON.stringify(plan)).not.toMatch(/NaN|Invalid Date/);
  });
});
