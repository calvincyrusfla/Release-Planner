import { lazy, Suspense, useState } from 'react';
import { handOffPhoto } from '../lib/handoff.js';

const LiveScanner = lazy(() => import('./LiveScanner.jsx'));
import { navigate } from '../lib/hooks.js';

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const HOME = 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z';
const PEOPLE = 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8';
const ROUTE = 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 15V9a4 4 0 0 1 4-4h4M18 9v6a4 4 0 0 1-4 4h-4';
const MAP = 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v5M18 13.5a2.5 2.5 0 1 0-5 0c0 2 2.5 4.5 2.5 4.5s2.5-2.5 2.5-4.5z';
const CAMERA = 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z';

// Phone-only bottom navigation. The centre button opens the camera straight away.
export default function TabBar({ parts }) {
  const [scanning, setScanning] = useState(false);
  const gotPhoto = (file) => {
    setScanning(false);
    handOffPhoto(file);
    navigate(`/quick?t=${Date.now()}`);
  };
  const tabs = [
    { href: '#/', label: 'Today', icon: HOME, on: parts.length === 0 },
    { href: '#/contacts', label: 'Contacts', icon: PEOPLE, on: parts[0] === 'contacts' },
    null,
    { href: '#/map', label: 'Map', icon: MAP, on: parts[0] === 'map' },
    { href: '#/tours', label: 'Tours', icon: ROUTE, on: parts[0] === 'tours' },
  ];
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((t) =>
        t ? (
          <a key={t.href} href={t.href} aria-current={t.on ? 'page' : undefined}>
            <Icon d={t.icon} />
            <span>{t.label}</span>
          </a>
        ) : (
          <button key="scan" type="button" className="tab-scan" onClick={() => setScanning(true)}>
            <span className="tab-scan-btn"><Icon d={CAMERA} /></span>
            <span>Scan</span>
          </button>
        ),
      )}
      {scanning && (
        <Suspense fallback={null}>
          <LiveScanner onCapture={gotPhoto} onClose={() => setScanning(false)} />
        </Suspense>
      )}
    </nav>
  );
}
