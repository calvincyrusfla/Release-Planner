# Dark UI guidelines

Dark interfaces suit music tools: DAWs, Spotify, Beatport, Rekordbox and Ableton are all dark. Done badly, though, dark UIs smear, vibrate and fail contrast checks. These rules come mainly from Material Design's dark theme guidance.

## 1. Don't use pure black for surfaces

- Material recommends **`#121212`** as the base dark surface. Dark grey can show elevation and gives softer contrast than `#000`. Pure white text on pure black tends to "halate" (bloom) and is tiring to read, especially for users with astigmatism.
- Use pure black only for things like full-bleed artwork backdrops, if at all.
- Body text: use off-white, for example `#E6E6E6` or white at about 87% opacity. Material uses white at 87% for high-emphasis text, 60% for medium, and 38% for disabled.

## 2. Show elevation with lighter surfaces

In a dark theme, shadows are hard to see. Material shows higher elevation by laying a **semi-transparent white overlay** on the surface, so the higher the component, the lighter its surface. Shadows stay, but the lightness does the work.

Suggested surface steps (approximately Material's overlay results on `#121212`):

| Token | Use | Hex (approx.) |
|---|---|---|
| `--surface-0` | Page background | `#121212` |
| `--surface-1` | Cards, form panel | `#1E1E1E` |
| `--surface-2` | Tab bar, sticky header | `#232323` |
| `--surface-3` | Menus, toasts, modals | `#2C2C2C` |
| `--border` | Dividers, input outlines | `#3A3A3A` (must reach 3:1 against its neighbour if it is the only cue for an input; see accessibility.md) |

Keep the number of levels small (3–4). The timeline milestones, calendar days and pitch cards all live at `surface-1`.

## 3. Use desaturated accents

- Saturated colours vibrate against dark grey and often fail contrast. Material uses lighter, desaturated tones of the brand colour on dark themes (the **200 tone** instead of 500) so that text and icons pass 4.5:1.
- Use **one** accent for primary actions, links and the active tab. Possible options for an electronic music feel are a soft cyan (`#7FD8E8`), soft violet (`#B9A6FF`) or acid green (`#B5E67A`). Check each against `--surface-0` through `--surface-3`.
- Keep large surfaces free of bright brand colours. Use the accent for small things like buttons, focus rings and the active-tab indicator.
- Status colours (desaturated too): success `#81C995`, warning `#FDD663`, error `#F28B82`. Never rely on colour alone. Pair each with an icon or text such as "Missed" or "Due soon" (WCAG 1.4.1).

## 4. Typography

- System font stack or a single variable sans (Inter, or a grotesk in the Beatport/Resident Advisor style). Load it locally, with no third-party font CDN (the app has no tracking).
- Base size 16 px, line height 1.5. Use a monospace or tabular-figure style (`font-variant-numeric: tabular-nums`) for dates, BPM and character counts so columns line up.
- Light text on dark looks bolder, so step weights down (400 body, 600 headings) and avoid very thin weights.

## 5. Starter token set

```css
:root {
  color-scheme: dark;
  --surface-0: #121212; --surface-1: #1e1e1e; --surface-2: #232323; --surface-3: #2c2c2c;
  --border: #3a3a3a;
  --text-high: rgba(255,255,255,.87); --text-med: rgba(255,255,255,.60); --text-disabled: rgba(255,255,255,.38);
  --accent: #7fd8e8; --on-accent: #0b1f24;
  --success: #81c995; --warning: #fdd663; --error: #f28b82;
  --radius: 8px; --space: 4px; /* use multiples: 8, 12, 16, 24, 32 */
  --focus-ring: 0 0 0 3px var(--accent);
}
```

- `color-scheme: dark` makes native controls (date picker, scrollbars) render in dark mode.
- `--text-disabled` is exempt from contrast rules, but don't use it for anything the user must read.
- Validate every pair you use with a contrast checker before handing off (see accessibility.md).

## 6. Light theme and print

If you add a light theme later (Could-have), drive it from the same token names with `prefers-color-scheme`. Print always uses a light palette (see responsive-and-print.md).

## Sources

- Material Design 2, dark theme: https://m2.material.io/design/color/dark-theme
- Material Design 3, color roles and tone-based surfaces: https://m3.material.io/styles/color/roles
- Material blog, tone-based surface color in M3: https://material.io/blog/tone-based-surface-color-m3
- Google codelab, design a dark theme with Material and Figma: https://codelabs.developers.google.com/codelabs/design-material-darktheme
- Google Design, Material dark theme: https://design.google/library/material-design-dark-theme
- MDN, `color-scheme`: https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme
- W3C, Understanding SC 1.4.1 Use of Color: https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
