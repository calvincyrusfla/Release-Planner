# Length limits the app must respect

Type: **P** = platform limit (hard; the platform rejects or truncates), **H** = app heuristic
(our recommendation, not enforced by the platform). Confidence copied from `docs/`.

## Limits table

| # | Field | Limit | Type | Confidence / status | Source |
|---|---|---|---|---|---|
| 1 | Spotify for Artists pitch description | **500 characters incl. spaces** | P | **Unverified** on an official Spotify page; all third-party guides agree | Dynamoi, Artistrack |
| 2 | Spotify pitch: subgenres | up to 3 | P | Spotify blog (form fields) | S4A blog |
| 3 | Spotify pitch: music culture | up to 3 | P | Spotify blog | S4A blog |
| 4 | Spotify pitch: moods / song styles | up to 2 each | P | Spotify blog | S4A blog |
| 5 | Amazon Music Pitch Tool free text | 1,000 characters | P | **Unverified** | — |
| 6 | Press email subject | <= 60 characters (6-10 words); must contain artist + title | H | Consensus of press guides | CD Baby, Ditto |
| 7 | Press email body | 100-200 words; warn < 60 or > 250 | H | Consensus | CD Baby DIY Musician |
| 8 | Curator platform general pitch (SubmitHub / Groover) | <= 500 characters | H | Platform limits **unverified** (none published) | one-submit (unverified), Groover help |
| 9 | Per-curator personal note | <= 200 characters | H | Platform limits **unverified** | — |
| 10 | SubmitHub pitch (third-party advice) | ~90 words; ~35-character hook | H | **Unverified**, not official | one-submit |
| 11 | Short bio | 50-100 words | H | EPK convention | docs/playlist-and-blog-pitching.md |
| 12 | Long bio | 250-400 words | H | EPK convention | same |
| 13 | Instagram caption | **2,200 characters** (hashtags, mentions, spaces, line breaks count) | P | High | Sendible, Buffer |
| 14 | Instagram hashtags per post/Reel | **5** (from 30; announced 19 Dec 2025, gradual rollout) | P | Medium-high (press quoting Instagram; help page not retrieved) | Social Media Today, Business Today, BetaNews |
| 15 | Instagram @-tags (Graph API) | 20 | P | High | docs/social-promo-cadence.md |
| 16 | Instagram carousel | 20 items | P | High | MacRumors, PetaPixel |
| 17 | Instagram Reel length | 180 s | P | High | Social Media Today |
| 18 | TikTok caption (in-app) | 4,000 characters | P | Medium (secondary only) | Social Media Examiner |
| 19 | TikTok caption (API / schedulers) | **2,200 characters** (app safe limit) | P | Medium | RecurPost |
| 20 | YouTube title | **100 characters** (~60-70 visible) | P | High | YouTube Help 57404 |
| 21 | YouTube description | 5,000 characters | P | High | YouTube Help 57404 |
| 22 | YouTube Shorts length | 180 s (uploads since 15 Oct 2024) | P | High | YouTube Help 15424877 |
| 23 | X post (free) | **280 characters** (Premium 25,000) | P | High | Buffer |
| 24 | Threads post | **500 characters** (+ text attachment up to 10,000, Sept 2025) | P | High | TechCrunch |
| 25 | Threads topic tags | 1 per post | P | Medium | docs/social-promo-cadence.md |
| 26 | Spotify Canvas | 3-8 s, 9:16, 720-1080 px tall | P | High | Spotify Canvas guidelines |
| 27 | Cover artwork | 3000x3000 px target; Spotify 640-10,000 px, 1:1 | P | High | Spotify provider spec |

## Validation behaviour

| Situation | UI |
|---|---|
| <= 90% of a P limit | Neutral counter `412 / 500` |
| 90-100% | Amber counter |
| > P limit | Red counter + "Over {platform} limit by N"; copy button still works but shows a warning |
| Outside an H range | Amber note ("Press emails over 250 words get skimmed"), never red |
| Unverified limit | Counter tooltip: "Limit reported by third-party guides; not confirmed by {platform}" |

**Do not silently truncate** user-edited text. Generated text should be built to fit (drop
clauses in priority order, see pitch-examples.md); only truncate as a last resort, at a word
boundary, without an ellipsis inside the Spotify pitch.

## How to count

