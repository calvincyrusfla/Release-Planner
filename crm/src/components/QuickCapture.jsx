import { useEffect, useRef, useState } from 'react';
import { navigate, useCollection, useGazetteer } from '../lib/hooks.js';
import { put, saveMedia } from '../lib/db.js';
import { CONTACT_TYPES, emptyContact, uid, displayName } from '../lib/contacts.js';
import { lookupPlace } from '../lib/geo.js';
import { findExisting, buildIdentityIndex } from '../lib/importer.js';
import { parseCardText } from '../lib/cardParser.js';
import { recognizeCard } from '../lib/ocr.js';
import { downscaleImage } from '../lib/images.js';
import { takePhoto } from '../lib/handoff.js';
import { todayISO } from '../lib/dates.js';
import { toast } from '../ui/feedback.js';
import { haptic } from '../ui/haptics.js';

const blank = () => ({ name: '', type: 'promoter', phone: '', email: '', ig: '', city: '', note: '' });

// Phone-first: the six fields you can catch in a loud room, then save.
export default function QuickCapture() {
  const [f, setF] = useState(blank);
  const [card, setCard] = useState(null); // { image, status }
  const [error, setError] = useState('');
  const { index } = useGazetteer();
  const everyone = useCollection('contacts');
  const nameRef = useRef(null);
  const set = (patch) => setF((x) => ({ ...x, ...patch }));

  const readCard = async (file) => {
    setCard({ status: 'Reading the card…' });
    try {
      const image = await downscaleImage(file, 2000, 0.9);
      const text = await recognizeCard(image, () => {});
      const p = parseCardText(text);
      setF((x) => ({
        ...x,
        name: x.name || p.name || p.company || '',
        phone: x.phone || p.phones[0]?.value || '',
        email: x.email || p.emails[0]?.value || '',
        ig: x.ig || p.socials.find((s) => s.platform === 'instagram')?.value || '',
        city: x.city || [p.address?.city, p.address?.region].filter(Boolean).join(', '),
        company: p.company, title: p.title,
      }));
      setCard({ image, status: 'Card read. Check the details.' });
    } catch (err) {
      setCard({ status: `Couldn't read the card (${err.message || err}). Type the details in.` });
    }
  };

  useEffect(() => {
    const photo = takePhoto();
    if (photo) readCard(photo);
    else nameRef.current?.focus();
  }, []);

  const dupe = (() => {
    if (!everyone || !(f.name || f.email || f.phone)) return null;
    const draft = { ...emptyContact(), name: f.name, emails: f.email ? [{ value: f.email }] : [], phones: f.phone ? [{ value: f.phone }] : [] };
    return findExisting(draft, buildIdentityIndex(everyone));
  })();

  const save = async (next) => {
    if (!f.name.trim()) { setError('Add a name.'); nameRef.current?.focus(); return; }
    const c = emptyContact();
    c.name = f.name.trim();
    c.company = f.company || '';
    c.title = f.title || '';
    c.types = [f.type];
    if (f.phone.trim()) c.phones = [{ label: 'Mobile', value: f.phone.trim() }];
    if (f.email.trim()) c.emails = [{ label: 'Email', value: f.email.trim() }];
    if (f.ig.trim()) c.socials = [{ platform: 'instagram', value: f.ig.trim() }];
    if (f.city.trim()) {
      const [city, region = ''] = f.city.split(',').map((s) => s.trim());
      const place = index ? lookupPlace(f.city, index) : null;
      c.addresses = [{ label: '', street: '', city, region, postal: '', country: '',
        ...(place ? { lat: place.lat, lon: place.lon, placeLabel: place.label } : {}) }];
    }
    if (f.note.trim()) c.notes = [{ id: uid(), text: f.note.trim(), createdAt: new Date().toISOString(), date: todayISO(), kind: 'meeting' }];
    if (card?.image) {
      const m = await saveMedia(card.image, { name: 'Business card.jpg' });
      c.media = [m];
      c.cardMediaId = m.id;
    }
    await put('contacts', c);
    haptic();
    toast(`${displayName(c)} saved`, { action: { label: 'Open', run: () => navigate(`/contacts/${c.id}`) } });
    if (next === 'another') { setF(blank()); setCard(null); setError(''); nameRef.current?.focus(); }
    else if (next === 'more') navigate(`/contacts/${c.id}/edit`);
    else navigate(`/contacts/${c.id}`);
  };

  return (
    <form className="stack-lg quick" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
      <div className="page-head">
        <h1>Quick add</h1>
        <a className="btn btn-sm" href="#/contacts/new">Full form</a>
      </div>
      {card && <p className="small muted" role="status">{card.status}</p>}
      {error && <p className="alert danger" role="alert">{error}</p>}
      <div className="panel stack-lg">
        <label className="field"><span>Name</span>
          <input ref={nameRef} value={f.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" enterKeyHint="next" />
        </label>
        {dupe && (
          <p className="alert warn small">
            Looks like <a href={`#/contacts/${dupe.id}`}>{displayName(dupe)}</a> is already saved.
          </p>
        )}
        <fieldset><legend>Type</legend>
          <div className="seg">
            {CONTACT_TYPES.slice(0, 6).map((t) => (
              <button type="button" key={t.key} className="chip" aria-pressed={f.type === t.key} onClick={() => set({ type: t.key })}>{t.label}</button>
            ))}
          </div>
        </fieldset>
        <label className="field"><span>Phone</span><input type="tel" inputMode="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
        <label className="field"><span>Email</span><input type="email" inputMode="email" value={f.email} onChange={(e) => set({ email: e.target.value })} autoCapitalize="off" /></label>
        <label className="field"><span>Instagram</span><input value={f.ig} onChange={(e) => set({ ig: e.target.value })} placeholder="@handle" autoCapitalize="off" /></label>
        <label className="field"><span>City</span><input value={f.city} onChange={(e) => set({ city: e.target.value })} placeholder="Austin, TX" /></label>
        <label className="field"><span>Note</span><textarea value={f.note} onChange={(e) => set({ note: e.target.value })} rows={2} placeholder="Met at the warehouse show, wants a date in March" /></label>
      </div>
      <div className="action-dock">
        <button type="button" className="btn" onClick={() => save('more')}>More details</button>
        <button type="button" className="btn" onClick={() => save('another')}>Save &amp; add another</button>
        <button type="submit" className="btn btn-primary">Save</button>
      </div>
    </form>
  );
}
