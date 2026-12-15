// Checks the bundled word lists the way a learner meets them: every shown answer is
// accepted, the frozen order matches the build, and every Mutprobe word exists.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Word } from '../types';
import { checkTyped } from '../engine/answer';
import challenges from './challenges.json';

const LISTS = ['a1', 'a2', 'b1', 'extra'];
const bundles = Object.fromEntries(LISTS.map((id) => [id, JSON.parse(readFileSync(`public/collections/${id}.json`, 'utf8')) as Word[]]));
const all = Object.values(bundles).flat();
const opts = { typo: 'off' as const, difficulty: 'normal' as const, pool: all };

describe('bundled content', () => {
  it('accepts every shown answer and every listed form, exactly as written', () => {
    const rejected = all.flatMap((w) => [w.de, ...w.variants].filter((t) => !checkTyped(t, w, opts).ok).map((t) => `${w.id}: "${t}"`));
    expect(rejected).toEqual([]);
  });

  it('asks for the article on every noun', () => {
    const loose = all.filter((w) => w.pos === 'noun' && (!w.article || checkTyped(w.variants[0].replace(/^(der|die|das)\s+/, ''), w, opts).ok)).map((w) => w.id);
    expect(loose).toEqual([]);
  });

  it('keeps the frozen word order of data/order', () => {
    for (const id of LISTS) {
      const frozen: string[] = JSON.parse(readFileSync(`data/order/${id}.json`, 'utf8'));
      expect(bundles[id].map((w) => w.id)).toEqual(frozen);
      expect(bundles[id].map((w) => w.order)).toEqual(frozen.map((_, i) => i));
    }
  });

  it('has three situations per word that never contain the answer', () => {
    // Same rule as scripts/check-situations.mjs: a whole-word match, and words spelt alike in English ("warm") are fine.
    const leaks = (w: Word, s: string) => w.variants.map((v) => v.replace(/^(der|die|das|sich)\s+/, '').toLowerCase()).filter((f) => f.length >= 3 && !w.en.toLowerCase().includes(f)).some((f) => new RegExp(`(^|[^a-zäöüß])${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-zäöüß]|$)`).test(s.toLowerCase()));
    const bad = all.filter((w) => w.situations?.length !== 3 || w.situations.some((s) => leaks(w, s))).map((w) => w.id);
    expect(bad).toEqual([]);
  });

  it('only uses existing words in the 50 Mutproben', () => {
    const ids = new Set(all.map((w) => w.id));
    const missing = challenges.challenges.flat().filter((id: string) => !ids.has(id));
    expect(missing).toEqual([]);
  });
});
