import { RESOURCE_GROUPS } from '../data/resources.js';
import { MILESTONES, DISTRIBUTOR_LEAD_TIMES, RUNWAY_MESSAGES_SOURCE, MISSED_ADVICE_SOURCE } from '../data/timelineRules.js';
import { PROMO_PHASES, FIXED_DAYS, PROMO_SOURCE } from '../data/promoRules.js';
import { LIMITS } from '../data/templates.js';
import { sourceUrl } from '../lib/exporters.js';

/** Every `source` path used by the rules data, linked to the file on GitHub. */
function ruleSources() {
  const all = [
    ...MILESTONES.map((m) => m.source),
    ...Object.values(DISTRIBUTOR_LEAD_TIMES).map((d) => d.source),
    ...PROMO_PHASES.map((p) => p.source),
    ...FIXED_DAYS.map((f) => f.source),
    ...Object.values(LIMITS).map((l) => l.source),
    RUNWAY_MESSAGES_SOURCE,
    MISSED_ADVICE_SOURCE,
    PROMO_SOURCE,
  ].filter(Boolean);
  return [...new Set(all)].sort();
}

const isUnverified = (note) => /unverified/i.test(note || '');

function ExtLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="visually-hidden"> (opens in new tab)</span>
    </a>
  );
}

export default function ResourcesPage() {
  const sources = ruleSources();
  return (
    <div className="resources">
      <h2>Resources</h2>
      <p>
        Every rule, lead time and character limit in this app comes from the research notes and pages below. Figures
        marked <span className="unverified">(unverified)</span> are not confirmed on an official page: the Spotify pitch
        limit of 500 characters, Believe's 35/21-day lead time and Amazon Music's 1,000-character pitch.
      </p>
      <p>
        <a href="#/">Back to the planner</a>
      </p>

      <section className="resource-group" aria-labelledby="rg-rules">
        <h2 id="rg-rules">Research notes behind the rules</h2>
        <p className="resource-note">The docs each timeline step, promo phase and limit cites, on GitHub.</p>
        <ul>
          {sources.map((s) => (
            <li key={s}>
              <ExtLink href={s.endsWith('/') ? sourceUrl(s).replace('/blob/', '/tree/') : sourceUrl(s)}>{s}</ExtLink>
            </li>
          ))}
        </ul>
      </section>

      {RESOURCE_GROUPS.map((g) => (
        <section className="resource-group" key={g.id} aria-labelledby={`rg-${g.id}`}>
          <h2 id={`rg-${g.id}`}>{g.title}</h2>
          {g.description && <p className="resource-note">{g.description}</p>}
          <ul>
            {g.links.map((l) => (
              <li key={l.url}>
                <ExtLink href={l.url}>{l.label}</ExtLink>
                {l.note && (
                  <span className={isUnverified(l.note) ? 'unverified' : 'resource-note'}>
                    {' '}
                    {isUnverified(l.note) && !/^\(unverified\)/.test(l.note) ? `(unverified) ${l.note}` : l.note}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
