import { useRecord, navigate } from '../lib/hooks.js';
import { update, deleteContactWithUndo } from '../lib/db.js';
import { toast } from '../ui/feedback.js';
import { displayName, socialUrl, safeUrl, SOCIAL_LABEL } from '../lib/contacts.js';
import { Avatar, Loading, Tags, TypeBadges } from './common.jsx';
import NotesSection from './NotesSection.jsx';
import MediaSection from './MediaSection.jsx';

export function mapUrl(a) {
  const q = [a.street, a.city, a.region, a.postal, a.country].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export default function ContactView({ id }) {
  const c = useRecord('contacts', id);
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

  return (
    <div className="stack-lg">
      <a href="#/contacts" className="small">← Contacts</a>
      <div className="profile-head">
        <Avatar contact={c} size={88} />
        <div className="profile-title">
          <h1>{displayName(c)}</h1>
          {(c.title || (c.name && c.company)) && (
            <p className="muted">{[c.title, c.name ? c.company : ''].filter(Boolean).join(' · ')}</p>
          )}
          <TypeBadges types={c.types} />
          <Tags tags={c.tags} />
        </div>
        <div className="row">
          <a className="btn" href={`#/contacts/${c.id}/edit`}>Edit</a>
          <button type="button" className="btn btn-danger" onClick={del}>Delete</button>
        </div>
      </div>

      <div className="grid-2">
        <div className="stack-lg">
          <section className="panel" aria-labelledby="info-h">
            <h2 id="info-h">Contact info</h2>
            {!hasInfo && <p className="muted">No phone, email or links yet. <a href={`#/contacts/${c.id}/edit`}>Add some</a>.</p>}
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
          </section>

          <section className="panel" aria-labelledby="loc-h">
            <h2 id="loc-h">Locations</h2>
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
                      {' · '}
                      <a href={mapUrl(a)} target="_blank" rel="noreferrer">Open in Maps</a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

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
