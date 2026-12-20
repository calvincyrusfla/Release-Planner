import { useMediaUrl } from '../lib/hooks.js';
import { TYPE_LABEL, TYPE_COLOR, displayName } from '../lib/contacts.js';

// A soft two-tone gradient from the name, so every contact looks designed before a photo is added.
export function avatarGradient(seed) {
  let h = 0;
  for (const ch of String(seed || '?')) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const hue = h % 360;
  return `linear-gradient(135deg, hsl(${hue} 42% 46%), hsl(${(hue + 48) % 360} 48% 26%))`;
}

export function Brand({ className = 'brand', href = '#/' }) {
  const inner = (
    <>
      <img className="brand-icon" src="/icons/icon-192.png" alt="" width="34" height="34" />
      <span className="brand-name">Grime Book<span className="brand-sub">by American Grime</span></span>
    </>
  );
  return href ? <a className={className} href={href}>{inner}</a> : <div className={className}>{inner}</div>;
}

export function Avatar({ contact, size = 48 }) {
  const url = useMediaUrl(contact.avatarId);
  const initials = displayName(contact)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, '--avatar': url ? 'none' : avatarGradient(displayName(contact)) }} aria-hidden="true">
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
