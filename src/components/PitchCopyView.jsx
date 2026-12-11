import { countUnits } from '../lib/limits.js';
import { findEthicsIssues } from '../lib/ethics.js';
import EthicsWarning from './EthicsWarning.jsx';

function Counter({ count, limit, unit, id }) {
  if (!limit) {
    return (
      <span className="counter" id={id}>
        {count} {unit}
      </span>
    );
  }
  const over = count - limit;
  return (
    <span className={over > 0 ? 'counter over' : 'counter'} id={id}>
      {count} / {limit} {unit}
      {over > 0 ? ` · ${over} over` : ''}
    </span>
  );
}

/** One editable card per copy item. `texts[key]` is the current (possibly edited) text. */
export default function PitchCopyView({ items, texts, onEdit, onReset, onCopy }) {
  return (
    <ul className="copy-list" role="list">
      {items.map((it) => {
        const text = texts[it.key] ?? it.text;
        const count = countUnits(text, it.unit);
        const edited = text !== it.text;
        const tagCount = it.tags ? countUnits(text, 'tags') : 0;
        const issues = edited ? findEthicsIssues(text) : [];
        const counterId = `count-${it.key}`;
        const descId = `desc-${it.key}`;
        return (
          <li className="copy-card" key={it.key}>
            <header>
              <h3 id={`label-${it.key}`}>{it.label}</h3>
              <div className="copy-card-actions">
                <Counter id={counterId} count={count} limit={it.limit} unit={it.unit} />
                {it.tags && (
                  <span className={tagCount > it.tags.limit ? 'counter over' : 'counter'}>
                    {tagCount} / {it.tags.limit} hashtags
                    {tagCount > it.tags.limit ? ` · ${tagCount - it.tags.limit} over` : ''}
                  </span>
                )}
                {/unverified/i.test(it.note) && <span className="unverified">limit unverified</span>}
                {edited && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => onReset(it.key)}>
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onCopy(text, it.label)}
                  aria-label={`Copy ${it.label}`}
                >
                  Copy
                </button>
              </div>
            </header>
            <div className="field">
              <label className="visually-hidden" htmlFor={`text-${it.key}`}>
                {it.label} text
              </label>
              <textarea
                id={`text-${it.key}`}
                className="copy-text"
                value={text}
                rows={Math.min(14, Math.max(3, text.split('\n').length + Math.ceil([...text].length / 70)))}
                onChange={(e) => onEdit(it.key, e.target.value)}
                aria-describedby={`${counterId} ${descId}`}
                spellCheck
              />
            </div>
            <p className="copy-text field-hint" id={descId}>
              {it.description}
            </p>
            <EthicsWarning phrases={issues} />
          </li>
        );
      })}
    </ul>
  );
}
