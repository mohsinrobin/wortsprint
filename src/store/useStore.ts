// App state: vocabulary database + learning state, persisted to IndexedDB.
import { create } from 'zustand';
import type { Collection, LevelProgress, Profile, QuestionKind, Settings, StageId, Word, WordProgress } from '../types';
import type { ParsedEntry } from '../data/parse';
import { slugify } from '../data/parse';
import * as db from '../store/db';
import { repaired } from './clean';
import { applyOutcome, emptyProgress, memoryState, type Outcome } from '../engine/srs';
import { applySessionToLevel, buildLevels, checkMastery, emptyLevelProgress, evaluateBoss } from '../engine/levels';
import type { SessionMode, SessionSummary } from '../engine/session';
import { applyJokers, localDay, logSession, newBadges, overview, streakOf } from '../engine/stats';
import { DEFAULT_DAILY_GOAL } from '../engine/tuning';
import { quizMarks } from '../engine/daily';
import { challengePassed, type ChallengeResult } from '../engine/challenge';
import { loadPremium } from '../lib/premium';

export const DEFAULT_SETTINGS: Settings = {
  uiLang: 'en',
  meaningLang: 'en',
  timers: { meaning: 8, reverse: 7, typing: 12, situation: 15, speed: 5 },
  difficulty: 'normal',
  reviewSize: 25,
  sound: true,
  typo: 'lenient',
  retryGap: 'later',
  practiceScope: 'all',
  selectedLevels: [],
  showSituationHint: false,
  speedInput: 'choice',
  dailyGoal: DEFAULT_DAILY_GOAL,
  onboarded: false,
  startList: 'a1',
  speakWords: true,
  levelOrder: 'open',
  noTimer: false,
  premiumWelcomeSeen: false,
};

const EMPTY_PROFILE: Profile = {
  xp: 0,
  practiceDays: [],
  badges: [],
  sessions: 0,
  totalAnswers: 0,
  totalCorrect: 0,
  totalMs: 0,
  recent: [],
  days: {},
  jokers: 0,
  frozenDays: [],
};

export interface PlayConfig {
  title: string;
  mode: SessionMode;
  wordIds: string[];
  levelKey?: string;
  stage?: StageId;
  extra?: string[];
  /** Mutprobe number (0-based) for challenge runs. */
  challenge?: number;
  /** Local day of the Tagesquiz this run plays. */
  daily?: string;
  /** Where "back" goes after the session. */
  returnTo: string;
}

export interface FinishInput {
  config: PlayConfig;
  summary: SessionSummary;
  xp: number;
  recallWordIds: string[];
  speedScore?: number;
  maxCombo?: number;
}

export interface FinishResult {
  badges: string[];
  bossPassed?: boolean;
  challengePassed?: boolean;
  /** Streak after this session, in days. */
  streak: number;
  /** This session took the day's XP over the daily goal. */
  goalReached: boolean;
  /** This session earned a Joker. */
  jokerEarned: boolean;
}

interface State {
  ready: boolean;
  collections: Collection[];
  words: Record<string, Word[]>;
  progress: Record<string, WordProgress>;
  levels: Record<string, LevelProgress>;
  challenges: Record<string, ChallengeResult>;
  settings: Settings;
  profile: Profile;
  play: PlayConfig | null;

  init: () => Promise<void>;
  wordById: (id: string) => Word | undefined;
  allWords: () => Word[];

  importEntries: (target: { collectionId?: string; name?: string }, entries: ParsedEntry[]) => Promise<{ collectionId: string; added: number }>;
  addBundled: (id: string) => Promise<void>;
  addWord: (collectionId: string, entry: ParsedEntry) => void;
  updateWord: (word: Word) => void;
  deleteWord: (word: Word) => void;
  renameCollection: (id: string, name: string) => void;
  deleteCollection: (id: string) => Promise<void>;

  recordAnswer: (wordId: string, outcome: Outcome) => void;
  finishSession: (input: FinishInput) => FinishResult;
  startPlay: (config: PlayConfig) => void;

  updateSettings: (patch: Partial<Settings>) => void;
  exportProgress: () => string;
  /** Replaces this device's progress with a file from exportProgress; throws 'not-a-progress-file'. */
  importProgress: (json: string) => Promise<void>;
  resetProgress: () => Promise<void>;
}

