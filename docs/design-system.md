# Design system — Release-Plan Generator

Owner: `ux-ui-designer` (Nova). The look is a calm dark grey stack with one violet accent and a teal focus colour, and tabular numbers for dates, BPM and counters. It is built for artists who read it in a dark booth or on a phone.

Files (import them in this order):

| File | Purpose |
|---|---|
| `src/styles/tokens.css` | CSS custom properties only (colour, type, spacing, radius, focus, layout) |
| `src/styles/app.css` | All component styles. Uses only tokens: no raw colours. |
| `src/styles/print.css` | `@media print`: re-maps the tokens to a light palette and hides the controls |

Sources: `knowledge/ux-ui-designer/` (dark-ui-guidelines, accessibility, responsive-and-print) and `docs/requirements.md` (FR-11, FR-13, NFR-03, NFR-04, NFR-08).

---

## 1. Tokens

### Colour and contrast

I measured each ratio with the WCAG 2.x relative-luminance formula in a node script. Requirements: 4.5:1 for text, 3:1 for UI boundaries and focus.

| Token | Value | Role | on `--bg` | on `--surface` | on `--surface-2` | Verdict |
|---|---|---|---|---|---|---|
| `--bg` | `#0e0f13` | Page background (not pure black) | — | — | — | — |
| `--surface` | `#171920` | Panels, header, footer | — | — | — | — |
| `--surface-2` | `#1f222b` | Cards, timeline rows, action bar | — | — | — | — |
| `--border` | `#2c303b` | Decorative dividers **only** | 1.45 | 1.33 | 1.21 | Never the only cue |
| `--border-strong` *(added)* | `#6b7287` | Input, button and checkbox outlines | 4.00 | 3.66 | 3.31 | Passes 3:1 (1.4.11) |
| `--text` | `#ecedf1` | Body text | 16.37 | 15.00 | 13.58 | AAA |
| `--text-muted` | `#a3a8b8` | Hints, secondary text, offsets | 8.07 | 7.40 | 6.70 | AAA |
| `--accent` | `#8b7bff` | Primary button, active tab, links | 5.81 | 5.33 | 4.82 | AA |
| `--accent-2` | `#2fe0c4` | Focus ring, "Today", info banner | 11.47 | 10.52 | 9.52 | AAA |
| `--on-accent` *(added)* | `#0e0f13` | Text on `--accent` fills | 5.81 on `--accent` | | | AA |
| `--warn` | `#f5b54a` | ASAP, runway warning | 10.57 | 9.69 | 8.77 | AAA |
| `--danger` | `#ff6b7a` | Errors, missed, over-limit | 6.96 | 6.38 | 5.78 | AA |
| `--ok` | `#4ade80` | On track, "Copied" | 10.99 | 10.07 | 9.12 | AAA |

Phase colours are used as text in chips, so they all pass 4.5:1 as text:

| Token | Value | on `--bg` | on `--surface` | on `--surface-2` | On its own chip tint (12% mix on `--surface`) |
|---|---|---|---|---|---|
| `--phase-prep` | `#94a3b8` | 7.47 | 6.85 | 6.20 | 5.61 |
| `--phase-assets` | `#c084fc` | 7.25 | 6.64 | 6.01 | 5.52 |
| `--phase-distribution` | `#60a5fa` | 7.53 | 6.90 | 6.25 | 5.68 |
| `--phase-press` | `#f472b6` | 7.23 | 6.63 | 6.00 | 5.53 |
| `--phase-pitch` | `#8b7bff` | 5.81 | 5.33 | 4.82 | 4.53 (lowest pair, still AA) |
| `--phase-presave` | `#2fe0c4` | 11.47 | 10.52 | 9.52 | 8.21 |
| `--phase-release` | `#f5b54a` | 10.57 | 9.69 | 8.77 | 7.61 |
| `--phase-post` | `#4ade80` | 10.99 | 10.07 | 9.12 | 7.89 |

Other measured pairs: the warn, danger and info banner body text is 11.5 or higher and the banner titles are 5.16 or higher. Muted text on the release-day tint is 5.45. Primary-button hover text is 6.88. Muted print text (`#444` on white) is 9.74.

Promo-calendar phases (`PROMO_PHASES`) reuse this palette: `tease` uses assets, `announce` uses press, `presave` and `release` use their own colours, and `sustain` uses post.

### Spacing, shape, type

| Token | Value | Token | Value |
|---|---|---|---|
| `--space-1` | 4px | `--radius` | 10px (cards, panels) |
| `--space-2` | 8px | `--radius-sm` *(added)* | 6px (inputs, buttons) |
| `--space-3` | 12px | `--radius-pill` *(added)* | 999px (chips, pills) |
| `--space-4` | 16px | `--focus-ring-width` | 2px, colour `--accent-2` |
| `--space-5` | 24px | `--target-min` | 44px |
| `--space-6` | 32px | `--form-col` | 380px |

