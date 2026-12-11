// Unit tests for src/lib/limits.js — .claude/skills/platform-character-limits/SKILL.md,
// docs/requirements.md §3 (copy item: levels, truncation at a word boundary with "…").
import { describe, it, expect, vi } from 'vitest';
import { countUnits, fitText } from './limits.js';

describe('countUnits', () => {
  it.each([
    ['hello', 5],
    ['', 0],
    ['🔥🔥', 2], // code points, not UTF-16 units
    ['Røyksopp', 8],
    ['相対性理論', 5],
    ['a b', 3],
    ['🎧 Night Drive', 13],
  ])('chars(%j) = %i', (s, n) => expect(countUnits(s, 'chars')).toBe(n));

  it.each([
    ['hello world', 2],
    ['', 0],
    ['   ', 0],
    ['  a  b\n\nc\td  ', 4],
    ['one', 1],
    ['Night Drive — out now', 5],
  ])('words(%j) = %i', (s, n) => expect(countUnits(s, 'words')).toBe(n));

  it.each([
    ['#house #newmusic #novalane', 3],
    ['no tags here', 0],
    ['Out now!\n\n#melodichouse #newmusic', 2],
    ['', 0],
  ])('tags(%j) = %i', (s, n) => expect(countUnits(s, 'tags')).toBe(n));
});

const words = (n, w = 'word') => Array.from({ length: n }, (_, i) => `${w}${i}`).join(' ');

describe('fitText', () => {
  it('returns level 0 untouched when it fits', () => {
    const render = vi.fn((lv) => ['short text', 'shorter', 'x'][lv]);
    const r = fitText(render, 3, 50, 'chars');
    expect(r).toEqual({ text: 'short text', level: 0, truncated: false });
  });

  it('tries levels in order and stops at the first that fits', () => {
    const texts = ['a'.repeat(30), 'b'.repeat(20), 'c'.repeat(10), 'd'];
    const render = vi.fn((lv) => texts[lv]);
    const r = fitText(render, 4, 12, 'chars');
    expect(r.text).toBe('c'.repeat(10));
    expect(r.level).toBe(2);
    expect(r.truncated).toBe(false);
    expect(render.mock.calls.map((c) => c[0]).slice(0, 3)).toEqual([0, 1, 2]);
    expect(render.mock.calls.map((c) => c[0])).not.toContain(3);
  });

  it('a text exactly at the limit fits', () => {
    const r = fitText(() => 'x'.repeat(280), 1, 280, 'chars');
    expect(r.truncated).toBe(false);
    expect(r.text).toHaveLength(280);
  });

  it('truncates the last level at a word boundary with "…" when nothing fits (chars)', () => {
    const last = 'The quick brown fox jumps over the lazy dog again and again';
    const render = (lv) => (lv === 0 ? last + ' plus a lot more words here' : last);
    const r = fitText(render, 2, 25, 'chars');
    expect(r.truncated).toBe(true);
    expect(r.level).toBe(1);
    expect(countUnits(r.text, 'chars')).toBeLessThanOrEqual(25);
    expect(r.text.endsWith('…')).toBe(true);
    const body = r.text.slice(0, -1).trimEnd();
    expect(last.startsWith(body)).toBe(true);
    // cut at a word boundary: the next char in the source is a space
    expect(last[body.length]).toBe(' ');
    expect(body.length).toBeGreaterThan(0);
  });

  it('truncates by words', () => {
    const r = fitText(() => words(50), 1, 20, 'words');
    expect(r.truncated).toBe(true);
    expect(countUnits(r.text, 'words')).toBeLessThanOrEqual(20);
    expect(r.text.startsWith('word0 word1')).toBe(true);
  });

  it('never splits an emoji and counts it as one character', () => {
    const text = '🔥'.repeat(10) + ' ' + '🎧'.repeat(10) + ' ' + '🌙'.repeat(10);
    const r = fitText(() => text, 1, 25, 'chars');
    expect(countUnits(r.text, 'chars')).toBeLessThanOrEqual(25);
    expect(r.text).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/); // no lone high surrogate
    expect(r.text).not.toMatch(/(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/); // no lone low surrogate
  });

  it('a single over-long word is still cut to the limit', () => {
    const r = fitText(() => 'x'.repeat(600), 1, 500, 'chars');
    expect(countUnits(r.text, 'chars')).toBeLessThanOrEqual(500);
    expect(r.truncated).toBe(true);
  });
});
