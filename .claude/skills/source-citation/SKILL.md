---
name: source-citation
description: "Sourcing discipline for the team — every music-industry fact gets a source URL, unverified facts are labelled, and every link the project relies on appears on the Resources page. Use when writing docs, knowledge notes, rules data or the Resources page."
---

# Source citation

1. Prefer official sources (help centres, docs) over blogs. Name the page and give the full URL.
2. If a number isn't confirmed on an official page, write **(unverified)** next to it and say where it came from.
3. Rules data (`src/data/*.js`) carries a `source` field that points to a `docs/` file.
4. The Resources page (`src/data/resources.js`) must list:
   - every official doc the project uses
   - the GitHub repo (https://github.com/calvincyrusfla/Release-Planner)
   - every research source in `docs/`
5. Volatile facts (platform limits, shut-down services, API changes) are re-checked before each release of the app.