- **Characters:** count user-perceived characters, but be aware of platform quirks:
  - JavaScript `.length` counts UTF-16 units: most emoji count **2**, some (flags, skin tones,
    ZWJ sequences) count 4-11. Use `[...str].length` (code points) as the default counter, or
    `Intl.Segmenter` for graphemes; flag that platform counts may differ by a few characters.
  - **X** uses weighted counting: emoji and CJK count as 2, and **every URL counts as 23**
    regardless of length. Implement URL = 23 for X.
  - Line breaks count as 1 character on Instagram, TikTok and Threads.
- **Hashtags:** count tokens matching `#[\p{L}\p{N}_]+` for the Instagram 5-cap check.
- **Words:** split on whitespace after stripping placeholders like `[link]`.
- Normalise to NFC before counting so "ö" is 1 code point, not 2.

## Unverified list (keep in sync with research-librarian)

- Spotify pitch 500 characters (most important; enforce anyway).
- Amazon pitch 1,000 characters.
- Any SubmitHub / Groover character limit (none published; ours are heuristics).
- Instagram 5-hashtag cap is press-sourced; the help page wasn't retrieved. Treat as current.
- TikTok 4,000 vs 2,200: no official TikTok page found; use 2,200 as the safe default.

## Sources

- Dynamoi, Spotify pitch character limit: https://dynamoi.com/learn/playlist-pitching/what-is-the-spotify-pitch-character-limit
- Artistrack, 500-character guide: https://artistrack.com/spotify-pitch-500-character-guide/
- Spotify for Artists blog, pitch form fields: https://artists.spotify.com/blog/how-the-new-playlist-submission-feature-helps-you-find-fans
- Amazon Music for Artists, Pitch Tool: https://intercom.help/amazon-music-for-artists/en/articles/6971478-pitch-tool
- CD Baby DIY Musician, press coverage: https://diymusician.cdbaby.com/music-marketing/guide-to-press-coverage/
- Ditto, blog premieres: https://dittomusic.com/en/blog/how-to-get-a-blog-premiere-for-a-song
- one-submit, SubmitHub basics (unverified heuristic): https://www.one-submit.com/spokes/submithub_basics_best_practices
- Groover, write the perfect pitch: https://help.groover.co/en/articles/3522674-write-the-perfect-pitch-for-your-song
- Sendible, Instagram character limit: https://www.sendible.com/insights/instagram-character-limit
- Buffer, character limits per network: https://support.buffer.com/article/588-character-limits-for-each-social-network
- Social Media Today, Instagram 5 hashtags: https://www.socialmediatoday.com/news/instagram-implements-new-limits-on-hashtag-use/808309/
- Business Today, Instagram 5 hashtags: https://www.businesstoday.in/technology/news/story/no-more-hashtag-stuffing-instagram-limits-hashtag-usage-to-just-5-per-reel-and-post-507444-2025-12-19
- BetaNews, Instagram hashtag limit: https://betanews.com/2025/12/19/instagram-puts-a-limit-on-hashtag-usage/
- MacRumors, 20-item carousels: https://www.macrumors.com/2024/08/08/instagram-20-photos-carousel-posts/
- Social Media Today, Reels 3 minutes: https://www.socialmediatoday.com/news/instagram-officially-expands-reels-length-3-minutes/737766/
- Social Media Examiner, TikTok 4,000 captions: https://www.socialmediaexaminer.com/tiktok-updates-marketers-need-to-know-about/
- RecurPost, TikTok 4,000 in-app / 2,200 API: https://recurpost.com/tiktok-scheduler/tiktok-character-limits-and-hashtags/
- YouTube Help, edit video settings (title/description): https://support.google.com/youtube/answer/57404
- YouTube Help, three-minute Shorts: https://support.google.com/youtube/answer/15424877?hl=en
- TechCrunch, Threads 10K text attachments: https://techcrunch.com/2025/09/04/threads-challenges-x-by-offering-free-support-for-up-to-10k-characters-plus-prominent-links
- Spotify, Canvas guidelines: https://support.spotify.com/us/artists/article/canvas-guidelines/
- Spotify Provider Support, audio and artwork specs: https://providersupport.spotify.com/article/audio-and-artwork-specifications
- X developer docs, counting characters (URL = 23, weighted emoji): https://docs.x.com/fundamentals/counting-characters
