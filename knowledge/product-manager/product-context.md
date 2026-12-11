# Product context: who the app is for and what it must (and must not) do

## The product in one line

The Release-Plan Generator runs only in the browser (React + Vite, hosted on Netlify). It turns one track's details into three outputs: a **release timeline** counted back from release day **R**, **pitch copy**, and a **promo calendar** (about R-42 to R+28). Each output can be copied, printed or downloaded.

## Target users

| Persona | Situation | What they need from the app |
|---|---|---|
| **Independent electronic/dance artist** (house, techno, DnB, melodic, bass) | Self-releases singles through a DIY distributor (DistroKid, TuneCore, CD Baby, Ditto). Has no manager and a small budget. | A dated checklist so they don't miss upload and pitch windows, plus ready-to-edit pitch text and captions. |
| **Small label manager** | Runs releases through Label Worx, Symphonic or LabelGrid, often with Beatport delivery. Releases several tracks a month. | Consistent plans for each release, longer lead times, and exportable calendars (`.ics`) for the team. |
| **Artist with a team of 1–2** (friend or manager) | Shares the plan with someone else. | Print and `.txt`/`.md` export to share, with no accounts needed. |

## Pain points (from the Phase 1 research)

1. **Missed lead times.** Distributors need weeks, not days: DistroKid at least 4 weeks, TuneCore 3–4, CD Baby at least 3, Symphonic at least 5, Label Worx 5–6, and Beatport takes 3–7 business days to process. Uploading late kills the chance of an editorial pitch. See [distributor-lead-times.md](../../docs/distributor-lead-times.md).
2. **The Spotify pitch window is easy to miss.** The pitch must go in at least 7 days before release (target R-21), covers one unreleased song at a time, and has a roughly 500-character limit **(unverified)**. Apple Music Pitch goes through the distributor (R-10). See [spotify-editorial-pitching.md](../../docs/spotify-editorial-pitching.md).
3. **Pre-save timing and tools change.** Launch at R-21 (range R-28 to R-14), with reminders at R-14, R-7 and R-2. ToneDen shut down on 1 Dec 2026. Countdown Pages have eligibility limits. See [pre-save-campaigns.md](../../docs/pre-save-campaigns.md).
4. **Writing pitches is slow and awkward.** Press goes out at R-28 and premieres at R-35. Emails should be 100–200 words with a subject of 60 characters or fewer, a private streaming link and no attachments, and get one follow-up after about 7 days. See [playlist-and-blog-pitching.md](../../docs/playlist-and-blog-pitching.md).
5. **Social cadence and limits are hard to track.** IG allows 2,200 characters and 5 hashtags at most, TikTok 2,200 via the API, Shorts titles 100, X 280 and Threads 500. Phases run from tease (R-42) to sustain (R+28). See [social-promo-cadence.md](../../docs/social-promo-cadence.md).
6. **Scams.** Services selling "guaranteed streams or placements" put the release at risk of removal and of losing royalties.

## Inputs (the track-details object)

Artist, title, genre, BPM, key, mood, release date, label, distributor, target playlists/DSPs, budget, and social handles. The PM defines the exact field names, types and validation in `docs/requirements.md`. Both the marketer and the copywriter build against it.

## The three outputs

1. **Release timeline:** milestones as offsets from R, such as master and artwork by R-35, upload by R-28 (or earlier, depending on the distributor), Spotify pitch at R-21, pre-save at R-21, Apple pitch at R-10, release week, and post-release. Each milestone has a date, an owner action and a source link. Missed dates are flagged when the runway is short.
2. **Pitch copy:** Spotify for Artists pitch, press/blog email, curator email, short bio, and captions per platform. Every piece stays within its platform's limit and shows a live character counter.
3. **Promo calendar (about R-42 to R+28):** tease, announce, pre-save, release week, then sustain, with channel and content idea per day. It exports to `.ics` (RFC 5545) and `.txt`/`.md`.

Every output has **copy**, **print** and **download** actions. A **Resources** page lists every source.

## Non-goals (v1)

- **No backend:** no server, database, accounts or API keys. Nothing leaves the browser.
- **No live integrations** with Spotify, distributors or social APIs. The app links to them but never calls them.
- **No analytics or tracking scripts.**
- No auto-posting to social media, and no submitting pitches on the user's behalf.
- No guarantees: the app gives planning advice, not promises of playlist placement.

## Ethical constraints

- **Never suggest paying for guaranteed streams, followers or playlist placement.** Spotify's policy on artificial streaming says such services can lead to streams being removed, royalties withheld and releases taken down. If the user's input mentions such a service, show a warning with the policy link.
- Paid services that charge for a curator's *time and feedback* (SubmitHub, Groover) may be mentioned, provided they are described honestly as giving no guarantee.
- Mark unverified figures as such in the UI or on the Resources page, especially the 500-character Spotify pitch limit.
- Privacy: the user's data stays local. If you use `localStorage`, say so and offer a "clear" action.

## Links

- Research index: [docs/README.md](../../docs/README.md)
- Team and dependency flow: [docs/expert-roster.md](../../docs/expert-roster.md)
- Deploy constraints: [docs/netlify-vite-deploy.md](../../docs/netlify-vite-deploy.md)

## Sources

- Spotify, artificial streaming and paid third-party services that guarantee streams: https://artists.spotify.com/help/article/third-party-services-that-guarantee-streams
- Spotify, artificial streaming overview: https://artists.spotify.com/artificial-streaming
- Spotify, pitching music to playlist editors: https://support.spotify.com/us/artists/article/pitching-music-and-videos-to-playlist-editors/
- DistroKid, setting a future release date: https://support.distrokid.com/hc/en-us/articles/360013535014-Setting-a-Future-Release-Date
- Apple Music Pitch: https://musicconnect.apple.com/support/5575-apple-music-pitch
- SubmitHub, premium credit rules: https://www.submithub.com/story/new-premium-credit-rules
- Groover pitch guide: https://help.groover.co/en/articles/3522674-write-the-perfect-pitch-for-your-song
