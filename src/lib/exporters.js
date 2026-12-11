// Text/Markdown/ICS exporters (pure) plus two small DOM helpers: download() and copyToClipboard().
import { formatLong, offsetLabel, compactDate, todayISO } from './dates.js';
import { PHASES } from '../data/timelineRules.js';
import { PROMO_PHASES } from '../data/promoRules.js';

export const REPO_URL = 'https://github.com/calvincyrusfla/Release-Planner';
export const sourceUrl = (source) => `${REPO_URL}/blob/main/${source}`;

const STATUS_LABEL = { 'on-track': 'On track', asap: 'Do ASAP', missed: 'Missed' };

export function statusLabel(item, today) {
  if (item.id === 'release' && today) {
    if (item.date === today) return 'Today';
    if (item.date < today) return 'Released';
  }
  return STATUS_LABEL[item.status] || item.status;
}

export const phaseLabel = (id) =>
  (PHASES.find((p) => p.id === id) || PROMO_PHASES.find((p) => p.id === id) || { label: id }).label;

/** Lower-case ASCII slug; non-Latin text falls back to its code points so names stay unique. */
export function slugify(s) {
  const base = String(s ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base.slice(0, 60).replace(/-+$/g, '');
}

/** '<artist>-<title>-<kind>.<ext>' slugified, with a fallback when the names have no ASCII. */
export function fileName(track = {}, kind = 'plan', ext = 'txt') {
  const parts = [slugify(track.artist), slugify(track.title), slugify(kind)].filter(Boolean);
  const name = parts.length > 1 ? parts.join('-') : ['release', ...parts].join('-');
  return `${name}.${String(ext).replace(/^\./, '')}`;
}

const heading = (track) => `${track.artist || 'Artist'} – ${track.title || 'Title'}`;
const releaseLine = (track) => (track.releaseDate ? `Release: ${formatLong(track.releaseDate)}` : '');

// ---------- Calendar events ----------

export function timelineToEvents(items = [], track = {}) {
  const slug = slugify(`${track.artist || ''} ${track.title || ''}`) || 'release';
  return items.map((it) => ({
    uid: `${slug}-${it.id}-${compactDate(it.date)}@release-plan-generator`,
    date: it.date,
    summary: `${it.title} (${offsetLabel(it.offset)})`,
    description: [
      it.description,
      it.howTo,
      it.hardDeadline ? `Hard deadline: ${formatLong(it.hardDeadline)}.` : '',
      `Status: ${STATUS_LABEL[it.status] || it.status}.`,
      it.source ? `Source: ${sourceUrl(it.source)}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    categories: ['Release plan', phaseLabel(it.phase)],
  }));
}

export function promoToEvents(days = [], track = {}) {
  const slug = slugify(`${track.artist || ''} ${track.title || ''}`) || 'release';
  return days.map((d) => ({
    uid: `${slug}-promo-${compactDate(d.date)}@release-plan-generator`,
    date: d.date,
    summary: `${d.channelLabel || d.channel} ${d.format}: ${d.rest ? 'Stories only' : phaseLabel(d.phase)} (${offsetLabel(d.offset)})`,
    description: [d.idea, d.stories ? `Stories: ${d.stories}` : '', d.caption ? `Caption:\n${d.caption}` : '']
      .filter(Boolean)
      .join('\n\n'),
    categories: ['Promo', phaseLabel(d.phase)],
  }));
}

// ---------- Timeline ----------

function timelineSections(result) {
  const items = result.items || [];
  if (result.mode === 'pre-release') return [{ title: null, items }];
  return [
    { title: 'After release', items: items.filter((i) => i.offset >= 0) },
    { title: 'Before release (for the record)', items: items.filter((i) => i.offset < 0) },
  ];
}

export function timelineToMarkdown(result, track, today = todayISO()) {
  const out = [`# Release timeline: ${heading(track)}`, '', releaseLine(track)];
  if (result.runway && result.runway.message) out.push('', `> ${result.runway.message}`);
  for (const sec of timelineSections(result)) {
    if (sec.title) out.push('', `## ${sec.title}`);
    for (const it of sec.items) {
      out.push(
        '',
        `### ${formatLong(it.date)} (${offsetLabel(it.offset)}): ${it.title}`,
        '',
        `- Phase: ${phaseLabel(it.phase)}`,
        `- Status: ${statusLabel(it, today)}`,
        `- Ideal: ${it.idealDate}${it.hardDeadline ? ` · Hard deadline: ${it.hardDeadline}` : ''}`,
        `- ${it.description}`,
        `- How: ${it.howTo}`,
        `- Source: [${it.source}](${sourceUrl(it.source)})`,
      );
    }
  }
  return `${out.join('\n').trim()}\n`;
}

export function timelineToText(result, track, today = todayISO()) {
  const out = [`RELEASE TIMELINE: ${heading(track)}`, releaseLine(track)];
  if (result.runway && result.runway.message) out.push('', result.runway.message);
  for (const sec of timelineSections(result)) {
    if (sec.title) out.push('', sec.title.toUpperCase());
    for (const it of sec.items) {
      out.push(
        '',
        `${formatLong(it.date)} (${offsetLabel(it.offset)}) - ${it.title} [${statusLabel(it, today)}]`,
        `  Phase: ${phaseLabel(it.phase)}. Ideal ${it.idealDate}${it.hardDeadline ? `, hard deadline ${it.hardDeadline}` : ''}.`,
        `  ${it.description}`,
        `  How: ${it.howTo}`,
        `  Source: ${sourceUrl(it.source)}`,
      );
    }
  }
  return `${out.join('\n').trim()}\n`;
}

// ---------- Promo ----------

function promoHeader(result) {
  if (result.ended) return 'The promo window for this release has ended (it runs to 28 days after release).';
  if (result.skippedBefore) return `Days before ${formatLong(result.skippedBefore)} are in the past and were skipped.`;
  return '';
}

export function promoToMarkdown(result, track) {
  const out = [`# Promo calendar: ${heading(track)}`, '', releaseLine(track)];
  const note = promoHeader(result);
  if (note) out.push('', `> ${note}`);
  let phase = null;
  for (const d of result.days || []) {
    if (d.phase !== phase) {
      phase = d.phase;
      out.push('', `## ${phaseLabel(phase)}`);
    }
    out.push(
      '',
      `### ${formatLong(d.date)} (${offsetLabel(d.offset)})`,
      '',
      `- ${d.channelLabel || d.channel} · ${d.format}${d.rest ? ' (rest day: Stories only)' : ''}`,
      `- Idea: ${d.idea}`,
    );
    if (d.stories) out.push(`- Stories: ${d.stories}`);
    if (d.caption) out.push('- Caption:', '', ...d.caption.split('\n').map((l) => `  > ${l}`));
  }
  return `${out.join('\n').trim()}\n`;
}

export function promoToText(result, track) {
  const out = [`PROMO CALENDAR: ${heading(track)}`, releaseLine(track)];
  const note = promoHeader(result);
  if (note) out.push('', note);
  let phase = null;
  for (const d of result.days || []) {
    if (d.phase !== phase) {
      phase = d.phase;
      out.push('', phaseLabel(phase).toUpperCase());
    }
    out.push(
      '',
      `${formatLong(d.date)} (${offsetLabel(d.offset)}) - ${d.channelLabel || d.channel}, ${d.format}${d.rest ? ' (rest day: Stories only)' : ''}`,
      `  Idea: ${d.idea}`,
    );
    if (d.stories) out.push(`  Stories: ${d.stories}`);
    if (d.caption) out.push('  Caption:', ...d.caption.split('\n').map((l) => `    ${l}`));
  }
  return `${out.join('\n').trim()}\n`;
}

// ---------- Copy ----------

const counterText = (it) => (it.limit ? `${it.count} / ${it.limit} ${it.unit}` : `${it.count} ${it.unit}`);

export function copyToMarkdown(items = [], track = {}) {
  const out = [`# Pitch copy: ${heading(track)}`, '', releaseLine(track)];
  for (const it of items) {
    out.push('', `## ${it.label}`, '', `_${counterText(it)}_`, '', it.text);
  }
  return `${out.join('\n').trim()}\n`;
}

export function copyToText(items = [], track = {}) {
  const out = [`PITCH COPY: ${heading(track)}`, releaseLine(track)];
  for (const it of items) {
    out.push('', `== ${it.label} (${counterText(it)}) ==`, it.text);
  }
  return `${out.join('\n').trim()}\n`;
}

// ---------- DOM helpers ----------

export function download(filename, text, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  return true;
}

export async function copyToClipboard(text) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to execCommand */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
