import { describe, it, expect } from 'vitest';
import { findDuplicatePairs, mergeContacts } from './dedupe.js';

const base = { types: [], tags: [], phones: [], emails: [], socials: [], links: [], addresses: [], notes: [], media: [], company: '', title: '' };
describe('duplicates', () => {
  const a = { ...base, id: 'a', name: 'Rico V', emails: [{ value: 'rico@x.test' }], tags: ['techno'], notes: [{ id: 'n1', text: 'one' }] };
  const b = { ...base, id: 'b', name: 'Rico Vegas', emails: [{ value: 'RICO@x.test' }], phones: [{ value: '555-111-2222' }], tags: ['Hip Hop'], notes: [{ id: 'n2', text: 'two' }], media: [{ id: 'm1' }] };
  it('finds pairs by email, ignoring case', () => {
    const pairs = findDuplicatePairs([a, b, { ...base, id: 'c', name: 'Other' }]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0].reason).toBe('same email');
  });
  it('merges without losing anything', () => {
    const m = mergeContacts(a, b);
    expect(m.name).toBe('Rico V');
    expect(m.phones).toHaveLength(1);
    expect(m.emails).toHaveLength(1);
    expect(m.tags).toEqual(['techno', 'Hip Hop']);
    expect(m.notes.map((n) => n.id)).toEqual(['n1', 'n2']);
    expect(m.media).toHaveLength(1);
  });
});
