# Deploy checklist and troubleshooting

## Pre-deploy checklist (local)

```bash
node -v                      # 22.x, same major as NODE_VERSION in netlify.toml
rm -rf node_modules dist
npm ci                       # clean install from package-lock.json (fails if lockfile is out of sync)
npm test                     # vitest run
npm run build                # vite build -> dist/
npm run preview              # http://localhost:4173 ; click through every tab and export
```

Check `dist/`:

```bash
ls dist                      # index.html, assets/, favicon etc.
ls dist/assets | head        # hashed files like index-<hash>.js / .css
grep -o 'src="[^"]*"' dist/index.html   # asset paths start with /assets/ (base '/')
du -sh dist                  # sanity check on size
```

- [ ] `package-lock.json` committed and in sync (`npm ci` succeeded).
- [ ] `netlify.toml` at repo root: `command = "npm run build"`, `publish = "dist"`, `NODE_VERSION = "22"`.
- [ ] Node pinned in exactly one place; `package.json` `engines.node` agrees.
- [ ] No secrets in repo, `netlify.toml` or `VITE_*` vars (this app needs none).
- [ ] `npm run build` has no warnings you don't understand; no console errors in preview.
- [ ] All imports match file names **exactly**, including case.
- [ ] Copy works on preview (localhost counts as a secure context), downloads produce `.txt`, `.md`, `.ics`.
- [ ] Refresh on a deep URL works on the Deploy Preview (SPA rewrite).

## Deploy method 1: Git-connected (recommended)

1. Push the repo to GitHub (or GitLab / Bitbucket / Azure DevOps).
2. Netlify UI: **Add new project -> Import an existing project** (`https://app.netlify.com/start`).
3. Authorize the Git provider, pick the repository.
4. Netlify detects Vite and pre-fills build command `npm run build` and publish dir `dist`; `netlify.toml` overrides these anyway. Leave base directory empty (repo root).
5. **Deploy**. Every push to the production branch (e.g. `main`) deploys to production; pull requests get Deploy Preview URLs; build logs are under **Deploys**.
6. Optional: **Domain management** to set a custom domain; HTTPS is automatic (Let's Encrypt).

## Deploy method 2: Netlify CLI

```bash
npm install -g netlify-cli        # or: npx netlify-cli <cmd>
netlify login
netlify init                      # create + link a site (sets up Git CD) ; or `netlify link`
netlify build                     # optional: run the Netlify build locally
netlify deploy                    # draft deploy -> unique preview URL
netlify deploy --prod             # production
# without a Netlify build: deploy the local dist folder
npm run build && netlify deploy --prod --dir=dist
```

## Deploy method 3: drag-and-drop (Netlify Drop)

1. `npm run build` locally.
2. Drag the **`dist/` folder** (not the repo) onto `https://app.netlify.com/drop` or the site's Deploys page.
3. No build runs and `netlify.toml` in the repo is **not** read: headers/redirects must be inside `dist/` (`public/_headers`, `public/_redirects`) if you need them. Good for one-off tests only.

## Troubleshooting common build failures

| Symptom in deploy log | Cause | Fix |
|---|---|---|
| `Vite requires Node.js version 20.19+ or 22.12+` / `SyntaxError` on modern syntax / `EBADENGINE` | Build image Node differs from local | Set `NODE_VERSION = "22"` (or `.nvmrc`), remove conflicting sources, clear cache and redeploy |
| `Could not resolve "./components/Tabs"` / `Cannot find module` (works on macOS/Windows) | **Case-sensitive** Linux file system: `tabs.jsx` vs `Tabs.jsx` | Match import case exactly; rename with `git mv` (a case-only rename via the OS may not be committed) |
| `npm ci can only install packages when your package.json and package-lock.json are in sync` / missing lockfile | Lockfile absent or stale | Run `npm install` locally, commit `package-lock.json`; don't mix lockfiles (`yarn.lock` + `package-lock.json`) |
| `Deploy directory 'dist' does not exist` | Wrong `publish`, wrong `base`, or build failed silently | `publish = "dist"` relative to `base`; check the build step output |
| `Command failed with exit code 127: vite: not found` | Dev deps not installed (e.g. `NODE_ENV=production` set) | Don't set `NODE_ENV=production` as a build env var; keep `vite` in `devDependencies` |
| Blank page after deploy, 404s for `/assets/...` | Wrong Vite `base` | `base: '/'` for domain root |
| 404 on refresh of a sub-path | No SPA rewrite | Add the `/* -> /index.html 200` rule |
| Old UI after deploy | Long cache on `index.html` | Only `/assets/*` gets `immutable` |
| Fails at "Initializing" / config parse error | Invalid TOML | Validate syntax; `netlify build` locally shows the error |
| Flaky build after dependency change | Stale build cache | Deploys -> **Trigger deploy -> Clear cache and deploy site** |

## Post-deploy smoke test

- Open the production URL on desktop and phone; generate a plan; switch tabs; copy; print preview; download all three files; import the `.ics` into a calendar.
- `curl -sI https://<site>.netlify.app/assets/<file>.js | grep -i cache-control` shows `immutable`; `curl -sI https://<site>.netlify.app/ | grep -i cache-control` shows `max-age=0`.

## Sources

- Netlify, Vite framework guide: https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/
- Netlify, Get started (import from Git): https://docs.netlify.com/start/quickstarts/deploy-from-repository/
- Netlify, Get started with Netlify CLI: https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/
- Netlify, Create deploys (CLI, drag and drop): https://docs.netlify.com/deploy/create-deploys/
- Netlify Drop: https://app.netlify.com/drop
- Netlify, Manage build dependencies: https://docs.netlify.com/build/configure-builds/manage-dependencies/
- Netlify, Troubleshooting tips for builds: https://docs.netlify.com/build/configure-builds/troubleshooting-tips/
- Netlify Support Guide, frequently encountered build problems: https://answers.netlify.com/t/support-guide-frequently-encountered-problems-during-builds/213
- npm, `npm ci`: https://docs.npmjs.com/cli/commands/npm-ci
- Vite, Getting Started (Node requirement): https://vite.dev/guide/
- Vite, Deploying a Static Site: https://vite.dev/guide/static-deploy
