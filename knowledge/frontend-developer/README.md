# Knowledge: frontend-developer

Reference notes for the `frontend-developer` agent, which builds the React + Vite single-page app for the Release-Plan Generator (track form; Timeline / Pitch Copy / Promo Calendar tabs; copy, print, `.txt`/`.md` download and `.ics` export; Resources page). No backend, no API keys, nothing leaves the browser.

Read this folder before writing code. Also read [`docs/netlify-vite-deploy.md`](../../docs/netlify-vite-deploy.md) and the rules data owned by `music-marketer`.

| File | Use it for |
|---|---|
| [react-vite-setup.md](react-vite-setup.md) | Scaffolding with `create-vite`, current versions (React 19, Vite 8), project structure, pure logic in `src/lib`, form state, accessible tabs |
| [browser-apis.md](browser-apis.md) | Clipboard with fallback, `window.print()` + `@media print`, Blob downloads, local-date parsing and day arithmetic (DST-safe) |
| [ics-format.md](ics-format.md) | RFC 5545 essentials for an all-day-event `.ics` export: required properties, CRLF, line folding, TEXT escaping, a minimal valid file and generator |

## Non-negotiables

1. Date logic and text generation are **pure functions** in `src/lib/` with no React or DOM imports, so `qa-tester` can unit-test them in Node.
2. Parse `YYYY-MM-DD` as a **local** date (`new Date(y, m - 1, d)`), never `new Date('2026-03-06')` (that is UTC midnight).
3. Add days with `setDate(getDate() + n)` on a copy, never by adding `n * 86400000` ms.
4. `.ics` output uses CRLF, folds at 75 octets, escapes `\ ; , newline`, and uses `DTSTART;VALUE=DATE` with an exclusive `DTEND` (next day).
5. Every export action works with keyboard only and announces success (`aria-live="polite"`).

Versions checked 2026-12-11 with `npm view`: `react` 19.3.1, `vite` 8.4.2, `@vitejs/plugin-react` 6.3.1, `create-vite` 9.4.0, `vitest` 5.1.2. Vite needs Node 20.19+ or 22.12+.
