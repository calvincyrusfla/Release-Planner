# DSP pitching: Spotify, Apple Music, Amazon Music (and stores)

Distilled from `docs/spotify-editorial-pitching.md`, `docs/pre-save-campaigns.md` and
`docs/playlist-and-blog-pitching.md` (checked 2026-12-11).

## Spotify for Artists editorial pitch

**Where:** artists.spotify.com -> Music -> **Upcoming** -> pick a song -> pitch form.
Admin or Editor access required.

**Hard rules (official Spotify help):**

- Only **upcoming, unreleased** songs. Once live, a song can't be pitched.
- **One song at a time.** The next pitch opens only after the pitched song goes live. For an EP
  or album, pitch the lead single (the same track the pre-save pushes).
- **Pitch >= 7 days before release** -> the pitched song goes into followers' **Release Radar**.
- Compilations, songs where you are only featured, and track-level-only credits never appear in Upcoming.
- The release appears in Upcoming ~**48 h** after the distributor delivers it.
- Pitch can be edited until release day; editors may not see edits.
- No guarantee; editors may playlist a different song.
- Label-only pitches: artist sees the song and pitcher but can't see/edit genre, mood, culture tags.
- Video pitching (rolling out 2026): official/performance videos unreleased or released within
  the last 7 days; separate from song pitches; several videos at once.
- "This Is" pinning (if eligible): pin ~3 days after release, stays up to 28 days, one pin at a time.

### Pitch form fields

| Field | Limit |
|---|---|
| Genre | 1 main + **up to 3 subgenres** |
| Music culture | **up to 3** (language, cultural influence, artist location) |
| Moods | **up to 2** |
| Song styles | **up to 2** |
| Instruments | tick-boxes |
| Yes/No | cover? remix? instrumental? studio or live? |
| Description | **500 characters incl. spaces** **(unverified on an official Spotify page; every third-party guide agrees)** |

App: enforce 500 with a live counter and label it "per current form (unverified)".
Exact option lists were not visible without a login.

### What goes in the 500 characters

1. **Sound identity** (~100-150 chars): subgenre, BPM/energy, 1-2 reference artists.
   e.g. "122 BPM melodic house for fans of Lane 8 / Ben Böhmer".
2. **Story / context** (~100-150): what it's about, vocalist, remixer, collaborators.
3. **Marketing plan + proof** (~150-200): DJ support, radio plays, premiere, ads budget, shows,
   previous editorial adds, Beatport chart history. Numbers beat adjectives.

Avoid: all-caps hype, links (not clickable), repeating tag metadata, "guaranteed" anything.
Worked example with a character count: `knowledge/copywriter/pitch-examples.md`.

## Release Radar

- Personalised, **updates every Friday** (main reason for Friday releases).
- Gets the pitched song if pitched >= 7 days before R; otherwise Spotify picks one.
- Includes remixes. **Excludes** songs where you are only the remixer, re-releases, and some alt
  versions (acoustic, karaoke, live).
- One song per artist per listener per week; a song can stay up to **4 weeks** if unheard.
- Space releases >= 7 days apart (ideally 4-6 weeks) so each gets its own slot.
- Dance-music gotcha: a remix you did for someone else does not reach *your* followers' Release Radar.

## Countdown Pages (Spotify native pre-save)

- Needs **>= 3,000 monthly active listeners**.
- **Only new, original albums and EPs.** Not singles, deluxe editions, reissues, compilations.
- Can be created within **72 h** of metadata delivery; editable until release.
- Pre-savers get a push notification and the release in their library on R; Spotify says
  "nearly 60%" of album pre-savers stream it in week one.
- Shown on profile, Search, Home, Upcoming Releases hub (daily Top 10 Countdowns chart).
- App: show the task only if `format in {EP, album}` **and** `monthlyListeners >= 3000`. Otherwise
  route the user to a third-party pre-save (HyperFollow, Feature.fm). Set Artist Pick to it at R-14.

## Canvas

3-8 s loop, vertical 9:16, 720-1080 px tall, MP4 or JPG. Added from Upcoming once delivered.
Avoid lip-sync, rapid cuts, flashing. Default task R-10 (optional).

## Apple Music

- **Apple Music Pitch** lives in Apple Music Connect, for labels/distributors with Admin or Marketing
  Manager roles. **Independent artists pitch through their distributor.**
- Pitch covers mood, genre, language, release date, territories, promotion details (campaign
  moments, focus tracks, Apple-specific marketing, media).
