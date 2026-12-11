# Distributor Lead Times, Delivery and Asset Specs

Research for the Release-Plan Generator. Checked 2026-12-11 against distributor help centers.
Anything not confirmed on an official page is marked **(unverified)**.

## Why 3-4+ weeks is the norm

Between "upload" and "live on release day" a release passes through three queues, each of which can stall:

1. **Distributor content review**: about 2 business days at TuneCore, about 5 business days at Symphonic, and plan-dependent at LabelGrid. A rejection for artwork or metadata sends you back to the start of the queue.
2. **Delivery and DSP ingestion**: 1-10 days depending on the store. Apple Music/iTunes has a "strict processing time of 5 business days" after TuneCore approval.
3. **Pre-release work that needs the release already delivered to the DSP**:
   - The Spotify editorial pitch must be in at least 7 days before release.
   - The release only appears in the Spotify for Artists "Upcoming" tab about 48 hours after the distributor submits it.
   - Pre-save links and Countdown Pages need the release delivered first.
   - Apple Music Pitch deadlines are 10 days (full coverage) and 7 days (late adds).

If you upload only 7-10 days ahead, there is no buffer for a rejection, and the pitch window may close before the track shows up in Spotify for Artists.

## Official lead-time guidance by distributor

| Distributor | Official recommendation | Minimum / notes | Source |
|---|---|---|---|
| **DistroKid** | Pick a release date **at least 4 weeks ahead** if you need a specific launch date across all platforms | Future release dates require the Musician Plus or Ultimate plan. You can set a Spotify release time (local or simultaneous, which uses New York time). | DistroKid help 360013534454, 360013535014 |
| **TuneCore** | Fully upload **3-4 weeks** before the release date or pre-order start | For playlist consideration, the release must be approved and processed in stores **at least 2 weeks** before release. Review takes about 2 business days. Typical store times: Spotify 2-5 business days, Apple 1-2, Amazon 1-3, Deezer 3-4, YouTube Music 1-2 weeks, Beatport 1-2 weeks (curated, not guaranteed). | TuneCore help 115006685548 |
| **CD Baby** | **At least 3 weeks**; **4-6 weeks** is ideal for a promo campaign | Do not set a date more than 2 years out. FastForward ($29.99) gives priority review but guarantees no date. | CD Baby help 360013728951 |
| **Amuse** | Choose a set release date if you plan pitching or pre-saves | Hard minimums by tier: Artist 14 days, Artist Plus 10 days, Artist Pro 7 days. Cover songs that need a licence: 14 days or more. Store times: Spotify 2-4 days, Apple 1-2 days (manual review can add 1-2 weeks), Meta/TikTok 2-3 days (up to 2 weeks). | Amuse help 107711 |
| **Ditto** | **At least 3-4 weeks** | The extra time lets Ditto map the release to the correct artist profiles. Its Apple Music and YouTube Music pages say at least 2 weeks **(unverified, seen in search snippet only)**. | Ditto help 4280841 |
| **LANDR** | **2-3 weeks or more** | Custom dates need Distribution Pro or a yearly Studio plan. Without a custom date, releases go live 1-3 business days after approval. LANDR cites Spotify's 7-day pitch rule as the reason for the buffer. | LANDR help 115012243087 |
| **UnitedMasters** | **At least 3 weeks** | Gives time for artist-profile mapping and the Spotify pitch once UnitedMasters approves. Uncleared samples are rejected. | UnitedMasters blog "5 tips" |
| **Symphonic** | **Minimum 5 weeks, 6 ideal** | Approval takes about 5 business days, then 1-10 days to go live. Submit "Marketing Drivers" and request DSP pitching via SymphonicMS 6 weeks out. | Symphonic blog (updated May 2026) |
| **Label Worx** (dance label services) | **5-6 weeks** | Can deliver within 48 hours, but don't go below **2 weeks**. Beatport, Traxsource or Volumo exclusives last at least 2 weeks. You can also set a promo (PromoWorx) expiry date. | Label Worx help 21859473552658 |
| **LabelGrid** (label/dance focused) | **3 weeks minimum, 4-6 ideal** | Beatport processing takes 3-7 business days, and feature placement typically needs 2+ weeks. A new label's Beatport approval takes 5-14 business days. Changing the date after approval resets the release to Draft and triggers redistribution (2-7 days). | LabelGrid help: lead-times, beatport-requirements |
| **Believe / TuneCore label services** | No public number found **(unverified)** | Label-services deals typically want 4-8 weeks for priority pitching **(unverified)**. | — |

