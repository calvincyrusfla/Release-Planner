# URL hygiene in the app

Rules for how links are written in the React app, especially the Resources page and the source links on milestones and limits.

## 1. External links that open in a new tab

```jsx
<a href={url} target="_blank" rel="noopener noreferrer">
  Spotify: pitching music to playlist editors
  <span className="visually-hidden"> (opens in a new tab)</span>
</a>
```

- **`noopener`** stops the new page from getting `window.opener`, so it can't redirect your tab ("reverse tabnabbing"). MDN notes that modern browsers apply `noopener` by default for `target="_blank"`, but setting it explicitly keeps older browsers safe and makes the intent obvious.
- **`noreferrer`** also omits the `Referer` header (and implies `noopener`). This fits the app's privacy stance: don't tell third parties which page the user came from.
- Linters: `eslint-plugin-react`'s `react/jsx-no-target-blank` flags `target="_blank"` without `rel="noreferrer"`. Keep it enabled.
- Decide once: either all external links open in a new tab (useful, since the user keeps their generated plan) or none do. Be consistent.
- Tell users about new tabs (WCAG technique G201): add visually hidden text or an icon with an accessible name.

Check:

```bash
grep -rnE 'target="_blank"' src | grep -v 'noopener noreferrer'   # must print nothing
```

## 2. Descriptive link text (WCAG 2.4.4, Level A)

The purpose of each link must be clear from its text, or from its text plus its context (sentence, list item, table cell).

| Bad | Good |
|---|---|
| "click here" | "Spotify: pitching music to playlist editors" |
| "link", "more", "source" repeated 30 times | "Source: DistroKid, setting a future release date" |
| A bare URL `https://support.distrokid.com/hc/en-us/articles/360013535014-...` | The page title, with the URL shown only in print |

- On the Resources page, use the **publisher + page title** as link text, grouped by topic (Distribution and DSPs, Pitching and promo, Build and deploy), the same way `docs/README.md` does.
- Icon-only links need an accessible name (`aria-label`) that includes the destination.
- Repeated "Source" links on milestones: use `aria-label="Source for Spotify pitch deadline: Spotify for Artists help"` or put the source name in the visible text.
- **2.4.9 (AAA)** asks for link text that makes sense on its own. Aim for it on the Resources page.

## 3. URL content rules

- Always `https://`. Never put tracking parameters (`utm_*`, Spotify `?si=`, `igshid`) in the source data.
- Link to the **canonical** help article, not a search result, a short link (`bit.ly`), or a localised copy, unless the content only exists there. Prefer `/us/` or `/en-us/` for help centres.
- No user data in URLs. Pre-filled share links (for example an X intent with the caption) are fine because they are built client-side when the user clicks. Encode them with `encodeURIComponent`.
- `mailto:` links for pitch emails: encode `subject` and `body`, and keep them short (some clients truncate long mailto bodies). The "copy" button is the main path.
- Keep source URLs in **one data module** (for example `src/data/resources.js` with `{ id, title, publisher, url, topic, unverified? }`). Milestones and limits refer to sources by `id`, so the Resources page and the inline links can't drift apart, and the link checker has one file to scan.
- Mark unverified facts (for example the 500-character Spotify pitch limit) with an `unverified: true` flag. Render it as a visible "(unverified)" label next to the link.

## 4. Internal links

- The SPA routes (`/`, `/resources`) need the Netlify `/* → /index.html 200` rewrite (see `docs/netlify-vite-deploy.md`).
- Use the router's `<Link>` for internal navigation and plain `<a>` for external links.
- In-page anchors (`#timeline`) must match real `id`s. Tab panels use `id="panel-timeline"` and so on.

## Sources

- MDN, `rel="noopener"`: https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/noopener
- MDN, `rel="noreferrer"`: https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/rel/noreferrer
- MDN, `<a>` element (target, rel): https://developer.mozilla.org/en-US/docs/Web/HTML/Element/a
- W3C, Understanding 2.4.4 Link Purpose (In Context): https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html
- W3C, Understanding 2.4.9 Link Purpose (Link Only): https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-link-only.html
- W3C, technique G201 (warn about new windows): https://www.w3.org/WAI/WCAG22/Techniques/general/G201
- eslint-plugin-react, jsx-no-target-blank: https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/jsx-no-target-blank.md
- MDN, encodeURIComponent: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent
