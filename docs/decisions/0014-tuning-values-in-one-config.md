# 0014: All tuning values live in one commented config file

- Status: Started. `src/engine/tuning.ts` exists since 17 November 2026 and holds the new values of 0017 and 0018. The older values in the table below have not been moved.
- Date: 14 November 2026
- Source: owner's answer

## Context

The numbers that shape the game (pass marks, timers, lives, intervals, XP) are spread over
the engine, the store and one component. The owner said most of them are first guesses.

## Decision

- All tuning values should live in one config file, each with a comment that explains it,
  so they can be tuned later from tester data.
- The review intervals of 1, 3, 7, 14, 30 and 60 days stay the default. They follow a
  common spaced-repetition pattern.
- No value changes now.

## Alternatives rejected

- Leaving the values where they are used.
- Tuning by feel before tester data exists.

## Why

Values that are guesses need to be easy to find and change once real data shows which ones
are wrong.

## Where the values are today

| Value | Now | File |
|---|---|---|
| Level size | 20 | `src/engine/levels.ts:6` |
| Pass marks | 85% overall, 80% typing | `src/engine/levels.ts:8` |
| Free levels, free Mutproben | 5, 5 | `src/engine/levels.ts:60`, `src/engine/challenge.ts:32` |
| Review intervals (days) | 1, 3, 7, 14, 30, 60 | `src/engine/srs.ts:7` |
| Strength gain per question kind | 6, 8, 13, 14, 10 | `src/engine/srs.ts:12` |
| Fast and slow answer cut-offs | 40% and 75% of the time limit | `src/engine/srs.ts:53` |
| Memory state thresholds | 35, 65, 90 strength and others | `src/engine/srs.ts:58` |
| Strength lost on a miss | 18, or 30 for a strong word | `src/engine/srs.ts:106` |
| Retry gaps, attempts per word | 3 to 5, 6 to 9, 5 | `src/engine/session.ts:106`, `:156`, `:166` |
| Boss question mix | reverse, typing, situation, typing, situation | `src/engine/session.ts:62` |
| Timers per difficulty, default settings | four sets | `src/store/useStore.ts:13`, `:439` |
| Boss timer factor | 0.85 | `src/store/useStore.ts:448` |
| Mutprobe lives, ready mark | 3, 60% | `src/engine/challenge.ts:7` |
| Typo allowance by word length | 0, 1 or 2 edits | `src/engine/answer.ts:53` |
| Main meanings compared for stand-ins | 2 | `src/engine/answer.ts:85` |
| XP per kind, XP level curve, badges | several | `src/engine/stats.ts:111`, `:130`, `:136` |
| Speed combo multiplier, score, feedback delays | several | `src/play/SessionRunner.tsx:200`, `:248` |
| Grade boundaries (1 to 6) | 92, 81, 67, 50, 30% | `src/components/ui.tsx:120` |
| Learn group size | 5 | `src/play/Play.tsx:24` |

## How to apply until it is built

Change a value only when the owner asks. When the config file is created, move values
without changing them and keep the engine tests green.
