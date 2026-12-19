import { useMemo, useState } from 'react';
import { navigate } from '../lib/hooks.js';
import { searchContacts } from '../lib/search.js';
import { displayName, primaryCity } from '../lib/contacts.js';
import { Avatar, TypeBadges } from './common.jsx';

// Dashboard search: live results as you type, Enter opens the full list.
export default function SearchBox({ contacts }) {
  const [q, setQ] = useState('');
  const results = useMemo(() => (q.trim() ? searchContacts(contacts, q) : []), [contacts, q]);
  const shown = results.slice(0, 8);
  return (
    <section className="panel search-panel" aria-labelledby="search-h">
      <h2 id="search-h">Search contacts</h2>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) navigate(`/contacts?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <label className="sr-only" htmlFor="dash-search">Search contacts</label>
        <input
          id="dash-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name, tag, genre, city, state… e.g. hip-hop, vegas, nevada"
          autoComplete="off"
        />
      </form>
      {q.trim() && (
        <div aria-live="polite">
          {results.length === 0 ? (
            <p className="small muted pad-top">No contacts match “{q.trim()}”.</p>
          ) : (
            <>
              <ul className="search-results">
                {shown.map((c) => (
                  <li key={c.id}>
                    <a href={`#/contacts/${c.id}`} className="search-result">
                      <Avatar contact={c} size={32} />
                      <span className="grow">
                        <strong>{displayName(c)}</strong>
                        <span className="small muted">
                          {[c.name && c.company, primaryCity(c)].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <TypeBadges types={c.types} />
                    </a>
                  </li>
                ))}
              </ul>
              <a className="small" href={`#/contacts?q=${encodeURIComponent(q.trim())}`}>
                {results.length > shown.length ? `See all ${results.length} results` : 'Open in Contacts'} →
              </a>
            </>
          )}
        </div>
      )}
    </section>
  );
}