// --- persistence helpers -------------------------------------------------

const pending = new Map<string, { fn: () => void; timer: ReturnType<typeof setTimeout> }>();
function debounce(key: string, fn: () => void, ms = 400) {
  clearTimeout(pending.get(key)?.timer);
  pending.set(key, { fn, timer: setTimeout(() => (pending.delete(key), fn()), ms) });
}

/** Write everything still waiting (settings), when the page is hidden or closed. */
function flushSaves() {
  for (const p of pending.values()) {
    clearTimeout(p.timer);
    p.fn();
  }
  pending.clear();
}
if (typeof document !== 'undefined') {
  // Phones rarely fire "unload"; hidden is the last moment that reliably runs.
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushSaves());
  window.addEventListener('pagehide', flushSaves);
}

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function entryToWord(e: ParsedEntry, collectionId: string, order: number): Word {
  return { ...e, id: `${collectionId}-${slugify(e.lemma)}-${uid('w').slice(-5)}`, collectionId, order };
}

let indexCache: { src: Record<string, Word[]>; map: Map<string, Word> } | null = null;
function wordIndex(words: Record<string, Word[]>): Map<string, Word> {
  if (indexCache?.src !== words) indexCache = { src: words, map: new Map(Object.values(words).flat().map((w) => [w.id, w])) };
  return indexCache.map;
}

const keyOf = (w: { de: string; en: string }) => `${w.de.toLowerCase()}|${w.en.toLowerCase()}`;

