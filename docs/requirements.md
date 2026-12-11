# Requirements: Release-Plan Generator v1

Owner: product-manager (Priya). Readers: music-marketer, copywriter, ux-ui-designer, devops-netlify-engineer, frontend-developer, qa-tester.
Rules come from `docs/` and `.claude/skills/release-timeline-rules/SKILL.md`. Facts marked **(unverified)** in `docs/` stay unverified here and in the UI.

## 1. Problem and users
Independent electronic/dance artists and small labels miss distributor lead times and pitch windows, and they lose hours writing pitches and planning posts ([product-context](../knowledge/product-manager/product-context.md)). Personas: **DIY artist** (DistroKid/TuneCore/CD Baby/Ditto, small budget), **small-label manager** (Label Worx/Symphonic/LabelGrid, Beatport, several releases a month), **artist + 1–2 helpers** (shares the plan by print or file).
The app is a browser-only React + Vite app on Netlify. One form produces three tabs: **Timeline**, **Pitch Copy** and **Promo Calendar**. It uses rules and templates only. There is no API key, backend, database, account or analytics.

## 2. Track-details data contract
The marketer (`src/data/timelineRules.js`, `promoRules.js`), copywriter (`src/data/templates.js`) and developer all code against this object. Strings are trimmed before validation. Empty optional strings become `''`, never `undefined`.

```js
{ artist, title, genre, bpm, key, mood, releaseDate, label, distributor, releaseType,
  playlists, dsps, budget, instagram, tiktok, youtube, x, website, contactEmail }
```

| Field | Type | Req. | Validation / default |
|---|---|---|---|
| `artist` | string | **yes** | 1–100 chars after trim; any Unicode (e.g. `Røyksopp`, `相対性理論`) |
| `title` | string | **yes** | 1–100 chars after trim; any Unicode |
| `genre` | string | **yes** | 1–60 chars (free text, e.g. `melodic house`) |
| `bpm` | number \| null | no | If given: 40–220, up to 1 decimal place; otherwise `null` |
| `key` | string | no | ≤ 20 chars, free text (`A minor`, `8A`) |
| `mood` | string | no | ≤ 120 chars |
| `releaseDate` | string `'YYYY-MM-DD'` | **yes** | Must match `^\d{4}-\d{2}-\d{2}$` **and** be a real calendar date (`2027-02-30` is rejected). Local calendar date, no time zone. Past dates are allowed (post-release mode, FR-07) |
| `label` | string | no | ≤ 100 chars; templates use `artist` when empty ("self-released") |
| `distributor` | enum | **yes** | One of `DistroKid`, `TuneCore`, `CD Baby`, `Amuse`, `Ditto`, `LANDR`, `UnitedMasters`, `Symphonic`, `Label Worx`, `LabelGrid`, `Believe`, `Other` |
| `releaseType` | `'single'\|'ep'\|'album'` | no | Default `'single'` |
| `playlists` | string | no | Comma-separated target playlists, ≤ 500 chars; split on `,`, trimmed, empties dropped |
| `dsps` | string[] | no | Subset of `Spotify`, `Apple Music`, `Amazon Music`, `Beatport`, `Traxsource`, `YouTube Music`, `SoundCloud`, `Deezer`, `Tidal`; no duplicates; default `['Spotify','Apple Music']` |
| `budget` | number \| null | no | USD, ≥ 0, ≤ 1,000,000, up to 2 decimals; otherwise `null` |
| `instagram`, `tiktok`, `x` | string | no | Handle; one leading `@` stripped on save; `[A-Za-z0-9._]{1,30}` (`x`: `[A-Za-z0-9_]{1,15}`) |
| `youtube` | string | no | Handle (`@name`, stored without `@`) or an `https://` URL; ≤ 100 chars |
| `website` | string | no | Valid `https://` or `http://` URL, ≤ 200 chars |
| `contactEmail` | string | no | Matches `^[^\s@]+@[^\s@]+\.[^\s@]+$`, ≤ 254 chars |

Validation runs on submit and on blur. Each invalid field shows an inline message tied to it by `aria-describedby`. Nothing is generated while any field is invalid.

## 3. Output contracts
> Orchestrator note (Vera): these contracts are aligned with the module interfaces given to the music marketer (`src/data/timelineRules.js`, `src/data/promoRules.js`) and the copywriter (`src/data/templates.js`), so all three can be built in parallel.

