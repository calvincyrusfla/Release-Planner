// Counting and fitting text to platform limits (.claude/skills/platform-character-limits). Pure.

/** Count `text` in a unit: 'chars' (code points), 'words' or 'tags' (#hashtags). */
export function countUnits(text, unit = 'chars') {
  const t = text === undefined || text === null ? '' : String(text);
  if (unit === 'words') return t.trim().split(/\s+/).filter(Boolean).length;
  if (unit === 'tags') return (t.match(/(^|[^\p{L}\p{N}_&])#[\p{L}\p{N}_]+/gu) || []).length;
  return [...t].length;
}

/** Cut text to `limit` units at a word boundary and add '…' (the ellipsis counts as a char). */
export function truncateAtWord(text, limit, unit = 'chars') {
  const t = String(text ?? '');
  if (countUnits(t, unit) <= limit) return t;
  if (limit <= 0) return '';
  if (unit === 'words') {
    const tokens = t.trim().split(/(\s+)/);
    let out = '';
    let n = 0;
    for (const tok of tokens) {
      if (/^\s+$/.test(tok)) {
        out += tok;
        continue;
      }
      if (n + 1 > limit) break;
      out += tok;
      n += 1;
    }
    return `${out.trimEnd()}…`;
  }
  if (unit === 'tags') {
    // Drop hashtags beyond the limit, keep everything else.
    let n = 0;
    return t
      .replace(/(^|[^\p{L}\p{N}_&])(#[\p{L}\p{N}_]+)/gu, (m, pre) => {
        n += 1;
        return n <= limit ? m : pre;
      })
      .replace(/[ \t]+/g, ' ')
      .trim();
  }
  const room = limit - 1;
  const chars = [...t];
  const cut = chars.slice(0, room).join('');
  const nextIsSpace = chars[room] === undefined || /\s/.test(chars[room]);
  const sp = cut.search(/\s\S*$/);
  const base = nextIsSpace ? cut : sp > 0 ? cut.slice(0, sp) : cut;
  return `${base.replace(/[\s,;:.\-–—]+$/u, '')}…`;
}

/**
 * fitText(renderAtLevel, levels, limit, unit) -> { text, level, truncated }
 * Tries renderAtLevel(0 .. levels-1) and returns the first that fits. If none fits, truncates
 * the last level at a word boundary with '…'. A null limit always fits level 0.
 */
export function fitText(renderAtLevel, levels, limit, unit = 'chars') {
  const n = Math.max(1, levels | 0);
  if (limit === null || limit === undefined) {
    return { text: String(renderAtLevel(0) ?? ''), level: 0, truncated: false };
  }
  let last = '';
  for (let level = 0; level < n; level += 1) {
    last = String(renderAtLevel(level) ?? '');
    if (countUnits(last, unit) <= limit) return { text: last, level, truncated: false };
  }
  return { text: truncateAtWord(last, limit, unit), level: n - 1, truncated: true };
}
