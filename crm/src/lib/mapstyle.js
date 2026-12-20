// Map styling for the Map page: the Grime Book look over OpenFreeMap's
// "positron" street map, a built-in outline map for when tiles can't load,
// and the contact pin layers. Pure functions, so they can be tested.

export const STREET_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
export const CONTACTS = 'contacts';

const C = {
  normal: {
    background: '#121110', water: '#0a0b0d', waterway: '#0a0b0d', land: '#171615', park: '#1a1d16', parkOpacity: 0.8,
    building: '#1d1c1a', buildingOpacity: 0.6, motorway: '#3d3a35', casing: '#121110', major: '#2c2a27',
    minor: '#232120', minorOpacity: 0.8, country: '#6e6a64', countryWidth: 1.2, state: '#4a4742', stateWidth: 1,
    city: '#e4e1d8', halo: '#0e0d0c', haloWidth: 1.5, town: '#aaa59c', region: '#6e6a64', street: '#6e6a64',
    pinStroke: '#0e0d0c', pinStrokeWidth: 2, label: '#f1efe9',
    outlineSea: '#0a0b0d', outlineLand: '#171615', outlineCoast: '#2f2d2a',
  },
  high: {
    background: '#000000', water: '#000000', waterway: '#1a1a1a', land: '#0b0b0b', park: '#101410', parkOpacity: 1,
    building: '#161616', buildingOpacity: 1, motorway: '#8a8a8a', casing: '#000000', major: '#5a5a5a',
    minor: '#3a3a3a', minorOpacity: 1, country: '#bdbdbd', countryWidth: 1.6, state: '#9a9a9a', stateWidth: 1.4,
    city: '#ffffff', halo: '#000000', haloWidth: 2, town: '#e2e2e2', region: '#bdbdbd', street: '#bdbdbd',
    pinStroke: '#000000', pinStrokeWidth: 2.5, label: '#ffffff',
    outlineSea: '#000000', outlineLand: '#0b0b0b', outlineCoast: '#5a5a5a',
  },
};
export const palette = (high) => (high ? C.high : C.normal);

const HIDE = new Set(['poi', 'aeroway', 'water_name', 'housenumber', 'mountain_peak', 'aerodrome_label']);

/**
 * Paint/layout overrides for one basemap layer (OpenMapTiles schema), or
 * { hide: true }. Layers are matched on source-layer and type, with the layer
 * id only used to tell road classes and label kinds apart.
 */
export function basemapOverride(layer, high = false) {
  const p = palette(high);
  const sl = layer['source-layer'];
  const id = String(layer.id || '').toLowerCase();
  const t = layer.type;
  if (t === 'background') return { paint: { 'background-color': p.background } };
  if (HIDE.has(sl)) return { hide: true };
  if (sl === 'water' && t === 'fill') return { paint: { 'fill-color': p.water } };
  if (sl === 'waterway' && t === 'line') return { paint: { 'line-color': p.waterway } };
  if (sl === 'park' && t === 'fill') return { paint: { 'fill-color': p.park, 'fill-opacity': p.parkOpacity } };
  if ((sl === 'landcover' || sl === 'landuse') && t === 'fill') {
    return /park|wood|grass/.test(id)
      ? { paint: { 'fill-color': p.park, 'fill-opacity': p.parkOpacity } }
      : { paint: { 'fill-color': p.land, 'fill-opacity': 1 } };
  }
  if (sl === 'building' && t === 'fill') return { paint: { 'fill-color': p.building, 'fill-opacity': p.buildingOpacity } };
  if (sl === 'transportation' && t === 'line') {
    if (/rail|transit|ferry|cablecar/.test(id)) return { hide: true };
    if (/casing/.test(id)) return { paint: { 'line-color': p.casing } };
    if (/motorway|trunk/.test(id)) return { paint: { 'line-color': p.motorway } };
    if (/primary|secondary|tertiary|major/.test(id)) return { paint: { 'line-color': p.major } };
    return { paint: { 'line-color': p.minor, 'line-opacity': p.minorOpacity } };
  }
  if (sl === 'transportation_name') {
    return { minzoom: 14, paint: { 'text-color': p.street, 'text-halo-color': p.background, 'text-halo-width': 1 } };
  }
  if (sl === 'boundary' && t === 'line') {
    const country = /country|admin_level_2|_2\b|z0|disputed/.test(id) && !/state|_4\b|admin_level_4|sub/.test(id);
    return country
      ? { paint: { 'line-color': p.country, 'line-width': p.countryWidth } }
      : { paint: { 'line-color': p.state, 'line-width': p.stateWidth, 'line-dasharray': [3, 2] } };
  }
  if (sl === 'place' && t === 'symbol') {
    const halo = { 'text-halo-color': p.halo, 'text-halo-width': p.haloWidth };
    if (/city|capital/.test(id)) return { paint: { 'text-color': p.city, ...halo }, layout: { 'text-font': ['Noto Sans Bold'] } };
    if (/country|state|continent/.test(id)) {
      return {
        paint: { 'text-color': p.region, ...halo },
        layout: { 'text-font': ['Noto Sans Regular'], 'text-transform': 'uppercase', 'text-letter-spacing': 0.12 },
      };
    }
    return { paint: { 'text-color': p.town, ...halo }, layout: { 'text-font': ['Noto Sans Regular'] } };
  }
  return null;
}

