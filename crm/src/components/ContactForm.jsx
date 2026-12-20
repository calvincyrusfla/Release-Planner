import { useEffect, useMemo, useRef, useState } from 'react';
import { useCollection, useGazetteer, useRecord, navigate } from '../lib/hooks.js';
import { put, update, saveMedia, remove } from '../lib/db.js';
import { CONTACT_TYPES, SOCIAL_PLATFORMS, SOCIAL_LABEL, emptyContact, mergeById } from '../lib/contacts.js';
import { lookupPlace, addressQuery } from '../lib/geo.js';
import { parseCardText } from '../lib/cardParser.js';
import { recognizeCard } from '../lib/ocr.js';
import { downscaleImage } from '../lib/images.js';
import { Chip, Loading } from './common.jsx';
import NotesSection from './NotesSection.jsx';
import TagInput from './TagInput.jsx';
import { allTags } from '../lib/search.js';
import MediaSection from './MediaSection.jsx';
import LiveScanner from './LiveScanner.jsx';
import { haptic } from '../ui/haptics.js';
import { buildIdentityIndex, findExisting } from '../lib/importer.js';
import { displayName } from '../lib/contacts.js';

export default function ContactForm({ id, scan, section, onDone }) {
  const existing = useRecord('contacts', id || '__none__');
  if (id && existing === undefined) return <Loading />;
  if (id && existing === null) return <p>Contact not found. <a href="#/contacts">Back</a></p>;
  return <Form initial={id ? existing : emptyContact()} isNew={!id} autoScan={scan} section={section} onDone={onDone} />;
}

const blankAddress = () => ({ label: '', street: '', city: '', region: '', postal: '', country: '' });

