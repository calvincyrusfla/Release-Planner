// Release timeline rules — DATA ONLY (owner: music-marketer / Dex).
//
// All offsets are calendar days relative to release day R (R = 0, negative = before R).
// Dates are local calendar dates 'YYYY-MM-DD'. Never parse them with new Date('YYYY-MM-DD').
// Canonical spec: .claude/skills/release-timeline-rules/SKILL.md
// Research: docs/distributor-lead-times.md, docs/spotify-editorial-pitching.md,
//           docs/pre-save-campaigns.md, docs/playlist-and-blog-pitching.md,
//           docs/social-promo-cadence.md
//
// `verified: false` marks numbers that are not confirmed on an official page (see docs/).
// Never add paid "guaranteed streams / placements" tasks (Spotify artificial-streaming policy).

export const PHASES = [
  { id: 'prep', label: 'Prep' },
  { id: 'assets', label: 'Assets' },
  { id: 'distribution', label: 'Distribution' },
  { id: 'press', label: 'Press & premiere' },
  { id: 'pitch', label: 'DSP, DJ & playlist pitching' },
  { id: 'presave', label: 'Announce & pre-save' },
  { id: 'release', label: 'Release' },
  { id: 'post', label: 'Post-release' },
];

// `when` (optional) filters a milestone by track details. Each key is an extra condition (AND):
//   dsps: any-of track.dsps; releaseTypes: track.releaseType must be listed;
//   notReleaseTypes: track.releaseType must NOT be listed.
// A milestone without `when` always applies.
export const MILESTONES = [
  // ---------- Prep ----------
  {
    id: 'plan',
    title: 'Lock release plan, budget and assets list',
    phase: 'prep',
    offset: -56,
    hardDeadline: null,
    description:
      'Fix the release date, budget and the full assets list for "{title}", and start banking 10-15 short videos before the tease phase.',
    howTo:
      'Pick a Friday release date, list every version you need (Original, Extended, Radio Edit) and block time to film studio and DJ clips.',
    source: 'docs/social-promo-cadence.md',
  },
  {
    id: 'mixdown',
    title: 'Final mixdown to mastering',
    phase: 'prep',
    offset: -49,
    hardDeadline: -30,
    description: 'Send the approved final mixdown of "{title}" to mastering, including the Extended Mix DJs will need.',
    howTo: 'Bounce stems and full mixes at 24-bit with headroom; give the mastering engineer a reference track and the release date.',
    source: 'docs/distributor-lead-times.md',
  },

  // ---------- Assets ----------
  {
    id: 'master',
    title: 'Final master approved (WAV 24-bit / 44.1 kHz+)',
    phase: 'assets',
    offset: -35,
    hardDeadline: -21,
    description:
      'Approve the final master of every version of "{title}" (Original, Extended, Radio Edit) so {distributor} can be delivered on time.',
    howTo: 'Export WAV 16/24-bit at 44.1 kHz or higher with no clipping; name versions "(Original Mix)", "(Extended Mix)", "(Radio Edit)".',
    source: 'docs/distributor-lead-times.md',
    // Engine: never later than the upload date minus ASSET_BUFFER_DAYS.
  },
  {
    id: 'artwork',
    title: 'Artwork 3000×3000 RGB plus metadata, ISRC/UPC, BPM and key',
    phase: 'assets',
    offset: -35,
    hardDeadline: -21,
    description:
      'Finish 3000×3000 px RGB artwork and lock metadata for "{title}": ISRCs, UPC, credits, BPM, key and genre.',
    howTo:
      'No URLs, handles, QR codes or logos on the cover; text must match the metadata exactly. Write BPM to 1 decimal and key as "8A" or "A minor".',
    source: 'docs/distributor-lead-times.md',
    // Engine: never later than the upload date minus ASSET_BUFFER_DAYS.
  },

  // ---------- Distribution ----------
  {
    id: 'upload',
    title: 'Upload to {distributor}',
    phase: 'distribution',
    offset: -28, // default; overridden by DISTRIBUTOR_LEAD_TIMES[distributor].ideal
    hardDeadline: -14, // default; overridden by DISTRIBUTOR_LEAD_TIMES[distributor].min
    distributorDependent: true,
    description:
      'Upload "{title}" to {distributor} with a fixed future release date. Pitching, pre-save links and Canvas all depend on delivery.',
    howTo:
      'Set a custom release date, double-check metadata against the artwork, and never schedule the upload on a weekend (move it to the previous Friday).',
    source: 'docs/distributor-lead-times.md',
  },
  {
    id: 'check-upcoming',
    title: 'Confirm "{title}" shows in Spotify for Artists Upcoming',
    phase: 'distribution',
    offset: -25,
    hardDeadline: -8,
    description:
      'The release appears in Spotify for Artists "Upcoming" about 48 hours after {distributor} delivers it. You need it there to pitch and to copy the URI for pre-saves.',
    howTo: 'Open S4A, Music, Upcoming. If it is still missing 5 days after upload, contact {distributor} support.',
    source: 'docs/spotify-editorial-pitching.md',
    when: { dsps: ['Spotify'] },
  },
  {
    id: 'store-delivery',
    title: 'Confirm Beatport / Traxsource delivery and store pitch',
    phase: 'distribution',
    offset: -21,
    hardDeadline: -14,
    description:
      'Beatport and Traxsource are closed stores: only approved labels and distributors deliver. Processing takes 3-7 business days and feature consideration needs 2+ weeks of lead time.',
    howTo:
      'Check that {distributor} delivers to the store, set Beatport genre/subgenre, real BPM and key, include the Extended Mix, and ask your label services for a store pitch.',
    source: 'docs/distributor-lead-times.md',
    when: { dsps: ['Beatport', 'Traxsource'] },
  },

  // ---------- Press ----------
  {
    id: 'premiere',
    title: 'Pitch an exclusive premiere (one outlet at a time)',
    phase: 'press',
    offset: -35,
    hardDeadline: -14,
    description:
      'Offer one dance outlet a 24-hour exclusive premiere of "{title}", going live the day before release.',
    howTo: 'Pitch one outlet at a time; move to the next only after a decline or 7 days of silence. Confirm the slot 3-4 weeks out.',
    source: 'docs/playlist-and-blog-pitching.md',
  },
  {
    id: 'press',
    title: 'Press and blog pitch with a private stream link',
    phase: 'press',
    offset: -28,
    hardDeadline: -10,
    description: 'Send a short, personal pitch for "{title}" to blogs and press that cover {genre}, with a private stream link.',
    howTo: 'Subject under 60 characters, 100-200 words, one private link, no attachments. One follow-up after 7 days.',
    source: 'docs/playlist-and-blog-pitching.md',
  },

  // ---------- Pitch ----------
  {
    id: 'spotify-pitch',
    title: 'Spotify for Artists editorial pitch',
    phase: 'pitch',
    offset: -21,
    hardDeadline: -7,
    description:
      'Pitch "{title}" to Spotify editors from Upcoming. Pitching at least 7 days before release also puts it in followers\' Release Radar.',
    howTo:
      'One unreleased song at a time. Fill genre, up to 3 subgenres, 2 moods, 2 styles and a description of up to 500 characters: sound, story, plan. No links, no hype.',
    source: 'docs/spotify-editorial-pitching.md',
    when: { dsps: ['Spotify'] },
  },
  {
    id: 'dj-promo',
    title: 'DJ promo (Inflyte or promo pool)',
    phase: 'pitch',
    offset: -21,
    hardDeadline: -7,
    description:
      'Send "{title}" to opted-in DJs and radio shows so support clips and plays exist before release. Send a second wave about a week out.',
    howTo: 'Use Inflyte or a DJ pool, include the Extended Mix and a radio edit if the original runs over 6-7 minutes. Never use bought lists.',
    source: 'docs/playlist-and-blog-pitching.md',
    verified: false, // timing is industry convention
  },
  {
    id: 'apple-pitch',
    title: 'Apple Music pitch via {distributor}',
    phase: 'pitch',
    offset: -14,
    hardDeadline: -10,
    description:
      'Independent artists pitch Apple Music through their distributor. Apple wants pitches 10 days before release for full consideration (7 for late adds).',
    howTo: 'Ask {distributor} for its Apple Music pitch form, or request a pitch from support with mood, genre, focus track and promo plan.',
    source: 'docs/spotify-editorial-pitching.md',
    when: { dsps: ['Apple Music'] },
  },
  {
    id: 'amazon-pitch',
    title: 'Amazon Music for Artists pitch',
    phase: 'pitch',
    offset: -14,
    hardDeadline: 14,
    description:
      'Pitch one track per release in the Amazon Music for Artists Pitch Tool. It cannot be edited, but stays open until 14 days after release.',
    howTo: 'Profile & Tools, New Releases, pick the focus track. Reuse your Spotify pitch facts but proofread first: no edits later.',
    source: 'docs/spotify-editorial-pitching.md',
    when: { dsps: ['Amazon Music'] },
  },
  {
    id: 'curators',
    title: 'Independent playlist curator outreach',
    phase: 'pitch',
    offset: -14,
    hardDeadline: 14,
    description: 'Pitch "{title}" to independent curators whose {genre} playlists actually get listens.',
    howTo:
      'Personal email under 120 words, or SubmitHub/Groover where a decline is a valid outcome. Never pay for guaranteed placement or streams.',
    source: 'docs/playlist-and-blog-pitching.md',
  },
  {
    id: 'canvas',
    title: 'Upload Spotify Canvas (optional)',
    phase: 'pitch',
    offset: -10,
    hardDeadline: -1,
    description: 'Add a 3-8 second vertical Canvas loop to "{title}" in Spotify for Artists once the release is delivered.',
    howTo: '9:16, 720-1080 px tall, MP4 or JPG. Avoid lip-sync, rapid cuts and flashing. Reuse your artwork or a visualizer loop.',
    source: 'docs/spotify-editorial-pitching.md',
    when: { dsps: ['Spotify'] },
  },

  // ---------- Announce & pre-save ----------
  {
    id: 'announce',
    title: 'Public announce and artwork reveal',
    phase: 'presave',
    offset: -28,
    hardDeadline: -7,
    description: 'Reveal the title, artwork and date of "{title}" by {artist} on every channel and pin the post.',
    howTo: 'Post an announce carousel (artwork, track info, quote) and put the pre-save link in your bio as soon as it works.',
    source: 'docs/social-promo-cadence.md',
  },
  {
    id: 'presave',
    title: 'Pre-save / pre-add link live',
    phase: 'presave',
    offset: -21,
    hardDeadline: -3,
    description:
      'Launch one pre-save link for "{title}" everywhere; it should turn into a smart link on release day.',
    howTo:
      'Use HyperFollow (DistroKid) or Feature.fm with the UPC/ISRC. Do not use ToneDen (shut down 1 Dec 2026). Apple pre-add needs an EP/album with an instant-grat track.',
    source: 'docs/pre-save-campaigns.md',
  },
  {
    id: 'countdown-page',
    title: 'Spotify Countdown Page',
    phase: 'presave',
    offset: -21,
    hardDeadline: -3,
    description:
      'EPs and albums can get a native Spotify Countdown Page if the artist has 3,000+ monthly listeners. It can be created within 72 hours of delivery.',
    howTo: 'Create it in Spotify for Artists after delivery, then set your Artist Pick to it at R-14. Below 3,000 listeners, use a third-party pre-save.',
    source: 'docs/pre-save-campaigns.md',
    when: { dsps: ['Spotify'], releaseTypes: ['ep', 'album'] },
  },
  {
    id: 'presave-reminder-1',
    title: 'Pre-save reminder',
    phase: 'presave',
    offset: -14,
    hardDeadline: -1,
    description: 'Remind followers to pre-save "{title}" with a fresh clip, not a repeat of the announce post.',
    howTo: 'Pair the reminder with DJ support or a studio clip; keep pure "pre-save now" ads to at most 1 in 3 posts.',
    source: 'docs/pre-save-campaigns.md',
  },
  {
    id: 'presave-reminder-2',
    title: 'Pre-save reminder (one week out)',
    phase: 'presave',
    offset: -7,
    hardDeadline: -1,
    description: 'One week to go: countdown post plus pre-save reminder for "{title}".',
    howTo: 'Post a countdown Reel/TikTok and a Story with the link sticker.',
    source: 'docs/pre-save-campaigns.md',
  },
  {
    id: 'presave-reminder-3',
    title: 'Final countdown (2 days)',
    phase: 'presave',
    offset: -2,
    hardDeadline: -1,
    description: '"48 hours left" pre-save push for "{title}" on social and to your email list.',
    howTo: 'Send a short email and a Story countdown sticker; repost the premiere on R-1 if you have one.',
    source: 'docs/pre-save-campaigns.md',
  },

  // ---------- Release ----------
  {
    id: 'release',
    title: 'Release day',
    phase: 'release',
    offset: 0,
    hardDeadline: 0,
    description: '"{title}" by {artist} is out. Post on every channel and switch the pre-save link to a smart link.',
    howTo: 'Post a video on the official sound (TikTok/Instagram), a carousel, a Story series, X/Threads and an email.',
    source: 'docs/social-promo-cadence.md',
  },
  {
    id: 'release-week',
    title: 'Release-week push (Stories, thank-yous, links)',
    phase: 'release',
    offset: 1,
    hardDeadline: 7,
    description: 'Keep day-one momentum: one short-form post per day, reshare playlist adds, fan videos and DJ support.',
    howTo: 'Reply to every video using the official sound in the first 48-72 hours and check Release Radar and playlist adds in S4A.',
    source: 'docs/social-promo-cadence.md',
  },

  // ---------- Post-release ----------
  {
    id: 'curator-followup',
    title: 'One follow-up to curators and press',
    phase: 'post',
    offset: 7,
    hardDeadline: 10,
    description: 'Send a single polite follow-up to curators and press who have not answered, with the live link.',
    howTo: 'One follow-up only, with any new proof (playlist adds, DJ support). Then move on.',
    source: 'docs/playlist-and-blog-pitching.md',
  },
  {
    id: 'remix-content',
    title: 'DJ support clips, remix or VIP teasers',
    phase: 'post',
    offset: 14,
    hardDeadline: 28,
    description: 'Extend the life of "{title}" with a DJ-support compilation, crowd clips and remix or extended-mix teasers.',
    howTo: 'Use Inflyte feedback quotes and set sightings; tease a remix pack or a recorded DJ mix featuring the track.',
    source: 'docs/social-promo-cadence.md',
  },
  {
    id: 'recap',
    title: 'Analytics recap and next-release planning',
    phase: 'post',
    offset: 28,
    hardDeadline: null,
    description: 'Review streams, saves, pre-save conversion and playlist adds for "{title}", then plan the next release.',
    howTo: 'Note which hook clip and channel performed best; space the next single at least 4-6 weeks out.',
    source: 'docs/spotify-editorial-pitching.md',
  },
];

