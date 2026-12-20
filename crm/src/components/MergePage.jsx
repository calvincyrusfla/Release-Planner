import { useMemo, useState } from 'react';
import { useCollection, useRoute, navigate } from '../lib/hooks.js';
import { findDuplicatePairs, mergeContacts } from '../lib/dedupe.js';
import { put, remove } from '../lib/db.js';
import { displayName, primaryCity } from '../lib/contacts.js';
import { toast } from '../ui/feedback.js';
import { Avatar, Loading, TypeBadges } from './common.jsx';

const summary = (c) => [c.name && c.company, primaryCity(c), c.emails?.[0]?.value, c.phones?.[0]?.value].filter(Boolean).join(' · ');

export async function mergePair(keep, other) {
  const merged = mergeContacts(keep, other);
  await put('contacts', merged);
  await remove('contacts', other.id);
  toast(`Merged into ${displayName(keep)}`, {
    undo: async () => { await put('contacts', keep); await put('contacts', other); },
  });
  return merged;
}

// Review possible duplicates, or merge two chosen contacts.
export default function MergePage({ mode }) {
  const contacts = useCollection('contacts');
  const { query } = useRoute();
  const pairs = useMemo(() => {
    if (!contacts) return [];
    if (mode === 'merge') {
      const a = contacts.find((c) => c.id === query.get('a'));
      const b = contacts.find((c) => c.id === query.get('b'));
      return a && b ? [{ a, b, reason: 'chosen by you' }] : [];
    }
    return findDuplicatePairs(contacts);
  }, [contacts, mode, query]);
  if (!contacts) return <Loading />;

  return (
    <div className="stack-lg narrow-page">
      <a href="#/contacts" className="small">← Contacts</a>
      <div className="page-head">
        <div>
          <h1>{mode === 'merge' ? 'Merge two contacts' : 'Possible duplicates'}</h1>
          <p className="muted">Pick the contact to keep. Phones, emails, tags, notes, photos and videos from the other are added to it; nothing is lost.</p>
        </div>
      </div>
      {pairs.length === 0 ? (
        <div className="empty"><p>No duplicates found.</p><a href="#/contacts">Back to contacts</a></div>
      ) : (
        <ul className="dupe-list">
          {pairs.map((p) => <Pair key={`${p.a.id}|${p.b.id}`} pair={p} single={mode === 'merge'} />)}
        </ul>
      )}
    </div>
  );
}

function Pair({ pair, single }) {
  const [keep, setKeep] = useState(pair.a.id);
  const [a, b] = [pair.a, pair.b];
  const go = async () => {
    const [k, o] = keep === a.id ? [a, b] : [b, a];
    await mergePair(k, o);
    if (single) navigate(`/contacts/${k.id}`);
  };
  return (
    <li className="panel stack">
      <p className="small muted">Matched by {pair.reason}</p>
      <fieldset>
        <legend className="sr-only">Contact to keep</legend>
        {[a, b].map((c) => (
          <label key={c.id} className="dupe-option">
            <input type="radio" name={`keep-${a.id}-${b.id}`} checked={keep === c.id} onChange={() => setKeep(c.id)} />
            <Avatar contact={c} size={36} />
            <span className="grow">
              <strong>{displayName(c)}</strong> <span className="small muted">{keep === c.id ? '(keep)' : ''}</span>
              <span className="small muted block">{summary(c)}</span>
              <TypeBadges types={c.types} />
            </span>
          </label>
        ))}
      </fieldset>
      <div className="row end"><button type="button" className="btn btn-primary btn-sm" onClick={go}>Merge</button></div>
    </li>
  );
}
