---
name: netlify-deploy
description: "Configure and verify Netlify deployment of the static React + Vite app — netlify.toml build command, publish dir, Node version, SPA redirect, caching headers and deploy steps. Use when touching build or deploy config."
---

# Netlify deploy

Read first: `docs/netlify-vite-deploy.md` and `knowledge/devops-netlify-engineer/`.

## netlify.toml (repo root)
```toml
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
```

## Rules
- `.nvmrc` takes precedence over `NODE_VERSION`. Keep both on 22, or keep only one.
- Commit `package-lock.json` so Netlify runs a reproducible `npm ci`-style install.
- Verify locally with `npm ci && npm run build && npx vite preview`.
- Deploy: in Netlify, choose "Add new site" → "Import an existing project" → GitHub → pick the repo. Settings are read from `netlify.toml`, so leave the UI fields blank.
