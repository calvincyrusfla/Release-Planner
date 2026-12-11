# Verification policy

How facts get into `docs/` and `knowledge/`, how uncertainty is marked, and when to re-check.

## 1. Source preference (best first)

1. **Official help centre / docs of the platform the fact is about** (support.spotify.com,
   artists.apple.com, musicconnect.apple.com, support.google.com/youtube, help.instagram.com,
   support.tiktok.com, docs.x.com, distributor help centres).
2. **Official newsroom / blog of that platform** (newsroom.tiktok.com, artists.spotify.com/blog,
   blog.symphonic.com). Good for announcements; check the date, they go stale.
3. **Another platform's official page describing it** (e.g. LabelGrid describing Beatport, TuneCore
   describing store times). Note whose page it is.
4. **Reputable trade press quoting the platform** (Social Media Today, TechCrunch, EDM.com).
5. **Third-party guides / vendors** (Dynamoi, Artistrack, RouteNote, one-submit). Flag any
   commercial interest (e.g. RouteNote sells a product competing with ToneDen).

Two independent tier-4/5 sources that agree are still **unverified** until a tier-1/2 page confirms.

## 2. Marking rules

- Append **(unverified)** in bold right after the claim, in the same sentence or table cell.
  Variants with a reason are fine: **(unverified, seen in search snippet only)**,
  **(convention, unverified)**, **(unverified on an official Spotify page)**.
