import { addDays, formatLong, formatShort, offsetLabel, weekday, weekdayShort } from '../lib/dates.js';
import { phaseLabel, sourceUrl } from '../lib/exporters.js';
import Banner from './Banner.jsx';

/** Group days into Monday-to-Sunday weeks; missing weekdays are null placeholders. */
function toWeeks(days) {
  const weeks = [];
  let cur = null;
  for (const d of days) {
    const mondayIdx = (weekday(d.date) + 6) % 7; // 0 = Monday
    const monday = addDays(d.date, -mondayIdx);
    if (!cur || cur.monday !== monday) {
      cur = { monday, slots: Array(7).fill(null) };
      weeks.push(cur);
    }
    cur.slots[mondayIdx] = d;
  }
  return weeks;
}

/** Stories suggestion per phase present in a week (shown once, not on every day). */
function storiesFor(week) {
  const seen = new Map();
  for (const d of week.slots) {
    if (!d || seen.has(d.phase)) continue;
    const text = d.stories || (d.rest ? d.idea : '');
    if (text) seen.set(d.phase, text);
  }
  return [...seen].map(([phase, text]) => ({ phase, text }));
}

function Day({ day, today, releaseDate, onCopy }) {
  const isToday = day.date === today;
  const isRelease = day.date === releaseDate;
  const cls = ['calendar-day', isToday && 'today', isRelease && 'release', day.rest && 'is-rest']
    .filter(Boolean)
    .join(' ');
  const flags = [isToday && 'Today', isRelease && 'Release day'].filter(Boolean);
  return (
    <article className={cls} data-phase={day.phase} aria-current={isToday ? 'date' : undefined}>
      <div className="calendar-when">
        <time className="calendar-date" dateTime={day.date}>
          {weekdayShort(day.date)} {formatShort(day.date)}
        </time>{' '}
        <span className="calendar-offset">{offsetLabel(day.offset)}</span>
        {flags.length > 0 && <span className="calendar-flag">{flags.join(' · ')}</span>}
      </div>
      <div className="calendar-body">
        <p className="calendar-meta">
          <span className="channel-tag">{day.channelLabel}</span> <span className="calendar-format">{day.format}</span>{' '}
          <span className="phase-chip" data-phase={day.phase}>
            {phaseLabel(day.phase)}
          </span>
          {day.rest && <span className="calendar-rest"> Rest day, Stories only</span>}
        </p>
        {!day.rest && <p className="calendar-idea">{day.idea}</p>}
        {day.caption && (
          <details className="calendar-caption">
            <summary>Caption</summary>
            <p className="copy-text">{day.caption}</p>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onCopy(day.caption, `caption for ${formatShort(day.date)}`)}
              aria-label={`Copy caption for ${formatLong(day.date)}`}
            >
              Copy caption
            </button>
          </details>
        )}
      </div>
    </article>
  );
}

export default function PromoCalendarView({ result, today, releaseDate, onCopy }) {
  if (!result) return null;
  if (result.ended || result.days.length === 0) {
    return (
      <div className="empty-state">
        <h3>The promo window has ended</h3>
        <p>
          The calendar runs from 6 weeks before release to 4 weeks after it. This release is past that window, so there is
          nothing left to schedule. Enter your next release date to plan it.
        </p>
      </div>
    );
  }
  const weeks = toWeeks(result.days);
  return (
    <div>
      {result.skippedBefore && (
        <Banner level="info" title="Starts today">
          <p>Days before {formatLong(result.skippedBefore)} are in the past and were skipped. The plan picks up from today.</p>
        </Banner>
      )}
      <p className="field-hint">
        One entry per day from R-42 to R+28. Rest days are Stories only. Cadence is based on{' '}
        <a href={sourceUrl('docs/social-promo-cadence.md')} target="_blank" rel="noopener noreferrer">
          docs/social-promo-cadence.md<span className="visually-hidden"> (opens in new tab)</span>
        </a>
        .
      </p>
      <div className="calendar">
        {weeks.map((w) => (
          <section className="calendar-week" key={w.monday} aria-label={`Week of ${formatLong(w.monday)}`}>
            <div className="calendar-week-label">
              <h3>Week of {formatShort(w.monday)}</h3>
              {storiesFor(w).map((st) => (
                <p className="field-hint" key={st.phase}>
                  {phaseLabel(st.phase)} Stories, every day: {st.text}
                </p>
              ))}
            </div>
            {w.slots.map((d, i) =>
              d ? (
                <Day key={d.date} day={d} today={today} releaseDate={releaseDate} onCopy={onCopy} />
              ) : (
                <div key={`empty-${i}`} className="calendar-day is-empty" aria-hidden="true" />
              ),
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
