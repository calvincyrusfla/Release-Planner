// Unit tests for src/lib/ethics.js — FR-14 ethics guard.
import { describe, it, expect } from 'vitest';
import { findEthicsIssues } from './ethics.js';

describe('findEthicsIssues', () => {
  it.each([
    'guaranteed streams',
    'Get GUARANTEED STREAMS today',
    'We offer a guaranteed placement on big lists',
    'Guaranteed Placement',
    'I want to buy streams',
    'Buy Followers for my Instagram',
    'promo with guaranteed streams, cheap',
  ])('flags %j', (text) => {
    const issues = findEthicsIssues(text);
    expect(Array.isArray(issues)).toBe(true);
    expect(issues.length).toBeGreaterThan(0);
  });

  it.each([
    '',
    'Pre-save "Night Drive" now, out Friday 5 March.',
    'Pitch independent curators by personal email; a decline is a valid outcome.',
    'Stream the new single and add it to your playlist.',
    'Follow for more streams of studio sessions.',
  ])('does not flag normal copy %j', (text) => {
    expect(findEthicsIssues(text)).toEqual([]);
  });

  it('handles null/undefined without throwing', () => {
    expect(findEthicsIssues(undefined)).toEqual([]);
    expect(findEthicsIssues(null)).toEqual([]);
  });
});
