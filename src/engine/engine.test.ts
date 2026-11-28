import { describe, expect, it } from 'vitest';
import type { Word } from '../types';
import { parseAny, parseGerman, parseText, expandOptional } from '../data/parse';
import { checkTyped, editDistance } from './answer';
import { applyOutcome, emptyProgress, isDue, memoryState, DAY, nextKindFor } from './srs';
import { answerCurrent, createSession, currentItem, isFinished, sessionProgress, summarize } from './session';
import { buildLevels, checkMastery, evaluateBoss, isLevelUnlocked, emptyLevelProgress, applySessionToLevel } from './levels';
import { buildQuestion, pickDistractors } from './questions';
import { createRng } from './rng';
import { applyJokers, currentStreak, localDay, logSession, overview, reviewForecast, selectReview, shiftDay, weekOf } from './stats';
import type { Profile } from '../types';
import { quizMarks, quizShare, quizWords, wordOfDay } from './daily';
import { pickSituation, templateSituations } from './situations';

function word(de: string, en: string, pos?: Word['pos'], i = 0): Word {
  const g = parseGerman(de, pos);
  return { id: `t-${i}-${g.lemma}`, collectionId: 't', order: i, en, ...g };
}

const apfel = word('Apfel, der', 'apple', 'noun', 1);
const vergessen = word('vergessen', 'to forget', 'verb', 2);
const strasse = word('Straße, die', 'street, road', 'noun', 3);
const muede = word('müde', 'tired, weary', 'adjective', 4);
const fahrkarte = word('Fahrkarte, die', 'ticket', 'noun', 5);
const ticket = word('Ticket, das', 'ticket', 'noun', 6);
const opts = { typo: 'lenient' as const, difficulty: 'normal' as const };

describe('parsing', () => {
  it('reads the "Wort, der — meaning" format with sections', () => {
    const r = parseText('A1 Noun\n\nApfel, der — apple\n---\nA1 Verbs\nvergessen — to forget\n');
    expect(r.issues).toHaveLength(0);
    expect(r.entries[0]).toMatchObject({ de: 'der Apfel', lemma: 'Apfel', article: 'der', pos: 'noun' });
    expect(r.entries[1]).toMatchObject({ de: 'vergessen', pos: 'verb' });
  });

  it('reads the pipe format with Bengali', () => {
    const r = parseAny('der Apfel | apple | আপেল\nschnell | fast | দ্রুত');
    expect(r.entries[0]).toMatchObject({ article: 'der', lemma: 'Apfel', en: 'apple', bn: 'আপেল' });
    expect(r.entries[1].bn).toBe('দ্রুত');
  });

  it('validates CSV rows', () => {
    const r = parseAny('german,english,bengali\nder Apfel,apple,আপেল\n,missing,\n"das Brot","bread, loaf",রুটি', 'x.csv');
    expect(r.entries).toHaveLength(2);
    expect(r.entries[1].en).toBe('bread, loaf');
    expect(r.issues[0].reason).toMatch(/Missing German/);
  });

  it('reads JSON arrays and reports bad items', () => {
    const r = parseAny('[{"german":"der Apfel","english":"apple"},{"german":"x"}]', 'a.json');
    expect(r.entries).toHaveLength(1);
    expect(r.issues).toHaveLength(1);
  });

  it('expands optional parts and alternative spellings', () => {
    expect(expandOptional('Disko(thek)')).toEqual(['Disko', 'Diskothek']);
    const g = parseGerman('(sich) vorstellen', 'verb');
    expect(g.variants).toEqual(expect.arrayContaining(['vorstellen', 'sich vorstellen']));
    const n = parseGerman('Großeltern, pl., die', 'noun');
    expect(n.variants).toEqual(['die Großeltern']);
  });
});

