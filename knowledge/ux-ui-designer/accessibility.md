# Accessibility (WCAG 2.2 AA)

The target is **WCAG 2.2 Level AA**. The checks below are the ones that matter most for this app: a form, three tabs, copy and download buttons, and character counters. `qa-tester` shares this checklist through the `accessibility-review` skill.

## 1. Contrast

| SC | Requirement | Applies to |
|---|---|---|
| **1.4.3 Contrast (Minimum)** | **4.5:1** for normal text; **3:1** for large text (at least 24 px regular, or at least 18.66 px / 14 pt bold) | Body text, labels, placeholders you rely on, character counts, dates |
| **1.4.11 Non-text Contrast** | **3:1** for UI component boundaries and states, and for meaningful graphics | Input borders (when the border is the only cue), focus rings, the active-tab indicator, icons, timeline dots |
| 1.4.1 Use of Color | Colour must not be the only way to convey information | "Missed / Due soon / Done" states and over-limit counters |

- Check every token pair on every surface level (`--surface-0..3`). An accent that passes on `#121212` can fail on `#2C2C2C`.
- Placeholder text is not a label. If you use it, it needs 4.5:1 as well.
- An over-limit character count (for example "512 / 500") turns `--error` **and** adds text or an icon such as "12 over".

## 2. Keyboard and focus

- **2.1.1 Keyboard:** every action (generate, switch tabs, copy, print, download) works with the keyboard alone.
- **2.4.3 Focus Order:** DOM order matches visual order. Don't use positive `tabindex`.
- **2.4.7 Focus Visible (AA):** never write `outline: none` without a replacement. Use `:focus-visible` with a ring of 2–3 px at 3:1 or more against the background.
- **2.4.11 Focus Not Obscured (Minimum) (new in 2.2, AA):** a sticky header or tab bar must not fully cover the focused element. Use `scroll-padding-top` equal to the sticky header height.
- Skip link: "Skip to results" lets keyboard users jump from the form to the outputs.

```css
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
html { scroll-padding-top: 4rem; }
```

## 3. Target size

- **2.5.8 Target Size (Minimum) (new in 2.2, AA):** pointer targets must be at least **24×24 CSS px**, *or* have enough spacing that a 24 px circle centred on each target doesn't overlap another target. Exceptions cover inline links in text, an equivalent control elsewhere, user-agent-controlled elements, and cases where the size is essential.
- Recommendation: aim for **44×44** (2.5.5, AAA, and Apple HIG) for copy and download buttons and tabs on mobile. Small icon buttons (copy one caption) still get a 24 px or larger hit area through padding.

## 4. Labels, names and instructions

- **1.3.1 / 3.3.2 / 4.1.2:** every input has a visible `<label for>`. Group related fields (such as socials) in a `<fieldset>` with a `<legend>`.
- **2.5.3 Label in Name:** an icon button's accessible name includes its visible text (a "Copy" button has `aria-label="Copy Spotify pitch"`, not "Clipboard").
- Required fields: mark them visually *and* with `required` / `aria-required`. Describe formats ("BPM, 60–200") with `aria-describedby`.
- **3.3.1 Error Identification:** show errors in text next to the field, link them with `aria-describedby`, and move focus to the first error on submit.
- Character counters: link them with `aria-describedby`. Announce only meaningful changes, for example "over limit", in a polite `aria-live` region. Don't announce every keystroke.
- **4.1.3 Status Messages:** "Copied!", "Downloaded release-plan.ics" and "Plan generated" go in `role="status"` (polite) so screen readers announce them without moving focus.

## 5. Motion

- **2.3.3 Animation from Interactions (AAA)** and the `prefers-reduced-motion` media query: respect the user's setting. Avoid parallax or large animated transitions. Tab switches and toasts can fade.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important;
    transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
```

## 6. Structure and other checks

- One `<h1>`, then headings in order. Use landmarks: `<header>`, `<main>`, `<nav>` (Resources link), `<footer>`.
- `<html lang="en">`. Dates use `<time datetime="2027-03-05">`.
- **1.4.10 Reflow:** no horizontal scrolling at 320 CSS px wide. The calendar must reflow into a list on small screens.
- **1.4.4 Resize Text / 1.4.12 Text Spacing:** works at 200% zoom with no clipped text in fixed-height cards.
- Links that open a new tab say so (see `knowledge/link-checker/url-hygiene.md`).

## 7. Testing

- Automated: axe-core (`@axe-core/playwright`) in the Playwright suite, with zero serious or critical violations.
- Manual: keyboard-only pass, then a screen-reader smoke test (VoiceOver or NVDA) of form → generate → tabs → copy.
- Contrast: WebAIM Contrast Checker for each token pair.

## Sources

- W3C, WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C, What's new in WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- W3C, Understanding 1.4.3 Contrast (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- W3C, Understanding 1.4.11 Non-text Contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- W3C, Understanding 2.4.7 Focus Visible: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html
- W3C, Understanding 2.4.11 Focus Not Obscured (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
- W3C, Understanding 2.5.8 Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- W3C, Understanding 4.1.3 Status Messages: https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html
- MDN, prefers-reduced-motion: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- MDN, :focus-visible: https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible
- WebAIM Contrast Checker: https://webaim.org/resources/contrastchecker/
- axe-core for Playwright: https://playwright.dev/docs/accessibility-testing
