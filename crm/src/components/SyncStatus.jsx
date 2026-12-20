import { useEffect, useState } from 'react';
import { getBackend } from '../lib/db.js';

// "Offline · 3 changes waiting" pill, team mode only.
export default function SyncStatus() {
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    let off = () => {};
    import('../lib/store/offline.js').then((m) => { off = m.onSyncState(setPending); });
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { off(); window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  if (online && !pending) return null;
  const label = !online
    ? pending ? `Offline · ${pending} change${pending > 1 ? 's' : ''} waiting` : 'Offline · showing saved copy'
    : `Syncing ${pending} change${pending > 1 ? 's' : ''}…`;
  return (
    <button type="button" className={`sync-pill ${online ? '' : 'is-offline'}`} onClick={() => getBackend().sync?.()} title="Changes are saved on this phone and sent when you're back online">
      {label}
    </button>
  );
}
