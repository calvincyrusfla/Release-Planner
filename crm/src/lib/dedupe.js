// Possible duplicate contacts, and merging two into one.
import { identityKeys, mergeImported } from './importer.js';

/** Pairs that share an email, a phone number or a name+company: [{ a, b, reason }]. */
export function findDuplicatePairs(contacts) {
  const byKey = new Map();
  for (const c of contacts) for (const k of identityKeys(c)) {
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push(c);
  }
  const seen = new Set();
  const out = [];
  const why = { e: 'same email', p: 'same phone number', n: 'same name' };
  for (const [k, list] of byKey) {
    for (let i = 1; i < list.length; i++) {
      const pair = [list[0].id, list[i].id].sort().join('|');
      if (seen.has(pair)) continue;
      seen.add(pair);
      out.push({ a: list[0], b: list[i], reason: why[k[0]] });
    }
  }
  return out;
}

/** Keep `primary`, fill its gaps from `other`, and bring over all notes and media. */
export function mergeContacts(primary, other) {
  const draft = { ...other, types: other.types || [], tags: other.tags || [], phones: other.phones || [], emails: other.emails || [],
    socials: other.socials || [], links: other.links || [], addresses: other.addresses || [], notes: [] };
  const out = mergeImported(primary, draft);
  const ids = new Set((primary.notes || []).map((n) => n.id));
  out.notes = [...(primary.notes || []), ...(other.notes || []).filter((n) => !ids.has(n.id))];
  const mids = new Set((primary.media || []).map((m) => m.id));
  out.media = [...(primary.media || []), ...(other.media || []).filter((m) => !mids.has(m.id))];
  if (!out.avatarId && other.avatarId) out.avatarId = other.avatarId;
  out.updatedAt = new Date().toISOString();
  return out;
}
