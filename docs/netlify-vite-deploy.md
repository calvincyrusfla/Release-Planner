# Deploying a React + Vite SPA on Netlify

Research notes (checked 2026-12-11) on what a static React + Vite single-page app needs to build and deploy on Netlify.

## 1. What Vite produces

- `package.json` scripts, per the Vite static-deploy guide: `"build": "vite build"`, `"preview": "vite preview"`.
- `npm run build` writes the production bundle to **`dist/`** by default (you can change it with `build.outDir`).
- `npm run preview` serves `dist/` locally at `http://localhost:4173`. Use it only to check the build. It is not a production server.
- Hashed assets: Vite writes JS/CSS/images to `dist/assets/` with content hashes in their filenames (for example `index-a1b2c3.js`). `index.html` itself is not hashed.
- **`base`** (in `vite.config.*`) is the public path the app is served from. The default is `'/'`, which is correct for a Netlify site at a domain root such as `https://<site>.netlify.app/`. Only change it if the app is served under a sub-path (for example `base: '/planner/'`).

## 2. Netlify's Vite detection

When Netlify detects Vite, it suggests **build command `npm run build`** (or `yarn build`) and **publish directory `dist`**. Settings in `netlify.toml` override the UI settings, so keeping them in the file makes the setup reproducible.

## 3. `netlify.toml` format

The file sits at the repository root (or in the base directory for monorepos). It is TOML. You can add `"$schema" = "https://open-api.netlify.com/netlify.schema.json"` so editors can validate it.

- `[build]`
  - `base`: the directory where Netlify installs dependencies and runs the build (holds `package.json` and `.nvmrc`). It defaults to the repo root.
  - `command`: the build command, for example `npm run build`.
  - `publish`: the directory to deploy, relative to `base`. For Vite this is `dist`.
- `[build.environment]`: build-time environment variables, such as `NODE_VERSION = "22"`. Do not put secrets here, because the file is committed. Set secrets in the Netlify UI.
- `[[redirects]]`: an array of tables with `from`, `to`, `status` and an optional `force`.
- `[[headers]]`: an array of tables with `for` (a path pattern) and a `[headers.values]` sub-table.
- `[context.production]`, `[context.deploy-preview]`, `[context.branch-deploy]`: per-context overrides.

Vite env vars: only variables prefixed `VITE_` are exposed to client code (`import.meta.env.VITE_*`). They are baked in at build time, so set them in Netlify **before** the build runs.

## 4. SPA routing (avoid 404 on refresh/deep links)

Client-side routes such as `/releases/42` do not exist as files, so Netlify must rewrite them to `index.html` with status **200**. This is a rewrite, not a redirect. You can do it in either of two ways:

- `netlify.toml`:
  ```toml
  [[redirects]]
    from = "/*"
    to = "/index.html"
    status = 200
  ```
- or a plain-text file `public/_redirects` containing `/*  /index.html  200`. Vite copies `public/` into `dist/`, which puts `_redirects` in the publish directory, where Netlify reads it.

Use one mechanism, not both. Keep this rule **last** if you add other rules. It is not "forced" (no `!`), so real files such as `/assets/*.js` and `/favicon.ico` are still served directly. Only unmatched paths fall through to `index.html`.

## 5. Node version selection

Netlify's default build image currently uses Node `24`. You can override it in any of these ways (precedence per Netlify's "Available software" page: `.nvmrc` > `.node-version` > `NODE_VERSION` env var > UI "Dependency management"):

- an `.nvmrc` or `.node-version` file in the base directory (for example `22`), or
- `NODE_VERSION = "22"` under `[build.environment]`, or as a site env var. It accepts any version string that nvm understands, and a major version number gives the latest release in that line.

Pick one source of truth. Match the `engines` field and your local/CI version, and stay within the Node range your Vite major supports.

## 6. Deploy methods

