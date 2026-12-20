import { useEffect, useRef, useState } from 'react';
import { exportAll, importAll, getAll, teamMode, teamSource, copyLocalToTeam, localDataSummary } from '../lib/db.js';
import { useTeam } from '../lib/team.js';
import { confirmDialog, toast } from '../ui/feedback.js';
import { saveTeamConfig, clearTeamConfig, isValidSupabaseUrl } from '../lib/store/config.js';
import { contactsToCsv } from '../lib/csv.js';
import { contactsXlsx } from '../lib/xlsxExport.js';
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
      download(`grime-book-backup-${todayISO()}.json`, JSON.stringify(data), 'application/json');
      setMsg({ ok: true, text: `Backup saved: ${data.contacts.length} contacts, ${data.tours.length} tours, ${data.media.length} files.` });
    } finally {
      setBusy(false);
    }
  };

  const csv = async () => {
    const contacts = await getAll('contacts');
    download(`grime-book-contacts-${todayISO()}.csv`, contactsToCsv(contacts), 'text/csv');
  };

  const xlsx = async () => {
    const contacts = await getAll('contacts');
    download(`grime-book-contacts-${todayISO()}.xlsx`, await contactsXlsx(contacts));
  };

  const restore = async (f) => {
    if (!f) return;
    if (replace && !(await confirmDialog({ title: 'Replace everything in this browser?', body: 'All contacts, tours, photos and videos here are replaced by the backup. Download a backup of the current data first if you might need it.', confirmLabel: 'Replace everything', danger: true }))) return;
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
      <h1>Team &amp; backup</h1>
      {msg && <p className={`alert ${msg.ok ? 'ok' : 'danger'}`} role="status">{msg.text}</p>}
      {teamMode ? <TeamSection /> : <ConnectSection />}
      <DisplaySection />

      <section className="panel stack">
        <h2>Download</h2>
        <div className="row wrap">
          <button type="button" className="btn btn-primary" onClick={backup} disabled={busy}>Download full backup (.json)</button>
          <button type="button" className="btn" onClick={xlsx}>Export contacts to Excel (.xlsx)</button>
          <button type="button" className="btn" onClick={csv}>Export to CSV</button>
        </div>
        <p className="small muted">
          The full backup includes photos and videos{teamMode ? ' from the team database' : ''}. The Excel and CSV
          exports have contact details, tags and open deadlines only, and can be imported again from Contacts → Import
          spreadsheet.
        </p>
      </section>

      <section className="panel stack">
        <h2>Import a backup</h2>
        {teamMode ? (
          <p className="small muted">Contacts in the file are added to the team database; ones that already exist are updated.</p>
        ) : (
          <label className="inline">
            <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
            Replace everything here (otherwise merge: matching contacts are updated, others are kept)
          </label>
        )}
        <div>
          <button type="button" className="btn" onClick={() => file.current.click()} disabled={busy}>Choose backup file…</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => restore(e.target.files[0])} />
        </div>
      </section>

      {!teamMode && <section className="panel stack">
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
      </section>}
    </div>
  );
}

function ConnectSection() {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [err, setErr] = useState('');
  return (
    <>
      <section className="panel stack">
        <h2><span className="mode-badge local">This device only</span></h2>
        <p>
          Your contacts, tours, photos and videos are saved in <strong>this browser on this device</strong>. To share
          one live contact book with the whole team, connect a team database below.
        </p>
      </section>
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isValidSupabaseUrl(url)) return setErr('That doesn\u2019t look like a Supabase project URL (https://….supabase.co).');
          if (key.trim().length < 20) return setErr('Paste the project\u2019s publishable (anon) key.');
          saveTeamConfig(url, key);
          window.location.reload();
        }}
      >
        <h2>Connect the team database</h2>
        <p className="small muted">
          One person sets up a free Supabase project once (see <code>crm/TEAM-SETUP.md</code>). Then paste its
          Project URL and publishable key here, or have them built into the site so nobody has to paste anything.
          After connecting you can copy what's saved in this browser into the team database.
        </p>
        {err && <p className="alert danger" role="alert">{err}</p>}
        <label className="field">
          <span>Project URL</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://abcdefgh.supabase.co" />
        </label>
        <label className="field">
          <span>Publishable (anon) key</span>
          <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="sb_publishable_… or eyJ…" />
        </label>
        <div><button type="submit" className="btn btn-primary">Connect</button></div>
      </form>
    </>
  );
}

