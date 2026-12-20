import { toast } from '../ui/feedback.js';
import { useMemo, useState } from 'react';
import { haptic } from '../ui/haptics.js';
import { todayBrief, greeting } from '../lib/brief.js';
import { calendarEvents, buildIcs } from '../lib/ics.js';
import { download } from '../lib/download.js';
import { snoozeDate } from '../lib/deadlines.js';
import { SnoozeMenu } from './NotesSection.jsx';
import { TYPE_LABEL } from '../lib/contacts.js';
import { useCollection } from '../lib/hooks.js';
import { update } from '../lib/db.js';
import { todayISO, formatDate, relativeDays, daysBetween } from '../lib/dates.js';
import { collectDeadlines, groupDeadlines, BUCKETS } from '../lib/deadlines.js';
import { upcomingStops } from '../lib/tour.js';
import { displayName, CONTACT_TYPES } from '../lib/contacts.js';
import { Avatar, Loading } from './common.jsx';
import SearchBox from './SearchBox.jsx';
import Welcome from './Welcome.jsx';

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

export async function snoozeNote(contact, note, choice, today) {
  const next = choice.length === 10 ? choice : snoozeDate(note.deadline, today, choice);
  await update('contacts', contact.id, (cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, deadline: next } : n)) }));
  toast(`Moved to ${formatDate(next)}`, {
    undo: () => update('contacts', contact.id, (cur) => ({ notes: cur.notes.map((n) => (n.id === note.id ? { ...n, deadline: note.deadline } : n)) })),
  });
}