**Timeline item** (one per applicable milestone: the 21 release-timeline-rules milestones plus conditional extras defined by the marketer, such as Beatport delivery):
`{ id, title, phase, date, idealDate, hardDeadline, status, description, howTo, source }`
- `id`: milestone id from the skill (`plan`, `mixdown`, … `recap`). `phase`: a `PHASES` id from `timelineRules.js`: `prep`, `assets`, `distribution`, `press`, `pitch`, `presave`, `release`, `post`.
- `idealDate` = R + ideal offset. `hardDeadline` = R + hard offset, or `null` where the skill has "—". All dates are `'YYYY-MM-DD'`.
- `status`: `'on-track' | 'asap' | 'missed'`. `date` is the date shown: `idealDate` when on track or missed, today when ASAP.
- `description`: one sentence. `howTo`: 1–3 plain-language steps, including the `MISSED_ADVICE` fallback when missed. `source`: a `docs/*.md` path (the UI links it to the file on GitHub).

**Promo day:** `{ date, offset, phase, channel, format, idea, captionKey, caption }`
- `offset` = days from R (an integer). `phase`: a `PROMO_PHASES` id: `tease` (R-42…R-29), `announce` (R-28…R-22), `presave` (R-21…R-1), `release` (R…R+7), `sustain` (R+8…R+28) ([social-promo-cadence](social-promo-cadence.md)).
- `channel`: a `CHANNELS` key: `instagram`, `tiktok`, `youtube` (YouTube Shorts), `x`, `threads`, `email` or `all`. It is displayed with the channel's label. `format`: for example `Reel`, `Story`, `Carousel`, `Short`, `Post`.
- Rest days in a phase's `weeklyPattern` appear as Story-only days (`format: 'Story'`), so every date has an entry.
- `idea`: one concrete content idea filled from track details. `captionKey`: one of `tease`, `announce`, `presave`, `countdown`, `release`, `releaseWeek`, `sustain`. `caption`: the text rendered from `CAPTIONS[captionKey][channel]`.

**Copy item:** `{ key, label, text, limit, unit, count }`
- `unit`: `'chars' | 'words' | 'tags'`. `count` is computed from `text` in that unit (chars = Unicode code points, `[...text].length`; words = whitespace-separated tokens). `limit` is a number or `null`.
- Each template has `levels`. The engine renders level 0, 1, 2 and so on until the text fits. Only if no level fits does it truncate at a word boundary with "…".
- Required keys and limits in v1:

| key | label | limit | source |
|---|---|---|---|
| `spotify-pitch` | Spotify for Artists pitch | 500 chars **(unverified)** | [spotify-editorial-pitching](spotify-editorial-pitching.md) |
| `press-subject` | Press email subject | 60 chars; must contain artist and title | [playlist-and-blog-pitching](playlist-and-blog-pitching.md) |
| `press-email` | Press/blog pitch email | 200 words (target 100–200) | same |
| `curator-email` | Playlist curator email | 120 words (app heuristic) | same |
| `short-bio` | Short bio | 100 words (target 50–100) | same |
| `instagram-caption` | Instagram release-day caption | 2,200 chars, ≤ 5 hashtags | [social-promo-cadence](social-promo-cadence.md) |
| `tiktok-caption` | TikTok caption | 2,200 chars (safe API limit) | same |
| `x-post` | X post | 280 chars | same |
| `threads-post` | Threads post | 500 chars | same |
| `shorts-title` | YouTube Shorts title | 100 chars | same |

Phase captions for the promo calendar come from `CAPTIONS[captionKey][channel]`: at least 3 variants for each caption key and channel, each within that channel's limit.

## 4. User stories and acceptance criteria
"Today" is injected into the pure functions (`buildTimeline(track, today)`, `buildPromo(track, today)`) so tests are deterministic. Example: R = 2027-03-05.

**FR-01 Track form.** As a DIY artist, I want one form for my track's details, so that every output is filled from the same facts.
- Given the form is empty, When I submit, Then errors show on `artist`, `title`, `genre`, `releaseDate` and `distributor`, and no tabs are generated.
- Given only the five required fields are valid, When I submit, Then all three tabs are generated with no errors.
- Given `bpm` = `300`, When I blur the field, Then "BPM must be 40–220" shows and submit is blocked.

**FR-02 Invalid or empty date.** As an artist, I want a clear error for a bad date, so that I never get a plan built on a wrong day.
- Given `releaseDate` is `''`, `2027-02-30`, `2027-13-01` or `05/03/2027`, When I submit, Then the field shows "Enter a real date as YYYY-MM-DD" and nothing is generated.
- Given `releaseDate` = `2027-03-05`, Then date math never calls `new Date('YYYY-MM-DD')`, and the result is identical in time zones UTC-10 and UTC+14 and across the DST change (test with `TZ`).

**FR-03 Timeline from R.** As a DIY artist, I want milestones counted back from my release date, so that I know the last safe day for each step.
- Given R = 2027-03-05, distributor `DistroKid`, today = 2026-12-11, When I generate, Then `spotify-pitch` has idealDate 2027-02-12, hardDeadline 2027-02-26, status `on-track`; `upload` has idealDate 2027-02-05 and hardDeadline 2027-02-19; `recap` has hardDeadline `null`.
- Then the timeline has at least the 21 core items, sorted by `date` ascending, each with a non-empty `source`.