/** The street style with every override applied. Returns a new object. */
export function patchStreetStyle(style, high = false) {
  const layers = [];
  for (const layer of style.layers || []) {
    const o = basemapOverride(layer, high);
    if (o?.hide) continue;
    if (!o) { layers.push(layer); continue; }
    layers.push({
      ...layer,
      ...(o.minzoom != null ? { minzoom: Math.max(layer.minzoom || 0, o.minzoom) } : {}),
      paint: { ...(layer.paint || {}), ...(o.paint || {}) },
      layout: { ...(layer.layout || {}), ...(o.layout || {}) },
    });
  }
  return { ...style, layers };
}

/** The built-in map: sea, land and state lines from bundled data. No network needed. */
export function outlineStyle({ land, states }, high = false) {
  const p = palette(high);
  return {
    version: 8,
    sources: {
      'gb-land': { type: 'geojson', data: land },
      'gb-states': { type: 'geojson', data: states },
    },
    layers: [
      { id: 'gb-sea', type: 'background', paint: { 'background-color': p.outlineSea } },
      { id: 'gb-land', type: 'fill', source: 'gb-land', paint: { 'fill-color': p.outlineLand } },
      { id: 'gb-coast', type: 'line', source: 'gb-land', paint: { 'line-color': p.outlineCoast, 'line-width': 1 } },
      { id: 'gb-states', type: 'line', source: 'gb-states', paint: { 'line-color': p.state, 'line-width': p.stateWidth, 'line-dasharray': [3, 2] } },
    ],
  };
}

/** GeoJSON for the clustered contacts source. */
export function pointsToGeoJSON(points) {
  return {
    type: 'FeatureCollection',
    features: points.map((pt) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [pt.lon, pt.lat] },
      properties: { key: pt.key, id: pt.id, name: pt.name, color: pt.color, ...(pt.color2 ? { color2: pt.color2 } : {}) },
    })),
  };
}

export const contactsSource = (data) => ({ type: 'geojson', data, cluster: true, clusterRadius: 48, clusterMaxZoom: 14 });

const NONE = ['==', ['get', 'key'], ''];
const PIN_RADIUS = ['interpolate', ['linear'], ['zoom'], 3, 6, 10, 8, 15, 9.5];

/**
 * Pin layers drawn over the basemap. Clusters are drawn as HTML markers by the
 * page, so these layers only show single contacts. withLabels needs a glyph
 * server, so it is only used over the street map.
 */
export function contactLayers(high = false, withLabels = false) {
  const p = palette(high);
  const single = ['!', ['has', 'point_count']];
  const layers = [
    {
      id: 'pins-ring', type: 'circle', source: CONTACTS, filter: ['all', single, ['has', 'color2']],
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 8, 10, 10.5, 15, 12], 'circle-color': ['get', 'color2'] },
    },
    {
      id: 'pins', type: 'circle', source: CONTACTS, filter: single,
      paint: {
        'circle-radius': PIN_RADIUS, 'circle-color': ['get', 'color'],
        'circle-stroke-color': p.pinStroke, 'circle-stroke-width': p.pinStrokeWidth,
      },
    },
    {
      id: 'pins-hover', type: 'circle', source: CONTACTS, filter: NONE,
      paint: { 'circle-radius': 11, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#f1efe9', 'circle-stroke-width': 2 },
    },
    {
      id: 'pins-selected-halo', type: 'circle', source: CONTACTS, filter: NONE,
      paint: { 'circle-radius': 20, 'circle-color': '#c6f432', 'circle-opacity': 0.18, 'circle-blur': 0.4 },
    },
    {
      id: 'pins-selected', type: 'circle', source: CONTACTS, filter: NONE,
      paint: { 'circle-radius': 11, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#c6f432', 'circle-stroke-width': 2.5 },
    },
  ];
  if (withLabels) {
    layers.push({
      id: 'pins-label', type: 'symbol', source: CONTACTS, filter: single, minzoom: 13,
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-offset': [0, 1.3], 'text-anchor': 'top' },
      paint: { 'text-color': p.label, 'text-halo-color': p.halo, 'text-halo-width': 1.5 },
    });
  }
  return layers;
}

/** Filter that shows exactly one point (by key) on the hover/selected layers. */
export const onlyKey = (key) => (key ? ['==', ['get', 'key'], key] : NONE);

/** Cluster marker size in px, by how many contacts it holds. */
export function clusterSize(count) {
  const r = count >= 1000 ? 36 : count >= 200 ? 29 : count >= 50 ? 23 : count >= 10 ? 18 : 14;
  return r * 2;
}
