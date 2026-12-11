// Promo calendar rules — DATA ONLY (owner: music-marketer / Dex).
//
// One plan entry per day from R-42 to R+28 (71 days). Offsets are calendar days from release day R.
// Canonical spec: .claude/skills/promo-calendar-planning/SKILL.md
// Research: docs/social-promo-cadence.md, docs/pre-save-campaigns.md, docs/playlist-and-blog-pitching.md
//
// Engine contract:
//   1. If FIXED_DAYS has an entry for the offset, use it.
//   2. Otherwise find the PROMO_PHASES entry with start <= offset <= end and take
//      weeklyPattern[(offset - phase.start) % 7]. null = rest day (Stories only, label it).
//   3. Every day also gets the phase's `stories` suggestion (Stories are extra, not a feed post).
// Cadence defaults to the low (solo-artist) end of the research ranges.
// Per-channel frequencies for YouTube Shorts, X and Threads are convention (unverified).
// Never suggest paid guaranteed streams, followers or playlist placement.

export const PROMO_SOURCE = 'docs/social-promo-cadence.md';

export const PROMO_WINDOW = { start: -42, end: 28, source: 'docs/social-promo-cadence.md' };

export const CHANNELS = {
  instagram: { label: 'Instagram', formats: ['Reel', 'Carousel', 'Story', 'Feed post'] },
  tiktok: { label: 'TikTok', formats: ['Video', 'Photo carousel', 'Story'] },
  youtube: { label: 'YouTube Shorts', formats: ['Short'] },
  x: { label: 'X', formats: ['Post', 'Thread'] },
  threads: { label: 'Threads', formats: ['Post'] },
  email: { label: 'Email/Newsletter', formats: ['Newsletter'] },
  all: { label: 'All channels', formats: ['Multi-channel post'] },
};

const R = (channel, format) => ({ channel, format });

export const PROMO_PHASES = [
  {
    id: 'tease',
    label: 'Tease',
    start: -42,
    end: -29,
    goal: 'Build curiosity and test hooks without naming the title.',
    captionKey: 'tease',
    // 3 posts/week: TikTok, Instagram, YouTube Shorts.
    weeklyPattern: [
      R('tiktok', 'Video'),
      null,
      R('instagram', 'Reel'),
      null,
      R('youtube', 'Short'),
      null,
      null,
    ],
    ideas: [
      'Drop teaser: play the build-up and cut right before the drop ("part 2?"). 7-20 s, no title yet.',
      'Studio session: DAW screen plus hands on the controller while you tweak the {genre} groove.',
      'Hook A/B test: post a different 10-second snippet of the track and keep the one that performs best as your main clip.',
      'Sound-design breakdown: "how I made this bass" in Serum, Vital or on hardware.',
      'Car or headphone test: "would you play this in your set?"',
      'Before/after: rough demo vs the final {bpm} BPM version.',
      'DJ set clip from the booth where you tested the unreleased track on a crowd.',
      'Gear or live-rig tour with the new track playing underneath.',
    ],
    stories: 'Behind-the-scenes Story: a few seconds of the studio or a poll ("Should I release this?").',
    source: 'docs/social-promo-cadence.md',
  },
  {
    id: 'announce',
    label: 'Announce',
    start: -28,
    end: -22,
    goal: 'Reveal the title, artwork and release date; pin the announce post.',
    captionKey: 'announce',
    // R-28 is a fixed all-channel announce, then 3 more posts this week.
    weeklyPattern: [
      R('instagram', 'Carousel'),
      null,
      R('tiktok', 'Video'),
      null,
      R('instagram', 'Reel'),
      null,
      R('youtube', 'Short'),
    ],
    ideas: [
      'Artwork reveal: slow zoom or glitch transition onto the "{title}" cover.',
      'Behind-the-scenes of the artwork: sketches, photo shoot or design file.',
      'Track info card: "{title}" out {releaseDate}, {bpm} BPM in {key}.',
      'Story of the track: where "{title}" was written and what it means, over the main hook.',
      'Collab post with the vocalist, remixer or label as an Instagram Collab.',
      'Visualizer loop of the drop (reuse it later as the Spotify Canvas).',
      'Repost the best-performing tease clip, now with the title on screen.',
    ],
    stories: 'Story with the artwork and a countdown sticker to {releaseDate}.',
    source: 'docs/social-promo-cadence.md',
  },
  {
    id: 'presave',
    label: 'Pre-save push',
    start: -21,
    end: -1,
    goal: 'Accumulate pre-saves; show DJ support as proof. Keep pure "pre-save now" ads to 1 in 3 posts.',
    captionKey: 'presave',
    // 5 posts/week plus daily Stories with the pre-save link sticker.
    weeklyPattern: [
      R('instagram', 'Reel'),
      R('tiktok', 'Video'),
      null,
      R('youtube', 'Short'),
      R('instagram', 'Carousel'),
      R('tiktok', 'Video'),
      null,
    ],
    ideas: [
      'DJ support proof: Inflyte feedback quotes or a radio first-play screenshot for "{title}".',
      'DJ set clip with crowd reaction to the drop of "{title}".',
      'Synth or sound-design breakdown of the lead in {key}, ending with "pre-save in bio".',
      '"How it started vs how it\'s going": first loop vs final master.',
      'Friends\' or B2B partners\' reactions hearing "{title}" for the first time.',
      'Stem or acapella teaser inviting duets and stitches.',
      'Vinyl, USB or rekordbox-library unboxing with "{title}" on it.',
      'Making a {genre} track in 60 seconds, using the real project.',
    ],
    stories: 'Daily Story with the pre-save link sticker; reshare any DJ support or premiere news.',
    source: 'docs/pre-save-campaigns.md',
  },
  {
    id: 'release',
    label: 'Release week',
    start: 0,
    end: 7,
    goal: 'Day-one streams and saves; get people using the official sound.',
    captionKey: 'releaseWeek',
    // Daily feed posts, rotating channels.
    weeklyPattern: [
      R('all', 'Multi-channel post'),
      R('tiktok', 'Video'),
      R('instagram', 'Reel'),
      R('youtube', 'Short'),
      R('tiktok', 'Video'),
      R('instagram', 'Carousel'),
      R('threads', 'Post'),
    ],
    ideas: [
      'Video on the official sound of "{title}" (TikTok and Instagram) so usage consolidates.',
      'Reshare fan videos that use the sound, with a thank-you.',
      'Playlist-add screenshots and first DJ plays of "{title}".',
      'Full drop with crowd reaction from your last gig.',
      'Lyric or vocal-chop text overlay over the hook.',
      'Canvas loop or visualizer reposted as a Short.',
      'Thank-you post to the label, vocalist and everyone who pre-saved.',
    ],
    stories: 'Several Stories a day: smart link, fan reshares, playlist adds and "out now" sticker.',
    source: 'docs/social-promo-cadence.md',
  },
  {
    id: 'sustain',
    label: 'Sustain',
    start: 8,
    end: 28,
    goal: 'Keep the track alive: DJ support, crowd clips, remix and extended-mix teasers.',
    captionKey: 'sustain',
    // 3 posts/week (R+14 and R+28 are fixed days).
    weeklyPattern: [
      R('tiktok', 'Video'),
      null,
      R('instagram', 'Reel'),
      null,
      null,
      R('youtube', 'Short'),
      null,
    ],
    ideas: [
      'DJ support compilation: clips of other DJs playing "{title}".',
      'Crowd reaction POV from a set where you dropped "{title}" (venue rules permitting).',
      'Remix or VIP teaser, or a remix-contest call with stems.',
      'Extended Mix spotlight for DJs: "the {bpm} BPM version for your sets".',
      'Sound-design breakdown long-form Short (60-180 s).',
      'Recorded DJ mix or live-set excerpt featuring "{title}".',
      'Fan duet or stitch prompt using the official sound.',
    ],
    stories: 'Story reshare of any new support, playlist add or fan video, with the smart link.',
    source: 'docs/social-promo-cadence.md',
  },
];

