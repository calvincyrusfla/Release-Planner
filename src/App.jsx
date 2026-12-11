import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import TrackForm from './components/TrackForm.jsx';
import Tabs from './components/Tabs.jsx';
import ActionBar from './components/ActionBar.jsx';
import TimelineView from './components/TimelineView.jsx';
import PitchCopyView from './components/PitchCopyView.jsx';
import PromoCalendarView from './components/PromoCalendarView.jsx';
import ResourcesPage from './components/ResourcesPage.jsx';
import EthicsWarning from './components/EthicsWarning.jsx';
import Footer from './components/Footer.jsx';
import { EMPTY_TRACK, EXAMPLE_TRACK, normalizeTrack, validateTrack } from './lib/validate.js';
import { addDays, formatLong, todayISO, weekday } from './lib/dates.js';
import { buildTimeline } from './lib/timeline.js';
import { buildPromo } from './lib/promo.js';
import { buildCopy } from './lib/copy.js';
import { toICS } from './lib/ics.js';
import { findEthicsIssues } from './lib/ethics.js';
import {
  copyToClipboard,
  copyToMarkdown,
  copyToText,
  download,
  fileName,
  promoToEvents,
  promoToMarkdown,
  promoToText,
  timelineToEvents,
  timelineToMarkdown,
  timelineToText,
} from './lib/exporters.js';
import { CAPTIONS } from './data/templates.js';

const KEYS = { form: 'rpg.form.v1', generated: 'rpg.generated.v1', edits: 'rpg.edits.v1' };
const FREE_TEXT = ['artist', 'title', 'genre', 'key', 'mood', 'label', 'playlists'];
const MIME = { md: 'text/markdown;charset=utf-8', txt: 'text/plain;charset=utf-8', ics: 'text/calendar;charset=utf-8' };