// With `section` ('basics' | 'reach' | 'places'), only that part is shown, for editing in place on the profile.
function Form({ initial: liveInitial, isNew, autoScan, section, onDone }) {
  // The version this form was opened from: the base for merging in teammates' changes on save,
  // so it must not follow live updates.
  const [initial] = useState(liveInitial);
  const show = (name) => !section || section === name;
  const [c, setC] = useState(() => ({ tags: [], ...initial }));
  const everyone = useCollection('contacts');
  const tagSuggestions = useMemo(() => (everyone ? allTags(everyone) : []), [everyone]);
  const identity = useMemo(() => (everyone ? buildIdentityIndex(everyone.filter((x) => x.id !== initial.id)) : null), [everyone, initial.id]);
  const dupe = isNew && identity ? findExisting({ ...c, emails: c.emails.filter((e) => e.value), phones: c.phones.filter((p) => p.value) }, identity) : null;
  const [error, setError] = useState('');
  const { index } = useGazetteer();
  const newMedia = useRef([]); // uploaded during this edit, removed on cancel

  const set = (patch) => setC((x) => ({ ...x, ...patch }));
  const setList = (key, i, patch) => setC((x) => ({ ...x, [key]: x[key].map((v, j) => (j === i ? { ...v, ...patch } : v)) }));
  const addTo = (key, value) => setC((x) => ({ ...x, [key]: [...x[key], value] }));
  const removeFrom = (key, i) => setC((x) => ({ ...x, [key]: x[key].filter((_, j) => j !== i) }));
  const toggleType = (k) => set({ types: c.types.includes(k) ? c.types.filter((t) => t !== k) : [...c.types, k] });

  const onMedia = (media) => {
    const known = new Set(c.media.map((m) => m.id));
    for (const m of media) if (!known.has(m.id)) newMedia.current.push(m.id);
    setC((x) => ({ ...x, media }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!c.name.trim() && !c.company.trim()) {
      setError('Add a name or a company.');
      return;
    }
    const addresses = c.addresses
      .filter((a) => Object.entries(a).some(([k, v]) => !['lat', 'lon', 'placeLabel', 'label'].includes(k) && v))
      .map((a) => {
        const place = index ? lookupPlace(addressQuery(a), index) : null;
        if (place) return { ...a, lat: place.lat, lon: place.lon, placeLabel: place.label };
        // keep an earlier location if the gazetteer has not loaded
        return index ? { ...a, lat: undefined, lon: undefined, placeLabel: undefined } : a;
      });
    const clean = {
      ...c,
      name: c.name.trim(),
      company: c.company.trim(),
      phones: c.phones.filter((p) => p.value.trim()),
      emails: c.emails.filter((p) => p.value.trim()),
      socials: c.socials.filter((p) => p.value.trim()),
      links: c.links.filter((p) => p.url.trim()),
      addresses,
      updatedAt: new Date().toISOString(),
    };
    if (isNew) {
      await put('contacts', clean);
    } else {
      // Merge in notes/photos a teammate added while this form was open.
      await update('contacts', clean.id, (cur) => ({
        ...clean,
        notes: mergeById(initial.notes, clean.notes, cur.notes),
        media: mergeById(initial.media, clean.media, cur.media),
      }));
    }
    haptic();
    if (onDone) onDone();
    else navigate(`/contacts/${clean.id}`);
  };

  const cancel = async () => {
    for (const mid of newMedia.current) await remove('media', mid);
    if (onDone) onDone();
    else navigate(isNew ? '/contacts' : `/contacts/${c.id}`);
  };

  return (
    <form className={section ? 'stack inline-edit' : 'stack-lg contact-form'} onSubmit={submit} noValidate aria-label={section ? 'Edit section' : undefined}>
      {!section && <div className="page-head">
        <h1>{isNew ? 'New contact' : `Edit ${initial.name || initial.company}`}</h1>
        <div className="row">
          <button type="button" className="btn" onClick={cancel}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save contact</button>
        </div>
      </div>}
      {error && <p className="alert danger" role="alert">{error}</p>}

      {!section && <CardScanner
        autoOpen={autoScan}
        onResult={async ({ fields, image }) => {
          let mediaItem = null;
          if (image) {
            mediaItem = await saveMedia(image, { name: 'Business card.jpg' });
            newMedia.current.push(mediaItem.id);
          }
          setC((x) => mergeScan(x, fields, mediaItem));
        }}
      />}

      {show('basics') && <section className={section ? '' : 'panel'} aria-labelledby="basic-h">
        <h2 id="basic-h" className={section ? 'sr-only' : ''}>Basics</h2>
        <div className="form-grid">
          <label className="field">
            <span>Name</span>
            <input value={c.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
          </label>
          <label className="field">
            <span>Company / venue / collective</span>
            <input value={c.company} onChange={(e) => set({ company: e.target.value })} autoComplete="off" />
          </label>
          <label className="field">
            <span>Role / title</span>
            <input value={c.title} onChange={(e) => set({ title: e.target.value })} autoComplete="off" />
          </label>
        </div>
        {dupe && (
          <p className="alert warn small" role="status">
            This looks like <a href={`#/contacts/${dupe.id}`}>{displayName(dupe)}</a>, who is already saved. Open them instead, or carry on if it's a different person.
          </p>
        )}
        <fieldset className="chips-field">
          <legend>Type</legend>
          <div className="chips">
            {CONTACT_TYPES.map((t) => (
              <Chip key={t.key} active={c.types.includes(t.key)} onClick={() => toggleType(t.key)}>
                {t.label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset className="chips-field">
          <legend>Tags</legend>
          <TagInput tags={c.tags} onChange={(tags) => set({ tags })} suggestions={tagSuggestions} />
        </fieldset>
      </section>}

      {show('reach') && <section className={section ? '' : 'panel'} aria-labelledby="reach-h">
        <h2 id="reach-h" className={section ? 'sr-only' : ''}>Phone, email, social &amp; links</h2>
        <Repeater
          title="Phone numbers"
          items={c.phones}
          onAdd={() => addTo('phones', { label: 'Mobile', value: '' })}
          onRemove={(i) => removeFrom('phones', i)}
          addLabel="Add phone"
          render={(p, i) => (
            <>
              <LabelSelect value={p.label} options={['Mobile', 'Office', 'Home', 'WhatsApp', 'Fax', 'Other']} onChange={(label) => setList('phones', i, { label })} />
              <input aria-label="Phone number" type="tel" value={p.value} onChange={(e) => setList('phones', i, { value: e.target.value })} placeholder="(555) 555-0100" />
            </>
          )}
        />
        <Repeater
          title="Emails"
          items={c.emails}
          onAdd={() => addTo('emails', { label: 'Email', value: '' })}
          onRemove={(i) => removeFrom('emails', i)}
          addLabel="Add email"
          render={(p, i) => (
            <>
              <LabelSelect value={p.label} options={['Email', 'Work', 'Booking', 'Personal', 'Other']} onChange={(label) => setList('emails', i, { label })} />
              <input aria-label="Email address" type="email" value={p.value} onChange={(e) => setList('emails', i, { value: e.target.value })} placeholder="name@example.com" />
            </>
          )}
        />
        <Repeater
          title="Social media"
          items={c.socials}
          onAdd={() => addTo('socials', { platform: 'instagram', value: '' })}
          onRemove={(i) => removeFrom('socials', i)}
          addLabel="Add social"
          render={(s, i) => (
            <>
              <select aria-label="Platform" value={s.platform} onChange={(e) => setList('socials', i, { platform: e.target.value })}>
                {SOCIAL_PLATFORMS.map((p) => <option key={p} value={p}>{SOCIAL_LABEL[p]}</option>)}
              </select>
              <input aria-label="Handle or URL" value={s.value} onChange={(e) => setList('socials', i, { value: e.target.value })} placeholder="@handle or profile URL" />
            </>
          )}
        />
        <Repeater
          title="Links (website, EPK, Linktree, video links…)"
          items={c.links}
          onAdd={() => addTo('links', { label: '', url: '' })}
          onRemove={(i) => removeFrom('links', i)}
          addLabel="Add link"
          render={(l, i) => (
            <>
              <input aria-label="Link label" value={l.label} onChange={(e) => setList('links', i, { label: e.target.value })} placeholder="Label, e.g. EPK" />
              <input aria-label="URL" type="url" value={l.url} onChange={(e) => setList('links', i, { url: e.target.value })} placeholder="https://" />
            </>
          )}
        />
      </section>}

      {show('places') && <section className={section ? '' : 'panel'} aria-labelledby="addr-h">
        <h2 id="addr-h" className={section ? 'sr-only' : ''}>Locations &amp; addresses</h2>
        <p className="small muted">
          The city places this contact on the map, so Tour Builder can find them within 80 miles of a tour stop.
          A street address is optional.
        </p>
        {c.addresses.map((a, i) => {
          const place = index && (a.city || a.region) ? lookupPlace(addressQuery(a), index) : null;
          return (
            <fieldset key={i} className="address">
              <legend className="sr-only">Address {i + 1}</legend>
              <div className="form-grid">
                <label className="field">
                  <span>Label</span>
                  <input value={a.label} onChange={(e) => setList('addresses', i, { label: e.target.value })} placeholder="Venue, Home, Office…" />
                </label>
                <label className="field span-2">
                  <span>Street</span>
                  <input value={a.street} onChange={(e) => setList('addresses', i, { street: e.target.value })} />
                </label>
                <label className="field">
                  <span>City</span>
                  <input value={a.city} onChange={(e) => setList('addresses', i, { city: e.target.value })} />
                </label>
                <label className="field">
                  <span>State / region</span>
                  <input value={a.region} onChange={(e) => setList('addresses', i, { region: e.target.value })} placeholder="TX" />
                </label>
                <label className="field">
                  <span>ZIP / postcode</span>
                  <input value={a.postal} onChange={(e) => setList('addresses', i, { postal: e.target.value })} />
                </label>
                <label className="field">
                  <span>Country</span>
                  <input value={a.country} onChange={(e) => setList('addresses', i, { country: e.target.value })} placeholder="US" />
                </label>
              </div>
              <div className="row between">
                {a.city ? (
                  <span className={`small ${place ? 'ok' : 'warn'}`} aria-live="polite">
                    {!index ? 'Loading city list…' : place ? `Located: ${place.label}` : 'City not recognised. Check spelling or add the state/country.'}
                  </span>
                ) : <span />}
                <button type="button" className="link-btn danger" onClick={() => removeFrom('addresses', i)}>Remove address</button>
              </div>
            </fieldset>
          );
        })}
        <button type="button" className="btn" onClick={() => addTo('addresses', blankAddress())}>Add location</button>
      </section>}

      {!section && (
      <MoreDetails collapsed={isNew}>
      <section className="panel" aria-labelledby="media-h">
        <h2 id="media-h">Photos &amp; videos</h2>
        <MediaSection media={c.media} onChange={onMedia} avatarId={c.avatarId} onAvatar={(avatarId) => set({ avatarId })} />
      </section>

      <section className="panel" aria-labelledby="notes-h">
        <h2 id="notes-h">Notes &amp; deadlines</h2>
        <NotesSection notes={c.notes} onChange={(notes) => set({ notes })} />
      </section>
      </MoreDetails>
      )}

      <div className={section ? 'row end' : 'row end action-dock'}>
        <button type="button" className="btn" onClick={cancel}>Cancel</button>
        <button type="submit" className="btn btn-primary">{section ? 'Save' : 'Save contact'}</button>
      </div>
    </form>
  );
}

// New contacts start with the essentials; photos and notes fold away until needed.
function MoreDetails({ collapsed, children }) {
  if (!collapsed) return <>{children}</>;
  return (
    <details className="more-details">
      <summary>More details: photos, videos, notes &amp; deadlines</summary>
      <div className="stack-lg">{children}</div>
    </details>
  );
}

function Repeater({ title, items, onAdd, onRemove, addLabel, render }) {
  return (
    <fieldset className="repeater">
      <legend>{title}</legend>
      {items.map((item, i) => (
        <div className="repeater-row" key={i}>
          {render(item, i)}
          <button type="button" className="icon-btn" onClick={() => onRemove(i)} aria-label={`Remove ${title.toLowerCase()} ${i + 1}`}>×</button>
        </div>
      ))}
      <button type="button" className="link-btn" onClick={onAdd}>+ {addLabel}</button>
    </fieldset>
  );
}

function LabelSelect({ value, options, onChange }) {
  const opts = options.includes(value) || !value ? options : [value, ...options];
  return (
    <select aria-label="Label" value={value} onChange={(e) => onChange(e.target.value)}>
      {opts.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}

// Fill empty fields from a scan; never overwrite what the user typed.
export function mergeScan(c, f, mediaItem) {
  const next = { ...c };
  if (!next.name && f.name) next.name = f.name;
  if (!next.company && f.company) next.company = f.company;
  if (!next.title && f.title) next.title = f.title;
  const addUnique = (list, items, key) => {
    const seen = new Set(list.map((x) => String(x[key]).toLowerCase()));
    return [...list, ...items.filter((x) => !seen.has(String(x[key]).toLowerCase()))];
  };
  next.phones = addUnique(c.phones.filter((p) => p.value), f.phones, 'value');
  next.emails = addUnique(c.emails.filter((p) => p.value), f.emails, 'value');
  next.socials = addUnique(c.socials.filter((p) => p.value), f.socials, 'value');
  next.links = addUnique(c.links.filter((p) => p.url), f.links, 'url');
  if (f.address && !c.addresses.some((a) => a.city)) {
    next.addresses = [{ label: 'Business card', ...blankAddress(), ...f.address }];
  }
  if (mediaItem) {
    next.media = [...c.media, mediaItem];
    next.cardMediaId = mediaItem.id;
  }
  return next;
}

function CardScanner({ onResult, autoOpen }) {
  const input = useRef(null);
  const button = useRef(null);
  const [state, setState] = useState({ status: 'idle', progress: 0, text: '' });
  const [camera, setCamera] = useState(false);
  const hasCamera = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

  // Browsers only open the camera from a real tap, so just put focus on the button.
  useEffect(() => {
    if (autoOpen) button.current?.focus();
  }, [autoOpen]);

  const run = async (file) => {
    if (!file) return;
    setState({ status: 'working', progress: 0, label: 'Preparing photo…', text: '' });
    try {
      const image = await downscaleImage(file, 2000, 0.9);
      const text = await recognizeCard(image, (m) => {
        if (m.status === 'recognizing text') setState((s) => ({ ...s, progress: m.progress, label: 'Reading the card…' }));
        else if (m.status) setState((s) => ({ ...s, label: 'Loading the card reader (first time only)…' }));
      });
      const fields = parseCardText(text);
      await onResult({ fields, image });
      setState({ status: 'done', progress: 1, text });
    } catch (err) {
      console.error(err);
      setState({ status: 'error', progress: 0, text: '', error: String(err?.message || err) });
    } finally {
      if (input.current) input.current.value = '';
    }
  };

  return (
    <section className="panel scanner" aria-labelledby="scan-h">
      <div className="row between wrap">
        <div>
          <h2 id="scan-h">Scan a business card</h2>
          <p className="small muted">
            Take a photo or pick one. The card is read on this device and fills in the empty fields below. Check
            them before saving.
          </p>
        </div>
        <div className="row wrap">
          {hasCamera && (
            <button ref={button} type="button" className="btn btn-primary" onClick={() => setCamera(true)} disabled={state.status === 'working'}>
              {state.status === 'working' ? 'Scanning…' : state.status === 'done' ? 'Scan another' : 'Scan with camera'}
            </button>
          )}
          <button ref={hasCamera ? undefined : button} type="button" className={hasCamera ? 'btn' : 'btn btn-primary'} onClick={() => input.current?.click()} disabled={state.status === 'working'}>
            {hasCamera ? 'Choose photo' : state.status === 'working' ? 'Scanning…' : 'Take or choose photo'}
          </button>
        </div>
        {camera && <LiveScanner onCapture={(f) => { setCamera(false); run(f); }} onClose={() => setCamera(false)} />}
        <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => run(e.target.files[0])} />
      </div>
      {state.status === 'working' && (
        <div role="status" className="stack">
          <span className="small">{state.label}</span>
          <progress max="1" value={state.progress || undefined} />
        </div>
      )}
      {state.status === 'done' && (
        <details>
          <summary className="small ok">Card read. Fields filled in, photo saved to Photos. Show the raw text</summary>
          <pre className="ocr-text">{state.text || '(no text found)'}</pre>
        </details>
      )}
      {state.status === 'error' && (
        <p className="alert danger" role="alert">
          Couldn't read that card ({state.error}). Try a sharper, well-lit photo, or type the details in.
        </p>
      )}
    </section>
  );
}
