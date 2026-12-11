---
name: accessibility-review
description: "WCAG 2.2 AA checks for the app — contrast, keyboard and focus, form labels and errors, tabs semantics, target size and reduced motion. Use when designing UI or verifying it in the browser."
---

# Accessibility review

Checklist (from `knowledge/ux-ui-designer/accessibility.md`):
1. Text contrast ≥ 4.5:1 (large text ≥ 3:1); UI components and focus rings ≥ 3:1.
2. Every input has a visible `<label>`; required fields are marked; errors are tied to the field with `aria-describedby`.
3. The whole flow works by keyboard: tab order follows the visual order, tabs switch with the arrow keys, and focus is always visible.
4. Targets are ≥ 24×24 px (WCAG 2.5.8); aim for 44 px on mobile.
5. Copy actions announce their result through an `aria-live="polite"` status.
6. Honour `prefers-reduced-motion`.
7. Status is never shown by colour alone: pills carry text.