describe('answer checking', () => {
  it('requires the article for nouns', () => {
    expect(checkTyped('der Apfel', apfel, opts).verdict).toBe('correct');
    expect(checkTyped('Der apfel', apfel, opts).verdict).toBe('correct');
    expect(checkTyped('Apfel', apfel, opts)).toMatchObject({ verdict: 'article', ok: false, givenArticle: null });
    expect(checkTyped('die Apfel', apfel, opts)).toMatchObject({ verdict: 'article', ok: false });
  });

  it('accepts umlaut and ß spellings', () => {
    expect(checkTyped('die Strasse', strasse, opts).verdict).toBe('correct');
    expect(checkTyped('muede', muede, opts).verdict).toBe('correct');
  });

  it('tolerates small typos but not different words', () => {
    expect(checkTyped('vergesen', vergessen, opts).verdict).toBe('typo');
    expect(checkTyped('vergesen', vergessen, { ...opts, typo: 'off' }).verdict).toBe('wrong');
    expect(checkTyped('verstehen', vergessen, opts).verdict).toBe('wrong');
    expect(checkTyped('wergessen', vergessen, opts).verdict).toBe('wrong');
    expect(checkTyped('vergesen', vergessen, { ...opts, difficulty: 'extreme' }).verdict).toBe('wrong');
  });

  it('accepts another word with the same meaning', () => {
    const r = checkTyped('das Ticket', fahrkarte, { ...opts, pool: [fahrkarte, ticket] });
    expect(r.verdict).toBe('synonym');
    expect(r.ok).toBe(true);
  });

  it('does not accept a shared meaning across parts of speech or for pronouns', () => {
    const koennen = word('können', 'to be able to, can', 'verb', 40);
    const kanne = word('Kanne, die', 'can, jug', 'noun', 41);
    expect(checkTyped('die Kanne', koennen, { ...opts, pool: [koennen, kanne] }).ok).toBe(false);
    const ihr = word('ihr', 'you (pl.), her', 'pronoun', 42);
    const sie = word('sie', 'she, her, they', 'pronoun', 43);
    expect(checkTyped('sie', ihr, { ...opts, pool: [ihr, sie] }).ok).toBe(false);
  });

  it('computes edit distance with transpositions', () => {
    expect(editDistance('schnell', 'shcnell')).toBe(1);
    expect(editDistance('abc', 'abc')).toBe(0);
  });
});

describe('spaced repetition', () => {
  const now = 1_700_000_000_000;
  const correct = { correct: true, kind: 'typing' as const, ms: 2000, limitMs: 12000, typed: true };

  it('schedules 1 → 3 → 7 days when reviews are on time', () => {
    let p = applyOutcome(emptyProgress('w'), correct, now);
    expect(p.due).toBe(now + DAY);
    p = applyOutcome(p, correct, now + DAY);
    expect(p.due).toBe(now + DAY + 3 * DAY);
    p = applyOutcome(p, correct, now + 4 * DAY);
    expect(p.due).toBe(now + 4 * DAY + 7 * DAY);
  });

  it('counts words started this week and finds the next review', () => {
    const a = applyOutcome(emptyProgress('a'), correct, now);
    expect(a.firstSeen).toBe(now);
    expect(applyOutcome(a, correct, now + DAY).firstSeen).toBe(now);
    const old = applyOutcome(emptyProgress('b'), correct, now - 10 * DAY);
    const words = [word('der Apfel', 'apple', 'noun', 1), word('das Haus', 'house', 'noun', 2), word('die Katze', 'cat', 'noun', 3)];
    const ov = overview(words, { [words[0].id]: { ...a, wordId: words[0].id }, [words[1].id]: { ...old, wordId: words[1].id } }, now + 1000);
    expect(ov.week).toBe(1);
    expect(ov.nextDue).toBe(old.due);
  });

  it('does not promote on in-session repeats or slow answers', () => {
    const p1 = applyOutcome(emptyProgress('w'), correct, now);
    const p2 = applyOutcome(p1, correct, now + 1000);
    expect(p2.box).toBe(p1.box);
    const slow = applyOutcome(p1, { ...correct, ms: 11000 }, now + DAY);
    expect(slow.box).toBe(p1.box);
  });

  it('demotes and marks due on a miss, harder when it was strong', () => {
    const strong = { ...emptyProgress('w'), encounters: 10, correct: 10, strength: 80, box: 3, due: now + DAY, ladder: 4, typingCorrect: 4 };
    expect(memoryState(strong)).toBe('strong');
    const missed = applyOutcome(strong, { ...correct, correct: false }, now);
    expect(missed.strength).toBe(50);
    expect(missed.box).toBe(1);
    expect(isDue(missed, now)).toBe(true);
  });

  it('does not promote the correct retry right after a miss', () => {
    const missed = applyOutcome(emptyProgress('w'), { ...correct, correct: false }, now);
    const retry = applyOutcome(missed, correct, now + 60_000);
    expect(retry.box).toBe(0);
    expect(retry.due).toBe(now + 60_000 + DAY);
    const nextDay = applyOutcome(retry, correct, retry.due);
    expect(nextDay.box).toBe(1);
  });

  it('flags repeatedly forgotten words as weak', () => {
    let p = emptyProgress('w');
    for (let i = 0; i < 3; i++) p = applyOutcome(p, { ...correct, correct: false }, now + i);
    expect(memoryState(p)).toBe('weak');
  });

  it('climbs formats from recognition to recall', () => {
    let p = emptyProgress('w');
    expect(nextKindFor(p, 0)).toBe('meaning');
    p = applyOutcome(p, { ...correct, kind: 'meaning', typed: false }, now);
    expect(nextKindFor(p, 0)).toBe('reverse');
    p = applyOutcome(p, { ...correct, kind: 'reverse', typed: false }, now);
    expect(nextKindFor(p, 0)).toBe('typing');
  });
});

