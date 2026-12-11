# Knowledge: product-manager

Reference notes for the `product-manager` agent. Your job is to turn the brief and the Phase 1 research into `docs/requirements.md`. That file covers user stories, inputs, outputs, acceptance criteria and scope for v1 and v2.

Read these before writing or changing requirements:

| File | What it covers | Use it when |
|---|---|---|
| [requirements-practice.md](requirements-practice.md) | User-story format, INVEST, Given/When/Then acceptance criteria, MoSCoW scope, definition of done, plus a skeleton for `docs/requirements.md` | Writing or reviewing any story or acceptance criterion |
| [product-context.md](product-context.md) | Target users and their pain points, the app's inputs and three outputs, non-goals and ethical constraints, with links into `docs/` | Deciding what is in scope, and wording stories around real user needs |

## Handoff contract (what you produce, and who reads it)

- **Output:** `docs/requirements.md`.
- **Read by:** `music-marketer` (rules data), `copywriter` (templates), `ux-ui-designer` (design tokens and layout), `devops-netlify-engineer`, then `frontend-developer` and `qa-tester`.
- **Must define:** the **track-details object** (field names, types, required or optional, validation). The marketer and copywriter both build against it, so it lets them work in parallel. See `docs/expert-roster.md`.
- Every acceptance criterion must be testable by `qa-tester` with a clear pass or fail. Date offsets use release day **R** (for example R-21).

## Related skills

`requirements-writing`, `team-orchestration`, `release-timeline-rules` (see `docs/expert-roster.md`, skill matrix).
