import { useEffect, useMemo, useState } from 'react';
import { geoMercator, geoPath, geoCircle, geoGraticule10 } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import { TYPE_COLOR, displayName } from '../lib/contacts.js';

const W = 800;
const H = 460;
let atlas = null;
async function loadAtlas() {
  if (!atlas) {
    atlas = Promise.all([import('world-atlas/countries-110m.json'), import('us-atlas/states-10m.json')]).then(
      ([w, us]) => {
        const world = w.default;
        const states = us.default;
        return {
          land: feature(world, world.objects.countries),
          borders: mesh(world, world.objects.countries, (a, b) => a !== b),
          states: mesh(states, states.objects.states, (a, b) => a !== b),
        };
      },
    );
  }
  return atlas;
}

const MILES_PER_DEGREE = 69.09;

// Stops, the route between them, the search radius and nearby contacts.
export default function TourMap({ stops, matches, radius, offRoute = [] }) {
  const [geo, setGeo] = useState(null);
  useEffect(() => { loadAtlas().then(setGeo).catch(() => setGeo(false)); }, []);
  const located = stops.filter((s) => typeof s.lat === 'number');

  const { path, circles } = useMemo(() => {
    const circles = located.map((s) => geoCircle().center([s.lon, s.lat]).radius(radius / MILES_PER_DEGREE)());
    const projection = geoMercator();
    if (circles.length) projection.fitExtent([[24, 24], [W - 24, H - 24]], { type: 'FeatureCollection', features: circles.map((g) => ({ type: 'Feature', geometry: g })) });
    return { path: geoPath(projection), circles };
  }, [located.map((s) => `${s.lat},${s.lon}`).join('|'), radius]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!located.length) return null;
  const project = (lon, lat) => path.projection()([lon, lat]);
  const route = located.length > 1 ? { type: 'LineString', coordinates: located.map((s) => [s.lon, s.lat]) } : null;
  const dots = new Map();
  for (const { matches: m } of matches) for (const x of m || []) dots.set(x.contact.id, x);
  for (const x of offRoute) dots.set(x.contact.id, { ...x, along: true });

  return (
    <figure className="tour-map">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Map of ${located.length} stops and ${dots.size} nearby contacts`}>
        <rect width={W} height={H} className="map-sea" />
        <path d={path(geoGraticule10())} className="map-grid" />
        {geo && <path d={path(geo.land)} className="map-land" />}
        {geo && <path d={path(geo.borders)} className="map-border" />}
        {geo && <path d={path(geo.states)} className="map-state" />}
        {circles.map((c, i) => <path key={i} d={path(c)} className="map-radius" />)}
        {route && <path d={path(route)} className="map-route" />}
        {[...dots.values()].map(({ contact, address, along }) => {
          const p = project(address.lon, address.lat);
          if (!p) return null;
          const color = TYPE_COLOR[contact.types?.[0]] || TYPE_COLOR.other;
          return (
            <a key={contact.id} href={`#/contacts/${contact.id}`} className="map-dot">
              <title>{`${displayName(contact)} · ${address.placeLabel || address.city}${along ? ' (on the way)' : ''}`}</title>
              <circle cx={p[0]} cy={p[1]} r={along ? 5 : 6} fill={color} stroke={along ? '#fff' : '#0c0d0f'} strokeWidth="1.5" strokeDasharray={along ? '2 2' : undefined} />
            </a>
          );
        })}
        {located.map((s, i) => {
          const p = project(s.lon, s.lat);
          if (!p) return null;
          return (
            <g key={s.id} className="map-stop" transform={`translate(${p[0]},${p[1]})`}>
              <circle r="12" />
              <text y="4" textAnchor="middle">{i + 1}</text>
              <text className="map-stop-label" x="16" y="5">{(s.placeLabel || s.city).split(',')[0]}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="small muted">
        Numbered pins are stops; the rings show {radius} miles. Dots are contacts, coloured by type; dashed dots are on the drive between stops.
        {geo === false && ' (Map outlines failed to load.)'}
      </figcaption>
    </figure>
  );
}
