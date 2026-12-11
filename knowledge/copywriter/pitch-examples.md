# Pitch examples (fictional track: Kaio Vale - "Low Tide Lights")

Character counts below were measured with Python `len()` (Unicode code points; "ö" counted as 1).
JavaScript `.length` gives the same result for these texts because they contain no emoji.

## 1. Spotify editorial pitch (limit 500 characters, unverified)

**Structure:** sound identity (~100-150) -> story/context (~100-150) -> support + marketing plan (~150-200).
No links, no all-caps, don't repeat genre/mood tags already chosen in the form.

> "Low Tide Lights" is 122 BPM melodic house for fans of Lane 8 and Ben Böhmer: a rolling bassline, warm analogue pads and a wordless vocal hook from Lisbon singer Mara Sol. Written after a night drive along the coast, it builds slowly and never drops hard. Support so far: played by 6 DJs via Inflyte and a first play on a Lisbon dance radio show. Plan: blog premiere 4 Mar, 30+ short videos, Meta ads to the pre-save, release show in Porto 13 Mar.

**Count: 447 / 500.** Headroom 53 characters.

Template:

```
"{title}" is {bpm} BPM {subgenre} for fans of {ref1} and {ref2}: {sound_desc}{feat_clause}.
{story_sentence} Support so far: {support_points}. Plan: {marketing_plan}.
```

Generator rules:
- If the filled text exceeds 500, drop in this order: second reference artist, `feat_clause`
  detail, the story sentence's second clause, then the lowest-priority plan item. Never cut BPM/subgenre.
- If `support_points` is empty, replace with "First release on {label}" or "Follow-up to {prev_single}".
- `marketing_plan` should list 2-4 concrete items with dates or numbers.

## 2. Press / premiere email (body 100-200 words, subject <= 60 chars)

**Subject (59 chars):** `Premiere request: Kaio Vale - "Low Tide Lights" (out 5 Mar)`

Alternative pattern: `New [subgenre] from ARTIST - "Title" - out DD Mon`.

**Body (147 words):**

```
Hi Joana,

I loved your piece on slow-burning melodic house last month, so I wanted to offer you
the exclusive premiere of my new single "Low Tide Lights" on Thursday 4 March, the day
before release.

Private stream: [private SoundCloud link]

It's 122 BPM melodic house with a rolling bassline, warm analogue pads and a wordless
vocal from Lisbon singer Mara Sol. I wrote it after a night drive along the coast, and it
builds slowly without a hard drop. Six DJs have supported it on Inflyte so far, and it had
its first radio play on a Lisbon dance show last week.

Release: Friday 5 March 2027, self-released on Tidewater Records (TWR004). WAVs, artwork
and press photos are in the EPK: [EPK link]

If the premiere works for you, I can hold it until Friday 19 February.

Thanks for listening,
Kaio Vale
[email] | [Instagram handle]
```

**Structure:**
1. Writer's name + one personal line proving you read them.
2. The ask in one sentence (premiere date = R-1, 24 h exclusive).
3. **Private stream link near the top.** No attachments.
4. 2-3 sentences: subgenre, BPM, sound, story, notable support.
5. Release date, label, catalogue number, EPK link.
6. Exclusivity deadline (gives you a date to move to the next outlet; one exclusive at a time).
7. Sign-off with contact.

Follow-up: **once**, after ~7 days, as a reply in the same thread, 2-3 lines:
"Just bumping this in case it got buried. Happy to send WAVs if useful. If it's not a fit, no worries."
Never a second follow-up. Never mass-CC.

Non-premiere press variant: replace step 2 with "I'd love you to consider it for review or your
new-music roundup" and drop step 6. Pitch at R-28 (niche blogs R-21 to R-14).

## 3. Playlist curator email (direct, independent curator)

**Subject (59 chars):** `"Low Tide Lights" for Sunday Drift? (122 BPM melodic house)`

**Body (66 words):**