export const useStore = create<State>((set, get) => {
  const persist = {
    collections: () => debounce('collections', () => db.saveCollections(get().collections)),
    words: (id: string) => debounce(`words:${id}`, () => db.saveWords(id, get().words[id] ?? [])),
    // Learning state is written at once: a write that only starts while the page
    // is closing is dropped by the browser, and people close the app right after an answer.
    progress: () => void db.saveProgress(get().progress),
    levels: () => void db.saveLevels(get().levels),
    challenges: () => void db.saveChallenges(get().challenges),
    settings: () => debounce('settings', () => db.saveSettings(get().settings)),
    profile: () => void db.saveProfile(get().profile),
  };

  const setWords = (id: string, list: Word[]) => {
    set((s) => ({ words: { ...s.words, [id]: list } }));
    persist.words(id);
  };

  return {
    ready: false,
    collections: [],
    words: {},
    progress: {},
    levels: {},
    challenges: {},
    settings: DEFAULT_SETTINGS,
    profile: EMPTY_PROFILE,
    play: null,

    async init() {
      // The licence is read alongside, so no screen first shows Premium levels as locked.
      const [snap] = await Promise.all([db.loadSnapshot(), loadPremium()]);
      let collections = snap.collections ?? [];
      const words = snap.words;
      const versions = { ...(snap.bundleVersions ?? {}) };
      const bundles = await db.fetchBundleIndex().catch(() => []);

      if (!snap.collections) {
        // First run: install the bundled lists, downloaded side by side so a phone waits for one round trip, not four.
        const lists = await Promise.allSettled(bundles.map((b) => db.fetchBundle(b.id)));
        // Nothing arrived (no network on the first visit): save nothing, so the app can show Retry.
        if (!lists.some((l) => l.status === 'fulfilled')) throw new Error('Could not download the word lists');
        for (const [i, b] of bundles.entries()) {
          const l = lists[i];
          // A list that failed comes back on the next start through the "missing list" branch below.
          if (l.status !== 'fulfilled') continue;
          words[b.id] = l.value;
          versions[b.id] = b.version;
          collections.push({ id: b.id, name: b.name, description: b.description, createdAt: Date.now(), bundled: true });
          await db.saveWords(b.id, words[b.id]);
        }
        await db.saveCollections(collections);
      } else {
        // A bundled list the user does not have (a failed first download, or
        // deleted in an early test build) comes back, with its progress untouched.
        for (const b of bundles) {
          if (collections.some((c) => c.id === b.id)) continue;
          const list = words[b.id]?.length ? words[b.id] : await db.fetchBundle(b.id).catch(() => null);
          if (!list) continue;
          words[b.id] = list;
          versions[b.id] = b.version;
          collections = [...collections, { id: b.id, name: b.name, description: b.description, createdAt: Date.now(), bundled: true }];
          await db.saveWords(b.id, words[b.id]);
          await db.saveCollections(collections);
        }
        // Newer bundle: it replaces the stored words, so content fixes reach every device.
        // Learners cannot edit words (decision 0007), and progress is keyed by word id and
        // level index, which the frozen order keeps valid (decision 0012).
        for (const b of bundles) {
          if (!words[b.id] || versions[b.id] === b.version) continue;
          // A failed download keeps the old version number, so the next start tries again.
          const fresh = await db.fetchBundle(b.id).catch(() => null);
          if (!fresh) continue;
          words[b.id] = fresh;
          versions[b.id] = b.version;
          await db.saveWords(b.id, words[b.id]);
        }
      }
      await db.saveBundleVersions(versions);
      // Bundled names and descriptions can't be edited by the user, so keep them current.
      let renamed = false;
      collections = collections.map((c) => {
        const b = c.bundled ? bundles.find((x) => x.id === c.id) : undefined;
        if (!b || (b.name === c.name && b.description === c.description)) return c;
        renamed = true;
        return { ...c, name: b.name, description: b.description };
      });
      if (renamed) await db.saveCollections(collections);
      const settings = { ...repaired(snap.settings, DEFAULT_SETTINGS), timers: repaired(snap.settings?.timers, DEFAULT_SETTINGS.timers) };
      // The difficulty picks a timer table; an unknown one would leave every timer empty.
      if (!Object.prototype.hasOwnProperty.call(DIFFICULTY_TIMERS, settings.difficulty)) settings.difficulty = DEFAULT_SETTINGS.difficulty;
      // English only for now; other interface and meaning languages come later.
      settings.uiLang = 'en';
      settings.meaningLang = 'en';
      // Older saves kept normal timers and scaled them by difficulty at play time;
      // write the difficulty's own timers so play time stays the same.
      const normal = DIFFICULTY_TIMERS.normal;
      if (settings.difficulty !== 'normal' && (Object.keys(normal) as QuestionKind[]).every((k) => settings.timers[k] === normal[k])) {
        settings.timers = { ...DIFFICULTY_TIMERS[settings.difficulty] };
      }
      if (db.DEMO && !snap.profile) {
        // Loaded only for "?demo", so the sample data stays out of the normal bundle.
        const demo = (await import('./demo')).demoData(words, Date.now());
        Object.assign(snap, demo);
        await Promise.all([db.saveProgress(demo.progress), db.saveLevels(demo.levels), db.saveProfile(demo.profile), db.saveChallenges(demo.challenges)]);
      }
      // A Joker covers a day missed since the last visit, before the streak is shown.
      const saved = repaired(snap.profile, EMPTY_PROFILE);
      const profile = applyJokers(saved, Date.now());
      if (profile !== saved) await db.saveProfile(profile);
      set({
        ready: true,
        collections,
        words,
        progress: snap.progress ?? {},
        levels: snap.levels ?? {},
        challenges: snap.challenges ?? {},
        settings,
        profile,
      });
    },

    wordById(id) {
      return wordIndex(get().words).get(id);
    },

    allWords() {
      return Object.values(get().words).flat();
    },

    async importEntries(target, entries) {
      let collectionId = target.collectionId;
      if (!collectionId) {
        collectionId = uid('c');
        const c: Collection = { id: collectionId, name: target.name?.trim() || 'My words', createdAt: Date.now() };
        set((s) => ({ collections: [...s.collections, c] }));
        persist.collections();
      }
      const existing = get().words[collectionId] ?? [];
      const seen = new Set(existing.map(keyOf));
      let order = existing.reduce((m, w) => Math.max(m, w.order), -1) + 1;
      const fresh: Word[] = [];
      for (const e of entries) {
        if (seen.has(keyOf(e))) continue;
        seen.add(keyOf(e));
        fresh.push(entryToWord(e, collectionId, order++));
      }
      setWords(collectionId, [...existing, ...fresh]);
      return { collectionId, added: fresh.length };
    },

    async addBundled(id) {
      const index = await db.fetchBundleIndex();
      const b = index.find((x) => x.id === id);
      if (!b || get().collections.some((c) => c.id === id)) return;
      const list = await db.fetchBundle(id);
      set((s) => ({
        collections: [...s.collections, { id, name: b.name, description: b.description, createdAt: Date.now(), bundled: true }],
      }));
      persist.collections();
      setWords(id, list);
    },

    addWord(collectionId, entry) {
      const list = get().words[collectionId] ?? [];
      const order = list.reduce((m, w) => Math.max(m, w.order), -1) + 1;
      setWords(collectionId, [...list, entryToWord(entry, collectionId, order)]);
    },

    updateWord(word) {
      const list = get().words[word.collectionId] ?? [];
      setWords(word.collectionId, list.map((w) => (w.id === word.id ? word : w)));
    },

    deleteWord(word) {
      const list = get().words[word.collectionId] ?? [];
      setWords(word.collectionId, list.filter((w) => w.id !== word.id));
      set((s) => {
        const progress = { ...s.progress };
        delete progress[word.id];
        return { progress };
      });
      persist.progress();
    },

    renameCollection(id, name) {
      set((s) => ({ collections: s.collections.map((c) => (c.id === id ? { ...c, name } : c)) }));
      persist.collections();
    },

    async deleteCollection(id) {
      const ids = new Set((get().words[id] ?? []).map((w) => w.id));
      set((s) => {
        const words = { ...s.words };
        delete words[id];
        const progress = Object.fromEntries(Object.entries(s.progress).filter(([k]) => !ids.has(k)));
        const levels = Object.fromEntries(Object.entries(s.levels).filter(([k]) => !k.startsWith(`${id}:`)));
        return { collections: s.collections.filter((c) => c.id !== id), words, progress, levels };
      });
      await db.deleteWords(id);
      persist.collections();
      persist.progress();
      persist.levels();
    },

    recordAnswer(wordId, outcome) {
      const now = Date.now();
      set((s) => ({
        progress: { ...s.progress, [wordId]: applyOutcome(s.progress[wordId] ?? emptyProgress(wordId), outcome, now) },
      }));
      persist.progress();
    },

    finishSession({ config, summary, xp, recallWordIds, speedScore, maxCombo }) {
      const now = Date.now();
      const s = get();
      let levels = s.levels;
      let bossPassed: boolean | undefined;
      let passedChallenge: boolean | undefined;
      let challenges = s.challenges;

      if (config.levelKey && config.stage) {
        const prev = s.levels[config.levelKey] ?? emptyLevelProgress(config.levelKey);
        let lp = applySessionToLevel(prev, config.stage, summary, recallWordIds, now);
        const [cid, idx] = config.levelKey.split(':');
        const level = buildLevels(cid, wordsOf(s.words, cid) ?? [])[Number(idx)];
        if (level) lp = { ...lp, mastered: checkMastery(level, lp, s.progress).mastered };
        if (config.stage === 'boss') bossPassed = evaluateBoss(summary).passed;
        levels = { ...levels, [config.levelKey]: lp };
      } else if (config.levelKey) {
        // Weak-word review of a level can complete mastery.
        const [cid, idx] = config.levelKey.split(':');
        const level = buildLevels(cid, wordsOf(s.words, cid) ?? [])[Number(idx)];
        const lp = s.levels[config.levelKey];
        if (level && lp) levels = { ...levels, [config.levelKey]: { ...lp, mastered: checkMastery(level, lp, s.progress).mastered } };
      }

      if (config.challenge !== undefined) {
        const key = String(config.challenge);
        const prev = challenges[key];
        passedChallenge = challengePassed(summary.answered, summary.correct, config.wordIds.length);
        challenges = {
          ...challenges,
          [key]: { attempts: (prev?.attempts ?? 0) + 1, passed: !!prev?.passed || passedChallenge, best: Math.max(prev?.best ?? 0, summary.correct), lastPlayed: now },
        };
      }

      const day = localDay(now);
      const logged = logSession(s.profile, xp, now);
      const profile: Profile = {
        ...logged,
        xp: s.profile.xp + xp,
        sessions: s.profile.sessions + 1,
        totalAnswers: s.profile.totalAnswers + summary.answered,
        totalCorrect: s.profile.totalCorrect + summary.correct,
        totalMs: s.profile.totalMs + summary.avgMs * summary.correct,
        recent: [{ at: now, title: config.title, accuracy: summary.accuracy, answered: summary.answered, xp }, ...s.profile.recent].slice(0, 12),
      };
      // Only the first Tagesquiz run of a day is scored; later runs are practice.
      if (config.daily && profile.quiz?.day !== config.daily) profile.quiz = { day: config.daily, marks: quizMarks(summary.words.map((w) => w.firstTry)) };
      const streak = streakOf(profile, now);
      const goal = s.settings.dailyGoal;
      const ov = overview(s.allWords(), s.progress, now);
      const earned = newBadges({
        profile,
        streak,
        mastered: ov.mastered,
        levelsPassed: Object.values(levels).filter((l) => l.bossPassed).length,
        lastSession: { accuracy: summary.accuracy, answered: summary.answered, speedScore, maxCombo },
      });
      profile.badges = [...profile.badges, ...earned];
      set({ levels, profile, challenges });
      persist.levels();
      persist.profile();
      if (challenges !== s.challenges) persist.challenges();
      return {
        badges: earned,
        bossPassed,
        challengePassed: passedChallenge,
        streak,
        goalReached: (s.profile.days[day] ?? 0) < goal && profile.days[day] >= goal,
        jokerEarned: profile.jokers > s.profile.jokers,
      };
    },

    startPlay(config) {
      set({ play: config });
    },

    updateSettings(patch) {
      set((s) => ({ settings: { ...s.settings, ...patch } }));
      persist.settings();
    },

    exportProgress() {
      const s = get();
      // Progress only: the words come from the bundle, and a licence stays with its browser.
      return JSON.stringify({ app: 'wortsprint', kind: 'progress', version: 2, exportedAt: new Date().toISOString(), progress: s.progress, levels: s.levels, challenges: s.challenges, settings: s.settings, profile: s.profile });
    },

    async importProgress(json) {
      let data: Record<string, unknown> | null = null;
      try {
        data = JSON.parse(json);
      } catch {
        // handled below
      }
      const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
      if (!isObj(data) || data.app !== 'wortsprint' || data.kind !== 'progress' || !isObj(data.progress)) throw new Error('not-a-progress-file');
      // Saved as given; loadSnapshot drops damaged records when init() reads them back.
      await Promise.all([
        db.saveProgress(data.progress as Record<string, WordProgress>),
        db.saveLevels((isObj(data.levels) ? data.levels : {}) as Record<string, LevelProgress>),
        db.saveChallenges((isObj(data.challenges) ? data.challenges : {}) as Record<string, ChallengeResult>),
        db.saveProfile({ ...EMPTY_PROFILE, ...(isObj(data.profile) ? data.profile : {}) } as Profile),
        ...(isObj(data.settings) ? [db.saveSettings({ ...get().settings, ...data.settings } as Settings)] : []),
      ]);
      await get().init();
    },

    async resetProgress() {
      set({ progress: {}, levels: {}, challenges: {}, profile: EMPTY_PROFILE });
      await Promise.all([db.saveProgress({}), db.saveLevels({}), db.saveChallenges({}), db.saveProfile(EMPTY_PROFILE)]);
    },
  };
});

