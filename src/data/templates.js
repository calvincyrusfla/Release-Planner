// Pitch and caption templates for the Release-Plan Generator.
// Owner: copywriter agent (Lyric). Pure functions, no imports.
//
// Sources: knowledge/copywriter/ (pitch-examples.md, caption-style.md, length-limits.md),
// docs/spotify-editorial-pitching.md, docs/playlist-and-blog-pitching.md,
// docs/social-promo-cadence.md.
//
// Rules baked in:
// - Every template reads naturally when optional fields are empty (whole clauses are dropped).
// - No promise of streams or placements, no hype cliches, no links inside the Spotify pitch.
// - One call to action per caption. Max 5 hashtags on Instagram.
// - Each COPY_TEMPLATES entry has `levels`: level 0 is the fullest version, higher levels drop
//   optional clauses in priority order, and the last level also shortens very long artist and
//   title fields and, if it still has to, cuts at a word boundary so it always fits the limit.

// ---------------------------------------------------------------------------
// Limits (mirrors .claude/skills/platform-character-limits/SKILL.md)
// ---------------------------------------------------------------------------

export const LIMITS = {
  spotifyPitch: {
    limit: 500,
    unit: 'chars',
    note: 'unverified: every third-party guide agrees on 500 characters, but no official Spotify page confirms it',
    source: 'docs/spotify-editorial-pitching.md',
  },
  instagramCaption: { limit: 2200, unit: 'chars', note: 'verified', source: 'docs/social-promo-cadence.md' },
  instagramHashtags: {
    limit: 5,
    unit: 'tags',
    note: 'press coverage of the Dec 2025 change; Instagram help page not retrieved',
    source: 'docs/social-promo-cadence.md',
  },
  tiktokCaption: {
    limit: 2200,
    unit: 'chars',
    note: 'safe limit for schedulers and the API (4,000 in the app)',
    source: 'docs/social-promo-cadence.md',
  },
  xPost: { limit: 280, unit: 'chars', note: 'verified (free accounts); X counts every URL as 23', source: 'docs/social-promo-cadence.md' },
  threadsPost: { limit: 500, unit: 'chars', note: 'verified', source: 'docs/social-promo-cadence.md' },
  shortsTitle: { limit: 100, unit: 'chars', note: 'verified', source: 'docs/social-promo-cadence.md' },
  shortsDescription: { limit: 5000, unit: 'chars', note: 'verified', source: 'docs/social-promo-cadence.md' },
  emailSubject: { limit: 60, unit: 'chars', note: 'best practice', source: 'docs/playlist-and-blog-pitching.md' },
  pressEmail: { limit: 200, unit: 'words', note: 'best practice (100-200 words)', source: 'docs/playlist-and-blog-pitching.md' },
  curatorEmail: { limit: 120, unit: 'words', note: 'app heuristic', source: 'docs/playlist-and-blog-pitching.md' },
  shortBio: { limit: 100, unit: 'words', note: 'best practice (50-100 words)', source: 'knowledge/copywriter/' },
};

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const has = (v) =>
  Array.isArray(v) ? v.filter((x) => has(x)).length > 0 : v !== undefined && v !== null && String(v).trim() !== '';
const str = (v) => (has(v) ? String(v).trim() : '');

const countChars = (text) => [...String(text).normalize('NFC')].length;
const countWords = (text) => String(text).trim().split(/\s+/).filter(Boolean).length;
const countUnit = (text, unit) => (unit === 'words' ? countWords(text) : countChars(text));

/** Lower-case a genre/mood but keep acronyms like UK, DnB, EDM. */
function softLower(text) {
  return str(text)
    .split(/(\s+)/)
    .map((w) => ((w.match(/[A-Z]/g) || []).length >= 2 ? w : w.toLowerCase()))
    .join('');
}

function article(word) {
  const w = word.toLowerCase();
  if (/^(eu|uni|use|one|uk)/.test(w)) return 'a';
  return /^[aeiou]/.test(w) ? 'an' : 'a';
}