// Dated posts that override the weekly pattern (one entry per offset).
export const FIXED_DAYS = [
  {
    offset: -28,
    channel: 'all',
    format: 'Multi-channel post',
    idea: 'Announce: artwork, title and release date for "{title}"; pin it and add the pre-save link to your bio if it works.',
    captionKey: 'announce',
    source: 'docs/social-promo-cadence.md',
  },
  {
    offset: -21,
    channel: 'all',
    format: 'Multi-channel post',
    idea: 'Pre-save is live: one link everywhere, with the strongest hook clip.',
    captionKey: 'presave',
    source: 'docs/pre-save-campaigns.md',
  },
  {
    offset: -7,
    channel: 'instagram',
    format: 'Reel',
    idea: 'One week to go: countdown Reel plus pre-save reminder.',
    captionKey: 'countdown',
    source: 'docs/social-promo-cadence.md',
  },
  {
    offset: -3,
    channel: 'tiktok',
    format: 'Video',
    idea: '3 days to go: countdown with the drop of "{title}".',
    captionKey: 'countdown',
    source: 'docs/social-promo-cadence.md',
  },
  {
    offset: -2,
    channel: 'email',
    format: 'Newsletter',
    idea: '"48 hours left" pre-save reminder to your email list.',
    captionKey: 'presave',
    source: 'docs/pre-save-campaigns.md',
  },
  {
    offset: -1,
    channel: 'all',
    format: 'Multi-channel post',
    idea: 'Out tomorrow: final countdown; repost the premiere if you have one.',
    captionKey: 'countdown',
    source: 'docs/social-promo-cadence.md',
  },
  {
    offset: 0,
    channel: 'all',
    format: 'Multi-channel post',
    idea: 'Release day: video on the official sound, carousel, Story series, X/Threads and email. Swap the pre-save for a smart link.',
    captionKey: 'release',
    source: 'docs/social-promo-cadence.md',
  },
  {
    offset: 7,
    channel: 'instagram',
    format: 'Carousel',
    idea: 'One week out: thank-you carousel with playlist adds, fan videos and DJ support.',
    captionKey: 'releaseWeek',
    source: 'docs/social-promo-cadence.md',
  },
  {
    offset: 14,
    channel: 'instagram',
    format: 'Reel',
    idea: 'DJ support compilation: clips and quotes from DJs playing "{title}".',
    captionKey: 'sustain',
    source: 'docs/playlist-and-blog-pitching.md',
  },
  {
    offset: 28,
    channel: 'all',
    format: 'Multi-channel post',
    idea: 'Recap: what "{title}" did in its first month, thanks to everyone, and a hint at what is next.',
    captionKey: 'sustain',
    source: 'docs/social-promo-cadence.md',
  },
];

export const CAPTION_KEYS = ['tease', 'announce', 'presave', 'countdown', 'release', 'releaseWeek', 'sustain'];
