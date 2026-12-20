import { useMediaUrl } from '../lib/hooks.js';
import { TYPE_LABEL, TYPE_COLOR, displayName } from '../lib/contacts.js';

export function Avatar({ contact, size = 48 }) {
  const url = useMediaUrl(contact.avatarId);
  const initials = displayName(contact)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
      {url ? <img src={url} alt="" /> : initials || '?'}
    </span>
  );
}

export function TypeBadges({ types = [] }) {
  return (
    <span className="badges">
      {types.map((t) => (
        <span key={t} className={`badge badge-${t}`} style={{ '--t': TYPE_COLOR[t] }}>
          {TYPE_LABEL[t] || t}
        </span>
      ))}
    </span>
  );
}

export function Tags({ tags = [], link = true }) {
  if (!tags.length) return null;
  return (
    <span className="tags">
      {tags.map((t) =>
        link ? (
          <a key={t} className="tag" href={`#/contacts?q=${encodeURIComponent(t)}`}>#{t}</a>
        ) : (
          <span key={t} className="tag">#{t}</span>
        ),
      )}
    </span>
  );
}

export function Chip({ active, onClick, children }) {
  return (
    <button type="button" className="chip" aria-pressed={active} onClick={onClick}>
      {children}
    </button>
  );
}

// Grey placeholder shapes while data loads.
export function Loading({ rows = 4 }) {
  return (
    <div className="skeleton-page" role="status" aria-label="Loading">
      <div className="sk sk-title" />
      <div className="sk-grid">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="sk sk-card" />
        ))}
      </div>
    </div>
  );
}