- Never remove a marker without adding the official URL that confirms the fact, and the date.
- Distinguish **platform limits** from **app heuristics** ("<= 200-char curator note" is ours, not
  SubmitHub's). Label heuristics as such; they don't need "(unverified)" but must not be presented
  as platform rules.
- When a fact is copied into app rules data, carry `verified: false` and a `source` URL, and show
  an info tooltip in the UI.
- Record the check date: "Checked 2026-12-11" at the top of each doc; per-fact dates for volatile facts.
- When sources disagree, state the range and the chosen app default with the reason
  (e.g. press lead time 2-8 weeks; app default R-28).

## 3. Re-check cadence

| Category | Cadence | Examples |
|---|---|---|
| Volatile (see section 4) | **Monthly**, and before every app release | Hashtag cap, tool shutdowns, API access, caption limits |
| Platform limits and pitch windows | **Quarterly** | Spotify 7-day rule, Apple R-10/R-7, Countdown Pages eligibility, Discovery Mode thresholds, Shorts length |
| Distributor lead times and plans | **Every 6 months** | DistroKid 4 weeks, Amuse tier minimums, Symphonic 5-6 weeks |
| Conventions / best practice | **Yearly** | Posting frequency, press email length, follow-up timing |
| All URLs | Every change + monthly link check (`link-checker`) | 404s, redirects, renamed help articles |

Re-check procedure:
1. Open the official page (or search excerpt if blocked); confirm the number and wording.
2. If unchanged: update the "Checked" date only.
3. If changed: edit `docs/<topic>.md` first, then every `knowledge/` note that repeats the fact
   (grep for the number), then `source-register.md`, then tell `music-marketer`, `copywriter` and
   `qa-tester` (rules data and tests may need updating).
4. If a source disappears: find a replacement; mark the old row "superseded YYYY-MM-DD".

## 4. Known volatile facts (watch list)

| Fact | Current state (2026-12-11) | Why volatile | Where used |
|---|---|---|---|
| **Spotify pitch description 500 characters** | Enforced by app; **unverified** on an official page | Only third-party guides state it; form not visible without login | SP, PB, copywriter/length-limits |
| **ToneDen** | **Shut down 1 Dec 2026**; pre-save links dead, saves don't transfer | Source is RouteNote (a competitor) citing ToneDen's FAQ | PS, promo-cadence, caption-style |
| **Hypeddit / SoundCloud API** | SoundCloud paused Hypeddit's API (June 2026); SoundCloud follow/repost/like steps optional and unenforced | Could be restored or extended to other gate tools | PS, promo-cadence |
| **Instagram hashtag cap = 5** | Announced 19 Dec 2025 (Mosseri), gradual rollout; help page not retrieved | Rollout status and exact rule may change; API still says 30 | SC, copywriter |
| TikTok caption 4,000 in-app / 2,200 API | Secondary sources only | No official TikTok page found | SC, copywriter |
| TikTok Artist tag needs 4+ songs | **Unverified** | Eligibility rules change | SC |
| TikTok max upload 60 min | Started as a 2024 test | Test features change | SC |
| Spotify video pitching | Rolling out in 2026 | New feature, rules may change | SP |
| Countdown Pages: EP/album only, 3,000+ MAL | Official | Spotify may open it to singles | SP, PS |
| Discovery Mode: 25k listeners, 30% commission | Official | Policy and regulatory pressure | SP |
| SubmitHub premium rules: 72 h, 60 s listen | Official since Aug 2023 (older 48 h / 20 s guides are outdated) | Platform tweaks rules | PB |
| Groover price ~2 EUR per contact | Official-ish (help + review) | Pricing changes | PB |
| Amazon pitch free text 1,000 chars | **Unverified** | Not on official page | SP |
| Ditto Apple/YouTube 2-week minimum | **Unverified (snippet only)** | — | DL |
| Believe / label-services 4-8 weeks | **Unverified** | No public number | DL |
| Show.co status, Linkfire feature details | **Unverified** | Legacy / enterprise | PS |
| Threads 10K text attachment, 1 topic tag | Sept 2025 feature; tag rule medium confidence | New product, changes often | SC |
| Shorts > 60 s with Content ID claim blocked globally | Official YouTube Help | Policy could change | SC, promo-cadence |

## 5. Network-blocked hosts (research sandbox)

During Phase 1 research (2026-12-11) the sandbox's network policy **blocked direct fetches** of:
support.spotify.com / artists.spotify.com (Spotify), support.distrokid.com, docs.netlify.com,
vite.dev, support.google.com (YouTube), help.instagram.com, support.tiktok.com, submithub.com,
help.groover.co.

Consequences and rules:
- Facts from these hosts came from a **scraping service** or **search-result excerpts** of the
  official page. They are treated as official but are marked "excerpt" in the source register.
- If a fetch fails with a proxy 403, that is the sandbox, not a dead link. Do not mark the URL
  broken; try a search excerpt or a scraping tool, and note the method.
- `link-checker` must not report these hosts as 404 based on sandbox failures alone.
- When an agent later gets direct access, re-verify the most important blocked-host facts first:
  Spotify 500 chars, Spotify 7-day rule, Countdown Pages eligibility, Instagram hashtag cap, TikTok caption limit.

## 6. Ethics and neutrality

- Never add sources that sell guaranteed streams, followers or placements; if one is needed to
  explain a risk, cite Spotify's policy page instead.
- Note commercial interest when a source sells a competing product.
- Prefer neutral, durable URLs (help articles) over campaign landing pages.

## Sources

- docs index and verification note: `docs/README.md` (repo-local)
- Spotify pitching (500-char not stated): https://support.spotify.com/us/artists/article/pitching-music-and-videos-to-playlist-editors/
- Dynamoi, 500-char claim (third party): https://dynamoi.com/learn/playlist-pitching/what-is-the-spotify-pitch-character-limit
- RouteNote, ToneDen shutdown: https://routenote.com/radar/what-happens-to-your-toneden-pre-saves-after-december-1/
- EDM.com, SoundCloud cuts Hypeddit API: https://edm.com/news/soundcloud-cuts-hypeddit-api-access-free-download-campaigns/
- Social Media Today, Instagram 5 hashtags: https://www.socialmediatoday.com/news/instagram-implements-new-limits-on-hashtag-use/808309/
- RecurPost, TikTok caption limits: https://recurpost.com/tiktok-scheduler/tiktok-character-limits-and-hashtags/
- TechCrunch, TikTok 60-minute uploads test: https://techcrunch.com/2024/05/16/tiktok-upload-60-minute-videos
- Spotify, Countdown Pages: https://support.spotify.com/us/artists/article/getting-started-with-countdown-pages-on-spotify/
- Spotify, Discovery Mode: https://support.spotify.com/us/artists/article/using-discovery-mode-in-spotify-for-artists/
- SubmitHub, premium credit rules: https://www.submithub.com/story/new-premium-credit-rules
- Amazon Music for Artists, Pitch Tool: https://intercom.help/amazon-music-for-artists/en/articles/6971478-pitch-tool
- YouTube Help, three-minute Shorts: https://support.google.com/youtube/answer/15424877?hl=en
- Spotify, services that guarantee streams: https://artists.spotify.com/help/article/third-party-services-that-guarantee-streams