describe('session scheduler', () => {
  const ids = Array.from({ length: 10 }, (_, i) => `w${i}`);
  const ok = { correct: true, ms: 1000, limitMs: 8000, typed: false };
  const bad = { ...ok, correct: false };

  it('is deterministic for a seed', () => {
    const a = createSession({ mode: { type: 'stage', kind: 'meaning' }, wordIds: ids, seed: 42 });
    const b = createSession({ mode: { type: 'stage', kind: 'meaning' }, wordIds: ids, seed: 42 });
    expect(a.queue).toEqual(b.queue);
  });

  it('brings a missed word back after 3–5 other questions', () => {
    let s = createSession({ mode: { type: 'stage', kind: 'meaning' }, wordIds: ids, seed: 1 });
    const missed = currentItem(s)!.wordId;
    s = answerCurrent(s, bad);
    const pos = s.queue.findIndex((q) => q.wordId === missed);
    expect(pos).toBeGreaterThanOrEqual(3);
    expect(pos).toBeLessThanOrEqual(5);
  });

  it('repeats slow correct answers once', () => {
    let s = createSession({ mode: { type: 'stage', kind: 'meaning' }, wordIds: ids, seed: 3 });
    const w = currentItem(s)!.wordId;
    s = answerCurrent(s, { ...ok, ms: 7000 });
    expect(s.queue.filter((q) => q.wordId === w)).toHaveLength(1);
  });

  it('steps down a format after a miss in ladder mode', () => {
    let s = createSession({ mode: { type: 'ladder' }, wordIds: ids, seed: 5, kindFor: () => 'typing' });
    const w = currentItem(s)!.wordId;
    s = answerCurrent(s, { ...bad, typed: true });
    const kinds = s.queue.filter((q) => q.wordId === w).map((q) => q.kind);
    expect(kinds).toEqual(['reverse', 'typing']);
  });

  it('never shows the same word back to back while alternatives exist', () => {
    let s = createSession({ mode: { type: 'stage', kind: 'meaning' }, wordIds: ['a', 'b'], seed: 9, retryGap: 'immediate' });
    let last = '';
    let guard = 0;
    while (!isFinished(s) && guard++ < 50) {
      const it = currentItem(s)!;
      if (s.queue.length > 1) expect(it.wordId).not.toBe(last);
      last = it.wordId;
      s = answerCurrent(s, guard < 4 ? bad : ok);
    }
    expect(isFinished(s)).toBe(true);
  });

  it('finishes stage sessions once every word is correct and reports progress', () => {
    let s = createSession({ mode: { type: 'stage', kind: 'meaning' }, wordIds: ids, seed: 11 });
    while (!isFinished(s)) s = answerCurrent(s, ok);
    expect(sessionProgress(s)).toEqual({ done: 10, total: 10 });
    expect(summarize(s.history).accuracy).toBe(1);
  });

  it('boss sessions mix formats and never repeat', () => {
    let s = createSession({ mode: { type: 'boss' }, wordIds: ids, seed: 2 });
    const kinds = new Set(s.queue.map((q) => q.kind));
    expect(kinds.has('typing') && kinds.has('situation')).toBe(true);
    while (!isFinished(s)) s = answerCurrent(s, bad);
    expect(s.history).toHaveLength(10);
  });
});

