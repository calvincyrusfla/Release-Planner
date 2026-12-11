---
name: release-timeline-rules
description: "Canonical rules for the release timeline: milestones as day offsets from release day R, distributor-specific upload lead times, hard deadlines and handling of short runways (release under 6 weeks away or in the past). Use when writing, coding or testing timeline logic."
---

# Release timeline rules

Sources: `docs/distributor-lead-times.md`, `docs/spotify-editorial-pitching.md`, `docs/pre-save-campaigns.md` and `docs/playlist-and-blog-pitching.md`.

All dates are **calendar days relative to release day R** (R = 0). Dates are local calendar dates (`YYYY-MM-DD`) with no time zone. Never parse with `new Date('YYYY-MM-DD')`, which reads the string as UTC.

## Milestones (v1)
| id | Milestone | Ideal offset | Hard deadline | Phase |
|---|---|---|---|---|
| plan | Lock release plan, budget and assets list | R-56 | — | Prep |
| mixdown | Final mixdown to mastering | R-49 | R-30 | Prep |
| master | Final master (WAV 24-bit / 44.1 kHz+) approved | R-35 | R-21 | Assets |
| artwork | Artwork 3000×3000 RGB plus metadata, ISRC/UPC, BPM and key | R-35 | R-21 | Assets |
| upload | Upload to distributor (depends on distributor; see below) | R-28 | R-14 | Distribution |
| premiere | Pitch an exclusive premiere (one outlet at a time) | R-35 | R-14 | Press |
| press | Press and blog pitch with a private stream link | R-28 | R-10 | Press |
| announce | Public announce and artwork reveal | R-28 | R-7 | Promo |
| spotify-pitch | Spotify for Artists editorial pitch | R-21 | R-7 | DSP pitch |
| presave | Pre-save / pre-add link live | R-21 | R-3 | Pre-save |
| dj-promo | DJ promo (Inflyte or promo pool) | R-21 | R-7 | DJ support |
| apple-pitch | Apple Music pitch via the distributor | R-14 | R-10 | DSP pitch |
| curators | Independent playlist curator outreach | R-14 | R+14 | Playlists |
| presave-reminder-1 | Pre-save reminder | R-14 | R-1 | Pre-save |
| presave-reminder-2 | Pre-save reminder (one week out) | R-7 | R-1 | Pre-save |
| presave-reminder-3 | Final countdown (2 days) | R-2 | R-1 | Pre-save |
| release | **Release day** | R | R | Release |
| release-week | Release-week push (Stories, thank-yous, links) | R+1 | R+7 | Release week |
| curator-followup | One follow-up to curators and press | R+7 | R+10 | Playlists |
| remix-content | DJ support clips, remix or VIP teasers | R+14 | R+28 | Post-release |
| recap | Analytics recap and next-release planning | R+28 | — | Post-release |

## Upload lead time by distributor (ideal / minimum, in days)
DistroKid 28/14 · TuneCore 28/14 · CD Baby 28/21 · Amuse 28/14 · Ditto 28/21 · LANDR 21/14 · UnitedMasters 28/21 · Symphonic 42/35 · Label Worx 42/14 · LabelGrid 35/21 · Believe 35/21 (unverified) · Other 28/14.
The `upload` milestone uses the ideal offset as R-ideal and the hard deadline as R-minimum. If `master` or `artwork` is not at least 7 days before the ideal upload date (for example, Symphonic uploads at R-42), move both to the upload date minus 7 days (R-49). Their hard deadline becomes the earlier of R-21 and the upload hard deadline.

## Short runway (today > ideal date)
Compute `ideal = R + offset` for each milestone:
1. `ideal >= today` → **on track**, keep the ideal date.
2. `ideal < today <= hardDeadline` → **compressed**: schedule for today and flag "do ASAP".
3. `today > hardDeadline` → **missed**: keep the ideal date for the record, flag it, and show the fallback advice. For example, a missed Spotify pitch still leaves the release eligible for algorithmic playlists, and you can pitch the next single. An item with no hard deadline is never missed before release day (it becomes **asap**). Once the release date has passed, every pre-release item is **missed**.
4. If the release date is in the past, mark the whole plan as "post-release" and treat only R+ items as actionable.
5. If R is under 42 days away, show a runway warning banner. Under 28 days, also warn that some distributors may not deliver in time (see the minimums above).

## Ethics
Never schedule paid "guaranteed streams or placements" tasks. Spotify can remove the music and charge per-track fees.
