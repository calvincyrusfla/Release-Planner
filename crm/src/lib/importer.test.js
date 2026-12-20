import { describe, it, expect } from 'vitest';
import {
  guessMapping, findHeaderRow, parseDateCell, parseTypes, parsePhones, parseAddress, parseSocials,
  rowToContact, planImport, summarize,
} from './importer.js';
import { buildIndex } from './geo.js';
import { contactsToCsv } from './csv.js';
import { parseCsv } from './importFile.js';

const index = buildIndex([
  ['Las Vegas', 'NV', 'US', 36.175, -115.1372, 641903],
  ['Reno', 'NV', 'US', 39.5296, -119.8138, 264165],
  ['Austin', 'TX', 'US', 30.2672, -97.7431, 961855],
  ['Berlin', '16', 'DE', 52.5244, 13.4105, 3426354],
]);

describe('column guessing', () => {
  it('maps common header spellings', () => {
    expect(guessMapping(['First Name', 'Last Name', 'Company', 'E-mail', 'Cell', 'IG', 'City', 'State', 'Zip', 'Genre', 'Type', 'Notes', 'Due Date', 'Random'])).toEqual(
      ['firstName', 'lastName', 'company', 'email', 'phone:Mobile', 'social:instagram', 'city', 'region', 'postal', 'tags', 'types', 'notes', 'deadline', 'ignore'],
    );
  });
  it('handles looser headers and keeps single fields single', () => {
    expect(guessMapping(['Contact Name', 'Instagram URL', 'Booking Email', 'Venue City', 'City', 'Phone #'])).toEqual(
      ['name', 'social:instagram', 'email', 'city', 'ignore', 'phone'],
    );
  });
  it('finds the header row below a title row', () => {
    expect(findHeaderRow([['American Grime contacts 2026'], [], ['Name', 'Email', 'City'], ['A', 'a@b.co', 'Reno']])).toBe(2);
  });
});

describe('value parsing', () => {
  it('reads dates in every common form', () => {
    expect(parseDateCell(new Date(Date.UTC(2027, 0, 5)))).toBe('2027-01-05');
    expect(parseDateCell(46392)).toBe('2027-01-05'); // Excel serial
    expect(parseDateCell('2027-01-05')).toBe('2027-01-05');
    expect(parseDateCell('1/5/2027')).toBe('2027-01-05');
    expect(parseDateCell('1/5/27')).toBe('2027-01-05');
    expect(parseDateCell('January 5, 2027')).toBe('2027-01-05');
    expect(parseDateCell('5 Jan 2027')).toBe('2027-01-05');
    expect(parseDateCell('soon')).toBeNull();
    expect(parseDateCell('2/30/2027')).toBeNull();
  });
  it('maps type words and keeps the rest as tags', () => {
    expect(parseTypes('Promoter / DJ, Techno')).toEqual({ types: ['promoter', 'artist'], leftovers: ['Techno'] });
    expect(parseTypes('Home stays; airbnb').types).toEqual(['homestay']);
  });
  it('splits labelled phone lists', () => {
    expect(parsePhones('Mobile: 512-555-0100; Office: (512) 555-0101')).toEqual([
      { label: 'Mobile', value: '512-555-0100' },
      { label: 'Office', value: '(512) 555-0101' },
    ]);
    expect(parsePhones(7025550101)).toEqual([{ label: 'Phone', value: '7025550101' }]);
  });
  it('parses one-cell addresses', () => {
    expect(parseAddress('123 Fremont St, Las Vegas, NV 89101')).toMatchObject({ street: '123 Fremont St', city: 'Las Vegas', region: 'NV', postal: '89101' });
    expect(parseAddress('Reno NV')).toMatchObject({ city: 'Reno', region: 'NV' });
    expect(parseAddress('Berlin, Germany')).toMatchObject({ city: 'Berlin', country: 'Germany' });
  });
  it('reads socials from handles, URLs and labelled lists', () => {
    expect(parseSocials('@rico', 'instagram')).toEqual([{ platform: 'instagram', value: '@rico' }]);
    expect(parseSocials('instagram: @rico; soundcloud.com/rico', null)).toEqual([
      { platform: 'instagram', value: '@rico' },
      { platform: 'soundcloud', value: 'soundcloud.com/rico' },
    ]);
  });
});

