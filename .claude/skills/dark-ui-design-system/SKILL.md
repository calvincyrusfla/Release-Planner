---
name: dark-ui-design-system
description: "The Release-Plan Generator's dark, music-industry visual system — colour and type tokens, spacing, components, mobile breakpoints and print stylesheet. Use when designing or implementing any UI."
---

# Dark UI design system

Read first: `knowledge/ux-ui-designer/`.

## Tokens (CSS custom properties in src/styles/tokens.css)
- Surfaces: `--bg #0e0f13`, `--surface #171920`, `--surface-2 #1f222b`, `--border #2c303b`. Never pure black; elevation means a lighter surface.
- Text: `--text #ecedf1`, `--text-muted #a3a8b8` (both ≥ 4.5:1 on `--surface`).
- Accent: `--accent #8b7bff` (violet), `--accent-2 #2fe0c4` (teal) for highlights, plus `--warn #f5b54a`, `--danger #ff6b7a`, `--ok #4ade80`.
- Type: system UI stack; headings use tight letter-spacing; tabular numbers for dates.
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 px; radius 10 px; focus ring 2 px `--accent-2`.

## Layout
- Mobile-first: one column under 900 px (form above results); from 900 px, form on the left (≈ 380 px) and results on the right.
- Tabs follow the WAI-ARIA tabs pattern (`role="tablist"`, arrow keys). Touch targets ≥ 44 px.
- Phase colour chips mark timeline and calendar phases. Status pills: on track / ASAP / missed.

## Print
`@media print`: white background, black text, hide the form, tabs and buttons, show the active output, and avoid breaking a row across pages.
