import { toast } from '../ui/feedback.js';
import { useMemo } from 'react';
import { useCollection } from '../lib/hooks.js';
import { update } from '../lib/db.js';
import { todayISO, formatDate, relativeDays, daysBetween } from '../lib/dates.js';
import { collectDeadlines, groupDeadlines, BUCKETS } from '../lib/deadlines.js';
import { upcomingStops } from '../lib/tour.js';
import { displayName, CONTACT_TYPES } from '../lib/contacts.js';
import { Avatar, Loading } from './common.jsx';
import SearchBox from './SearchBox.jsx';

export async function setNoteDone(contactId, noteId, done) {
  await update('contacts', contactId, (cur) => ({
    notes: cur.notes.map((n) => (n.id === noteId ? { ...n, done } : n)),
  }));
}

export async function toggleNoteDone(contact, noteId) {
  const note = contact.notes.find((n) => n.id === noteId);
  const done = !note?.done;
  await setNoteDone(contact.id, noteId, done);
  if (done) toast('Deadline done', { undo: () => setNoteDone(contact.id, noteId, false) });
}

export default function Dashboard() {
  const contacts = useCollection('contacts');
  const tours = useCollection('tours');
  const today = todayISO();

  const groups = useMemo(
    () => (contacts ? groupDeadlines(collectDeadlines(contacts), today) : null),
    [contacts, today],
  );

  if (!contacts || !tours) return <Loading />;

  const counts = Object.fromEntries(CONTACT_TYPES.map((t) => [t.key, 0]));
  for (const c of contacts) for (const t of c.types || []) counts[t] = (counts[t] || 0) + 1;
  const openCount = BUCKETS.reduce((n, b) => n + groups[b.key].length, 0);
  const stops = upcomingStops(tours, today, 8);
  const recent = [...contacts].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 5);

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">{formatDate(today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <div className="row">
          <a className="btn" href="#/contacts/new?scan=1">Scan a card</a>
          <a className="btn btn-primary" href="#/contacts/new">Add contact</a>
        </div>
      </div>

      <SearchBox contacts={contacts} />

      <section aria-label="Totals" className="stats">
        <Stat label="Contacts" value={contacts.length} href="#/contacts" />
        <Stat label="Promoters" value={counts.promoter} href="#/contacts?type=promoter" />
        <Stat label="Venues" value={counts.venue} href="#/contacts?type=venue" />
        <Stat label="Home stays" value={counts.homestay} href="#/contacts?type=homestay" />
        <Stat label="Artists" value={counts.artist} href="#/contacts?type=artist" />
        <Stat
          label="Open deadlines"
          value={openCount}
          tone={groups.overdue.length ? 'danger' : undefined}
          note={groups.overdue.length ? `${groups.overdue.length} overdue` : undefined}
        />
      </section>

      <div className="grid-2">
        <section className="panel" aria-labelledby="dl-h">
          <h2 id="dl-h">Upcoming deadlines</h2>
          {openCount === 0 ? (
            <p className="muted">
              No open deadlines. Add a note with a deadline date on any contact, such as a release date you agreed
              with an artist.
            </p>
          ) : (
            BUCKETS.filter((b) => groups[b.key].length).map((b) => (
              <div key={b.key} className={`bucket bucket-${b.key}`}>
                <h3>
                  {b.label} <span className="count">{groups[b.key].length}</span>
                </h3>
                <ul className="deadline-list">
                  {groups[b.key].map(({ contact, note, date }) => (
                    <li key={`${contact.id}-${note.id}`} className="deadline">
                      <input
                        type="checkbox"
                        aria-label={`Mark "${note.text || 'deadline'}" done`}
                        checked={!!note.done}
                        onChange={() => toggleNoteDone(contact, note.id)}
                      />
                      <div className="deadline-body">
                        <div className="deadline-date">
                          <strong>{formatDate(date)}</strong>{' '}
                          <span className={daysBetween(today, date) < 0 ? 'danger' : 'muted'}>
                            {relativeDays(date, today)}
                          </span>
                        </div>
                        <div className="deadline-text">{note.text || <em className="muted">No details</em>}</div>
                        <a href={`#/contacts/${contact.id}`} className="small">{displayName(contact)}</a>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>

        <div className="stack-lg">
          <section className="panel" aria-labelledby="tour-h">
            <h2 id="tour-h">Upcoming tour dates</h2>
            {stops.length === 0 ? (
              <p className="muted">
                No upcoming tour dates. <a href="#/tours">Build a tour</a> to find promoters, venues and home stays
                near each city.
              </p>
            ) : (
              <ul className="plain-list">
                {stops.map(({ tour, stop }) => (
                  <li key={stop.id}>
                    <a href={`#/tours/${tour.id}`}>
                      <strong>{formatDate(stop.date, { month: 'short', day: 'numeric', year: 'numeric' })}</strong>{' '}
                      · {stop.placeLabel || stop.city}
                    </a>
                    <div className="small muted">{tour.name}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel" aria-labelledby="recent-h">
            <h2 id="recent-h">Recently added</h2>
            {recent.length === 0 ? (
              <p className="muted">
                Your contact book is empty. <a href="#/contacts/new">Add your first contact</a> or scan a business
                card.
              </p>
            ) : (
              <ul className="plain-list">
                {recent.map((c) => (
                  <li key={c.id} className="row">
                    <Avatar contact={c} size={32} />
                    <a href={`#/contacts/${c.id}`}>{displayName(c)}</a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, href, tone, note }) {
  const inner = (
    <>
      <span className={`stat-value ${tone || ''}`}>{value}</span>
      <span className="stat-label">{label}</span>
      {note && <span className={`stat-note ${tone || ''}`}>{note}</span>}
    </>
  );
  return href ? (
    <a className="stat" href={href}>{inner}</a>
  ) : (
    <div className="stat">{inner}</div>
  );
}