describe('levels and mastery', () => {
  const words = Array.from({ length: 45 }, (_, i) => word(`Wort${i}, das`, `meaning ${i}`, 'noun', i));

  it('splits into 20-word levels', () => {
    const levels = buildLevels('t', words);
    expect(levels.map((l) => l.words.length)).toEqual([20, 20, 5]);
  });

  it('opens levels 1–5 freely; level 6+ needs premium, then follows the chosen order', () => {
    const many = Array.from({ length: 140 }, (_, i) => word(`w${i}, das`, `x${i}`, 'noun', i));
    const levels = buildLevels('t', many);
    const boss = (...idx: number[]) => Object.fromEntries(idx.map((i) => [levels[i].key, { ...emptyLevelProgress(levels[i].key), bossPassed: true }]));
    expect(isLevelUnlocked(levels, 4, {}, false, 'steps')).toBe(true); // level 5: open with no progress
    expect(isLevelUnlocked(levels, 5, boss(0, 1, 2, 3, 4), false, 'open')).toBe(false); // level 6: not paid
    expect(isLevelUnlocked(levels, 6, {}, true, 'open')).toBe(true); // paid, open: level 7 with nothing passed
    expect(isLevelUnlocked(levels, 5, {}, true, 'steps')).toBe(false); // paid, steps: level 5 Boss not passed
    expect(isLevelUnlocked(levels, 5, boss(4), true, 'steps')).toBe(true); // only the Boss just before counts ("test out")
    expect(isLevelUnlocked(levels, 6, boss(4), true, 'steps')).toBe(false); // level 7 waits for level 6's Boss
  });

  it('recommends the open, unpassed Mutprobe the learner knows best', async () => {
    const { bestChallenge, CHALLENGES } = await import('./challenge');
    const known = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, { ...emptyProgress(id), encounters: 6, correct: 6, strength: 80, interval: 10 * 86400000, due: Date.now() + 9e9 }]));
    expect(bestChallenge({}, {}, false, 'open')).toBe(0); // nothing known: the first test
    expect(bestChallenge({}, known(CHALLENGES[3]), false, 'open')).toBe(3);
    expect(bestChallenge({ '3': { attempts: 1, passed: true, best: 20, lastPlayed: 1 } }, known(CHALLENGES[3]), false, 'open')).not.toBe(3);
    expect(bestChallenge({}, known(CHALLENGES[7]), false, 'open')).not.toBe(7); // Premium, not paid
  });

  it('opens Mutprobe 1–5 freely; 6+ needs premium, then follows the chosen order', async () => {
    const { isChallengeUnlocked } = await import('./challenge');
    const pass = (...idx: number[]) => Object.fromEntries(idx.map((i) => [String(i), { attempts: 1, passed: true, best: 20, lastPlayed: 1 }]));
    expect(isChallengeUnlocked(4, {}, false, 'steps')).toBe(true);
    expect(isChallengeUnlocked(5, pass(0, 1, 2, 3, 4), false, 'open')).toBe(false);
    expect(isChallengeUnlocked(9, {}, true, 'open')).toBe(true);
    expect(isChallengeUnlocked(5, pass(0, 1, 2, 3), true, 'steps')).toBe(false);
    expect(isChallengeUnlocked(5, pass(4), true, 'steps')).toBe(true);
  });

  it('passes the boss at 85% overall and 80% typing', () => {
    const rec = (correct: boolean, typed: boolean) => ({ wordId: 'x', kind: 'typing' as const, correct, ms: 1, limitMs: 1, typed });
    const pass = summarize([...Array(17).fill(rec(true, true)), ...Array(3).fill(rec(false, true))]);
    expect(evaluateBoss(pass).passed).toBe(true);
    const fail = summarize([...Array(16).fill(rec(true, true)), ...Array(4).fill(rec(false, true))]);
    expect(evaluateBoss(fail).passed).toBe(false);
  });

  it('requires recall testing of all words and no weak words for mastery', () => {
    const [level] = buildLevels('t', words);
    const full = summarize(level.words.map((w) => ({ wordId: w.id, kind: 'typing' as const, correct: true, ms: 1, limitMs: 10, typed: true })));
    let lp = emptyLevelProgress(level.key);
    for (const st of ['learn', 'recognize', 'reverse', 'recall', 'situations', 'boss'] as const) {
      lp = applySessionToLevel(lp, st, full, st === 'recall' ? level.words.slice(0, 10).map((w) => w.id) : [], 0);
    }
    expect(checkMastery(level, lp, {}).mastered).toBe(false);
    lp = applySessionToLevel(lp, 'situations', full, level.words.map((w) => w.id), 0);
    expect(checkMastery(level, lp, {}).mastered).toBe(true);
    const weak = { ...emptyProgress(level.words[0].id), encounters: 3, incorrect: 3 };
    expect(checkMastery(level, lp, { [weak.wordId]: weak }).weakWords).toEqual([level.words[0].id]);
  });
});

