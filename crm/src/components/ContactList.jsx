import { useMemo, useState } from 'react';
import { useCollection, useRoute } from '../lib/hooks.js';
import { CONTACT_TYPES, displayName, matchesSearch, primaryCity } from '../lib/contacts.js';
import { Avatar, Chip, Loading, TypeBadges } from './common.jsx';

export default function ContactList() {
  const contacts = useCollection('contacts');
  const { query } = useRoute();
  const [q, setQ] = useState('');
  const [types, setTypes] = useState(() => (query.get('type') ? [query.get('type')] : []));
  const [sort, setSort] = useState('name');

  const list = useMemo(() => {
    if (!contacts) return [];
    const out = contacts.filter(
      (c) => matchesSearch(c, q) && (!types.length || (c.types || []).some((t) => types.includes(t))),
    );
    const cmp = {
      name: (a, b) => displayName(a).localeCompare(displayName(b)),
      recent: (a, b) => (a.updatedAt < b.updatedAt ? 1 : -1),
      city: (a, b) => primaryCity(a).localeCompare(primaryCity(b)) || displayName(a).localeCompare(displayName(b)),
    }[sort];
    return out.sort(cmp);
  }, [contacts, q, types, sort]);

  if (!contacts) return <Loading />;
  const toggle = (k) => setTypes((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]));

  return (
    <div className="stack-lg">
      <div className="page-head">
        <h1>Contacts <span className="count">{contacts.length}</span></h1>
        <div className="row">
          <a className="btn" href="#/contacts/new?scan=1">Scan a card</a>
          <a className="btn btn-primary" href="#/contacts/new">Add contact</a>
        </div>
      </div>

      <div className="filters">
        <label className="search">
          <span className="sr-only">Search contacts</span>
          <input
            type="search"
            placeholder="Search name, company, city, notes…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <label className="inline">
          Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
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

      {list.length === 0 ? (
        <div className="empty">
          {contacts.length === 0 ? (
            <>
              <h2>No contacts yet</h2>
              <p className="muted">Add artists, promoters, venues and home stays by hand, or snap a business card.</p>
              <div className="row center">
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