- `--font-sans`: system UI stack. No webfont and no third-party CDN, because the app has no tracking.
- `--font-mono`: system monospace, used for dates, offsets and counters, which also get `tabular-nums`.
- Type scale: `--text-xs` .75rem, `--text-sm` .875rem, `--text-base` 1rem, `--text-lg` 1.125rem, `--text-xl` and `--text-2xl` (fluid `clamp()`). Headings are weight 600 with `--tracking-tight`, and line height is 1.5.
- Inputs are always 16px or larger, so iOS does not zoom on focus.

---

## 2. Layout rules

| Width | Layout |
|---|---|
| < 600px | One column: form panel, then results. The action bar puts its buttons two per row. Tabs share the width and scroll horizontally if they still overflow. Timeline rows stack the date above the body. The calendar is a list grouped by week (see the calendar rows below). |
| 600–899px | The form becomes a 2-column grid (`.fieldset`, `.field-full`, `.btn` and `.form-actions` span both columns). The timeline row shows a 9.5rem date column and the body. |
| ≥ 900px | `.layout` is a grid of `380px` and `1fr`. The form panel (first `.panel`) is sticky and scrolls on its own. |
| ≥ 1200px | Content is capped at `--content-max` (1200px) and centred. |
| Calendar container < 480px | Stacked list: each day shows a date line (`Mon 1 Mar · R-4`, plus a Today / Release day flag), then channel tag, format and phase chip, then the idea and the Caption disclosure. Used on phones (container about 324px at 390px). |
| Calendar container 480–1099px | Row list: an 8.5rem left column with date and R-offset, content on the right. This is what the desktop results panel (about 700px at 1280px) shows. |
| Calendar container ≥ 1100px | `.calendar-week` becomes a Monday–Sunday 7-column grid, and only here are the `.is-empty` placeholder days shown (dashed, 45% opacity). Below 1100px a day column would be under about 150px and the idea text would wrap into a tall, narrow strip, so the list is used instead. |

The calendar modes use named container queries (`container: calendar / inline-size`), so they follow the space the results panel actually has, not the viewport.

- Checked in Chromium at 390×844 and 1280×900: no horizontal scroll (`scrollWidth` equals the viewport), and no `.is-empty` placeholder is visible in either list mode.
- `html { scroll-padding-top }` keeps focused elements clear of the header (WCAG 2.4.11).

---

## 3. Component inventory

