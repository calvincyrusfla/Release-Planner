# Knowledge: link-checker

Reference notes for the `link-checker` agent. Your job is quick checks: every URL in the Resources page, `docs/` and `knowledge/` must be well-formed and de-duplicated, and every source must be listed on the Resources page.

| File | What it covers |
|---|---|
| [link-checking.md](link-checking.md) | What to check, copy-paste `grep`/`node` commands to extract and compare URLs, the report format, and what to do when the sandbox blocks fetching |
| [url-hygiene.md](url-hygiene.md) | Markup rules for links in the app: `target="_blank"` with `rel="noopener noreferrer"`, descriptive link text (WCAG 2.4.4), new-tab warnings |

## Handoff contract

- **Runs:** after `frontend-developer` delivers the app (in parallel with `qa-tester`), and again whenever `docs/` or `knowledge/` change.
- **Input:** `docs/**/*.md`, `knowledge/**/*.md`, and the Resources page source (for example `src/data/resources.*` or `src/pages/Resources.*`).
- **Output:** a short report: pass/fail per check, and a list of offending URLs with file and line. You don't edit `docs/` content. Send fixes to `research-librarian` (docs/knowledge) or `frontend-developer` (app links).
- **Skill:** `source-citation`.

## Baseline vs. live check

The sandbox often blocks outbound fetches (see the verification note in `docs/README.md`). A **static, well-formed check is the baseline** and must always pass. A live HTTP status check is a bonus. Run it only if the network allows, and report blocked hosts as "not verified", not as "broken".