function listJoin(items) {
  const a = items.filter(has).map((x) => String(x).trim());
  if (a.length <= 1) return a.join('');
  return `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
}

function playlistList(t) {
  return str(t.playlists)
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
}

function dspList(t) {
  return Array.isArray(t.dsps) ? t.dsps.filter(has).map((d) => String(d).trim()) : [];
}

const typeWord = (t) => ({ ep: 'EP', album: 'album' })[t.releaseType] || 'single';
const genre = (t) => softLower(t.genre);
const mood = (t) => softLower(t.mood);
const q = (title) => `"${title}"`;

/** "122 BPM melodic house", "melodic house", "122 BPM" or "". */
function bpmGenre(t) {
  const b = has(t.bpm) ? `${String(t.bpm).trim()} BPM` : '';
  return [b, genre(t)].filter(Boolean).join(' ');
}

/** " with a euphoric, late-night feel" or "". */
function moodClause(t) {
  const m = mood(t);
  return m ? ` with ${article(m)} ${m} feel` : '';
}

const keyClause = (t) => (has(t.key) ? ` in ${str(t.key)}` : '');

/** "122 BPM melodic house in A minor with a euphoric, late-night feel" (pieces optional). */
function soundLine(t, { withKey = true, withMood = true } = {}) {
  const core = bpmGenre(t);
  if (!core) return withMood && mood(t) ? `${article(mood(t))} ${mood(t)} track` : '';
  return `${core}${withKey ? keyClause(t) : ''}${withMood ? moodClause(t) : ''}`;
}

/** Trim every string field so stray spaces never reach the copy. */
function normT(t = {}) {
  const out = {};
  for (const [k, v] of Object.entries(t || {})) out[k] = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : v;
  return out;
}

function normCtx(t, ctx = {}) {
  const c = ctx || {};
  return {
    releaseDateLong: str(c.releaseDateLong) || str(t.releaseDate),
    releaseDateShort: str(c.releaseDateShort) || str(t.releaseDate),
    daysToRelease: Number.isFinite(c.daysToRelease) ? c.daysToRelease : null,
    handle: str(c.handle),
    link: str(c.link),
  };
}

/** "3 days", "tomorrow", "today". */
function daysPhrase(c) {
  const d = c.daysToRelease;
  if (d === null) return 'a few days';
  if (d <= 0) return 'today';
  if (d === 1) return 'tomorrow';
  return `${d} days`;
}

/** '3 days until "Title"' / '"Title" is out tomorrow' / '"Title" is out today'. */
function untilPhrase(t, c) {
  const d = daysPhrase(c);
  if (d === 'today' || d === 'tomorrow') return `${q(t.title)} is out ${d}`;
  return `${cap(d)} until ${q(t.title)}`;
}

/** Shorten a single field at a word boundary (used only by the last fallback level). */
function shortenField(text, max) {
  const s = str(text);
  if (countChars(s) <= max) return s;
  const cut = [...s].slice(0, max).join('');
  const sp = cut.lastIndexOf(' ');
  return `${(sp > max * 0.5 ? cut.slice(0, sp) : cut).replace(/[\s,;:.-]+$/, '')}…`;
}

function shortT(t, max = 32) {
  return { ...t, artist: shortenField(t.artist, max), title: shortenField(t.title, max), label: shortenField(t.label, max) };
}

/** Last-resort cut at a word boundary. */
function hardTruncate(text, limit, unit, ellipsis = true) {
  if (countUnit(text, unit) <= limit) return text;
  if (unit === 'words') {
    const words = text.trim().split(/(\s+)/);
    let out = '';
    let n = 0;
    for (const w of words) {
      if (/^\s+$/.test(w)) {
        out += w;
        continue;
      }
      if (n + 1 > limit) break;
      out += w;
      n += 1;
    }
    return out.trimEnd() + (ellipsis ? '…' : '');
  }
  const room = limit - (ellipsis ? 1 : 0);
  const cut = [...text].slice(0, room).join('');
  const sp = cut.lastIndexOf(' ');
  const base = sp > room * 0.6 ? cut.slice(0, sp) : cut;
  return base.replace(/[\s,;:-]+$/, '') + (ellipsis ? '…' : '');
}

/** Join segments, dropping empties, and tidy whitespace. */
function tidy(text) {
  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/ +([.,;:!?])/g, '$1')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ---------------------------------------------------------------------------
// Hashtags
// ---------------------------------------------------------------------------

function toTag(text) {
  const core = String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();
  return core && core.length <= 30 && !/^\d+$/.test(core) ? `#${core}` : '';
}

/**
 * Hashtags from genre, mood and artist: subgenre first, then #newmusic, artist tag, mood.
 * Returns at most `max` (default 5, the Instagram cap), deduped, no spaces or punctuation.
 */
export function hashtags(t, max = 5) {
  const out = [];
  const push = (tag) => {
    if (tag && !out.includes(tag)) out.push(tag);
  };
  str(t.genre)
    .split(/[\/,|]+/)
    .forEach((g) => push(toTag(g)));
  push('#newmusic');
  push(toTag(t.artist));
  str(t.mood)
    .split(/[,\/|]+/)
    .forEach((m) => push(toTag(m)));
  return out.slice(0, Math.max(0, max));
}

const tagLine = (t, max = 5) => hashtags(t, max).join(' ');

// ---------------------------------------------------------------------------
// Template builder
// ---------------------------------------------------------------------------
//
// build(t, c) returns an array of segments: strings (always kept) or
// { text, drop } where drop = 1, 2, 3 ... is the order in which optional clauses go
// (1 goes first). Level L keeps segments whose drop > L. The last level
// (maxDrop + 1) drops every optional clause, shortens long fields and hard-truncates.

function makeTemplate({ key, label, limitKey, description, maxDrop, build, ellipsis = true }) {
  const { limit, unit } = LIMITS[limitKey];
  const levels = maxDrop + 2;
  const assemble = (t, c, level) =>
    tidy(
      build(t, c)
        .filter((seg) => (typeof seg === 'string' ? true : seg && seg.drop > level))
        .map((seg) => (typeof seg === 'string' ? seg : seg.text))
        .join(''),
    );
  return {
    key,
    label,
    limitKey,
    description,
    levels,
    render(rawT, ctx, level = 0) {
      const t = normT(rawT);
      const c = normCtx(t, ctx);
      const lv = Math.max(0, Math.min(level, levels - 1));
      if (lv < levels - 1) return assemble(t, c, lv);
      const text = assemble(shortT(t), c, maxDrop);
      return hardTruncate(text, limit, unit, ellipsis);
    },
  };
}

const opt = (cond, text, drop) => (cond ? { text, drop } : '');

// ---------------------------------------------------------------------------
// COPY_TEMPLATES (display order)
// ---------------------------------------------------------------------------

