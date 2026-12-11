# Test report: Release-Plan Generator

Owner: qa-tester (Tess). Phase 4, step 4a (part 1): Vitest unit tests for `src/lib`.
Run date: 2026-12-11. Vitest 5.1.2, Node 22.23.5.

## How to run

No extra npm scripts or packages are needed. `TZ` has to be set before the Node process starts, so put it on the command line:

```bash
TZ=UTC npx vitest run
TZ=Pacific/Kiritimati npx vitest run      # UTC+14, no DST
TZ=America/Los_Angeles npx vitest run     # UTC-8/-7; US DST starts 2027-03-14, ends 2027-11-07
```

`npm test` runs `vitest run` in the machine's own zone. The release gate is all three commands above.

## Unit test results (src/lib)

| Time zone | Files | Tests | Passed | Failed |
|---|---|---|---|---|
| `UTC` | 9 | 322 | 322 | 0 |
| `Pacific/Kiritimati` (UTC+14) | 9 | 322 | 322 | 0 |
| `America/Los_Angeles` (DST) | 9 | 322 | 322 | 0 |

| File | Tests | Covers |
|---|---|---|
| `src/lib/dates.test.js` | 82 | `isValidISODate` (FR-02 bad dates, leap and century years), `addDays`/`diffDays` across month, year, leap and US/EU DST boundaries, round trip -120..120 days, `todayISO` at 00:01 and 23:59, `formatLong`/`formatShort`/`weekdayShort`, and a static check that no `src/lib` module calls `new Date('YYYY-MM-DD')` or `Date.parse` |
| `src/lib/validate.test.js` | 34 | FR-01 required fields, empty form, trimming, 100/101-char limits, Unicode, distributor enum, FR-02 date message, BPM message and range, budget, handles, URL, email, DSPs, release type |
| `src/lib/timeline.test.js` | 82 | FR-03 (hard numbers plus every milestone = R + offset derived from `MILESTONES`), FR-04 (Symphonic, DistroKid, every distributor in `DISTRIBUTOR_LEAD_TIMES`, Label Worx, unknown → Other, Believe "unverified"), FR-05 (R-13), FR-06 (R-4), release today, FR-07 (R+15, R+28, R+29, R+36), FR-08 DSP filters, runway level boundaries (R-42/41/28/27/0/-1/-28/-29), the status rule for every day from R-60 to R+28 (DistroKid, Symphonic, LANDR), leap, year and DST boundaries, 100-char inputs, invalid release dates (no items, no crash, no NaN), determinism and no mutation |
| `src/lib/promo.test.js` | 35 | FR-10: 71 entries R-42..R+28, phase ranges, `FIXED_DAYS` overrides, weekly pattern, Story rest days, caption injection via `{ captions }`, clipping to today (7 cases), announce on today after R-28, ended state after R+28, handle filtering per channel, leap/year/DST windows, caption limits per channel with 100-char inputs and ≤ 5 Instagram hashtags |
| `src/lib/limits.test.js` | 24 | `countUnits` (code points, emoji, words, tags), `fitText` level order, exact-limit fit, word-boundary truncation with "…", word units, no split surrogate pairs, an over-long single word |
| `src/lib/copy.test.js` | 14 | FR-09: all 10 keys with the §3 limit and unit, `count` recomputed, ≤ limit, no `{`, `undefined`, `null` or dangling punctuation, press subject contains artist and title, long-date formatting in the Spotify pitch, 100-char title + 120-char mood, 100-char artist + title, six "today" values, Unicode, EP/album, FR-14 (no generated copy trips the ethics guard) |
| `src/lib/ics.test.js` | 20 | `escapeText`, `foldLine` (ASCII and multi-byte, octets not characters), `toICS`: CRLF only, ≤ 75 octets per line, envelope, `VERSION:2.0`, `PRODID`, `X-WR-CALNAME`, DTEND = next day across 31 Dec, 28 Feb (leap and non-leap) and DST, DTSTAMP UTC, unique UIDs, escaping; full pipeline timeline/promo → `timelineToEvents`/`promoToEvents` → `toICS` |
| `src/lib/exporters.test.js` | 18 | `slugify` (punctuation, `&` → `and`, accents, emoji), `fileName` `<artist>-<title>-<kind>.<ext>`, 100-char and non-Latin names |
| `src/lib/ethics.test.js` | 13 | FR-14 phrases (case-insensitive) flagged; normal copy, empty, null and undefined not flagged |

Two expectations in my first draft were wrong and were corrected, not loosened: `slugify('Drum & Bass')` is `drum-and-bass` (spec silent; this matches the hashtag helper), and a `-0` vs `0` comparison in my own loop. The ICS tests now build events in the real shape `{ uid, date, summary, description, categories }` that `exporters.js` produces.

## Bugs for Kai

No failing tests: none of the unit tests found a code bug.

Low-severity observations (no test fails on these, because neither is in the written contract):
1. `src/lib/ics.js` `toICS`: if an event has no `uid`, it writes `UID:undefined`, so two such events share one UID. All current callers (`timelineToEvents`, `promoToEvents`) set a UID, so the app is not affected. Suggestion: fall back to `<slug(summary)>-<yyyymmdd>-<index>@release-plan-generator`.
2. `src/lib/promo.js` `buildPromo`: without the `{ captions }` option every `caption` is `''`. That is fine if `App.jsx` always passes `CAPTIONS`. The browser check (step 4b) will confirm it.

## Gaps for other owners (data, not code)

- **FR-05 wording vs data (Dex, `src/data/timelineRules.js`):** FR-05 says a missed `spotify-pitch` howTo mentions algorithmic playlists "(Release Radar)". `MISSED_ADVICE['spotify-pitch']` says "algorithmic playlists" and "pitch your next single", but never names Release Radar. The test checks "algorithmic" and "next single". Either add "Release Radar" to the advice or relax FR-05 (Priya).
- **Spec ambiguity:** for today = R, the spec doesn't say whether `mode` is `pre-release` or `post-release`. The test only checks that it isn't `ended`. The implementation returns `pre-release` (critical runway), which is consistent with "post-release when today > R".

## Not covered yet (step 4b)

Browser checks with Playwright: form, tabs, copy, print, downloads, `.ics` download, Resources page, 390×844 mobile layout, console errors, plus the FR-11/12/13/15 UI acceptance criteria.
