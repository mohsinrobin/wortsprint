// Sample progress for pitches and screenshots. "?demo" in the URL opens a
// separate database (see db.ts) and fills it once with about a month of
// believable learning, so nobody's real progress is touched.
import type { LevelProgress, Profile, QuestionKind, Word, WordProgress } from '../types';
import type { ChallengeResult } from '../engine/challenge';
import { applyOutcome, emptyProgress, DAY } from '../engine/srs';
import { buildLevels, emptyLevelProgress, FREE_LEVELS, STAGES } from '../engine/levels';
import { createRng } from '../engine/rng';
import { localDay, shiftDay } from '../engine/stats';

const KINDS: QuestionKind[] = ['meaning', 'reverse', 'typing', 'situation'];
const LIMIT: Record<string, number> = { meaning: 8000, reverse: 7000, typing: 12000, situation: 15000 };
// [list, finished levels, days since its first level]
const PLAN = [['a1', 5, 30], ['a2', 3, 13]] as const;

export function demoData(words: Record<string, Word[]>, now: number) {
  const rng = createRng(2026);
  const progress: Record<string, WordProgress> = {};
  const levels: Record<string, LevelProgress> = {};
  const answer = (p: WordProgress, kind: QuestionKind, at: number, miss: number) =>
    applyOutcome(p, { correct: rng() > miss, kind, ms: LIMIT[kind] * (0.2 + rng() * 0.4), limitMs: LIMIT[kind], typed: kind === 'typing' || kind === 'situation' }, at);

  for (const [list, finished, start] of PLAN) {
    // One more level is in progress, unless the free levels of this list are all done.
    buildLevels(list, words[list] ?? []).slice(0, Math.min(finished + 1, FREE_LEVELS)).forEach((level, i) => {
      const done = i < finished;
      // A new level every four days; the unfinished one was started yesterday.
      const at = done ? shiftDay(now, i * 4 - start) : now - DAY;
      for (const w of level.words) {
        let p = emptyProgress(w.id);
        (done ? KINDS : KINDS.slice(0, 2)).forEach((kind, k) => (p = answer(p, kind, at + k * 600000, 0.05)));
        // Reviews taken when they came due; a few are left waiting for today.
        while (done && p.due <= now && rng() > 0.015) p = answer(p, 'typing', p.due + 3600000, 0.1);
        progress[w.id] = p;
      }
      const stage = { done: true, attempts: 22, correct: 20, bestAccuracy: 0.91 };
      levels[level.key] = {
        ...emptyLevelProgress(level.key),
        stages: Object.fromEntries(STAGES.slice(0, done ? STAGES.length : 2).map((s) => [s.id, stage])),
        bossPassed: done,
        attempts: done ? 110 : 44,
        correct: done ? 100 : 40,
        typingAttempts: done ? 44 : 0,
        typingCorrect: done ? 39 : 0,
        recallTested: done ? level.words.map((w) => w.id) : [],
        lastPlayed: at,
      };
    });
  }

  // 23 days in a row, one of them covered by a Joker, today half done.
  const frozen = localDay(shiftDay(now, -9));
  const days: Record<string, number> = {};
  for (let back = 23; back >= 0; back--) {
    const day = localDay(shiftDay(now, -back));
    if (day !== frozen) days[day] = back === 0 ? 60 : 90 + Math.round(rng() * 240);
  }
  const xp = 1400 + Object.values(days).reduce((a, b) => a + b, 0);
  const recent = ['A2 Vocabulary, Level 4: Recognize', 'Daily Review', 'A2 Vocabulary, Level 3: Memory Boss', 'Mutprobe 2', 'Weak Words Training', 'A2 Vocabulary, Level 3: Situations'];
  const profile: Profile = {
    xp,
    practiceDays: Object.keys(days),
    badges: ['first-session', 'first-level', 'streak-3', 'five-levels', 'streak-7', 'perfect', 'xp-1000', 'mastered-25'],
    sessions: 64,
    totalAnswers: 1520,
    totalCorrect: 1338,
    totalMs: 1338 * 3100,
    recent: recent.map((title, i) => ({ at: now - (i + 1) * 5 * 3600000, title, accuracy: [0.95, 0.88, 0.9, 0.95, 0.76, 1][i], answered: 20 + i, xp: 120 + i * 15 })),
    days,
    jokers: 1,
    frozenDays: [frozen],
  };
  const challenges: Record<string, ChallengeResult> = {
    0: { attempts: 2, passed: true, best: 19, lastPlayed: now - 6 * DAY },
    1: { attempts: 1, passed: true, best: 19, lastPlayed: now - 2 * DAY },
    2: { attempts: 1, passed: false, best: 13, lastPlayed: now - DAY },
  };
  return { progress, levels, profile, challenges };
}
