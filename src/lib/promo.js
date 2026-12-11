// Promo calendar builder. Pure function of (track, today, { captions }).
// Rules: .claude/skills/promo-calendar-planning/SKILL.md, data: src/data/promoRules.js.
import { PROMO_PHASES, FIXED_DAYS, CHANNELS, PROMO_WINDOW } from '../data/promoRules.js';
import { addDays, diffDays, isValidISODate, formatLong, formatShort } from './dates.js';

export const SOCIAL_CHANNELS = ['instagram', 'tiktok', 'youtube', 'x'];
const CHANNEL_ORDER = Object.keys(CHANNELS);

const str = (v) => (v === undefined || v === null ? '' : String(v).trim());

/** Social channels the user gave a handle for. */
export function availableSocials(track = {}) {
  return SOCIAL_CHANNELS.filter((c) => str(track[c]) !== '');
}

/**
 * If the user gave at least one social handle, a social channel without a handle moves to the
 * next channel (in CHANNELS order, wrapping) that they have or that is always allowed.
 */
export function substituteChannel(channel, track = {}) {
  const have = availableSocials(track);
  if (have.length === 0 || !SOCIAL_CHANNELS.includes(channel) || have.includes(channel)) return channel;
  const allowed = (c) => !SOCIAL_CHANNELS.includes(c) || have.includes(c);
  const start = CHANNEL_ORDER.indexOf(channel);
  for (let i = 1; i < CHANNEL_ORDER.length; i += 1) {
    const c = CHANNEL_ORDER[(start + i) % CHANNEL_ORDER.length];
    if (allowed(c)) return c;
  }
  return channel;
}

/** Pick a format the new channel supports, close to the original one. */
function formatFor(channel, format) {
  const formats = (CHANNELS[channel] && CHANNELS[channel].formats) || [];
  if (formats.includes(format) || format === 'Story') return format;
  if (/carousel/i.test(format)) {
    const c = formats.find((f) => /carousel/i.test(f));
    if (c) return c;
  }
  if (/reel|video|short/i.test(format)) {
    const v = formats.find((f) => /reel|video|short/i.test(f));
    if (v) return v;
  }
  return formats[0] || format;
}

/** First channel for a Stories-only rest day. */
function storyChannel(track) {
  const have = availableSocials(track);
  if (have.length === 0 || have.includes('instagram')) return 'instagram';
  return have.find((c) => c === 'tiktok') || have[0];
}

/** Fill idea placeholders; clauses around empty optional values are dropped. */
export function fillIdea(text, track = {}) {
  if (!text) return '';
  const vars = {
    artist: str(track.artist),
    title: str(track.title),
    genre: str(track.genre),
    bpm: str(track.bpm),
    key: str(track.key),
    releaseDate: isValidISODate(track.releaseDate) ? formatShort(track.releaseDate) : '',
  };
  let out = String(text);
  if (!vars.bpm) out = out.replace(/,?\s*\{bpm\}\s*BPM/g, '').replace(/\(\s*\{bpm\}\s*\)/g, '');
  if (!vars.key) out = out.replace(/\s+in\s+\{key\}/g, '');
  if (!vars.genre) out = out.replace(/\{genre\}\s*/g, '');
  if (!vars.releaseDate) out = out.replace(/\s*(out|to)\s+\{releaseDate\}/g, '');
  out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return out
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/,([.;:!?])/g, '$1')
    .replace(/\(\s*\)/g, '')
    .trim();
}

function phaseFor(offset) {
  return PROMO_PHASES.find((p) => offset >= p.start && offset <= p.end) || null;
}

/**
 * buildPromo(track, today, { captions }) -> { days, skippedBefore, ended }
 * days: [{ date, offset, phase, channel, channelLabel, format, idea, captionKey, caption,
 *          stories, rest, fixed, source }]
 */
export function buildPromo(track, today, { captions } = {}) {
  if (!track || !isValidISODate(track.releaseDate) || !isValidISODate(today)) {
    return { days: [], skippedBefore: null, ended: false, error: 'invalid-date' };
  }
  const R = track.releaseDate;
  const todayOffset = diffDays(R, today); // offset of today relative to R
  if (todayOffset > PROMO_WINDOW.end) return { days: [], skippedBefore: null, ended: true };

  const firstOffset = Math.max(PROMO_WINDOW.start, todayOffset);
  const skippedBefore = firstOffset > PROMO_WINDOW.start ? addDays(R, firstOffset) : null;
  const announce = FIXED_DAYS.find((f) => f.captionKey === 'announce');
  const lateAnnounce = announce && todayOffset > announce.offset && todayOffset < 0;

  const days = [];
  for (let offset = firstOffset; offset <= PROMO_WINDOW.end; offset += 1) {
    const phase = phaseFor(offset);
    if (!phase) continue;
    const dayIndex = offset - phase.start;
    let fixed = FIXED_DAYS.find((f) => f.offset === offset) || null;
    if (lateAnnounce && offset === todayOffset) fixed = { ...announce, offset };

    let channel;
    let format;
    let idea;
    let captionKey;
    let rest = false;
    let source = phase.source;

    if (fixed) {
      channel = substituteChannel(fixed.channel, track);
      format = channel === fixed.channel ? fixed.format : formatFor(channel, fixed.format);
      idea = fixed.idea;
      captionKey = fixed.captionKey;
      source = fixed.source || source;
    } else {
      const slot = phase.weeklyPattern[dayIndex % phase.weeklyPattern.length];
      captionKey = phase.captionKey;
      if (slot) {
        channel = substituteChannel(slot.channel, track);
        format = channel === slot.channel ? slot.format : formatFor(channel, slot.format);
        idea = phase.ideas[dayIndex % phase.ideas.length];
      } else {
        rest = true;
        channel = storyChannel(track);
        format = 'Story';
        idea = phase.stories;
      }
    }

    const date = addDays(R, offset);
    let caption = '';
    const variants = captions && captions[captionKey] && captions[captionKey][channel];
    if (Array.isArray(variants) && variants.length) {
      const variant = (offset - PROMO_WINDOW.start) % variants.length;
      const ctx = {
        releaseDateLong: formatLong(R),
        releaseDateShort: formatShort(R),
        daysToRelease: -offset,
        handle: '',
        link: str(track.website),
      };
      const h = availableSocials(track)[0];
      if (h) ctx.handle = `@${str(track[h]).replace(/^@/, '')}`;
      try {
        caption = String(variants[variant](track, ctx) ?? '');
      } catch {
        caption = '';
      }
    }

    days.push({
      date,
      offset,
      phase: phase.id,
      channel,
      channelLabel: (CHANNELS[channel] && CHANNELS[channel].label) || channel,
      format,
      idea: fillIdea(idea, track),
      captionKey,
      caption,
      stories: rest ? '' : fillIdea(phase.stories, track),
      rest,
      fixed: !!fixed,
      source,
    });
  }
  return { days, skippedBefore, ended: false };
}