- Deadlines: **R-10** full consideration, **R-7** late adds. Same deadlines for pre-add/pre-order pitches.
- **Pre-add:** set up by the distributor. Needs a pre-order with >= 1 instant-grat track; **a one-track
  single cannot be pre-added** (DistroKid, AWAL, CD Baby). Pre-order max 366 days ahead; LabelGrid
  suggests 2-4 weeks for singles, 4-6 for albums.
- App: "Ask distributor to pitch Apple Music" at R-21; deadline marker at R-10.

## Amazon Music

- **Pitch Tool** in Amazon Music for Artists (Profile & Tools -> New Releases). Owners/Admins.
- **One track per release**, one pitch per team type (artist or label). **Cannot be edited.**
- Release shows up ~24 h after delivery; pitching allowed up to **14 days after** street date.
- Free-text limit reportedly 1,000 characters **(unverified)**.
- App default: R-14.

## Other

| Target | How | Timing |
|---|---|---|
| Deezer | Distributor or Deezer for Creators **(unverified, not fetched)** | ~2 weeks before (LabelGrid summary) |
| Beatport / Traxsource | Label / label-services store pitch (e.g. Label Worx "pitch to store") | Feature needs 2+ weeks |
| Symphonic clients | Marketing Drivers + DSP pitch request in SymphonicMS | R-42 |

## Discovery Mode (post-release)

30% commission on recording royalties from Radio/Autoplay/Mixes streams, no upfront cost.
Artist: >= 3 eligible songs, **25,000+ monthly listeners**, supported billing country. Song:
released >= 30 days, >= 20 streams in DM contexts in last 28 days, supported licensor (DistroKid,
CD Baby, Amuse, LANDR, UnitedMasters and others). Set up between the 11th and month end; runs
from the 1st. App: task at R+30, only when thresholds are met.

## Ethics guard: paid streams and placements

Spotify's policy: third-party services that **guarantee streams or playlist placement for payment
violate Spotify's terms**; music can be **removed**. Artificial streams earn no royalties and don't
count for charts. Distributors may warn, remove content or suspend accounts. Since **1 Apr 2024**
Spotify charges labels/distributors per track for flagrant artificial streaming.

- **OK:** paying for a curator's time/listen/feedback where a decline is a valid outcome
  (SubmitHub, Groover), ads that send people to your link, DJ promo pools.
- **Red flags:** "guaranteed X streams", "guaranteed placement", price per stream/follower,
  playlists with big follower counts but few monthly listeners or saves.
- App behaviour: never suggest such services. If the user types one into a free-text field,
  show a warning linking the Spotify policy page.

## Sources

- Spotify, pitching to playlist editors: https://support.spotify.com/us/artists/article/pitching-music-and-videos-to-playlist-editors/
- Spotify, Release Radar: https://support.spotify.com/us/artists/article/getting-music-on-release-radar/
- Spotify, unreleased music in S4A: https://support.spotify.com/us/artists/article/unreleased-music-in-spotify-for-artists/
- Spotify, Countdown Pages: https://support.spotify.com/us/artists/article/getting-started-with-countdown-pages-on-spotify/
- Spotify, Canvas guidelines: https://support.spotify.com/us/artists/article/canvas-guidelines/
- Spotify, Discovery Mode: https://support.spotify.com/us/artists/article/using-discovery-mode-in-spotify-for-artists/
- Spotify for Artists blog, pitch form fields: https://artists.spotify.com/blog/how-the-new-playlist-submission-feature-helps-you-find-fans
- Spotify, services that guarantee streams: https://artists.spotify.com/help/article/third-party-services-that-guarantee-streams
- Spotify, artificial streaming: https://artists.spotify.com/artificial-streaming
- Apple Music Pitch: https://musicconnect.apple.com/support/5575-apple-music-pitch
- Apple Music pre-adds: https://artists.apple.com/support/1118-apple-music-pre-adds
- DistroKid, Apple pre-add: https://support.distrokid.com/hc/en-us/articles/360057815134-How-Do-I-Set-Up-Pre-Add-on-Apple-Music
- Amazon Music for Artists, Pitch Tool: https://intercom.help/amazon-music-for-artists/en/articles/6971478-pitch-tool
- LabelGrid, lead times: https://help.labelgrid.com/en/distribution/lead-times/
- Symphonic, best practices: https://blog.symphonic.com/2024/02/06/best-practices-for-maximum-release-potential-2/
- Dynamoi, 500-character limit (third party): https://dynamoi.com/learn/playlist-pitching/what-is-the-spotify-pitch-character-limit
- Artistrack, 500-character guide (third party): https://artistrack.com/spotify-pitch-500-character-guide/
