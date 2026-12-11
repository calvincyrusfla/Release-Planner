// Quick smoke run of the pure builders (not a test). Usage: node scripts/smoke.mjs [today] [releaseDate]
import { buildTimeline } from '../src/lib/timeline.js';
import { buildPromo } from '../src/lib/promo.js';
import { buildCopy } from '../src/lib/copy.js';
import { CAPTIONS } from '../src/data/templates.js';
import { EXAMPLE_TRACK, normalizeTrack, validateTrack } from '../src/lib/validate.js';
import { toICS } from '../src/lib/ics.js';
import { timelineToEvents, promoToEvents, fileName } from '../src/lib/exporters.js';
import { offsetLabel } from '../src/lib/dates.js';

const today = process.argv[2] || '2026-12-11';
const releaseDate = process.argv[3] || '2027-03-05';
const raw = { ...EXAMPLE_TRACK, releaseDate };
const v = validateTrack(raw);
if (!v.valid) throw new Error(`Example track invalid: ${JSON.stringify(v.errors)}`);
const track = normalizeTrack(raw);
console.log(`Track: ${track.artist} - ${track.title} · R=${releaseDate} · today=${today} · ${track.distributor}`);

const tl = buildTimeline(track, today);
console.log(`\nTIMELINE  mode=${tl.mode}  runway=${tl.runway.level} (${tl.runway.daysToRelease} days)  items=${tl.items.length}`);
for (const i of tl.items) {
  console.log(`  ${i.date}  ${offsetLabel(i.offset).padEnd(5)} ${i.id.padEnd(19)} ${i.status.padEnd(8)} hard=${i.hardDeadline ?? '-'}`);
}

const pr = buildPromo(track, today, { captions: CAPTIONS });
const byPhase = {};
for (const d of pr.days) byPhase[d.phase] = (byPhase[d.phase] || 0) + 1;
const byChannel = {};
for (const d of pr.days) byChannel[d.channel] = (byChannel[d.channel] || 0) + 1;
console.log(`\nPROMO  days=${pr.days.length}  skippedBefore=${pr.skippedBefore}  ended=${pr.ended}`);
console.log('  phases:', byPhase);
console.log('  channels:', byChannel);
console.log('  rest days:', pr.days.filter((d) => d.rest).length, ' empty captions:', pr.days.filter((d) => !d.caption).length);
for (const d of pr.days.filter((x) => x.fixed)) console.log(`  fixed ${offsetLabel(d.offset).padEnd(5)} ${d.channel}/${d.format}: ${d.idea}`);

const copy = buildCopy(track, today);
console.log('\nCOPY');
for (const c of copy) {
  const flag = c.limit !== null && c.count > c.limit ? ' OVER' : '';
  console.log(`  ${c.key.padEnd(18)} ${String(c.count).padStart(4)} / ${c.limit} ${c.unit}${c.truncated ? ' (truncated)' : ''}${flag}`);
}

const ics = toICS(timelineToEvents(tl.items, track), { calName: 'smoke' });
const icsPromo = toICS(promoToEvents(pr.days, track), { calName: 'smoke promo' });
const maxOctets = Math.max(...(ics + icsPromo).split('\r\n').map((l) => Buffer.byteLength(l)));
console.log(`\nICS  timeline events=${(ics.match(/BEGIN:VEVENT/g) || []).length}  promo events=${(icsPromo.match(/BEGIN:VEVENT/g) || []).length}  max line octets=${maxOctets}`);
console.log(`     files: ${fileName(track, 'timeline', 'ics')}, ${fileName(track, 'promo', 'ics')}`);
