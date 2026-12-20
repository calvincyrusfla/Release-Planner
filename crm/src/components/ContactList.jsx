import { useMemo, useState } from 'react';
import { useCollection, useRoute } from '../lib/hooks.js';
import { CONTACT_TYPES, displayName, primaryCity } from '../lib/contacts.js';
import { searchContacts, allTags, tagKey } from '../lib/search.js';
import { Avatar, Chip, Loading, Tags, TypeBadges } from './common.jsx';

export default function ContactList() {
  const contacts = useCollection('contacts');
  const { query } = useRoute();
  const [q, setQ] = useState(() => query.get('q') || '');
  const [tag, setTag] = useState(null);
  const [types, setTypes] = useState(() => (query.get('type') ? [query.get('type')] : []));
  const [sort, setSort] = useState(() => (query.get('q') ? 'relevance' : 'name'));

  const list = useMemo(() => {
    if (!contacts) return [];
    const out = searchContacts(contacts, q).filter(
      (c) =>
        (!types.length || (c.types || []).some((t) => types.includes(t))) &&
        (!tag || (c.tags || []).some((t) => tagKey(t) === tagKey(tag))),
    );
    if (q.trim() && sort === 'relevance') return out;
    const cmp0 = () => 0;
    const cmp = {
      name: (a, b) => displayName(a).localeCompare(displayName(b)),
      recent: (a, b) => (a.updatedAt < b.updatedAt ? 1 : -1),
      city: (a, b) => primaryCity(a).localeCompare(primaryCity(b)) || displayName(a).localeCompare(displayName(b)),
    }[sort] || cmp0;
    return out.sort(cmp);
  }, [contacts, q, types, sort, tag]);
  const tagList = useMemo(() => (contacts ? allTags(contacts) : []), [contacts]);

  if (!contacts) return <Loading />;
  const toggle = (k) => setTypes((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]));

  return (
    <div className="stack-lg">
      <div className="page-head">
        <h1>Contacts <span className="count">{contacts.length}</span></h1>
        <div className="row wrap">
          <a className="btn" href="#/contacts/import">Import spreadsheet</a>
          <a className="btn" href="#/contacts/new?scan=1">Scan a card</a>
          <a className="btn btn-primary" href="#/contacts/new">Add contact</a>
        </div>
      </div>

      <div className="filters">
        <label className="search">
          <span className="sr-only">Search contacts</span>
          <input
            type="search"
            placeholder="Search name, tag, genre, city, state, notes…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              window.history.replaceState(null, '', `#/contacts${e.target.value ? `?q=${encodeURIComponent(e.target.value)}` : ''}`);
            }}
          />
        </label>
        <label className="inline">
          Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="relevance">Best match</option>
            <option value="name">Name</option>
            <option value="city">City</option>
            <option value="recent">Recently updated</option>
          </select>
        </label>
      </div>
      <div className="chips" role="group" aria-label="Filter by type">
        {CONTACT_TYPES.map((t) => (
          <Chip key={t.key} active={types.includes(t.key)} onClick={() => toggle(t.key)}>
            {t.label}
          </Chip>
        ))}
        {types.length > 0 && (
          <button type="button" className="link-btn" onClick={() => setTypes([])}>Clear</button>
        )}
      </div>
      {tagList.length > 0 && (
        <div className="chips" role="group" aria-label="Filter by tag">
          <span className="small muted">Tags</span>
          {tagList.slice(0, 30).map(({ tag: t, count }) => (
            <Chip key={tagKey(t)} active={!!tag && tagKey(tag) === tagKey(t)} onClick={() => setTag(tag && tagKey(tag) === tagKey(t) ? null : t)}>
              #{t} <span className="chip-count">{count}</span>
            </Chip>
          ))}
        </div>
      )}
      {q.trim() && (
        <p className="small muted" aria-live="polite">{list.length} {list.length === 1 ? 'match' : 'matches'} for “{q.trim()}”</p>
      )}

      {list.length === 0 ? (
        <div className="empty">
          {contacts.length === 0 ? (
            <>
              <h2>No contacts yet</h2>
              <p className="muted">Add artists, promoters, venues and home stays by hand, snap a business card, or import a spreadsheet.</p>
              <div className="row center wrap">
                <a className="btn" href="#/contacts/import">Import spreadsheet</a>
                <a className="btn" href="#/contacts/new?scan=1">Scan a card</a>
                <a className="btn btn-primary" href="#/contacts/new">Add contact</a>
              </div>
            </>
          ) : (
            <p className="muted">No contacts match.</p>
          )}
        </div>
      ) : (
        <ul className="contact-grid">
          {list.map((c) => {
            const open = (c.notes || []).filter((n) => n.deadline && !n.done).length;
            return (
              <li key={c.id}>
                <a className="contact-card" href={`#/contacts/${c.id}`}>
                  <Avatar contact={c} />
                  <div className="contact-card-body">
                    <strong>{displayName(c)}</strong>
                    {c.name && c.company && <span className="small muted">{c.company}</span>}
                    {primaryCity(c) && <span className="small muted">{primaryCity(c)}</span>}
                    <TypeBadges types={c.types} />
                    <Tags tags={c.tags} link={false} />
                  </div>
                  {open > 0 && <span className="pill" title="Open deadlines">{open} due</span>}
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
