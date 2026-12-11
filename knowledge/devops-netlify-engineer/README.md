# Knowledge: devops-netlify-engineer

Reference notes for the `devops-netlify-engineer` agent, which owns `netlify.toml`, the Node version, the SPA redirect, caching/security headers and the production build, so the React + Vite app deploys on Netlify with zero UI settings.

Read this folder first, then the full research in [`docs/netlify-vite-deploy.md`](../../docs/netlify-vite-deploy.md) (it contains a ready-to-use `netlify.toml`).

| File | Use it for |
|---|---|
| [netlify-build.md](netlify-build.md) | `netlify.toml` reference: `[build]`, `[build.environment]` `NODE_VERSION`, redirects, headers, deploy contexts; the recommended file for this app |
| [deploy-checklist.md](deploy-checklist.md) | Pre-deploy checklist, the three deploy methods (Git, CLI, drag-and-drop), and troubleshooting common build failures |

## Decisions for this project

- Build: `npm run build` -> publish `dist`. Vite `base` stays `'/'`.
- Node: **22** (Vite 8 needs 20.19+/22.12+; Vitest 5 needs 22.12+). Pin it in exactly one place: `NODE_VERSION = "22"` in `netlify.toml` (or `.nvmrc`, not both), and match `engines` in `package.json`.
- The app is a single page with in-page tabs; the `/* -> /index.html 200` rewrite is still added so any future client route or refresh is safe. Use `netlify.toml` only, no `public/_redirects`.
- `/assets/*` cached immutable for a year; `index.html` never long-cached.
- No secrets, no env vars needed (no backend, no API keys).
