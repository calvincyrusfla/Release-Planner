# `netlify.toml` for a Vite SPA

`netlify.toml` lives at the repo root (or the `base` directory). Settings in the file **override** the Netlify UI, which keeps the deploy reproducible. Add the `$schema` line so editors validate it.

## `[build]`

```toml
[build]
  base    = ""               # optional; dir with package.json (default: repo root)
  command = "npm run build"  # Vite: "vite build"
  publish = "dist"           # relative to base; Vite's default outDir
  # ignore = "git diff --quiet $CACHED_COMMIT_REF $COMMIT_REF -- . ':!docs' ':!knowledge'"
```

- Netlify installs dependencies automatically before `command`, choosing the package manager from the lockfile it finds (`package-lock.json` -> npm). Commit the lockfile so the build installs the same versions you tested.
- `ignore`: exit code 0 skips the build. Useful to skip deploys for docs-only commits; optional.

## `[build.environment]`

```toml
[build.environment]
  NODE_VERSION = "22"        # major only -> latest 22.x
  # NPM_FLAGS = "--prefer-offline"
```

- Netlify's default image uses Node 24; pinning avoids surprise upgrades.
- Precedence: `.nvmrc` > `.node-version` > `NODE_VERSION` > UI setting. Use one.
- Values here are public (committed). Secrets go in the Netlify UI, never here and never in `VITE_*` variables (those are baked into the client bundle at build time).

## Redirects / rewrites

```toml
[[redirects]]
  from   = "/*"
  to     = "/index.html"
  status = 200               # rewrite, not redirect
  # force = false (default): real files like /assets/x.js are served first
```

- Rules are evaluated top to bottom, first match wins; keep the SPA catch-all **last**.
- Use `netlify.toml` **or** `public/_redirects`, not both (in `_redirects` the same rule is `/*  /index.html  200`; `_redirects` rules are applied before `netlify.toml` ones).

## Headers

```toml
[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy        = "strict-origin-when-cross-origin"
    X-Frame-Options        = "DENY"
    Permissions-Policy     = "camera=(), microphone=(), geolocation=()"
    # Clipboard write is allowed for same-origin by default; do NOT block clipboard-write.
    Content-Security-Policy = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
```

- Netlify's default for everything is `cache-control: public, max-age=0, must-revalidate` and the CDN cache is invalidated on each deploy; that is right for `index.html`.
- Vite fingerprints files in `dist/assets/`, so they are safe to cache forever.
- CSP: check the built app in `npm run preview` with the header applied (or on a Deploy Preview) before production; `blob:` is needed if downloads/previews use object URLs in `img`, and `'unsafe-inline'` styles only if React `style={...}` props are used (inline style attributes). Drop the CSP line if it causes trouble in v1; it is a hardening step, not a requirement.

## Deploy contexts

```toml
[context.production.environment]
  VITE_APP_ENV = "production"

[context.deploy-preview]
  command = "npm run build -- --mode staging"

[context.branch-deploy.environment]
  VITE_APP_ENV = "branch"
```

Contexts: `production` (production branch), `deploy-preview` (pull requests), `branch-deploy` (other branches), plus named branches (`[context.my-branch]`). Context settings override the top-level `[build]`. This app needs none; keep the file minimal unless there's a reason.

## Recommended file for this project

```toml
"$schema" = "https://open-api.netlify.com/netlify.schema.json"

[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "22"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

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

Validate locally: `npx netlify-cli build` runs the build exactly as Netlify would (reads `netlify.toml`); a TOML syntax error fails the deploy at "Initializing".

## Sources

- Netlify, File-based configuration: https://docs.netlify.com/build/configure-builds/file-based-configuration/
- Netlify, Vite framework guide: https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/
- Netlify, Manage build dependencies (Node version): https://docs.netlify.com/build/configure-builds/manage-dependencies/
- Netlify, Available software at build time: https://docs.netlify.com/build/configure-builds/available-software-at-build-time/
- Netlify, Redirects and rewrites overview: https://docs.netlify.com/manage/routing/redirects/overview/
- Netlify, Rewrites and proxies (SPA rule): https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/
- Netlify, Custom headers: https://docs.netlify.com/manage/routing/headers/
- Netlify, Ignore builds: https://docs.netlify.com/build/configure-builds/ignore-builds/
- Netlify, Deploy contexts: https://docs.netlify.com/build/configure-builds/file-based-configuration/#deploy-contexts
- Vite, Deploying a Static Site: https://vite.dev/guide/static-deploy
- Vite, Env variables and modes: https://vite.dev/guide/env-and-mode
- MDN, Content-Security-Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy
