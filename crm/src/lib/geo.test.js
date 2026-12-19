import { describe, it, expect } from 'vitest';
import { buildIndex, lookupPlace, haversineMiles, contactsNear, suggestPlaces } from './geo.js';

const rows = [
  ['Austin', 'TX', 'US', 30.2672, -97.7431, 961855],
  ['San Marcos', 'TX', 'US', 29.8833, -97.9414, 63071],
  ['San Antonio', 'TX', 'US', 29.4241, -98.4936, 1434625],
  ['Houston', 'TX', 'US', 29.7633, -95.3633, 2296224],
  ['Portland', 'OR', 'US', 45.5234, -122.6762, 652503],
  ['Portland', 'ME', 'US', 43.6615, -70.2553, 66881],
  ['New York', 'NY', 'US', 40.7143, -74.006, 8804190],
  ['Berlin', '16', 'DE', 52.5244, 13.4105, 3426354],
  ['Berlin', 'NH', 'US', 44.4687, -71.1851, 10051],
  ['Saint Louis', 'MO', 'US', 38.6273, -90.1979, 301578],
  ['Toronto', '08', 'CA', 43.7001, -79.4163, 2600000],
];
const index = buildIndex(rows);

describe('lookupPlace', () => {
  it('finds "City, ST"', () => {
    expect(lookupPlace('Portland, ME', index).label).toBe('Portland, ME');
    expect(lookupPlace('Portland, Oregon', index).label).toBe('Portland, OR');
    expect(lookupPlace('Austin TX', index).label).toBe('Austin, TX');
  });
  it('picks the most populous match without a qualifier', () => {
    expect(lookupPlace('Portland', index).label).toBe('Portland, OR');
    expect(lookupPlace('Berlin', index).label).toBe('Berlin, DE');
  });
  it('understands countries, provinces, ZIPs and aliases', () => {
    expect(lookupPlace('Berlin, Germany', index).label).toBe('Berlin, DE');
    expect(lookupPlace('Berlin, USA', index).label).toBe('Berlin, NH');
    expect(lookupPlace('Toronto, ON', index).label).toBe('Toronto, ON, CA');
    expect(lookupPlace('Austin, TX 78701', index).label).toBe('Austin, TX');
    expect(lookupPlace('Brooklyn, NY', index).label).toBe('New York, NY');
    expect(lookupPlace('St. Louis, MO', index).label).toBe('Saint Louis, MO');
  });
  it('returns null for unknown places or a wrong state', () => {
    expect(lookupPlace('Atlantis', index)).toBeNull();
    expect(lookupPlace('Austin, ME', index)).toBeNull();
    expect(lookupPlace('', index)).toBeNull();
  });
  it('suggests places by prefix', () => {
    expect(suggestPlaces('san', index).map((p) => p.label)).toEqual(['San Antonio, TX', 'San Marcos, TX']);
  });
});

describe('distance', () => {
  it('measures Austin to San Antonio at about 74 miles', () => {
    const d = haversineMiles({ lat: 30.2672, lon: -97.7431 }, { lat: 29.4241, lon: -98.4936 });
    expect(d).toBeGreaterThan(70);
    expect(d).toBeLessThan(78);
  });

  it('finds contacts within 80 miles, nearest first, once each', () => {
    const austin = { lat: 30.2672, lon: -97.7431 };
    const contacts = [
      { id: 'sa', addresses: [{ lat: 29.4241, lon: -98.4936 }] },
      { id: 'hou', addresses: [{ lat: 29.7633, lon: -95.3633 }] },
      { id: 'sm', addresses: [{ lat: 29.8833, lon: -97.9414 }] },
      { id: 'two', addresses: [{ lat: 29.4241, lon: -98.4936 }, { lat: 30.27, lon: -97.74 }] },
      { id: 'none', addresses: [{ city: 'Nowhere' }] },
    ];
    const ids = contactsNear(contacts, austin, 80).map((m) => m.contact.id);
    expect(ids).toEqual(['two', 'sm', 'sa']);
    expect(contactsNear(contacts, austin, 200).map((m) => m.contact.id)).toContain('hou');
  });
});
