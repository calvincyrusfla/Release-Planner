import { describe, it, expect } from 'vitest';
import {
  basemapOverride, patchStreetStyle, outlineStyle, pointsToGeoJSON, contactLayers, onlyKey, clusterSize, palette,
} from './mapstyle.js';

// Layer ids and source-layers as in OpenFreeMap's positron (OpenMapTiles schema).
const L = (id, type, sl, extra = {}) => ({ id, type, ...(sl ? { source: 'openmaptiles', 'source-layer': sl } : {}), ...extra });
const positron = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    L('background', 'background'),
    L('park', 'fill', 'park'),
    L('water', 'fill', 'water', { paint: { 'fill-color': 'rgb(194, 200, 202)' } }),
    L('landcover_wood', 'fill', 'landcover'),
    L('landuse_residential', 'fill', 'landuse'),
    L('waterway', 'line', 'waterway'),
    L('water_name', 'symbol', 'water_name'),
    L('building', 'fill', 'building'),
    L('aeroway-taxiway', 'line', 'aeroway'),
    L('highway_minor', 'line', 'transportation'),
    L('highway_major_casing', 'line', 'transportation'),
    L('highway_major_inner', 'line', 'transportation'),
    L('highway_motorway_inner', 'line', 'transportation', { paint: { 'line-width': 2 } }),
    L('railway_transit', 'line', 'transportation'),
    L('boundary_state', 'line', 'boundary'),
    L('boundary_country_z0-4', 'line', 'boundary'),
    L('highway_name_other', 'symbol', 'transportation_name', { minzoom: 10 }),
    L('poi_label', 'symbol', 'poi'),
    L('place_town', 'symbol', 'place'),
    L('place_city', 'symbol', 'place', { layout: { 'text-size': 14 } }),
    L('place_state', 'symbol', 'place'),
    L('place_country_major', 'symbol', 'place'),
    L('housenumber', 'symbol', 'housenumber'),
  ],
};
const byId = (style) => Object.fromEntries(style.layers.map((l) => [l.id, l]));

describe('basemap overrides', () => {
  const out = byId(patchStreetStyle(positron));
  it('turns the street map warm and dark', () => {
    expect(out.background.paint['background-color']).toBe('#121110');
    expect(out.water.paint['fill-color']).toBe('#0a0b0d');
    expect(out.landuse_residential.paint['fill-color']).toBe('#171615');
    expect(out.landcover_wood.paint['fill-color']).toBe('#1a1d16');
    expect(out.park.paint['fill-color']).toBe('#1a1d16');
  });
  it('grades roads and keeps their other paint', () => {
    expect(out.highway_motorway_inner.paint).toEqual({ 'line-width': 2, 'line-color': '#3d3a35' });
    expect(out.highway_major_inner.paint['line-color']).toBe('#2c2a27');
    expect(out.highway_major_casing.paint['line-color']).toBe('#121110');
    expect(out.highway_minor.paint['line-color']).toBe('#232120');
  });
  it('dashes state lines and keeps country lines solid', () => {
    expect(out.boundary_state.paint).toMatchObject({ 'line-color': '#4a4742', 'line-dasharray': [3, 2] });
    expect(out['boundary_country_z0-4'].paint['line-color']).toBe('#6e6a64');
    expect(out['boundary_country_z0-4'].paint['line-dasharray']).toBeUndefined();
  });
  it('styles place labels and keeps their layout', () => {
    expect(out.place_city.paint['text-color']).toBe('#e4e1d8');
    expect(out.place_city.layout).toMatchObject({ 'text-size': 14, 'text-font': ['Noto Sans Bold'] });
    expect(out.place_state.layout['text-transform']).toBe('uppercase');
    expect(out.place_town.paint['text-color']).toBe('#aaa59c');
  });
  it('hides points of interest, rail, water names and house numbers', () => {
    for (const id of ['poi_label', 'railway_transit', 'water_name', 'housenumber', 'aeroway-taxiway']) expect(out[id]).toBeUndefined();
  });
  it('brings street names back only when zoomed in', () => {
    expect(out.highway_name_other.minzoom).toBe(14);
  });
  it('has high-contrast values', () => {
    const hc = byId(patchStreetStyle(positron, true));
    expect(hc.background.paint['background-color']).toBe('#000000');
    expect(hc.place_city.paint['text-color']).toBe('#ffffff');
    expect(hc.highway_motorway_inner.paint['line-color']).toBe('#8a8a8a');
  });
  it('leaves unknown layers alone and does not change the input', () => {
    expect(basemapOverride({ id: 'x', type: 'fill', 'source-layer': 'mystery' })).toBeNull();
    expect(positron.layers[2].paint['fill-color']).toBe('rgb(194, 200, 202)');
  });
});

describe('outline map and pins', () => {
  it('builds a no-network style from bundled shapes', () => {
    const s = outlineStyle({ land: { type: 'FeatureCollection', features: [] }, states: { type: 'FeatureCollection', features: [] } });
    expect(s.version).toBe(8);
    expect(s.glyphs).toBeUndefined();
    expect(s.layers.map((l) => l.id)).toEqual(['gb-sea', 'gb-land', 'gb-coast', 'gb-states']);
  });
  it('turns points into GeoJSON with lon/lat order', () => {
    const g = pointsToGeoJSON([{ key: 'c1:0', id: 'c1', name: 'Maya', color: '#f00', color2: null, lat: 30, lon: -97 }]);
    expect(g.features[0].geometry.coordinates).toEqual([-97, 30]);
    expect(g.features[0].properties).toEqual({ key: 'c1:0', id: 'c1', name: 'Maya', color: '#f00' });
  });
  it('only adds text labels when a glyph server is there', () => {
    expect(contactLayers(false, false).some((l) => l.type === 'symbol')).toBe(false);
    expect(contactLayers(false, true).at(-1).id).toBe('pins-label');
    expect(contactLayers(true).find((l) => l.id === 'pins').paint['circle-stroke-color']).toBe(palette(true).pinStroke);
  });
  it('filters hover and selection to one pin', () => {
    expect(onlyKey('c1:0')).toEqual(['==', ['get', 'key'], 'c1:0']);
    expect(onlyKey(null)).toEqual(['==', ['get', 'key'], '']);
  });
  it('sizes clusters in steps', () => {
    expect([1, 10, 50, 200, 1000].map(clusterSize)).toEqual([28, 36, 46, 58, 72]);
  });
});
