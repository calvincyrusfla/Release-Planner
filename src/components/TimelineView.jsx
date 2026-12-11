import { formatLong, offsetLabel, weekdayShort, formatShort } from '../lib/dates.js';
import { phaseLabel, sourceUrl, statusLabel } from '../lib/exporters.js';
import { RunwayBanner } from './Banner.jsx';
import Banner from './Banner.jsx';

const PILL_CLASS = { 'on-track': 'status-on-track', asap: 'status-asap', missed: 'status-missed' };

function TimelineItem({ item, today }) {
  const label = statusLabel(item, today);
  return (
    <li className="timeline-item" data-phase={item.phase}>
      <div className="timeline-date">
        <time dateTime={item.date}>
          {weekdayShort(item.date)} {formatShort(item.date)} {item.date.slice(0, 4)}
        </time>
        <span className="offset">{offsetLabel(item.offset)}</span>
      </div>
      <div className="timeline-body">
        <h3 className="timeline-title">{item.title}</h3>
        <div className="timeline-meta">
          <span className="phase-chip" data-phase={item.phase}>
            {phaseLabel(item.phase)}
          </span>
          <span className={`status-pill ${PILL_CLASS[item.status] || ''}`}>{label}</span>
        </div>
        <p>{item.description}</p>
        <p>
          <strong>How: </strong>
          {item.howTo}
        </p>
        <p className="timeline-meta">
          <span>
            Ideal <time dateTime={item.idealDate}>{formatLong(item.idealDate)}</time>
            {item.hardDeadline ? (
              <>
                {' · '}last safe day <time dateTime={item.hardDeadline}>{formatLong(item.hardDeadline)}</time>
              </>
            ) : (
              ' · no hard deadline'
            )}
          </span>
          <a href={sourceUrl(item.source)} target="_blank" rel="noopener noreferrer">
            Source: {item.source}
            <span className="visually-hidden"> (opens in new tab)</span>
          </a>
          {item.verified === false && <span className="unverified">(unverified)</span>}
        </p>
      </div>
    </li>
  );
}

export default function TimelineView({ result, today }) {
  if (!result || !result.runway) return null;
  const { items, runway, mode } = result;
  const after = items.filter((i) => i.offset >= 0);
  const before = items.filter((i) => i.offset < 0);
  return (
    <div>
      <RunwayBanner runway={runway} />
      {mode === 'pre-release' ? (
        <ol className="timeline">
          {items.map((it) => (
            <TimelineItem key={it.id} item={it} today={today} />
          ))}
        </ol>
      ) : (
        <>
          {mode === 'post-release' && (
            <Banner level="info" title="Post-release">
              <p>Only release-week and post-release steps are actionable. Earlier steps are kept below for the record.</p>
            </Banner>
          )}
          <h3>After release</h3>
          <ol className="timeline">
            {after.map((it) => (
              <TimelineItem key={it.id} item={it} today={today} />
            ))}
          </ol>
          <h3>Before release (for the record)</h3>
          <ol className="timeline">
            {before.map((it) => (
              <TimelineItem key={it.id} item={it} today={today} />
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
