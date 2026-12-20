import { useMemo, useState } from 'react';
import { useCollection, useRoute, navigate } from '../lib/hooks.js';
import { CONTACT_TYPES, displayName, primaryCity, uid } from '../lib/contacts.js';
import { searchContacts, allTags, tagKey, addTag, matchReasons } from '../lib/search.js';
import { findDuplicatePairs } from '../lib/dedupe.js';
import { put, remove, update, putMany } from '../lib/db.js';
import { contactsXlsx } from '../lib/xlsxExport.js';
import { download } from '../lib/download.js';
import { todayISO } from '../lib/dates.js';
import { toast, confirmDialog } from '../ui/feedback.js';
import { Avatar, Chip, Loading, Tags, TypeBadges } from './common.jsx';

const VIEW_KEY = 'ag-crm-view';

export default function ContactList() {
  const contacts = useCollection('contacts');
  const lists = useCollection('lists');
  const { query } = useRoute();
  const [q, setQ] = useState(() => query.get('q') || '');
  const [tag, setTag] = useState(() => query.get('tag') || null);
  const [types, setTypes] = useState(() => (query.get('type') ? query.get('type').split(',') : []));
  const [sort, setSort] = useState(() => (query.get('q') ? 'relevance' : 'name'));
  const [view, setViewState] = useState(() => localStorage.getItem(VIEW_KEY) || 'cards');
  const [selected, setSelected] = useState(() => new Set());
  const [naming, setNaming] = useState(false);
  const setView = (v) => { setViewState(v); localStorage.setItem(VIEW_KEY, v); };

  const list = useMemo(() => {
    if (!contacts) return [];
    const out = searchContacts(contacts, q).filter(
      (c) =>
        (!types.length || (c.types || []).some((t) => types.includes(t))) &&
        (!tag || (c.tags || []).some((t) => tagKey(t) === tagKey(tag))),
    );
    if (q.trim() && sort === 'relevance') return out;
    const cmp = {
      name: (a, b) => displayName(a).localeCompare(displayName(b)),
      recent: (a, b) => (a.updatedAt < b.updatedAt ? 1 : -1),
      city: (a, b) => primaryCity(a).localeCompare(primaryCity(b)) || displayName(a).localeCompare(displayName(b)),
    }[sort];
    return cmp ? [...out].sort(cmp) : out;
  }, [contacts, q, types, sort, tag]);
  const tagList = useMemo(() => (contacts ? allTags(contacts) : []), [contacts]);
  const dupes = useMemo(() => (contacts ? findDuplicatePairs(contacts) : []), [contacts]);

  if (!contacts) return <Loading />;
  const toggle = (k) => setTypes((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]));
  const filtered = !!(q.trim() || types.length || tag);
  const applyList = (l) => { setQ(l.q || ''); setTypes(l.types || []); setTag(l.tag || null); setSelected(new Set()); };
  const isActiveList = (l) => (l.q || '') === q && (l.tag || null) === tag && [...(l.types || [])].sort().join() === [...types].sort().join();
  const saveList = async (name) => {
    await put('lists', { id: uid('l_'), name, q, types, tag, createdAt: new Date().toISOString() });
    setNaming(false);
    toast(`Saved “${name}”`);
  };
  const deleteList = async (l) => {
    await remove('lists', l.id);
    toast(`Removed “${l.name}”`, { undo: () => put('lists', l) });
  };

  const chosen = list.filter((c) => selected.has(c.id));
  const toggleOne = (id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allChosen = list.length > 0 && chosen.length === list.length;

  return (
    <div className="stack-lg">
      <div className="page-head">
        <h1>Contacts <span className="count">{contacts.length}</span></h1>
        <div className="row wrap">
          <a className="btn" href="#/contacts/import">Import spreadsheet</a>
          <a className="btn" href="#/contacts/new?scan=1">Scan a card</a>
          <a className="btn btn-primary" href="#/quick">Add contact</a>
        </div>
      </div>

      {lists && lists.length > 0 && (
        <div className="chips saved-lists" role="group" aria-label="Saved searches">
          <span className="small muted">Saved</span>
          {lists.map((l) => (
            <span key={l.id} className="saved-chip">
              <Chip active={isActiveList(l)} onClick={() => applyList(l)}>{l.name}</Chip>
              <button type="button" className="saved-x" aria-label={`Remove saved search ${l.name}`} onClick={() => deleteList(l)}>×</button>
            </span>
          ))}
        </div>
      )}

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
        <div className="seg-toggle" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'cards'} onClick={() => setView('cards')}>Cards</button>
          <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>Table</button>
        </div>
        <a className="btn btn-sm" href={`#/map${mapQuery(types, tag)}`}>Map</a>
      </div>
      <div className="chips" role="group" aria-label="Filter by type">
        {CONTACT_TYPES.map((t) => (
          <Chip key={t.key} active={types.includes(t.key)} onClick={() => toggle(t.key)}>{t.label}</Chip>
        ))}
        {types.length > 0 && <button type="button" className="link-btn" onClick={() => setTypes([])}>Clear</button>}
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

      <div className="row between wrap">
        <p className="small muted" aria-live="polite">
          {filtered ? `${list.length} ${list.length === 1 ? 'match' : 'matches'}${q.trim() ? ` for “${q.trim()}”` : ''}` : ''}
        </p>
        <div className="row wrap">
          {dupes.length > 0 && (
            <a className="small warn" href="#/contacts/duplicates">{dupes.length} possible duplicate{dupes.length > 1 ? 's' : ''}</a>
          )}
          {filtered && !naming && <button type="button" className="btn btn-sm" onClick={() => setNaming(true)}>Save this search</button>}
          {naming && <NameList onSave={saveList} onCancel={() => setNaming(false)} q={q} tag={tag} types={types} />}
        </div>
      </div>

      {chosen.length > 0 && <BulkBar chosen={chosen} onDone={() => setSelected(new Set())} />}

      {list.length === 0 ? (
        <div className="empty">
          {contacts.length === 0 ? (
            <>
              <h2>No contacts yet</h2>
              <p className="muted">Add artists, promoters, venues and home stays by hand, snap a business card, or import a spreadsheet.</p>
              <div className="row center wrap">
                <a className="btn" href="#/contacts/import">Import spreadsheet</a>
                <a className="btn" href="#/contacts/new?scan=1">Scan a card</a>
                <a className="btn btn-primary" href="#/quick">Add contact</a>
              </div>
            </>
          ) : (
            <p className="muted">No contacts match.</p>
          )}
        </div>
      ) : view === 'table' ? (
        <div className="table-wrap">
          <table className="contacts-table">
            <thead>
              <tr>
                <th scope="col">
                  <input type="checkbox" aria-label="Select all" checked={allChosen}
                    onChange={() => setSelected(allChosen ? new Set() : new Set(list.map((c) => c.id)))} />
                </th>
                <th scope="col">Name</th>
                <th scope="col">Type</th>
                <th scope="col">City</th>
                <th scope="col">Phone</th>
                <th scope="col">Email</th>
                <th scope="col">Tags</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} aria-selected={selected.has(c.id)}>
                  <td><input type="checkbox" aria-label={`Select ${displayName(c)}`} checked={selected.has(c.id)} onChange={() => toggleOne(c.id)} /></td>
                  <th scope="row">
                    <a href={`#/contacts/${c.id}`}>{displayName(c)}</a>
                    {c.name && c.company && <div className="small muted">{c.company}</div>}
                    {q.trim() && matchReasons(c, q).map((r) => <div key={r} className="reasons">{r}</div>)}
                  </th>
                  <td><TypeBadges types={c.types} /></td>
                  <td>{primaryCity(c)}</td>
                  <td>{c.phones?.[0] && <a href={`tel:${c.phones[0].value.replace(/[^\d+]/g, '')}`}>{c.phones[0].value}</a>}</td>
                  <td>{c.emails?.[0] && <a href={`mailto:${c.emails[0].value}`}>{c.emails[0].value}</a>}</td>
                  <td><Tags tags={c.tags} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="contact-grid">
          {list.map((c) => {
            const open = (c.notes || []).filter((n) => n.deadline && !n.done).length;
            const reasons = q.trim() ? matchReasons(c, q) : [];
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
                    {reasons.map((r) => <span key={r} className="reasons">{r}</span>)}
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

function mapQuery(types, tag) {
  const q = new URLSearchParams();
  if (types.length) q.set('type', types.join(','));
  if (tag) q.set('tag', tag);
  const s = q.toString();
  return s ? `?${s}` : '';
}

function NameList({ onSave, onCancel, q, tag, types }) {
  const suggestion = [q.trim(), tag && `#${tag}`, ...types].filter(Boolean).join(' ');
  const [name, setName] = useState(suggestion);
  return (
    <form className="row" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSave(name.trim()); }}>
      <label className="sr-only" htmlFor="list-name">Name this search</label>
      <input id="list-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="e.g. Vegas promoters" />
      <button type="submit" className="btn btn-sm btn-primary">Save</button>
      <button type="button" className="btn btn-sm" onClick={onCancel}>Cancel</button>
    </form>
  );
}

function BulkBar({ chosen, onDone }) {
  const [newTag, setNewTag] = useState('');
  const n = chosen.length;
  const label = `${n} contact${n > 1 ? 's' : ''}`;
  const snapshot = () => chosen.map((c) => structuredClone(c));

  const addTagToAll = async () => {
    const t = newTag.trim().replace(/^#/, '');
    if (!t) return;
    const before = snapshot();
    for (const c of chosen) await update('contacts', c.id, (cur) => ({ tags: addTag(cur.tags || [], t) }));
    setNewTag('');
    toast(`Tagged ${label} #${t}`, { undo: () => putMany('contacts', before) });
  };
  const setType = async (type) => {
    if (!type) return;
    const before = snapshot();
    for (const c of chosen) await update('contacts', c.id, (cur) => ({ types: [...new Set([...(cur.types || []), type])] }));
    toast(`Added type to ${label}`, { undo: () => putMany('contacts', before) });
  };
  const exportChosen = async () => {
    download(`grime-book-${n}-contacts-${todayISO()}.xlsx`, await contactsXlsx(chosen));
  };
  const deleteChosen = async () => {
    const ok = await confirmDialog({ title: `Delete ${label}?`, body: 'You can undo this for a few seconds.', confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    const before = snapshot();
    for (const c of chosen) await remove('contacts', c.id);
    onDone();
    toast(`Deleted ${label}`, {
      undo: () => putMany('contacts', before),
      onExpire: async () => { for (const c of before) for (const m of c.media || []) await remove('media', m.id).catch(() => {}); },
    });
  };

  return (
    <div className="bulk-bar" role="region" aria-label="Selected contacts">
      <strong>{n} selected</strong>
      <form className="row tight" onSubmit={(e) => { e.preventDefault(); addTagToAll(); }}>
        <label className="sr-only" htmlFor="bulk-tag">Tag to add</label>
        <input id="bulk-tag" value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder="Add tag" />
        <button type="submit" className="btn btn-sm">Tag</button>
      </form>
      <label className="sr-only" htmlFor="bulk-type">Add type</label>
      <select id="bulk-type" value="" onChange={(e) => setType(e.target.value)}>
        <option value="">Add type…</option>
        {CONTACT_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
      </select>
      <button type="button" className="btn btn-sm" onClick={exportChosen}>Export</button>
      {n === 2 && (
        <button type="button" className="btn btn-sm" onClick={() => navigate(`/contacts/merge?a=${chosen[0].id}&b=${chosen[1].id}`)}>Merge</button>
      )}
      <button type="button" className="btn btn-sm btn-danger" onClick={deleteChosen}>Delete</button>
      <button type="button" className="link-btn" onClick={onDone}>Clear</button>
    </div>
  );
}

