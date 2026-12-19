import { useId, useMemo } from 'react';
import { suggestPlaces } from '../lib/geo.js';

// City text input with suggestions from the bundled gazetteer.
export default function PlaceInput({ label, value, onChange, index, placeholder = 'City, State', required, resolved }) {
  const listId = useId();
  const suggestions = useMemo(() => (index && value ? suggestPlaces(value, index, 8) : []), [index, value]);
  return (
    <label className="field">
      <span>{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        list={listId}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
      />
      <datalist id={listId}>
        {suggestions.map((s) => (
          <option key={s.label + s.lat} value={s.label} />
        ))}
      </datalist>
      {value && index && (
        <span className={`small ${resolved ? 'ok' : 'warn'}`} aria-live="polite">
          {resolved ? `Located: ${resolved.label}` : 'Not found yet. Try “City, ST” or “City, Country”.'}
        </span>
      )}
    </label>
  );
}
