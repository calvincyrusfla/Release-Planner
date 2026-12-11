# Responsive layout, tabs and print

## 1. Mobile-first breakpoints

Many artists plan on their phone, so write base CSS for about 360 px and add `min-width` queries as the screen grows.

| Token | Min width | Layout |
|---|---|---|
| base | 0 | One column: form, then a "Generate" button, then outputs. Tabs scroll horizontally if needed. The calendar shows as a list grouped by week. |
| `--bp-sm` | 600px | Two-column form fields (BPM and key side by side). |
| `--bp-md` | 900px | Form on the left (sticky, about 360 px), outputs on the right. |
| `--bp-lg` | 1200px | Max content width about 1200 px, centred. The calendar can show as a 7-column grid. |

```css
.layout { display: grid; gap: 24px; }
@media (min-width: 900px) { .layout { grid-template-columns: 360px 1fr; } }
```

- Use `rem` and `clamp()` for type, and keep line length around 60–80 characters for pitch text.
- Test at 320 px for WCAG 1.4.10 Reflow. No horizontal page scroll is allowed. Tables such as the timeline become stacked cards below 600 px.
- Inputs: `type="date"` for the release date, `inputmode="numeric"` for BPM. Use 16 px or larger font in inputs so iOS doesn't zoom on focus.

## 2. Tabs: Timeline / Pitch Copy / Promo Calendar (WAI-ARIA APG)

Follow the WAI-ARIA Authoring Practices "Tabs" pattern:

```html
<div role="tablist" aria-label="Release plan outputs">
  <button role="tab" id="tab-timeline" aria-selected="true"  aria-controls="panel-timeline">Timeline</button>
  <button role="tab" id="tab-pitch"    aria-selected="false" aria-controls="panel-pitch" tabindex="-1">Pitch Copy</button>
  <button role="tab" id="tab-promo"    aria-selected="false" aria-controls="panel-promo" tabindex="-1">Promo Calendar</button>
</div>
<div role="tabpanel" id="panel-timeline" aria-labelledby="tab-timeline" tabindex="0">…</div>
```

Keyboard behaviour from the APG:

- **Tab** moves into the tab list and lands on the active tab. The next **Tab** goes into the panel. Only the active tab has `tabindex="0"` (roving tabindex).
- **Left/Right arrows** move between tabs and wrap around. **Home/End** jump to the first or last tab.
- Use **automatic activation** (the panel changes on arrow key) because the panels are already rendered and cheap. Use manual activation (Enter/Space) only if a panel is slow.
- Mark the active tab with a 3:1-contrast indicator (an underline in `--accent`) **and** a weight or colour change, not colour alone.
- Optional: put the active tab in the URL hash (`#pitch`) so a refresh keeps it. The SPA redirect handles paths.

## 3. Print stylesheet

Users print the plan to pin it up or bring it to a label meeting. In print, **all three outputs appear one after another**, regardless of which tab is active.

```css
@media print {
  :root { color-scheme: light; }
  body { background: #fff; color: #000; font-size: 11pt; }
  nav, .tablist, .btn, .form-panel, .toast, .skip-link { display: none !important; }
  [role="tabpanel"][hidden] { display: block !important; }   /* print every panel */
  .card { background: none; border: 1px solid #999; box-shadow: none; break-inside: avoid; }
  h2 { break-before: page; break-after: avoid; }
  h2:first-of-type { break-before: auto; }
  a[href^="http"]::after { content: " (" attr(href) ")"; font-size: 9pt; word-break: break-all; }
  @page { margin: 15mm; }
}
```

- Use a light palette in print: dark backgrounds waste ink, and browsers drop background colours by default.
- Add a print-only header with the artist, title, release date (R) and a "Generated on" date.
- Keep each milestone or calendar day together with `break-inside: avoid`.
- Print the URLs of the source links so the paper version is still useful.
- Test with Chrome's print preview and with DevTools "Emulate CSS media type: print".

## 4. Visual references (music industry)

Use these for feel, not for copying brand assets:

- **Spotify for Artists:** near-black surfaces (about `#121212`) layered with slightly lighter cards, one strong accent, bold sans headings, and dense data in calm cards. The Encore design system is dark-first.
- **Beatport:** a dark store UI with genre-coloured accents, compact track rows (BPM, key, genre), and tabular metadata. BPM and key show prominently, which our users expect to see on the track summary card.
- **Resident Advisor:** a stark, typographic editorial style with an event-calendar list layout, a good model for the promo calendar list on mobile.
- **DAWs (Ableton Live, Rekordbox):** mid-grey surfaces with small, high-contrast accent states. The timeline can borrow the idea of a horizontal arrangement (R-42 to R+28) at desktop widths.

Takeaway: a dark grey stack, a single desaturated accent, tabular numbers, and a compact track "chip" showing BPM, key and genre.

## Sources

- WAI-ARIA APG, Tabs pattern: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
- WAI-ARIA APG, tabs with automatic activation example: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-automatic/
- W3C, Understanding 1.4.10 Reflow: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
- MDN, using media queries: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries
- MDN, printing (CSS for print): https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Printing
- MDN, break-inside: https://developer.mozilla.org/en-US/docs/Web/CSS/break-inside
- MDN, @page: https://developer.mozilla.org/en-US/docs/Web/CSS/@page
- web.dev, responsive web design basics: https://web.dev/articles/responsive-web-design-basics
- Spotify for Artists: https://artists.spotify.com/
- Figma/designsystems.com, how Spotify's design system goes beyond platforms: https://www.designsystems.com/how-spotifys-design-system-goes-beyond-platforms/
- Beatport: https://www.beatport.com/
- Resident Advisor events: https://ra.co/events
