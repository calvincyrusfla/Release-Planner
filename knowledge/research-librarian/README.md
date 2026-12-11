# knowledge/research-librarian

Reference notes for the `research-librarian` agent, which keeps `docs/` and every `knowledge/`
folder accurate and sourced, flags unverified facts, and supplies the link list for the app's
Resources page (checked by `link-checker`).

## Files

| File | What it covers | Read it when |
|---|---|---|
| [source-register.md](source-register.md) | Every source URL used in `docs/` (and added in `knowledge/`), grouped by topic, with the doc(s) that cite it, source type (official / platform / secondary) and verification status | Building the Resources page; checking whether a fact has an official source; de-duplicating links; adding a new source |
| [verification-policy.md](verification-policy.md) | How to mark unverified facts, source preference order, re-check cadence, the list of known volatile facts (ToneDen shutdown, Hypeddit/SoundCloud API, IG hashtag cap, Spotify 500 chars, TikTok caption limit...) and the network-blocked hosts note | Before adding or changing any fact; on a scheduled re-check; when another agent reports a changed limit |

## Status snapshot (2026-12-11)

- Research date for all `docs/` files: **2026-12-11**.
- Most important unverified fact: **Spotify pitch 500 characters** (enforced anyway, labelled).
- Recently changed facts the app depends on: **Instagram 5-hashtag cap** (Dec 2025),
  **SoundCloud paused Hypeddit's API** (June 2026), **ToneDen shut down** (1 Dec 2026).
- Official help centres blocked from the research sandbox: Spotify, DistroKid, Netlify, Vite,
  YouTube (support.google.com), Instagram, TikTok, SubmitHub, Groover. Their content was taken
  from search excerpts or a scraping service.

## Duties checklist

1. Every fact in `docs/` and `knowledge/` has a URL in a Sources section.
2. Every fact without an official confirmation carries **(unverified)**.
3. The Resources page link list = union of the source register's "Resources page: yes" rows.
4. When a fact changes, update in this order: `docs/<topic>.md` -> affected `knowledge/` notes ->
   `source-register.md` -> notify `music-marketer` / `copywriter` / `qa-tester` if rule data or tests change.
5. Never delete an old source silently; mark it "superseded" with the date.