describe('questions', () => {
  const pool = [apfel, vergessen, strasse, muede, fahrkarte, ticket, word('Brot, das', 'bread', 'noun', 7), word('Haus, das', 'house', 'noun', 8)];

  it('never uses a distractor that shares a meaning', () => {
    const d = pickDistractors(fahrkarte, pool, 'meaning', createRng(1));
    expect(d.map((w) => w.id)).not.toContain(ticket.id);
    expect(d).toHaveLength(3);
  });

  it('places the right answer among shuffled options', () => {
    const q = buildQuestion(apfel, 'reverse', pool, createRng(4), { meaningLang: 'en', speedInput: 'choice' });
    expect(q.options![q.correctIndex!].wordId).toBe(apfel.id);
    expect(new Set(q.options!.map((o) => o.text)).size).toBe(4);
  });

  it('rotates situations and falls back to templates', () => {
    const w = { ...apfel, situations: ['a', 'b', 'c'] };
    expect(new Set([0, 1, 2].map((n) => pickSituation(w, n))).size).toBe(3);
    expect(templateSituations(vergessen)[0]).toContain('forget');
  });
});

describe('stats', () => {
  it('counts the daily streak', () => {
    const now = new Date(2026, 10, 1, 12).getTime();
    const d = (n: number) => localDay(now - n * 86400000);
    expect(currentStreak([d(0), d(1), d(2)], now)).toBe(3);
    expect(currentStreak([d(1), d(2)], now)).toBe(2);
    expect(currentStreak([d(2)], now)).toBe(0);
  });

  it('counts each calendar day once across a clock change', () => {
    // 25 October 2026 has 25 hours in Germany; late in the evening a 24-hour step lands on the same date twice.
    const at = (day: number) => new Date(2026, 9, day, 23, 30).getTime();
    expect(currentStreak([24, 25, 26].map((d) => localDay(at(d))), at(26))).toBe(3);
    // 29 March 2026 has 23 hours; just after midnight a 24-hour step skips a date.
    const early = (day: number) => new Date(2026, 2, day, 0, 30).getTime();
    expect(currentStreak([28, 29, 30].map((d) => localDay(early(d))), early(30))).toBe(3);
  });

  describe('habit loop', () => {
    const noon = new Date(2026, 10, 12, 12).getTime(); // Thursday 12 November 2026
    const day = (back: number) => localDay(shiftDay(noon, -back));
    const base: Profile = { xp: 0, practiceDays: [], badges: [], sessions: 0, totalAnswers: 0, totalCorrect: 0, totalMs: 0, recent: [], days: {}, jokers: 0, frozenDays: [] };

    it('a Joker covers one missed day and is not counted in the streak', () => {
      const p = applyJokers({ ...base, practiceDays: [day(3), day(2)], jokers: 1 }, noon);
      expect(p.jokers).toBe(0);
      expect(p.frozenDays).toEqual([day(1)]);
      expect(currentStreak(p.practiceDays, noon, p.frozenDays)).toBe(2);
      expect(currentStreak([...p.practiceDays, day(0)], noon, p.frozenDays)).toBe(3);
    });

    it('treats a damaged Joker count as at most JOKER_MAX instead of looping forever', () => {
      for (const jokers of [Infinity, 1e12, -5, NaN, '3' as unknown as number]) {
        const p = applyJokers({ ...base, practiceDays: [day(2)], jokers }, noon);
        expect(p.jokers).toBeLessThanOrEqual(2);
      }
    });

    it('keeps the Jokers when they cannot cover every missed day, or when no day was missed', () => {
      const twoMissed = { ...base, practiceDays: [day(3)], jokers: 1 };
      expect(applyJokers(twoMissed, noon)).toBe(twoMissed);
      const none = { ...base, practiceDays: [day(1)], jokers: 2 };
      expect(applyJokers(none, noon)).toBe(none);
      const fresh = { ...base, jokers: 2 };
      expect(applyJokers(fresh, noon)).toBe(fresh);
    });

    it('logs XP per day and earns a Joker on every 7th streak day, up to two', () => {
      let p = base;
      for (let back = 13; back >= 0; back--) p = logSession(p, 50, shiftDay(noon, -back));
      expect(p.practiceDays).toHaveLength(14);
      expect(p.jokers).toBe(2);
      expect(p.days[day(0)]).toBe(50);
      // A second session on the same day adds XP and earns nothing more.
      p = logSession(p, 30, noon);
      expect(p.days[day(0)]).toBe(80);
      expect(p.practiceDays).toHaveLength(14);
      for (let fwd = 1; fwd <= 7; fwd++) p = logSession(p, 10, shiftDay(noon, fwd));
      expect(p.jokers).toBe(2);
    });

    it('lists the week from Monday to Sunday', () => {
      expect(weekOf(noon)).toEqual([day(3), day(2), day(1), day(0), day(-1), day(-2), day(-3)]);
    });

    it('forecasts reviews per day, with everything overdue counted today', () => {
      const p = (id: string, due: number) => ({ ...emptyProgress(id), encounters: 1, due });
      const progress = { a: p('a', noon - 5 * DAY), b: p('b', noon + 1000), c: p('c', shiftDay(noon, 2)), d: p('d', shiftDay(noon, 30)), e: emptyProgress('e') };
      expect(reviewForecast(progress, noon, 4)).toEqual([2, 0, 1, 0]);
    });
  });

  it('selects due words first, most urgent first', () => {
    const now = 10 * DAY;
    const p = (id: string, due: number, incorrect: number) => ({ ...emptyProgress(id), encounters: 4, correct: 4 - incorrect, incorrect, due, strength: 50 });
    const progress = { [apfel.id]: p(apfel.id, now - DAY, 0), [muede.id]: p(muede.id, now - DAY, 3), [strasse.id]: p(strasse.id, now + DAY, 0) };
    const sel = selectReview([apfel, muede, strasse], progress, now, 5);
    expect(sel[0].id).toBe(muede.id);
    expect(sel.map((w) => w.id)).not.toContain(strasse.id);
  });
});