function load(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function save(key, value) {
  try {
    if (value === null || value === undefined) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the app still works without saving */
  }
}

const routeFromHash = () => (window.location.hash === '#/resources' ? 'resources' : 'planner');
const signature = (t) => JSON.stringify(t);

/** First Friday on or after `iso`. */
function fridayOnOrAfter(iso) {
  return addDays(iso, (5 - weekday(iso) + 7) % 7);
}

export default function App() {
  const [route, setRoute] = useState(routeFromHash);
  const [today] = useState(() => todayISO());
  const [form, setForm] = useState(() => ({ ...EMPTY_TRACK, ...(load(KEYS.form) || {}) }));
  const [errors, setErrors] = useState({});
  const [track, setTrack] = useState(() => {
    const saved = load(KEYS.generated);
    return saved && validateTrack(saved).valid ? normalizeTrack(saved) : null;
  });
  const [edits, setEdits] = useState(() => {
    const saved = load(KEYS.edits);
    const gen = load(KEYS.generated);
    return saved && gen && saved.sig === signature(normalizeTrack(gen)) ? saved.texts || {} : {};
  });
  const [tab, setTab] = useState('timeline');
  const [live, setLive] = useState('');
  const resultsHeading = useRef(null);
  const liveTimer = useRef(null);

  useEffect(() => {
    const onHash = () => {
      setRoute(routeFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => save(KEYS.form, form), [form]);
  useEffect(() => {
    if (track) save(KEYS.edits, { sig: signature(track), texts: edits });
  }, [edits, track]);

  const announce = useCallback((msg) => {
    setLive('');
    clearTimeout(liveTimer.current);
    liveTimer.current = setTimeout(() => setLive(msg), 50);
  }, []);

  const timeline = useMemo(() => (track ? buildTimeline(track, today) : null), [track, today]);
  const promo = useMemo(() => (track ? buildPromo(track, today, { captions: CAPTIONS }) : null), [track, today]);
  const copy = useMemo(() => (track ? buildCopy(track, today) : null), [track, today]);
  const copyItems = useMemo(
    () => (copy ? copy.map((it) => (edits[it.key] !== undefined ? { ...it, text: edits[it.key] } : it)) : []),
    [copy, edits],
  );

  const formIssues = useMemo(() => findEthicsIssues(FREE_TEXT.map((f) => form[f] ?? '').join('\n')), [form]);

  const generate = () => {
    const next = normalizeTrack(form);
    if (!track || signature(track) !== signature(next)) setEdits({});
    setTrack(next);
    save(KEYS.generated, next);
    announce('Plan generated');
    setTimeout(() => resultsHeading.current && resultsHeading.current.focus(), 0);
  };

  const fillExample = () => {
    setForm({ ...EXAMPLE_TRACK, releaseDate: fridayOnOrAfter(addDays(today, 84)) });
    setErrors({});
    announce('Example details filled in. Press Generate plan.');
  };

  const clearAll = () => {
    Object.values(KEYS).forEach((k) => save(k, null));
    setForm({ ...EMPTY_TRACK });
    setErrors({});
    setTrack(null);
    setEdits({});
    announce('Saved data cleared');
  };

  const doCopy = async (text, what = 'Text') => {
    const ok = await copyToClipboard(text);
    announce(ok ? 'Copied' : `Could not copy ${what}. Select the text and press Ctrl+C or Cmd+C.`);
  };

  const doDownload = (kind, ext, text) => {
    const name = fileName(track, kind, ext);
    download(name, text, MIME[ext]);
    announce(`Downloaded ${name}`);
  };

  const calName = track ? `${track.artist} – ${track.title}` : 'Release plan';

  const tabs = track
    ? [
        {
          id: 'timeline',
          label: 'Timeline',
          content: (
            <>
              <ActionBar
                label="Timeline"
                onCopy={() => doCopy(timelineToText(timeline, track, today), 'the timeline')}
                onPrint={() => window.print()}
                onMarkdown={() => doDownload('timeline', 'md', timelineToMarkdown(timeline, track, today))}
                onText={() => doDownload('timeline', 'txt', timelineToText(timeline, track, today))}
                onIcs={() =>
                  doDownload('timeline', 'ics', toICS(timelineToEvents(timeline.items, track), { calName: `${calName} timeline` }))
                }
              />
              <TimelineView result={timeline} today={today} />
            </>
          ),
        },
        {
          id: 'copy',
          label: 'Pitch Copy',
          content: (
            <>
              <ActionBar
                label="Pitch copy"
                onCopy={() => doCopy(copyToText(copyItems, track), 'the pitch copy')}
                onPrint={() => window.print()}
                onMarkdown={() => doDownload('copy', 'md', copyToMarkdown(copyItems, track))}
                onText={() => doDownload('copy', 'txt', copyToText(copyItems, track))}
              />
              <PitchCopyView
                items={copy}
                texts={edits}
                onEdit={(key, value) => setEdits((e) => ({ ...e, [key]: value }))}
                onReset={(key) =>
                  setEdits((e) => {
                    const n = { ...e };
                    delete n[key];
                    return n;
                  })
                }
                onCopy={doCopy}
              />
            </>
          ),
        },
        {
          id: 'promo',
          label: 'Promo Calendar',
          content: (
            <>
              <ActionBar
                label="Promo calendar"
                onCopy={() => doCopy(promoToText(promo, track), 'the promo calendar')}
                onPrint={() => window.print()}
                onMarkdown={() => doDownload('promo', 'md', promoToMarkdown(promo, track))}
                onText={() => doDownload('promo', 'txt', promoToText(promo, track))}
                onIcs={
                  promo && promo.days.length
                    ? () => doDownload('promo', 'ics', toICS(promoToEvents(promo.days, track), { calName: `${calName} promo` }))
                    : undefined
                }
              />
              <PromoCalendarView result={promo} today={today} releaseDate={track.releaseDate} onCopy={doCopy} />
            </>
          ),
        },
      ]
    : [];

  const skipToMain = (e) => {
    e.preventDefault();
    const main = document.getElementById('main');
    if (main) main.focus();
  };

  return (
    <div className="app">
      <a className="skip-link" href="#main" onClick={skipToMain}>
        Skip to content
      </a>
      <header className="app-header">
        <div>
          <h1 className="brand">
            Release-Plan <span className="brand-accent">Generator</span>
          </h1>
          <p className="tagline">Timeline, pitch copy and promo calendar for your next release.</p>
        </div>
        <nav aria-label="Main">
          <a href="#/" aria-current={route === 'planner' ? 'page' : undefined}>
            Planner
          </a>
          <a href="#/resources" aria-current={route === 'resources' ? 'page' : undefined}>
            Resources
          </a>
        </nav>
      </header>

      <main id="main" tabIndex={-1}>
        {route === 'resources' ? (
          <ResourcesPage />
        ) : (
          <div className="layout">
            <section className="panel form-panel" aria-labelledby="form-heading">
              <h2 id="form-heading">Track details</h2>
              <TrackForm
                values={form}
                errors={errors}
                onChange={setForm}
                onErrors={setErrors}
                onSubmit={generate}
                onFillExample={fillExample}
                onClear={clearAll}
                ethicsWarning={<EthicsWarning phrases={formIssues} />}
              />
            </section>
            <section className="panel" aria-labelledby="results-heading">
              <h2 id="results-heading" ref={resultsHeading} tabIndex={-1}>
                {track ? `${track.artist} – ${track.title}` : 'Your release plan'}
              </h2>
              {track ? (
                <>
                  <p className="print-only">
                    {track.artist} – {track.title} · Release {track.releaseDate} · Generated {today}
                  </p>
                  <p className="field-hint">
                    Release day: <time dateTime={track.releaseDate}>{formatLong(track.releaseDate)}</time> · {track.distributor}
                  </p>
                  <Tabs tabs={tabs} active={tab} onChange={setTab} />
                </>
              ) : (
                <div className="empty-state">
                  <h3>No plan yet</h3>
                  <p>Fill in the five required fields and press Generate plan, or press Fill example to try it.</p>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <Footer />
      <div className="live-region" role="status" aria-live="polite">
        {live}
      </div>
    </div>
  );
}
