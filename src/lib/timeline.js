// Release timeline builder. Pure function of (track, today).
// Rules: .claude/skills/release-timeline-rules/SKILL.md, data: src/data/timelineRules.js.
import {
  MILESTONES,
  ASSET_BUFFER_DAYS,
  RUNWAY,
  RUNWAY_MESSAGES,
  MISSED_ADVICE,
  getDistributorLeadTime,
} from '../data/timelineRules.js';
import { addDays, diffDays, isValidISODate, formatLong } from './dates.js';
import { PROMO_WINDOW } from '../data/promoRules.js';

const STORE_DSPS = ['Beatport', 'Traxsource'];

/** Replace {artist} {title} {distributor} {genre} ... with track values. */
export function fillPlaceholders(text, vars) {
  if (!text) return '';
  return String(text).replace(/\{(\w+)\}/g, (m, k) =>
    Object.prototype.hasOwnProperty.call(vars, k) && vars[k] !== null && vars[k] !== undefined
      ? String(vars[k])
      : m,
  );
}

/** Does a milestone's `when` condition match the track? Empty dsps = all DSPs selected. */
export function milestoneApplies(m, track) {
  const w = m.when;
  if (!w) return true;
  const dsps = Array.isArray(track.dsps) ? track.dsps : [];
  const rt = track.releaseType || 'single';
  if (w.dsps && dsps.length > 0 && !w.dsps.some((d) => dsps.includes(d))) return false;
  if (w.releaseTypes && !w.releaseTypes.includes(rt)) return false;
  if (w.notReleaseTypes && w.notReleaseTypes.includes(rt)) return false;
  return true;
}

/** Status per the skill: on-track / asap / missed. */
export function statusFor({ id, offset, idealDate, hardDeadline }, releaseDate, today) {
  const afterRelease = diffDays(releaseDate, today) > 0;
  if (id === 'release' || offset === 0) {
    // Release day is never "missed": the UI shows "Released" once it has passed.
    if (diffDays(today, idealDate) >= 0 || afterRelease) return 'on-track';
  }
  if (afterRelease && offset < 0) return 'missed';
  if (diffDays(today, idealDate) >= 0) return 'on-track';
  if (hardDeadline === null) return 'asap';
  return diffDays(today, hardDeadline) >= 0 ? 'asap' : 'missed';
}

/** Runway level and banner message. */
export function runwayFor(track, today) {
  const R = track.releaseDate;
  const daysToRelease = diffDays(today, R);
  const lead = getDistributorLeadTime(track.distributor);
  const distributor = track.distributor || 'your distributor';
  let level;
  let message;
  if (daysToRelease < -PROMO_WINDOW.end) {
    level = 'ended';
    message = `This release came out on ${formatLong(R)}. The ${PROMO_WINDOW.end}-day post-release window ended on ${formatLong(
      addDays(R, PROMO_WINDOW.end),
    )}, so this plan is kept for the record only. Plan your next release at least 6 weeks out.`;
  } else if (daysToRelease < 0) {
    level = 'past';
    message = RUNWAY_MESSAGES.past;
  } else if (daysToRelease < RUNWAY.criticalDays) {
    level = 'critical';
    message = `${fillPlaceholders(RUNWAY_MESSAGES.critical, { distributor })} ${distributor} needs at least ${lead.min} days (ideal ${lead.ideal}).`;
  } else if (daysToRelease < RUNWAY.warnDays) {
    level = 'warn';
    message = RUNWAY_MESSAGES.warn;
  } else {
    level = 'ok';
    message = '';
  }
  return { daysToRelease, level, message };
}

/**
 * buildTimeline(track, today) -> { items, runway, mode }
 * items: [{ id, title, phase, date, idealDate, hardDeadline, status, description, howTo, source,
 *           offset, hardOffset, missedAdvice, verified }]
 */
export function buildTimeline(track, today) {
  if (!track || !isValidISODate(track.releaseDate) || !isValidISODate(today)) {
    return { items: [], runway: null, mode: 'pre-release', error: 'invalid-date' };
  }
  const R = track.releaseDate;
  const lead = getDistributorLeadTime(track.distributor);
  const dsps = Array.isArray(track.dsps) ? track.dsps : [];
  const vars = {
    artist: track.artist ?? '',
    title: track.title ?? '',
    distributor: track.distributor || 'your distributor',
    genre: track.genre ?? '',
  };

  const uploadOffset = -lead.ideal;
  const uploadHard = -lead.min;

  const items = MILESTONES.filter((m) => milestoneApplies(m, track)).map((m, index) => {
    let offset = m.offset;
    let hardOffset = m.hardDeadline;
    let howTo = m.howTo || '';

    if (m.distributorDependent || m.id === 'upload') {
      offset = uploadOffset;
      hardOffset = uploadHard;
      howTo = [howTo, lead.note].filter(Boolean).join(' ');
      if (lead.verified === false) {
        howTo += ` The ${lead.ideal}/${lead.min}-day lead time used for {distributor} is unverified.`;
      }
      const stores = STORE_DSPS.filter((d) => dsps.includes(d));
      if (stores.length) {
        howTo += ` ${stores.join(' and ')} ${stores.length > 1 ? 'need' : 'needs'} 3–7 business days of store processing, so do not cut it close.`;
      }
    }

    if (m.id === 'master' || m.id === 'artwork') {
      const latest = uploadOffset - ASSET_BUFFER_DAYS;
      if (offset > latest) {
        offset = latest;
        hardOffset = hardOffset === null ? uploadHard : Math.min(hardOffset, uploadHard);
      }
    }

    const idealDate = addDays(R, offset);
    const hardDeadline = hardOffset === null || hardOffset === undefined ? null : addDays(R, hardOffset);
    const status = statusFor({ id: m.id, offset, idealDate, hardDeadline }, R, today);
    const missedAdvice = status === 'missed' && MISSED_ADVICE[m.id] ? fillPlaceholders(MISSED_ADVICE[m.id], vars) : '';
    if (missedAdvice) howTo = `${howTo} If you missed it: ${missedAdvice}`;

    return {
      id: m.id,
      title: fillPlaceholders(m.title, vars),
      phase: m.phase,
      date: status === 'asap' ? today : idealDate,
      idealDate,
      hardDeadline,
      status,
      description: fillPlaceholders(m.description, vars),
      howTo: fillPlaceholders(howTo, vars).trim(),
      source: m.source,
      offset,
      hardOffset: hardOffset ?? null,
      missedAdvice,
      verified: m.verified !== false && !(m.id === 'upload' && lead.verified === false),
      _index: index,
    };
  });

  items.sort((a, b) => diffDays(b.date, a.date) || a.offset - b.offset || a._index - b._index);
  for (const it of items) delete it._index;

  const runway = runwayFor(track, today);
  const mode = runway.level === 'ended' ? 'ended' : runway.level === 'past' ? 'post-release' : 'pre-release';
  return { items, runway, mode };
}
