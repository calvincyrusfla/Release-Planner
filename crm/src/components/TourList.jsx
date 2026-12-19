import { useState } from 'react';
import { useCollection, navigate } from '../lib/hooks.js';
import { put } from '../lib/db.js';
import { uid } from '../lib/contacts.js';
import { tourDateRange } from '../lib/tour.js';
import { formatDate, todayISO } from '../lib/dates.js';
import { Loading } from './common.jsx';

export default function TourList() {
  const tours = useCollection('tours');
  const [name, setName] = useState('');
  if (!tours) return <Loading />;
  const today = todayISO();

  const create = async (e) => {
    e.preventDefault();
    const tour = { id: uid('t_'), name: name.trim() || 'Untitled tour', artist: '', notes: '', stops: [], radius: 80, createdAt: new Date().toISOString() };
    await put('tours', tour);
    navigate(`/tours/${tour.id}`);
  };

  const sorted = [...tours].sort((a, b) => {
    const ra = tourDateRange(a)?.start || '9999';
    const rb = tourDateRange(b)?.start || '9999';
    return ra < rb ? -1 : 1;
  });

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Tour Builder</h1>
          <p className="muted">
            Add a tour's cities and dates, then find promoters, venues and home stays in your contacts within 80
            miles of each stop.
          </p>
        </div>
      </div>
      <form className="panel row wrap end" onSubmit={create}>
        <label className="field grow">
          <span>New tour name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Spring 2027 Texas run" />
        </label>
        <button type="submit" className="btn btn-primary">Create tour</button>
      </form>
      {sorted.length === 0 ? (
        <p className="muted">No tours yet.</p>
      ) : (
        <ul className="tour-list">
          {sorted.map((t) => {
            const r = tourDateRange(t);
            const past = r && r.end < today;
            return (
              <li key={t.id}>
                <a className={`tour-card ${past ? 'past' : ''}`} href={`#/tours/${t.id}`}>
                  <strong>{t.name}</strong>
                  {t.artist && <span className="small muted">{t.artist}</span>}
                  <span className="small">
                    {t.stops.length} {t.stops.length === 1 ? 'stop' : 'stops'}
                    {r && ` · ${formatDate(r.start, { month: 'short', day: 'numeric', year: 'numeric' })} – ${formatDate(r.end, { month: 'short', day: 'numeric', year: 'numeric' })}`}
                    {past && ' · finished'}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
