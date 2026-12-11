# Test report: Release-Plan Generator

Owner: qa-tester (Tess). Phase 4, step 4a: Vitest unit tests for `src/lib`. Step 4b: Playwright browser check (see [Browser check](#browser-check)).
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

## Unit tests re-run with step 4b (2026-12-11)

| Time zone | Files | Tests | Passed | Failed |
|---|---|---|---|---|
| `UTC` | 9 | 322 | 322 | 0 |
| `America/Los_Angeles` (DST) | 9 | 322 | 322 | 0 |

## Browser check

Script: [`scripts/browser-check.cjs`](../scripts/browser-check.cjs) (CommonJS, global Playwright, no install step). It prints PASS/FAIL per check and exits 1 on any failure.

```bash
npm run build
npx vite preview --port 4173 --strictPort &      # note the PID, kill it afterwards
NODE_PATH=/opt/node22/lib/node_modules node scripts/browser-check.cjs
```

Environment:
- Headless Chromium 158.0.8127.88 via Playwright 1.63.0 (`/opt/node22/lib/node_modules`, browsers in `/opt/pw-browsers`), Node 22.
- Target: `vite preview` of the production build (`npm run build`: JS 334.78 kB, **105.02 kB gzipped**, within NFR-05's 250 kB).
- Desktop context 1280×900, mobile context 390×844 (`isMobile`, `hasTouch`), `deviceScaleFactor` 1, locale `en-GB`, time zone `Europe/Berlin`.
- "Today" frozen with `context.clock.setFixedTime('2026-12-11T10:00:00')`; runway scenarios set the release date relative to it (R-84 example, R-20, R-4, R, R+10, R+40).
- Clipboard permissions granted; `window.print` stubbed with a call counter via `addInitScript`; downloads saved and read back.

### Result: 48 checks, 48 passed, 0 failed

| # | Check | Detail | Result |
|---|---|---|---|
| 1 | Page loads with no console/page errors | title "Release-Plan Generator" | PASS |
| 2a | FR-01 empty submit: 5 required-field errors, nothing generated | 5 errors, focus moved to #f-artist | PASS |
| 2b | FR-01 BPM 300 on blur shows "BPM must be 40–220" | — | PASS |
| 2c | FR-02 empty date shows "Enter a real date as YYYY-MM-DD" | — | PASS |
| 2d | FR-02 browser date input rejects 2027-02-30 and 2027-13-01 (sanitised to empty → error) | — | PASS |
| 2e | FR-02 invalid saved date (2027-02-30 in localStorage) is rejected on submit | — | PASS |
| 3a | Fill example → Generate → three tabs | release 2027-03-05 | PASS |
| 3b | Tabs keyboard: ArrowRight/ArrowLeft/Home/End move aria-selected and focus | — | PASS |
| 4a | Timeline: items with dates, phase chips, text status pills | 24 items, sorted, no runway banner at R-84 | PASS |
| 5a | Pitch Copy: 10 cards with "n / limit unit" counters | 436 / 500 chars; 54 / 60 chars; 91 / 200 words; … | PASS |
| 5b | FR-09 Spotify pitch over 500 chars → over state with text | 510 / 500 chars · 10 over | PASS |
| 5c | FR-14 typing "guaranteed streams" in a copy box shows the ethics warning | policy link https://artists.spotify.com/help/article/third-party-services-that-guarantee-streams | PASS |
| 5d | FR-14 ethics warning also shows for a form field (mood) | — | PASS |
| 5e | FR-09 edit survives switching tabs | — | PASS |
| 6a | FR-11 per-card Copy → clipboard equals card text, live region "Copied" | 54 chars | PASS |
| 6b | FR-11 edited card Copy copies the edited text | — | PASS |
| 6c-Timeline | FR-11 "Copy all" on Timeline puts tab text on clipboard | 147 lines | PASS |
| 6c-Pitch-Copy | FR-11 "Copy all" on Pitch Copy puts tab text on clipboard | 62 lines | PASS |
| 6c-Promo-Calendar | FR-11 "Copy all" on Promo Calendar puts tab text on clipboard | 585 lines | PASS |
| 7-timeline-md | FR-12 Timeline Download .md | nova-lights-night-drive-timeline.md, 13435 bytes | PASS |
| 7-timeline-txt | FR-12 Timeline Download .txt | nova-lights-night-drive-timeline.txt, 12224 bytes | PASS |
| 7-timeline-ics | FR-12 Timeline Download .ics | nova-lights-night-drive-timeline.ics, 24 VEVENTs, 378 lines | PASS |
| 7-copy-md | FR-12 Pitch Copy Download .md | nova-lights-night-drive-copy.md, 3181 bytes | PASS |
| 7-copy-txt | FR-12 Pitch Copy Download .txt | nova-lights-night-drive-copy.txt, 3188 bytes | PASS |
| 7-copy-ics | Pitch Copy has no .ics button | — | PASS |
| 7-promo-md | FR-12 Promo Calendar Download .md | nova-lights-night-drive-promo.md, 26106 bytes | PASS |
| 7-promo-txt | FR-12 Promo Calendar Download .txt | nova-lights-night-drive-promo.txt, 25520 bytes | PASS |
| 7-promo-ics | FR-12 Promo Calendar Download .ics | nova-lights-night-drive-promo.ics, 71 VEVENTs, 961 lines | PASS |
| 8a | FR-11 Print button calls window.print() | — | PASS |
| 8b | FR-11 print media: form, tabs, buttons, nav, footer hidden; active panel visible | black on white | PASS |
| 9a | FR-10 Promo Calendar has 71 days R-42..R+28 when release ≥ 42 days out | 2027-01-22 … 2027-04-02, release marker on 2027-03-05 | PASS |
| 4b | FR-05 release 20 days out → critical banner naming distributor minimum + ASAP/Missed pills | 10 ASAP, 3 Missed | PASS |
| 9b | FR-10 Promo Calendar (R-20): no past days, today + release markers, announce on today | 49 days from 2026-12-11 | PASS |
| 4c | FR-06 release 4 days out → Spotify pitch Missed, < 28-day banner | — | PASS |
| 4d | FR-06 release today → release item shown as "Today" | — | PASS |
| 4e | FR-07 release 10 days ago → Post-release notice, grouped lists, pre-R items Missed | 19 pre-release items all Missed | PASS |
| 4f | FR-07 release 40 days ago → plan window ended notice + Promo Calendar empty state | — | PASS |
| 10 | FR-13 footer "Resources" → groups, links, repo, target=_blank + noopener; back works | 9 groups, 147 external links, 6 unverified labels | PASS |
| 12 | FR-15 reload restores form, plan and copy edits from localStorage | — | PASS |
| 13a | NFR-04 every input/select/textarea has an associated label | 29 controls on Promo tab view, all labelled | PASS |
| 13b | NFR-04 keyboard focus is visible (:focus-visible outline) | 6 stops, e.g. INPUT#f-releaseDate: solid 2px rgb(47, 224, 196) | PASS |
| 13c | NFR-04 tabs pattern roles: tablist/tab/tabpanel with aria-controls/labelledby | — | PASS |
| 13d | WCAG 2.5.8 buttons, tabs and checkbox/radio labels in the planner are ≥ 24×24 px | — | PASS |
| 1b | No console errors or page errors across the desktop run | — | PASS |
| 11a | NFR-03 mobile 390×844: planner (empty) has no horizontal scroll | — | PASS |
| 11b | NFR-03 mobile: generated plan, every tab, no horizontal scroll; tabs tappable | Timeline:390, Pitch Copy:390, Promo Calendar:390 | PASS |
| 11c | NFR-03 mobile: Resources page has no horizontal scroll | — | PASS |
| 11d | No console errors on mobile | — | PASS |

Notes on how the checks work:
- **FR-02 date (2d, 2e):** `<input type=date>` cannot hold `2027-02-30`, `2027-13-01` or `05/03/2027`; Chromium sanitises them to `''`, which then gets the "Enter a real date as YYYY-MM-DD" error. To reach the validator with a non-existent date, 2e plants `releaseDate: '2027-02-30'` in the saved draft (`localStorage`), reloads and submits: the error shows and no tabs are generated.
- **.ics (7-*-ics):** each file starts with `BEGIN:VCALENDAR\r\n`, has only CRLF line endings, no line over 75 octets (UTF-8 bytes), `VERSION:2.0`, `PRODID`, and after unfolding one `BEGIN:VEVENT` per on-screen item (24 timeline items, 71 promo days), unique `UID`s, all-day `DTSTART;VALUE=DATE` and UTC `DTSTAMP` on every event.
- **Downloads:** file names match `<artist>-<title>-<kind>.<ext>` (`nova-lights-night-drive-timeline|copy|promo`), are valid UTF-8, `.md` has `#` headings and `.txt` has none; the Pitch Copy files contain the user's edited text.
- **Print (8b):** with `emulateMedia({ media: 'print' })` the form panel, tablist, nav, footer and every button are hidden, exactly one tab panel is visible, the body is white and text is black. An A4 PDF was also rendered without errors.
- **13d target size:** checkbox and radio inputs are 20×20 px but are wrapped in their `<label>`, which activates them, so the label box is measured as the target (all ≥ 24×24).

### Bugs found

None blocking: every acceptance criterion checked in the browser passed.

Low-severity observations (no check fails on these):

| # | File | Expected | Actual | Owner |
|---|---|---|---|---|
| B1 | `src/data/templates.js` (`spotify-pitch` label) | §3 table label "Spotify for Artists pitch" | Card heading and Copy button say "Spotify editorial pitch" (`aria-label="Copy Spotify editorial pitch"`) | copywriter; product-manager to confirm which label is canonical |
| B2 | `src/components/PromoCalendarView.jsx` + `src/styles/app.css` (`.calendar-day.is-empty`) | On the single-column (mobile) calendar, weekday slots before the first day are not drawn | At 390 px the first week shows four empty placeholder bars before Fri 22 Jan (see `mobile-390-promo.png`); cosmetic, `aria-hidden` so no a11y impact | frontend-developer / ux-ui-designer |

Earlier observation from step 4a resolved: `App.jsx` passes `{ captions: CAPTIONS }` to `buildPromo`, and promo days show captions in the browser (Caption disclosure present; "Copy all" on Promo Calendar includes them).

### Screenshots

All at `deviceScaleFactor` 1, viewport-sized (not full page), 51–250 KB each, in [`docs/screenshots/`](screenshots/):

| View | File |
|---|---|
| Desktop 1280×900 overview (form + Timeline) | [desktop-1280x900.png](screenshots/desktop-1280x900.png) |
| Timeline (R-84, on track) | [desktop-timeline.png](screenshots/desktop-timeline.png) |
| Timeline, short runway (R-20, critical banner) | [desktop-timeline-short-runway.png](screenshots/desktop-timeline-short-runway.png) |
| Timeline, post-release (R+10) | [desktop-timeline-post-release.png](screenshots/desktop-timeline-post-release.png) |
| Pitch Copy | [desktop-pitch-copy.png](screenshots/desktop-pitch-copy.png) |
| Promo Calendar (release week) | [desktop-promo-calendar.png](screenshots/desktop-promo-calendar.png) |
| Print view (Timeline) | [print-timeline.png](screenshots/print-timeline.png) |
| Resources | [desktop-resources.png](screenshots/desktop-resources.png) |
| Mobile 390×844: form | [mobile-390-form.png](screenshots/mobile-390-form.png) |
| Mobile: Timeline / Pitch Copy / Promo | [mobile-390-timeline.png](screenshots/mobile-390-timeline.png), [mobile-390-pitch-copy.png](screenshots/mobile-390-pitch-copy.png), [mobile-390-promo.png](screenshots/mobile-390-promo.png) |
| Mobile: Resources | [mobile-390-resources.png](screenshots/mobile-390-resources.png) |

### Not covered by the browser check

- NFR-01/02 (no network requests after load, offline after load) and import into Google/Apple Calendar: not scripted; manual check recommended.
- Text contrast ratios (NFR-04 4.5:1) were not measured automatically.
- Print on Letter paper (NFR-08) not rendered; A4 PDF only.