export const COPY_TEMPLATES = [
  makeTemplate({
    key: 'spotify-pitch',
    label: 'Spotify for Artists pitch',
    limitKey: 'spotifyPitch',
    description:
      'Paste into the description field of the Spotify for Artists pitch form at least 7 days before release (aim for 21+). Add one concrete line on the story or DJ support if you have it. No links: they are not clickable.',
    maxDrop: 4,
    ellipsis: false,
    build(t, c) {
      const sound = soundLine(t, { withKey: false, withMood: false });
      const pls = playlistList(t).slice(0, 2);
      const socials = [has(t.instagram) && 'Instagram', has(t.tiktok) && 'TikTok', has(t.youtube) && 'YouTube Shorts'].filter(Boolean);
      const budget = Number(String(t.budget ?? '').replace(/[^\d.]/g, '')) > 0;
      const opener = sound
        ? `${q(t.title)} by ${t.artist} is ${sound}`
        : `${q(t.title)} is the new ${typeWord(t)} from ${t.artist}`;
      return [
        opener,
        opt(has(t.key) && sound, ` in ${str(t.key)}`, 3),
        opt(mood(t), moodClause(t), 4),
        '.',
        has(t.label)
          ? ` It comes out ${c.releaseDateLong} on ${str(t.label)}.`
          : ` It comes out ${c.releaseDateLong} as an independent release.`,
        opt(pls.length, ` It should sit comfortably alongside lists like ${listJoin(pls)}.`, 1),
        ' Plan: a pre-save campaign from three weeks out',
        opt(socials.length, `, short-form video on ${listJoin(socials)} through release week`, 2),
        opt(budget, ', a small ad budget behind the pre-save', 2),
        ' and outreach to independent blogs and curators.',
      ];
    },
  }),

  makeTemplate({
    key: 'press-subject',
    label: 'Press email subject',
    limitKey: 'emailSubject',
    description: 'Subject line for the press/blog email. Keeps artist and title up front; under 60 characters so it does not get cut off in the inbox.',
    maxDrop: 2,
    build(t, c) {
      const g = genre(t);
      const d = c.releaseDateShort;
      return [
        `${t.artist} - ${q(t.title)}`,
        opt(d, ' (', 2),
        opt(g && d, `${g}, `, 1),
        opt(d, `out ${d})`, 2),
      ];
    },
  }),

  makeTemplate({
    key: 'press-email',
    label: 'Press / blog email',
    limitKey: 'pressEmail',
    description:
      'Send to one writer at a time around R-28 (niche blogs R-21 to R-14). Replace the bracketed placeholders, keep the private stream near the top, never attach files. Follow up once, after about 7 days, in the same thread.',
    maxDrop: 3,
    build(t, c) {
      const sound = soundLine(t);
      const dsps = dspList(t);
      const contact = [str(t.contactEmail), c.handle, str(t.website)].filter(Boolean).join(' | ');
      return [
        'Hi [Name],\n\n',
        '[One line on a recent piece of theirs you liked.] ',
        `I'd love you to consider my new ${typeWord(t)} ${q(t.title)} for a review or your new-music roundup.\n\n`,
        'Private stream: [private SoundCloud link]\n\n',
        sound ? `It's ${sound}. ` : '',
        opt(true, '[Two sentences on the sound and the story behind it.]', 3),
        '\n\n',
        `Release: ${c.releaseDateLong}`,
        has(t.label) ? ` on ${str(t.label)}` : '',
        opt(has(t.distributor), `, via ${str(t.distributor)}`, 1),
        opt(dsps.length, `, on ${listJoin(dsps)}`, 2),
        '. Artwork, press photos and WAVs are in the EPK: [EPK link]\n\n',
        'Thanks for listening,\n',
        `${t.artist}`,
        contact ? `\n${contact}` : '',
      ];
    },
  }),

  makeTemplate({
    key: 'curator-email',
    label: 'Playlist curator email',
    limitKey: 'curatorEmail',
    description:
      'For independent playlist curators, one track and one playlist per email. Only pitch lists whose recent adds match your subgenre and BPM. One follow-up after about 7 days; never pay for a placement.',
    maxDrop: 2,
    build(t, c) {
      const g = genre(t);
      const pls = playlistList(t).slice(0, 3);
      const sound = soundLine(t, { withKey: false });
      return [
        'Hi [Curator name],\n\n',
        g
          ? `[playlist name] keeps adding ${g}, so I think my new ${typeWord(t)} might fit.\n\n`
          : `I think my new ${typeWord(t)} might fit [playlist name].\n\n`,
        `${q(t.title)} - ${t.artist}\n[Spotify link]\n\n`,
        sound ? `It's ${sound}, out ${c.releaseDateLong}. ` : `It's out ${c.releaseDateLong}. `,
        opt(pls.length, `It sits in the same lane as ${listJoin(pls)}, so it should work next to your recent adds.`, 1),
        '\n\n',
        opt(true, 'No pressure either way. ', 2),
        'Thanks for curating the list.',
        '\n\n',
        `${t.artist}`,
      ];
    },
  }),

  makeTemplate({
    key: 'short-bio',
    label: 'Short bio (third person)',
    limitKey: 'shortBio',
    description:
      'For the EPK, press emails and DSP profiles. Replace the bracketed placeholder with one real highlight (DJ support, press, a live date, a number) or delete it.',
    maxDrop: 3,
    build(t, c) {
      const g = genre(t);
      const m = mood(t);
      const dsps = dspList(t);
      const handle = has(t.instagram) ? str(t.instagram) : c.handle;
      return [
        g
          ? `${t.artist} is an independent artist making ${g}${m ? ` with ${article(m)} ${m} edge` : ''}.`
          : `${t.artist} is an independent electronic artist.`,
        opt(has(t.label), ` Releases come out on ${str(t.label)}.`, 2),
        opt(true, ' [Add one highlight: DJ support, press, a live date or a milestone.]', 3),
        ` The new ${typeWord(t)} ${q(t.title)}`,
        opt(has(t.bpm) || has(t.key), ` (${[has(t.bpm) ? `${str(t.bpm)} BPM` : '', str(t.key)].filter(Boolean).join(', ')})`, 1),
        ` is out ${c.releaseDateLong}`,
        opt(dsps.length, ` on ${listJoin(dsps)}`, 1),
        '.',
        opt(handle, ` Follow ${t.artist} on Instagram at ${handle}.`, 2),
      ];
    },
  }),

  makeTemplate({
    key: 'instagram-caption',
    label: 'Instagram caption (release day)',
    limitKey: 'instagramCaption',
    description: 'Release-day feed post or Reel. Captions are not clickable, so the link goes in your bio. Max 5 hashtags.',
    maxDrop: 2,
    build(t) {
      const sound = soundLine(t, { withKey: false });
      const dsps = dspList(t);
      return [
        `${q(t.title)} is out now.\n\n`,
        sound ? `${sound.charAt(0).toUpperCase()}${sound.slice(1)}.` : '',
        opt(has(t.label), ` Out on ${str(t.label)}.`, 2),
        opt(true, ' Thank you to everyone who pre-saved it.', 1),
        '\n\n',
        dsps.length ? `Listen on ${listJoin(dsps)}: link in bio` : 'Listen now: link in bio',
        '\n\n',
        tagLine(t, 5),
      ];
    },
  }),

  makeTemplate({
    key: 'tiktok-caption',
    label: 'TikTok caption (release day)',
    limitKey: 'tiktokCaption',
    description: 'Keep it to one or two lines; on-screen text carries the hook. From release day, post on the official sound, not "original sound".',
    maxDrop: 1,
    build(t) {
      const sound = soundLine(t, { withKey: false, withMood: false });
      return [
        `${q(t.title)} is out now`,
        opt(sound, `: ${sound}`, 1),
        '. Use the sound and tag me. Link in bio ',
        tagLine(t, 4),
      ];
    },
  }),

  makeTemplate({
    key: 'x-post',
    label: 'X post (release day)',
    limitKey: 'xPost',
    description: 'One idea per post, 0-1 hashtag. Attach the clip natively. X counts any URL as 23 characters.',
    maxDrop: 2,
    build(t, c) {
      const sound = soundLine(t, { withKey: false, withMood: false });
      return [
        `${q(t.title)} is out now`,
        opt(sound, `: ${sound}`, 2),
        opt(has(t.label), ` on ${str(t.label)}`, 1),
        '.',
        ` Listen: ${c.link || '[smart link]'}`,
      ];
    },
  }),

  makeTemplate({
    key: 'threads-post',
    label: 'Threads post (release day)',
    limitKey: 'threadsPost',
    description: 'Conversational, first person, one topic tag.',
    maxDrop: 2,
    build(t, c) {
      const sound = soundLine(t, { withKey: false });
      const g = toTag(str(t.genre).split(/[\/,|]/)[0] || '');
      return [
        `${q(t.title)} is out now.`,
        opt(sound, ` It's ${sound}.`, 2),
        opt(true, ' Thank you to everyone who listened early.', 1),
        ` Listen: ${c.link || '[smart link]'}`,
        g ? ` ${g}` : '',
      ];
    },
  }),

  makeTemplate({
    key: 'shorts-title',
    label: 'YouTube Shorts title (release day)',
    limitKey: 'shortsTitle',
    description: 'Track + format + subgenre, front-loaded in the first 60 characters. Put the smart link, credits and release date in the description.',
    maxDrop: 3,
    build(t) {
      const sound = soundLine(t, { withKey: false, withMood: false });
      return [
        `${t.title}`,
        opt(true, ` - ${t.artist}`, 3),
        ' - out now',
        opt(sound, ` (${sound})`, 2),
        opt(true, ' #shorts', 1),
      ];
    },
  }),
];

