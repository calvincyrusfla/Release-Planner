import { useRef } from 'react';
import { DISTRIBUTORS, DSPS, RELEASE_TYPES, validateTrack } from '../lib/validate.js';
import { getDistributorLeadTime } from '../data/timelineRules.js';

const FIELD_ORDER = [
  'artist', 'title', 'genre', 'releaseDate', 'distributor', 'bpm', 'key', 'mood', 'label',
  'releaseType', 'dsps', 'playlists', 'budget', 'instagram', 'tiktok', 'youtube', 'x', 'website', 'contactEmail',
];

function Field({ id, label, required, hint, error, full, children }) {
  const hintId = hint ? `${id}-hint` : null;
  const errId = error ? `${id}-error` : null;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={full ? 'field field-full' : 'field'}>
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? 'true' : undefined, required, 'aria-required': required || undefined })}
      {hint && (
        <p className="field-hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={errId}>
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Controlled track form. `values` are raw form strings; `errors` per field.
 * onChange(values), onErrors(errors), onSubmit(), onFillExample(), onClear()
 */
export default function TrackForm({ values, errors, onChange, onErrors, onSubmit, onFillExample, onClear, ethicsWarning }) {
  const formRef = useRef(null);

  const set = (name, value) => onChange({ ...values, [name]: value });
  const text = (e) => set(e.target.name, e.target.value);

  // Validate a single field on blur (keeps other fields' errors as they are).
  const blur = (e) => {
    const name = e.target.name;
    const { errors: all } = validateTrack(values);
    const next = { ...errors };
    if (all[name]) next[name] = all[name];
    else delete next[name];
    onErrors(next);
  };

  const toggleDsp = (dsp) => {
    const cur = Array.isArray(values.dsps) ? values.dsps : [];
    set('dsps', cur.includes(dsp) ? cur.filter((d) => d !== dsp) : DSPS.filter((d) => d === dsp || cur.includes(d)));
  };

  const submit = (e) => {
    e.preventDefault();
    const { valid, errors: all } = validateTrack(values);
    onErrors(all);
    if (!valid) {
      const first = FIELD_ORDER.find((f) => all[f]);
      const el = first && formRef.current && formRef.current.querySelector(`[name="${first}"]`);
      if (el) el.focus();
      return;
    }
    onSubmit();
  };

  const lead = values.distributor ? getDistributorLeadTime(values.distributor) : null;
  const input = (name, props = {}) => (a) => (
    <input name={name} value={values[name] ?? ''} onChange={text} onBlur={blur} {...a} {...props} />
  );

  return (
    <form className="form" ref={formRef} onSubmit={submit} noValidate aria-describedby="form-privacy">
      <Field id="f-artist" label="Artist" required error={errors.artist}>
        {input('artist', { autoComplete: 'off', maxLength: 200 })}
      </Field>
      <Field id="f-title" label="Track title" required error={errors.title}>
        {input('title', { autoComplete: 'off', maxLength: 200 })}
      </Field>
      <Field id="f-genre" label="Genre" required hint="Free text, e.g. melodic house" error={errors.genre}>
        {input('genre', { autoComplete: 'off', maxLength: 120 })}
      </Field>
      <Field id="f-releaseDate" label="Release date" required hint="YYYY-MM-DD. Fridays are the global release day." error={errors.releaseDate}>
        {input('releaseDate', { type: 'date' })}
      </Field>
      <Field
        id="f-distributor"
        label="Distributor"
        required
        hint={lead ? `Upload ${lead.ideal} days ahead (minimum ${lead.min})${lead.verified === false ? ' (unverified)' : ''}.` : 'Sets the upload lead time.'}
        error={errors.distributor}
      >
        {(a) => (
          <select name="distributor" value={values.distributor ?? ''} onChange={text} onBlur={blur} {...a}>
            <option value="">Choose…</option>
            {DISTRIBUTORS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        )}
      </Field>

      <div className="field-row">
        <Field id="f-bpm" label="BPM" error={errors.bpm}>
          {input('bpm', { inputMode: 'decimal', autoComplete: 'off' })}
        </Field>
        <Field id="f-key" label="Key" error={errors.key}>
          {input('key', { autoComplete: 'off', placeholder: '8A or A minor' })}
        </Field>
      </div>
      <Field id="f-mood" label="Mood" hint="A few words, e.g. euphoric, late-night" error={errors.mood}>
        {input('mood', { autoComplete: 'off' })}
      </Field>
      <Field id="f-label" label="Label" hint="Leave empty if self-released" error={errors.label}>
        {input('label', { autoComplete: 'organization' })}
      </Field>

      <fieldset className="fieldset">
        <legend>Release type</legend>
        <div className="checkbox-group">
          {RELEASE_TYPES.map((r) => (
            <label key={r.id}>
              <input
                type="radio"
                name="releaseType"
                value={r.id}
                checked={(values.releaseType || 'single') === r.id}
                onChange={() => set('releaseType', r.id)}
              />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="fieldset" aria-describedby="dsps-hint">
        <legend>Streaming services</legend>
        <p className="field-hint" id="dsps-hint">
          Pitch steps follow your choice. None selected means all services.
        </p>
        <div className="checkbox-group">
          {DSPS.map((d) => (
            <label key={d}>
              <input
                type="checkbox"
                name="dsps"
                value={d}
                checked={Array.isArray(values.dsps) && values.dsps.includes(d)}
                onChange={() => toggleDsp(d)}
              />
              {d}
            </label>
          ))}
        </div>
        {errors.dsps && <p className="field-error">{errors.dsps}</p>}
      </fieldset>

      <Field id="f-playlists" label="Target playlists" full hint="Comma-separated" error={errors.playlists}>
        {(a) => <textarea name="playlists" rows={2} value={values.playlists ?? ''} onChange={text} onBlur={blur} {...a} />}
      </Field>
      <Field id="f-budget" label="Promo budget (USD)" hint="Optional. Never spend it on guaranteed streams or placements." error={errors.budget}>
        {input('budget', { inputMode: 'decimal', autoComplete: 'off' })}
      </Field>

      <fieldset className="fieldset" aria-describedby="socials-hint">
        <legend>Social handles</legend>
        <p className="field-hint" id="socials-hint">
          The promo calendar only uses channels you fill in. Leave all empty to see every channel.
        </p>
        <Field id="f-instagram" label="Instagram" error={errors.instagram}>
          {input('instagram', { autoComplete: 'off', placeholder: '@handle' })}
        </Field>
        <Field id="f-tiktok" label="TikTok" error={errors.tiktok}>
          {input('tiktok', { autoComplete: 'off', placeholder: '@handle' })}
        </Field>
        <Field id="f-youtube" label="YouTube" error={errors.youtube}>
          {input('youtube', { autoComplete: 'off', placeholder: '@handle or https:// link' })}
        </Field>
        <Field id="f-x" label="X" error={errors.x}>
          {input('x', { autoComplete: 'off', placeholder: '@handle' })}
        </Field>
      </fieldset>

      <Field id="f-website" label="Website or smart link" error={errors.website}>
        {input('website', { type: 'url', autoComplete: 'url', placeholder: 'https://' })}
      </Field>
      <Field id="f-contactEmail" label="Contact email" error={errors.contactEmail}>
        {input('contactEmail', { type: 'email', autoComplete: 'email' })}
      </Field>

      {ethicsWarning}

      <button type="submit" className="btn btn-primary">
        Generate plan
      </button>
      <div className="form-actions action-bar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onFillExample}>
          Fill example
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>
          Clear saved data
        </button>
      </div>
      <p className="field-hint field-full" id="form-privacy">
        Your details are saved in this browser only (localStorage). Nothing is sent to a server.
      </p>
    </form>
  );
}
