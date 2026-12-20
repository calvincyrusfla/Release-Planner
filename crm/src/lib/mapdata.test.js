import { describe, it, expect } from 'vitest';
import { buildIndex } from './geo.js';
import {
  primaryType, initials, contactPoints, unlocated, filterContacts, boundsOf, pointsIn,
  uniqueContacts, resolvePlace, countLabel,
} from './mapdata.js';

const at = (city, region, lat, lon) => ({ city, region, lat, lon, placeLabel: `${city}, ${region}` });
const C = (id, name, types, addresses, tags = []) => ({ id, name, types, addresses, tags });

const maya = C('c1', 'Maya Ortiz', ['homestay', 'artist'], [at('Austin', 'TX', 30.27, -97.74)], ['hip hop']);
const rico = C('c2', 'Rico Vegas', ['promoter'], [at('Las Vegas', 'NV', 36.17, -115.14), at('Reno', 'NV', 39.53, -119.81)], ['Hip-Hop']);
const nowhere = C('c3', 'No Address', ['venue'], [{ city: 'Somewhere', region: '' }]);
const blank = C('c4', 'Blank', [], []);

describe('primaryType and initials', () => {
  it('picks the first type in the standard order', () => {
    expect(primaryType(maya)).toBe('artist');
    expect(primaryType(blank)).toBe('other');
    expect(primaryType({ types: ['made-up'] })).toBe('other');
  });
  it('makes two-letter initials', () => {
    expect(initials('Maya Ortiz')).toBe('MO');
    expect(initials('Jordan van der Berg')).toBe('JB');
    expect(initials('Prince')).toBe('PR');
    expect(initials('')).toBe('?');
  });
});

describe('contactPoints', () => {
  it('gives one point per located address and skips the rest', () => {
    const pts = contactPoints([maya, rico, nowhere, blank]);
    expect(pts.map((p) => p.key)).toEqual(['c1:0', 'c2:0', 'c2:1']);
    expect(pts[0]).toMatchObject({ id: 'c1', type: 'artist', initials: 'MO', place: 'Austin, TX' });
    expect(pts[0].color).toMatch(/^#/);
  });
  it('lists contacts with no location', () => {
    expect(unlocated([maya, rico, nowhere, blank]).map((c) => c.id)).toEqual(['c3', 'c4']);
  });
});

describe('filterContacts', () => {
  const all = [maya, rico, nowhere, blank];
  it('filters by any chosen type', () => {
    expect(filterContacts(all, { types: ['homestay'] }).map((c) => c.id)).toEqual(['c1']);
    expect(filterContacts(all, { types: ['promoter', 'venue'] }).map((c) => c.id)).toEqual(['c2', 'c3']);
    expect(filterContacts(all, { types: ['other'] }).map((c) => c.id)).toEqual(['c4']);
  });
  it('treats "hip hop" and "Hip-Hop" as the same tag', () => {
    expect(filterContacts(all, { tags: ['hip-hop'] }).map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(filterContacts(all, { types: ['promoter'], tags: ['HIP HOP'] }).map((c) => c.id)).toEqual(['c2']);
  });
  it('returns everything with no filters', () => {
    expect(filterContacts(all)).toHaveLength(4);
  });
});

describe('bounds and what is in view', () => {
  const pts = contactPoints([maya, rico]);
  it('wraps all points', () => {
    expect(boundsOf(pts)).toEqual([[-119.81, 30.27], [-97.74, 39.53]]);
    expect(boundsOf([])).toBeNull();
  });
  it('pads a single point', () => {
    const [[w, s], [e, n]] = boundsOf(contactPoints([maya]));
    expect(e - w).toBeCloseTo(0.5);
    expect(n - s).toBeCloseTo(0.5);
  });
  it('keeps points inside the box, once per contact', () => {
    const nevada = [[-120, 35], [-114, 42]];
    const inNv = pointsIn(pts, nevada);
    expect(inNv.map((p) => p.key)).toEqual(['c2:0', 'c2:1']);
    expect(uniqueContacts(inNv).map((p) => p.id)).toEqual(['c2']);
    expect(pointsIn(pts, null)).toHaveLength(3);
  });
  it('handles a box across the antimeridian', () => {
    const fiji = { lat: -17.7, lon: 178.4, id: 'f', key: 'f:0', name: 'F' };
    const samoa = { lat: -13.8, lon: -171.7, id: 's', key: 's:0', name: 'S' };
    expect(pointsIn([fiji, samoa, ...pts], [[170, -20], [-170, -10]]).map((p) => p.id)).toEqual(['f', 's']);
  });
  it('sorts the list by name', () => {
    expect(uniqueContacts(pts).map((p) => p.name)).toEqual(['Maya Ortiz', 'Rico Vegas']);
  });
});

describe('resolvePlace', () => {
  const index = buildIndex([
    ['Las Vegas', 'NV', 'US', 36.175, -115.1372, 623747],
    ['Austin', 'TX', 'US', 30.2672, -97.7431, 961855],
    ['Nevada', 'MO', 'US', 37.839, -94.3547, 8386],
  ]);
  it('understands states by name or code', () => {
    expect(resolvePlace('Nevada', index)).toEqual({ kind: 'state', code: 'NV', label: 'Nevada' });
    expect(resolvePlace('nevada ', index).code).toBe('NV');
    expect(resolvePlace('TX', index)).toEqual({ kind: 'state', code: 'TX', label: 'Texas' });
  });
  it('understands cities and nicknames', () => {
    expect(resolvePlace('Austin, TX', index)).toMatchObject({ kind: 'city', label: 'Austin, TX' });
    expect(resolvePlace('vegas', index)).toMatchObject({ kind: 'city', label: 'Las Vegas, NV' });
    expect(resolvePlace('atx', index)).toMatchObject({ kind: 'city', label: 'Austin, TX' });
  });
  it('gives null for nonsense', () => {
    expect(resolvePlace('zzzz', index)).toBeNull();
    expect(resolvePlace('', index)).toBeNull();
  });
});

describe('countLabel', () => {
  it('reads naturally', () => {
    expect(countLabel(0)).toBe('No contacts in view');
    expect(countLabel(1)).toBe('1 contact in view');
    expect(countLabel(14)).toBe('14 contacts in view');
  });
});
