---
name: requirements-writing
description: "Write and check product requirements for the Release-Plan Generator — user stories, Given/When/Then acceptance criteria, MoSCoW scope and definition of done. Use when writing docs/requirements.md or judging whether a feature is done."
---

# Requirements writing

## Format for docs/requirements.md
1. **Problem and users.** Independent electronic and dance artists and small labels who need a dated plan, pitch copy and a promo calendar.
2. **Inputs.** Every form field with its type, whether it's required, and its validation.
3. **Outputs.** The Timeline, Pitch Copy and Promo Calendar tabs, plus the actions: copy, print, `.txt`/`.md` download and `.ics` export.
4. **User stories.** "As a <user> I want <goal> so that <benefit>", each with a FR-ID.
5. **Acceptance criteria.** Given / When / Then, testable, and tied to FR-IDs.
6. **Non-functional requirements.** No backend or API key, works offline after load, mobile-first, WCAG AA, deploys to Netlify with zero UI settings.
7. **Scope.** MoSCoW for v1; anything else goes under v2.
8. **Definition of done.** Tests pass, the build passes, the feature has been checked in a browser and the docs are updated.

## Rules
- Each requirement must be verifiable by `qa-tester`. Avoid vague words such as "fast" or "nice".
- Cite the `docs/` file behind any music-industry rule.
