import { useState } from 'react';
import { uid } from '../lib/contacts.js';
import { toast } from '../ui/feedback.js';
import { formatDate, relativeDays, todayISO, daysBetween } from '../lib/dates.js';
import { NOTE_KINDS, SNOOZE, snoozeDate } from '../lib/deadlines.js';
import { useTeam } from '../lib/team.js';

const KIND_LABEL = Object.fromEntries(NOTE_KINDS.map((k) => [k.key, k.label]));
const KIND_PAST = { call: 'Called', text: 'Texted', email: 'Emailed', meeting: 'Met' };

// Notes with optional deadline dates. Controlled: notes + onChange(nextNotes).
export default function NotesSection({ notes = [], onChange, onRestore }) {
  const [text, setText] = useState('');
  const [deadline, setDeadline] = useState('');
  const [kind, setKind] = useState('note');
  const [editing, setEditing] = useState(null);
  const team = useTeam();
  const today = todayISO();

  // Not a <form>: this section also sits inside the contact form, and forms can't nest.
  const add = () => {
    if (!text.trim() && !deadline) return;
    const note = { id: uid('n_'), kind, text: text.trim(), deadline: deadline || null, done: false, createdAt: new Date().toISOString() };
    if (team?.email) note.by = team.email;
    onChange([note, ...notes]);
    setText('');
    setDeadline('');
    setKind('note');
  };

  const update = (id, patch) => onChange(notes.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  const toggleDone = (n) => {
    update(n.id, { done: !n.done });
    if (!n.done) toast('Deadline done', { undo: () => onRestore ? onRestore({ ...n, done: false }) : update(n.id, { done: false }) });
  };
  const snooze = (n, choice) => {
    const next = choice.length === 10 ? choice : snoozeDate(n.deadline, today, choice);
    update(n.id, { deadline: next });
    toast(`Moved to ${formatDate(next)}`, { undo: () => onRestore ? onRestore(n) : update(n.id, { deadline: n.deadline }) });
  };
  const del = (id) => {
    const note = notes.find((n) => n.id === id);
    onChange(notes.filter((n) => n.id !== id));
    toast('Note deleted', { undo: () => onRestore ? onRestore(note) : onChange(notes) });
  };

  const sorted = [...notes].sort((a, b) => {
    // open deadlines first (soonest), then undated notes newest first, then done
    const rank = (n) => (n.done ? 2 : n.deadline ? 0 : 1);
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (rank(a) === 0) return a.deadline < b.deadline ? -1 : 1;
    return (a.createdAt || '') < (b.createdAt || '') ? 1 : -1;
  });

  return (
    <div className="notes">
      <div className="note-new" role="group" aria-label="Add a note">
        <div className="seg" role="group" aria-label="What happened">
          {NOTE_KINDS.map((k) => (
            <button key={k.key} type="button" className="chip chip-sm" aria-pressed={kind === k.key} onClick={() => setKind(k.key)}>{k.label}</button>
          ))}
        </div>
        <label className="field">
          <span>New note</span>
          <textarea
            rows={3}
            value={text}
            placeholder={kind === 'note' ? 'e.g. Pending release: EP master + artwork due' : 'What did you talk about?'}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <div className="row wrap end">
          <label className="field">
            <span>Deadline (optional)</span>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </label>
          <button type="button" className="btn btn-primary" onClick={add}>Add note</button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="muted">No notes yet.</p>
      ) : (
        <ul className="note-list">
          {sorted.map((n) => (
            <li key={n.id} className={`note ${n.done ? 'done' : ''}`}>
              {editing === n.id ? (
                <NoteEditor note={n} onSave={(patch) => { update(n.id, patch); setEditing(null); }} onCancel={() => setEditing(null)} />
              ) : (
                <>
                  <div className="note-head">
                    {n.deadline ? (
                      <label className="note-deadline">
                        <input type="checkbox" checked={!!n.done} onChange={() => toggleDone(n)} />
                        <span>
                          <strong>Deadline {formatDate(n.deadline)}</strong>{' '}
                          {!n.done && (
                            <span className={daysBetween(today, n.deadline) < 0 ? 'danger' : 'muted'}>
                              ({relativeDays(n.deadline, today)})
                            </span>
                          )}
                          {n.done && <span className="ok"> done</span>}
                        </span>
                      </label>
                    ) : (
                      <span className="small muted">
                        {n.kind && n.kind !== 'note' && <span className={`kind kind-${n.kind}`}>{KIND_PAST[n.kind]}</span>}
                        {n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                      </span>
                    )}
                    <span className="row tight">
                      {n.deadline && !n.done && <SnoozeMenu onPick={(choice) => snooze(n, choice)} />}
                      <button type="button" className="link-btn" onClick={() => setEditing(n.id)}>Edit</button>
                      <button type="button" className="link-btn danger" onClick={() => del(n.id)}>Delete</button>
                    </span>
                  </div>
                  {n.text && <p className="note-text">{n.text}</p>}
                  {n.by && <p className="small muted note-by">{n.deadline && n.kind && n.kind !== 'note' ? `${KIND_LABEL[n.kind]} · ` : ''}by {n.by.split('@')[0]}</p>}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NoteEditor({ note, onSave, onCancel }) {
  const [text, setText] = useState(note.text || '');
  const [deadline, setDeadline] = useState(note.deadline || '');
  return (
    <div className="stack" role="group" aria-label="Edit note">
      <label className="field">
        <span>Note</span>
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="row wrap end">
        <label className="field">
          <span>Deadline</span>
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </label>
        <button type="button" className="btn btn-primary" onClick={() => onSave({ text: text.trim(), deadline: deadline || null })}>
          Save
        </button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

export function SnoozeMenu({ onPick }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState('');
  if (!open) return <button type="button" className="link-btn" onClick={() => setOpen(true)} aria-expanded="false">Snooze</button>;
  return (
    <span className="snooze" role="group" aria-label="Snooze until">
      {SNOOZE.map((o) => (
        <button key={o.key} type="button" className="btn btn-sm" onClick={() => { setOpen(false); onPick(o.key); }}>{o.label}</button>
      ))}
      <input type="date" className="snooze-date" aria-label="Pick a date" value={date} min={todayISO()}
        onChange={(e) => { setDate(e.target.value); if (e.target.value) { setOpen(false); onPick(e.target.value); } }} />
      <button type="button" className="link-btn" onClick={() => setOpen(false)}>Cancel</button>
    </span>
  );
}
