# Research index — Release-Plan Generator

Phase 1 research for an in-browser release-plan generator for independent electronic/dance artists and small labels. Each file covers one topic and ends with a **Rules of thumb for the app** section (offsets from release day **R**) and a **Sources** section.

> **About verification:** the research sandbox's network blocked direct fetches of several official help centres (Spotify, DistroKid, Netlify, Vite, YouTube, SubmitHub, Groover). Pages were read through a scraping service or from search excerpts of the official pages instead. Any figure that could not be confirmed on an official page is marked **(unverified)** in its file. The most important one is the **500-character Spotify pitch limit**: every third-party guide says so, but no official Spotify page confirmed it.

| # | Topic | File | Key numbers |
|---|---|---|---|
| 1 | Distributor lead times, specs, metadata | [distributor-lead-times.md](distributor-lead-times.md) | DistroKid ≥ 4 weeks, TuneCore 3–4 weeks, CD Baby ≥ 3 weeks, Symphonic ≥ 5 weeks, Label Worx 5–6 weeks; Beatport 3–7 business days to process; master and artwork due by R-35, upload by R-28 |
| 2 | Spotify for Artists editorial pitch | [spotify-editorial-pitching.md](spotify-editorial-pitching.md) | Pitch ≥ 7 days before release (target R-21); one unreleased song at a time; 500-character pitch (unverified); Apple Music Pitch R-10 via the distributor; Canvas 3–8 s, 9:16 |
| 3 | Pre-save campaigns | [pre-save-campaigns.md](pre-save-campaigns.md) | Launch at R-21 (range R-28 to R-14); reminders at R-14, R-7 and R-2; Countdown Pages only for albums and EPs from artists with 3,000+ monthly listeners; ToneDen shut down 1 Dec 2026 |
| 4 | Playlist and blog pitching etiquette | [playlist-and-blog-pitching.md](playlist-and-blog-pitching.md) | Press at R-28, premieres at R-35; emails of 100–200 words; subject ≤ 60 characters; private streaming link, no attachments; one follow-up after about 7 days; never pay for guaranteed placements |
| 5 | Social promo cadence (IG, TikTok, Shorts, X, Threads) | [social-promo-cadence.md](social-promo-cadence.md) | IG caption 2,200 characters and max 5 hashtags (since Dec 2025); TikTok 2,200 characters when posted via API (4,000 in the app); Shorts up to 3 minutes, title 100 characters; X 280; Threads 500; phases from tease at R-42 to sustain at R+28 |
| 6 | Deploying a static React + Vite app on Netlify | [netlify-vite-deploy.md](netlify-vite-deploy.md) | `npm run build` → `dist`; `NODE_VERSION` in `netlify.toml`; SPA rewrite `/* → /index.html 200` |
| 7 | Claude Code subagents and skills (for Phase 3) | [claude-code-agents-and-skills.md](claude-code-agents-and-skills.md) | `.claude/agents/*.md` with `name`, `description`, `tools`, `model`, `skills`; `.claude/skills/<name>/SKILL.md` |

## Key sources

### Distribution and DSPs
- Spotify pitching to editors: https://support.spotify.com/us/artists/article/pitching-music-and-videos-to-playlist-editors/
- Spotify Release Radar: https://support.spotify.com/us/artists/article/getting-music-on-release-radar/
- Spotify Countdown Pages: https://support.spotify.com/us/artists/article/getting-started-with-countdown-pages-on-spotify/
- Spotify Canvas guidelines: https://support.spotify.com/us/artists/article/canvas-guidelines/
- Spotify audio and artwork specs: https://providersupport.spotify.com/article/audio-and-artwork-specifications
- Spotify on third-party services that guarantee streams: https://artists.spotify.com/help/article/third-party-services-that-guarantee-streams
- DistroKid future release dates: https://support.distrokid.com/hc/en-us/articles/360013535014-Setting-a-Future-Release-Date
- DistroKid HyperFollow: https://support.distrokid.com/hc/en-us/articles/360013647913-What-Is-HyperFollow
- TuneCore: https://support.tunecore.com/hc/en-us/articles/115006685548
- CD Baby: https://support.cdbaby.com/hc/en-us/articles/360013728951
- Ditto: https://support.dittomusic.com/en/articles/4280841-how-long-before-my-release-date-should-i-upload-my-music
- Symphonic best practices: https://blog.symphonic.com/2024/02/06/best-practices-for-maximum-release-potential-2/
- Label Worx release dates: https://support.label-worx.com/hc/en-us/articles/21859473552658-How-do-I-set-the-Release-Date
- LabelGrid lead times: https://help.labelgrid.com/en/distribution/lead-times/
- LabelGrid Beatport requirements: https://help.labelgrid.com/en/distribution/beatport-requirements/
- Apple Music Pitch: https://musicconnect.apple.com/support/5575-apple-music-pitch
- Apple Music pre-adds: https://artists.apple.com/support/1118-apple-music-pre-adds
- Amazon Music for Artists pitch tool: https://intercom.help/amazon-music-for-artists/en/articles/6971478-pitch-tool

### Pitching and promo
- SubmitHub premium credit rules: https://www.submithub.com/story/new-premium-credit-rules
- Groover pitch guide: https://help.groover.co/en/articles/3522674-write-the-perfect-pitch-for-your-song
- Inflyte FAQ: https://inflyteapp.com/faq
- CD Baby press coverage guide: https://diymusician.cdbaby.com/music-marketing/guide-to-press-coverage/
- Ditto blog premieres: https://dittomusic.com/en/blog/how-to-get-a-blog-premiere-for-a-song
- YouTube Shorts length: https://support.google.com/youtube/answer/15424877
- TikTok Artist Account: https://newsroom.tiktok.com/introducing-the-artist-account-to-boost-discoverability-on-tiktok?lang=en-GB
- Instagram hashtag limit: https://www.socialmediatoday.com/news/instagram-implements-new-limits-on-hashtag-use/808309/
- Buffer TikTok frequency study: https://buffer.com/resources/how-often-should-you-post-on-tiktok/
- Buffer Instagram frequency: https://buffer.com/library/how-often-to-post-on-instagram/

### Build and deploy
- Netlify Vite guide: https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/
- Netlify file-based config: https://docs.netlify.com/build/configure-builds/file-based-configuration/
- Netlify redirects: https://docs.netlify.com/manage/routing/redirects/overview/
- Vite static deploy: https://vite.dev/guide/static-deploy
- Claude Code subagents: https://code.claude.com/docs/en/sub-agents
- Claude Code skills: https://code.claude.com/docs/en/skills

Each topic file has the full source list.

## Team design

- [expert-roster.md](expert-roster.md): the AI software team (Phase 2), with roles, one-line jobs and a skill-sharing matrix.
