import { useState } from 'react';
import { uid } from '../lib/contacts.js';
import { toast } from '../ui/feedback.js';
import { formatDate, relativeDays, todayISO, daysBetween } from '../lib/dates.js';

// Notes with optional deadline dates. Controlled: notes + onChange(nextNotes).
export default function NotesSection({ notes = [], onChange, onRestore }) {
  const [text, setText] = useState('');
  const [deadline, setDeadline] = useState('');
  const [editing, setEditing] = useState(null);
  const today = todayISO();

  // Not a <form>: this section also sits inside the contact form, and forms can't nest.
  const add = () => {
    if (!text.trim() && !deadline) return;
    const note = { id: uid('n_'), text: text.trim(), deadline: deadline || null, done: false, createdAt: new Date().toISOString() };
    onChange([note, ...notes]);
    setText('');
    setDeadline('');
  };

  const update = (id, patch) => onChange(notes.map((n) => (n.id === id ? { ...n, ...patch } : n)));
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
        <label className="field">
          <span>New note</span>
          <textarea
            rows={3}
            value={text}
            placeholder="e.g. Pending release: EP master + artwork due"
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
                        <input type="checkbox" checked={!!n.done} onChange={() => update(n.id, { done: !n.done })} />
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
                        {n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                      </span>
                    )}
                    <span className="row tight">
                      <button type="button" className="link-btn" onClick={() => setEditing(n.id)}>Edit</button>
                      <button type="button" className="link-btn danger" onClick={() => del(n.id)}>Delete</button>
                    </span>
                  </div>
                  {n.text && <p className="note-text">{n.text}</p>}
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
