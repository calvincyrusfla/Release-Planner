import { useId, useState } from 'react';
import { addTag, tagKey } from '../lib/search.js';

// Free-form tags with suggestions from tags already used on other contacts.
export default function TagInput({ tags = [], onChange, suggestions = [] }) {
  const [text, setText] = useState('');
  const listId = useId();
  const commit = (value = text) => {
    const parts = value.split(',');
    let next = tags;
    for (const p of parts) next = addTag(next, p);
    if (next !== tags) onChange(next);
    setText('');
  };
  const have = new Set(tags.map(tagKey));
  return (
    <div className="tag-input">
      <div className="chips" aria-live="polite">
        {tags.map((t) => (
          <span key={tagKey(t)} className="tag">
            #{t}
            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onChange(tags.filter((x) => x !== t))}>×</button>
          </span>
        ))}
      </div>
      <div className="row">
        <label className="grow">
          <span className="sr-only">Add a tag</span>
          <input
            value={text}
            list={listId}
            placeholder="Add a tag: hip-hop, bass, festival, Vegas crew…"
            onChange={(e) => (e.target.value.includes(',') ? commit(e.target.value) : setText(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commit();
              } else if (e.key === 'Backspace' && !text && tags.length) {
                onChange(tags.slice(0, -1));
              }
            }}
            onBlur={() => text.trim() && commit()}
          />
        </label>
        <button type="button" className="btn" onClick={() => commit()} disabled={!text.trim()}>Add tag</button>
      </div>
      <datalist id={listId}>
        {suggestions.filter((s) => !have.has(tagKey(s.tag))).slice(0, 50).map((s) => (
          <option key={tagKey(s.tag)} value={s.tag} />
        ))}
      </datalist>
      <p className="small muted">Press Enter or type a comma to add. “Hip hop” and “hip-hop” count as the same tag.</p>
    </div>
  );
}