function TeamSection() {
  const team = useTeam();
  const [local, setLocal] = useState(null);
  const [copy, setCopy] = useState(null);

  useEffect(() => {
    localDataSummary().then(setLocal).catch(() => setLocal(null));
  }, []);

  const runCopy = async () => {
    if (!(await confirmDialog({ title: 'Copy into the team database?', body: `${local.contacts} contacts and ${local.tours} tours from this browser will be added for the whole team. Contacts already there with the same ID are overwritten.`, confirmLabel: 'Copy' }))) return;
    setCopy({ done: 0, total: 1 });
    try {
      const n = await copyLocalToTeam((done, total) => setCopy({ done, total }));
      setCopy({ finished: `Copied ${n.contacts} contacts, ${n.tours} tours and ${n.media} files.` });
    } catch (e) {
      setCopy({ error: e.message });
    }
  };

  return (
    <>
      <section className="panel stack">
        <h2><span className="mode-badge">Team database</span></h2>
        <p>
          Everyone signed in sees the same contacts, tours, notes and files, and changes show up for the others right
          away. You're signed in as <strong>{team.email}</strong> ({team.role}).
        </p>
        {teamSource === 'browser' && (
          <div>
            <button
              type="button"
              className="link-btn"
              onClick={async () => {
                if (!(await confirmDialog({ title: 'Disconnect this browser?', body: 'You go back to contacts saved on this device only. Nothing in the team database is deleted.', confirmLabel: 'Disconnect' }))) return;
                clearTeamConfig();
                team.signOut().finally(() => window.location.reload());
              }}
            >
              Disconnect this browser
            </button>
          </div>
        )}
      </section>

      {local && local.contacts + local.tours > 0 && (
        <section className="panel stack">
          <h2>Contacts saved in this browser</h2>
          <p className="small">
            This browser still holds {local.contacts} contacts and {local.tours} tours from before the team database
            was connected.
          </p>
          {copy?.finished ? (
            <p className="alert ok">{copy.finished}</p>
          ) : copy?.error ? (
            <p className="alert danger">Copy failed: {copy.error}</p>
          ) : copy ? (
            <div role="status" className="stack">
              <span className="small">Copying {copy.done} of {copy.total}…</span>
              <progress max={copy.total} value={copy.done} />
            </div>
          ) : (
            <div><button type="button" className="btn btn-primary" onClick={runCopy}>Copy them into the team database</button></div>
          )}
        </section>
      )}

      <Members />
    </>
  );
}

function Members() {
  const team = useTeam();
  const sb = team.client;
  const [members, setMembers] = useState(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [err, setErr] = useState('');
  const isAdmin = team.role === 'admin';

  const load = () =>
    sb.from('team_members').select('*').order('email').then(({ data, error }) => {
      if (error) setErr(error.message);
      else setMembers(data);
    });
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (promise) => {
    setErr('');
    const { error } = await promise;
    if (error) setErr(error.message);
    load();
  };

  return (
    <section className="panel stack">
      <h2>Team members</h2>
      <p className="small muted">
        Only these emails can see the contact book. New people create an account on the sign-in screen with the same
        email.
      </p>
      {err && <p className="alert danger" role="alert">{err}</p>}
      {!members ? (
        <p className="muted">Loading…</p>
      ) : (
        <ul className="member-list">
          {members.map((m) => (
            <li key={m.email}>
              <span className="grow">{m.email}{m.email === team.email && <span className="muted"> (you)</span>}</span>
              {isAdmin && m.email !== team.email ? (
                <>
                  <select aria-label={`Role for ${m.email}`} value={m.role} onChange={(e) => run(sb.from('team_members').update({ role: e.target.value }).eq('email', m.email))}>
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="button"
                    className="link-btn danger"
                    onClick={async () => {
                      if (await confirmDialog({ title: `Remove ${m.email}?`, body: 'They lose access to the contact book straight away.', confirmLabel: 'Remove', danger: true })) {
                        await run(sb.from('team_members').delete().eq('email', m.email));
                        toast(`${m.email} removed from the team`);
                      }
                    }}
                  >
                    Remove
                  </button>
                </>
              ) : (
                <span className="small muted">{m.role === 'admin' ? 'Admin' : 'Member'}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {isAdmin ? (
        <form
          className="row wrap end"
          onSubmit={(e) => {
            e.preventDefault();
            const clean = email.trim().toLowerCase();
            if (!clean) return;
            run(sb.from('team_members').insert({ email: clean, role, added_by: team.email }));
            setEmail('');
          }}
        >
          <label className="field grow">
            <span>Add a teammate's email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@americangrime.com" />
          </label>
          <label className="field">
            <span>Role</span>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <button type="submit" className="btn btn-primary">Add to team</button>
        </form>
      ) : (
        <p className="small muted">Ask an admin to add or remove people.</p>
      )}
    </section>
  );
}

function DisplaySection() {
  const [high, setHigh] = useState(() => document.documentElement.dataset.contrast === 'high');
  const toggle = () => {
    const next = !high;
    setHigh(next);
    if (next) document.documentElement.dataset.contrast = 'high';
    else delete document.documentElement.dataset.contrast;
    localStorage.setItem('gb-contrast', next ? 'high' : '');
  };
  return (
    <section className="panel stack" aria-labelledby="display-h">
      <h2 id="display-h">Display</h2>
      <label className="inline switch">
        <input type="checkbox" role="switch" checked={high} onChange={toggle} />
        High contrast for dark rooms: brighter text, bolder outlines, bigger buttons
      </label>
    </section>
  );
}
