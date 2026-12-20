import { putMany, put } from '../lib/db.js';
import { emptyContact, uid } from '../lib/contacts.js';
import { addDays, todayISO } from '../lib/dates.js';
import { toast } from '../ui/feedback.js';
import { Brand } from './common.jsx';

export function sampleData(today = todayISO()) {
  const place = (city, region, lat, lon) => ({ label: '', street: '', city, region, postal: '', country: 'US', lat, lon, placeLabel: `${city}, ${region}` });
  const now = new Date().toISOString();
  const promoter = {
    ...emptyContact(), name: 'Nova Reyes', company: 'Sample · Low End Society', title: 'Promoter',
    types: ['promoter'], tags: ['sample', 'bass', 'hip hop'],
    phones: [{ label: 'Mobile', value: '(512) 555-0199' }], emails: [{ label: 'Booking', value: 'nova@example.com' }],
    socials: [{ platform: 'instagram', value: '@lowend.atx' }],
    addresses: [place('Austin', 'TX', 30.2672, -97.7431)],
    notes: [{ id: uid('n_'), kind: 'note', text: 'Sample note: send the EP master and artwork', deadline: addDays(today, 5), done: false, createdAt: now }],
  };
  const homestay = {
    ...emptyContact(), name: 'Sam Okafor', company: 'Sample', types: ['homestay'], tags: ['sample'],
    addresses: [place('Waco', 'TX', 31.5493, -97.1467)], notes: [],
  };
  const tour = {
    id: uid('t_'), name: 'Sample tour', artist: 'Your artist', radius: 80, notes: 'Delete this sample tour any time.', createdAt: now,
    stops: [
      { id: uid('s_'), city: 'Austin, TX', date: addDays(today, 30), endDate: '', venue: '', ...place('Austin', 'TX', 30.2672, -97.7431) },
      { id: uid('s_'), city: 'Dallas, TX', date: addDays(today, 33), endDate: '', venue: '', ...place('Dallas', 'TX', 32.7767, -96.797) },
    ].map(({ label, street, region, postal, country, ...s }) => s),
  };
  return { contacts: [promoter, homestay], tour };
}

// First run: three ways in, plus a sample so the app never looks empty.
export default function Welcome({ onDismiss }) {
  const addSamples = async () => {
    const { contacts, tour } = sampleData();
    await putMany('contacts', contacts);
    await put('tours', tour);
    toast('Added a sample promoter, home stay and tour. They are tagged “sample” so they are easy to delete.');
    onDismiss();
  };
  return (
    <section className="welcome" aria-labelledby="welcome-h">
      <Brand href={null} />
      <h1 id="welcome-h" className="hello">Your label's people, in one place.</h1>
      <p className="welcome-lead">Artists, promoters, venues and home stays, ready on your phone at the show.</p>
      <ol className="welcome-steps">
        <li>
          <span className="step-n">1</span>
          <h2>Scan a card</h2>
          <p className="muted">Snap a business card and Grime Book fills in the contact.</p>
          <a className="btn btn-primary" href="#/contacts/new?scan=1">Scan a card</a>
        </li>
        <li>
          <span className="step-n">2</span>
          <h2>Bring your sheet</h2>
          <p className="muted">Import the contacts spreadsheet you already have, Excel or CSV.</p>
          <a className="btn" href="#/contacts/import">Import a spreadsheet</a>
        </li>
        <li>
          <span className="step-n">3</span>
          <h2>Plan a tour</h2>
          <p className="muted">Add cities and dates to see promoters and home stays within 80 miles.</p>
          <a className="btn" href="#/tours">Plan a tour</a>
        </li>
      </ol>
      <div className="row wrap center">
        <button type="button" className="btn" onClick={addSamples}>Show me with sample data</button>
        <button type="button" className="link-btn" onClick={onDismiss}>Skip</button>
      </div>
    </section>
  );
}
