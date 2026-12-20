import { useMemo, useRef, useState } from 'react';
import { useCollection, useGazetteer } from '../lib/hooks.js';
import { putMany, update, remove, put } from '../lib/db.js';
import { CONTACT_TYPES, TYPE_LABEL, displayName, primaryCity } from '../lib/contacts.js';
import { readSpreadsheet } from '../lib/importFile.js';
import { templateXlsx } from '../lib/xlsxExport.js';
import {
  FIELDS, guessMapping, findHeaderRow, bestSheet, planImport, summarize, mergeImported, cellText,
} from '../lib/importer.js';
import { todayISO, formatDate } from '../lib/dates.js';
import { Chip, Loading } from './common.jsx';
import { confirmDialog } from '../ui/feedback.js';

const CORE = ['name', 'firstName', 'lastName', 'company', 'email', 'phone'];

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ImportPage() {
  const contacts = useCollection('contacts');
  const { index, error: gazError } = useGazetteer();
  const fileInput = useRef(null);
  const [file, setFile] = useState(null); // { name, sheets }
  const [sheetIdx, setSheetIdx] = useState(0);
  const [headerRow, setHeaderRow] = useState(0);
  const [mapping, setMapping] = useState([]);
  const [defaultTypes, setDefaultTypes] = useState([]);
  const [extraTag, setExtraTag] = useState('');
  const [mode, setMode] = useState('merge');
  const [readError, setReadError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [onlyIssues, setOnlyIssues] = useState(false);
  const [run, setRun] = useState(null); // { done, total } | { result } | { error }

  const sheet = file?.sheets[sheetIdx];
  const headers = useMemo(
    () => (sheet ? (sheet.rows[headerRow] || []).map((h, i) => cellText(h) || `Column ${i + 1}`) : []),
    [sheet, headerRow],
  );
  const dataRows = useMemo(() => (sheet ? sheet.rows.slice(headerRow + 1) : []), [sheet, headerRow]);

  const chooseSheet = (f, i) => {
    const rows = f.sheets[i].rows;
    const h = findHeaderRow(rows);
    setSheetIdx(i);
    setHeaderRow(h);
    setMapping(guessMapping((rows[h] || []).map(cellText)));
  };

  const open = async (f) => {
    if (!f) return;
    setReadError('');
    setRun(null);
    try {
      const parsed = await readSpreadsheet(f);
      const usable = parsed.sheets.filter((s) => s.rows.length > 0);
      if (!usable.length) throw new Error('That file has no rows.');
      const loaded = { name: f.name, sheets: usable };
      setFile(loaded);
      chooseSheet(loaded, bestSheet(usable));
      setExtraTag(`imported ${todayISO()}`);
    } catch (e) {
      setFile(null);
      setReadError(e.message || String(e));
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const plan = useMemo(() => {
    if (!sheet || !contacts || !index) return null;
    return planImport(dataRows, mapping, headers, contacts, {
      index,
      defaultTypes,
      extraTags: extraTag.trim() ? [extraTag.trim()] : [],
      mode,
      firstRowNumber: headerRow + 2,
    });
  }, [sheet, contacts, index, dataRows, mapping, headers, defaultTypes, extraTag, mode, headerRow]);

  if (!contacts) return <Loading />;
  const summary = plan ? summarize(plan) : null;
  const hasCore = mapping.some((f) => CORE.includes(f.split(':')[0]));

  const doImport = async () => {
    const creates = plan.filter((p) => p.action === 'create').map((p) => p.contact);
    const updates = plan.filter((p) => p.action === 'update');
    const total = creates.length + updates.length;
    setRun({ done: 0, total });
    const before = [];
    try {
      for (let i = 0; i < creates.length; i += 100) {
        await putMany('contacts', creates.slice(i, i + 100));
        setRun({ done: Math.min(i + 100, creates.length), total });
      }
      let done = creates.length;
      for (const u of updates) {
        // merge again against the latest copy, in case a teammate edited it meanwhile
        await update('contacts', u.match.id, (cur) => {
          before.push(cur);
          return u.drafts.reduce(mergeImported, cur);
        });
        setRun({ done: ++done, total });
      }
      setRun({ result: { created: creates.map((c) => c.id), updated: before, tag: extraTag.trim() } });
    } catch (e) {
      setRun({ error: e.message || String(e), result: { created: creates.map((c) => c.id), updated: before } });
    }
  };

  const undo = async () => {
    const { created, updated } = run.result;
    const ok = await confirmDialog({
      title: 'Undo this import?',
      body: `This deletes the ${created.length} new contacts and puts the ${updated.length} updated ones back as they were.`,
      confirmLabel: 'Undo import',
      danger: true,
    });
    if (!ok) return;
    setRun({ undoing: true });
    for (const id of created) await remove('contacts', id);
    for (const c of updated) await put('contacts', c);
    setRun({ undone: true });
  };

  // ---------- result screens ----------
  if (run?.result && !run.error) {
    const { created, updated, tag } = run.result;
    return (
      <div className="stack-lg narrow-page">
        <h1>Import finished</h1>
        <p className="alert ok" role="status">
          {created.length} new {created.length === 1 ? 'contact' : 'contacts'} created, {updated.length} updated.
        </p>
        <div className="row wrap">
          <a className="btn btn-primary" href={tag ? `#/contacts?q=${encodeURIComponent(tag)}` : '#/contacts'}>
            See the imported contacts
          </a>
          <button type="button" className="btn" onClick={() => { setFile(null); setRun(null); }}>Import another file</button>
          <button type="button" className="btn btn-danger" onClick={undo}>Undo this import</button>
        </div>
        {tag && <p className="small muted">Every imported contact is tagged <strong>#{tag}</strong>, so you can find them later.</p>}
      </div>
    );
  }
  if (run?.undoing) return <p role="status">Undoing…</p>;
  if (run?.undone) {
    return (
      <div className="stack-lg narrow-page">
        <h1>Import undone</h1>
        <p className="alert ok">Your contacts are back to how they were before the import.</p>
        <div><button type="button" className="btn" onClick={() => { setFile(null); setRun(null); }}>Start again</button></div>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <a href="#/contacts" className="small">← Contacts</a>
      <div className="page-head">
        <div>
          <h1>Import a spreadsheet</h1>
          <p className="muted">
            Turn an Excel or CSV list into contact profiles. Nothing is saved until you press Import.
          </p>
        </div>
        <button type="button" className="btn" onClick={async () => download('american-grime-import-template.xlsx', await templateXlsx())}>
          Download Excel template
        </button>
      </div>

      {/* step 1 */}
      <section className="panel stack" aria-labelledby="s1">
        <h2 id="s1">1. Choose a file</h2>
        <div
          className={`dropzone ${dragging ? 'over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); open(e.dataTransfer.files[0]); }}
        >
          <p>{file ? <><strong>{file.name}</strong> · {dataRows.length} rows</> : 'Drop an Excel (.xlsx) or CSV file here'}</p>
          <button type="button" className="btn btn-primary" onClick={() => fileInput.current?.click()}>
            {file ? 'Choose a different file' : 'Choose file'}
          </button>
          <input
            ref={fileInput}
            type="file"
            hidden
            accept=".xlsx,.xlsm,.csv,.tsv,.txt,.xls,.numbers,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => open(e.target.files[0])}
          />
          <p className="small muted">From Google Sheets: File → Download → Microsoft Excel or CSV.</p>
        </div>
        {readError && <p className="alert danger" role="alert">{readError}</p>}
        {file && file.sheets.length > 1 && (
          <label className="inline">
            Sheet
            <select aria-label="Sheet" value={sheetIdx} onChange={(e) => chooseSheet(file, Number(e.target.value))}>
              {file.sheets.map((s, i) => <option key={s.name + i} value={i}>{s.name} ({s.rows.length} rows)</option>)}
            </select>
          </label>
        )}
        {file && (
          <label className="inline">
            Column names are in row
            <input
              type="number"
              className="narrow"
              min="1"
              max={Math.max(1, sheet.rows.length)}
              value={headerRow + 1}
              onChange={(e) => {
                const h = Math.max(0, Math.min(sheet.rows.length - 1, Number(e.target.value) - 1 || 0));
                setHeaderRow(h);
                setMapping(guessMapping((sheet.rows[h] || []).map(cellText)));
              }}
            />
          </label>
        )}
      </section>

      {file && (
        <>
          {/* step 2 */}
          <section className="panel stack" aria-labelledby="s2">
            <h2 id="s2">2. Match your columns</h2>
            <p className="small muted">
              We guessed what each column holds. Fix any that are wrong, or set them to “Don’t import”.
            </p>
            {!hasCore && (
              <p className="alert danger" role="alert">
                Pick at least one column for a name, company, email or phone, or every row will be skipped.
              </p>
            )}
            <div className="table-wrap">
              <table className="map-table">
                <thead>
                  <tr><th scope="col">Your column</th><th scope="col">Example values</th><th scope="col">Import as</th></tr>
                </thead>
                <tbody>
                  {headers.map((h, i) => {
                    const samples = dataRows.map((r) => cellText(r[i])).filter(Boolean).slice(0, 3);
                    return (
                      <tr key={i} className={mapping[i] === 'ignore' ? 'ignored' : ''}>
                        <th scope="row">{h}</th>
                        <td className="samples">{samples.length ? samples.join(' · ') : <span className="muted">(empty)</span>}</td>
                        <td>
                          <select
                            aria-label={`Import ${h} as`}
                            value={mapping[i] || 'ignore'}
                            onChange={(e) => setMapping((m) => m.map((v, j) => (j === i ? e.target.value : v)))}
                          >
                            {FIELDS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* step 3 */}
          <section className="panel stack" aria-labelledby="s3">
            <h2 id="s3">3. Options</h2>
            <fieldset>
              <legend>Give every row this type (optional, e.g. a sheet of promoters)</legend>
              <div className="chips">
                {CONTACT_TYPES.map((t) => (
                  <Chip
                    key={t.key}
                    active={defaultTypes.includes(t.key)}
                    onClick={() => setDefaultTypes((d) => (d.includes(t.key) ? d.filter((x) => x !== t.key) : [...d, t.key]))}
                  >
                    {t.label}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <label className="field narrow-field">
              <span>Tag every imported contact with</span>
              <input value={extraTag} onChange={(e) => setExtraTag(e.target.value)} placeholder="Leave empty for no tag" />
            </label>
            <fieldset>
              <legend>When a row matches someone already in your contacts (same email, phone, or name and company)</legend>
              <div className="radio-list">
                <label className="inline"><input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
                  Add the new details to the existing contact (recommended, nothing is overwritten)</label>
                <label className="inline"><input type="radio" name="mode" checked={mode === 'skip'} onChange={() => setMode('skip')} />
                  Skip that row</label>
                <label className="inline"><input type="radio" name="mode" checked={mode === 'new'} onChange={() => setMode('new')} />
                  Create a separate contact anyway</label>
              </div>
            </fieldset>
          </section>

          {/* step 4 */}
          <section className="panel stack" aria-labelledby="s4">
            <h2 id="s4">4. Check and import</h2>
            {gazError && <p className="alert danger">The city list didn't load, so locations won't be placed on the map. Reload to try again.</p>}
            {!plan ? (
              <p className="muted">Preparing preview…</p>
            ) : (
              <>
                <div className="stats">
                  <div className="stat"><span className="stat-value">{summary.create}</span><span className="stat-label">New contacts</span></div>
                  <div className="stat"><span className="stat-value">{summary.update}</span><span className="stat-label">Existing contacts updated</span></div>
                  <div className="stat"><span className="stat-value">{summary.skip}</span><span className="stat-label">Rows skipped (blank, duplicate or no changes)</span></div>
                  <div className="stat">
                    <span className={`stat-value ${summary.warnings ? 'warn' : ''}`}>{summary.warnings}</span>
                    <span className="stat-label">Rows to double-check</span>
                  </div>
                </div>
                {summary.warnings > 0 && (
                  <label className="inline">
                    <input type="checkbox" checked={onlyIssues} onChange={(e) => setOnlyIssues(e.target.checked)} />
                    Show only rows to double-check
                  </label>
                )}
                <PreviewTable plan={onlyIssues ? plan.filter((p) => p.warnings.length) : plan} />
                {run?.error && (
                  <p className="alert danger" role="alert">
                    The import stopped: {run.error}. {run.result.created.length} contacts were already saved.
                  </p>
                )}
                {run && 'done' in run ? (
                  <div role="status" className="stack">
                    <span className="small">Saving {run.done} of {run.total}…</span>
                    <progress max={run.total} value={run.done} />
                  </div>
                ) : (
                  <div className="row wrap">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!summary.create && !summary.update}
                      onClick={doImport}
                    >
                      Import {summary.create + summary.update} {summary.create + summary.update === 1 ? 'contact' : 'contacts'}
                    </button>
                    <span className="small muted">You can undo the whole import afterwards.</span>
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

const ACTION_LABEL = { create: 'New', update: 'Update', skip: 'Skip' };
const SKIP_REASON = { empty: 'no name, company, email or phone', duplicate: 'already in contacts', combined: 'same person as row', unchanged: 'already up to date' };

function PreviewTable({ plan }) {
  const [limit, setLimit] = useState(50);
  if (!plan.length) return <p className="muted">No rows to show.</p>;
  return (
    <div className="table-wrap">
      <table className="preview-table">
        <thead>
          <tr>
            <th scope="col">Row</th><th scope="col">Result</th><th scope="col">Name / company</th>
            <th scope="col">Type &amp; tags</th><th scope="col">Location</th><th scope="col">Contact</th>
          </tr>
        </thead>
        <tbody>
          {plan.slice(0, limit).map((p) => {
            const c = p.contact;
            const deadline = (c.notes || []).find((n) => n.deadline && !n.done);
            return (
              <tr key={p.rowNumber} className={`row-${p.action}`}>
                <td>{p.rowNumber}</td>
                <td>
                  <span className={`act act-${p.action}`}>{ACTION_LABEL[p.action]}</span>
                  {p.action === 'update' && <div className="small muted">{displayName(p.match)}</div>}
                  {p.action === 'skip' && <div className="small muted">{SKIP_REASON[p.reason]}{p.reason === 'combined' ? ` ${p.into}` : ''}</div>}
                </td>
                <td>
                  <strong>{c.name || <span className="muted">—</span>}</strong>
                  {c.company && <div className="small muted">{c.company}</div>}
                  {deadline && <div className="small">Deadline {formatDate(deadline.deadline, { month: 'short', day: 'numeric', year: 'numeric' })}</div>}
                </td>
                <td className="small">
                  {(c.types || []).map((t) => TYPE_LABEL[t]).join(', ')}
                  {c.tags?.length > 0 && <div className="muted">{c.tags.map((t) => `#${t}`).join(' ')}</div>}
                </td>
                <td className="small">{primaryCity(c) || <span className="muted">—</span>}</td>
                <td className="small">
                  {[c.emails?.[0]?.value, c.phones?.[0]?.value].filter(Boolean).join(' · ') || <span className="muted">—</span>}
                  {p.warnings.map((w) => <div key={w} className="warn">⚠ {w}</div>)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {plan.length > limit && (
        <button type="button" className="link-btn" onClick={() => setLimit((l) => l + 200)}>
          Show more ({plan.length - limit} more rows)
        </button>
      )}
    </div>
  );
}
