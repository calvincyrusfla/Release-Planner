import { useEffect, useRef, useState } from 'react';
import { exportAll, importAll, getAll } from '../lib/db.js';
import { contactsToCsv } from '../lib/csv.js';
import { formatBytes } from '../lib/images.js';
import { todayISO } from '../lib/dates.js';

function download(name, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DataPage() {
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState(null);
  const [persisted, setPersisted] = useState(null);
  const file = useRef(null);
  const [replace, setReplace] = useState(false);

  useEffect(() => {
    navigator.storage?.estimate?.().then(setUsage);
    navigator.storage?.persisted?.().then(setPersisted);
  }, [msg]);

  const backup = async () => {
    setBusy(true);
    try {
      const data = await exportAll();
      download(`american-grime-crm-${todayISO()}.json`, JSON.stringify(data), 'application/json');
      setMsg({ ok: true, text: `Backup saved: ${data.contacts.length} contacts, ${data.tours.length} tours, ${data.media.length} files.` });
    } finally {
      setBusy(false);
    }
  };

  const csv = async () => {
    const contacts = await getAll('contacts');
    download(`american-grime-contacts-${todayISO()}.csv`, contactsToCsv(contacts), 'text/csv');
  };

  const restore = async (f) => {
    if (!f) return;
    if (replace && !window.confirm('Replace ALL contacts, tours and media in this browser with the backup?')) return;
    setBusy(true);
    try {
      const data = JSON.parse(await f.text());
      const n = await importAll(data, { replace });
      setMsg({ ok: true, text: `Imported ${n.contacts} contacts, ${n.tours} tours and ${n.media} files.` });
    } catch (e) {
      setMsg({ ok: false, text: `Import failed: ${e.message}` });
    } finally {
      setBusy(false);
      file.current.value = '';
    }
  };

  const persist = async () => {
    const ok = await navigator.storage?.persist?.();
    setPersisted(!!ok);
  };

  return (
    <div className="stack-lg narrow-page">
      <h1>Backup &amp; sharing</h1>
      <p>
        Your contacts, tours, photos and videos are saved in <strong>this browser on this device</strong>. Nothing is
        sent to a server. To move data to another computer or share it with the team, download a backup and import
        it there.
      </p>
      {msg && <p className={`alert ${msg.ok ? 'ok' : 'danger'}`} role="status">{msg.text}</p>}

      <section className="panel stack">
        <h2>Download</h2>
        <div className="row wrap">
          <button type="button" className="btn btn-primary" onClick={backup} disabled={busy}>Download full backup (.json)</button>
          <button type="button" className="btn" onClick={csv}>Export contacts to spreadsheet (.csv)</button>
        </div>
        <p className="small muted">The full backup includes photos and videos. The CSV has contact details and open deadlines only.</p>
      </section>

      <section className="panel stack">
        <h2>Import a backup</h2>
        <label className="inline">
          <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
          Replace everything here (otherwise merge: matching contacts are updated, others are kept)
        </label>
        <div>
          <button type="button" className="btn" onClick={() => file.current.click()} disabled={busy}>Choose backup file…</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => restore(e.target.files[0])} />
        </div>
      </section>

      <section className="panel stack">
        <h2>Storage</h2>
        {usage && (
          <p className="small">Using {formatBytes(usage.usage)} of about {formatBytes(usage.quota)} available to this site.</p>
        )}
        {persisted ? (
          <p className="small ok">This browser will keep your data even when disk space runs low.</p>
        ) : (
          <div className="row wrap">
            <button type="button" className="btn" onClick={persist}>Ask the browser to keep data permanently</button>
            <span className="small muted">Browsers can clear site data when space runs low. Back up regularly either way.</span>
          </div>
        )}
      </section>
    </div>
  );
}
