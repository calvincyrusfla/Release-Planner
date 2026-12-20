import { describe, it, expect } from 'vitest';
import { merge3 } from './merge3.js';

describe('merge3 (offline edits replayed)', () => {
  const base = { id: 'c1', name: 'Rico', title: '', tags: ['techno'], notes: [{ id: 'n1', text: 'hi' }] };
  it('keeps my field changes and their other changes', () => {
    const mine = { ...base, title: 'Promoter' };
    const theirs = { ...base, name: 'Rico V' };
    expect(merge3(base, mine, theirs)).toMatchObject({ name: 'Rico V', title: 'Promoter' });
  });
  it('merges notes both sides added, and my deletions', () => {
    const mine = { ...base, notes: [{ id: 'n2', text: 'mine' }] }; // deleted n1, added n2
    const theirs = { ...base, notes: [...base.notes, { id: 'n3', text: 'theirs' }] };
    expect(merge3(base, mine, theirs).notes.map((n) => n.id)).toEqual(['n3', 'n2']);
  });
  it('applies my edit to an existing note', () => {
    const mine = { ...base, notes: [{ id: 'n1', text: 'edited', done: true }] };
    const theirs = { ...base };
    expect(merge3(base, mine, theirs).notes[0]).toMatchObject({ text: 'edited', done: true });
  });
  it('their edit wins when I left a field alone', () => {
    const theirs = { ...base, tags: ['techno', 'house'] };
    expect(merge3(base, { ...base }, theirs).tags).toEqual(['techno', 'house']);
  });
});
