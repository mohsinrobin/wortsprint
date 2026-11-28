// Mutprobe: 50 fixed hard-mode tests across all bundled lists. No learning
// step, no hints, hard timers; three mistakes end the run.
import data from '../data/challenges.json';
import type { LevelOrder, WordProgress } from '../types';
import { memoryState } from './srs';

export const LIVES = 3;
/** Below this share of known words the start screen warns before starting. */
export const READY_AT = 0.6;

export const CHALLENGES: string[][] = data.challenges;

export interface ChallengeResult {
  attempts: number;
  passed: boolean;
  /** Most correct answers in one run. */
  best: number;
  lastPlayed: number;
}

/** Share of the challenge's words the learner already knows reasonably well. */
export function readiness(ids: string[], progress: Record<string, WordProgress>): number {
  if (!ids.length) return 0;
  const known = ids.filter((id) => {
    const s = memoryState(progress[id]);
    return s === 'familiar' || s === 'strong' || s === 'mastered';
  }).length;
  return known / ids.length;
}

/** Mutprobe 1–5 are free and open from the start; 6 and up need premium. */
export const FREE_CHALLENGES = 5;

export const challengeNeedsPremium = (index: number, paid: boolean) => !paid && index >= FREE_CHALLENGES;

/** Like levels: open for a paid learner, or in "steps" order once the Mutprobe before is passed (decision 0023). */
export function isChallengeUnlocked(index: number, results: Record<string, ChallengeResult>, paid: boolean, order: LevelOrder): boolean {
  if (index < FREE_CHALLENGES) return true;
  if (!paid) return false;
  return order === 'open' || !!results[index - 1]?.passed;
}

/** Collection ids in the order they appear, e.g. ['a1', 'a2']. */
/** The open, not yet passed Mutprobe whose words the learner knows best (ties: the lower number). */
export function bestChallenge(results: Record<string, ChallengeResult>, progress: Record<string, WordProgress>, paid: boolean, order: LevelOrder): number | null {
  let best: number | null = null;
  let bestReady = -1;
  CHALLENGES.forEach((ids, i) => {
    if (results[i]?.passed || !isChallengeUnlocked(i, results, paid, order)) return;
    const r = readiness(ids, progress);
    if (r > bestReady) [best, bestReady] = [i, r];
  });
  return best;
}

export function challengeTiers(ids: string[]): string[] {
  return [...new Set(ids.map((id) => id.slice(0, id.indexOf('-'))))];
}

export function challengePassed(answered: number, correct: number, total: number): boolean {
  return answered >= total && answered - correct < LIVES;
}
