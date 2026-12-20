// Three-way merge used when an offline edit is replayed: keep what I changed,
// take everything else from the latest version a teammate saved.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isIdList = (v) => Array.isArray(v) && v.length > 0 && v.every((x) => x && typeof x === 'object' && 'id' in x);

export function mergeList(base = [], mine = [], theirs = []) {
  const b = new Map(base.map((x) => [x.id, x]));
  const m = new Map(mine.map((x) => [x.id, x]));
  const out = [];
  for (const t of theirs) {
    if (b.has(t.id) && !m.has(t.id)) continue; // I deleted it
    const mineItem = m.get(t.id);
    if (mineItem && b.has(t.id) && !same(mineItem, b.get(t.id))) out.push(merge3(b.get(t.id), mineItem, t));
    else out.push(t);
  }
  const have = new Set(out.map((x) => x.id));
  for (const x of mine) if (!b.has(x.id) && !have.has(x.id)) out.push(x); // I added it
  return out;
}

export function merge3(base = {}, mine = {}, theirs = {}) {
  if (!theirs) return mine;
  const out = { ...theirs };
  for (const k of new Set([...Object.keys(base), ...Object.keys(mine)])) {
    if (k === 'updatedAt') continue;
    if (same(mine[k], base[k])) continue; // unchanged by me
    if (isIdList(mine[k]) || isIdList(base[k]) || isIdList(theirs[k])) out[k] = mergeList(base[k], mine[k], theirs[k]);
    else if (mine[k] && typeof mine[k] === 'object' && !Array.isArray(mine[k]) && base[k] && theirs[k] && typeof theirs[k] === 'object')
      out[k] = merge3(base[k], mine[k], theirs[k]);
    else if (k in mine) out[k] = mine[k];
    else delete out[k];
  }
  return out;
}
