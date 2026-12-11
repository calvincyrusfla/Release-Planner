# Link checking: what to check and how

## 1. Checks (in order)

| # | Check | Pass condition | Severity |
|---|---|---|---|
| 1 | **Scheme** | Every external URL starts with `https://`. `http://` only if the site has no HTTPS (note why) | Fail |
| 2 | **No local or placeholder hosts** | No `localhost`, `127.0.0.1`, `0.0.0.0`, `*.local`, `example.com/.org`, `your-site`, `TODO`, `xxx`, `<url>`, or `netlify.app` preview URLs with a hash prefix | Fail |
| 3 | **Well-formed** | Parses with `new URL()`; no spaces, no unbalanced `()` from Markdown, no trailing `.`, `,` or `)` captured by mistake | Fail |
| 4 | **Duplicates** | The same URL (after normalising: lower-case host, strip trailing `/`, strip `utm_*`) appears once on the Resources page. Duplicates across docs are fine | Warn |
| 5 | **Coverage** | Every URL in a `## Sources` section of `docs/*.md` is on the Resources page | Fail |
| 6 | **Anchors** | Internal `#fragment` links point to an existing `id` or Markdown heading slug; relative `.md` links point to existing files | Fail |
| 7 | **Tracking parameters** | No `utm_`, `fbclid`, `gclid`, `si=` (Spotify share IDs) or `igshid` | Warn |
| 8 | **Live status** (optional) | 2xx/3xx when fetchable; blocked or 403 means "not verified" | Info |

## 2. Extract URLs

The regex stops at whitespace, `)`, `>`, `"`, `'`, backtick and `]`, then strips trailing punctuation:

```bash
cd /home/user/Release-Planner
mkdir -p /tmp/claude-links
# All URLs with file:line
grep -rnoE "https?://[^][)(<>\"'\` ]+" docs knowledge src 2>/dev/null \
  | sed -E 's/[.,;:]+$//' > /tmp/claude-links/all.txt   # use your scratchpad dir

# Unique URL list
cut -d: -f3- /tmp/claude-links/all.txt | sort -u > /tmp/claude-links/unique.txt
```

(Use the session scratchpad directory instead of `/tmp/claude-links` if one is provided.)

## 3. Scheme and placeholder checks

```bash
grep -nE "http://" /tmp/claude-links/all.txt                                  # check 1
grep -niE "localhost|127\.0\.0\.1|0\.0\.0\.0|\.local[/:]|example\.(com|org)|TODO|xxx|your-" \
  /tmp/claude-links/all.txt                                                    # check 2
grep -nE "utm_|fbclid|gclid|[?&]si=|igshid" /tmp/claude-links/all.txt         # check 7
```

## 4. Well-formed and duplicates (Node, no dependencies)

```js
// scripts/check-links.mjs: node scripts/check-links.mjs <file-with-urls>
import { readFileSync } from 'node:fs';
const urls = readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean);
const norm = u => { const x = new URL(u); x.hash = '';
  [...x.searchParams.keys()].filter(k => k.startsWith('utm_')).forEach(k => x.searchParams.delete(k));
  return (x.protocol + '//' + x.host.toLowerCase() + x.pathname.replace(/\/$/, '') + x.search); };
const seen = new Map(); let bad = 0;
for (const u of urls) {
  try { const n = norm(u); seen.set(n, (seen.get(n) || 0) + 1); }
  catch { console.log('MALFORMED', u); bad++; }
}
for (const [u, c] of seen) if (c > 1) console.log('DUPLICATE x' + c, u);
process.exit(bad ? 1 : 0);
```

Run it over the URLs from the Resources page source to check for duplicates. Run it over `unique.txt` to check that everything is well-formed.

## 5. Coverage: docs Sources vs. the Resources page

```bash
# URLs listed under "## Sources" in each docs file (up to the next heading)
for f in docs/*.md; do
  awk '/^## Sources/{s=1;next} /^## /{s=0} s' "$f"
done | grep -oE "https?://[^][)(<>\"' ]+" | sed -E 's/[.,;:]+$//; s#/$##' | sort -u > /tmp/claude-links/docs-sources.txt

# URLs in the Resources page source (adjust the path to the actual file)
grep -rhoE "https?://[^][)(<>\"'\` ]+" src/data/resources* src/pages/Resources* 2>/dev/null \
  | sed -E 's/[.,;:]+$//; s#/$##' | sort -u > /tmp/claude-links/resources.txt

comm -23 /tmp/claude-links/docs-sources.txt /tmp/claude-links/resources.txt   # missing from Resources => FAIL
comm -13 /tmp/claude-links/docs-sources.txt /tmp/claude-links/resources.txt   # only on Resources => OK, list as info
```

Some docs list sources as bullets in the body (for example "Key sources" in `docs/README.md`). Treat any URL in `docs/` as a source if the Sources-section scan misses it.

## 6. Anchors and relative links

```bash
# Relative markdown links that point to missing files
grep -rnoE "\]\((\.\.?/)?[^)#:]+\.md(#[^)]*)?\)" docs knowledge | while IFS= read -r line; do
  file=${line%%:*}; target=$(echo "$line" | sed -E 's/.*\]\(([^)#]+).*/\1/')
  [ -e "$(dirname "$file")/$target" ] || echo "MISSING $file -> $target"
done
```

For `#fragment` links, GitHub-style slugs are lower-case, with spaces turned into `-` and punctuation dropped. In the app, check that `document.getElementById(fragment)` exists (a Playwright test can do this).

## 7. Optional live check

```bash
while read -r u; do
  code=$(curl -s -o /dev/null -w "%{http_code}" -L --max-time 10 -A "Mozilla/5.0 link-check" "$u")
  echo "$code $u"
done < /tmp/claude-links/unique.txt
```

- `000` (DNS or proxy block), 403 or 429: report as **not verified**. Many help centres (Spotify, DistroKid) block bots.
- 404 or 410: **broken**. Ask `research-librarian` for a replacement or an archive.org copy.
- Don't hammer hosts: one request per URL, sequentially.

## 8. Report format

```
LINK CHECK: <date>
1 Scheme ........ PASS
2 Placeholders .. PASS
3 Well-formed ... FAIL (1)  docs/foo.md:12  https://exa mple.com
4 Duplicates .... WARN (1)  resources: https://support.spotify.com/... x2
5 Coverage ...... FAIL (2)  missing on Resources: <url>, <url>
6 Anchors ....... PASS
8 Live .......... 41 ok, 6 not verified (blocked), 0 broken
```

## Sources

- WHATWG URL Standard: https://url.spec.whatwg.org/
- MDN, URL() constructor: https://developer.mozilla.org/en-US/docs/Web/API/URL/URL
- Node.js, URL API: https://nodejs.org/api/url.html
- GNU grep manual: https://www.gnu.org/software/grep/manual/grep.html
- GNU coreutils, comm: https://www.gnu.org/software/coreutils/manual/html_node/comm-invocation.html
- curl `--write-out` documentation: https://everything.curl.dev/usingcurl/verbose/writeout.html
- MDN, HTTP response status codes: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status
- GitHub Docs, section links in Markdown: https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#section-links