describe('rows to contacts', () => {
  const headers = ['First', 'Last', 'Company', 'Type', 'Genre', 'Email', 'Mobile', 'Instagram', 'City', 'State', 'Notes', 'Deadline', 'Next step'];
  const mapping = guessMapping(headers);
  const row = ['Rico', 'Diaz', 'Neon Desert', 'Promoter', 'hip-hop, bass', 'RICO@neondesert.com', '702-555-0101', '@neondesert', 'Las Vegas', 'Nevada', 'Met at EDC', new Date(Date.UTC(2027, 0, 5)), 'Send contract'];

  it('builds a full profile', () => {
    const { contact: c, warnings } = rowToContact(row, mapping, headers, { index, extraTags: ['imported'] });
    expect(warnings).toEqual([]);
    expect(c.name).toBe('Rico Diaz');
    expect(c.company).toBe('Neon Desert');
    expect(c.types).toEqual(['promoter']);
    expect(c.tags).toEqual(['hip-hop', 'bass', 'imported']);
    expect(c.emails).toEqual([{ label: 'Email', value: 'rico@neondesert.com' }]);
    expect(c.phones).toEqual([{ label: 'Mobile', value: '702-555-0101' }]);
    expect(c.socials).toEqual([{ platform: 'instagram', value: '@neondesert' }]);
    expect(c.addresses[0]).toMatchObject({ city: 'Las Vegas', placeLabel: 'Las Vegas, NV' });
    expect(c.notes.map((n) => [n.deadline, n.text])).toEqual([['2027-01-05', 'Send contract'], [null, 'Met at EDC']]);
  });

  it('warns about bad dates, bad emails and unknown cities', () => {
    const bad = ['A', 'B', '', '', '', 'not-an-email', '', '', 'Atlantis', '', '', 'whenever', ''];
    const { warnings } = rowToContact(bad, mapping, headers, { index });
    expect(warnings).toHaveLength(3);
  });

  it('plans creates, updates, duplicates and blank rows', () => {
    const existing = [{ id: 'x1', name: 'Rico Diaz', company: '', emails: [{ value: 'rico@neondesert.com' }], phones: [], tags: ['techno'], types: [], socials: [], links: [], addresses: [], notes: [] }];
    const rows = [
      row,
      ['Ann', 'Lee', '', 'Home stay', 'hip hop', 'ann@x.co', '', '', 'Reno', 'NV', '', '', ''],
      ['', '', '', '', '', '', '', '', '', '', '', '', ''],
      ['', '', '', 'Venue', '', '', '', '', 'Austin', 'TX', 'no contact info', '', ''],
      ['ANN', 'LEE', '', '', 'bass', '', '775-555-0100', '', '', '', 'second row for Ann', '', ''],
    ];
    const plan = planImport(rows, mapping, headers, existing, { index });
    expect(plan.map((p) => [p.rowNumber, p.action, p.reason])).toEqual([
      [2, 'update', undefined],
      [3, 'create', undefined],
      [5, 'skip', 'empty'],
      [6, 'skip', 'combined'],
    ]);
    const rico = plan[0].contact;
    expect(rico.id).toBe('x1');
    expect(rico.tags).toEqual(['techno', 'hip-hop', 'bass']);
    expect(rico.company).toBe('Neon Desert');
    const ann = plan[1].contact;
    expect(ann.phones.map((p) => p.value)).toEqual(['775-555-0100']);
    expect(ann.tags).toEqual(['hip hop', 'bass']);
    expect(summarize(plan)).toMatchObject({ create: 1, update: 1, skip: 2 });

    expect(planImport(rows, mapping, headers, existing, { index, mode: 'skip' })[0]).toMatchObject({ action: 'skip', reason: 'duplicate' });
    expect(planImport(rows, mapping, headers, existing, { index, mode: 'new' }).filter((p) => p.action === 'create')).toHaveLength(3);
  });

  it('re-importing the same sheet changes nothing', () => {
    const first = planImport([row], mapping, headers, [], { index });
    const again = planImport([row], mapping, headers, [first[0].contact], { index });
    const c = again[0].contact;
    expect(c.notes).toHaveLength(2);
    expect(c.tags).toEqual(['hip-hop', 'bass']);
    expect(c.phones).toHaveLength(1);
  });
});

describe('round trip with the CSV export', () => {
  it('imports what the app exports', () => {
    const original = {
      name: 'Rico Diaz', company: 'Neon Desert', title: 'Talent buyer', types: ['promoter', 'venue'], tags: ['hip-hop', 'bass'],
      phones: [{ label: 'Mobile', value: '702-555-0101' }, { label: 'Office', value: '702-555-0102' }],
      emails: [{ label: 'Email', value: 'rico@neondesert.com' }],
      socials: [{ platform: 'instagram', value: '@neondesert' }],
      links: [{ label: 'Website', url: 'https://neondesert.com' }],
      addresses: [{ street: '1 Fremont St', city: 'Las Vegas', region: 'NV', postal: '89101', country: 'US' }],
      notes: [{ id: 'n', text: 'Send contract', deadline: '2027-01-05' }],
    };
    const rows = parseCsv(contactsToCsv([original]));
    const headers = rows[0];
    const { contact: c } = rowToContact(rows[1], guessMapping(headers), headers, { index });
    expect(c.name).toBe('Rico Diaz');
    expect(c.title).toBe('Talent buyer');
    expect(c.types).toEqual(['promoter', 'venue']);
    expect(c.tags).toEqual(['hip-hop', 'bass']);
    expect(c.phones).toEqual(original.phones);
    expect(c.emails).toEqual(original.emails);
    expect(c.socials).toEqual(original.socials);
    expect(c.links).toEqual(original.links);
    expect(c.addresses[0]).toMatchObject({ street: '1 Fremont St', city: 'Las Vegas', region: 'NV', postal: '89101', placeLabel: 'Las Vegas, NV' });
    expect(c.notes.map((n) => [n.deadline, n.text])).toEqual([['2027-01-05', 'Send contract']]);
  });
});

import { bestSheet } from './importer.js';
describe('bestSheet', () => {
  it('picks the sheet that looks like contacts', () => {
    expect(bestSheet([
      { rows: [['Random notes'], ['x'], ['y'], ['z']] },
      { rows: [['Name', 'Email', 'City'], ['A', 'a@b.co', 'Reno']] },
    ])).toBe(1);
  });
});

describe('unchanged rows', () => {
  it('reports a row that adds nothing as already up to date', () => {
    const headers = ['Name', 'Email'];
    const mapping = guessMapping(headers);
    const first = planImport([['Ann Lee', 'ann@x.co']], mapping, headers, []);
    const again = planImport([['Ann Lee', 'ann@x.co'], ['Ann Lee', 'ann@x.co, ann2@x.co']], mapping, headers, [first[0].contact]);
    expect(again.map((p) => [p.action, p.reason])).toEqual([['update', undefined], ['skip', 'combined']]);
    const same = planImport([['Ann Lee', 'ann@x.co']], mapping, headers, [first[0].contact]);
    expect(same.map((p) => [p.action, p.reason])).toEqual([['skip', 'unchanged']]);
  });
});
