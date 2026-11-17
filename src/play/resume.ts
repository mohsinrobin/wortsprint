// Keeps a running session through a reload. Phones throw away background
// tabs, so a learner who switches apps mid-stage used to come back to Home.
// The copy lives in sessionStorage: it belongs to this tab and ends with it.
import type { PlayConfig } from '../store/useStore';
import type { AnswerRecord, SessionState } from '../engine/session';

export interface RunnerSave {
  session: SessionState;
  xp: number;
}

export interface SavedRun {
  config: PlayConfig;
  group: number;
  phase: 'preview' | 'run';
  cardIdx: number;
  history: AnswerRecord[];
  totals: { xp: number; score: number; maxCombo: number };
  runner?: RunnerSave;
}

const KEY = 'ws-run';

export function saveRun(run: SavedRun) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(run));
  } catch {
    // Storage blocked or full: the session simply cannot be resumed.
  }
}

export function loadRun(): SavedRun | null {
  try {
    const run = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return Array.isArray(run?.config?.wordIds) && Array.isArray(run.history) ? run : null;
  } catch {
    return null;
  }
}

export function clearRun() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
