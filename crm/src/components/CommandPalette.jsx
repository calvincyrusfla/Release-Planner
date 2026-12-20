import { useEffect, useMemo, useState } from 'react';
import Modal from '../ui/Modal.jsx';
import { getAll } from '../lib/db.js';
import { navigate } from '../lib/hooks.js';
import { searchContacts, matchReasons, norm } from '../lib/search.js';
import { displayName, primaryCity } from '../lib/contacts.js';
import { Avatar } from './common.jsx';

const ACTIONS = [
  { label: 'Add a contact', to: '/quick', words: 'new add contact quick' },
  { label: 'Scan a business card', to: '/contacts/new?scan=1', words: 'scan card camera photo' },
  { label: 'Import a spreadsheet', to: '/contacts/import', words: 'import excel csv spreadsheet' },
  { label: 'Plan a tour', to: '/tours', words: 'tour builder plan new' },
  { label: 'Team & backup', to: '/data', words: 'team backup export settings' },
];

let openFn = null;
export const openPalette = () => openFn?.();

// Search anything from anywhere: Ctrl/Cmd + K, or the search button in the header.
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    openFn = () => setOpen(true);
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); openFn = null; };
  }, []);
  return open ? <Palette onClose={() => setOpen(false)} /> : null;
}

function Palette({ onClose }) {
  const [q, setQ] = useState('');
  const [data, setData] = useState({ contacts: [], tours: [] });
  const [active, setActive] = useState(0);
  useEffect(() => {
    Promise.all([getAll('contacts'), getAll('tours')]).then(([contacts, tours]) => setData({ contacts, tours }));
  }, []);

  const items = useMemo(() => {
    const nq = norm(q);
    const contacts = (nq ? searchContacts(data.contacts, q) : []).slice(0, 7).map((c) => ({
      key: c.id, kind: 'contact', contact: c, to: `/contacts/${c.id}`,
      label: displayName(c), sub: matchReasons(c, q)[0] || [c.name && c.company, primaryCity(c)].filter(Boolean).join(' · '),
    }));
    const tours = data.tours
      .filter((t) => nq && norm(`${t.name} ${t.artist} ${(t.stops || []).map((s) => s.city).join(' ')}`).includes(nq))
      .slice(0, 3)
      .map((t) => ({ key: t.id, kind: 'tour', to: `/tours/${t.id}`, label: t.name, sub: `Tour · ${(t.stops || []).length} stops` }));
    const actions = ACTIONS.filter((a) => !nq || nq.split(' ').every((w) => a.words.includes(w) || norm(a.label).includes(w)))
      .map((a) => ({ key: a.to, kind: 'action', ...a }));
    const all = [...contacts, ...tours, ...actions];
    if (nq) all.push({ key: 'all', kind: 'action', label: `See all contacts matching “${q.trim()}”`, to: `/contacts?q=${encodeURIComponent(q.trim())}` });
    return all;
  }, [q, data]);

  useEffect(() => setActive(0), [q]);
  const go = (item) => { onClose(); navigate(item.to); };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter' && items[active]) { e.preventDefault(); go(items[active]); }
  };

  return (
    <Modal label="Search" onClose={onClose} className="palette" initialFocus="input">
      <input
        type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKeyDown}
        placeholder="Search people, tags, cities, tours…" aria-label="Search"
        role="combobox" aria-expanded="true" aria-controls="palette-list"
        aria-activedescendant={items[active] ? `pal-${active}` : undefined} autoComplete="off"
      />
      <ul id="palette-list" role="listbox" className="palette-list" aria-label="Results">
        {items.map((it, i) => (
          <li
            key={it.key} id={`pal-${i}`} role="option" aria-selected={i === active}
            className="palette-item" onMouseEnter={() => setActive(i)} onClick={() => go(it)}
          >
            {it.contact ? <Avatar contact={it.contact} size={32} /> : <span className={`palette-icon palette-${it.kind}`} aria-hidden="true">{it.kind === 'tour' ? '◎' : '→'}</span>}
            <span className="grow">
              <strong>{it.label}</strong>
              {it.sub && <span className="small muted">{it.sub}</span>}
            </span>
          </li>
        ))}
        {q.trim() && items.length <= 1 && <li className="small muted pad">Nothing matches “{q.trim()}”.</li>}
      </ul>
      <p className="small muted palette-hint">↑ ↓ to move · Enter to open · Esc to close</p>
    </Modal>
  );
}
