import { describe, it, expect } from 'vitest';
import { parseCardText } from './cardParser.js';

describe('parseCardText', () => {
  it('reads a typical promoter card', () => {
    const text = `NIGHTSHIFT EVENTS
Jordan Reyes
Talent Buyer
M: (512) 555-0142
jordan@nightshiftevents.com
www.nightshiftevents.com
IG @nightshift.atx
1100 E 6th St
Austin, TX 78702`;
    const r = parseCardText(text);
    expect(r.name).toBe('Jordan Reyes');
    expect(r.company).toBe('NIGHTSHIFT EVENTS');
    expect(r.title).toBe('Talent Buyer');
    expect(r.phones).toEqual([{ label: 'Mobile', value: '(512) 555-0142' }]);
    expect(r.emails[0].value).toBe('jordan@nightshiftevents.com');
    expect(r.links[0].url).toBe('https://www.nightshiftevents.com');
    expect(r.socials).toEqual([{ platform: 'instagram', value: '@nightshift.atx' }]);
    expect(r.address).toMatchObject({ street: '1100 E 6th St', city: 'Austin', region: 'TX', postal: '78702' });
  });

  it('spots social URLs and does not mistake a ZIP for a phone', () => {
    const r = parseCardText(`DJ KILO\nsoundcloud.com/djkilo\nDenver, CO 80205\n303.555.0199`);
    expect(r.socials).toEqual([{ platform: 'soundcloud', value: 'https://soundcloud.com/djkilo' }]);
    expect(r.phones.map((p) => p.value)).toEqual(['303.555.0199']);
    expect(r.address.city).toBe('Denver');
  });

  it('falls back to the email for a name', () => {
    const r = parseCardText('sam.lee@gmail.com');
    expect(r.name).toBe('Sam Lee');
  });

  it('copes with empty text', () => {
    expect(parseCardText('').name).toBe('');
  });
});
