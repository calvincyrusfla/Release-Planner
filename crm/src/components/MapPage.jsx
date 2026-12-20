import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { feature, mesh } from 'topojson-client';
import { geoBounds } from 'd3-geo';
import { useCollection, useGazetteer, useRecord } from '../lib/hooks.js';
import { CONTACT_TYPES, TYPE_COLOR, TYPE_LABEL } from '../lib/contacts.js';
import { allTags } from '../lib/search.js';
import {
  contactPoints, unlocated, filterContacts, boundsOf, pointsIn, uniqueContacts, resolvePlace, countLabel, hasLocation,
} from '../lib/mapdata.js';
import {
  STREET_STYLE_URL, CONTACTS, patchStreetStyle, outlineStyle, pointsToGeoJSON, contactsSource, contactLayers, onlyKey, clusterSize,
} from '../lib/mapstyle.js';
import { Avatar, TypeBadges, avatarGradient } from './common.jsx';

const VIEW_KEY = 'gb-map-view';
const isPhone = () => window.matchMedia?.('(max-width: 720px)').matches;
// Keep a selected pin clear of the card: below centre under a desktop popup, above the phone sheet.
const pinOffset = () => (isPhone() ? [0, -Math.round(window.innerHeight * 0.18)] : [0, 120]);
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const isHigh = () => document.documentElement.dataset.contrast === 'high';
const ease = (t) => 1 - Math.pow(1 - t, 3);
const fly = (ms) => (reduceMotion() ? { duration: 0 } : { duration: ms, easing: ease });
const directionsUrl = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;

