// Unit tests for src/lib/exporters.js — FR-12 file names '<artist>-<title>-<kind>.<ext>', slugified.
import { describe, it, expect } from 'vitest';
import { slugify, fileName } from './exporters.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

describe('slugify', () => {
  it.each([
    ['Nova Lane', 'nova-lane'],
    ['Night Drive', 'night-drive'],
    ['  Hello,  World!! ', 'hello-world'],
    ['Drum & Bass', 'drum-and-bass'], // & is spelled out, like the hashtag helper
    ['A--B__C', 'a-b-c'],
    ['UPPER lower 123', 'upper-lower-123'],
  ])('slugify(%j) = %j', (s, want) => expect(slugify(s)).toBe(want));

  it.each(['Beyoncé', 'Røyksopp', 'Ñandú (VIP Mix)', '🔥 Fire 🔥'])('slugify(%j) is a clean slug', (s) => {
    const out = slugify(s);
    expect(out).toMatch(SLUG);
  });

  it('strips accents rather than dropping letters', () => {
    expect(slugify('Beyoncé')).toBe('beyonce');
  });
});

describe('fileName', () => {
  const t = { artist: 'Nova Lane', title: 'Night Drive' };

  it.each([
    ['timeline', 'ics', 'nova-lane-night-drive-timeline.ics'],
    ['promo', 'ics', 'nova-lane-night-drive-promo.ics'],
    ['timeline', 'md', 'nova-lane-night-drive-timeline.md'],
    ['copy', 'txt', 'nova-lane-night-drive-copy.txt'],
  ])('%s.%s', (kind, ext, want) => expect(fileName(t, kind, ext)).toBe(want));

  it('punctuation in artist and title is slugified', () => {
    expect(fileName({ artist: 'DJ Snake & Friends', title: 'Turn Down, For What?' }, 'promo', 'ics')).toBe(
      'dj-snake-and-friends-turn-down-for-what-promo.ics',
    );
  });

  it('100-char inputs still give a safe file name', () => {
    const name = fileName({ artist: 'A'.repeat(100), title: 'T '.repeat(50) }, 'timeline', 'ics');
    expect(name).toMatch(/^[a-z0-9-]+\.ics$/);
    expect(name.endsWith('-timeline.ics')).toBe(true);
    expect(name).not.toMatch(/--/);
  });

  it('non-Latin names never produce a leading dash or an empty segment', () => {
    const name = fileName({ artist: '相対性理論', title: '夜' }, 'timeline', 'ics');
    expect(name.endsWith('timeline.ics')).toBe(true);
    expect(name.startsWith('-')).toBe(false);
    expect(name).not.toMatch(/--/);
  });
});