1. **Git-connected continuous deployment** (recommended): push to GitHub/GitLab/Bitbucket/Azure DevOps, then "Import an existing project" at `https://app.netlify.com/start`. Pushes to the production branch (for example `main`) trigger production deploys. Pull requests and other branches get Deploy Previews.
2. **Netlify CLI**: `npm install -g netlify-cli` (needs Node >= 18.14), then `netlify login` and `netlify init` (or `netlify link`). `netlify deploy` creates a draft/preview URL and `netlify deploy --prod` publishes to production. Without Git builds, run `npm run build` first and deploy with `netlify deploy --prod --dir=dist`. Unless told otherwise, the CLI reads `publish` from `netlify.toml`.
3. **Drag-and-drop (Netlify Drop)**: run `npm run build` locally, then drag the `dist/` folder onto `https://app.netlify.com/drop` (or onto the site's Deploys page). This suits one-off tests. There is no CI and nothing is built on Netlify, so a `_redirects` file must already be inside `dist/`.

## 7. Headers and caching

- Netlify's CDN invalidates its cache on every deploy, and by default it serves files with `cache-control: public, max-age=0, must-revalidate`. That is safe for `index.html`.
- Files in `/assets/*` are content-hashed and never change under the same name, so they can be cached for a long time:
  ```toml
  [[headers]]
    for = "/assets/*"
    [headers.values]
      Cache-Control = "public, max-age=31536000, immutable"
  ```
- Do **not** set long-lived caching on `/index.html` or `/*`. Browsers must re-fetch `index.html` to pick up new asset hashes.
- You can also add security headers (`X-Frame-Options`, `Referrer-Policy`, `X-Content-Type-Options`) on `for = "/*"`.

## 8. Ready-to-use `netlify.toml`

```toml
"$schema" = "https://open-api.netlify.com/netlify.schema.json"

[build]
  command = "npm run build"
  publish = "dist"
  # base = "web/"   # only if the app lives in a subdirectory of the repo

[build.environment]
  NODE_VERSION = "22"

# SPA fallback: serve index.html for client-side routes (keep last)
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

# Long-term caching for Vite's content-hashed assets
[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    X-Frame-Options = "DENY"
```

## Rules of thumb for the app

- Commit `netlify.toml` at the repo root, with `command = "npm run build"` and `publish = "dist"`.
- Leave Vite `base` at `'/'` (the default) for a Netlify domain-root deploy.
- Always include the `/* -> /index.html 200` rewrite once the app uses React Router (or any history-based routing). Use either `netlify.toml` or `public/_redirects`, not both.
- Pin Node in exactly one place (`.nvmrc` **or** `NODE_VERSION`), and use the same version locally and in CI.
- Use `npm ci` with a committed `package-lock.json` for reproducible installs. Netlify runs the install automatically when it finds a lockfile.
- Client-visible config must use the `VITE_` prefix and be set in Netlify env vars, because it is baked in at build time. Never put secrets in `VITE_*` vars or in `netlify.toml`.
- Cache `/assets/*` as immutable, and never cache `index.html`.
- Check with `npm run build && npm run preview` before pushing. Test deep links and refresh on a Deploy Preview.

## Sources

- Vite, "Deploying a Static Site": https://vite.dev/guide/static-deploy
- Vite, shared options (`base`): https://vite.dev/config/shared-options#base
- Vite, env variables and modes: https://vite.dev/guide/env-and-mode
- Netlify, Vite on Netlify: https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/
- Netlify, File-based configuration (`netlify.toml`): https://docs.netlify.com/build/configure-builds/file-based-configuration/
- Netlify, JavaScript SPAs: https://docs.netlify.com/build/configure-builds/javascript-spas/
- Netlify, Rewrites and proxies (SPA `pushState` rule): https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/
- Netlify, Redirects and rewrites overview (`_redirects`): https://docs.netlify.com/manage/routing/redirects/overview/
- Netlify, Manage build dependencies (Node version): https://docs.netlify.com/build/configure-builds/manage-dependencies/
- Netlify, Available software at build time: https://docs.netlify.com/build/configure-builds/available-software-at-build-time/
- Netlify, Get started with Netlify CLI: https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/
- Netlify, Custom headers: https://docs.netlify.com/manage/routing/headers/
- Netlify Drop: https://app.netlify.com/drop
