# Link report

Checked: 2026-12-11 by Pip (link-checker). Format-only checks run on the full scope. Live HTTP status checked only for the 141 Resources URLs in `src/data/resources.js`.

## Summary

| Measure | Count |
|---|---|
| Files scanned | 87 (14 `docs/*.md`, 39 `knowledge/*/*.md`, `README.md`, `CLAUDE.md`, 32 source files in `src/data`, `src/lib`, `src/components`) |
| URL occurrences (with repeats across files) | 781 |
| Unique URLs in scope | 251 |
| Unique URLs in `src/data/resources.js` | 141 |
| External `http://` URLs | 0 |
| `http://localhost` dev-server references (not links) | 6 (`CLAUDE.md`, `docs/netlify-vite-deploy.md`, `knowledge/devops-netlify-engineer/deploy-checklist.md`, `knowledge/frontend-developer/react-vite-setup.md` x2, `knowledge/qa-tester/playwright-checks.md`) |
| Malformed URLs (`new URL()` fails) | 0 |
| Tracking parameters (`utm_`, `fbclid`, `gclid`, `si=`, `igshid`) | 0 |
| Duplicates in `resources.js` (exact or normalised) | 0 |
| Unique `docs/` URLs | 118 |
| `docs/` URLs missing from Resources | 2 (both illustrative, not sources: see below) |
| Resources URLs checked live | 141 |
| Live: 200 OK | 10 |
| Live: 404 or 410 (broken) | 0 |
| Live: blocked by sandbox proxy (not checked) | 131 |

## Issues

| URL | Issue | File |
|---|---|---|
| `https://www.hypebot.com/how-to-get-music-press-coverage-for-your-next-release-or-live-show` | Suspected typo: a `.md` suffix on a web page slug. Probably a copy artifact. Verify the live URL once the host is reachable. Also used in `docs/playlist-and-blog-pitching.md` (line 220) and `knowledge/research-librarian/source-register.md` (line 93) | `src/data/resources.js` line 107 |
| `https://www.submithub.com/story/tips-forbuilding-connections-with-music-curators` | Suspected typo: "forbuilding" (missing hyphen). Verify the slug. Also used in `docs/playlist-and-blog-pitching.md` (line 203), `knowledge/copywriter/pitch-examples.md` (line 148) and `knowledge/research-librarian/source-register.md` (line 79) | `src/data/resources.js` line 92 |
| `http://localhost:4173` | Missing from Resources, and not a source. It is a local preview server. Excluded | `docs/netlify-vite-deploy.md` line 9 |
| `https://kaiovale.example` | Missing from Resources, and not a source. It is a reserved `.example` domain in sample copy. Excluded | `docs/copy-samples.md` (many lines) |

### Illustrative placeholders (reviewed, not failures)

- `.example` domains in test fixtures and sample copy: `src/lib/validate.js` line 46 (`novalights.example.com`), `src/lib/copy.test.js` line 59 and `src/lib/validate.test.js` line 30 (`novalane.example`). These are RFC 2606 reserved names used as fixtures.
- `docs/copy-samples.md` uses `kaiovale.example` as sample artist data.

## Blocked-host list (not verified, not broken)

The sandbox agent proxy returned `403` on CONNECT for these hosts. They were not checked. None of these are reported as broken.

docs.netlify.com, support.spotify.com, www.submithub.com, support.google.com, artists.spotify.com, vite.dev, support.distrokid.com, www.w3.org, newsroom.tiktok.com, help.groover.co, diymusician.cdbaby.com, www.socialmediatoday.com, www.socialmediaexaminer.com, vitest.dev, techcrunch.com, routenote.com, react.dev, intercom.help, inflytehelp.groovehq.com, inflyteapp.com, help.labelgrid.com, developer.mozilla.org, buffer.com, blog.landr.com, artists.apple.com, app.netlify.com, www.shopify.com, www.sendible.com, www.rfc-editor.org, www.one-submit.com, www.mixcloud.com, www.melodicmag.com, www.macrumors.com, www.ifpi.org, www.hypebot.com, www.edmprod.com, www.businesstoday.in, www.artist.tools, www.armadamusic.com, webaim.org, support.tunecore.com, support.landr.com, support.label-worx.com, support.dittomusic.com, support.cdbaby.com, support.buffer.com, support.amuse.io, soundcamps.com, recurpost.com, providersupport.spotify.com, plus.inflyteapp.com, petapixel.com, orphiq.com, open-api.netlify.com, news.unitedmasters.com, musosoup.com, musicconnect.apple.com, metricool.com, icalendar.org, hypeddit.zendesk.com, help.feature.fm, groover.co, edmidentity.com, edm.com, dynamoi.com, dustyorgan.com, docs.x.com, dittomusic.com, digitaldjpool.com, blog.symphonic.com, blog.sonicbids.com, betanews.com, artists.amazonmusic.com, artistrack.com, agentskills.io

Live 200 OK (10): code.claude.com (2 pages), github.com (4 repo URLs), platform.claude.com (2 pages), www.anthropic.com (2 pages).

## Result

**PASS**

The two suspected typos (the `.md` suffix on the Hypebot URL and "forbuilding" in the SubmitHub slug) are warnings, not failures. They are not in the pass criteria, and the live check could not confirm them because their hosts are blocked.

Pass criteria:

| Criterion | Result |
|---|---|
| No external http-only URLs | PASS (0; 6 localhost dev references excluded) |
| No URL missing from Resources | PASS (only 2 illustrative entries) |
| No duplicates on Resources | PASS |
| No confirmed 404 or 410 | PASS (0 confirmed; 131 not checked) |

Fix routing: send the two suspected typos to `research-librarian` to confirm and correct against the live pages (the hosts are blocked here, so they cannot be checked). Recheck the 131 blocked URLs once the hosts are allowed.

## Follow-up (orchestrator, Vera)
- `submithub.com/story/tips-forbuilding-connections-with-music-curators` was checked through a scraping service: HTTP 200, and the slug really is spelled that way on SubmitHub. No change needed.
- The `hypebot.com/...-live-show.md` URL served a raw markdown copy (HTTP 200, `text/markdown`). Every reference now uses the normal article URL, without `.md`.
