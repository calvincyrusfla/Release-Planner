---
name: platform-character-limits
description: "The real character, word and hashtag limits the app enforces for every generated text, and how to count and truncate safely. Use when generating, displaying or testing copy length."
---

# Platform character limits

| Key | Limit | Unit | Status | Source |
|---|---|---|---|---|
| spotifyPitch | 500 | chars | unverified (third-party consensus) | docs/spotify-editorial-pitching.md |
| instagramCaption | 2200 | chars | verified | docs/social-promo-cadence.md |
| instagramHashtags | 5 | tags | press coverage of Dec 2025 change | docs/social-promo-cadence.md |
| tiktokCaption | 2200 | chars | safe limit (4,000 in app) | docs/social-promo-cadence.md |
| xPost | 280 | chars | verified (free accounts) | docs/social-promo-cadence.md |
| threadsPost | 500 | chars | verified | docs/social-promo-cadence.md |
| shortsTitle | 100 | chars | verified | docs/social-promo-cadence.md |
| shortsDescription | 5000 | chars | verified | docs/social-promo-cadence.md |
| emailSubject | 60 | chars | best practice | docs/playlist-and-blog-pitching.md |
| pressEmail | 200 | words | best practice | docs/playlist-and-blog-pitching.md |
| curatorEmail | 120 | words | app heuristic | docs/playlist-and-blog-pitching.md |
| shortBio | 100 | words | best practice | knowledge/copywriter/ |

## Counting
- Characters: `[...text].length` (code points), so emoji count as one character.
- Words: `text.trim().split(/\s+/).filter(Boolean).length`.

## Truncation
Fill the template, then if it's over the limit drop optional clauses in priority order. Only as a last resort cut at a word boundary and add "…". Show a live count (`123 / 500`), and mark the text in red when it's over.
