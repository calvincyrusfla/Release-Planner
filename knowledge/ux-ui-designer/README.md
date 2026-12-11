# Knowledge: ux-ui-designer

Reference notes for the `ux-ui-designer` agent. Your job is a clean, dark, music-industry visual system (tokens, layout and states) that works on mobile, prints cleanly and is accessible.

| File | What it covers |
|---|---|
| [dark-ui-guidelines.md](dark-ui-guidelines.md) | Dark theme rules: no pure black, elevation shown with lighter surfaces, desaturated accents, a starter token set |
| [accessibility.md](accessibility.md) | WCAG 2.2 AA checks: contrast, focus, target size, labels, reduced motion, live character counters |
| [responsive-and-print.md](responsive-and-print.md) | Mobile-first breakpoints, the WAI-ARIA Tabs pattern for Timeline / Pitch Copy / Promo Calendar, the print stylesheet, and visual references |

## Handoff contract

- **Input:** `docs/requirements.md` (from `product-manager`).
- **Output:** design tokens as CSS custom properties (for example `src/styles/tokens.css`), plus a short spec of layout, components and states (default, hover, focus, active, disabled, error, empty, loading/copied) that `frontend-developer` implements.
- **Shared skills:** `dark-ui-design-system` (with frontend-developer), `accessibility-review` and `browser-testing` (with qa-tester).

## Quick rules

1. Base `#121212`-ish, never `#000`. Text is off-white, not `#fff`, for long reading.
2. One accent colour, desaturated, that passes 4.5:1 on every surface it sits on.
3. Show elevation with lighter surfaces, not heavy shadows.
4. Visible focus ring on everything, and touch targets of at least 24×24 CSS px (aim for 44).
5. Print uses a light background and black text, hides navigation and buttons, and prints all three outputs.
