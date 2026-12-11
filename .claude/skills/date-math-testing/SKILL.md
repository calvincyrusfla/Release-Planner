---
name: date-math-testing
description: "Unit-testing strategy for timeline and calendar date math with Vitest — fixed \"today\", offsets from release day, short runways, past releases, month/year/leap boundaries and DST. Use when writing or reviewing tests for src/lib."
---

# Date-math testing

Read first: `knowledge/qa-tester/timeline-test-cases.md`.

## Principles
- Pass `today` into the functions as an argument. In component tests, use `vi.setSystemTime`.
- Compare `YYYY-MM-DD` strings, never Date objects, so the time zone can't leak in.
- Run the suite under at least two time zones (`TZ=UTC` and `TZ=America/Los_Angeles`).

## Must-have cases
1. A release 10 weeks away: every milestone on track, and each date equals R + offset.
2. A release 4 weeks away (under 6 weeks): items before today are compressed or missed according to their hard deadlines, and the runway warning is on.
3. A release 5 days away: the Spotify pitch (hard deadline R-7) is missed; release-week items are on track.
4. Release today and a release in the past: the post-release mode.
5. Boundaries: R = 2027-03-01 (offsets cross Feb in a non-leap year), R = 2028-03-01 (leap year), R = 2027-01-08 (crosses the year), and a DST week (2027-03-14 US, 2027-03-28 EU).
6. The distributor changes the upload offset (Symphonic R-42, DistroKid R-28).
7. The promo calendar has exactly 71 entries (R-42 … R+28) and is clipped to start at today when needed.
8. `.ics` output: CRLF line endings, folded lines ≤ 75 octets, escaped commas and semicolons, DTEND = DTSTART + 1.
9. Copy limits: every generated text is within its limit for long inputs (artist and title of 100 characters each).