// Upload lead time per distributor (days before R). ideal -> upload offset = -ideal,
// min -> upload hardDeadline = -min.
export const DISTRIBUTOR_LEAD_TIMES = {
  DistroKid: {
    ideal: 28,
    min: 14,
    note: 'Upload at least 4 weeks ahead to set a specific date (future dates need Musician Plus/Ultimate). HyperFollow pre-save is created automatically.',
    source: 'docs/distributor-lead-times.md',
  },
  TuneCore: {
    ideal: 28,
    min: 14,
    note: 'Fully upload 3-4 weeks before; approved and in stores at least 2 weeks before for playlist consideration. Review takes about 2 business days.',
    source: 'docs/distributor-lead-times.md',
  },
  'CD Baby': {
    ideal: 28,
    min: 21,
    note: 'At least 3 weeks; 4-6 weeks is ideal.',
    source: 'docs/distributor-lead-times.md',
  },
  Amuse: {
    ideal: 28,
    min: 14,
    note: 'Minimum depends on plan: Artist 14, Artist Plus 10, Artist Pro 7 days. Set a date if you want to pitch.',
    source: 'docs/distributor-lead-times.md',
  },
  Ditto: {
    ideal: 28,
    min: 21,
    note: 'Upload at least 3-4 weeks before release.',
    source: 'docs/distributor-lead-times.md',
  },
  LANDR: {
    ideal: 21,
    min: 14,
    note: '2-3 weeks or more; custom release dates need Distribution Pro or a yearly Studio plan.',
    source: 'docs/distributor-lead-times.md',
  },
  UnitedMasters: {
    ideal: 28,
    min: 21,
    note: 'Submit at least 3 weeks before release.',
    source: 'docs/distributor-lead-times.md',
  },
  Symphonic: {
    ideal: 42,
    min: 35,
    note: 'Minimum 5 weeks, 6 ideal. Submit Marketing Drivers and the DSP pitch request at R-42. Review takes about 5 business days.',
    source: 'docs/distributor-lead-times.md',
  },
  'Label Worx': {
    ideal: 42,
    min: 14,
    note: '5-6 weeks recommended; never below 2 weeks. Beatport/Traxsource exclusives last at least 2 weeks.',
    source: 'docs/distributor-lead-times.md',
  },
  LabelGrid: {
    ideal: 35,
    min: 21,
    note: '3 weeks minimum, 4-6 ideal. A new label needs 5-14 business days of Beatport approval first; changing the date resets review.',
    source: 'docs/distributor-lead-times.md',
  },
  Believe: {
    ideal: 35,
    min: 21,
    verified: false,
    note: 'No public number found (unverified). Label-services deals typically want 4-8 weeks for priority pitching (unverified). Confirm with your label manager.',
    source: 'docs/distributor-lead-times.md',
  },
  Other: {
    ideal: 28,
    min: 14,
    note: 'Generic default: upload 4 weeks before release, never under 2 weeks. Check your distributor\'s own help page.',
    source: 'docs/distributor-lead-times.md',
  },
};

