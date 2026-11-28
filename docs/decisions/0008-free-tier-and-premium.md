# 0008: First 5 levels and 5 Mutproben free, paying unlocks everything

- Status: Built. Payment exists only as a local dummy (decision 0022). Changed in part by 0023.
- Dates: 4 November 2026 (commits `b701ee9`, `d5586c2`), reasons given 14 November 2026
- Source: commits, owner's answers

## Context

The app will become a paid product. Before pricing exists, everyone who tries it should be
able to play enough to judge it.

## Decision

- Levels 1 to 5 of every list and Mutprobe 1 to 5 are free.
- Free levels and free Mutproben are open in any order from the first visit.
- Paying unlocks everything else. How Premium levels and Mutproben open is the learner's choice (decision 0023).
- The pricing model is not set and there is no payment yet. Locked items show a "coming
  soon" notice.

## Alternatives rejected

- Sequential unlock inside the free tier (each level waits for the one before). This was
  built in `b701ee9` and replaced the same day by `d5586c2`.

## Why

- Free tier: everyone who tries the app first should be able to play the first five levels.
- Any order: a visitor should be able to look into different levels and feel which words
  they hold and how they vary, without having to finish earlier ones.
- Why exactly five: no reason recorded.

## Consequences

- The lock is a client-side check. On the live site `usePaid()` returns `false` for everyone
  (`src/lib/premium.ts`); a local test build can sell a signed licence (decision 0022). All 5,895 words are downloaded to every browser and are public in
  the repo, so the lock cannot protect content (WEAKNESSES.md item 7).
- The Mutprobe rule text still says "Pass one to open the next", which is no longer true
  for 1 to 5 (WEAKNESSES.md item 8).

## In the code

`src/engine/levels.ts:60` to `:69`, `src/engine/challenge.ts:32` to `:40`,
`src/lib/premium.ts`, `PremiumNotice` in `src/components/ui.tsx:93`.
