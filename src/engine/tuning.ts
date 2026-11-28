// Tuning values for the daily habit loop, the start of the single config file
// that decision 0014 asks for. Older values still live where they are used;
// move them here unchanged when that work is done.

/** Daily goal choices in XP. One Recognize stage with every answer right earns about 100. */
export const DAILY_GOALS = [100, 200, 400] as const;
export const DEFAULT_DAILY_GOAL = 100;

/** A Joker covers one missed day. One is earned on every 7th day of a streak. */
export const JOKER_EVERY = 7;
/** Most Jokers a learner can hold. */
export const JOKER_MAX = 2;

/** Days of history kept per learner (practice days, XP per day). */
export const DAY_HISTORY = 400;

/** Questions in the Tagesquiz. */
export const QUIZ_SIZE = 10;
/** Tagesquiz words per list, asked in this order: A1, A2, B1 (easiest first, decision 0024). */
export const QUIZ_MIX = [4, 3, 3];
