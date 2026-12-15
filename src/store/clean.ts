// Saved data comes from IndexedDB or a progress file the learner may have edited. A wrong
// type in one field (a due date of "soon") used to break Home on every start, so each field is
// checked against a template here. No IndexedDB import, so the tests can load this file.

import type { ChallengeResult } from '../engine/challenge';

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function fits(x: unknown, t: unknown): boolean {
  if (typeof t === 'number') return typeof x === 'number' && Number.isFinite(x);
  if (Array.isArray(t)) return Array.isArray(x);
  if (isObj(t)) return isObj(x);
  return typeof x === typeof t;
}

/** The template's defaults under the saved fields; a field of the wrong type gets the default too. The rest is kept, so no progress is lost. */
function fixed<T>(v: Record<string, unknown>, template: T): T {
  const t = template as Record<string, unknown>;
  const bad = Object.keys(t).filter((k) => v[k] !== undefined && !fits(v[k], t[k]));
  return { ...template, ...v, ...Object.fromEntries(bad.map((k) => [k, t[k]])) } as T;
}

/** A saved table (progress, levels, Mutprobe results): entries that are not objects are dropped, the others fixed. */
export function soundRecords<T extends object>(rec: unknown, template: T): Record<string, T> | undefined {
  if (!isObj(rec)) return undefined;
  return Object.fromEntries(Object.entries(rec).filter(([, v]) => isObj(v)).map(([k, v]) => [k, fixed(v as Record<string, unknown>, template)]));
}

/** One saved object (settings, profile) on top of its defaults, with damaged fields fixed. */
export function repaired<T extends object>(v: unknown, template: T): T {
  return isObj(v) ? fixed(v, template) : { ...template };
}

export const CHALLENGE_TEMPLATE: ChallengeResult = { attempts: 0, passed: false, best: 0, lastPlayed: 0 };
