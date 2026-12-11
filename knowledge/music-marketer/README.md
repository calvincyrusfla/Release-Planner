# knowledge/music-marketer

Reference notes for the `music-marketer` agent. This agent owns release strategy and writes the
timeline and promo-calendar rules **as data** (offsets in days from release day **R**). The
copywriter, front-end developer and QA tester all consume those rules, so offsets here must stay
in sync with `docs/` and with the rules modules in the app.

All notes are distilled from the Phase 1 research in `docs/` (checked 2026-12-11). Facts that
could not be confirmed on an official page keep their **(unverified)** marker. Do not drop the
marker when you copy a number into app data; carry it into a `verified: false` field or a UI note.

## Files

| File | What it covers | Read it when |
|---|---|---|
| [release-timeline.md](release-timeline.md) | Master milestone table (R-56 to R+30) with default offsets, warn/error thresholds, per-distributor upload offsets, Beatport, pitch and pre-save dates, and the short-runway policy (runway < 6 weeks: compress / drop / flag) | Writing or changing timeline rules data; handling a release date that is too close; answering "when is X due?" |
| [dsp-pitching.md](dsp-pitching.md) | Spotify for Artists pitch form fields and limits, the 7-day rule and Release Radar, Apple Music Pitch, Amazon Pitch Tool, Countdown Pages and Canvas constraints, Discovery Mode, and the paid-streams ethics guard | Generating DSP pitch tasks; deciding which tasks to hide for singles/EPs; reviewing pitch copy for policy issues |
| [promo-cadence.md](promo-cadence.md) | Campaign phases (prep, tease, announce, pre-save push, release week, sustain) with dates, per-channel frequency for Instagram / TikTok / YouTube Shorts / X / Threads, and electronic-music content ideas | Building the promo calendar; choosing what to post on a given day; balancing CTA vs content posts |

## Quick reference (defaults)

- Release day **R = Friday** (Release Radar and Beatport charts both favour Friday).
- Master + artwork due **R-35**; DIY distributor upload **R-28**; label services upload **R-42**.
- Spotify pitch target **R-21**, warn after R-14, **error after R-7**.
- Apple Music Pitch (via distributor) by **R-10** (R-7 late adds). Amazon pitch **R-14**.
- Pre-save launch **R-21** (allowed R-28 to R-14); reminders **R-14, R-7, R-2**.
- Press **R-28**, premiere pitch **R-35**, premiere live **R-1**.
- Promo calendar runs **R-42 (tease) to R+28 (sustain minimum)**, default sustain to R+42.

## Working rules

1. Every rule in app data gets a `source` URL from the Sources section of the note it came from.
2. Never schedule a task on a weekend if it involves a distributor or business-day processing;
   move it to the previous Friday.
3. Never suggest paid guaranteed streams, followers or playlist placement (see dsp-pitching.md).
4. If a fact changes (a platform limit, a tool shutting down), tell the `research-librarian`
   so `docs/` and `knowledge/research-librarian/source-register.md` are updated too.