**Consensus for the app:** default to **28 days (4 weeks)** from upload to release, warn below **21 days**, and block or flag hard below **14 days**. For label-services or Beatport-focused releases, default to **35-42 days**.

## Electronic music: Beatport and Traxsource

- Beatport and Traxsource are **closed stores**. Only approved labels and distributors deliver to them, and artists cannot upload directly.
- Some DIY distributors (TuneCore, Ditto and others) can deliver to Beatport, but TuneCore warns that Beatport is "curated", so it cannot guarantee the release goes live there.
- Beatport processing takes 3-7 business days. Store feature or editorial consideration typically needs **2+ weeks** of lead time (LabelGrid).
- A label that is new to Beatport needs **5-14 business days** of approval **before** its first release can be scheduled there.
- **Exclusive window:** a label can give Beatport or Traxsource a download exclusive of **2+ weeks** before the wider release. This is still common for club tracks. Plan the "store release date" separately from the "DSP release date".
- **Beatport metadata** (LabelGrid's Beatport requirements):
  - BPM is required, to 1 decimal place, using the real tempo (DnB is 170-180, not 85).
  - Key in Camelot or standard notation, for example `8A` or `A minor`.
  - A Beatport genre and subgenre from Beatport's 36+ genre taxonomy.
  - Mix-name conventions such as `(Original Mix)`, `(Extended Mix)`, `(Radio Edit)` and `(X Remix)`.
  - Featured artists go in the "Featuring" field. Misusing it is a common rejection reason.
- **Beatport audio:** WAV or AIFF, 44.1 kHz minimum, 16- or 24-bit, mastered and DJ-ready with no clipping.
- Beatport chart cycles favour **Friday** releases.
- Traxsource-specific specs were not fetched **(unverified)**. Assume the same WAV, 44.1 kHz, 16/24-bit and 3000 px artwork baseline.

## Master and artwork specs

**Audio (Spotify provider spec, the baseline DSP requirement):**
- FLAC or WAV, **16-bit or 24-bit**, stereo, **44.1 kHz or higher**. Spotify prefers FLAC.
- WAV must be plain PCM (format 0x0001, not WAVE_FORMAT_EXTENSIBLE).
- Distributors almost universally ask for **WAV 16/24-bit 44.1 kHz**. Use that as the app default.
- For Beatport/DJ releases, also produce an **Extended Mix** and keep the master free of clipping.

**Artwork:**
- **Spotify's spec:** 1:1 aspect ratio, minimum 640 px, maximum 10,000 px, sRGB at 24 bits per pixel, TIFF, PNG or JPEG, and no upscaling.
- **Industry-safe target: 3000 x 3000 px**, square, RGB, JPG or PNG. This satisfies Apple, Beatport (1400 px minimum, 3000 recommended, under 10 MB) and every distributor checked.
- **Rejection triggers:**
  - URLs, social handles, QR codes, phone numbers or third-party logos and brands on the cover.
  - Artwork whose text doesn't match the metadata.
  - Blurry or upscaled images.

**Spotify Canvas (optional visual):** 3-8 seconds, vertical 9:16, 720-1080 px tall, MP4 or JPG. It can be added once the release is in the Spotify for Artists Upcoming tab.

## ISRC, UPC and metadata checklist

- **ISRC:** one per recording or version. Every mix (Original, Extended, Radio Edit, each remix) needs its own ISRC. Most DIY distributors assign them for free. Keep a record so a re-release reuses the same ISRC.
- **UPC/EAN:** one per release (product). The distributor assigns it if you don't have one. Pre-save tools such as Feature.fm can complete pre-saves from a UPC or ISRC.
- **Required metadata to lock before upload:**
  - Artist names, exactly as they appear on existing DSP profiles. This avoids mapping a release to the wrong profile.
  - Featured and remixer credits.
  - Track titles and version names.
  - Genre and subgenre.
  - Explicit flag.
  - Language.
  - Songwriter **legal names** (DistroKid requires these).
  - Composer and publisher, P-line and C-line.
  - Release date and time.
  - Previously-released date, if any.
- Apple's Music Style Guide is the de facto formatting reference for capitalisation, "feat." usage and similar questions.
- **Cleared samples only.** UnitedMasters rejects any track with an uncleared sample. Cover songs need a mechanical licence, which adds time (Amuse: 14 days or more).

## Rules of thumb for the app

Offsets are in days relative to the release date (R). Release day defaults to **Friday**.

| Milestone | Default offset | Hard limit / warning |
|---|---|---|
| Final mixdown approved | R - 49 | — |
| **Final master (WAV 16/24-bit, 44.1 kHz) and all versions (Original/Extended/Radio) due** | **R - 35** | Warn if after R - 28 |
| **Final artwork 3000x3000 RGB delivered** | **R - 35** | Warn if after R - 28 |
| Metadata, ISRCs, credits and split sheet locked | R - 32 | — |
| **Upload to distributor (DIY: DistroKid/TuneCore/CD Baby/Ditto/LANDR/UnitedMasters/Amuse)** | **R - 28** | Warn if after R - 21. Error if after R - 14, or after the plan's hard minimum (Amuse Artist tier: 14 days, Artist Plus: 10, Artist Pro: 7). |
| Upload to Symphonic or label services (Label Worx, LabelGrid, Believe) | R - 42 | Warn if after R - 35. Error if after R - 14. |
| Beatport/Traxsource exclusive start (optional) | R - 14 (exclusive) | Exclusive window of at least 14 days. Set the DSP release date to exclusive start + 14 days or more. |
| First-time Beatport label approval requested | R - 56 | 5-14 business days of approval before the release can be scheduled |
| Check release appears in Spotify for Artists "Upcoming" | Upload + 2-3 days | If it is missing 5 days after upload, contact the distributor |
| Last safe date to change the release date | R - 21 | A change resets review and redistribution (2-7 days) |
| Holiday-season release (late Nov to early Jan) | Add 14 days to every upload milestone | CD Baby and LabelGrid recommend submitting 6 weeks ahead for the holidays |

Calculation note: treat "business days" as Mon-Fri and add a holiday buffer. A plan generated from R must never schedule the upload on a weekend.

## Sources

- DistroKid, "If I Specify a Custom Release Date…": https://support.distrokid.com/hc/en-us/articles/360013534454
- DistroKid, "Setting a Future Release Date": https://support.distrokid.com/hc/en-us/articles/360013535014-Setting-a-Future-Release-Date
- TuneCore, "How long does it take for my music to go live in stores?": https://support.tunecore.com/hc/en-us/articles/115006685548
- CD Baby, "How to choose a release date for your music": https://support.cdbaby.com/hc/en-us/articles/360013728951
- Amuse, "Release Times & Scheduling": https://support.amuse.io/en/articles/107711-when-will-my-release-go-live
- Ditto, "How long before my release date should I upload my music?": https://support.dittomusic.com/en/articles/4280841-how-long-before-my-release-date-should-i-upload-my-music
- LANDR, "Can I set a custom release date…": https://support.landr.com/hc/en-us/articles/115012243087-Can-I-set-a-custom-release-date-
- UnitedMasters, "5 tips for submitting your next release": https://news.unitedmasters.com/blog/unitedmasters-distribution-tips
- Symphonic, "Best Practices for Maximum Release Potential": https://blog.symphonic.com/2024/02/06/best-practices-for-maximum-release-potential-2/
- Label Worx, "How do I set the Release Date?": https://support.label-worx.com/hc/en-us/articles/21859473552658-How-do-I-set-the-Release-Date
- LabelGrid, "Distribution Lead Times": https://help.labelgrid.com/en/distribution/lead-times/
- LabelGrid, "Beatport Requirements": https://help.labelgrid.com/en/distribution/beatport-requirements/
- Spotify Provider Support, "Artwork and Audio Specifications": https://providersupport.spotify.com/article/audio-and-artwork-specifications
- Spotify, "Canvas guidelines": https://support.spotify.com/us/artists/article/canvas-guidelines/
- Spotify, "Unreleased music in Spotify for Artists": https://support.spotify.com/us/artists/article/unreleased-music-in-spotify-for-artists/
- Apple Music Pitch (deadlines): https://musicconnect.apple.com/support/5575-apple-music-pitch