**FR-04 Distributor lead times.** As a small-label manager, I want the upload date to follow my distributor, so that the plan fits its real lead time ([distributor-lead-times](distributor-lead-times.md)).
- Given distributor `Symphonic` (42/35), When I generate, Then `upload` is idealDate R-42 (2027-01-22) and hardDeadline R-35 (2027-01-29).
- Given `master` and `artwork` would not be at least 7 days before the ideal upload date, Then both move to upload ideal − 7 (Symphonic: R-49, 2027-01-15), and their hardDeadline becomes the earlier of R-21 and the upload hardDeadline. With `DistroKid` (upload R-28) they stay at R-35.
- Given distributor `Believe`, Then the upload item's `howTo` says the 35/21 lead time is unverified.

**FR-05 Short runway (< 6 weeks).** As an artist planning late, I want to see what is still possible, so that I act on the urgent steps first.
- Given today = 2027-02-20 (R-13), DistroKid, When I generate, Then `spotify-pitch` (ideal 02-12, hard 02-26) is `asap` with date 2027-02-20; `upload` (hard 02-19) is `missed` and keeps date 2027-02-05; `presave-reminder-2` (ideal 02-26) is `on-track`.
- Given an item with `hardDeadline` `null` and idealDate < today (e.g. `plan`), Then its status is `asap`.
- Given R is fewer than 42 days after today, Then a runway banner shows. Given fewer than 28 days, Then it also says some distributors may not deliver in time and names the selected distributor's minimum.
- Given a missed `spotify-pitch`, Then `howTo` says Release Radar placement is no longer guaranteed, that the release can still reach algorithmic playlists, and to pitch the next single.

**FR-06 Release under 7 days away.** As an artist releasing this week, I want only the steps I can still do highlighted.
- Given today = 2027-03-01 (R-4), Then `spotify-pitch` (hard 02-26) and `apple-pitch` (hard 02-23) are `missed`, `presave` (hard 03-02) is `asap`, `release` is `on-track`, and the < 28-day banner shows.
- Given today = R, Then `release` is `on-track` and is shown as "Today".

**FR-07 Release in the past.** As an artist whose track is already out, I want a post-release plan, so that I still use the sustain window.
- Given today = 2027-03-20 (R+15), Then a "Post-release" notice shows, all items with offset < 0 are `missed` and grouped under "Before release (for the record)", `remix-content` is `asap`, and `recap` is `on-track`.
- Given today > R+28, Then a notice says the plan window has ended, and the Promo Calendar shows its empty state.

**FR-08 DSP-specific items.** Given `dsps` does not contain `Spotify`, Then `spotify-pitch` is not listed; given no `Apple Music`, Then `apple-pitch` is not listed; given `dsps` is empty, Then both are listed. Given `Beatport` or `Traxsource` is selected, Then the `upload` howTo mentions 3–7 business days of store processing.

**FR-09 Pitch copy.** As an artist, I want ready-to-edit pitch text and captions, so that I don't start from a blank page.
- Given a valid track, Then every key in the §3 table exists with no unfilled `{placeholder}` left in `text`, and empty optional fields leave no dangling words (e.g. no "BPM: ,").
- Given any copy item, Then a live counter shows `count / limit unit`, and an over-limit state (text + colour, not colour alone) shows when `count > limit`.
- Given a 100-char title and 120-char mood, Then `spotify-pitch` is still ≤ 500 chars (via shorter levels) and every caption is within its limit.
- Given I edit a text box, Then the counter updates on each keystroke and my edit survives switching tabs.

**FR-10 Promo calendar.** As an artist, I want a day-by-day plan from R-42 to R+28, so that I post consistently.
- Given today ≤ R-42, Then every date from R-42 to R+28 (71 dates) has at least one promo day, the `phase` matches the ranges in §3, and R has a `release` entry.
- Given today is after R-42, Then no promo day is dated before today; if today is after R-28 and before R, an `announce` entry is placed on today.
- Given an `instagram` handle is empty, Then no promo day uses channel `instagram` (the same applies to `tiktok`, `youtube` and `x`). That slot moves to the next channel the user has; if no handle is given at all, every channel stays as suggested.

**FR-11 Copy and print.** Given any tab, When I press "Copy", Then the tab's plain text is on the clipboard and a polite live region says "Copied". When I press "Print", Then the print view shows only the active output in black on white, with no form, nav or buttons.

