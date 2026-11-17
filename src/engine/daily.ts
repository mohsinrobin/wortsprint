// The two things that change every day: the Tagesquiz and the word of the day.
// Both are picked from the date alone, so every learner gets the same ones.
import type { Word } from '../types';
import { FREE_LEVELS, LEVEL_SIZE } from './levels';
import { createRng, hashString, shuffle } from './rng';
import { QUIZ_SIZE } from './tuning';

const LISTS = ['a1', 'a2', 'b1'];
const POS = new Set(['noun', 'verb', 'adjective', 'adverb']);

/** Words anyone can play: the free levels of A1 to B1, vocabulary only. */
function pool(words: Record<string, Word[]>): Word[] {
  return LISTS.flatMap((id) => (words[id] ?? []).filter((w) => w.order < FREE_LEVELS * LEVEL_SIZE && POS.has(w.pos)).sort((a, b) => a.order - b.order));
}

const pickFor = (words: Record<string, Word[]>, key: string) => shuffle(pool(words), createRng(hashString(key)));

/** The ten Tagesquiz words of a local day ("2026-11-17"), in the order they are asked. */
export function quizWords(words: Record<string, Word[]>, day: string): Word[] {
  return pickFor(words, `quiz ${day}`).slice(0, QUIZ_SIZE);
}

export function wordOfDay(words: Record<string, Word[]>, day: string): Word | undefined {
  return pickFor(words, `word ${day}`)[0];
}

/** One character per question in the order asked: "1" right, "0" wrong. */
export const quizMarks = (firstTry: boolean[]) => firstTry.map((ok) => (ok ? '1' : '0')).join('');

/** The text a learner shares: date, score and a row of squares that gives no answer away. */
export function quizShare(day: string, marks: string, url: string): string {
  const [y, m, d] = day.split('-');
  const right = [...marks].filter((c) => c === '1').length;
  return `WortSprint Tagesquiz ${d}.${m}.${y}: ${right}/${marks.length}\n${[...marks].map((c) => (c === '1' ? '🟩' : '🟥')).join('')}\n${url}`;
}
