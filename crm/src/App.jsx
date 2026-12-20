import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRoute } from './lib/hooks.js';
import { useTeam } from './lib/team.js';
import Dashboard from './components/Dashboard.jsx';
import ContactList from './components/ContactList.jsx';
import ContactView from './components/ContactView.jsx';
import ContactForm from './components/ContactForm.jsx';
import TourList from './components/TourList.jsx';
import TourDetail from './components/TourDetail.jsx';
import DataPage from './components/DataPage.jsx';
import ImportPage from './components/ImportPage.jsx';
import { Toaster, DialogHost } from './ui/Feedback.jsx';
import { Brand } from './components/common.jsx';
import MergePage from './components/MergePage.jsx';
import QuickCapture from './components/QuickCapture.jsx';
import TabBar from './components/TabBar.jsx';
import SyncStatus from './components/SyncStatus.jsx';
import CommandPalette, { openPalette } from './components/CommandPalette.jsx';
import { Loading } from './components/common.jsx';

// The map library is large, so it only loads when the Map tab is opened.
const MapPage = lazy(() => import('./components/MapPage.jsx'));

const NAV = [
  { href: '#/', label: 'Today', match: (p) => p.length === 0 },
  { href: '#/contacts', label: 'Contacts', match: (p) => p[0] === 'contacts' },
  { href: '#/map', label: 'Map', match: (p) => p[0] === 'map' },
  { href: '#/tours', label: 'Tours', match: (p) => p[0] === 'tours' },
  { href: '#/data', label: 'Team & backup', match: (p) => p[0] === 'data' },
];

function Page({ parts, query }) {
  const [a, b, c] = parts;
  if (!a) return <Dashboard />;
  if (a === 'quick') return <QuickCapture key={query.get('t') || 'q'} />;
  if (a === 'contacts') {
    if (!b) return <ContactList />;
    if (b === 'import') return <ImportPage />;
    if (b === 'duplicates') return <MergePage mode="dupes" />;
    if (b === 'merge') return <MergePage mode="merge" key={query.toString()} />;
    if (b === 'new') return <ContactForm scan={query.get('scan') === '1'} key={`new-${query.get('scan')}`} />;
    if (c === 'edit') return <ContactForm id={b} key={`edit-${b}`} />;
    return <ContactView id={b} key={b} />;
  }
  if (a === 'tours') return b ? <TourDetail id={b} key={b} /> : <TourList />;
  if (a === 'data') return <DataPage />;
  if (a === 'map') return <Suspense fallback={<Loading rows={2} />}><MapPage /></Suspense>;
  return (
    <div className="empty">
      <h1>Page not found</h1>
      <a href="#/">Back to the dashboard</a>
    </div>
  );
}

export default function App() {
  const { parts, query } = useRoute();
  const team = useTeam();
  const [error, setError] = useState(null);
  const topbar = useRef(null);

  // Full-height pages (the map) size themselves below the top bar.
  useLayoutEffect(() => {
    const el = topbar.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--topbar-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Any failed save (offline, upload too big, permissions) shows up here instead of failing silently.
  useEffect(() => {
    const onError = (e) => setError(String(e.reason?.message || e.reason || 'Something went wrong'));
    window.addEventListener('unhandledrejection', onError);
    return () => window.removeEventListener('unhandledrejection', onError);
  }, []);

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      <header className="topbar" ref={topbar}>
        <Brand />
        <nav aria-label="Main">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} aria-current={n.match(parts) ? 'page' : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
        <button type="button" className="search-btn" onClick={openPalette} aria-keyshortcuts="Control+K Meta+K" title="Search (Ctrl+K or ⌘K)">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <span className="search-btn-text">Search</span>
          <kbd aria-hidden="true">{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
        <a className="topbar-more" href="#/data" aria-label="Team & backup" title="Team & backup" aria-current={parts[0] === 'data' ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M5 12h.01M12 12h.01M19 12h.01" /></svg>
        </a>
        {team && (
          <div className="whoami small">
            <SyncStatus />
            <span className="muted" title="Signed in to the team database">{team.email}</span>
            <button type="button" className="link-btn" onClick={team.signOut}>Sign out</button>
          </div>
        )}
      </header>
      {error && (
        <div className="error-bar" role="alert">
          <span>Couldn't save: {error}</span>
          <button type="button" className="link-btn" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
      <main id="main" tabIndex={-1} className={parts[0] === 'map' ? 'is-full' : undefined}>
        <Page parts={parts} query={query} />
      </main>
      <TabBar parts={parts} />
      <CommandPalette />
      <Toaster />
      <DialogHost />
    </>
  );
}
