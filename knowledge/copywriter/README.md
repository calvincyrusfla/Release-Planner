# knowledge/copywriter

Reference notes for the `copywriter` agent. The copywriter writes the templates the app fills from
the track-details object: Spotify editorial pitch, press/blog email, playlist curator email,
short bio and social captions. Every template must fit the real platform limits and avoid
anything that breaks platform policy.

All content is distilled from `docs/playlist-and-blog-pitching.md`,
`docs/spotify-editorial-pitching.md` and `docs/social-promo-cadence.md` (checked 2026-12-11).
Limits marked **(unverified)** stay marked in templates and in the UI.

## Files

| File | What it covers | Read it when |
|---|---|---|
| [pitch-examples.md](pitch-examples.md) | Worked examples for one fictional track (Kaio Vale, "Low Tide Lights"): Spotify pitch with character count, press/premiere email, curator email + per-curator note, short bio; the structure behind each and the template placeholders | Writing or reviewing any pitch template; checking that generated copy reads like a real pitch |
| [length-limits.md](length-limits.md) | Every character/word limit the app enforces, with source, confidence and whether it is a platform limit or an app heuristic; how to count characters (emoji, URLs) | Setting counters, truncation and validation; writing tests |
| [caption-style.md](caption-style.md) | Caption formulas per platform (Instagram, TikTok, Shorts, X, Threads) by campaign phase, hashtag rules (Instagram 5 cap), CTA patterns, dance-music tone, banned phrases | Writing caption templates; generating promo-calendar post copy |

## Fictional track used in examples

| Field | Value |
|---|---|
| Artist | Kaio Vale (Lisbon) |
| Title | Low Tide Lights |
| Featuring | Mara Sol (vocal) |
| Genre / subgenre | Electronic / melodic house |
| BPM / key | 122 / 8A |
| Label / cat. no. | Tidewater Records / TWR004 (self-run) |
| Release (R) | Friday 5 March 2027 |
| Proof points | 6 DJs on Inflyte, first local radio play, 2025 single 180k streams |

All names are invented. Reference artists (Lane 8, Ben Böhmer) are real and used only as
"for fans of" comparisons, which is normal pitch practice.

## Core rules

1. Specific beats hype: BPM, subgenre, reference artists, concrete support and dates.
2. Respect limits; templates must leave headroom (~10%) for long titles and artist names.
3. Links, never attachments. No links inside the Spotify pitch (not clickable).
4. Never promise or request guaranteed streams/placements (Spotify policy).
5. One ask per message (pre-save **or** stream **or** premiere), never three.