function DeadlineItem({ contact, note, date, today }) {
  const [leaving, setLeaving] = useState(false);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return (
    <li className={`deadline ${leaving ? 'leaving' : ''}`}>
      <input
        type="checkbox"
        aria-label={`Mark "${note.text || 'deadline'}" done`}
        checked={leaving || !!note.done}
        onChange={() => {
          haptic();
          if (reduce) return toggleNoteDone(contact, note.id);
          setLeaving(true);
          setTimeout(() => toggleNoteDone(contact, note.id), 260);
        }}
      />
      <div className="deadline-body">
        <div className="deadline-date">
          <strong>{formatDate(date)}</strong>{' '}
          <span className={daysBetween(today, date) < 0 ? 'danger' : 'muted'}>{relativeDays(date, today)}</span>
        </div>
        <div className="deadline-text">{note.text || <em className="muted">No details</em>}</div>
        <div className="row between wrap">
          <a href={`#/contacts/${contact.id}`} className="small">{displayName(contact)}</a>
          <SnoozeMenu onPick={(choice) => snoozeNote(contact, note, choice, today)} />
        </div>
      </div>
    </li>
  );
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const cityName = (s) => (s.placeLabel || s.city || '').split(',')[0];

export default function Dashboard() {
  const contacts = useCollection('contacts');
  const tours = useCollection('tours');
  const lists = useCollection('lists');
  const today = todayISO();
  const [welcomed, setWelcomed] = useState(() => localStorage.getItem('gb-welcomed') === '1');

  const groups = useMemo(
    () => (contacts ? groupDeadlines(collectDeadlines(contacts), today) : null),
    [contacts, today],
  );
  const brief = useMemo(() => (contacts && tours ? todayBrief(contacts, tours, today) : null), [contacts, tours, today]);

  if (!contacts || !tours) return <Loading />;
  if (!welcomed && contacts.length === 0 && tours.length === 0) {
    return <Welcome onDismiss={() => { localStorage.setItem('gb-welcomed', '1'); setWelcomed(true); }} />;
  }

  const counts = Object.fromEntries(CONTACT_TYPES.map((t) => [t.key, 0]));
  for (const c of contacts) for (const t of c.types || []) counts[t] = (counts[t] || 0) + 1;
  const openCount = BUCKETS.reduce((n, b) => n + groups[b.key].length, 0);
  const stops = upcomingStops(tours, today, 8);
  const recent = [...contacts].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 5);
  const { focus, nextStop, pitches, digest } = brief;
  const exportCalendar = () => {
    const events = calendarEvents(contacts, tours);
    download(`grime-book-calendar-${today}.ics`, buildIcs(events), 'text/calendar');
    toast(`Calendar file with ${plural(events.length, 'date')} downloaded. Open it to add them to your calendar.`);
  };

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <p className="eyebrow">{formatDate(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1 className="hello">{greeting()}.</h1>
        </div>
        <div className="row">
          <a className="btn" href="#/contacts/new?scan=1">Scan a card</a>
          <a className="btn btn-primary" href="#/quick">Add contact</a>
        </div>
      </div>

      <section className="today" aria-labelledby="today-h">
        <h2 id="today-h" className="today-title">What needs you today</h2>
        <div className="today-grid">
          <div className="today-card">
            <h3>Deadlines</h3>
            {focus.length === 0 ? (
              <p className="muted">{openCount ? `Nothing due this week. Next: ${formatDate(collectDeadlines(contacts)[0].date)}.` : 'Nothing due. Add a deadline to any note, like a release date.'}</p>
            ) : (
              <>
                <p className="big-number">{focus.length}<span> due this week{groups.overdue.length ? `, ${groups.overdue.length} overdue` : ''}</span></p>
                <ul className="deadline-list">
                  {focus.slice(0, 3).map((d) => <DeadlineItem key={`${d.contact.id}-${d.note.id}`} {...d} today={today} />)}
                </ul>
              </>
            )}
          </div>
          <div className="today-card">
            <h3>Next show</h3>
            {nextStop ? (
              <>
                <p className="big-number">{nextStop.days === 0 ? 'Tonight' : `${nextStop.days}`}<span>{nextStop.days === 0 ? '' : nextStop.days === 1 ? ' day' : ' days'}</span></p>
                <p>
                  <a href={`#/tours/${nextStop.tour.id}`}><strong>{cityName(nextStop.stop)}</strong></a>
                  <span className="muted"> · {formatDate(nextStop.stop.date)} · {nextStop.tour.name}</span>
                </p>
                <p className="small muted">
                  {plural(nextStop.nearby, 'contact')} nearby{nextStop.confirmed ? `, ${nextStop.confirmed} confirmed` : ''}{nextStop.contacted ? `, ${nextStop.contacted} waiting to hear back` : ''}.
                </p>
              </>
            ) : (
              <p className="muted">No shows booked. <a href="#/tours">Plan a tour</a> and Grime Book finds promoters and home stays near every stop.</p>
            )}
          </div>
          <div className="today-card">
            <h3>Who to call</h3>
            {pitches.length ? (
              <ul className="pitch-list">
                {pitches.map(({ contact, miles, stop, tour }) => (
                  <li key={contact.id}>
                    <Avatar contact={contact} size={36} />
                    <p>
                      <a href={`#/contacts/${contact.id}`}><strong>{displayName(contact).split(' ')[0]}</strong></a>
                      {miles < 10 ? ` is in ${cityName(stop)}` : ` is ${Math.round(miles)} miles from ${cityName(stop)}`}
                      {' '}({(TYPE_LABEL[contact.types[0]] || '').toLowerCase()}). <a href={`#/tours/${tour.id}`}>Pitch a date?</a>
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">{nextStop ? `Everyone near ${cityName(nextStop.stop)} has been contacted.` : 'Promoters near your next show will show up here.'}</p>
            )}
          </div>
        </div>
      </section>

      <SearchBox contacts={contacts} />

      {lists && lists.length > 0 && (
        <nav className="chips" aria-label="Saved searches">
          <span className="small muted">Saved searches</span>
          {lists.map((l) => (
            <a key={l.id} className="chip" href={`#/contacts?${new URLSearchParams({ ...(l.q ? { q: l.q } : {}), ...(l.tag ? { tag: l.tag } : {}), ...(l.types?.length ? { type: l.types.join(',') } : {}) })}`}>{l.name}</a>
          ))}
        </nav>
      )}

      <p className="digest" aria-label="This week">
        <strong>This week:</strong> {plural(digest.newContacts, 'new contact')}, {plural(digest.deadlinesThisWeek, 'deadline')} coming up
        {digest.bestCity ? <>, and <a href={`#/contacts?q=${encodeURIComponent(digest.bestCity.city.split(',')[0])}`}>{digest.bestCity.city.split(',')[0]}</a> is your best-connected city ({digest.bestCity.count} contacts)</> : ''}.
      </p>

      <div className="grid-2">
        <section className="panel" aria-labelledby="dl-h">
          <div className="row between wrap">
            <h2 id="dl-h">All open deadlines <span className="count">{openCount}</span></h2>
            {(openCount > 0 || stops.length > 0) && (
              <button type="button" className="btn btn-sm" onClick={exportCalendar} title="Downloads a calendar file with open deadlines and tour dates">Add to calendar</button>
            )}
          </div>
          {openCount === 0 ? (
            <p className="muted">No open deadlines. Add a note with a deadline date on any contact, such as a release date you agreed with an artist.</p>
          ) : (
            BUCKETS.filter((b) => groups[b.key].length).map((b) => (
              <div key={b.key} className={`bucket bucket-${b.key}`}>
                <h3>{b.label} <span className="count">{groups[b.key].length}</span></h3>
                <ul className="deadline-list">
                  {groups[b.key].map((d) => <DeadlineItem key={`${d.contact.id}-${d.note.id}`} {...d} today={today} />)}
                </ul>
              </div>
            ))
          )}
        </section>

        <div className="stack-lg">
          <section className="panel" aria-labelledby="tour-h">
            <h2 id="tour-h">Upcoming shows</h2>
            {stops.length === 0 ? (
              <p className="muted">No upcoming shows. <a href="#/tours">Build a tour</a> to find promoters, venues and home stays near each city.</p>
            ) : (
              <ul className="plain-list">
                {stops.map(({ tour, stop }) => (
                  <li key={stop.id}>
                    <a href={`#/tours/${tour.id}`}>
                      <strong>{formatDate(stop.date, { month: 'short', day: 'numeric', year: 'numeric' })}</strong> · {stop.placeLabel || stop.city}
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
              <p className="muted">Your contact book is empty. <a href="#/quick">Add your first contact</a> or scan a business card.</p>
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

      <section aria-label="Totals" className="stats">
        <Stat label="Contacts" value={contacts.length} href="#/contacts" />
        <Stat label="Promoters" value={counts.promoter} href="#/contacts?type=promoter" />
        <Stat label="Venues" value={counts.venue} href="#/contacts?type=venue" />
        <Stat label="Home stays" value={counts.homestay} href="#/contacts?type=homestay" />
        <Stat label="Artists" value={counts.artist} href="#/contacts?type=artist" />
      </section>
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
