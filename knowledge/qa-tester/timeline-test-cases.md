# Timeline edge cases (test matrix)

Release day is **R**. Milestone dates are `R + offset` (offsets roughly -42 .. +28; e.g. master/artwork R-35, distributor upload R-28, Spotify pitch R-21, pre-save R-21, announce, release week, sustain to R+28). "Today" is passed in as a parameter. All dates are local calendar dates.

Assumed API (adjust to the real one in `src/lib/timeline.js`):

```js
buildTimeline(track, rules, today) -> { R, runwayDays, items: [{ id, offset, date, isPast }], warnings, error }
```

## The matrix

| # | Case | today | release (R) | Expect |
|---|---|---|---|---|
| 1 | Comfortable runway | 2026-01-05 | 2026-03-06 (Fri) | `runwayDays` 60; no item `isPast`; no warnings |
| 2 | Exactly 6 weeks | 2026-01-23 | 2026-03-06 | R-42 is today: not past; no short-runway warning |
| 3 | Under 6 weeks | 2026-02-13 | 2026-03-06 | `runwayDays` 21; items before 2026-02-13 flagged `isPast`; short-runway warning |
| 4 | Under 4 weeks (distributor minimum) | 2026-02-20 | 2026-03-06 | Warning that most distributors need ≥ 4 weeks (DistroKid) and upload date has passed |
| 5 | Under 7 days | 2026-03-02 | 2026-03-06 | Spotify pitch window missed (needs ≥ 7 days): flagged |
| 6 | Release today | 2026-03-06 | 2026-03-06 | `runwayDays` 0; R item not past; all negative-offset items past |
| 7 | Release in the past | 2026-03-10 | 2026-03-06 | Error or "already released" mode; only R+ items in the future shown as actionable |
| 8 | Leap day release | 2027-12-01 | 2028-02-29 | R-1 = 2028-02-28; R+1 = 2028-03-01; R+28 = 2028-03-28 |
| 9 | Milestone lands on leap day | 2027-12-01 | 2028-03-21 | R-21 = 2028-02-29 |
| 10 | Non-leap Feb | 2026-12-01 | 2027-03-01 | R-1 = 2027-02-28 |
| 11 | Year boundary | 2025-11-01 | 2026-01-09 | R-21 = 2025-12-19; R-42 = 2025-11-28 |
| 12 | Month with 31 days | 2026-04-01 | 2026-05-01 | R-1 = 2026-04-30; R+30 handled |
| 13 | US DST start (2nd Sun Mar) | 2026-01-01 | 2026-03-13 | R-7 = 2026-03-06, R-1 = 2026-03-12 (DST began 2026-03-08); run in `TZ=America/New_York` |
| 14 | EU DST end (last Sun Oct) | 2026-08-01 | 2026-10-30 | R-7 = 2026-10-23, R+3 = 2026-11-02; run in `TZ=Europe/Berlin` |
| 15 | Friday convention | any | 2026-03-05 (Thu) | Warning/suggestion: global release day is Friday; suggest 2026-03-06 |
| 16 | Friday check passes | any | 2026-03-06 | `R.getDay() === 5`; no weekday warning |
| 17 | Empty date | any | `''` | `error: 'invalid-date'` (or required-field message); no items; no crash |
| 18 | Invalid date | any | `'2026-02-30'`, `'abc'`, `'2026-13-01'` | Same as 17; no `NaN`/`Invalid Date` in output |
| 19 | Far future | 2026-01-01 | 2027-06-04 | Works; no milestone flagged past; maybe "plenty of time" note |
| 20 | Ordering | any | any | `items` sorted ascending by date; ties in a stable, defined order |
| 21 | Time-of-day independence | 2026-02-13 23:59 vs 00:01 | 2026-03-06 | Same `runwayDays` and `isPast` flags |

Verify US DST 2026 dates: begins 8 Mar 2026, ends 1 Nov 2026. EU: begins 29 Mar 2026, ends 25 Oct 2026. (Both cases above pass across the transition on purpose.)

## Example tests

```js
import { describe, it, expect } from 'vitest'
import { buildTimeline } from './timeline.js'
import { parseLocalDate as d, formatISO } from './dates.js'

const rules = [
  { id: 'tease', offset: -42 }, { id: 'upload', offset: -28 },
  { id: 'pitch', offset: -21 }, { id: 'release', offset: 0 }, { id: 'sustain', offset: 28 },
]
const at = (plan, id) => formatISO(plan.items.find(i => i.id === id).date)

describe('buildTimeline edge cases', () => {
  it('flags milestones already in the past on a short runway', () => {
    const plan = buildTimeline({ releaseDate: '2026-03-06' }, rules, d('2026-02-13'))
    expect(plan.runwayDays).toBe(21)
    expect(plan.items.filter(i => i.isPast).map(i => i.id)).toEqual(['tease', 'upload'])
    expect(plan.items.find(i => i.id === 'pitch').isPast).toBe(false)   // today is not past
  })

  it('handles leap day', () => {
    const plan = buildTimeline({ releaseDate: '2028-03-21' }, rules, d('2027-12-01'))
    expect(at(plan, 'pitch')).toBe('2028-02-29')
  })

  it('crosses the year boundary', () => {
    const plan = buildTimeline({ releaseDate: '2026-01-09' }, rules, d('2025-11-01'))
    expect(at(plan, 'tease')).toBe('2025-11-28')
  })

  it.each(['', 'abc', '2026-02-30'])('rejects invalid date %j', bad => {
    const plan = buildTimeline({ releaseDate: bad }, rules, d('2026-01-01'))
    expect(plan.error).toBe('invalid-date')
    expect(plan.items).toEqual([])
  })

  it('ignores time of day in "today"', () => {
    const a = buildTimeline({ releaseDate: '2026-03-06' }, rules, new Date(2026, 1, 13, 0, 1))
    const b = buildTimeline({ releaseDate: '2026-03-06' }, rules, new Date(2026, 1, 13, 23, 59))
    expect(a.runwayDays).toBe(b.runwayDays)
    expect(a.items.map(i => i.isPast)).toEqual(b.items.map(i => i.isPast))
  })
})
```

Run the whole file under three zones (`npm run test:tz`); DST bugs only show up outside UTC.

## Also test

- Character limits: generated Spotify pitch ≤ 500 (unverified limit, see docs), X ≤ 280, Threads ≤ 500, IG ≤ 2,200 and ≤ 5 hashtags, Shorts title ≤ 100. Test with very long artist/title strings and emoji (count by code points or graphemes consistently).
- `.ics`: see the checklist in `knowledge/frontend-developer/ics-format.md`.
- Markdown/plain-text export contains every milestone and date in the same order as the UI.

## Sources

- Spotify for Artists, pitching (≥ 7 days before release): https://support.spotify.com/us/artists/article/pitching-music-and-videos-to-playlist-editors/
- DistroKid, future release dates: https://support.distrokid.com/hc/en-us/articles/360013535014-Setting-a-Future-Release-Date
- IFPI, global release day (Friday): https://www.ifpi.org/new-music-fridays-global-release-day/
- US DST rules (2nd Sunday March to 1st Sunday November): https://www.nist.gov/pml/time-and-frequency-division/popular-links/daylight-saving-time-dst
- EU summer time (last Sunday March to last Sunday October): https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=CELEX:32000L0084
- timeanddate.com DST 2026 dates: https://www.timeanddate.com/time/dst/2026.html
- MDN, `Date` (local vs UTC): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date
- Project research: `docs/distributor-lead-times.md`, `docs/spotify-editorial-pitching.md`
