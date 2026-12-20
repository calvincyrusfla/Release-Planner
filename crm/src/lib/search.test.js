import { describe, it, expect } from 'vitest';
import { matchesQuery, searchContacts, allTags, addTag, tagKey } from './search.js';

const vegas = {
  id: 'v', name: 'Rico Diaz', company: 'Neon Desert Events', types: ['promoter'], tags: ['Hip-Hop', 'Bass music'],
  phones: [{ value: '(702) 555-0101' }],
  addresses: [{ city: 'Las Vegas', region: 'NV', placeLabel: 'Las Vegas, NV', lat: 36.17, lon: -115.14 }],
  notes: [{ text: 'Wants a March date' }],
};
const reno = { id: 'r', name: 'Ann Lee', tags: ['hip hop'], addresses: [{ city: 'Reno', region: 'Nevada' }] };
const austin = { id: 'a', name: 'Hip Hop Hank', tags: ['techno'], addresses: [{ city: 'Austin', region: 'TX', placeLabel: 'Austin, TX' }] };
const berlin = { id: 'b', name: 'Kai', addresses: [{ city: 'Berlin', country: 'DE', placeLabel: 'Berlin, DE' }] };

describe('search', () => {
  it('treats hip hop, hip-hop, Hip Hop and hiphop as the same', () => {
    for (const q of ['hip hop', 'hip-hop', 'Hip Hop', 'hiphop', 'HIP-HOP']) {
      expect(matchesQuery(vegas, q), q).toBe(true);
      expect(matchesQuery(reno, q), q).toBe(true);
    }
    expect(matchesQuery(berlin, 'hip hop')).toBe(false);
  });

  it('finds a Las Vegas contact by city, nickname, state name and code', () => {
    for (const q of ['las vegas', 'Las Vegas', 'vegas', 'nevada', 'NV', 'sin city', 'Las Vegas, NV']) {
      expect(matchesQuery(vegas, q), q).toBe(true);
    }
    expect(matchesQuery(austin, 'vegas')).toBe(false);
  });

  it('finds a contact whose state was typed out in full by the code', () => {
    expect(matchesQuery(reno, 'NV')).toBe(true);
    expect(matchesQuery(reno, 'nevada')).toBe(true);
  });

  it('finds by country name and city nickname', () => {
    expect(matchesQuery(berlin, 'germany')).toBe(true);
    expect(matchesQuery(austin, 'texas')).toBe(true);
    expect(matchesQuery(austin, 'atx')).toBe(true);
  });

  it('combines words across fields and matches phone digits', () => {
    expect(matchesQuery(vegas, 'promoter nevada')).toBe(true);
    expect(matchesQuery(vegas, 'hip hop vegas')).toBe(true);
    expect(matchesQuery(vegas, 'techno vegas')).toBe(false);
    expect(matchesQuery(vegas, '7025550101')).toBe(true);
  });

  it('ranks name matches first, then tags, then the rest', () => {
    const res = searchContacts([berlin, vegas, reno, austin], 'hip hop').map((c) => c.id);
    expect(res).toEqual(['a', 'v', 'r']);
  });
});

describe('tags', () => {
  it('does not add the same tag twice in another spelling', () => {
    let tags = addTag([], 'Hip-Hop');
    tags = addTag(tags, 'hip hop');
    tags = addTag(tags, '#hiphop');
    tags = addTag(tags, '  Bass   music ');
    expect(tags).toEqual(['Hip-Hop', 'Bass music']);
    expect(tagKey('Hip-Hop')).toBe(tagKey('hip hop'));
  });
  it('lists tags across contacts with counts, merging spellings', () => {
    expect(allTags([vegas, reno, austin])).toEqual([
      { tag: 'Hip-Hop', count: 2 },
      { tag: 'Bass music', count: 1 },
      { tag: 'techno', count: 1 },
    ]);
  });
});

import { matchReasons } from './search.js';
describe('matchReasons', () => {
  const c = { name: 'Rico', tags: ['hip-hop'], addresses: [{ city: 'Las Vegas', region: 'NV', placeLabel: 'Las Vegas, NV' }] };
  it('explains a state match', () => {
    expect(matchReasons(c, 'nevada')).toEqual(['Location: Nevada']);
  });
  it('explains a tag match', () => {
    expect(matchReasons(c, 'hip hop')).toEqual(['Tag: #hip-hop']);
  });
  it('says nothing when the name matched', () => {
    expect(matchReasons(c, 'rico')).toEqual([]);
  });
});