```
Hi Ana,

Sunday Drift keeps adding slow-building melodic house, so I think my new single might fit.

"Low Tide Lights" - Kaio Vale
[Spotify link]

122 BPM, warm analogue pads, a wordless vocal hook and no hard drop, so it should sit well
next to your recent late-evening adds. It came out on 5 March.

No pressure either way, and thanks for curating the list.

Kaio
```

**Structure:** name the playlist -> link up top -> 2-4 sentences on why it fits *their* list
(BPM, mood, recent adds) -> low-pressure close. One track per email. One follow-up after ~7 days.
Only pitch lists whose recent adds match your subgenre and BPM range.

**SubmitHub / Groover per-curator note (app heuristic <= 200 chars; this one 140):**

> Sunday Drift's recent adds lean slow and warm; Low Tide Lights is 122 BPM with no hard drop, so it should sit well near the end of the list.

General curator-platform pitch: reuse the Spotify pitch (<= 500 chars, app heuristic). Groover
advice: say clearly what you want (playlist, review, radio, label) in "a few lines".

## 4. Short bio (50-100 words; long bio 250-400)

**63 words:**

> Kaio Vale is a Lisbon-based producer and DJ making melodic house from analogue synths and slow-burning grooves. Since 2024 his self-released singles have been supported by DJs across Europe and featured on independent dance blogs. His 2025 single "Harbour Light" passed 180,000 streams with no paid playlisting. He plays a monthly residency in Lisbon and is finishing his debut EP for spring 2027.

**Structure (third person, present tense):**
1. Who + where + what sound (1 sentence).
2. Trajectory / credibility (1-2 sentences: support, labels, press).
3. One hard number or highlight.
4. What's next (current release, EP, tour).

Avoid: "unique sound", "genre-defying", birth stories, lists of influences longer than 3 names.

## 5. DJ promo note (Inflyte / promo pool, R-28)

> New one from Kaio Vale: "Low Tide Lights" (Extended Mix), 122 BPM, 8A. Rolling melodic house with a wordless vocal from Mara Sol, built for the warm-up-to-peak transition. Out 5 March on Tidewater. Feedback very welcome.

Include BPM, key, mix name and the version DJs actually play (Extended Mix).

## Template placeholders (shared with music-marketer data contract)

`{artist} {title} {feat} {subgenre} {bpm} {key} {label} {cat_no} {release_date} {ref1} {ref2}
{story} {support_points} {marketing_plan} {stream_link} {epk_link} {curator_name} {playlist_name}`.
Missing optional fields must remove the whole clause, not leave "for fans of  and ".

## Sources

- Spotify, pitching to editors: https://support.spotify.com/us/artists/article/pitching-music-and-videos-to-playlist-editors/
- Spotify for Artists blog, pitch form: https://artists.spotify.com/blog/how-the-new-playlist-submission-feature-helps-you-find-fans
- Dynamoi, 500-character limit (third party): https://dynamoi.com/learn/playlist-pitching/what-is-the-spotify-pitch-character-limit
- Artistrack, 500-character guide (third party): https://artistrack.com/spotify-pitch-500-character-guide/
- CD Baby DIY Musician, press coverage guide: https://diymusician.cdbaby.com/music-marketing/guide-to-press-coverage/
- Ditto, blog premieres: https://dittomusic.com/en/blog/how-to-get-a-blog-premiere-for-a-song
- Sonicbids, blog premiere setup: https://blog.sonicbids.com/how-to-set-up-a-blog-premiere-for-your-song
- Dusty Organ, pitching blogs: https://dustyorgan.com/2022/07/07/how-to-pitch-your-music-to-blogs-from-a-music-blogger/
- EDM Identity, artist pitch tips: https://edmidentity.com/2019/08/10/tips-artist-pitches-music-blogs/
- Groover, write the perfect pitch: https://help.groover.co/en/articles/3522674-write-the-perfect-pitch-for-your-song
- Groover, personalized messages: https://help.groover.co/en/articles/4547969-write-personalized-messages-to-bring-more-attention
- SubmitHub, tips for building connections: https://www.submithub.com/story/tips-forbuilding-connections-with-music-curators
- Inflyte FAQ: https://inflyteapp.com/faq