describe('tagesquiz', () => {
  const list = (id: string, n: number): Word[] => Array.from({ length: n }, (_, i) => ({ ...word(`Wort${id}${i}`, `meaning ${i}`, i % 7 === 0 ? 'pronoun' : 'verb', i), id: `${id}-${i}`, collectionId: id }));
  const words = { a1: list('a1', 140), a2: list('a2', 140), b1: list('b1', 140), extra: list('extra', 140) };

  it('gives everyone the same ten free words for a day, and other words the next day', () => {
    const today = quizWords(words, '2026-11-17');
    expect(today).toHaveLength(10);
    expect(new Set(today.map((w) => w.id)).size).toBe(10);
    expect(quizWords(words, '2026-11-17').map((w) => w.id)).toEqual(today.map((w) => w.id));
    expect(quizWords(words, '2026-11-18').map((w) => w.id)).not.toEqual(today.map((w) => w.id));
    // Free levels only (the first 100 words of a list), never Extra, never pronouns.
    for (const w of today) {
      expect(w.order).toBeLessThan(100);
      expect(w.collectionId).not.toBe('extra');
      expect(w.pos).toBe('verb');
    }
    expect(wordOfDay(words, '2026-11-17')?.id).toBe(wordOfDay(words, '2026-11-17')?.id);
  });

  it('starts easy: four A1 words, then three A2, then three B1', () => {
    const lists = quizWords(words, '2026-11-17').map((w) => w.collectionId);
    expect(lists).toEqual(['a1', 'a1', 'a1', 'a1', 'a2', 'a2', 'a2', 'b1', 'b1', 'b1']);
    // With only A1 installed the quiz still has ten words.
    expect(quizWords({ a1: words.a1 }, '2026-11-17')).toHaveLength(10);
  });

  it('asks each word once, in the given order, as multiple choice', () => {
    const ids = quizWords(words, '2026-11-17').map((w) => w.id);
    let s = createSession({ mode: { type: 'quiz' }, wordIds: ids, seed: 3 });
    expect(s.queue.map((q) => q.wordId)).toEqual(ids);
    expect(new Set(s.queue.map((q) => q.kind))).toEqual(new Set(['meaning', 'reverse']));
    while (!isFinished(s)) s = answerCurrent(s, { correct: false, ms: 9000, limitMs: 8000, typed: false });
    expect(s.history).toHaveLength(10);
  });

  it('shares the score as squares without the answers', () => {
    const marks = quizMarks([true, true, false, true]);
    expect(marks).toBe('1101');
    expect(quizShare('2026-11-17', marks, 'https://example.org/')).toBe('WortSprint Tagesquiz 17.11.2026: 3/4\n🟩🟩🟥🟩\nhttps://example.org/');
  });
});