// ---------------------------------------------------------------------------
// CAPTIONS for the promo calendar: CAPTIONS[phase][channel] = [fn, fn, fn]
// Each fn is (t, ctx) => string and always fits its channel limit.
// ---------------------------------------------------------------------------

const CHANNEL_LIMITS = {
  instagram: LIMITS.instagramCaption.limit,
  tiktok: LIMITS.tiktokCaption.limit,
  youtube: LIMITS.shortsTitle.limit,
  x: LIMITS.xPost.limit,
  threads: LIMITS.threadsPost.limit,
  email: LIMITS.shortsDescription.limit,
  all: LIMITS.xPost.limit, // "all" is the cross-post version, so it must fit the tightest feed (X)
};

function capped(channel, fn) {
  const limit = CHANNEL_LIMITS[channel];
  return (rawT, ctx) => {
    const t = normT(rawT);
    const c = normCtx(t, ctx);
    let out = tidy(fn(t, c));
    if (countChars(out) <= limit) return out;
    out = tidy(fn(shortT(t), c));
    return countChars(out) <= limit ? out : hardTruncate(out, limit, 'chars');
  };
}

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const sound = (t) => soundLine(t, { withKey: false, withMood: false });
const soundOr = (t, fallback) => sound(t) || fallback;
const link = (c) => c.link || '[smart link]';
const igTags = (t) => `\n\n${tagLine(t, 5)}`;
const ttTags = (t) => ` ${tagLine(t, 4)}`;
const topicTag = (t) => {
  const g = toTag(str(t.genre).split(/[\/,|]/)[0] || '');
  return g ? ` ${g}` : '';
};
const handleFor = (t, c) => (has(t.instagram) ? str(t.instagram) : c.handle);
const genreOr = (t, fallback = 'new music') => genre(t) || fallback;
const tw = typeWord;

function build(phases) {
  const out = {};
  for (const [phase, channels] of Object.entries(phases)) {
    out[phase] = {};
    for (const [channel, fns] of Object.entries(channels)) out[phase][channel] = fns.map((fn) => capped(channel, fn));
  }
  return out;
}