// --- derived helpers used by screens ------------------------------------

/** Words of one collection. Ids can come from the URL, so only own keys count:
    "#/c/constructor" must not read Object.prototype.constructor. */
export function wordsOf(words: Record<string, Word[]>, collectionId: string): Word[] | undefined {
  return Object.prototype.hasOwnProperty.call(words, collectionId) ? words[collectionId] : undefined;
}

/** Timer seconds each difficulty sets; the user can fine-tune them afterwards. */
export const DIFFICULTY_TIMERS: Record<Settings['difficulty'], Settings['timers']> = {
  easy: { meaning: 12, reverse: 11, typing: 18, situation: 23, speed: 8 },
  normal: { meaning: 8, reverse: 7, typing: 12, situation: 15, speed: 5 },
  hard: { meaning: 6, reverse: 5, typing: 9, situation: 11, speed: 4 },
  extreme: { meaning: 4, reverse: 4, typing: 7, situation: 8, speed: 3 },
};

export function timeLimitMs(settings: Settings, kind: QuestionKind, boss = false): number {
  const base = settings.timers[kind] * 1000;
  return Math.round(boss ? base * 0.85 : base);
}

export function weakIn(words: Word[], progress: Record<string, WordProgress>): Word[] {
  return words.filter((w) => memoryState(progress[w.id]) === 'weak');
}
