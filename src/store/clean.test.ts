import { describe, expect, it } from 'vitest';
import { repaired, soundRecords } from './clean';
import { emptyProgress } from '../engine/srs';

// emptyProgress has no firstSeen: that field is optional, and missing means "seen before it was recorded".
const PROGRESS_TEMPLATE = emptyProgress('');

describe('saved data check', () => {
  it('fixes a damaged field and keeps the rest of the progress', () => {
    const out = soundRecords({ a: { wordId: 'a', encounters: 5, due: 'soon', avgMs: NaN }, b: null, c: { wordId: 'c', encounters: 2 } }, PROGRESS_TEMPLATE)!;
    expect(Object.keys(out)).toEqual(['a', 'c']);
    expect(out.a).toEqual({ ...PROGRESS_TEMPLATE, wordId: 'a', encounters: 5 });
    expect(out.c.encounters).toBe(2);
    // firstSeen is optional: missing stays missing, a saved one is kept.
    expect('firstSeen' in out.c).toBe(false);
  });

  it('keeps every saved value of a sound record', () => {
    const x = { ...PROGRESS_TEMPLATE, wordId: 'x', encounters: 1, due: 123, firstSeen: 7 };
    expect(soundRecords({ x }, PROGRESS_TEMPLATE)).toEqual({ x });
    expect(soundRecords('nonsense', PROGRESS_TEMPLATE)).toBeUndefined();
  });

  it('puts defaults under one saved object and replaces wrong types', () => {
    const t = { xp: 0, days: {} as Record<string, number>, badges: [] as string[], name: 'a' };
    expect(repaired({ xp: 'lots', days: 'no', badges: ['b'], extra: 1 }, t)).toEqual({ xp: 0, days: {}, badges: ['b'], name: 'a', extra: 1 });
    expect(repaired(null, t)).toEqual(t);
  });
});