| Component | Classes / hooks | States |
|---|---|---|
| App shell | `.app`, `.app-header` (with optional `nav`), `.brand` (optional `.brand-accent` span, svg/img logo 28px), `.tagline`, `main`, `.app-footer` | Links in the header and footer have 44px height |
| Skip link (optional) | `.skip-link` | Hidden until focused |
| Layout | `.layout` > `.panel` (form) + `.panel` (results). Add `.form-panel` to the form panel to hide it in print. | — |
| Form | `.form`, `.field`, `.field label`, `.field input/select/textarea`, `.field-row` (2-up, e.g. BPM + key), `.field-full` | hover (lighter border), focus-visible (teal ring), disabled (55% opacity), error (`aria-invalid="true"` gives a 2px danger border) |
| Field text | `.field-hint`, `.field-error` (adds a ⚠ glyph), `.required` (red asterisk; also set `required` / `aria-required`) | Link the hint and error with `aria-describedby` |
| Groups | `.fieldset` + `legend` (socials, DSPs), `.checkbox-group` (auto-fill grid, 44px rows, accent-coloured checkboxes) | — |
| Buttons | `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-sm` | hover, active (1px press), focus-visible, `:disabled` / `aria-disabled`, `data-state="copied"` (ok colour). `.btn-sm` is visually compact but keeps the 44px min-height. |
| Tabs | `.tabs` (`role="tablist"`), `.tab` (`role="tab"`), `.tab[aria-selected=true]` | The active tab has a 3px accent underline **and** bold text. Hover gives `--surface-2`. Use a roving tabindex with arrow, Home and End keys. |
| Tab panel | `.tabpanel` (`role="tabpanel"`, `tabindex="0"`, `hidden` when inactive) | focus-visible ring |
| Action bar | `.action-bar` (optional `.action-bar-spacer`) | Wraps on mobile |
| Banners | `.banner` + `.banner-warn` / `.banner-danger` / `.banner-info`, optional `.banner-title` | A 4px coloured left rule, a light tint and a text title. Colour is never the only cue. |
| Timeline | `ol.timeline` > `li.timeline-item[data-phase]` > `.timeline-date` (`time`, `.offset` e.g. "R-28") + `.timeline-body` (`h3`/`.timeline-title`, `p`, `.timeline-meta`) | The left rule takes the phase colour from `data-phase` on the item |
| Phase chip | `.phase-chip[data-phase=prep\|assets\|distribution\|press\|pitch\|presave\|release\|post\|tease\|announce\|sustain]` | A dot, the text in the phase colour and a tinted fill |
| Status pill | `.status-pill` + `.status-on-track` (✓) / `.status-asap` (!) / `.status-missed` (✕) | Always holds the text label as well as the glyph |
| Pitch copy | `.copy-list` > `.copy-card` > `header` (`h3`, `.counter`, `.copy-card-actions`) + `.copy-text` (pre-wrap, max 75ch) | `.counter.over` is danger, bold and has a ⚠. Put the overflow in words in the markup, e.g. "512 / 500 · 12 over". |
| Calendar | `.calendar` > `.calendar-week` (`.calendar-week-label` with `h3` and the per-phase Stories hint) > `article.calendar-day` > `.calendar-when` (`time.calendar-date`, `.calendar-offset`, optional `.calendar-flag`) + `.calendar-body` (`.calendar-meta` with `.channel-tag`, `.calendar-format`, `.phase-chip`; `.calendar-idea`; `details.calendar-caption`) | `.today` (teal border plus visible "Today" flag, `aria-current="date"`), `.release` (release tint plus visible "Release day" flag), `.is-rest` (Stories-only day: one compact line, dashed border, transparent fill, "Rest day" text instead of the idea, which is already in the week's Stories hint), `.is-empty` (placeholder: `display: none` in both list modes, dimmed only in the 7-column grid) |
| Channel tag | `.channel-tag` (e.g. Instagram, TikTok) | Stays on one line and is truncated with an ellipsis |
| Empty state | `.empty-state` (`h2`/`h3` + `p`) | Shown before the first generate, with a dashed border |
| Resources | `.resources` > `.resource-group` (`h2`, `.resource-note`, `ul` of links), `.unverified` marker | Links are 44px tall and wrap long URLs |
| Utilities | `.visually-hidden`, `.live-region` (both are hidden from sight but read by screen readers), `.print-only` | Give `.live-region` `role="status"` and `aria-live="polite"` |

---

## 4. Print behaviour (`print.css`, FR-11 and NFR-08)

- The tokens are re-mapped to white and black, so every component prints with outlines only. There are no fills or shadows, and the page margin is 15mm.
- Hidden: `.app-header nav`, `.app-footer`, the form panel (`.form-panel` or `.panel:has(.form)`), `.form`, `.tabs`, `.action-bar`, every button, `.skip-link`, `.live-region`, and any `.tabpanel[hidden]`. **Only the active tab panel prints.**
- Pages stay URL-free: links print as plain black text and no `href` is appended.
- `break-inside: avoid` applies to `.timeline-item`, `.copy-card`, `.calendar-day`, `.banner` and resource list items. Headings avoid breaking after themselves.
- The calendar prints as the stacked list (`.calendar` drops its container type, so no container query matches; 7 columns are too narrow on A4 or Letter), with empty days dropped. Today and Release day keep their visible text flags.
- `.print-only` is shown only in print. The developer can use it for a header such as "Artist – Title · Release 2027-03-05 · Generated 2026-12-11".
- Checked with Chromium `emulateMedia({media:'print'})`: the form and tabs compute to `display: none`.

Note: `knowledge/ux-ui-designer/responsive-and-print.md` suggests printing all three panels and printing link URLs. I followed `docs/requirements.md` FR-11 and the orchestrator brief instead, which ask for the active output only and a URL-free page.

---

## 5. Accessibility checklist (WCAG 2.2 AA)

- [x] Every text token is at least 4.5:1 on every surface (see the tables). Input and button outlines use `--border-strong`, which is at least 3:1. The focus ring (`--accent-2`) is at least 9.5:1.
- [x] `:focus-visible` gives a 2px teal ring with a 2px offset on every interactive element. There is no bare `outline: none`.
- [x] Focus is not hidden behind the header, thanks to `scroll-padding-top`.
- [x] Targets are at least 44px (`--target-min`) for buttons, tabs, inputs, checkbox rows and footer, header and resource links.
- [x] Status is never shown by colour alone: pills carry a glyph and text, the active tab is bold, over-limit counters have a ⚠ and text, errors have a ⚠ and text, and today and release days have text labels.
- [x] `prefers-reduced-motion` turns transitions and animations off. `forced-colors` keeps the tab indicator and pill borders visible.
- [x] Reflow works with no horizontal scroll at 390px. The calendar becomes a list, timeline rows stack, and long text uses `overflow-wrap`.
- [ ] Developer: put a visible `<label for>` on every input, use `<fieldset>`/`<legend>` for socials and DSPs, and add `required` and `aria-required` on required fields.
- [ ] Developer: link hints and errors with `aria-describedby`, and move focus to the first error on submit.
- [ ] Developer: follow the WAI-ARIA tabs pattern, with `aria-controls`, `aria-labelledby`, a roving tabindex, arrow, Home and End keys, and automatic activation.
- [ ] Developer: put "Copied", "Downloaded …" and "Plan generated" in a `.live-region` with `role="status"`.
- [ ] Developer: use one `<h1>`, landmarks, `<html lang="en">`, and `<time datetime>` for dates.
- [ ] Developer: links that open a new tab on the Resources page say so, e.g. visually hidden "(opens in new tab)".
- [ ] QA: run axe-core with zero serious or critical violations, do a keyboard-only pass, and check at 320 and 360px and in print preview.

Unverified: the forced-colors behaviour and Safari/Firefox rendering of `color-mix()` and container queries. I checked only in Chromium. Both features are Baseline in current browsers.
