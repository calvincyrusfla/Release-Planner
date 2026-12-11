// Pitch copy builder: renders COPY_TEMPLATES (copywriter) within LIMITS. Pure.
import { COPY_TEMPLATES, LIMITS } from '../data/templates.js';
import { formatLong, formatShort, diffDays, isValidISODate } from './dates.js';
import { countUnits, fitText } from './limits.js';

/** The handle shown in copy: first of instagram, tiktok, x, youtube (with '@'). */
export function primaryHandle(track = {}) {
  for (const k of ['instagram', 'tiktok', 'x']) {
    const v = String(track[k] ?? '').trim().replace(/^@/, '');
    if (v) return `@${v}`;
  }
  const yt = String(track.youtube ?? '').trim();
  if (yt && !/^https?:/i.test(yt)) return `@${yt.replace(/^@/, '')}`;
  return '';
}

/** Context passed to template render functions. */
export function copyContext(track = {}, today) {
  const R = track.releaseDate;
  const ok = isValidISODate(R);
  return {
    releaseDateLong: ok ? formatLong(R) : '',
    releaseDateShort: ok ? formatShort(R) : '',
    daysToRelease: ok && isValidISODate(today) ? diffDays(today, R) : null,
    handle: primaryHandle(track),
    link: String(track.website ?? '').trim(),
  };
}

/**
 * buildCopy(track, today) -> [{ key, label, text, limit, unit, count, description, source, note,
 *                              truncated, level, tags? }]
 */
export function buildCopy(track, today) {
  const ctx = copyContext(track, today);
  return COPY_TEMPLATES.map((tpl) => {
    const lim = LIMITS[tpl.limitKey] || { limit: null, unit: 'chars' };
    const { text, level, truncated } = fitText(
      (lv) => tpl.render(track, ctx, lv),
      tpl.levels || 1,
      lim.limit,
      lim.unit,
    );
    const item = {
      key: tpl.key,
      label: tpl.label,
      text,
      limit: lim.limit ?? null,
      unit: lim.unit || 'chars',
      count: countUnits(text, lim.unit || 'chars'),
      description: tpl.description || '',
      source: lim.source || '',
      note: lim.note || '',
      level,
      truncated,
    };
    if (tpl.key === 'instagram-caption' && LIMITS.instagramHashtags) {
      item.tags = { count: countUnits(text, 'tags'), limit: LIMITS.instagramHashtags.limit };
    }
    return item;
  });
}