describe('mutprobe', () => {
  it('has 50 fixed challenges of 20 different words, getting harder', async () => {
    const { CHALLENGES, challengeTiers } = await import('./challenge');
    expect(CHALLENGES).toHaveLength(50);
    expect(CHALLENGES.every((c) => c.length === 20)).toBe(true);
    expect(new Set(CHALLENGES.flat()).size).toBe(1000);
    expect(challengeTiers(CHALLENGES[0])).toEqual(['a1', 'a2']);
    expect(challengeTiers(CHALLENGES[49])).toEqual(['a2', 'b1', 'extra']);
  });

  it('passes with all questions answered and fewer than three mistakes', async () => {
    const { challengePassed } = await import('./challenge');
    expect(challengePassed(20, 18, 20)).toBe(true);
    expect(challengePassed(20, 17, 20)).toBe(false);
    expect(challengePassed(12, 9, 20)).toBe(false);
  });

  it('asks each word once in mixed formats', () => {
    const s = createSession({ mode: { type: 'challenge' }, wordIds: ['a', 'b', 'c', 'd', 'e'], seed: 3 });
    expect(s.queue.map((q) => q.wordId).sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    const next = answerCurrent(s, { correct: false, ms: 1000, limitMs: 9000, typed: true });
    expect(next.queue).toHaveLength(4);
  });
});

describe('letter clue', () => {
  it('shows the first letter and one mark per letter, without the article', async () => {
    const { letterClue, letterCount, needsClue } = await import('./clue');
    expect(letterClue(fahrkarte)).toEqual(['F', null, null, null, null, null, null, null, null]);
    expect(letterCount(fahrkarte)).toBe(9);
    expect(needsClue(fahrkarte, [ticket])).toBe(true);
    expect(needsClue(fahrkarte, [apfel])).toBe(false);
  });
});