function usePhone() {
  const q = '(max-width: 720px)';
  const [phone, setPhone] = useState(() => window.matchMedia?.(q).matches ?? false);
  useEffect(() => {
    const m = window.matchMedia?.(q);
    if (!m) return undefined;
    const on = () => setPhone(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
}

let shapes = null;
function loadShapes() {
  if (!shapes) {
    shapes = Promise.all([import('world-atlas/land-50m.json'), import('us-atlas/states-10m.json')]).then(([w, us]) => {
      const states = us.default;
      return {
        land: feature(w.default, w.default.objects.land),
        states: { type: 'Feature', geometry: mesh(states, states.objects.states, (a, b) => a !== b), properties: {} },
        stateShapes: feature(states, states.objects.states).features,
      };
    });
  }
  return shapes;
}

function readQuery() {
  const q = new URLSearchParams((window.location.hash.split('?')[1]) || '');
  const list = (k) => (q.get(k) || '').split(',').map((s) => s.trim()).filter(Boolean);
  return { types: list('type'), tags: list('tag'), place: q.get('place') || '', contact: q.get('contact') || '', tour: q.get('tour') || '' };
}

export default function MapPage() {
  const contacts = useCollection('contacts');
  const { index } = useGazetteer();
  const phone = usePhone();
  const initial = useMemo(readQuery, []);
  const tour = useRecord('tours', initial.tour || '__none__');

  const [types, setTypes] = useState(initial.types);
  const [tags, setTags] = useState(initial.tags);
  const [box, setBox] = useState(null);
  const [selKey, setSelKey] = useState(null);
  const [cluster, setCluster] = useState(null); // { lngLat, items } for a stack at one spot
  const [hoverKey, setHoverKey] = useState(null);
  const [mode, setMode] = useState('loading'); // loading | outline | street | nomap
  const [tileTrouble, setTileTrouble] = useState(false);
  const [sheet, setSheet] = useState('peek');
  const [showUnlocated, setShowUnlocated] = useState(false);
  const [placeQuery, setPlaceQuery] = useState(initial.place);
  const [placeMsg, setPlaceMsg] = useState('');
  const [locMsg, setLocMsg] = useState('');
  const [announce, setAnnounce] = useState('');
  const [high, setHigh] = useState(isHigh);

  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const shapesRef = useRef(null);
  const dataRef = useRef(pointsToGeoJSON([]));
  const markersRef = useRef(new Map());
  const popupRef = useRef(null);
  const popupNode = useMemo(() => document.createElement('div'), []);
  const listRef = useRef(null);
  const meRef = useRef(null);
  const started = useRef(false);
  const hoverRef = useRef(null);
  hoverRef.current = hoverKey;
  const selRef = useRef(null);
  selRef.current = selKey;

  // ---- data ----
  const located = useMemo(() => (contacts || []).filter(hasLocation), [contacts]);
  const tagOptions = useMemo(() => allTags(located), [located]);
  const filtered = useMemo(() => filterContacts(contacts || [], { types, tags }), [contacts, types, tags]);
  const points = useMemo(() => contactPoints(filtered), [filtered]);
  const typeCounts = useMemo(() => {
    const byTag = filterContacts(located, { tags });
    return Object.fromEntries(CONTACT_TYPES.map((t) => [t.key, filterContacts(byTag, { types: [t.key] }).length]));
  }, [located, tags]);
  const noLocation = useMemo(() => unlocated(filterContacts(contacts || [], { types, tags })), [contacts, types, tags]);
  const visiblePts = useMemo(() => (box ? pointsIn(points, box) : points), [points, box]);
  const inView = useMemo(() => uniqueContacts(visiblePts), [visiblePts]);
  const pointByKey = useMemo(() => new Map(points.map((p) => [p.key, p])), [points]);
  const selected = selKey ? pointByKey.get(selKey) : null;
  const selectedContact = selected && (contacts || []).find((c) => c.id === selected.id);
  const filtersOn = types.length > 0 || tags.length > 0;

  // ---- keep the URL in step (replace, so Back isn't flooded) ----
  useEffect(() => {
    const q = new URLSearchParams();
    if (types.length) q.set('type', types.join(','));
    if (tags.length) q.set('tag', tags.join(','));
    if (selected) q.set('contact', selected.id);
    const next = `#/map${q.toString() ? `?${q}` : ''}`;
    if (window.location.hash !== next) window.history.replaceState(null, '', next);
  }, [types, tags, selected]);

  // ---- the map ----
  const buildStyle = useCallback((kind, base) => {
    const hc = isHigh();
    const style = kind === 'street' ? patchStreetStyle(base, hc) : outlineStyle(shapesRef.current, hc);
    return {
      ...style,
      sources: { ...style.sources, [CONTACTS]: contactsSource(dataRef.current) },
      layers: [...style.layers, ...contactLayers(hc, kind === 'street')],
    };
  }, []);

  const streetBase = useRef(null);
  const tryStreet = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;
    if (navigator.onLine === false) { setTileTrouble(true); return; }
    try {
      if (!streetBase.current) {
        const res = await fetch(STREET_STYLE_URL);
        if (!res.ok) throw new Error(String(res.status));
        streetBase.current = await res.json();
      }
      map.setStyle(buildStyle('street', streetBase.current), { diff: false });
      setMode('street');
      setTileTrouble(false);
    } catch {
      setTileTrouble(true);
    }
  }, [buildStyle]);

  const fitTo = useCallback((pts, ms = 600) => {
    const map = mapRef.current;
    const b = boundsOf(pts);
    if (!map || !b) return;
    const pad = isPhone() ? { top: 150, left: 32, right: 32, bottom: 120 } : { top: 190, left: 64, right: 88, bottom: 80 };
    map.fitBounds(b, { padding: pad, maxZoom: 12, ...fly(ms) });
  }, []);

  const jumpTo = useCallback((query) => {
    const map = mapRef.current;
    if (!map || !query.trim()) return;
    const hit = resolvePlace(query, index);
    if (!hit) { setPlaceMsg('No place found. Try a city and state.'); return; }
    setPlaceMsg('');
    if (hit.kind === 'state') {
      const shape = shapesRef.current?.stateShapes.find((f) => f.properties?.name === hit.label);
      if (shape) {
        const [[w, s], [e, n]] = geoBounds(shape);
        map.fitBounds([[w, s], [e, n]], { padding: 48, ...fly(900) });
        return;
      }
    }
    if (hit.lat != null) map.flyTo({ center: [hit.lon, hit.lat], zoom: 10, curve: 1.42, ...fly(900) });
  }, [index]);

  // Create the map once the bundled outline shapes are in.
  useEffect(() => {
    let alive = true;
    loadShapes().then((s) => {
      if (!alive || !mapEl.current) return;
      shapesRef.current = s;
      let saved = null;
      try { saved = JSON.parse(sessionStorage.getItem(VIEW_KEY) || 'null'); } catch { /* ignore */ }
      const hasLink = initial.place || initial.contact || initial.tour || initial.types.length || initial.tags.length;
      let map;
      try {
        map = new maplibregl.Map({
          container: mapEl.current,
          style: buildStyle('outline'),
          center: saved && !hasLink ? saved.center : [-96, 38],
          zoom: saved && !hasLink ? saved.zoom : 3,
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          fadeDuration: reduceMotion() ? 0 : 300,
        });
      } catch {
        setMode('nomap');
        return;
      }
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
      mapRef.current = map;
      map.getCanvas().setAttribute('aria-label', 'Map of your contacts. Use the list to browse them with a keyboard.');
      if (saved && !hasLink) started.current = true; // keep the remembered view
      map.on('load', () => {
        setMode((m) => (m === 'loading' ? 'outline' : m));
        tryStreet();
      });
      map.on('moveend', () => {
        const b = map.getBounds();
        setBox([[b.getWest(), b.getSouth()], [b.getEast(), b.getNorth()]]);
        try { sessionStorage.setItem(VIEW_KEY, JSON.stringify({ center: map.getCenter().toArray(), zoom: map.getZoom() })); } catch { /* ignore */ }
      });
      // Street tiles failing (offline, blocked, server down): go back to the outline map.
      let tileErrors = 0;
      map.on('error', (e) => {
        if (e?.sourceId && e.sourceId !== CONTACTS && !String(e.sourceId).startsWith('gb-')) {
          tileErrors += 1;
          if (tileErrors >= 3) {
            tileErrors = 0;
            setTileTrouble(true);
            setMode('outline');
            map.setStyle(buildStyle('outline'), { diff: false });
          }
        }
      });
      map.on('mouseenter', 'pins', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mousemove', 'pins', (e) => setHoverKey(e.features?.[0]?.properties?.key || null));
      map.on('mouseleave', 'pins', () => { map.getCanvas().style.cursor = ''; setHoverKey(null); });
      map.on('click', 'pins', (e) => {
        const key = e.features?.[0]?.properties?.key;
        if (key) { setCluster(null); setSelKey(key); }
      });
      map.on('click', (e) => {
        if (!map.queryRenderedFeatures(e.point, { layers: ['pins'] }).length) { setSelKey(null); setCluster(null); }
      });
    });
    return () => {
      alive = false;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [buildStyle, tryStreet, initial]);

  // Push new data into the map whenever the filtered points change.
  useEffect(() => {
    dataRef.current = pointsToGeoJSON(points);
    mapRef.current?.getSource(CONTACTS)?.setData(dataRef.current);
  }, [points]);

  // First view: a deep link, or fit everything.
  useEffect(() => {
    const map = mapRef.current;
    if (started.current || !map || mode === 'loading' || contacts == null) return;
    if (initial.contact) {
      const pt = points.find((p) => p.id === initial.contact);
      if (pt) { started.current = true; setSelKey(pt.key); map.jumpTo({ center: [pt.lon, pt.lat], zoom: 11 }); map.panBy(pinOffset().map((v) => -v), { duration: 0 }); return; }
    }
    if (initial.tour) {
      if (tour === undefined) return;
      const stops = (tour?.stops || []).filter((s) => Number.isFinite(s.lat));
      if (stops.length) { started.current = true; fitTo(stops, 0); return; }
    }
    if (initial.place) {
      if (!index) return;
      started.current = true;
      jumpTo(initial.place);
      return;
    }
    started.current = true;
    if (points.length) fitTo(points, 0);
  }, [mode, contacts, points, initial, tour, index, fitTo, jumpTo]);

  // Clusters as HTML markers: real Inter type, and they work with no glyph server.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const sync = () => {
      if (!map.getSource(CONTACTS) || !map.isSourceLoaded(CONTACTS)) return;
      const seen = new Set();
      for (const f of map.querySourceFeatures(CONTACTS, { filter: ['has', 'point_count'] })) {
        const id = f.properties.cluster_id;
        if (seen.has(id)) continue;
        seen.add(id);
        let m = markersRef.current.get(id);
        if (!m) {
          const el = document.createElement('button');
          el.type = 'button';
          el.className = 'gb-cluster';
          el.tabIndex = -1;
          const n = f.properties.point_count;
          const size = clusterSize(n);
          el.style.width = el.style.height = `${size}px`;
          el.textContent = f.properties.point_count_abbreviated;
          el.setAttribute('aria-label', `${n} contacts here. Zoom in.`);
          const lngLat = f.geometry.coordinates;
          el.addEventListener('click', async (ev) => {
            ev.stopPropagation();
            const src = map.getSource(CONTACTS);
            const zoom = await src.getClusterExpansionZoom(id);
            if (zoom > 14 || map.getZoom() >= 14) {
              const leaves = await src.getClusterLeaves(id, 100, 0);
              setSelKey(null);
              setCluster({ lngLat, keys: leaves.map((l) => l.properties.key) });
              return;
            }
            map.easeTo({ center: lngLat, zoom, ...fly(500) });
          });
          m = new maplibregl.Marker({ element: el }).setLngLat(lngLat);
          markersRef.current.set(id, m);
        }
        if (!m._added) { m.addTo(map); m._added = true; }
      }
      for (const [id, m] of markersRef.current) {
        if (!seen.has(id)) { m.remove(); markersRef.current.delete(id); }
      }
    };
    map.on('render', sync);
    return () => map.off('render', sync);
  }, [mode]);

  // A new data set renumbers clusters, so drop the old markers.
  useEffect(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();
  }, [points]);

  // Hover and selection rings.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode === 'loading') return;
    const set = (id, f) => map.getLayer(id) && map.setFilter(id, f);
    set('pins-hover', onlyKey(hoverKey));
    set('pins-selected', onlyKey(selKey));
    set('pins-selected-halo', onlyKey(selKey));
  }, [hoverKey, selKey, mode]);
  // setStyle wipes filters; put them back once a new style is in.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const again = () => {
      ['pins-hover', 'pins-selected', 'pins-selected-halo'].forEach((id) => map.getLayer(id)
        && map.setFilter(id, onlyKey(id === 'pins-hover' ? hoverRef.current : selRef.current)));
    };
    map.on('style.load', again);
    return () => map.off('style.load', again);
  }, [mode]);

  // The card for a selected pin: a popover on desktop, the sheet on phones.
  useEffect(() => {
    const map = mapRef.current;
    popupRef.current?.remove();
    popupRef.current = null;
    if (!map || phone) return;
    const at = selected ? [selected.lon, selected.lat] : cluster?.lngLat;
    if (!at) return;
    popupRef.current = new maplibregl.Popup({ closeButton: false, closeOnClick: false, maxWidth: '300px', offset: 14, className: 'gb-pop', focusAfterOpen: false })
      .setLngLat(at)
      .setDOMContent(popupNode)
      .addTo(map);
  }, [selected, cluster, phone, popupNode]);
  useEffect(() => {
    if (phone && (selKey || cluster)) setSheet((s) => (s === 'peek' ? 'half' : s));
  }, [phone, selKey, cluster]);

  // Esc closes the card.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || (!selKey && !cluster)) return;
      const key = selKey;
      setSelKey(null); setCluster(null);
      if (key) listRef.current?.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selKey, cluster]);

  // High-contrast switch on the Team & backup page: restyle in place.
  useEffect(() => {
    const obs = new MutationObserver(() => setHigh(isHigh()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-contrast'] });
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode === 'loading' || mode === 'nomap') return;
    map.setStyle(buildStyle(mode === 'street' ? 'street' : 'outline', streetBase.current), { diff: false });
  }, [high]); // eslint-disable-line react-hooks/exhaustive-deps

  // Announce the count after the map settles, not on every frame.
  useEffect(() => {
    const t = setTimeout(() => setAnnounce(filtersOn && !points.length ? 'No contacts match these filters' : countLabel(inView.length)), 600);
    return () => clearTimeout(t);
  }, [inView.length, points.length, filtersOn]);

  // ---- actions ----
  const toggleType = (k) => setTypes((ts) => (ts.includes(k) ? ts.filter((t) => t !== k) : [...ts, k]));
  const clearFilters = () => { setTypes([]); setTags([]); };
  const selectFromList = (p) => {
    setCluster(null);
    setSelKey(p.key);
    mapRef.current?.flyTo({ center: [p.lon, p.lat], zoom: Math.max(mapRef.current.getZoom(), 11), offset: pinOffset(), curve: 1.42, ...fly(900) });
  };
  const locate = () => {
    if (!navigator.geolocation) { setLocMsg('Location is not available on this device.'); return; }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocMsg('');
        const map = mapRef.current;
        if (!map) return;
        const at = [coords.longitude, coords.latitude];
        if (!meRef.current) {
          const el = document.createElement('div');
          el.className = 'gb-me';
          el.setAttribute('aria-hidden', 'true');
          meRef.current = new maplibregl.Marker({ element: el });
        }
        meRef.current.setLngLat(at).addTo(map);
        map.flyTo({ center: at, zoom: 10, ...fly(900) });
      },
      () => setLocMsg('Location is off. Allow it in your browser settings.'),
      { timeout: 10000 },
    );
  };
  const visibleKeyFor = (id) => (visiblePts.find((p) => p.id === id) || points.find((p) => p.id === id))?.key;

  // ---- pieces ----
  const card = selected ? (
    <PinCard point={selected} contact={selectedContact} onClose={() => setSelKey(null)} />
  ) : cluster ? (
    <ClusterCard items={cluster.keys.map((k) => pointByKey.get(k)).filter(Boolean)} onPick={(p) => { setCluster(null); setSelKey(p.key); }} onClose={() => setCluster(null)} />
  ) : null;

  const listHeader = (
    <div className="map-list-head">
      <p className="map-count"><strong>{countLabel(inView.length)}</strong>{contacts && <span className="muted"> of {located.length} with a location</span>}</p>
      {noLocation.length > 0 && (
        <button type="button" className="link-btn small muted" onClick={() => setShowUnlocated((v) => !v)} aria-expanded={showUnlocated}>
          {showUnlocated ? 'Back to the map list' : `${noLocation.length} contact${noLocation.length === 1 ? ' has' : 's have'} no location`}
        </button>
      )}
    </div>
  );

  let listBody;
  if (contacts == null) {
    listBody = <ul className="map-list" aria-busy="true">{[0, 1, 2, 3, 4].map((i) => <li key={i} className="sk map-row-sk" />)}</ul>;
  } else if (showUnlocated) {
    listBody = (
      <ul className="map-list">
        {noLocation.map((c) => (
          <li key={c.id} className="map-row">
            <span className="map-dot" style={{ '--t': TYPE_COLOR[(c.types || [])[0]] || TYPE_COLOR.other }} aria-hidden="true" />
            <span className="map-row-main"><span className="map-row-name">{c.name || c.company || 'Unnamed'}</span><span className="small muted">{(c.types || []).map((t) => TYPE_LABEL[t]).join(', ') || 'No type'}</span></span>
            <a className="btn btn-sm" href={`#/contacts/${c.id}`}>Add address</a>
          </li>
        ))}
      </ul>
    );
  } else if (filtersOn && !points.length) {
    listBody = (
      <div className="map-empty-list">
        <p>No contacts match these filters.</p>
        <button type="button" className="btn btn-sm" onClick={clearFilters}>Clear filters</button>
      </div>
    );
  } else if (!inView.length) {
    listBody = <div className="map-empty-list"><p className="muted">No contacts in this part of the map.</p><button type="button" className="btn btn-sm" onClick={() => fitTo(points)}>Fit all contacts</button></div>;
  } else {
    listBody = (
      <ul className="map-list" ref={listRef}>
        {inView.map((p) => {
          const key = visibleKeyFor(p.id);
          const on = selected?.id === p.id;
          return (
            <li key={p.id}>
              <button
                type="button" data-key={key}
                className={`map-row${on ? ' is-selected' : ''}${hoverKey === key ? ' is-hover' : ''}`}
                onMouseEnter={() => setHoverKey(key)} onMouseLeave={() => setHoverKey(null)}
                onFocus={() => setHoverKey(key)} onBlur={() => setHoverKey(null)}
                onClick={() => selectFromList(pointByKey.get(key) || p)}
                aria-current={on ? 'true' : undefined}
              >
                <span className="map-dot" style={{ '--t': p.color }} aria-hidden="true" />
                <span className="map-row-main">
                  <span className="map-row-name">{p.name}</span>
                  <span className="small muted">{TYPE_LABEL[p.type]} · {p.place}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  const noPlaces = contacts != null && !located.length;

  return (
    <div className={`map-page sheet-${sheet}`}>
      <h1 className="sr-only">Map</h1>
      <a className="skip-link" href="#map-list" onClick={(e) => { e.preventDefault(); listRef.current?.querySelector('button')?.focus() || document.getElementById('map-list')?.focus(); }}>Skip map</a>
      <div className="map-stage">
        <div className="map-canvas" ref={mapEl} />

        <div className="map-overlay-top">
          <form className="map-search" role="search" onSubmit={(e) => { e.preventDefault(); jumpTo(placeQuery); }}>
            <label className="sr-only" htmlFor="map-place">Jump to a place</label>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input id="map-place" type="search" placeholder="Jump to a place: Nevada, Vegas, Austin" value={placeQuery}
              onChange={(e) => { setPlaceQuery(e.target.value); setPlaceMsg(''); }} autoComplete="off" enterKeyHint="go" />
            {placeQuery && <button type="button" className="map-search-clear" aria-label="Clear" onClick={() => { setPlaceQuery(''); setPlaceMsg(''); }}>×</button>}
          </form>
          {placeMsg && <p className="map-msg" role="status">{placeMsg}</p>}
          <div className="map-legend" role="group" aria-label="Show contact types">
            {CONTACT_TYPES.filter((t) => typeCounts[t.key] > 0 || types.includes(t.key)).map((t) => (
              <button key={t.key} type="button" className="chip chip-sm map-chip" aria-pressed={types.includes(t.key)}
                style={{ '--t': t.color }} onClick={() => toggleType(t.key)}>
                <span className="map-dot" aria-hidden="true" />{t.label}<span className="chip-count">{typeCounts[t.key]}</span>
              </button>
            ))}
            {tagOptions.length > 0 && (
              <label className="chip chip-sm map-tag">
                <span className="sr-only">Tag</span>
                <select value={tags[0] || ''} onChange={(e) => setTags(e.target.value ? [e.target.value] : [])}>
                  <option value="">Any tag</option>
                  {tagOptions.map((t) => <option key={t.tag} value={t.tag}>#{t.tag} ({t.count})</option>)}
                </select>
              </label>
            )}
            {filtersOn && <button type="button" className="chip chip-sm" onClick={clearFilters}>Reset</button>}
          </div>
        </div>

        <div className="map-controls">
          <button type="button" className="map-ctl" onClick={() => mapRef.current?.zoomIn(fly(300))} aria-label="Zoom in" title="Zoom in">+</button>
          <button type="button" className="map-ctl" onClick={() => mapRef.current?.zoomOut(fly(300))} aria-label="Zoom out" title="Zoom out">−</button>
          <button type="button" className="map-ctl" onClick={() => fitTo(points)} aria-label="Fit all contacts" title="Fit all contacts">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg>
          </button>
          <button type="button" className="map-ctl" onClick={locate} aria-label="My location" title="My location">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
          </button>
        </div>

        {(tileTrouble || locMsg) && (
          <div className="map-banner" role="status">
            {tileTrouble && <span>Street map unavailable. Showing pins on the outline map.</span>}
            {tileTrouble && <button type="button" className="link-btn" onClick={tryStreet}>Retry</button>}
            {locMsg && <span>{locMsg}</span>}
          </div>
        )}

        {mode === 'nomap' && (
          <div className="map-empty"><div className="panel"><h2>The map can't start on this device</h2><p className="muted">This browser has 3D graphics (WebGL) turned off. Your contacts are still listed here.</p></div></div>
        )}
        {noPlaces && mode !== 'nomap' && (
          <div className="map-empty">
            <div className="panel">
              <h2>No places on the map yet</h2>
              <p className="muted">Add a city to a contact and it appears here.</p>
              <div className="map-empty-actions">
                <a className="btn btn-primary" href="#/contacts/new">Add a contact</a>
                <a className="btn" href="#/contacts/import">Import contacts</a>
              </div>
            </div>
          </div>
        )}
      </div>

      <aside className="map-side" aria-label="Contacts on the map">
        {phone && (
          <button type="button" className="sheet-handle" aria-expanded={sheet !== 'peek'}
            aria-label={sheet === 'full' ? 'Shrink list' : 'Expand list'}
            onClick={() => setSheet((s) => (s === 'peek' ? 'half' : s === 'half' ? 'full' : 'peek'))}>
            <span aria-hidden="true" />
          </button>
        )}
        {phone && card && <div className="sheet-card">{card}</div>}
        {listHeader}
        <div id="map-list" tabIndex={-1} className="map-list-wrap">{listBody}</div>
      </aside>

      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
      {!phone && card && createPortal(card, popupNode)}
    </div>
  );
}

function PinCard({ point, contact, onClose }) {
  const c = contact || { name: point.name, types: point.types };
  return (
    <div className="gb-card">
      <div className="gb-card-strip" style={{ '--strip': avatarGradient(c.name || point.name) }} />
      <button type="button" className="gb-card-close" aria-label="Close" onClick={onClose}>×</button>
      <div className="gb-card-avatar"><Avatar contact={c} size={48} /></div>
      <h2 className="gb-card-name">{point.name}</h2>
      <TypeBadges types={c.types || []} />
      <p className="small muted">{point.place}</p>
      {contact?.tags?.length > 0 && <p className="small muted">{contact.tags.slice(0, 3).map((t) => `#${t}`).join('  ')}</p>}
      <div className="gb-card-actions">
        <a className="btn btn-primary" href={`#/contacts/${point.id}`}>View profile</a>
        <a className="btn gb-card-dir" href={directionsUrl(point)} target="_blank" rel="noreferrer" aria-label={`Directions to ${point.name}`} title="Directions">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l18-8-8 18-2-8z" /></svg>
        </a>
      </div>
    </div>
  );
}

function ClusterCard({ items, onPick, onClose }) {
  return (
    <div className="gb-card gb-card-list">
      <button type="button" className="gb-card-close" aria-label="Close" onClick={onClose}>×</button>
      <h2 className="gb-card-name">{items.length} contacts here</h2>
      <ul className="map-list">
        {items.map((p) => (
          <li key={p.key}>
            <button type="button" className="map-row" onClick={() => onPick(p)}>
              <span className="map-dot" style={{ '--t': p.color }} aria-hidden="true" />
              <span className="map-row-main"><span className="map-row-name">{p.name}</span><span className="small muted">{TYPE_LABEL[p.type]}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
