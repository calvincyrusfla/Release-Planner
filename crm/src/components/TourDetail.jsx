import { lazy, Suspense, useMemo, useState } from 'react';
import { useCollection, useGazetteer, useRecord, navigate } from '../lib/hooks.js';
import { update, remove, put } from '../lib/db.js';
import { toast } from '../ui/feedback.js';
import { CONTACT_TYPES, displayName, uid } from '../lib/contacts.js';
import { lookupPlace } from '../lib/geo.js';
import { matchTour, sortStops, offDays, routeSuggestions, OUTREACH, outreachOf, outreachCounts, isFullyBooked } from '../lib/tour.js';
import { celebrate } from '../ui/celebrate.js';
import { parseTourLines } from '../lib/tourParse.js';
import { formatDate } from '../lib/dates.js';
import { Avatar, Chip, Loading, TypeBadges } from './common.jsx';
import PlaceInput from './PlaceInput.jsx';

const TourMap = lazy(() => import('./TourMap.jsx'));

const QUICK_TYPES = ['promoter', 'venue', 'homestay'];

export default function TourDetail({ id }) {
  const tour = useRecord('tours', id);
  const contacts = useCollection('contacts');
  const { index, error: gazError } = useGazetteer();
  const [types, setTypes] = useState(QUICK_TYPES);
  const [open, setOpen] = useState({});

  const results = useMemo(
    () => (tour && contacts ? matchTour(tour, contacts, { radiusMiles: Number(tour.radius) || 80, types }) : []),
    [tour, contacts, types],
  );

  if (tour === undefined || !contacts) return <Loading />;
  if (tour === null) return <p>Tour not found. <a href="#/tours">Back</a></p>;

  const save = (patch) => update('tours', tour.id, patch);
  const locate = (city) => (index ? lookupPlace(city, index) : null);
  const withPlace = (stop) => {
    const p = locate(stop.city);
    return p ? { ...stop, lat: p.lat, lon: p.lon, placeLabel: p.label } : { ...stop, lat: undefined, lon: undefined, placeLabel: undefined };
  };
  const saveStop = (stopId, patch) =>
    save((cur) => ({ stops: cur.stops.map((s) => (s.id === stopId ? withPlace({ ...s, ...patch }) : s)) }));
  const addStops = (stops) => save((cur) => ({ stops: [...cur.stops, ...stops.map((s) => withPlace({ id: uid('s_'), endDate: '', venue: '', notes: '', ...s }))] }));
  const delStop = (stopId) => save((cur) => ({ stops: cur.stops.filter((s) => s.id !== stopId) }));
  const delTour = async () => {
    const copy = tour;
    navigate('/tours');
    await remove('tours', copy.id);
    toast(`Deleted tour “${copy.name}”`, { undo: () => put('tours', copy) });
  };
  const setOutreach = (stopId, contactId, status) => {
    save((cur) => ({
      stops: cur.stops.map((s) => (s.id === stopId ? { ...s, outreach: { ...(s.outreach || {}), [contactId]: status } } : s)),
    }));
    if (status === 'confirmed') celebrate();
  };
  const copyEmails = async (stop, matches) => {
    const emails = matches
      .filter(({ contact }) => outreachOf(stop, contact.id) !== 'passed')
      .map(({ contact }) => contact.emails?.[0]?.value)
      .filter(Boolean);
    if (!emails.length) return toast('None of these contacts has an email address');
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      toast(`Copied ${emails.length} email address${emails.length > 1 ? 'es' : ''}`);
    } catch {
      toast("Couldn't copy. Your browser blocked the clipboard.");
    }
  };
  const toggleType = (k) => setTypes((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]));
  const radius = Number(tour.radius) || 80;
  const gaps = offDays(tour.stops);
  const along = gaps.flatMap((g) => routeSuggestions(g.after, g.before, contacts, { radiusMiles: radius, types }).map((x) => ({ ...x, gap: g })));
  const booked = isFullyBooked(tour.stops);
  const hasStops = tour.stops.length > 0;
  const stopsSection = (
      <section className="panel" aria-labelledby="stops-h">
        <h2 id="stops-h">Cities &amp; dates</h2>
        <StopTable stops={sortStops(tour.stops)} index={index} onSave={saveStop} onDelete={delStop} />
        <AddStop index={index} onAdd={(s) => addStops([s])} />
        <BulkAdd onAdd={addStops} />
      </section>
  );

  return (
    <div className="stack-lg">
      <a href="#/tours" className="small">← Tours</a>
      <div className="page-head">
        <div className="grow">
          <h1 className="sr-only">{tour.name}</h1>
          <label className="sr-only" htmlFor="tour-name">Tour name</label>
          <input id="tour-name" className="title-input" defaultValue={tour.name} onBlur={(e) => save({ name: e.target.value.trim() || 'Untitled tour' })} />
          <label className="field inline-field">
            <span>Artist(s)</span>
            <input defaultValue={tour.artist} onBlur={(e) => save({ artist: e.target.value })} placeholder="Who's touring" />
          </label>
        </div>
        {tour.stops.some((s) => typeof s.lat === 'number') && <a className="btn" href={`#/map?tour=${encodeURIComponent(tour.id)}`}>View on map</a>}
        <button type="button" className="btn btn-danger" onClick={delTour}>Delete tour</button>
      </div>
      {gazError && <p className="alert danger">The city list failed to load, so distances can't be worked out. Reload the page.</p>}

      {!hasStops && stopsSection}

      {tour.stops.some((s) => typeof s.lat === 'number') && (
        <Suspense fallback={<div className="sk" style={{ aspectRatio: '800 / 460' }} />}>
          <TourMap stops={sortStops(tour.stops)} matches={results} radius={radius} offRoute={along} />
        </Suspense>
      )}

      {booked ? (
        <p className="panel booked" role="status"><strong>Every night's booked.</strong> No free days between the first and last show. Nice work.</p>
      ) : gaps.length > 0 && (
        <section className="panel" aria-labelledby="gaps-h">
          <h2 id="gaps-h">Where can we add shows?</h2>
          <p className="small muted">Free days between shows, and contacts on the drive who could fill them.</p>
          <ul className="gap-list">
            {gaps.map((g) => {
              const near = along.filter((x) => x.gap === g);
              const from = (g.after.placeLabel || g.after.city).split(',')[0];
              const to = (g.before.placeLabel || g.before.city).split(',')[0];
              return (
                <li key={g.start}>
                  <div>
                    <strong>{g.days === 1 ? formatDate(g.start) : `${formatDate(g.start)} – ${formatDate(g.end)}`}</strong>
                    <span className="muted"> · {g.days} free day{g.days > 1 ? 's' : ''} between {from} and {to}</span>
                  </div>
                  {near.length ? (
                    <ul className="along">
                      {near.map(({ contact, address }) => (
                        <li key={contact.id}>
                          <a href={`#/contacts/${contact.id}`}>{displayName(contact)}</a>
                          <span className="small muted"> is in {address.placeLabel || address.city}, on the way. </span>
                          <TypeBadges types={contact.types} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="small muted">No {types.length ? 'matching ' : ''}contacts on the drive. Contacts near {from} or {to} are listed below.</p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="panel" aria-labelledby="match-h">
        <div className="row between wrap">
          <h2 id="match-h">Contacts near each stop</h2>
          <label className="inline">
            Within
            <input
              type="number"
              min="5"
              max="500"
              step="5"
              className="narrow"
              value={radius}
              onChange={(e) => save({ radius: Math.max(1, Math.min(500, Number(e.target.value) || 80)) })}
            />
            miles
          </label>
        </div>
        <div className="chips" role="group" aria-label="Contact types to include">
          {CONTACT_TYPES.map((t) => (
            <Chip key={t.key} active={types.includes(t.key)} onClick={() => toggleType(t.key)}>{t.label}</Chip>
          ))}
          <button type="button" className="link-btn" onClick={() => setTypes([])}>All types</button>
        </div>
        {results.length === 0 && <p className="muted">Add a stop above to see nearby contacts.</p>}
        <ol className="stop-results">
          {results.map(({ stop, matches }) => {
            const isOpen = open[stop.id] ?? true;
            return (
              <li key={stop.id} className="stop-result">
                <button type="button" className="stop-result-head" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [stop.id]: !isOpen }))}>
                  <span>
                    <strong>{stop.placeLabel || stop.city}</strong>
                    <span className="muted"> · {stop.date ? formatDate(stop.date) : 'no date'}{stop.endDate && stop.endDate !== stop.date ? ` – ${formatDate(stop.endDate)}` : ''}</span>
                  </span>
                  <span className={`pill ${matches?.length ? '' : 'pill-muted'}`}>
                    {matches === null ? 'city not found' : `${matches.length} nearby`}
                    {outreachCounts(stop).confirmed > 0 && ` · ${outreachCounts(stop).confirmed} confirmed`}
                  </span>
                </button>
                {isOpen && matches && (
                  matches.length === 0 ? (
                    <p className="small muted pad">
                      No {types.length ? 'matching ' : ''}contacts within {radius} miles. Try a larger radius or more types.
                    </p>
                  ) : (
                    <>
                    <div className="row end pad"><button type="button" className="btn btn-sm" onClick={() => copyEmails(stop, matches)}>Copy emails</button></div>
                    <ul className="match-list">
                      {matches.map(({ contact, miles, address }) => (
                        <li key={contact.id} className="match">
                          <Avatar contact={contact} size={36} />
                          <div className="grow">
                            <a href={`#/contacts/${contact.id}`}><strong>{displayName(contact)}</strong></a>
                            {contact.name && contact.company && <span className="small muted"> · {contact.company}</span>}
                            <div className="small muted">{address.placeLabel} · {Math.round(miles)} mi</div>
                            <TypeBadges types={contact.types} />
                          </div>
                          <div className="match-actions">
                            <label className="sr-only" htmlFor={`o-${stop.id}-${contact.id}`}>Outreach for {displayName(contact)}</label>
                            <select
                              id={`o-${stop.id}-${contact.id}`}
                              className={`outreach outreach-${outreachOf(stop, contact.id)}`}
                              value={outreachOf(stop, contact.id)}
                              onChange={(e) => setOutreach(stop.id, contact.id, e.target.value)}
                            >
                              {OUTREACH.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                            </select>
                            {contact.phones?.[0] && <a className="btn btn-sm" href={`tel:${contact.phones[0].value.replace(/[^\d+]/g, '')}`}>Call</a>}
                            {contact.emails?.[0] && (
                              <a className="btn btn-sm" href={`mailto:${contact.emails[0].value}?subject=${encodeURIComponent(`${tour.artist || tour.name} – ${stop.placeLabel || stop.city} ${stop.date || ''}`.trim())}`}>Email</a>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                    </>
                  )
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {hasStops && stopsSection}

      <section className="panel">
        <label className="field">
          <span>Tour notes</span>
          <textarea rows={4} defaultValue={tour.notes} onBlur={(e) => save({ notes: e.target.value })} placeholder="Routing ideas, guarantees, travel…" />
        </label>
      </section>
    </div>
  );
}

function StopTable({ stops, index, onSave, onDelete }) {
  if (!stops.length) return <p className="muted">No stops yet. Add a city and date below, or paste a list.</p>;
  return (
    <div className="table-wrap">
      <table className="stops">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Until (optional)</th>
            <th scope="col">City</th>
            <th scope="col">Venue / notes</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {stops.map((s) => (
            <tr key={s.id}>
              <td><input type="date" aria-label="Date" value={s.date || ''} onChange={(e) => onSave(s.id, { date: e.target.value })} /></td>
              <td><input type="date" aria-label="End date" value={s.endDate || ''} min={s.date} onChange={(e) => onSave(s.id, { endDate: e.target.value })} /></td>
              <td>
                <CityCell stop={s} index={index} onSave={(city) => onSave(s.id, { city })} />
              </td>
              <td><input aria-label="Venue or notes" defaultValue={s.venue} onBlur={(e) => onSave(s.id, { venue: e.target.value })} /></td>
              <td><button type="button" className="icon-btn" aria-label={`Remove ${s.city}`} onClick={() => onDelete(s.id)}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CityCell({ stop, index, onSave }) {
  const [value, setValue] = useState(stop.city);
  return (
    <div onBlur={() => value !== stop.city && onSave(value)}>
      <PlaceInput
        label={<span className="sr-only">City</span>}
        value={value}
        onChange={setValue}
        index={index}
        resolved={value === stop.city ? (typeof stop.lat === 'number' ? { label: stop.placeLabel } : null) : index && lookupPlace(value, index)}
      />
    </div>
  );
}

function AddStop({ index, onAdd }) {
  const [city, setCity] = useState('');
  const [date, setDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const resolved = index && city ? lookupPlace(city, index) : null;
  return (
    <form
      className="add-stop"
      onSubmit={(e) => {
        e.preventDefault();
        if (!city.trim()) return;
        onAdd({ city: city.trim(), date, endDate });
        setCity('');
        setEndDate('');
      }}
    >
      <PlaceInput label="City" value={city} onChange={setCity} index={index} resolved={resolved} required />
      <label className="field">
        <span>Date</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="field">
        <span>Until (optional)</span>
        <input type="date" value={endDate} min={date} onChange={(e) => setEndDate(e.target.value)} />
      </label>
      <button type="submit" className="btn btn-primary">Add stop</button>
    </form>
  );
}

function BulkAdd({ onAdd }) {
  const [text, setText] = useState('');
  const [errors, setErrors] = useState([]);
  return (
    <details className="bulk">
      <summary>Paste a list of dates and cities</summary>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const { stops, errors: errs } = parseTourLines(text);
          if (stops.length) onAdd(stops);
          setErrors(errs);
          setText(errs.join('\n'));
        }}
      >
        <label className="field">
          <span>One stop per line</span>
          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'2027-03-01 Austin, TX\n3/2/2027 San Antonio, TX\nMar 4 2027 Houston, TX'}
          />
        </label>
        {errors.length > 0 && (
          <p className="small warn" role="alert">
            {errors.length} line{errors.length > 1 ? 's' : ''} need a date and a city, left above for you to fix.
          </p>
        )}
        <div><button type="submit" className="btn">Add these stops</button></div>
      </form>
    </details>
  );
}