export const CAPTIONS = build({
  // R-42 ... R-29: curiosity without the title. CTA: follow / comment.
  tease: {
    instagram: [
      (t) => `Unreleased. Should this one come out?\n\n${has(t.bpm) ? `${str(t.bpm)} BPM, ` : ''}finished in the studio this week. Comment if you want the full version.${igTags(t)}`,
      (t) => `Something new is coming.${genre(t) ? ` ${cap(genre(t))}${mood(t) ? `, ${mood(t)}` : ''}.` : ''}\n\nFollow so you don't miss it.${igTags(t)}`,
      (t) => `The loop that started it all. Still working on the drop.\n\nWhat would you call this one?${igTags(t)}`,
    ],
    tiktok: [
      (t) => `Unreleased ${genreOr(t, 'ID')}. Should I put this out?${ttTags(t)}`,
      (t) => `Wait for the drop.${has(t.bpm) ? ` ${str(t.bpm)} BPM.` : ''} Follow for the full version.${ttTags(t)}`,
      (t) => `POV: the loop you can't stop playing in the studio${ttTags(t)}`,
    ],
    youtube: [
      (t) => `Unreleased ${genreOr(t, 'track')} ID${has(t.bpm) ? ` (${str(t.bpm)} BPM)` : ''} #shorts`,
      (t) => `Studio session: building a new ${genre(t) ? `${genre(t)} track` : 'track'} #shorts`,
      (t) => `Should I release this? ${cap(genreOr(t, 'new music'))} ID #shorts`,
    ],
    x: [
      (t) => `Finished something new this week.${genre(t) ? ` ${cap(genre(t))}${has(t.bpm) ? `, ${str(t.bpm)} BPM` : ''}.` : ''} More soon.`,
      () => `Studio clip from today. Should this one come out?`,
      () => `New music is close. If you want to hear it first, keep an eye on this account.`,
    ],
    threads: [
      (t) => `Been sitting on this one for a while. ${genre(t) ? `It's ${genre(t)}${mood(t) ? `, ${mood(t)}` : ''}, ` : ''}and it's nearly finished. Would you want to hear the full thing?${topicTag(t)}`,
      () => `Studio update: the drop is done, the breakdown isn't. What do you listen for first in a new track?`,
      (t) => `New ${tw(t)} incoming. No title yet, just this clip. Tell me what it sounds like to you.${topicTag(t)}`,
    ],
    email: [
      (t) => `Subject: Something new from the studio\n\nHi,\n\nI've been working on new music and it's nearly done. You'll be the first to hear when it has a date.\n\n${t.artist}`,
      (t) => `Subject: A first listen\n\nHi,\n\nHere's a short clip of something I've been building${genre(t) ? `: ${genre(t)}` : ''}. Reply and tell me what you think.\n\n${t.artist}`,
      (t) => `Subject: Studio notes\n\nHi,\n\nQuick update: a new ${tw(t)} is close. More news in a couple of weeks.\n\n${t.artist}`,
    ],
    all: [
      () => `New music is nearly finished. Follow along for the first listen.`,
      (t) => `Studio clip from a new ${genreOr(t, 'track')}. Should this one come out?`,
      () => `Working on something new. Comment if you want to hear more.`,
    ],
  },

  // R-28 ... R-22: title, artwork, date. CTA: pre-save.
  announce: {
    instagram: [
      (t, c) => `New ${tw(t)} ${q(t.title)} is out ${c.releaseDateLong}.\n\n${cap(soundOr(t, 'The full story is in the clip'))}${has(t.label) ? `, out on ${str(t.label)}` : ''}.\n\nPre-save now: link in bio${igTags(t)}`,
      (t, c) => `${q(t.title)}. ${c.releaseDateLong}.\n\nThe artwork, the title and the date. Pre-save it and it lands in your library on release day: link in bio${igTags(t)}`,
      (t, c) => `It has a name: ${q(t.title)}, out ${c.releaseDateShort}.${mood(t) ? ` Made for ${mood(t)} moments.` : ''}\n\nPre-save in bio${igTags(t)}`,
    ],
    tiktok: [
      (t, c) => `${q(t.title)} is out ${c.releaseDateShort}. Pre-save in bio${ttTags(t)}`,
      (t, c) => `Finally announcing it: ${q(t.title)}, ${c.releaseDateShort}${sound(t) ? `. ${sound(t)}` : ''}. Pre-save in bio${ttTags(t)}`,
      (t, c) => `POV: you finally finish the track and it has a release date. ${q(t.title)}, ${c.releaseDateShort}${ttTags(t)}`,
    ],
    youtube: [
      (t, c) => `${t.title} - out ${c.releaseDateShort} (${soundOr(t, 'new music')}) #shorts`,
      (t) => `${t.title} - first listen #shorts`,
      (t, c) => `${t.artist} - ${t.title} (out ${c.releaseDateShort})`,
    ],
    x: [
      (t, c) => `New ${tw(t)}: ${q(t.title)}, out ${c.releaseDateLong}.${sound(t) ? ` ${cap(sound(t))}.` : ''} Pre-save: ${link(c)}`,
      (t, c) => `${q(t.title)} has a date: ${c.releaseDateShort}. Pre-save: ${link(c)}`,
      (t, c) => `Artwork and date for ${q(t.title)}. Out ${c.releaseDateShort}${has(t.label) ? ` on ${str(t.label)}` : ''}. Pre-save: ${link(c)}`,
    ],
    threads: [
      (t, c) => `My new ${tw(t)} ${q(t.title)} is out ${c.releaseDateLong}.${sound(t) ? ` It's ${soundLine(t, { withKey: false })}.` : ''} Pre-save it here: ${link(c)}${topicTag(t)}`,
      (t, c) => `Here's the artwork for ${q(t.title)}. Out ${c.releaseDateShort}. What does it make you think of? Pre-save: ${link(c)}${topicTag(t)}`,
      (t, c) => `It's real now: ${q(t.title)}, ${c.releaseDateShort}${has(t.label) ? `, on ${str(t.label)}` : ''}. Pre-save and it'll be in your library on the day: ${link(c)}`,
    ],
    email: [
      (t, c) => `Subject: ${q(t.title)} is out ${c.releaseDateShort}\n\nHi,\n\nMy new ${tw(t)} ${q(t.title)} comes out ${c.releaseDateLong}.${sound(t) ? ` It's ${soundLine(t, { withKey: false })}.` : ''}\n\nPre-save it here: ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: New ${tw(t)}, new date\n\nHi,\n\n${q(t.title)} has a release date: ${c.releaseDateLong}. Pre-save it and it'll be waiting in your library: ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: First look at ${q(t.title)}\n\nHi,\n\nHere's the artwork and a first clip of ${q(t.title)}, out ${c.releaseDateShort}. Pre-save: ${link(c)}\n\nThanks for being here early,\n${t.artist}`,
    ],
    all: [
      (t, c) => `New ${tw(t)} ${q(t.title)} is out ${c.releaseDateShort}. Pre-save: ${link(c)}`,
      (t, c) => `${q(t.title)}: ${c.releaseDateLong}. Pre-save now: ${link(c)}`,
      (t, c) => `Announcing ${q(t.title)}, out ${c.releaseDateShort}${sound(t) ? `. ${cap(sound(t))}` : ''}. Pre-save: ${link(c)}`,
    ],
  },

  // R-21 ... R-1: drive pre-saves.
  presave: {
    instagram: [
      (t, c) => `Pre-save ${q(t.title)} and it lands in your library on ${c.releaseDateShort}.\n\nLink in bio${igTags(t)}`,
      (t) => `How I made the main hook in ${q(t.title)}${has(t.bpm) ? ` (${str(t.bpm)} BPM${has(t.key) ? `, ${str(t.key)}` : ''})` : ''}.\n\nFull track soon. Pre-save in bio${igTags(t)}`,
      (t, c) => `Played ${q(t.title)} out for the first time and watched the room.\n\nOut ${c.releaseDateShort}, pre-save in bio${igTags(t)}`,
    ],
    tiktok: [
      (t, c) => `${q(t.title)} drops ${c.releaseDateShort}. Pre-save in bio${ttTags(t)}`,
      (t) => `Breaking down the drop in ${q(t.title)}${has(t.bpm) ? ` (${str(t.bpm)} BPM)` : ''}. Pre-save in bio${ttTags(t)}`,
      (t) => `Duet this with your reaction to the drop. ${q(t.title)}, pre-save in bio${ttTags(t)}`,
    ],
    youtube: [
      (t) => `How I made ${t.title}${has(t.bpm) ? ` (${str(t.bpm)} BPM ${genreOr(t, '')})`.replace(' )', ')') : ''} #shorts`,
      (t) => `${t.title} - the drop #shorts`,
      (t, c) => `${t.title} - crowd reaction (out ${c.releaseDateShort}) #shorts`,
    ],
    x: [
      (t, c) => `${q(t.title)} is out ${c.releaseDateShort}. Pre-save and it'll be in your library on the day: ${link(c)}`,
      (t, c) => `Studio breakdown of ${q(t.title)}${has(t.bpm) ? `, ${str(t.bpm)} BPM` : ''}. Pre-save: ${link(c)}`,
      (t, c) => `Played ${q(t.title)} out last weekend. Out ${c.releaseDateShort}. Pre-save: ${link(c)}`,
    ],
    threads: [
      (t, c) => `Quick one: if you want ${q(t.title)} in your library the second it's out on ${c.releaseDateShort}, the pre-save is here: ${link(c)}${topicTag(t)}`,
      (t, c) => `The part of ${q(t.title)} I'm proudest of is the breakdown. Hear the whole thing on ${c.releaseDateShort}. Pre-save: ${link(c)}`,
      (t, c) => `Testing ${q(t.title)} in DJ sets before it's out. So far so good. Pre-save: ${link(c)}${topicTag(t)}`,
    ],
    email: [
      (t, c) => `Subject: Pre-save ${q(t.title)}\n\nHi,\n\n${q(t.title)} is out ${c.releaseDateLong}. Pre-save it and it'll appear in your library on the day: ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: The story behind ${q(t.title)}\n\nHi,\n\nA few notes on how ${q(t.title)} came together${has(t.bpm) ? ` (${str(t.bpm)} BPM${has(t.key) ? `, ${str(t.key)}` : ''})` : ''}. [Two lines on the story.]\n\nOut ${c.releaseDateShort}. Pre-save: ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: Two weeks to go\n\nHi,\n\n${q(t.title)} is nearly here. If you haven't already, the pre-save is here: ${link(c)}\n\nThank you,\n${t.artist}`,
    ],
    all: [
      (t, c) => `Pre-save ${q(t.title)}, out ${c.releaseDateShort}: ${link(c)}`,
      (t, c) => `${q(t.title)} lands ${c.releaseDateShort}. Pre-save: ${link(c)}`,
      (t, c) => `Breaking down ${q(t.title)} before it's out. Pre-save: ${link(c)}`,
    ],
  },

  // R-7, R-3, R-1: countdowns using ctx.daysToRelease.
  countdown: {
    instagram: [
      (t, c) => `${cap(daysPhrase(c))}${daysPhrase(c).endsWith('days') ? ' to go' : ''}. ${q(t.title)} is out ${c.releaseDateShort}.\n\nPre-save in bio${igTags(t)}`,
      (t, c) => `${q(t.title)}: ${daysPhrase(c) === 'tomorrow' ? 'out tomorrow' : `${daysPhrase(c)} left`}.\n\nPre-save now and it lands in your library on the day: link in bio${igTags(t)}`,
      (t, c) => `Counting down: ${untilPhrase(t, c).replace(/^./, (m) => m.toLowerCase())}.${sound(t) ? ` ${cap(sound(t))}.` : ''}\n\nPre-save in bio${igTags(t)}`,
    ],
    tiktok: [
      (t, c) => `${untilPhrase(t, c)}. Pre-save in bio${ttTags(t)}`,
      (t, c) => `${q(t.title)} countdown: ${daysPhrase(c)}${ttTags(t)}`,
      (t, c) => `${daysPhrase(c) === 'tomorrow' ? 'Out tomorrow' : `${cap(daysPhrase(c))} left`}. Here's the drop one more time${ttTags(t)}`,
    ],
    youtube: [
      (t, c) => `${t.title} - ${daysPhrase(c) === 'tomorrow' ? 'out tomorrow' : `${daysPhrase(c)} to go`} #shorts`,
      (t, c) => `${daysPhrase(c) === 'tomorrow' ? 'Tomorrow' : cap(daysPhrase(c))}: ${t.title} by ${t.artist} #shorts`,
      (t, c) => `${t.title} countdown (${c.releaseDateShort}) #shorts`,
    ],
    x: [
      (t, c) => `${untilPhrase(t, c)}. Pre-save: ${link(c)}`,
      (t, c) => `${q(t.title)}: ${daysPhrase(c) === 'tomorrow' ? 'out tomorrow' : `${daysPhrase(c)} to go`}. ${link(c)}`,
      (t, c) => `${untilPhrase(t, c)} (${c.releaseDateShort}). Last chance to pre-save: ${link(c)}`,
    ],
    threads: [
      (t, c) => `${untilPhrase(t, c)}. Pre-save here if you haven't yet: ${link(c)}${topicTag(t)}`,
      (t, c) => `Not long now. ${untilPhrase(t, c)}, ${c.releaseDateShort}. ${link(c)}`,
      (t, c) => `${untilPhrase(t, c)}. Which part are you waiting for? ${link(c)}`,
    ],
    email: [
      (t, c) => `Subject: ${untilPhrase(t, c)}\n\nHi,\n\n${q(t.title)} is out ${c.releaseDateLong}. Pre-save: ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: ${q(t.title)}: ${daysPhrase(c) === 'tomorrow' ? 'out tomorrow' : `${daysPhrase(c)} to go`}\n\nHi,\n\nQuick reminder: the pre-save for ${q(t.title)} is here: ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: Almost here\n\nHi,\n\n${untilPhrase(t, c)}. Thank you for following along.\n\nPre-save: ${link(c)}\n\n${t.artist}`,
    ],
    all: [
      (t, c) => `${untilPhrase(t, c)}. Pre-save: ${link(c)}`,
      (t, c) => `Countdown to ${q(t.title)}: ${daysPhrase(c)}. ${link(c)}`,
      (t, c) => `${untilPhrase(t, c)}, ${c.releaseDateShort}.`,
    ],
  },

  // Release day (R).
  release: {
    instagram: [
      (t) => `${q(t.title)} is out now.\n\n${sound(t) ? `${cap(soundLine(t, { withKey: false }))}. ` : ''}Thank you to everyone who pre-saved it.\n\nListen: link in bio${igTags(t)}`,
      (t) => `Out now everywhere: ${q(t.title)}${dspList(t).length ? ` on ${listJoin(dspList(t))}` : ''}.\n\nLink in bio${igTags(t)}`,
      (t) => `It's out. ${q(t.title)}${has(t.label) ? `, on ${str(t.label)}` : ''}.\n\nAdd it to a playlist: link in bio${igTags(t)}`,
    ],
    tiktok: [
      (t) => `${q(t.title)} is out now. Use the sound and tag me${ttTags(t)}`,
      (t) => `Out now: ${q(t.title)}${sound(t) ? `, ${sound(t)}` : ''}. Link in bio${ttTags(t)}`,
      (t) => `Release day. Show me where you're playing ${q(t.title)}${ttTags(t)}`,
    ],
    youtube: [
      (t) => `${t.title} - out now (${soundOr(t, 'new music')}) #shorts`,
      (t) => `${t.artist} - ${t.title} (out now)`,
      (t) => `${t.title} is out - the drop #shorts`,
    ],
    x: [
      (t, c) => `${q(t.title)} is out now${sound(t) ? `: ${sound(t)}` : ''}. Listen: ${link(c)}`,
      (t, c) => `Out now: ${q(t.title)}${has(t.label) ? ` on ${str(t.label)}` : ''}. ${link(c)}`,
      (t, c) => `Release day. ${q(t.title)} is everywhere now. Thank you for the pre-saves. ${link(c)}`,
    ],
    threads: [
      (t, c) => `${q(t.title)} is out now.${sound(t) ? ` It's ${soundLine(t, { withKey: false })}.` : ''} Thank you to everyone who pre-saved it. Listen: ${link(c)}${topicTag(t)}`,
      (t, c) => `Release day. ${q(t.title)} is out everywhere. Tell me where you're listening from. ${link(c)}`,
      (t, c) => `It's out: ${q(t.title)}${has(t.label) ? ` on ${str(t.label)}` : ''}. If it lands with you, add it to a playlist. ${link(c)}${topicTag(t)}`,
    ],
    email: [
      (t, c) => `Subject: ${q(t.title)} is out now\n\nHi,\n\n${q(t.title)} is out today${dspList(t).length ? ` on ${listJoin(dspList(t))}` : ''}. Listen here: ${link(c)}\n\nThank you for the support,\n${t.artist}`,
      (t, c) => `Subject: Out today\n\nHi,\n\nRelease day for ${q(t.title)}.${sound(t) ? ` It's ${soundLine(t, { withKey: false })}.` : ''} ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: It's here\n\nHi,\n\n${q(t.title)} is out. If you like it, adding it to a playlist helps a lot: ${link(c)}\n\n${t.artist}`,
    ],
    all: [
      (t, c) => `${q(t.title)} is out now. ${link(c)}`,
      (t, c) => `Out now: ${q(t.title)}${sound(t) ? `, ${sound(t)}` : ''}. ${link(c)}`,
      (t, c) => `Release day: ${q(t.title)}. Thank you for the pre-saves. ${link(c)}`,
    ],
  },

  // R+1 ... R+7.
  releaseWeek: {
    instagram: [
      (t) => `${q(t.title)} has been out for a few days. Thank you for every message and every share.\n\nListen: link in bio${igTags(t)}`,
      (t) => `Your videos with ${q(t.title)} are the best part of this week. Keep tagging me.\n\nLink in bio${igTags(t)}`,
      (t) => `First time playing ${q(t.title)} out since release.\n\nAdd it to your playlist: link in bio${igTags(t)}`,
    ],
    tiktok: [
      (t) => `Reacting to your videos with ${q(t.title)}${ttTags(t)}`,
      (t) => `${q(t.title)} is out. Use the sound and I'll share my favourites${ttTags(t)}`,
      (t) => `The drop in ${q(t.title)}, crowd version${ttTags(t)}`,
    ],
    youtube: [
      (t) => `${t.title} - crowd reaction #shorts`,
      (t) => `${t.title} - how the drop was made #shorts`,
      (t) => `${t.title} live in a DJ set #shorts`,
    ],
    x: [
      (t, c) => `Thank you for a good first week with ${q(t.title)}. ${link(c)}`,
      (t, c) => `If ${q(t.title)} is on your playlist, thank you. ${link(c)}`,
      (t, c) => `${q(t.title)} in a club for the first time since release. ${link(c)}`,
    ],
    threads: [
      (t, c) => `A few days in with ${q(t.title)}. Reading every message, thank you. ${link(c)}`,
      (t, c) => `What's your favourite moment in ${q(t.title)}? Mine is the breakdown. ${link(c)}${topicTag(t)}`,
      (t, c) => `Played ${q(t.title)} out this week and it felt right. If it's on your playlist, thank you. ${link(c)}`,
    ],
    email: [
      (t, c) => `Subject: Thank you\n\nHi,\n\nThank you for listening to ${q(t.title)} this week. If you haven't yet: ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: ${q(t.title)}, one week in\n\nHi,\n\nA quick thank you for all the messages about ${q(t.title)}. Adding it to a playlist helps more than you'd think: ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: Behind ${q(t.title)}\n\nHi,\n\nNow it's out, here's a short clip of how it was made. ${link(c)}\n\n${t.artist}`,
    ],
    all: [
      (t, c) => `Thank you for a good first week with ${q(t.title)}. ${link(c)}`,
      (t, c) => `${q(t.title)} is out now. Add it to your playlist: ${link(c)}`,
      (t) => `Your videos with ${q(t.title)} made my week. Keep tagging me.`,
    ],
  },

  // R+8 ... R+28: long tail.
  sustain: {
    instagram: [
      (t) => `DJ support for ${q(t.title)} so far. Thank you to everyone playing it.\n\nListen: link in bio${igTags(t)}`,
      (t) => `Breaking down the sound design in ${q(t.title)}${has(t.bpm) ? ` (${str(t.bpm)} BPM)` : ''}.\n\nFull track: link in bio${igTags(t)}`,
      (t) => `${q(t.title)} from the crowd's side.\n\nAdd it to your playlist: link in bio${igTags(t)}`,
    ],
    tiktok: [
      (t) => `How I made the bassline in ${q(t.title)}${ttTags(t)}`,
      (t) => `${q(t.title)}: how it started vs how it's going${ttTags(t)}`,
      (t) => `DJs who've played ${q(t.title)} so far. Thank you${ttTags(t)}`,
    ],
    youtube: [
      (t) => `${t.title} - sound design breakdown #shorts`,
      (t) => `${t.title} - how it started vs how it's going #shorts`,
      (t) => `${t.artist} - ${t.title} (live)`,
    ],
    x: [
      (t, c) => `Thank you to every DJ who has played ${q(t.title)} so far. ${link(c)}`,
      (t, c) => `Sound design notes on ${q(t.title)}, in the clip. ${link(c)}`,
      (t, c) => `If you've played ${q(t.title)} in a set, send me the clip. ${link(c)}`,
    ],
    threads: [
      (t, c) => `A few weeks on from ${q(t.title)}. If you've played it in a set, send me the clip. ${link(c)}${topicTag(t)}`,
      (t) => `Should I make an extended or VIP version of ${q(t.title)}? Honest answers only.`,
      (t, c) => `Here's how the main sound in ${q(t.title)} was built. Full track: ${link(c)}`,
    ],
    email: [
      (t, c) => `Subject: Where ${q(t.title)} has been\n\nHi,\n\nA few weeks on, here's where ${q(t.title)} has been played. Thank you for being part of it. ${link(c)}\n\n${t.artist}`,
      (t, c) => `Subject: How ${q(t.title)} was made\n\nHi,\n\nA short breakdown of the sound design, for anyone curious. ${link(c)}\n\n${t.artist}`,
      (t) => `Subject: What next?\n\nHi,\n\nThank you for the support on ${q(t.title)}. Reply and tell me what you'd like to hear next.\n\n${t.artist}`,
    ],
    all: [
      (t, c) => `Thank you to every DJ playing ${q(t.title)}. ${link(c)}`,
      (t, c) => `${q(t.title)}: sound design breakdown. ${link(c)}`,
      (t, c) => `Add ${q(t.title)} to your playlist: ${link(c)}`,
    ],
  },
});

// Exposed for the UI counters and tests.
export const count = { chars: countChars, words: countWords, unit: countUnit };