**FR-12 Downloads.** As a label manager, I want files I can share and import.
- Given the Timeline or Promo Calendar tab, When I press ".ics", Then a file `<artist>-<title>-<timeline|promo>.ics` (slugified) downloads that is valid RFC 5545: CRLF line endings, lines folded at 75 octets, `VERSION:2.0`, `PRODID`, one all-day `VEVENT` per item (`DTSTART;VALUE=DATE`, `DTEND` = next day), a unique `UID` per event, `DTSTAMP`, and escaped `,` `;` `\`. It imports into Google Calendar and Apple Calendar without errors.
- Given any tab, When I press ".md" or ".txt", Then a UTF-8 file downloads with the same content as the screen (Markdown headings/lists, or plain text).

**FR-13 Resources page.** Given the footer on any page, When I follow "Resources", Then a page lists every URL used in `docs/` Sources, the GitHub repo https://github.com/calvincyrusfla/Release-Planner, Netlify/Vite docs and every `source` from the rules data, grouped by topic. Unverified figures (Spotify 500 chars, Believe lead time, Amazon 1,000 chars) are labelled "(unverified)". Every link opens in a new tab with `rel="noopener noreferrer"`.

**FR-14 Ethics guard.** Given any free-text field contains "guaranteed streams", "guaranteed placement", "buy streams" or "buy followers" (case-insensitive), Then a warning with the Spotify artificial-streaming policy link shows, and no output suggests paid guaranteed streams or placements ([playlist-and-blog-pitching](playlist-and-blog-pitching.md)).

**FR-15 Saved draft (Should).** Given I filled the form, When I reload, Then the form is restored from `localStorage`. A "Clear saved data" button empties it, and the UI states that data stays on this device.

## 5. Non-functional requirements
- **NFR-01 No backend:** after load, the app makes no network requests except to user-clicked links (checked in the DevTools network panel). No API keys, cookies, analytics or third-party scripts.
- **NFR-02 Offline after load:** with the network off after the first load, generate, copy and download still work.
- **NFR-03 Mobile-first:** usable at 360 px wide with no horizontal scroll; touch targets ≥ 24×24 px.
- **NFR-04 Accessibility:** WCAG 2.2 AA: every input has a label, keyboard-only use works, focus is visible, text contrast ≥ 4.5:1, tabs follow the WAI-ARIA tabs pattern.
- **NFR-05 Performance:** generation completes in ≤ 200 ms on a mid-range laptop; JS bundle ≤ 250 KB gzipped.
- **NFR-06 Netlify:** `npm run build` outputs `dist/`; `netlify.toml` sets the build command, publish dir, `NODE_VERSION` and the SPA rewrite `/* → /index.html 200`, so it deploys with zero UI settings ([netlify-vite-deploy](netlify-vite-deploy.md)).
- **NFR-07 Determinism:** timeline and promo builders are pure functions of `(track, today)`, covered by Vitest.
- **NFR-08 Print:** each tab prints on A4 and Letter with no clipped text.

## 6. Scope (MoSCoW)
- **Must (v1):** FR-01 to FR-14, NFR-01 to NFR-07.
- **Should (v1 if time allows):** FR-15 saved draft, NFR-08 print polish, `.txt` in addition to `.md`.
- **Could:** EP/album track list, per-curator 200-char notes, theme toggle, "copy all" across tabs.
- **Won't (v1):** accounts, backend, database, API calls to Spotify/distributors/social networks, auto-posting, pitch submission on the user's behalf, analytics, paid-placement suggestions.

## 7. Definition of done
1. Every FR acceptance criterion has a passing Vitest (logic) or Playwright/manual browser check recorded in `docs/test-report.md`.
2. `npm test` and `npm run build` pass with no errors.
3. Checked in a real browser at 360 px and desktop, keyboard-only, and in print preview.
4. Every fact or limit shown in the UI has its source on the Resources page; unverified ones are labelled.
5. No backend calls, secrets or tracking scripts; Netlify deploy preview builds.
6. Docs are updated, and the orchestrator has merged the work.

## 8. Open questions and decisions
- **Decision:** the skill says to move `master`/`artwork` when the upload date "falls later than" them. The intent is that the master must be ready ≥ 7 days before upload, so FR-04 moves them whenever `masterIdeal > uploadIdeal − 7`. The skill wording should be updated to match.
- **Decision:** items with `hardDeadline: null` are never `missed` before R; in post-release mode every pre-R item is `missed`.
- **Unverified:** Spotify pitch 500 chars; Believe 35/21 days; Amazon pitch 1,000 chars; TikTok 4,000 in-app (2,200 is used as the safe limit).

## 9. v2 backlog
- EP/album mode with per-track pitches and focus-track logic (Spotify pitches one song at a time).
- Amazon Music pitch item and copy (window up to R+14).
- Multiple releases on one calendar (label view) and shareable plan links (URL-encoded, still no backend).
- Long bio (250–400 words) and per-curator 200-char notes.
- Localised UI and date formats; Camelot/key picker; budget allocation suggestions (no paid placements).
- Per-milestone "done" checkboxes saved locally, and `.ics` reminders (`VALARM`).