// Master and artwork must be done at least this many days before the upload date.
export const ASSET_BUFFER_DAYS = 7;

// Runway = days from today to R.
export const RUNWAY = { warnDays: 42, criticalDays: 28, source: 'docs/distributor-lead-times.md' };

export const RUNWAY_MESSAGES = {
  warn:
    'Your release is less than 6 weeks away. The plan is compressed: overdue tasks are flagged "do ASAP" and the tease phase is shorter.',
  critical:
    'Your release is less than 4 weeks away. Some distributors may not deliver in time (check the minimum lead time for {distributor}), and the Spotify pitch window is at risk. Consider moving the release to a later Friday.',
  past:
    'This release date is in the past. The plan is in post-release mode: only release-week and post-release tasks are actionable.',
};
export const RUNWAY_MESSAGES_SOURCE = 'docs/distributor-lead-times.md';

// Fallback advice when a milestone's hard deadline has passed.
export const MISSED_ADVICE = {
  plan: 'Write the plan now anyway: list assets, budget and dates for what is left. A late plan beats no plan.',
  mixdown:
    'Get the mix to mastering today and ask for a fast turnaround. If master and artwork can\'t be ready a week before your upload date, move the release to a later Friday.',
  master:
    'Without a final master you can\'t upload. Book an urgent master today, or move the release date to a later Friday so distribution and pitching still work.',
  artwork:
    'Use a clean, text-light 3000×3000 cover now (artwork rejections reset the review queue). Changing the release date later resets review too, so decide today.',
  upload:
    'You are below {distributor}\'s minimum lead time. Upload immediately and ask support about delivery, or move the release to the earliest Friday at least 4 weeks out so pitching and pre-saves still work.',
  'check-upcoming':
    'If "{title}" is still not in Upcoming, contact {distributor} support today with the UPC. Without it you can\'t pitch Spotify or create a Countdown Page.',
  'store-delivery':
    'Store feature consideration is likely missed. Make sure the release still reaches Beatport/Traxsource on release day and push DJ support instead.',
  premiere:
    'The premiere window has passed. Skip it and put that energy into press, DJ promo and release-day content, or offer a post-release feature or mix instead.',
  press:
    'Pitch niche blogs and DJ/mix shows with the release link after it\'s out. Smaller outlets cover recent releases, and DJ support gives you a new angle.',
  'spotify-pitch':
    'The editorial pitch window has closed, so followers\' Release Radar is no longer guaranteed. The release can still reach algorithmic playlists, so drive saves and follows in week one, and pitch your next single at least 3 weeks ahead.',
  'dj-promo':
    'Send DJ promos now anyway. Support after release still produces clips for sustain content and radio plays.',
  'apple-pitch':
    'Apple\'s late-add window has passed. Ask {distributor} if a pitch is still possible, then focus on Spotify and curators, and pitch Apple 3 weeks ahead next time.',
  'amazon-pitch':
    'The Amazon pitch window (14 days after release) has closed. Pitch the next release from Upcoming as soon as it is delivered.',
  curators:
    'Keep pitching independent curators after release. Many add tracks weeks later, especially with proof of DJ support.',
  canvas: 'You can still add a Canvas after release from Spotify for Artists. It is optional but cheap to make.',
  announce: 'Announce now with artwork and date, even if it is short notice. A late announce is better than a surprise drop nobody sees.',
  presave:
    'Skip the pre-save and point everyone to a smart link on release day. Push follows and saves in release week instead.',
  'countdown-page':
    'No Countdown Page this time. Use a third-party pre-save link and set your Artist Pick to the release on release day.',
  'presave-reminder-1': 'Fold the reminder into your next post or Story instead of a dedicated post.',
  'presave-reminder-2': 'Fold the reminder into your next post or Story instead of a dedicated post.',
  'presave-reminder-3': 'Send one Story and an email today: "out tomorrow".',
  'release-week': 'Keep posting daily for the rest of the week and reshare every fan video and playlist add.',
  'curator-followup': 'Skip the follow-up; move on to new curators with fresh proof (DJ support, playlist adds).',
  'remix-content': 'Post the DJ-support or remix content now; the long tail runs to R+42.',
};
// Sources: docs/distributor-lead-times.md (runway, upload), docs/spotify-editorial-pitching.md
// (Spotify/Apple/Amazon fallbacks), docs/playlist-and-blog-pitching.md (press, premiere, curators).
export const MISSED_ADVICE_SOURCE = 'docs/distributor-lead-times.md';

// Tiny pure helper: lead time for a distributor name, falling back to 'Other'.
export function getDistributorLeadTime(distributor) {
  return DISTRIBUTOR_LEAD_TIMES[distributor] || DISTRIBUTOR_LEAD_TIMES.Other;
}
