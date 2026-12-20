import { useState } from 'react';
import { useRecord, navigate } from '../lib/hooks.js';
import { lastContacted } from '../lib/deadlines.js';
import { agoText, todayISO, toISODate } from '../lib/dates.js';
import ContactForm from './ContactForm.jsx';
import { update, deleteContactWithUndo } from '../lib/db.js';
import { toast } from '../ui/feedback.js';
import { displayName, socialUrl, safeUrl, SOCIAL_LABEL, primaryCity } from '../lib/contacts.js';
import { Avatar, Loading, Tags, TypeBadges } from './common.jsx';
import NotesSection from './NotesSection.jsx';
import MediaSection from './MediaSection.jsx';

export function mapUrl(a) {
  const q = [a.street, a.city, a.region, a.postal, a.country].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

const digits = (v) => v.replace(/[^\d+]/g, '');

function ActionBar({ c }) {
  const phone = c.phones?.[0]?.value;
  const email = c.emails?.[0]?.value;
  const ig = c.socials?.find((s) => s.platform === 'instagram');
  const place = c.addresses?.find((a) => a.city || a.street);
  const items = [
    phone && { label: 'Call', href: `tel:${digits(phone)}`, icon: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2' },
    phone && { label: 'Text', href: `sms:${digits(phone)}`, icon: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z' },
    email && { label: 'Email', href: `mailto:${email}`, icon: 'M3 6h18v12H3zM3 7l9 6 9-6' },
    ig && { label: 'Instagram', href: socialUrl('instagram', ig.value), icon: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.5 6.5h.01', external: true },
    place && { label: 'Maps', href: mapUrl(place), icon: 'M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', external: true },
  ].filter(Boolean);
  if (!items.length) return null;
  return (
    <nav className="action-bar" aria-label={`Contact ${displayName(c)}`}>
      {items.map((it) => (
        <a key={it.label} href={it.href} {...(it.external ? { target: '_blank', rel: 'noreferrer' } : {})}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={it.icon} /></svg>
          <span>{it.label}</span>
        </a>
      ))}
    </nav>
  );
}

function Section({ id, title, editing, onEdit, children, editor }) {
  return (
    <section className="panel" aria-labelledby={`${id}-h`}>
      <div className="row between">
        <h2 id={`${id}-h`}>{title}</h2>
        {onEdit && !editing && <button type="button" className="link-btn" onClick={onEdit} aria-label={`Edit ${title.toLowerCase()}`}>Edit</button>}
      </div>
      {editing ? editor : children}
    </section>
  );
}

export default function ContactView({ id }) {
  const c = useRecord('contacts', id);
  const [editing, setEditing] = useState(null);
  if (c === undefined) return <Loading />;
  if (c === null) {
    return (
      <div className="empty">
        <h1>Contact not found</h1>
        <a href="#/contacts">Back to contacts</a>
      </div>
    );
  }

  const save = (patch) => update('contacts', c.id, patch);
  const del = async () => {
    navigate('/contacts');
    await deleteContactWithUndo(c, { toast, label: displayName(c) });
  };

  const hasInfo = c.phones?.length || c.emails?.length || c.socials?.length || c.links?.length;
  const editor = (section) => <ContactForm id={c.id} section={section} onDone={() => setEditing(null)} key={section} />;
  const last = lastContacted(c);
  const city = primaryCity(c);

  return (
    <div className="stack-lg">
      <a href="#/contacts" className="small">← Contacts</a>
      <header className="profile-hero">
        <Avatar contact={c} size={112} />
        <div className="profile-title">
          {editing === 'basics' ? editor('basics') : (
            <>
              <h1 className="profile-name">{displayName(c)}</h1>
              {(c.title || (c.name && c.company) || city) && (
                <p className="profile-sub">{[c.title, c.name ? c.company : '', city].filter(Boolean).join(' · ')}</p>
              )}
              <TypeBadges types={c.types} />
              <Tags tags={c.tags} />
              <p className="small muted last-contacted">
                {last
                  ? `Last ${{ call: 'called', text: 'texted', email: 'emailed', meeting: 'met' }[last.kind]} ${agoText(toISODate(new Date(last.createdAt)), todayISO())}${last.by ? ` by ${last.by.split('@')[0]}` : ''}`
                  : 'No calls or meetings logged yet'}
              </p>
            </>
          )}
        </div>
        <div className="row profile-tools">
          {editing !== 'basics' && <button type="button" className="btn btn-sm" onClick={() => setEditing('basics')}>Edit name &amp; tags</button>}
          <a className="btn btn-sm" href={`#/contacts/${c.id}/edit`}>Edit all</a>
          <button type="button" className="btn btn-sm btn-danger" onClick={del}>Delete</button>
        </div>
      </header>
      <ActionBar c={c} />

      <div className="grid-2">
        <div className="stack-lg">
          <Section id="info" title="Contact info" editing={editing === 'reach'} onEdit={() => setEditing('reach')} editor={editor('reach')}>
            {!hasInfo && <p className="muted">No phone, email or links yet. <button type="button" className="link-btn" onClick={() => setEditing('reach')}>Add some</button></p>}
            <dl className="info">
              {c.phones?.map((p, i) => (
                <div key={`p${i}`}>
                  <dt>{p.label || 'Phone'}</dt>
                  <dd><a href={`tel:${p.value.replace(/[^\d+]/g, '')}`}>{p.value}</a></dd>
                </div>
              ))}
              {c.emails?.map((e, i) => (
                <div key={`e${i}`}>
                  <dt>{e.label || 'Email'}</dt>
                  <dd><a href={`mailto:${e.value}`}>{e.value}</a></dd>
                </div>
              ))}
              {c.socials?.map((s, i) => {
                const url = socialUrl(s.platform, s.value);
                return (
                  <div key={`s${i}`}>
                    <dt>{SOCIAL_LABEL[s.platform] || s.platform}</dt>
                    <dd>{url ? <a href={url} target="_blank" rel="noreferrer">{s.value}</a> : s.value}</dd>
                  </div>
                );
              })}
              {c.links?.map((l, i) => {
                const url = safeUrl(l.url);
                return (
                  <div key={`l${i}`}>
                    <dt>{l.label || 'Link'}</dt>
                    <dd>{url ? <a href={url} target="_blank" rel="noreferrer">{l.url}</a> : l.url}</dd>
                  </div>
                );
              })}
            </dl>
          </Section>

          <Section id="loc" title="Locations" editing={editing === 'places'} onEdit={() => setEditing('places')} editor={editor('places')}>
            {!c.addresses?.length ? (
              <p className="muted">
                No location yet. Add a city so this contact shows up in Tour Builder searches.
              </p>
            ) : (
              <ul className="plain-list">
                {c.addresses.map((a, i) => (
                  <li key={i}>
                    <div className="small muted">{a.label || 'Address'}</div>
                    {a.street && <div>{a.street}</div>}
                    <div>{[a.city, a.region, a.postal, a.country].filter(Boolean).join(', ')}</div>
                    <div className="small">
                      {typeof a.lat === 'number' ? (
                        <span className="ok">On the map as {a.placeLabel}</span>
                      ) : (
                        <span className="warn">City not recognised, so Tour Builder can't find this contact</span>
                      )}
                      {typeof a.lat === 'number' && <>{' · '}<a href={`#/map?contact=${encodeURIComponent(c.id)}`}>Show on map</a></>}
                      {' · '}
                      <a href={mapUrl(a)} target="_blank" rel="noreferrer">Open in Maps</a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <section className="panel" aria-labelledby="media-h">
            <h2 id="media-h">Photos &amp; videos</h2>
            <MediaSection
              media={c.media}
              onChange={(media) => save({ media })}
              onRestore={(m) => save((cur) => ({ media: [...cur.media.filter((x) => x.id !== m.id), m] }))}
              avatarId={c.avatarId}
              onAvatar={(avatarId) => save({ avatarId })}
            />
          </section>
        </div>

        <section className="panel" aria-labelledby="notes-h">
          <h2 id="notes-h">Notes &amp; deadlines</h2>
          <NotesSection
            notes={c.notes}
            onChange={(notes) => save({ notes })}
            onRestore={(note) => save((cur) => ({ notes: [note, ...cur.notes.filter((n) => n.id !== note.id)] }))}
          />
        </section>
      </div>
    </div>
  );
}
